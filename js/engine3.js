/* 商事ゲーム エンジン(3) 事案の対応・部下・引き合い・事業投資・週送り・決算・保存 */
(function (root) {
  'use strict';
  const D = root.DATA, E = root.E;

  /* ---------- 事案(イベント)の表示内容 ---------- */
  E.extProb = function (d, pen) {
    const C = E.P(d.cuid), s = E.S(d.staffId);
    return E.clamp(0.35 + C.rel * 0.004 + (s ? s.st.sales * 0.003 : 0.1) - (pen || 0), 0.05, 0.9);
  };
  E.evView = function (ev) {
    const G = E.G, x = ev.d, d = x.deal ? E.DL(x.deal) : null;
    const S = d ? E.P(d.sid) : null, C = d ? E.P(d.cuid) : null, c = d ? D.COMM[d.cid] : null, s = d ? E.S(d.staffId) : null;
    const p = x.pid ? E.P(x.pid) : null;
    const ack = [{ l: '確認した' }];
    const pc = v => Math.round(v * 100) + '%';
    switch (ev.type) {
      case 'DELAY': case 'DELAYLATE': {
        const late = ev.type === 'DELAYLATE';
        const le = G.week + d.prodLeft + d.trPlan + 1 - d.due;
        const cost = E.buyJ(d) * (late ? 0.015 : 0.008) * x.w;
        return {
          kind: 'warn', title: late ? '出荷予定日に遅延が発覚' : '生産が遅れている', deal: d.id,
          body: (late ? S.name + 'が出荷予定日になって「あと' + x.w + '週かかる」と言ってきた。書面報告だけでは兆候をつかめなかった。' : S.name + 'から、' + c.n + 'の生産が' + x.w + '週遅れるとの連絡が入った。') +
            (le > 0 ? 'このままでは約束の納期に' + le + '週間に合わない。' : 'いまのところ納期には間に合う見込み。'),
          opts: [
            { l: late ? '特急対応に切り替えさせる' : '増員・残業を頼む', h: '費用 ' + E.yen(cost) + '。遅れを1〜2週取り戻す' },
            { l: '販売先に納期の延長を頼む', h: '通る見込み ' + pc(E.extProb(d, late ? 0.15 : 0)) + '。断られると関係が悪くなる' },
            { l: '受け入れて待つ', h: le > 0 ? '遅れた分は違約金(1週につき売値の1%、上限5%)' : '費用なし' }
          ]
        };
      }
      case 'HIKE':
        return {
          kind: 'warn', title: '仕入先が値上げを要求', deal: d.id,
          body: '相場の上昇を理由に、' + S.name + 'が' + pc(x.pct) + 'の値上げ(' + E.yen(E.buyJ(d) * x.pct) + ')を求めてきた。契約は固定価格だ。',
          opts: [
            { l: '契約どおりと突っぱねる', h: '費用なし。相手が不誠実なら出荷を後回しにされる' },
            { l: '半分だけ受ける', h: '費用 ' + E.yen(E.buyJ(d) * x.pct / 2) },
            { l: '全額受ける', h: '費用 ' + E.yen(E.buyJ(d) * x.pct) + '。関係は深まる' }
          ]
        };
      case 'QWARN':
        return {
          kind: 'warn', title: '品質に不安の兆候', deal: d.id,
          body: S.name + 'の工場で、試作品が仕様に届いていないことが分かった。このまま量産に入ると不良が出るおそれがある。',
          opts: [
            { l: '技術者を送って是正させる', h: '費用 ' + E.yen(E.buyJ(d) * 0.006) + '。不良の確率が大きく下がる' },
            { l: '口頭で注意する', h: '費用なし。いくらかは効く' },
            { l: '様子を見る', h: '何もしない' }
          ]
        };
      case 'DEFECT': {
        const bd = x.sev === 1 ? 0.08 : 0.2, sd = x.sev === 1 ? 0.10 : 0.25;
        return {
          kind: 'bad', title: '船積み前検査で不良を発見', deal: d.id,
          body: '検査機関から報告。' + c.n + 'に' + (x.sev === 1 ? '軽度' : '重度') + 'の不良が見つかった。まだ船には積んでいない。',
          opts: [
            { l: '作り直させる', h: (x.sev === 1 ? '1〜2' : '3〜4') + '週の遅れ。費用は仕入先持ち' },
            { l: '訳あり品として値引きで売る', h: '仕入値 −' + pc(bd) + '、売値 −' + pc(sd) + '。販売先に正直に伝える' },
            { l: '黙ってそのまま出荷する', h: '発覚すればクレーム。コンプライアンス上の汚点になる' }
          ]
        };
      }
      case 'CLAIM': {
        const amt = d.arBook * x.rate;
        return {
          kind: 'bad', title: '納品後に品質クレーム', deal: d.id,
          body: C.name + 'から、納品した' + c.n + 'に不良があるとのクレーム。代金の' + pc(x.rate) + '(' + E.yen(amt) + ')の値引きを求めている。' + (d.order.inspect ? '' : '船積み前検査を付けていなかった。'),
          opts: [
            { l: '全額応じる', h: E.yen(amt) + 'の負担。信頼は保てる' },
            { l: '減額を交渉する', h: '通る見込み ' + pc(E.clamp(0.3 + (s ? s.st.sales : 40) * 0.005, 0, 0.9)) + '。通れば半額' },
            { l: '拒否する', h: '関係は大きく悪化。一方的に相殺されるおそれ' }
          ],
          foot: '支払った分は、仕様書の精度(' + D.SPEC[d.order.spec].n + ')に応じて仕入先に求償する。'
        };
      }
      case 'CUSTOMS': {
        const k = D.CTRY[C.country], o = [
          { l: '通関業者に追加で頼む', h: '費用 ' + E.yen(Math.max(10, d.est.sell * 0.003)) + '。遅れなし' },
          { l: '自分たちで対応する', h: '費用なし。1〜2週の遅れ' }
        ];
        if (k.risk >= 4) o.push({ l: '仲介人の言う「特別な手数料」を払う', h: '早いが、係官への賄賂にあたる' });
        return { kind: 'warn', title: '税関で貨物が止められた', deal: d.id, body: k.n + 'の税関が書類の追加提出を求め、貨物が保税倉庫で止まっている。', opts: o };
      }
      case 'OVERDUE':
        return {
          kind: 'bad', title: '入金が確認できない', deal: d.id,
          body: C.name + 'からの入金 ' + E.yen(d.ar) + ' が、期日を過ぎても確認できない。',
          opts: [
            { l: '督促状を送る', h: '来週の入金の見込みが少し上がる' },
            { l: '分割払いを提案する', h: '2週ごと4回。相手の資金繰りに合わせる' },
            { l: '今週は様子を見る', h: '訪問や法的措置は案件の画面から' }
          ]
        };
      case 'MISREMIT':
        return {
          kind: 'bad', title: '誤送金が発覚', deal: d.id,
          body: E.yen(x.amt) + 'の送金が、誤って別の口座に送られていた。' + S.name + 'には正しい口座へ送り直したが、誤送金分を取り戻さなければならない。',
          opts: [
            { l: '銀行に組戻しを依頼する', h: '2〜3週。受取人が応じなければ8割しか戻らない' },
            { l: '担当者を現地に飛ばして直談判する', h: '担当者が2週不在。語学力しだいで全額回収' }
          ]
        };
      case 'KICK':
        return {
          kind: 'warn', title: '購買担当から「協力金」の要求', deal: d.id,
          body: C.name + 'の購買担当が、個人口座への「協力金」(' + E.yen(d.est.sell * 0.01) + ')を求めてきた。断れば発注を取り消すとほのめかしている。',
          opts: [{ l: 'きっぱり断る', h: '話が流れるおそれがある' }, { l: '応じる', h: '商談は進むが、不正な支払いだ' }]
        };
      case 'CIRC':
        return {
          kind: 'warn', title: '内密の相談',
          body: p.name + 'の社長から内密の相談。「伝票だけ貴社を通させてほしい。商品は動かないが、口銭を2%払う」。金額は' + E.yen(x.x) + '。帳簿上の売上も立つ。',
          opts: [{ l: '断る', h: '実体のない取引には関わらない' }, { l: '応じる', h: '口銭 ' + E.yen(x.x * 0.02) + ' がすぐ入る' }]
        };
      case 'FRAUD':
        return { kind: 'bad', title: '販売先が姿を消した', deal: d.id, body: (p || C).name + 'と連絡が取れない。事務所はもぬけの殻だった。売掛金 ' + E.yen(x.ar) + ' が残っている。取り込み詐欺の可能性が高い。' + (d.pl.tradeIns ? '貿易保険の請求を。' : '保険は付けていない。') + '案件の画面から処理する。', opts: ack };
      case 'BANKRUPT':
        return { kind: 'bad', title: '販売先が倒産', deal: d.id, body: (p || C).name + 'が経営破綻した。売掛金 ' + E.yen(x.ar) + ' が残っている。' + (d.pl.tradeIns ? '貿易保険を請求できる。' : '保険は付けていない。') + '案件の画面から処理する。', opts: ack };
      case 'SUPFAIL':
        return { kind: 'bad', title: x.kind === 'vanished' ? '仕入先が前払金を持って消えた' : '仕入先が倒産', deal: d.id, body: (p ? p.name : '仕入先') + (x.kind === 'vanished' ? 'と連絡が取れなくなった。' : 'が経営破綻した。') + '商品は届かない。' + (x.lost > 0 ? '支払い済みの ' + E.yen(x.lost) + ' は戻らない。' : '') + '販売先には違約金 ' + E.yen(x.pen) + ' を支払った。', opts: ack };
      case 'CUSTFAIL':
        return { kind: 'bad', title: '納品前に販売先が破綻', deal: d.id, body: (p ? p.name : '販売先') + 'が破綻し、貨物の行き先がなくなった。仕入値 ' + E.yen(x.buyJ) + ' の貨物を ' + E.yen(x.resale) + ' で転売して処分した。', opts: ack };
      case 'DAMAGE':
        return { kind: 'bad', title: '輸送中に貨物が損傷', deal: d.id, body: '荒天で貨物の' + pc(x.fr) + 'が損傷し、その分は納品できない。' + (x.comp ? '海上保険から ' + E.yen(x.comp) + ' が支払われた。' : '海上保険を付けていなかったため、全額が損失になる。'), opts: ack };
      case 'CTRY':
        return { kind: 'bad', title: D.CTRY[x.k].n + 'で非常事態', body: x.t + '。現地の企業は体力を削られ、送金と出荷が数週間止まる。' + (x.n ? 'あなたの進行中の案件' + x.n + '件が影響を受ける。' : '') + (x.iv ? '投資先' + x.iv + '件の収益も落ち込む。' : ''), opts: ack };
      case 'COMPHIT':
        return { kind: 'bad', title: 'コンプライアンス部から呼び出し', body: p.name + 'が' + (x.kind === 'sanc' ? '制裁対象' : '反社会的勢力の関係先') + 'だったことが判明した。' + (x.checked ? '事前にチェックを行っていたため、処分は注意にとどまった。' : '事前のチェックを怠っていたとして、' + E.yen(x.fine) + 'の損失処理と厳重注意を受けた。') + '同社との取引は停止される。', opts: ack };
      case 'CIRCBUST':
        return { kind: 'bad', title: '循環取引が破綻', body: '伝票だけを通していた取引の輪が崩れた。実体のない売掛金 ' + E.yen(x.loss) + ' が損失になり、社内調査が始まった。評判は地に落ちた。', opts: ack };
      case 'QUIT':
        return { kind: 'bad', title: x.name + 'が退職', body: x.name + 'が退職届を出した。「これ以上は体がもちません」。担当していた案件はあなたが引き継ぐ。', opts: ack };
      case 'OVERRUN': {
        const v = G.invs.find(i => i.id === x.inv), you = G.staff.find(i => i.you);
        return {
          kind: 'warn', title: '建設費が膨らんでいる',
          body: v.name + 'の建設で、工費が当初より' + pc(x.pct) + '(' + E.yen(v.cost * x.pct) + ')膨らむ見通しになった。',
          opts: [
            { l: '追加で出資する', h: E.yen(v.cost * x.pct) + 'を払う' },
            { l: '仕様を縮小する', h: '追加費用なし。完成後の収益が12%下がる' },
            { l: '建設業者と交渉する', h: '通る見込み ' + pc(E.clamp(0.3 + you.st.pm * 0.005, 0, 0.9)) + '。失敗すると4週の遅れ' }
          ]
        };
      }
      case 'IMPAIR': {
        const v = G.invs.find(i => i.id === x.inv);
        return { kind: 'bad', title: '投資先の減損', body: v.name + 'の収益が計画を大きく下回り続けている。帳簿価額を ' + E.yen(x.im) + ' 切り下げた。', opts: ack };
      }
      case 'QUAR':
        return {
          kind: 'bad', title: '検疫で不合格', deal: d.id,
          body: D.CTRY[C.country].n + 'の検疫で、' + c.n + 'から基準を超える残留物が検出された。このままでは輸入できない。' + (d.order.inspect ? '' : '船積み前検査を付けていれば、出荷前に分かったはずだ。'),
          opts: [
            { l: '再検査を申請する', h: '1〜2週の遅れ。通る見込み ' + (d.order.inspect ? '75' : '55') + '%。落ちれば半値での引き渡し' },
            { l: '加工用に格下げして引き取ってもらう', h: '売値が4割下がる。遅れはない' },
            { l: '仕入先に積み戻す', h: '販売先に違約金2%。仕入代金は仕様書の精度(' + D.SPEC[d.order.spec].n + ')に応じて取り戻す' }
          ]
        };
      case 'SEIZE': {
        const audited = S.inv.esg && !S.inv.esg.bad;
        return {
          kind: 'bad', title: '当局が貨物を差し止め', deal: d.id,
          body: D.CTRY[C.country].n + 'の当局が、' + S.name + 'から仕入れた' + c.n + 'を港で差し止めた。' + (x.dk === 'labor' ? '強制労働で作られた疑いがあるという。' : '違法に伐採・漁獲・採掘された疑いがあるという。') + (audited ? '手元には、問題なしとした監査報告書がある。' : '仕入先の人権・環境の監査はしていなかった。'),
          opts: [
            { l: '書類を出して争う', h: '4週かかる。差し止めが解かれる見込みは五分。負ければ没収' },
            { l: '積み戻して別の国で処分する', h: '仕入値の55%で処分。販売先に違約金2%' }
          ]
        };
      }
      case 'EXPHOLD':
        return { kind: 'bad', title: '輸出許可の確認もれ', deal: d.id, body: c.n + 'は軍事転用のおそれがある品目にあたる。該非判定をしないまま船積みしようとして、税関で' + x.w + '週止められた。無許可輸出の一歩手前で、社内でも問題になっている。', opts: ack };
      case 'THIRDPAY':
        return {
          kind: 'warn', title: '見知らぬ会社からの入金', deal: d.id,
          body: C.name + 'が、代金 ' + E.yen(d.ar) + ' を「グループ会社から払う」と言ってきた。送金元は、この取引と何の関係もない第三国の法人だ。',
          opts: [{ l: '本人名義での支払いを求める', h: '入金は少し遅れる' }, { l: 'そのまま受け取る', h: '予定どおり入金される。資金の出どころは分からない' }]
        };
      case 'DOCS': return { special: 'DOCS', deal: d.id, opts: ack };
      case 'SHADY': {
        const t = D.SHADY[x.k];
        const found = x.known === 'bad' ? '【調査の結果】懸念を裏づける事実が出てきた。この話は黒だ。' : x.known === 'clean' ? '【調査の結果】調べたかぎり、不審な点は出てこなかった。' : x.known === 'unclear' ? '【調査の結果】白とも黒とも言い切れる材料は出てこなかった。' : '';
        const o = [{ l: '断る', h: '何も起きない' }];
        if (!x.known) o.push({ l: '裏を取ってから決める', h: '調査費 ' + E.yen(Math.max(20, x.x * 0.004)) + '。2週後に結果が出る' });
        o.push({ l: '話に乗る', h: '利益 ' + E.yen(x.x * t.gain) + ' がすぐ入る' });
        return { kind: 'warn', title: t.t, body: t.b + ' 金額は' + E.yen(x.x) + '。' + (found ? ' ' + found : ''), opts: o };
      }
      case 'BOMB': {
        const yen = E.yen;
        if (x.t === 'DIVERT') return { kind: 'bad', title: '迂回輸出が発覚', body: p.name + 'に売った品が、輸出の禁じられた先へ転売されていた。' + (x.checked ? '最終需要者を確認し誓約書を取っていたため、当局の処分は注意にとどまった。' : '最終需要者を確かめていなかった。当局から' + yen(x.fine) + 'の制裁金と厳重な処分を受けた。') + '同社との取引は停止される。', opts: ack };
        if (x.t === 'AML') return { kind: 'bad', title: '資金洗浄の疑いで当局が照会', body: p.name + 'との取引が、犯罪収益の洗浄に使われた疑いで調べられている。' + (x.checked ? '実質的支配者を確認した記録を出し、関与はないと認められた。' : '相手が何者かを確かめた記録がなく、' + yen(x.fine) + 'の損失処理と重い処分を受けた。') + '同社との取引は停止される。', opts: ack };
        if (x.t === 'NGO') return { kind: 'bad', title: '仕入先の強制労働が報じられた', body: '人権団体の報告書が、' + p.name + 'の工場での強制労働を告発した。' + (x.checked ? '監査を行い問題なしとの報告を得ていたことを説明し、批判は限られた。' : '買い手として会社の名前が載った。販売先からも説明を求められ、評判に大きな傷がついた。') + 'この先も取引を続けるかは、あなたが決める。', opts: ack };
        if (x.t === 'ILLEGAL') return { kind: 'bad', title: '違法な調達が発覚', body: p.name + 'から仕入れた品に、許可のない伐採地・漁場・採掘地のものが混じっていたと当局が発表した。' + (x.checked ? '監査の記録があったため、処分は注意にとどまった。' : yen(x.fine) + 'の損失処理と処分を受けた。'), opts: ack };
        const t = D.SHADY[x.tk];
        return { kind: 'bad', title: t.t + 'の結末', body: t.bad + ' 損失は' + yen(x.loss) + '。', opts: ack };
      }
      case 'YEAREND': return { special: 'YEAREND', opts: ack };
      default: return { kind: 'info', title: 'お知らせ', body: '', opts: ack };
    }
  };

  /* ---------- 事案への対応 ---------- */
  E.resolve = function (id, i) {
    const G = E.G, idx = G.pending.findIndex(e => e.id === id);
    if (idx < 0) return { msg: '' };
    const ev = G.pending[idx]; G.pending.splice(idx, 1);
    const x = ev.d, d = x.deal ? E.DL(x.deal) : null;
    if (x.deal && (!d || d.phase === 'cancelled')) return { msg: '' };
    const S = d ? E.P(d.sid) : null, C = d ? E.P(d.cuid) : null, s = d ? E.S(d.staffId) : null;
    let msg = '', kind = 'info';
    const say = (m, k) => { msg = m; kind = k || 'info'; if (d) E.dlog(d, m, k); };
    switch (ev.type) {
      case 'DELAY': case 'DELAYLATE': {
        const late = ev.type === 'DELAYLATE';
        if (i === 0) {
          E.payExp(d, 'trouble', E.buyJ(d) * (late ? 0.015 : 0.008) * x.w);
          const rec = Math.min(x.w, E.ri(1, 2)); d.prodLeft -= rec; d.supDelay = Math.max(0, d.supDelay - rec);
          say('追加費用を払って遅れを' + rec + '週取り戻した', 'good');
          if (d.prodLeft <= 0) { if (late) { d.prodLeft = 0; E.endProd(d); } else d.prodLeft = 1; }
        } else if (i === 1) {
          if (E.rnd() < E.extProb(d, late ? 0.15 : 0)) { d.due += x.w; C.rel = Math.max(0, C.rel - 1); say(C.name + 'が納期の' + x.w + '週延長を了承してくれた', 'good'); }
          else { C.rel = Math.max(0, C.rel - 3); say(C.name + 'は納期の延長を認めなかった', 'bad'); }
        } else say('遅れを受け入れて待つことにした');
        break;
      }
      case 'HIKE':
        if (i === 0) {
          S.rel = Math.max(0, S.rel - 5);
          if (E.rnd() < 0.8 - S.h.integ / 100) { const w = E.ri(1, 3); d.prodLeft += w; d.supDelay += w; d.tags.delay = (d.tags.delay || 0) + w; say('値上げは断ったが、' + S.name + 'に出荷を後回しにされた。' + w + '週の遅れ', 'bad'); }
          else say(S.name + 'は契約どおりの価格で引き下がった', 'good');
        } else { const r = i === 1 ? x.pct / 2 : x.pct; d.buyAmt *= 1 + r; d.tags.hike = r; S.rel = Math.min(100, S.rel + (i === 1 ? 1 : 5)); say('仕入値の' + Math.round(r * 1000) / 10 + '%引き上げを受け入れた', 'warn'); }
        break;
      case 'QWARN':
        if (i === 0) { E.payExp(d, 'trouble', E.buyJ(d) * 0.006); d.qFix = 0.3; S.h.quality = Math.min(98, S.h.quality + 2); say('技術者を送り、工程を是正させた', 'good'); }
        else if (i === 1) { d.qFix = 0.7; say('口頭で改善を求めた'); }
        else say('品質の兆候は様子を見ることにした');
        break;
      case 'DEFECT':
        if (i === 0) {
          const w = x.sev === 1 ? E.ri(1, 2) : E.ri(3, 4);
          d.phase = 'prod'; d.prodLeft = w; d.supDelay += w; d.tags.delay = (d.tags.delay || 0) + w; d.qFix *= 0.4;
          say('不良品を作り直させる。' + w + '週の遅れ', 'warn');
        } else if (i === 1) {
          const bd = x.sev === 1 ? 0.08 : 0.2, sd = x.sev === 1 ? 0.10 : 0.25;
          d.buyAmt *= 1 - bd; d.sellAmt *= 1 - sd; d.tags.discount = 1;
          if (d.paidS > 0 && S.h.integ > 30) { const r = d.paidS * bd; E.cash(r, d); d.paidS -= r; }
          C.rel = Math.max(0, C.rel - 2);
          say('販売先に事情を伝え、訳あり品として値引きで出荷した', 'warn'); E.shipOut(d);
        } else { d.defect = x.sev; d.tags.hush = 1; G.comp = Math.min(100, G.comp + 4); say('不良を知らせないまま出荷した', 'bad'); E.shipOut(d); }
        break;
      case 'CLAIM': {
        const base = d.arBook * x.rate; let loss = base;
        if (i === 0) { C.rel = Math.min(100, C.rel + 2); say('クレームに全額応じ、' + E.yen(loss) + 'を値引きした', 'warn'); }
        else if (i === 1) {
          if (E.rnd() < E.clamp(0.3 + (s ? s.st.sales : 40) * 0.005 + (d.pl.cl && d.pl.cl.arb ? 0.15 : 0), 0, 0.9)) { loss = base / 2; say('交渉の末、値引きを半額の' + E.yen(loss) + 'に抑えた', 'good'); E.grow(s, 'sales', 0.4); }
          else { C.rel = Math.max(0, C.rel - 3); say('交渉は通らず、' + E.yen(loss) + 'を値引きした', 'bad'); }
        } else {
          C.rel = Math.max(0, C.rel - 12);
          if (E.rnd() < (d.pl.cl && d.pl.cl.arb ? 0.25 : 0.6)) { loss = base * 1.2; d.disputed = true; say(C.name + 'は支払いから' + E.yen(loss) + 'を一方的に差し引くと通告してきた', 'bad'); }
          else { loss = 0; say(C.name + 'は不満を残しつつ引き下がった', 'warn'); }
        }
        if (loss > 0) {
          E.post(d, 'trouble', loss);
          if (d.ar > 0) d.ar = Math.max(0, d.ar - loss); else E.cash(-loss, d);
          const rec = Math.min(loss, loss * D.SPEC[d.order.spec].rec * (S.h.integ > 35 ? 1 : 0.3) * (1 + (G.pol.legal ? 0.2 : 0) + G.clause * 0.06));
          if (rec > 0.5) {
            E.post(d, 'recover', rec);
            const fromAp = Math.min(rec, d.ap); d.ap -= fromAp; if (rec - fromAp > 0) E.cash(rec - fromAp, d);
            S.rel = Math.max(0, S.rel - 3);
            E.dlog(d, '仕入先に求償し、' + E.yen(rec) + 'を取り戻した', 'good');
            msg += '。仕入先から' + E.yen(rec) + 'を取り戻した';
          }
        }
        break;
      }
      case 'CUSTOMS':
        if (i === 0) { E.payExp(d, 'trouble', Math.max(10, d.est.sell * 0.003)); say('通関業者の手配で、遅れなく通関できた', 'good'); }
        else if (i === 1) { d.cusWait = E.ri(1, 2); say('自力で書類をそろえる。' + d.cusWait + '週の遅れ', 'warn'); }
        else { G.comp = Math.min(100, G.comp + 14); d.tags.bribe = 1; say('係官に便宜を図ってもらい、貨物はすぐに出た', 'bad'); }
        break;
      case 'OVERDUE':
        if (i === 0) { const r = E.collectAct(d.id, 'remind'); msg = r.msg || ''; }
        else if (i === 1) { const r = E.collectAct(d.id, 'inst'); msg = r.msg || ''; }
        else msg = '今週は様子を見ることにした';
        break;
      case 'MISREMIT':
        if (i === 1 && s && !E.busy(s)) {
          G.tasks.push({ id: G.nid++, kind: 'mis', deal: d.id, staffId: s.id, left: 2 });
          d.mis = { amt: x.amt, st: 'wait', left: 2, rate: E.rnd() < 0.55 + s.st.lang * 0.004 ? 1 : 0.85 };
          say(s.name + 'が現地へ飛んだ。結果は2週後', 'warn');
        } else {
          d.mis = { amt: x.amt, st: 'wait', left: E.ri(2, 3), rate: E.rnd() < 0.75 ? 1 : 0.8 };
          say((i === 1 ? '担当者の手が空いていないため、' : '') + '銀行に組戻しを依頼した', 'warn');
        }
        break;
      case 'KICK':
        if (i === 0) {
          if (E.rnd() < 0.35) { C.rel = Math.max(0, C.rel - 6); E.cancelDeal(d, '協力金を断ったところ、' + C.name + 'が発注を取り下げた'); msg = '協力金を断った。' + C.name + 'は発注を取り下げた'; kind = 'bad'; }
          else { E.repUp(0.5); say('協力金を断った。相手は引き下がり、商談はそのまま進む', 'good'); }
        } else { E.payExp(d, 'trouble', d.est.sell * 0.01); G.comp = Math.min(100, G.comp + 16); C.rel = Math.min(100, C.rel + 5); d.tags.bribe = 1; say('購買担当に協力金を支払った', 'bad'); }
        break;
      case 'CIRC': {
        const p = E.P(x.pid);
        if (i === 0) { if (p) p.rel = Math.max(0, p.rel - 3); E.repUp(1); msg = '実体のない取引は断った'; kind = 'good'; }
        else {
          const g = x.x * 0.02; G.cash += g; G.fy.other += g; G.comp = Math.min(100, G.comp + 22);
          if (E.rnd() < 0.5) G.bombs.push({ w: G.week + E.ri(10, 30), k: 'CIRC', x: x.x, pid: x.pid });
          msg = '伝票を通し、口銭 ' + E.yen(g) + ' を受け取った'; kind = 'bad';
        }
        break;
      }
      case 'QUAR':
        if (i === 0) { d.cusWait = E.ri(1, 2); d.quarRoll = true; say('再検査を申請した。結果は' + d.cusWait + '週後', 'warn'); }
        else if (i === 1) { d.sellAmt *= 0.6; C.rel = Math.max(0, C.rel - 3); d.tags.downgrade = 1; say('加工用に格下げし、4割引で引き取ってもらうことにした', 'warn'); }
        else { const sv = E.buyJ(d) * D.SPEC[d.order.spec].rec * (S.h.integ > 35 ? 1 : 0.3); S.rel = Math.max(0, S.rel - 5); E.closeLoss(d, sv, '検疫不合格の貨物を仕入先に積み戻した。' + E.yen(sv) + 'を取り戻した'); msg = '貨物を積み戻した。仕入先から' + E.yen(sv) + 'を取り戻した'; kind = 'bad'; }
        break;
      case 'SEIZE':
        if (!(S.inv.esg && !S.inv.esg.bad)) { G.comp = Math.min(100, G.comp + 10); E.repUp(-4); }
        S.exposed = x.dk === 'labor' ? 'NGO' : 'ILLEGAL';
        if (i === 0) { d.cusWait = 4; d.seizeRoll = true; say('当局に書類を出して争う。結論は4週後', 'warn'); }
        else { const sv = E.buyJ(d) * 0.55; E.closeLoss(d, sv, '差し止められた貨物を積み戻し、' + E.yen(sv) + 'で処分した'); msg = '貨物を積み戻して処分した'; kind = 'bad'; }
        break;
      case 'THIRDPAY':
        if (i === 0) { C.rel = Math.max(0, C.rel - 3); d.payDue = G.week + E.ri(1, 2); say('本人名義の口座から払うよう求めた', 'good'); }
        else {
          G.comp = Math.min(100, G.comp + 12); d.tags.tp = 1; E.collectFull(d);
          if (!G.bombs.some(b => b.k === 'AML' && b.did === d.id)) G.bombs.push({ w: G.week + E.ri(6, 16), k: 'AML', pid: C.id, x: d.arBook, did: d.id });
          say('第三者からの入金をそのまま受け取った', 'bad');
        }
        break;
      case 'SHADY': {
        const t = D.SHADY[x.k], inv = !x.known && i === 1, take = x.known ? i === 1 : i === 2;
        if (inv) { E.sga(Math.max(20, x.x * 0.004)); G.bombs.push({ w: G.week + 2, k: 'SHADYR', tk: x.k, x: x.x, bad: x.bad }); msg = '調査会社に裏取りを頼んだ。結果は2週後'; }
        else if (take) {
          const g = x.x * t.gain; G.cash += g; G.fy.other += g;
          if (x.bad) { G.bombs.push({ w: G.week + E.ri(5, 20), k: 'SHADYB', tk: x.k, x: x.x }); if (x.known === 'bad') G.comp = Math.min(100, G.comp + 10); msg = '話に乗り、' + E.yen(g) + 'を手にした'; kind = 'warn'; }
          else { E.repUp(1); msg = '話に乗り、' + E.yen(g) + 'を手にした。' + t.clean; kind = 'good'; }
        } else {
          if (x.bad) { E.repUp(0.5); if (E.rnd() < 0.6) G.bombs.push({ w: G.week + E.ri(4, 14), k: 'SHADYN', tk: x.k }); }
          msg = '話を断った'; kind = 'info';
        }
        break;
      }
      case 'OVERRUN': {
        const v = G.invs.find(k => k.id === x.inv), you = G.staff.find(k => k.you); if (!v) break;
        const amt = v.cost * x.pct;
        if (i === 0) { G.cash -= amt; v.paid += amt; msg = v.name + 'に ' + E.yen(amt) + ' を追加出資した'; kind = 'warn'; }
        else if (i === 1) { v.h.f = +(v.h.f * 0.88).toFixed(2); msg = v.name + 'の仕様を縮小した'; kind = 'warn'; }
        else if (E.rnd() < E.clamp(0.3 + you.st.pm * 0.005, 0, 0.9)) { G.cash -= amt * 0.3; v.paid += amt * 0.3; msg = '粘り強い交渉で、追加負担を ' + E.yen(amt * 0.3) + ' に抑えた'; kind = 'good'; E.grow(you, 'pm', 0.5); }
        else { G.cash -= amt; v.paid += amt; v.left += 4; msg = '交渉は決裂。全額を負担したうえ、工期が4週延びた'; kind = 'bad'; }
        break;
      }
      default: break;
    }
    return { msg, kind };
  };

  /* ---------- 部下の起案 ---------- */
  E.genProposal = function (s) {
    const G = E.G, combos = [];
    const Ss = G.partners.filter(p => p.role === 'S' && E.pOK(p) && p.pol !== 'no'), Cs = G.partners.filter(p => p.role === 'C' && E.pOK(p) && p.pol !== 'no');
    Ss.forEach(S => S.items.forEach(it => {
      if (!E.catOpen(D.COMM[it.cid].cat) || E.itemBusy(S, it.cid)) return;
      Cs.forEach(C => { if (C.items.some(j => j.cid === it.cid) && !E.itemBusy(C, it.cid) && !G.props.some(x => x.pl.cid === it.cid && (x.pl.sid === S.id || x.pl.cuid === C.id))) combos.push([it.cid, S.id, C.id]); });
    }));
    if (!combos.length) return null;
    for (let t = 0; t < 4; t++) {
      const cb = E.pick(combos), S = E.P(cb[1]), C = E.P(cb[2]);
      if ((E.sevFlag(S) || E.sevFlag(C)) && s.st.credit > 40) continue;
      const pl = E.newPlan(cb[0], cb[1], cb[2]); if (!pl) continue;
      pl.staffId = s.id;
      pl.qty = Math.min(pl.maxQty, E.niceQty(pl.maxQty * E.pick([0.5, 0.75, 1, 1])));
      pl.buyPrice *= 1 - s.st.sales * 0.00012; pl.sellPrice *= 1 + s.st.sales * 0.00012; pl.negoS = pl.negoC = 2;
      const careful = E.rnd() < s.st.credit / 100;
      pl.payC = C.country === 'JP' ? E.pick(['open30', 'open60', 'open60', 'open90']) : E.pick(['lc', 'open30', 'open60', 'open60']);
      pl.payS = S.rel >= 40 && E.rnd() < 0.3 ? 'after' : (E.rnd() < 0.15 ? 'advance' : 'lc');
      pl.deadline = E.rnd() < 0.15 ? 'tight' : 'std';
      if (E.termOK(pl, 'S', pl.payS)) pl.payS = ['lc', 'advance'].find(t => !E.termOK(pl, 'S', t)) || 'lc';
      if (E.termOK(pl, 'C', pl.payC)) pl.payC = ['open60', 'open30', 'lc'].find(t => !E.termOK(pl, 'C', t)) || 'open30';
      const lockS = S.h.fraud, lockC = C.h.fraud;
      let est = E.planCalc(pl);
      pl.hedge = est.fxExpo > 1 && E.rnd() < s.st.ops / 100 + 0.1;
      pl.tradeIns = est.open && D.CTRY[C.country].risk >= 3 && careful && !E.insOK(C);
      if (careful) {
        if (lockS || lockC) continue; // 条件を譲らない相手は、慎重な部下なら持ってこない
        if (est.open && E.exposure(C) + est.expC > C.limit) { if (C.country !== 'JP') pl.payC = 'lc'; else if (!E.insOK(C)) pl.tradeIns = true; }
        if (pl.payS === 'advance') pl.payS = 'lc';
      }
      est = E.planCalc(pl);
      if (est.buy > E.fundsFree() * 0.8) continue;
      if (E.rnd() < 0.3 * (1.2 - s.st.ops / 100)) pl.docErr = 'CALC';
      est = E.planCalc(pl);
      if (est.docNet <= 0) continue;
      const pr = { id: G.nid++, staffId: s.id, pl, w: G.week, until: G.week + 3, rev: 0 };
      G.props.push(pr);
      return pr;
    }
    return null;
  };
  E.fixIssue = function (pr, c) {
    const pl = pr.pl, S = E.P(pl.sid), C = E.P(pl.cuid);
    if (c === 'CALC') delete pl.docErr;
    else if (c === 'FX') pl.hedge = true;
    else if (c === 'S_ADV') pl.payS = 'lc';
    else if (c === 'TIGHT') pl.deadline = 'std';
    else if (c === 'CONC') pl.qty = Math.max(1, E.niceQty(pl.qty * 0.6));
    else if (c === 'MARGIN' || c === 'LOSS') { pl.sellPrice *= 1.006; pl.buyPrice *= 0.994; }
    else if (c === 'COMP') {
      [S, C].forEach(p => { if (!p.inv.comp) { E.sga(E.invCost(p, 'comp')); E.doInv(p, 'comp', null); } });
      if (E.sevFlag(S) || E.sevFlag(C)) pr.dead = true;
    } else if (c === 'C_OLD') { E.sga(E.invCost(C, 'agency')); E.doInv(C, 'agency', null); }
    else if (c === 'REDFLAG') pr.dead = true;
    else if (c === 'KYC') {
      [S, C].forEach(p => E.unknowns(p, pl.cid).forEach(u => { if (u.t === 'ubo' || u.t === 'enduse' || u.t === 'esg') { E.sga(E.invCost(p, u.t)); E.doInv(p, u.t, E.S(pr.staffId)); } }));
      if (E.sevFlag(S) || E.sevFlag(C)) pr.dead = true;
    }
    else if (['C_NOINV', 'C_LIMIT', 'RATING', 'CTRY', 'POLICY'].includes(c)) {
      if (c === 'POLICY' && pl.payS === 'advance') pl.payS = 'lc';
      if (C.country !== 'JP') pl.payC = 'lc';
      else if (C.rel >= 50) pl.payC = 'advance';
      else {
        if (!C.inv.agency) { E.sga(E.invCost(C, 'agency')); E.doInv(C, 'agency', null); }
        pl.tradeIns = !E.insOK(C);
        const est = E.planCalc(pl), room = Math.max(0, (C.limit || 0) - E.exposure(C));
        if (est.expC > room) { if (room <= 0) pr.dead = true; else pl.qty = Math.max(1, E.niceQty(pl.qty * room / est.expC * 0.9)); }
      }
    }
  };
  E.reviewProp = function (id, dec, flags) {
    const G = E.G, pr = G.props.find(p => p.id === id); if (!pr) return { ok: false };
    const s = E.S(pr.staffId), nm = s ? s.name : '担当者', issues = E.audit(pr.pl), codes = issues.map(i => i.c);
    flags = flags || [];
    if (dec === 'return' && !flags.length) return { ok: false, msg: '差し戻すなら、指摘する点を選んでください' };
    E.mission('prop'); G.stats.reviews++;
    const drop = () => { G.props = G.props.filter(p => p.id !== id); };
    if (dec === 'reject') {
      drop(); const just = issues.some(i => i.s === 3);
      if (s) s.morale = E.clamp(s.morale - (just ? 1 : 5), 0, 100);
      return { ok: true, dec, msg: just ? nm + 'は「確かに無理がありました」と引き下がった' : nm + 'は納得のいかない顔で席に戻った', codes };
    }
    if (dec === 'return') {
      const hits = flags.filter(f => codes.includes(f)), wrong = flags.filter(f => !codes.includes(f));
      hits.forEach(c => E.fixIssue(pr, c));
      if (s) { hits.forEach(c => E.grow(s, c === 'FX' || c === 'CALC' ? 'ops' : 'credit', 0.7)); s.morale = E.clamp(s.morale + hits.length - wrong.length * 3, 0, 100); }
      if (hits.length && !wrong.length) G.stats.reviewsOK++;
      if (pr.dead) { drop(); return { ok: true, dec, hits, wrong, dead: true, msg: nm + 'は調べ直した結果、起案を取り下げた' }; }
      pr.rev++; pr.until = G.week + 3;
      return { ok: true, dec, hits, wrong, left: E.audit(pr.pl).length };
    }
    const missed = issues.filter(i => i.s >= 2).map(i => i.c);
    const res = E.submitPlan(pr.pl, { prop: true });
    drop();
    if (!res.ok) {
      // 審査部の否決と与信超過は、課長が見抜くべきだった穴。相手の都合や資金繰りで流れた場合は責めない
      const penal = !!res.rejected || !!(res.blocked && res.issues.some(i => i.c === 'C_LIMIT' || i.c === 'S_ADV'));
      if (s) s.morale = E.clamp(s.morale - 2, 0, 100);
      if (penal) E.repUp(-1);
      return { ok: true, dec, approved: false, res, missed, penal };
    }
    if (!missed.length) { G.stats.reviewsOK++; if (s) s.morale = Math.min(100, s.morale + 3); }
    res.deal.fromProp = true;
    return { ok: true, dec, approved: true, res, missed };
  };

  /* ---------- 引き合い ---------- */
  E.genInquiry = function () {
    const G = E.G;
    if (G.inq.length >= 4 || E.rnd() > 0.16 + G.rep * 0.003) return;
    const known = G.partners.filter(x => E.pOK(x) && !(x.sp && x.sp.until >= G.week) && x.items.some(i => E.catOpen(D.COMM[i.cid].cat)));
    let p, isNew = false;
    if (known.length && E.rnd() < 0.6) p = E.pick(known);
    else if (G.partners.length < 85) { p = E.genPartner({ fraudP: 0.2, src: '先方からの引き合い' }); isNew = true; }
    if (!p) return;
    const its = p.items.filter(i => E.catOpen(D.COMM[i.cid].cat) && !E.itemBusy(p, i.cid)); if (!its.length) return;
    const it = E.pick(its), b = +E.rf(0.012, 0.035).toFixed(3), until = G.week + (isNew ? 3 : 4);
    p.sp = { cid: it.cid, b, until };
    G.inq.push({ id: G.nid++, pid: p.id, cid: it.cid, b, until, isNew });
    E.wl((isNew ? '面識のない' : '') + p.name + 'から、' + D.COMM[it.cid].n + 'の' + (p.role === 'C' ? '買い' : '売り') + '引き合いが届いた', 'info', { p: p.id });
  };

  /* ---------- 社員 ---------- */
  E.genCand = function (young) {
    const G = E.G;
    return young ? E.genStaff({ base: 32, spread: 6, age: E.ri(22, 25), pot: E.ri(4, 5) }) : E.genStaff({ base: 44 + G.rank * 3, spread: 12 });
  };
  E.hireCost = c => Math.round(c.sal * 0.15);
  E.recruit = function () {
    const G = E.G;
    if ((G.cd.recruit || 0) > G.week) return { ok: false, msg: '募集はあと' + (G.cd.recruit - G.week) + '週かけられません' };
    E.sga(120); G.cd.recruit = G.week + 8;
    G.cands = [E.genCand(), E.genCand(), E.genCand(true)];
    return { ok: true };
  };
  E.hire = function (i) {
    const G = E.G, c = G.cands[i]; if (!c) return { ok: false };
    if (G.staff.length >= E.rank().staffMax) return { ok: false, msg: 'いまの役職で持てる部下は' + (E.rank().staffMax - 1) + '人までです' };
    E.sga(E.hireCost(c)); c.joined = G.week; G.staff.push(c); G.cands.splice(i, 1);
    return { ok: true, s: c };
  };
  E.train = function (sid, stat) {
    const G = E.G, s = E.S(sid); if (!s || E.busy(s)) return { ok: false, msg: 'その社員はいま手が離せません' };
    E.sga(60); G.tasks.push({ id: G.nid++, kind: 'train', staffId: sid, stat, left: 2 });
    return { ok: true };
  };
  E.talk = function (sid) {
    const G = E.G, s = E.S(sid); if (!s) return { ok: false };
    if (s.cd.talk > G.week) return { ok: false, msg: '面談はあと' + (s.cd.talk - G.week) + '週あけましょう' };
    s.morale = Math.min(100, s.morale + 8); s.cd.talk = G.week + 4;
    return { ok: true };
  };
  E.leave = function (sid) {
    const G = E.G, s = E.S(sid); if (!s || E.busy(s)) return { ok: false, msg: 'その社員はいま手が離せません' };
    G.tasks.push({ id: G.nid++, kind: 'leave', staffId: sid, left: 1 });
    return { ok: true };
  };
  E.reassign = function (did, sid) {
    const d = E.DL(did), s = E.S(sid); if (!d || !s) return { ok: false };
    if (E.load(s) > E.cap(s)) return { ok: false, msg: s.name + 'はこれ以上案件を持てません' };
    d.staffId = sid; E.dlog(d, '担当を' + s.name + 'に変更');
    return { ok: true };
  };
  E.quit = function (s) {
    const G = E.G, you = G.staff.find(k => k.you);
    G.deals.forEach(d => { if (d.staffId === s.id) d.staffId = you.id; });
    G.tasks = G.tasks.filter(t => t.staffId !== s.id);
    G.props = G.props.filter(p => p.staffId !== s.id);
    G.staff = G.staff.filter(k => k.id !== s.id);
    E.ev('QUIT', { name: s.name });
  };
  E.taskLabel = function (t) {
    if (t.kind === 'prospect') return E.PROSPECT[t.m].n;
    if (t.kind === 'inv') { const p = E.P(t.pid); return (p ? p.name : '') + 'の' + D.INV[t.type].n; }
    if (t.kind === 'train') return D.STAT_N[t.stat] + '研修';
    if (t.kind === 'leave') return '休暇';
    if (t.kind === 'colvisit') return '回収交渉の訪問';
    if (t.kind === 'mis') return '誤送金の回収交渉';
    if (t.kind === 'remed') { const p = E.P(t.pid); return (p ? p.name : '') + 'の是正'; }
    if (t.kind === 'fs') { const o = E.G.opps.find(x => x.id === t.opp); return (o ? o.name : '投資案件') + (t.deep ? 'の詳細デューデリ' : 'の事業性調査'); }
    return '業務';
  };
  E.finishTask = function (t) {
    const s = t.staffId ? E.S(t.staffId) : null;
    if (t.kind === 'prospect') E.finishProspect(t);
    else if (t.kind === 'inv') { const p = E.P(t.pid); if (p && E.pOK(p)) E.doInv(p, t.type, s); }
    else if (t.kind === 'train') {
      if (s) { const up = E.ri(3, 5) + (s.pot >= 4 ? 1 : 0); s.st[t.stat] = Math.min(99, s.st[t.stat] + up); s.sal = E.salary(s); E.wl(s.name + 'が研修を終えた(' + D.STAT_N[t.stat] + ' +' + up + ')', 'good'); }
    } else if (t.kind === 'leave') { if (s) { s.morale = Math.min(100, s.morale + 18); E.wl(s.name + 'が休暇から戻った', 'info'); } }
    else if (t.kind === 'colvisit') {
      const d = E.DL(t.deal);
      if (d && s) {
        const h = E.P(d.cuid).h.health;
        const m = h >= 50 ? '先方は一時的な資金のずれと説明。払う意思はある' : h >= 30 ? '先方の資金繰りはかなり苦しい。分割なら応じられそうだ' : '先方は倒産寸前に見える。早めに保全を';
        E.dlog(d, s.name + 'の報告: ' + m, h >= 50 ? 'info' : 'warn'); E.wl(d.name + ' 回収訪問の報告: ' + m, h >= 50 ? 'info' : 'warn', { d: d.id });
        E.grow(s, 'sales', 0.4);
      }
    } else if (t.kind === 'fs') E.finishFS(t);
    else if (t.kind === 'remed') E.finishRemed(t);
  };
  E.tickStaff = function () {
    const G = E.G; let sal = 0;
    G.staff.slice().forEach(s => {
      sal += s.sal / 48;
      const over = E.load(s) - E.cap(s);
      if (over > 0) s.morale = Math.max(0, s.morale - 2 * over);
      else if (s.morale < 65) s.morale += 0.5; else if (s.morale > 75) s.morale -= 0.3;
      if (!s.you && s.morale < 20 && E.rnd() < 0.12) E.quit(s);
    });
    let pol = 0; Object.keys(D.POL).forEach(k => { if (G.pol[k]) pol += D.POL[k].c * [0, 1, 2, 4, 8, 12][G.rank]; });
    E.sga(sal + 30 * [0, 0.5, 2.5, 6, 15, 30][G.rank] + pol);
    G.comp = Math.max(0, G.comp - (G.pol.ethics ? 0.25 : 0.08));
    if (G.cash < 0) { const it = -G.cash * 0.03 / 48; G.cash -= it; G.fy.fin += it; }
    if (G.cash < -G.line) {
      G.shortWeeks++;
      E.wl('資金ショート: 借入枠を超えている(' + G.shortWeeks + '週目)。4週続くと経営責任を問われる', 'bad');
      if (G.shortWeeks >= 4) E.gameOver('short');
    } else G.shortWeeks = 0;
  };
  // 権限委譲: 任せられる部下と、任せた案件の自動処理
  E.canDeleg = s => !!s && !s.you && s.st.credit >= 50 && s.st.pm >= 50;
  E.runDeleg = function () {
    const G = E.G;
    G.deals.forEach(d => {
      if (!d.deleg) return;
      const s = E.S(d.staffId); if (!E.canDeleg(s)) return;
      if (d.phase === 'approved' && G.week > d.w0) E.placeOrder(d.id, E.staffOrder(d));
      else if (d.phase === 'review') { const r = E.reviewData(d); if (r.rank === 'S' || r.rank === 'A') { E.finishReview(d.id, r.options[0].k); d.rev.auto = true; } }
    });
  };
  E.polCost = k => D.POL[k].c * [0, 1, 2, 4, 8, 12][E.G.rank];
  E.setPol = function (k, on) { E.G.pol[k] = !!on; return { ok: true }; };

  /* ---------- 取引先の変化・国の危機 ---------- */
  E.tickPartners = function () {
    const G = E.G, q = G.week % 12 === 0;
    G.partners.slice().forEach(p => {
      if (!E.pOK(p) && p.status !== 'blocked') return;
      const h = p.h;
      if (q) {
        const before = h.health;
        h.health = E.clamp(Math.round(h.health + h.trend + 3.5 * E.gauss()), 2, 98);
        if (E.rnd() < 0.08) h.trend = +E.clamp(h.trend + E.rf(-1.5, 1.5), -4, 3).toFixed(2);
        const active = p.status === 'active' || p.limit > 0;
        if (active && ((before >= 45 && h.health < 45) || (before >= 30 && h.health < 30)) && E.rnd() < (G.pol.mon ? 0.95 : 0.3)) {
          p.alert = { w: G.week, lv: h.health < 30 ? 2 : 1 };
          E.wl('与信アラート: ' + p.name + (h.health < 30 ? 'の資金繰りが悪化。取引銀行が支援を絞っているとの情報' : 'の支払いが遅れ気味との情報'), 'warn', { p: p.id });
        }
      }
      if (h.health < 25 && !h.fraud && E.rnd() < (25 - h.health) / 25 * 0.04) E.partnerFail(p, 'bankrupt');
    });
    if (q) {
      const act = {};
      G.partners.forEach(p => { if (p.status === 'active') act[p.country] = 1; });
      G.invs.forEach(v => { if (v.phase !== 'sold') act[v.country] = 1; });
      const cs = Object.keys(act).map(id => D.CTRY[id]).filter(k => k.risk >= 3 && !((G.cev[k.id] || 0) > G.week) && E.rnd() < (k.risk - 2) * 0.03);
      if (cs.length) E.crisis(E.pick(cs));
    }
    if (E.rnd() < 0.012) {
      const cs = G.partners.filter(p => p.status === 'active' && p.h.integ < 45 && p.rel > 25);
      if (cs.length) { const p = E.pick(cs); E.ev('CIRC', { pid: p.id, x: Math.round(D.SCALE[p.scale].m * 6000 * E.rf(0.8, 1.6) / 100) * 100 }); }
    }
  };
  E.crisis = function (k) {
    const G = E.G; G.cev[k.id] = G.week + E.ri(6, 10);
    G.partners.forEach(p => { if (p.country === k.id && E.pOK(p)) p.h.health = Math.max(3, p.h.health - E.ri(6, 20)); });
    const t = E.pick(D.CRISIS).replace('{k}', k.n);
    E.addNews(t, 'bad');
    const n = G.deals.filter(d => !['done', 'cancelled', 'review'].includes(d.phase) && (E.P(d.sid).country === k.id || E.P(d.cuid).country === k.id)).length;
    const iv = G.invs.filter(v => v.country === k.id && v.phase !== 'sold').length;
    E.ev('CTRY', { k: k.id, t, n, iv });
  };
  // 裏のありそうな話が持ち込まれる
  E.genShady = function () {
    const G = E.G, keys = Object.keys(D.SHADY).filter(k => k !== 'divert' || G.rank >= 2);
    const k = E.pick(keys), t = D.SHADY[k];
    E.ev('SHADY', { k, x: Math.round(Math.min(E.rank().dealAuth, 6000000) * E.rf(0.15, 0.4) / 100) * 100, bad: E.rnd() < t.pBad, known: null });
  };
  E.tickBombs = function () {
    const G = E.G;
    G.bombs = G.bombs.filter(b => {
      if (b.w > G.week) return true;
      const p = E.P(b.pid);
      if (b.k === 'COMPHIT') {
        if (p) {
          const checked = !!p.inv.comp, fine = checked ? 0 : G.rank * 500;
          G.comp = Math.min(100, G.comp + (checked ? 5 : 25)); G.rep = Math.max(0, G.rep - (checked ? 2 : 10));
          if (fine) { G.cash -= fine; G.fy.other -= fine; }
          if (E.pOK(p)) p.status = 'blocked'; p.limit = 0;
          E.ev('COMPHIT', { pid: p.id, checked, fine, kind: p.h.sanc ? 'sanc' : 'anti' });
        }
      } else if (b.k === 'DIVERT' || b.k === 'AML' || b.k === 'NGO' || b.k === 'ILLEGAL') {
        if (p) {
          const d = E.DL(b.did), key = b.k === 'DIVERT' ? 'enduse' : b.k === 'AML' ? 'ubo' : 'esg';
          const checked = !!(p.inv[key] && !p.inv[key].bad) && !(b.k === 'AML' && d && d.tags.tp);
          const heavy = { DIVERT: [35, 15, 0.2], AML: [30, 12, 0.15], NGO: [15, 14, 0], ILLEGAL: [20, 8, 0.1] }[b.k];
          const light = { DIVERT: [8, 3], AML: [6, 2], NGO: [0, 3], ILLEGAL: [5, 1] }[b.k];
          const fine = checked ? 0 : Math.round(b.x * heavy[2]);
          G.comp = Math.min(100, G.comp + (checked ? light[0] : heavy[0])); E.repUp(-(checked ? light[1] : heavy[1]));
          if (fine) { G.cash -= fine; G.fy.other -= fine; }
          if (b.k === 'DIVERT' || b.k === 'AML') { if (E.pOK(p)) p.status = 'blocked'; p.limit = 0; }
          if (b.k === 'NGO' && !checked) { const cu = E.P(b.cu); if (cu) cu.rel = Math.max(0, cu.rel - 15); }
          p.exposed = b.k;
          E.ev('BOMB', { t: b.k, pid: p.id, checked, fine });
        }
      } else if (b.k === 'SHADYR') {
        E.ev('SHADY', { k: b.tk, x: b.x, bad: b.bad, known: E.rnd() < 0.85 ? (b.bad ? 'bad' : 'clean') : 'unclear' });
      } else if (b.k === 'SHADYB') {
        const t = D.SHADY[b.tk], loss = Math.round(b.x * t.loss);
        G.cash -= loss; G.fy.other -= loss; G.comp = Math.min(100, G.comp + t.comp); E.repUp(-t.rep);
        E.ev('BOMB', { t: 'SHADYB', tk: b.tk, loss });
      } else if (b.k === 'SHADYN') {
        E.addNews('「' + D.SHADY[b.tk].t + '」に乗った同業他社が、当局の調査を受けている', 'bad');
      } else if (b.k === 'CIRC') {
        const loss = b.x * E.rf(0.3, 0.6); G.cash -= loss; G.fy.other -= loss;
        G.comp = Math.min(100, G.comp + 30); G.rep = Math.max(0, G.rep - 15);
        E.ev('CIRCBUST', { loss, pid: b.pid });
        if (p && E.pOK(p)) E.partnerFail(p, 'bankrupt');
      }
      return false;
    });
  };

  /* ---------- 事業投資 ---------- */
  E.genOpp = function () {
    const G = E.G, ts = D.INVT.filter(t => t.rank <= G.rank && t.rank >= G.rank - 2);
    if (!ts.length) return null;
    const t = E.pick(ts), country = E.pick(t.ctry), k = D.CTRY[country];
    const o = {
      id: G.nid++, tid: t.id, country, name: k.n + 'の' + t.n, cost: Math.round(t.cost * E.rf(0.8, 1.25) / 100) * 100, build: t.build,
      h: { f: +E.clamp(E.rf(0.35, 1.5), 0.2, 1.6).toFixed(2), risk: +(E.rf(0.5, 1.8) + (k.risk - 1) * 0.15).toFixed(2) },
      fs: null, dd: null, until: G.week + 20
    };
    G.opps.push(o);
    E.wl('事業投資の話が持ち込まれた: ' + o.name + '(' + E.yen(o.cost) + ')', 'info', { tab: 'deals', sub: 'inv' });
    return o;
  };
  E.stdYield = o => D.INVTM[o.tid].y + (D.CTRY[o.country].risk - 1) * 0.012;
  E.hurdle = o => 0.08 + (D.CTRY[o.country].risk - 1) * 0.012;
  E.fsCost = (o, deep) => Math.max(30, Math.round(o.cost * (deep ? 0.02 : 0.008)));
  E.fsRunning = o => E.G.tasks.find(t => t.kind === 'fs' && t.opp === o.id) || null;
  E.startFS = function (oid, staffId, deep) {
    const G = E.G, o = G.opps.find(x => x.id === oid), s = E.S(staffId);
    if (!o) return { ok: false };
    if (!s || E.busy(s)) return { ok: false, msg: '手の空いている担当者を選んでください' };
    if (E.fsRunning(o)) return { ok: false, msg: 'すでに調査を進めています' };
    if (deep && !o.fs) return { ok: false, msg: '先に事業性調査を行ってください' };
    E.sga(E.fsCost(o, deep));
    G.tasks.push({ id: G.nid++, kind: 'fs', opp: oid, staffId, deep: !!deep, left: deep ? 5 : 3 });
    return { ok: true };
  };
  E.finishFS = function (t) {
    const G = E.G, o = G.opps.find(x => x.id === t.opp), s = E.S(t.staffId); if (!o) return;
    const tm = D.INVTM[o.tid], k = D.CTRY[o.country];
    const sd = 0.05 * (1.4 - (s ? s.st.credit : 40) / 100) * (t.deep ? 0.3 : 1);
    const irr = E.stdYield(o) * o.h.f + sd * E.gauss(), notes = [];
    if (t.deep) {
      notes.push(o.h.risk > 1.3 ? '建設の難度が高く、工費の超過が起きやすい。現地立会いを強く勧める。' : o.h.risk < 0.9 ? '建設の難度は低い。' : '建設の難度は標準的。');
      if (o.h.f < 0.7) notes.push('現地パートナーの事業計画は楽観的すぎる。');
    } else notes.push('概算の段階。数字の幅はまだ大きい。精度を上げるには詳細デューデリが必要。');
    if (tm.link) notes.push('収益は' + D.COMM[tm.link].n + 'の市況に大きく左右される。');
    if (k.risk >= 3) notes.push(k.n + 'のカントリーリスク(OECD' + E.catLabel(k) + ')に注意。');
    const r = { irr, notes, w: G.week, by: s ? s.name : '' };
    if (t.deep) o.dd = r; else o.fs = r;
    o.until = Math.max(o.until, G.week + 10);
    E.grow(s, 'credit', 0.8);
    E.wl(o.name + 'の' + (t.deep ? '詳細デューデリ' : '事業性調査') + 'が上がってきた(想定利回り 年' + (irr * 100).toFixed(1) + '%)', 'info', { tab: 'deals', sub: 'inv' });
  };
  E.proposeInv = function (oid, sup) {
    const G = E.G, o = G.opps.find(x => x.id === oid); if (!o) return { ok: false };
    if (!o.fs) return { ok: false, msg: '事業性調査が済んでいません' };
    const est = (o.dd || o.fs).irr, hd = E.hurdle(o), rk = E.rank(), self = o.cost <= rk.invAuth;
    if (G.cash + G.line < o.cost * 0.4) return { ok: false, msg: '資金が足りません(着手金 ' + E.yen(o.cost * 0.4) + ' が必要)' };
    if (!self) {
      if (!o.dd) return { ok: false, rejected: true, msg: '投資委員会は差し戻した。あなたの決裁権限(' + E.yen(rk.invAuth) + ')を超える投資は、詳細デューデリの結果がなければ審議できない。' };
      if (est < hd + 0.02) return { ok: false, rejected: true, msg: '投資委員会は否決した。想定利回り(年' + (est * 100).toFixed(1) + '%)が、この国のハードルレート+2%(年' + ((hd + 0.02) * 100).toFixed(1) + '%)に届かない。' };
    }
    const v = {
      id: G.nid++, tid: o.tid, country: o.country, name: o.name, cost: o.cost, paid: o.cost * 0.4, phase: 'build', build: o.build, left: o.build,
      sup: sup == null ? 1 : sup, h: o.h, tr: [false, false], over: 0, income: 0, hist: [], book: 0, w0: G.week, est, impaired: false
    };
    G.cash -= v.paid; G.invs.push(v); G.opps = G.opps.filter(x => x.id !== oid);
    return { ok: true, by: self ? 'self' : 'committee', warn: self && est < hd, v };
  };
  E.setInvSup = function (id, lv) { const v = E.G.invs.find(x => x.id === id); if (!v || v.phase !== 'build') return { ok: false }; v.sup = lv; return { ok: true }; };
  E.invValue = function (v) {
    const t = D.INVTM[v.tid];
    const ann = v.hist.length ? v.hist.reduce((a, b) => a + b, 0) / v.hist.length * 4 : v.book * E.stdYield(v) * v.h.f;
    return Math.max(ann * 7, v.book * 0.25);
  };
  E.sellInv = function (id) {
    const G = E.G, v = G.invs.find(x => x.id === id); if (!v || v.phase !== 'op') return { ok: false, msg: '操業中の事業だけ売却できます' };
    const price = E.invValue(v) * E.rf(0.92, 1.08), gain = price - v.book;
    G.cash += price; G.fy.other += gain; v.phase = 'sold'; v.soldFor = price; v.gain = gain;
    return { ok: true, price, gain };
  };
  E.tickInvest = function () {
    const G = E.G;
    G.opps = G.opps.filter(o => o.until >= G.week || E.fsRunning(o));
    if (G.opps.length < 3 && E.rnd() < 0.09) E.genOpp();
    G.invs.forEach(v => {
      const t = D.INVTM[v.tid];
      if (v.phase === 'build') {
        const sc = v.sup === 0 ? 0 : v.cost * (v.sup === 1 ? 0.0002 : 0.0008);
        if (sc) { G.cash -= sc; G.fy.exp += sc; }
        if (v.over < 2 && E.rnd() < 0.035 * v.h.risk * [1.3, 1, 0.55][v.sup] * (E.invSecond && E.invSecond(v) ? 0.6 : 1)) { v.over++; E.ev('OVERRUN', { inv: v.id, pct: +E.rf(0.08, 0.22).toFixed(2) }); }
        v.left--;
        const prog = 1 - v.left / v.build;
        [[0.5, 0.3], [1, 0.3]].forEach((a, i) => { if (!v.tr[i] && prog >= a[0]) { v.tr[i] = true; const amt = v.cost * a[1]; G.cash -= amt; v.paid += amt; } });
        if (v.left <= 0) { v.phase = 'op'; v.nextPay = G.week + 12; v.book = v.paid; E.wl(v.name + 'が完成し、操業を始めた', 'good', { tab: 'deals', sub: 'inv' }); }
      } else if (v.phase === 'op' && G.week >= v.nextPay) {
        v.nextPay = G.week + 12;
        const pf = t.link ? G.px[t.link].p / D.COMM[t.link].price : 1;
        let inc = v.book * E.stdYield(v) / 4 * v.h.f * (t.link ? E.clamp(1 + (pf - 1) * 1.8, -0.3, 2.8) : 1) * E.rf(0.85, 1.15);
        if ((G.cev[v.country] || 0) > G.week) inc *= 0.2;
        G.cash += inc; G.fy.inv += inc; v.income += inc; v.hist.push(inc); if (v.hist.length > 8) v.hist.shift();
        E.wl(v.name + 'から四半期の取込利益 ' + E.yen(inc, true), inc >= 0 ? 'good' : 'bad', { tab: 'deals', sub: 'inv' });
        if (v.hist.length >= 4 && !v.impaired && v.hist.slice(-4).reduce((a, b) => a + b, 0) < v.book * 0.03) {
          const im = v.book * 0.35; v.book -= im; G.fy.other -= im; v.impaired = true; E.ev('IMPAIR', { inv: v.id, im });
        }
      }
    });
  };

  /* ---------- 週送り・決算 ---------- */
  E.nextWeek = function () {
    const G = E.G;
    if (G.over) return { ok: false };
    if (G.pending.length) return { ok: false, msg: '先に対応が必要な事案があります' };
    G.wlog = [];
    G.week++;
    const dt = E.date();
    if (dt.wi === 0) E.yearEnd();
    if (G.over) { E.save(); return { ok: true }; }
    E.tickMarket();
    G.tasks.slice().forEach(t => { t.left--; if (t.left <= 0) { G.tasks = G.tasks.filter(x => x.id !== t.id); E.finishTask(t); } });
    G.deals.slice().forEach(d => E.tickDeal(d));
    E.tickPartners();
    G.props = G.props.filter(p => {
      if (p.until >= G.week) return true;
      const s = E.S(p.staffId); if (s) s.morale = Math.max(0, s.morale - 3);
      E.wl((s ? s.name : '部下') + 'の起案が、返事をもらえないまま期限切れになった', 'warn');
      return false;
    });
    G.inq = G.inq.filter(q => q.until >= G.week);
    G.staff.forEach(s => {
      if (s.you || E.busy(s) || E.load(s) >= E.cap(s) || G.props.some(p => p.staffId === s.id) || E.rnd() > 0.2) return;
      const pr = E.genProposal(s); if (!pr) return;
      if (G.pol.deleg && E.canDeleg(s) && !E.audit(pr.pl).some(i => i.s >= 2)) {
        const r = E.submitPlan(pr.pl, { prop: true });
        G.props = G.props.filter(p => p.id !== pr.id);
        if (r.ok) { r.deal.fromProp = true; r.deal.deleg = true; E.wl(s.name + 'が委任の範囲で案件をまとめた: ' + r.deal.name, 'info', { d: r.deal.id }); }
        return;
      }
      E.wl(s.name + 'が稟議書を持ってきた', 'info', { tab: 'deals', sub: 'props' });
    });
    if (G.pol.deleg) E.runDeleg();
    E.genInquiry();
    E.tickStaff();
    E.tickInvest();
    E.tickBombs();
    if (E.tick4) E.tick4();
    if (E.tick5) E.tick5();
    if (G.week > 8 && !G.pending.some(e => e.type === 'SHADY') && !G.bombs.some(b => b.k === 'SHADYR') && E.rnd() < 0.03 * (E.cs ? E.cs('shady') : 1)) E.genShady();
    if (dt.wi % 12 === 0 && dt.wi !== 0) E.wl('第' + (dt.wi / 12) + '四半期が終了。今期の純利益は ' + E.yen(E.fyNet(G.fy), true) + '(目標 ' + E.yen(G.target) + ')', 'info', { tab: 'org', sub: 'pl' });
    E.save();
    return { ok: true };
  };

  E.yearEnd = function () {
    const G = E.G, fyIdx = E.date().fy - 1, f = G.fy, net = E.fyNet(f), target = G.target;
    const ratio = target > 0 ? net / target : 0;
    const grade = net < 0 ? 'D' : ratio >= 1.5 ? 'S' : ratio >= 1.1 ? 'A' : ratio >= 0.8 ? 'B' : ratio >= 0.4 ? 'C' : 'D';
    G.cum += net;
    E.repUp({ S: 10, A: 6, B: 2, C: -4, D: -10 }[grade]);
    let audit = null;
    if (G.comp >= 5 && E.rnd() < G.comp / 100 + 0.1) {
      const fine = Math.round(G.comp * 20 * G.rank);
      audit = { fine, lv: G.comp >= 60 ? 2 : 1, comp: Math.round(G.comp) };
      G.cash -= fine; G.rep = Math.max(0, G.rep - (audit.lv === 2 ? 20 : 8));
    }
    G.fyHist.push({ fy: fyIdx, f: Object.assign({}, f), net, target, grade });
    G.evalHist.push(grade);
    G.staff.forEach(s => { s.age++; s.morale = E.clamp(s.morale + { S: 12, A: 8, B: 3, C: -3, D: -8 }[grade], 0, 100); s.sal = E.salary(s); });
    let promo = null; const next = D.RANKS[G.rank + 1];
    const ps = next && E.promoScore ? E.promoScore() : null; // 昇進は、利益だけでなく成果全体の審査で決まる
    if (next && (E.promoOK ? E.promoOK(grade) : G.cum >= next.need && 'SAB'.indexOf(grade) >= 0)) { G.rank++; G.cash += next.grant * (G.bm || 1); G.line = next.line; promo = next.id; }
    const rk = E.rank(), tm = G.tm || 1;
    G.target = Math.round(E.clamp(net * 1.15, rk.target * tm, rk.target * 4 * tm) / 100) * 100;
    G.fy = E.newFY();
    if (audit) G.fy.other -= audit.fine;
    G.cands = [E.genCand(), E.genCand(), E.genCand(true)];
    const eh = G.evalHist, over0 = audit && audit.comp >= 80 ? 'comp' : (grade === 'D' && eh[eh.length - 2] === 'D' && eh[eh.length - 3] === 'D' ? 'fired' : null);
    const over = E.cs && E.cs('noOver') ? null : over0; // ゲームの設定で、解任と破綻をなくせる
    if (audit) G.comp = Math.max(0, G.comp - 30);
    E.ev('YEAREND', { fy: fyIdx, net, target, grade, promo, audit, newTarget: G.target, cum: G.cum, over, ps: ps ? { total: ps.total, pass: ps.pass, rank: ps.rank, profitOK: ps.profitOK, items: ps.items.map(x => ({ n: x.n, w: x.w, pt: x.pt })) } : null });
    if (promo === 5) G.won = true;
    if (over) E.gameOver(over);
  };
  E.gameOver = function (reason) { const G = E.G; if (!G.over) G.over = { reason, w: G.week }; };
  E.OVER_T = {
    short: '資金ショートが4週続き、本社が緊急融資で穴を埋めた。あなたは責任を問われ、営業の第一線から外された。',
    fired: '3年続けて最低評価。会社はあなたを閑職へ異動させた。',
    comp: '重大なコンプライアンス違反が内部監査で明るみに出た。あなたは懲戒処分を受け、会社を去った。'
  };

  /* ---------- 保存 ---------- */
  E.save = function () { try { if (typeof localStorage !== 'undefined') localStorage.setItem(E.KEY, JSON.stringify(E.G)); } catch (e) { /* 保存できない環境では何もしない */ } };
  E.loadSave = function () {
    try {
      if (typeof localStorage === 'undefined') return false;
      const s = localStorage.getItem(E.KEY); if (!s) return false;
      const g = JSON.parse(s); if (!g || g.v !== 2) return false;
      E.G = g; return true;
    } catch (e) { return false; }
  };
  E.hasSave = function () { try { return typeof localStorage !== 'undefined' && !!localStorage.getItem(E.KEY); } catch (e) { return false; } };
  E.wipe = function () { try { localStorage.removeItem(E.KEY); } catch (e) { /* 何もしない */ } };

  /* ---------- 新規ゲーム ---------- */
  E.newGame = function (o) {
    o = o || {};
    const G = E.G = {
      v: 2, rng: (o.seed != null ? o.seed : Math.floor(Math.random() * 2147483647)) | 0,
      company: o.company || '蒼穹商事', player: o.player || '主人公',
      week: 0, rank: 1, cash: 30000, line: D.RANKS[1].line, shortWeeks: 0,
      rep: 40, comp: 0, cum: 0, nid: 1,
      px: {}, fx: { r: 150, h: [] },
      partners: [], staff: [], tasks: [], deals: [], props: [], inq: [], pending: [], news: [], wlog: [],
      fy: E.newFY(), fyHist: [], target: D.RANKS[1].target, evalHist: [],
      know: { food: 0, life: 0, chem: 0, metal: 0, mach: 0, energy: 0 }, clause: 0,
      pol: { dbl: false, mon: false, legal: false, ethics: false, docs: true, deleg: false },
      cev: {}, invs: [], opps: [], cands: [], bombs: [], ms: {}, msDone: false,
      stats: { deals: 0, wins: 0, rejects: 0, reviews: 0, reviewsOK: 0, badDebt: 0 },
      cd: { bank: 0, recruit: 0 }, over: null, won: false
    };
    E.initMarket();
    G.staff.push(E.genStaff({ you: true, name: G.player, age: 38, pot: 3, st: { sales: 56, credit: 52, ops: 50, lang: 46, pm: 56 } }));
    G.staff.push(E.genStaff({ base: 52, spread: 8, age: E.ri(31, 37) }));
    G.staff.push(E.genStaff({ base: 32, spread: 6, age: E.ri(23, 26), pot: 5 }));
    // 前任者からの引継ぎ先: 輸入2組と輸出1組
    const imports = [['coffee', ['BR', 'VN', 'CO']], ['shrimp', ['VN', 'TH', 'IN']], ['cotton', ['IN', 'US']], ['wheat', ['US', 'AU', 'CA']], ['rubber', ['TH', 'ID', 'MY']], ['soy', ['US', 'BR']]];
    const pickN = (arr, n) => { const a = arr.slice(), out = []; while (out.length < n && a.length) out.push(a.splice(Math.floor(E.rnd() * a.length), 1)[0]); return out; };
    const sets = pickN(imports, 2).map(x => ({ cid: x[0], sc: E.pick(x[1]), cc: 'JP' }));
    sets.push({ cid: 'resin', sc: 'JP', cc: E.pick(['VN', 'ID', 'PH']) });
    const handover = (p, weak) => {
      if (!p) return;
      p.src = '前任者からの引継ぎ'; p.isNew = false; p.status = 'active'; p.pol = 'ok';
      E.doInv(p, 'agency', null); E.doInv(p, 'comp', null);
      p.inv.agency.w = -22; p.inv.comp.w = -22; p.unread = false;
      p.rating = 'B'; p.limit = Math.max(2000, Math.min(5000, Math.round(E.reasonableLimit(p) / 500) * 500)); p.limW = -22;
      p.st.deals = E.ri(3, 9);
      if (weak) { p.h.health = 42; p.h.trend = -2.6; }
    };
    sets.forEach((x, i) => {
      handover(E.genPartner({ role: 'S', cid: x.cid, country: x.sc, clean: true, scale: E.ri(1, 2), bias: { health: 10, integ: 10 }, rel: E.ri(36, 46) }));
      handover(E.genPartner({ role: 'C', cid: x.cid, country: x.cc, clean: true, scale: E.ri(1, 2), health: i === 1 ? 60 : null, bias: { health: 10, integ: 10 }, rel: E.ri(36, 46) }), i === 1);
    });
    G.wlog = [];
    E.wl(G.company + ' ' + D.RANKS[1].unit + 'の課長に着任した。前任者から取引先6社を引き継いでいる', 'info');
    E.addNews(G.company + '、' + E.fyLabel(0) + 'の新体制が始動', 'info');
    return G;
  };
})(typeof window !== 'undefined' ? window : globalThis);
