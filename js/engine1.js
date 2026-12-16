/* 商事ゲーム エンジン(1) 基盤・市況・取引先・信用調査・与信・開拓 */
(function (root) {
  'use strict';
  const D = root.DATA;
  const E = root.E = {};
  E.G = null;
  E.KEY = 'shoji_save_v1';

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

  E.date = function (w) {
    w = w == null ? E.G.week : w;
    const fy = Math.floor(w / 48), wi = ((w % 48) + 48) % 48, mi = Math.floor(wi / 4);
    return { fy, wi, month: ((mi + 3) % 12) + 1, year: D.START_YEAR + fy + (mi >= 9 ? 1 : 0), wom: wi % 4 + 1, q: Math.floor(wi / 12) + 1 };
  };
  E.dateStr = w => { const d = E.date(w); return d.year + '年' + d.month + '月 第' + d.wom + '週'; };
  E.dateShort = w => { const d = E.date(w); return d.month + '月' + d.wom + '週'; };
  E.fyLabel = fy => (D.START_YEAR + (fy == null ? E.date().fy : fy)) + '年度';

  E.P = id => E.G.partners.find(p => p.id === id);
  E.S = id => E.G.staff.find(s => s.id === id);
  E.DL = id => E.G.deals.find(d => d.id === id);
  E.rank = () => D.RANKS[E.G.rank];
  E.catOpen = cat => D.CATS[cat].rank <= E.G.rank;
  E.pOK = p => p && (p.status === 'lead' || p.status === 'active');

  E.transit = function (a, b) {
    if (a === b) return 1;
    const A = D.CTRY[a], B = D.CTRY[b];
    let dx = Math.abs(A.x - B.x); dx = Math.min(dx, 100 - dx);
    let w = Math.max(1, Math.round(Math.hypot(dx, Math.abs(A.y - B.y)) / 11));
    if (A.inland) w++; if (B.inland) w++;
    return w;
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
      E.wl('新任課長の手引きをすべて達成。本部から特別予算300万円が出た', 'good');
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
      s.p *= Math.exp(c.vol / 100 * E.gauss() + 0.05 * Math.log(s.b / s.p));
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
    const G = E.G; let name, tries = 0;
    do {
      if (country === 'JP') name = E.pick(D.JP_PRE) + E.pick(D.JP_SUF_C[cid] || D.JP_SUF[cat]);
      else if (country === 'ZK') name = E.pick(D.F_PRE.ZK) + E.pick(D.ZK_SUF[cat]) + E.pick(D.ZK_END);
      else name = E.pick(D.F_PRE[country]) + '・' + E.pick(D.F_SUF_C[cid] || D.F_SUF[cat]);
      tries++;
    } while (tries < 40 && G.partners.some(p => p.name === name));
    return name;
  };

  E.genPartner = function (o) {
    o = o || {}; const G = E.G;
    let role = o.role || (E.rnd() < 0.5 ? 'S' : 'C');
    let country = o.country, cid = o.cid;
    const listOf = (k, r) => (r === 'S' ? D.CTRY[k].sells : D.CTRY[k].buys);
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
    if (!country) {
      const cands = D.COUNTRIES.filter(k => listOf(k.id, role).includes(cid));
      if (!cands.length) return null;
      country = cands[E.wpick(cands.map(k => (k.id === 'JP' ? 3 : 1)))].id;
    }
    const k = D.CTRY[country], c0 = D.COMM[cid], b = o.bias || {};
    const scale = o.scale || (E.wpick(D.SCALE_W[G.rank]) + 1);
    const fraudP = o.clean ? 0 : (o.fraudP != null ? o.fraudP : 0.025 + 0.015 * Math.max(0, k.risk - 2));
    const fraud = scale <= 2 && E.rnd() < fraudP;
    let health = E.clamp(Math.round(62 + 17 * E.gauss() + (b.health || 0) - (k.risk - 1) * 3), 4, 98);
    let integ = E.clamp(Math.round(72 + 18 * E.gauss() + (b.integ || 0) - (k.risk - 1) * 4), 3, 99);
    if (o.health != null) health = o.health;
    if (fraud) { health = E.ri(10, 35); integ = E.ri(3, 20); }
    const quality = E.clamp(Math.round(66 + 15 * E.gauss()), 15, 98);
    const reliab = E.clamp(Math.round(66 + 16 * E.gauss()), 12, 98);
    const fake = !fraud && !o.clean && health < 48 && E.rnd() < 0.45;
    if (fake) integ = Math.max(5, integ - 15);
    const sanc = !fraud && !o.clean && E.rnd() < (k.risk >= 4 ? 0.05 : k.risk === 3 ? 0.015 : 0.003);
    const anti = !fraud && !sanc && !o.clean && E.rnd() < (country === 'JP' ? 0.02 : 0.01);

    const lst = listOf(country, role).filter(id => E.catOpen(D.COMM[id].cat));
    const ids = [cid];
    const same = lst.filter(id => id !== cid && D.COMM[id].cat === c0.cat);
    const other = lst.filter(id => id !== cid && D.COMM[id].cat !== c0.cat);
    if (same.length && E.rnd() < 0.55) ids.push(E.pick(same));
    if (scale >= 3 && other.length && E.rnd() < 0.4) ids.push(E.pick(other));
    const items = ids.map(id => {
      const c = D.COMM[id], mf = D.CATS[c.cat].mf * D.SCALE_MF[scale]; let f;
      if (role === 'S') { f = E.rf(0.915, 0.975) - Math.max(0, 55 - health) * 0.0008 + (quality > 80 ? 0.01 : 0); if (fraud) f = E.rf(0.84, 0.885); f = 1 - (1 - f) * mf; }
      else { f = E.rf(1.02, 1.075) + Math.max(0, 55 - health) * 0.0006; if (fraud) f = E.rf(1.10, 1.15); f = 1 + (f - 1) * mf; }
      return { cid: id, f: +f.toFixed(4), qty: E.niceQty(c.lot * D.SCALE[scale].m * E.rf(0.75, 1.3)) };
    });
    const sr = D.SCALE[scale].sales;
    const sales = Math.exp(E.rf(Math.log(sr[0]), Math.log(sr[1])));
    const yr = E.date().year;
    let founded = yr - E.ri(4, 70);
    if (fraud) founded = E.rnd() < 0.3 ? yr - E.ri(20, 40) : yr - E.ri(0, 2);
    const p = {
      id: G.nid++, name: E.genName(country, c0.cat, cid), country, role, scale, cat: c0.cat, items,
      h: { health, integ, quality, reliab, fraud, fake, sanc, anti,
        trend: o.trend != null ? o.trend : +(E.rf(-2.2, 1.6) + (fake ? -1.5 : 0)).toFixed(2),
        stage: fraud && role === 'C' && E.rnd() < 0.5 ? 1 : 0 },
      fin: { sales: +sales.toFixed(1), growth: E.clamp(Math.round(E.gauss() * 3 + (health - 55) / 12), -8, 10) },
      founded, rel: o.rel != null ? o.rel : E.ri(5, 18),
      inv: { agency: null, fs: null, registry: null, bank: null, rumor: null, visit: null, comp: null },
      rating: null, limit: 0, limW: null,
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
    else f = (it.f + c.fr * 3 / 100) * (1 + p.rel * 0.0002 * mf) * (1 + sp * mf);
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
  E.invCount = p => D.INV_ORDER.filter(k => k !== 'comp' && p.inv[k]).length;
  E.invAge = function (p) { let last = -9999; D.INV_ORDER.forEach(k => { if (k !== 'comp' && p.inv[k] && p.inv[k].w > last) last = p.inv[k].w; }); return E.G.week - last; };

  E.startInv = function (pid, type, staffId) {
    const G = E.G, p = E.P(pid), def = D.INV[type];
    if (!E.pOK(p)) return { ok: false, msg: 'この相手は調査できません' };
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
      const cap = h.fraud ? E.ri(1, 5) * 100 : Math.max(100, Math.round(p.fin.sales * 10000 * E.rf(0.01, 0.06) / 100) * 100);
      const chg = h.fraud ? E.ri(3, 6) : h.integ < 40 ? E.ri(1, 4) : E.ri(0, 1);
      const re = h.fraud ? 'レンタルオフィス(自社物件なし)' : h.health > 60 ? '本社は自社所有。担保余力あり' : h.health > 35 ? '本社は自社所有。銀行の担保設定あり' : '賃借、または多重に担保設定';
      const renamed = h.fraud ? E.rnd() < 0.7 : false;
      const age = E.date().year - p.founded;
      r = { founded: p.founded, cap, chg, re, renamed, odd: (age <= 2 && cap < 1000) || chg >= 3 || renamed };
    } else if (type === 'bank') {
      let lv = h.health >= 65 ? 0 : h.health >= 45 ? 1 : h.health >= 28 ? 2 : 3;
      if (h.fake && lv > 0 && E.rnd() < 0.4) lv--;
      r = { k: h.fraud ? 'x' : ['g', 'n', 'c', 'b'][lv] };
    } else if (type === 'rumor') {
      const sk = s ? s.st.sales : 40, hit = pr => E.rnd() < pr * (0.6 + sk / 150), ls = []; let bad = false;
      if (h.health < 40 && hit(0.8)) { ls.push('支払いの遅れが出始めているとの声'); bad = true; }
      if (h.integ < 40 && hit(0.75)) { ls.push('約束を守らない、担当者がよく替わるとの評判'); bad = true; }
      if (h.fraud && hit(0.85)) { ls.push('同業者の間に実体を知る者がいない'); bad = true; }
      if (h.anti && hit(0.65)) { ls.push('反社会的勢力との関係を指摘する声がある'); bad = true; }
      if (p.role === 'S' && h.quality < 45 && hit(0.75)) { ls.push('品質クレームが多いとの噂'); bad = true; }
      if (p.role === 'S' && h.reliab < 45 && hit(0.75)) { ls.push('納期遅れの常習との噂'); bad = true; }
      if (!ls.length) ls.push(h.health > 70 && h.integ > 70 ? '業界での評判は良好。堅実な経営との声' : '特筆すべき悪評は聞かれなかった');
      r = { ls, bad };
      E.grow(s, 'sales', 0.4);
    } else if (type === 'visit') {
      const sk = s ? s.st.credit * 0.6 + (p.country === 'JP' ? 50 : s.st.lang) * 0.4 : 40, ls = []; let bad = false;
      if (h.fraud && E.rnd() < 0.92) { ls.push('登記上の住所はレンタルオフィス。従業員も在庫も確認できず、実体のないペーパーカンパニーの疑いが濃い。'); bad = true; }
      else if (h.fake && E.rnd() < 0.55 + sk * 0.004) { ls.push('倉庫の在庫や設備の稼働が決算書の数字と合わない。粉飾の疑いが濃い。'); bad = true; }
      r = { ls, bad, act: band(E.clamp(h.health + E.ri(-8, 8), 0, 100)) };
      if (p.role === 'S') { r.q = band(E.clamp(h.quality + E.ri(-6, 6), 0, 100)); r.rl = band(E.clamp(h.reliab + E.ri(-6, 6), 0, 100)); }
      p.rel = Math.min(100, p.rel + 5);
      E.grow(s, p.country === 'JP' ? 'credit' : 'lang', 0.6);
    } else if (type === 'comp') {
      r = { hit: h.sanc && E.rnd() < 0.95 ? 'sanc' : h.anti && E.rnd() < 0.95 ? 'anti' : null };
    }
    r.w = G.week;
    p.inv[type] = r;
    p.unread = true;
    const warn = type === 'comp' ? !!r.hit : type === 'fs' ? !!(r.refused || r.susp) : type === 'agency' ? r.score < 45 : type === 'bank' ? (r.k === 'b' || r.k === 'x') : type === 'registry' ? r.odd : !!r.bad;
    E.wl(p.name + 'の' + D.INV[type].n + 'が届いた' + (warn ? '。気になる点がある' : ''), warn ? 'warn' : 'info', { p: p.id });
    return r;
  };

  E.sevFlag = p => !!((p.inv.comp && p.inv.comp.hit) || (p.inv.visit && p.inv.visit.bad));
  E.redFlags = function (p) {
    const f = [], i = p.inv;
    if (i.comp && i.comp.hit) f.push(i.comp.hit === 'sanc' ? '制裁リストに該当' : '反社会的勢力との関係');
    if (i.visit && i.visit.bad) f.push('実査で重大な疑義');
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
