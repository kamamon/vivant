/* 商事の仕事 画面(7) カスタムスタートと編集機能 */
(function () {
  'use strict';
  const D = window.DATA, E = window.E, U = window.U, h = U.h, ic = U.ic, yen = E.yen;
  const roleN = r => (r === 'S' ? '仕入先' : '販売先');
  // 全角で打たれた数字も受け取る
  const z2h = s => String(s == null ? '' : s).replace(/[０-９]/g, ch => String.fromCharCode(ch.charCodeAt(0) - 0xFEE0)).replace(/[．。]/g, '.').replace(/[－−‐‑–—―ー]/g, '-').replace(/＋/g, '+').replace(/[,，、\s%％]/g, '');
  const pnum = s => parseFloat(z2h(s));
  const fmt = (v, d) => String(+(+v).toFixed(d == null ? 4 : d));
  const oku = v => fmt(v / 10000);
  const fin = (label, key, val, o) => { o = o || {}; return '<label class="xs dim">' + label + '<input type="text"' + (o.txt ? '' : ' inputmode="decimal"') + ' data-f="' + key + '" value="' + h(val == null ? '' : val) + '"' + (o.max ? ' maxlength="' + o.max + '"' : '') + (o.ph ? ' placeholder="' + h(o.ph) + '"' : '') + '></label>'; };
  const fsel = (label, key, opts, cur, c) => '<label class="xs dim">' + label + '<select data-f="' + key + '"' + (c ? ' data-c="' + c + '"' : '') + '>' + opts.map(x => '<option value="' + x[0] + '"' + (String(x[0]) === String(cur) ? ' selected' : '') + '>' + h(x[1]) + '</option>').join('') + '</select></label>';
  const seg = (a, data, arr, cur) => '<div class="seg">' + arr.map(x => '<button class="' + (String(cur) === String(x[0]) ? 'on' : '') + '" data-a="' + a + '" ' + data + ' data-v="' + x[0] + '">' + x[1] + '</button>').join('') + '</div>';
  const tg = (on, a, data, t, sub) => '<button class="card ' + (on ? 'on' : '') + '" data-a="' + a + '" ' + data + ' aria-pressed="' + (on ? 'true' : 'false') + '"><span class="t"><span>' + t + '</span><span class="xs ' + (on ? '' : 'dim') + '">' + (on ? 'オン' : 'オフ') + '</span></span><span class="s">' + sub + '</span></button>';
  const tile = (name, cat) => '<span class="ci c-' + (cat || 'off') + '">' + ic(name) + '</span>';
  U.formRead = function (rootSel) { const out = {}; document.querySelectorAll((rootSel || '.pn .ct') + ' [data-f]').forEach(el => { out[el.dataset.f] = el.value; }); return out; };
  // 入力欄の値を数字で取り出す。空や文字なら、その項目は送らない(もとの値のまま)
  const take = function (f, map) { const o = {}; Object.keys(map).forEach(k => { if (f[k] == null) return; const m = map[k]; if (m === 's') { o[k] = f[k]; return; } const v = pnum(f[k]); if (isFinite(v)) o[k] = v * m; }); return o; };
  const csBlock = function (cs, aSel, aTg) {
    return D.CS_SEL.map(s => '<div class="xs dim mt8 mb8"><b class="sm" style="color:var(--ink)">' + s.n + '</b> ' + s.d + '</div>' + seg(aSel, 'data-k="' + s.k + '"', s.o, cs[s.k])).join('') +
      '<div class="mt12"></div>' + D.CS_TG.map(t => tg(!!cs[t.k], aTg, 'data-k="' + t.k + '"', t.n, t.d)).join('');
  };

  /* ====================================================================
     カスタムスタート
     ==================================================================== */
  U.cst = null;
  U.cstRead = function () {
    const c = U.cst; if (!c) return;
    const f = U.formRead('.start');
    if (f.co != null) c.company = f.co.trim(); if (f.pn != null) c.player = f.pn.trim();
    Object.assign(c, take(f, { cash: 10000, target: 10000, rep: 1, staffN: 1, partners: 1, year: 1 }));
  };
  U.act.cstOpen = function () {
    const co = document.getElementById('co'), pn = document.getElementById('pn'), sr = document.getElementById('sr');
    U.cst = E.customDef(sr ? +sr.value : 1);
    U.cst.company = co ? co.value.trim() : ''; U.cst.player = pn ? pn.value.trim() : '';
    U.render(); window.scrollTo(0, 0);
  };
  U.act.cstBack = function () { U.cst = null; U.render(); window.scrollTo(0, 0); };
  U.chg.cstRank = function (v) { U.cstRead(); const c = U.cst, d = E.customDef(+v); ['rank', 'cash', 'target', 'rep', 'staffN', 'partners'].forEach(k => { c[k] = d[k]; }); U.render(); };
  U.act.cstSet = function (d) { U.cstRead(); U.cst[d.k] = +d.v; U.render(); };
  U.act.cstCs = function (d) { U.cstRead(); U.cst.cs[d.k] = +d.v; U.render(); };
  U.act.cstTg = function (d) { U.cstRead(); U.cst.cs[d.k] = !U.cst.cs[d.k]; U.render(); };
  U.customScreen = function () {
    const c = U.cst;
    return '<div class="start cst"><h1 style="font-size:clamp(28px,9vw,40px)">カスタム<br>スタート</h1><p class="lead">会社とあなたの条件、ゲームの設定を、好きなように決めて始める。始めたあとも、組織タブの「編集」でいつでも変えられる。</p>' +
      '<div class="desk"><h3 class="sec">会社とあなた</h3><div class="fgrid">' +
      '<label for="co">会社の名前<input id="co" type="text" maxlength="12" data-f="co" value="' + h(c.company || '蒼穹商事') + '"></label>' +
      '<label for="pn">あなたの名前<input id="pn" type="text" maxlength="10" data-f="pn" value="' + h(c.player || '') + '"></label></div>' +
      '<label for="cr">着任する役職</label><select id="cr" data-c="cstRank">' + D.RANKS.slice(1).map(r => '<option value="' + r.id + '"' + (r.id === c.rank ? ' selected' : '') + '>' + r.n + '</option>').join('') + '</select>' +
      '<p class="xs" style="margin:4px 0 0;color:var(--ink-2)">役職を選び直すと、下の数字はその役職の標準に戻る。</p>' +
      '<div class="fgrid">' + fin('手元の資金(億円)', 'cash', oku(c.cash)) + fin('年度の利益目標(億円)', 'target', oku(c.target)) +
      fin('評判(0〜100)', 'rep', fmt(c.rep, 0)) + fin('始まりの年(西暦)', 'year', fmt(c.year, 0)) + '</div>' +
      '<label>あなたの力</label>' + seg('cstSet', 'data-k="youLv"', D.CST_YOU.map((x, i) => [i, x[0]]), c.youLv) +
      '<h3 class="sec">部下と取引先</h3><div class="fgrid">' + fin('部下の人数(0〜19)', 'staffN', fmt(c.staffN, 0)) + fin('引き継ぐ取引先(0〜60社)', 'partners', fmt(c.partners, 0)) + '</div>' +
      '<label>部下の力</label>' + seg('cstSet', 'data-k="staffLv"', D.CST_STAFF.map((x, i) => [i, x[0]]), c.staffLv) +
      '<h3 class="sec">ゲームの設定</h3>' + csBlock(c.cs, 'cstCs', 'cstTg') +
      '<button class="b pri blk mt12" data-a="cstGo">この条件で着任する</button><button class="b blk mt8" data-a="cstBack">ふつうの始め方に戻る</button></div>' +
      '<p class="fine">資金が多いほど、昇進のときに増える資金も多くなる。利益目標が高いほど、昇進に求められる利益も大きくなる。</p></div>';
  };
  U.act.cstGo = function () {
    U.cstRead();
    const c = U.cst, co = c.company || '蒼穹商事', pn = c.player || '主人公';
    const G0 = E.newGame({ company: co, player: pn, custom: c }); E.save();
    U.cst = null; U.tab = 'home'; U.sheets = []; U.render(); window.scrollTo(0, 0);
    const on = D.CS_TG.filter(t => G0.cs[t.k]).map(t => t.n).concat(D.CS_SEL.filter(s => G0.cs[s.k] !== E.CS_DEF[s.k]).map(s => s.n + '「' + s.o.find(o => o[0] === G0.cs[s.k])[1] + '」'));
    U.say({ title: '辞令', body: '<p><b>' + h(pn) + '</b> 殿</p><p>' + h(co) + ' ' + D.RANKS[G0.rank].unit + ' ' + D.RANKS[G0.rank].n + 'に任ずる。</p><p class="sm">部下は' + (G0.staff.length - 1) + '人、取引先は' + G0.partners.length + '社。手元の資金は ' + yen(G0.cash) + '、今期の利益目標は ' + yen(G0.target) + '。' + (on.length ? '設定: ' + on.join('、') + '。' : '') + '</p><p class="sm dim">条件は、組織タブの「編集」でいつでも変えられる。週を進めるのは右下のボタン。</p>' });
  };

  /* ====================================================================
     編集タブ
     ==================================================================== */
  const row = (ti, t, s, type, data) => '<button class="row" data-a="open" data-t="' + type + '"' + (data || '') + '>' + ti + '<div class="f1"><div class="t">' + t + '</div><div class="s">' + s + '</div></div>' + ic('go', 'go') + '</button>';
  U.editTab = function () {
    const G = E.G, m = G.mod, cs = G.cs;
    const csOn = D.CS_TG.filter(t => cs[t.k]).length + D.CS_SEL.filter(s => cs[s.k] !== E.CS_DEF[s.k]).length;
    const ec = Object.keys(m.comm).length, ep = Object.keys(m.pjt).length;
    return '<section class="sh"><h2><span>編集</span>' + ic('tools') + '</h2><div class="bd sm dim">会社、部下、取引先、商材、事業の型、ゲームの設定を、いつでも書き換えられる。変えた内容は、この端末のセーブデータに入る。</div></section>' +
      '<section class="sh"><h2><span>会社と人</span>' + ic('people') + '</h2><div>' +
      row(tile('brief'), '会社とあなた', h(G.company) + ' / ' + E.rank().n + ' / 資金 ' + yen(G.cash) + '。為替、知見、海外拠点も', 'edCo') +
      row(tile('people'), '部下', (G.staff.length - 1) + '人。名前、力、伸びしろを書き換える。足す、外す', 'edStaffs') +
      row(tile('partners'), '取引先', G.partners.length + '社。基本、商品、与信、実態、調査を細かく書き換える。足す、消す', 'edPartners') + '</div></section>' +
      '<section class="sh"><h2><span>商いと事業の中身</span>' + ic('box') + '</h2><div>' +
      row(tile('box', 'food'), '商材', D.COMMS.length + '種類' + (m.commNew.length ? '(自作' + m.commNew.length + ')' : '') + (ec ? '。' + ec + '種類を編集済み' : '') + '。値段と値動きを変える、足す', 'edComms') +
      row(tile('helmet', 'bldg'), '進めている事業', (function () { const n = E.G.pjs.filter(p => ['pre', 'build', 'op', 'sell'].includes(p.phase)).length; return n ? n + '件。進み、予算、契約先の力、できあがりを書き換える' : 'いまはない'; })(), 'edPjs') +
      row(tile('crane', 'bldg'), '事業の型', D.PJT.length + '種類' + (m.pjtNew.length ? '(自作' + m.pjtNew.length + ')' : '') + (ep ? '。' + ep + '種類を編集済み' : '') + '。費用・工期・利回りを変える、足す', 'edPjts') + '</div></section>' +
      '<section class="sh"><h2><span>ゲームの設定</span>' + ic('scale') + '</h2><div>' +
      row(tile('scale'), '難しさと解禁', csOn ? '標準から' + csOn + '項目を変えている' : 'すべて標準', 'edCs') + '</div></section>';
  };

  /* ---------- 会社とあなた ---------- */
  U.SHEET.edCo = function () {
    const G = E.G;
    const s = '<div class="fgrid">' + fin('会社の名前', 'company', G.company, { txt: 1, max: 12 }) + fin('あなたの名前', 'player', G.player, { txt: 1, max: 10 }) + '</div>' +
      fsel('役職', 'rank', D.RANKS.slice(1).map(r => [r.id, r.n]), G.rank) +
      '<div class="xs dim mt8">役職を変えると、決裁の枠、借入の枠、扱える商材と事業が、その役職のものになる。</div>' +
      '<h3 class="sec">お金と評価</h3><div class="fgrid">' + fin('手元の資金(億円)', 'cash', oku(G.cash)) + fin('借入の枠(億円)', 'line', oku(G.line)) +
      fin('今年度の利益目標(億円)', 'target', oku(G.target)) + fin('評判(0〜100)', 'rep', fmt(G.rep, 0)) +
      fin('不正・違反のリスク(0〜100)', 'comp', fmt(G.comp, 0)) + fin('累計の純利益(億円)', 'cum', oku(G.cum)) + fin('為替(1ドル=円)', 'fx', fmt(G.fx.r, 2)) + '</div>' +
      '<div class="xs dim mt8">リスクは、危ない取引や違反を重ねると上がり、年度末の監査で問われる数字。累計の純利益は、昇進の審査で見られる。</div>' +
      '<h3 class="sec">分野ごとの知見 <small>0〜20</small></h3><div class="fgrid c3">' + Object.keys(D.CATS).map(c => fin(D.CATS[c].n, 'know_' + c, fmt(G.know[c] || 0, 1))).join('') + '</div>' +
      '<div class="xs dim mt8">取引を重ねると貯まる、分野の経験。高いほど、交渉が通りやすく、書類や検査の見落としが減る。</div>' +
      '<h3 class="sec">海外拠点 <small>押すと、置く・たたむ</small></h3><div class="fx wrap">' + Object.keys(D.REGION).filter(r => E.officeHub(r)).map(r => '<button class="b sm ' + (G.offices[r] ? 'pri' : '') + '" data-a="edOffice" data-k="' + r + '" aria-pressed="' + (G.offices[r] ? 'true' : 'false') + '">' + D.REGION[r] + '</button>').join('') + '</div>' +
      '<div class="xs dim mt8">費用はかからず、役職ごとの数の上限も問わない。拠点のある地域では、開拓出張が安く早くなる。</div>';
    return { title: '会社とあなた', body: s, foot: '<div class="f1"></div><button class="b go" data-a="edCoSave">' + ic('check') + '保存する</button>' };
  };
  U.act.edCoSave = function () {
    const f = U.formRead(), map = { company: 's', player: 's', rank: 1, cash: 10000, line: 10000, target: 10000, rep: 1, comp: 1, cum: 10000, fx: 1 }; Object.keys(D.CATS).forEach(c => { map['know_' + c] = 1; }); const o = take(f, map);
    if (U.done(E.edCompany(o), '保存した')) U.close();
  };

  U.act.edOffice = function (d) { // 打ちかけの入力は先に書き込む
    const f = U.formRead(), map = { company: 's', player: 's', rank: 1, cash: 10000, line: 10000, target: 10000, rep: 1, comp: 1, cum: 10000, fx: 1 }; Object.keys(D.CATS).forEach(c => { map['know_' + c] = 1; });
    E.edCompany(take(f, map)); E.edOffice(d.k, !E.G.offices[d.k]); E.save(); U.render();
  };

  /* ---------- ゲームの設定 ---------- */
  U.SHEET.edCs = function () {
    return { title: 'ゲームの設定', body: '<p class="sm dim mb8">選んだその場で切り替わる。</p>' + csBlock(E.G.cs, 'edCsSet', 'edCsTg') };
  };
  U.act.edCsSet = function (d) { E.edSet(d.k, +d.v); E.save(); U.render(); };
  U.act.edCsTg = function (d) { E.edSet(d.k, !E.G.cs[d.k]); E.save(); U.render(); };

  /* ---------- 部下 ---------- */
  const avg = s => Math.round(D.STATS.reduce((a, k) => a + s.st[k], 0) / D.STATS.length);
  U.SHEET.edStaffs = function () {
    const G = E.G;
    return { title: '部下とあなた', body: '<div style="margin:0 -12px">' + G.staff.map(s => row(tile('user'), h(s.name) + (s.you ? ' <span class="xs dim">(あなた)</span>' : ''), s.age + '歳 / 力の平均 ' + avg(s) + ' / 年俸 ' + yen(s.sal), 'edStaff', ' data-id="' + s.id + '"')).join('') + '</div>',
      foot: '<div class="f1 xs dim">' + G.staff.length + ' / 30人</div><button class="b go" data-a="open" data-t="edStaffNew"' + (G.staff.length >= 30 ? ' disabled' : '') + '>' + ic('plus') + '部下を足す</button>' };
  };
  U.SHEET.edStaff = function (id) {
    const s = E.S(id); if (!s) return null;
    const body = '<div class="fgrid">' + fin('名前', 'name', s.name, { txt: 1, max: 12 }) + fin('年齢', 'age', s.age) + '</div>' +
      '<h3 class="sec">力 <small>1〜99</small></h3><div class="fgrid c3">' + D.STATS.map(k => fin(D.STAT_N[k], k, s.st[k])).join('') + fin('やる気(0〜100)', 'morale', Math.round(s.morale)) + fin('伸びしろ(1〜5)', 'pot', s.pot) + '</div>' +
      '<div class="xs dim mt8">伸びしろが大きいほど、仕事や研修で力が早く伸びる。年俸は、力と年齢から決まり直す。</div>' +
      (s.you ? '' : '<h3 class="sec">外す</h3><button class="b sm red" data-a="edStaffDel" data-id="' + s.id + '">この部下を外す</button><div class="xs dim mt8">抱えていた案件と事業は、あなたが引き取る。進めていた調査や研修は取りやめになる。</div>');
    return { title: s.you ? 'あなた' : '部下', body, foot: '<div class="f1"></div><button class="b go" data-a="edStaffSave" data-id="' + s.id + '">' + ic('check') + '保存する</button>' };
  };
  U.act.edStaffSave = function (d) {
    const f = U.formRead(), map = { name: 's', age: 1, morale: 1, pot: 1 }; D.STATS.forEach(k => { map[k] = 1; });
    if (U.done(E.edStaff(+d.id, take(f, map)), '保存した')) U.close();
  };
  U.act.edStaffDel = function (d) {
    const s = E.S(+d.id); if (!s) return;
    U.say({ kind: 'warn', title: h(s.name) + 'を外す', body: '<p>部署から外す。元には戻せない。</p>', btns: [{ l: 'やめる', a: 'dlgClose' }, { l: '外す', a: 'edStaffDelDo', cls: 'red', d: 'data-id="' + s.id + '"' }] });
  };
  U.act.edStaffDelDo = function (d) { U.dialog = null; if (U.done(E.edStaffDel(+d.id), '部下を外した', 'info')) U.close(); else U.render(); };
  U.SHEET.edStaffNew = function () {
    const body = fin('名前(空なら自動で付く)', 'name', '', { txt: 1, max: 12, ph: '例: 風間 蓮' }) +
      '<div class="fgrid mt8">' + fsel('力', 'base', [[36, '新人'], [50, 'ふつう'], [64, '腕利き'], [78, '精鋭'], [90, '最高峰']], 50) + fin('年齢', 'age', 30) + '</div>' +
      '<div class="xs dim mt8">採用の費用はかからない。役職ごとの人数の上限も問わない。足したあとで、力を1つずつ書き換えられる。</div>';
    return { title: '部下を足す', body, foot: '<div class="f1"></div><button class="b go" data-a="edStaffAdd">' + ic('plus') + '足す</button>' };
  };
  U.act.edStaffAdd = function () {
    const r = E.edStaffAdd(take(U.formRead(), { name: 's', base: 1, age: 1 }));
    if (U.done(r, r.ok ? r.s.name + 'が加わった' : '')) { U.sheets.pop(); U.open('edStaff', r.s.id); }
  };

  /* ---------- 取引先 ---------- */
  U.edq = { role: '', q: '' };
  U.SHEET.edPartners = function () {
    const G = E.G, q = U.edq, kw = q.q.trim();
    const lst = G.partners.filter(p => (!q.role || p.role === q.role) && (!kw || p.name.indexOf(kw) >= 0 || D.CTRY[p.country].n.indexOf(kw) >= 0 || p.items.some(i => D.COMM[i.cid] && D.COMM[i.cid].n.indexOf(kw) >= 0)));
    const body = seg('edqRole', '', [['', 'すべて'], ['S', '仕入先'], ['C', '販売先']], q.role) +
      '<label class="xs dim mt8" style="display:block">名前・国・商材でしぼる<input type="text" data-c="edqQ" value="' + h(q.q) + '" placeholder="例: ベトナム"></label>' +
      '<div style="margin:8px -12px 0">' + (lst.length ? lst.slice(0, 80).map(p => row(U.ci(p.items[0] ? p.items[0].cid : D.COMMS[0].id), h(p.name), D.CTRY[p.country].n + ' / ' + roleN(p.role) + ' / ' + p.items.map(i => D.COMM[i.cid] ? D.COMM[i.cid].n : '').join('・'), 'edPartner', ' data-id="' + p.id + '"')).join('') : '<div class="empty">当てはまる取引先がない。</div>') +
      (lst.length > 80 ? '<div class="empty">ほか' + (lst.length - 80) + '社。しぼり込むと出てくる。</div>' : '') + '</div>';
    return { title: '取引先', body, foot: '<div class="f1 xs dim">' + lst.length + '社</div><button class="b go" data-a="edPartnerNew">' + ic('plus') + '取引先を足す</button>' };
  };
  U.act.edqRole = function (d) { U.edq.role = d.v || ''; U.render(); };
  U.chg.edqQ = function (v) { U.edq.q = v; U.render(); };
  U.edps = {}; // 取引先ごとに、いま開いている編集の区分
  const EDP_SEG = [['base', '基本'], ['items', '商品'], ['credit', '与信'], ['truth', '実態'], ['inv', '調査']];
  const yn = () => [['0', 'なし'], ['1', 'あり']];
  const pctOf = (p, it) => fmt((it.f - 1) * 100, 2);
  // 画面に出ている入力を、取引先に書き込む
  const edpApply = function (id) {
    const p = E.P(id); if (!p) return { ok: false, msg: 'その取引先はもうありません' };
    const f = U.formRead();
    const o = take(f, { name: 's', src: 's', country: 's', scale: 1, founded: 1, sales: 1, growth: 1, rel: 1, limit: 1, rating: 's', pol: 's', status: 's', st_deals: 1, st_late: 1, st_claims: 1, st_overdue: 1, secT: 's', secR: 0.01, health: 1, integ: 1, quality: 1, reliab: 1, trend: 1, dark: 's' });
    ['fraud', 'fake', 'sanc', 'anti'].forEach(k => { if (f[k] != null) o[k] = f[k] === '1'; });
    const r = E.edPartner(id, o);
    if (!r.ok) return r;
    for (const it of p.items.slice()) {
      const x = take(f, { ['pct_' + it.cid]: 1, ['qty_' + it.cid]: 1 }), y = {};
      if (x['pct_' + it.cid] != null) y.pct = x['pct_' + it.cid];
      if (x['qty_' + it.cid] != null) y.qty = x['qty_' + it.cid];
      if (y.pct != null || y.qty != null) E.edItem(id, it.cid, y);
    }
    E.save(); return { ok: true };
  };
  U.SHEET.edPartner = function (id) {
    const G = E.G, p = E.P(id); if (!p) return null;
    const k = D.CTRY[p.country], sg = U.edps[id] || 'base', dd = 'data-id="' + id + '"';
    const dead = p.status === 'bankrupt' || p.status === 'vanished', busy = E.partnerBusy(id);
    const stN = { lead: '候補', active: '取引中', blocked: '取引停止', bankrupt: '倒産', vanished: '失踪' }[p.status] || p.status;
    let s = '<div class="fx mb8">' + U.ci(p.items[0] ? p.items[0].cid : D.COMMS[0].id) + '<div class="f1"><b>' + h(p.name) + '</b> ' + U.chip(stN, dead ? 'k' : p.status === 'active' ? 'g' : '') + '<div class="xs dim">' + k.n + ' / ' + roleN(p.role) + ' / ' + D.SCALE[p.scale].n + '</div></div></div>' +
      '<div class="seg mb8">' + EDP_SEG.map(x => '<button class="' + (sg === x[0] ? 'on' : '') + '" data-a="edpSeg" ' + dd + ' data-v="' + x[0] + '">' + x[1] + '</button>').join('') + '</div>';
    if (sg === 'base') {
      const ks = D.COUNTRIES.filter(c => { const l = E.listOf(c.id, p.role); return p.items.every(i => l.includes(i.cid)); });
      s += fin('会社の名前', 'name', p.name, { txt: 1, max: 24 }) + '<div class="mt8"></div>' +
        (busy ? '<div class="xs dim">国・地域</div><div class="note">' + k.n + '。進行中の案件か長期契約があるあいだは、変えられない。</div>' : fsel('国・地域(扱う商材が成り立つ' + ks.length + 'か国)', 'country', ks.map(c => [c.id, c.n]), p.country)) +
        '<div class="fgrid">' + fsel('規模', 'scale', [1, 2, 3, 4, 5].map(i => [i, D.SCALE[i].n + ' 年商' + D.SCALE[i].sales[0] + '〜' + D.SCALE[i].sales[1] + '億']), p.scale) + fin('年商(億円)', 'sales', fmt(p.fin.sales, 1)) +
        fin('創業の年', 'founded', p.founded) + fin('売上の伸び(年・%)', 'growth', p.fin.growth) +
        fin('関係(0〜100)', 'rel', Math.round(p.rel)) + fin('出会い', 'src', p.src || '', { txt: 1, max: 16 }) + '</div>' +
        '<div class="xs dim mt8">規模を変えると、1回の取引の数量も同じ割合で変わる。年商と創業の年は、決算書や登記簿の調査結果に出る。立場(' + roleN(p.role) + ')は変えられない。</div>' +
        '<h3 class="sec">消す</h3><button class="b sm red" data-a="edPartnerDel" ' + dd + '>この取引先を消す</button><div class="xs dim mt8">案件や契約、調査中の記録が残っている相手は消せない。そのときは「与信」で取引停止にできる。</div>';
    } else if (sg === 'items') {
      s += '<p class="sm dim mb8">' + (p.role === 'S' ? '相場比は、相場よりどれだけ安く売ってくれるか。−5なら相場の5%引き。' : '相場比は、相場よりどれだけ高く買ってくれるか。+5なら相場の5%増し。') + '関係が深まると、ここからさらに少し良くなる。</p>';
      s += p.items.map(function (it) {
        const c = D.COMM[it.cid], q = E.quote(p, it.cid), wait = (it.cd || 0) > G.week;
        return '<div style="padding:8px 0;border-bottom:1px dashed var(--rule-soft)"><div class="fx">' + U.ci(it.cid, 's') + '<div class="f1"><b>' + h(c.n) + '</b> <span class="xs dim num">いまの値 ' + E.usd(q.price) + ' / ' + c.unit + '</span></div>' +
          '<button class="b sm" data-a="edItemDel" ' + dd + ' data-k="' + it.cid + '"' + (p.items.length <= 1 ? ' disabled' : '') + '>外す</button></div>' +
          '<div class="fgrid">' + fin('相場比(%)', 'pct_' + it.cid, pctOf(p, it)) + fin('1回の数量(' + c.unit + ')', 'qty_' + it.cid, it.qty) + '</div>' +
          (wait ? '<div class="fx sb mt8"><span class="xs dim">次の商談まで、あと' + (it.cd - G.week) + '週待たされる。</span><button class="b sm" data-a="edItemCool" ' + dd + ' data-k="' + it.cid + '">待ちをなくす</button></div>' : '') + '</div>';
      }).join('');
      const opts = E.edItemOpts(id);
      s += '<h3 class="sec">商材を足す</h3>' + (p.items.length >= 6 ? '<div class="xs dim">扱う商材は6つまで。</div>' : opts.length ? '<div class="fx" style="align-items:flex-end;gap:8px"><div class="f1">' + fsel(k.n + 'の' + (p.role === 'S' ? '売り手' : '買い手') + 'が扱える商材', 'addCid', opts.map(c => [c.id, D.CATS[c.cat].n + ' / ' + c.n]), opts[0].id) + '</div><button class="b" data-a="edItemAdd" ' + dd + '>' + ic('plus') + '足す</button></div>' : '<div class="xs dim">この国と立場で足せる商材は、もうない。</div>');
    } else if (sg === 'credit') {
      const secs = [['', 'なし']].concat(Object.keys(E.SEC).filter(t => E.SEC[t].role === p.role).map(t => [t, E.SEC[t].n]));
      if (dead) s += '<div class="note r">この会社は' + stN + 'している。</div><button class="b sm mb8" data-a="edPartnerRevive" ' + dd + '>取引できる状態に戻す</button>';
      s += '<div class="fgrid">' + (dead ? '' : fsel('状態', 'status', D.ED_STATUS, p.status)) + fsel('取引の方針', 'pol', Object.keys(E.POL_N).map(x => [x, E.POL_N[x]]), p.pol) +
        fsel('社内の格付', 'rating', [['', 'なし'], ['A', 'A'], ['B', 'B'], ['C', 'C'], ['D', 'D'], ['E', 'E']], p.rating || '') + (dead ? '' : fin('与信の限度額(万円)', 'limit', Math.round(p.limit))) + '</div>' +
        '<div class="xs dim mt8">限度額は、決裁の枠や審査部の適正額を問わずに決まる。適正額の目安は ' + yen(E.reasonableLimit(p)) + '。</div>' +
        '<h3 class="sec">保全</h3><div class="fgrid">' + fsel('取ってある保全', 'secT', secs, p.sec ? p.sec.t : '') + fin('戻る割合(%)', 'secR', p.sec ? fmt(p.sec.r * 100, 0) : '') + '</div>' +
        '<div class="xs dim mt8">' + (p.role === 'S' ? '仕入先には、前払金の返還保証を付けられる。' : '販売先には、連帯保証か担保を付けられる。') + '戻る割合は、焦げ付いたときに取り戻せる分。費用も、相手との交渉もいらない。</div>' +
        '<h3 class="sec">取引の実績</h3><div class="fgrid">' + fin('取引した件数', 'st_deals', p.st.deals) + fin('納期の遅れ(回)', 'st_late', p.st.late) + fin('クレーム(回)', 'st_claims', p.st.claims) + fin('入金の遅れ(回)', 'st_overdue', p.st.overdue) + '</div>';
    } else if (sg === 'truth') {
      if (!U.exp['edh' + id]) s += '<p class="sm dim mb8">財務や誠実さの本当の数字と、裏の事情。ふつうは調査を重ねて少しずつ分かるもので、ここを開くと答えが見えてしまう。</p><button class="b sm" data-a="exp" data-k="edh' + id + '">実態を見て書き換える</button>';
      else {
        const b01 = v => (v ? '1' : '0');
        s += '<div class="fgrid">' + fin('財務の健全さ(1〜99)', 'health', p.h.health) + fin('誠実さ(1〜99)', 'integ', p.h.integ) + fin('品質(1〜99)', 'quality', p.h.quality) + fin('納期の確かさ(1〜99)', 'reliab', p.h.reliab) + fin('業績の向き(−6〜+6)', 'trend', fmt(p.h.trend, 2)) + '</div>' +
          '<div class="xs dim mt8">業績の向きがマイナスだと、財務の健全さが週を追って下がっていく。健全さが尽きると倒産する。</div>' +
          '<h3 class="sec">裏の事情</h3><div class="fgrid">' + fsel('詐欺(金や品を取って消える)', 'fraud', yn(), b01(p.h.fraud)) + fsel('粉飾(決算をよく見せる)', 'fake', yn(), b01(p.h.fake)) + fsel('制裁の対象', 'sanc', yn(), b01(p.h.sanc)) + fsel('反社とのつながり', 'anti', yn(), b01(p.h.anti)) + '</div>' +
          '<div class="mt8"></div>' + fsel('裏の顔(取引はきちんとしているが、関わること自体が危ない)', 'dark', D.ED_DARK[p.role], p.h.dark || '') +
          (p.exposed ? '<div class="note r">この相手との取引で、問題が表に出ている。</div><button class="b sm" data-a="edPartnerHush" ' + dd + '>表に出た問題を消す</button>' : '') +
          '<div class="xs dim mt8">書き換えたあとは、「調査」でやり直すと、調査の結果も新しい実態に合う。</div>' +
          '<h3 class="sec">まとめて直す</h3><button class="b sm" data-a="edPartnerClean" ' + dd + '>裏の事情を消して、まっとうな会社にする</button>';
      }
    } else {
      const ts = D.INV_ORDER.filter(t => E.invApplies(p, t));
      s += '<p class="sm dim mb8">調査の記録を、費用も時間もかけずに書き換える。済ませた調査の結果は、取引先の画面で読める。</p>' +
        '<div class="fx wrap mb8"><button class="b sm" data-a="edInv" ' + dd + ' data-k="*" data-v="1">すべて済ませる</button><button class="b sm" data-a="edInv" ' + dd + ' data-k="*" data-v="0">すべて消す</button></div>' +
        ts.map(t => '<div class="fx sb" style="padding:7px 0;border-bottom:1px dashed var(--rule-soft);gap:8px"><div class="f1"><b class="sm">' + D.INV[t].n + '</b><div class="xs dim">' + (p.inv[t] ? E.dateShort(p.inv[t].w) + 'に入手' : 'まだ調べていない') + '</div></div>' +
          (p.inv[t] ? '<button class="b sm" data-a="edInv" ' + dd + ' data-k="' + t + '" data-v="1">やり直す</button><button class="b sm" data-a="edInv" ' + dd + ' data-k="' + t + '" data-v="0">消す</button>' : '<button class="b sm" data-a="edInv" ' + dd + ' data-k="' + t + '" data-v="1">済ませる</button>') + '</div>').join('');
    }
    return { title: '取引先の編集', body: s, foot: '<button class="b" data-a="edPartnerView" ' + dd + '>ふつうの画面で見る</button><div class="f1"></div><button class="b go" data-a="edPartnerSave" ' + dd + '>' + ic('check') + '保存する</button>' };
  };
  // 区分を切り替える前に、打ちかけの入力を書き込んでおく
  const edpDo = function (id, fn) { const r = edpApply(id); if (!r.ok) { U.tip(r.msg || 'いまはできません', 'warn'); return false; } if (fn) fn(); U.render(); return true; };
  U.act.edpSeg = function (d) { edpDo(+d.id, () => { U.edps[+d.id] = d.v; }); };
  U.act.edPartnerSave = function (d) { const r = edpApply(+d.id); if (U.done(r, '保存した')) U.close(); };
  U.act.edPartnerView = function (d) { edpDo(+d.id, () => U.open('partner', +d.id)); };
  U.act.edPartnerClean = function (d) { edpDo(+d.id, () => U.done(E.edPartnerClean(+d.id), 'まっとうな会社になった')); };
  U.act.edPartnerHush = function (d) { edpDo(+d.id, () => U.done(E.edPartner(+d.id, { exposed: false }), '表に出た問題を消した')); };
  U.act.edPartnerRevive = function (d) { U.done(E.edPartnerRevive(+d.id), '取引できる状態に戻した'); U.render(); };
  U.act.edItemAdd = function (d) { const cid = U.formRead().addCid; edpDo(+d.id, () => U.done(E.edItemAdd(+d.id, cid), '商材を足した')); };
  U.act.edItemDel = function (d) { edpDo(+d.id, () => U.done(E.edItemDel(+d.id, d.k), '商材を外した', 'info')); };
  U.act.edItemCool = function (d) { edpDo(+d.id, () => U.done(E.edItem(+d.id, d.k, { cool: true }), '待ちをなくした')); };
  U.act.edInv = function (d) { U.done(E.edInv(+d.id, d.k, d.v === '1'), d.v === '1' ? '調査を済ませた' : '調査の記録を消した', 'info'); U.render(); };
  U.act.edPartnerDel = function (d) {
    const p = E.P(+d.id); if (!p) return;
    if (E.partnerRefs(p.id)) return U.tip('案件や契約、調査の記録が残っている相手は消せません', 'warn');
    U.say({ kind: 'warn', title: h(p.name) + 'を消す', body: '<p>取引先の一覧から消す。元には戻せない。</p>', btns: [{ l: 'やめる', a: 'dlgClose' }, { l: '消す', a: 'edPartnerDelDo', cls: 'red', d: 'data-id="' + p.id + '"' }] });
  };
  U.act.edPartnerDelDo = function (d) { U.dialog = null; if (U.done(E.edPartnerDel(+d.id), '取引先を消した', 'info')) U.close(); else U.render(); };
  U.edp = null;
  const commOpts = () => D.COMMS.filter(c => E.catOpen(c.cat)).map(c => [c.id, D.CATS[c.cat].n + ' / ' + c.n]);
  U.act.edPartnerNew = function () { const cs = commOpts(); U.edp = { role: 'S', cid: cs[0][0], country: '', scale: 2, ready: true, name: '' }; U.open('edPartnerNew', null); };
  const edpRead = function () { const f = U.formRead(); if (!U.edp) return; if (f.name != null) U.edp.name = f.name; if (f.cid) U.edp.cid = f.cid; if (f.country) U.edp.country = f.country; };
  U.SHEET.edPartnerNew = function () {
    const o = U.edp; if (!o) return null;
    const ks = E.edCountries(o.cid, o.role);
    if (!ks.some(k => k.id === o.country)) o.country = ks.length ? ks[0].id : '';
    const body = '<div class="xs dim mb8">立場</div>' + seg('edpSet', 'data-k="role"', [['S', '仕入先(売り手)'], ['C', '販売先(買い手)']], o.role) +
      '<div class="mt8"></div>' + fsel('扱う商材', 'cid', commOpts(), o.cid, 'edpSel') +
      '<div class="mt8"></div>' + (ks.length ? fsel('国・地域(' + ks.length + ')', 'country', ks.map(k => [k.id, k.n]), o.country, 'edpSel') : '<div class="note w">この商材の' + (o.role === 'S' ? '売り手' : '買い手') + 'がいる国がない。</div>') +
      '<div class="xs dim mt8 mb8">会社の規模</div>' + seg('edpSet', 'data-k="scale"', [1, 2, 3, 4, 5].map(i => [i, D.SCALE[i].n]), o.scale) +
      '<div class="xs dim mt8">小さな国には、大きな会社はできない。</div>' +
      '<div class="mt8"></div>' + fin('会社の名前(空なら自動で付く)', 'name', o.name, { txt: 1, max: 24 }) + '<div class="mt8"></div>' +
      tg(o.ready, 'edpSet', 'data-k="ready"', '調査済み・与信枠つきで足す', 'オンなら、すぐ取引を始められる。オフなら、見つけたばかりの候補として、信用調査から始める。');
    return { title: '取引先を足す', body, foot: '<div class="f1 xs dim">裏の事情のない会社として作る</div><button class="b go" data-a="edPartnerAdd"' + (ks.length ? '' : ' disabled') + '>' + ic('plus') + '足す</button>' };
  };
  U.act.edpSet = function (d) { edpRead(); const o = U.edp; if (d.k === 'ready') o.ready = !o.ready; else if (d.k === 'scale') o.scale = +d.v; else o[d.k] = d.v; U.render(); };
  U.chg.edpSel = function () { edpRead(); U.render(); };
  U.act.edPartnerAdd = function () {
    edpRead();
    const r = E.edPartnerAdd(U.edp);
    if (U.done(r, r.ok ? r.p.name + 'を足した' : '')) { U.edp = null; U.sheets.pop(); U.open('edPartner', r.p.id); }
  };

  /* ---------- 商材 ---------- */
  const commLine = c => '$' + fmt(c.price, 2) + ' / ' + c.unit + '、値動き ' + fmt(c.vol, 2);
  const mark = x => (x.custom ? ' ' + U.chip('自作', 'gr') : x.edited ? ' ' + U.chip('編集済み') : '');
  U.SHEET.edComms = function () {
    const m = E.G.mod;
    let s = '<p class="sm dim">値段は基準の値段(ドル)。市況はこの値段のまわりで動く。値動きは、週ごとの振れの大きさ(1〜4がふつう)。</p>';
    Object.keys(D.CATS).forEach(function (cat) {
      const lst = D.COMMS.filter(c => c.cat === cat); if (!lst.length) return;
      s += '<h3 class="sec">' + D.CATS[cat].n + (E.catOpen(cat) ? '' : ' <small>' + D.RANKS[D.CATS[cat].rank].n + 'から扱える</small>') + '</h3><div style="margin:0 -12px">' + lst.map(c => row(U.ci(c.id), h(c.n) + mark(c), commLine(c), 'edComm', ' data-k="' + c.id + '"')).join('') + '</div>';
    });
    if (Object.keys(m.comm).length || Object.keys(m.pjt).length) s += '<h3 class="sec">元に戻す</h3><button class="b sm" data-a="edDataReset">もとからある商材と事業の型を、すべて初期の数字に戻す</button><div class="xs dim mt8">自作のものは残る。</div>';
    return { title: '商材', body: s, foot: '<div class="f1 xs dim">' + D.COMMS.length + '種類</div><button class="b go" data-a="edCommNew">' + ic('plus') + '商材を足す</button>' };
  };
  U.SHEET.edComm = function (id) {
    const c = D.COMM[id]; if (!c) return null;
    const b = E.baseComm(id), px = E.G.px[id];
    const body = '<div class="fx mb8">' + U.ci(id) + '<div class="f1"><b>' + h(c.n) + '</b>' + mark(c) + '<div class="xs dim">' + D.CATS[c.cat].n + ' / いまの市況 $' + (px ? fmt(px.p, 2) : '—') + ' / ' + c.unit + (c.custom ? ' / ひな形: ' + E.baseComm(c.tpl).n : '') + '</div></div></div>' +
      '<div class="fgrid">' + fin('名前', 'n', c.n, { txt: 1, max: 10 }) + fin('単位', 'unit', c.unit, { txt: 1, max: 4 }) + fin('基準の値段(ドル / ' + c.unit + ')', 'price', fmt(c.price, 2)) + fin('いまの市況(ドル)', 'cur', px ? fmt(px.p, 2) : '') + fin('値動きの大きさ(0.2〜12)', 'vol', fmt(c.vol, 2)) + fin('標準の数量(' + c.unit + ')', 'lot', c.lot) +
      fin('生産にかかる週数', 'lead', c.lead) + fin('品質の難しさ(0〜1)', 'qs', fmt(c.qs, 2)) + fin('運賃の重さ(0〜10)', 'fr', fmt(c.fr, 2)) + '</div>' +
      '<div class="xs dim mt8">標準の数量は、小規模な相手との1回の取引の量。品質の難しさが0.7以上だと、詳しい仕様書と検査が要る商材になる。運賃の重さは、航路1区間あたりの運賃が値段の何%か。</div>' +
      (b && c.edited ? '<div class="note">もとの数字: ' + h(b.n) + '、$' + fmt(b.price, 2) + '、値動き ' + fmt(b.vol, 2) + '</div>' : '') +
      '<div class="xs dim mt8">基準の値段を変えると、いまの市況も同じ割合で動く。いまの市況だけを変えると、そこから基準に向かって戻っていく。進行中の案件には、急な値動きとして効く。</div>' +
      (c.custom ? '<h3 class="sec">消す</h3><button class="b sm red" data-a="edCommDel" data-k="' + id + '">この商材を消す</button><div class="xs dim mt8">消せるのは、扱う取引先も案件も残っていない商材だけ。</div>'
        : c.edited ? '<h3 class="sec">元に戻す</h3><button class="b sm" data-a="edCommDel" data-k="' + id + '">初期の数字に戻す</button>' : '');
    return { title: '商材の編集', body, foot: '<div class="f1"></div><button class="b go" data-a="edCommSave" data-k="' + id + '">' + ic('check') + '保存する</button>' };
  };
  U.act.edCommSave = function (d) { if (U.done(E.edComm(d.k, (function () { const f = U.formRead(), c = D.COMM[d.k], px = E.G.px[d.k], o = take(f, { n: 's', unit: 's', price: 1, vol: 1, lot: 1, lead: 1, qs: 1, fr: 1, cur: 1 }); if (c && px && o.cur != null && (Math.abs(o.cur - +fmt(px.p, 2)) < 1e-9 || (o.price != null && Math.abs(o.price - c.price) > 1e-9))) delete o.cur; return o; })()), '保存した')) U.close(); };
  U.act.edCommDel = function (d) { const r = E.edCommDel(d.k); if (U.done(r, r.reverted ? '初期の数字に戻した' : '商材を消した', 'info')) { if (r.reverted) U.render(); else U.close(); } };
  U.act.edDataReset = function () {
    U.say({ kind: 'warn', title: '初期の数字に戻す', body: '<p>もとからある商材と事業の型の編集を、すべて取り消す。自作のものは残る。</p>', btns: [{ l: 'やめる', a: 'dlgClose' }, { l: '戻す', a: 'edDataResetDo', cls: 'pri' }] });
  };
  U.act.edDataResetDo = function () { U.dialog = null; U.done(E.edDataReset(), '初期の数字に戻した', 'info'); U.render(); };
  U.edc = null;
  const baseComms = () => D.COMMS.filter(c => !c.custom).map(c => [c.id, D.CATS[c.cat].n + ' / ' + E.baseComm(c.id).n]);
  const edcFill = function (tpl) { const t = E.baseComm(tpl); U.edc = { tpl, n: U.edc ? U.edc.n : '', unit: t.unit, price: t.price, vol: t.vol, withPartners: U.edc ? U.edc.withPartners : true }; };
  U.act.edCommNew = function () { U.edc = null; edcFill(D.COMMS[0].id); U.open('edCommNew', null); };
  const edcRead = function () { const f = U.formRead(), o = U.edc; if (!o) return; if (f.n != null) o.n = f.n; if (f.unit != null) o.unit = f.unit; const p = pnum(f.price), v = pnum(f.vol); if (isFinite(p)) o.price = p; if (isFinite(v)) o.vol = v; };
  U.SHEET.edCommNew = function () {
    const o = U.edc; if (!o) return null;
    const t = E.baseComm(o.tpl);
    const body = '<p class="sm dim mb8">もとからある商材を1つ、ひな形に選ぶ。分野、売り手と買い手のいる国、輸送や品質の性質、絵は、ひな形から引き継ぐ。</p>' +
      fsel('ひな形', 'tpl', baseComms(), o.tpl, 'edcTpl') + '<div class="mt8"></div>' + fin('名前', 'n', o.n, { txt: 1, max: 10, ph: '例: カカオ豆' }) +
      '<div class="fgrid c3 mt8">' + fin('単位', 'unit', o.unit, { txt: 1, max: 4 }) + fin('基準の値段(ドル)', 'price', fmt(o.price, 2)) + fin('値動き', 'vol', fmt(o.vol, 2)) + '</div>' +
      '<div class="xs dim mt8">ひな形の' + h(t.n) + 'は、$' + fmt(t.price, 2) + ' / ' + t.unit + '、値動き ' + fmt(t.vol, 2) + '。1件あたりの取引の大きさは、ひな形とほぼ同じ金額になるよう数量を合わせる。</div><div class="mt8"></div>' +
      tg(o.withPartners, 'edcTg', '', '仕入先と販売先を1社ずつ用意する', 'オンなら、足してすぐ商いを組める。オフなら、開拓出張や引き合いで相手が現れるのを待つ。');
    return { title: '商材を足す', body, foot: '<div class="f1"></div><button class="b go" data-a="edCommAdd">' + ic('plus') + '足す</button>' };
  };
  U.chg.edcTpl = function (v) { edcRead(); edcFill(v); U.render(); };
  U.act.edcTg = function () { edcRead(); U.edc.withPartners = !U.edc.withPartners; U.render(); };
  U.act.edCommAdd = function () {
    edcRead();
    const r = E.edCommAdd(U.edc);
    if (U.done(r, r.ok ? U.edc.n.trim() + 'を足した' + (r.made ? '(取引先' + r.made + '社つき)' : '') : '')) { U.edc = null; U.close(); }
  };

  /* ---------- 進めている事業 ---------- */
  const PJ_PH = { pre: '準備中', build: '建設中', op: '運営中', sell: '販売中' };
  const livePjs = () => E.G.pjs.filter(p => PJ_PH[p.phase]);
  U.SHEET.edPjs = function () {
    const lst = livePjs();
    return { title: '進めている事業', body: lst.length ? '<div style="margin:0 -12px">' + lst.map(p => row(U.pjTile(p.sec), h(p.name) + ' ' + U.chip(PJ_PH[p.phase], p.phase === 'build' ? 'gr' : ''), D.PJTM[p.tid].n + ' / ' + yen(p.c0) + (p.phase === 'build' ? ' / 進み ' + p.prog.toFixed(0) + '%' : ''), 'edPj', ' data-id="' + p.id + '"')).join('') + '</div>' : '<div class="empty">進めている事業がない。事業タブで企画を立ち上げると、ここで書き換えられる。</div>' };
  };
  U.SHEET.edPj = function (id) {
    const pj = E.PJ(id); if (!pj) return null;
    const c = pj.con, kn = E.pjKNoun(pj);
    let s = '<div class="fx mb8">' + U.pjTile(pj.sec) + '<div class="f1"><b>' + h(pj.name) + '</b> ' + U.chip(PJ_PH[pj.phase] || pj.phase) + '<div class="xs dim">' + D.PJTM[pj.tid].n + ' / ' + D.CTRY[pj.country].n + '</div></div></div>' + fin('事業の名前', 'name', pj.name, { txt: 1, max: 20 });
    if (pj.phase === 'build') {
      s += '<h3 class="sec">工事</h3><div class="fgrid">' + fin('進み(0〜100%)', 'prog', fmt(pj.prog, 1)) + fin('予算(億円)', 'budget', oku(pj.budget)) + '</div>' +
        '<div class="xs dim mt8">進みを先に送っても、検査の節目は1つずつ通る。100にすると、残りの節目を週に1つずつ通って完成する。</div>' +
        (pj.stop > 0 || pj.rush > 0 ? '<div class="fx sb mt8"><span class="xs dim">' + (pj.stop > 0 ? '工事が止まっている(あと' + pj.stop + '週)。' : '突貫工事の最中(あと' + pj.rush + '週)。') + '</span><button class="b sm" data-a="edPjRestart" data-id="' + id + '">ふつうの工事に戻す</button></div>' : '');
    }
    if (c) s += '<h3 class="sec">' + kn + ' <small>' + h(c.name) + '</small></h3><div class="fgrid">' + fin('財務(1〜99)', 'con_fin', c.fin) + fin('技術(1〜99)', 'con_tech', c.tech) + fin('工程の管理(1〜99)', 'con_sched', c.sched) + fin('安全(1〜99)', 'con_safe', c.safe) + '</div>' +
      '<div class="xs dim mt8">技術は出来ばえと不具合、工程の管理は工事の速さ、安全は事故、財務は途中で倒れるおそれに効く。</div>';
    if (pj.phase === 'op' || pj.phase === 'sell') s += '<h3 class="sec">できあがり</h3><div class="fgrid">' + fin('建物・設備の質(20〜98)', 'q', pj.q) + (pj.phase === 'op' && pj.model === 'lease' ? fin('入居(0〜100%)', 'occ', fmt(pj.occ * 100, 0)) : '') + '</div><div class="xs dim mt8">質が高いほど、収益と売値が上がる。</div>';
    if (pj.phase === 'pre' && !c) s += '<div class="note">準備中の事業で書き換えられるのは名前だけ。契約先が決まると、その力を書き換えられる。</div>';
    return { title: '事業の編集', body: s, foot: '<div class="f1"></div><button class="b go" data-a="edPjSave" data-id="' + id + '">' + ic('check') + '保存する</button>' };
  };
  const pjTake = () => take(U.formRead(), { name: 's', prog: 1, budget: 10000, con_fin: 1, con_tech: 1, con_sched: 1, con_safe: 1, q: 1, occ: 0.01 });
  U.act.edPjSave = function (d) { if (U.done(E.edPj(+d.id, pjTake()), '保存した')) U.close(); };
  U.act.edPjRestart = function (d) { const o = pjTake(); o.restart = true; U.done(E.edPj(+d.id, o), 'ふつうの工事に戻した'); U.render(); };

  /* ---------- 事業の型 ---------- */
  const MODEL = { lease: '建てて貸す', sale: '建てて売る', ppa: '発電して売る', charter: '造って貸し出す', epc: '請け負って造る' };
  const pjtLine = t => yen(t.cost) + '〜 / 工事 ' + t.build + '週〜' + (t.y != null ? ' / 利回り 年' + fmt(t.y * 100, 2) + '%' : t.mg != null ? ' / 利ざや ' + fmt(t.mg * 100, 1) + '%' : '');
  const pjtForm = function (t, n) {
    return fin('名前', 'n', n, { txt: 1, max: 16, ph: '例: ホテル' }) + '<div class="fgrid mt8">' + fin('小規模の費用(億円)', 'cost', oku(t.cost)) + fin('小規模の工期(週)', 'build', t.build) +
      (t.y != null ? fin('標準の利回り(年・%)', 'y', fmt(t.y * 100, 2)) : t.mg != null ? fin('標準の利ざや(%)', 'mg', fmt(t.mg * 100, 1)) : '') +
      (t.cap != null ? fin('売るときの利回り(年・%)', 'cap', fmt(t.cap * 100, 2)) : '') + (t.land != null ? fin('用地にかかる割合(%)', 'land', fmt(t.land * 100, 1)) : '') + '</div><div class="mt8"></div>' +
      fsel('扱える役職', 'rank', D.RANKS.slice(1).map(r => [r.id, r.n + 'から']), t.rank) +
      '<div class="xs dim mt8">稼ぎ方は「' + MODEL[t.model] + '」。' + (t.model === 'epc' ? '請負は、受注額が費用の見積りから決まる。' : '') + '' + (t.cap != null ? '売るときの値段は、年の収益を「売るときの利回り」で割って決まる。小さいほど高く売れる。' : '') + '規模を大きくすると、費用は2.5倍、6倍、15倍になり、工期も延びる。</div>';
  };
  const pjtTake = f => take(f, { n: 's', cost: 10000, build: 1, y: 0.01, mg: 0.01, cap: 0.01, land: 0.01, rank: 1 });
  U.SHEET.edPjts = function () {
    let s = '<p class="sm dim">費用と工期は、小規模のときの数字。数字を変えても、すでに企画した事業は変わらない。</p>';
    D.SECT_ORDER.forEach(function (k) {
      const lst = D.PJT.filter(t => t.sec === k); if (!lst.length) return;
      s += '<h3 class="sec">' + D.SECT[k].n + '</h3><div style="margin:0 -12px">' + lst.map(t => row(U.pjTile(k), h(t.n) + mark(t), pjtLine(t), 'edPjt', ' data-k="' + t.id + '"')).join('') + '</div>';
    });
    return { title: '事業の型', body: s, foot: '<div class="f1 xs dim">' + D.PJT.length + '種類</div><button class="b go" data-a="edPjtNew">' + ic('plus') + '事業の型を足す</button>' };
  };
  U.SHEET.edPjt = function (id) {
    const t = D.PJTM[id]; if (!t) return null;
    const b = E.basePjt(id);
    const body = '<div class="fx mb8">' + U.pjTile(t.sec) + '<div class="f1"><b>' + h(t.n) + '</b>' + mark(t) + '<div class="xs dim">' + D.SECT[t.sec].n + ' / ' + MODEL[t.model] + (t.custom ? ' / ひな形: ' + E.basePjt(t.tpl).n : '') + '</div></div></div>' + pjtForm(t, t.n) +
      (b && t.edited ? '<div class="note">もとの数字: ' + h(b.n) + '、' + pjtLine(b) + '、' + D.RANKS[b.rank].n + 'から</div>' : '') +
      (t.custom ? '<h3 class="sec">消す</h3><button class="b sm red" data-a="edPjtDel" data-k="' + id + '">この事業の型を消す</button><div class="xs dim mt8">この型でつくった事業が記録に残っていると、消せない。</div>'
        : t.edited ? '<h3 class="sec">元に戻す</h3><button class="b sm" data-a="edPjtDel" data-k="' + id + '">初期の数字に戻す</button>' : '');
    return { title: '事業の型の編集', body, foot: '<div class="f1"></div><button class="b go" data-a="edPjtSave" data-k="' + id + '">' + ic('check') + '保存する</button>' };
  };
  U.act.edPjtSave = function (d) { if (U.done(E.edPjt(d.k, pjtTake(U.formRead())), '保存した')) U.close(); };
  U.act.edPjtDel = function (d) { const r = E.edPjtDel(d.k); if (U.done(r, r.reverted ? '初期の数字に戻した' : '事業の型を消した', 'info')) { if (r.reverted) U.render(); else U.close(); } };
  U.edt = null;
  const basePjts = () => D.PJT.filter(t => !t.custom).map(t => [t.id, D.SECT[t.sec].n + ' / ' + E.basePjt(t.id).n]);
  U.act.edPjtNew = function () { U.edt = { tpl: D.PJT[0].id, n: '' }; U.open('edPjtNew', null); };
  U.SHEET.edPjtNew = function () {
    const o = U.edt; if (!o) return null;
    const t = E.basePjt(o.tpl);
    const body = '<p class="sm dim mb8">もとからある型を1つ、ひな形に選ぶ。業種、稼ぎ方、着工までの段取り、検査の節目、できる国は、ひな形から引き継ぐ。</p>' +
      fsel('ひな形', 'tpl', basePjts(), o.tpl, 'edtTpl') + '<div class="mt8"></div>' + pjtForm(t, o.n);
    return { title: '事業の型を足す', body, foot: '<div class="f1"></div><button class="b go" data-a="edPjtAdd">' + ic('plus') + '足す</button>' };
  };
  U.chg.edtTpl = function (v) { const f = U.formRead(); U.edt = { tpl: v, n: f.n || '' }; U.render(); };
  U.act.edPjtAdd = function () {
    const f = U.formRead(), o = pjtTake(f); o.tpl = U.edt.tpl;
    const r = E.edPjtAdd(o);
    if (U.done(r, r.ok ? '事業の型を足した。事業タブの企画に出てくる' : '')) { U.edt = null; U.close(); }
  };
})();
