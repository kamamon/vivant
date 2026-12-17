/* 商事の仕事 エンジン(7) ゲームの設定、カスタムスタート、編集機能 */
(function (root) {
  'use strict';
  const D = root.DATA, E = root.E;
  const num = (v, lo, hi, def) => { v = typeof v === 'number' ? v : parseFloat(v); if (!isFinite(v)) v = def; return E.clamp(v, lo, hi); };
  const int = (v, lo, hi, def) => Math.round(num(v, lo, hi, def));
  // 名前は画面にそのまま出るので、記号を落として長さを切る
  const str = (v, max, def) => { v = String(v == null ? '' : v).replace(/[<>&"'`\\]/g, '').replace(/\s+/g, ' ').trim().slice(0, max); return v || def; };
  const fail = msg => ({ ok: false, msg });

  /* ====================================================================
     ゲームの設定(カスタムスタートで決め、あとから編集でも変えられる)
     ==================================================================== */
  E.CS_DEF = { vol: 1, shady: 1, evf: 1, pass: 74, noOver: false, openC: false, openS: false };
  D.CS_SEL = [
    { k: 'vol', n: '市況の荒れ方', d: '商材の値動きの大きさ。', o: [[0.5, '穏やか'], [1, '標準'], [1.6, '荒い']] },
    { k: 'shady', n: 'やばい企業の多さ', d: '詐欺、制裁の対象、反社、裏の顔を持つ相手に出会う割合。', o: [[0.4, '少ない'], [1, '標準'], [2.2, '多い']] },
    { k: 'evf', n: '現場と輸送のトラブル', d: '納期の遅れ、輸送の事故、建設現場の事案の起きやすさ。', o: [[0.5, '少ない'], [1, '標準'], [1.7, '多い']] },
    { k: 'pass', n: '昇進の合格点', d: '年度末の昇進の審査で求められる点(100点満点)。', o: [[60, 'やさしい'], [74, '標準'], [86, '厳しい']] }
  ];
  D.CS_TG = [
    { k: 'openC', n: '商材をすべて解禁', d: '役職にかかわらず、金属・機械・エネルギーも扱える。' },
    { k: 'openS', n: '事業をすべて解禁', d: '役職にかかわらず、全業種・全規模の事業を企画できる。同時に3件以上進められる。' },
    { k: 'noOver', n: '解任・破綻なし', d: '評価が低くても、資金が尽きても、ゲームオーバーにならない。' }
  ];
  E.cs = function (k) { const c = E.G && E.G.cs; return c && c[k] != null ? c[k] : E.CS_DEF[k]; };
  E.csClean = function (x) {
    const out = Object.assign({}, E.CS_DEF); x = x || {};
    D.CS_SEL.forEach(s => { const v = +x[s.k]; if (s.o.some(o => o[0] === v)) out[s.k] = v; });
    D.CS_TG.forEach(t => { out[t.k] = !!x[t.k]; });
    return out;
  };
  E.promoPass = () => E.cs('pass');
  const _catOpen = E.catOpen;
  E.catOpen = cat => !!E.cs('openC') || _catOpen(cat);
  const _gameOver = E.gameOver;
  E.gameOver = function (reason) { if (E.cs('noOver')) return; _gameOver(reason); };

  /* ====================================================================
     データの編集(商材と事業の型)。変えた内容はセーブデータに入れ、読み込むたびに当て直す
     ==================================================================== */
  const BASE = { comm: {}, sells: {}, buys: {}, lists: {}, pjt: {} };
  D.COMMS.forEach(c => { BASE.comm[c.id] = Object.assign({}, c); });
  D.COUNTRIES.forEach(k => { BASE.sells[k.id] = k.sells.slice(); BASE.buys[k.id] = k.buys.slice(); });
  ['DUAL', 'ESG_L', 'ESG_I'].forEach(L => { BASE.lists[L] = D[L].slice(); });
  D.PJT.forEach(t => { BASE.pjt[t.id] = Object.assign({}, t); });
  E.baseComm = id => BASE.comm[id] || null;
  E.basePjt = id => BASE.pjt[id] || null;

  E.resetData = function () {
    for (let i = D.COMMS.length - 1; i >= 0; i--) {
      const c = D.COMMS[i];
      if (!BASE.comm[c.id]) { D.COMMS.splice(i, 1); delete D.COMM[c.id]; } else { delete c.edited; Object.assign(c, BASE.comm[c.id]); }
    }
    D.COUNTRIES.forEach(k => { k.sells = BASE.sells[k.id].slice(); k.buys = BASE.buys[k.id].slice(); });
    Object.keys(BASE.lists).forEach(L => { D[L].length = 0; BASE.lists[L].forEach(x => D[L].push(x)); });
    for (let i = D.PJT.length - 1; i >= 0; i--) {
      const t = D.PJT[i];
      if (!BASE.pjt[t.id]) { D.PJT.splice(i, 1); delete D.PJTM[t.id]; } else { delete t.edited; Object.assign(t, BASE.pjt[t.id]); }
    }
  };
  E.applyMods = function () {
    E.resetData();
    const G = E.G, m = G && G.mod; if (!m) return;
    Object.keys(m.comm).forEach(id => { const c = D.COMM[id], x = m.comm[id]; if (c) { c.n = x.n; c.price = x.price; c.vol = x.vol; c.edited = true; } });
    m.commNew.forEach(function (x) {
      const t = BASE.comm[x.tpl]; if (!t) return;
      const c = Object.assign({}, t, { id: x.id, n: x.n, unit: x.unit, price: x.price, vol: x.vol, lot: x.lot, custom: true, tpl: x.tpl });
      D.COMMS.push(c); D.COMM[c.id] = c;
      D.COUNTRIES.forEach(k => { if (BASE.sells[k.id].includes(x.tpl)) k.sells.push(c.id); if (BASE.buys[k.id].includes(x.tpl)) k.buys.push(c.id); });
      Object.keys(BASE.lists).forEach(L => { if (BASE.lists[L].includes(x.tpl)) D[L].push(c.id); });
      if (!G.px[c.id]) G.px[c.id] = { p: c.price, b: c.price, h: [c.price, c.price, c.price, c.price, c.price, c.price, c.price, c.price] };
    });
    const PF = ['n', 'cost', 'build', 'y', 'mg', 'rank'];
    Object.keys(m.pjt).forEach(id => { const t = D.PJTM[id], x = m.pjt[id]; if (t) { PF.forEach(f => { if (x[f] != null) t[f] = x[f]; }); t.edited = true; } });
    m.pjtNew.forEach(function (x) {
      const b = BASE.pjt[x.tpl]; if (!b) return;
      const t = Object.assign({}, b, { id: x.id, custom: true, tpl: x.tpl });
      PF.forEach(f => { if (x[f] != null) t[f] = x[f]; });
      D.PJT.push(t); D.PJTM[t.id] = t;
    });
  };
  E.ensure7 = function () {
    const G = E.G; if (!G) return;
    G.cs = E.csClean(G.cs);
    if (!G.mod) G.mod = { comm: {}, commNew: [], pjt: {}, pjtNew: [] };
  };
  const _loadSave = E.loadSave;
  E.loadSave = function () { const ok = _loadSave(); if (ok) { E.ensure7(); E.applyMods(); } return ok; };

  /* ====================================================================
     カスタムスタート
     ==================================================================== */
  D.CST_YOU = [['ふつう', 0], ['高い', 14], ['達人', 30]];
  D.CST_STAFF = [['新人', 36], ['ふつう', 50], ['腕利き', 64], ['精鋭', 78]];
  E.customDef = function (r) {
    r = int(r, 1, 5, 1);
    return { rank: r, cash: D.START_CASH[r], target: D.RANKS[r].target, rep: 40 + (r - 1) * 7, youLv: 0, staffN: D.START_STAFF[r] - 1, staffLv: 1, partners: 6 + (r - 1) * 6, year: D.START_YEAR, cs: Object.assign({}, E.CS_DEF) };
  };
  const _newGame = E.newGame;
  E.newGame = function (o) {
    o = o || {};
    E.resetData(); // 前のゲームで編集した商材や事業の型を持ち越さない
    const c = o.custom;
    if (!c) { const g = _newGame(o); E.ensure7(); return g; }
    const r = int(c.rank, 1, 5, 1);
    const G = _newGame({ company: o.company, player: o.player, seed: o.seed, rank: r, budget: 'm' });
    G.cs = E.csClean(c.cs); E.ensure7();
    G.custom = true; G.bud = 'c';
    // 年
    G.y0 = int(c.year, 1900, 2300, D.START_YEAR);
    const dy = G.y0 - D.START_YEAR;
    // お金と評判
    G.cash = int(c.cash, 0, 1e9, D.START_CASH[r]);
    G.target = Math.max(100, Math.round(num(c.target, 100, 5e7, D.RANKS[r].target) / 100) * 100);
    G.rep = int(c.rep, 0, 100, 40);
    G.bm = E.clamp(G.cash / D.START_CASH[r], 0.2, 30);   // 昇進のときに増える資金の倍率
    G.tm = E.clamp(G.target / D.RANKS[r].target, 0.2, 30); // 目標と、昇進で求められる利益の倍率
    G.cum = r > 1 ? D.RANKS[r].need * G.tm : 0;
    // 自分と部下
    const you = G.staff.find(s => s.you), add = (D.CST_YOU[int(c.youLv, 0, 2, 0)] || D.CST_YOU[0])[1];
    D.STATS.forEach(k => { you.st[k] = E.clamp(you.st[k] + add, 15, 97); });
    const n = int(c.staffN, 0, 19, D.START_STAFF[r] - 1), base = (D.CST_STAFF[int(c.staffLv, 0, 3, 1)] || D.CST_STAFF[1])[1];
    G.staff = [you];
    for (let i = 0; i < n; i++) G.staff.push(E.genStaff({ base: base + E.ri(-5, 6), spread: 7, age: E.ri(24, 48) }));
    G.staff.forEach(s => { s.sal = E.salary(s); });
    // 引き継ぐ取引先
    const np = int(c.partners, 0, 60, G.partners.length);
    let guard = 0;
    while (G.partners.length < np && guard++ < 120) E.handoverPair(r);
    if (G.partners.length > np) G.partners = G.partners.slice(0, np);
    if (dy) G.partners.forEach(p => { p.founded += dy; });
    Object.keys(G.know).forEach(k => { if (E.catOpen(k)) G.know[k] = Math.max(G.know[k], (r - 1) * 2); });
    G.wlog = []; G.news = [];
    E.wl(G.company + ' ' + D.RANKS[r].unit + 'の' + D.RANKS[r].n + 'に着任した。' + (G.partners.length ? '取引先' + G.partners.length + '社' : '取引先はまだない') + '。部下は' + (G.staff.length - 1) + '人', 'info');
    E.addNews(G.company + '、' + E.fyLabel(0) + 'の新体制が始動', 'info');
    return G;
  };

  /* ====================================================================
     編集: 会社、設定、部下、取引先
     ==================================================================== */
  const touch = () => { const G = E.G; G.edited = (G.edited || 0) + 1; };
  E.edCompany = function (o) {
    const G = E.G, you = G.staff.find(s => s.you); o = o || {};
    if (o.company != null) G.company = str(o.company, 12, G.company);
    if (o.player != null) { G.player = str(o.player, 10, G.player); if (you) you.name = G.player; }
    if (o.rank != null) {
      const r = int(o.rank, 1, 5, G.rank);
      if (r !== G.rank) { // 役職を変えたら、借入の枠と昇進の起点も合わせる
        const up = r > G.rank; G.rank = r; G.line = D.RANKS[r].line;
        if (up) G.cum = Math.max(G.cum, D.RANKS[r].need * (G.tm || 1));
      }
    }
    if (o.cash != null) G.cash = int(o.cash, -1e9, 1e9, G.cash);
    if (o.line != null) G.line = int(o.line, 0, 1e9, G.line);
    if (o.rep != null) G.rep = num(o.rep, 0, 100, G.rep);
    if (o.target != null) G.target = Math.max(100, Math.round(num(o.target, 100, 5e7, G.target) / 100) * 100);
    if (o.comp != null) G.comp = num(o.comp, 0, 100, G.comp);
    touch(); return { ok: true };
  };
  E.edSet = function (k, v) {
    const G = E.G, x = Object.assign({}, G.cs); x[k] = v; G.cs = E.csClean(x);
    touch(); return { ok: true };
  };
  E.edStaff = function (id, o) {
    const G = E.G, s = E.S(id); if (!s) return fail('その社員はもういません');
    o = o || {};
    if (o.name != null) { s.name = str(o.name, 12, s.name); if (s.you) G.player = s.name; }
    if (o.age != null) s.age = int(o.age, 18, 75, s.age);
    if (o.morale != null) s.morale = int(o.morale, 0, 100, s.morale);
    D.STATS.forEach(k => { if (o[k] != null) s.st[k] = int(o[k], 1, 99, s.st[k]); });
    s.sal = E.salary(s);
    touch(); return { ok: true };
  };
  E.edStaffAdd = function (o) {
    const G = E.G; o = o || {};
    if (G.staff.length >= 30) return fail('社員は30人までです');
    const s = E.genStaff({ base: int(o.base, 15, 95, 50), spread: 5, age: int(o.age, 18, 70, E.ri(24, 44)) });
    const nm = str(o.name, 12, '');
    if (nm) s.name = nm;
    s.sal = E.salary(s); G.staff.push(s);
    touch(); return { ok: true, s };
  };
  E.edStaffDel = function (id) {
    const G = E.G, s = E.S(id), you = G.staff.find(k => k.you);
    if (!s) return fail('その社員はもういません');
    if (s.you) return fail('あなた自身は外せません');
    // 抱えていた仕事は、あなたが引き取る
    G.deals.forEach(d => { if (d.staffId === id) d.staffId = you.id; });
    (G.cts || []).forEach(c => { if (c.staffId === id) c.staffId = you.id; });
    (G.pjs || []).forEach(p => { if (p.pmId === id) p.pmId = you.id; });
    G.tasks = G.tasks.filter(t => t.staffId !== id);
    G.props = G.props.filter(p => p.staffId !== id);
    G.staff = G.staff.filter(k => k.id !== id);
    touch(); return { ok: true };
  };
  E.edPartner = function (id, o) {
    const G = E.G, p = E.P(id); if (!p) return fail('その取引先はもうありません');
    o = o || {};
    if (o.name != null) p.name = str(o.name, 24, p.name);
    if (o.rel != null) p.rel = int(o.rel, 0, 100, p.rel);
    if (o.limit != null) p.limit = Math.round(num(o.limit, 0, 5e7, p.limit) / 100) * 100;
    ['health', 'integ', 'quality', 'reliab'].forEach(k => { if (o[k] != null) p.h[k] = int(o[k], 1, 99, p.h[k]); });
    touch(); return { ok: true };
  };
  // 裏の事情をすべて消して、まっとうな会社にする
  E.edPartnerClean = function (id) {
    const G = E.G, p = E.P(id); if (!p) return fail('その取引先はもうありません');
    p.h.fraud = false; p.h.fake = false; p.h.sanc = false; p.h.anti = false; p.h.dark = null; p.h.stage = 0;
    p.h.health = Math.max(p.h.health, 60); p.h.integ = Math.max(p.h.integ, 70); p.h.trend = Math.max(p.h.trend, 0);
    G.bombs = G.bombs.filter(b => b.pid !== id);
    touch(); return { ok: true };
  };
  E.edCountries = function (cid, role) { return D.COUNTRIES.filter(k => E.listOf(k.id, role).includes(cid)); };
  E.edPartnerAdd = function (o) {
    const G = E.G; o = o || {};
    const role = o.role === 'C' ? 'C' : 'S', c = D.COMM[o.cid], k = D.CTRY[o.country];
    if (!c) return fail('商材を選んでください');
    if (!k) return fail('国を選んでください');
    if (!E.listOf(k.id, role).includes(c.id)) return fail(k.n + 'には、' + c.n + 'の' + (role === 'S' ? '売り手' : '買い手') + 'がいません');
    if (G.partners.length >= 400) return fail('取引先が多すぎます');
    const p = E.genPartner({ role, cid: c.id, country: k.id, scale: int(o.scale, 1, 5, 2), clean: true, rel: 30, src: '編集で追加' });
    if (!p) return fail('この組み合わせでは作れませんでした');
    const nm = str(o.name, 24, '');
    if (nm) p.name = nm;
    if (o.ready) E.handoverSet(p, '編集で追加');
    touch(); return { ok: true, p };
  };

  /* ====================================================================
     編集: 商材
     ==================================================================== */
  const rescale = function (id, r) { const s = E.G.px[id]; if (s && r > 0 && r !== 1) { s.b *= r; s.p *= r; s.h = s.h.map(v => v * r); } };
  // セーブデータのどこかで使われているか(編集の記録と市況は除く)
  E.inUse = function (id) { const G = E.G; return JSON.stringify(Object.assign({}, G, { mod: null, px: null })).indexOf('"' + id + '"') >= 0; };
  E.edComm = function (id, o) {
    const G = E.G, c = D.COMM[id]; if (!c) return fail('その商材はありません');
    o = o || {};
    const n = o.n != null ? str(o.n, 10, c.n) : c.n, price = o.price != null ? num(o.price, 1, 1e7, c.price) : c.price, vol = o.vol != null ? num(o.vol, 0.2, 12, c.vol) : c.vol;
    if (D.COMMS.some(x => x.id !== id && x.n === n)) return fail('同じ名前の商材があります');
    const old = c.price;
    if (c.custom) { const x = G.mod.commNew.find(k => k.id === id); x.n = n; x.price = price; x.vol = vol; }
    else G.mod.comm[id] = { n, price, vol };
    rescale(id, price / old);
    E.applyMods(); touch(); return { ok: true };
  };
  E.edCommAdd = function (o) {
    const G = E.G; o = o || {};
    const t = BASE.comm[o.tpl]; if (!t) return fail('ひな形にする商材を選んでください');
    if (G.mod.commNew.length >= 30) return fail('自作の商材は30種類までです');
    const n = str(o.n, 10, ''); if (!n) return fail('名前を入れてください');
    if (D.COMMS.some(x => x.n === n)) return fail('同じ名前の商材があります');
    const price = num(o.price, 1, 1e7, t.price);
    const x = { id: 'uc' + (G.nid++), tpl: t.id, n, unit: str(o.unit, 4, t.unit), price, vol: num(o.vol, 0.2, 12, t.vol), lot: E.niceQty(Math.max(1, t.lot * t.price / price)) };
    G.mod.commNew.push(x); E.applyMods();
    let made = 0;
    if (o.withPartners) { // すぐ商いを始められるよう、仕入先と販売先を1社ずつ用意する
      ['S', 'C'].forEach(function (role) { const p = E.handoverSet(E.genPartner({ role, cid: x.id, clean: true, scale: E.ri(1, 3), bias: { health: 10, integ: 10 }, rel: E.ri(30, 44) }), '編集で追加'); if (p) made++; });
    }
    touch(); return { ok: true, id: x.id, made };
  };
  // 自作の商材は消す。もとからある商材は、編集した内容を元に戻す
  E.edCommDel = function (id) {
    const G = E.G, c = D.COMM[id]; if (!c) return fail('その商材はありません');
    if (!c.custom) {
      if (!G.mod.comm[id]) return fail('この商材は編集されていません');
      const b = BASE.comm[id]; rescale(id, b.price / c.price);
      delete G.mod.comm[id]; E.applyMods(); touch(); return { ok: true, reverted: true };
    }
    if (E.inUse(id)) return fail('この商材を扱う取引先や案件が残っているので、消せません');
    G.mod.commNew = G.mod.commNew.filter(x => x.id !== id); delete G.px[id];
    E.applyMods(); touch(); return { ok: true };
  };

  /* ====================================================================
     編集: 事業の型
     ==================================================================== */
  const pjtFields = function (t, o) {
    const x = {};
    x.n = o.n != null ? str(o.n, 16, t.n) : t.n;
    x.cost = Math.round((o.cost != null ? num(o.cost, 1000, 5e7, t.cost) : t.cost) / 100) * 100;
    x.build = o.build != null ? int(o.build, 6, 300, t.build) : t.build;
    x.rank = o.rank != null ? int(o.rank, 1, 5, t.rank) : t.rank;
    if (t.y != null) x.y = o.y != null ? num(o.y, 0.005, 0.5, t.y) : t.y;
    if (t.mg != null) x.mg = o.mg != null ? num(o.mg, 0.01, 1, t.mg) : t.mg;
    return x;
  };
  E.edPjt = function (id, o) {
    const G = E.G, t = D.PJTM[id]; if (!t) return fail('その事業の型はありません');
    const x = pjtFields(t, o || {});
    if (D.PJT.some(k => k.id !== id && k.n === x.n)) return fail('同じ名前の事業の型があります');
    if (t.custom) Object.assign(G.mod.pjtNew.find(k => k.id === id), x); else G.mod.pjt[id] = x;
    E.applyMods(); touch(); return { ok: true };
  };
  E.edPjtAdd = function (o) {
    const G = E.G; o = o || {};
    const b = BASE.pjt[o.tpl]; if (!b) return fail('ひな形にする事業の型を選んでください');
    if (G.mod.pjtNew.length >= 30) return fail('自作の事業の型は30種類までです');
    if (!str(o.n, 16, '')) return fail('名前を入れてください');
    const x = pjtFields(b, o);
    if (D.PJT.some(k => k.n === x.n)) return fail('同じ名前の事業の型があります');
    x.id = 'up' + (G.nid++); x.tpl = b.id;
    G.mod.pjtNew.push(x); E.applyMods(); touch(); return { ok: true, id: x.id };
  };
  E.edPjtDel = function (id) {
    const G = E.G, t = D.PJTM[id]; if (!t) return fail('その事業の型はありません');
    if (!t.custom) {
      if (!G.mod.pjt[id]) return fail('この事業の型は編集されていません');
      delete G.mod.pjt[id]; E.applyMods(); touch(); return { ok: true, reverted: true };
    }
    if ((G.pjs || []).some(p => p.tid === id)) return fail('この型でつくった事業が記録に残っているので、消せません');
    G.mod.pjtNew = G.mod.pjtNew.filter(x => x.id !== id);
    E.applyMods(); touch(); return { ok: true };
  };
  // もとからある商材と事業の型を、すべて初期の数字に戻す(自作のものは残す)
  E.edDataReset = function () {
    const G = E.G;
    Object.keys(G.mod.comm).forEach(id => { const c = D.COMM[id], b = BASE.comm[id]; if (c && b) rescale(id, b.price / c.price); });
    G.mod.comm = {}; G.mod.pjt = {};
    E.applyMods(); touch(); return { ok: true };
  };
})(typeof window !== 'undefined' ? window : globalThis);
