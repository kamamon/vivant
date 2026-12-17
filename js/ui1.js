/* 商事の仕事 画面(1) 土台・ホーム・市況・事案の対応 */
(function () {
  'use strict';
  const D = window.DATA, E = window.E;
  const U = window.U = { tab: 'home', sub: { partners: 'all', deals: 'live', org: 'staff', market: 'comm' }, wreg: 'EA', docMarks: {}, sheets: [], exp: {}, evOpen: false, dialog: null, animS: false, animD: false, TABS: {}, SHEET: {}, act: {}, chg: {} };

  const ICON = {
    home: 'M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z',
    partners: 'M4 21V5l8-2v18M12 9l8 2v10M2 21h20M7.5 8v.01M7.5 12v.01M7.5 16v.01M16 14v.01M16 17.5v.01',
    deals: 'M3 17l1.5 3.5h15L21 17zM5 17v-6h10l3 6M9 11V6h4v5M11 6V3',
    market: 'M4 20V4M4 20h16M7 15l4-5 3 3 5-7',
    org: 'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2.5 20c.6-3.4 3.2-5.5 6.5-5.5s5.900 2.100 6.500 5.500M16 4.500a3.500 3.500 0 0 1 0 6.500M18 14.800c1.900.700 3.200 2.500 3.500 5.200',
    next: 'M5 12h14M13 6l6 6-6 6',
    search: 'M10.5 17a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13zM15.5 15.5L21 21',
    doc: 'M6 3h9l4 4v14H6zM15 3v4h4M9 12h7M9 16h7M9 8h3',
    stamp: 'M8 14c0-2 1.500-2.500 1.500-5a2.500 2.500 0 0 1 5 0c0 2.500 1.500 3 1.500 5M5 14h14v4H5zM5 21h14',
    alert: 'M12 3l10 18H2zM12 10v5M12 18v.01',
    yen: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM8.5 7.500l3.500 5 3.500-5M12 12.500V17M9 12.500h6M9 15h6',
    factory: 'M3 21V10l6 4v-4l6 4V5h4v16zM3 21h18',
    globe: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM3 12h18M12 3c3 3.200 3 14.800 0 18M12 3c-3 3.200-3 14.800 0 18',
    shield: 'M12 3l8 3v6c0 4.500-3.200 7.800-8 9-4.800-1.200-8-4.500-8-9V6z',
    clock: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3.500 2',
    check: 'M4 12.500l5 5L20 6.500',
    x: 'M6 6l12 12M18 6L6 18',
    plus: 'M12 5v14M5 12h14',
    box: 'M3 8l9-5 9 5v8l-9 5-9-5zM3 8l9 5 9-5M12 13v8',
    wheat: 'M12 21V8M12 8c-2.500-.500-4-2.500-4-5 2.500.500 4 2.500 4 5zM12 8c2.500-.500 4-2.500 4-5-2.500.500-4 2.500-4 5zM12 13c-2.500-.500-4-2.200-4-4.500M12 13c2.500-.500 4-2.200 4-4.500M12 18c-2.500-.500-4-2.200-4-4.500M12 18c2.500-.500 4-2.200 4-4.500',
    shirt: 'M8 3l4 2.500L16 3l5 3.500-2.500 4L16 9v12H8V9l-2.500 1.500L3 6.500z',
    flask: 'M9 3h6M10 3v6l-5.500 9.500A1.500 1.500 0 0 0 5.800 21h12.400a1.500 1.500 0 0 0 1.300-2.500L14 9V3M7.500 15h9',
    ingot: 'M7 9h10l4 9H3zM9 9l1.500-3h3L15 9',
    gear: 'M12 15.500a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7zM12 2.500v3M12 18.500v3M2.500 12h3M18.500 12h3M5.300 5.300l2.100 2.100M16.600 16.600l2.100 2.100M5.300 18.700l2.100-2.100M16.600 7.400l2.100-2.100',
    flame: 'M12 21c-3.900 0-6.500-2.600-6.500-6.200 0-3 2-4.800 3.200-6.800.800 1.500 1.500 2 2.300 2.300C10.800 7.500 11.500 5 13.500 3c.300 3.500 5 6 5 11.500 0 3.900-2.600 6.500-6.500 6.500z',
    back: 'M15 5l-7 7 7 7',
    go: 'M9 5l7 7-7 7',
    flag: 'M5 21V4M5 4h11l-2 4 2 4H5',
    inbox: 'M3 13l3-8h12l3 8v6H3zM3 13h5l1.500 2.500h5L16 13h5',
    user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4.500 20.500c.800-3.800 3.800-6 7.500-6s6.700 2.200 7.500 6',
    news: 'M4 5h13v14H6a2 2 0 0 1-2-2zM17 9h3v8a2 2 0 0 1-2 2M7.500 9h6M7.500 12.500h6M7.500 16h4',
    ship: 'M3 17l1.5 3.5h15L21 17zM5 17v-6h10l3 6M9 11V6h4v5M11 6V3',
    bank: 'M3 9l9-5 9 5zM5 9v9M9.500 9v9M14.500 9v9M19 9v9M3 21h18M3 18h18',
    help: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM9.500 9.500a2.500 2.500 0 1 1 3.500 2.300c-.700.400-1 .900-1 1.700M12 16.500v.01'
  };
  Object.assign(ICON, window.ICONS || {});
  const h = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const ic = (n, c) => '<svg class="ic ' + (c || '') + '" viewBox="0 0 24 24" aria-hidden="true"><path d="' + (ICON[n] || ICON.doc) + '"/></svg>';
  const yen = E.yen;
  U.h = h; U.ic = ic;
  // 商材ごとのアイコンを、分野の色のタイルに載せる
  U.ci = (cid, cls) => '<span class="ci c-' + D.COMM[cid].cat + (cls ? ' ' + cls : '') + '">' + ic('c_' + (D.COMM[cid].tpl || cid)) + '</span>'; // 自作の商材は、ひな形の絵を借りる
  U.catIc = cat => '<span class="ci s c-' + cat + '">' + ic(D.CATS[cat].ic) + '</span>';
  // 事案の種類ごとの印
  U.EVI = { DELAY: 'clock', DELAYLATE: 'clock', HIKE: 'yen', QWARN: 'search', DEFECT: 'tools', CLAIM: 'scale', CUSTOMS: 'anchor', DAMAGE: 'ship', OVERDUE: 'yen', MISREMIT: 'bank', KICK: 'mask', CIRC: 'mask', SHADY: 'mask', BOMB: 'shield', COMPHIT: 'shield',
    QUAR: 'leaf', SEIZE: 'lock', EXPHOLD: 'anchor', THIRDPAY: 'coins', DOCS: 'doc', CTRY: 'globe', SUPFAIL: 'factory', FRAUD: 'mask', QUIT: 'user', OVERRUN: 'factory', IMPAIR: 'factory', YEAREND: 'seal', LOANREQ: 'coins', TENDERRES: 'gavel' };
  U.fc = (l, v, cls) => '<div class="fc ' + (cls || '') + '"><span class="fl">' + l + '</span><span class="fv">' + v + '</span></div>';
  U.chip = (t, k) => '<span class="ch ' + (k || '') + '">' + t + '</span>';
  U.meter = (v, k) => '<div class="mtr ' + (k || '') + '"><i style="width:' + E.clamp(v, 0, 100) + '%"></i></div>';
  U.hk = (t, cls) => '<span class="hk ' + (cls || '') + '">' + t + '</span>';
  U.spark = function (arr, w, ht) {
    if (!arr || arr.length < 2) return '';
    const mn = Math.min.apply(null, arr), mx = Math.max.apply(null, arr), r = mx - mn || 1;
    const pts = arr.map((v, i) => (i / (arr.length - 1) * (w - 2) + 1).toFixed(1) + ',' + (ht - 2 - (v - mn) / r * (ht - 4)).toFixed(1)).join(' ');
    return '<svg class="spark" width="' + w + '" height="' + ht + '" viewBox="0 0 ' + w + ' ' + ht + '" aria-hidden="true"><polyline points="' + pts + '"/></svg>';
  };
  U.pctS = v => (v >= 0 ? '+' : '−') + Math.abs(v * 100).toFixed(1) + '%';
  U.ctry = id => D.CTRY[id].n;
  U.riskCls = k => (k.risk >= 5 ? 'r' : k.risk >= 3 ? 'w' : 'g');
  U.riskW = k => ['', '低い', 'やや低い', '中くらい', '高い', '非常に高い'][k.risk];
  U.riskChip = id => { const k = D.CTRY[id]; return id === 'JP' ? '' : U.chip('OECD' + E.catLabel(k), k.risk >= 4 ? 'r' : k.risk === 3 ? 'w' : 'g'); };
  const PH = ['approved', 'prod', 'ship', 'customs', 'collect', 'review', 'done'];
  const PHN = ['発注', '生産', '輸送', '通関', '回収', 'レビュー'];
  U.stepper = function (d, mini) {
    let i = PH.indexOf(d.phase === 'inspect' ? 'prod' : d.phase);
    if (d.phase === 'cancelled') i = -1;
    return '<div class="stp ' + (mini ? 'mini' : '') + '">' + PHN.map((n, k) => '<div class="' + (k < i ? 'dn' : k === i ? 'cur' : '') + '">' + n + '</div>').join('') + '</div>';
  };
  U.phaseText = function (d) {
    const G = E.G;
    if (d.phase === 'approved') return '発注を待っている';
    if (d.phase === 'prod') return '生産中(報告では残り約' + Math.max(1, d.prodLeft) + '週)';
    if (d.phase === 'inspect') return '検品で不良が見つかり保留中';
    if (d.phase === 'ship') return '海上輸送中(残り約' + Math.max(1, d.trLeft) + '週)';
    if (d.phase === 'customs') return '通関中';
    if (d.phase === 'collect') {
      if (d.ar > 0.5) {
        if (d.col.claim) return '保険金の支払い待ち(あと' + d.col.claim.left + '週)';
        if (d.col.legal) return '法的手続き中(あと' + d.col.legal.left + '週)';
        if (d.col.inst) return '分割回収中(残り ' + yen(d.ar) + ')';
        if (d.overdue > 0) return '入金が' + d.overdue + '週遅れている';
        return '入金待ち(期日 ' + E.dateShort(d.payDue) + ')';
      }
      if (d.ap > 0.5) return '仕入先への支払い待ち';
      return '誤送金の回収待ち';
    }
    if (d.phase === 'review') return 'レビュー待ち';
    if (d.phase === 'done') return '完了';
    return '中止';
  };

  /* ---------- 操作の受け口 ---------- */
  document.addEventListener('click', function (ev) {
    const el = ev.target.closest('[data-a]'); if (!el || el.disabled) return;
    const f = U.act[el.dataset.a]; if (f) { ev.preventDefault(); f(el.dataset, el); }
  });
  document.addEventListener('change', function (ev) {
    const el = ev.target.closest('[data-c]'); if (!el) return;
    const f = U.chg[el.dataset.c]; if (f) f(el.value, el.dataset, el);
  });

  let toastT = null;
  U.tip = function (msg, kind) {
    if (!msg) return;
    let t = document.getElementById('toast');
    if (!t) { t = document.createElement('div'); t.id = 'toast'; t.setAttribute('role', 'status'); document.body.appendChild(t); }
    t.className = 'toast ' + (kind || ''); t.textContent = msg; t.style.display = 'block';
    clearTimeout(toastT); toastT = setTimeout(() => { t.style.display = 'none'; }, 3600);
  };
  U.done = function (r, okMsg, kind) { // エンジンの結果を受けて知らせる
    if (!r) return false;
    if (!r.ok) { U.tip(r.msg || 'いまはできません', 'warn'); return false; }
    if (okMsg) U.tip(okMsg, kind || 'good');
    E.save(); return true;
  };

  U.open = function (type, arg) { U.sheets.push({ type, arg }); U.animS = true; U.render(); };
  U.close = function () { U.sheets.pop(); U.render(); };
  U.act.close = () => U.close();
  U.act.closeAll = () => { U.sheets = []; U.render(); };
  U.act.open = d => U.open(d.t, d.id ? +d.id : (d.k || null));
  U.act.tab = d => { let t = d.t, sub = d.sub; if (t === 'deals' && sub === 'inv') t = 'biz'; U.tab = t; if (sub) U.sub[t] = sub; U.sheets = []; U.render(); window.scrollTo(0, 0); };
  U.act.sub = d => { U.sub[d.t] = d.v; U.render(); };
  U.act.exp = d => { U.exp[d.k] = !U.exp[d.k]; U.render(); };
  U.act.dlgClose = () => { U.dialog = null; U.render(); };
  U.say = function (o) { U.dialog = o; U.animD = true; U.render(); };

  /* ---------- 画面の組み立て ---------- */
  U.render = function () {
    const G = E.G, app = document.getElementById('app');
    if (!G) { app.innerHTML = U.startScreen(); return; }
    const ct = document.querySelector('.pn .ct'), st = ct ? ct.scrollTop : 0, key0 = app.dataset.sk || '';
    const top = U.sheets[U.sheets.length - 1], key = top ? top.type + ':' + (top.arg == null ? '' : top.arg) : '';
    let html = U.header() + '<main class="main">' + U.TABS[U.tab]() + '</main>' + U.nav() + U.fab();
    if (top) {
      const s = U.SHEET[top.type](top.arg) || { title: '', body: '<div class="empty">この項目はもうありません。</div>' };
      html += '<div class="mod" role="dialog" aria-modal="true" aria-label="' + h(s.title) + '"><div class="pn ' + (U.animS ? 'in' : '') + '"><div class="hd">' +
        (U.sheets.length > 1 ? '<button class="x" data-a="close" aria-label="戻る">' + ic('back') + '</button>' : '') +
        '<h2>' + h(s.title) + '</h2><button class="x" data-a="' + (U.sheets.length > 1 ? 'closeAll' : 'close') + '" aria-label="閉じる">' + ic('x') + '</button></div>' +
        '<div class="ct">' + s.body + '</div>' + (s.foot ? '<div class="ft">' + s.foot + '</div>' : '') + '</div></div>';
    }
    const dl = U.dialogHtml();
    if (dl) html += dl;
    app.innerHTML = html; app.dataset.sk = key;
    if (top && key === key0 && !U.animS) { const c2 = document.querySelector('.pn .ct'); if (c2) c2.scrollTop = st; }
    U.animS = false; U.animD = false;
  };

  U.header = function () {
    const G = E.G, rk = E.rank(), net = E.fyNet(G.fy), prog = G.target > 0 ? E.clamp(net / G.target, 0, 1) : 0;
    return '<header class="top"><div><span class="co">' + h(G.company) + '</span><span class="rk">' + rk.n + '</span></div><div class="dt num">' + E.dateStr() + '</div></header>' +
      '<div class="kpi num"><div><span class="l">資金</span><span class="v ' + (G.cash < 0 ? 'r' : '') + '">' + yen(G.cash) + '</span></div>' +
      '<div><span class="l">純利益 / 目標 ' + yen(G.target) + '</span><span class="v ' + (net < 0 ? 'r' : '') + '">' + yen(net) + '</span><div class="bar"><i style="width:' + (prog * 100).toFixed(0) + '%"></i></div></div>' +
      '<div><span class="l">評判</span><span class="v">' + Math.round(G.rep) + '</span></div></div>';
  };
  U.counts = function () {
    const G = E.G;
    return {
      ev: G.pending.length,
      partners: G.partners.filter(p => p.unread && E.pOK(p)).length,
      deals: G.deals.filter(d => d.phase === 'approved' || d.phase === 'review' || (d.phase === 'collect' && d.overdue > 0 && E.colActs(d).length && !d.col.inst && !d.col.legal && !d.col.claim)).length + G.props.length
    };
  };
  U.nav = function () {
    const c = U.counts();
    const tabs = [['home', 'ホーム', 'home', 0], ['partners', '取引先', 'partners', c.partners], ['deals', '案件', 'deals', c.deals], ['biz', '事業', 'crane', c.biz || 0], ['market', '市況', 'market', 0], ['org', '組織', 'org', 0]];
    return '<nav class="nav">' + tabs.map(t => '<button class="nt ' + (U.tab === t[0] ? 'on' : '') + '" data-a="tab" data-t="' + t[0] + '"' + (U.tab === t[0] ? ' aria-current="page"' : '') + '>' + ic(t[2]) + '<span>' + t[1] + '</span>' + (t[3] ? '<span class="bdg">' + t[3] + '</span>' : '') + '</button>').join('') + '</nav>';
  };
  U.fab = function () {
    const G = E.G;
    if (G.over) return '<button class="fab ev" data-a="next">結果を見る</button>';
    if (G.pending.length) return '<button class="fab ev" data-a="next">' + ic('alert') + '事案 ' + G.pending.length + '件に対応</button>';
    return '<button class="fab" data-a="next">翌週へ進む' + ic('next') + '</button>';
  };

  /* ---------- 週送りと事案 ---------- */
  U.act.next = function () {
    const G = E.G;
    if (G.over) return U.showOver();
    if (G.pending.length) { U.evOpen = true; U.animD = true; return U.render(); }
    const r = E.nextWeek();
    if (!r.ok) return U.tip(r.msg, 'warn');
    U.evOpen = G.pending.length > 0; U.animD = true;
    U.sheets = [];
    if (U.tab === 'home') window.scrollTo(0, 0);
    U.render();
    if (G.over && !G.pending.length) U.showOver();
  };
  U.act.ev = function (d) {
    const G = E.G, ev = G.pending[0]; if (!ev) return;
    const r = E.resolve(ev.id, +d.i);
    if (r.msg) U.tip(r.msg, r.kind);
    U.animD = true;
    if (!G.pending.length) { U.evOpen = false; E.save(); if (G.over) return U.showOver(); }
    E.save(); U.render();
  };
  U.act.evPeek = function (d) { U.evOpen = false; U.open('deal', +d.id); };
  U.showOver = function () {
    const G = E.G;
    U.dialog = { kind: 'bad', title: 'ここまで', body: '<p>' + E.OVER_T[G.over.reason] + '</p><p class="sm dim">' + E.dateStr(G.over.w) + ' / 累計の純利益 ' + yen(G.cum) + ' / 完了した案件 ' + G.stats.deals + '件</p>', btns: [{ l: '最初からやり直す', a: 'restart', cls: 'pri' }] };
    U.animD = true; U.render();
  };
  U.act.restart = function () { E.wipe(); E.G = null; U.dialog = null; U.docRes = null; U.docMarks = {}; U.sheets = []; U.tab = 'home'; U.evOpen = false; U.render(); window.scrollTo(0, 0); };

  U.dialogHtml = function () {
    const G = E.G;
    const wrap = (kind, inner) => '<div class="mod c" role="alertdialog" aria-modal="true"><div class="dlg ' + (kind || '') + ' ' + (U.animD ? 'in' : '') + '">' + inner + '</div></div>';
    if (U.docRes) {
      const x = U.docRes, r = x.r;
      const tag = l => r.found.includes(l.k) ? '<span class="xs g">見つけて直した</span>' : r.missed.includes(l.k) ? '<span class="xs r">見落とした</span>' : r.wrong.includes(l.k) ? '<span class="xs w">見当違い</span>' : '';
      return wrap(r.missed.length ? 'bad' : 'warn', '<h2>点検の結果</h2><p class="sm">食い違いは' + r.n + 'か所。' + r.found.length + 'か所を見つけた' + (r.missed.length ? '。<b class="r">' + r.missed.length + 'か所を見落とした</b>' : '') + (r.wrong.length ? '。合っている行に印を付けたのが' + r.wrong.length + 'か所' : '') + '。</p>' +
        x.docs.filter(l => l.ng || r.wrong.includes(l.k)).map(l => '<div class="card" style="padding:6px 10px;margin-bottom:5px"><span class="t sm"><span>' + l.doc + ' <span class="dim" style="font-weight:400">' + l.f + '</span></span>' + tag(l) + '</span><span class="s num">L/C: ' + h(l.lc) + '<br>書類: <b style="color:var(--ink)">' + h(l.v) + '</b></span></div>').join('') +
        '<p class="sm dim">' + (r.missed.length ? '見落とした食い違いは、銀行で指摘されると入金が遅れ、手数料がかかる。' : '') + (r.wrong.length ? '合っている書類を作り直させた手間は、経費になった。' : '') + '</p>' +
        '<div class="fx mt12" style="justify-content:flex-end"><button class="b pri" data-a="docResOk">分かった</button></div>');
    }
    if (U.evOpen && G.pending.length) {
      const ev = G.pending[0], v = E.evView(ev), n = G.pending.length;
      if (v.special === 'YEAREND') return wrap('', U.yearEnd(ev.d));
      if (v.special === 'DOCS') return wrap('warn', U.docsDlg(ev, n));
      let s = '<span class="evi">' + ic((ev.type === 'PJ' ? U.EVI_PJ[ev.d.k] : U.EVI[ev.type]) || 'alert') + '</span>' + (n > 1 ? '<div class="who">対応が必要な事案 残り' + n + '件</div>' : '') + '<h2>' + h(v.title) + '</h2>';
      if (v.deal) { const d = E.DL(v.deal); if (d) s += '<div class="who">' + h(d.name) + ' / ' + h(E.P(d.sid).name) + ' から ' + h(E.P(d.cuid).name) + ' へ</div>'; }
      s += '<p>' + h(v.body) + '</p>';
      if (v.foot) s += '<p class="sm dim">' + h(v.foot) + '</p>';
      s += v.opts.map((o, i) => '<button class="opt" data-a="ev" data-i="' + i + '"><b>' + h(o.l) + '</b>' + (o.h ? '<span>' + h(o.h) + '</span>' : '') + '</button>').join('');
      if (v.deal && v.opts.length > 1) s += '<div class="mt8 rt"><button class="b sm" data-a="evPeek" data-id="' + v.deal + '">決める前に案件を見る</button></div>';
      if (v.pj && v.opts.length > 1) s += '<div class="mt8 rt"><button class="b sm" data-a="evPeekPj" data-id="' + v.pj + '">決める前に事業を見る</button></div>';
      return wrap(v.kind, s);
    }
    if (U.dialog) {
      const o = U.dialog;
      let s = (o.pre || '') + '<h2>' + h(o.title) + '</h2>' + (o.body || '');
      s += '<div class="fx wrap mt12" style="justify-content:flex-end">' + (o.btns || [{ l: '閉じる', a: 'dlgClose', cls: 'pri' }]).map(b => '<button class="b ' + (b.cls || '') + '" data-a="' + b.a + '"' + (b.d ? ' ' + b.d : '') + '>' + h(b.l) + '</button>').join('') + '</div>';
      return wrap(o.kind, s);
    }
    return '';
  };
  U.docsDlg = function (ev, n) {
    const d = E.DL(ev.d.deal), docs = ev.d.docs, mk = U.docMarks, cnt = docs.filter(l => mk[l.k]).length, st = E.S(d.staffId);
    let s = '<span class="evi">' + ic('doc') + '</span>' + (n > 1 ? '<div class="who">対応が必要な事案 残り' + n + '件</div>' : '') + '<h2>船積書類の点検</h2><div class="who">' + h(d.name) + ' / ' + h(E.P(d.cuid).name) + '宛</div>' +
      '<p class="sm">L/C決済では、銀行は書類だけを見る。L/Cの条件と1か所でも食い違えば、支払いは止まる。' + h(st ? st.name : '担当者') + 'がそろえた書類を、銀行に出す前に見比べる。食い違っている行を押して印を付ける。</p>';
    s += docs.map(l => '<button class="card ' + (mk[l.k] ? 'on' : '') + '" style="padding:6px 10px;margin-bottom:5px" data-a="docMark" data-k="' + l.k + '"><span class="t sm"><span>' + l.doc + ' <span class="dim" style="font-weight:400">' + l.f + '</span></span><span class="xs ' + (mk[l.k] ? 'r' : 'dim') + '">' + (mk[l.k] ? '食い違い' : '') + '</span></span><span class="s num">L/C: ' + h(l.lc) + '<br>書類: <b style="color:var(--ink)">' + h(l.v) + '</b></span></button>').join('');
    s += '<button class="opt" data-a="docGo"><b>' + (cnt ? '印を付けた' + cnt + 'か所を直させて、銀行に出す' : '食い違いはない。このまま銀行に出す') + '</b><span>見落とせば入金が遅れ、手数料がかかる。見当違いの指摘は作り直しの手間になる</span></button>' +
      '<button class="opt" data-a="docAuto"><b>担当者に任せる</b><span>' + h(st ? st.name + '(実務 ' + st.st.ops + ')' : '担当者') + 'が自分で見直す。組織タブのルールで、いつも任せる設定にもできる</span></button>';
    return s;
  };
  U.act.docMark = d => { U.docMarks[d.k] = !U.docMarks[d.k]; U.render(); };
  const docDone = function (r, docs) {
    U.docMarks = {}; U.animD = true;
    if (r.ok) {
      if (r.delegate) U.tip('書類の点検を担当者に任せた', 'info');
      else if (!r.n && !r.wrong.length) U.tip('書類に食い違いはなかった。そのまま銀行に出した', 'good');
      else if (!r.missed.length && !r.wrong.length) U.tip('食い違い' + r.n + 'か所をすべて見つけて直させた', 'good');
      else U.docRes = { r, docs };
    }
    const G = E.G; if (!G.pending.length) U.evOpen = false;
    E.save(); U.render();
  };
  U.act.docGo = function () { const ev = E.G.pending[0]; if (!ev || ev.type !== 'DOCS') return; const docs = ev.d.docs; docDone(E.resolveDocs(ev.id, Object.keys(U.docMarks).filter(k => U.docMarks[k]), false), docs); };
  U.act.docResOk = function () { U.docRes = null; U.animD = true; U.render(); };
  U.act.docAuto = function () { const ev = E.G.pending[0]; if (!ev || ev.type !== 'DOCS') return; docDone(E.resolveDocs(ev.id, [], true)); };

  U.yearEnd = function (x) {
    const G = E.G, hst = G.fyHist.find(f => f.fy === x.fy) || G.fyHist[G.fyHist.length - 1], f = hst.f;
    let s = '<div class="fx sb"><h2>' + E.fyLabel(x.fy) + 'の決算</h2>' + U.hk(x.grade, 'h in') + '</div>';
    s += '<table class="tb mt8"><tr><td class="lb">売上高</td><td>' + yen(f.sales) + '</td></tr><tr><td class="lb">売上総利益</td><td>' + yen(f.sales - f.cogs) + '</td></tr>' +
      '<tr><td class="lb">取引経費・金利・為替・貸倒</td><td>' + yen(-(f.exp + f.fin - f.fx + f.bad), true) + '</td></tr><tr><td class="lb">事業投資・その他</td><td>' + yen(f.inv + f.other, true) + '</td></tr>' +
      '<tr><td class="lb">販売管理費</td><td>' + yen(-f.sga, true) + '</td></tr><tr class="tot"><td>純利益</td><td class="' + (x.net < 0 ? 'r' : '') + '">' + yen(x.net) + '</td></tr><tr><td class="lb">目標</td><td>' + yen(x.target) + '</td></tr></table>';
    s += '<p>' + ({ S: '目標を大きく上回った。本部でも評判になっている。', A: '目標を上回った。上々の一年だった。', B: 'ほぼ目標どおりの着地。', C: '目標に届かなかった。来期は巻き返しが要る。', D: (x.net < 0 ? '赤字決算。' : '目標を大きく下回った。') + '厳しい目が向けられている。この評価が3年続けば、席はない。' }[x.grade]) + '</p>';
    if (x.audit) s += '<div class="note r">内部監査の指摘: 不適切な取引が見つかり、' + yen(x.audit.fine) + 'の損失処理と' + (x.audit.lv === 2 ? '重い処分' : '注意') + 'を受けた。</div>';
    if (x.promo) {
      const rk = D.RANKS[x.promo], cats = Object.keys(D.CATS).filter(c => D.CATS[c].rank === x.promo).map(c => D.CATS[c].n);
      s += '<div class="note"><b class="mi">辞令: ' + rk.n + 'に任ずる</b><br>案件の決裁権限 ' + yen(rk.dealAuth >= 9e9 ? null : rk.dealAuth).replace('—', '上限なし') + '、部下は' + (rk.staffMax - 1) + '人まで。資金 ' + yen(rk.grant) + ' の配賦を受けた。' + (cats.length ? cats.join('と') + 'の取り扱いが解禁された。' : '') + (x.promo === 5 ? 'ついに頂点に立った。ここからは思うままに会社を動かせる。' : '') + '</div>';
    }
    if (!x.promo && x.ps && U.promoLine) s += U.promoLine(x.ps);
    if (!x.over) s += '<p class="sm dim">来期の目標は ' + yen(x.newTarget) + '。採用候補が3名、組織タブに届いている。</p>';
    return s + '<button class="opt" data-a="ev" data-i="0"><b>' + (x.over ? '結果を受け止める' : '新年度を始める') + '</b></button>';
  };

  /* ---------- ホーム ---------- */
  U.todos = function () {
    const G = E.G, out = [];
    G.deals.forEach(d => {
      if (d.phase === 'approved') out.push({ k: 'warn', i: 'doc', t: '発注待ち: ' + d.name, s: '承認済み。仕様書・検品・船を決めて発注する', a: 'open', d: 'data-t="deal" data-id="' + d.id + '"' });
      else if (d.phase === 'review') out.push({ k: 'info', i: 'stamp', t: 'レビュー待ち: ' + d.name, s: '計画と実績を比べ、次に生かす', a: 'open', d: 'data-t="review" data-id="' + d.id + '"' });
      else if (d.phase === 'collect' && d.overdue > 0 && E.colActs(d).length && !d.col.inst && !d.col.legal && !d.col.claim) out.push({ k: 'bad', i: 'yen', t: '入金遅延: ' + d.name, s: U.phaseText(d) + '。回収の手を打つ', a: 'open', d: 'data-t="deal" data-id="' + d.id + '"' });
    });
    G.props.forEach(p => { const s = E.S(p.staffId), c = D.COMM[p.pl.cid]; out.push({ k: 'info', i: 'user', t: '起案のレビュー: ' + (s ? s.name : '') + '(' + c.n + ')', s: '返事の期限 あと' + (p.until - G.week + 1) + '週', a: 'open', d: 'data-t="prop" data-id="' + p.id + '"' }); });
    G.inq.forEach(q => { const p = E.P(q.pid); if (p) out.push({ k: 'good', i: 'inbox', t: '引き合い: ' + p.name, s: D.COMM[q.cid].n + 'を' + (p.role === 'C' ? '相場より高く買いたい' : '相場より安く売りたい') + '。あと' + (q.until - G.week + 1) + '週' + (q.isNew ? '。面識のない相手' : ''), a: 'open', d: 'data-t="partner" data-id="' + p.id + '"' }); });
    const unread = G.partners.filter(p => E.pOK(p) && p.unread);
    if (unread.length > 3) out.push({ k: 'info', i: 'search', t: '調査結果が届いた取引先が' + unread.length + '社', s: unread.slice(0, 3).map(p => p.name).join('、') + ' ほか。内容を確かめ、与信を見直す', a: 'tab', d: 'data-t="partners"' });
    G.partners.forEach(p => {
      if (!E.pOK(p)) return;
      if (p.unread) { if (unread.length <= 3) out.push({ k: 'info', i: 'search', t: '調査結果が届いた: ' + p.name, s: '内容を確かめ、与信を見直す', a: 'open', d: 'data-t="partner" data-id="' + p.id + '"' }); }
      else if (p.alert && G.week - p.alert.w < 8) out.push({ k: 'bad', i: 'alert', t: '与信アラート: ' + p.name, s: '信用不安の情報。調査を取り直し、限度額を見直す', a: 'open', d: 'data-t="partner" data-id="' + p.id + '"' });
      else if (p.limit > 0 && E.invCount(p) > 0 && E.invAge(p) > 48) out.push({ k: 'warn', i: 'clock', t: '信用情報が古い: ' + p.name, s: '最後の調査から1年以上。取り直しを', a: 'open', d: 'data-t="partner" data-id="' + p.id + '"' });
    });
    if (G.cands.length && G.staff.length < E.rank().staffMax) out.push({ k: 'info', i: 'user', t: '採用候補が' + G.cands.length + '名いる', s: 'いまの役職では部下を' + (E.rank().staffMax - 1) + '人まで持てる', a: 'tab', d: 'data-t="org" data-sub="staff"' });
    G.opps.forEach(o => { if (!o.fs && !E.fsRunning(o)) out.push({ k: 'info', i: 'factory', t: '事業投資の話: ' + o.name, s: '事業性調査をかけるか決める。あと' + Math.max(0, o.until - G.week) + '週', a: 'tab', d: 'data-t="deals" data-sub="inv"' }); });
    const idle = G.staff.filter(s => !E.busy(s) && E.load(s) === 0);
    if (idle.length) out.push({ k: 'info', i: 'user', t: '手の空いている社員が' + idle.length + '人', s: idle.map(s => s.name).join('、') + '。開拓や調査を任せられる', a: 'tab', d: 'data-t="partners"' });
    return out;
  };
  U.TABS.home = function () {
    const G = E.G; let s = '';
    if (G.pending.length) s += '<section class="sh alert"><h2><span>対応が必要な事案 ' + G.pending.length + '件</span>' + ic('alert') + '</h2><div class="bd"><button class="b red blk" data-a="next">内容を見て対応する</button></div></section>';
    if (!G.msDone) {
      const cur = D.MISSIONS.find(m => !G.ms[m.k]), done = D.MISSIONS.filter(m => G.ms[m.k]).length;
      s += '<section class="sh"><h2><span>着任の手引き</span><span class="xs dim num" style="font-family:var(--sans)">' + done + ' / ' + D.MISSIONS.length + '</span></h2><div>' +
        D.MISSIONS.map((m, i) => '<div class="row c"' + (m === cur ? ' style="background:var(--paper-2)"' : '') + '><span class="num dim" style="width:1.2em">' + (i + 1) + '</span><div class="f1"><div class="t ' + (G.ms[m.k] ? 'dim' : '') + '">' + m.t + '</div>' + (m === cur ? '<div class="s">' + m.h + '</div>' : '') + '</div>' + (G.ms[m.k] ? '<span class="g">' + ic('check') + '</span>' : '') + '</div>').join('') +
        '</div><div class="bd xs dim">ひととおり終えると、本部から特別予算が出る。くわしい説明は組織タブの「手引き」に。</div></section>';
    }
    const td = U.todos();
    s += '<section class="sh"><h2><span>やること</span>' + ic('flag') + '</h2><div>' + (td.length ? td.map(t => '<button class="row" data-a="' + t.a + '" ' + t.d + '><span class="ti ' + (t.k === 'bad' ? 'r' : t.k === 'warn' ? 'w' : t.k === 'good' ? 'g' : '') + '">' + ic(t.i) + '</span><div class="f1"><div class="t">' + h(t.t) + '</div><div class="s">' + h(t.s) + '</div></div>' + ic('go', 'go') + '</button>').join('') : '<div class="empty">急ぎの用件はない。週を進めるか、新しい取引先を探しに行こう。</div>') + '</div></section>';
    if (G.wlog.length) s += '<section class="sh"><h2><span>今週の動き</span>' + ic('clock') + '</h2><div>' + G.wlog.map(w => {
      const a = w.ref ? (w.ref.d ? 'data-a="open" data-t="deal" data-id="' + w.ref.d + '"' : w.ref.p ? 'data-a="open" data-t="partner" data-id="' + w.ref.p + '"' : w.ref.pj ? 'data-a="open" data-t="pj" data-id="' + w.ref.pj + '"' : w.ref.tab ? 'data-a="tab" data-t="' + w.ref.tab + '"' + (w.ref.sub ? ' data-sub="' + w.ref.sub + '"' : '') : '') : '';
      return (a ? '<button class="row" ' + a + '>' : '<div class="row">') + '<span class="dot ' + w.k + '"></span><div class="f1 sm">' + h(w.t) + '</div>' + (a ? ic('go', 'go') : '') + (a ? '</button>' : '</div>');
    }).join('') + '</div></section>';
    s += '<section class="sh"><h2><span>ニュース</span>' + ic('news') + '</h2><div>' + (G.news.length ? G.news.slice(0, 7).map(n => '<div class="row"><span class="dot ' + (n.k === 'bad' ? 'bad' : n.k === 'up' ? 'good' : n.k === 'down' ? 'warn' : 'info') + '"></span><div class="f1 sm">' + h(n.t) + ' <span class="dim xs num">' + E.dateShort(n.w) + '</span></div></div>').join('') : '<div class="empty">まだニュースはない。</div>') + '</div></section>';
    return s;
  };

  /* ---------- 市況 ---------- */
  U.TABS.market = function () {
    const G = E.G, fh = G.fx.h, fc = fh.length > 1 ? fh[fh.length - 1] / fh[fh.length - 2] - 1 : 0;
    const seg = '<div class="seg mat">' + [['comm', '商品と為替'], ['world', '国・地域 ' + D.COUNTRIES.length]].map(x => '<button class="' + (U.sub.market === x[0] ? 'on' : '') + '" data-a="sub" data-t="market" data-v="' + x[0] + '">' + x[1] + '</button>').join('') + '</div>';
    if (U.sub.market === 'world') return seg + U.worldTab();
    let s = seg + '<section class="sh"><h2><span>為替</span>' + ic('yen') + '</h2><div class="row"><div class="f1"><div class="t num">1ドル = ' + G.fx.r.toFixed(2) + '円</div><div class="s">前週比 <span class="' + (fc > 0 ? 'w' : 'g') + ' num">' + (fc > 0 ? '円安 ' : '円高 ') + Math.abs(fc * 100).toFixed(1) + '%</span>。円安は輸入の仕入れを高く、輸出の売上を大きくする</div></div>' + U.spark(fh.slice(-24), 84, 30) + '</div></section>';
    Object.keys(D.CATS).forEach(cat => {
      const c0 = D.CATS[cat], open = E.catOpen(cat);
      s += '<section class="sh"' + (open ? '' : ' style="opacity:.62"') + '><h2><span>' + c0.n + '</span>' + (open ? U.catIc(cat) : '<span class="ch">' + D.RANKS[c0.rank].n + 'から扱える</span>') + '</h2><div>' +
        D.COMMS.filter(c => c.cat === cat).map(c => {
          const p = G.px[c.id], ch = E.chg(c.id, 1);
          return '<button class="row" data-a="open" data-t="comm" data-k="' + c.id + '">' + U.ci(c.id) + '<div class="f1"><div class="t">' + c.n + '</div><div class="s num">' + E.usd(p.p) + ' / ' + c.unit + '</div></div><span class="num sm ' + (ch > 0.0005 ? 'g' : ch < -0.0005 ? 'r' : 'dim') + '" style="width:4.2em;text-align:right">' + U.pctS(ch) + '</span>' + U.spark(p.h.slice(-24), 70, 26) + '</button>';
        }).join('') + '</div></section>';
    });
    return s;
  };
  U.SHEET.comm = function (cid) {
    const G = E.G, c = D.COMM[cid], p = G.px[cid], open = E.catOpen(c.cat);
    const hi = Math.max.apply(null, p.h), lo = Math.min.apply(null, p.h);
    let s = '<div class="fx mb8">' + U.ci(cid) + '<div class="sm dim">' + D.CATS[c.cat].n + '</div></div><div class="form c3">' + U.fc('現在値', E.usd(p.p) + '<small> /' + c.unit + '</small>') + U.fc('前週比', '<span class="' + (E.chg(cid, 1) >= 0 ? 'g' : 'r') + '">' + U.pctS(E.chg(cid, 1)) + '</span>') + U.fc('12週前比', '<span class="' + (E.chg(cid, 12) >= 0 ? 'g' : 'r') + '">' + U.pctS(E.chg(cid, 12)) + '</span>') +
      U.fc('48週の高値', E.usd(hi)) + U.fc('48週の安値', E.usd(lo)) + U.fc('値動きの荒さ', c.vol >= 3 ? '大きい' : c.vol >= 1.5 ? '中くらい' : '小さい') +
      U.fc('生産・集荷', c.lead + '週') + U.fc('品質要求', c.qs >= 0.8 ? '厳しい' : c.qs >= 0.5 ? '普通' : 'ゆるい') + U.fc('運賃負担', c.fr >= 1.5 ? '重い' : c.fr >= 0.5 ? '普通' : '軽い') + '</div>';
    s += '<div class="mt8" style="border:1px solid var(--rule-soft);padding:6px">' + U.spark(p.h, 320, 90).replace('width="320"', 'width="100%" preserveAspectRatio="none"') + '<div class="xs dim rt">過去48週</div></div>';
    if (!open) return { title: c.n, body: s + '<div class="note w">' + D.RANKS[D.CATS[c.cat].rank].n + 'に昇進すると扱えるようになる。</div>' };
    const lst = role => G.partners.filter(x => E.pOK(x) && x.role === role && x.items.some(i => i.cid === cid));
    const rows = (role, arr) => arr.length ? arr.map(x => { const q = E.quote(x, cid), busy = E.itemBusy(x, cid); return '<button class="row" data-a="open" data-t="partner" data-id="' + x.id + '"><div class="f1"><div class="t">' + h(x.name) + '</div><div class="s">' + U.ctry(x.country) + (busy ? '。' + busy : '') + '</div></div><div class="rt num"><div class="b6">' + E.usd(q.price) + '</div><div class="xs ' + (role === 'S' ? 'g' : 'dim') + '">相場比 ' + U.pctS(q.price / p.p - 1) + '</div></div></button>'; }).join('') : '<div class="empty">' + (role === 'S' ? '売ってくれる相手' : '買ってくれる相手') + 'がまだいない。取引先タブから開拓しよう。</div>';
    const Ss = lst('S'), Cs = lst('C');
    s += '<h3 class="sec">仕入先 <small>売ってくれる相手</small></h3>' + rows('S', Ss) + '<h3 class="sec">販売先 <small>買ってくれる相手(着値)</small></h3>' + rows('C', Cs);
    const top = arr => arr.slice().sort((a, b) => b.size - a.size).slice(0, 10).map(k => k.n).join('、');
    s += '<div class="note">主な産地: ' + top(D.COUNTRIES.filter(k => k.sells.includes(cid))) + '<br>主な需要地: ' + top(D.COUNTRIES.filter(k => k.buys.includes(cid))) + '</div>';
    return { title: c.n, body: s, foot: Ss.length && Cs.length ? '<button class="b go blk" data-a="planNew" data-cid="' + cid + '">この商材で案件を計画する</button>' : '' };
  };

  /* ---------- 国・地域 ---------- */
  U.chg.wreg = v => { U.wreg = v; U.render(); };
  U.worldTab = function () {
    const G = E.G, cnt = {};
    G.partners.forEach(p => { if (E.pOK(p)) cnt[p.country] = (cnt[p.country] || 0) + 1; });
    let s = '<select class="mb8" data-c="wreg" aria-label="地域">' + D.REGION_ORDER.map(r => '<option value="' + r + '" ' + (U.wreg === r ? 'selected' : '') + '>' + D.REGION[r] + '(' + D.COUNTRIES.filter(k => k.region === r).length + ')</option>').join('') + '</select>';
    const ks = D.COUNTRIES.filter(k => k.region === U.wreg).slice().sort((a, b) => b.size - a.size || a.cat - b.cat);
    if (U.officeBlock) s += U.officeBlock(U.wreg);
    s += '<section class="sh"><h2><span>' + D.REGION[U.wreg] + '</span>' + ic('globe') + '</h2><div>' + ks.map(k => {
      const rx = D.RX[k.id];
      return '<button class="row" data-a="open" data-t="ctry" data-k="' + k.id + '"><div class="f1"><div class="t">' + k.n + (cnt[k.id] ? ' ' + U.chip('取引先 ' + cnt[k.id], 'gr') : '') + (rx ? ' ' + U.chip(rx.all ? '取引禁止' : '輸出入規制', 'r') : '') + '</div><div class="s">' + (k.id === 'JP' ? '本国' : '日本から' + E.transit('JP', k.id) + '週') + (k.sells.length ? ' / ' + k.sells.slice(0, 3).map(c => D.COMM[c].n).join('・') : '') + '</div></div><span class="xs num ' + U.riskCls(k) + '" style="white-space:nowrap">' + E.catLabel(k) + '</span>' + ic('go', 'go') + '</button>';
    }).join('') + '</div></section>';
    return s + '<div class="xs" style="color:var(--mat-ink);opacity:.8">リスク区分はOECDのカントリーリスク分類(0が最も低く、7が最も高い。2026年7月時点)。対外債務を返せなくなるおそれ、送金の規制、戦争や災害を見たもので、その国の政治や社会の良し悪しを評価したものではない。</div>';
  };
  U.SHEET.ctry = function (id) {
    const G = E.G, k = D.CTRY[id]; if (!k) return null;
    const rx = D.RX[id], ps = G.partners.filter(p => p.country === id && E.pOK(p));
    const chips = arr => arr.length ? '<div class="fx wrap" style="gap:5px">' + arr.map(c => U.chip(D.COMM[c].n + (E.catOpen(D.COMM[c].cat) ? '' : '(未解禁)'), E.catOpen(D.COMM[c].cat) ? 'gr' : '')).join('') + '</div>' : '<div class="sm dim">このゲームで扱う商材では、ほとんどない。</div>';
    let s = '<div class="form c3">' + U.fc('地域', D.REGION[k.region]) + U.fc('主な商都', k.city) + U.fc('経済の規模', ['', 'ごく小さい', '小さい', '中くらい', '大きい', 'とても大きい', '世界最大級'][k.size]) +
      U.fc('OECDリスク区分', '<span class="' + U.riskCls(k) + '">' + (k.un ? '区分なし' : k.cat + ' <small>/ 7</small>') + '</span>') + U.fc('リスクの水準', U.riskW(k)) + U.fc('日本からの輸送', id === 'JP' ? '<small>国内</small>' : E.transit('JP', id) + '週' + (k.ll ? '<small> 内陸国</small>' : '')) + '</div>';
    if (rx) s += '<div class="note r">' + rx.note + '</div>';
    if (k.un) s += '<div class="note">OECDの一覧にない国。このゲームでは区分6相当のリスクとして扱う。</div>';
    if (D.EPA[id]) s += '<div class="note">日本とのEPA・貿易協定がある。日本との輸出入では、発注のときに原産地証明を取れば関税が下がる。</div>';
    if (!(rx && rx.all)) {
      s += '<h3 class="sec">主な輸出品 <small>仕入先が見つかる</small></h3>' + chips(k.sells) + '<h3 class="sec">買い付けの多い品 <small>販売先が見つかる</small></h3>' + chips(k.buys.slice(0, 14));
      s += '<div class="xs dim mt8">リスク区分が高い国ほど、相手の経営が不安定で、送金や港が止まる事態が起きやすい。掛けで売るならL/Cか貿易保険で守る。</div>';
    }
    s += '<h3 class="sec">この国の取引先 <small>' + ps.length + '社</small></h3>' + (ps.length ? ps.map(p => '<button class="row" style="padding-left:0;padding-right:0" data-a="open" data-t="partner" data-id="' + p.id + '">' + U.rm(p.role) + '<div class="f1"><div class="t">' + h(p.name) + '</div><div class="s">' + p.items.map(i => D.COMM[i.cid].n).join('・') + '</div></div>' + ic('go', 'go') + '</button>').join('') : '<div class="sm dim">まだいない。</div>');
    const can = id !== 'JP' && !(rx && rx.all) && (k.sells.concat(k.buys)).some(c => E.catOpen(D.COMM[c].cat));
    return { title: k.n, body: s, foot: can ? '<button class="b go blk" data-a="tripTo" data-k="' + id + '">この国へ開拓出張を出す</button>' : '' };
  };
  U.act.tripTo = function (d) { U.pro.m = 'trip'; U.pro.country = d.k; U.pro.reg = D.CTRY[d.k].region; U.sheets = []; U.open('prospect', null); };

  /* ---------- はじまり ---------- */
  // 着任の条件の要約。選び直すたびに、画面を描き直さずにここだけ書き換える
  U.startNote = function (r, bk) {
    const rk = D.RANKS[r], b = E.budgetDef(bk), secs = D.SECT_ORDER.filter(k => D.SECT[k].rank <= r).map(k => D.SECT[k].n);
    return '資金 ' + yen(D.START_CASH[r] * b.m) + '、年の利益目標 ' + yen(rk.target * b.t) + '、部下' + (D.START_STAFF[r] - 1) + '人。' + b.d + '扱える事業: ' + secs.join('、') + '。';
  };
  U.chg.sopt = function () { const sr = document.getElementById('sr'), sb = document.getElementById('sb'), el = document.getElementById('ss'); if (sr && sb && el) el.textContent = U.startNote(+sr.value, sb.value); };
  U.startScreen = function () {
    if (U.cst && U.customScreen) return U.customScreen();
    return '<div class="start"><img class="logo" src="icons/icon-192.png" width="76" height="76" alt=""><h1>商事の<br>仕事</h1><p class="lead">総合商社に着任し、取引先を探し、信用を調べ、案件を組み、発注し、現場を監督し、代金を回収する。ビル、倉庫、発電所、船、まちづくり、原子力の事業も、企画から建設の監督まで自分の手で。</p>' +
      '<ul class="flow"><li>開拓</li><li>信用調査</li><li>与信</li><li>計画・稟議</li><li>発注</li><li>監督</li><li>回収</li><li>レビュー</li></ul>' +
      '<div class="desk"><label for="co">会社の名前</label><input id="co" type="text" maxlength="12" value="蒼穹商事"><label for="pn">あなたの名前</label><input id="pn" type="text" maxlength="10" value="">' +
      '<label for="sr">着任する役職</label><select id="sr" data-c="sopt">' + D.RANKS.slice(1).map(r => '<option value="' + r.id + '">' + r.n + '</option>').join('') + '</select>' +
      '<label for="sb">予算の規模</label><select id="sb" data-c="sopt">' + D.BUDGETS.map(b => '<option value="' + b.k + '"' + (b.k === 'm' ? ' selected' : '') + '>' + b.n + '</option>').join('') + '</select><p class="xs" id="ss" style="margin:8px 0 0;color:var(--ink-2)">' + U.startNote(1, 'm') + '</p>' +
      '<button class="b pri blk mt12" data-a="start">着任する</button><button class="b blk mt8" data-a="cstOpen">カスタムで始める</button>' + (E.hasSave() ? '<button class="b blk mt8" data-a="resume">続きから始める</button>' : '') + '</div>' +
      '<p class="fine">国と地域は現実のもの、登場する企業と人物はすべて架空です。進み具合はこの端末に自動で保存されます。</p></div>';
  };
  U.act.start = function () {
    const co = (document.getElementById('co').value || '').trim() || '蒼穹商事', pn = (document.getElementById('pn').value || '').trim() || '主人公';
    const sr = document.getElementById('sr'), sb = document.getElementById('sb'), rank = sr ? +sr.value : 1;
    const G0 = E.newGame({ company: co, player: pn, rank, budget: sb ? sb.value : 'm' }); E.save(); U.tab = 'home'; U.sheets = [];
    U.render(); window.scrollTo(0, 0);
    U.say({ title: '辞令', body: '<p><b>' + h(pn) + '</b> 殿</p><p>' + h(co) + ' ' + D.RANKS[rank].unit + ' ' + D.RANKS[rank].n + 'に任ずる。</p><p class="sm">部下は' + (G0.staff.length - 1) + '人。前任者から取引先' + G0.partners.length + '社を引き継いだ。手元の資金は ' + yen(G0.cash) + '、今期の利益目標は ' + yen(G0.target) + '。まずはホームの「着任の手引き」に沿って、最初の1件をまとめよう。週を進めるのは右下のボタン。</p>', btns: [{ l: '仕事を始める', a: 'dlgClose', cls: 'pri' }] });
  };
  U.act.resume = function () { if (E.loadSave()) { U.tab = 'home'; U.evOpen = false; U.render(); } else U.tip('保存データを読み込めませんでした', 'warn'); };

  U.boot = function () { U.render(); };
})();
