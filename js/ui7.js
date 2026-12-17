/* 商事の仕事 画面(7) カスタムスタートと編集機能 */
(function () {
  'use strict';
  const D = window.DATA, E = window.E, U = window.U, h = U.h, ic = U.ic, yen = E.yen;
  const roleN = r => (r === 'S' ? '仕入先' : '販売先');
  // 全角で打たれた数字も受け取る
  const z2h = s => String(s == null ? '' : s).replace(/[０-９．－]/g, ch => '0123456789.-'.charAt('０１２３４５６７８９．－'.indexOf(ch))).replace(/[,，\s]/g, '');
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
      row(tile('brief'), '会社とあなた', h(G.company) + ' / ' + E.rank().n + ' / 資金 ' + yen(G.cash), 'edCo') +
      row(tile('people'), '部下', (G.staff.length - 1) + '人。名前と力を書き換える、足す、外す', 'edStaffs') +
      row(tile('partners'), '取引先', G.partners.length + '社。名前や関係を書き換える、新しく足す', 'edPartners') + '</div></section>' +
      '<section class="sh"><h2><span>商いと事業の中身</span>' + ic('box') + '</h2><div>' +
      row(tile('box', 'food'), '商材', D.COMMS.length + '種類' + (m.commNew.length ? '(自作' + m.commNew.length + ')' : '') + (ec ? '。' + ec + '種類を編集済み' : '') + '。値段と値動きを変える、足す', 'edComms') +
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
      fin('不正・違反のリスク(0〜100)', 'comp', fmt(G.comp, 0)) + '</div>' +
      '<div class="xs dim mt8">リスクは、危ない取引や違反を重ねると上がり、年度末の監査で問われる数字。0にすれば、積み上がった分が消える。</div>';
    return { title: '会社とあなた', body: s, foot: '<div class="f1"></div><button class="b go" data-a="edCoSave">' + ic('check') + '保存する</button>' };
  };
  U.act.edCoSave = function () {
    const f = U.formRead(), o = take(f, { company: 's', player: 's', rank: 1, cash: 10000, line: 10000, target: 10000, rep: 1, comp: 1 });
    if (U.done(E.edCompany(o), '保存した')) U.close();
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
      '<h3 class="sec">力 <small>1〜99</small></h3><div class="fgrid c3">' + D.STATS.map(k => fin(D.STAT_N[k], k, s.st[k])).join('') + fin('やる気(0〜100)', 'morale', Math.round(s.morale)) + '</div>' +
      '<div class="xs dim mt8">年俸は、力と年齢から決まり直す。</div>' +
      (s.you ? '' : '<h3 class="sec">外す</h3><button class="b sm red" data-a="edStaffDel" data-id="' + s.id + '">この部下を外す</button><div class="xs dim mt8">抱えていた案件と事業は、あなたが引き取る。進めていた調査や研修は取りやめになる。</div>');
    return { title: s.you ? 'あなた' : '部下', body, foot: '<div class="f1"></div><button class="b go" data-a="edStaffSave" data-id="' + s.id + '">' + ic('check') + '保存する</button>' };
  };
  U.act.edStaffSave = function (d) {
    const f = U.formRead(), map = { name: 's', age: 1, morale: 1 }; D.STATS.forEach(k => { map[k] = 1; });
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
  U.SHEET.edPartner = function (id) {
    const p = E.P(id); if (!p) return null;
    const open = !!U.exp['edh' + id];
    let s = '<div class="fx mb8">' + U.ci(p.items[0] ? p.items[0].cid : D.COMMS[0].id) + '<div class="f1"><b>' + h(p.name) + '</b><div class="xs dim">' + D.CTRY[p.country].n + ' / ' + roleN(p.role) + ' / ' + D.SCALE[p.scale].n + '</div></div></div>' +
      fin('会社の名前', 'name', p.name, { txt: 1, max: 24 }) +
      '<div class="fgrid mt8">' + fin('関係(0〜100)', 'rel', Math.round(p.rel)) + fin('与信の限度額(万円)', 'limit', Math.round(p.limit)) + '</div>' +
      '<h3 class="sec">会社の実態</h3>';
    if (!open) s += '<p class="sm dim mb8">財務や誠実さの本当の数字。ふつうは調査を重ねて少しずつ分かるもので、ここを開くと答えが見えてしまう。</p><button class="b sm" data-a="exp" data-k="edh' + id + '">実態を見て書き換える</button>';
    else {
      const bad = [p.h.fraud && '詐欺', p.h.fake && '粉飾', p.h.sanc && '制裁の対象', p.h.anti && '反社とのつながり', p.h.dark && '裏の顔'].filter(Boolean);
      s += '<div class="fgrid">' + fin('財務の健全さ(1〜99)', 'health', p.h.health) + fin('誠実さ(1〜99)', 'integ', p.h.integ) + fin('品質(1〜99)', 'quality', p.h.quality) + fin('納期の確かさ(1〜99)', 'reliab', p.h.reliab) + '</div>' +
        '<div class="note ' + (bad.length ? 'r' : '') + '">' + (bad.length ? '裏の事情: <b>' + bad.join('、') + '</b>' : '裏の事情はない。') + '</div>' +
        (bad.length ? '<button class="b sm" data-a="edPartnerClean" data-id="' + id + '">裏の事情を消して、まっとうな会社にする</button>' : '');
    }
    return { title: '取引先の編集', body: s, foot: '<div class="f1"></div><button class="b go" data-a="edPartnerSave" data-id="' + id + '">' + ic('check') + '保存する</button>' };
  };
  U.act.edPartnerSave = function (d) {
    const o = take(U.formRead(), { name: 's', rel: 1, limit: 1, health: 1, integ: 1, quality: 1, reliab: 1 });
    if (U.done(E.edPartner(+d.id, o), '保存した')) U.close();
  };
  U.act.edPartnerClean = function (d) { U.done(E.edPartnerClean(+d.id), 'まっとうな会社になった'); U.render(); };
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
      fin('名前', 'n', c.n, { txt: 1, max: 10 }) + '<div class="fgrid mt8">' + fin('基準の値段(ドル / ' + c.unit + ')', 'price', fmt(c.price, 2)) + fin('値動きの大きさ(0.2〜12)', 'vol', fmt(c.vol, 2)) + '</div>' +
      (b && c.edited ? '<div class="note">もとの数字: ' + h(b.n) + '、$' + fmt(b.price, 2) + '、値動き ' + fmt(b.vol, 2) + '</div>' : '') +
      '<div class="xs dim mt8">値段を変えると、いまの市況も同じ割合で動く。進行中の案件には、急な値動きとして効く。</div>' +
      (c.custom ? '<h3 class="sec">消す</h3><button class="b sm red" data-a="edCommDel" data-k="' + id + '">この商材を消す</button><div class="xs dim mt8">消せるのは、扱う取引先も案件も残っていない商材だけ。</div>'
        : c.edited ? '<h3 class="sec">元に戻す</h3><button class="b sm" data-a="edCommDel" data-k="' + id + '">初期の数字に戻す</button>' : '');
    return { title: '商材の編集', body, foot: '<div class="f1"></div><button class="b go" data-a="edCommSave" data-k="' + id + '">' + ic('check') + '保存する</button>' };
  };
  U.act.edCommSave = function (d) { if (U.done(E.edComm(d.k, take(U.formRead(), { n: 's', price: 1, vol: 1 })), '保存した')) U.close(); };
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

  /* ---------- 事業の型 ---------- */
  const MODEL = { lease: '建てて貸す', sale: '建てて売る', ppa: '発電して売る', charter: '造って貸し出す', epc: '請け負って造る' };
  const pjtLine = t => yen(t.cost) + '〜 / 工事 ' + t.build + '週〜' + (t.y != null ? ' / 利回り 年' + fmt(t.y * 100, 2) + '%' : t.mg != null ? ' / 利ざや ' + fmt(t.mg * 100, 1) + '%' : '');
  const pjtForm = function (t, n) {
    return fin('名前', 'n', n, { txt: 1, max: 16, ph: '例: ホテル' }) + '<div class="fgrid mt8">' + fin('小規模の費用(億円)', 'cost', oku(t.cost)) + fin('小規模の工期(週)', 'build', t.build) +
      (t.y != null ? fin('標準の利回り(年・%)', 'y', fmt(t.y * 100, 2)) : t.mg != null ? fin('標準の利ざや(%)', 'mg', fmt(t.mg * 100, 1)) : '') + '</div><div class="mt8"></div>' +
      fsel('扱える役職', 'rank', D.RANKS.slice(1).map(r => [r.id, r.n + 'から']), t.rank) +
      '<div class="xs dim mt8">稼ぎ方は「' + MODEL[t.model] + '」。' + (t.model === 'epc' ? '請負は、受注額が費用の見積りから決まる。' : '') + '規模を大きくすると、費用は2.5倍、6倍、15倍になり、工期も延びる。</div>';
  };
  const pjtTake = f => { const o = take(f, { n: 's', cost: 10000, build: 1, y: 0.01, mg: 0.01, rank: 1 }); return o; };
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
