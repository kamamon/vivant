/* 商事ゲーム エンジン(2) 案件計画・稟議・発注・監督・回収・レビュー */
(function (root) {
  'use strict';
  const D = root.DATA, E = root.E;
  const EXPK = ['freight', 'cargoIns', 'inspect', 'lc', 'tradeIns', 'hedge', 'sup', 'misc', 'trouble', 'penalty'];
  E.EXPK = EXPK;
  E.EXPN = { freight: '運賃', cargoIns: '海上保険', inspect: '検品費', lc: 'L/C手数料', tradeIns: '貿易保険料', hedge: '為替予約費用', sup: '監督費', misc: '通関・諸掛', trouble: 'トラブル対応', penalty: '違約金', interest: '社内金利' };

  /* ---------- 計画 ---------- */
  E.newPlan = function (cid, sid, cuid) {
    const G = E.G, S = E.P(sid), C = E.P(cuid), qs = E.quote(S, cid), qc = E.quote(C, cid);
    if (!qs || !qc) return null;
    const you = G.staff.find(s => s.you), mx = Math.min(qs.qty, qc.qty);
    return {
      cid, sid, cuid, qty: mx, maxQty: mx, buyPrice: qs.price, sellPrice: qc.price, negoS: 0, negoC: 0,
      payS: S.h.fraud ? 'advance' : 'lc', payC: C.country === 'JP' || C.h.fraud ? 'open30' : 'lc', inco: 'FOB', deadline: 'std', hedge: false, tradeIns: false, cl: { fm: false, arb: false, ret: false },
      staffId: you.id, mkt: G.px[cid].p, w: G.week
    };
  };
  E.termOK = function (pl, side, term) {
    const S = E.P(pl.sid), C = E.P(pl.cuid);
    // だますつもりの相手は、こちらが損をしない条件には決して応じない
    if (side === 'S') {
      if (S.h.fraud && term !== 'advance') return '先方が「前払いでなければ出荷しない」と譲らない';
      return term === 'after' && S.rel < 40 ? '関係40以上が必要' : null;
    }
    if (C.h.fraud && term.indexOf('open') !== 0) return '先方が「掛けでなければ買わない」と譲らない';
    if (term === 'advance' && C.rel < 50) return '関係50以上が必要';
    if (term === 'lc' && C.country === 'JP') return '国内の相手には使えない';
    return null;
  };
  // 貿易保険(取引信用保険)を保険会社が引き受けるか
  E.insOK = function (C) {
    if (!C.inv.agency) return '信用調査会社レポートがなく、保険会社が引き受けない';
    if (C.inv.agency.score < 45) return '評点が低く、保険会社が引き受けない';
    if (E.sevFlag(C)) return '重大な懸念があり、保険会社が引き受けない';
    return null;
  };
  E.supWeekly = (lv, buy, dom) => lv === 0 ? 0 : lv === 1 ? Math.max(dom ? 3 : 8, buy * 0.0003) : Math.max(dom ? 15 : 40, buy * 0.0012);

  E.planCalc = function (pl) {
    const G = E.G, c = D.COMM[pl.cid], S = E.P(pl.sid), C = E.P(pl.cuid), fx = G.fx.r, m = G.px[pl.cid].p;
    const tr = E.transit(S.country, C.country), dom = S.country === C.country;
    const stdFr = m * c.fr / 100 * tr * (dom ? 0.5 : 1);
    let buyUnit = pl.buyPrice * D.PAYS[pl.payS].f;
    if (pl.inco === 'CIF') buyUnit += stdFr * 1.12;
    const open = pl.payC.indexOf('open') === 0, cl = pl.cl || {};
    // 契約条項は相手への譲歩と引き換え: 不可抗力0.3%、仲裁0.2%、所有権留保0.5%
    const sellUnit = pl.sellPrice * D.PAYC[pl.payC].f * D.DEADLINE[pl.deadline].f * (1 - (cl.fm ? 0.003 : 0) - (cl.arb ? 0.002 : 0) - (cl.ret && open ? 0.005 : 0));
    const buyUSD = buyUnit * pl.qty, sellUSD = sellUnit * pl.qty;
    const buyCur = S.country === 'JP' ? 'JPY' : 'USD', sellCur = C.country === 'JP' ? 'JPY' : 'USD';
    const buy = buyUSD * fx / 1e4, sell = sellUSD * fx / 1e4;
    const freight = pl.inco === 'FOB' ? stdFr * pl.qty * fx / 1e4 : 0;
    const cargoIns = pl.inco === 'FOB' ? buy * 0.0025 : 0;
    const lcFee = (pl.payS === 'lc' && S.country !== 'JP' ? buy * 0.003 : 0) + (pl.payC === 'lc' ? sell * 0.002 : 0);
    const riskC = D.CTRY[C.country].risk;
    const tradeIns = pl.tradeIns && open ? sell * (0.008 + 0.006 * (riskC - 1)) * ({ open30: 1, open60: 1.3, open90: 1.6 }[pl.payC]) : 0;
    const fxExpoUSD = Math.abs((sellCur === 'USD' ? sellUSD : 0) - (buyCur === 'USD' ? buyUSD : 0));
    const fxExpo = fxExpoUSD * fx / 1e4;
    const hedgeFee = pl.hedge ? fxExpo * 0.004 : 0;
    const misc = sell * (dom ? 0.002 : 0.004);
    const delivery = c.lead + tr + 1;
    const tPay = pl.payS === 'advance' ? 0 : pl.payS === 'lc' ? c.lead : delivery + 4;
    const tRecv = pl.payC === 'advance' ? 0 : delivery + D.PAYC[pl.payC].w;
    const fundWeeks = Math.max(0, tRecv - tPay);
    const interest = buy * 0.04 / 48 * fundWeeks;
    const sup = E.supWeekly(1, buy, dom) * (c.lead + tr);
    const exp = freight + cargoIns + lcFee + tradeIns + hedgeFee + misc + interest + sup;
    const net = sell - buy - exp;
    return {
      buyUnit, sellUnit, buyUSD, sellUSD, buyCur, sellCur, buy, sell, freight, cargoIns, lcFee, tradeIns, fxExpo, hedgeFee, misc, interest, sup,
      exp, gross: sell - buy, net, margin: sell > 0 ? net / sell : 0, tr, dom, lead: c.lead, delivery, fundWeeks,
      weeksTotal: Math.max(tRecv, tPay, delivery), open,
      expC: open ? sell * (pl.tradeIns ? 0.1 : 1) : 0, expS: pl.payS === 'advance' ? buy : 0,
      docNet: pl.docErr ? net + freight : net
    };
  };

  E.negotiate = function (pl, side, stance) {
    const G = E.G, p = E.P(side === 'S' ? pl.sid : pl.cuid), s = E.S(pl.staffId) || G.staff[0];
    const key = side === 'S' ? 'negoS' : 'negoC';
    if (pl[key] >= 2) return { ok: false, msg: 'これ以上粘ると話が壊れます' };
    pl[key]++;
    const mf = E.mf(p, pl.cid); let res;
    if (stance === 'soft') { res = { win: true, pct: -0.005 * mf }; p.rel = Math.min(100, p.rel + 3); }
    else {
      const hard = stance === 'hard';
      const pr = E.negoProb(pl, side, stance);
      if (E.rnd() < pr) { res = { win: true, pct: (hard ? 0.02 : 0.01) * mf }; E.grow(s, 'sales', 0.2); }
      else { res = { win: false, pct: hard ? -0.004 * mf : 0 }; p.rel = Math.max(0, p.rel - (hard ? 4 : 1)); }
    }
    if (side === 'S') pl.buyPrice *= 1 - res.pct; else pl.sellPrice *= 1 + res.pct;
    res.ok = true;
    return res;
  };
  E.negoProb = function (pl, side, stance) {
    const G = E.G, p = E.P(side === 'S' ? pl.sid : pl.cuid), s = E.S(pl.staffId) || G.staff[0];
    if (stance === 'soft') return 1;
    return E.clamp((stance === 'hard' ? 0.12 : 0.42) + s.st.sales * 0.004 + p.rel * 0.003 + (G.know[D.COMM[pl.cid].cat] || 0) * 0.004, 0.05, 0.92);
  };

  E.exposure = function (p) {
    let x = 0;
    E.G.deals.forEach(d => {
      if (d.phase === 'done' || d.phase === 'cancelled') return;
      if (d.cuid === p.id) {
        if (d.phase === 'collect' || d.phase === 'review') x += d.ar * (d.pl.tradeIns ? 0.1 : 1);
        else if (d.est.open) x += d.est.expC;
      }
      if (d.sid === p.id) {
        if (d.phase === 'prod' || d.phase === 'inspect') x += d.paidS;
        else if (d.phase === 'approved') x += d.est.expS;
      }
    });
    return x;
  };

  // 相手は同じ商材を同時に1件しか商談しない。納品後もしばらくは次の需要・供給が出てこない
  E.itemBusy = function (p, cid) {
    const G = E.G, it = p.items.find(i => i.cid === cid); if (!it) return '取り扱いがない';
    if (G.deals.some(d => d.cid === cid && (d.sid === p.id || d.cuid === p.id) && ['approved', 'prod', 'inspect', 'ship', 'customs'].includes(d.phase))) return '進行中の案件が納品されるまで、次の商談はできない';
    if ((it.cd || 0) > G.week) return 'あと' + (it.cd - G.week) + '週で次の商談に応じられる';
    return null;
  };
  // これから出ていくことが決まっている支払い(仕入代金・運賃などの未払い分と、投資の残り払込)
  E.committed = function () {
    let x = 0;
    E.G.deals.forEach(d => {
      if (['approved', 'prod', 'inspect', 'ship', 'customs'].includes(d.phase)) x += (d.paidS < 1 ? d.est.buy : 0) + (d.phase === 'ship' || d.phase === 'customs' ? 0 : d.est.freight + d.est.cargoIns) + d.est.misc;
      else if (d.phase === 'collect') x += d.ap;
    });
    E.G.invs.forEach(v => { if (v.phase === 'build') x += Math.max(0, v.cost - v.paid); });
    return x;
  };
  // 新しい案件に回せる資金。固定費8週分は手を付けない
  E.fundsFree = function () {
    const G = E.G; let sal = 0; G.staff.forEach(s => { sal += s.sal / 48; });
    return G.cash + G.line - E.committed() - (sal + 30 * [0, 0.5, 2.5, 6, 15, 30][G.rank]) * 8;
  };

  /* ---------- 審査 ---------- */
  E.audit = function (pl) {
    const G = E.G, S = E.P(pl.sid), C = E.P(pl.cuid), est = E.planCalc(pl), out = [];
    const add = (c, s) => out.push({ c, s: s || D.ISSUES[c].s });
    if (est.open) {
      if (E.invCount(C) === 0) add('C_NOINV');
      if (E.exposure(C) + est.expC > (C.limit || 0) * 1.001) add('C_LIMIT');
      if (C.rating === 'D' || C.rating === 'E') add('RATING');
      const risk = D.CTRY[C.country].risk;
      if (!pl.tradeIns) { if (risk >= 4) add('CTRY', 3); else if (risk === 3) add('CTRY', 1); }
      if (E.invCount(C) > 0 && E.invAge(C) > 48) add('C_OLD');
    }
    if (pl.payS === 'advance' && (E.invCount(S) === 0 || E.exposure(S) + est.expS > (S.limit || 0) * 1.001)) add('S_ADV');
    if (!S.inv.comp || !C.inv.comp) add('COMP');
    if (E.unknowns(S, pl.cid).concat(E.unknowns(C, pl.cid)).some(u => u.t === 'ubo' || u.t === 'enduse' || u.t === 'esg')) add('KYC');
    if ((C.pol === 'cond' && est.open) || (S.pol === 'cond' && pl.payS === 'advance')) add('POLICY');
    if (S.pol === 'new' || C.pol === 'new') add('NEWP');
    if (E.sevFlag(S) || E.sevFlag(C)) add('REDFLAG');
    if (est.fxExpo > 1 && !pl.hedge && est.weeksTotal >= 7) add('FX');
    if (est.net < 0) add('LOSS'); else if (est.margin < 0.02) add('MARGIN');
    if (est.buy + est.exp > E.fundsFree()) add('FUND');
    else if (est.buy > (Math.max(G.cash, 0) + G.line) * 0.5) add('CONC');
    if (pl.deadline === 'tight' && !S.inv.visit) add('TIGHT');
    if (pl.docErr) add('CALC');
    return out;
  };
  E.judge = function (issues) {
    let w = 0, s3 = false;
    issues.forEach(i => { if (i.s === 3) s3 = true; w += i.s === 3 ? 0.45 : i.s === 2 ? 0.2 : 0.07; });
    return { ok: !s3 && w < 0.4, w };
  };

  E.submitPlan = function (pl, opt) {
    opt = opt || {};
    const G = E.G, S = E.P(pl.sid), C = E.P(pl.cuid), s = E.S(pl.staffId);
    if (!E.pOK(S) || !E.pOK(C)) return { ok: false, msg: '取引できない相手が含まれています' };
    if (S.pol === 'no' || C.pol === 'no') return { ok: false, msg: (S.pol === 'no' ? S.name : C.name) + 'は「取引しない」と決めた相手です' };
    if (!s) return { ok: false, msg: '担当者を選んでください' };
    if (E.load(s) > E.cap(s)) return { ok: false, msg: s.name + 'はこれ以上案件を持てません' };
    if (!(pl.qty > 0)) return { ok: false, msg: '数量を決めてください' };
    const b1 = E.itemBusy(S, pl.cid), b2 = E.itemBusy(C, pl.cid);
    if (b1 || b2) return { ok: false, msg: (b1 ? S.name : C.name) + ': ' + (b1 || b2) };
    const t1 = E.termOK(pl, 'S', pl.payS), t2 = E.termOK(pl, 'C', pl.payC);
    if (t1 || t2) return { ok: false, msg: '支払条件を相手が受けません(' + (t1 || t2) + ')' };
    const est = E.planCalc(pl), issues = E.audit(pl);
    if (pl.tradeIns && est.open && E.insOK(C)) return { ok: false, msg: '貿易保険を付けられません(' + E.insOK(C) + ')' };
    if (issues.some(i => i.c === 'FUND')) {
      return { ok: false, blocked: true, issues, msg: '資金繰りがつきません。手元資金と借入枠から、すでに決まっている支払いを引くと、この仕入代金を払えません。数量を減らすか、進行中の案件の回収を待ってください。' };
    }
    if (issues.some(i => i.c === 'C_LIMIT' || i.c === 'S_ADV')) {
      return { ok: false, blocked: true, issues, msg: '与信限度額の範囲を超えています。限度額を設定・増額するか、L/C・前受け・貿易保険で保全してください。' };
    }
    const by = est.sell <= E.rank().dealAuth ? 'self' : 'shinsa';
    if (by === 'shinsa' && !E.judge(issues).ok) { G.stats.rejects++; return { ok: false, rejected: true, issues, by, est }; }
    const d = E.makeDeal(pl, est, by);
    [S, C].forEach(x => { if (x.pol === 'new') x.pol = 'ok'; });
    E.mission('plan');
    if (C.h.integ < 45 && !C.h.fraud && E.rnd() < 0.3) E.ev('KICK', { deal: d.id });
    return { ok: true, by, issues, deal: d, est };
  };

  E.makeDeal = function (pl, est, by) {
    const G = E.G, c = D.COMM[pl.cid], S = E.P(pl.sid), C = E.P(pl.cuid);
    const d = {
      id: G.nid++, cid: pl.cid, sid: pl.sid, cuid: pl.cuid, qty: pl.qty, staffId: pl.staffId,
      type: S.country === 'JP' ? (C.country === 'JP' ? '国内' : '輸出') : (C.country === 'JP' ? '輸入' : '三国間'),
      name: c.n + ' ' + E.qty(c, pl.qty), pl: JSON.parse(JSON.stringify(pl)), est, fxC: G.fx.r, by,
      buyCur: est.buyCur, sellCur: est.sellCur,
      buyAmt: est.buyCur === 'USD' ? est.buyUSD : est.buy, sellAmt: est.sellCur === 'USD' ? est.sellUSD : est.sell,
      phase: 'approved', w0: G.week, sup: 1, order: null,
      prodLeft: 0, prodPlan: 0, trLeft: 0, trPlan: 0, due: null, hid: 0, supDelay: 0, cusWait: 0,
      defect: 0, qFix: 1, hikeAsked: false, qWarned: false, dmg: false, delays: 0,
      paidS: 0, ap: 0, ar: 0, adv: 0, advBase: 0, arFx: 0, apFx: 0, arBook: 0,
      a: {}, invested: 0, payDue: null, apDue: null, overdue: 0,
      col: { inst: null, legal: null, claim: null, bonus: 0, acted: -1, lcDisc: false },
      tags: {}, log: [], rev: null, mis: null
    };
    G.deals.push(d);
    E.dlog(d, by === 'self' ? '自己決裁で承認' : '審査部の審査を通過し、上長が承認');
    return d;
  };
  E.dlog = function (d, t, k) { d.log.push({ w: E.G.week, t, k: k || 'info' }); };
  E.rateOf = d => (d.pl.hedge ? d.fxC : E.G.fx.r);
  E.buyJ = d => d.buyCur === 'JPY' ? d.buyAmt : d.buyAmt * E.rateOf(d) / 1e4;
  E.sellJ = d => d.sellCur === 'JPY' ? d.sellAmt : d.sellAmt * E.rateOf(d) / 1e4;
  E.payExp = function (d, key, amt) { if (!amt) return; E.cash(-amt, d); E.post(d, key, amt); };
  E.dealNet = function (d) {
    const a = d.a; let n = (a.sales || 0) - (a.cogs || 0) - (a.interest || 0) + (a.fx || 0) - (a.bad || 0) + (a.recover || 0);
    EXPK.forEach(k => { n -= (a[k] || 0); });
    return n;
  };
  E.dealExp = d => EXPK.reduce((s, k) => s + (d.a[k] || 0), 0) + (d.a.interest || 0);
  E.cancelDeal = function (d, why) {
    const G = E.G;
    d.phase = 'cancelled'; E.dlog(d, why, 'bad');
    G.pending = G.pending.filter(e => e.d.deal !== d.id);
    E.wl(d.name + ': ' + why, 'bad', { d: d.id });
  };

  /* ---------- 発注 ---------- */
  // 特恵関税(EPA)を使える案件か / 輸出許可の確認(該非判定)が要る品目か
  E.epaOK = function (d) { const S = E.P(d.sid), C = E.P(d.cuid); return (S.country === 'JP' && !!D.EPA[C.country]) || (C.country === 'JP' && !!D.EPA[S.country]); };
  E.needLic = function (d) { return D.DUAL.includes(d.cid) && E.P(d.sid).country !== E.P(d.cuid).country; };
  E.staffOrder = function (d) { // 担当者に任せた場合の発注内容
    const s = E.S(d.staffId), c = D.COMM[d.cid], pm = s ? s.st.pm : 40, ops = s ? s.st.ops : 40;
    return {
      spec: pm > 60 ? (c.qs >= 0.7 ? 'detail' : 'std') : pm > 35 ? 'std' : 'simple',
      penalty: ops > 55, inspect: c.qs >= 0.7 && pm > 45, ship: 'std', cargoIns: ops > 35, sup: pm > 50 ? 1 : 0,
      lic: E.needLic(d) && ops > 50, epa: E.epaOK(d) && ops > 45
    };
  };
  E.orderCost = function (d, o) { // 発注内容ごとの追加費用の見込み
    const c = D.COMM[d.cid], S = E.P(d.sid), C = E.P(d.cuid), dom = S.country === C.country;
    const tr = E.transit(S.country, C.country), buy = d.est.buy;
    const fob = d.pl.inco === 'FOB';
    return {
      freight: fob ? d.est.freight * D.SHIP[o.ship].f : 0,
      cargoIns: fob && o.cargoIns ? buy * 0.0025 : 0,
      inspect: o.inspect ? Math.max(10, buy * 0.004) : 0,
      sup: E.supWeekly(o.sup, buy, dom) * (c.lead + D.SPEC[o.spec].w) + E.supWeekly(Math.min(o.sup, 1), buy, dom) * tr,
      penalty: o.penalty ? buy * 0.005 : 0,
      lic: o.lic && E.needLic(d) ? 20 : 0, epa: o.epa && E.epaOK(d) ? 5 : 0,
      epaGain: o.epa && E.epaOK(d) ? d.est.sell * 0.012 : 0
    };
  };
  E.placeOrder = function (id, o) {
    const G = E.G, d = E.DL(id);
    if (!d || d.phase !== 'approved') return { ok: false, msg: '発注できる状態ではありません' };
    const S = E.P(d.sid), C = E.P(d.cuid), c = D.COMM[d.cid];
    if (!E.pOK(S) || !E.pOK(C)) { E.cancelDeal(d, '相手先の事情で中止'); return { ok: false, msg: '相手先と取引できなくなりました' }; }
    o = Object.assign({ spec: 'std', penalty: false, inspect: false, ship: 'std', cargoIns: true, sup: 1, lic: false, epa: false }, o || {});
    if (d.pl.inco === 'CIF') { o.ship = 'std'; o.cargoIns = true; }
    if (!E.needLic(d)) o.lic = false;
    if (!E.epaOK(d)) o.epa = false;
    const buyJ0 = E.buyJ(d) * (o.penalty ? 1.005 : 1), sellJ = E.sellJ(d);
    const fees = (d.est.hedgeFee || 0) + (d.est.tradeIns || 0) + (d.est.lcFee || 0);
    const upfront = (d.pl.payS === 'advance' ? buyJ0 : 0) + fees - (d.pl.payC === 'advance' ? sellJ : 0);
    if (G.cash + G.line < upfront) return { ok: false, msg: '資金が足りません(発注時に ' + E.yen(upfront) + ' が必要)' };
    if (o.penalty) d.buyAmt *= 1.005;
    d.order = o; d.sup = o.sup;
    // レビューの基準になる計画利益。発注で選んだ手配(検品・条項・船・監督)の費用を織り込む
    const oc = E.orderCost(d, o);
    d.planNet = d.est.net - (oc.freight - d.est.freight) - (oc.cargoIns - d.est.cargoIns) - oc.inspect - (oc.sup - d.est.sup) - oc.penalty - oc.lic - oc.epa + oc.epaGain;
    E.payExp(d, 'misc', oc.lic + oc.epa);
    if (o.epa) { d.sellAmt *= 1.012; E.dlog(d, '特定原産地証明書を手配。関税が下がる分、売値を1.2%上乗せできた', 'good'); }
    if (o.lic) E.dlog(d, '該非判定を行い、輸出許可の要否を確認した');
    E.payExp(d, 'hedge', d.est.hedgeFee); E.payExp(d, 'tradeIns', d.est.tradeIns); E.payExp(d, 'lc', d.est.lcFee);
    E.dlog(d, S.name + 'に発注書を発行(仕様書: ' + D.SPEC[o.spec].n + (o.penalty ? '、遅延ペナルティ条項つき' : '') + ')');
    if (d.pl.payC === 'advance') { d.adv = sellJ; d.advBase = d.sellAmt; E.cash(sellJ, d); E.dlog(d, '販売先から前受金 ' + E.yen(sellJ) + ' が入金'); }
    if (d.pl.payS === 'advance') { E.paySup(d); if (S.h.fraud) d.vanishAt = G.week + E.ri(1, 2); }
    d.prodPlan = c.lead + D.SPEC[o.spec].w + (o.lic ? 1 : 0); d.prodLeft = d.prodPlan;
    const tr = E.transit(S.country, C.country);
    d.trPlan = Math.max(1, tr + (d.pl.inco === 'FOB' ? D.SHIP[o.ship].w : 0));
    d.due = G.week + c.lead + tr + 1 + D.DEADLINE[d.pl.deadline].b;
    d.phase = 'prod'; d.wOrder = G.week;
    if (S.status === 'lead') S.status = 'active';
    if (C.status === 'lead') C.status = 'active';
    E.mission('order');
    return { ok: true };
  };
  E.paySup = function (d) {
    const G = E.G, s = E.S(d.staffId), amt = E.buyJ(d);
    E.cash(-amt, d); d.paidS += amt;
    E.dlog(d, '仕入先へ ' + E.yen(amt) + ' を支払い');
    if (!d.mis && d.buyCur === 'USD') {
      const ops = s ? s.st.ops : 40, over = s ? Math.max(0, E.load(s) - E.cap(s)) : 0;
      if (E.rnd() < 0.012 * (1.5 - ops / 100) * (1 + over) * (G.pol.dbl ? 0.08 : 1)) {
        d.mis = { amt, st: 'open' }; E.cash(-amt, d); d.tags.misremit = 1;
        E.ev('MISREMIT', { deal: d.id, amt });
      }
    }
  };
  E.setSup = function (id, lv) { const d = E.DL(id); if (!d || !['prod', 'inspect', 'ship'].includes(d.phase)) return { ok: false }; d.sup = lv; return { ok: true }; };

  /* ---------- 週次の進行 ---------- */
  E.tickDeal = function (d) {
    const G = E.G;
    if (d.phase === 'done' || d.phase === 'cancelled' || d.phase === 'review') return;
    const c = D.COMM[d.cid], S = E.P(d.sid), C = E.P(d.cuid), s = E.S(d.staffId);
    const dom = S.country === C.country;
    if (d.invested > 0) { const it = d.invested * 0.04 / 48; G.cash -= it; E.post(d, 'interest', it); }
    if (d.mis && d.mis.st === 'wait') {
      d.mis.left--;
      if (d.mis.left <= 0) {
        const got = d.mis.amt * d.mis.rate, loss = d.mis.amt - got;
        E.cash(got, d); if (loss > 0) E.post(d, 'trouble', loss);
        d.mis.st = 'done';
        E.dlog(d, loss > 0 ? '誤送金は' + E.yen(got) + 'しか戻らなかった。' + E.yen(loss) + 'の損失' : '誤送金した全額が戻ってきた', loss > 0 ? 'bad' : 'good');
        E.wl(d.name + ': 誤送金の回収が決着(' + (loss > 0 ? '損失 ' + E.yen(loss) : '全額回収') + ')', loss > 0 ? 'bad' : 'good', { d: d.id });
      }
    }
    if (d.phase === 'approved') {
      const idle = G.week - d.w0;
      if (idle === 3) E.wl(d.name + ': 承認から3週、まだ発注していない。相手がしびれを切らしている', 'warn', { d: d.id });
      if (idle >= 5) { S.rel = Math.max(0, S.rel - 4); C.rel = Math.max(0, C.rel - 4); E.repUp(-1); E.cancelDeal(d, '発注しないまま5週が過ぎ、話が流れた'); }
      return;
    }
    const over = s ? Math.max(0, E.load(s) - E.cap(s)) : 1;
    const kn = 1 - Math.min(0.3, (G.know[c.cat] || 0) * 0.02);
    const tf = kn * (s ? 1.25 - s.st.pm / 200 : 1.2) * (1 + 0.25 * over) * (s && s.morale < 30 ? 1.2 : 1);

    if (d.phase === 'prod') {
      E.payExp(d, 'sup', E.supWeekly(d.sup, d.est.buy, dom));
      if (d.vanishAt && G.week >= d.vanishAt) { E.partnerFail(S, 'vanished'); return; }
      if (!d.tags.ctryP && (G.cev[S.country] || 0) > G.week) {
        d.tags.ctryP = 1; const w = E.ri(1, 3); d.prodLeft += w; d.fmW = (d.fmW || 0) + w;
        E.dlog(d, D.CTRY[S.country].n + 'の混乱で生産が' + w + '週止まる', 'bad'); E.wl(d.name + ': 現地の混乱で生産が' + w + '週止まる', 'bad', { d: d.id });
      }
      if (d.delays < 2 && E.rnd() < (E.cs ? E.cs('evf') : 1) * 0.2 / Math.pow(d.prodPlan, 0.75) * (1.9 - S.h.reliab / 60) * (d.pl.deadline === 'tight' ? 1.25 : 1) * [1, 0.9, 0.55][d.sup] * tf) {
        const w = S.h.reliab < 45 ? E.ri(2, 3) : E.ri(1, 2);
        d.delays++; d.supDelay += w; d.tags.delay = (d.tags.delay || 0) + w;
        if (d.sup >= 1 || (s && E.rnd() < s.st.pm / 250)) { d.prodLeft += w; E.ev('DELAY', { deal: d.id, w }); }
        else d.hid += w;
      }
      if (!d.hikeAsked && d.pl.payS !== 'advance' && G.px[c.id].p > d.pl.mkt * 1.08 && E.rnd() < 0.3 * (1.3 - S.h.integ / 100)) {
        d.hikeAsked = true;
        E.ev('HIKE', { deal: d.id, pct: +E.clamp((G.px[c.id].p / d.pl.mkt - 1) * 0.7, 0.03, 0.15).toFixed(3) });
      }
      if (!d.qWarned && S.h.quality < 58 && d.prodLeft < d.prodPlan && E.rnd() < [0, 0.4, 0.9][d.sup]) { d.qWarned = true; E.ev('QWARN', { deal: d.id }); }
      d.prodLeft--;
      if (d.prodLeft <= 0) {
        if (d.hid > 0) { const w = d.hid; d.hid = 0; d.prodLeft = w; d.tags.hidden = 1; E.ev('DELAYLATE', { deal: d.id, w }); return; }
        E.endProd(d);
      }
      return;
    }
    if (d.phase === 'ship') {
      E.payExp(d, 'sup', E.supWeekly(Math.min(d.sup, 1), d.est.buy, dom));
      const sr = d.pl.inco === 'CIF' ? 1.3 : D.SHIP[d.order.ship].r;
      if (!d.tags.ctry && ((G.cev[S.country] || 0) > G.week || (G.cev[C.country] || 0) > G.week)) {
        d.tags.ctry = 1; const w = E.ri(2, 4); d.trLeft += w; d.fmW = (d.fmW || 0) + w;
        E.dlog(d, '現地の混乱で貨物が足止め。' + w + '週の遅れ', 'bad'); E.wl(d.name + ': 現地の混乱で貨物が' + w + '週足止め', 'bad', { d: d.id });
      }
      if (E.rnd() < 0.06 * sr * (E.cs ? E.cs('evf') : 1)) {
        d.trLeft++; d.tags.shipDelay = (d.tags.shipDelay || 0) + 1; d.fmW = (d.fmW || 0) + 1;
        E.dlog(d, '港の混雑で本船の到着が1週遅れる', 'warn'); E.wl(d.name + ': 港の混雑で到着が1週遅れる', 'warn', { d: d.id });
      }
      if (!d.dmg && !dom && E.rnd() < 0.013 * sr * (E.cs ? E.cs('evf') : 1)) {
        d.dmg = true; const fr = +E.rf(0.1, 0.35).toFixed(2); d.tags.damage = fr;
        const comp = d.order.cargoIns ? E.buyJ(d) * fr * 1.1 : 0;
        d.sellAmt *= 1 - fr;
        if (comp) { E.cash(comp, d); E.post(d, 'recover', comp); }
        d.tags.dmgIns = d.order.cargoIns ? 1 : 0;
        if (C) C.rel = Math.max(0, C.rel - 3);
        E.dlog(d, '荒天で貨物の' + Math.round(fr * 100) + '%が損傷' + (comp ? '。保険金 ' + E.yen(comp) + ' を受領' : '。海上保険なし'), 'bad');
        E.ev('DAMAGE', { deal: d.id, fr, comp });
      }
      d.trLeft--;
      if (d.trLeft <= 0) {
        d.phase = 'customs'; d.cusWait = 0;
        E.dlog(d, '本船が入港。通関手続きへ');
        const ops = s ? s.st.ops : 40, dk = S.h.dark;
        const pr = dom ? 0.02 : (0.04 + 0.04 * (D.CTRY[C.country].risk - 1) + (ops < 40 ? 0.05 : 0)) * kn;
        if (!dom && (dk === 'labor' || dk === 'illegal') && E.rnd() < (dk === 'illegal' ? 0.4 : 0.25)) { d.tags.seize = 1; E.ev('SEIZE', { deal: d.id, dk }); }
        else if (!dom && c.cat === 'food' && E.rnd() < 0.09 * (1.7 - S.h.quality / 100) * (0.4 + c.qs) * (d.order.inspect ? 0.3 : 1) * kn) { d.tags.quar = 1; E.ev('QUAR', { deal: d.id }); }
        else if (E.rnd() < pr) { d.tags.customs = 1; E.ev('CUSTOMS', { deal: d.id }); }
      }
      return;
    }
    if (d.phase === 'customs') {
      if (d.cusWait > 0) { d.cusWait--; return; }
      if (d.seizeRoll) { // 差し止めを争った結果
        d.seizeRoll = false;
        if (E.rnd() < 0.5) { E.closeLoss(d, 0, '当局は貨物を没収した。代金は丸ごと損失になった'); E.wl(d.name + ': 差し止められた貨物が没収された', 'bad', { d: d.id }); return; }
        E.dlog(d, '当局が差し止めを解いた', 'good');
      }
      if (d.quarRoll) { // 検疫の再検査の結果
        d.quarRoll = false;
        if (E.rnd() < (d.order.inspect ? 0.75 : 0.55)) E.dlog(d, '再検査に合格した', 'good');
        else { d.sellAmt *= 0.5; C.rel = Math.max(0, C.rel - 6); d.tags.downgrade = 1; E.dlog(d, '再検査も不合格。加工用として半値で引き取ってもらうことになった', 'bad'); E.wl(d.name + ': 検疫の再検査も不合格。半値での引き渡しになった', 'bad', { d: d.id }); }
      }
      E.deliver(d);
      return;
    }
    if (d.phase === 'collect') E.tickCollect(d);
  };

  E.endProd = function (d) {
    const G = E.G, c = D.COMM[d.cid], S = E.P(d.sid);
    const kn = 1 - Math.min(0.3, (G.know[c.cat] || 0) * 0.02);
    const pDef = Math.pow(1 - S.h.quality / 100, 1.3) * c.qs * D.SPEC[d.order.spec].r * d.qFix * [1, 0.9, 0.7][d.sup] * 0.9 * kn;
    if (E.rnd() < pDef) {
      const sev = E.rnd() < 0.6 ? 1 : 2;
      if (d.order.inspect && E.rnd() < 0.9) { d.phase = 'inspect'; d.tags.defectCaught = sev; E.ev('DEFECT', { deal: d.id, sev }); return; }
      d.defect = sev;
    }
    E.shipOut(d);
  };
  E.shipOut = function (d) {
    const G = E.G, c = D.COMM[d.cid], S = E.P(d.sid), C = E.P(d.cuid), dom = S.country === C.country;
    if (d.order.inspect && !d.a.inspect) E.payExp(d, 'inspect', Math.max(10, d.est.buy * 0.004));
    if (d.pl.payS === 'lc' && d.paidS < 1) E.paySup(d);
    if (d.pl.inco === 'FOB') {
      const tr = E.transit(S.country, C.country);
      E.payExp(d, 'freight', G.px[c.id].p * c.fr / 100 * tr * (dom ? 0.5 : 1) * d.qty * G.fx.r / 1e4 * D.SHIP[d.order.ship].f);
      if (d.order.cargoIns) E.payExp(d, 'cargoIns', E.buyJ(d) * 0.0025);
    }
    d.trLeft = d.trPlan; d.phase = 'ship';
    E.dlog(d, '船積み完了。' + D.CTRY[S.country].n + 'を出港(到着まで約' + d.trPlan + '週)');
    if (E.needLic(d) && !d.order.lic && E.rnd() < 0.22) { // 該非判定をしていない規制品が税関で止まる
      const w = E.ri(2, 3); d.trLeft += w; d.tags.exphold = w; G.comp = Math.min(100, G.comp + 8);
      E.dlog(d, '輸出許可の要否を確認していなかったため、税関で' + w + '週止められた', 'bad');
      E.ev('EXPHOLD', { deal: d.id, w });
    }
    if (d.pl.payC === 'lc') { // L/C決済: 銀行に出す船積書類をそろえる
      const docs = E.makeDocs(d);
      if (G.pol.docs && !d.deleg) E.ev('DOCS', { deal: d.id, docs });
      else E.autoDocs(d, docs);
    }
  };

  E.deliver = function (d) {
    const G = E.G, c = D.COMM[d.cid], S = E.P(d.sid), C = E.P(d.cuid);
    const cl = d.pl.cl || {};
    const late = Math.max(0, G.week - d.due - (cl.fm ? (d.fmW || 0) : 0));
    if (cl.fm && d.fmW && G.week > d.due) E.dlog(d, '不可抗力条項により、現地の混乱や港の事情による' + d.fmW + '週は遅延に数えない', 'good');
    let sales, ar;
    if (d.pl.payC === 'advance') {
      sales = d.adv * (d.sellAmt / d.advBase); ar = 0;
      if (d.adv - sales > 0.5) E.cash(-(d.adv - sales), d);
    } else { sales = E.sellJ(d); ar = sales; d.arFx = E.rateOf(d); }
    E.post(d, 'sales', sales);
    if (d.paidS < 1) { d.ap = E.buyJ(d); d.apFx = E.rateOf(d); d.apDue = G.week + 4; E.post(d, 'cogs', d.ap); }
    else E.post(d, 'cogs', d.paidS);
    E.payExp(d, 'misc', d.est.misc);
    E.dlog(d, C.name + 'に納品。売上 ' + E.yen(sales) + ' を計上', 'good');
    if (late > 0) {
      const pen = sales * Math.min(0.05, 0.01 * late) * (1 - G.clause * 0.05);
      d.tags.late = late; E.post(d, 'penalty', pen);
      if (ar > 0) ar -= pen; else E.cash(-pen, d);
      C.rel = Math.max(0, C.rel - 2 * late);
      E.dlog(d, '納期に' + late + '週遅れ、違約金 ' + E.yen(pen) + ' を差し引かれた', 'bad');
      if (d.order.penalty && d.supDelay > 0) {
        const rec = pen * Math.min(1, d.supDelay / late) * (S.h.integ > 40 ? 1 : 0.3);
        E.post(d, 'recover', rec);
        if (d.ap > 0) d.ap = Math.max(0, d.ap - rec); else E.cash(rec, d);
        E.dlog(d, 'ペナルティ条項にもとづき仕入先から ' + E.yen(rec) + ' を回収', 'good');
      }
    } else C.rel = Math.min(100, C.rel + 3);
    if (d.supDelay > 0) S.st.late++;
    S.rel = Math.min(100, S.rel + 2);
    d.ar = ar; d.arBook = sales;
    d.payDue = d.pl.payC === 'advance' ? null : G.week + D.PAYC[d.pl.payC].w;
    d.phase = 'collect'; d.wDeliv = G.week;
    S.st.deals++; C.st.deals++;
    [S, C].forEach(p => { const it = p.items.find(i => i.cid === d.cid); if (it) it.cd = G.week + E.ri(2, 4); });
    E.mission('deliver');
    // 裏の顔のある相手と取引した報いは、あとから来る
    const dk = C.h.dark, ds = S.h.dark;
    if (dk === 'front' && D.DUAL.includes(d.cid) && E.rnd() < 0.6) G.bombs.push({ w: G.week + E.ri(6, 20), k: 'DIVERT', pid: C.id, x: sales, did: d.id });
    if (dk === 'launder' && E.rnd() < 0.45) G.bombs.push({ w: G.week + E.ri(8, 24), k: 'AML', pid: C.id, x: sales, did: d.id });
    if (ds === 'labor' && E.rnd() < 0.45) G.bombs.push({ w: G.week + E.ri(4, 16), k: 'NGO', pid: S.id, x: sales, did: d.id, cu: C.id });
    if (ds === 'illegal' && E.rnd() < 0.3) G.bombs.push({ w: G.week + E.ri(4, 16), k: 'ILLEGAL', pid: S.id, x: sales, did: d.id });
    E.wl(d.name + ': ' + C.name + 'に納品した' + (late ? '(' + late + '週遅れ)' : ''), late ? 'warn' : 'good', { d: d.id });
    if (d.defect && E.rnd() < 0.85) {
      const rate = d.defect === 1 ? 0.08 : 0.25; d.tags.claim = rate; S.st.claims++;
      E.ev('CLAIM', { deal: d.id, rate });
    }
  };

  /* ---------- 回収 ---------- */
  E.payProb = function (C, first) {
    const h = C.h.health;
    return first ? (h >= 60 ? 0.97 : h >= 40 ? 0.86 : h >= 25 ? 0.6 : 0.3) : (h >= 60 ? 0.6 : h >= 40 ? 0.35 : h >= 25 ? 0.15 : 0.05);
  };
  E.tickCollect = function (d) {
    const G = E.G, C = E.P(d.cuid), col = d.col;
    if (d.ap > 0.5 && G.week >= d.apDue) {
      const actual = d.buyCur === 'JPY' || d.pl.hedge ? d.ap : d.ap * G.fx.r / d.apFx;
      E.post(d, 'fx', d.ap - actual); E.cash(-actual, d); d.paidS += actual; d.ap = 0;
      E.dlog(d, '仕入先へ後払い分 ' + E.yen(actual) + ' を支払い');
    }
    if (d.ar > 0.5) {
      if (col.claim) {
        col.claim.left--;
        if (col.claim.left <= 0) {
          const amt = Math.min(d.ar, col.claim.amt); E.cash(amt, d); d.ar -= amt;
          if (d.ar > 0.5) { E.post(d, 'bad', d.ar); G.stats.badDebt += d.ar; d.tags.bad = 1; }
          d.ar = 0; col.claim = null; d.tags.ins = 1;
          E.dlog(d, '貿易保険の保険金 ' + E.yen(amt) + ' を受領。残りは貸倒れ処理', 'warn');
          E.wl(d.name + ': 保険金 ' + E.yen(amt) + ' を受領', 'good', { d: d.id });
        }
      } else if (col.legal) {
        col.legal.left--;
        if (col.legal.left <= 0) {
          const got = d.ar * E.clamp(C.h.health / 100 + 0.1, 0.05, 0.9) * (C.status === 'vanished' ? 0.05 : C.status === 'bankrupt' ? 0.15 : 1);
          E.cash(got, d); E.post(d, 'bad', d.ar - got); G.stats.badDebt += d.ar - got; d.tags.bad = 1; d.ar = 0; col.legal = null;
          E.dlog(d, '法的手続きが決着。' + E.yen(got) + ' を回収、残りは貸倒れ', 'warn');
          E.wl(d.name + ': 法的手続きで ' + E.yen(got) + ' を回収', 'warn', { d: d.id });
        }
      } else if (col.inst) {
        if (G.week >= col.inst.next) {
          if (E.pOK(C) && E.rnd() < E.payProb(C, true)) {
            const amt = Math.min(d.ar, col.inst.each); E.cash(amt, d); d.ar -= amt; col.inst.n--;
            E.dlog(d, '分割金 ' + E.yen(amt) + ' が入金');
            if (col.inst.n <= 0 || d.ar < 0.5) { col.inst = null; if (d.ar < 0.5) E.mission('collect'); } else col.inst.next = G.week + 2;
          } else {
            col.inst = null; d.overdue++;
            E.dlog(d, '約束した分割金が入らなかった', 'bad'); E.wl(d.name + ': 分割払いが滞った', 'bad', { d: d.id });
          }
        }
      } else if (G.week >= d.payDue) E.tryCollect(d);
    }
    if (d.phase === 'collect' && d.ar <= 0.5 && d.ap <= 0.5 && !(d.mis && d.mis.st !== 'done')) {
      d.ar = 0; d.phase = 'review';
      E.wl(d.name + ': 入出金がすべて終わった。レビューを行おう', 'info', { d: d.id });
    }
  };
  E.tryCollect = function (d) {
    const G = E.G, C = E.P(d.cuid), col = d.col, s = E.S(d.staffId);
    if (!E.pOK(C) && C.status !== 'blocked') { d.overdue++; return; }
    if ((G.cev[C.country] || 0) > G.week) {
      d.overdue++;
      if (!d.tags.frozen) { d.tags.frozen = 1; E.dlog(d, D.CTRY[C.country].n + 'の送金停止で入金が止まっている', 'bad'); E.wl(d.name + ': ' + D.CTRY[C.country].n + 'の送金停止で入金が止まった', 'bad', { d: d.id }); }
      return;
    }
    if (C.h.dark === 'launder' && !col.tp) { col.tp = true; E.ev('THIRDPAY', { deal: d.id }); return; }
    if (C.h.fraud && d.est.open) {
      if (C.h.stage > 0) { C.h.stage--; E.collectFull(d); return; }
      E.partnerFail(C, 'vanished'); return;
    }
    let pr;
    if (d.pl.payC === 'lc') {
      if (!col.lcDisc) {
        col.lcDisc = true;
        const miss = d.docMiss != null ? d.docMiss : (E.rnd() < Math.max(0.02, (62 - (s ? s.st.ops : 40)) / 200) ? 1 : 0);
        if (miss > 0) {
          d.payDue = G.week + Math.min(3, miss + E.ri(0, 1)); E.payExp(d, 'lc', d.ar * 0.002 * miss); d.tags.disc = miss;
          E.dlog(d, '船積書類にディスクレ(記載の不一致)。訂正で入金が遅れる', 'warn');
          E.wl(d.name + ': 船積書類の不備で銀行の支払いが保留になった', 'warn', { d: d.id });
          return;
        }
      }
      pr = 1;
    } else pr = E.payProb(C, d.overdue === 0) + (d.overdue > 0 ? col.bonus : 0) - (d.disputed ? 0.2 : 0);
    col.bonus = 0;
    if (E.rnd() < pr) E.collectFull(d);
    else {
      d.overdue++; C.st.overdue++; d.tags.overdue = d.overdue;
      if (d.overdue === 1) E.ev('OVERDUE', { deal: d.id });
    }
  };
  E.collectFull = function (d) {
    const G = E.G, C = E.P(d.cuid);
    const actual = d.sellCur === 'JPY' || d.pl.hedge ? d.ar : d.ar * G.fx.r / d.arFx;
    E.post(d, 'fx', actual - d.ar); E.cash(actual, d); d.ar = 0;
    E.dlog(d, C.name + 'から ' + E.yen(actual) + ' が入金' + (d.overdue ? '(' + d.overdue + '週遅れ)' : ''), 'good');
    if (!d.overdue) C.rel = Math.min(100, C.rel + 2);
    E.mission('collect');
  };
  E.colActs = function (d) {
    const G = E.G, C = E.P(d.cuid), col = d.col, out = [];
    if (d.phase !== 'collect' || d.ar <= 0.5) return out;
    const failed = C.status === 'bankrupt' || C.status === 'vanished';
    const late = d.overdue > 0 || failed, busy = col.inst || col.legal || col.claim;
    if (!late) {
      if (d.est.open && !busy && E.pOK(C) && d.payDue != null && d.payDue > G.week) out.push({ k: 'factor', n: '売掛債権を銀行に売る(ファクタリング)', d: '手数料 ' + (E.factorFee(d) * 100).toFixed(1) + '%(' + E.yen(d.ar * E.factorFee(d)) + ')。いますぐ現金になり、貸倒れの心配もなくなる。', off: null });
      return out;
    }
    const acted = col.acted === G.week;
    if (!failed && !busy) {
      out.push({ k: 'remind', n: '督促状を送る', d: '費用なし。来週の入金の見込みが少し上がる。', off: acted ? '今週はもう手を打った' : null });
      out.push({ k: 'visit', n: '訪問して交渉する', d: '担当者が1週かけて直談判。入金の見込みが大きく上がる。', staff: true, off: acted ? '今週はもう手を打った' : null });
      out.push({ k: 'inst', n: '分割払いで合意する', d: '2週ごと4回に分けて回収。相手の資金繰りに合わせる。', off: null });
    }
    if (!col.legal && !col.claim) {
      out.push({ k: 'legal', n: '法的措置をとる', d: '費用は債権の2%。10週後に相手の体力に応じた額を回収。取引関係は終わる。', off: d.overdue >= 6 || failed ? null : '延滞6週以上で可能' });
      if (d.pl.tradeIns) out.push({ k: 'ins', n: '貿易保険を請求する', d: '4週後に債権の90%(詐欺の場合は50%)を受け取る。', off: d.overdue >= 8 || failed ? null : '延滞8週以上、または相手の破綻で可能' });
      out.push({ k: 'writeoff', n: '貸倒れとして処理する', d: '回収をあきらめ、損失を確定させる。', off: d.overdue >= 12 || failed ? null : '延滞12週以上、または相手の破綻で可能' });
    }
    return out;
  };
  E.factorFee = function (d) { const C = E.P(d.cuid), a = C.inv.agency; return 0.02 + 0.008 * (D.CTRY[C.country].risk - 1) + (a && a.score >= 60 ? 0 : 0.02); };
  E.collectAct = function (id, act, staffId) {
    const G = E.G, d = E.DL(id); if (!d) return { ok: false };
    const a = E.colActs(d).find(x => x.k === act);
    if (!a) return { ok: false, msg: 'いまはその手は打てません' };
    if (a.off) return { ok: false, msg: a.off };
    const C = E.P(d.cuid), col = d.col;
    if (act === 'factor') {
      const fee = d.ar * E.factorFee(d); E.cash(d.ar - fee, d); E.post(d, 'lc', fee); d.tags.factor = 1;
      E.dlog(d, '売掛債権 ' + E.yen(d.ar) + ' を銀行に売却(手数料 ' + E.yen(fee) + ')', 'info'); d.ar = 0; E.mission('collect');
      return { ok: true, msg: '債権を売却し、' + E.yen(fee) + 'の手数料を払って現金化した' };
    }
    if (act === 'remind') { col.bonus = 0.15; col.acted = G.week; C.rel = Math.max(0, C.rel - 1); E.dlog(d, '督促状を送付'); return { ok: true, msg: '督促状を送りました' }; }
    if (act === 'visit') {
      const s = E.S(staffId); if (!s || E.busy(s)) return { ok: false, msg: '手の空いている担当者を選んでください' };
      E.payExp(d, 'trouble', C.country === 'JP' ? 10 : 40 + E.transit('JP', C.country) * 20);
      col.bonus = 0.35 + s.st.sales * 0.001; col.acted = G.week;
      G.tasks.push({ id: G.nid++, kind: 'colvisit', deal: d.id, staffId: s.id, left: 1 });
      E.dlog(d, s.name + 'が回収交渉のため訪問');
      return { ok: true, msg: s.name + 'が先方へ向かいました' };
    }
    if (act === 'inst') { col.inst = { n: 4, each: d.ar / 4, next: G.week + 2 }; C.rel = Math.min(100, C.rel + 3); E.dlog(d, '4回の分割払いで合意'); return { ok: true, msg: '分割払いで合意しました。最初の入金は2週後です' }; }
    if (act === 'legal') {
      E.payExp(d, 'trouble', d.ar * 0.02); col.legal = { left: 10 }; col.inst = null; C.rel = 0;
      if (E.pOK(C)) C.status = 'blocked';
      E.dlog(d, '法的措置を開始', 'warn'); return { ok: true, msg: '弁護士に依頼しました。決着まで約10週です' };
    }
    if (act === 'ins') { col.claim = { left: 4, amt: d.ar * (C.status === 'vanished' ? 0.5 : 0.9) }; col.inst = null; E.dlog(d, '貿易保険を請求'); return { ok: true, msg: '保険金を請求しました。支払いは約4週後です' }; }
    if (act === 'writeoff') {
      const ret = d.pl.cl && d.pl.cl.ret && C.status !== 'vanished' ? d.ar * 0.35 : 0; // 所有権留保で品物を引き揚げる
      const got = (C.status === 'bankrupt' ? d.ar * E.rf(0.03, 0.12) : 0) + ret;
      if (got) E.cash(got, d);
      E.post(d, 'bad', d.ar - got); G.stats.badDebt += d.ar - got; d.tags.bad = 1;
      E.dlog(d, E.yen(d.ar - got) + ' を貸倒れとして処理' + (got ? '(' + (ret ? '所有権留保による引き揚げを含め ' : '配当 ') + E.yen(got) + ' を回収)' : ''), 'bad'); d.ar = 0; col.inst = null;
      return { ok: true, msg: '貸倒れ処理をしました' };
    }
    return { ok: false };
  };

  // 貨物を届けられずに案件を畳む。salvage は貨物を処分して戻ってくる金額
  E.closeLoss = function (d, salvage, why) {
    const G = E.G, C = E.P(d.cuid);
    if (d.paidS < 1) { const b = E.buyJ(d); E.cash(-b, d); d.paidS = b; }
    if (d.adv > 0) { E.cash(-d.adv, d); d.adv = 0; }
    if (salvage > 0) { E.cash(salvage, d); E.post(d, 'sales', salvage); }
    E.post(d, 'cogs', d.paidS);
    const pen = E.sellJ(d) * 0.02; E.post(d, 'penalty', pen); E.cash(-pen, d);
    if (C) C.rel = Math.max(0, C.rel - 8);
    d.ar = 0; d.ap = 0; d.phase = 'review'; d.tags.aborted = 1;
    G.pending = G.pending.filter(e => e.d.deal !== d.id);
    E.dlog(d, why, 'bad');
  };

  /* ---------- 船積書類の点検(L/C決済) ---------- */
  E.makeDocs = function (d) {
    const G = E.G, c = D.COMM[d.cid], S = E.P(d.sid), C = E.P(d.cuid), s = E.S(d.staffId);
    const amt = Math.round(d.sellAmt), last = d.wOrder + d.prodPlan + 1, kc = D.CTRY[C.country], ks = D.CTRY[S.country];
    const other = arr => { let x, t = 0; do { x = E.pick(arr); } while (t++ < 20 && (x.id === kc.id || x.id === ks.id)); return x; };
    const near = D.COUNTRIES.filter(k => k.region === kc.region && k.id !== kc.id);
    const lines = [
      { k: 'amt', doc: '商業送り状', f: '金額', lc: E.usd(amt), v: E.usd(amt), bad: () => E.usd(Math.round(amt * (E.rnd() < 0.5 ? 1.01 : 0.99))) },
      { k: 'desc', doc: '商業送り状', f: '品名', lc: c.n, v: c.n, bad: () => c.n + '(加工品)' },
      { k: 'qty', doc: '包装明細書', f: '数量', lc: E.qty(c, d.qty), v: E.qty(c, d.qty), bad: () => E.qty(c, Math.max(1, Math.round(d.qty * 0.98))) },
      { k: 'date', doc: '船荷証券', f: '船積日', lc: E.dateShort(last) + 'まで', v: E.dateShort(Math.min(G.week, last)), bad: () => E.dateShort(last + 1) },
      { k: 'port', doc: '船荷証券', f: '仕向港', lc: kc.city, v: kc.city, bad: () => (near.length ? other(near) : other(D.COUNTRIES)).city },
      { k: 'cons', doc: '船荷証券', f: '荷受人', lc: '発行銀行の指図人', v: '発行銀行の指図人', bad: () => C.name },
      { k: 'org', doc: '原産地証明書', f: '原産国', lc: ks.n, v: ks.n, bad: () => other(D.COUNTRIES.filter(k => k.size >= 3)).n }
    ];
    const pe = E.clamp((78 - (s ? s.st.ops : 40)) / 170, 0.04, 0.3); // 担当者の実務の力が低いほど間違う
    const out = lines.map(l => { const ng = E.rnd() < pe; return { k: l.k, doc: l.doc, f: l.f, lc: l.lc, v: ng ? l.bad() : l.v, ng }; });
    if (G.week > last) { const x = out.find(l => l.k === 'date'); x.v = E.dateShort(G.week); x.ng = true; } // 本当に船積期限を過ぎている
    return out;
  };
  E.autoDocs = function (d, docs) {
    const s = E.S(d.staffId), pf = E.clamp(((s ? s.st.ops : 40) + 25) / 100, 0.3, 0.97);
    d.docMiss = docs.filter(l => l.ng && E.rnd() > pf).length;
  };
  E.resolveDocs = function (evId, marks, delegate) {
    const G = E.G, idx = G.pending.findIndex(e => e.id === evId); if (idx < 0) return { ok: false };
    const ev = G.pending[idx], d = E.DL(ev.d.deal), docs = ev.d.docs; G.pending.splice(idx, 1);
    if (!d || d.phase === 'cancelled') return { ok: false };
    if (delegate) { E.autoDocs(d, docs); E.dlog(d, '船積書類の点検を担当者に任せた'); return { ok: true, delegate: true, n: docs.filter(l => l.ng).length, missed: d.docMiss }; }
    marks = marks || [];
    const ng = docs.filter(l => l.ng), found = ng.filter(l => marks.includes(l.k)), wrong = marks.filter(k => !docs.find(l => l.k === k).ng);
    d.docMiss = ng.length - found.length;
    E.payExp(d, 'misc', found.length * 2 + wrong.length * 3);
    d.tags.docs = { n: ng.length, found: found.length, wrong: wrong.length };
    if (ng.length && !d.docMiss) E.grow(G.staff.find(x => x.you), 'ops', 0.6);
    E.dlog(d, '船積書類を点検。食い違い' + ng.length + 'か所のうち' + found.length + 'か所を直して銀行に提出' + (d.docMiss ? '(' + d.docMiss + 'か所を見落とした)' : ''), d.docMiss ? 'warn' : 'good');
    return { ok: true, n: ng.length, found: found.map(l => l.k), missed: ng.filter(l => !marks.includes(l.k)).map(l => l.k), wrong };
  };

  /* ---------- 相手先の破綻 ---------- */
  E.partnerFail = function (p, kind) {
    const G = E.G;
    if (p.status === 'bankrupt' || p.status === 'vanished') return;
    p.status = kind; p.limit = 0;
    let hit = false;
    G.deals.forEach(d => {
      if (d.phase === 'done' || d.phase === 'cancelled' || d.phase === 'review') return;
      if (d.sid === p.id) {
        if (d.phase === 'approved') { E.cancelDeal(d, p.name + 'の' + (kind === 'bankrupt' ? '倒産' : '失踪') + 'で中止'); hit = true; }
        else if (d.phase === 'prod' || d.phase === 'inspect') {
          const lost = d.paidS, C = E.P(d.cuid), pen = E.sellJ(d) * 0.03;
          if (lost > 0) { E.post(d, 'bad', lost); G.stats.badDebt += lost; }
          E.post(d, 'penalty', pen); E.cash(-pen, d);
          if (d.adv > 0) E.cash(-d.adv, d);
          if (C) C.rel = Math.max(0, C.rel - 8);
          d.tags.supFail = 1; d.ar = 0; d.ap = 0; d.phase = 'review';
          G.pending = G.pending.filter(e => e.d.deal !== d.id);
          E.dlog(d, p.name + 'が' + (kind === 'bankrupt' ? '倒産' : '姿を消した') + '。商品は届かない', 'bad');
          E.ev('SUPFAIL', { deal: d.id, lost, pen, kind, pid: p.id }); hit = true;
        }
      } else if (d.cuid === p.id) {
        if (d.phase === 'approved') { E.cancelDeal(d, p.name + 'の' + (kind === 'bankrupt' ? '倒産' : '失踪') + 'で中止'); hit = true; }
        else if (['prod', 'inspect', 'ship', 'customs'].includes(d.phase)) {
          const buyJ = E.buyJ(d);
          if (d.paidS < 1) { E.cash(-buyJ, d); d.paidS = buyJ; }
          let resale = 0;
          if (d.adv > 0) E.post(d, 'sales', d.adv);
          else { resale = d.paidS * E.rf(0.78, 0.93); E.cash(resale, d); E.post(d, 'sales', resale); }
          E.post(d, 'cogs', d.paidS);
          d.tags.custFail = 1; d.ar = 0; d.ap = 0; d.phase = 'review';
          G.pending = G.pending.filter(e => e.d.deal !== d.id);
          E.dlog(d, p.name + 'が破綻。行き先を失った貨物を ' + E.yen(resale) + ' で転売した', 'bad');
          E.ev('CUSTFAIL', { deal: d.id, resale, buyJ: d.paidS, pid: p.id }); hit = true;
        } else if (d.phase === 'collect' && d.ar > 0.5) {
          d.col.inst = null; d.tags[kind === 'vanished' ? 'fraud' : 'bk'] = 1;
          E.dlog(d, p.name + 'が' + (kind === 'bankrupt' ? '倒産' : '姿を消した') + '。売掛金 ' + E.yen(d.ar) + ' が残っている', 'bad');
          E.ev(kind === 'vanished' ? 'FRAUD' : 'BANKRUPT', { deal: d.id, ar: d.ar, pid: p.id }); hit = true;
        }
      }
    });
    G.props = G.props.filter(x => x.pl.sid !== p.id && x.pl.cuid !== p.id);
    G.inq = G.inq.filter(x => x.pid !== p.id);
    if (kind === 'bankrupt') E.addNews(p.name + '(' + D.CTRY[p.country].n + ')が経営破綻', 'bad');
    E.wl(p.name + 'が' + (kind === 'bankrupt' ? '経営破綻した' : '姿を消した') + (hit ? '。案件に影響が出ている' : ''), 'bad', { p: p.id });
  };

  /* ---------- レビュー ---------- */
  E.reviewData = function (d) {
    const a = d.a, e = d.est, net = E.dealNet(d), S = E.P(d.sid), C = E.P(d.cuid), t = d.tags;
    const bad = t.late || t.claim || t.bad || t.supFail || t.custFail || t.fraud || t.misremit || t.bribe || t.hush || t.seize || t.quar || t.exphold || t.tp || t.aborted;
    const base = d.planNet != null ? d.planNet : e.net;
    const ratio = base > 0 ? net / base : (net > 0 ? 1 : -1);
    const rank = net < 0 ? 'D' : ratio >= 0.97 && !bad && !t.delay && !t.overdue ? 'S' : ratio >= 0.85 ? 'A' : ratio >= 0.5 ? 'B' : 'C';
    const f = [];
    if (t.supFail) f.push({ k: 'bad', t: '仕入先の破綻で商品が届かなかった。前払いと違約金が損失に' });
    if (t.custFail) f.push({ k: 'bad', t: '販売先の破綻で貨物を投げ売りした' });
    if (t.fraud) f.push({ k: 'bad', t: '販売先が姿を消した。取り込み詐欺' });
    if (t.bk) f.push({ k: 'bad', t: '販売先が倒産し、売掛金が焦げ付いた' });
    if (t.delay) f.push({ k: 'warn', t: '仕入先の生産遅延(計' + t.delay + '週)' });
    if (t.hidden) f.push({ k: 'bad', t: '遅延に気づいたのが出荷予定日だった(監督が書面報告のみ)' });
    if (t.late) f.push({ k: 'bad', t: '納期に' + t.late + '週遅れ、違約金 ' + E.yen(a.penalty || 0) });
    if (t.defectCaught) f.push({ k: 'good', t: '船積み前検査で不良を見つけ、出荷前に対処できた' });
    if (t.discount) f.push({ k: 'warn', t: '不良品を訳あり品として値引き販売した' });
    if (t.hush) f.push({ k: 'bad', t: '不良を知りながら黙って出荷した' });
    if (t.claim) f.push({ k: 'bad', t: '納品後に品質クレーム' + (d.order && !d.order.inspect ? '(検品を付けていなかった)' : '') });
    if (t.damage) f.push({ k: 'bad', t: '輸送中に貨物の' + Math.round(t.damage * 100) + '%が損傷' + (t.dmgIns ? '(海上保険で補填)' : '(無保険)') });
    if (t.hike) f.push({ k: 'warn', t: '仕入先の値上げ要求を受け入れた' });
    if (t.customs) f.push({ k: 'warn', t: '通関で足止め' });
    if (t.bribe) f.push({ k: 'bad', t: '不正な便宜供与に手を染めた(コンプライアンス違反)' });
    if (t.shipDelay || t.ctry) f.push({ k: 'warn', t: '輸送の遅れ' });
    if (t.ctryP) f.push({ k: 'warn', t: '仕入国の混乱で生産が止まった' });
    if (t.seize) f.push({ k: 'bad', t: '輸入国の当局に貨物を差し止められた(仕入先の人権・調達の問題)' });
    if (t.quar) f.push({ k: 'bad', t: '検疫で不合格' + (d.order && !d.order.inspect ? '(船積み前検査を付けていなかった)' : '') });
    if (t.exphold) f.push({ k: 'bad', t: '輸出許可の確認を怠り、税関で' + t.exphold + '週止められた' });
    if (t.docs) f.push({ k: t.docs.found === t.docs.n ? 'good' : 'warn', t: '船積書類の点検: 食い違い' + t.docs.n + 'か所のうち' + t.docs.found + 'か所を発見' + (t.docs.wrong ? '、見当違い' + t.docs.wrong + 'か所' : '') });
    if (t.factor) f.push({ k: 'info', t: '売掛債権を銀行に売って早期に現金化した' });
    if (t.tp) f.push({ k: 'bad', t: '取引と無関係の第三者からの入金を受け取った' });
    if (t.aborted && !t.seize && !t.quar) f.push({ k: 'bad', t: '貨物を届けられず、案件を畳んだ' });
    if (t.disc) f.push({ k: 'warn', t: '船積書類の不備で入金が遅れた' });
    if (t.misremit) f.push({ k: 'bad', t: '誤送金が発生した' });
    if (t.overdue) f.push({ k: 'warn', t: '入金が' + t.overdue + '週遅れた' });
    if (t.bad) f.push({ k: 'bad', t: '貸倒れ ' + E.yen(a.bad || 0) });
    if (t.ins) f.push({ k: 'good', t: '貿易保険が損失を埋めた' });
    if (Math.abs(a.fx || 0) > Math.max(5, e.sell * 0.003)) f.push({ k: a.fx > 0 ? 'good' : 'bad', t: '為替差' + (a.fx > 0 ? '益 ' : '損 ') + E.yen(Math.abs(a.fx)) + (d.pl.hedge ? '' : '(ヘッジなし)') });
    if (!f.length) f.push({ k: 'good', t: '大きなトラブルなく、計画どおりに完了' });
    const pool = [];
    if (S && (t.delay || t.defectCaught || t.claim || t.hidden)) pool.push({ k: 'sup', n: '仕入先に是正を指導する', d: S.name + 'の品質と納期の管理が改善する。' });
    if (t.claim || t.late || t.damage || t.hike) pool.push({ k: 'clause', n: '契約書のひな形を見直す', d: '以後すべての案件で、違約金が減り、仕入先への求償が通りやすくなる(最大5回)。' });
    if (C && E.pOK(C) && (t.overdue || t.bad)) pool.push({ k: 'credit', n: '販売先の与信を洗い直す', d: C.name + 'の最新の信用調査レポートを無償で取り直す。' });
    pool.push({ k: 'doc', n: 'ノウハウを手順書に残す', d: D.CATS[D.COMM[d.cid].cat].n + '分野の知見が通常の2倍たまる。トラブルが減り、交渉が有利になる。' });
    pool.push({ k: 'staff', n: '担当者と振り返り面談をする', d: '担当者が大きく成長し、士気が上がる。' });
    if (C && E.pOK(C)) pool.push({ k: 'cust', n: '販売先と振り返りの場を持つ', d: C.name + 'との関係が深まる。' });
    if (S && E.pOK(S)) pool.push({ k: 'srel', n: '仕入先を訪ねて礼を言う', d: S.name + 'との関係が深まる。' });
    return { net, rank, ratio, base, factors: f, options: pool.slice(0, 3), exp: E.dealExp(d) };
  };
  E.finishReview = function (id, key) {
    const G = E.G, d = E.DL(id); if (!d || d.phase !== 'review') return { ok: false };
    const r = E.reviewData(d), c = D.COMM[d.cid], S = E.P(d.sid), C = E.P(d.cuid), s = E.S(d.staffId);
    if (!r.options.some(o => o.k === key)) key = r.options[0].k;
    G.know[c.cat] = Math.min(20, +((G.know[c.cat] || 0) + (key === 'doc' ? 0.7 : 0.35)).toFixed(2));
    if (key === 'sup' && S) { S.h.quality = Math.min(98, S.h.quality + 5); S.h.reliab = Math.min(98, S.h.reliab + 5); }
    if (key === 'clause') G.clause = Math.min(5, G.clause + 1);
    if (key === 'credit' && C && E.pOK(C)) E.doInv(C, 'agency', null);
    if (key === 'cust' && C) C.rel = Math.min(100, C.rel + 6);
    if (key === 'srel' && S) S.rel = Math.min(100, S.rel + 6);
    if (s) {
      E.grow(s, 'pm', key === 'staff' ? 1.6 : 0.5); E.grow(s, 'ops', key === 'staff' ? 1.2 : 0.4);
      s.morale = E.clamp(s.morale + ({ S: 5, A: 3, B: 1, C: -1, D: -5 }[r.rank]) + (key === 'staff' ? 6 : 0), 0, 100);
    }
    E.repUp({ S: 1, A: 0.6, B: 0.2, C: 0, D: -1.5 }[r.rank]);
    G.stats.deals++; if (r.net > 0) G.stats.wins++;
    d.rev = { rank: r.rank, net: r.net, key, w: G.week };
    d.phase = 'done';
    [S, C].forEach(p => { if (p && (p.h.sanc || p.h.anti) && !p.bomb) { p.bomb = true; G.bombs.push({ w: G.week + E.ri(4, 16), k: 'COMPHIT', pid: p.id }); } });
    E.mission('review');
    return { ok: true, rank: r.rank };
  };
})(typeof window !== 'undefined' ? window : globalThis);
