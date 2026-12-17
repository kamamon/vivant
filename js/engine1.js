/* 商事ゲーム エンジン(1) 基盤・市況・取引先・信用調査・与信・開拓 */
(function (root) {
  'use strict';
  const D = root.DATA;
  const E = root.E = {};
  E.G = null;
  E.KEY = 'shoji_save_v2';

  /* ---------- 乱数・小道具 ---------- */
  E.rnd = function () {
    const G = E.G; G.rng = (G.rng + 0x6D2B79F5) | 0;
    let t = G.rng; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  E.ri = (a, b) => a + Math.floor(E.rnd() * (b - a + 1));
  E.rf = (a, b) => a + E.rnd() * (b - a);
  E.pick = a => a[Math.floor(E.rnd() * a.length)];
  E.gauss = () => { let u = 0; for (let i = 0; i < 6; i++) u += E.rnd(); return (u - 3) / 0.7071; };
  E.clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  E.wpick = ws => { let s = 0; ws.forEach(w => { s += w; }); let r = E.rnd() * s; for (let i = 0; i < ws.length; i++) { r -= ws[i]; if (r < 0) return i; } return ws.length - 1; };
  E.niceQty = q => { if (q < 10) return Math.max(1, Math.round(q)); const p = Math.pow(10, Math.floor(Math.log10(q)) - 1); return Math.round(q / p) * p; };

  E.yen = function (v, sign) {
    if (v == null || isNaN(v)) return '—';
    const a = Math.abs(v); let s;
    if (a >= 9999.5) { const o = a / 10000; s = (o >= 1000 ? Math.round(o).toLocaleString('ja-JP') : o >= 100 ? o.toFixed(1) : o.toFixed(2)) + '億円'; }
    else s = Math.round(a).toLocaleString('ja-JP') + '万円';
    return (v < -0.5 ? '−' : (sign && v > 0.5 ? '+' : '')) + s;
  };
  E.usd = v => '$' + (v >= 1000 ? Math.round(v).toLocaleString('en-US') : v >= 100 ? v.toFixed(0) : v >= 10 ? v.toFixed(1) : v.toFixed(2));
  E.qty = (c, q) => Math.round(q).toLocaleString('ja-JP') + c.unit;
  E.pct = (v, d) => (v * 100).toFixed(d == null ? 1 : d) + '%';

  E.y0 = () => (E.G && E.G.y0) || D.START_YEAR; // 始まりの年。カスタムスタートで変えられる
  E.date = function (w) {
    w = w == null ? E.G.week : w;
    const fy = Math.floor(w / 48), wi = ((w % 48) + 48) % 48, mi = Math.floor(wi / 4);
    return { fy, wi, month: ((mi + 3) % 12) + 1, year: E.y0() + fy + (mi >= 9 ? 1 : 0), wom: wi % 4 + 1, q: Math.floor(wi / 12) + 1 };
  };
  E.dateStr = w => { const d = E.date(w); return d.year + '年' + d.month + '月 第' + d.wom + '週'; };
  E.dateShort = w => { const d = E.date(w); return d.month + '月' + d.wom + '週'; };
  E.fyLabel = fy => (E.y0() + (fy == null ? E.date().fy : fy)) + '年度';

  E.P = id => E.G.partners.find(p => p.id === id);
  E.S = id => E.G.staff.find(s => s.id === id);
  E.DL = id => E.G.deals.find(d => d.id === id);
  E.rank = () => D.RANKS[E.G.rank];
  E.catOpen = cat => D.CATS[cat].rank <= E.G.rank;
  E.pOK = p => p && (p.status === 'lead' || p.status === 'active');

  // 輸送の週数: 両国の海域のあいだの最短航路。内陸国は陸送で1週ずつ余計にかかる
  E.transit = function (a, b) {
    if (a === b) return 1;
    const A = D.CTRY[a], B = D.CTRY[b]; let best = 99;
    A.zones.forEach(x => B.zones.forEach(y => { const v = D.ZDIST[x][y]; if (v < best) best = v; }));
    return Math.max(1, best) + (A.ll ? 1 : 0) + (B.ll ? 1 : 0);
  };
  const SIZEW = [0, 0.15, 1, 2.5, 5, 9, 14];
  const TYP = {};
  // その国がその商材を仕入れるときの、ふつうの輸送週数(主な産地からの加重平均)。買値の相場はこれで決まる
  E.typW = function (cid, country) {
    const key = cid + ':' + country; if (TYP[key] != null) return TYP[key];
    let sw = 0, st = 0;
    D.COUNTRIES.forEach(k => { if (k.id !== country && k.sells.includes(cid)) { const w = SIZEW[k.size]; sw += w; st += w * E.transit(k.id, country); } });
    return (TYP[key] = sw ? E.clamp(st / sw, 1, 7) : 3);
  };
  E.catLabel = k => (k.un ? '区分なし' : '区分' + k.cat);
  E.ctryNote = function (k) {
    if (k.id === 'JP') return '本国。国内取引は円建てで為替リスクがない。';
    const rx = D.RX[k.id]; let t = '';
    if (rx) t += rx.note + ' ';
    if (!(rx && rx.all)) {
      t += (k.sells.length ? '主な輸出品は' + k.sells.slice(0, 5).map(c => D.COMM[c].n).join('、') + '。' : 'このゲームで扱う商材の輸出はほとんどない。') + '日本から約' + E.transit('JP', k.id) + '週' + (k.ll ? '(内陸国で陸送を挟む)' : '') + '。';
      if (D.EPA[k.id]) t += '日本とのEPA・貿易協定があり、特恵関税を使える。';
    }
    return t;
  };

  /* ---------- 帳簿 ---------- */
  E.newFY = () => ({ sales: 0, cogs: 0, exp: 0, fin: 0, fx: 0, bad: 0, other: 0, sga: 0, inv: 0 });
  E.fyNet = f => f.sales - f.cogs - f.exp - f.fin + f.fx - f.bad + f.other - f.sga + f.inv;
  E.fyGross = f => f.sales - f.cogs;
  const FYMAP = { sales: 'sales', cogs: 'cogs', interest: 'fin', fx: 'fx', bad: 'bad', recover: 'other' };
  E.post = function (d, key, amt) {
    if (!amt) return;
    if (d) d.a[key] = (d.a[key] || 0) + amt;
    E.G.fy[FYMAP[key] || 'exp'] += amt;
  };
  E.cash = function (amt, d) { E.G.cash += amt; if (d) d.invested -= amt; };
  E.sga = function (amt) { if (!amt) return; E.G.cash -= amt; E.G.fy.sga += amt; };
  E.addNews = function (t, k) { const G = E.G; G.news.unshift({ w: G.week, t, k: k || 'info' }); if (G.news.length > 40) G.news.length = 40; };
  E.wl = function (t, k, ref) { E.G.wlog.push({ t, k: k || 'info', ref: ref || null }); };
  E.ev = function (type, data) { const G = E.G; const e = { id: G.nid++, type, d: data || {} }; G.pending.push(e); return e; };
  // 評判は高くなるほど上がりにくい
  E.repUp = function (x) { const G = E.G; G.rep = E.clamp(G.rep + (x > 0 ? x * Math.max(0.1, 1 - G.rep / 105) : x), 0, 100); };
  E.mission = function (k) {
    const G = E.G; if (G.msDone || G.ms[k]) return;
    G.ms[k] = true; E.repUp(1);
    if (D.MISSIONS.every(m => G.ms[m.k])) {
      G.msDone = true; G.cash += 300; G.fy.other += 300;
      E.wl('着任の手引きをすべて達成。本部から特別予算300万円が出た', 'good');
    }
  };

  /* ---------- 社員 ---------- */
  E.genStaff = function (o) {
    o = o || {}; const G = E.G; const st = {};
    D.STATS.forEach(k => { st[k] = E.clamp(Math.round((o.base || 45) + (o.spread || 13) * E.gauss()), 15, 92); });
    if (o.st) Object.assign(st, o.st);
    const age = o.age || E.ri(24, 46);
    let nm = o.name;
    if (!nm) { // 判子は姓で押すので、同じ姓の社員を作らない
      const used = G.staff.concat(G.cands || []).map(x => x.name.split(' ')[0]); let sur, t = 0;
      do { sur = E.pick(D.SURNAMES); } while (used.includes(sur) && t++ < 40);
      nm = sur + ' ' + E.pick(D.GIVEN);
    }
    const s = { id: G.nid++, name: nm, age, st, pot: o.pot || E.ri(1, 5), morale: 70, you: !!o.you, joined: G.week, cd: { talk: 0 } };
    s.sal = E.salary(s);
    return s;
  };
  E.salary = s => { const avg = D.STATS.reduce((a, k) => a + s.st[k], 0) / 5; return Math.round(430 + avg * 9 + s.age * 4); };
  E.cap = s => 2 + (s.st.pm >= 55 ? 1 : 0) + (s.st.pm >= 78 ? 1 : 0);
  E.load = s => E.G.deals.filter(d => d.staffId === s.id && ['approved', 'prod', 'inspect', 'ship', 'customs', 'collect'].includes(d.phase)).length;
  E.busy = s => E.G.tasks.find(t => t.staffId === s.id) || null;
  E.freeStaff = () => E.G.staff.filter(s => !E.busy(s));
  E.grow = function (s, stat, n) {
    if (!s) return;
    const g = n * (0.6 + s.pot * 0.2);
    const add = Math.floor(g) + (E.rnd() < g - Math.floor(g) ? 1 : 0);
    s.st[stat] = Math.min(99, s.st[stat] + add);
  };

  /* ---------- 市況 ---------- */
  E.initMarket = function () {
    const G = E.G;
    D.COMMS.forEach(c => { G.px[c.id] = { p: c.price * E.rf(0.93, 1.07), b: c.price, h: [] }; });
    G.fx = { r: 150, h: [] };
    for (let i = 0; i < 30; i++) E.tickMarket(true);
  };
  E.tickMarket = function (silent) {
    const G = E.G;
    D.COMMS.forEach(c => {
      const s = G.px[c.id];
      s.b *= 1 + 0.0006 * E.gauss();
      s.p *= Math.exp(c.vol / 100 * (E.cs ? E.cs('vol') : 1) * E.gauss() + 0.05 * Math.log(s.b / s.p));
      s.p = E.clamp(s.p, s.b * 0.45, s.b * 2.2);
      s.h.push(s.p); if (s.h.length > 48) s.h.shift();
    });
    G.fx.r *= Math.exp(0.008 * E.gauss() + 0.02 * Math.log(148 / G.fx.r));
    if (!silent && E.rnd() < 0.05) {
      const up = E.rnd() < 0.5; G.fx.r *= up ? E.rf(1.02, 1.045) : E.rf(0.955, 0.98);
      E.addNews(up ? '円安が急速に進行。輸入コストの上昇に警戒' : '円高が急速に進行。輸出採算の悪化に警戒', 'fx');
    }
    G.fx.r = E.clamp(G.fx.r, 95, 210);
    G.fx.h.push(G.fx.r); if (G.fx.h.length > 48) G.fx.h.shift();
    if (!silent && E.rnd() < 0.2) {
      const t = E.pick(D.MKT_NEWS);
      const cs = D.COMMS.filter(c => c.cat === t.cat);
      const c = E.pick(cs), mv = E.rf(0.05, 0.13);
      const s = G.px[c.id]; s.p *= t.up > 0 ? 1 + mv : 1 - mv; s.h[s.h.length - 1] = s.p;
      E.addNews(t.t.replace('{c}', c.n) + '(' + (t.up > 0 ? '+' : '−') + Math.round(mv * 100) + '%)', t.up > 0 ? 'up' : 'down');
    }
  };
  E.chg = function (cid, weeks) { const h = E.G.px[cid].h; const a = h[h.length - 1], b = h[Math.max(0, h.length - 1 - (weeks || 1))]; return a / b - 1; };

  /* ---------- 取引先の生成 ---------- */
  E.genName = function (country, cat, cid) {
    const G = E.G, k = D.CTRY[country]; let name, tries = 0;
    do {
      if (country === 'JP') name = E.pick(D.JP_PRE) + E.pick(D.JP_SUF_C[cid] || D.JP_SUF[cat]);
      else if (k.lang === 'zh') name = (E.rnd() < 0.35 && /^[\u4e00-\u9fff]+$/.test(k.city) ? k.city : E.pick(D.NPOOL.zh)) + E.pick(D.ZK_SUF[cat]) + E.pick(D.ZK_END);
      else name = (E.rnd() < 0.4 ? k.city : E.pick(D.NPOOL[k.lang] || D.NPOOL.en)) + '・' + E.pick(D.F_SUF_C[cid] || D.F_SUF[cat]);
      tries++;
    } while (tries < 40 && G.partners.some(p => p.name === name));
    return name;
  };

  E.listOf = (k, r) => (r === 'S' ? D.CTRY[k].sells : D.CTRY[k].buys);
  E.genPartner = function (o) {
    o = o || {}; const G = E.G, listOf = E.listOf;
    let role = o.role || (E.rnd() < 0.5 ? 'S' : 'C');
    let country = o.country, cid = o.cid;
    const open = D.COMMS.filter(c => E.catOpen(c.cat) && (!o.cat || c.cat === o.cat));
    if (!cid) {
      let pool = open;
      if (country) {
        let p2 = pool.filter(c => listOf(country, role).includes(c.id));
        if (!p2.length && !o.role) { role = role === 'S' ? 'C' : 'S'; p2 = pool.filter(c => listOf(country, role).includes(c.id)); }
        pool = p2;
      }
      if (!pool.length) return null;
      cid = E.pick(pool).id;
    }
    if (!country) { // 日本がからむ取引を多めに、あとは経済規模に応じて
      const cs = D.COUNTRIES.filter(k => k.id !== 'JP' && listOf(k.id, role).includes(cid));
      const jpOK = listOf('JP', role).includes(cid);
      if (jpOK && (!cs.length || E.rnd() < (role === 'C' ? 0.38 : 0.3))) country = 'JP';
      else if (cs.length) country = cs[E.wpick(cs.map(k => SIZEW[k.size]))].id;
      else return null;
    }
    if (!listOf(country, role).includes(cid)) return null;
    const k = D.CTRY[country], c0 = D.COMM[cid], b = o.bias || {};
    let scale = o.scale || (E.wpick(D.SCALE_W[G.rank]) + 1);
    scale = Math.min(scale, k.size <= 1 ? 2 : k.size === 2 ? 3 : k.size === 3 ? 4 : 5);
    const sh = E.cs ? E.cs('shady') : 1; // ゲームの設定: やばい企業の多さ
    const fraudP = o.clean ? 0 : (o.fraudP != null ? o.fraudP : 0.025 + 0.015 * Math.max(0, k.risk - 2)) * sh;
    const fraud = scale <= 2 && E.rnd() < fraudP;
    let health = E.clamp(Math.round(62 + 17 * E.gauss() + (b.health || 0) - (k.risk - 1) * 3), 4, 98);
    let integ = E.clamp(Math.round(72 + 18 * E.gauss() + (b.integ || 0) - (k.risk - 1) * 4), 3, 99);
    if (o.health != null) health = o.health;
    if (fraud) { health = E.ri(10, 35); integ = E.ri(3, 20); }
    const quality = E.clamp(Math.round(66 + 15 * E.gauss()), 15, 98);
    const reliab = E.clamp(Math.round(66 + 16 * E.gauss()), 12, 98);
    const fake = !fraud && !o.clean && health < 48 && E.rnd() < 0.45;
    if (fake) integ = Math.max(5, integ - 15);
    const sanc = !fraud && !o.clean && E.rnd() < ([0, 0.003, 0.006, 0.015, 0.04, 0.07][k.risk] + (D.SX[country] ? 0.2 : 0)) * sh;
    const anti = !fraud && !sanc && !o.clean && E.rnd() < (country === 'JP' ? 0.02 : 0.01) * sh;

    const lst = listOf(country, role).filter(id => E.catOpen(D.COMM[id].cat));
    const ids = [cid];
    const same = lst.filter(id => id !== cid && D.COMM[id].cat === c0.cat);
    const other = lst.filter(id => id !== cid && D.COMM[id].cat !== c0.cat);
    if (same.length && E.rnd() < 0.55) ids.push(E.pick(same));
    if (scale >= 3 && other.length && E.rnd() < 0.4) ids.push(E.pick(other));
    // 裏の顔: 支払いも納品もきちんとしていて条件もよいが、関わること自体が危ない相手
    let dark = null;
    if (!o.clean && !fraud && !sanc && !anti && !fake && country !== 'JP') {
      const m = (o.inbound ? 3 : 1) * sh, lv = Math.max(0, k.risk - 2);
      if (role === 'C') {
        if (ids.some(id => D.DUAL.includes(id)) && E.rnd() < 0.03 * m) dark = 'front';
        else if (E.rnd() < 0.015 * m) dark = 'launder';
      } else if (ids.some(id => D.ESG_L.includes(id)) && E.rnd() < 0.02 + 0.02 * lv) dark = 'labor';
      else if (ids.some(id => D.ESG_I.includes(id)) && E.rnd() < 0.02 + 0.02 * lv) dark = 'illegal';
      if (dark) health = Math.max(health, E.ri(55, 80));
    }
    const items = ids.map(id => {
      const c = D.COMM[id], mf = D.CATS[c.cat].mf * D.SCALE_MF[scale]; let f;
      if (role === 'S') {
        f = E.rf(0.915, 0.975) - Math.max(0, 55 - health) * 0.0008 + (quality > 80 ? 0.01 : 0);
        if (fraud) f = E.rf(0.84, 0.885); else if (dark) f = E.rf(0.86, 0.895);
        f = 1 - (1 - f) * mf;
      } else {
        f = E.rf(1.02, 1.075) + Math.max(0, 55 - health) * 0.0006;
        if (fraud) f = E.rf(1.10, 1.15); else if (dark) f = E.rf(1.085, 1.12);
        f = 1 + (f - 1) * mf;
      }
      return { cid: id, f: +f.toFixed(4), qty: E.niceQty(c.lot * D.SCALE[scale].m * E.rf(0.75, 1.3)) };
    });
    const sr = D.SCALE[scale].sales;
    const sales = Math.exp(E.rf(Math.log(sr[0]), Math.log(sr[1])));
    const yr = E.date().year;
    let founded = yr - E.ri(4, 70);
    if (fraud) founded = E.rnd() < 0.3 ? yr - E.ri(20, 40) : yr - E.ri(0, 2);
    else if (dark === 'front' || dark === 'launder') founded = yr - E.ri(0, 4);
    const p = {
      id: G.nid++, name: E.genName(country, c0.cat, cid), country, role, scale, cat: c0.cat, items,
      h: { health, integ, quality, reliab, fraud, fake, sanc, anti, dark,
        trend: o.trend != null ? o.trend : +(E.rf(-2.2, 1.6) + (fake ? -1.5 : 0)).toFixed(2),
        stage: fraud && role === 'C' && E.rnd() < 0.5 ? 1 : 0 },
      fin: { sales: +sales.toFixed(1), growth: E.clamp(Math.round(E.gauss() * 3 + (health - 55) / 12), -8, 10) },
      founded, rel: o.rel != null ? o.rel : E.ri(5, 18),
      inv: { agency: null, fs: null, registry: null, bank: null, rumor: null, visit: null, comp: null, ubo: null, enduse: null, esg: null },
      rating: null, limit: 0, limW: null, pol: 'new',
      status: 'lead', src: o.src || '', found: G.week, isNew: true,
      st: { deals: 0, late: 0, claims: 0, overdue: 0 }, sp: null, cd: { ref: 0, ent: 0 }, alert: null
    };
    G.partners.push(p);
    return p;
  };

  // 利幅の係数: 分野と相手の規模で決まる(大口・資源ほど薄利)
  E.mf = (p, cid) => D.CATS[D.COMM[cid].cat].mf * D.SCALE_MF[p.scale];
  // その相手の、いま時点の提示単価(USD/単位)
  E.quote = function (p, cid) {
    const G = E.G, it = p.items.find(i => i.cid === cid); if (!it) return null;
    const c = D.COMM[cid], m = G.px[cid].p;
    const sp = (p.sp && p.sp.cid === cid && p.sp.until >= G.week) ? p.sp.b : 0;
    const mf = E.mf(p, cid); let f;
    if (p.role === 'S') f = it.f * (1 - p.rel * 0.0003 * mf) * (1 - sp * mf);
    else f = (it.f + c.fr * E.typW(cid, p.country) / 100) * (1 + p.rel * 0.0002 * mf) * (1 + sp * mf);
    return { price: m * f, f, qty: it.qty, sp: sp * mf };
  };

  /* ---------- 信用調査 ---------- */
  E.invCost = function (p, type) {
    const dom = p.country === 'JP';
    if (type === 'visit') return dom ? 30 : 60 + E.transit('JP', p.country) * 35;
    return D.INV[type].cost[dom ? 0 : 1];
  };
  E.invWeeks = function (p, type) { if (type === 'visit') return p.country === 'JP' ? 1 : 2; return D.INV[type].w; };
  E.invRunning = (p, type) => E.G.tasks.find(t => t.kind === 'inv' && t.pid === p.id && t.type === type) || null;
  E.invApplies = (p, type) => { const r = D.INV[type].role; return !r || r === p.role; };
  E.invCount = p => D.INV_CREDIT.filter(k => p.inv[k]).length;
  E.invAge = function (p) { let last = -9999; D.INV_CREDIT.forEach(k => { if (p.inv[k] && p.inv[k].w > last) last = p.inv[k].w; }); return E.G.week - last; };

  E.startInv = function (pid, type, staffId) {
    const G = E.G, p = E.P(pid), def = D.INV[type];
    if (!E.pOK(p)) return { ok: false, msg: 'この相手は調査できません' };
    if (!E.invApplies(p, type)) return { ok: false, msg: 'この調査は' + (def.role === 'C' ? '販売先' : '仕入先') + 'にだけ行えます' };
    if (E.invRunning(p, type)) return { ok: false, msg: 'すでに調査を進めています' };
    let s = null;
    if (def.staff) { s = E.S(staffId); if (!s || E.busy(s)) return { ok: false, msg: '手の空いている担当者を選んでください' }; }
    E.sga(E.invCost(p, type));
    E.mission('inv');
    const w = E.invWeeks(p, type);
    if (w === 0) { E.doInv(p, type, s); return { ok: true, done: true }; }
    G.tasks.push({ id: G.nid++, kind: 'inv', pid, type, staffId: s ? s.id : null, left: w });
    return { ok: true };
  };

  E.BANK_T = { g: '積極支援。追加融資にも応じる姿勢', n: '通常取引。特段の懸念なし', c: '慎重姿勢。新規融資は止めている', b: '回収方針。残高を減らしにかかっている', x: 'まとまった取引実績が確認できない' };

  E.doInv = function (p, type, s) {
    const G = E.G, h = p.h; let r = {};
    const band = v => v >= 80 ? 'A' : v >= 65 ? 'B' : v >= 50 ? 'C' : v >= 35 ? 'D' : 'E';
    if (type === 'agency') {
      const app = h.fake ? h.health + E.ri(18, 30) : h.health;
      let score = E.clamp(Math.round(app * 0.72 + h.integ * 0.13 + p.scale * 2.5 + 4 * E.gauss()), 5, 95), note = '';
      if (h.fraud) { score = E.ri(28, 45); note = '業歴や実績の情報が乏しく、評点は参考値。'; }
      else if (h.dark === 'front' || h.dark === 'launder') note = '業歴のわりに取扱高が急に伸びている。';
      const payLv = h.fraud ? 1 : Math.min(2, (h.health > 60 ? 2 : h.health > 40 ? 1 : 0) + (h.fake && E.rnd() < 0.5 ? 1 : 0));
      r = { score, grade: band(score), pay: ['遅延気味', '普通', '良好'][payLv], note };
    } else if (type === 'fs') {
      if ((h.fraud && E.rnd() < 0.8) || (h.integ < 35 && E.rnd() < 0.4)) r = { refused: true };
      else {
        const app = E.clamp(h.fake ? h.health + E.ri(22, 34) : h.health, 0, 100);
        const g = p.fin.growth / 100, s3 = p.fin.sales * 10000, s2 = s3 / (1 + g), s1 = s2 / (1 + g * E.rf(0.6, 1.4));
        const yrs = [s1, s2, s3].map((sv, i) => {
          const hh = h.fake ? E.clamp(app + E.ri(-3, 3), 0, 100) : E.clamp(app - (2 - i) * h.trend * 4, 0, 100);
          const opm = E.clamp((hh - 42) / 9 + E.gauss() * 0.6, -6, 9);
          const eqr = E.clamp(hh * 0.62 - 6 + E.gauss() * 3, -12, 75);
          const dm = E.clamp(8.5 - hh / 13 + E.gauss() * 0.5, 0, 13);
          const arm = h.fake ? E.rf(4.6, 6.8) + i * 0.5 : E.rf(1.6, 3.2);
          const ta = sv * (h.fake ? E.rf(0.95, 1.3) : E.rf(0.6, 1.0));
          const op = sv * opm / 100;
          const ocf = h.fake ? -Math.abs(sv * E.rf(0.01, 0.05)) : op * E.rf(0.6, 1.3) + sv * 0.006 * E.gauss();
          return { sales: sv, op, np: op * E.rf(0.5, 0.75), ta, eq: ta * eqr / 100, eqr, cur: E.clamp(55 + hh * 1.45 + E.gauss() * 8, 40, 260), debt: sv / 12 * dm, dm, arm, ocf };
        });
        const y = yrs[2], skill = s ? s.st.credit : 40, cm = [];
        const see = () => E.rnd() < skill / 100 + 0.25;
        let susp = false;
        if (y.arm > 4.4 && y.ocf < 0 && y.op > 0 && see()) { cm.push('利益が出ているのに営業CFが連続で赤字。売上債権も月商の' + y.arm.toFixed(1) + 'か月分と過大。粉飾の疑いがあります。'); susp = true; }
        if (y.eqr < 10 && see()) cm.push('自己資本比率が' + y.eqr.toFixed(0) + '%と薄く、損失が出ればすぐ債務超過です。');
        if (y.dm > 6 && see()) cm.push('借入が月商の' + y.dm.toFixed(1) + 'か月分。資金繰りは銀行次第です。');
        if (y.op < 0 && see()) cm.push('本業が赤字です。');
        if (yrs[2].sales < yrs[0].sales * 0.9 && see()) cm.push('売上が2期連続で縮小しています。');
        if (!cm.length) cm.push(y.eqr > 35 && y.op > 0 ? '財務内容は良好。特に問題は見当たりません。' : '大きな問題は見当たりませんが、余裕があるとは言えません。');
        r = { yrs, cm, susp, equity: y.eq, msales: y.sales / 12, by: s ? s.name : '' };
      }
      E.grow(s, 'credit', 0.6);
    } else if (type === 'registry') {
      const shell = h.fraud || ((h.dark === 'front' || h.dark === 'launder') && E.rnd() < 0.7);
      const cap = shell ? E.ri(1, 5) * 100 : Math.max(100, Math.round(p.fin.sales * 10000 * E.rf(0.01, 0.06) / 100) * 100);
      const chg = shell ? E.ri(3, 6) : h.integ < 40 ? E.ri(1, 4) : E.ri(0, 1);
      const re = shell ? 'レンタルオフィス(自社物件なし)' : h.health > 60 ? '本社は自社所有。担保余力あり' : h.health > 35 ? '本社は自社所有。銀行の担保設定あり' : '賃借、または多重に担保設定';
      const renamed = h.fraud ? E.rnd() < 0.7 : false;
      const age = E.date().year - p.founded;
      r = { founded: p.founded, cap, chg, re, renamed, odd: (age <= 2 && cap < 1000) || chg >= 3 || renamed };
    } else if (type === 'bank') {
      let lv = h.health >= 65 ? 0 : h.health >= 45 ? 1 : h.health >= 28 ? 2 : 3;
      if (h.fake && lv > 0 && E.rnd() < 0.4) lv--;
      r = { k: h.fraud || (h.dark === 'launder' && E.rnd() < 0.6) ? 'x' : ['g', 'n', 'c', 'b'][lv] };
    } else if (type === 'rumor') {
      const sk = s ? s.st.sales : 40, hit = pr => E.rnd() < pr * (0.6 + sk / 150), ls = []; let bad = false;
      if (h.health < 40 && hit(0.8)) { ls.push('支払いの遅れが出始めているとの声'); bad = true; }
      if (h.integ < 40 && hit(0.75)) { ls.push('約束を守らない、担当者がよく替わるとの評判'); bad = true; }
      if (h.fraud && hit(0.85)) { ls.push('同業者の間に実体を知る者がいない'); bad = true; }
      if (h.anti && hit(0.65)) { ls.push('反社会的勢力との関係を指摘する声がある'); bad = true; }
      if (p.role === 'S' && h.quality < 45 && hit(0.75)) { ls.push('品質クレームが多いとの噂'); bad = true; }
      if (p.role === 'S' && h.reliab < 45 && hit(0.75)) { ls.push('納期遅れの常習との噂'); bad = true; }
      if (h.dark === 'labor' && hit(0.65)) { ls.push('工場の労働環境について、よくない噂が絶えない'); bad = true; }
      if (h.dark === 'illegal' && hit(0.65)) { ls.push('出どころの怪しい品を混ぜて売っているとの噂'); bad = true; }
      if (h.dark === 'front' && hit(0.55)) { ls.push('扱う量のわりに、倉庫も販売網も持っていない'); bad = true; }
      if (h.dark === 'launder' && hit(0.55)) { ls.push('現金や第三国からの送金での決済を好むとの声'); bad = true; }
      if (!ls.length) ls.push(h.health > 70 && h.integ > 70 ? '業界での評判は良好。堅実な経営との声' : '特筆すべき悪評は聞かれなかった');
      r = { ls, bad };
      E.grow(s, 'sales', 0.4);
    } else if (type === 'visit') {
      const sk = s ? s.st.credit * 0.6 + (p.country === 'JP' ? 50 : s.st.lang) * 0.4 : 40, ls = []; let bad = false;
      if (h.fraud && E.rnd() < 0.92) { ls.push('登記上の住所はレンタルオフィス。従業員も在庫も確認できず、実体のないペーパーカンパニーの疑いが濃い。'); bad = true; }
      else if (h.fake && E.rnd() < 0.55 + sk * 0.004) { ls.push('倉庫の在庫や設備の稼働が決算書の数字と合わない。粉飾の疑いが濃い。'); bad = true; }
      else if (h.dark === 'labor' && E.rnd() < 0.75) { ls.push('工場で、未成年とみられる作業員と、外から施錠された寮を見た。強制労働・児童労働の疑いが濃い。'); bad = true; }
      else if (h.dark === 'illegal' && E.rnd() < 0.6) { ls.push('伐採許可や漁獲証明、鉱山の出荷記録を見せるよう求めたが、最後まで出てこなかった。'); bad = true; }
      else if (h.dark === 'front' && E.rnd() < 0.7) { ls.push('倉庫に在庫はなく、届いた荷はその日のうちに別の国へ転送されていた。中継だけの会社だ。'); bad = true; }
      else if (h.dark === 'launder' && E.rnd() < 0.3) { ls.push('事務所に営業の実態がほとんどない。売買のわりに人も物も動いていない。'); bad = true; }
      r = { ls, bad, act: band(E.clamp(h.health + E.ri(-8, 8), 0, 100)) };
      if (p.role === 'S') { r.q = band(E.clamp(h.quality + E.ri(-6, 6), 0, 100)); r.rl = band(E.clamp(h.reliab + E.ri(-6, 6), 0, 100)); }
      p.rel = Math.min(100, p.rel + 5);
      E.grow(s, p.country === 'JP' ? 'credit' : 'lang', 0.6);
    } else if (type === 'comp') {
      r = { hit: h.sanc && E.rnd() < 0.95 ? 'sanc' : h.anti && E.rnd() < 0.95 ? 'anti' : null };
    } else if (type === 'ubo') {
      const ls = []; let bad = false;
      if (h.sanc && E.rnd() < 0.9) { ls.push('株主をたどると、制裁対象に指定された人物が議決権の過半を握っていた。'); bad = true; }
      else if (h.dark === 'front' && E.rnd() < 0.75) { ls.push('名義上の株主の先に、輸出が禁じられた国の企業の関係者が出てきた。'); bad = true; }
      else if (h.dark === 'launder' && E.rnd() < 0.8) { ls.push('租税回避地のペーパーカンパニーが幾重にも重なり、誰が支配しているのか最後まで特定できない。'); bad = true; }
      else if (h.anti && E.rnd() < 0.8) { ls.push('実質的な支配者に、反社会的勢力との関係を指摘されている人物がいる。'); bad = true; }
      else if (h.fraud && E.rnd() < 0.6) { ls.push('株主は名義を貸しているだけの個人で、実際の支配者が見えない。'); bad = true; }
      else ls.push(p.scale >= 4 ? '上場企業または大手グループの傘下。支配関係は明らか。' : '創業家が株式の大半を持つ。不審な点はない。');
      r = { ls, bad };
    } else if (type === 'enduse') {
      const ls = []; let bad = false;
      if (h.dark === 'front' && E.rnd() < 0.85) { ls.push('最終需要者の説明が二転三転した。転売しない旨の誓約書への署名も拒んだ。'); bad = true; }
      else if (h.fraud && E.rnd() < 0.5) { ls.push('買った品を実際に使う当てがある様子がない。'); bad = true; }
      else ls.push('最終需要者と用途を書面で確認した。転売しない旨の誓約書も取れた。');
      r = { ls, bad };
      E.grow(s, 'sales', 0.3);
    } else if (type === 'esg') {
      const ls = []; let bad = false;
      if (h.dark === 'labor' && E.rnd() < 0.9) { ls.push('監査人が、賃金の未払い、旅券の取り上げ、年少者の就労を確認した。強制労働にあたる。'); bad = true; }
      else if (h.dark === 'illegal' && E.rnd() < 0.85) { ls.push('調達元をさかのぼると、許可のない伐採地・漁場・採掘地に行き着いた。'); bad = true; }
      else ls.push(h.quality > 70 ? '労働環境も調達経路も国際基準を満たしている。' : '重大な違反はない。安全設備に軽微な指摘あり。');
      r = { ls, bad };
    }
    r.w = G.week;
    p.inv[type] = r;
    p.unread = true;
    const warn = type === 'comp' ? !!r.hit : type === 'fs' ? !!(r.refused || r.susp) : type === 'agency' ? r.score < 45 : type === 'bank' ? (r.k === 'b' || r.k === 'x') : type === 'registry' ? r.odd : !!r.bad;
    E.wl(p.name + 'の' + D.INV[type].n + 'が届いた' + (warn ? '。気になる点がある' : ''), warn ? 'warn' : 'info', { p: p.id });
    return r;
  };

  E.sevFlag = p => !!((p.inv.comp && p.inv.comp.hit) || (p.inv.visit && p.inv.visit.bad) || (p.inv.ubo && p.inv.ubo.bad) || (p.inv.enduse && p.inv.enduse.bad) || (p.inv.esg && p.inv.esg.bad));
  E.redFlags = function (p) {
    const f = [], i = p.inv;
    if (i.comp && i.comp.hit) f.push(i.comp.hit === 'sanc' ? '制裁リストに該当' : '反社会的勢力との関係');
    if (i.visit && i.visit.bad) f.push('実査で重大な疑義');
    if (i.ubo && i.ubo.bad) f.push('実質的支配者に重大な懸念');
    if (i.enduse && i.enduse.bad) f.push('最終需要者を確認できない');
    if (i.esg && i.esg.bad) f.push('人権・環境の監査で重大な指摘');
    if (i.fs && i.fs.refused) f.push('決算書の開示を拒否');
    if (i.fs && i.fs.susp) f.push('粉飾の疑い');
    if (i.registry && i.registry.odd) f.push('登記に不自然な点');
    if (i.bank && (i.bank.k === 'b' || i.bank.k === 'x')) f.push(i.bank.k === 'b' ? '銀行が回収方針' : '銀行取引の実績なし');
    if (i.rumor && i.rumor.bad) f.push('業界で悪い噂');
    if (i.agency && i.agency.score < 45) f.push('評点が低い');
    return f;
  };

  /* ---------- 与信 ---------- */
  E.reasonableLimit = function (p) {
    const i = p.inv; let base, f = 1;
    if (i.fs && !i.fs.refused) base = Math.max(i.fs.equity * 0.12, i.fs.msales * 0.6, 0);
    else if (i.agency) base = D.SCALE[p.scale].sales[0] * 10000 / 12 * 0.4;
    else base = 300;
    if (i.agency) f *= i.agency.score >= 75 ? 1.3 : i.agency.score >= 60 ? 1 : i.agency.score >= 45 ? 0.6 : i.agency.score >= 30 ? 0.25 : 0.05; else f *= 0.5;
    if (i.bank) f *= { g: 1.15, n: 1, c: 0.6, b: 0.15, x: 0.3 }[i.bank.k];
    if (i.visit) f *= i.visit.bad ? 0 : 1.25;
    if (i.rumor && i.rumor.bad) f *= 0.6;
    if (i.registry && i.registry.odd) f *= 0.4;
    if (i.fs && i.fs.refused) f *= 0.2;
    if (i.fs && i.fs.susp) f *= 0.15;
    if (!i.comp) f *= 0.6; else if (i.comp.hit) f = 0;
    if ((i.ubo && i.ubo.bad) || (i.enduse && i.enduse.bad)) f = 0;
    return Math.round(base * f / 100) * 100;
  };
  E.limitBasis = function (p) {
    const i = p.inv, n = [];
    if (!E.invCount(p)) n.push('調査資料が1つもなく、判断材料がありません。');
    else if (!(i.fs && !i.fs.refused)) n.push('決算書がないため、規模からの概算にとどまります。');
    if (!i.comp) n.push('コンプライアンスチェックが未了です。');
    E.redFlags(p).forEach(t => n.push('懸念: ' + t));
    if (!n.length) n.push('必要な資料はそろっています。');
    return n;
  };
  E.requestLimit = function (pid, rating, limit) {
    const G = E.G, p = E.P(pid); if (!E.pOK(p)) return { ok: false, msg: 'この相手には設定できません' };
    const rk = E.rank(), reas = E.reasonableLimit(p);
    let by;
    if (limit <= rk.limAuth) by = 'self';
    else if (limit <= reas * 1.25) by = 'shinsa';
    else return { ok: false, reas, msg: '審査部が否決しました。あなたの決裁権限(' + E.yen(rk.limAuth) + ')を超える申請は審査部の適正額(' + E.yen(reas) + ')の1.25倍までです。' };
    p.rating = rating; p.limit = limit; p.limW = G.week;
    E.mission('limit');
    return { ok: true, by, reas, warn: by === 'self' && limit > reas * 1.25 };
  };

  /* ---------- 取引してよい相手かの判断 ---------- */
  E.POL_N = { 'new': '未判断', ok: '取引する', cond: '条件付き', no: '取引しない' };
  E.setPolicy = function (pid, v) { const p = E.P(pid); if (!p) return { ok: false }; p.pol = v; return { ok: true }; };
  // 相場とかけ離れて有利な条件を出してくる相手か
  E.tooGood = function (p, cid) {
    const it = p.items.find(i => i.cid === cid) || p.items[0]; if (!it) return false;
    const mf = E.mf(p, it.cid);
    return p.role === 'S' ? (1 - it.f) / mf > 0.1 : (it.f - 1) / mf > 0.082;
  };
  // この商材でこの相手と取引する前に、確かめておくべきなのにまだ確かめていないこと
  E.unknowns = function (p, cid) {
    const k = D.CTRY[p.country], i = p.inv, out = [];
    if (E.invCount(p) === 0) out.push({ t: 'credit', n: '信用調査' });
    if (!i.comp) out.push({ t: 'comp', n: 'コンプライアンスチェック' });
    if (!i.ubo && p.country !== 'JP' && (k.risk >= 3 || E.tooGood(p, cid) || (p.role === 'C' && D.DUAL.includes(cid)))) out.push({ t: 'ubo', n: '実質的支配者の確認' });
    if (!i.enduse && p.role === 'C' && p.country !== 'JP' && D.DUAL.includes(cid)) out.push({ t: 'enduse', n: '最終需要者・用途の確認' });
    if (!i.esg && p.role === 'S' && p.country !== 'JP' && (k.risk >= 3 || E.tooGood(p, cid)) && (D.ESG_L.includes(cid) || D.ESG_I.includes(cid))) out.push({ t: 'esg', n: '人権・環境の監査' });
    return out;
  };

  // 人権・調達に問題のある仕入先に、取引を続ける条件として是正を求める
  E.remedCost = p => 150 * Math.max(1, p.scale);
  E.remediate = function (pid) {
    const G = E.G, p = E.P(pid); if (!E.pOK(p) || p.role !== 'S') return { ok: false, msg: 'この相手には求められません' };
    if (G.tasks.some(t => t.kind === 'remed' && t.pid === pid)) return { ok: false, msg: 'すでに是正を進めさせています' };
    E.sga(E.remedCost(p)); G.tasks.push({ id: G.nid++, kind: 'remed', pid, staffId: null, left: 8 });
    return { ok: true };
  };
  E.finishRemed = function (t) {
    const p = E.P(t.pid); if (!p) return;
    if ((p.h.dark === 'labor' || p.h.dark === 'illegal') && E.rnd() < 0.55) {
      p.h.dark = null; // 本当に直した。まっとうなやり方は高くつくので、値段は上がる
      p.items.forEach(it => { const mf = E.mf(p, it.cid); it.f = +(1 - (1 - E.rf(0.93, 0.965)) * mf).toFixed(4); });
    }
    p.inv.esg = null; p.exposed = null; p.unread = true;
    E.wl(p.name + 'から是正計画の完了報告が届いた。本当に直ったかどうかは、監査をやり直して確かめるしかない', 'info', { p: p.id });
  };

  /* ---------- 関係づくり ---------- */
  E.entCost = p => (p.country === 'JP' ? 15 : 30) * Math.max(1, p.scale - 1);
  E.entertain = function (pid) {
    const G = E.G, p = E.P(pid); if (!E.pOK(p)) return { ok: false, msg: '相手がいません' };
    if (p.cd.ent > G.week) return { ok: false, msg: 'つい最近会ったばかりです(あと' + (p.cd.ent - G.week) + '週)' };
    E.sga(E.entCost(p)); const up = E.ri(4, 7); p.rel = Math.min(100, p.rel + up); p.cd.ent = G.week + 6;
    return { ok: true, up };
  };
  E.dropPartner = function (pid) {
    const G = E.G, p = E.P(pid); if (!p) return { ok: false };
    if (G.deals.some(d => (d.sid === pid || d.cuid === pid) && d.phase !== 'done' && d.phase !== 'cancelled')) return { ok: false, msg: '進行中の案件がある相手は外せません' };
    G.partners = G.partners.filter(x => x.id !== pid);
    G.tasks = G.tasks.filter(t => t.pid !== pid);
    G.props = G.props.filter(x => x.pl.sid !== pid && x.pl.cuid !== pid);
    G.inq = G.inq.filter(x => x.pid !== pid);
    return { ok: true };
  };

  /* ---------- 開拓 ---------- */
  E.PROSPECT = {
    expo: { n: '展示会・見本市に出展',   staff: true,  w: 1, d: '選んだ分野の仕入先・販売先にまとめて出会える。' },
    trip: { n: '現地開拓出張',           staff: true,  w: 2, d: '国を決めて飛び込む。会った相手との関係が最初から深い。' },
    bank: { n: '銀行に紹介を依頼',       staff: false, w: 2, d: '財務のしっかりした先を紹介してもらえる。6週に1回。' },
    ref:  { n: '取引先からの紹介',       staff: false, w: 1, d: '関係50以上の取引先に、同じ国の会社を紹介してもらう。素性が確か。' },
    db:   { n: '企業データベースから営業', staff: true,  w: 1, d: '安くて早いが、当たり外れが大きい。' }
  };
  E.prospectCost = (m, o) => m === 'expo' ? 80 : m === 'trip' ? 60 + E.transit('JP', (o && o.country) || 'JP') * 35 : m === 'db' ? 10 : 0;
  E.startProspect = function (m, o, staffId) {
    const G = E.G, def = E.PROSPECT[m]; o = o || {};
    let s = null;
    if (def.staff) { s = E.S(staffId); if (!s || E.busy(s)) return { ok: false, msg: '手の空いている担当者を選んでください' }; }
    if (m === 'bank' && G.cd.bank > G.week) return { ok: false, msg: '銀行への依頼はあと' + (G.cd.bank - G.week) + '週できません' };
    if (m === 'ref') {
      const p = E.P(o.pid);
      if (!E.pOK(p) || p.rel < 50) return { ok: false, msg: '関係50以上の取引先を選んでください' };
      if (p.cd.ref > G.week) return { ok: false, msg: 'この相手にはあと' + (p.cd.ref - G.week) + '週頼めません' };
      p.cd.ref = G.week + 12;
    }
    if (G.partners.length >= 90) return { ok: false, msg: '取引先リストがいっぱいです。見込みのない先を外してください' };
    if (m === 'bank') G.cd.bank = G.week + 6;
    E.sga(E.prospectCost(m, o));
    G.tasks.push({ id: G.nid++, kind: 'prospect', m, o, staffId: s ? s.id : null, left: def.w });
    E.mission('prospect');
    return { ok: true };
  };
  E.finishProspect = function (t) {
    const s = t.staffId ? E.S(t.staffId) : null, o = t.o || {}, got = [];
    const add = opt => { const p = E.genPartner(opt); if (p) got.push(p); };
    if (t.m === 'expo') {
      const n = 2 + (s && s.st.sales > 55 ? 1 : 0) + (E.rnd() < 0.5 ? 1 : 0);
      for (let i = 0; i < n; i++) add({ cat: o.cat, role: i % 2 ? 'C' : 'S', src: '展示会' });
      E.grow(s, 'sales', 0.6);
    } else if (t.m === 'trip') {
      const n = 2 + (s && s.st.lang > 55 ? 1 : 0);
      for (let i = 0; i < n; i++) add({ country: o.country, rel: E.ri(16, 28) + (s ? Math.round(s.st.lang / 12) : 0), src: '現地出張' });
      E.grow(s, 'lang', 0.8);
    } else if (t.m === 'bank') {
      const n = 1 + (E.rnd() < 0.4 ? 1 : 0);
      for (let i = 0; i < n; i++) add({ role: o.role, cid: o.cid, bias: { health: 13, integ: 8 }, fraudP: 0, rel: E.ri(12, 22), src: '銀行紹介' });
    } else if (t.m === 'ref') {
      const p0 = E.P(o.pid);
      if (p0) add({ country: p0.country, cat: p0.cat, bias: { integ: 15, health: 4 }, fraudP: 0, rel: E.ri(26, 36), src: p0.name + 'の紹介' });
    } else if (t.m === 'db') {
      const n = E.ri(1, 3);
      for (let i = 0; i < n; i++) add({ role: o.role, cid: o.cid, bias: { health: -4, integ: -4 }, src: '飛び込み営業' });
      E.grow(s, 'sales', 0.4);
    }
    if (got.length) E.wl(E.PROSPECT[t.m].n.replace('に出展', '').replace('に紹介を依頼', 'の紹介') + 'で' + got.length + '社と接点ができた: ' + got.map(p => p.name).join('、'), 'good', { tab: 'partners' });
    else E.wl('開拓は空振りに終わった。条件に合う会社が見つからなかった', 'warn');
    return got;
  };
})(typeof window !== 'undefined' ? window : globalThis);
