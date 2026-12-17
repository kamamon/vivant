/* 商事ゲーム エンジン(6) 事業の建設の監督、現場の事案、完成後の運営と売却 */
(function (root) {
  'use strict';
  const D = root.DATA, E = root.E;
  const T = pj => D.PJTM[pj.tid];
  const share = pj => (1 - pj.jv) * (1 - pj.shareOut);
  const addDelay = (pj, w) => { pj.stop += w; pj.delay += w; };
  const addCost = (pj, amt) => { pj.K += amt; pj.over += amt; };
  const rem = pj => Math.max(0, pj.K * (1 - pj.prog / 100));
  const who = pj => ({ town: '再開発に反対する住民の会', nuke: '地元の自治体と住民', power: pj.tid === 'wind' ? '騒音と景観を心配する住民' : '地元の住民', ship: '造船所の周りの住民' }[pj.sec] || '近隣の住民');
  const pjEv = (pj, k, x) => E.ev('PJ', Object.assign({ pj: pj.id, k }, x || {}));

  /* ---------- 着工 ---------- */
  E.pjBuildStart = function (pj) {
    const G = E.G, t = T(pj), sc = D.PJ_SCALE[pj.scale], con = pj.con;
    pj.phase = 'build'; pj.run = null; pj.optCache = null; pj.wB = G.week;
    pj.W = Math.round(t.build * sc.t * (pj.ctr.fast ? 0.9 : 1)); pj.W0 = pj.W;
    pj.prog = 0; pj.ms = 0; pj.paidK = 0; pj.stop = 0; pj.rush = 0; pj.delay = 0; pj.safeAdj = 0; pj.found = 0; pj.over = 0; pj.refused = 0; pj.kfail = false;
    pj.stress = Math.max(0, con.fair * 0.96 - con.quote) + (pj.ctr.split ? 0.02 : 0);
    pj.ovr = pj.ctr.type === 'cost' ? E.clamp(1 + (75 - (con.sched + con.tech) / 2) / 250 + E.gauss() * 0.04, 0.94, 1.25) : 1;
    const adv = pj.K * pj.ctr.adv / 100;
    E.pjPay(pj, adv, true); pj.paidK = adv;
    E.pjPay(pj, E.pjOther(pj) * 0.5, false);
    if (pj.model !== 'epc' && !pj.designPaid) { E.pjPay(pj, pj.designFee, false); pj.designPaid = true; }
    if (pj.model === 'epc') { pj.deadline = G.week + pj.W + 4; const a = pj.price * 0.1; G.cash += a; pj.recv += a; }
    E.addNews(G.company + '、' + pj.name + 'に着工', 'info');
    E.wl(pj.name + ': 着工した。完成は' + E.dateShort(G.week + pj.W) + 'の見込み', 'good', { pj: pj.id });
  };
  E.pjSet = function (id, o) {
    const pj = E.PJ(id); if (!pj || (pj.phase !== 'pre' && pj.phase !== 'build')) return { ok: false };
    if (o.sup != null) pj.sup = E.clamp(Math.round(o.sup), 0, 2);
    if (o.pmId != null) { const s = E.S(o.pmId); if (!s) return { ok: false }; if (E.busy(s) && E.busy(s).kind === 'second') return { ok: false, msg: s.name + 'は出向中です' }; pj.pmId = s.id; }
    return { ok: true };
  };
  E.pjSupCost = (pj, lv) => Math.round((pj.K || E.pjKBase(pj)) * [0, 0.00015, 0.0005][lv] * (pj.country === 'JP' || E.hasOffice(pj.country) ? 1 : 1.3));
  E.pjEndPlan = pj => pj.wB + pj.W0;
  E.pjEta = function (pj) { // いまの進み方での完成見込み
    const con = pj.con, pace = 0.75 + con.sched / 100 * 0.35;
    return E.G.week + pj.stop + Math.ceil(Math.max(0, 100 - pj.prog) / (100 / pj.W * pace));
  };
  E.pjProjected = pj => pj.spent + Math.max(0, pj.K - pj.paidK) + E.pjOther(pj) * 0.5;

  /* ---------- 建設中の毎週 ---------- */
  E.tickPjBuild = function (pj) {
    const G = E.G, con = pj.con, pm = E.pjPM(pj);
    // 資金の費用
    if (pj.model === 'epc') { const wc = pj.costAct - pj.recv; if (wc > 0) { const f = wc * 0.03 / 48; G.cash -= f; G.fy.fin += f; } }
    else { const f = (pj.book - pj.loanBal) * 0.03 / 48 + pj.loanBal * pj.loanRate / 48; G.cash -= f; G.fy.fin += f; pj.carry = (pj.carry || 0) + f; }
    E.pjPay(pj, E.pjSupCost(pj, pj.sup), false);
    if (pj.stop > 0) pj.stop--;
    else {
      const pace = (0.75 + con.sched / 100 * 0.35) * (1 + E.gauss() * 0.06) * (pj.rush > 0 ? 1.25 : 1) * (pj.ctr.split ? 0.98 : 1) * (0.97 + pm.st.pm / 1500 + pj.sup * 0.012);
      const np = Math.min((pj.ms + 1) * 20, pj.prog + 100 / pj.W * Math.max(0.3, pace));
      if (pj.ctr.type === 'cost') pj.K += pj.K0 * (pj.ovr - 1) * (np - pj.prog) / 100;
      pj.prog = np;
    }
    if (pj.rush > 0) pj.rush--;
    // 出来高払い。1割は完成まで留保する
    const a = pj.ctr.adv / 100, due = pj.K * (a + (0.9 - a) * pj.prog / 100);
    if (due > pj.paidK) { E.pjPay(pj, due - pj.paidK, true); pj.paidK = due; }
    // 手抜きは、見えないところで積もる
    const s = ((100 - con.integ) * 0.6 + (100 - con.tech) * 0.4) / 100;
    if (E.rnd() < 0.05 * s * (1 + pj.stress * 6) * (pj.ctr.fast ? 1.3 : 1) * (pj.rush > 0 ? 1.3 : 1) * [1.25, 1, 0.6][pj.sup] * (1.1 - pj.dq / 500)) pj.def++;
    let fired = false;
    // 労災
    const pAcc = 0.012 * (1.6 - E.clamp(con.safe + pj.safeAdj, 20, 99) / 100) * (pj.ctr.fast ? 1.5 : 1) * (pj.rush > 0 ? 1.6 : 1) * [1.25, 1, 0.75][pj.sup] * (pj.sec === 'ship' || pj.tid === 'nfuel' ? 0.6 : 1);
    if (pj.stop === 0 && E.rnd() < pAcc) { pjEv(pj, 'ACC', { major: E.rnd() < (pj.rush > 0 || pj.ctr.fast ? 0.4 : 0.25) }); fired = true; }
    // 契約先の破綻
    if (!fired && !pj.kfail && E.rnd() < Math.max(0, (45 - con.fin) / 45) * 0.006 * (1 + pj.stress * 8) + pj.refused * 0.002) { pjEv(pj, 'KFAIL'); fired = true; }
    // 記録の食い違いに気づく
    if (!fired && pj.def >= 1 && E.rnd() < [0.01, 0.035, 0.08][pj.sup] * (0.8 + pm.st.pm / 250)) { pjEv(pj, 'CHEAT'); fired = true; }
    // 検査の節目
    if (!fired && pj.prog >= (pj.ms + 1) * 20 - 1e-6) { pjEv(pj, 'MS', { i: pj.ms }); fired = true; }
    // そのほかの事案。工期の長い事業でも、数が膨らみすぎないようにする
    if (!fired && pj.prog < 96 && E.rnd() < 0.07 * (E.cs ? E.cs('evf') : 1) * Math.min(1, 50 / pj.W) * (1.15 - pm.st.pm / 400)) { const k = pickEv(pj); if (k) { pjEv(pj, k.k, k.x); fired = true; } }
    // 予算
    if (!fired && pj.budget && E.pjProjected(pj) > pj.budget * 1.002 && (pj.budW || 0) < G.week) { pj.budW = G.week + 6; pjEv(pj, 'BUDGET', { over: E.pjProjected(pj) - pj.budget }); }
  };
  function pickEv(pj) {
    const G = E.G, con = pj.con, K = pj.K, ws = [], add = (k, w, x) => { if (w > 0) ws.push({ k, w, x }); };
    const up = G.pjm.cn / (G.pjm.cn0 || 1) - 1;
    add('PRICE', 1 + (up > 0.015 ? 1.2 : 0), { p: +E.rf(0.03, 0.06).toFixed(3) });
    add('CHANGE', 0.8 + (pj.dq < 60 ? 1.2 : pj.dq < 80 ? 0.5 : 0), { c: Math.round(K * E.rf(0.015, 0.035)), v: pj.dq < 80 && E.rnd() < (pj.dq < 60 ? 0.6 : 0.3) ? 'err' : 'req' });
    if (pj.prog < 30 && pj.sec !== 'ship' && pj.tid !== 'nfuel' && !pj.ground) add('GROUND', pj.h.site * 3, { c: Math.round(K * E.rf(0.02, 0.06)) });
    if (pj.sec !== 'ship') add('NEIGH', E.pjOppEff(pj) * 2.5, { c: Math.round(K * E.rf(0.005, 0.012)) });
    add('LATE', 0.6 + (100 - con.sched) / 40, { w: E.ri(2, 4) });
    add('SUB', 0.7, { w: E.ri(1, 3), c: Math.round(K * 0.006) });
    if (pj.sec === 'nuke' || pj.tid === 'pepc' || pj.tid === 'gas') add('REG', pj.sec === 'nuke' ? 1.5 : 0.5, { c: Math.round(K * E.rf(0.02, 0.05)) });
    if (pj.sec !== 'ship' && pj.tid !== 'nfuel') add('WEATHER', 0.5);
    if (!ws.length) return null;
    return ws[E.wpick(ws.map(x => x.w))];
  }

  /* ---------- 事案 ---------- */
  const lump = pj => pj.ctr.type === 'lump';
  const EV = {
    MS: {
      view: function (pj, x) {
        const t = T(pj), last = x.i === 4;
        return {
          kind: 'info', title: '検査: ' + t.ms[x.i],
          body: pj.name + 'が「' + t.ms[x.i] + '」の節目に来た。ここで見逃した不具合は、あとの工程に埋もれて見えなくなる。' + (pj.model === 'epc' ? '検査が済めば、客先から出来高 ' + E.yen(pj.price * (last ? 0.1 : 0.16)) + ' が入る。' : '') + (last ? 'これが引渡し前の最後の検査になる。' : ''),
          opts: [
            { l: '自分たちも立ち会い、徹底して検査する', h: '費用 ' + E.yen(pj.K0 * 0.001) + '。担当の監督の力が高いほど、よく見つかる' },
            { l: '書類と写真で確認する', h: '大きな不具合なら気づけるかもしれない' },
            { l: pj.con.name + 'の自主検査に任せる', h: '費用も手間もかからない' }
          ]
        };
      },
      res: function (pj, x, i) {
        const pm = E.pjPM(pj);
        if (i === 0) E.pjPay(pj, pj.K0 * 0.001, false);
        const p = E.clamp([0.6, 0.25, 0.05][i] + (i === 0 ? pm.st.pm * 0.003 + (pj.sup === 2 ? 0.12 : 0) : 0), 0, 0.97);
        let found = 0;
        for (let n = pj.def; n > 0; n--) if (E.rnd() < p) found++;
        if (found) { pj.def -= found; pj.found += found; addDelay(pj, Math.min(2, found)); if (lump(pj)) pj.stress += 0.02 * found; else addCost(pj, pj.K0 * 0.006 * found); }
        if (pj.model === 'epc' && x.i < 4) { const a = pj.price * 0.16; E.G.cash += a; pj.recv += a; }
        E.grow(pm, 'pm', 0.4);
        pj.ms = x.i + 1;
        const msg = found ? '検査で' + found + '件の不具合を見つけ、やり直させた' + (lump(pj) ? '' : '(費用はこちら持ち)') : i === 0 ? '徹底して調べたが、問題は見つからなかった' : '確認を終え、次の工程へ進めた';
        E.pjLog(pj, T(pj).ms[x.i] + 'の検査: ' + msg, found ? 'warn' : 'info');
        if (pj.ms >= 5) E.pjComplete(pj);
        return { msg, kind: found ? 'warn' : 'good' };
      }
    },
    PRICE: {
      view: function (pj, x) {
        const amt = rem(pj) * x.p;
        if (!lump(pj)) return { kind: 'warn', title: '資材の値上がり', body: '鋼材と生コンの値段が上がっている。実費精算の契約なので、残りの工事費が ' + E.yen(amt) + ' 増える。', opts: [{ l: '確認した' }] };
        return {
          kind: 'warn', title: '資材の値上がり', body: pj.con.name + 'が、資材の値上がりを理由に ' + E.yen(amt) + ' の増額を求めてきた。総価請負なので、契約の上では応じる義務はない。',
          opts: [{ l: '全額を認める', h: '工事費が ' + E.yen(amt) + ' 増える' }, { l: '折半する', h: '工事費が ' + E.yen(amt / 2) + ' 増える。相手にも痛みが残る' }, { l: '契約どおりだと突っぱねる', h: '費用は増えない。相手は、どこかで帳尻を合わせようとする' }]
        };
      },
      res: function (pj, x, i) {
        const amt = rem(pj) * x.p;
        if (!lump(pj) || i === 0) { addCost(pj, amt); return { msg: '工事費が ' + E.yen(amt) + ' 増えた', kind: 'warn' }; }
        if (i === 1) { addCost(pj, amt / 2); pj.stress += 0.03; return { msg: '増額を折半した(' + E.yen(amt / 2) + ')', kind: 'info' }; }
        pj.stress += 0.08; pj.refused++;
        return { msg: '増額を断った。' + pj.con.name + 'の現場所長は黙って引き下がった', kind: 'info' };
      }
    },
    CHANGE: {
      view: function (pj, x) {
        if (x.v === 'err') return {
          kind: 'warn', title: '図面の食い違い', body: '設計図と設備図が食い違っていて、このままでは納まらないと現場から連絡が来た。',
          opts: [{ l: '設計をやり直す', h: '費用 ' + E.yen(x.c) + '、2週の遅れ' }, { l: '現場合わせで納めさせる', h: '費用も遅れも出ない。無理な納まりが、あとで不具合になるかもしれない' }]
        };
        const from = pj.model === 'epc' ? pj.client : pj.off.n || (pj.model === 'sale' ? '販売の担当' : '入居を検討している企業');
        return {
          kind: 'info', title: '仕様変更の要望', body: from + 'から、仕様を変えてほしいという要望が出た。応じれば使い勝手は上がる。',
          opts: [{ l: '応じる', h: '費用 ' + E.yen(x.c) + '、1週の遅れ。' + (pj.model === 'epc' ? '客先の心証がよくなる' : '完成後の収入が少し増える') }, { l: '断る', h: '費用は出ない。' + (pj.model === 'epc' ? '客先は不満を持つ' : '相手の熱は少し冷める') }]
        };
      },
      res: function (pj, x, i) {
        if (x.v === 'err') { if (i === 0) { addCost(pj, x.c); addDelay(pj, 2); return { msg: '設計をやり直した', kind: 'info' }; } pj.def++; return { msg: '現場合わせで先へ進めた', kind: 'info' }; }
        if (i === 0) { addCost(pj, x.c); addDelay(pj, 1); if (pj.model === 'epc') E.repUp(0.5); else pj.rv += 0.012; return { msg: '仕様変更に応じた', kind: 'info' }; }
        if (pj.model === 'epc') E.repUp(-0.5); else pj.rv -= 0.008;
        return { msg: '仕様変更を断った', kind: 'info' };
      }
    },
    GROUND: {
      view: (pj, x) => ({
        kind: 'warn', title: '地中から障害物', body: '掘ってみると、古い基礎と軟らかい地盤が出てきた。事前の調査では分からなかった。',
        opts: [{ l: '追加の工事を認める', h: '費用 ' + E.yen(x.c) + '、2週の遅れ' }, { l: '工法の工夫で吸収させる', h: '1週の遅れで済む。基礎に無理が残るかもしれない' }]
      }),
      res: function (pj, x, i) {
        pj.ground = true;
        if (i === 0) { addCost(pj, x.c); addDelay(pj, 2); return { msg: '追加の地盤工事を行った', kind: 'info' }; }
        addDelay(pj, 1); if (E.rnd() < 0.5) pj.def++; pj.stress += 0.03;
        return { msg: '工法を変えて先へ進めた', kind: 'info' };
      }
    },
    NEIGH: {
      view: (pj, x) => ({
        kind: 'warn', title: '地元からの申し入れ', body: who(pj) + 'が、工事の騒音と車の出入りに抗議してきた。' + (E.pjOppEff(pj) > 0.6 ? '着工前の説明が足りなかったという声が強い。' : ''),
        opts: [{ l: '作業の時間を短くして応じる', h: '2週の遅れ' }, { l: '補償と対策に費用をかける', h: '費用 ' + E.yen(x.c) }, { l: '法令は守っていると押し切る', h: '費用も遅れも出ない。こじれると、工事の差し止めを申し立てられる' }]
      }),
      res: function (pj, x, i) {
        if (i === 0) { addDelay(pj, 2); pj.oppAdj -= 0.1; return { msg: '作業時間を短くした', kind: 'info' }; }
        if (i === 1) { addCost(pj, x.c); pj.oppAdj -= 0.15; return { msg: '補償と対策を行った', kind: 'info' }; }
        E.repUp(-2); pj.oppAdj += 0.25;
        if (E.rnd() < 0.25) { addDelay(pj, 4); return { msg: '裁判所が工事の一時差し止めを認めた。4週のあいだ工事が止まる', kind: 'bad' }; }
        return { msg: '申し入れを退けた。地元の空気は悪くなった', kind: 'warn' };
      }
    },
    LATE: {
      view: function (pj, x) {
        const c = pj.K0 * 0.006 * x.w, o = [{ l: '突貫工事で取り戻す', h: '費用 ' + E.yen(c) + '。人を詰め込むぶん、事故と手抜きが起きやすくなる' }, { l: '工期の延長を認める', h: x.w + '週の遅れ' }];
        if (pj.ctr.ld) o.push({ l: '遅延損害金を通告し、巻き返しを迫る', h: Math.ceil(x.w / 2) + '週の遅れで済む。相手は追い詰められる' });
        return { kind: 'warn', title: '工程の遅れ', body: pj.con.name + 'から、工程が' + x.w + '週遅れているという報告が来た。職人の手配が追いついていない。', opts: o };
      },
      res: function (pj, x, i) {
        if (i === 0) { addCost(pj, pj.K0 * 0.006 * x.w); pj.rush = 4 * x.w; return { msg: '突貫工事に入った', kind: 'warn' }; }
        if (i === 1) { addDelay(pj, x.w); return { msg: '工期の延長を認めた', kind: 'info' }; }
        addDelay(pj, Math.ceil(x.w / 2)); pj.stress += 0.04; pj.rush = 2 * x.w;
        return { msg: '遅延損害金を通告した。現場は無理をして巻き返しにかかった', kind: 'warn' };
      }
    },
    SUB: {
      view: (pj, x) => ({
        kind: 'warn', title: '職人が足りない', body: '下請けの会社が人を集められず、現場の手が足りなくなっている。',
        opts: [{ l: pj.con.name + 'に任せる', h: x.w + '週の遅れ' }, { l: '手当を出して人を集めさせる', h: '費用 ' + E.yen(x.c) }]
      }),
      res: function (pj, x, i) { if (i === 0) { addDelay(pj, x.w); return { msg: '人がそろうのを待った', kind: 'info' }; } addCost(pj, x.c); return { msg: '手当を出して人をそろえた', kind: 'info' }; }
    },
    REG: {
      view: function (pj, x) {
        if (pj.model !== 'epc') return { kind: 'warn', title: '当局からの追加の要求', body: '規制当局が、新しい基準への対応を求めてきた。費用 ' + E.yen(x.c) + '、2週の遅れが出る。', opts: [{ l: '対応する' }] };
        return {
          kind: 'warn', title: '規制当局からの追加の要求', body: '審査の途中で、規制当局が追加の対策を求めてきた。契約のときには想定していなかった工事だ。',
          opts: [{ l: pj.client + 'に追加の費用を求める', h: '認められれば受注額が ' + E.yen(x.c) + ' 増える。こじれると2週止まる' }, { l: '自社で吸収する', h: '費用 ' + E.yen(x.c) + '、1週の遅れ。客先の信頼は厚くなる' }]
        };
      },
      res: function (pj, x, i) {
        addCost(pj, x.c);
        if (pj.model !== 'epc') { addDelay(pj, 2); return { msg: '当局の要求に対応した', kind: 'info' }; }
        if (i === 0) { if (E.rnd() < 0.55) { pj.price += x.c; addDelay(pj, 1); return { msg: pj.client + 'が追加の費用を認めた', kind: 'good' }; } addDelay(pj, 2); return { msg: pj.client + 'は追加の費用を認めなかった。協議で2週を失った', kind: 'bad' }; }
        addDelay(pj, 1); E.repUp(1);
        return { msg: '追加の対策を自社の負担で行った', kind: 'info' };
      }
    },
    WEATHER: {
      view: pj => ({ kind: 'info', title: '荒天で作業中止', body: '台風の接近で、' + pj.name + 'の現場は1週のあいだ作業を止める。足場と資材の養生は済んでいる。', opts: [{ l: '確認した' }] }),
      res: function (pj) { addDelay(pj, 1); return { msg: '', kind: 'info' }; }
    },
    ACC: {
      view: function (pj, x) {
        if (x.major) return { kind: 'bad', title: '重大な労災事故', body: pj.name + 'の現場で、作業員が重いけがを負う事故が起きた。労働基準監督署の調べが入り、工事は3週止まる。' + (pj.rush > 0 || pj.ctr.fast ? '工期を詰めさせていたことが、発注者の責任として問われている。' : ''), opts: [{ l: '現場に入り、再発防止を自分の目で確かめる' }] };
        return {
          kind: 'warn', title: '現場で事故', body: pj.name + 'の現場で、資材の落下事故が起きた。けが人は軽傷で済んだ。',
          opts: [{ l: '工事を止めて原因を調べさせる', h: '2週止まる。現場の安全への意識が上がる' }, { l: '応急の対策で再開させる', h: '遅れは出ない。同じことがまた起きやすくなる' }]
        };
      },
      res: function (pj, x, i) {
        const G = E.G;
        if (x.major) {
          const blame = pj.rush > 0 || pj.ctr.fast || (pj.con.known && pj.con.safe < 55);
          pj.acc++; addDelay(pj, 3); pj.safeAdj += 12; pj.rush = 0; G.ach.acc.push(G.week);
          E.repUp(blame ? -12 : -6); G.comp = Math.min(100, G.comp + (blame ? 8 : 3));
          E.addNews(pj.name + 'の建設現場で重大な労災事故', 'bad');
          E.pjLog(pj, '重大な労災事故。工事が3週止まった', 'bad');
          return { msg: '工事は3週止まる。評判が大きく傷ついた', kind: 'bad' };
        }
        if (i === 0) { addDelay(pj, 2); pj.safeAdj += 10; return { msg: '工事を止め、原因を調べさせた', kind: 'info' }; }
        pj.safeAdj -= 8;
        return { msg: '応急の対策で工事を再開させた', kind: 'info' };
      }
    },
    CHEAT: {
      view: (pj) => ({
        kind: 'bad', title: '検査記録の食い違い', body: pj.name + 'の現場で、' + (pj.sec === 'ship' ? '溶接の検査記録' : pj.sec === 'nuke' ? '品質記録の日付と署名' : '鉄筋とコンクリートの検査記録') + 'に、つじつまの合わないところが見つかった。' + pj.con.name + 'の所長は「書き間違いだ」と言っている。',
        opts: [{ l: '第三者の検査機関に、すべて調べ直させる', h: '費用 ' + E.yen(pj.K0 * 0.004) + '。見つかった不具合のやり直しで工事が止まる' }, { l: '是正を指示して先へ進む', h: '費用も遅れも出ない。どこまで直るかは分からない' }]
      }),
      res: function (pj, x, i) {
        if (i === 0) {
          const n = pj.def; E.pjPay(pj, pj.K0 * 0.004, false); pj.found += n; pj.def = 0; addDelay(pj, Math.min(5, n));
          if (lump(pj)) pj.stress += 0.04 * n; else addCost(pj, pj.K0 * 0.008 * n);
          pj.safeAdj += 4; pj.con.integ = Math.min(100, pj.con.integ + 15);
          E.pjLog(pj, '第三者検査で' + n + '件の施工不良が見つかり、やり直させた', 'warn');
          return { msg: '第三者検査で' + n + '件の施工不良が見つかった。すべてやり直させる', kind: 'warn' };
        }
        pj.def = Math.ceil(pj.def / 2);
        return { msg: '是正を指示した。報告書は翌週に届いた', kind: 'info' };
      }
    },
    KFAIL: {
      view: (pj) => ({
        kind: 'bad', title: pj.con.name + 'が経営破綻', body: pj.con.name + 'が資金繰りに行き詰まり、工事から手を引いた。現場は止まっている。' + (pj.ctr.bond ? '履行保証を取ってあるので、引き継ぎの費用は保証会社が持つ。' : '履行保証は取っていない。別の会社に残りを頼む割増しは、こちらの負担になる。'),
        opts: [{ l: '別の会社に引き継がせる' }]
      }),
      res: function (pj) {
        const G = E.G, lost = Math.max(0, pj.paidK - pj.K * 0.9 * pj.prog / 100), extra = rem(pj) * 0.2;
        pj.kfail = true;
        if (pj.ctr.bond) addDelay(pj, 6); else { addCost(pj, extra + lost); addDelay(pj, 10); }
        const old = pj.con.name;
        pj.con = { name: (pj.country === 'JP' ? '常盤' : 'ユナイテッド') + (pj.sec === 'ship' ? '重工' : 'エンジニアリング'), tier: '準大手', ti: 1, fair: 1.03, quote: 1.03, tech: 76, sched: 76, safe: 78, fin: 82, integ: 82, dump: false, known: true, score: 1200 };
        pj.stress = 0; pj.refused = 0;
        E.pjLog(pj, old + 'が破綻。' + pj.con.name + 'が工事を引き継いだ' + (pj.ctr.bond ? '' : '(割増し ' + E.yen(extra + lost) + ')'), 'bad');
        E.repUp(-1);
        return { msg: pj.ctr.bond ? '保証会社の負担で、' + pj.con.name + 'が工事を引き継いだ。6週の遅れ' : pj.con.name + 'が引き継いだ。割増しと前払金の損で ' + E.yen(extra + lost) + '、10週の遅れ', kind: 'bad' };
      }
    },
    BUDGET: {
      view: (pj, x) => ({
        kind: 'warn', title: '予算の超過', body: pj.name + 'の費用の見通しが、承認された予算(' + E.yen(pj.budget) + ')を ' + E.yen(x.over) + ' 超えた。予備費は使い切った。',
        opts: [{ l: '追加の予算を申請する', h: '予算を増やす。見通しの甘さを問われ、評判が下がる' }, { l: '仕様を落として予算に収める', h: '仕上げと設備の質を下げる。完成後の評価に響く' }]
      }),
      res: function (pj, x, i) {
        if (i === 0) { pj.budget = Math.round(E.pjProjected(pj) * 1.04); pj.budgetUp = (pj.budgetUp || 0) + 1; E.repUp(-1.5 - pj.budgetUp * 0.5); return { msg: '追加の予算が認められた(新しい予算 ' + E.yen(pj.budget) + ')', kind: 'warn' }; }
        const cut = Math.min(x.over, rem(pj) * 0.5); pj.K -= cut; pj.cut = true; pj.rv -= 0.03; pj.dq = Math.max(30, pj.dq - 12);
        if (cut < x.over - 1) pj.budget = Math.round(E.pjProjected(pj) * 1.01);
        return { msg: '仕様を落とし、' + E.yen(cut) + ' を削った', kind: 'info' };
      }
    },
    DEFECT: {
      view: function (pj, x) {
        const what = pj.sec === 'ship' ? '船体の溶接部に亀裂' : pj.sec === 'power' ? '機器の基礎にひび割れ' : pj.sec === 'nuke' ? '納めた設備の品質記録に不備' : '外壁の漏水と床のひび割れ';
        if (x.sev) return { kind: 'bad', title: '重大な施工不良が発覚', body: pj.name + 'で、' + (pj.sec === 'nuke' ? '安全に関わる設備の検査記録が実態と違っていたことが分かった。' : '構造に関わる施工不良が見つかった。工事中の検査記録は書き換えられていた。') + '補強と調査に ' + E.yen(x.c) + ' かかる。' + (x.byK ? '' : '費用はこちらが負う。') + '報道が出ている。', opts: [{ l: '事実を公表し、直す' }] };
        return { kind: 'warn', title: '完成後の不具合', body: pj.name + 'で、' + what + 'が見つかった。工事中に見逃されていたものだ。直すのに ' + E.yen(x.c) + ' かかる。' + (x.byK ? pj.con.name + 'が契約にしたがって無償で直す。' : '契約先には、もう求められない。こちらの負担になる。'), opts: [{ l: '直す' }] };
      },
      res: function (pj, x) {
        const G = E.G;
        if (!x.byK) { G.cash -= x.c; G.fy.inv -= x.c; pj.result = (pj.result || 0) - x.c; }
        if (x.sev) { E.repUp(-10); G.comp = Math.min(100, G.comp + 8); pj.scandal = true; E.addNews(pj.name + 'で重大な施工不良。' + G.company + 'の管理体制を問う声', 'bad'); }
        else E.repUp(x.byK ? -1 : -2);
        E.pjLog(pj, (x.sev ? '重大な施工不良が発覚' : '完成後の不具合') + '(' + (x.byK ? '契約先が無償で補修' : '補修費 ' + E.yen(x.c)) + ')', 'bad');
        return { msg: x.byK ? '契約先に直させた' : '補修に ' + E.yen(x.c) + ' を払った', kind: x.sev ? 'bad' : 'warn' };
      }
    }
  };
  const _evView = E.evView;
  E.evView = function (ev) {
    if (ev.type !== 'PJ') return _evView(ev);
    const pj = E.PJ(ev.d.pj), v = pj && EV[ev.d.k] ? EV[ev.d.k].view(pj, ev.d) : { kind: 'info', title: '事業の報告', body: '報告が届いた。', opts: [{ l: '確認した' }] };
    v.pj = ev.d.pj; v.icon = ev.d.k;
    return v;
  };
  const _resolve = E.resolve;
  E.resolve = function (id, i) {
    const G = E.G, ev = G.pending.find(e => e.id === id);
    if (!ev || ev.type !== 'PJ') return _resolve(id, i);
    G.pending = G.pending.filter(e => e.id !== id);
    const pj = E.PJ(ev.d.pj);
    if (!pj || !EV[ev.d.k]) return { msg: '' };
    const n = EV[ev.d.k].view(pj, ev.d).opts.length;
    return EV[ev.d.k].res(pj, ev.d, E.clamp(i | 0, 0, n - 1)) || { msg: '' };
  };

  /* ---------- 完成 ---------- */
  E.pjComplete = function (pj) {
    const G = E.G, t = T(pj), con = pj.con, pm = E.pjPM(pj);
    const late = Math.max(0, G.week - E.pjEndPlan(pj));
    pj.late = late; pj.endB = G.week;
    if (pj.ctr.ld && late > 2 && !pj.kfail && lump(pj)) { const ld = Math.min(pj.K * 0.06, pj.K * 0.002 * late); pj.K -= ld; pj.ldGot = ld; }
    if (pj.K > pj.paidK) { E.pjPay(pj, pj.K - pj.paidK, true); pj.paidK = pj.K; }
    E.pjPay(pj, E.pjOther(pj) * 0.5, false);
    pj.q = E.clamp(Math.round(con.tech * 0.45 + pj.dq * 0.3 + 20 + pj.sup * 3 - pj.def * 6), 20, 98);
    // 見逃した不具合は、あとから出てくる
    const sevP = pj.sec === 'nuke' ? 0.6 : 0.5;
    if (pj.def >= (pj.sec === 'nuke' ? 2 : 3) && E.rnd() < sevP) { G.pjb.push({ pj: pj.id, w: G.week + E.ri(16, 60), sev: true }); pj.def = Math.max(0, pj.def - 2); }
    for (let n = 0; n < pj.def; n++) G.pjb.push({ pj: pj.id, w: G.week + E.ri(8, 70), sev: false });
    E.repUp((1.5 + pj.scale) * (late <= 4 ? 1 : 0.4) + (pj.acc === 0 ? 0.5 : 0));
    E.grow(pm, 'pm', 3 + pj.scale); E.grow(pm, 'ops', 1);
    const sum = '工期は' + (late <= 0 ? '計画どおり' : late + '週の遅れ') + '、費用は ' + E.yen(pj.spent) + (pj.budget ? '(予算 ' + E.yen(pj.budget) + ')' : '') + '、重大事故' + (pj.acc ? pj.acc + '件' : 'なし');
    if (pj.model === 'epc') {
      const lateC = Math.max(0, G.week - pj.deadline), ldC = Math.min(pj.price * 0.1, pj.price * 0.003 * lateC), fin = pj.price - pj.recv - ldC;
      G.cash += fin; pj.recv += fin; pj.ldPaid = ldC;
      const profit = pj.recv - pj.costAct; G.fy.inv += profit; pj.result = profit; pj.phase = 'done'; pj.endW = G.week;
      if (lateC > 0) E.repUp(-Math.min(6, lateC));
      E.pjLog(pj, '客先に引き渡した。' + sum + (ldC > 0.5 ? '。納期遅れの損害金 ' + E.yen(ldC) : '') + '。損益 ' + E.yen(profit, true), profit >= 0 ? 'good' : 'bad');
      E.wl(pj.name + ': ' + pj.client + 'に引き渡した。損益 ' + E.yen(profit, true), profit >= 0 ? 'good' : 'bad', { pj: pj.id });
    } else if (pj.model === 'sale') {
      pj.phase = 'sell'; pj.sold = 0; pj.pol = 'std'; pj.result = 0; pj.bookLeft = pj.book; pj.revGot = 0;
      E.pjLog(pj, '完成した。' + sum + '。販売を始める', 'good');
      E.wl(pj.name + ': 完成した。販売を始める', 'good', { pj: pj.id });
      if (pj.off.fix > 0) sellPart(pj, pj.off.fix * 0.5, pj.off.pf, pj.off.n + 'に、約束していた分を引き渡した');
    } else {
      pj.phase = 'op'; pj.nextPay = G.week + 12; pj.hist = []; pj.inc = 0; pj.occ = Math.max(pj.off.fix * 0.9, 0.25 * pj.h.dem); // 内定していたテナントは、完成と同時に入る
      E.pjLog(pj, '完成し、' + (pj.model === 'lease' ? '入居が始まった' : pj.model === 'ppa' ? '運転を始めた' : '海運会社に引き渡した') + '。' + sum, 'good');
      E.wl(pj.name + ': 完成した。' + sum, 'good', { pj: pj.id });
    }
    E.addNews(G.company + '、' + pj.name + 'が完成', 'good');
  };

  /* ---------- 売って回収する事業(分譲・再開発) ---------- */
  D.PJ_POL = { high: { n: '強気の値付け', f: 1.07, v: 0.55 }, std: { n: '標準の値付け', f: 1, v: 1 }, low: { n: '値下げして売り切る', f: 0.92, v: 1.7 } };
  E.pjRev0 = pj => pj.c0 * (1 + T(pj).mg) * (pj.spec === 'high' ? 1.1 : 1) * pj.rv * (0.9 + pj.q / 1000);
  function sellPart(pj, d, pf, note) {
    const G = E.G; d = Math.min(d, 1 - pj.sold); if (d <= 0) return;
    const mine = E.pjRev0(pj) * pf * d * share(pj), basis = pj.book * d;
    const repay = Math.min(pj.loanBal, mine);
    pj.loanBal -= repay; G.cash += mine - repay; G.fy.inv += mine - basis; pj.result += mine - basis; pj.bookLeft -= basis; pj.revGot += mine; pj.sold += d;
    if (note) E.pjLog(pj, note + '(' + E.yen(mine) + ')', 'good');
    if (pj.sold >= 0.999) {
      pj.phase = 'done'; pj.endW = G.week; if (pj.loanBal > 0.5) { G.cash -= pj.loanBal; pj.loanBal = 0; }
      E.repUp(1 + pj.scale * 0.5);
      E.pjLog(pj, '完売した。事業の損益は ' + E.yen(pj.result, true), pj.result >= 0 ? 'good' : 'bad');
      E.wl(pj.name + ': 完売した。事業の損益は ' + E.yen(pj.result, true), pj.result >= 0 ? 'good' : 'bad', { pj: pj.id });
    }
  }
  E.pjSetPol = function (id, k) { const pj = E.PJ(id); if (!pj || pj.phase !== 'sell' || !D.PJ_POL[k]) return { ok: false }; pj.pol = k; return { ok: true }; };
  function tickSell(pj) {
    const G = E.G, p = D.PJ_POL[pj.pol];
    const f = (pj.book * (1 - pj.sold) - pj.loanBal) * 0.03 / 48 + pj.loanBal * pj.loanRate / 48; if (f > 0) { G.cash -= f; G.fy.fin += f; }
    const d = 0.035 * pj.h.dem * pj.h.dem * p.v * G.pjm.re * (pj.scandal ? 0.4 : 1) * E.rf(0.6, 1.4);
    sellPart(pj, d, p.f * Math.sqrt(G.pjm.re));
  }

  /* ---------- 持って稼ぐ事業(賃貸・売電・用船) ---------- */
  function quarter(pj) {
    const G = E.G, t = T(pj), k = E.pjK(pj), idx = t.idx ? G.pjm[t.idx] : 1, dem = pj.h.dem;
    const I0 = pj.c0 * t.y * (1 + (k.risk - 1) * 0.1) / 4 * (pj.spec === 'high' ? 1.08 : 1) * pj.rv * pj.rentF * (0.9 + pj.q / 1000);
    if (pj.off.fix > 0 && E.rnd() < (1 - pj.off.cr) / 4) {
      E.pjLog(pj, pj.off.n + 'が支払いに行き詰まり、契約が切れた。ここからは市況しだいになる', 'bad');
      E.wl(pj.name + ': ' + pj.off.n + 'が契約を続けられなくなった', 'bad', { pj: pj.id });
      if (pj.model === 'lease') pj.occ = Math.max(0.2, pj.occ - 0.45 * pj.off.fix);
      pj.off = { fix: 0, pf: 1, cr: 1, n: null };
    }
    const fix = pj.off.fix, price = fix * pj.off.pf + (1 - fix) * idx;
    let f;
    if (pj.model === 'lease') {
      const tOcc = Math.max(fix * 0.9, E.clamp(0.5 + 0.38 * dem + (pj.spec === 'high' ? 0.04 : 0) - (pj.scandal ? 0.15 : 0), 0.35, 0.97));
      pj.occ += (tOcc - pj.occ) * 0.45;
      f = pj.occ / 0.9 * (fix * pj.off.pf + (1 - fix) * idx * (0.85 + 0.15 * dem));
    } else if (pj.model === 'ppa') {
      const out = E.clamp(1 + E.gauss() * t.vol, 0.5, 1.4) * (0.9 + 0.1 * dem);
      const fuel = t.fuel ? Math.max(0.2, 1 - (1 - fix) * 0.6 * (G.px[t.fuel].p / D.COMM[t.fuel].price - 1)) : 1;
      pj.out = out; f = out * price * fuel;
    } else {
      const util = fix + (1 - fix) * E.clamp(0.88 + E.gauss() * 0.08, 0.6, 1);
      pj.out = util; f = util * (fix * pj.off.pf + (1 - fix) * idx * (0.9 + 0.1 * dem));
    }
    const mine = I0 * f * share(pj), int = pj.loanBal * pj.loanRate / 4, prin = Math.min(pj.loanBal, pj.loan0 / 40);
    G.cash += mine - int - prin; pj.loanBal -= prin; G.fy.inv += mine - int; pj.inc += mine - int;
    pj.hist.push(mine); if (pj.hist.length > 8) pj.hist.shift();
    pj.nextPay = G.week + 12;
    E.wl(pj.name + 'から四半期の収益 ' + E.yen(mine - int, true), mine - int >= 0 ? 'good' : 'bad', { pj: pj.id });
  }
  E.pjAnn = function (pj) { // 年あたりの収益(自分の取り分、金利の前)
    const t = T(pj), k = E.pjK(pj);
    if (pj.hist && pj.hist.length) { const h = pj.hist.slice(-4); return h.reduce((a, b) => a + b, 0) / h.length * 4; }
    return pj.c0 * t.y * (1 + (k.risk - 1) * 0.1) * 0.8 * share(pj);
  };
  E.pjValue = function (pj) {
    const t = T(pj), k = E.pjK(pj);
    return Math.max(E.pjAnn(pj) / (t.cap + (k.risk - 1) * 0.006), pj.book * 0.3);
  };
  E.pjSell = function (id) {
    const G = E.G, pj = E.PJ(id);
    if (!pj || pj.phase !== 'op') return { ok: false };
    if (pj.hist.length < 2) return { ok: false, msg: '動かし始めて半年は、買い手も値段を付けられません' };
    const v = E.pjValue(pj), gain = v - pj.book;
    G.cash += v - pj.loanBal; pj.loanBal = 0; G.fy.inv += gain; pj.result = (pj.inc || 0) + gain; pj.phase = 'sold'; pj.endW = G.week; pj.soldFor = v;
    E.pjLog(pj, E.yen(v) + ' で売却した(売却益 ' + E.yen(gain, true) + ')', gain >= 0 ? 'good' : 'bad');
    return { ok: true, v, gain };
  };
  function tickOp(pj) {
    const G = E.G, f = (pj.book - pj.loanBal) * 0.03 / 48;
    if (f > 0) { G.cash -= f; G.fy.fin += f; pj.inc -= f; }
    if (G.week >= pj.nextPay) quarter(pj);
  }

  /* ---------- 市況と毎週の処理 ---------- */
  D.PJ_IDX = { re: '不動産', pw: '電力', sh: '海運', cn: '建設物価' };
  function tickIdx() {
    const m = E.G.pjm;
    m.re = E.clamp(m.re + (1 - m.re) * 0.012 + E.gauss() * 0.007, 0.7, 1.35);
    m.pw = E.clamp(m.pw + (1 - m.pw) * 0.03 + E.gauss() * 0.02, 0.6, 1.6);
    m.sh = E.clamp(m.sh + (1 - m.sh) * 0.035 + E.gauss() * 0.045, 0.45, 2.2);
    m.cn = E.clamp(m.cn + 0.0005 + E.gauss() * 0.0035, 0.9, 2.5);
    if (!m.h) m.h = [];
    m.h.push([m.re, m.pw, m.sh, m.cn]); if (m.h.length > 13) m.h.shift();
    m.cn0 = m.h[0][3];
  }
  E.pjIdxTrend = function (k) { const m = E.G.pjm, i = { re: 0, pw: 1, sh: 2, cn: 3 }[k]; return m.h && m.h.length > 1 ? m[k] / m.h[0][i] - 1 : 0; };
  E.tick5 = function () {
    E.ensure5();
    const G = E.G;
    tickIdx();
    G.pjs.slice().forEach(pj => {
      if (pj.phase === 'pre') E.tickPjPre(pj);
      else if (pj.phase === 'build') E.tickPjBuild(pj);
      else if (pj.phase === 'op') tickOp(pj);
      else if (pj.phase === 'sell') tickSell(pj);
    });
    // 完成後に出てくる不具合
    G.pjb = G.pjb.filter(b => {
      if (b.w > G.week) return true;
      const pj = E.PJ(b.pj); if (!pj || pj.phase === 'dead') return false;
      const c = Math.round(pj.c0 * (b.sev ? E.rf(0.08, 0.14) : E.rf(0.012, 0.03)));
      const byK = !pj.kfail && pj.ctr.type === 'lump' && G.week - pj.endB <= 96 && pj.model !== 'epc' ? true : (pj.model === 'epc' && !pj.kfail && pj.ctr.type === 'lump' && E.rnd() < 0.6);
      E.ev('PJ', { pj: pj.id, k: 'DEFECT', sev: b.sev, c, byK: byK && !b.sev });
      return false;
    });
    (G.cts || []).forEach(ct => { if (ct.st === 'end' && !ct.cnt) { ct.cnt = true; G.ach.ct++; } });
    G.ach.acc = G.ach.acc.filter(w => G.week - w < 192);
  };
  // 事業を見ている社員は、そのぶん案件を持てなくなる
  const _load = E.load;
  E.load = function (s) { let n = _load(s); (E.G.pjs || []).forEach(pj => { if (pj.pmId === s.id && pj.phase === 'build') n++; }); return n; };
  const _committed = E.committed;
  E.committed = function () {
    let x = _committed();
    (E.G.pjs || []).forEach(pj => { if (pj.phase !== 'build') return; const r = Math.max(0, pj.K - pj.paidK); x += pj.model === 'epc' ? Math.max(0, r - (pj.price - pj.recv)) * 0.4 : r * (1 - pj.jv) * (1 - pj.loanShare) * 0.4; });
    return x;
  };
})(typeof window !== 'undefined' ? window : globalThis);
