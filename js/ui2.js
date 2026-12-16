/* 商事の仕事 画面(2) 取引先・信用調査・与信・開拓 */
(function () {
  'use strict';
  const D = window.DATA, E = window.E, U = window.U, h = U.h, ic = U.ic, yen = E.yen;
  U.lim = {}; U.pro = { m: 'expo' };
  const LIMITS = [0, 500, 1000, 1500, 2000, 3000, 4000, 5000, 7000, 10000, 15000, 20000, 30000, 50000, 70000, 100000, 150000, 200000, 300000, 500000, 700000, 1000000, 2000000, 5000000];
  const snap = v => LIMITS.filter(x => x <= v).pop() || 0;
  const roleN = r => (r === 'S' ? '仕入先' : '販売先');
  U.rm = r => '<span class="rm ' + r + '">' + (r === 'S' ? '仕' : '販') + '</span>';

  /* ---------- 担当者を選ぶ ---------- */
  U.pickStaff = function (o) { U.pickCtx = o; U.open('pick', null); };
  U.SHEET.pick = function () {
    const G = E.G, o = U.pickCtx || {};
    let s = '<p class="sm dim mb8">' + h(o.note || '手の空いている社員から選ぶ。') + '</p>';
    s += G.staff.map(st => {
      const t = E.busy(st);
      return '<button class="card" data-a="pick" data-id="' + st.id + '"' + (t ? ' disabled' : '') + '><span class="t"><span>' + h(st.name) + (st.you ? '(あなた)' : '') + '</span>' + (o.stat ? '<span class="num">' + D.STAT_N[o.stat] + ' ' + st.st[o.stat] + '</span>' : '') + '</span><span class="s">' + (t ? E.taskLabel(t) + 'で不在' + E.taskLeft(t) : '担当案件 ' + E.load(st) + ' / ' + E.cap(st) + '件') + '</span></button>';
    }).join('');
    return { title: o.title || '担当者を選ぶ', body: s };
  };
  U.act.pick = function (d) { const o = U.pickCtx; U.sheets.pop(); U.pickCtx = null; if (o && o.cb) o.cb(+d.id); else U.render(); };

  /* ---------- 取引先タブ ---------- */
  U.TABS.partners = function () {
    const G = E.G, f = U.sub.partners;
    const all = G.partners.filter(p => E.pOK(p));
    const warnOf = p => !E.pOK(p) || E.redFlags(p).length > 0 || (p.alert && G.week - p.alert.w < 12);
    let list = f === 'S' ? all.filter(p => p.role === 'S') : f === 'C' ? all.filter(p => p.role === 'C') : f === 'warn' ? G.partners.filter(warnOf) : all;
    list = list.slice().sort((a, b) => (b.unread ? 2 : 0) + (b.isNew ? 1 : 0) - (a.unread ? 2 : 0) - (a.isNew ? 1 : 0) || (a.role < b.role ? 1 : a.role > b.role ? -1 : 0) || b.rel - a.rel);
    let s = '<button class="b go blk mb8" data-a="open" data-t="prospect">' + ic('search') + '新しい取引先を開拓する</button>';
    const seg = [['all', 'すべて ' + all.length], ['S', '仕入先'], ['C', '販売先'], ['warn', '要注意']];
    s += '<div class="seg mat">' + seg.map(x => '<button class="' + (f === x[0] ? 'on' : '') + '" data-a="sub" data-t="partners" data-v="' + x[0] + '">' + x[1] + '</button>').join('') + '</div>';
    const run = G.tasks.filter(t => t.kind === 'prospect');
    if (run.length) s += '<section class="sh"><div>' + run.map(t => { const st = t.staffId ? E.S(t.staffId) : null; return '<div class="row"><span class="dim">' + ic('clock') + '</span><div class="f1 sm">' + E.PROSPECT[t.m].n + (st ? '(' + h(st.name) + ')' : '') + '</div><span class="xs dim num">あと' + t.left + '週</span></div>'; }).join('') + '</div></section>';
    if (!list.length) return s + '<section class="sh"><div class="empty">' + (f === 'warn' ? '要注意の相手はいない。' : '当てはまる取引先がいない。開拓に出よう。') + '</div></section>';
    s += '<section class="sh"><div>' + list.map(p => {
      const rf = E.redFlags(p).length, nInv = E.G.tasks.filter(t => t.kind === 'inv' && t.pid === p.id).length, ch = [];
      if (!E.pOK(p)) ch.push(U.chip(p.status === 'bankrupt' ? '倒産' : p.status === 'vanished' ? '失踪' : '取引停止', 'r'));
      if (p.unread) ch.push(U.chip('報告あり', 'k')); else if (p.isNew) ch.push(U.chip('新規', 'gr'));
      if (p.sp && p.sp.until >= G.week) ch.push(U.chip('引き合い', 'g'));
      if (nInv) ch.push(U.chip('調査中'));
      if (rf) ch.push(U.chip('懸念 ' + rf, 'w'));
      if (p.pol === 'no') ch.push(U.chip('取引しない', 'k')); else if (p.pol === 'cond') ch.push(U.chip('条件付き'));
      return '<button class="row" data-a="open" data-t="partner" data-id="' + p.id + '">' + U.rm(p.role) + '<div class="f1"><div class="t">' + h(p.name) + '</div><div class="s">' + U.ctry(p.country) + ' ' + D.SCALE[p.scale].n + ' / ' + p.items.map(i => D.COMM[i.cid].n).join('・') + '</div><div class="fx wrap" style="gap:4px;margin-top:3px">' + ch.join('') + '<span class="xs dim">関係</span>' + U.meter(p.rel).replace('class="mtr', 'style="max-width:70px" class="mtr') + '</div></div>' +
        '<div class="rt"><div class="mi b6" style="font-size:20px;line-height:1.1">' + (p.rating || '−') + '</div><div class="xs dim num">' + (p.limit ? yen(p.limit) : '限度なし') + '</div></div></button>';
    }).join('') + '</div></section>';
    return s;
  };

  /* ---------- 取引先の詳細 ---------- */
  function invBlock(p, type) {
    const G = E.G, def = D.INV[type], r = p.inv[type], run = E.invRunning(p, type), key = p.id + ':' + type, ok = E.pOK(p);
    const cost = E.invCost(p, type), wk = E.invWeeks(p, type);
    let stt = '', body = '', warn = false;
    if (r) {
      const age = G.week - r.w;
      stt = '<span class="xs ' + (age > 48 ? 'w' : 'dim') + ' num">' + (age <= 0 ? '今週' : age + '週前') + '</span>';
      if (type === 'agency') { warn = r.score < 45; body = '評点 <b class="num">' + r.score + '</b>(' + r.grade + ') / 支払振り ' + r.pay + (r.note ? '<br><span class="w">' + r.note + '</span>' : ''); }
      else if (type === 'fs') {
        if (r.refused) { warn = true; body = '<span class="r">決算書の開示を断られた。</span>隠したい事情があると見るべきだ。'; }
        else {
          const y = r.yrs[2]; warn = r.susp;
          body = '自己資本比率 <b class="num">' + y.eqr.toFixed(0) + '%</b> / 営業利益率 <b class="num">' + (y.op / y.sales * 100).toFixed(1) + '%</b> / 借入は月商の <b class="num">' + y.dm.toFixed(1) + '</b>か月分' +
            '<ul class="pl sm">' + r.cm.map(c => '<li>' + h(c) + '</li>').join('') + '</ul>' + (r.by ? '<div class="xs dim">分析: ' + h(r.by) + '</div>' : '');
          if (U.exp[key]) {
            const row = (n, f) => '<tr><td class="lb">' + n + '</td>' + r.yrs.map(f).map(v => '<td>' + v + '</td>').join('') + '</tr>';
            body += '<table class="tb mt8"><tr><th></th><th>2期前</th><th>前期</th><th>直近</th></tr>' +
              row('売上高', v => yen(v.sales)) + row('営業利益', v => yen(v.op)) + row('純利益', v => yen(v.np)) + row('営業CF', v => '<span class="' + (v.ocf < 0 ? 'r' : '') + '">' + yen(v.ocf) + '</span>') +
              row('総資産', v => yen(v.ta)) + row('純資産', v => yen(v.eq)) + row('有利子負債', v => yen(v.debt)) +
              row('自己資本比率', v => v.eqr.toFixed(1) + '%') + row('流動比率', v => v.cur.toFixed(0) + '%') + row('売上債権(月商比)', v => v.arm.toFixed(1) + 'か月') + '</table>' +
              '<div class="xs dim mt8">見るところ: 利益が出ているのに営業CFが赤字続き、売上債権が月商の4か月を超える、は粉飾の典型。自己資本比率10%未満、借入が月商6か月超は資金繰りの危険信号。</div>';
          }
          body += '<button class="b sm mt8" data-a="exp" data-k="' + key + '">' + (U.exp[key] ? '3期の数字を閉じる' : '3期の数字を見る') + '</button>';
        }
      } else if (type === 'registry') { warn = r.odd; body = '設立 ' + r.founded + '年 / 資本金 ' + yen(r.cap) + ' / 役員の変更 3年で' + r.chg + '回' + (r.renamed ? ' / <span class="w">最近、商号を変更</span>' : '') + '<br>' + r.re + (r.odd ? '<br><span class="w">業歴・役員・所在地に不自然な点がある。</span>' : ''); }
      else if (type === 'bank') { warn = r.k === 'b' || r.k === 'x' || r.k === 'c'; body = E.BANK_T[r.k]; }
      else if (type === 'rumor') { warn = r.bad; body = '<ul class="pl">' + r.ls.map(l => '<li>' + h(l) + '</li>').join('') + '</ul>'; }
      else if (type === 'visit') { warn = r.bad; body = (r.ls.length ? '<ul class="pl">' + r.ls.map(l => '<li class="r">' + h(l) + '</li>').join('') + '</ul>' : '') + '事業の活気 <b>' + r.act + '</b>' + (r.q ? ' / 品質管理 <b>' + r.q + '</b> / 納期管理 <b>' + r.rl + '</b>' : '') + '<span class="xs dim">(A〜Eの5段階)</span>'; }
      else if (type === 'ubo' || type === 'enduse' || type === 'esg') { warn = r.bad; body = '<ul class="pl">' + r.ls.map(l => '<li class="' + (r.bad ? 'r' : '') + '">' + h(l) + '</li>').join('') + '</ul>'; }
      else if (type === 'comp') { warn = !!r.hit; body = r.hit ? '<span class="r b6">該当あり: ' + (r.hit === 'sanc' ? '制裁リスト' : '反社会的勢力の関係先') + '</span>。取引してはならない。' : '該当なし'; }
    }
    let act = '';
    if (run) { const st = run.staffId ? E.S(run.staffId) : null; act = '<span class="xs dim">調査中 あと' + run.left + '週' + (st ? '(' + h(st.name) + ')' : '') + '</span>'; }
    else if (ok) act = '<button class="b sm ' + (r ? '' : 'pri') + '" data-a="inv" data-pid="' + p.id + '" data-type="' + type + '">' + (r ? '取り直す' : '依頼する') + '<span class="num" style="font-weight:400">' + (cost ? yen(cost) : '無料') + '・' + (wk ? wk + '週' : '即日') + '</span></button>';
    return '<div style="padding:9px 0;border-bottom:1px dashed var(--rule-soft)"><div class="fx sb"><div class="f1"><b class="' + (warn ? 'r' : '') + '">' + def.n + '</b> ' + stt + '</div>' + act + '</div>' + (r ? '<div class="sm mt8">' + body + '</div>' : '<div class="xs dim">' + def.d + (def.staff ? ' 担当者が必要。' : '') + '</div>') + '</div>';
  }

  U.SHEET.partner = function (pid) {
    const G = E.G, p = E.P(pid); if (!p) return null;
    p.unread = false; p.isNew = false;
    const k = D.CTRY[p.country], ok = E.pOK(p), rk = E.rank();
    let s = '';
    if (p.status === 'bankrupt') s += '<div class="note r">経営破綻した。新しい取引はできない。</div>';
    else if (p.status === 'vanished') s += '<div class="note r">連絡が取れない。事務所はもぬけの殻だ。</div>';
    else if (p.status === 'blocked') s += '<div class="note r">取引を停止している。</div>';
    s += '<div class="form c3">' + U.fc('立場', roleN(p.role)) + U.fc('国', '<button class="b sm" style="min-height:26px;padding:0 7px" data-a="open" data-t="ctry" data-k="' + k.id + '">' + k.n + '</button>' + (p.country === 'JP' ? '' : '<small class="' + U.riskCls(k) + '" style="display:block;white-space:nowrap;margin-top:2px">OECD' + E.catLabel(k) + '</small>')) + U.fc('規模', D.SCALE[p.scale].n + '<small> 年商' + D.SCALE[p.scale].sales[0] + '〜' + D.SCALE[p.scale].sales[1] + '億円</small>') +
      U.fc('出会い', h(p.src || '—')) + U.fc('関係 ' + Math.round(p.rel), U.meter(p.rel)) + U.fc('取引実績', p.st.deals + '件<small> 遅延' + p.st.late + ' クレーム' + p.st.claims + ' 入金遅れ' + p.st.overdue + '</small>') + '</div>';
    const rf = E.redFlags(p);
    if (rf.length) s += '<div class="note r">調査で分かった懸念: ' + rf.join('、') + '</div>';
    if (p.alert && G.week - p.alert.w < 12) s += '<div class="note w">' + E.dateShort(p.alert.w) + 'に与信アラート。信用調査を取り直して、限度額を見直そう。</div>';
    if (p.sp && p.sp.until >= G.week) { const q = E.quote(p, p.sp.cid); s += '<div class="note">引き合い: ' + D.COMM[p.sp.cid].n + 'を、ふだんより' + (q.sp * 100).toFixed(1) + '%' + (p.role === 'C' ? '高く買う' : '安く売る') + 'と言ってきている。あと' + (p.sp.until - G.week + 1) + '週。' + (E.invCount(p) === 0 ? '<b>うますぎる話は、まず相手を調べてから。</b>' : '') + '</div>'; }
    if (p.exposed) s += '<div class="note r">この相手との取引で、' + ({ DIVERT: '迂回輸出', AML: '資金洗浄の疑い', NGO: '工場での強制労働', ILLEGAL: '違法な調達' }[p.exposed] || '問題') + 'が表に出た。</div>';
    if (p.country !== 'JP') s += '<div class="xs dim mt8">' + k.n + ': ' + E.ctryNote(k) + '</div>';

    s += '<h3 class="sec">取扱商品 <small>' + (p.role === 'S' ? '売値(本船渡し)' : '買値(着値)') + '</small></h3>';
    s += p.items.map(it => {
      const c = D.COMM[it.cid], q = E.quote(p, it.cid), m = G.px[it.cid].p, open = E.catOpen(c.cat), busy = E.itemBusy(p, it.cid);
      const other = G.partners.some(x => E.pOK(x) && x.role !== p.role && x.items.some(i => i.cid === it.cid));
      return '<div class="fx" style="padding:7px 0;border-bottom:1px dashed var(--rule-soft)">' + U.ci(it.cid, 's') + '<div class="f1"><b>' + c.n + '</b> <span class="num">' + E.usd(q.price) + '</span><span class="xs dim">/' + c.unit + '</span> <span class="xs num ' + (p.role === 'S' ? 'g' : 'dim') + '">相場比 ' + U.pctS(q.price / m - 1) + '</span><div class="xs dim num">1回 ' + E.qty(c, it.qty) + '(約' + yen(q.price * it.qty * G.fx.r / 1e4) + ')' + (busy ? '。' + busy : '') + '</div></div>' +
        (ok && open ? '<button class="b sm" data-a="planWith" data-pid="' + p.id + '" data-cid="' + it.cid + '"' + (other && !busy ? '' : ' disabled') + '>' + (other ? '計画' : (p.role === 'S' ? '販売先なし' : '仕入先なし')) + '</button>' : (open ? '' : U.chip('未解禁'))) + '</div>';
    }).join('');

    const invs = D.INV_ORDER.filter(t => E.invApplies(p, t));
    s += '<h3 class="sec">調査 <small>済み ' + invs.filter(t => p.inv[t]).length + ' / ' + invs.length + '</small></h3>' + invs.map(t => invBlock(p, t)).join('');

    if (ok) {
      const unk = {}, good = p.items.some(it => E.tooGood(p, it.cid));
      p.items.forEach(it => E.unknowns(p, it.cid).forEach(u => { unk[u.t] = u.n; }));
      const rem = G.tasks.find(t => t.kind === 'remed' && t.pid === p.id);
      const rfs = E.redFlags(p);
      s += '<h3 class="sec">取引してよい相手か <small>いまの方針: ' + E.POL_N[p.pol] + '</small></h3>' +
        (good ? '<div class="note w">相場とかけ離れて有利な条件を出してきている。うますぎる話には、たいてい理由がある。</div>' : '') +
        (rfs.length ? '<div class="note ' + (E.sevFlag(p) ? 'r' : 'w') + '">調べて分かった懸念: <b>' + rfs.join('、') + '</b></div>' : '') +
        (Object.keys(unk).length ? '<div class="note">まだ確かめていないこと: ' + Object.keys(unk).map(t => unk[t]).join('、') + '</div>' : rfs.length ? '' : '<div class="g sm mb8">確かめるべきことは、ひととおり確かめた。懸念は出ていない。</div>') +
        '<div class="seg">' + [['ok', '取引する'], ['cond', '条件付き'], ['no', '取引しない']].map(x => '<button class="' + (p.pol === x[0] ? 'on' : '') + '" data-a="pol2" data-pid="' + pid + '" data-v="' + x[0] + '">' + x[1] + '</button>').join('') + '</div>' +
        '<div class="xs dim mt8">条件付き: 掛け売りや前払いはせず、L/Cや前受けでだけ付き合う。取引しない: 計画にも部下の起案にも出てこなくなる。支払いも品物もきちんとしているのに、関わること自体が会社を危うくする相手がいる。</div>' +
        (p.role === 'S' && ((p.inv.esg && p.inv.esg.bad) || p.exposed === 'NGO' || p.exposed === 'ILLEGAL') ? (rem ? '<div class="xs dim mt8">是正を進めさせている(あと' + rem.left + '週)。</div>' : '<button class="b sm mt8" data-a="remed" data-pid="' + pid + '">取引を続ける条件として是正を求める<span class="num" style="font-weight:400">' + yen(E.remedCost(p)) + '・8週</span></button><div class="xs dim mt8">監査と改善の費用をこちらも持つ。本当に直るとはかぎらず、直れば仕入値は上がる。</div>') : '');
      const reas = E.reasonableLimit(p), ex = E.exposure(p);
      const st = U.lim[pid] = U.lim[pid] || { rating: p.rating || (p.inv.agency ? p.inv.agency.grade : 'C'), limit: p.limit ? snap(p.limit) : snap(Math.max(reas, 500)) };
      s += '<h3 class="sec">与信 <small>' + (p.role === 'C' ? '掛けで売ってよい上限' : '前払いしてよい上限') + '</small></h3>' +
        '<div class="form c3">' + U.fc('社内格付', p.rating || '未設定') + U.fc('限度額', yen(p.limit)) + U.fc('使用中', yen(ex)) + '</div>' +
        '<div class="note"><b>審査部の所見</b> 適正額は ' + yen(reas) + '。<ul class="pl">' + E.limitBasis(p).map(t => '<li>' + h(t) + '</li>').join('') + '</ul></div>' +
        '<div class="grid2"><label class="xs dim">格付<select data-c="limR" data-pid="' + pid + '">' + ['A', 'B', 'C', 'D', 'E'].map(r => '<option ' + (st.rating === r ? 'selected' : '') + '>' + r + '</option>').join('') + '</select></label>' +
        '<label class="xs dim">限度額<select data-c="limV" data-pid="' + pid + '">' + LIMITS.map(v => '<option value="' + v + '" ' + (st.limit === v ? 'selected' : '') + '>' + (v ? yen(v) : '設定しない') + '</option>').join('') + '</select></label></div>' +
        '<button class="b pri blk mt8" data-a="limit" data-pid="' + pid + '">' + ic('stamp') + 'この内容で与信を申請する</button>' +
        '<div class="xs dim mt8">' + yen(rk.limAuth) + 'まではあなたの決裁で通る。それを超える額は審査部が見て、適正額の1.25倍までしか認めない。</div>';
      if (U.secBlock) s += U.secBlock(p);
      s += '<h3 class="sec">関係づくり</h3><div class="fx wrap">' +
        '<button class="b sm" data-a="entertain" data-pid="' + pid + '"' + (p.cd.ent > G.week ? ' disabled' : '') + '>会食・訪問で関係を深める<span class="num" style="font-weight:400">' + yen(E.entCost(p)) + '</span></button>' +
        '<button class="b sm" data-a="askRef" data-pid="' + pid + '"' + (p.rel >= 50 && p.cd.ref <= G.week ? '' : ' disabled') + '>別の会社を紹介してもらう</button>' +
        '<button class="b sm red" data-a="drop" data-pid="' + pid + '">リストから外す</button></div>' +
        '<div class="xs dim mt8">関係が深いほど、仕入れは安く、売りは高くなる。関係40で後払い、50で前受けと紹介に応じてもらえる。</div>';
    } else s += '<div class="mt12"><button class="b sm red" data-a="drop" data-pid="' + pid + '">リストから外す</button></div>';
    return { title: p.name, body: s };
  };

  U.chg.limR = (v, d) => { (U.lim[+d.pid] = U.lim[+d.pid] || {}).rating = v; };
  U.chg.limV = (v, d) => { (U.lim[+d.pid] = U.lim[+d.pid] || {}).limit = +v; };
  U.act.limit = function (d) {
    const pid = +d.pid, st = U.lim[pid], p = E.P(pid), r = E.requestLimit(pid, st.rating, st.limit);
    if (!r.ok) { U.say({ kind: 'bad', title: '与信申請は否決', pre: '<div class="rt">' + U.hk('否決', 'in') + '</div>', body: '<p>' + h(r.msg) + '</p><p class="sm dim">決算書や実査で裏づけを増やすと、審査部の適正額は上がる。</p>' }); return; }
    E.save();
    U.say({ kind: r.warn ? 'warn' : 'good', title: p.name + 'の与信を設定', pre: '<div class="rt">' + U.hk(r.by === 'self' ? '決裁' : '承認', 'in') + '</div>', body: '<p>格付 ' + st.rating + '、限度額 ' + yen(st.limit) + '。' + (r.by === 'self' ? 'あなたの権限で決裁した。' : '審査部が承認した。') + '</p>' + (r.warn ? '<p class="w sm">審査部の適正額(' + yen(r.reas) + ')を大きく上回っている。焦げ付けば、あなたの判断が問われる。</p>' : '') });
  };
  U.act.inv = function (d) {
    const pid = +d.pid, type = d.type, p = E.P(pid), def = D.INV[type];
    const go = sid => { const r = E.startInv(pid, type, sid); if (U.done(r, r.done ? def.n + 'の結果が出た' : def.n + 'を依頼した(' + E.invWeeks(p, type) + '週)')) { /* 済 */ } U.render(); };
    if (def.staff) U.pickStaff({ title: def.n + 'の担当', stat: type === 'rumor' || type === 'enduse' ? 'sales' : type === 'visit' && p.country !== 'JP' ? 'lang' : 'credit', note: type === 'enduse' ? '相手に用途をただし、誓約書を取ってくる。その間、担当者は不在になる。' : type === 'fs' ? '審査の力が高いほど、決算書の危ない兆候を見落とさない。' : type === 'rumor' ? '営業の力が高いほど、噂を聞き出せる。' : '海外の実査は語学、国内は審査の力がものを言う。その間、担当者は不在になる。', cb: go });
    else go(null);
  };
  U.act.pol2 = function (d) { E.setPolicy(+d.pid, d.v); E.save(); U.tip(E.P(+d.pid).name + ': ' + E.POL_N[d.v], 'info'); U.render(); };
  U.act.remed = function (d) { const r = E.remediate(+d.pid); U.done(r, '是正を求めた。完了の報告は8週後'); U.render(); };
  U.act.entertain = function (d) { const r = E.entertain(+d.pid); U.done(r, r.ok ? '関係が' + r.up + '深まった' : ''); U.render(); };
  U.act.askRef = function (d) { const r = E.startProspect('ref', { pid: +d.pid }); U.done(r, '紹介を頼んだ。来週、先方から連絡がある'); U.render(); };
  U.act.drop = function (d) {
    const p = E.P(+d.pid);
    U.say({ kind: 'warn', title: p.name + 'をリストから外す', body: '<p>調査結果も与信もすべて消える。元には戻せない。</p>', btns: [{ l: 'やめる', a: 'dlgClose' }, { l: '外す', a: 'dropGo', cls: 'red', d: 'data-pid="' + p.id + '"' }] });
  };
  U.act.dropGo = function (d) { const r = E.dropPartner(+d.pid); U.dialog = null; if (U.done(r, 'リストから外した', 'info')) U.sheets = []; U.render(); };

  /* ---------- 開拓 ---------- */
  U.SHEET.prospect = function () {
    const G = E.G, st = U.pro, cats = Object.keys(D.CATS).filter(E.catOpen), comms = D.COMMS.filter(c => E.catOpen(c.cat));
    if (!st.cat || !E.catOpen(st.cat)) st.cat = cats[0];
    if (!st.country || !D.CTRY[st.country]) st.country = 'VN';
    if (!st.reg) st.reg = D.CTRY[st.country].region;
    if (!st.role) st.role = 'C';
    if (!st.cid || !E.catOpen(D.COMM[st.cid].cat)) st.cid = comms[0].id;
    const refs = G.partners.filter(p => E.pOK(p) && p.rel >= 50 && p.cd.ref <= G.week);
    if (!st.pid || !refs.some(p => p.id === st.pid)) st.pid = refs.length ? refs[0].id : null;
    let s = '<p class="sm dim mb8">商社の仕事は、売りたい相手と買いたい相手を見つけるところから始まる。出会った相手の素性は、まだ何も分からない。</p>';
    Object.keys(E.PROSPECT).forEach(m => {
      const def = E.PROSPECT[m], on = st.m === m, cost = E.prospectCost(m, st);
      s += '<button class="card ' + (on ? 'on' : '') + '" data-a="proM" data-m="' + m + '"><span class="t"><span>' + def.n + '</span><span class="num sm">' + (cost ? yen(cost) : '無料') + '・' + E.prospectWeeks(m, st) + '週</span></span><span class="s">' + def.d + '</span></button>';
      if (!on) return;
      s += '<div style="padding:2px 0 12px 12px;border-left:4px solid var(--ink);margin:-7px 0 7px">';
      const roleSeg = '<div class="seg mt8">' + [['C', '販売先を探す'], ['S', '仕入先を探す']].map(x => '<button class="' + (st.role === x[0] ? 'on' : '') + '" data-a="proSet" data-k="role" data-v="' + x[0] + '">' + x[1] + '</button>').join('') + '</div>';
      const commSel = '<select class="mt8" data-c="proCid">' + comms.map(c => '<option value="' + c.id + '" ' + (st.cid === c.id ? 'selected' : '') + '>' + D.CATS[c.cat].n + ' / ' + c.n + '</option>').join('') + '</select>';
      if (m === 'expo') s += '<div class="grid3 mt8">' + cats.map(c => '<button class="card ' + (st.cat === c ? 'on' : '') + '" data-a="proSet" data-k="cat" data-v="' + c + '"><span class="t">' + D.CATS[c].n + '</span></button>').join('') + '</div>';
      else if (m === 'trip') {
        const ks = D.COUNTRIES.filter(k => k.region === st.reg && k.id !== 'JP' && !(D.RX[k.id] && D.RX[k.id].all)).sort((a, b) => b.size - a.size);
        s += '<select class="mt8" data-c="proReg" aria-label="地域">' + D.REGION_ORDER.map(r => '<option value="' + r + '" ' + (st.reg === r ? 'selected' : '') + '>' + D.REGION[r] + '</option>').join('') + '</select>' +
          '<div class="grid2 mt8">' + ks.map(k => '<button class="card ' + (st.country === k.id ? 'on' : '') + '" data-a="proSet" data-k="country" data-v="' + k.id + '"><span class="t"><span>' + k.n + '</span><span class="xs ' + U.riskCls(k) + '">' + E.catLabel(k) + '</span></span><span class="s">片道' + E.transit('JP', k.id) + '週' + (k.sells.length ? '・' + k.sells.slice(0, 2).map(c => D.COMM[c].n).join('、') : '') + '</span></button>').join('') + '</div>' +
          (D.CTRY[st.country].region === st.reg ? '<div class="xs dim mt8">' + D.CTRY[st.country].n + ': ' + E.ctryNote(D.CTRY[st.country]) + '</div>' : '<div class="xs w mt8">行き先の国を選んでください。</div>');
      }
      else if (m === 'bank' || m === 'db') s += roleSeg + commSel + (m === 'bank' && G.cd.bank > G.week ? '<div class="xs w mt8">銀行にはあと' + (G.cd.bank - G.week) + '週頼めない。</div>' : '');
      else if (m === 'ref') s += refs.length ? '<select class="mt8" data-c="proPid">' + refs.map(p => '<option value="' + p.id + '" ' + (st.pid === p.id ? 'selected' : '') + '>' + h(p.name) + '(' + U.ctry(p.country) + '・関係' + Math.round(p.rel) + ')</option>').join('') + '</select>' : '<div class="xs w mt8">関係50以上で、最近頼んでいない取引先がいない。</div>';
      s += '</div>';
    });
    const def = E.PROSPECT[st.m];
    return { title: '取引先を開拓する', body: s, foot: '<button class="b go blk" data-a="proGo">' + (def.staff ? '担当者を選んで出発させる' : '依頼する') + '</button>' };
  };
  U.act.proM = d => { U.pro.m = d.m; U.render(); };
  U.act.proSet = d => { U.pro[d.k] = d.v; U.render(); };
  U.chg.proCid = v => { U.pro.cid = v; };
  U.chg.proReg = v => { U.pro.reg = v; const ks = D.COUNTRIES.filter(k => k.region === v && k.id !== 'JP' && !(D.RX[k.id] && D.RX[k.id].all)).sort((a, b) => b.size - a.size); if (ks.length) U.pro.country = ks[0].id; U.render(); };
  U.chg.proPid = v => { U.pro.pid = +v; };
  U.act.proGo = function () {
    const st = U.pro, def = E.PROSPECT[st.m];
    const o = st.m === 'expo' ? { cat: st.cat } : st.m === 'trip' ? { country: st.country } : st.m === 'ref' ? { pid: st.pid } : { role: st.role, cid: st.cid };
    const go = sid => { const r = E.startProspect(st.m, o, sid); if (U.done(r, def.n + 'を始めた。結果は' + def.w + '週後')) U.sheets = []; U.render(); };
    if (def.staff) U.pickStaff({ title: def.n + 'の担当', stat: st.m === 'trip' ? 'lang' : 'sales', note: st.m === 'trip' ? '語学の力が高いほど、多くの会社と深い関係を結べる。' : '営業の力が高いほど、多くの会社と出会える。', cb: go });
    else go(null);
  };
})();
