/* 商事ゲーム エンジン(5) 着任時の役職と予算、成果による昇進、事業(建設・物流・電力・船舶・まちづくり・原子力)の企画から着工まで */
(function (root) {
  'use strict';
  const D = root.DATA, E = root.E;

  /* ====================================================================
     着任の条件: 役職と予算の規模
     ==================================================================== */
  D.BUDGETS = [
    { k: 's', n: '絞った予算', m: 0.5, t: 0.7, d: '手元の資金は半分。求められる利益も控えめ。' },
    { k: 'm', n: '標準の予算', m: 1,   t: 1,   d: '資金も利益目標も、その役職の標準。' },
    { k: 'l', n: '大きな予算', m: 3,   t: 1.8, d: '資金は3倍。そのぶん高い利益目標を負う。' },
    { k: 'x', n: '特大の予算', m: 10,  t: 4,   d: '資金は10倍。全社が成果を見ている。' }
  ];
  D.START_CASH = [0, 30000, 150000, 1000000, 4000000, 10000000];
  D.START_STAFF = [0, 3, 6, 9, 13, 16];
  E.budgetDef = k => D.BUDGETS.find(b => b.k === k) || D.BUDGETS[1];

  E.ensure5 = function () {
    const G = E.G; if (!G) return;
    if (!G.pjs) G.pjs = [];
    if (!G.pjb) G.pjb = [];
    if (!G.pjm) G.pjm = { re: 1, pw: 1, sh: 1, cn: 1, cn0: 1 };
    if (!G.ach) G.ach = { ct: 0, acc: [] };
    if (G.bm == null) { G.bm = 1; G.tm = 1; G.bud = 'm'; G.rank0 = 1; }
  };
  // 前任者から引き継いだ取引先として整える(調査済み・格付と与信枠つき)
  E.handoverSet = function (p, src) {
    if (!p) return null;
    p.src = src || '前任者からの引継ぎ'; p.isNew = false; p.status = 'active'; p.pol = 'ok';
    E.doInv(p, 'agency', null); E.doInv(p, 'comp', null); p.inv.agency.w = -22; p.inv.comp.w = -22; p.unread = false;
    p.rating = p.inv.agency.grade || 'B'; p.limit = Math.max(2000, Math.round(E.reasonableLimit(p) / 500) * 500); p.limW = -22; p.st.deals = E.ri(3, 9);
    return p;
  };
  // 同じ商材の仕入先と販売先を1組、引継ぎ先として足す
  E.handoverPair = function (r) {
    const cs = D.COMMS.filter(c => E.catOpen(c.cat)), c = E.pick(cs), sc = () => E.ri(Math.max(1, r - 1), Math.min(5, r + 1));
    E.handoverSet(E.genPartner({ role: 'S', cid: c.id, clean: true, scale: sc(), bias: { health: 10, integ: 10 }, rel: E.ri(38, 52) }));
    E.handoverSet(E.genPartner({ role: 'C', cid: c.id, clean: true, scale: sc(), bias: { health: 10, integ: 10 }, rel: E.ri(38, 52) }));
  };
  const _newGame = E.newGame;
  E.newGame = function (o) {
    o = o || {};
    const G = _newGame(o), r = E.clamp(Math.round(o.rank || 1), 1, 5), b = E.budgetDef(o.budget);
    E.ensure5();
    G.bm = b.m; G.tm = b.t; G.bud = b.k; G.rank0 = r;
    G.cash = Math.round(D.START_CASH[r] * b.m); G.target = Math.round(D.RANKS[r].target * b.t / 100) * 100;
    if (r > 1) {
      G.rank = r; G.line = D.RANKS[r].line; G.cum = D.RANKS[r].need * b.t; G.rep = 40 + (r - 1) * 7;
      const you = G.staff.find(s => s.you);
      Object.keys(you.st).forEach(k => { you.st[k] = Math.min(92, you.st[k] + (r - 1) * 6); });
      you.age = 38 + (r - 1) * 5;
      while (G.staff.length < D.START_STAFF[r]) G.staff.push(E.genStaff({ base: 44 + r * 3 + E.ri(-6, 8), spread: 9, age: E.ri(26, 46) }));
      G.staff.forEach(s => { s.sal = E.salary(s); });
      // 役職に見合う引継ぎ先を足す
      for (let i = 0; i < (r - 1) * 3; i++) E.handoverPair(r);
      Object.keys(G.know).forEach(k => { if (E.catOpen(k)) G.know[k] = (r - 1) * 2; });
      G.wlog = [];
      E.wl(G.company + ' ' + D.RANKS[r].unit + 'の' + D.RANKS[r].n + 'に着任した。取引先' + G.partners.length + '社と部下' + (G.staff.length - 1) + '人を引き継いでいる', 'info');
    }
    return G;
  };
  const _loadSave = E.loadSave;
  E.loadSave = function () { const ok = _loadSave(); if (ok) E.ensure5(); return ok; };

  /* ====================================================================
     昇進: 利益だけでなく、いくつもの成果を合わせて審査される
     ==================================================================== */
  E.ACH = [
    { k: 'profit', n: '利益',       w: 26, d: '累計の純利益' },
    { k: 'grade',  n: '年度の評価', w: 10, d: '直近3年の決算の評価' },
    { k: 'rep',    n: '評判',       w: 10, d: '社内外での評判' },
    { k: 'lines',  n: '事業の幅',   w: 12, d: '実績のある商材の分野、事業の業種、入札・長期契約・出資・海外拠点' },
    { k: 'big',    n: '大型案件',   w: 12, d: '履行した入札、満了した長期契約、完成させた事業、操業中の出資先' },
    { k: 'net',    n: '取引網',     w: 10, d: '取引の実績がある会社と、その国・地域の数' },
    { k: 'people', n: '人材',       w: 10, d: '部下の人数と、力を付けた部下の数' },
    { k: 'clean',  n: '規律と安全', w: 10, d: 'コンプライアンスの清さと、現場の無事故' }
  ];
  const NEED = { rep: [0, 0, 55, 68, 80, 90], lines: [0, 0, 4, 7, 10, 13], big: [0, 0, 2, 6, 14, 26], nP: [0, 0, 12, 26, 45, 70], nC: [0, 0, 4, 10, 18, 26], staff: [0, 0, 3, 6, 10, 14], strong: [0, 0, 1, 3, 6, 10] };
  E.PROMO_PASS = 74;
  E.achRaw = function () {
    const G = E.G, cats = {}, secs = {}, ctry = {};
    let tw = 0;
    G.deals.forEach(d => { if (d.phase === 'done') { cats[D.COMM[d.cid].cat] = 1; if (d.tender && !d.tags.perf) tw++; } });
    let pjDone = 0;
    (G.pjs || []).forEach(p => { if (['op', 'sell', 'sold', 'done'].includes(p.phase)) { secs[p.sec] = 1; pjDone++; } });
    const invOp = G.invs.filter(v => v.phase === 'op' || v.phase === 'sold').length, nOff = Object.keys(G.offices || {}).length, ct = (G.ach && G.ach.ct) || 0;
    let nP = 0;
    G.partners.forEach(p => { if (p.st.deals >= 1 && p.status !== 'vanished') { nP++; ctry[p.country] = 1; } });
    const sub = G.staff.filter(s => !s.you), strong = sub.filter(s => Math.max(s.st.sales, s.st.credit, s.st.ops, s.st.lang, s.st.pm) >= 68).length;
    const acc = ((G.ach && G.ach.acc) || []).filter(w => G.week - w < 96).length;
    return {
      cats: Object.keys(cats).length, secs: Object.keys(secs).length, tw, ct, pjDone, invOp, nOff, nP, nC: Object.keys(ctry).length, staff: sub.length, strong, acc,
      lines: Object.keys(cats).length + Object.keys(secs).length + (tw ? 1 : 0) + (ct ? 1 : 0) + (invOp ? 1 : 0) + (nOff ? 1 : 0),
      big: tw + ct + pjDone + invOp
    };
  };
  // 次の役職に向けた審査の点数(100点満点)。それぞれの成果は、求められる水準に達すると満点
  E.promoScore = function () {
    const G = E.G, r = G.rank + 1, next = D.RANKS[r];
    if (!next) return null;
    // 利益の物差しは予算の規模に合わせる。大きな予算ほど、求められる利益も大きい
    const tm = G.tm || 1, a = E.achRaw(), prev = D.RANKS[G.rank].need * tm, need = next.need * tm, c1 = x => E.clamp(x, 0, 1);
    const eh = G.evalHist.slice(-3), gp = { S: 1, A: 0.85, B: 0.6, C: 0.25, D: 0 };
    const ratio = {
      profit: c1((G.cum - prev) / Math.max(1, need - prev)),
      grade: eh.length ? eh.reduce((s, g) => s + gp[g], 0) / eh.length : 0,
      rep: c1((G.rep - 30) / (NEED.rep[r] - 30)),
      lines: c1(a.lines / NEED.lines[r]),
      big: c1(a.big / NEED.big[r]),
      net: c1(a.nP / NEED.nP[r]) * 0.6 + c1(a.nC / NEED.nC[r]) * 0.4,
      people: c1(a.staff / NEED.staff[r]) * 0.5 + c1(a.strong / NEED.strong[r]) * 0.5,
      clean: c1(1 - G.comp / 50 - a.acc * 0.25)
    };
    const now = {
      profit: E.yen(G.cum) + ' / ' + E.yen(need), grade: eh.length ? eh.join('・') : 'まだ決算がない', rep: Math.round(G.rep) + ' / ' + NEED.rep[r],
      lines: a.lines + ' / ' + NEED.lines[r], big: a.big + '件 / ' + NEED.big[r] + '件', net: a.nP + '社・' + a.nC + 'か国 / ' + NEED.nP[r] + '社・' + NEED.nC[r] + 'か国',
      people: '部下' + a.staff + '人・力のある部下' + a.strong + '人 / ' + NEED.staff[r] + '人・' + NEED.strong[r] + '人', clean: 'リスク' + Math.round(G.comp) + (a.acc ? '・重大事故' + a.acc + '件' : '・重大事故なし')
    };
    let total = 0;
    const items = E.ACH.map(x => { const pt = x.w * ratio[x.k]; total += pt; return { k: x.k, n: x.n, w: x.w, d: x.d, r: ratio[x.k], pt, now: now[x.k] }; });
    return { rank: r, total, items, pass: E.promoPass ? E.promoPass() : E.PROMO_PASS, profitOK: ratio.profit >= 0.6, profitMin: prev + (need - prev) * 0.6, raw: a };
  };
  E.promoOK = function (grade) { const s = E.promoScore(); return !!s && s.total >= s.pass && s.profitOK && 'SAB'.indexOf(grade) >= 0; };

  /* ====================================================================
     事業: 業種と事業の型
     ==================================================================== */
  D.SECT = {
    bldg:  { n: '建設・不動産', ic: 's_bldg',  rank: 1, d: 'オフィスビルやマンションを建て、貸すか売る。' },
    logi:  { n: '倉庫・物流',   ic: 's_logi',  rank: 1, d: '物流センターや冷凍倉庫を建て、荷主に貸す。' },
    power: { n: '電力',         ic: 's_power', rank: 2, d: '発電所を建てて電力会社に売電する。発電所の建設を請け負う。' },
    ship:  { n: '船舶・海運',   ic: 's_ship',  rank: 2, d: '造船所に船を発注し、海運会社に貸し出す。' },
    town:  { n: 'まちづくり',   ic: 's_town',  rank: 3, d: '地権者をまとめ、行政と協議し、街区をまるごと造り変える。' },
    nuke:  { n: '原子力',       ic: 's_nuke',  rank: 3, d: '電力会社から、原子力発電所の工事や燃料調達の取りまとめを請け負う。' }
  };
  D.SECT_ORDER = ['bldg', 'logi', 'power', 'ship', 'town', 'nuke'];
  D.PJ_SCALE = [{ n: '小', m: 1, t: 1 }, { n: '中', m: 2.5, t: 1.15 }, { n: '大', m: 6, t: 1.35 }, { n: '特大', m: 15, t: 1.6 }];
  const MS_B = ['杭と基礎', '躯体', '上棟', '内装と設備', '竣工検査'], MS_P = ['造成と基礎', '機器の据付', '系統への連系', '試運転', '使用前検査'], MS_S = ['起工', '船体ブロック', '進水', '艤装', '海上公試'], MS_N = ['設計の認可', '機器の製作', '据付', '使用前検査', '引渡し'];
  const ST_L = ['study', 'land', 'permit', 'design', 'offtake', 'tender', 'finance', 'go'], ST_P = ['study', 'land', 'permit', 'offtake', 'tender', 'finance', 'go'], ST_S = ['study', 'offtake', 'tender', 'finance', 'go'], ST_T = ['study', 'consent', 'permit', 'design', 'offtake', 'tender', 'finance', 'go'], ST_E = ['study', 'bid', 'permit', 'tender', 'go'];
  // cost: 規模「小」の総事業費(万円)。y: 標準的な稼働での年利回り、mg: 売却・請負の利ざや、vol: 収入のぶれ
  D.PJT = [
    { id: 'office', sec: 'bldg',  n: 'オフィスビル',       model: 'lease',   cost: 60000,   build: 40, y: 0.064, cap: 0.055, vol: 0.05, rank: 1, land: 0.25, steps: ST_L, ms: MS_B, idx: 're', off: 'テナント', where: 'city' },
    { id: 'condo',  sec: 'bldg',  n: '分譲マンション',     model: 'sale',    cost: 50000,   build: 36, mg: 0.14, rank: 1, land: 0.28, steps: ['study', 'land', 'permit', 'design', 'tender', 'finance', 'go'], ms: MS_B, idx: 're', where: 'city' },
    { id: 'mall',   sec: 'bldg',  n: '商業施設',           model: 'lease',   cost: 90000,   build: 44, y: 0.072, cap: 0.06, vol: 0.09, rank: 2, land: 0.25, steps: ST_L, ms: MS_B, idx: 're', off: '核テナント', where: 'city' },
    { id: 'dc',     sec: 'logi',  n: '物流センター',       model: 'lease',   cost: 40000,   build: 28, y: 0.066, cap: 0.057, vol: 0.04, rank: 1, land: 0.2, steps: ST_L, ms: MS_B, idx: 're', off: '荷主', where: 'city' },
    { id: 'cold',   sec: 'logi',  n: '冷凍冷蔵倉庫',       model: 'lease',   cost: 55000,   build: 32, y: 0.074, cap: 0.062, vol: 0.05, rank: 1, land: 0.18, steps: ST_L, ms: MS_B, idx: 're', off: '荷主', where: 'city' },
    { id: 'port',   sec: 'logi',  n: '港湾ターミナル倉庫', model: 'lease',   cost: 70000,   build: 36, y: 0.085, cap: 0.07, vol: 0.07, rank: 2, land: 0.12, steps: ST_P, ms: MS_B, idx: 're', off: '船会社と荷主', where: 'port' },
    { id: 'solar',  sec: 'power', n: '太陽光発電所',       model: 'ppa',     cost: 80000,   build: 26, y: 0.078, cap: 0.068, vol: 0.07, rank: 2, land: 0.08, steps: ST_P, ms: MS_P, idx: 'pw', off: '電力会社', where: 'gen' },
    { id: 'wind',   sec: 'power', n: '陸上風力発電所',     model: 'ppa',     cost: 150000,  build: 38, y: 0.09, cap: 0.075, vol: 0.15, rank: 2, land: 0.06, steps: ST_P, ms: MS_P, idx: 'pw', off: '電力会社', where: 'gen' },
    { id: 'geo',    sec: 'power', n: '地熱発電所',         model: 'ppa',     cost: 200000,  build: 50, y: 0.095, cap: 0.08, vol: 0.04, rank: 2, land: 0.05, steps: ST_P, ms: MS_P, idx: 'pw', off: '電力会社', where: ['JP', 'ID', 'PH', 'KE', 'NZ', 'IS', 'TR', 'MX', 'US', 'IT', 'CL', 'ET'] },
    { id: 'gas',    sec: 'power', n: 'ガス火力発電所',     model: 'ppa',     cost: 600000,  build: 60, y: 0.095, cap: 0.08, vol: 0.05, rank: 3, land: 0.04, steps: ST_P, ms: MS_P, idx: 'pw', off: '電力会社', fuel: 'lng', where: 'gen' },
    { id: 'pepc',   sec: 'power', n: '火力発電所の建設請負', model: 'epc',   cost: 1000000, build: 64, mg: 0.08, rank: 3, land: 0, steps: ST_E, ms: MS_P, off: '電力会社', where: 'emg' },
    { id: 'bulk',   sec: 'ship',  n: 'ばら積み船',         model: 'charter', cost: 45000,   build: 34, y: 0.115, cap: 0.1, vol: 0.2, rank: 2, land: 0, steps: ST_S, ms: MS_S, idx: 'sh', off: '海運会社', where: ['JP', 'KR', 'CN', 'VN', 'PH'] },
    { id: 'cont',   sec: 'ship',  n: 'コンテナ船',         model: 'charter', cost: 120000,  build: 42, y: 0.115, cap: 0.1, vol: 0.17, rank: 2, land: 0, steps: ST_S, ms: MS_S, idx: 'sh', off: '海運会社', where: ['JP', 'KR', 'CN'] },
    { id: 'lngc',   sec: 'ship',  n: 'LNG運搬船',          model: 'charter', cost: 300000,  build: 54, y: 0.1, cap: 0.09, vol: 0.1, rank: 3, land: 0, steps: ST_S, ms: MS_S, idx: 'sh', off: '海運会社', where: ['JP', 'KR', 'CN'] },
    { id: 'smart',  sec: 'town',  n: '郊外のニュータウン開発', model: 'sale', cost: 800000,  build: 70, mg: 0.17, rank: 3, land: 0.22, steps: ST_T, ms: ['造成', '道路と上下水', '住宅街区', '商業・公共施設', '街びらき前の検査'], idx: 're', off: '住宅会社と投資家', where: 'city' },
    { id: 'redev',  sec: 'town',  n: '駅前の市街地再開発', model: 'sale',    cost: 1500000, build: 90, mg: 0.19, rank: 3, land: 0.3, steps: ST_T, ms: ['解体と仮移転', '基礎', '高層棟の躯体', '低層棟と広場', '竣工検査'], idx: 're', off: '投資家', where: 'big' },
    { id: 'nfuel',  sec: 'nuke',  n: '原子燃料の調達の取りまとめ', model: 'epc', cost: 250000, build: 40, mg: 0.07, rank: 3, land: 0, steps: ST_E, ms: ['ウラン精鉱の手当て', '転換と濃縮', '成形加工', '輸送容器の検査', '発電所への引渡し'], off: '電力会社', where: 'nuke' },
    { id: 'nsafe',  sec: 'nuke',  n: '原子力発電所の安全対策工事', model: 'epc', cost: 400000, build: 50, mg: 0.09, rank: 3, land: 0, steps: ST_E, ms: MS_N, off: '電力会社', where: 'nuke' },
    { id: 'decom',  sec: 'nuke',  n: '廃炉・解体工事の取りまとめ', model: 'epc', cost: 900000, build: 76, mg: 0.1, rank: 4, land: 0, steps: ST_E, ms: ['計画の認可', '系統の除染', '機器の解体', '建屋の解体', '跡地の確認'], off: '電力会社', where: 'nuke' }
  ];
  D.PJTM = {};
  D.PJT.forEach(t => { D.PJTM[t.id] = t; });
  const NUKE_C = ['JP', 'US', 'GB', 'FR', 'KR', 'CA', 'FI', 'CZ', 'AE', 'SE', 'ES', 'BE', 'CH', 'TW'];
  E.pjWhere = function (tid) {
    const t = D.PJTM[tid], w = t.where, ok = k => !D.RX[k.id] && !D.SX[k.id];
    let ks;
    if (Array.isArray(w)) ks = w.map(id => D.CTRY[id]).filter(Boolean);
    else if (w === 'nuke') ks = NUKE_C.map(id => D.CTRY[id]).filter(Boolean);
    else if (w === 'big') ks = D.COUNTRIES.filter(k => k.id === 'JP' || (k.size >= 5 && k.risk <= 3));
    else if (w === 'port') ks = D.COUNTRIES.filter(k => !k.ll && k.size >= 3 && k.risk <= 4);
    else if (w === 'gen') ks = D.COUNTRIES.filter(k => k.id === 'JP' || (k.size >= 3 && k.risk <= 4));
    else if (w === 'emg') ks = D.COUNTRIES.filter(k => k.size >= 3 && k.risk >= 2 && k.risk <= 4);
    else ks = D.COUNTRIES.filter(k => k.id === 'JP' || (k.size >= 4 && k.risk <= 3));
    return ks.filter(ok).sort((a, b) => (b.id === 'JP') - (a.id === 'JP') || b.size - a.size || a.cat - b.cat);
  };
  // ゲームの設定で「事業をすべて解禁」にすると、役職による業種・型・規模の制限がなくなる
  const openS = () => !!(E.cs && E.cs('openS'));
  E.sectOpen = k => openS() || D.SECT[k].rank <= E.G.rank;
  E.pjtOpen = t => openS() || t.rank <= E.G.rank;
  E.pjScaleMax = () => (openS() ? 3 : Math.min(3, E.G.rank - 1));
  E.pjMax = () => Math.max(openS() ? 3 : 0, [0, 1, 2, 3, 5, 8][E.G.rank]);
  E.pjActive = () => E.G.pjs.filter(p => p.phase === 'pre' || p.phase === 'build');
  E.PJ = id => E.G.pjs.find(p => p.id === id);
  const JP_CITY = ['東京', '大阪', '名古屋', '福岡', '札幌', '仙台', '広島', '横浜', '神戸', '京都', '千葉', 'さいたま', '新潟', '熊本', '静岡'];
  const SHIP_N = ['あさなぎ', 'しおかぜ', 'はやて', 'みおつくし', 'ときわ', 'あかつき', 'ゆうなぎ', 'せいらん', 'わかば', 'はるかぜ', 'ほうおう', 'たまも'];
  // 概算: 総事業費・工期・請負なら受注額の目安
  E.pjEst = function (tid, country, scale, spec) {
    const G = E.G, t = D.PJTM[tid], k = D.CTRY[country], sc = D.PJ_SCALE[scale];
    const c0 = Math.round(t.cost * sc.m * (spec === 'high' ? 1.12 : 1) * G.pjm.cn / 100) * 100;
    const pre = t.steps.length * 3;
    return { c0, weeks: Math.round(t.build * sc.t), pre, y: t.y ? t.y * (1 + (k.risk - 1) * 0.1) : null, mg: t.mg || null, price: t.model === 'epc' ? Math.round(c0 * (1 + t.mg)) : null };
  };
  E.pjPlanFee = c0 => Math.max(30, Math.round(c0 * 0.001));
  E.newProject = function (o) {
    const G = E.G, t = D.PJTM[o.tid], k = D.CTRY[o.country];
    if (!t || !k) return { ok: false };
    if (!E.sectOpen(t.sec) || !E.pjtOpen(t)) return { ok: false, msg: 'この事業は、まだあなたの役職では扱えません' };
    if (!E.pjWhere(t.id).some(x => x.id === k.id)) return { ok: false, msg: 'この国ではできません' };
    const scale = E.clamp(Math.round(o.scale || 0), 0, 3);
    if (scale > E.pjScaleMax()) return { ok: false, msg: 'この規模は、いまの役職では扱えません' };
    if (E.pjActive().length >= E.pjMax()) return { ok: false, msg: '同時に進められる事業は' + E.pjMax() + '件までです' };
    const spec = o.spec === 'high' ? 'high' : 'std', est = E.pjEst(t.id, k.id, scale, spec), fee = E.pjPlanFee(est.c0);
    if (G.cash + G.line < fee) return { ok: false, msg: '資金が足りません' };
    E.sga(fee);
    const city = k.id === 'JP' ? E.pick(JP_CITY) : k.city, you = G.staff.find(s => s.you);
    const name = t.sec === 'ship' ? t.n + '「' + E.pick(SHIP_N) + '」' : t.id === 'redev' ? city + '駅前の再開発' : t.sec === 'nuke' || t.id === 'pepc' ? k.n + 'の' + t.n : city + 'の' + t.n;
    const pj = {
      id: G.nid++, tid: t.id, sec: t.sec, model: t.model, name, country: k.id, city, scale, spec, c0: est.c0, w0: G.week,
      phase: 'pre', steps: t.steps.slice(), si: 0, run: null, done: {},
      h: {
        dem: E.clamp(1 + E.gauss() * 0.14 + (k.id === 'JP' ? 0 : (k.size - 4) * 0.02), 0.62, 1.38),
        site: E.clamp(E.rf(0, 0.55) + (t.id === 'geo' ? 0.3 : 0) + (k.risk - 1) * 0.04, 0, 1),
        opp: E.clamp(E.rf(0, 0.5) + (t.sec === 'town' ? 0.25 : t.sec === 'nuke' ? 0.3 : t.id === 'wind' || t.id === 'gas' ? 0.15 : 0), 0, 1)
      },
      est: null, oppAdj: 0, land: null, landCost: 0, shareOut: 0, rentF: 1, dq: 72, designFee: Math.round(est.c0 * 0.035), off: { fix: 0, pf: 1, cr: 1, n: null },
      jv: 0, loanShare: 0, loanRate: 0, loanBal: 0, loan0: 0, book: 0, spent: 0, costAct: 0, recv: 0, price: 0,
      con: null, ctr: null, cands: null, kchk: null, cont: 0.1, budget: 0,
      pmId: you.id, sup: 1, log: [], rv: 1, def: 0, acc: 0, stress: 0
    };
    G.pjs.push(pj);
    E.pjLog(pj, '企画を立ち上げた(概算の総事業費 ' + E.yen(est.c0) + ')');
    return { ok: true, pj };
  };
  E.pjLog = function (pj, t, k) { pj.log.push({ w: E.G.week, t, k: k || 'info' }); if (pj.log.length > 60) pj.log.shift(); };
  E.pjPM = pj => E.S(pj.pmId) || E.G.staff.find(s => s.you);
  E.pjOppEff = pj => E.clamp(pj.h.opp + pj.oppAdj, 0, 1);
  E.pjK = pj => D.CTRY[pj.country];
  // 支払い: 共同事業者の持分と借入を除いた分が、自分の手元から出ていく
  E.pjPay = function (pj, amt, loanable) {
    const G = E.G; if (!(amt > 0)) return 0;
    pj.spent += amt;
    if (pj.model === 'epc') { pj.costAct += amt; G.cash -= amt; return amt; }
    const mine = amt * (1 - pj.jv), ln = loanable ? mine * pj.loanShare : 0;
    pj.loanBal += ln; pj.loan0 += ln; pj.book += mine; G.cash -= (mine - ln);
    return mine - ln;
  };
  E.pjOther = pj => Math.round(pj.c0 * 0.04);
  E.pjKBase = function (pj) { const t = D.PJTM[pj.tid]; return pj.model === 'epc' ? pj.c0 * 0.85 : pj.c0 * (1 - t.land - 0.04 - 0.035); };

  /* ---------- 段取り(着工までの各段階) ---------- */
  const SN = {
    study: pj => (pj.model === 'epc' ? '案件の精査' : '事業性の調査'),
    bid: () => '受注に向けた提案',
    land: pj => (pj.sec === 'power' ? '用地の確保と系統接続' : '用地の確保'),
    consent: () => '地権者の合意形成',
    permit: pj => ({ bldg: '建築確認と近隣への説明', logi: '建築確認と近隣への説明', power: '環境アセスメントと許認可', town: '都市計画の決定', nuke: '規制当局の審査' }[pj.sec] || '許認可'),
    design: () => '設計',
    offtake: pj => ({ lease: 'テナントの内定', ppa: '売電契約', charter: '用船契約', sale: '保留床の先行処分' }[pj.model] || '売り先の内定'),
    tender: pj => ({ bldg: '施工会社の選定', logi: '施工会社の選定', town: '施工会社の選定', power: 'EPC業者の選定', ship: '造船所の選定', nuke: '協力会社の選定' }[pj.sec]),
    finance: () => '資金の手当て',
    go: () => '着工の決裁'
  };
  E.pjStepName = (pj, k) => SN[k](pj);
  E.pjKNoun = pj => ({ bldg: '施工会社', logi: '施工会社', town: '施工会社', power: 'EPC業者', ship: '造船所', nuke: '協力会社' }[pj.sec]);
  const offName = function (pj, weak) {
    const k = E.pjK(pj);
    if (pj.model === 'ppa') return k.id === 'JP' ? E.pick(['東和電力', '北斗電力', '西海電力', '南洋電力', '大八洲電力']) + (weak ? '系の新電力' : '') : k.n + (weak ? 'の新興電力小売' : 'の国営電力');
    if (pj.model === 'charter') return E.pick(['汐路', '青海', '白帆', '千鳥', '潮崎', '八重波']) + (weak ? 'シッピング' : '海運');
    if (pj.model === 'sale') return weak ? '新興の不動産ファンド' : '大手の生命保険会社';
    return E.genName(k.id, pj.sec === 'logi' ? 'food' : 'life') || (weak ? '新興企業' : '大手企業');
  };
  const pc = (pj, f, min) => Math.max(min || 10, Math.round(pj.c0 * f));
  // 再開発では土地を買う代わりに、地権者への補償と権利の買い取りに費用がかかる
  function consentPay(pj) { pj.landCost = Math.round(pj.c0 * D.PJTM[pj.tid].land); pj.land = 'conv'; E.pjPay(pj, pj.landCost, false); }
  const STEP = {
    study: {
      d: pj => (pj.model === 'epc' ? '客先の仕様、工事の難しさ、規制と地元の厳しさを確かめる。' : '需要の強さ、地盤や立地の危うさ、地元の受け止めを確かめる。調べた結果で、やめる判断もできる。'),
      opts: pj => [
        { k: 'full', l: '本格的に調べる', h: '見立てが正確になる', w: 4, c: pc(pj, 0.006, 50) },
        { k: 'quick', l: '簡単に調べる', h: '見立ては粗い', w: 2, c: pc(pj, 0.002, 20) },
        { k: 'skip', l: '調べずに進める', h: '何も分からないまま進む', w: 0, c: 0 }
      ],
      fin: function (pj, o) {
        if (o === 'skip') { pj.est = null; return '調査を省いた'; }
        const sg = (o === 'full' ? 0.04 : 0.12) * (E.hasOffice(pj.country) ? 0.5 : 1), ns = x => E.clamp(x + E.gauss() * sg * 1.6, 0, 1);
        pj.est = { lv: o, dem: E.clamp(pj.h.dem + E.gauss() * sg, 0.5, 1.5), site: ns(pj.h.site), opp: ns(pj.h.opp), w: E.G.week };
        return '調査の報告が上がった';
      }
    },
    bid: {
      d: () => '客先への提案と値決め。利ざやを厚くするほど、取れる見込みは下がる。',
      opts: function (pj) {
        const t = D.PJTM[pj.tid], c = pc(pj, 0.002, 40), bonus = (E.G.rep - 50) / 250 + (pj.est ? 0.05 : 0);
        return [['low', '利ざやを削って取りに行く', 0.55, 0.8], ['mid', '標準の利ざやで出す', 1, 0.55], ['high', '強気の値段で出す', 1.5, 0.3]].map(x =>
          ({ k: x[0], l: x[1], h: '利ざや ' + (t.mg * x[2] * 100).toFixed(1) + '% / 受注額 ' + E.yen(pj.c0 * (1 + t.mg * x[2])) + ' / 取れる見込み ' + (x[3] + bonus >= 0.7 ? '高い' : x[3] + bonus >= 0.45 ? '五分五分' : '低い'), w: 3, c, mgF: x[2], p: E.clamp(x[3] + bonus, 0.05, 0.95) }));
      },
      fin: function (pj, o, x) {
        const t = D.PJTM[pj.tid];
        if (E.rnd() >= x.p) { pj.phase = 'dead'; pj.endW = E.G.week; pj.why = '他社が受注した'; return { t: '客先は他社を選んだ。この案件は終わった', k: 'bad' }; }
        pj.price = Math.round(pj.c0 * (1 + t.mg * x.mgF) / 100) * 100; pj.client = offName(pj, false);
        E.repUp(1);
        return { t: pj.client + 'から ' + E.yen(pj.price) + ' で受注した', k: 'good' };
      }
    },
    land: {
      d: () => '土地をどう押さえるかで、初めに出ていく金と、あとの取り分が変わる。',
      opts: function (pj) {
        const t = D.PJTM[pj.tid], c = Math.round(pj.c0 * t.land);
        return [
          { k: 'buy', l: '買い取る', h: '用地費 ' + E.yen(c) + '。収益はすべて自分のもの', w: 3, c: 0, land: c },
          { k: 'lease', l: '定期借地にする', h: '用地費は要らない。地代として収益の14%を払い続ける', w: 3, c: pc(pj, 0.001) },
          { k: 'jv', l: '地権者と共同事業にする', h: '用地費は要らない。収益の22%が地権者の取り分になる', w: 5, c: pc(pj, 0.002) }
        ];
      },
      fin: function (pj, o, x) {
        pj.land = o;
        if (o === 'buy') { pj.landCost = x.land; E.pjPay(pj, x.land, false); }
        else if (o === 'lease') pj.rentF = 0.86;
        else { pj.shareOut = 0.22; E.repUp(0.5); }
        return o === 'buy' ? '用地を ' + E.yen(x.land) + ' で取得した' : o === 'lease' ? '定期借地の契約を結んだ' : '地権者と共同事業の協定を結んだ';
      }
    },
    consent: {
      d: pj => '再開発は、地権者の3分の2以上の同意がなければ始められない。進め方が、あとの反対運動の強さを決める。同意がまとまると、補償と権利の買い取りに ' + E.yen(pj.c0 * D.PJTM[pj.tid].land) + ' を払う。',
      opts: pj => [
        { k: 'care', l: '一軒ずつ時間をかけて話す', h: '反対が残りにくい。時間がかかる', w: 14, c: pc(pj, 0.004) },
        { k: 'std', l: '説明会と個別訪問を並べて進める', h: '標準の進め方', w: 9, c: pc(pj, 0.003) },
        { k: 'push', l: '補償を積んで急ぐ', h: '早いが高くつき、しこりが残る', w: 5, c: pc(pj, 0.012) }
      ],
      fin: function (pj, o) {
        pj.oppAdj += { care: -0.35, std: -0.15, push: 0.1 }[o];
        if (o === 'care') E.repUp(2); else if (o === 'push') E.repUp(-1);
        const rate = E.clamp(0.6 + (1 - pj.h.opp) * 0.25 + { care: 0.1, std: 0.04, push: 0.02 }[o] + E.rf(-0.04, 0.04), 0.5, 0.98);
        if (rate < 0.667) { pj.run = { k: 'consent2', left: E.ri(4, 8) }; return { t: '同意は' + Math.round(rate * 100) + '%にとどまり、3分の2に届かない。説得を続ける', k: 'warn', hold: true }; }
        pj.consent = rate; consentPay(pj);
        return '地権者の' + Math.round(rate * 100) + '%の同意を得た。補償と権利の買い取りに ' + E.yen(pj.landCost) + ' を払った';
      }
    },
    permit: {
      d: pj => (pj.sec === 'nuke' ? '規制当局の審査は長く、厳しい。地元への説明を省くと、あとで工事が止まる。' : '役所の手続きと、近隣や地元への説明。説明を省くと、あとで苦情や差し止めになって返ってくる。'),
      opts: function (pj) {
        const f = (pj.sec === 'nuke' ? 1.5 : pj.tid === 'geo' || pj.tid === 'wind' ? 1.3 : 1) * (1 + (E.pjK(pj).risk - 1) * 0.1), w = x => Math.max(1, Math.round(x * f));
        return [
          { k: 'care', l: '関係者への説明を手厚くする', h: 'あとの苦情が減る', w: w(6), c: pc(pj, 0.003) },
          { k: 'std', l: '標準どおりに進める', h: '', w: w(4), c: pc(pj, 0.0015) },
          { k: 'fast', l: '最短で申請する', h: '差し戻しや、あとの苦情が増える', w: w(3), c: pc(pj, 0.001) }
        ];
      },
      fin: function (pj, o) {
        pj.oppAdj += { care: -0.25, std: 0, fast: 0.2 }[o];
        if (o === 'fast' && E.rnd() < 0.3) { pj.run = { k: 'permit2', left: 3 }; return { t: '書類の不備で差し戻された。出し直しに3週かかる', k: 'warn', hold: true }; }
        return '許認可が下りた';
      }
    },
    design: {
      d: () => '設計の出来は、工事中の手戻りと、建物の質に効く。',
      opts: pj => [
        { k: 'top', l: '実績の豊かな大手の設計事務所', h: '設計料 ' + E.yen(pj.c0 * 0.05) + '。図面の食い違いが少ない', w: 4, fee: 0.05, dq: 90 },
        { k: 'mid', l: '中堅の設計事務所', h: '設計料 ' + E.yen(pj.c0 * 0.035), w: 4, fee: 0.035, dq: 72 },
        { k: 'low', l: '安い設計事務所', h: '設計料 ' + E.yen(pj.c0 * 0.022) + '。工事中の設計変更が増えやすい', w: 3, fee: 0.022, dq: 52 }
      ],
      fin: function (pj, o, x) { pj.dq = x.dq; pj.designFee = Math.round(pj.c0 * x.fee); E.pjPay(pj, pj.designFee, false); pj.designPaid = true; return '設計がまとまった(設計料 ' + E.yen(pj.designFee) + ')'; }
    },
    offtake: {
      d: pj => ({ lease: '建てる前に借り手を決めておけば、空室の心配が減り、銀行も貸しやすくなる。', ppa: '売電の値段を長期で固めるか、市況に任せるか。', charter: '船を長期で貸す約束を先に取るか、できてから市況で貸すか。', sale: '完成前に、床の一部を投資家へ売る約束をしておくか。' }[pj.model]),
      opts: function (pj) {
        const t = D.PJTM[pj.tid], a = offName(pj, false), b = offName(pj, true);
        return [
          { k: 'safe', l: '優良な相手と長期で固める', h: a + '。値段は7%安いが、まず取りはぐれない', w: 3, c: pc(pj, 0.001), off: { fix: 1, pf: 0.93, cr: 0.995, n: a } },
          { k: 'high', l: '新興の相手と高値で固める', h: b + '。値段は4%高いが、途中で払えなくなるおそれ', w: 2, c: pc(pj, 0.001), off: { fix: 1, pf: 1.04, cr: 0.9, n: b } },
          { k: 'half', l: '半分だけ固める', h: a + 'に半分。残りは市況しだい', w: 2, c: pc(pj, 0.0006), off: { fix: 0.5, pf: 0.95, cr: 0.995, n: a } },
          { k: 'none', l: '固めない。市況に任せる', h: (t.off || '売り先') + 'は完成してから探す。高くも安くもなる', w: 0, c: 0, off: { fix: 0, pf: 1, cr: 1, n: null } }
        ];
      },
      fin: function (pj, o, x) { pj.off = x.off; return o === 'none' ? '売り先は固めずに進める' : x.off.n + 'と' + (x.off.fix >= 1 ? '全量' : '半分') + 'の長期契約を結んだ'; }
    },
    finance: {
      d: () => '自己資金だけで建てるか、借入や共同事業者を入れて、自分の持ち出しを抑えるか。',
      opts: function (pj) {
        const k = E.pjK(pj), rate = 0.03 + k.risk * 0.008;
        const ok = pj.model === 'sale' ? (pj.est && pj.est.lv === 'full' && pj.est.dem >= 0.9) || pj.off.fix >= 0.5 : pj.off.fix >= 0.5;
        const no = ok ? null : (pj.model === 'sale' ? '銀行は、本格的な調査で需要が確かめられるか、売り先が固まっていないと貸さない' : '銀行は、売り先が半分以上固まっていないと貸さない');
        return [
          { k: 'eq', l: '全額を自己資金でまかなう', h: '収益はすべて自分のもの', w: 0, c: 0 },
          { k: 'pf', l: 'プロジェクトファイナンスを組む', h: '工事費の6割を借りる。金利は年' + (rate * 100).toFixed(1) + '%、組成の手数料が要る', w: 3, c: pc(pj, 0.004), no, loan: 0.6, rate },
          { k: 'jv', l: '共同事業者を迎える', h: '費用も収益も4割を相手が持つ。ここまでに払った分も4割戻る', w: 3, c: pc(pj, 0.001), jv: 0.4 },
          { k: 'both', l: '共同事業者を迎え、借入も組む', h: '持ち出しがいちばん少ない。取り分も小さくなる', w: 4, c: pc(pj, 0.004), no, loan: 0.6, rate, jv: 0.4 }
        ];
      },
      fin: function (pj, o, x) {
        if (x.jv) { const back = pj.book * x.jv; pj.jv = x.jv; pj.book -= back; E.G.cash += back; }
        if (x.loan) { pj.loanShare = x.loan; pj.loanRate = x.rate; }
        return o === 'eq' ? '全額を自己資金でまかなうことにした' : o === 'pf' ? '銀行団と融資の契約を結んだ' : o === 'jv' ? '共同事業者と協定を結んだ' : '共同事業者を迎え、融資の契約も結んだ';
      }
    }
  };
  E.pjCur = pj => (pj.phase === 'pre' ? pj.steps[pj.si] : null);
  E.pjStepDesc = (pj, k) => (STEP[k] ? STEP[k].d(pj) : '');
  E.pjStepOpts = function (pj) {
    const k = E.pjCur(pj);
    if (!k || !STEP[k]) return [];
    if (!pj.optCache || pj.optCache.k !== k) pj.optCache = { k, o: STEP[k].opts(pj) }; // 相手の名前などを選ぶたびに変えない
    return pj.optCache.o;
  };
  function stepDone(pj, k, res) {
    const r = typeof res === 'string' ? { t: res } : res;
    E.pjLog(pj, E.pjStepName(pj, k) + ': ' + r.t, r.k);
    if (pj.phase !== 'pre') { pj.run = null; E.wl(pj.name + ': ' + r.t, r.k || 'info', { pj: pj.id }); return; }
    if (r.hold) { E.wl(pj.name + ': ' + r.t, r.k || 'warn', { pj: pj.id }); return; }
    pj.si++; pj.run = null; pj.optCache = null;
    E.wl(pj.name + ': ' + r.t + '。次は「' + E.pjStepName(pj, pj.steps[pj.si]) + '」', r.k || 'info', { pj: pj.id });
  }
  E.pjChoose = function (id, optK) {
    const G = E.G, pj = E.PJ(id), k = pj ? E.pjCur(pj) : null;
    if (!k || !STEP[k]) return { ok: false };
    if (pj.run) return { ok: false, msg: 'いまの段取りが終わるのを待ってください' };
    const o = E.pjStepOpts(pj).find(x => x.k === optK);
    if (!o) return { ok: false };
    if (o.no) return { ok: false, msg: o.no };
    const need = (o.c || 0) + (o.land || 0) * (1 - pj.jv);
    if (G.cash + G.line < need) return { ok: false, msg: '資金が足りません(' + E.yen(need) + ' が必要)' };
    if (o.c) { if (pj.model === 'epc') E.pjPay(pj, o.c, false); else E.sga(o.c); }
    pj.done[k] = optK;
    if (o.w > 0) { pj.run = { k, opt: optK, left: o.w, x: o }; return { ok: true, weeks: o.w }; }
    stepDone(pj, k, STEP[k].fin(pj, optK, o));
    return { ok: true, weeks: 0 };
  };
  E.tickPjPre = function (pj) {
    const G = E.G;
    if (pj.model !== 'epc' && pj.book - pj.loanBal > 0) { const f = (pj.book - pj.loanBal) * 0.03 / 48; G.cash -= f; G.fy.fin += f; pj.carry = (pj.carry || 0) + f; } // 寝ている資金にも社内金利がかかる
    if (pj.kchk && !pj.kchk.done) { pj.kchk.left--; if (pj.kchk.left <= 0) { pj.kchk.done = true; E.wl(pj.name + ': ' + E.pjKNoun(pj) + 'の候補の調査が上がった', 'info', { pj: pj.id }); } }
    if (!pj.run) return;
    pj.run.left--;
    if (pj.run.left > 0) return;
    const r = pj.run;
    if (r.k === 'consent2') { pj.consent = 0.67 + E.rf(0, 0.05); pj.run = null; consentPay(pj); return stepDone(pj, 'consent', '粘り強い説得で、同意が3分の2を超えた。補償と権利の買い取りに ' + E.yen(pj.landCost) + ' を払った'); }
    if (r.k === 'permit2') { pj.run = null; return stepDone(pj, 'permit', '出し直した申請が通り、許認可が下りた'); }
    if (r.k === 'tender') { pj.run = null; return E.pjContractDone(pj); }
    if (r.k === 'restudy') { pj.run = null; STEP.study.fin(pj, 'full'); E.pjLog(pj, '追加の調査が上がった'); E.wl(pj.name + ': 追加の調査が上がった', 'info', { pj: pj.id }); return; }
    stepDone(pj, r.k, STEP[r.k].fin(pj, r.opt, r.x));
  };
  // やめる: 払った費用は戻らない。買った土地は、8割ほどで売り戻せる
  E.pjAbandon = function (id) {
    const G = E.G, pj = E.PJ(id);
    if (!pj || pj.phase !== 'pre') return { ok: false };
    let back = 0, loss = 0;
    if (pj.model === 'epc') { loss = pj.costAct; if (pj.price) E.repUp(-4); }
    else { back = pj.landCost * (1 - pj.jv) * 0.82; loss = pj.book - back; G.cash += back; }
    G.fy.inv -= loss;
    pj.phase = 'dead'; pj.endW = G.week; pj.why = '自分から手を引いた'; pj.result = -loss;
    E.pjLog(pj, '事業から手を引いた(損失 ' + E.yen(loss) + ')', 'bad');
    return { ok: true, loss, back };
  };

  /* ---------- 契約先の候補(施工会社・造船所・EPC業者) ---------- */
  const K_PRE = ['大和田', '鳴海', '東雲', '神代', '鷹取', '久遠', '白峰', '朝霧', '日向', '葛城', '千早', '水無瀬', '御影', '常盤', '不知火', '榛名'];
  const K_SUF = { bldg: ['建設', '組', '工務店', 'コーポレーション'], logi: ['建設', '組', '工業'], town: ['建設', '組', 'コーポレーション'], power: ['エンジニアリング', 'プラント', '電設'], ship: ['造船', '重工', 'ドック'], nuke: ['重工', 'プラント', '原子力エンジニアリング'] };
  const K_SUF_F = { bldg: ['コンストラクション', 'ビルダーズ', 'デベロップメント'], logi: ['コンストラクション', 'ビルダーズ'], town: ['コンストラクション', 'デベロップメント'], power: ['エンジニアリング', 'パワーシステムズ', 'EPC'], ship: ['シップヤード', 'ヘビーインダストリーズ', 'マリン'], nuke: ['ニュークリア・サービス', 'エンジニアリング', 'テクノロジーズ'] };
  const TIER = [
    { n: '大手',   q: [1.06, 1.12], a: [80, 95], fin: [75, 95], integ: [75, 95] },
    { n: '準大手', q: [1.0, 1.06],  a: [68, 88], fin: [60, 92], integ: [60, 95] },
    { n: '中堅',   q: [0.94, 1.02], a: [56, 80], fin: [42, 88], integ: [45, 92] },
    { n: '新興',   q: [0.87, 0.95], a: [40, 72], fin: [28, 78], integ: [28, 88] }
  ];
  E.pjGenCands = function (pj) {
    const used = {}, jp = pj.country === 'JP';
    const mk = function (ti, dump) {
      const T = TIER[ti], r = a => E.ri(a[0], a[1]);
      let name, pre, g = 0; // 同じ屋号の会社が並ぶと見分けにくいので、頭の部分は重ねない
      do { pre = jp ? E.pick(K_PRE) : E.pick([E.pjK(pj).city, 'ノース', 'ユナイテッド', 'パシフィック', 'セントラル', 'グローバル', 'オリエント']); name = jp ? pre + E.pick(K_SUF[pj.sec]) : pre + '・' + E.pick(K_SUF_F[pj.sec]); } while (used[pre] && g++ < 40);
      used[pre] = 1;
      const fair = E.rf(T.q[0], T.q[1]);
      const c = { name, tier: T.n, ti, fair, quote: fair, tech: r(T.a), sched: r(T.a), safe: r(T.a), fin: r(T.fin), integ: r(T.integ), dump: false };
      if (dump) { c.dump = true; c.quote = E.rf(0.76, 0.83); if (E.rnd() < 0.55) c.integ = E.ri(15, 38); else c.fin = E.ri(15, 35); }
      c.score = Math.round(500 + c.fin * 5 + c.tech * 4 + E.ri(-120, 120)); // 公表されている評点。当てにしすぎてはいけない
      return c;
    };
    const cs = [mk(0), mk(1), mk(2), mk(E.rnd() < 0.5 ? 2 : 3)];
    if (E.rnd() < 0.4) cs.push(mk(3, true)); else cs.push(mk(3));
    cs.sort((a, b) => a.quote - b.quote);
    pj.cands = cs;
    return cs;
  };
  E.pjCands = pj => pj.cands || E.pjGenCands(pj);
  E.pjCheckCost = pj => Math.max(30, Math.round(E.pjKBase(pj) * 0.0008));
  E.pjCheckCands = function (id) {
    const G = E.G, pj = E.PJ(id);
    if (!pj || E.pjCur(pj) !== 'tender' || pj.run) return { ok: false };
    if (pj.kchk) return { ok: false, msg: pj.kchk.done ? 'すでに調べてあります' : '調査中です' };
    const c = E.pjCheckCost(pj);
    if (G.cash + G.line < c) return { ok: false, msg: '資金が足りません' };
    if (pj.model === 'epc') E.pjPay(pj, c, false); else E.sga(c);
    pj.kchk = { left: 2, done: false };
    return { ok: true };
  };
  E.FIN_G = f => (f >= 80 ? 'A' : f >= 65 ? 'B' : f >= 50 ? 'C' : f >= 35 ? 'D' : 'E');
  E.pjCandFlags = function (c) { // 調べて初めて分かること
    const out = [];
    if (c.integ < 30) out.push({ s: 3, t: '反社会的勢力との関係がうわさされている' });
    else if (c.integ < 45) out.push({ s: 2, t: '過去に検査データの書き換えで処分を受けている' });
    else if (c.integ < 58) out.push({ s: 1, t: '下請けへの丸投げが多いという評判' });
    if (c.fin < 35) out.push({ s: 2, t: '資金繰りが厳しく、支払いの遅れが出ている' });
    if (c.safe < 55) out.push({ s: 2, t: '直近3年に重大な労災事故を起こしている' });
    return out;
  };
  E.pjSafeLabel = c => (c.safe >= 80 ? '良好' : c.safe >= 62 ? 'ふつう' : '事故が多い');
  // 契約額: 見積りに、選んだ条件の上乗せ・値引きを掛ける
  E.pjContractPrice = function (pj, c, o) {
    const base = E.pjKBase(pj) * c.quote;
    return Math.round(base * (o.type === 'cost' ? 0.95 : 1) * (o.ld ? 1.01 : 1) * (o.fast ? 1.05 : 1) * (o.adv === 30 ? 0.985 : 1) * (o.bond ? 1.008 : 1) * (o.split ? 0.96 : 1) / 10) * 10;
  };
  E.pjContract = function (id, o) {
    const pj = E.PJ(id);
    if (!pj || E.pjCur(pj) !== 'tender' || pj.run) return { ok: false };
    const c = E.pjCands(pj)[o.ci];
    if (!c) return { ok: false, msg: '契約する相手を選んでください' };
    const ctr = { type: o.type === 'cost' ? 'cost' : 'lump', bond: !!o.bond, ld: !!o.ld, fast: !!o.fast, adv: o.adv === 30 ? 30 : 10, split: !!o.split && pj.sec === 'town' };
    pj.con = Object.assign({}, c, { known: !!(pj.kchk && pj.kchk.done) }); pj.ctr = ctr; pj.K = E.pjContractPrice(pj, c, ctr); pj.K0 = pj.K;
    pj.done.tender = c.name; pj.run = { k: 'tender', left: 2 };
    return { ok: true, K: pj.K };
  };
  E.pjContractDone = function (pj) {
    stepDone(pj, 'tender', pj.con.name + 'と ' + E.yen(pj.K) + ' で' + (pj.ctr.type === 'cost' ? '実費精算' : '総価請負') + 'の契約をまとめた');
  };
  E.pjRetender = function (id) {
    const pj = E.PJ(id);
    if (!pj || E.pjCur(pj) !== 'go') return { ok: false };
    pj.si = pj.steps.indexOf('tender'); pj.con = null; pj.ctr = null; pj.cands = null; pj.kchk = null; pj.K = 0; pj.optCache = null;
    E.pjLog(pj, '契約先を選び直すことにした', 'warn');
    return { ok: true };
  };
  E.pjRestudy = function (id) {
    const G = E.G, pj = E.PJ(id);
    if (!pj || E.pjCur(pj) !== 'go' || pj.run) return { ok: false };
    if (pj.est && pj.est.lv === 'full') return { ok: false, msg: 'すでに本格的に調べてあります' };
    const c = pc(pj, 0.006, 50);
    if (G.cash + G.line < c) return { ok: false, msg: '資金が足りません' };
    if (pj.model === 'epc') E.pjPay(pj, c, false); else E.sga(c);
    pj.run = { k: 'restudy', left: 4 };
    return { ok: true };
  };

  /* ---------- 着工の決裁: 予算と審査 ---------- */
  // 予算: これから払う分に予備費を足したものが、承認を受ける枠になる
  E.pjBudget = function (pj, cont) {
    const c = cont == null ? pj.cont : cont, other = E.pjOther(pj), K = pj.K || 0;
    const design = pj.designPaid ? 0 : pj.designFee, todo = K + other + design, res = Math.round(todo * c);
    const total = pj.spent + todo + res, mine = pj.model === 'epc' ? total : total * (1 - pj.jv), loan = pj.model === 'epc' ? 0 : K * (1 - pj.jv) * pj.loanShare;
    return { K, other, design, land: pj.landCost, spent: pj.spent, res, total, mine, loan, cash: mine - loan - (pj.model === 'epc' ? 0 : pj.book), cont: c };
  };
  // 見込み: 調査の見立てを使う。調べていなければ、標準の想定で置く
  E.pjForecast = function (pj, cont) {
    const t = D.PJTM[pj.tid], k = E.pjK(pj), b = E.pjBudget(pj, cont), dem = pj.est ? pj.est.dem : 1;
    const share = (1 - pj.jv) * (1 - pj.shareOut);
    if (pj.model === 'epc') { const net = pj.price - (b.total - b.res * 0.5); return { net, margin: pj.price ? net / pj.price : 0, hurdle: 0.03 }; }
    if (pj.model === 'sale') { const rev = pj.c0 * (1 + t.mg) * (0.7 + 0.3 * dem) * (pj.spec === 'high' ? 1.1 : 1) * share, cost = b.mine - b.res * (1 - pj.jv) * 0.5; return { net: rev - cost, margin: rev ? (rev - cost) / rev : 0, hurdle: 0.06, rev }; }
    const y = t.y * (1 + (k.risk - 1) * 0.1), occ = pj.model === 'lease' ? Math.max(pj.off.fix, E.clamp(0.5 + 0.38 * dem, 0.4, 0.97) / 0.9) : 0.85 + 0.15 * dem;
    const ann = pj.c0 * y * occ * (pj.spec === 'high' ? 1.08 : 1) * pj.rentF * (pj.off.fix * pj.off.pf + (1 - pj.off.fix)) * share;
    const base = b.mine - b.res * (1 - pj.jv) * 0.5, int = b.loan * pj.loanRate;
    return { ann, yield: base > 0 ? ann / base : 0, roe: base - b.loan > 0 ? (ann - int) / (base - b.loan) : 0, hurdle: 0.045 + (k.risk - 1) * 0.006, int };
  };
  D.PJ_ISS = {
    NOSTUDY: '事業性を調べていない。需要も地盤も、何も分からないまま着工しようとしている。',
    QUICK:   '調査が簡易なものにとどまっている。',
    WEAK:    '調査では需要が弱いと出ている。',
    NOCHECK: '契約先の身元と実績を調べていない。',
    DUMP:    '契約先の見積りが、ほかより異例に安い。安値で取って、工事で手を抜くおそれがある。',
    KFIN:    '契約先の財務が弱いのに、履行保証を取っていない。',
    KINT:    '契約先に、関わってはいけない重大な懸念がある。',
    KSAFE:   '安全の成績が悪い契約先に、工期の短縮まで求めている。',
    CONT:    '予備費が薄い。地盤や立地の危うさを考えると足りない。',
    NOFIX:   '売り先が固まっていない。収入が市況しだいになる。',
    YIELD:   '見込みの利回りが、社内の基準に届かない。',
    THIN:    '見込みの利益が薄い。少しの手戻りで赤字になる。',
    FUND:    '手元の資金と借入枠では、着工後の支払いをまかなえない。'
  };
  E.pjIssues = function (pj, cont) {
    const G = E.G, t = D.PJTM[pj.tid], out = [], add = (c, s) => out.push({ c, s }), c = cont == null ? pj.cont : cont, f = E.pjForecast(pj, c), b = E.pjBudget(pj, c);
    if (!pj.est) add('NOSTUDY', 2); else if (pj.est.lv !== 'full') add('QUICK', 1);
    if (pj.est && pj.model !== 'epc' && pj.est.dem < 0.9) add('WEAK', 2);
    if (pj.con) {
      if (!pj.con.known) add('NOCHECK', 2);
      if (pj.con.dump) add('DUMP', 2);
      if (pj.con.known) {
        if (pj.con.fin < 50 && !pj.ctr.bond) add('KFIN', 2);
        if (pj.con.integ < 30) add('KINT', 3);
        if (pj.con.safe < 62 && pj.ctr.fast) add('KSAFE', 2);
      }
    }
    const site = pj.est ? pj.est.site : 0.5;
    if (c <= 0.05) add('CONT', site >= 0.45 ? 2 : 1);
    if (pj.model !== 'epc' && pj.model !== 'sale' && pj.off.fix === 0 && t.vol >= 0.09) add('NOFIX', 2);
    if (pj.model === 'epc' || pj.model === 'sale') { if (f.margin < f.hurdle) add('THIN', 2); } else if (f.yield < f.hurdle) add('YIELD', 2);
    const need = pj.model === 'epc' ? b.K * 0.25 : Math.max(0, b.cash) * 0.5;
    if (G.cash + G.line < need) add('FUND', 3);
    return out;
  };
  E.pjJudge = iss => ({ ok: !iss.some(i => i.s >= 3) && iss.reduce((a, i) => a + i.s, 0) < 5 });
  E.pjGo = function (id, cont) {
    const G = E.G, pj = E.PJ(id);
    if (!pj || E.pjCur(pj) !== 'go' || pj.run) return { ok: false };
    const c = [0.05, 0.1, 0.15].includes(cont) ? cont : 0.1, iss = E.pjIssues(pj, c), b = E.pjBudget(pj, c), rk = E.rank();
    if (iss.some(i => i.c === 'FUND')) return { ok: false, msg: D.PJ_ISS.FUND };
    const self = b.mine <= rk.invAuth;
    if (!self && !E.pjJudge(iss).ok) { E.repUp(-1); G.stats.rejects++; return { ok: false, rejected: true, issues: iss }; }
    pj.cont = c; pj.budget = b.total; pj.by = self ? 'self' : 'committee';
    if (self && iss.some(i => i.c === 'KINT')) G.comp = Math.min(100, G.comp + 8);
    E.pjLog(pj, (self ? '自己決裁' : '投資委員会の承認') + 'で着工を決めた(予算 ' + E.yen(b.total) + '、うち予備費 ' + E.yen(b.res) + ')', 'good');
    E.pjBuildStart(pj);
    return { ok: true, by: pj.by, issues: iss, budget: b };
  };
})(typeof window !== 'undefined' ? window : globalThis);
