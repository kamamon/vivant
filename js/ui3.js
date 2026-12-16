/* 商事の仕事 画面(3) 案件の計画・稟議・発注・監督・回収・レビュー・起案 */
(function () {
  'use strict';
  const D = window.DATA, E = window.E, U = window.U, h = U.h, ic = U.ic, yen = E.yen;
  U.plan = null; U.ord = {}; U.rv = {}; U.pf = {};
  const sevN = { 3: '重', 2: '中', 1: '軽' };
  const wk = v => (v > 0 ? '週 ' + yen(v) : '無料');
  const tg = (on, a, data, t, sub, off) => '<button class="card ' + (on ? 'on' : '') + '" data-a="' + a + '" ' + (data || '') + (off ? ' disabled' : '') + '><span class="t"><span>' + t + '</span><span class="xs ' + (on ? '' : 'dim') + '">' + (on ? '付ける' : '付けない') + '</span></span><span class="s">' + (off || sub) + '</span></button>';
  const issueList = iss => iss.length ? '<ul class="pl">' + iss.slice().sort((a, b) => b.s - a.s).map(i => '<li><b class="' + (i.s === 3 ? 'r' : i.s === 2 ? 'w' : 'dim') + '">' + sevN[i.s] + '</b> ' + D.ISSUES[i.c].t + '</li>').join('') + '</ul>' : '<div class="g sm">指摘なし。</div>';
  const avail = (role, cid) => E.G.partners.filter(p => E.pOK(p) && p.pol !== 'no' && p.role === role && p.items.some(i => i.cid === cid));

  /* ---------- 案件タブ ---------- */
  U.TABS.deals = function () {
    const G = E.G, f = U.sub.deals;
    const live = G.deals.filter(d => d.phase !== 'done' && d.phase !== 'cancelled');
    const seg = [['live', '進行中 ' + live.length], ['props', '商談 ' + (G.props.length + G.tenders.filter(t => t.st === 'open').length)], ['done', '完了']];
    if (f === 'inv') { U.sub.deals = 'live'; return U.TABS.deals(); }
    let s = '<div class="seg mat">' + seg.map(x => '<button class="' + (f === x[0] ? 'on' : '') + '" data-a="sub" data-t="deals" data-v="' + x[0] + '">' + x[1] + '</button>').join('') + '</div>';
    if (f === 'live') {
      s += '<button class="b go blk mb8" data-a="planNew">' + ic('plus') + '新しい案件を計画する</button>' +
        '<button class="b blk mb8" style="background:transparent;color:var(--mat-ink);border-color:var(--mat-ink)" data-a="ctNew">' + ic('contract') + '長期契約を結ぶ</button>' + U.ctSection();
      const pr = d => d.phase === 'approved' ? 0 : d.phase === 'review' ? 1 : d.phase === 'collect' && d.overdue > 0 ? 2 : 3;
      s += '<section class="sh"><div>' + (live.length ? live.slice().sort((a, b) => pr(a) - pr(b) || b.id - a.id).map(U.dealRow).join('') : '<div class="empty">進めている案件はない。仕入先と販売先を組み合わせて、最初の1件を計画しよう。</div>') + '</div></section>';
      s += '<div class="xs" style="color:var(--mat-ink);opacity:.8">新しい案件に回せる資金: ' + yen(Math.max(0, E.fundsFree())) + '(手元資金と借入枠 ' + yen(G.line) + ' から、支払い予定を引いた額)</div>';
    } else if (f === 'props') {
      s += '<section class="sh"><h2><span>部下の起案</span>' + ic('doc') + '</h2><div>' + (G.props.length ? G.props.map(p => {
        const st = E.S(p.staffId), c = D.COMM[p.pl.cid], est = E.planCalc(p.pl);
        return '<button class="row" data-a="open" data-t="prop" data-id="' + p.id + '">' + U.ci(p.pl.cid) + '<div class="f1"><div class="t">' + c.n + ' ' + E.qty(c, p.pl.qty) + (p.rev ? ' ' + U.chip('再提出', 'gr') : '') + '</div><div class="s">' + h(st ? st.name : '') + 'の起案 / ' + h(E.P(p.pl.sid).name) + ' から ' + h(E.P(p.pl.cuid).name) + ' へ</div><div class="s">返事の期限 あと' + (p.until - G.week + 1) + '週</div></div><div class="rt num"><div class="b6">' + yen(est.sell) + '</div><div class="xs">書面の利益 ' + yen(est.docNet) + '</div></div></button>';
      }).join('') : '<div class="empty">いま上がってきている稟議書はない。手の空いた部下が、取引先の組み合わせを見つけると持ってくる。</div>') + '</div></section>';
      s += '<section class="sh"><h2><span>引き合い</span>' + ic('inbox') + '</h2><div>' + (G.inq.length ? G.inq.map(q => {
        const p = E.P(q.pid); if (!p) return '';
        return '<button class="row" data-a="open" data-t="partner" data-id="' + p.id + '">' + U.rm(p.role) + '<div class="f1"><div class="t">' + h(p.name) + '</div><div class="s">' + D.COMM[q.cid].n + 'を' + (p.role === 'C' ? '高く買いたい' : '安く売りたい') + ' / あと' + (q.until - G.week + 1) + '週' + (q.isNew ? ' / 面識なし' : '') + '</div></div>' + ic('go', 'go') + '</button>';
      }).join('') : '<div class="empty">引き合いは来ていない。評判が上がると増える。</div>') + '</div></section>';
      s += U.tenderSection();
    } else if (f === 'inv') s += U.invTab();
    else {
      const done = G.deals.filter(d => d.phase === 'done' || d.phase === 'cancelled').slice().reverse().slice(0, 40);
      s += '<section class="sh"><div>' + (done.length ? done.map(d => '<button class="row" data-a="open" data-t="' + (d.phase === 'done' ? 'review' : 'deal') + '" data-id="' + d.id + '">' + (d.rev ? U.hk(d.rev.rank, 'h s') : U.hk('中止', 's no')) + '<div class="f1"><div class="t">' + h(d.name) + '</div><div class="s">' + h(E.P(d.sid) ? E.P(d.sid).name : '—') + ' から ' + h(E.P(d.cuid) ? E.P(d.cuid).name : '—') + ' へ</div></div><div class="rt num b6 ' + (d.rev && d.rev.net < 0 ? 'r' : '') + '">' + (d.rev ? yen(d.rev.net, true) : '') + '</div></button>').join('') : '<div class="empty">完了した案件はまだない。</div>') + '</div></section>';
    }
    return s;
  };
  U.dealRow = function (d) {
    const S = E.P(d.sid), C = E.P(d.cuid), hot = d.phase === 'approved' || d.phase === 'review' || (d.phase === 'collect' && d.overdue > 0);
    return '<button class="row" data-a="open" data-t="' + (d.phase === 'review' ? 'review' : 'deal') + '" data-id="' + d.id + '">' + U.ci(d.cid) + '<div class="f1"><div class="t">' + h(d.name) + ' ' + U.chip(d.type) + (d.tender ? ' ' + U.chip('入札', 'gr') : d.ct ? ' ' + U.chip('契約', 'gr') : '') + '</div><div class="s">' + h(S ? S.name : '—') + ' から ' + h(C ? C.name : '—') + ' へ</div><div style="margin:5px 0 2px;max-width:220px">' + U.stepper(d, true) + '</div><div class="s ' + (hot ? (d.overdue > 0 ? 'r b6' : 'w b6') : '') + '">' + U.phaseText(d) + '</div></div><div class="rt num"><div class="b6">' + yen(d.est.sell) + '</div><div class="xs dim">予定利益 ' + yen(d.planNet != null ? d.planNet : d.est.net) + '</div></div></button>';
  };

  /* ---------- 計画 ---------- */
  U.act.planNew = function (d) { U.plan = { cid: (d && d.cid) || null, sid: null, cuid: null, pl: null }; U.planAuto(); U.open('plan', null); };
  U.act.planWith = function (d) {
    const p = E.P(+d.pid); U.plan = { cid: d.cid, sid: p.role === 'S' ? p.id : null, cuid: p.role === 'C' ? p.id : null, pl: null };
    U.planAuto(); U.open('plan', null);
  };
  U.planAuto = function () { // 相手が1社しかいなければ自動で選ぶ
    const st = U.plan; if (!st.cid) return;
    ['S', 'C'].forEach(r => { const k = r === 'S' ? 'sid' : 'cuid'; if (!st[k]) { const a = avail(r, st.cid).filter(p => !E.itemBusy(p, st.cid)); if (a.length === 1) st[k] = a[0].id; } });
  };
  U.act.planSet = function (d) {
    const st = U.plan, k = d.k, v = d.v;
    if (k === 'cid') { st.cid = v || null; st.sid = st.cuid = null; st.pl = null; U.planAuto(); }
    else if (k === 'sid' || k === 'cuid') { st[k] = v ? +v : null; st.pl = null; }
    else if (k === 'qty') st.pl.qty = +v >= 1 ? st.pl.maxQty : Math.max(1, E.niceQty(st.pl.maxQty * +v));
    else if (k === 'hedge' || k === 'tradeIns') st.pl[k] = !st.pl[k];
    else st.pl[k] = v;
    U.render();
  };
  U.chg.planStaff = v => { U.plan.pl.staffId = +v; U.render(); };
  U.act.planCl = d => { const cl = U.plan.pl.cl; cl[d.k] = !cl[d.k]; U.render(); };
  U.act.judgeNo = function (d) { const p = E.P(+d.pid); E.setPolicy(p.id, 'no'); E.save(); U.dialog = null; U.plan = null; U.sheets = []; U.tip(p.name + 'とは取引しないと決めた', 'info'); U.render(); };
  U.act.planFit = function () { // 数量を与信枠に合わせる
    const pl = U.plan.pl, C = E.P(pl.cuid), est = E.planCalc(pl), room = (C.limit || 0) - E.exposure(C);
    if (room <= 0) return U.tip('与信の空きがない。限度額を設定するか、L/C・前受け・貿易保険を使う', 'warn');
    pl.qty = Math.max(1, E.niceQty(pl.qty * room / est.expC * 0.95)); U.render();
  };
  U.act.nego = function (d) {
    const r = E.negotiate(U.plan.pl, d.side, d.st);
    if (!r.ok) return U.tip(r.msg, 'warn');
    U.tip(d.st === 'soft' ? '少し譲って、相手の顔を立てた(関係 +3)' : r.win ? '交渉が通った。' + (r.pct * 100).toFixed(1) + '%有利になった' : d.st === 'hard' ? '強気が裏目に出た。関係が悪くなり、条件も少し悪化' : '相手は譲らなかった', r.win ? 'good' : 'warn');
    U.render();
  };
  U.SHEET.plan = function () {
    const G = E.G, st = U.plan; if (!st) return null;
    let s = '';
    if (!st.cid) {
      const cs = D.COMMS.filter(c => E.catOpen(c.cat)).map(c => ({ c, S: avail('S', c.id), C: avail('C', c.id) })).filter(x => x.S.length && x.C.length);
      s += '<p class="sm dim mb8">仕入先と販売先の両方がそろっている商材だけが並ぶ。安く買える相手と、高く買ってくれる相手の差が、商社の取り分になる。</p>';
      if (!cs.length) return { title: '案件を計画する', body: s + '<div class="note w">組める商材がまだない。取引先タブで、同じ商材の仕入先と販売先を両方見つけよう。</div>' };
      s += cs.map(x => {
        const fs = x.S.filter(p => !E.itemBusy(p, x.c.id)), fc = x.C.filter(p => !E.itemBusy(p, x.c.id));
        const ok = fs.length && fc.length;
        const sp = ok ? Math.max.apply(null, fc.map(p => E.quote(p, x.c.id).price)) / Math.min.apply(null, fs.map(p => E.quote(p, x.c.id).price)) - 1 : 0;
        return '<button class="card" data-a="planSet" data-k="cid" data-v="' + x.c.id + '"' + (ok ? '' : ' disabled') + '><span class="t"><span class="fx">' + U.ci(x.c.id, 's') + x.c.n + '</span><span class="num sm">' + (ok ? '値ざや 最大' + (sp * 100).toFixed(1) + '%' : '商談中') + '</span></span><span class="s">' + D.CATS[x.c.cat].n + ' / 仕入先' + x.S.length + '社・販売先' + x.C.length + '社' + (ok ? '' : '。いまは相手の手がふさがっている') + '</span></button>';
      }).join('');
      return { title: '案件を計画する', body: s };
    }
    const c = D.COMM[st.cid], m = G.px[c.id].p;
    s += '<div class="fx sb"><div><b class="mi" style="font-size:18px">' + c.n + '</b> <span class="sm dim num">相場 ' + E.usd(m) + '/' + c.unit + '</span></div>' + (st.fromProp ? '' : '<button class="b sm" data-a="planSet" data-k="cid" data-v="">商材を選び直す</button>') + '</div>';
    const pk = function (role) {
      const k = role === 'S' ? 'sid' : 'cuid', cur = st[k];
      const card = function (p, on) {
        const q = E.quote(p, c.id), busy = on ? null : E.itemBusy(p, c.id), rf = E.redFlags(p).length;
        return '<button class="card ' + (on ? 'on' : '') + '" data-a="planSet" data-k="' + k + '" data-v="' + (on ? '' : p.id) + '"' + (busy || (on && st.fromProp) ? ' disabled' : '') + '><span class="t"><span>' + h(p.name) + '</span><span class="num">' + E.usd(q.price) + '</span></span><span class="s">' + U.ctry(p.country) + ' / 格付 ' + (p.rating || '未') + ' / 関係 ' + Math.round(p.rel) + ' / 相場比 ' + U.pctS(q.price / m - 1) + (q.sp ? ' / 引き合い中' : '') + (rf ? ' / <b class="w">懸念' + rf + '</b>' : '') + (E.invCount(p) === 0 ? ' / <b class="w">未調査</b>' : '') + (E.tooGood(p, c.id) ? ' / <b class="w">異例の好条件</b>' : '') + (p.pol === 'cond' ? ' / 条件付き' : p.pol === 'new' ? ' / 初取引' : '') + (busy ? '<br>' + busy : '') + (on && !st.fromProp ? '<br>押すと選び直せる' : '') + '</span></button>';
      };
      if (cur) return card(E.P(cur), true);
      const a = avail(role, c.id);
      return a.length ? a.sort((x, y) => (role === 'S' ? 1 : -1) * (E.quote(x, c.id).price - E.quote(y, c.id).price)).map(p => card(p, false)).join('') : '<div class="note w">' + (role === 'S' ? '仕入先' : '販売先') + 'がいない。</div>';
    };
    s += '<h3 class="sec">仕入先 <small>どこから買うか</small></h3>' + pk('S') + '<h3 class="sec">販売先 <small>どこへ売るか(着値)</small></h3>' + pk('C');
    if (!st.sid || !st.cuid) return { title: '案件を計画する', body: s + '<div class="note">仕入先と販売先を決めると、条件と収支が出る。</div>' };
    if (!st.pl) { st.pl = E.newPlan(st.cid, st.sid, st.cuid); if (!st.pl) return null; st.b0 = st.pl.buyPrice; st.s0 = st.pl.sellPrice; }
    const pl = st.pl, S = E.P(pl.sid), C = E.P(pl.cuid), rk = E.rank();
    const insOff = pl.payC.indexOf('open') !== 0 ? '掛け売りのときだけ使える' : E.insOK(C);
    if (pl.tradeIns && insOff) pl.tradeIns = false;
    const est = E.planCalc(pl), iss = E.audit(pl);

    s += '<h3 class="sec">数量 <small>1回の上限 ' + E.qty(c, pl.maxQty) + '</small></h3><div class="seg">' + [0.25, 0.5, 0.75, 1].map(f => { const q = f >= 1 ? pl.maxQty : Math.max(1, E.niceQty(pl.maxQty * f)); return '<button class="' + (pl.qty === q ? 'on' : '') + '" data-a="planSet" data-k="qty" data-v="' + f + '">' + E.qty(c, q) + '</button>'; }).join('') + '</div>';
    if (![0.25, 0.5, 0.75, 1].some(f => (f >= 1 ? pl.maxQty : Math.max(1, E.niceQty(pl.maxQty * f))) === pl.qty)) s += '<div class="xs dim mt8">いまの数量: ' + E.qty(c, pl.qty) + '</div>';

    const nego = function (side) {
      const cur = side === 'S' ? pl.buyPrice : pl.sellPrice, b0 = side === 'S' ? st.b0 : st.s0, left = 2 - (side === 'S' ? pl.negoS : pl.negoC), ch = cur / b0 - 1;
      const btn = (k, n) => '<button class="b sm" data-a="nego" data-side="' + side + '" data-st="' + k + '"' + (left > 0 ? '' : ' disabled') + '>' + n + (k === 'soft' ? '' : '<span class="num" style="font-weight:400">' + Math.round(E.negoProb(pl, side, k) * 100) + '%</span>') + '</button>';
      return '<div style="padding:7px 0;border-bottom:1px dashed var(--rule-soft)"><div class="fx sb"><div><b>' + (side === 'S' ? '仕入単価' : '販売単価') + '</b> <span class="num">' + E.usd(cur) + '</span> ' + (Math.abs(ch) > 0.0001 ? '<span class="xs num ' + ((side === 'S' ? ch < 0 : ch > 0) ? 'g' : 'r') + '">当初比 ' + U.pctS(ch) + '</span>' : '') + '</div><span class="xs dim">あと' + Math.max(0, left) + '回</span></div><div class="fx mt8">' + btn('hard', '強気') + btn('normal', '標準') + btn('soft', '譲る') + '</div></div>';
    };
    s += '<h3 class="sec">価格交渉 <small>交渉役は担当者。各2回まで</small></h3>' + nego('S') + nego('C') + '<div class="xs dim mt8">強気は通れば大きいが、失敗すると関係が悪くなる。譲ると少し損をして関係が深まる。</div>';

    const terms = function (side, defs, cur) {
      return Object.keys(defs).map(k => {
        const off = E.termOK(pl, side, k), def = defs[k];
        let n = def.n; if (side === 'S' && k === 'lc' && S.country === 'JP') n = '出荷時払い';
        return '<button class="card ' + (cur === k ? 'on' : '') + '" data-a="planSet" data-k="' + (side === 'S' ? 'payS' : 'payC') + '" data-v="' + k + '"' + (off ? ' disabled' : '') + '><span class="t"><span>' + n + '</span><span class="xs num dim">' + (def.f === 1 ? '' : '単価 ' + U.pctS(def.f - 1)) + '</span></span><span class="s">' + (off || (side === 'S' && k === 'lc' && S.country === 'JP' ? '国内取引。出荷と引き換えに支払う。' : def.d)) + '</span></button>';
      }).join('');
    };
    s += '<h3 class="sec">仕入先への支払い</h3>' + terms('S', D.PAYS, pl.payS) + '<h3 class="sec">販売先からの回収</h3>' + terms('C', D.PAYC, pl.payC);
    s += '<h3 class="sec">受け渡し条件</h3><div class="grid2">' +
      '<button class="card ' + (pl.inco === 'FOB' ? 'on' : '') + '" data-a="planSet" data-k="inco" data-v="FOB"><span class="t">FOB(本船渡し)</span><span class="s">船と海上保険は自分で手配。発注のとき選ぶ。</span></button>' +
      '<button class="card ' + (pl.inco === 'CIF' ? 'on' : '') + '" data-a="planSet" data-k="inco" data-v="CIF"><span class="t">CIF(運賃保険料込み)</span><span class="s">仕入先が手配。1割ほど割高で、輸送を管理できない。</span></button></div>';
    s += '<h3 class="sec">販売先に約束する納期</h3><div class="grid3">' + Object.keys(D.DEADLINE).map(k => '<button class="card ' + (pl.deadline === k ? 'on' : '') + '" data-a="planSet" data-k="deadline" data-v="' + k + '"><span class="t">' + D.DEADLINE[k].n + '</span><span class="s">' + D.DEADLINE[k].d + '</span></button>').join('') + '</div>';
    const cl = pl.cl = pl.cl || { fm: false, arb: false, ret: false };
    s += '<h3 class="sec">契約に入れる条項 <small>入れるほど売値を少し譲る</small></h3>' +
      tg(cl.fm, 'planCl', 'data-k="fm"', '不可抗力条項', '売値 −0.3%。現地の混乱や港の混雑で遅れた週は、納期遅延に数えない。') +
      tg(cl.arb, 'planCl', 'data-k="arb"', '仲裁条項(第三国での仲裁)', '売値 −0.2%。クレームでもめても一方的に代金を差し引かれにくく、減額の交渉も通りやすい。') +
      tg(cl.ret && est.open, 'planCl', 'data-k="ret"', '所有権留保', '売値 −0.5%。代金をもらうまで品物はこちらのもの。相手が倒産しても、債権の35%分を引き揚げられる。', est.open ? null : '掛け売りのときだけ意味がある');
    s += '<h3 class="sec">リスクへの備え</h3>' +
      tg(pl.hedge, 'planSet', 'data-k="hedge"', '為替予約', '費用 ' + yen(est.fxExpo * 0.004) + '。為替が動いても円の手取りが変わらない。さらされている額 ' + yen(est.fxExpo), est.fxExpo > 1 ? null : '円建て同士の取引で、為替リスクがない') +
      tg(pl.tradeIns && !insOff, 'planSet', 'data-k="tradeIns"', '貿易保険(取引信用保険)', '保険料 ' + yen(E.planCalc(Object.assign({}, pl, { tradeIns: true })).tradeIns) + '。貸倒れの90%を補償。与信の使用も1割で済む。', insOff);
    s += '<h3 class="sec">担当者</h3><select data-c="planStaff">' + G.staff.map(x => '<option value="' + x.id + '" ' + (pl.staffId === x.id ? 'selected' : '') + (E.load(x) > E.cap(x) ? ' disabled' : '') + '>' + h(x.name) + (x.you ? '(あなた)' : '') + ' 案件' + E.load(x) + '/' + E.cap(x) + ' 営業' + x.st.sales + ' 実務' + x.st.ops + ' 監督' + x.st.pm + '</option>').join('') + '</select>';

    const fxn = cur => (cur === 'USD' ? '<small> ドル建て</small>' : '<small> 円建て</small>');
    s += '<h3 class="sec">収支計画 <small>' + S.name + ' から ' + C.name + ' へ</small></h3><table class="tb">' +
      '<tr><td class="lb">売上' + fxn(est.sellCur) + '</td><td>' + yen(est.sell) + '</td></tr><tr><td class="lb">仕入' + fxn(est.buyCur) + '</td><td>' + yen(-est.buy, true) + '</td></tr><tr class="tot"><td>売上総利益</td><td>' + yen(est.gross) + '</td></tr>' +
      (est.freight ? '<tr><td class="lb">運賃(' + est.tr + '週)</td><td>' + yen(-est.freight, true) + '</td></tr>' : '') +
      '<tr><td class="lb">保険料(海上・貿易)</td><td>' + yen(-(est.cargoIns + est.tradeIns), true) + '</td></tr><tr><td class="lb">L/C・為替予約の費用</td><td>' + yen(-(est.lcFee + est.hedgeFee), true) + '</td></tr>' +
      '<tr><td class="lb">通関・諸掛・監督</td><td>' + yen(-(est.misc + est.sup), true) + '</td></tr><tr><td class="lb">社内金利(' + est.fundWeeks + '週)</td><td>' + yen(-est.interest, true) + '</td></tr>' +
      '<tr class="tot"><td>純利益</td><td class="' + (est.net < 0 ? 'r' : '') + '">' + yen(est.net) + '<small> ' + E.pct(est.margin) + '</small></td></tr></table>';
    const exC = E.exposure(C), exS = E.exposure(S);
    s += '<div class="form mt8">' + U.fc('納品まで', '約' + est.delivery + '週<small> 生産' + est.lead + '+輸送' + est.tr + '+通関1</small>') + U.fc('入金まで', '約' + est.weeksTotal + '週') +
      U.fc('必要な資金', yen(est.buy + est.exp)) + U.fc('回せる資金', '<span class="' + (E.fundsFree() < est.buy + est.exp ? 'r' : '') + '">' + yen(E.fundsFree()) + '</span>') +
      U.fc('販売先の与信', est.open ? '<span class="' + (exC + est.expC > C.limit ? 'r' : '') + '">' + yen(exC + est.expC) + '</span><small> / 限度 ' + yen(C.limit) + '</small>' : '<small>信用を供与しない</small>') +
      U.fc('仕入先への前払い', est.expS ? '<span class="' + (exS + est.expS > S.limit ? 'r' : '') + '">' + yen(exS + est.expS) + '</span><small> / 限度 ' + yen(S.limit) + '</small>' : '<small>なし</small>') + '</div>';
    if (iss.some(i => i.c === 'C_LIMIT')) s += '<div class="note r">販売先の与信限度額を超えている。打てる手は3つ。<div class="fx wrap mt8">' + (!pl.tradeIns && !insOff ? '<button class="b sm" data-a="planSet" data-k="tradeIns">貿易保険を付ける</button>' : '') + '<button class="b sm" data-a="open" data-t="partner" data-id="' + C.id + '">限度額を見直す</button><button class="b sm" data-a="planFit">数量を枠に合わせる</button></div><div class="xs mt8">保険を付ければ与信の使用は1割で済む。決算書や実査で裏づけを増やせば、審査部の適正額が上がり、限度額を広げられる。数量を絞れば利益も小さくなる。</div></div>';
    if (iss.some(i => i.c === 'S_ADV')) s += '<div class="note r">前払いする仕入先の与信が足りない。<div class="fx wrap mt8"><button class="b sm" data-a="open" data-t="partner" data-id="' + S.id + '">限度額を見直す</button></div></div>';
    const self = est.sell <= rk.dealAuth;
    s += '<h3 class="sec">審査部の所見</h3>' + issueList(iss) + '<div class="note">' + (self ? '売上 ' + yen(est.sell) + ' はあなたの決裁権限(' + yen(rk.dealAuth) + ')の範囲。<b>自己決裁</b>で通せるが、責任もあなたが負う。' : '売上 ' + yen(est.sell) + ' はあなたの決裁権限(' + yen(rk.dealAuth) + ')を超える。<b>審査部の審査</b>に回る。「重」が1つでもあるか、「中」が2つあれば否決される。') + '</div>';
    return {
      title: '案件を計画する', body: s,
      foot: '<div class="f1"><div class="xs dim">予想純利益</div><div class="b6 num ' + (est.net < 0 ? 'r' : '') + '">' + yen(est.net) + ' <span class="xs">' + E.pct(est.margin) + '</span></div></div><button class="b go" data-a="planSubmit">' + ic('stamp') + '稟議を提出する</button>'
    };
  };
  U.act.planSubmit = function (d) {
    const G = E.G, st = U.plan, pl = st.pl, S = E.P(pl.sid), C = E.P(pl.cuid);
    // 初めての相手なら、まず取引してよいかを自分で決める(出せない計画のときは、先にその理由を見せる)
    const news = [S, C].filter(x => x.pol === 'new');
    const hard0 = E.audit(pl).some(i => ['C_LIMIT', 'S_ADV', 'FUND'].includes(i.c));
    if (!hard0 && news.length && !(d && d.judged)) {
      const blk = x => {
        const k = D.CTRY[x.country], rf = E.redFlags(x), unk = E.unknowns(x, pl.cid);
        return '<div class="note ' + (E.sevFlag(x) ? 'r' : rf.length || unk.length ? 'w' : '') + '"><b>' + h(x.name) + '</b> <span class="xs">' + (x.role === 'S' ? '仕入先' : '販売先') + ' / ' + k.n + (x.country === 'JP' ? '' : ' OECD' + E.catLabel(k)) + '</span><br>分かっている懸念: ' + (rf.length ? '<b>' + rf.join('、') + '</b>' : 'なし') + '<br>まだ確かめていないこと: ' + (unk.length ? '<b>' + unk.map(u => u.n).join('、') + '</b>' : 'なし') + (E.tooGood(x, pl.cid) ? '<br><b>相場とかけ離れて有利な条件を出してきている。</b>' : '') +
          '<div class="mt8"><button class="b sm red" data-a="judgeNo" data-pid="' + x.id + '">この相手とは取引しない</button></div></div>';
      };
      return U.say({ kind: 'warn', title: '初めての相手と取引するか', body: news.map(blk).join('') + '<p class="sm dim">調べが足りないと思うなら、戻って取引先の画面で調査を足す。支払いも品物も問題ないのに、関わること自体が危ない相手もいる。</p>',
        btns: [{ l: '戻って調べる', a: 'dlgClose' }, { l: '取引する', a: 'planSubmit', cls: 'pri', d: 'data-judged="1"' }] });
    }
    if (!hard0) news.forEach(x => E.setPolicy(x.id, 'ok'));
    const est = E.planCalc(pl), iss = E.audit(pl);
    const hardBlock = iss.some(i => ['C_LIMIT', 'S_ADV', 'FUND'].includes(i.c));
    if (!hardBlock && est.sell <= E.rank().dealAuth && iss.some(i => i.s >= 2) && !(d && d.force)) {
      return U.say({ kind: 'warn', title: '審査部の指摘が残っている', body: issueList(iss.filter(i => i.s >= 2)) + '<p class="sm">あなたの権限で通すことはできる。ただし、うまくいかなかったときの責任はあなたが負う。</p>', btns: [{ l: '見直す', a: 'dlgClose' }, { l: 'このまま決裁する', a: 'planSubmit', cls: 'pri', d: 'data-force="1"' }] });
    }
    U.dialog = null;
    const r = E.submitPlan(pl);
    if (!r.ok) {
      if (r.rejected) return U.say({ kind: 'bad', title: '稟議は否決された', pre: '<div class="rt">' + U.hk('否決', 'in') + '</div>', body: '<p>審査部のコメント:</p>' + issueList(r.issues) + '<p class="sm dim">指摘をつぶして出し直そう。</p>' });
      return U.say({ kind: 'warn', title: 'このままでは出せない', body: '<p>' + h(r.msg) + '</p>' });
    }
    if (st.fromProp) { G.props = G.props.filter(p => p.id !== st.fromProp); E.mission('prop'); r.deal.fromProp = true; }
    E.save(); U.plan = null; U.sheets = [];
    U.say({ kind: 'good', title: '稟議が通った', pre: '<div class="rt">' + U.hk(r.by === 'self' ? '決裁' : '承認', 'in') + '</div>', body: '<p><b>' + h(r.deal.name) + '</b>(' + r.deal.type + ')。' + (r.by === 'self' ? 'あなたが決裁した。' : '審査部を通り、上長が承認した。') + '</p><p class="sm dim">次は発注。仕様書、検品、船、監督の仕方を決める。5週放っておくと話が流れる。</p>', btns: [{ l: 'あとで', a: 'dlgClose' }, { l: '発注に進む', a: 'toDeal', cls: 'pri', d: 'data-id="' + r.deal.id + '"' }] });
  };
  U.act.toDeal = d => { U.dialog = null; U.open('deal', +d.id); };

  /* ---------- 案件の詳細 ---------- */
  U.SHEET.deal = function (id) {
    const G = E.G, d = E.DL(id); if (!d) return null;
    const c = D.COMM[d.cid], S = E.P(d.sid), C = E.P(d.cuid), st = E.S(d.staffId), dom = S && C && S.country === C.country;
    const live = !['done', 'cancelled', 'review'].includes(d.phase);
    const pb = p => p ? '<button class="b sm" style="min-height:28px;padding:1px 8px" data-a="open" data-t="partner" data-id="' + p.id + '">' + h(p.name) + '</button>' : '—';
    let s = '<div class="form">' + U.fc('仕入先', pb(S)) + U.fc('販売先', pb(C)) +
      U.fc('売値', yen(d.est.sell) + (d.sellCur === 'USD' ? '<small> ' + E.usd(d.sellAmt) + '</small>' : '')) + U.fc('仕入値', yen(d.est.buy) + (d.buyCur === 'USD' ? '<small> ' + E.usd(d.buyAmt) + '</small>' : '')) +
      U.fc('支払い / 回収', D.PAYS[d.pl.payS].n.replace('(T/T送金)', '') + ' / ' + D.PAYC[d.pl.payC].n) + U.fc('受渡 / 納期', d.pl.inco + ' / ' + (d.due != null ? E.dateShort(d.due) + 'まで' : D.DEADLINE[d.pl.deadline].n)) +
      U.fc('担当', h(st ? st.name : '—')) + U.fc('備え', (d.pl.hedge ? '為替予約 ' : '') + (d.pl.tradeIns ? '貿易保険 ' : '') + (!d.pl.hedge && !d.pl.tradeIns ? '<small>なし</small>' : '')) + '</div>';
    s += '<div class="mt12">' + U.stepper(d) + '</div><div class="ct-x b6 mt8">' + U.phaseText(d) + '</div>' + (U.dealExtra ? U.dealExtra(d) : '');

    if (d.phase === 'approved') {
      const o = U.ord[id] = U.ord[id] || { spec: 'std', penalty: false, inspect: false, ship: 'std', cargoIns: true, sup: 1, lic: false, epa: false };
      const cif = d.pl.inco === 'CIF', oc = E.orderCost(d, cif ? Object.assign({}, o, { ship: 'std', cargoIns: true }) : o);
      const net = d.est.net - (oc.freight - d.est.freight) - (oc.cargoIns - d.est.cargoIns) - oc.inspect - (oc.sup - d.est.sup) - oc.penalty - oc.lic - oc.epa + oc.epaGain;
      const od = k => 'data-id="' + id + '" data-k="' + k + '"';
      s += '<h3 class="sec">発注する <small>' + h(S.name) + '宛の発注書</small></h3>' +
        '<div class="xs dim mb8">仕様書の精度</div><div class="grid3">' + Object.keys(D.SPEC).map(k => '<button class="card ' + (o.spec === k ? 'on' : '') + '" data-a="ordSet" ' + od('spec') + ' data-v="' + k + '"><span class="t">' + D.SPEC[k].n + '</span><span class="s">' + D.SPEC[k].d + '</span></button>').join('') + '</div>' +
        '<div class="mt8">' + tg(o.penalty, 'ordSet', od('penalty'), '遅延ペナルティ条項', '仕入値 +0.5%(' + yen(d.est.buy * 0.005) + ')。仕入先のせいで納期に遅れたら、違約金を仕入先に負わせる。') +
        tg(o.inspect, 'ordSet', od('inspect'), '船積み前検査(第三者検品)', '費用 ' + yen(Math.max(10, d.est.buy * 0.004)) + '。不良を出荷前に9割がた見つける。この商材の品質要求は' + (c.qs >= 0.8 ? '厳しい' : c.qs >= 0.5 ? '普通' : 'ゆるい') + '。' + (c.cat === 'food' && !dom ? '食料は、輸入国の検疫で落ちる危険も減らせる。' : '')) +
        (E.needLic(d) ? tg(o.lic, 'ordSet', od('lic'), '該非判定・輸出許可の確認', '費用 20万円、1週かかる。' + c.n + 'は軍事転用のおそれがある品目。確かめずに出すと、税関で止められることがある。') : '') +
        (E.epaOK(d) ? tg(o.epa, 'ordSet', od('epa'), '特定原産地証明書(EPA)', '費用 5万円。相手国との協定で関税が下がる分、売値を1.2%(' + yen(d.est.sell * 0.012) + ')上乗せできる。') : '') + '</div>';
      if (cif) s += '<div class="note">CIF契約のため、船と海上保険は仕入先が手配する。</div>';
      else s += '<div class="xs dim mb8 mt8">船の手配</div><div class="grid3">' + Object.keys(D.SHIP).map(k => '<button class="card ' + (o.ship === k ? 'on' : '') + '" data-a="ordSet" ' + od('ship') + ' data-v="' + k + '"><span class="t">' + D.SHIP[k].n + '</span><span class="s">' + yen(d.est.freight * D.SHIP[k].f) + '。' + D.SHIP[k].d + '</span></button>').join('') + '</div>' +
        '<div class="mt8">' + tg(o.cargoIns, 'ordSet', od('cargoIns'), '海上保険', '保険料 ' + yen(d.est.buy * 0.0025) + '。輸送中の損傷を仕入値の110%まで補償。', dom ? null : null) + '</div>';
      s += '<div class="xs dim mb8 mt8">生産中の監督</div>' + D.SUP.map((x, i) => '<button class="card ' + (o.sup === i ? 'on' : '') + '" data-a="ordSet" ' + od('sup') + ' data-v="' + i + '"><span class="t"><span>' + x.n + '</span><span class="num xs dim">' + wk(E.supWeekly(i, d.est.buy, dom)) + '</span></span><span class="s">' + x.d + '</span></button>').join('');
      s += '<div class="form mt8">' + U.fc('計画の純利益', yen(d.est.net)) + U.fc('この手配での純利益', '<span class="' + (net < 0 ? 'r' : '') + '">' + yen(net) + '</span>') + '</div>' +
        '<div class="fx mt12"><button class="b f1" data-a="ordStaff" data-id="' + id + '">担当者の案にする</button><button class="b go f1" data-a="order" data-id="' + id + '">' + ic('doc') + '発注する</button></div>' +
        '<div class="xs dim mt8">承認から' + (G.week - d.w0) + '週。5週たつと話が流れる。</div>';
    } else if (['prod', 'inspect', 'ship', 'customs'].includes(d.phase)) {
      const eta = d.phase === 'prod' || d.phase === 'inspect' ? G.week + Math.max(0, d.prodLeft) + d.trPlan + 1 : d.phase === 'ship' ? G.week + Math.max(0, d.trLeft) + 1 + d.cusWait : G.week + 1 + d.cusWait;
      const slack = d.due - eta;
      s += '<div class="note ' + (slack < 0 ? 'r' : '') + '">納期は ' + E.dateShort(d.due) + '。いまの報告どおりなら ' + E.dateShort(eta) + ' ごろ納品(' + (slack >= 0 ? '余裕 ' + slack + '週' : (-slack) + '週の遅れ。違約金は1週につき売値の1%、上限5%') + ')。' + (d.sup === 0 && d.phase === 'prod' ? '<br>書面報告だけでは、報告そのものが当てにならない。' : '') + '</div>';
      if (d.phase === 'prod' || d.phase === 'inspect') s += '<h3 class="sec">生産の監督 <small>いつでも切り替えられる</small></h3>' + D.SUP.map((x, i) => '<button class="card ' + (d.sup === i ? 'on' : '') + '" data-a="supSet" data-id="' + id + '" data-v="' + i + '"><span class="t"><span>' + x.n + '</span><span class="num xs dim">' + wk(E.supWeekly(i, d.est.buy, dom)) + '</span></span><span class="s">' + x.d + '</span></button>').join('');
      if (d.order) s += '<div class="xs dim mt8">発注内容: 仕様書 ' + D.SPEC[d.order.spec].n + ' / ペナルティ条項 ' + (d.order.penalty ? 'あり' : 'なし') + ' / 検品 ' + (d.order.inspect ? 'あり' : 'なし') + (d.pl.inco === 'FOB' ? ' / 船 ' + D.SHIP[d.order.ship].n + ' / 海上保険 ' + (d.order.cargoIns ? 'あり' : 'なし') : ' / CIF') + (E.needLic(d) ? ' / 該非判定 ' + (d.order.lic ? '済み' : 'なし') : '') + (d.order.epa ? ' / 原産地証明あり' : '') + '</div>';
    } else if (d.phase === 'collect') {
      s += '<div class="form mt8">' + U.fc('売掛金の残り', '<span class="' + (d.overdue ? 'r' : '') + '">' + yen(d.ar) + '</span>') + U.fc('入金期日', d.payDue != null ? E.dateShort(d.payDue) + (d.overdue ? '<small class="r"> ' + d.overdue + '週超過</small>' : '') : '前受け済み') + (d.ap > 0.5 ? U.fc('仕入先への未払い', yen(d.ap)) + U.fc('支払期日', E.dateShort(d.apDue)) : '') + '</div>';
      const acts = E.colActs(d);
      if (acts.length) s += (acts.length === 1 && acts[0].k === 'factor' ? '<h3 class="sec">早く現金にする</h3>' : '<h3 class="sec">回収の手を打つ <small>督促・訪問は週に1手</small></h3>') + acts.map(a => '<button class="card" data-a="col" data-id="' + id + '" data-k="' + a.k + '"' + (a.off ? ' disabled' : '') + '><span class="t">' + a.n + '</span><span class="s">' + (a.off ? a.off + '。' : '') + a.d + '</span></button>').join('');
      if (d.ar > 0.5 && !d.overdue && !d.col.inst && !d.col.legal && !d.col.claim) s += '<div class="note">期日までは待つしかない。相手の様子がおかしければ、取引先の画面で信用調査を取り直そう。</div>';
    } else if (d.phase === 'review') s += '<button class="b go blk mt12" data-a="open" data-t="review" data-id="' + id + '">' + ic('stamp') + 'レビューを行う</button>';

    if (d.phase !== 'approved' && d.phase !== 'cancelled') {
      const a = d.a, ex = E.dealExp(d);
      s += '<h3 class="sec">収支 <small>いまの時点まで</small></h3><table class="tb"><tr><th></th><th>計画</th><th>実績</th></tr>' +
        '<tr><td class="lb">売上</td><td>' + yen(d.est.sell) + '</td><td>' + (a.sales ? yen(a.sales) : '—') + '</td></tr><tr><td class="lb">仕入</td><td>' + yen(d.est.buy) + '</td><td>' + (a.cogs ? yen(a.cogs) : d.paidS ? '<small>支払済 </small>' + yen(d.paidS) : '—') + '</td></tr>' +
        '<tr><td class="lb">経費・金利</td><td>' + yen(d.est.exp) + '</td><td>' + yen(ex) + '</td></tr>' + (a.fx || a.bad || a.recover ? '<tr><td class="lb">為替・貸倒・回収</td><td>—</td><td>' + yen((a.fx || 0) - (a.bad || 0) + (a.recover || 0), true) + '</td></tr>' : '') +
        '<tr class="tot"><td>純利益</td><td>' + yen(d.est.net) + '</td><td>' + (a.sales ? yen(E.dealNet(d)) : '—') + '</td></tr></table>';
    }
    if (live && d.phase !== 'approved') s += '<h3 class="sec">担当を替える</h3><select data-c="reassign" data-id="' + id + '">' + G.staff.map(x => '<option value="' + x.id + '" ' + (d.staffId === x.id ? 'selected' : '') + '>' + h(x.name) + (x.you ? '(あなた)' : '') + ' 案件' + E.load(x) + '/' + E.cap(x) + ' 監督' + x.st.pm + '</option>').join('') + '</select>';
    s += '<h3 class="sec">経過</h3><div class="log">' + d.log.slice().reverse().map(l => '<div class="' + (l.k === 'bad' ? 'r' : l.k === 'warn' ? 'w' : l.k === 'good' ? 'g' : '') + '"><span class="d num">' + E.dateShort(l.w) + '</span>' + h(l.t) + '</div>').join('') + '</div>';
    return { title: d.name + '(' + d.type + ')', body: s };
  };
  U.act.ordSet = function (d) {
    const o = U.ord[+d.id], k = d.k;
    if (['penalty', 'inspect', 'cargoIns', 'lic', 'epa'].includes(k)) o[k] = !o[k]; else if (k === 'sup') o.sup = +d.v; else o[k] = d.v;
    U.render();
  };
  U.act.ordStaff = function (d) { const dl = E.DL(+d.id), s = E.S(dl.staffId); U.ord[+d.id] = E.staffOrder(dl); U.tip((s ? s.name : '担当者') + 'の案を入れた。腕前なりの内容なので、確かめてから発注しよう', 'info'); U.render(); };
  U.act.order = function (d) { const r = E.placeOrder(+d.id, U.ord[+d.id]); if (U.done(r, '発注書を出した。生産が始まる')) delete U.ord[+d.id]; U.render(); };
  U.act.supSet = function (d) { E.setSup(+d.id, +d.v); E.save(); U.render(); };
  U.chg.reassign = function (v, d) { const r = E.reassign(+d.id, +v); U.done(r, '担当を替えた', 'info'); U.render(); };
  U.act.col = function (d) {
    const id = +d.id, k = d.k, dl = E.DL(id), C = E.P(dl.cuid);
    const go = sid => { const r = E.collectAct(id, k, sid); U.done(r, r.msg, 'info'); U.render(); };
    if (k === 'visit') return U.pickStaff({ title: '回収交渉に向かう担当', stat: 'sales', note: '1週のあいだ不在になる。', cb: go });
    if (k === 'legal' || k === 'writeoff') return U.say({ kind: 'warn', title: k === 'legal' ? '法的措置をとる' : '貸倒れとして処理する', body: '<p>' + (k === 'legal' ? h(C.name) + 'との取引関係は終わる。費用は ' + yen(dl.ar * 0.02) + '。' : yen(dl.ar) + ' の回収をあきらめ、損失を確定させる。') + '元には戻せない。</p>', btns: [{ l: 'やめる', a: 'dlgClose' }, { l: '実行する', a: 'colGo', cls: 'red', d: 'data-id="' + id + '" data-k="' + k + '"' }] });
    go(null);
  };
  U.act.colGo = function (d) { U.dialog = null; const r = E.collectAct(+d.id, d.k); U.done(r, r.msg, 'info'); U.render(); };

  /* ---------- レビュー ---------- */
  U.SHEET.review = function (id) {
    const G = E.G, d = E.DL(id); if (!d) return null;
    if (d.phase !== 'review' && d.phase !== 'done') return U.SHEET.deal(id);
    const r = E.reviewData(d), a = d.a, e = d.est, fin = d.phase === 'done', rank = fin ? d.rev.rank : r.rank;
    const g = k => a[k] || 0, row = (n, p, v, neg) => '<tr><td class="lb">' + n + '</td><td>' + (p == null ? '—' : yen(neg ? -p : p, neg)) + '</td><td>' + yen(neg ? -v : v, neg) + '</td><td class="' + ((neg ? -1 : 1) * (v - (p || 0)) < -0.5 ? 'r' : (neg ? -1 : 1) * (v - (p || 0)) > 0.5 ? 'g' : 'dim') + '">' + yen((neg ? -1 : 1) * (v - (p || 0)), true) + '</td></tr>';
    let s = '<div class="fx sb"><div><div class="mi b6" style="font-size:17px">' + h(d.name) + '</div><div class="sm dim">' + h(E.P(d.sid) ? E.P(d.sid).name : '—') + ' から ' + h(E.P(d.cuid) ? E.P(d.cuid).name : '—') + ' へ</div></div>' + U.hk(rank, 'h ' + (fin ? '' : 'in')) + '</div>';
    s += '<table class="tb r4 mt12"><tr><th></th><th>計画</th><th>実績</th><th>差</th></tr>' +
      row('売上', e.sell, g('sales')) + row('仕入', e.buy, g('cogs'), true) + row('運賃', e.freight, g('freight'), true) + row('保険料', e.cargoIns + e.tradeIns, g('cargoIns') + g('tradeIns'), true) +
      row('手数料・諸掛・監督・検品', e.lcFee + e.hedgeFee + e.misc + e.sup, g('lc') + g('hedge') + g('misc') + g('sup') + g('inspect'), true) + row('社内金利', e.interest, g('interest'), true) +
      (g('trouble') || g('penalty') ? row('トラブル対応・違約金', 0, g('trouble') + g('penalty'), true) : '') + (g('fx') ? row('為替差損益', 0, g('fx')) : '') + (g('bad') ? row('貸倒れ', 0, g('bad'), true) : '') + (g('recover') ? row('保険金・求償', 0, g('recover')) : '') +
      '<tr class="tot"><td>純利益</td><td>' + yen(e.net) + '</td><td class="' + (r.net < 0 ? 'r' : '') + '">' + yen(r.net) + '</td><td>' + yen(r.net - e.net, true) + '</td></tr></table>';
    if (d.planNet != null) s += '<div class="xs dim mt8">評価の基準は、発注時の手配(検品・条項・船・監督)を織り込んだ計画利益 ' + yen(d.planNet) + '。達成率 ' + (r.base > 0 ? Math.round(r.ratio * 100) + '%' : '—') + '。</div>';
    s += '<h3 class="sec">何が起きたか</h3>' + r.factors.map(f => '<div class="fx" style="padding:3px 0"><span class="dot ' + f.k + '"></span><span class="sm">' + h(f.t) + '</span></div>').join('');
    if (fin) {
      const names = { sup: '仕入先に是正を指導した', clause: '契約書のひな形を見直した', credit: '販売先の与信を洗い直した', doc: 'ノウハウを手順書に残した', staff: '担当者と振り返り面談をした', cust: '販売先と振り返りの場を持った', srel: '仕入先を訪ねて礼を言った' };
      s += '<h3 class="sec">次に生かしたこと</h3><div class="sm">' + (names[d.rev.key] || '') + (d.rev.auto ? '(担当者に委任)' : '') + '</div>';
      return { title: '案件レビュー', body: s + '<button class="b blk mt12" data-a="open" data-t="deal" data-id="' + id + '">経過を見る</button>' };
    }
    const sel = U.rv[id] || r.options[0].k;
    s += '<h3 class="sec">次に生かす <small>1つ選ぶ</small></h3>' + r.options.map(o => '<button class="card ' + (sel === o.k ? 'on' : '') + '" data-a="rvSet" data-id="' + id + '" data-k="' + o.k + '"><span class="t">' + o.n + '</span><span class="s">' + h(o.d) + '</span></button>').join('');
    return { title: '案件レビュー', body: s, foot: '<button class="b" data-a="open" data-t="deal" data-id="' + id + '">経過を見る</button><button class="b go f1" data-a="rvGo" data-id="' + id + '">レビューを締める</button>' };
  };
  U.act.rvSet = d => { U.rv[+d.id] = d.k; U.render(); };
  U.act.rvGo = function (d) {
    const id = +d.id, dl = E.DL(id), r0 = E.reviewData(dl), r = E.finishReview(id, U.rv[id] || r0.options[0].k);
    if (U.done(r, 'レビューを締めた。' + D.CATS[D.COMM[dl.cid].cat].n + '分野の知見がたまった')) { delete U.rv[id]; U.sheets = []; }
    U.render();
  };

  /* ---------- 部下の起案 ---------- */
  U.SHEET.prop = function (id) {
    const G = E.G, pr = G.props.find(p => p.id === id); if (!pr) return null;
    const pl = pr.pl, st = E.S(pr.staffId), c = D.COMM[pl.cid], S = E.P(pl.sid), C = E.P(pl.cuid), est = E.planCalc(pl), fl = U.pf[id] = U.pf[id] || {};
    const invDone = p => D.INV_ORDER.filter(t => p.inv[t]).map(t => D.INV[t].n.replace(/\(.*\)/, '')).join('、') || '<b class="r">なし</b>';
    const sur = st ? st.name.split(' ')[0] : '担当';
    let s = '<div class="fx sb" style="align-items:flex-start"><div><div class="xs dim">稟議書' + (pr.rev ? '(' + pr.rev + '回目の再提出)' : '') + '</div><div class="mi b6" style="font-size:18px">' + c.n + ' ' + E.qty(c, pl.qty) + '</div><div class="sm dim">起案 ' + h(st ? st.name : '') + '</div></div>' +
      '<div class="ringi"><div><span class="l">起案</span><div class="box">' + U.hk(h(sur), 's') + '</div></div><div><span class="l">課長</span><div class="box"></div></div><div><span class="l">審査</span><div class="box"></div></div></div></div>';
    s += '<div class="form mt12">' + U.fc('仕入先', h(S.name) + '<small> ' + U.ctry(S.country) + '</small>') + U.fc('販売先', h(C.name) + '<small> ' + U.ctry(C.country) + '</small>') +
      U.fc('仕入単価', E.usd(est.buyUnit) + '<small> ' + est.buyCur + '</small>') + U.fc('販売単価', E.usd(est.sellUnit) + '<small> ' + est.sellCur + '</small>') +
      U.fc('仕入先への支払い', D.PAYS[pl.payS].n) + U.fc('販売先からの回収', D.PAYC[pl.payC].n) + U.fc('受渡 / 納期', pl.inco + ' / ' + D.DEADLINE[pl.deadline].n) + U.fc('為替予約 / 貿易保険', (pl.hedge ? 'あり' : 'なし') + ' / ' + (pl.tradeIns ? 'あり' : 'なし')) + '</div>';
    s += '<table class="tb mt8"><tr><td class="lb">売上</td><td>' + yen(est.sell) + '</td></tr><tr><td class="lb">仕入</td><td>' + yen(-est.buy, true) + '</td></tr><tr><td class="lb">運賃(輸送' + est.tr + '週)</td><td>' + (pl.docErr ? '—' : yen(-est.freight, true)) + '</td></tr>' +
      '<tr><td class="lb">保険料・手数料・諸掛</td><td>' + yen(-(est.cargoIns + est.tradeIns + est.lcFee + est.hedgeFee + est.misc + est.sup), true) + '</td></tr><tr><td class="lb">社内金利</td><td>' + yen(-est.interest, true) + '</td></tr>' +
      '<tr class="tot"><td>純利益</td><td>' + yen(est.docNet) + '<small> ' + E.pct(est.docNet / est.sell) + '</small></td></tr></table>';
    s += '<h3 class="sec">手元の資料 <small>照らし合わせて穴を探す</small></h3><div class="form">' +
      U.fc('販売先の調査', '<small>' + invDone(C) + (E.invCount(C) ? '。最新は' + E.invAge(C) + '週前' : '') + '</small>', 'w2') +
      U.fc('販売先の与信', '格付 ' + (C.rating || '未') + '<small> 使用 ' + yen(E.exposure(C)) + ' + 本件 ' + yen(est.expC) + ' / 限度 ' + yen(C.limit) + '</small>', 'w2') +
      U.fc('仕入先の調査', '<small>' + invDone(S) + '</small>', 'w2') + (est.expS ? U.fc('仕入先への前払い', yen(est.expS) + '<small> / 限度 ' + yen(S.limit) + '</small>', 'w2') : '') +
      U.fc('販売先の国', U.ctry(C.country) + (C.country === 'JP' ? '' : '<small> OECD' + E.catLabel(D.CTRY[C.country]) + '</small>')) + U.fc('為替にさらされる額', yen(est.fxExpo) + '<small> 入金まで' + est.weeksTotal + '週</small>') +
      U.fc('仕入額 / 回せる資金', yen(est.buy) + '<small> / ' + yen(E.fundsFree()) + '</small>') + U.fc('懸念の有無', (E.redFlags(S).concat(E.redFlags(C)).join('、') || 'なし')) +
      U.fc('素性の確認もれ', (E.unknowns(S, pl.cid).concat(E.unknowns(C, pl.cid)).filter(u => u.t === 'ubo' || u.t === 'enduse' || u.t === 'esg').map(u => u.n).join('、') || 'なし'), 'w2') +
      U.fc('取引の方針', '仕入先 ' + E.POL_N[S.pol] + ' / 販売先 ' + E.POL_N[C.pol], 'w2') + '</div>' +
      '<div class="fx mt8"><button class="b sm" data-a="open" data-t="partner" data-id="' + S.id + '">仕入先を見る</button><button class="b sm" data-a="open" data-t="partner" data-id="' + C.id + '">販売先を見る</button></div>';
    s += '<h3 class="sec">指摘する点 <small>差し戻すときに選ぶ</small></h3><div class="grid2">' + D.ISSUE_ORDER.filter(k => k !== 'LOSS').map(k => '<button class="card ' + (fl[k] ? 'on' : '') + '" data-a="pfSet" data-id="' + id + '" data-k="' + k + '"><span class="t sm">' + D.ISSUES[k].k + '</span></button>').join('') + '</div>' +
      '<div class="xs dim mt8">当たった指摘は部下が直して持ち直し、部下も育つ。的外れな指摘は士気を下げる。穴を見逃したまま承認すれば、そのリスクごと案件が走り出す。</div>';
    return {
      title: '起案のレビュー', body: s,
      foot: '<button class="b red sm" data-a="propDo" data-id="' + id + '" data-k="reject">否決</button><button class="b sm" data-a="propEdit" data-id="' + id + '">自分で直す</button><button class="b f1" data-a="propDo" data-id="' + id + '" data-k="return">差し戻す</button><button class="b go f1" data-a="propDo" data-id="' + id + '" data-k="approve">承認</button>'
    };
  };
  U.act.pfSet = d => { const f = U.pf[+d.id] = U.pf[+d.id] || {}; f[d.k] = !f[d.k]; U.render(); };
  U.act.propEdit = function (d) {
    const pr = E.G.props.find(p => p.id === +d.id); if (!pr) return;
    const pl = JSON.parse(JSON.stringify(pr.pl)); delete pl.docErr;
    U.plan = { cid: pl.cid, sid: pl.sid, cuid: pl.cuid, pl, fromProp: pr.id, b0: pl.buyPrice, s0: pl.sellPrice };
    U.open('plan', null);
  };
  U.act.propDo = function (d) {
    const id = +d.id, k = d.k, fl = U.pf[id] || {}, flags = Object.keys(fl).filter(x => fl[x]);
    const pr = E.G.props.find(p => p.id === id), st = pr ? E.S(pr.staffId) : null, nm = st ? st.name : '担当者';
    const r = E.reviewProp(id, k, flags);
    if (!r.ok) return U.tip(r.msg, 'warn');
    E.save(); delete U.pf[id];
    const kn = a => a.map(c => D.ISSUES[c].k).join('、');
    if (k === 'reject') { U.sheets = []; return U.say({ kind: 'info', title: '起案を否決した', pre: '<div class="rt">' + U.hk('否決', 'in no') + '</div>', body: '<p>' + h(r.msg) + '</p>' + (r.codes.length ? '<p class="sm dim">この起案にあった問題: ' + kn(r.codes) + '</p>' : '<p class="sm dim">この起案に、審査で引っかかる問題はなかった。</p>') }); }
    if (k === 'return') {
      if (r.dead) U.sheets = [];
      return U.say({ kind: r.wrong.length ? 'warn' : 'good', title: '起案を差し戻した', body: (r.hits.length ? '<p class="g">当たった指摘: ' + kn(r.hits) + '</p>' : '') + (r.wrong.length ? '<p class="w">的外れだった指摘: ' + kn(r.wrong) + '。' + h(nm) + 'は首をかしげている。</p>' : '') + '<p class="sm">' + (r.dead ? h(r.msg) + '。' : r.hits.length ? h(nm) + 'はその場で直して持ち直した。もう一度、目を通そう。' : '直すところが見つからないまま、同じ内容で戻ってきた。') + '</p>' });
    }
    U.sheets = [];
    if (!r.approved) {
      const res = r.res;
      return U.say({ kind: r.penal ? 'bad' : 'warn', title: res.rejected ? '審査部で否決された' : '起案は通らなかった', pre: r.penal ? '<div class="rt">' + U.hk('否決', 'in') + '</div>' : '', body: (res.rejected ? '<p>あなたは承認したが、審査部が止めた。</p>' + issueList(res.issues) : '<p>' + h(res.msg) + '</p>') + (r.penal ? '<p class="sm w">課長のチェックが甘いと見られ、評判が下がった。</p>' : '<p class="sm dim">起案は取り下げになった。</p>') });
    }
    U.say({ kind: r.missed.length ? 'warn' : 'good', title: '起案を承認した', pre: '<div class="rt">' + U.hk('承認', 'in') + '</div>', body: '<p><b>' + h(r.res.deal.name) + '</b>が動き出す。次は発注。</p>' + (r.missed.length ? '<p class="w sm">見逃していた問題: ' + kn(r.missed) + '。このリスクを抱えたまま走ることになる。</p>' : '<p class="g sm">穴のない起案だった。' + h(nm) + 'の士気が上がった。</p>'), btns: [{ l: 'あとで', a: 'dlgClose' }, { l: '発注に進む', a: 'toDeal', cls: 'pri', d: 'data-id="' + r.res.deal.id + '"' }] });
  };

  /* ---------- 事業投資 ---------- */
  U.invTab = function () {
    const G = E.G, rk = E.rank(); let s = '';
    s += '<section class="sh"><h2><span>持ち込まれた話</span>' + ic('factory') + '</h2><div class="bd">' + (G.opps.length ? G.opps.map(o => {
      const t = D.INVTM[o.tid], k = D.CTRY[o.country], run = E.fsRunning(o), r = o.dd || o.fs, hd = E.hurdle(o), self = o.cost <= rk.invAuth;
      let b = '<div style="padding-bottom:12px;margin-bottom:12px;border-bottom:1px dashed var(--rule-soft)"><div class="fx sb"><b class="mi">' + h(o.name) + '</b><span class="xs dim num">あと' + Math.max(0, o.until - G.week) + '週</span></div>' +
        '<div class="form c3 mt8">' + U.fc('投資額', yen(o.cost)) + U.fc('建設', o.build + '週') + U.fc('国リスク', '<span class="' + U.riskCls(k) + '">' + E.catLabel(k) + '</span>') + U.fc('標準の利回り', '年' + (E.stdYield(o) * 100).toFixed(0) + '%') + U.fc('ハードル', '年' + (hd * 100).toFixed(1) + '%') + U.fc('決裁', self ? '自己決裁' : '投資委員会') + '</div>';
      if (r) b += '<div class="note ' + (r.irr < hd ? 'w' : '') + '"><b>' + (o.dd ? '詳細デューデリ' : '事業性調査') + 'の結果</b> 想定利回り 年<b class="num">' + (r.irr * 100).toFixed(1) + '%</b>' + (o.dd ? '' : '(幅が大きい)') + '<ul class="pl">' + r.notes.map(n => '<li>' + h(n) + '</li>').join('') + '</ul></div>';
      else b += '<div class="xs dim mt8">' + t.n + '。売り手の言う利回りを真に受けず、まず事業性調査で確かめる。</div>';
      if (run) { const st = E.S(run.staffId); b += '<div class="xs dim">調査中 あと' + run.left + '週' + (st ? '(' + h(st.name) + ')' : '') + '</div>'; }
      else b += '<div class="fx wrap mt8">' + (!o.fs ? '<button class="b sm pri" data-a="fs" data-id="' + o.id + '">事業性調査<span class="num" style="font-weight:400">' + yen(E.fsCost(o, false)) + '・3週</span></button>' : '') + (o.fs && !o.dd ? '<button class="b sm" data-a="fs" data-id="' + o.id + '" data-deep="1">詳細デューデリ<span class="num" style="font-weight:400">' + yen(E.fsCost(o, true)) + '・5週</span></button>' : '') + (o.fs ? '<button class="b sm go" data-a="invGo" data-id="' + o.id + '">投資を決める</button>' : '') + '</div>';
      return b + '</div>';
    }).join('') : '<div class="empty" style="padding:6px 0">いま持ち込まれている話はない。数か月に一度、舞い込んでくる。</div>') +
      '<div class="xs dim">トレードは1回ごとの商い、事業投資は毎期の取込利益を生む資産。あなたの投資決裁権限は ' + yen(rk.invAuth) + '。</div></div></section>';
    const hold = G.invs.filter(v => v.phase !== 'sold');
    s += '<section class="sh"><h2><span>投資先</span>' + ic('globe') + '</h2><div class="bd">' + (hold.length ? hold.map(v => {
      let b = '<div style="padding-bottom:12px;margin-bottom:12px;border-bottom:1px dashed var(--rule-soft)"><div class="fx sb"><b class="mi">' + h(v.name) + '</b>' + U.chip(v.phase === 'build' ? '建設中 あと' + v.left + '週' : '操業中', v.phase === 'op' ? 'g' : '') + '</div><div class="form c3 mt8">' + U.fc('払込済み', yen(v.paid)) + U.fc(v.phase === 'op' ? '帳簿価額' : '総額', yen(v.phase === 'op' ? v.book : v.cost)) + U.fc('取込利益の累計', yen(v.income)) + '</div>';
      if (v.phase === 'build') b += '<div class="xs dim mt8 mb8">建設の監督</div><div class="seg">' + D.SUP.map((x, i) => '<button class="' + (v.sup === i ? 'on' : '') + '" data-a="invSup" data-id="' + v.id + '" data-v="' + i + '">' + x.n + '</button>').join('') + '</div><div class="xs dim mt8">立会いは週 ' + yen(v.cost * 0.0008) + '、定期確認は週 ' + yen(v.cost * 0.0002) + '。手を抜くと工費の超過が起きやすい。</div>';
      else b += '<div class="fx sb mt8"><span class="sm dim">次の取込 ' + E.dateShort(v.nextPay) + (v.impaired ? ' / 減損済み' : '') + '</span><button class="b sm" data-a="invSell" data-id="' + v.id + '">売却する<span class="num" style="font-weight:400">概算 ' + yen(E.invValue(v)) + '</span></button></div>';
      return b + (U.invMgmt ? U.invMgmt(v) : '') + '</div>';
    }).join('') : '<div class="empty" style="padding:6px 0">まだ投資先はない。</div>') + '</div></section>';
    return s;
  };
  U.act.fs = function (d) { const id = +d.id, deep = !!d.deep; U.pickStaff({ title: deep ? '詳細デューデリの担当' : '事業性調査の担当', stat: 'credit', note: '審査の力が高いほど、利回りの見立てが正確になる。その間、担当者は不在になる。', cb: sid => { U.done(E.startFS(id, sid, deep), '調査を始めた'); U.render(); } }); };
  U.act.invGo = function (d) {
    const o = E.G.opps.find(x => x.id === +d.id); if (!o) return;
    const r = o.dd || o.fs;
    U.say({ kind: 'warn', title: o.name + 'に投資する', body: '<p>投資額 ' + yen(o.cost) + '。着手時に4割、建設の中間と完成時に3割ずつ払い込む。想定利回りは年' + (r.irr * 100).toFixed(1) + '%(ハードル 年' + (E.hurdle(o) * 100).toFixed(1) + '%)。</p><p class="sm dim">完成まで' + o.build + '週。その間は資金が寝る。</p>', btns: [{ l: 'やめる', a: 'dlgClose' }, { l: '投資を決める', a: 'invDo', cls: 'pri', d: 'data-id="' + o.id + '"' }] });
  };
  U.act.invDo = function (d) {
    U.dialog = null; const r = E.proposeInv(+d.id, 1);
    if (!r.ok) return U.say({ kind: 'bad', title: r.rejected ? '投資は通らなかった' : '投資できない', pre: r.rejected ? '<div class="rt">' + U.hk('否決', 'in') + '</div>' : '', body: '<p>' + h(r.msg) + '</p>' });
    E.save();
    U.say({ kind: r.warn ? 'warn' : 'good', title: '投資を決めた', pre: '<div class="rt">' + U.hk(r.by === 'self' ? '決裁' : '承認', 'in') + '</div>', body: '<p>' + h(r.v.name) + 'の建設が始まる。' + (r.by === 'self' ? '' : '投資委員会が承認した。') + '</p>' + (r.warn ? '<p class="w sm">想定利回りがハードルレートに届いていない。あなたの権限で押し通した形だ。</p>' : '') });
  };
  U.act.invSup = function (d) { E.setInvSup(+d.id, +d.v); E.save(); U.render(); };
  U.act.invSell = function (d) {
    const v = E.G.invs.find(x => x.id === +d.id); if (!v) return;
    U.say({ kind: 'warn', title: v.name + 'を売却する', body: '<p>概算 ' + yen(E.invValue(v)) + '(帳簿価額 ' + yen(v.book) + ')。買い手との交渉で1割ほど上下する。売れば取込利益は入らなくなる。</p>', btns: [{ l: 'やめる', a: 'dlgClose' }, { l: '売却する', a: 'invSellDo', cls: 'red', d: 'data-id="' + v.id + '"' }] });
  };
  U.act.invSellDo = function (d) { U.dialog = null; const r = E.sellInv(+d.id); U.done(r, r.ok ? yen(r.price) + ' で売却した(売却損益 ' + yen(r.gain, true) + ')' : '', r.ok && r.gain >= 0 ? 'good' : 'warn'); U.render(); };
})();
