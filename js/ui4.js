/* 商事の仕事 画面(4) 組織・決算・ルール・手引き */
(function () {
  'use strict';
  const D = window.DATA, E = window.E, U = window.U, h = U.h, ic = U.ic, yen = E.yen;
  const TRAIT = { sales: '人たらし', credit: '数字に強い', ops: '几帳面', lang: '語学堪能', pm: '現場主義' };
  const trait = s => { let b = 'sales'; D.STATS.forEach(k => { if (s.st[k] > s.st[b]) b = k; }); return TRAIT[b]; };
  const stats = s => '<div class="stg">' + D.STATS.map(k => '<div><span class="xs dim">' + D.STAT_N[k] + '</span><b class="num">' + s.st[k] + '</b>' + U.meter(s.st[k]) + '</div>').join('') + '</div>';

  U.TABS.org = function () {
    const G = E.G, f = U.sub.org;
    const seg = [['staff', '社員'], ['pl', '決算'], ['rules', 'ルール'], ['edit', '編集'], ['help', '手引き']];
    let s = '<div class="seg mat">' + seg.map(x => '<button class="' + (f === x[0] ? 'on' : '') + '" data-a="sub" data-t="org" data-v="' + x[0] + '">' + x[1] + '</button>').join('') + '</div>';
    return s + (f === 'pl' ? (U.promoBlock ? U.promoBlock() : '') + plTab() : f === 'rules' ? rulesTab() : f === 'edit' ? U.editTab() : f === 'help' ? helpTab() : staffTab());
  };

  function staffTab() {
    const G = E.G, rk = E.rank(); let s = '';
    G.staff.forEach(st => {
      const t = E.busy(st), ld = E.load(st), cp = E.cap(st), mk = st.morale < 30 ? 'bad' : st.morale < 50 ? 'warn' : '';
      s += '<section class="sh"><h2><span>' + h(st.name) + (st.you ? ' <span class="xs dim" style="font-family:var(--sans)">あなた</span>' : '') + '</span><span class="xs dim" style="font-family:var(--sans);font-weight:400">' + st.age + '歳 / ' + trait(st) + '</span></h2><div class="bd">' + stats(st) +
        '<div class="form c3 mt8">' + U.fc('担当案件', '<span class="' + (ld > cp ? 'r' : '') + '">' + ld + '</span> / ' + cp + '件') + U.fc('士気 ' + Math.round(st.morale), U.meter(st.morale, mk)) + U.fc('年俸', yen(st.sal)) + '</div>' +
        '<div class="sm mt8 ' + (t ? 'w' : 'dim') + '">' + (t ? E.taskLabel(t) + 'で不在' + E.taskLeft(t) : ld > cp ? '案件を抱えすぎている。ミスが増え、士気が下がっていく' : ld === 0 ? '手が空いている' : '案件を担当中') + '</div>' +
        '<div class="fx wrap mt8">' + (st.you ? '' : '<button class="b sm" data-a="talk" data-id="' + st.id + '"' + (st.cd.talk > G.week ? ' disabled' : '') + '>面談する</button>') +
        '<button class="b sm" data-a="train" data-id="' + st.id + '"' + (t ? ' disabled' : '') + '>研修に出す<span class="num" style="font-weight:400">60万円・2週</span></button>' +
        (st.you ? '' : '<button class="b sm" data-a="leave" data-id="' + st.id + '"' + (t ? ' disabled' : '') + '>休暇を与える<span class="num" style="font-weight:400">1週</span></button>') + '</div></div></section>';
    });
    s += '<section class="sh"><h2><span>採用</span><span class="xs dim num" style="font-family:var(--sans);font-weight:400">部下 ' + (G.staff.length - 1) + ' / ' + (rk.staffMax - 1) + '人</span></h2><div class="bd">';
    if (G.cands.length) s += G.cands.map((c, i) => '<div style="padding-bottom:10px;margin-bottom:10px;border-bottom:1px dashed var(--rule-soft)"><div class="fx sb"><b>' + h(c.name) + '</b><span class="xs dim">' + c.age + '歳 / ' + trait(c) + (c.pot >= 4 ? ' / 伸びしろ大' : '') + '</span></div>' + stats(c) + '<div class="fx sb mt8"><span class="sm dim num">年俸 ' + yen(c.sal) + '</span><button class="b sm pri" data-a="hire" data-i="' + i + '"' + (G.staff.length >= rk.staffMax ? ' disabled' : '') + '>採用する<span class="num" style="font-weight:400">' + yen(E.hireCost(c)) + '</span></button></div></div>').join('');
    else s += '<div class="sm dim mb8">いま候補者はいない。年度替わりには新しい候補が届く。</div>';
    s += '<button class="b sm" data-a="recruit"' + ((G.cd.recruit || 0) > G.week ? ' disabled' : '') + '>中途採用の募集をかける<span class="num" style="font-weight:400">120万円</span></button>' +
      '<div class="xs dim mt8">監督が55以上で3件、78以上で4件の案件を同時に持てる。' + D.STATS.map(k => D.STAT_N[k] + ': ' + D.STAT_D[k]).join(' / ') + '</div></div></section>';
    const tk = G.tasks;
    if (tk.length) s += '<section class="sh"><h2><span>進行中の仕事</span>' + ic('clock') + '</h2><div>' + tk.map(t => { const st = t.staffId ? E.S(t.staffId) : null; return '<div class="row"><div class="f1 sm">' + h(E.taskLabel(t)) + (st ? '<span class="dim">(' + h(st.name) + ')</span>' : '<span class="dim">(外部に依頼)</span>') + '</div><span class="xs dim num">' + (t.kind === 'second' ? '出向中' : 'あと' + t.left + '週') + '</span></div>'; }).join('') + '</div></section>';
    return s;
  }
  U.act.talk = function (d) { const r = E.talk(+d.id); U.done(r, '話を聞いた。士気が上がった'); U.render(); };
  U.act.leave = function (d) { const r = E.leave(+d.id); U.done(r, '1週間の休暇を与えた'); U.render(); };
  U.act.train = function (d) {
    const st = E.S(+d.id);
    U.say({ title: st.name + 'をどの研修に出すか', body: '<p class="sm dim">60万円、2週間。その間は不在になる。能力が3〜6上がる。</p>' + D.STATS.map(k => '<button class="opt" data-a="trainGo" data-id="' + st.id + '" data-k="' + k + '"><b>' + D.STAT_N[k] + '<span class="num" style="display:inline;font-size:13px"> いま ' + st.st[k] + '</span></b><span>' + D.STAT_D[k] + '</span></button>').join(''), btns: [{ l: 'やめる', a: 'dlgClose' }] });
  };
  U.act.trainGo = function (d) { U.dialog = null; const r = E.train(+d.id, d.k); U.done(r, D.STAT_N[d.k] + '研修に送り出した'); U.render(); };
  U.act.recruit = function () { const r = E.recruit(); U.done(r, '候補者が3名集まった'); U.render(); };
  U.act.hire = function (d) { const r = E.hire(+d.i); U.done(r, r.ok ? r.s.name + 'が加わった' : ''); U.render(); };

  function plTab() {
    const G = E.G, rk = E.rank(), f = G.fy, net = E.fyNet(f), next = D.RANKS[G.rank + 1];
    const line = (n, v, sg, cls) => '<tr class="' + (cls || '') + '"><td class="' + (cls ? '' : 'lb') + '">' + n + '</td><td class="' + (v < -0.5 && cls ? 'r' : '') + '">' + yen(v, sg) + '</td></tr>';
    let s = '<section class="sh"><h2><span>' + rk.n + '</span><span class="xs dim" style="font-family:var(--sans);font-weight:400">' + rk.unit + '</span></h2><div class="bd"><div class="form c3">' +
      U.fc('案件の決裁', rk.dealAuth >= 9e9 ? '上限なし' : yen(rk.dealAuth)) + U.fc('与信の決裁', rk.limAuth >= 9e9 ? '上限なし' : yen(rk.limAuth)) + U.fc('投資の決裁', rk.invAuth >= 9e9 ? '上限なし' : yen(rk.invAuth)) +
      U.fc('借入枠', yen(G.line)) + U.fc('回せる資金', yen(E.fundsFree())) + U.fc('扱える分野', '<small>' + Object.keys(D.CATS).filter(E.catOpen).map(c => D.CATS[c].n).join('・') + '</small>') + '</div>';
    if (next) { const up = Object.keys(D.CATS).filter(c => D.CATS[c].rank === next.id).map(c => D.CATS[c].n).join('と'), sx = D.SECT_ORDER.filter(k => D.SECT[k].rank === next.id).map(k => D.SECT[k].n).join('と'); s += '<div class="xs dim mt12">' + next.n + 'に上がると、案件・与信・投資の決裁が広がり、扱える事業の規模も大きくなる。' + (up ? up + 'の商材が解禁される。' : '') + (sx ? sx + 'の事業が解禁される。' : '') + '</div>'; }
    else s += '<div class="note mt8">頂点に立った。累計の純利益 ' + yen(G.cum) + '。</div>';
    s += '</div></section>';
    s += '<section class="sh"><h2><span>' + E.fyLabel() + 'の損益</span><span class="xs dim num" style="font-family:var(--sans);font-weight:400">第' + E.date().q + '四半期</span></h2><div class="bd"><table class="tb">' +
      line('売上高', f.sales) + line('売上原価', -f.cogs, true) + line('売上総利益', f.sales - f.cogs, false, 'tot') + line('取引経費(運賃・保険・手数料ほか)', -f.exp, true) + line('金利', -f.fin, true) + line('為替差損益', f.fx, true) + line('貸倒れ', -f.bad, true) +
      line('事業投資の取込利益', f.inv, true) + line('保険金・求償・その他', f.other, true) + line('販売管理費(人件費・調査・出張)', -f.sga, true) + line('純利益', net, false, 'tot') + line('今期の目標', G.target) + '</table>' +
      '<div class="xs dim mt8">評価は目標比で決まる。150%以上でS、110%でA、80%でB、40%でC、それ未満か赤字でD。Dが3年続くと更迭される。</div></div></section>';
    if (G.fyHist.length) s += '<section class="sh"><h2><span>これまでの決算</span>' + ic('doc') + '</h2><div>' + G.fyHist.slice().reverse().map(x => '<div class="row">' + U.hk(x.grade, 'h s') + '<div class="f1"><div class="t">' + E.fyLabel(x.fy) + '</div><div class="s num">目標 ' + yen(x.target) + '</div></div><div class="num b6 ' + (x.net < 0 ? 'r' : '') + '">' + yen(x.net) + '</div></div>').join('') + '</div></section>';
    s += '<section class="sh"><h2><span>評判とコンプライアンス</span>' + ic('shield') + '</h2><div class="bd"><div class="fx"><span class="sm" style="width:9em">評判 ' + Math.round(G.rep) + '</span>' + U.meter(G.rep) + '</div><div class="xs dim mb8">案件の成功と決算の評価で上がる。高いほど引き合いが増える。</div>' +
      '<div class="fx"><span class="sm" style="width:9em">コンプラリスク ' + Math.round(G.comp) + '</span>' + U.meter(G.comp, G.comp >= 40 ? 'bad' : G.comp >= 15 ? 'warn' : '') + '</div><div class="xs dim">賄賂、循環取引、不良の黙認、問題のある相手との取引でたまる。年度末の内部監査で、この数字に応じた確率で発覚する。80を超えて発覚すれば懲戒。</div></div></section>';
    s += '<section class="sh"><h2><span>たまった知見</span>' + ic('flag') + '</h2><div class="bd">' + Object.keys(D.CATS).map(c => '<div class="fx" style="padding:2px 0;' + (E.catOpen(c) ? '' : 'opacity:.45') + '"><span class="sm" style="width:9em">' + D.CATS[c].n + ' ' + Math.floor(G.know[c] || 0) + '</span>' + U.meter((G.know[c] || 0) * 5) + '</div>').join('') +
      '<div class="fx" style="padding:2px 0"><span class="sm" style="width:9em">契約ひな形 ' + G.clause + '</span>' + U.meter(G.clause * 20) + '</div><div class="xs dim mt8">案件レビューを締めるたびに、その分野の知見がたまる。トラブルが起きにくくなり、交渉が通りやすくなる。</div>' +
      '<div class="form c3 mt8">' + U.fc('完了した案件', G.stats.deals + '件') + U.fc('うち黒字', G.stats.wins + '件') + U.fc('貸倒れの累計', yen(G.stats.badDebt)) + U.fc('起案のレビュー', G.stats.reviews + '回') + U.fc('うち的確', G.stats.reviewsOK + '回') + U.fc('審査部の否決', G.stats.rejects + '回') + '</div></div></section>';
    if (U.org4) s += U.org4();
    return s;
  }

  function rulesTab() {
    const G = E.G;
    let s = '<section class="sh"><h2><span>部署のルール</span>' + ic('shield') + '</h2><div class="bd"><p class="sm dim mb8">手間と費用をかけて、事故を仕組みで防ぐ。費用は毎週かかり、役職が上がると増える。</p>';
    Object.keys(D.POL).forEach(k => {
      const p = D.POL[k], on = !!G.pol[k], c = E.polCost(k);
      let extra = '';
      if (k === 'deleg') { const ok = G.staff.filter(E.canDeleg); extra = ok.length ? ' いま任せられるのは ' + ok.map(x => x.name).join('、') + '。' : ' いまは条件を満たす部下がいない。'; }
      s += '<button class="card ' + (on ? 'on' : '') + '" data-a="pol" data-k="' + k + '"><span class="t"><span>' + p.n + '</span><span class="xs ' + (on ? '' : 'dim') + ' num">' + (on ? '実施中' : '未実施') + (c ? ' / 週 ' + yen(c) : '') + '</span></span><span class="s">' + p.d + extra + '</span></button>';
    });
    return s + '</div></section>';
  }
  U.act.pol = function (d) { const G = E.G; E.setPol(d.k, !G.pol[d.k]); E.save(); U.tip(D.POL[d.k].n + (G.pol[d.k] ? 'を始めた' : 'をやめた'), 'info'); U.render(); };

  function helpTab() {
    const sec = (t, body) => '<section class="sh"><h2><span>' + t + '</span></h2><div class="bd sm">' + body + '</div></section>';
    const dl = a => a.map(x => '<p class="mb8"><b>' + x[0] + '</b><br><span class="dim">' + x[1] + '</span></p>').join('');
    let s = sec('仕事の流れ', '<ol class="pl" style="padding-left:1.6em">' + [
      ['取引先を探す', '展示会、出張、銀行や取引先の紹介で、売りたい会社と買いたい会社に出会う。同じ商材の仕入先と販売先がそろって、はじめて商売になる。'],
      ['信用を調べる', '調査会社のレポート、決算書、登記簿、銀行照会、同業者の噂、現地の実査、コンプライアンスチェック。調べるほど、相手の本当の姿が見えてくる。'],
      ['与信を決める', 'その相手に、いくらまで掛けで売ってよいか(前払いしてよいか)を決める。枠を超える取引はできない。'],
      ['案件を計画して稟議にかける', '数量、価格交渉、支払条件、受け渡し、納期、為替と貸倒れへの備えを決め、収支計画を立てる。決裁権限を超えると審査部が見る。'],
      ['発注する', '仕様書の精度、遅延ペナルティ条項、船積み前検査、船、海上保険、監督の仕方を決めて、発注書を出す。'],
      ['監督する', '生産と輸送のあいだ、遅延・値上げ要求・品質不良・通関の足止めに対処する。'],
      ['回収する', '納品して売上が立っても、入金されるまでは終わらない。遅れたら督促、訪問、分割、法的措置、保険。'],
      ['レビューする', '計画と実績を比べ、次に生かす改善を1つ選ぶ。部下が持ってくる稟議書のレビューも課長の仕事。']
    ].map(x => '<li class="mb8"><b>' + x[0] + '</b><br><span class="dim">' + x[1] + '</span></li>').join('') + '</ol>');
    s += sec('支払いと受け渡しの言葉', dl([
      ['掛け売り', '先に商品を渡し、30〜90日後に代金をもらう。相手が払えなくなれば貸倒れ。与信限度額の範囲でしかできない。'],
      ['L/C(信用状)', '銀行が支払いを保証する仕組み。書類さえ正しければ確実に回収できるが、手数料がかかり、書類の不備(ディスクレ)があると入金が遅れる。'],
      ['前払い・前受け', '前払いは安く買えるが、相手が消えれば全損。前受けは貸倒れがないが、売値が下がる。'],
      ['FOBとCIF', 'FOBは産地の港で商品を受け取り、船と保険を自分で手配する。CIFは仕入先が運賃と保険まで手配する。'],
      ['為替予約', '将来の為替レートをいま固定する。ドルで買って円で売る輸入では、払うまでに円安が進むと仕入れが高くなる。'],
      ['貿易保険(取引信用保険)', '相手が払えなくなったとき、債権の90%が戻る。調査レポートがなく評点の低い相手は、保険会社が引き受けない。'],
      ['社内金利', '案件に寝かせた資金には、年4%の金利が部署に課される。回収が遅いほど利益が削られる。']
    ]));
    s += sec('危ない相手の見分け方', dl([
      ['粉飾決算', '利益が出ているのに営業CFが赤字続き、売上債権が月商の4か月を超える。決算書の3期の数字と、現地の実査で見抜く。'],
      ['取り込み詐欺', '相場よりずっと高く買うと言ってくる、設立まもない、役員がたびたび替わる、所在地がレンタルオフィス。最初の1回はきちんと払って信用させることもある。'],
      ['制裁対象・反社会的勢力', 'コンプライアンスチェックは安くて即日。省いて取引すると、あとで発覚したときの処分が重い。'],
      ['信用は古くなる', '優良だった相手も傾く。調査から1年たったら取り直し、与信アラートが出たらすぐ限度額を見直す。']
    ]));
    s += sec('関わってはいけない相手', dl([
      ['フロント企業(迂回輸出)', '電子部品や機械を高く買い、輸出が禁じられた先へ横流しする中継会社。最終需要者・用途の確認と、実質的支配者の確認で見抜く。売ってしまうと、外為法違反に問われる。'],
      ['資金洗浄', '犯罪で得た金を、商品の売買に見せかけてきれいにする。相場より高く買う、関係のない第三国から送金する、が合図。'],
      ['強制労働・児童労働', '異様に安い仕入値の裏にあることがある。人権・環境の監査か、現地の実査で分かる。知らずに買っても、輸入国での差し止めや告発の報道で、買い手の名前に傷がつく。'],
      ['違法伐採・違法漁業・紛争鉱物', '木材、水産物、鉱物で起きる。許可証や証明書を出したがらない相手は疑う。'],
      ['裏のある持ち込み話', 'ときどき、うますぎる話が持ち込まれる。断るか、費用をかけて裏を取るか、乗るか。調べてみたらまっとうな話だった、ということもある。']
    ]));
    s += sec('さらに細かい実務', dl([
      ['船積書類の点検', 'L/C決済では、送り状・船荷証券・包装明細書・原産地証明書の記載が、L/Cの条件と一字一句合っていなければならない。食い違い(ディスクレ)があると銀行は払わない。'],
      ['契約条項', '不可抗力条項、仲裁条項、所有権留保。入れるには相手への譲歩が要るが、いざというときに効く。'],
      ['該非判定', '軍事転用のおそれがある品(電子部品、建設機械、自動車部品、レアアース)を国境を越えて売るときは、輸出許可が要るかどうかを先に確かめる。'],
      ['特定原産地証明書', '日本とEPA・貿易協定のある国との輸出入では、原産地を証明すれば関税が下がる。'],
      ['検疫', '食料は輸入国の検疫を通らなければ売れない。船積み前検査を付けておくと、落ちる危険が減る。'],
      ['ファクタリング', '入金待ちの売掛債権を、手数料を払って銀行に売る。すぐ現金になり、貸倒れの心配もなくなる。'],
      ['国のリスク区分', '市況タブの「国・地域」に201の国・地域がある。リスク区分はOECDのカントリーリスク分類(0〜7)。北朝鮮とは法令で取引が禁じられ、ロシア・ベラルーシには広い輸出入規制がある。']
    ]));
    s += sec('仕事の幅を広げる', dl([
      ['入札', '案件タブの「商談」に、政府や大手企業の調達の公告が届く。仕入先を決め、狙う利益率から札の値段を決めて応札する。いちばん安い札が落札する。競合は締切の週の相場で札を入れるので、締切の週に、確定見積りを取って入れるのが堅い。落札すると履行保証を差し入れ、大きく遅れると没収される。'],
      ['長期契約', '実績があり関係45以上の仕入先と販売先を組み合わせ、決まった数量を決まった間隔で流す。出荷のたびに発注まで自動で進み、順調な回はレビューも済む。市況連動なら値ざやはほぼ一定、固定価格なら相場しだいで利益が動く。'],
      ['海外拠点', '市況タブの「国・地域」で、地域ごとに駐在員事務所を開ける。その地域の開拓と実査が安く早くなり、取引先の異変が耳に入り、入札の公告も増える。毎週の維持費がかかる。'],
      ['保全', '取引先の画面で、連帯保証・担保・前払金の返還保証を求められる。応じてもらえれば焦げ付いたときに取り戻せ、与信の適正額も上がる。だますつもりの相手は、決して応じない。'],
      ['取引先への貸付', '関係の深い取引先が、融資を頼んでくることがある。利息が入り関係も深まるが、資金繰りの苦しい相手ほど頼んでくる。担保を取るか、断るか。'],
      ['投資先の経営', '事業投資の画面で、投資先に部下を出向させたり、増産に追加の資金を投じたりできる。出向者がいると建設の事故が減り、操業後は収益力が上がる。']
    ]));
    s += sec('いろいろな業種の事業', dl([
      ['事業タブ', '建設・不動産、倉庫・物流、電力、船舶・海運、まちづくり、原子力。業種と型、国、規模を選んで、自分で企画を立ち上げる。'],
      ['段取り', '調査、用地、許認可、設計、売り先の内定、契約先の選定、資金の手当て、着工の決裁。段階ごとに選んだことが、あとの工事と収益に効いてくる。'],
      ['契約先を選ぶ', '施工会社、造船所、EPC業者。安い見積りには訳がある。身元と実績を調べ、総価請負か実費精算か、履行保証や遅延損害金を付けるかを決める。'],
      ['予算', '着工の決裁で、予備費を含めた予算を決める。自分の投資決裁を超える額は、投資委員会が見る。超過すれば追加の予算を願い出ることになる。'],
      ['建設の監督', '工程、費用、品質、安全。検査の節目で見逃した不具合は、完成後に出てくる。工期を詰めさせると事故が増え、重大な事故は発注者の責任も問われる。'],
      ['稼ぎ方', '建てて貸す(賃料)、建てて売る(分譲・再開発)、発電して売る、船を貸し出す、請け負って造る。持ち続けて毎期の収益を取るか、売って利益を確定するか。']
    ]));
    s += sec('カスタムスタートと編集', dl([
      ['カスタムスタート', '始めるときに「カスタムで始める」を選ぶと、役職、資金、利益目標、評判、自分と部下の力、部下の人数、引き継ぐ取引先の数、始まりの年、ゲームの設定を自分で決められる。'],
      ['編集', '組織タブの「編集」で、会社とあなた、部下、取引先、商材、事業の型、進めている事業、ゲームの設定を、いつでも書き換えられる。'],
      ['取引先の編集', '基本(名前・国・規模・年商・創業の年・関係)、商品(扱う商材、相場比、1回の数量)、与信(状態・方針・格付・限度額・保全・実績)、実態(財務・誠実さ・品質・納期・業績の向き・裏の事情)、調査(済ませる・やり直す・消す)に分かれている。'],
      ['商材と事業の型を足す', 'もとからあるものを1つ、ひな形に選び、名前と数字を決めて足す。足した商材は市況に並び、足した事業の型は事業タブの企画に出てくる。'],
      ['ゲームの設定', '市況の荒れ方、やばい企業の多さ、現場と輸送のトラブル、昇進の合格点。商材や事業の解禁、解任・破綻なしも選べる。']
    ]));
    s += sec('昇進', '<p class="dim mb8">昇進は年度末の審査で決まる。利益、年度の評価、評判、事業の幅、大型案件、取引網、人材、規律と安全。この8つの成果を合わせて' + E.promoPass() + '点以上で、次の役職に上がる。利益だけを積んでも届かず、利益が少し足りなくても、ほかの成果で補える。内訳は「決算」の「昇進の審査」で見られる。</p><p class="dim">' + D.RANKS.slice(1).map(r => '<b style="color:var(--ink)">' + r.n + '</b> ' + (r.need ? '利益の目安は累計 ' + yen(r.need) : '最初') + '。部下' + (r.staffMax - 1) + '人、案件決裁 ' + (r.dealAuth >= 9e9 ? '上限なし' : yen(r.dealAuth))).join('<br>') + '</p><p class="dim mt8">部長で金属・鉱物と機械・電子、本部長でエネルギーが解禁される。大口・資源ほど利幅は薄く、1回の失敗が重い。</p>');
    s += sec('データ', '<p class="dim mb8">進み具合は週を進めるたび、この端末のブラウザに自動で保存される。</p><button class="b sm red" data-a="wipeAsk">最初からやり直す</button>');
    return s;
  }
  U.act.wipeAsk = function () { U.say({ kind: 'warn', title: '最初からやり直す', body: '<p>いまの進み具合はすべて消える。元には戻せない。</p>', btns: [{ l: 'やめる', a: 'dlgClose' }, { l: '消してやり直す', a: 'restart', cls: 'red' }] }); };
})();
