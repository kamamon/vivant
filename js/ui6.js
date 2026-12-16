/* 商事の仕事 画面(6) 事業タブ(建設・物流・電力・船舶・まちづくり・原子力)、昇進の審査、着任の条件 */
(function () {
  'use strict';
  const D = window.DATA, E = window.E, U = window.U, h = U.h, ic = U.ic, yen = E.yen;
  const PH = { pre: '準備中', build: '建設中', op: '運営中', sell: '販売中', sold: '売却済み', done: '完了', dead: '中止' };
  const MODEL = { lease: '建てて貸す', sale: '建てて売る', ppa: '発電して売る', charter: '造って貸し出す', epc: '請け負って造る' };
  const sevN = { 3: '重', 2: '中', 1: '軽' };
  const tile = (sec, cls) => '<span class="ci c-' + sec + (cls ? ' ' + cls : '') + '">' + ic(D.SECT[sec].ic) + '</span>';
  const cost = t => '<span class="num" style="font-weight:400">' + t + '</span>';
  const seg = (a, data, arr, cur) => '<div class="seg">' + arr.map(x => '<button class="' + (cur === x[0] ? 'on' : '') + '" data-a="' + a + '" ' + data + ' data-v="' + x[0] + '">' + x[1] + '</button>').join('') + '</div>';
  const tg = (on, a, data, t, sub) => '<button class="card ' + (on ? 'on' : '') + '" data-a="' + a + '" ' + data + '><span class="t"><span>' + t + '</span><span class="xs ' + (on ? '' : 'dim') + '">' + (on ? '付ける' : '付けない') + '</span></span><span class="s">' + sub + '</span></button>';
  const stars = v => { const n = Math.max(1, Math.min(5, Math.round((v - 30) / 13))); return '<span style="letter-spacing:1px;color:var(--brass)">' + '★'.repeat(n) + '</span><span style="letter-spacing:1px;color:var(--rule-soft)">' + '★'.repeat(5 - n) + '</span>'; };
  U.pjTile = tile; U.pjn = null; U.pjt = {}; U.pjc = {};
  U.sub.biz = U.sub.biz || 'pj';
  U.EVI_PJ = { MS: 'search', PRICE: 'yen', CHANGE: 'doc', GROUND: 'tools', NEIGH: 'people', LATE: 'clock', SUB: 'helmet', REG: 'shield', WEATHER: 'flame', ACC: 'helmet', CHEAT: 'mask', KFAIL: 'factory', BUDGET: 'coins', DEFECT: 'tools' };

  /* ====================================================================
     事業タブ
     ==================================================================== */
  const needsYou = pj => (pj.phase === 'pre' && !pj.run && !(E.pjCur(pj) === 'tender' && pj.kchk && !pj.kchk.done));
  U.pjRow = function (pj) {
    const G = E.G, t = D.PJTM[pj.tid];
    let l2;
    if (pj.phase === 'pre') { const k = E.pjCur(pj); l2 = pj.run ? '「' + E.pjStepName(pj, k) + '」を進めている。あと' + pj.run.left + '週' : pj.kchk && !pj.kchk.done && k === 'tender' ? '候補の調査中。あと' + pj.kchk.left + '週' : '<b class="w">「' + E.pjStepName(pj, k) + '」を決める</b>'; }
    else if (pj.phase === 'build') l2 = '<div class="pbar s" style="margin:5px 0 3px"><i style="width:' + pj.prog.toFixed(0) + '%"></i></div>進み ' + pj.prog.toFixed(0) + '% / 完成の見込み ' + E.dateShort(E.pjEta(pj)) + (pj.stop > 0 ? ' / <b class="r">工事が止まっている</b>' : '');
    else if (pj.phase === 'op') l2 = '年の収益 ' + yen(E.pjAnn(pj)) + (pj.model === 'lease' ? ' / 入居 ' + Math.round(pj.occ * 100) + '%' : '') + ' / 次は' + E.dateShort(pj.nextPay);
    else if (pj.phase === 'sell') l2 = '<div class="pbar s" style="margin:5px 0 3px"><i style="width:' + (pj.sold * 100).toFixed(0) + '%"></i></div>販売 ' + (pj.sold * 100).toFixed(0) + '% / ここまでの損益 ' + yen(pj.result, true);
    else l2 = (pj.phase === 'dead' ? (pj.why || '中止') : '事業の損益 ' + yen(pj.result || 0, true)) + ' / ' + E.dateShort(pj.endW == null ? G.week : pj.endW);
    return '<button class="row" data-a="open" data-t="pj" data-id="' + pj.id + '">' + tile(pj.sec) + '<div class="f1"><div class="t">' + h(pj.name) + ' ' + U.chip(PH[pj.phase], pj.phase === 'build' ? 'gr' : pj.phase === 'dead' ? '' : pj.phase === 'pre' ? '' : 'g') + '</div><div class="s">' + t.n + ' / ' + D.PJ_SCALE[pj.scale].n + '規模 / ' + yen(pj.c0) + '</div><div class="s">' + l2 + '</div></div>' + ic('go', 'go') + '</button>';
  };
  U.TABS.biz = function () {
    const G = E.G, f = U.sub.biz;
    const act = G.pjs.filter(p => p.phase === 'pre' || p.phase === 'build'), run = G.pjs.filter(p => p.phase === 'op' || p.phase === 'sell'), old = G.pjs.filter(p => ['sold', 'done', 'dead'].includes(p.phase)).slice(-8).reverse();
    let s = '<div class="seg mat">' + [['pj', '事業 ' + (act.length + run.length)], ['inv', '出資・権益 ' + G.invs.filter(v => v.phase !== 'sold').length]].map(x => '<button class="' + (f === x[0] ? 'on' : '') + '" data-a="sub" data-t="biz" data-v="' + x[0] + '">' + x[1] + '</button>').join('') + '</div>';
    if (f === 'inv') return s + U.invTab();
    const m = G.pjm, ix = k => { const tr = E.pjIdxTrend(k); return U.fc(D.PJ_IDX[k], Math.round(m[k] * 100) + '<small class="' + (tr > 0.01 ? (k === 'cn' ? 'r' : 'g') : tr < -0.01 ? (k === 'cn' ? 'g' : 'r') : '') + '"> ' + (tr > 0.01 ? '↑' : tr < -0.01 ? '↓' : '→') + '</small>'); };
    s += '<div class="form c4 mb8">' + ix('re') + ix('pw') + ix('sh') + ix('cn') + '</div>';
    s += '<button class="b go blk mb8" data-a="pjNew"' + (act.length >= E.pjMax() ? ' disabled' : '') + '>' + ic('plus') + '新しい事業を企画する</button>' +
      '<div class="xs mb8" style="color:var(--mat-ink);opacity:.8">準備と建設を同時に進められるのは' + E.pjMax() + '件まで(いま' + act.length + '件)。市況は100が標準。建設物価が上がると、これから結ぶ工事の契約が高くなる。</div>';
    s += '<section class="sh"><h2><span>準備中・建設中</span>' + ic('crane') + '</h2><div>' + (act.length ? act.map(U.pjRow).join('') : '<div class="empty">まだない。ビル、倉庫、発電所、船、まちづくり、原子力の事業を、企画から自分で立ち上げられる。</div>') + '</div></section>';
    if (run.length) s += '<section class="sh"><h2><span>運営中・販売中</span>' + ic('coins') + '</h2><div>' + run.map(U.pjRow).join('') + '</div></section>';
    if (old.length) s += '<section class="sh"><h2><span>終わった事業</span>' + ic('stamp') + '</h2><div>' + old.map(U.pjRow).join('') + '</div></section>';
    return s;
  };

  /* ---------- 新しい事業の企画 ---------- */
  U.act.pjNew = function () { U.pjn = { sec: null, tid: null, country: null, scale: 0, spec: 'std' }; U.open('pjNew', null); };
  U.SHEET.pjNew = function () {
    const G = E.G, st = U.pjn; if (!st) return null;
    const title = '新しい事業を企画する'; let s = '';
    if (!st.sec) {
      s += '<p class="sm dim mb8">業種を選ぶ。どの事業も、調査、用地、許認可、契約先の選定、資金の手当て、着工の決裁、建設の監督、と自分で段取りを進めていく。</p>';
      s += D.SECT_ORDER.map(function (k) {
        const x = D.SECT[k], ok = x.rank <= G.rank;
        return '<button class="card" data-a="pjnSet" data-k="sec" data-v="' + k + '"' + (ok ? '' : ' disabled') + '><span class="t"><span class="fx">' + tile(k, 's') + x.n + '</span>' + (ok ? '' : '<span class="xs dim">' + D.RANKS[x.rank].n + 'から</span>') + '</span><span class="s">' + x.d + '</span></button>';
      }).join('');
      return { title, body: s };
    }
    s += '<div class="fx sb"><div class="fx">' + tile(st.sec) + '<b class="mi" style="font-size:18px">' + D.SECT[st.sec].n + '</b></div><button class="b sm" data-a="pjnSet" data-k="sec" data-v="">選び直す</button></div>';
    if (!st.tid) {
      s += '<h3 class="sec">事業の型</h3>' + D.PJT.filter(t => t.sec === st.sec).map(function (t) {
        const ok = t.rank <= G.rank;
        return '<button class="card" data-a="pjnSet" data-k="tid" data-v="' + t.id + '"' + (ok ? '' : ' disabled') + '><span class="t"><span>' + t.n + '</span><span class="num sm">' + yen(t.cost) + '〜</span></span><span class="s">' + MODEL[t.model] + ' / 工事は約' + t.build + '週〜' + (ok ? '' : ' / <b class="w">' + D.RANKS[t.rank].n + 'から</b>') + '</span></button>';
      }).join('');
      return { title, body: s };
    }
    const t = D.PJTM[st.tid], ks = E.pjWhere(t.id);
    if (!st.country || !ks.some(k => k.id === st.country)) st.country = ks[0].id;
    st.scale = Math.min(st.scale, E.pjScaleMax());
    const est = E.pjEst(t.id, st.country, st.scale, st.spec), k = D.CTRY[st.country], rk = E.rank();
    s += '<div class="fx sb mt8"><b>' + t.n + '</b><button class="b sm" data-a="pjnSet" data-k="tid" data-v="">型を選び直す</button></div>';
    s += '<h3 class="sec">' + (t.sec === 'ship' ? 'どの国の造船所に頼むか' : 'どこで') + '</h3><select data-c="pjnC" aria-label="国">' + ks.map(x => '<option value="' + x.id + '"' + (x.id === st.country ? ' selected' : '') + '>' + x.n + (x.id === 'JP' ? '' : '(OECD' + E.catLabel(x) + ')') + '</option>').join('') + '</select>';
    s += '<h3 class="sec">規模 <small>予算の大きさを決める</small></h3>' + '<div class="seg">' + D.PJ_SCALE.map((x, i) => '<button class="' + (st.scale === i ? 'on' : '') + '" data-a="pjnSet" data-k="scale" data-v="' + i + '"' + (i > E.pjScaleMax() ? ' disabled style="opacity:.35"' : '') + '>' + x.n + '</button>').join('') + '</div>' +
      '<div class="xs dim mt8">役職が上がるほど、大きな規模を扱える。大きいほど工期も延びる。</div>';
    if (t.model !== 'epc') s += '<h3 class="sec">仕様</h3>' + seg('pjnSet', 'data-k="spec"', [['std', '標準'], ['high', '高仕様']], st.spec) + '<div class="xs dim mt8">高仕様は費用が12%増え、完成後の収入が1割ほど増える。</div>';
    s += '<h3 class="sec">概算</h3><div class="form">' + U.fc(t.model === 'epc' ? '工事にかかる費用' : '総事業費', yen(est.c0)) + U.fc('工事の期間', '約' + est.weeks + '週') +
      U.fc('稼ぎ方', MODEL[t.model]) + U.fc(t.model === 'epc' ? '受注額の目安' : t.y ? '標準の利回り' : '標準の利ざや', t.model === 'epc' ? yen(est.price) : t.y ? '年' + (est.y * 100).toFixed(1) + '%' : (t.mg * 100).toFixed(0) + '%') +
      U.fc('あなたの投資決裁', yen(rk.invAuth >= 9e9 ? null : rk.invAuth).replace('—', '上限なし')) + U.fc('手元の資金', yen(G.cash)) + '</div>';
    s += '<h3 class="sec">着工までの段取り</h3><ol class="pl">' + t.steps.map(x => '<li>' + E.pjStepName({ sec: t.sec, model: t.model, tid: t.id }, x) + '</li>').join('') + '</ol>';
    if (k.id !== 'JP') s += '<div class="note">' + k.n + 'での事業。国のリスクが高いほど利回りは上がるが、許認可に時間がかかり、借入の金利も高くなる。</div>';
    return { title, body: s, foot: '<div class="f1"><div class="xs dim">企画の費用</div><b class="num">' + yen(E.pjPlanFee(est.c0)) + '</b></div><button class="b go" data-a="pjCreate">' + ic('plus') + '企画を立ち上げる</button>' };
  };
  U.act.pjnSet = function (d) {
    const st = U.pjn; if (!st) return;
    if (d.k === 'sec') { st.sec = d.v || null; st.tid = null; st.country = null; }
    else if (d.k === 'tid') { st.tid = d.v || null; st.country = null; }
    else if (d.k === 'scale') st.scale = +d.v;
    else st[d.k] = d.v;
    U.render();
  };
  U.chg.pjnC = v => { U.pjn.country = v; U.render(); };
  U.act.pjCreate = function () {
    const st = U.pjn; if (!st) return;
    const r = E.newProject(st);
    if (!r.ok) return U.tip(r.msg || 'いまはできません', 'warn');
    E.save(); U.pjn = null; U.sheets = []; U.tab = 'biz'; U.sub.biz = 'pj';
    U.open('pj', r.pj.id); U.tip('企画を立ち上げた', 'good');
  };

  /* ---------- 事業の画面 ---------- */
  const demW = v => (v >= 1.1 ? '強い' : v >= 0.95 ? 'ふつう' : v >= 0.85 ? 'やや弱い' : '弱い');
  const riskW = v => (v >= 0.6 ? '大きい' : v >= 0.35 ? '中くらい' : '小さい');
  const estNote = function (pj) {
    const e = pj.est; if (!e) return '';
    return '<div class="note"><b>調査の見立て</b>(' + (e.lv === 'full' ? '本格' : '簡易') + ')<br>' + (pj.model === 'epc' ? '' : '需要: <b class="' + (e.dem < 0.9 ? 'r' : e.dem >= 1.1 ? 'g' : '') + '">' + demW(e.dem) + '</b>(標準を1として' + e.dem.toFixed(2) + (e.lv === 'full' ? '' : '、幅は大きい') + ')<br>') +
      (pj.model === 'epc' ? '工事の難しさ' : pj.sec === 'ship' ? '仕様の難しさ' : '地盤と立地の危うさ') + ': <b class="' + (e.site >= 0.6 ? 'r' : '') + '">' + riskW(e.site) + '</b><br>' + (pj.sec === 'ship' ? '' : '地元と関係者の厳しさ: <b class="' + (e.opp >= 0.6 ? 'r' : '') + '">' + riskW(e.opp) + '</b>') + '</div>';
  };
  const issueList = iss => iss.length ? '<ul class="pl">' + iss.slice().sort((a, b) => b.s - a.s).map(i => '<li><b class="' + (i.s === 3 ? 'r' : i.s === 2 ? 'w' : 'dim') + '">' + sevN[i.s] + '</b> ' + D.PJ_ISS[i.c] + '</li>').join('') + '</ul>' : '<div class="g sm">指摘なし。</div>';
  function stepList(pj) {
    const t = D.PJTM[pj.tid];
    return '<ol class="pjst">' + pj.steps.map(function (k, i) {
      const st = pj.phase !== 'pre' ? 'done' : i < pj.si ? 'done' : i === pj.si ? 'cur' : 'todo';
      let r2 = '';
      if (st === 'done' && k === 'tender' && pj.con) r2 = h(pj.con.name) + ' / ' + yen(pj.K0 || pj.K);
      else if (st === 'done' && k === 'offtake') r2 = pj.done.offtake === 'none' ? '固めていない' : h((pj.off && pj.off.n) || '') ;
      else if (st === 'done' && k === 'finance') r2 = (pj.jv ? '共同事業者4割' : '') + (pj.jv && pj.loanShare ? '・' : '') + (pj.loanShare ? '借入6割' : '') || '自己資金';
      else if (st === 'done' && k === 'land') r2 = { buy: '買い取り', lease: '定期借地', jv: '地権者と共同事業' }[pj.land] || '';
      else if (st === 'done' && k === 'bid') r2 = pj.price ? '受注額 ' + yen(pj.price) : '';
      else if (st === 'done' && k === 'go') r2 = pj.budget ? '予算 ' + yen(pj.budget) : '';
      return '<li class="' + st + '"><span class="dot">' + (st === 'done' ? '✓' : i + 1) + '</span><span class="f1">' + E.pjStepName(pj, k) + (r2 ? '<div class="r2">' + r2 + '</div>' : '') + '</span></li>';
    }).join('') + '<li class="' + (pj.phase === 'pre' ? 'todo' : pj.phase === 'build' ? 'cur' : 'done') + '"><span class="dot">' + (['op', 'sell', 'sold', 'done'].includes(pj.phase) ? '✓' : pj.steps.length + 1) + '</span><span class="f1">' + (t.sec === 'ship' ? '建造の監督' : '建設の監督') + '</span></li></ol>';
  }
  function tenderCard(pj) {
    const G = E.G, cs = E.pjCands(pj), kn = E.pjKNoun(pj), base = E.pjKBase(pj), known = pj.kchk && pj.kchk.done;
    const o = U.pjt[pj.id] = U.pjt[pj.id] || { ci: -1, type: 'lump', bond: true, ld: true, fast: false, adv: 10, split: false };
    const dd = 'data-id="' + pj.id + '"';
    let s = '<p class="sm dim">' + cs.length + '社から見積りが出た。安さだけで選ぶと、工事が始まってから高くつく。</p>';
    s += known ? '<div class="note">候補の身元と実績を調べてある。</div>' : pj.kchk ? '<div class="note">候補を調べている。あと' + pj.kchk.left + '週。結果を待たずに契約することもできる。</div>'
      : '<button class="b sm" data-a="pjChk" ' + dd + '>候補の身元と実績を調べる' + cost('2週・' + yen(E.pjCheckCost(pj))) + '</button><div class="xs dim mt8 mb8">公表されている評点だけでは、財務の本当のところも、現場の質も分からない。</div>';
    s += cs.map(function (c, i) {
      const fl = known ? E.pjCandFlags(c) : [];
      return '<button class="card ' + (o.ci === i ? 'on' : '') + '" data-a="pjtSet" ' + dd + ' data-k="ci" data-v="' + i + '"><span class="t"><span>' + h(c.name) + ' <span class="xs dim" style="font-weight:400">' + c.tier + '</span></span><span class="num">' + yen(base * c.quote) + '</span></span>' +
        '<span class="s">評点 ' + c.score + ' / 安全の成績 ' + (known ? '<b class="' + (c.safe < 62 ? 'r' : '') + '">' + E.pjSafeLabel(c) + '</b>' : '<span class="dim">未調査</span>') + (c.dump ? ' / <b class="w">ほかより異例に安い</b>' : '') + '</span>' +
        (known ? '<span class="s">財務 <b class="' + (c.fin < 50 ? 'r' : '') + '">' + E.FIN_G(c.fin) + '</b> / 技術 ' + stars(c.tech) + ' / 工程の管理 ' + stars(c.sched) + '</span>' + fl.map(x => '<span class="s"><b class="' + (x.s >= 2 ? 'r' : 'w') + '">' + x.t + '</b></span>').join('') : '') + '</button>';
    }).join('');
    s += '<h3 class="sec">契約の条件</h3><div class="xs dim mb8">契約の方式</div>' + seg('pjtSet', dd + ' data-k="type"', [['lump', '総価請負'], ['cost', '実費精算']], o.type) +
      '<div class="xs dim mt8">' + (o.type === 'lump' ? '決めた額で最後まで請け負わせる。費用の超過は相手持ち。相手が苦しくなると、手抜きや破綻のおそれが増す。' : 'かかった実費に手数料を足して払う。見積りは5%安くなるが、費用の超過はこちら持ち。相手の段取りが悪いと高くつく。') + '</div>' +
      '<div class="xs dim mt8 mb8">工期</div>' + seg('pjtSet', dd + ' data-k="fast"', [['0', '標準'], ['1', '短縮(1割早く)']], o.fast ? '1' : '0') + (o.fast ? '<div class="xs w mt8">契約額が5%上がる。人を詰め込むので、事故と手抜きが起きやすくなる。</div>' : '') +
      '<div class="xs dim mt8 mb8">前払金</div>' + seg('pjtSet', dd + ' data-k="adv"', [['10', '1割'], ['30', '3割(1.5%値引き)']], String(o.adv)) + '<div class="mt8"></div>' +
      tg(o.bond, 'pjtSet', dd + ' data-k="bond"', '履行保証', '契約額が0.8%上がる。相手が途中で倒れても、引き継ぎの割増しを保証会社が持つ。') +
      tg(o.ld, 'pjtSet', dd + ' data-k="ld"', '遅延損害金の条項', '契約額が1%上がる。工期に遅れたら、相手から損害金を取れる。巻き返しを迫る材料にもなる。') +
      (pj.sec === 'town' ? tg(o.split, 'pjtSet', dd + ' data-k="split"', '工区を分けて別々に発注する', '契約額が4%下がる。会社どうしの調整が増え、工程がやや遅れやすい。').replace('付ける', '分ける').replace('付けない', '分けない') : '');
    if (o.ci >= 0 && cs[o.ci]) s += '<div class="form mt8">' + U.fc('契約の相手', h(cs[o.ci].name)) + U.fc('契約額', yen(E.pjContractPrice(pj, cs[o.ci], o))) + '</div>';
    s += '<button class="b go blk mt12" data-a="pjContract" ' + dd + (o.ci < 0 ? ' disabled' : '') + '>' + ic('contract') + 'この条件で契約をまとめる' + cost('2週') + '</button>';
    return '<h3 class="sec">' + E.pjStepName(pj, 'tender') + ' <small>' + kn + 'を選び、条件を決める</small></h3>' + s;
  }
  function goCard(pj) {
    const G = E.G, rk = E.rank(), c = U.pjc[pj.id] == null ? pj.cont : U.pjc[pj.id], b = E.pjBudget(pj, c), f = E.pjForecast(pj, c), iss = E.pjIssues(pj, c), self = b.mine <= rk.invAuth, dd = 'data-id="' + pj.id + '"';
    let s = '<h3 class="sec">' + E.pjStepName(pj, 'go') + ' <small>予算を決め、承認を取る</small></h3>';
    if (pj.run) return s + '<div class="note">追加の調査を進めている。あと' + pj.run.left + '週。</div>';
    s += '<div class="xs dim mb8">予備費 <span style="opacity:.8">これから払う額に対する割合</span></div>' + seg('pjCont', dd, [['0.05', '5%'], ['0.1', '10%'], ['0.15', '15%']], String(c));
    s += '<table class="tb mt8">' + (b.spent > 0.5 ? '<tr><td class="lb">ここまでに払った分</td><td>' + yen(b.spent) + '</td></tr>' : '') + '<tr><td class="lb">' + E.pjKNoun(pj) + 'との契約</td><td>' + yen(b.K) + '</td></tr>' + (b.design > 0.5 ? '<tr><td class="lb">設計・技術の費用</td><td>' + yen(b.design) + '</td></tr>' : '') +
      '<tr><td class="lb">諸経費</td><td>' + yen(b.other) + '</td></tr><tr><td class="lb">予備費</td><td>' + yen(b.res) + '</td></tr><tr class="tot"><td>予算の総額</td><td>' + yen(b.total) + '</td></tr>' +
      (pj.model !== 'epc' && pj.jv ? '<tr><td class="lb">うち自分の持分(6割)</td><td>' + yen(b.mine) + '</td></tr>' : '') + (b.loan > 0.5 ? '<tr><td class="lb">うち借入でまかなう分</td><td>' + yen(b.loan) + '</td></tr>' : '') + '</table>';
    s += '<div class="form mt8">' + (pj.model === 'epc' ? U.fc('受注額', yen(pj.price)) + U.fc('見込みの利益', '<span class="' + (f.net < 0 ? 'r' : '') + '">' + yen(f.net, true) + '</span><small> ' + E.pct(f.margin) + '</small>')
      : pj.model === 'sale' ? U.fc('売上の見込み', yen(f.rev)) + U.fc('見込みの利益', '<span class="' + (f.net < 0 ? 'r' : '') + '">' + yen(f.net, true) + '</span><small> ' + E.pct(f.margin) + '</small>')
        : U.fc('年の収益の見込み', yen(f.ann)) + U.fc('利回り', '<span class="' + (f.yield < f.hurdle ? 'r' : '') + '">年' + (f.yield * 100).toFixed(1) + '%</span><small> 基準 ' + (f.hurdle * 100).toFixed(1) + '%</small>')) +
      U.fc('決裁', self ? '自己決裁' : '投資委員会') + U.fc('手元の資金', yen(G.cash)) + '</div>';
    s += '<h3 class="sec">投資委員会の目 <small>' + (self ? yen(rk.invAuth) + 'まではあなたの決裁' : '指摘が重いと否決される') + '</small></h3>' + issueList(iss);
    s += '<button class="b go blk mt12" data-a="pjGo" ' + dd + '>' + ic('stamp') + '着工を決裁する</button><div class="fx wrap mt8">' +
      (pj.est && pj.est.lv === 'full' ? '' : '<button class="b sm" data-a="pjRestudy" ' + dd + '>本格的な調査を足す' + cost('4週') + '</button>') + '<button class="b sm" data-a="pjRetender" ' + dd + '>契約先を選び直す</button></div>';
    return s;
  }
  function buildCard(pj) {
    const G = E.G, t = D.PJTM[pj.tid], eta = E.pjEta(pj), plan = E.pjEndPlan(pj), proj = E.pjProjected(pj), dd = 'data-id="' + pj.id + '"', lateW = eta - plan;
    let s = '<h3 class="sec">' + (pj.sec === 'ship' ? '建造の監督' : '建設の監督') + ' <small>' + h(pj.con.name) + '</small></h3>';
    if (pj.stop > 0) s += '<div class="note r">工事が止まっている。再開まであと' + pj.stop + '週。</div>';
    if (pj.rush > 0) s += '<div class="note w">突貫工事の最中(あと' + pj.rush + '週)。事故と手抜きが起きやすい。</div>';
    s += '<div class="fx sb sm"><b>進み ' + pj.prog.toFixed(0) + '%</b><span class="dim">着工 ' + E.dateShort(pj.wB) + '</span></div><div class="pbar mt8"><i style="width:' + pj.prog.toFixed(0) + '%"></i></div>' +
      '<div class="msd">' + t.ms.map((m, i) => '<span class="' + (i < pj.ms ? 'on' : i === pj.ms ? 'cur' : '') + '">' + m + '</span>').join('') + '</div>';
    s += '<div class="form mt8">' + U.fc('完成の見込み', '<span class="' + (lateW > 4 ? 'r' : lateW > 1 ? 'w' : '') + '">' + E.dateShort(eta) + '</span><small> 計画 ' + E.dateShort(plan) + '</small>') + U.fc('遅れ', lateW > 0 ? '<span class="' + (lateW > 4 ? 'r' : 'w') + '">' + lateW + '週</span>' : '計画どおり') +
      U.fc('費用の見通し', '<span class="' + (proj > pj.budget ? 'r' : proj > pj.budget * 0.96 ? 'w' : '') + '">' + yen(proj) + '</span>') + U.fc('予算', yen(pj.budget)) +
      U.fc('契約額', yen(pj.K) + (pj.over > 0.5 ? '<small> 増額 ' + yen(pj.over) + '</small>' : '')) + U.fc('支払い済み', yen(pj.paidK)) +
      U.fc('見つけて直させた不具合', pj.found + '件') + U.fc('重大な事故', pj.acc ? '<span class="r">' + pj.acc + '件</span>' : 'なし') +
      (pj.model === 'epc' ? U.fc('客先への納期', E.dateShort(pj.deadline)) + U.fc('客先からの入金', yen(pj.recv) + '<small> / ' + yen(pj.price) + '</small>') : '') + '</div>';
    s += '<div class="xs dim mt8">契約: ' + (pj.ctr.type === 'lump' ? '総価請負' : '実費精算') + (pj.ctr.bond ? '・履行保証あり' : '・履行保証なし') + (pj.ctr.ld ? '・遅延損害金あり' : '') + (pj.ctr.fast ? '・工期短縮' : '') + (pj.ctr.split ? '・分離発注' : '') + '</div>';
    s += '<h3 class="sec">監理の体制</h3>' + seg('pjSup', dd, [[0, '報告だけ'], [1, '定期の巡回'], [2, '常駐の監理']].map(x => [String(x[0]), x[1]]), String(pj.sup)) +
      '<div class="xs dim mt8">' + ['費用はかからない。現場で起きていることは、相手の報告でしか分からない。', '週 ' + yen(E.pjSupCost(pj, 1)) + '。標準の体制。', '週 ' + yen(E.pjSupCost(pj, 2)) + '。手抜きと事故が減り、記録の食い違いにも気づきやすい。'][pj.sup] + '</div>';
    return s;
  }
  function opCard(pj) {
    const t = D.PJTM[pj.tid], dd = 'data-id="' + pj.id + '"';
    let s = '<h3 class="sec">運営 <small>' + MODEL[pj.model] + '</small></h3><div class="form">' + U.fc('年の収益', yen(E.pjAnn(pj))) + U.fc('ここまでの収益', '<span class="' + (pj.inc < 0 ? 'r' : '') + '">' + yen(pj.inc, true) + '</span>') +
      (pj.model === 'lease' ? U.fc('入居', Math.round(pj.occ * 100) + '%') : U.fc(pj.model === 'ppa' ? '発電の実績' : '稼働', pj.out ? Math.round(pj.out * 100) + '%' : '—')) + U.fc(t.off || '売り先', pj.off.fix > 0 ? h(pj.off.n) + '<small> ' + (pj.off.fix >= 1 ? '全量' : '半分') + 'を固定</small>' : '<small>市況しだい</small>') +
      U.fc('投じた額', yen(pj.book)) + U.fc('借入の残り', pj.loanBal > 0.5 ? yen(pj.loanBal) : 'なし') + U.fc('建物・設備の質', pj.q + '<small> / 100</small>') + U.fc('次の収益', E.dateShort(pj.nextPay)) + '</div>';
    if (pj.hist.length) s += '<div class="xs dim mt8">四半期ごとの収益: ' + pj.hist.slice(-6).map(x => yen(x)).join(' → ') + '</div>';
    const v = E.pjValue(pj);
    s += '<h3 class="sec">売却</h3><div class="fx sb" style="gap:10px"><div class="f1 sm">いま売れば <b class="num">' + yen(v) + '</b><div class="xs dim">売却益 ' + yen(v - pj.book, true) + '。借入の残りを返し、手元に ' + yen(v - pj.loanBal) + ' が入る。</div></div><button class="b sm" data-a="pjSell" ' + dd + (pj.hist.length < 2 ? ' disabled' : '') + '>売却する</button></div>' + (pj.hist.length < 2 ? '<div class="xs dim mt8">動かし始めて半年は、買い手も値段を付けられない。</div>' : '');
    return s;
  }
  function sellCard(pj) {
    const dd = 'data-id="' + pj.id + '"';
    return '<h3 class="sec">販売</h3><div class="fx sb sm"><b>販売 ' + (pj.sold * 100).toFixed(0) + '%</b><span>ここまでの損益 <b class="num ' + (pj.result < 0 ? 'r' : '') + '">' + yen(pj.result, true) + '</b></span></div><div class="pbar mt8"><i style="width:' + (pj.sold * 100).toFixed(0) + '%"></i></div>' +
      '<div class="xs dim mt8 mb8">値付け</div>' + seg('pjPol', dd, Object.keys(D.PJ_POL).map(k => [k, D.PJ_POL[k].n]), pj.pol) +
      '<div class="xs dim mt8">' + { high: '7%高く売る。売れ行きは半分ほどに落ち、そのあいだ金利がかさむ。', std: '相場どおりに売る。', low: '8%下げて早く売り切る。' }[pj.pol] + '売れ残っているあいだも、投じた資金には金利がかかる。</div>' +
      '<div class="form mt8">' + U.fc('売上の累計', yen(pj.revGot)) + U.fc('借入の残り', pj.loanBal > 0.5 ? yen(pj.loanBal) : 'なし') + '</div>';
  }
  U.SHEET.pj = function (id) {
    const G = E.G, pj = E.PJ(id); if (!pj) return null;
    const t = D.PJTM[pj.tid], k = D.CTRY[pj.country], dd = 'data-id="' + pj.id + '"';
    let s = '<div class="fx mb8">' + tile(pj.sec) + '<div class="f1"><b class="mi" style="font-size:17px">' + h(pj.name) + '</b><div class="xs dim">' + t.n + ' / ' + k.n + ' / ' + D.PJ_SCALE[pj.scale].n + '規模' + (pj.spec === 'high' ? ' / 高仕様' : '') + '</div></div>' + U.chip(PH[pj.phase], pj.phase === 'build' ? 'gr' : '') + '</div>';
    s += '<div class="form">' + U.fc(pj.model === 'epc' ? '費用の概算' : '総事業費の概算', yen(pj.c0)) + U.fc('ここまでの支出', yen(pj.spent)) +
      (pj.model === 'epc' ? U.fc('受注額', pj.price ? yen(pj.price) : '<small>まだ受注していない</small>') + U.fc('客先', pj.client ? h(pj.client) : '—') : U.fc('自分が投じた額', yen(pj.book)) + U.fc('借入', pj.loanBal > 0.5 ? yen(pj.loanBal) : 'なし')) + '</div>';
    if (pj.phase === 'pre' || pj.phase === 'build') {
      s += '<div class="grid2 mt8"><label class="xs dim">担当の監督<select data-c="pjPM" ' + dd + ' aria-label="担当">' + G.staff.map(x => '<option value="' + x.id + '"' + (pj.pmId === x.id ? ' selected' : '') + '>' + h(x.name) + (x.you ? '(あなた)' : '') + ' 監督' + x.st.pm + '</option>').join('') + '</select></label><div class="xs dim" style="align-self:end;padding-bottom:6px">監督の力が高いほど、現場の事案が減り、検査で不具合を見つけやすい。建設中は担当者の手を1件分ふさぐ。</div></div>';
    }
    s += estNote(pj);
    if (pj.phase === 'pre') {
      const cur = E.pjCur(pj);
      if (pj.run && cur !== 'go') s += '<h3 class="sec">' + E.pjStepName(pj, cur) + '</h3><div class="note">進めている。あと' + pj.run.left + '週で結果が出る。</div>';
      else if (cur === 'tender') s += tenderCard(pj);
      else if (cur === 'go') s += goCard(pj);
      else {
        s += '<h3 class="sec">' + E.pjStepName(pj, cur) + ' <small>いま決めること</small></h3><p class="sm dim mb8">' + E.pjStepDesc(pj, cur) + '</p>' + E.pjStepOpts(pj).map(o =>
          '<button class="card" data-a="pjOpt" ' + dd + ' data-k="' + o.k + '"' + (o.no ? ' disabled' : '') + '><span class="t"><span>' + o.l + '</span><span class="num sm">' + (o.w ? o.w + '週' : 'すぐ') + (o.c ? '・' + yen(o.c) : '') + '</span></span><span class="s">' + (o.no ? '<b class="w">' + o.no + '</b>' : o.h) + '</span></button>').join('');
      }
    } else if (pj.phase === 'build') s += buildCard(pj);
    else if (pj.phase === 'op') s += opCard(pj);
    else if (pj.phase === 'sell') s += sellCard(pj);
    else s += '<div class="note ' + ((pj.result || 0) < 0 ? 'r' : '') + '">' + (pj.phase === 'dead' ? (pj.why || '中止した') + '。' : '') + '事業の損益は <b class="num">' + yen(pj.result || 0, true) + '</b>。' + (pj.late != null ? '工期は' + (pj.late <= 0 ? '計画どおり' : pj.late + '週の遅れ') + '、重大な事故は' + (pj.acc ? pj.acc + '件' : 'なし') + '。' : '') + '</div>';
    s += '<h3 class="sec">段取り</h3>' + stepList(pj);
    s += '<h3 class="sec">経過</h3><div>' + pj.log.slice().reverse().slice(0, 14).map(l => '<div class="fx" style="padding:5px 0;border-bottom:1px dashed var(--rule-soft);align-items:flex-start"><span class="xs dim num" style="flex:none;width:58px">' + E.dateShort(l.w) + '</span><span class="sm ' + (l.k === 'bad' ? 'r' : l.k === 'warn' ? 'w' : l.k === 'good' ? 'g' : '') + '">' + h(l.t) + '</span></div>').join('') + '</div>';
    if (pj.phase === 'pre') s += '<h3 class="sec">手を引く</h3><button class="b sm red" data-a="pjAbandon" ' + dd + '>この事業をやめる</button><div class="xs dim mt8">ここまでの費用は戻らない。買った土地は、8割ほどで売り戻せる。' + (pj.price ? '受注した仕事を投げ出すと、評判が大きく傷つく。' : '') + '</div>';
    return { title: '事業', body: s };
  };
  U.act.pjOpt = function (d) { const r = E.pjChoose(+d.id, d.k); if (!r.ok) return U.tip(r.msg || 'いまはできません', 'warn'); E.save(); U.tip(r.weeks ? '進めることにした。結果は' + r.weeks + '週後' : '決めた', 'info'); U.render(); };
  U.act.pjChk = function (d) { U.done(E.pjCheckCands(+d.id), '候補の調査を頼んだ。結果は2週後', 'info'); U.render(); };
  U.act.pjtSet = function (d) {
    const o = U.pjt[+d.id]; if (!o) return;
    if (d.k === 'ci') o.ci = +d.v; else if (d.k === 'type') o.type = d.v; else if (d.k === 'fast') o.fast = d.v === '1'; else if (d.k === 'adv') o.adv = +d.v; else o[d.k] = !o[d.k];
    U.render();
  };
  U.act.pjContract = function (d) {
    const id = +d.id, o = U.pjt[id]; if (!o) return;
    const r = E.pjContract(id, o);
    if (!r.ok) return U.tip(r.msg || 'いまはできません', 'warn');
    E.save(); delete U.pjt[id]; U.tip('契約の詰めに入った。2週でまとまる', 'info'); U.render();
  };
  U.act.pjCont = function (d) { U.pjc[+d.id] = +d.v; U.render(); };
  U.act.pjGo = function (d) {
    const id = +d.id, pj = E.PJ(id); if (!pj) return;
    const r = E.pjGo(id, U.pjc[id] == null ? pj.cont : U.pjc[id]);
    if (!r.ok) {
      if (r.rejected) return U.say({ kind: 'bad', title: '着工は否決された', pre: '<div class="rt">' + U.hk('否決', 'in') + '</div>', body: '<p>投資委員会のコメント:</p>' + issueList(r.issues) + '<p class="sm dim">調査を足す、契約先を選び直す、予備費を積む。指摘をつぶして出し直そう。</p>' });
      return U.say({ kind: 'warn', title: 'このままでは着工できない', body: '<p>' + h(r.msg || '') + '</p>' });
    }
    E.save(); delete U.pjc[id];
    U.say({ kind: 'good', title: '着工', pre: '<div class="rt">' + U.hk(r.by === 'self' ? '決裁' : '承認', 'in') + '</div>', body: '<p><b>' + h(pj.name) + '</b>の着工が決まった。予算は ' + yen(r.budget.total) + '(うち予備費 ' + yen(r.budget.res) + ')。</p><p class="sm dim">ここからは現場の監督。検査の節目で手を抜かないこと。' + (r.issues.length ? '投資委員会の指摘を' + r.issues.length + '点残したまま走り出している。' : '') + '</p>' });
  };
  U.act.pjRestudy = function (d) { U.done(E.pjRestudy(+d.id), '本格的な調査を頼んだ。結果は4週後', 'info'); U.render(); };
  U.act.pjRetender = function (d) { U.done(E.pjRetender(+d.id), '契約先を選び直す', 'info'); U.render(); };
  U.act.pjAbandon = function (d) {
    const pj = E.PJ(+d.id); if (!pj) return;
    U.say({ kind: 'warn', title: 'この事業から手を引く', body: '<p><b>' + h(pj.name) + '</b>をやめる。ここまでに払った ' + yen(pj.model === 'epc' ? pj.costAct : pj.book) + ' のうち、戻るのは買った土地の8割ほどだけ。</p>', btns: [{ l: '続ける', a: 'dlgClose' }, { l: '手を引く', a: 'pjAbandonDo', cls: 'red', d: 'data-id="' + pj.id + '"' }] });
  };
  U.act.pjAbandonDo = function (d) { U.dialog = null; const r = E.pjAbandon(+d.id); U.done(r, r.ok ? '事業から手を引いた(損失 ' + yen(r.loss) + ')' : '', 'warn'); U.sheets = []; U.render(); };
  U.act.pjSup = function (d) { E.pjSet(+d.id, { sup: +d.v }); E.save(); U.render(); };
  U.chg.pjPM = function (v, d) { const r = E.pjSet(+d.id, { pmId: +v }); if (!r.ok && r.msg) U.tip(r.msg, 'warn'); E.save(); U.render(); };
  U.act.pjPol = function (d) { E.pjSetPol(+d.id, d.v); E.save(); U.render(); };
  U.act.pjSell = function (d) {
    const pj = E.PJ(+d.id); if (!pj) return;
    const v = E.pjValue(pj);
    U.say({ kind: 'warn', title: h(pj.name) + 'を売却する', body: '<p>' + yen(v) + ' で売る。売却益は ' + yen(v - pj.book, true) + '。毎期の収益は入らなくなる。</p>', btns: [{ l: 'やめる', a: 'dlgClose' }, { l: '売却する', a: 'pjSellDo', cls: 'pri', d: 'data-id="' + pj.id + '"' }] });
  };
  U.act.pjSellDo = function (d) { U.dialog = null; const r = E.pjSell(+d.id); U.done(r, r.ok ? yen(r.v) + ' で売却した(売却益 ' + yen(r.gain, true) + ')' : '', r.ok && r.gain < 0 ? 'warn' : 'good'); U.render(); };
  U.act.evPeekPj = function (d) { U.evOpen = false; U.open('pj', +d.id); };

  /* ====================================================================
     昇進の審査
     ==================================================================== */
  U.promoBlock = function () {
    const G = E.G, ps = E.promoScore();
    if (!ps) return '<section class="sh"><h2><span>昇進の審査</span>' + ic('seal') + '</h2><div class="bd sm">' + D.RANKS[G.rank].n + 'として、頂点に立っている。</div></section>';
    const next = D.RANKS[ps.rank], ok = ps.total >= ps.pass && ps.profitOK;
    let s = '<div class="fx sb"><div><b class="mi" style="font-size:17px">' + next.n + 'への審査</b><div class="xs dim">年度末に、' + ps.pass + '点以上で昇進する</div></div><b class="num" style="font-size:22px;color:' + (ok ? 'var(--good)' : 'var(--ink)') + '">' + ps.total.toFixed(0) + '<small style="font-size:12px;font-weight:400"> 点</small></b></div>' +
      '<div class="pbar mt8 ' + (ok ? '' : 'w') + '" style="position:relative"><i style="width:' + Math.min(100, ps.total).toFixed(0) + '%"></i></div><div class="xs dim" style="margin-left:' + (ps.pass - 3) + '%">▲ ' + ps.pass + '</div>' +
      '<div class="note ' + (ok ? '' : 'w') + '">' + (ok ? 'いまの成果なら、今年度の評価がB以上で昇進する。' : ps.total >= ps.pass ? '点は足りている。累計の純利益が ' + yen(ps.profitMin) + ' に届けば、条件がそろう。' : 'あと' + Math.ceil(ps.pass - ps.total) + '点。伸ばせる項目を下で確かめよう。') + '</div>';
    s += ps.items.map(x => '<div style="padding:7px 0;border-bottom:1px dashed var(--rule-soft)"><div class="fx sb"><b class="sm">' + x.n + '</b><span class="num sm">' + x.pt.toFixed(0) + ' / ' + x.w + '</span></div><div class="pbar s" style="margin:4px 0"><i style="width:' + (x.r * 100).toFixed(0) + '%"></i></div><div class="xs dim">' + x.d + '<br>いま: ' + x.now + '</div></div>').join('');
    s += '<div class="xs dim mt8">累計の純利益が ' + yen(ps.profitMin) + ' に届いていること、その年度の評価がB以上であることも条件。成果の組み合わせは自由で、利益が少し足りなくても、事業の幅や人材で補える。</div>';
    return '<section class="sh"><h2><span>昇進の審査</span>' + ic('seal') + '</h2><div class="bd">' + s + '</div></section>';
  };
  U.promoLine = function (ps) { // 決算の画面に出す短い内訳
    if (!ps) return '';
    return '<div class="note"><b>昇進の審査: ' + ps.total.toFixed(0) + '点</b>(' + D.RANKS[ps.rank].n + 'へは' + ps.pass + '点から' + (ps.profitOK ? '' : '。利益が求められる水準の6割に届いていない') + ')<br><span class="xs">' + ps.items.map(x => x.n + ' ' + x.pt.toFixed(0) + '/' + x.w).join('、') + '</span></div>';
  };

  /* ---------- やること・件数 ---------- */
  const _todos = U.todos;
  U.todos = function () {
    const G = E.G, out = _todos();
    G.pjs.forEach(pj => {
      if (needsYou(pj)) out.push({ k: 'warn', i: D.SECT[pj.sec].ic, t: '事業: ' + pj.name, s: '「' + E.pjStepName(pj, E.pjCur(pj)) + '」を決める', a: 'open', d: 'data-t="pj" data-id="' + pj.id + '"' });
    });
    return out;
  };
  const _counts = U.counts;
  U.counts = function () { const c = _counts(); c.biz = E.G.pjs.filter(needsYou).length; return c; };
})();
