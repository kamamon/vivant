/* 商事の仕事 画面(5) 入札・長期契約・海外拠点・保全・貸付・投資先の経営 */
(function () {
  'use strict';
  const D = window.DATA, E = window.E, U = window.U, h = U.h, ic = U.ic, yen = E.yen;
  const sevN = { 3: '重', 2: '中', 1: '軽' };
  const issueList = iss => iss.length ? '<ul class="pl">' + iss.slice().sort((a, b) => b.s - a.s).map(i => '<li><b class="' + (i.s === 3 ? 'r' : i.s === 2 ? 'w' : 'dim') + '">' + sevN[i.s] + '</b> ' + D.ISSUES[i.c].t + '</li>').join('') + '</ul>' : '<div class="g sm">指摘なし。</div>';
  const tg = (on, a, data, t, sub, off) => '<button class="card ' + (on ? 'on' : '') + '" data-a="' + a + '" ' + (data || '') + (off ? ' disabled' : '') + '><span class="t"><span>' + t + '</span><span class="xs ' + (on ? '' : 'dim') + '">' + (on ? '付ける' : '付けない') + '</span></span><span class="s">' + (off || sub) + '</span></button>';
  const pbtn = p => p ? '<button class="b sm" style="min-height:28px;padding:1px 8px" data-a="open" data-t="partner" data-id="' + p.id + '">' + h(p.name) + '</button>' : '—';
  const cost = t => '<span class="num" style="font-weight:400">' + t + '</span>';
  U.tb = {}; U.ctn = null;

  /* ====================================================================
     入札
     ==================================================================== */
  U.tenderSection = function () {
    const G = E.G, open = G.tenders.filter(t => t.st === 'open'), past = G.tenders.filter(t => t.st === 'won' || t.st === 'lost').slice(-4).reverse();
    const row = function (t) {
      const c = D.COMM[t.cid], left = t.until - G.week;
      const tag = t.st === 'open' ? (t.bid ? U.chip('応札済み', 'g') : t.skip ? U.chip('見送り') : '') : U.chip(t.st === 'won' ? '落札' : t.declined ? '辞退' : '落選', t.st === 'won' ? 'g' : '');
      return '<button class="row" data-a="open" data-t="tender" data-id="' + t.id + '">' + U.ci(t.cid) + '<div class="f1"><div class="t">' + c.n + ' ' + E.qty(c, t.qty) + ' ' + tag + '</div><div class="s">' + h(t.name) + '</div><div class="s">' +
        (t.st === 'open' ? (left <= 0 ? '<b class="w">今週が締切</b>' : '締切まであと' + left + '週') + ' / 競合' + t.n + '社' : E.dateShort(t.cw) + 'に結果が出た') + '</div></div>' + ic('go', 'go') + '</button>';
    };
    return '<section class="sh"><h2><span>入札</span>' + ic('gavel') + '</h2><div>' + (open.length || past.length ? open.map(row).join('') + past.map(row).join('') : '<div class="empty">いま応札できる入札はない。海外拠点を置いた地域からは、公告が多く入ってくる。</div>') + '</div></section>';
  };
  U.SHEET.tender = function (id) {
    const G = E.G, t = G.tenders.find(x => x.id === id); if (!t) return null;
    const c = D.COMM[t.cid], k = D.CTRY[t.country], fx = G.fx.r, left = t.until - G.week;
    const kb = '<button class="b sm" style="min-height:26px;padding:0 7px" data-a="open" data-t="ctry" data-k="' + k.id + '">' + k.n + '</button>' + (k.id === 'JP' ? '' : '<small class="' + U.riskCls(k) + '" style="display:block;white-space:nowrap;margin-top:2px">OECD' + E.catLabel(k) + '</small>');
    let s = '<div class="fx mb8">' + U.ci(t.cid) + '<div><b class="mi" style="font-size:17px">' + c.n + ' ' + E.qty(c, t.qty) + '</b><div class="xs dim">' + (t.kind === 'gov' ? '政府調達の一般競争入札' : '民間企業の指名競争') + '</div></div></div>' +
      '<div class="form">' + U.fc('発注者', h(t.name)) + U.fc('国', kb) +
      U.fc('金額の目安', yen(E.tenderRef(t) * t.qty * fx / 1e4) + '<small> いまの相場</small>') + U.fc('支払い', D.PAYC[t.payC].n) +
      U.fc('締切', E.dateShort(t.until) + (t.st === 'open' ? '<small> ' + (left <= 0 ? '今週' : 'あと' + left + '週') + '</small>' : '')) + U.fc('競合', t.n + '社') + '</div>';
    if (t.st !== 'open') {
      const b = t.bid, low = t.low ? E.usd(t.low) + '/' + c.unit : '—';
      if (t.st === 'award') s += '<div class="note">落札した。契約を結ぶか、辞退するかを決める。</div>';
      else if (t.st === 'won') s += '<div class="note"><b>落札して契約した。</b> こちらの札 ' + E.usd(b.unit) + '/' + c.unit + '、競合の最安値 ' + low + '。' + (t.did && E.DL(t.did) ? '<div class="mt8"><button class="b sm" data-a="open" data-t="deal" data-id="' + t.did + '">案件を開く</button></div>' : '') + '</div>';
      else s += '<div class="note w"><b>' + (t.declined ? '落札したが辞退した。' : t.dropped ? '落札したが、仕入先を失って契約できなかった。' : '落札できなかった。') + '</b> こちらの札 ' + E.usd(b.unit) + '/' + c.unit + '、' + (t.declined || t.dropped ? '競合の最安値 ' : '落札価格 ') + low + '。</div>';
      return { title: '入札', body: s };
    }
    s += '<div class="note">いちばん安い札が落札する。競合は締切の週の相場を見て札を入れてくる。早く入れた札は、相場が動くと外れやすい。締切までは何度でも入れ直せる。</div>';
    const it = E.tenderIntelNow(t);
    s += '<h3 class="sec">競合の出方</h3>' + (it ? '<div class="note">競合の最安値の見立て(いまの相場で): <b class="num" style="color:var(--ink)">' + E.usd(it.lo) + ' 〜 ' + E.usd(it.hi) + '</b> /' + c.unit + '。見立てが外れることもある。</div>'
      : '<button class="b sm" data-a="tenderIntel" data-id="' + id + '">競合の出方を探る' + cost(yen(E.tenderIntelCost())) + '</button><div class="xs dim mt8">営業の力が高い社員がいるほど、また現地に拠点があるほど、見立ては正確になる。</div>');
    const st = U.tb[id] = U.tb[id] || { sid: t.bid ? t.bid.sid : null, mi: 4, firm: true, hedge: true };
    const ss = E.tenderSuppliers(t).sort((a, b) => a.q.price - b.q.price);
    if (st.sid && !ss.some(x => x.p.id === st.sid)) st.sid = null;
    s += '<h3 class="sec">仕入先 <small>どこから調達するか</small></h3>';
    if (!ss.length) s += '<div class="note w">' + c.n + 'の仕入先がいない。締切までに開拓できれば応札できる。</div>';
    else s += ss.filter(x => !st.sid || x.p.id === st.sid).map(function (x) {
      const p = x.p, on = st.sid === p.id, rf = E.redFlags(p).length;
      return '<button class="card ' + (on ? 'on' : '') + '" data-a="tbSet" data-id="' + id + '" data-k="sid" data-v="' + p.id + '"' + (x.cap ? '' : ' disabled') + '><span class="t"><span>' + h(p.name) + '</span><span class="num">' + E.usd(x.q.price) + '</span></span><span class="s">' + U.ctry(p.country) + ' / 関係 ' + Math.round(p.rel) + ' / ' + k.n + 'まで' + E.transit(p.country, t.country) + '週' +
        (x.cap ? '' : ' / <b class="w">供給力が足りない</b>') + (rf ? ' / <b class="w">懸念' + rf + '</b>' : '') + (E.invCount(p) === 0 ? ' / <b class="w">未調査</b>' : '') + (E.tooGood(p, t.cid) ? ' / <b class="w">異例の好条件</b>' : '') + (on ? ' / 押すと選び直せる' : '') + '</span></button>';
    }).join('');
    let foot = '<button class="b" data-a="tenderSkip" data-id="' + id + '">見送る</button>';
    if (st.sid) {
      const S = E.P(st.sid), canFirm = S.rel >= 40, o = { sid: st.sid, hedge: st.hedge };
      if (!canFirm) st.firm = false;
      const opts = E.TENDER_M.map(m => ({ m, unit: E.tenderUnitFor(t, o, m) }));
      const cur = opts[st.mi] || opts[4], r = E.tenderEst(t, { sid: st.sid, hedge: st.hedge, unit: cur.unit }), est = r.est, rk = E.rank();
      s += '<h3 class="sec">札の値段 <small>狙う利益率で決める</small></h3><select data-c="tbMi" data-id="' + id + '" aria-label="札の値段">' + opts.map((x, i) => '<option value="' + i + '"' + (i === st.mi ? ' selected' : '') + '>' + E.usd(x.unit) + '/' + c.unit + '(利益率 ' + (x.m * 100).toFixed(1) + '%)</option>').join('') + '</select>';
      if (it) s += '<div class="xs mt8 ' + (cur.unit <= it.lo ? 'g' : cur.unit <= it.hi ? 'w' : 'r') + '">' + (cur.unit <= it.lo ? 'この札は、見立ての下限より安い。' : cur.unit <= it.hi ? 'この札は、見立ての幅の中にある。五分五分。' : 'この札は、見立ての上限より高い。まず落札できない。') + '</div>';
      s += '<h3 class="sec">備え</h3>' + tg(st.firm && canFirm, 'tbSet', 'data-id="' + id + '" data-k="firm"', '仕入先から確定見積りを取る', '落札するまで仕入値を動かさない約束をもらう。取らなければ、落札した週の相場で買うことになる。', canFirm ? null : '関係40以上の仕入先だけが応じてくれる') +
        (est.fxExpo > 1 ? tg(st.hedge, 'tbSet', 'data-id="' + id + '" data-k="hedge"', '為替予約', '費用 ' + yen(est.fxExpo * 0.004) + '。為替が動いても円の手取りが変わらない。') : '');
      s += '<h3 class="sec">落札した場合の収支 <small>' + h(S.name) + 'から調達</small></h3><table class="tb"><tr><td class="lb">売上</td><td>' + yen(est.sell) + '</td></tr><tr><td class="lb">仕入' + (r.payS === 'advance' ? '(先方が前払いを要求)' : '') + '</td><td>' + yen(-est.buy, true) + '</td></tr>' +
        '<tr><td class="lb">運賃・保険・諸掛</td><td>' + yen(-(est.freight + est.cargoIns + est.misc + est.sup), true) + '</td></tr><tr><td class="lb">L/C・為替予約・履行保証の費用</td><td>' + yen(-(est.lcFee + est.hedgeFee + est.perfFee), true) + '</td></tr><tr><td class="lb">社内金利(' + est.fundWeeks + '週)</td><td>' + yen(-est.interest, true) + '</td></tr>' +
        '<tr class="tot"><td>純利益</td><td class="' + (est.net < 0 ? 'r' : '') + '">' + yen(est.net) + '<small> ' + E.pct(est.margin) + '</small></td></tr></table>';
      s += '<div class="form mt8">' + U.fc('入札保証金', yen(est.sell * 0.01) + '<small> 結果が出れば戻る</small>') + U.fc('準備の費用', t.bid ? '<small>支払い済み</small>' : yen(E.tenderPrep(t))) +
        U.fc('必要な資金', yen(est.buy + est.exp)) + U.fc('回せる資金', '<span class="' + (E.fundsFree() < est.buy + est.exp ? 'r' : '') + '">' + yen(E.fundsFree()) + '</span>') +
        U.fc('履行期限', '落札から' + (est.lead + est.tr + 2 + t.grace) + '週<small> 生産' + est.lead + '+輸送' + est.tr + '+余裕</small>', 'w2') + '</div>';
      s += '<div class="note">落札すると、契約額の5%(' + yen(est.sell * 0.05) + ')の履行保証を差し入れる。期限に3週以上遅れるか、届けられないと没収される。</div>';
      if (est.sell > rk.dealAuth) s += '<div class="note w">契約額があなたの決裁権限(' + yen(rk.dealAuth) + ')を超える。応札には審査部の事前承認が要る。仕入先の信用調査とコンプライアンスチェックが済んでいて、利益率が1.5%以上あること。</div>';
      foot = (t.bid ? '<button class="b red" data-a="tenderUnbid" data-id="' + id + '">取り下げる</button>' : foot) + '<button class="b go f1" data-a="tenderBid" data-id="' + id + '">' + ic('gavel') + (t.bid ? 'この値段で入れ直す' : 'この値段で応札する') + '</button>';
    }
    if (t.bid) s += '<div class="note"><b>応札済み。</b> ' + E.usd(t.bid.unit) + '/' + c.unit + '(' + (E.P(t.bid.sid) ? h(E.P(t.bid.sid).name) : '—') + 'から調達' + (t.bid.firm ? '、確定見積りあり' : '、確定見積りなし') + ')。結果は締切の翌週に出る。</div>';
    return { title: '入札', body: s, foot };
  };
  U.act.tbSet = function (d) { const st = U.tb[+d.id]; if (!st) return; if (d.k === 'sid') st.sid = st.sid === +d.v ? null : +d.v; else st[d.k] = !st[d.k]; U.render(); };
  U.chg.tbMi = function (v, d) { const st = U.tb[+d.id]; if (st) { st.mi = +v; U.render(); } };
  U.act.tenderIntel = function (d) { U.done(E.tenderIntel(+d.id), '競合の動きを探らせた'); U.render(); };
  U.act.tenderSkip = function (d) { E.skipTender(+d.id); E.save(); U.sheets = []; U.tip('この入札は見送る', 'info'); U.render(); };
  U.act.tenderUnbid = function (d) { U.done(E.unbidTender(+d.id), '札を取り下げた。入札保証金は戻った', 'info'); U.render(); };
  U.act.tenderBid = function (d) {
    const id = +d.id, t = E.G.tenders.find(x => x.id === id), st = U.tb[id]; if (!t || !st || !st.sid) return;
    const c = D.COMM[t.cid], unit = E.tenderUnitFor(t, { sid: st.sid, hedge: st.hedge }, E.TENDER_M[st.mi]);
    const r = E.bidTender(id, { sid: st.sid, unit, firm: st.firm, hedge: st.hedge });
    if (!r.ok) {
      if (r.rejected) return U.say({ kind: 'bad', title: '応札は認められなかった', pre: '<div class="rt">' + U.hk('否決', 'in') + '</div>', body: '<p>' + h(r.msg) + '</p>' });
      return U.tip(r.msg || 'いまはできません', 'warn');
    }
    E.save(); U.sheets = [];
    U.say({ kind: 'good', title: '札を入れた', pre: '<div class="rt">' + U.hk(r.by === 'self' ? '決裁' : '承認', 'in') + '</div>', body: '<p>' + h(t.name) + 'の' + c.n + 'に、' + E.usd(unit) + '/' + c.unit + ' で応札した。入札保証金 ' + yen(r.bond) + ' を積んだ' + (r.prep ? '。準備の費用は ' + yen(r.prep) : '') + '。</p><p class="sm dim">結果は締切(' + E.dateShort(t.until) + ')の翌週に出る。それまでは入れ直せる。</p>' });
  };

  /* ====================================================================
     長期契約
     ==================================================================== */
  const CT_ST = { on: '履行中', end: '満了', cancel: '解約', 'void': '打ち切り' };
  U.ctSection = function () {
    const G = E.G, on = G.cts.filter(c => c.st === 'on'), past = G.cts.filter(c => c.st !== 'on').slice(-3).reverse();
    if (!on.length && !past.length) return '';
    const row = function (ct) {
      const c = D.COMM[ct.cid], S = E.P(ct.sid), C = E.P(ct.cuid);
      return '<button class="row" data-a="open" data-t="ct" data-id="' + ct.id + '">' + U.ci(ct.cid) + '<div class="f1"><div class="t">' + c.n + ' ' + E.qty(c, ct.qty) + ' × ' + ct.n + '回 ' + U.chip(CT_ST[ct.st], ct.st === 'on' ? 'gr' : '') + '</div><div class="s">' + h(S ? S.name : '—') + ' から ' + h(C ? C.name : '—') + ' へ</div><div class="s">' +
        (ct.st === 'on' ? '第' + (ct.done + 1) + '回の出荷は' + E.dateShort(ct.next) + ' / ' : '') + 'ここまでの損益 ' + yen(E.ctNet(ct), true) + '</div></div>' + ic('go', 'go') + '</button>';
    };
    return '<section class="sh"><h2><span>長期契約</span>' + ic('contract') + '</h2><div>' + on.map(row).join('') + past.map(row).join('') + '</div></section>';
  };
  U.act.ctNew = function (d) {
    U.ctn = { cid: (d && d.cid) || null, sid: null, cuid: null, n: 6, ivX: 0, qtyF: 1, price: 'link', payS: null, payC: null, hedge: true, tradeIns: false, careful: true, staffId: null };
    U.open('ctNew', null);
  };
  const ctSide = (role, cid) => E.G.partners.filter(p => p.role === role && E.pOK(p) && p.pol !== 'no' && p.items.some(i => i.cid === cid));
  const ctNo = (p, cid) => E.ctWhyNot(p) || (E.ctBusy(p, cid) ? 'この商材で別の長期契約がある' : null);
  U.SHEET.ctNew = function () {
    const G = E.G, st = U.ctn; if (!st) return null;
    const title = '長期契約を結ぶ'; let s = '';
    if (!st.cid) {
      s += '<p class="sm dim mb8">実績のある仕入先と販売先を組み合わせ、決まった数量を決まった間隔で流す。出荷のたびに発注まで自動で進むので、手が空く。そのぶん、値段は少し譲る。</p>';
      const cs = D.COMMS.filter(c => E.catOpen(c.cat)).map(c => ({ c, S: ctSide('S', c.id), C: ctSide('C', c.id) })).filter(x => x.S.length && x.C.length);
      if (!cs.length) return { title, body: s + '<div class="note w">組める商材がまだない。同じ商材の仕入先と販売先がそろっていることが前提になる。</div>' };
      s += cs.map(function (x) {
        const a = x.S.filter(p => !ctNo(p, x.c.id)).length, b = x.C.filter(p => !ctNo(p, x.c.id)).length, ok = a && b;
        return '<button class="card" data-a="ctSet" data-k="cid" data-v="' + x.c.id + '"' + (ok ? '' : ' disabled') + '><span class="t"><span class="fx">' + U.ci(x.c.id, 's') + x.c.n + '</span></span><span class="s">' + (ok ? '結べる相手: 仕入先' + a + '社・販売先' + b + '社' : '関係45以上で、取引の実績がある相手が両側に要る') + '</span></button>';
      }).join('');
      return { title, body: s };
    }
    const c = D.COMM[st.cid], m = G.px[c.id].p;
    s += '<div class="fx sb"><div class="fx">' + U.ci(c.id) + '<div><b class="mi" style="font-size:18px">' + c.n + '</b> <span class="sm dim num">相場 ' + E.usd(m) + '/' + c.unit + '</span></div></div><button class="b sm" data-a="ctSet" data-k="cid" data-v="">選び直す</button></div>';
    const pk = function (role) {
      const k = role === 'S' ? 'sid' : 'cuid', cur = st[k];
      const card = function (p, on) {
        const q = E.quote(p, c.id), no = on ? null : ctNo(p, c.id);
        return '<button class="card ' + (on ? 'on' : '') + '" data-a="ctSet" data-k="' + k + '" data-v="' + (on ? '' : p.id) + '"' + (no ? ' disabled' : '') + '><span class="t"><span>' + h(p.name) + '</span><span class="num">' + E.usd(q.price) + '</span></span><span class="s">' + U.ctry(p.country) + ' / 格付 ' + (p.rating || '未') + ' / 関係 ' + Math.round(p.rel) + ' / 実績 ' + p.st.deals + '件' + (no ? ' / <b class="w">' + no + '</b>' : '') + '</span></button>';
      };
      if (cur && E.P(cur)) return card(E.P(cur), true);
      return ctSide(role, c.id).sort((x, y) => (role === 'S' ? 1 : -1) * (E.quote(x, c.id).price - E.quote(y, c.id).price)).map(p => card(p, false)).join('');
    };
    s += '<h3 class="sec">仕入先</h3>' + pk('S') + '<h3 class="sec">販売先</h3>' + pk('C');
    if (!st.sid || !st.cuid) return { title, body: s + '<div class="note">仕入先と販売先を決めると、条件と収支が出る。</div>' };
    const S = E.P(st.sid), C = E.P(st.cuid), rk = E.rank();
    const mk = () => E.ctPlan({ cid: st.cid, sid: st.sid, cuid: st.cuid, qtyF: st.qtyF, price: st.price, payS: st.payS, payC: st.payC, hedge: st.hedge, tradeIns: st.tradeIns, staffId: st.staffId });
    let pl = mk(); if (!pl) return null;
    if (!st.payS) st.payS = pl.payS;
    if (E.termOK(pl, 'S', st.payS)) st.payS = ['lc', 'after', 'advance'].find(x => !E.termOK(pl, 'S', x)) || pl.payS;
    if (!st.payC) st.payC = pl.payC;
    if (E.termOK(pl, 'C', st.payC)) st.payC = ['lc', 'open30', 'advance', 'open60', 'open90'].find(x => !E.termOK(pl, 'C', x)) || pl.payC;
    if (!st.staffId || !E.S(st.staffId)) st.staffId = pl.staffId;
    const open = st.payC.indexOf('open') === 0, insOff = !open ? '掛け売りのときだけ使える' : E.insOK(C);
    if (st.tradeIns && insOff) st.tradeIns = false;
    pl = mk();
    const est = E.planCalc(pl), iss = E.audit(pl).filter(i => i.c !== 'NEWP'), minIv = E.ctMinIv(est), iv = minIv + st.ivX;
    const seg = (k, arr, cur) => '<div class="seg">' + arr.map(x => '<button class="' + (cur === x[0] ? 'on' : '') + '" data-a="ctSet" data-k="' + k + '" data-v="' + x[0] + '">' + x[1] + '</button>').join('') + '</div>';
    s += '<h3 class="sec">出荷の回数と間隔</h3>' + seg('n', [[4, '4回'], [6, '6回'], [8, '8回'], [12, '12回']], st.n) + '<div class="mt8">' + seg('ivX', [[0, minIv + '週ごと'], [2, (minIv + 2) + '週ごと'], [4, (minIv + 4) + '週ごと']], st.ivX) + '</div>' +
      '<div class="xs dim mt8">全部で約' + (iv * st.n) + '週。同じ相手との間では、納品が済むまでこの商材の単発の商談はできない。</div>';
    s += '<h3 class="sec">1回の数量</h3>' + seg('qtyF', [0.5, 0.75, 1].map(f => [f, E.qty(c, f >= 1 ? pl.maxQty : Math.max(1, E.niceQty(pl.maxQty * f)))]), st.qtyF);
    s += '<h3 class="sec">値段の決め方</h3>' +
      '<button class="card ' + (st.price === 'link' ? 'on' : '') + '" data-a="ctSet" data-k="price" data-v="link"><span class="t"><span>市況連動</span></span><span class="s">売値も仕入値も、出荷する週の相場に同じ比率で連動させる。値ざやはほぼ一定。相手に数量を約束する代わりに、売値を1%譲る。</span></button>' +
      '<button class="card ' + (st.price === 'fix' ? 'on' : '') + '" data-a="ctSet" data-k="price" data-v="fix"><span class="t"><span>固定価格</span></span><span class="s">売値をいまの値段で固定する。売値は譲らずに済むが、仕入値は相場で動く。相場が上がれば利益が削られ、下がれば増える。あとから先物で仕入値を固定することもできる。</span></button>';
    const sel = (cid, map, cur, side) => '<select data-c="' + cid + '" aria-label="支払条件">' + Object.keys(map).map(x => { const no = E.termOK(pl, side, x); return '<option value="' + x + '"' + (cur === x ? ' selected' : '') + (no ? ' disabled' : '') + '>' + map[x].n + (no ? '(' + no + ')' : '') + '</option>'; }).join('') + '</select>';
    s += '<h3 class="sec">支払条件</h3><div class="grid2"><label class="xs dim">仕入先へ' + sel('ctPayS', D.PAYS, st.payS, 'S') + '</label><label class="xs dim">販売先から' + sel('ctPayC', D.PAYC, st.payC, 'C') + '</label></div>';
    s += '<h3 class="sec">備え</h3>' + (est.fxExpo > 1 || st.hedge ? tg(st.hedge, 'ctSet', 'data-k="hedge"', '為替予約', '出荷のたびに為替を予約する。1回あたり ' + yen(est.fxExpo * 0.004) + '。') : '') +
      tg(st.tradeIns && !insOff, 'ctSet', 'data-k="tradeIns"', '貿易保険(取引信用保険)', '出荷のたびに付ける。販売先が払えなくなったとき、9割が補償される。', insOff || null) +
      '<div class="xs dim mt8 mb8">発注の手配</div>' + seg('careful', [['0', '標準'], ['1', '念入り']], st.careful ? '1' : '0') + '<div class="xs dim mt8">念入りにすると、毎回、遅延ペナルティ条項と(品質にうるさい商材では)詳細な仕様書・船積み前検査を付ける。費用はかかるが、事故が減る。</div>' +
      '<h3 class="sec">担当者</h3><select data-c="ctStaff" aria-label="担当者">' + G.staff.map(x => '<option value="' + x.id + '"' + (st.staffId === x.id ? ' selected' : '') + '>' + h(x.name) + (x.you ? '(あなた)' : '') + ' 案件' + E.load(x) + '/' + E.cap(x) + ' 実務' + x.st.ops + ' 監督' + x.st.pm + '</option>').join('') + '</select><div class="xs dim mt8">部下に任せると、船積書類の点検も部下が行う。手がふさがっていれば、出荷のたびに空いている社員へ回る。</div>';
    const total = est.sell * st.n, self = total <= rk.dealAuth * 3;
    s += '<h3 class="sec">収支の見込み <small>いまの相場が続いたとして</small></h3><table class="tb"><tr><td class="lb">1回の売上</td><td>' + yen(est.sell) + '</td></tr><tr><td class="lb">1回の仕入</td><td>' + yen(-est.buy, true) + '</td></tr><tr><td class="lb">1回の経費</td><td>' + yen(-est.exp, true) + '</td></tr>' +
      '<tr class="tot"><td>1回の純利益</td><td class="' + (est.net < 0 ? 'r' : '') + '">' + yen(est.net) + '<small> ' + E.pct(est.margin) + '</small></td></tr><tr class="tot"><td>全' + st.n + '回の純利益</td><td class="' + (est.net < 0 ? 'r' : '') + '">' + yen(est.net * st.n) + '</td></tr></table>';
    s += '<div class="form mt8">' + U.fc('契約の総額', yen(total)) + U.fc('決裁', self ? '自己決裁' : '審査部の審査') +
      U.fc('販売先の与信', est.open ? '<span class="' + (E.exposure(C) + est.expC > C.limit ? 'r' : '') + '">' + yen(E.exposure(C) + est.expC) + '</span><small> / 限度 ' + yen(C.limit) + '</small>' : '<small>信用を供与しない</small>') + U.fc('1回に必要な資金', yen(est.buy + est.exp)) + '</div>';
    s += '<h3 class="sec">審査部の目 <small>' + (self ? yen(rk.dealAuth * 3) + 'まではあなたの決裁' : '指摘が重いと否決される') + '</small></h3>' + issueList(iss) +
      '<div class="note">出荷のたびに与信枠と資金を確かめる。足りなければその回は出荷できず、売値の2%の違約金を払う。2回重なると、契約は相手から打ち切られる。</div>';
    return { title, body: s, foot: '<div class="f1"><div class="xs dim">1回の純利益</div><b class="num ' + (est.net < 0 ? 'r' : '') + '">' + yen(est.net) + '</b></div><button class="b go" data-a="ctSign" data-iv="' + iv + '">' + ic('contract') + '契約を結ぶ</button>' };
  };
  U.act.ctSet = function (d) {
    const st = U.ctn, k = d.k, v = d.v; if (!st) return;
    if (k === 'cid') { st.cid = v || null; st.sid = st.cuid = null; st.payS = st.payC = null; }
    else if (k === 'sid' || k === 'cuid') { st[k] = v ? +v : null; st.payS = st.payC = null; }
    else if (k === 'hedge' || k === 'tradeIns') st[k] = !st[k];
    else if (k === 'careful') st.careful = v === '1';
    else if (k === 'price') st.price = v;
    else st[k] = +v;
    U.render();
  };
  U.chg.ctPayS = v => { U.ctn.payS = v; U.render(); };
  U.chg.ctPayC = v => { U.ctn.payC = v; U.render(); };
  U.chg.ctStaff = v => { U.ctn.staffId = +v; U.render(); };
  U.act.ctSign = function (d) {
    const st = U.ctn; if (!st) return;
    const r = E.signContract(Object.assign({}, st, { iv: +d.iv }));
    if (!r.ok) {
      if (r.rejected) return U.say({ kind: 'bad', title: '長期契約は否決された', pre: '<div class="rt">' + U.hk('否決', 'in') + '</div>', body: '<p>審査部のコメント:</p>' + issueList(r.issues) + '<p class="sm dim">指摘をつぶして出し直そう。</p>' });
      return U.say({ kind: 'warn', title: 'このままでは結べない', body: '<p>' + h(r.msg || '') + '</p>' });
    }
    E.save(); U.ctn = null; U.sheets = [];
    const c = D.COMM[r.ct.cid];
    U.say({ kind: 'good', title: '長期契約を結んだ', pre: '<div class="rt">' + U.hk(r.by === 'self' ? '決裁' : '承認', 'in') + '</div>', body: '<p><b>' + c.n + ' ' + E.qty(c, r.ct.qty) + ' × ' + r.ct.n + '回</b>。' + r.ct.iv + '週ごとに、発注まで自動で進む。最初の出荷は来週。</p><p class="sm dim">遅延や品質の問題が起きたときは、いつもどおりあなたに上がってくる。</p>' });
  };
  U.SHEET.ct = function (id) {
    const G = E.G, ct = G.cts.find(x => x.id === id); if (!ct) return null;
    const c = D.COMM[ct.cid], S = E.P(ct.sid), C = E.P(ct.cuid), m = G.px[ct.cid].p, on = ct.st === 'on';
    let s = '<div class="fx mb8">' + U.ci(ct.cid) + '<div><b class="mi" style="font-size:17px">' + c.n + ' ' + E.qty(c, ct.qty) + ' × ' + ct.n + '回</b><div class="xs dim">' + E.dateShort(ct.w0) + 'に締結 / ' + CT_ST[ct.st] + '</div></div></div>' +
      '<div class="form">' + U.fc('仕入先', pbtn(S)) + U.fc('販売先', pbtn(C)) + U.fc('出荷', ct.done + ' / ' + ct.n + '回<small> ' + ct.iv + '週ごと</small>') + U.fc('次の出荷', on ? E.dateShort(ct.next) : '—') +
      U.fc('値段の決め方', ct.price === 'fix' ? '固定価格' + (ct.hedge ? '<small> 先物でヘッジ済み</small>' : '') : '市況連動') + U.fc('支払い / 回収', D.PAYS[ct.payS].n.replace('(T/T送金)', '') + ' / ' + D.PAYC[ct.payC].n) +
      U.fc('ここまでの損益', '<span class="' + (E.ctNet(ct) < 0 ? 'r' : '') + '">' + yen(E.ctNet(ct), true) + '</span>') + U.fc('出荷できなかった回', ct.fails + '回' + (ct.pen > 0.5 ? '<small> 違約金 ' + yen(ct.pen) + '</small>' : '')) + '</div>';
    if (on) {
      const est = E.ctPreview(ct), ch = m / ct.m0 - 1;
      if (est) s += '<div class="note ' + (est.net < 0 ? 'r' : '') + '">相場は契約したときから <b class="num">' + U.pctS(ch) + '</b>。次の出荷の見込み利益は <b class="num">' + yen(est.net, true) + '</b>(契約時の見込み ' + yen(ct.net0) + ')。' + (ct.price === 'fix' && !ct.hedge ? '固定価格なので、相場が上がるほど利益が削られる。' : '') + '</div>';
      if (ct.price === 'fix' && !ct.hedge) s += '<button class="b sm" data-a="ctHedge" data-id="' + id + '">残りの仕入値をいまの相場で固定する(先物ヘッジ)</button><div class="xs dim mt8">出荷のたびに仕入額の1%の費用がかかる。いちど固定すると外せない。相場が下がっても、その恩恵は受けられなくなる。</div>';
    }
    const ds = ct.deals.map(i => E.DL(i)).filter(Boolean).reverse();
    s += '<h3 class="sec">出荷した回 <small>' + ds.length + '件</small></h3>' + (ds.length ? '<div>' + ds.map(d => d.phase === 'done' || d.phase === 'cancelled' ? '<button class="row" data-a="open" data-t="' + (d.phase === 'done' ? 'review' : 'deal') + '" data-id="' + d.id + '">' + (d.rev ? U.hk(d.rev.rank, 'h s') : U.hk('中止', 's no')) + '<div class="f1"><div class="t sm">' + E.dateShort(d.w0) + 'の出荷</div></div><span class="num sm ' + (E.dealNet(d) < 0 ? 'r' : '') + '">' + yen(E.dealNet(d), true) + '</span></button>' : U.dealRow(d)).join('') + '</div>' : '<div class="sm dim">まだない。</div>');
    if (on) s += '<h3 class="sec">解約</h3><button class="b sm red" data-a="ctCancel" data-id="' + id + '">この契約を解約する' + cost('違約金 ' + yen(E.ctCancelCost(ct))) + '</button><div class="xs dim mt8">残りの出荷分の3%を違約金として払う。両方の相手との関係が悪くなる。</div>';
    return { title: '長期契約', body: s };
  };
  U.act.ctHedge = function (d) { U.done(E.ctHedge(+d.id), '残りの仕入値を、いまの相場で固定した'); U.render(); };
  U.act.ctCancel = function (d) {
    const ct = E.G.cts.find(x => x.id === +d.id); if (!ct) return;
    U.say({ kind: 'warn', title: '長期契約を解約する', body: '<p>違約金 ' + yen(E.ctCancelCost(ct)) + ' を払い、残り' + (ct.n - ct.done) + '回の出荷を取りやめる。すでに発注した分は、そのまま最後まで進む。</p>', btns: [{ l: 'やめる', a: 'dlgClose' }, { l: '解約する', a: 'ctCancelDo', cls: 'red', d: 'data-id="' + ct.id + '"' }] });
  };
  U.act.ctCancelDo = function (d) { U.dialog = null; const r = E.cancelContract(+d.id); U.done(r, r.ok ? '解約した。違約金 ' + yen(r.pen) : '', 'warn'); U.render(); };

  /* ====================================================================
     取引先の画面に足す分: 保全と貸付
     ==================================================================== */
  U.secBlock = function (p) {
    const G = E.G; if (!E.pOK(p)) return '';
    let s = '<h3 class="sec">保全 <small>焦げ付いたときの備え</small></h3>';
    if (p.sec) s += '<div class="note"><b>' + E.SEC[p.sec.t].n + 'を取ってある</b>(' + E.dateShort(p.sec.w) + ')。' + (p.sec.t === 'bond' ? '前払いした品物が届かないとき、銀行から約' + Math.round(p.sec.r * 100) + '%が戻る。' : '売掛金が焦げ付いたとき、約' + Math.round(p.sec.r * 100) + '%を取り戻せる。') + '審査部の適正額にも上乗せされている。</div>';
    else {
      const wait = (p.cd.sec || 0) > G.week;
      s += Object.keys(E.SEC).filter(t => E.SEC[t].role === p.role).map(t => '<div class="fx sb" style="gap:10px;margin-bottom:8px"><div class="f1"><div class="b6 sm">' + E.SEC[t].n + '</div><div class="xs dim">' + E.SEC[t].d + '</div></div><button class="b sm" data-a="secAsk" data-pid="' + p.id + '" data-t="' + t + '"' + (wait ? ' disabled' : '') + '>求める' + cost(yen(E.SEC[t].cost)) + '</button></div>').join('') +
        '<div class="xs dim">' + (wait ? '断られたばかり。あと' + (p.cd.sec - G.week) + '週は切り出せない。' : '関係が深いほど応じてもらいやすい。大きな会社ほど嫌がる。求めること自体が、関係を少し冷やす。') + '</div>';
    }
    const ls = G.loans.filter(l => l.pid === p.id && l.st === 'open');
    if (ls.length) s += ls.map(l => '<div class="note w">貸付金 <b class="num">' + yen(l.amt) + '</b>(' + (l.sec ? '担保あり' : '無担保') + ')。返済は' + E.dateShort(l.due) + '、利息 ' + yen(l.int) + (l.ext ? '。いちど返済を待った' : '') + '。</div>').join('');
    return s;
  };
  U.act.secAsk = function (d) {
    const r = E.askSecurity(+d.pid, d.t);
    if (!r.ok) return U.tip(r.msg || 'いまはできません', 'warn');
    E.save(); U.tip(r.msg, r.got ? 'good' : 'warn'); U.render();
  };

  /* ====================================================================
     海外拠点
     ==================================================================== */
  U.officeBlock = function (r) {
    const G = E.G, hub = E.officeHub(r); if (!hub) return '';
    const o = G.offices[r], n = Object.keys(G.offices).length;
    let b;
    if (o) b = '<div class="fx sb"><div class="fx"><span class="ci c-off">' + ic('pin') + '</span><div><b>' + D.CTRY[o.hub].city + '駐在員事務所</b><div class="xs dim">' + E.dateShort(o.w) + 'に開設 / 週 ' + yen(E.officeWeekly(r)) + '</div></div></div><button class="b sm red" data-a="officeClose" data-r="' + r + '">閉じる</button></div>';
    else b = '<div class="fx sb"><div class="fx"><span class="ci">' + ic('pin') + '</span><div><b>この地域に拠点はない</b><div class="xs dim">持てる数 ' + n + ' / ' + E.officeMax() + 'か所</div></div></div><button class="b sm go" data-a="officeOpen" data-r="' + r + '"' + (n >= E.officeMax() ? ' disabled' : '') + '>' + hub.city + 'に開く</button></div>' +
      '<div class="xs dim mt8">開設 ' + yen(E.officeSetup(r)) + '、維持は週 ' + yen(E.officeWeekly(r)) + '。</div>';
    return '<section class="sh"><h2><span>海外拠点</span>' + ic('pin') + '</h2><div class="bd">' + b + '<div class="xs dim mt8">拠点のある地域では、開拓出張が半額で1週早く済み、紹介も1社増える。現地の実査も半額・1週。取引先の資金繰りの異変が耳に入り、関係も少しずつ深まる。入札の公告も多く届く。</div></div></section>';
  };
  U.act.officeOpen = function (d) {
    const hub = E.officeHub(d.r); if (!hub) return;
    U.say({ kind: 'warn', title: hub.city + 'に駐在員事務所を開く', body: '<p>開設に ' + yen(E.officeSetup(d.r)) + '、その後は毎週 ' + yen(E.officeWeekly(d.r)) + '(年に約' + yen(E.officeWeekly(d.r) * 48) + ')かかる。' + D.REGION[d.r] + 'での開拓と調査が、安く早くなる。</p>', btns: [{ l: 'やめる', a: 'dlgClose' }, { l: '開設する', a: 'officeOpenDo', cls: 'pri', d: 'data-r="' + d.r + '"' }] });
  };
  U.act.officeOpenDo = function (d) { U.dialog = null; const r = E.openOffice(d.r); U.done(r, r.ok ? r.hub.city + 'に駐在員事務所を開いた' : ''); U.render(); };
  U.act.officeClose = function (d) {
    const o = E.G.offices[d.r]; if (!o) return;
    U.say({ kind: 'warn', title: '事務所を閉じる', body: '<p>' + D.CTRY[o.hub].city + 'の事務所を閉じる。撤収の費用は ' + yen(Math.round(E.officeSetup(d.r) * 0.3)) + '。</p>', btns: [{ l: 'やめる', a: 'dlgClose' }, { l: '閉じる', a: 'officeCloseDo', cls: 'red', d: 'data-r="' + d.r + '"' }] });
  };
  U.act.officeCloseDo = function (d) { U.dialog = null; const r = E.closeOffice(d.r); U.done(r, r.ok ? '事務所を閉じた' : '', 'info'); U.render(); };

  // 組織タブ(決算)に足す分: 拠点と貸付の一覧
  U.org4 = function () {
    const G = E.G, rs = Object.keys(G.offices), ls = G.loans.filter(l => l.st === 'open'), old = G.loans.filter(l => l.st !== 'open').slice(-3).reverse();
    let s = '<section class="sh"><h2><span>海外拠点</span>' + ic('pin') + '</h2><div>' + (rs.length ? rs.map(r => '<button class="row" data-a="toRegion" data-r="' + r + '"><span class="ci s c-off">' + ic('pin') + '</span><div class="f1"><div class="t">' + D.CTRY[G.offices[r].hub].city + '</div><div class="s">' + D.REGION[r] + ' / ' + E.dateShort(G.offices[r].w) + 'に開設</div></div><span class="num sm">週 ' + yen(E.officeWeekly(r)) + '</span>' + ic('go', 'go') + '</button>').join('')
      : '<div class="empty">まだない。市況タブの「国・地域」で、地域ごとに開ける。</div>') + '</div></section>';
    if (ls.length || old.length) s += '<section class="sh"><h2><span>取引先への貸付</span>' + ic('coins') + '</h2><div>' + ls.concat(old).map(function (l) {
      const p = E.P(l.pid);
      return '<button class="row" data-a="open" data-t="partner" data-id="' + l.pid + '"><div class="f1"><div class="t">' + h(p ? p.name : '—') + ' ' + (l.st === 'open' ? U.chip(l.sec ? '担保あり' : '無担保', l.sec ? 'gr' : 'w') : U.chip(l.st === 'paid' ? '完済' : '焦げ付き', l.st === 'paid' ? 'g' : 'r')) + '</div><div class="s">' + (l.st === 'open' ? '返済は' + E.dateShort(l.due) + ' / 利息 ' + yen(l.int) : l.st === 'paid' ? '利息 ' + yen(l.int) + ' を受け取った' : '回収 ' + yen(l.rec || 0)) + '</div></div><span class="num sm">' + yen(l.amt) + '</span></button>';
    }).join('') + '</div></section>';
    return s;
  };
  U.act.toRegion = function (d) { U.tab = 'market'; U.sub.market = 'world'; U.wreg = d.r; U.sheets = []; U.render(); window.scrollTo(0, 0); };

  /* ====================================================================
     投資先の経営
     ==================================================================== */
  U.invMgmt = function (v) {
    const t = E.invSecond(v), st = t ? E.S(t.staffId) : null;
    let s = '<div class="fx sb mt8" style="gap:10px"><div class="f1 sm">' + (st ? '<b>' + h(st.name) + '</b>が出向している' : '<span class="dim">出向者はいない</span>') + '<div class="xs dim">' + (v.phase === 'build' ? '現場に人を置くと、工費の超過が起きにくくなる。' : '経営に入ると、四半期ごとに収益力が少しずつ上がる。本人の監督の力も伸びる。') + '</div></div>' +
      (st ? '<button class="b sm" data-a="invRecall" data-id="' + v.id + '">呼び戻す</button>' : '<button class="b sm" data-a="invSecond" data-id="' + v.id + '">' + ic('brief', 's') + '出向させる</button>') + '</div>';
    if (v.phase === 'op') {
      const y = E.invYield(v);
      s += '<div class="fx sb mt8" style="gap:10px"><div class="f1 sm">' + (v.exp ? '増産設備を建設中(あと' + v.exp.left + '週)' : '直近の利回り <b class="num">' + (y == null ? '—' : '年' + (y * 100).toFixed(1) + '%') + '</b>') + '<div class="xs dim">増産すると、投じた分だけ取込利益の土台が大きくなる。もうかっていない事業を広げても、傷が広がるだけ。</div></div>' +
        (v.exp || (v.nExp || 0) >= 2 ? '' : '<button class="b sm" data-a="invExpand" data-id="' + v.id + '">増産投資' + cost(yen(E.expandCost(v))) + '</button>') + '</div>';
    }
    return s;
  };
  U.act.invSecond = function (d) {
    const id = +d.id;
    U.pickStaff({ title: '出向させる社員', stat: 'pm', note: '出向しているあいだ、本人は案件も調査も持てない。案件を抱えている社員は出せない。', cb: sid => { U.done(E.second(id, sid), '出向させた'); U.render(); } });
  };
  U.act.invRecall = function (d) { U.done(E.recall(+d.id), '呼び戻した', 'info'); U.render(); };
  U.act.invExpand = function (d) {
    const v = E.G.invs.find(x => x.id === +d.id); if (!v) return;
    const y = E.invYield(v), hd = E.hurdle(v);
    U.say({ kind: 'warn', title: v.name + 'を増産する', body: '<p>' + yen(E.expandCost(v)) + ' を追加で投じる。設備の完成まで12週。直近の利回りは' + (y == null ? '—' : '年' + (y * 100).toFixed(1) + '%') + '(ハードル 年' + (hd * 100).toFixed(1) + '%)。</p>', btns: [{ l: 'やめる', a: 'dlgClose' }, { l: '増産を決める', a: 'invExpandDo', cls: 'pri', d: 'data-id="' + v.id + '"' }] });
  };
  U.act.invExpandDo = function (d) {
    U.dialog = null; const r = E.expandInv(+d.id);
    if (!r.ok) return U.say({ kind: 'bad', title: r.rejected ? '増産は通らなかった' : '増産できない', pre: r.rejected ? '<div class="rt">' + U.hk('否決', 'in') + '</div>' : '', body: '<p>' + h(r.msg || '') + '</p>' });
    E.save(); U.tip('増産を決めた。' + yen(r.amt) + ' を払い込んだ', r.warn ? 'warn' : 'good'); U.render();
  };

  /* ---------- 案件の画面に足す分 ---------- */
  U.dealExtra = function (d) {
    let s = '';
    if (d.tender) s += '<div class="note ' + (d.tags.perf ? 'r' : '') + '">' + ic('gavel', 's') + ' 入札で落札した案件。履行期限は<b>' + E.dateShort(d.tender.due) + '</b>。3週以上遅れるか届けられないと、履行保証 ' + yen(d.tender.perf) + ' を没収される' + (d.tender.done ? (d.tags.perf ? '。<b>没収された。</b>' : '。期限内に履行し、解除された。') : '。') + '</div>';
    if (d.ct) { const ct = E.G.cts.find(x => x.id === d.ct); s += '<div class="note">' + ic('contract', 's') + ' 長期契約による出荷。' + (ct ? '<button class="b sm" style="min-height:26px;padding:0 8px;margin-left:6px" data-a="open" data-t="ct" data-id="' + ct.id + '">契約を見る</button>' : '') + '</div>'; }
    return s;
  };

  /* ---------- やること・件数に足す分 ---------- */
  const _todos = U.todos;
  U.todos = function () {
    const G = E.G, out = _todos();
    G.tenders.forEach(t => { if (t.st === 'open' && !t.bid && !t.skip) { const c = D.COMM[t.cid], left = t.until - G.week; out.push({ k: left <= 0 ? 'warn' : 'info', i: 'gavel', t: '入札: ' + c.n + ' ' + E.qty(c, t.qty), s: t.name + '。' + (left <= 0 ? '今週が締切' : '締切まであと' + left + '週') + '。応札するか見送るか', a: 'open', d: 'data-t="tender" data-id="' + t.id + '"' }); } });
    return out;
  };
  const _counts = U.counts;
  U.counts = function () { const c = _counts(); c.deals += E.G.tenders.filter(t => t.st === 'open' && !t.bid && !t.skip).length; return c; };
})();
