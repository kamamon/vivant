/* 商事ゲーム エンジン(4) 入札・長期契約・海外拠点・保全・取引先への貸付・投資先の経営 */
(function (root) {
  'use strict';
  const D = root.DATA, E = root.E;

  /* ---------- 状態の用意(前の版のセーブにも足りない分を足す) ---------- */
  E.ensure4 = function () {
    const G = E.G; if (!G) return;
    if (!G.tenders) G.tenders = [];
    if (!G.cts) G.cts = [];
    if (!G.offices) G.offices = {};
    if (!G.loans) G.loans = [];
  };
  const _newGame = E.newGame; E.newGame = function (o) { const g = _newGame(o); E.ensure4(); return g; };
  const _loadSave = E.loadSave; E.loadSave = function () { const ok = _loadSave(); if (ok) E.ensure4(); return ok; };

  /* ====================================================================
     海外拠点(駐在員事務所)
     ==================================================================== */
  E.officeHub = function (r) { // その地域でいちばん大きな商都に置く
    let best = null;
    D.COUNTRIES.forEach(k => {
      if (k.region !== r || k.id === 'JP' || D.RX[k.id] || D.SX[k.id]) return;
      if (!best || k.size > best.size || (k.size === best.size && k.cat < best.cat)) best = k;
    });
    return best;
  };
  E.hasOffice = id => id !== 'JP' && !!(E.G.offices && E.G.offices[D.CTRY[id].region]);
  E.officeMax = () => [0, 1, 2, 4, 7, 14][E.G.rank];
  E.officeSetup = r => 500 + E.transit('JP', E.officeHub(r).id) * 60;
  E.officeWeekly = r => Math.round((12 + E.transit('JP', E.officeHub(r).id) * 2) * [0, 1, 1.5, 2.5, 4, 6][E.G.rank]);
  E.openOffice = function (r) {
    const G = E.G, hub = D.REGION[r] ? E.officeHub(r) : null;
    if (!hub) return { ok: false };
    if (G.offices[r]) return { ok: false, msg: 'この地域にはすでに事務所があります' };
    if (Object.keys(G.offices).length >= E.officeMax()) return { ok: false, msg: 'いまの役職で持てる海外拠点は' + E.officeMax() + 'か所までです' };
    const c = E.officeSetup(r);
    if (G.cash + G.line < c) return { ok: false, msg: '資金が足りません(開設に ' + E.yen(c) + ' が必要)' };
    E.sga(c); G.offices[r] = { w: G.week, hub: hub.id };
    E.addNews(G.company + '、' + hub.city + 'に駐在員事務所を開設', 'info');
    return { ok: true, hub };
  };
  E.closeOffice = function (r) {
    const G = E.G; if (!G.offices[r]) return { ok: false };
    const c = Math.round(E.officeSetup(r) * 0.3);
    E.sga(c); delete G.offices[r];
    return { ok: true, cost: c };
  };
  // 事務所のある地域では、開拓出張と現地の実査が安く早くなる
  const _prospectCost = E.prospectCost;
  E.prospectCost = (m, o) => { const c = _prospectCost(m, o); return m === 'trip' && o && o.country && E.hasOffice(o.country) ? Math.round(c * 0.5) : c; };
  E.prospectWeeks = (m, o) => Math.max(1, E.PROSPECT[m].w - (m === 'trip' && o && o.country && E.hasOffice(o.country) ? 1 : 0));
  const _startProspect = E.startProspect;
  E.startProspect = function (m, o, staffId) {
    const r = _startProspect(m, o, staffId);
    if (r.ok) { const t = E.G.tasks[E.G.tasks.length - 1]; if (t && t.kind === 'prospect') t.left = E.prospectWeeks(m, o); }
    return r;
  };
  const _finishProspect = E.finishProspect;
  E.finishProspect = function (t) {
    const got = _finishProspect(t);
    if (t.m === 'trip' && t.o && t.o.country && E.hasOffice(t.o.country) && E.G.partners.length < 90) {
      const p = E.genPartner({ country: t.o.country, rel: E.ri(20, 30), bias: { integ: 8, health: 4 }, src: '現地事務所の紹介' });
      if (p) { got.push(p); E.wl('現地事務所の紹介で、もう1社と接点ができた: ' + p.name, 'good', { tab: 'partners' }); }
    }
    return got;
  };
  const _invCost = E.invCost;
  E.invCost = (p, type) => { const c = _invCost(p, type); return type === 'visit' && E.hasOffice(p.country) ? Math.round(c * 0.5) : c; };
  const _invWeeks = E.invWeeks;
  E.invWeeks = (p, type) => (type === 'visit' && E.hasOffice(p.country) ? 1 : _invWeeks(p, type));

  function tickOffices() {
    const G = E.G, rs = Object.keys(G.offices); if (!rs.length) return;
    rs.forEach(r => E.sga(E.officeWeekly(r)));
    G.partners.forEach(p => {
      if (p.status !== 'active' || !E.hasOffice(p.country)) return;
      if (G.week % 8 === 0) p.rel = Math.min(100, p.rel + 1);
      if (p.h.health < 38 && !p.h.fraud && !(p.alert && G.week - p.alert.w < 16) && E.rnd() < 0.2) {
        p.alert = { w: G.week, lv: p.h.health < 30 ? 2 : 1 };
        E.wl('現地事務所からの情報: ' + p.name + 'の資金繰りが苦しいらしい', 'warn', { p: p.id });
      }
    });
  }

  /* ====================================================================
     保全(保証・担保・前払金の返還保証)
     ==================================================================== */
  E.SEC = {
    guar: { n: '連帯保証',         role: 'C', cost: 5,  f: 1.3, d: '代表者や親会社に、支払いを連帯して保証してもらう。焦げ付いたとき、2〜3割を取り戻せる。' },
    coll: { n: '担保の設定',       role: 'C', cost: 30, f: 1.5, d: '不動産や在庫に担保権を付ける。焦げ付いたとき、4〜6割を取り戻せる。' },
    bond: { n: '前払金の返還保証', role: 'S', cost: 20, f: 1.5, d: '仕入先の取引銀行に、前払いした金の返還を保証させる。品物が届かないとき、7割ほどが戻る。' }
  };
  E.secProb = function (p, t) {
    const h = p.h;
    if (h.fraud || h.dark === 'front' || h.dark === 'launder') return 0; // 取れるものを持たない相手は、決して応じない
    const pr = { guar: 0.32, coll: 0.18, bond: 0.28 }[t] + p.rel * 0.004 - Math.max(0, p.scale - 2) * 0.1 +
      (t === 'bond' ? (h.health - 50) * 0.004 : Math.max(0, 55 - h.health) * 0.004);
    return E.clamp(pr, 0.03, 0.95);
  };
  E.askSecurity = function (pid, t) {
    const G = E.G, p = E.P(pid), def = E.SEC[t];
    if (!E.pOK(p) || !def || def.role !== p.role) return { ok: false };
    if (p.sec) return { ok: false, msg: 'すでに' + E.SEC[p.sec.t].n + 'を取っています' };
    if ((p.cd.sec || 0) > G.week) return { ok: false, msg: 'この話を蒸し返すには早すぎます(あと' + (p.cd.sec - G.week) + '週)' };
    E.sga(def.cost);
    if (E.rnd() < E.secProb(p, t)) {
      p.sec = { t, w: G.week, r: +(t === 'coll' ? E.rf(0.4, 0.6) : t === 'guar' ? E.rf(0.18, 0.32) : E.rf(0.65, 0.8)).toFixed(2) };
      p.rel = Math.max(0, p.rel - 4);
      return { ok: true, got: true, msg: p.name + 'が' + def.n + 'に応じた' };
    }
    p.cd.sec = G.week + 24; p.rel = Math.max(0, p.rel - (p.scale >= 4 ? 8 : 5));
    return { ok: true, got: false, msg: p.name + 'は' + def.n + 'を断った' + (p.scale >= 4 ? '。「当社にそれを求めるのか」と不快そうだ' : '。「出せるものがない」の一点張りだ') };
  };
  const _reasonableLimit = E.reasonableLimit;
  E.reasonableLimit = function (p) { const v = _reasonableLimit(p); return p.sec && v > 0 ? Math.round(v * E.SEC[p.sec.t].f / 100) * 100 : v; };
  const _limitBasis = E.limitBasis;
  E.limitBasis = function (p) { const n = _limitBasis(p); if (p.sec) n.push('保全: ' + E.SEC[p.sec.t].n + 'を取ってあるので、適正額を上乗せしています。'); return n; };
  // 焦げ付いた売掛金は、貸倒れや法的措置の前に、まず保証・担保から取る
  const _collectAct = E.collectAct;
  E.collectAct = function (id, act, staffId) {
    const d = E.DL(id), C = d ? E.P(d.cuid) : null;
    if (d && C && C.sec && C.sec.t !== 'bond' && (act === 'writeoff' || act === 'legal') && d.ar > 0.5 && !d.secUsed) {
      const got = d.ar * C.sec.r;
      E.cash(got, d); d.ar -= got; d.secUsed = true; d.tags.sec = 1;
      E.dlog(d, (C.sec.t === 'coll' ? '担保を処分して ' : '保証人から ') + E.yen(got) + ' を回収', 'good');
    }
    return _collectAct(id, act, staffId);
  };
  // 前払いした仕入先が倒れたら、返還保証で銀行から取り戻す
  const _partnerFail = E.partnerFail;
  E.partnerFail = function (p, kind) {
    const pre = [];
    if (p.sec && p.sec.t === 'bond' && p.status !== 'bankrupt' && p.status !== 'vanished') {
      E.G.deals.forEach(d => { if (d.sid === p.id && (d.phase === 'prod' || d.phase === 'inspect') && d.paidS > 0) pre.push({ d, amt: d.paidS }); });
    }
    _partnerFail(p, kind);
    pre.forEach(x => {
      const rec = x.amt * p.sec.r;
      E.cash(rec, x.d); E.post(x.d, 'recover', rec); x.d.tags.sec = 1;
      E.dlog(x.d, '前払金の返還保証により、銀行から ' + E.yen(rec) + ' を回収', 'good');
      E.wl(x.d.name + ': 返還保証で前払金 ' + E.yen(rec) + ' を取り戻した', 'good', { d: x.d.id });
    });
  };

  /* ====================================================================
     取引先への貸付(商社金融)
     ==================================================================== */
  E.genLoanReq = function () {
    const G = E.G;
    const ps = G.partners.filter(p => p.status === 'active' && p.rel >= 40 && p.st.deals >= 2 && (p.cd.loan || 0) <= G.week && !G.loans.some(l => l.pid === p.id && l.st === 'open'));
    if (!ps.length) return null;
    const p = ps[E.wpick(ps.map(x => 1 + Math.max(0, 60 - x.h.health) / 15))];
    const amt = Math.max(300, Math.min(Math.round(E.rank().limAuth * 0.5 / 100) * 100, Math.round(D.SCALE[p.scale].m * 1200 * E.rf(0.6, 1.4) / 100) * 100));
    const weeks = E.pick([12, 16, 24]), rate = +(0.06 + (D.CTRY[p.country].risk - 1) * 0.01 + E.rf(0, 0.02)).toFixed(3);
    p.cd.loan = G.week + 30;
    return E.ev('LOANREQ', { pid: p.id, amt, weeks, rate, why: E.pick(['設備の更新', '原料の買い付け', '運転資金', '新しい倉庫の建設']) });
  };
  E.loanInt = x => Math.round(x.amt * x.rate * x.weeks / 48);
  function loanDefault(l, p) {
    const G = E.G, rec = l.sec ? l.amt * 0.6 : (p && p.status === 'bankrupt' ? l.amt * E.rf(0.03, 0.1) : 0), loss = l.amt - rec;
    G.cash += rec; G.fy.bad += loss; G.stats.badDebt += loss; l.st = 'lost'; l.rec = rec; l.wEnd = G.week;
    E.repUp(-1);
    if (p && E.pOK(p)) { p.status = 'blocked'; p.limit = 0; }
    E.wl((p ? p.name : '貸付先') + 'への貸付金が焦げ付いた。' + (rec > 0.5 ? (l.sec ? '担保を処分して ' : '配当で ') + E.yen(rec) + ' を回収、' : '') + E.yen(loss) + ' の貸倒れ', 'bad', p ? { p: p.id } : null);
  }
  function tickLoans() {
    const G = E.G;
    G.loans.forEach(l => {
      if (l.st !== 'open') return;
      const p = E.P(l.pid);
      if (!p || p.status === 'bankrupt' || p.status === 'vanished') return loanDefault(l, p);
      if (G.week < l.due) return;
      const h = p.h.health;
      if (h >= 40 || E.rnd() < h / 60) {
        G.cash += l.amt + l.int; G.fy.other += l.int; l.st = 'paid'; l.wEnd = G.week; p.rel = Math.min(100, p.rel + 2);
        E.wl(p.name + 'が貸付金 ' + E.yen(l.amt) + ' と利息 ' + E.yen(l.int) + ' を返済した', 'good', { p: p.id });
      } else if (!l.ext) {
        l.ext = true; l.due = G.week + 8; l.int = Math.round(l.int * 1.3); p.alert = { w: G.week, lv: 1 };
        E.wl(p.name + 'が、貸付金の返済を8週待ってほしいと言ってきた', 'warn', { p: p.id });
      } else loanDefault(l, p);
    });
    G.loans = G.loans.filter(l => l.st === 'open' || G.week - (l.wEnd || 0) < 48);
  }

  /* ====================================================================
     入札
     ==================================================================== */
  const SZW = [0, 1, 2, 4, 7, 10, 14];
  E.tenderPrep = t => 20 + E.transit('JP', t.country) * 10;
  E.tenderIntelCost = () => 15 * [0, 1, 2, 4, 8, 12][E.G.rank];
  E.genTender = function () {
    const G = E.G, open = D.COMMS.filter(c => E.catOpen(c.cat));
    const mine = open.filter(c => G.partners.some(p => E.pOK(p) && p.role === 'S' && p.pol !== 'no' && p.items.some(i => i.cid === c.id)));
    const c = E.pick(mine.length && E.rnd() < 0.75 ? mine : open);
    const ks = D.COUNTRIES.filter(k => !D.RX[k.id] && !D.SX[k.id] && k.size >= 2 && k.buys.includes(c.id));
    if (!ks.length) return null;
    const k = ks[E.wpick(ks.map(x => SZW[x.size] * (x.id === 'JP' ? 0.6 : E.hasOffice(x.id) ? 3 : 1)))];
    const kind = k.id === 'JP' ? 'corp' : (E.rnd() < 0.6 ? 'gov' : 'corp');
    const sc = Math.min(5, G.rank + 2, k.size <= 2 ? 3 : k.size === 3 ? 4 : 5), n = E.ri(2, 5);
    const qty = E.niceQty(c.lot * D.SCALE[sc].m * E.rf(0.35, 0.8));
    const m = G.px[c.id].p, fr = c.fr * E.typW(c.id, k.id) / 100, mfc = D.CATS[c.cat].mf * D.SCALE_MF[sc];
    const t = {
      id: G.nid++, cid: c.id, country: k.id, kind, sc, qty, n, st: 'open', w0: G.week, until: G.week + E.ri(3, 5),
      name: kind === 'gov' ? k.n + ' 政府調達庁' : E.genName(k.id, c.cat, c.id),
      payC: k.id === 'JP' ? 'open60' : (kind === 'gov' && k.risk <= 2 ? 'open60' : 'lc'),
      fr, h: { k: 1 + fr + mfc * E.rf(0.012, 0.055) * (1 - 0.07 * (n - 2)) }, // 競合の最安値は、締切時点の相場×k
      low: null,
      grace: 3, bid: null, intel: null, skip: false
    };
    G.tenders.push(t);
    E.wl('入札の公告: ' + t.name + 'が' + c.n + ' ' + E.qty(c, qty) + ' を調達する(締切 ' + E.dateShort(t.until) + ')', 'info', { tab: 'deals', sub: 'props' });
    return t;
  };
  E.tenderRef = t => E.G.px[t.cid].p * (1 + t.fr); // いまの相場に標準的な運賃を足した目安
  E.tenderIntelNow = t => (t.intel ? { lo: t.intel.lo * E.G.px[t.cid].p, hi: t.intel.hi * E.G.px[t.cid].p } : null);
  E.tenderSuppliers = function (t) {
    return E.G.partners.filter(p => E.pOK(p) && p.role === 'S' && p.pol !== 'no' && p.items.some(i => i.cid === t.cid))
      .map(p => { const q = E.quote(p, t.cid); return { p, q, cap: q.qty * 3 >= t.qty }; });
  };
  // 買い手はまだ取引先リストにいないので、仮の相手を置いて収支を出す
  E.tenderEst = function (t, o) {
    const G = E.G, S = E.P(o.sid); if (!S) return null;
    const qs = E.quote(S, t.cid); if (!qs) return null;
    const tmp = { id: -1, country: t.country, role: 'C', scale: t.sc, items: [], rel: 0, h: {}, inv: {}, pol: 'ok', status: 'active', limit: 0, name: t.name };
    G.partners.push(tmp);
    try {
      const payS = ['lc', 'after', 'advance'].find(x => !E.termOK({ sid: S.id, cuid: -1 }, 'S', x)) || 'advance';
      const pl = {
        cid: t.cid, sid: S.id, cuid: -1, qty: t.qty, maxQty: t.qty, buyPrice: o.buy != null ? o.buy : qs.price, sellPrice: o.unit / D.PAYC[t.payC].f,
        negoS: 2, negoC: 2, payS, payC: t.payC, inco: 'FOB', deadline: 'std', hedge: !!o.hedge, tradeIns: false, cl: { fm: false, arb: false, ret: false }, staffId: null, mkt: G.px[t.cid].p, w: G.week
      };
      const est = E.planCalc(pl), perf = est.sell * 0.003; // 履行保証の保証料
      est.exp += perf; est.net -= perf; est.margin = est.sell > 0 ? est.net / est.sell : 0; est.perfFee = perf;
      return { pl, est, payS, quote: qs.price };
    } finally { G.partners.pop(); }
  };
  // 狙う利益率から札の単価を逆算する
  E.tenderUnitFor = function (t, o, m) {
    let u = E.tenderRef(t);
    for (let i = 0; i < 4; i++) {
      const r = E.tenderEst(t, Object.assign({}, o, { unit: u })); if (!r) return null;
      u = u * ((r.est.sell - r.est.net) / (1 - m)) / r.est.sell;
    }
    return u;
  };
  E.TENDER_M = [0.005, 0.01, 0.015, 0.02, 0.03, 0.04, 0.05, 0.06, 0.08, 0.1, 0.12];
  E.tenderIntel = function (tid) {
    const G = E.G, t = G.tenders.find(x => x.id === tid);
    if (!t || t.st !== 'open') return { ok: false };
    if (t.intel) return { ok: false, msg: 'すでに探ってあります' };
    const best = Math.max.apply(null, G.staff.map(s => s.st.sales));
    const mfc = D.CATS[D.COMM[t.cid].cat].mf * D.SCALE_MF[t.sc];
    const err = Math.max(0.004, mfc * (0.035 - best * 0.0002)) * (E.hasOffice(t.country) ? 0.5 : 1);
    E.sga(E.tenderIntelCost());
    const mid = t.h.k * (1 + E.gauss() * err * 0.8); // 見立ての中心そのものがずれることもある
    t.intel = { lo: mid * (1 - err), hi: mid * (1 + err) };
    return { ok: true };
  };
  E.bidTender = function (tid, o) {
    const G = E.G, t = G.tenders.find(x => x.id === tid);
    if (!t || t.st !== 'open' || G.week > t.until) return { ok: false, msg: 'この入札は締め切られました' };
    const S = E.P(o.sid);
    if (!E.pOK(S) || S.pol === 'no' || S.role !== 'S') return { ok: false, msg: '仕入先を選んでください' };
    const qs = E.quote(S, t.cid);
    if (!qs) return { ok: false, msg: 'この仕入先は扱っていません' };
    if (qs.qty * 3 < t.qty) return { ok: false, msg: S.name + 'の供給力では、この数量をまかなえません' };
    if (!(o.unit > 0)) return { ok: false, msg: '札の値段を決めてください' };
    if (o.firm && S.rel < 40) return { ok: false, msg: '確定見積りを出してもらうには、関係40以上が必要です' };
    const r = E.tenderEst(t, { sid: S.id, unit: o.unit, hedge: o.hedge }), est = r.est, rk = E.rank();
    if (r.payS === 'advance' && (E.invCount(S) === 0 || E.exposure(S) + est.expS > (S.limit || 0) * 1.001)) return { ok: false, msg: S.name + 'は前払いを求めています。前払いの与信枠が足りません' };
    if (est.sell > rk.dealAuth) { // 権限を超える応札は、審査部の事前承認が要る
      const why = E.invCount(S) === 0 ? '仕入先の信用調査が1つもない' : !S.inv.comp ? '仕入先のコンプライアンスチェックが済んでいない' : E.sevFlag(S) ? '仕入先に重大な懸念がある' : est.margin < 0.015 ? '利益率が1.5%に届かない' : null;
      if (why) return { ok: false, rejected: true, msg: '審査部が応札を認めなかった。契約額があなたの決裁権限(' + E.yen(rk.dealAuth) + ')を超えており、' + why + '。' };
    }
    const bond = Math.round(est.sell * 0.01), prep = t.bid ? 0 : E.tenderPrep(t), back = t.bid ? t.bid.bond : 0;
    if (est.buy + est.exp > E.fundsFree() + back) return { ok: false, msg: '資金繰りがつきません。落札すると仕入れに ' + E.yen(est.buy) + ' が要ります' };
    if (G.cash + G.line + back < bond + prep) return { ok: false, msg: '入札保証金 ' + E.yen(bond) + ' を積めません' };
    G.cash += back; E.sga(prep); G.cash -= bond;
    const you = G.staff.find(s => s.you);
    t.bid = { sid: S.id, unit: o.unit, firm: !!o.firm, buy: o.firm ? qs.price : null, hedge: !!o.hedge, bond, w: G.week, staffId: o.staffId || you.id, m: est.margin, by: est.sell > rk.dealAuth ? 'shinsa' : 'self' };
    t.skip = false;
    return { ok: true, bond, prep, by: t.bid.by };
  };
  E.unbidTender = function (tid) {
    const G = E.G, t = G.tenders.find(x => x.id === tid);
    if (!t || t.st !== 'open' || !t.bid) return { ok: false };
    G.cash += t.bid.bond; t.bid = null;
    return { ok: true };
  };
  E.skipTender = function (tid) { const t = E.G.tenders.find(x => x.id === tid); if (!t) return { ok: false }; t.skip = true; return { ok: true }; };

  function closeTender(t) {
    const G = E.G;
    t.cw = G.week;
    if (!t.bid) { t.st = 'void'; return; }
    const b = t.bid, S = E.P(b.sid);
    const adj = 1 + E.clamp((G.rep - 50) / 50, -1, 1) * 0.008; // 実績の評価で、わずかに有利・不利が付く
    const ph = G.px[t.cid].h, mClose = G.week === t.until + 1 && ph.length > 1 ? ph[ph.length - 2] : G.px[t.cid].p; // 競合は締切の週の相場で札を入れる
    t.low = t.h.k * mClose;
    if (b.unit > t.low * adj) { G.cash += b.bond; t.st = 'lost'; E.ev('TENDERRES', { tid: t.id, win: false }); return; }
    if (!E.pOK(S) || S.pol === 'no' || !E.quote(S, t.cid)) { // 落札したのに仕入先を失っている
      G.fy.exp += b.bond; E.repUp(-3); t.st = 'lost'; t.dropped = true;
      E.ev('TENDERRES', { tid: t.id, win: true, fail: true }); return;
    }
    t.st = 'award';
    E.ev('TENDERRES', { tid: t.id, win: true });
  }
  // 落札した入札の、いまの見積りでの収支
  E.tenderAwardEst = function (t) { const b = t.bid; return E.tenderEst(t, { sid: b.sid, unit: b.unit, hedge: b.hedge, buy: b.firm ? b.buy : null }); };
  E.declineTender = function (t) {
    const G = E.G;
    G.fy.exp += t.bid.bond; E.repUp(-2); t.st = 'lost'; t.declined = true;
    return { msg: '落札を辞退した。入札保証金 ' + E.yen(t.bid.bond) + ' は没収された', kind: 'warn' };
  };
  E.awardTender = function (t) {
    const G = E.G, c = D.COMM[t.cid], k = D.CTRY[t.country], b = t.bid, S = E.P(b.sid);
    if (!E.pOK(S) || !E.quote(S, t.cid)) return E.declineTender(t);
    G.cash += b.bond;
    // 発注者を取引先に加える。政府や大手の指名先なので、素性の確認は済んでいる扱い
    let C = t.kind === 'gov' ? G.partners.find(p => p.gov && p.country === t.country && E.pOK(p)) : null;
    if (!C) {
      C = E.genPartner({ role: 'C', cid: t.cid, country: t.country, clean: true, scale: t.sc, bias: { health: 15, integ: 15 }, rel: 20, src: '入札で落札' });
      C.name = t.name;
      if (t.kind === 'gov') { C.gov = true; C.h.health = E.clamp(96 - k.risk * 9, 45, 95); C.h.trend = 0; C.h.integ = 80; }
    }
    let it = C.items.find(i => i.cid === t.cid);
    if (!it) { it = { cid: t.cid, f: 1.03, qty: t.qty }; C.items.push(it); }
    it.qty = Math.max(it.qty, t.qty);
    C.status = 'active'; C.pol = 'ok'; C.isNew = false;
    if (!C.inv.comp) E.doInv(C, 'comp', null);
    if (!C.inv.agency) E.doInv(C, 'agency', null);
    C.unread = false;
    const qs = E.quote(S, t.cid), you = G.staff.find(s => s.you), st = E.S(b.staffId) || you;
    const payS = ['lc', 'after', 'advance'].find(x => !E.termOK({ sid: S.id, cuid: C.id }, 'S', x)) || 'advance';
    const pl = {
      cid: t.cid, sid: S.id, cuid: C.id, qty: t.qty, maxQty: t.qty, buyPrice: b.firm ? b.buy : qs.price, sellPrice: b.unit / D.PAYC[t.payC].f,
      negoS: 2, negoC: 2, payS, payC: t.payC, inco: 'FOB', deadline: 'std', hedge: b.hedge, tradeIns: false, cl: { fm: false, arb: false, ret: false },
      staffId: st.id, mkt: G.px[t.cid].p, w: G.week, tender: t.id
    };
    const est = E.planCalc(pl);
    if (t.payC !== 'lc') { C.rating = C.inv.agency.grade || 'B'; C.limit = Math.max(C.limit || 0, Math.ceil((E.exposure(C) + est.sell) * 1.1 / 100) * 100); C.limW = G.week; }
    const d = E.makeDeal(pl, est, b.by);
    const tr = E.transit(S.country, C.country);
    d.tender = { id: t.id, perf: est.sell * 0.05, due: G.week + c.lead + tr + 2 + t.grace, done: false };
    E.payExp(d, 'lc', est.sell * 0.003);
    E.dlog(d, '入札で落札。契約額の5%の履行保証を差し入れた(履行期限 ' + E.dateShort(d.tender.due) + ')', 'good');
    t.st = 'won'; t.did = d.id; t.net = est.net - est.sell * 0.003;
    E.repUp(1);
    return { msg: t.name + 'と契約を結んだ。履行期限は' + E.dateShort(d.tender.due) + '。すぐ発注しよう', kind: 'good', deal: d.id };
  };
  function tickTenders() {
    const G = E.G;
    G.tenders.forEach(t => { if (t.st === 'open' && G.week > t.until) closeTender(t); });
    G.tenders = G.tenders.filter(t => t.st === 'open' || t.st === 'award' || (t.st !== 'void' && G.week - t.cw < 24));
    const nOff = Object.keys(G.offices).length, open = G.tenders.filter(t => t.st === 'open').length;
    if (G.week >= 6 && open < 2 + Math.min(2, nOff) && E.rnd() < 0.07 + 0.03 * Math.min(4, nOff)) E.genTender();
    // 落札した案件の履行保証: 届けられないか、期限に3週以上遅れると没収
    G.deals.forEach(d => {
      const x = d.tender; if (!x || x.done) return;
      const dead = d.phase === 'cancelled' || d.tags.aborted || d.tags.supFail;
      if (!dead && d.wDeliv == null) return;
      x.done = true;
      if (dead || d.wDeliv - x.due >= 3) {
        G.cash -= x.perf; E.post(d, 'penalty', x.perf); d.tags.perf = 1; E.repUp(-3);
        E.dlog(d, (dead ? '契約を履行できず' : '履行期限に' + (d.wDeliv - x.due) + '週遅れ') + '、履行保証 ' + E.yen(x.perf) + ' を没収された', 'bad');
        E.wl(d.name + ': 履行保証 ' + E.yen(x.perf) + ' を没収された', 'bad', { d: d.id });
      } else { E.repUp(1.5); E.dlog(d, '期限内に履行。履行保証は解除された', 'good'); }
    });
  }

  /* ====================================================================
     長期契約
     ==================================================================== */
  E.ctWhyNot = p => !E.pOK(p) ? '取引できない相手' : (p.pol === 'no' || p.pol === 'new') ? '取引の方針をまだ決めていない' : p.st.deals < 1 ? '取引の実績がない' : p.rel < 45 ? '関係45以上が必要(いま' + Math.round(p.rel) + ')' : null;
  E.ctBusy = (p, cid) => E.G.cts.some(c => c.st === 'on' && c.cid === cid && (c.sid === p.id || c.cuid === p.id));
  E.ctOrder = function (cid, careful) {
    const c = D.COMM[cid];
    return careful ? { spec: c.qs >= 0.7 ? 'detail' : 'std', penalty: true, inspect: c.qs >= 0.6 || c.cat === 'food', ship: 'std', cargoIns: true, sup: 1, lic: true, epa: true }
      : { spec: 'std', penalty: false, inspect: false, ship: 'std', cargoIns: true, sup: 1, lic: true, epa: true };
  };
  // 数量を約束する代わりに仕入値は0.5%下がり、売値は1%譲る。固定価格なら売値は譲らずに済む
  E.ctPlan = function (o) {
    const pl = E.newPlan(o.cid, o.sid, o.cuid); if (!pl) return null;
    pl.qty = Math.max(1, o.qtyF >= 1 ? pl.maxQty : E.niceQty(pl.maxQty * o.qtyF));
    pl.buyPrice *= 0.995; pl.sellPrice *= (o.price === 'fix' ? 1 : 0.99);
    if (o.payS) pl.payS = o.payS;
    if (o.payC) pl.payC = o.payC;
    pl.hedge = !!o.hedge; pl.tradeIns = !!o.tradeIns; pl.negoS = pl.negoC = 2;
    if (o.staffId) pl.staffId = o.staffId;
    return pl;
  };
  E.ctMinIv = est => est.delivery + 3;
  E.signContract = function (o) {
    const G = E.G, S = E.P(o.sid), C = E.P(o.cuid);
    if (!S || !C) return { ok: false, msg: '仕入先と販売先を選んでください' };
    const w1 = E.ctWhyNot(S), w2 = E.ctWhyNot(C);
    if (w1 || w2) return { ok: false, msg: (w1 ? S.name : C.name) + ': ' + (w1 || w2) };
    if (E.ctBusy(S, o.cid) || E.ctBusy(C, o.cid)) return { ok: false, msg: 'この商材では、どちらかの相手とすでに長期契約を結んでいます' };
    const pl = E.ctPlan(o); if (!pl) return { ok: false };
    const t1 = E.termOK(pl, 'S', pl.payS), t2 = E.termOK(pl, 'C', pl.payC);
    if (t1 || t2) return { ok: false, msg: '支払条件を相手が受けません(' + (t1 || t2) + ')' };
    const est = E.planCalc(pl), iss = E.audit(pl);
    if (pl.tradeIns && est.open && E.insOK(C)) return { ok: false, msg: '貿易保険を付けられません(' + E.insOK(C) + ')' };
    if (iss.some(i => i.c === 'C_LIMIT' || i.c === 'S_ADV')) return { ok: false, msg: '1回分の出荷が与信限度額に収まりません。限度額を上げるか、L/C・前受けにしてください' };
    if (iss.some(i => i.c === 'FUND')) return { ok: false, msg: '資金繰りがつきません。1回分の仕入代金を払えません' };
    if (est.net <= 0) return { ok: false, msg: '1回あたりの収支が赤字です' };
    const n = E.clamp(Math.round(o.n || 4), 2, 12), iv = Math.max(E.ctMinIv(est), Math.round(o.iv || 0));
    const by = est.sell * n <= E.rank().dealAuth * 3 ? 'self' : 'shinsa';
    if (by === 'shinsa' && !E.judge(iss).ok) { G.stats.rejects++; return { ok: false, rejected: true, issues: iss }; }
    const m0 = G.px[o.cid].p;
    const ct = {
      id: G.nid++, cid: o.cid, sid: S.id, cuid: C.id, qty: pl.qty, n, done: 0, iv, next: G.week + 1, price: o.price === 'fix' ? 'fix' : 'link',
      sR: pl.buyPrice / m0, cR: pl.sellPrice / m0, fixC: pl.sellPrice, m0, hedge: null,
      payS: pl.payS, payC: pl.payC, fxh: pl.hedge, tradeIns: pl.tradeIns, staffId: pl.staffId, careful: !!o.careful, order: E.ctOrder(o.cid, !!o.careful),
      st: 'on', w0: G.week, fails: 0, pen: 0, deals: [], by, sell0: est.sell, net0: est.net
    };
    G.cts.push(ct);
    S.rel = Math.min(100, S.rel + 3); C.rel = Math.min(100, C.rel + 3);
    [S, C].forEach(x => { if (x.status === 'lead') x.status = 'active'; });
    return { ok: true, by, ct, issues: iss };
  };
  function ctEnd(ct, st, msg) {
    const G = E.G, S = E.P(ct.sid), C = E.P(ct.cuid), c = D.COMM[ct.cid];
    ct.st = st; ct.wEnd = G.week;
    if (st === 'end') {
      [S, C].forEach(p => { if (p) p.rel = Math.min(100, p.rel + 5); });
      E.repUp(1.5);
      E.wl('長期契約: ' + c.n + 'の全' + ct.n + '回の出荷を手配し終えた。更新するなら、あらためて結ぶ', 'good', { tab: 'deals' });
    } else E.wl(msg, 'bad', { tab: 'deals' });
  }
  function ctFail(ct, est, why) {
    const G = E.G, pen = est.sell * 0.02;
    G.cash -= pen; G.fy.exp += pen; ct.pen += pen; ct.fails++; ct.done++; ct.next = G.week + ct.iv;
    [E.P(ct.sid), E.P(ct.cuid)].forEach(p => { if (p) p.rel = Math.max(0, p.rel - 5); });
    E.wl('長期契約: ' + why + '、' + D.COMM[ct.cid].n + 'の第' + ct.done + '回を出荷できなかった。違約金 ' + E.yen(pen), 'bad', { tab: 'deals' });
    if (ct.fails >= 2) { E.repUp(-2); return ctEnd(ct, 'void', '長期契約: 不履行が重なり、' + D.COMM[ct.cid].n + 'の契約を相手から打ち切られた'); }
    if (ct.done >= ct.n) ctEnd(ct, 'end');
  }
  // 次の出荷の中身。連動なら売りも買いもその週の相場で、固定なら売値は契約時のまま
  E.ctPl = function (ct) {
    const G = E.G, pl = E.newPlan(ct.cid, ct.sid, ct.cuid); if (!pl) return null;
    const m = G.px[ct.cid].p;
    pl.qty = ct.qty; pl.maxQty = Math.max(pl.maxQty, ct.qty);
    pl.buyPrice = ct.sR * (ct.hedge ? ct.hedge.m : m);
    pl.sellPrice = ct.price === 'fix' ? ct.fixC : ct.cR * m;
    pl.payS = ct.payS; pl.payC = ct.payC; pl.hedge = ct.fxh; pl.tradeIns = ct.tradeIns; pl.negoS = pl.negoC = 2; pl.ct = ct.id;
    return pl;
  };
  E.ctPreview = function (ct) { const pl = E.pOK(E.P(ct.sid)) && E.pOK(E.P(ct.cuid)) ? E.ctPl(ct) : null; if (!pl) return null; const est = E.planCalc(pl); if (ct.hedge) { est.net -= est.buy * 0.01; } return est; };
  function ctShip(ct) {
    const G = E.G, S = E.P(ct.sid), C = E.P(ct.cuid), c = D.COMM[ct.cid];
    const okS = E.pOK(S) && S.pol !== 'no', okC = E.pOK(C) && C.pol !== 'no';
    if (!okS || !okC) return ctEnd(ct, 'void', '長期契約: ' + ((okS ? C : S) ? (okS ? C : S).name : '相手先') + 'と取引できなくなり、' + c.n + 'の契約は終わった');
    const pl = E.ctPl(ct);
    if (!pl) return ctEnd(ct, 'void', '長期契約: 相手が' + c.n + 'の取り扱いをやめ、契約は終わった');
    const you = G.staff.find(x => x.you);
    let s = E.S(ct.staffId) || you;
    if (E.load(s) >= E.cap(s)) { const alt = G.staff.find(x => E.load(x) < E.cap(x) && !(E.busy(x) && E.busy(x).kind === 'second')); if (alt) s = alt; }
    pl.staffId = s.id;
    let est = E.planCalc(pl);
    if (pl.tradeIns && est.open && E.insOK(C)) { pl.tradeIns = false; est = E.planCalc(pl); }
    if (est.open && E.exposure(C) + est.expC > (C.limit || 0) * 1.001) return ctFail(ct, est, C.name + 'の与信枠が足りず');
    if (pl.payS === 'advance' && E.exposure(S) + est.expS > (S.limit || 0) * 1.001) return ctFail(ct, est, S.name + 'への前払いの枠が足りず');
    if (est.buy + est.exp > E.fundsFree()) return ctFail(ct, est, '資金繰りがつかず');
    const d = E.makeDeal(pl, est, 'self');
    d.ct = ct.id; d.deleg = !s.you;
    const r = E.placeOrder(d.id, ct.order);
    if (!r.ok) { if (d.phase !== 'cancelled') E.cancelDeal(d, '長期契約の出荷を手配できなかった'); return ctFail(ct, est, '発注の資金が足りず'); }
    if (ct.hedge) E.payExp(d, 'hedge', est.buy * 0.01);
    ct.done++; ct.deals.push(d.id); ct.next = G.week + ct.iv;
    E.dlog(d, '長期契約の第' + ct.done + '回(全' + ct.n + '回)。発注まで自動で手配した');
    E.wl('長期契約: ' + c.n + 'の第' + ct.done + '回を発注した(見込み利益 ' + E.yen(d.planNet, true) + ')', d.planNet >= 0 ? 'info' : 'warn', { d: d.id });
    if (ct.done >= ct.n) ctEnd(ct, 'end');
  }
  E.ctNet = ct => ct.deals.reduce((a, id) => { const d = E.DL(id); return a + (d ? E.dealNet(d) : 0); }, 0) - (ct.pen || 0);
  E.ctCancelCost = ct => ct.sell0 * Math.max(0, ct.n - ct.done) * 0.03;
  E.cancelContract = function (id) {
    const G = E.G, ct = G.cts.find(x => x.id === id);
    if (!ct || ct.st !== 'on') return { ok: false };
    const pen = E.ctCancelCost(ct);
    G.cash -= pen; G.fy.exp += pen; ct.pen += pen; ct.st = 'cancel'; ct.wEnd = G.week;
    [E.P(ct.sid), E.P(ct.cuid)].forEach(p => { if (p) p.rel = Math.max(0, p.rel - 8); });
    E.repUp(-1);
    return { ok: true, pen };
  };
  // 固定価格の契約で、残りの仕入値をいまの相場に固定する(商品先物でのヘッジ)
  E.ctHedge = function (id) {
    const G = E.G, ct = G.cts.find(x => x.id === id);
    if (!ct || ct.st !== 'on' || ct.price !== 'fix') return { ok: false };
    if (ct.hedge) return { ok: false, msg: 'すでにヘッジしています' };
    ct.hedge = { m: G.px[ct.cid].p, w: G.week };
    return { ok: true };
  };
  function tickContracts() {
    const G = E.G;
    G.cts.slice().forEach(ct => { if (ct.st === 'on' && G.week >= ct.next) ctShip(ct); });
    // 契約どおりに進んだ出荷は、レビューも定型で済ませる
    G.deals.forEach(d => {
      if (!d.ct || d.phase !== 'review') return;
      const r = E.reviewData(d);
      if ('SAB'.indexOf(r.rank) >= 0) { E.finishReview(d.id, r.options[0].k); d.rev.auto = true; }
    });
    G.cts = G.cts.filter(ct => ct.st === 'on' || G.week - (ct.wEnd || 0) < 48);
  }

  /* ====================================================================
     投資先の経営(出向・増産投資)
     ==================================================================== */
  E.invSecond = v => E.G.tasks.find(t => t.kind === 'second' && t.inv === v.id) || null;
  E.second = function (invId, staffId) {
    const G = E.G, v = G.invs.find(x => x.id === invId), s = E.S(staffId);
    if (!v || v.phase === 'sold') return { ok: false };
    if (!s) return { ok: false, msg: '出向させる社員を選んでください' };
    if (s.you) return { ok: false, msg: 'あなた自身は出向できません。部下を選んでください' };
    if (E.busy(s)) return { ok: false, msg: s.name + 'はいま手が離せません' };
    if (E.load(s) > 0) return { ok: false, msg: s.name + 'は案件を抱えています。先に担当を替えてください' };
    if (E.invSecond(v)) return { ok: false, msg: 'すでに出向者がいます' };
    G.tasks.push({ id: G.nid++, kind: 'second', inv: v.id, staffId: s.id, left: 99999, w0: G.week });
    return { ok: true };
  };
  E.recall = function (invId) { const G = E.G; G.tasks = G.tasks.filter(t => !(t.kind === 'second' && t.inv === invId)); return { ok: true }; };
  const _taskLabel = E.taskLabel;
  E.taskLabel = function (t) { if (t.kind === 'second') { const v = E.G.invs.find(x => x.id === t.inv); return (v ? v.name : '投資先') + 'へ出向'; } return _taskLabel(t); };
  E.taskLeft = t => (t.kind === 'second' ? '' : '(あと' + t.left + '週)');
  E.invYield = v => (v.hist.length && v.book > 0 ? v.hist.reduce((a, b) => a + b, 0) / v.hist.length * 4 / v.book : null);
  E.expandCost = v => Math.round(v.cost * 0.3 / 100) * 100;
  E.expandInv = function (invId) {
    const G = E.G, v = G.invs.find(x => x.id === invId);
    if (!v || v.phase !== 'op') return { ok: false, msg: '操業中の事業だけ増産できます' };
    if (v.exp) return { ok: false, msg: '増産設備を建設中です' };
    if ((v.nExp || 0) >= 2) return { ok: false, msg: 'これ以上は敷地も市場も広げられません' };
    if (v.hist.length < 2) return { ok: false, msg: '操業を始めて半年は、数字を見てからにしましょう' };
    const amt = E.expandCost(v), rk = E.rank(), self = amt <= rk.invAuth, y = E.invYield(v), hd = E.hurdle(v);
    if (G.cash + G.line < amt) return { ok: false, msg: '資金が足りません(' + E.yen(amt) + ' が必要)' };
    if (!self && y < hd) return { ok: false, rejected: true, msg: '投資委員会は否決した。直近の利回り(年' + (y * 100).toFixed(1) + '%)がハードルレート(年' + (hd * 100).toFixed(1) + '%)に届かない事業に、追加の資金は出せない。' };
    G.cash -= amt; v.exp = { left: 12, amt };
    return { ok: true, by: self ? 'self' : 'committee', warn: y < hd, amt };
  };
  function tickInv4() {
    const G = E.G;
    G.tasks = G.tasks.filter(t => t.kind !== 'second' || (E.S(t.staffId) && G.invs.some(v => v.id === t.inv && v.phase !== 'sold')));
    G.invs.forEach(v => {
      if (v.exp) {
        v.exp.left--;
        if (v.exp.left <= 0) {
          v.book += v.exp.amt; v.cost += v.exp.amt; v.paid += v.exp.amt; v.nExp = (v.nExp || 0) + 1; v.exp = null;
          E.wl(v.name + 'の増産設備が完成した。次の四半期から取込利益が増える', 'good', { tab: 'deals', sub: 'inv' });
        }
      }
      const t = E.invSecond(v), s = t ? E.S(t.staffId) : null;
      if (s && v.phase === 'op' && v.nextPay === G.week + 12) { // 取込利益が出た週に、出向者の働きを反映する
        const up = 0.015 + s.st.pm * 0.0004;
        if ((v.fUp || 0) < 0.3) { v.h.f = +(v.h.f + up).toFixed(3); v.fUp = +((v.fUp || 0) + up).toFixed(3); }
        E.grow(s, 'pm', 1.2); E.grow(s, 'lang', 0.6);
      }
    });
  }

  /* ====================================================================
     事案の表示と対応(このファイルで足した分)
     ==================================================================== */
  const VIEW = {
    LOANREQ: function (ev) {
      const x = ev.d, p = E.P(x.pid), int = E.loanInt(x);
      return {
        kind: 'warn', title: '取引先から融資の相談',
        body: p.name + 'が、' + x.why + 'のために ' + E.yen(x.amt) + ' を' + x.weeks + '週貸してほしいと言ってきた。金利は年' + (x.rate * 100).toFixed(1) + '%、利息は ' + E.yen(int) + '。銀行より先に商社へ頼んできたことを、どう読むか。',
        opts: [
          { l: '断る', h: '関係が少し冷える' },
          { l: '無担保で貸す', h: '関係が深まる。返ってこなければ全額が損失になる' },
          { l: '担保を取って貸す', h: '登記の費用 30万円。相手が嫌がれば話は流れる。焦げ付いても6割は戻る' }
        ]
      };
    },
    TENDERRES: function (ev) {
      const G = E.G, x = ev.d, t = G.tenders.find(k => k.id === x.tid);
      if (!t) return { kind: 'info', title: '入札の結果', body: '結果が出た。', opts: [{ l: '確認した' }] };
      const c = D.COMM[t.cid], mine = E.usd(t.bid.unit) + '/' + c.unit, low = E.usd(t.low) + '/' + c.unit;
      if (x.fail) return { kind: 'bad', title: '落札したが、辞退した', body: t.name + 'の' + c.n + 'を落札したが、頼むはずだった仕入先と取引できなくなっていた。契約を結べず、入札保証金 ' + E.yen(t.bid.bond) + ' を没収された。', opts: [{ l: '確認した' }] };
      if (x.win) {
        const r = E.tenderAwardEst(t), net = r ? r.est.net : 0, tr = r ? r.est.tr : 0;
        return {
          kind: net < 0 ? 'warn' : 'good', title: '落札した',
          body: t.name + 'の' + c.n + ' ' + E.qty(c, t.qty) + ' を落札した。こちらの札は ' + mine + '、競合の最安値は ' + low + ' だった。' +
            (t.bid.firm ? '仕入値は確定見積りのとおり。' : '確定見積りを取っていなかったので、仕入値はいまの相場での見積りになる。') +
            'いまの見込み利益は ' + E.yen(net, true) + '。',
          opts: [
            { l: '契約を結ぶ', h: '契約額の5%の履行保証を差し入れる。履行期限は' + E.dateShort(G.week + c.lead + tr + 2 + t.grace) + '。3週以上遅れるか届けられないと没収' },
            { l: '辞退する', h: '入札保証金 ' + E.yen(t.bid.bond) + ' を没収され、評判が下がる' }
          ]
        };
      }
      return { kind: 'warn', title: '落札できなかった', body: t.name + 'の' + c.n + 'は、他社が落札した。こちらの札 ' + mine + ' に対し、落札価格は ' + low + '(差 ' + ((t.bid.unit / t.low - 1) * 100).toFixed(1) + '%)。入札保証金は戻ったが、準備の費用は戻らない。', opts: [{ l: '確認した' }] };
    }
  };
  const _evView = E.evView;
  E.evView = function (ev) { return VIEW[ev.type] ? VIEW[ev.type](ev) : _evView(ev); };
  const _resolve = E.resolve;
  E.resolve = function (id, i) {
    const G = E.G, ev = G.pending.find(e => e.id === id);
    if (!ev || !VIEW[ev.type]) return _resolve(id, i);
    G.pending = G.pending.filter(e => e.id !== id);
    if (ev.type === 'TENDERRES') {
      const t = G.tenders.find(k => k.id === ev.d.tid);
      if (!t || t.st !== 'award') return { msg: '' };
      return i === 1 ? E.declineTender(t) : E.awardTender(t);
    }
    const x = ev.d, p = E.P(x.pid);
    if (!p || !E.pOK(p)) return { msg: '' };
    if (i === 0) { p.rel = Math.max(0, p.rel - 3); return { msg: p.name + 'の頼みを断った', kind: 'info' }; }
    if (G.cash + G.line < x.amt) { p.rel = Math.max(0, p.rel - 3); return { msg: '手元の資金が足りず、貸せなかった', kind: 'warn' }; }
    if (i === 2) {
      E.sga(30);
      if (E.rnd() >= Math.min(0.95, E.secProb(p, 'coll') + 0.3)) { p.rel = Math.max(0, p.rel - 2); return { msg: '担保の話を出すと、' + p.name + 'は申し出を取り下げた', kind: 'warn' }; }
    }
    G.cash -= x.amt;
    G.loans.push({ id: G.nid++, pid: p.id, amt: x.amt, due: G.week + x.weeks, int: E.loanInt(x), rate: x.rate, sec: i === 2, st: 'open', w: G.week });
    p.rel = Math.min(100, p.rel + (i === 2 ? 6 : 10));
    return { msg: p.name + 'に ' + E.yen(x.amt) + ' を' + (i === 2 ? '担保を取って' : '無担保で') + '貸した。返済は' + E.dateShort(G.week + x.weeks), kind: 'good' };
  };

  /* ---------- 週ごとの処理 ---------- */
  E.tick4 = function () {
    E.ensure4();
    const G = E.G;
    tickOffices(); tickLoans(); tickTenders(); tickContracts(); tickInv4();
    if (G.week > 12 && !G.pending.some(e => e.type === 'LOANREQ') && E.rnd() < 0.02) E.genLoanReq();
  };
})(typeof window !== 'undefined' ? window : globalThis);
