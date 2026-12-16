/* 商事ゲーム 静的データ。登場する企業・国・人物はすべて架空 */
(function (root) {
  'use strict';
  const D = {};
  D.START_YEAR = 2027;
  D.WEEKS = 48; // 1年 = 12か月 × 4週

  D.CATS = {
    food:   { n: '食料',       rank: 1, ic: 'wheat', mf: 1 },
    life:   { n: '生活産業',   rank: 1, ic: 'shirt', mf: 1 },
    chem:   { n: '化学品',     rank: 1, ic: 'flask', mf: 1 },
    metal:  { n: '金属・鉱物', rank: 2, ic: 'ingot', mf: 0.7 },
    mach:   { n: '機械・電子', rank: 2, ic: 'gear',  mf: 0.8 },
    energy: { n: 'エネルギー', rank: 3, ic: 'flame', mf: 0.42 }
  };

  // price: USD/単位  vol: 週次変動率%  lot: 最小規模の1案件数量  lead: 生産・集荷週数
  // qs: 品質要求の厳しさ(0-1)  fr: 輸送1週あたり運賃(価格比%)
  D.COMMS = [
    { id: 'wheat',   n: '小麦',         cat: 'food',   unit: 't',   price: 270,    vol: 2.2, lot: 1500,   lead: 2, qs: 0.3, fr: 1.4 },
    { id: 'soy',     n: '大豆',         cat: 'food',   unit: 't',   price: 460,    vol: 2.4, lot: 900,    lead: 2, qs: 0.3, fr: 1.0 },
    { id: 'coffee',  n: 'コーヒー豆',   cat: 'food',   unit: 't',   price: 4200,   vol: 3.2, lot: 110,    lead: 3, qs: 0.6, fr: 0.35 },
    { id: 'shrimp',  n: '冷凍エビ',     cat: 'food',   unit: 't',   price: 8800,   vol: 2.0, lot: 55,     lead: 3, qs: 0.9, fr: 0.5 },
    { id: 'beef',    n: '牛肉',         cat: 'food',   unit: 't',   price: 6500,   vol: 1.8, lot: 70,     lead: 2, qs: 0.8, fr: 0.5 },
    { id: 'sugar',   n: '砂糖',         cat: 'food',   unit: 't',   price: 480,    vol: 2.6, lot: 900,    lead: 2, qs: 0.3, fr: 1.0 },
    { id: 'cotton',  n: '綿花',         cat: 'life',   unit: 't',   price: 1850,   vol: 2.5, lot: 240,    lead: 2, qs: 0.5, fr: 0.5 },
    { id: 'apparel', n: '衣料品',       cat: 'life',   unit: '着',  price: 9,      vol: 0.8, lot: 50000,  lead: 6, qs: 0.8, fr: 0.3 },
    { id: 'lumber',  n: '木材',         cat: 'life',   unit: 'm³',  price: 380,    vol: 2.2, lot: 1200,   lead: 3, qs: 0.5, fr: 1.5 },
    { id: 'rubber',  n: '天然ゴム',     cat: 'life',   unit: 't',   price: 1750,   vol: 2.8, lot: 260,    lead: 2, qs: 0.5, fr: 0.5 },
    { id: 'resin',   n: '合成樹脂',     cat: 'chem',   unit: 't',   price: 1250,   vol: 1.8, lot: 360,    lead: 3, qs: 0.6, fr: 0.5 },
    { id: 'fert',    n: '肥料',         cat: 'chem',   unit: 't',   price: 420,    vol: 2.6, lot: 1100,   lead: 2, qs: 0.3, fr: 1.2 },
    { id: 'pharma',  n: '医薬中間体',   cat: 'chem',   unit: 'kg',  price: 60,     vol: 1.0, lot: 8000,   lead: 5, qs: 1.0, fr: 0.15 },
    { id: 'iron',    n: '鉄鉱石',       cat: 'metal',  unit: 't',   price: 115,    vol: 3.0, lot: 12000,  lead: 2, qs: 0.3, fr: 2.5 },
    { id: 'copper',  n: '銅地金',       cat: 'metal',  unit: 't',   price: 9400,   vol: 2.6, lot: 150,    lead: 2, qs: 0.4, fr: 0.2 },
    { id: 'alum',    n: 'アルミ地金',   cat: 'metal',  unit: 't',   price: 2500,   vol: 2.2, lot: 550,    lead: 2, qs: 0.4, fr: 0.4 },
    { id: 'steel',   n: '鋼材',         cat: 'metal',  unit: 't',   price: 720,    vol: 1.8, lot: 2000,   lead: 4, qs: 0.7, fr: 0.9 },
    { id: 'rare',    n: 'レアアース',   cat: 'metal',  unit: 'kg',  price: 62,     vol: 4.5, lot: 22000,  lead: 3, qs: 0.7, fr: 0.1 },
    { id: 'cmach',   n: '建設機械',     cat: 'mach',   unit: '台',  price: 130000, vol: 0.6, lot: 10,     lead: 8, qs: 0.9, fr: 0.4 },
    { id: 'autop',   n: '自動車部品',   cat: 'mach',   unit: '個',  price: 45,     vol: 0.5, lot: 30000,  lead: 6, qs: 1.0, fr: 0.25 },
    { id: 'semi',    n: '電子部品',     cat: 'mach',   unit: '個',  price: 3.2,    vol: 1.6, lot: 450000, lead: 5, qs: 0.9, fr: 0.1 },
    { id: 'solar',   n: '太陽光パネル', cat: 'mach',   unit: '枚',  price: 95,     vol: 1.8, lot: 14000,  lead: 5, qs: 0.8, fr: 0.5 },
    { id: 'medic',   n: '医療機器',     cat: 'mach',   unit: '台',  price: 48000,  vol: 0.4, lot: 28,     lead: 7, qs: 1.0, fr: 0.2 },
    { id: 'crude',   n: '原油',         cat: 'energy', unit: 'bbl', price: 82,     vol: 3.4, lot: 55000,  lead: 1, qs: 0.3, fr: 0.7 },
    { id: 'lng',     n: 'LNG',          cat: 'energy', unit: 't',   price: 620,    vol: 4.0, lot: 7000,   lead: 1, qs: 0.3, fr: 1.2 },
    { id: 'coal',    n: '石炭',         cat: 'energy', unit: 't',   price: 135,    vol: 3.0, lot: 33000,  lead: 2, qs: 0.4, fr: 2.2 },
    { id: 'lpg',     n: 'LPG',          cat: 'energy', unit: 't',   price: 560,    vol: 3.2, lot: 8000,   lead: 1, qs: 0.3, fr: 1.0 }
  ];
  D.COMM = {};
  D.COMMS.forEach(c => { D.COMM[c.id] = c; });
  const ALL = D.COMMS.map(c => c.id);

  // risk: カントリーリスク 1(A)〜5(E)  corr: 汚職度  x,y: 架空地図上の位置
  D.COUNTRIES = [
    { id: 'JP', n: '日本', s: '日', region: '本国', risk: 1, corr: 0.05, x: 85, y: 22,
      sells: ['steel', 'cmach', 'autop', 'semi', 'medic', 'resin', 'pharma'], buys: ALL,
      note: '本国。国内取引は円建てで為替リスクがない。' },
    { id: 'ZK', n: '瑞華共和国', s: '瑞', region: '東アジア', risk: 2, corr: 0.3, x: 72, y: 26,
      sells: ['apparel', 'semi', 'steel', 'solar', 'resin', 'rare', 'autop', 'fert'],
      buys: ['iron', 'copper', 'coal', 'crude', 'lng', 'soy', 'cotton', 'lumber', 'beef', 'alum', 'rubber', 'wheat'],
      note: '世界の工場。資源の大口需要家だが、政策変更が突然くる。' },
    { id: 'SR', n: 'スラヤ共和国', s: 'ス', region: '東南アジア', risk: 3, corr: 0.5, x: 72, y: 40,
      sells: ['shrimp', 'rubber', 'coffee', 'apparel', 'lumber', 'coal', 'sugar'],
      buys: ['steel', 'cmach', 'resin', 'fert', 'wheat', 'autop', 'medic', 'solar'],
      note: '成長著しい島しょ国。港湾の混雑と通関の不透明さが課題。' },
    { id: 'MH', n: 'マハラ王国', s: 'マ', region: '東南アジア', risk: 2, corr: 0.3, x: 66, y: 36,
      sells: ['autop', 'rubber', 'sugar', 'shrimp', 'resin', 'semi'],
      buys: ['steel', 'cmach', 'alum', 'copper', 'wheat', 'soy', 'lng', 'medic'],
      note: '製造業の集積地。日系企業の進出が多く商習慣も近い。' },
    { id: 'ID', n: 'インドラ連邦', s: 'イ', region: '南アジア', risk: 3, corr: 0.45, x: 58, y: 32,
      sells: ['cotton', 'pharma', 'iron', 'sugar', 'apparel', 'steel'],
      buys: ['coal', 'fert', 'cmach', 'crude', 'lng', 'copper', 'medic', 'solar', 'lpg'],
      note: '巨大な人口を抱える連邦国家。州ごとに制度が違い手続きに時間がかかる。' },
    { id: 'ZM', n: 'ザミール首長国', s: 'ザ', region: '中東', risk: 2, corr: 0.25, x: 48, y: 30,
      sells: ['crude', 'lng', 'lpg', 'fert', 'alum', 'resin'],
      buys: ['cmach', 'wheat', 'beef', 'medic', 'autop', 'steel', 'sugar', 'apparel'],
      note: '湾岸の産油国。支払いは確実だが、人脈がなければ門前払い。' },
    { id: 'TG', n: 'トルガ共和国', s: 'ト', region: '中央アジア', risk: 4, corr: 0.75, x: 56, y: 20, inland: true,
      sells: ['crude', 'copper', 'rare', 'cotton', 'wheat', 'coal'],
      buys: ['cmach', 'medic', 'autop', 'steel', 'solar', 'pharma', 'apparel'],
      note: '草原と砂漠の内陸資源国。利幅は大きいが政情と送金に不安がある。' },
    { id: 'NH', n: 'ノルトハイム連邦', s: 'ノ', region: '欧州', risk: 1, corr: 0.05, x: 36, y: 14,
      sells: ['cmach', 'medic', 'pharma', 'resin', 'autop', 'semi'],
      buys: ['coffee', 'shrimp', 'lng', 'copper', 'rare', 'apparel', 'soy', 'rubber', 'alum', 'solar'],
      note: '高品質の工業国。契約と規格に厳格で、書類の不備は許されない。' },
    { id: 'KR', n: 'カルンバ共和国', s: 'カ', region: 'アフリカ', risk: 4, corr: 0.7, x: 38, y: 42,
      sells: ['copper', 'coffee', 'rare', 'lumber', 'crude', 'cotton'],
      buys: ['cmach', 'medic', 'wheat', 'solar', 'fert', 'steel', 'apparel', 'pharma', 'sugar'],
      note: '鉱物資源の宝庫。インフラが弱く、港までの陸送が最大の難所。' },
    { id: 'CR', n: 'コロナド合衆国', s: 'コ', region: '北米', risk: 1, corr: 0.05, x: 14, y: 20,
      sells: ['wheat', 'soy', 'beef', 'lng', 'semi', 'cotton', 'lumber', 'coal', 'crude', 'medic'],
      buys: ['cmach', 'steel', 'autop', 'apparel', 'coffee', 'shrimp', 'solar', 'alum', 'rubber'],
      note: '世界最大の穀倉と消費市場。訴訟リスクに注意。' },
    { id: 'BV', n: 'ベルデ共和国', s: 'ベ', region: '南米', risk: 3, corr: 0.5, x: 22, y: 46,
      sells: ['soy', 'coffee', 'iron', 'copper', 'sugar', 'beef', 'lumber'],
      buys: ['cmach', 'fert', 'resin', 'autop', 'medic', 'steel', 'semi', 'pharma'],
      note: '農業と鉱業の大国。通貨が不安定で、インフレが企業体力を削る。' },
    { id: 'SC', n: '南十字連邦', s: '南', region: 'オセアニア', risk: 1, corr: 0.05, x: 82, y: 50,
      sells: ['iron', 'coal', 'lng', 'beef', 'wheat', 'alum', 'copper'],
      buys: ['cmach', 'autop', 'apparel', 'resin', 'semi', 'fert', 'solar'],
      note: '資源と農畜産の安定供給国。日本に近く、信頼できる長期の相手が多い。' }
  ];
  D.CTRY = {};
  D.COUNTRIES.forEach(k => { D.CTRY[k.id] = k; });
  D.RISK = ['', 'A', 'B', 'C', 'D', 'E'];

  D.SCALE = [null,
    { n: '小規模', m: 1,   sales: [5, 20] },
    { n: '中小', m: 2.5, sales: [20, 90] },
    { n: '中堅', m: 6,   sales: [90, 400] },
    { n: '大手', m: 15,  sales: [400, 2000] },
    { n: '巨大', m: 40,  sales: [2000, 12000] }
  ];
  // 役職ごとの新規開拓先の規模分布
  D.SCALE_MF = [0, 1, 0.95, 0.85, 0.72, 0.6]; // 相手が大きいほど利幅は薄い
  D.SCALE_W = [null, [45, 40, 15, 0, 0], [15, 35, 35, 15, 0], [5, 20, 35, 30, 10], [0, 10, 30, 35, 25], [0, 5, 20, 35, 40]];

  // 金額の単位はすべて万円
  D.RANKS = [null,
    { id: 1, n: '課長',         unit: '営業第三課',   staffMax: 4,  dealAuth: 20000,   limAuth: 5000,    invAuth: 10000,   need: 0,       target: 2000,   line: 50000,    grant: 0 },
    { id: 2, n: '部長',         unit: '生活資材部',   staffMax: 7,  dealAuth: 100000,  limAuth: 30000,   invAuth: 100000,  need: 15000,   target: 15000,  line: 400000,   grant: 100000 },
    { id: 3, n: '本部長',       unit: '資源・機械本部', staffMax: 11, dealAuth: 500000,  limAuth: 200000,  invAuth: 1000000, need: 100000,  target: 80000, line: 3000000,  grant: 800000 },
    { id: 4, n: '常務執行役員', unit: '営業統括',     staffMax: 16, dealAuth: 3000000, limAuth: 1000000, invAuth: 5000000, need: 500000,  target: 400000, line: 15000000, grant: 3000000 },
    { id: 5, n: '代表取締役社長', unit: '全社',       staffMax: 20, dealAuth: 9e9,     limAuth: 9e9,     invAuth: 9e9,     need: 1800000, target: 1000000, line: 50000000, grant: 5000000 }
  ];

  D.PAYS = {
    advance: { n: '前払い(T/T送金)', f: 0.98,  d: '発注時に全額を送金。2%安くなるが、相手が消えれば全損。' },
    lc:      { n: 'L/C(信用状)',     f: 1.0,   d: '船積みと引き換えに銀行経由で決済。手数料0.3%。' },
    after:   { n: '後払い(着後30日)', f: 1.015, d: '納品の30日後に支払い。資金負担が軽い。関係40以上で可。' }
  };
  D.PAYC = {
    advance: { n: '前受け',       f: 0.97,  w: 0,  d: '発注時に全額入金。貸倒れなし。関係50以上で可。' },
    lc:      { n: 'L/C(信用状)',  f: 0.995, w: 1,  d: '銀行が支払いを保証。海外の相手のみ。手数料0.2%。' },
    open30:  { n: '掛け 30日',    f: 1.0,   w: 4,  d: '納品30日後に入金。与信限度額が必要。' },
    open60:  { n: '掛け 60日',    f: 1.01,  w: 8,  d: '納品60日後に入金。1%高く売れる。' },
    open90:  { n: '掛け 90日',    f: 1.02,  w: 12, d: '納品90日後に入金。2%高く売れるが回収まで長い。' }
  };
  D.DEADLINE = {
    loose: { n: '余裕あり', f: 0.99, b: 3, d: '3週の余裕。売値は1%下がる。' },
    std:   { n: '標準',     f: 1.0,  b: 1, d: '1週の余裕。' },
    tight: { n: '短納期',   f: 1.02, b: 0, d: '余裕なし。売値は2%上がるが、遅れれば違約金。' }
  };
  D.SHIP = {
    cheap: { n: '格安船社',     f: 0.75, w: 1,  r: 1.7, d: '運賃25%安。1週遅く、遅延・事故が起きやすい。' },
    std:   { n: '標準',         f: 1.0,  w: 0,  r: 1.0, d: '通常の定期船。' },
    fast:  { n: '大手・高速便', f: 1.35, w: -1, r: 0.5, d: '運賃35%高。1週早く、事故が少ない。' }
  };
  D.SPEC = {
    simple: { n: '簡易',   w: 0, r: 1.4, rec: 0.2, d: 'すぐ出せるが、品質の食い違いが起きやすく、仕入先への求償も弱い。' },
    std:    { n: '標準',   w: 0, r: 1.0, rec: 0.5, d: '通常の仕様書。' },
    detail: { n: '詳細',   w: 1, r: 0.6, rec: 0.8, d: '図面・検査基準つき。作成に1週かかるが不良が減り、求償も通りやすい。' }
  };
  D.SUP = [
    { n: '書面報告のみ',   d: '費用なし。問題に気づくのは出荷予定日になってから。' },
    { n: '定期確認(週次)', d: '毎週オンラインで進捗確認。遅延や品質の兆候に早く気づける。' },
    { n: '現地立会い',     d: '現地に人を置く。問題の発生そのものを減らせるが費用がかさむ。' }
  ];

  D.INV = {
    agency:   { n: '信用調査会社レポート',     w: 1, cost: [15, 40], staff: false, d: '第三者による評点と支払振り。まず最初に取る基本資料。' },
    fs:       { n: '決算書の入手・分析',       w: 1, cost: [0, 0],   staff: true,  d: '3期分の決算書を担当者が分析。与信限度額の根拠になる。' },
    registry: { n: '登記簿・役員照会',         w: 0, cost: [2, 6],   staff: false, d: '設立年、資本金、役員の変更、不動産の担保状況。即日。' },
    bank:     { n: '銀行照会',                 w: 1, cost: [0, 0],   staff: false, d: '取引銀行の支援姿勢を確認する。' },
    rumor:    { n: '側面調査(同業者ヒアリング)', w: 2, cost: [10, 25], staff: true,  d: '業界内の評判や支払いの噂を集める。' },
    visit:    { n: '現地訪問・実査',           w: 1, cost: [30, 0],  staff: true,  d: '工場や倉庫を自分の目で見る。粉飾や架空会社を見抜く最強の手段。' },
    comp:     { n: 'コンプライアンスチェック', w: 0, cost: [5, 5],   staff: false, d: '制裁リスト・反社会的勢力との照合。即日。' }
  };
  D.INV_ORDER = ['agency', 'fs', 'registry', 'bank', 'rumor', 'visit', 'comp'];

  D.ISSUES = {
    C_NOINV: { s: 3, t: '販売先の信用調査をしないまま掛け売りにしている', k: '販売先の信用調査なし' },
    C_LIMIT: { s: 3, t: '販売先の与信限度額を超えている(または未設定)', k: '与信限度額の超過' },
    S_ADV:   { s: 3, t: '前払いする仕入先の与信が足りない', k: '前払い先の与信不足' },
    REDFLAG: { s: 3, t: '重大な懸念が判明している相手との取引', k: '懸念先との取引' },
    LOSS:    { s: 3, t: '計画段階で赤字', k: '赤字計画' },
    FUND:    { s: 3, t: '資金繰りがつかない(手元資金と借入枠では仕入代金を払えない)', k: '資金繰りの不足' },
    CTRY:    { s: 3, t: 'カントリーリスクに対する保全(L/C・貿易保険)がない', k: 'カントリーリスクの保全なし' },
    COMP:    { s: 2, t: 'コンプライアンスチェックが済んでいない相手がいる', k: 'コンプラチェック未実施' },
    FX:      { s: 2, t: '為替リスクをヘッジしていない', k: '為替ヘッジなし' },
    MARGIN:  { s: 2, t: '採算が薄い(純利益率2%未満)', k: '採算が薄い' },
    RATING:  { s: 2, t: '社内格付D・Eの相手に信用を供与している', k: '低格付先への信用供与' },
    CALC:    { s: 2, t: '収支計算に誤りがある(運賃の計上漏れ)', k: '運賃の計上漏れ' },
    C_OLD:   { s: 1, t: '販売先の信用情報が1年以上更新されていない', k: '信用情報が古い' },
    CONC:    { s: 1, t: '1案件に資金が集中しすぎている', k: '資金の集中' },
    TIGHT:   { s: 1, t: '短納期なのに仕入先を実査していない', k: '短納期・実査なし' }
  };
  D.ISSUE_ORDER = ['C_NOINV', 'C_LIMIT', 'S_ADV', 'REDFLAG', 'CTRY', 'COMP', 'FX', 'MARGIN', 'LOSS', 'FUND', 'RATING', 'CALC', 'C_OLD', 'CONC', 'TIGHT'];

  D.STATS = ['sales', 'credit', 'ops', 'lang', 'pm'];
  D.STAT_N = { sales: '営業', credit: '審査', ops: '実務', lang: '語学', pm: '監督' };
  D.STAT_D = {
    sales: '開拓の成果、価格交渉、クレーム交渉',
    credit: '決算書の読み、起案の堅さ、事業性調査の精度',
    ops: '書類・送金の正確さ、通関',
    lang: '海外出張の成果、現地での交渉',
    pm: '担当できる案件数、遅延・不良の抑え込み'
  };

  D.SURNAMES = ['高橋', '田中', '伊藤', '渡辺', '中村', '小林', '加藤', '吉田', '山田', '佐々木', '松本', '井上', '木村', '林', '清水', '森', '池田', '橋本', '石川', '前田', '藤田', '岡田', '後藤', '長谷川', '村上', '近藤', '石井', '坂本', '遠藤', '青木', '藤井', '西村', '福田', '太田', '三浦', '藤原', '岡本', '松田', '中川', '小川', '竹内', '金子', '和田', '中島', '石田', '上田', '原田', '柴田', '酒井', '工藤'];
  D.GIVEN = ['翔太', '大輔', '健一', '拓海', '直樹', '美咲', '彩', '由美', '智子', '恵', '陽菜', '沙織', '誠', '浩二', '亮', '悠人', '真一', '千尋', '麻衣', '香織', '里奈', '一郎', '修', '達也', '和也', '隆', '愛', '舞', '裕子', '久美子', '蓮', '颯太', '結衣', '葵', '明', '博', '茂', '優', '純', '薫'];

  D.JP_PRE = ['朝霧', '千歳', '白嶺', '青葉', '汐見', '桐生', '常磐', '若葉', '八雲', '天城', '鳴海', '高千穂', '葛城', '浅間', '志摩', '日向', '相模', '安曇', '飛鳥', '立花', '藤代', '篠原', '水無瀬', '久遠', '東雲', '伊吹', '三笠', '筑波', '那須', '榛名', '妙高', '羽衣', '千早', '大鳥', '錦', '松風'];
  D.JP_SUF = {
    food: ['食品', 'フーズ', '製粉', '水産', '物産', '食糧'],
    life: ['繊維', 'アパレル', '木材', 'ゴム工業', '紡績', '住建'],
    chem: ['化学', 'ケミカル', '化成', '薬品工業', '樹脂'],
    metal: ['製鋼', '金属', '鉱産', '非鉄', '鋼業'],
    mach: ['機械', '精機', '電子', '重工', 'メディカル', '電装'],
    energy: ['石油', 'エナジー', 'ガス', '電力', '燃料']
  };
  D.JP_SUF_C = {
    wheat: ['製粉', '食糧', 'フーズ'], soy: ['食糧', '油脂', '食品'], coffee: ['珈琲', '物産', 'フーズ'], shrimp: ['水産', 'フーズ', '冷食'],
    beef: ['ミート', '食品', '畜産'], sugar: ['製糖', '食品', '物産'], cotton: ['紡績', '繊維'], apparel: ['アパレル', '繊維', '衣料'],
    lumber: ['木材', '住建', '林産'], rubber: ['ゴム工業', '化成'], resin: ['化成', '樹脂', 'ケミカル'], fert: ['化学', '肥料', 'アグリ'],
    pharma: ['薬品工業', 'ファーマ', '製薬'], iron: ['鉱産', '製鋼'], copper: ['非鉄', '金属', '伸銅'], alum: ['軽金属', '非鉄'],
    steel: ['製鋼', '鋼業', '鋼材'], rare: ['鉱産', '金属', '希土'], cmach: ['機械', '重工', '建機'], autop: ['電装', '精機', '部品工業'],
    semi: ['電子', 'デバイス'], solar: ['ソーラー', '電機'], medic: ['メディカル', '医療器'], crude: ['石油', '燃料'], lng: ['ガス', 'エナジー'],
    coal: ['燃料', 'エナジー', '電力'], lpg: ['ガス', '燃料']
  };
  D.F_SUF_C = {
    wheat: ['グレイン', 'アグロ'], soy: ['アグロ', 'グレイン', 'ファームズ'], coffee: ['コーヒー', 'アグロ', 'プランテーション'], shrimp: ['シーフード', 'マリン'],
    beef: ['ミート', 'ファームズ'], sugar: ['シュガー', 'アグロ'], cotton: ['コットン', 'ファイバー'], apparel: ['ガーメント', 'テキスタイル'],
    lumber: ['ティンバー', 'フォレスト'], rubber: ['ラバー', 'プランテーション'], resin: ['ポリマー', 'ケミカルズ'], fert: ['ファーティライザー', 'ケミカルズ'],
    pharma: ['ファーマ', 'ライフサイエンス'], iron: ['マイニング', 'リソーシズ'], copper: ['マイニング', 'メタルズ', 'カッパー'], alum: ['アルミニウム', 'メタルズ'],
    steel: ['スチール', 'メタルズ'], rare: ['ミネラルズ', 'リソーシズ'], cmach: ['マシナリー', 'ヘビー'], autop: ['モーターズ', 'オートパーツ'],
    semi: ['エレクトロニクス', 'テクノロジーズ'], solar: ['ソーラー', 'エレクトロニクス'], medic: ['メディテック', 'ヘルスケア'],
    crude: ['ペトロリアム', 'オイル'], lng: ['ガス', 'エナジー'], coal: ['コール', 'エナジー'], lpg: ['ガス', 'ペトロリアム']
  };
  D.F_PRE = {
    ZK: ['瑞華', '龍江', '華明', '天河', '東嶺', '金陽', '白蓮', '海州', '長楽', '錦城'],
    SR: ['スラヤ', 'メコラ', 'タナバン', 'サリム', 'インダラ', 'プトラ', 'ラワン', 'チャンドラ', 'バトゥ'],
    MH: ['マハラ', 'ラチャ', 'スワン', 'チャオ', 'バンナ', 'タラート', 'ピムック', 'ナコン'],
    ID: ['インドラ', 'ラージャ', 'ヴィクラム', 'スーリヤ', 'アショカ', 'デーヴァ', 'カルナ', 'マユール'],
    ZM: ['ザミール', 'アル・ナハル', 'サイード', 'ハリージュ', 'ラシード', 'ジャバル', 'ヌール', 'ファリス'],
    TG: ['トルガ', 'アルタン', 'テムル', 'ステップ', 'バイカ', 'オルダ', 'カラタウ', 'ノマド'],
    NH: ['ノルトハイム', 'ヴァイス', 'クローネ', 'ベルクマン', 'ヘルツ', 'シュタール', 'アドラー', 'リンデン', 'フォルクナー'],
    KR: ['カルンバ', 'ザンベ', 'ウフル', 'キボコ', 'サバナ', 'ンゴマ', 'タンガ', 'バオバブ'],
    CR: ['コロナド', 'リバティ', 'イーグル', 'サミット', 'フロンティア', 'レッドウッド', 'プレーリー', 'ノーススター', 'ハートランド'],
    BV: ['ベルデ', 'セラード', 'パンパ', 'ソル', 'エスメラルダ', 'コンドル', 'テラ・ロッサ', 'ミナス'],
    SC: ['サザンクロス', 'アウトバック', 'コーラル', 'ユーカリ', 'レッドロック', 'ピルガ', 'タスマン', 'ワラビー']
  };
  D.F_SUF = {
    food: ['アグロ', 'フーズ', 'グレイン', 'シーフード', 'ファームズ'],
    life: ['テキスタイル', 'ティンバー', 'ラバー', 'ガーメント', 'ファイバー'],
    chem: ['ケミカルズ', 'ファーマ', 'ポリマー', 'ファーティライザー'],
    metal: ['マイニング', 'メタルズ', 'スチール', 'リソーシズ', 'ミネラルズ'],
    mach: ['マシナリー', 'エレクトロニクス', 'モーターズ', 'メディテック', 'テクノロジーズ'],
    energy: ['ペトロリアム', 'エナジー', 'ガス', 'オイル']
  };
  D.ZK_SUF = {
    food: ['食品', '糧油'], life: ['紡織', '服飾'], chem: ['化工', '化学'],
    metal: ['鋼鉄', '金属', '鉱業'], mach: ['電子', '機電', '光電'], energy: ['能源', '石化']
  };
  D.ZK_END = ['集団', '実業', '有限公司', '貿易'];

  D.MKT_NEWS = [
    { cat: 'food', up: 1,  t: '主要産地で天候不順。{c}に供給懸念が広がる' },
    { cat: 'food', up: -1, t: '記録的な豊作見通し。{c}の相場が軟化' },
    { cat: 'energy', up: 1,  t: 'ザミール湾で緊張が高まる。{c}が急騰' },
    { cat: 'energy', up: -1, t: '産出国が増産で合意。{c}が下落' },
    { cat: 'metal', up: 1,  t: '瑞華の景気刺激策を好感。{c}に買いが集まる' },
    { cat: 'metal', up: -1, t: '世界的な製造業の減速懸念。{c}が売られる' },
    { cat: 'chem', up: 1,  t: '大型プラントの事故で供給が逼迫。{c}が上昇' },
    { cat: 'chem', up: -1, t: '新設プラントの稼働で供給過剰感。{c}が下落' },
    { cat: 'mach', up: 1,  t: '部材不足が深刻化。{c}の価格が上昇' },
    { cat: 'mach', up: -1, t: '在庫調整が長引く。{c}の価格が下落' },
    { cat: 'life', up: 1,  t: '産地の労働争議で出荷が停滞。{c}が上昇' },
    { cat: 'life', up: -1, t: '需要の冷え込みで{c}がだぶつく' }
  ];
  D.CRISIS = [
    '{k}で政変。港湾と銀行送金が一時停止',
    '{k}で通貨危機。現地企業の資金繰り悪化が懸念される',
    '{k}で大規模な港湾ストライキ。貨物が滞留'
  ];

  // 事業投資のひな形  cost: 万円  build: 建設週数  y: 標準の年間利回り  link: 収益が連動する商材
  D.INVT = [
    { id: 'shrimpfarm', n: 'エビ養殖場への出資',       cat: 'food',   link: 'shrimp', ctry: ['SR', 'MH'],       cost: 8000,    build: 12, y: 0.16, rank: 1 },
    { id: 'coffeemill', n: 'コーヒー農園・精製工場',   cat: 'food',   link: 'coffee', ctry: ['BV', 'KR', 'SR'], cost: 15000,   build: 16, y: 0.16, rank: 1 },
    { id: 'warehouse',  n: '物流倉庫の共同運営',       cat: 'life',   link: null,     ctry: ['JP', 'MH', 'ZK'], cost: 30000,   build: 20, y: 0.10, rank: 1 },
    { id: 'foodplant',  n: '食品加工工場の合弁',       cat: 'food',   link: null,     ctry: ['ZK', 'MH', 'ID'], cost: 50000,   build: 24, y: 0.13, rank: 2 },
    { id: 'compound',   n: '樹脂コンパウンド工場',     cat: 'chem',   link: 'resin',  ctry: ['MH', 'ZK', 'ID'], cost: 80000,   build: 24, y: 0.14, rank: 2 },
    { id: 'solarfarm',  n: '太陽光発電所',             cat: 'mach',   link: null,     ctry: ['ID', 'ZM', 'KR', 'SC'], cost: 120000, build: 28, y: 0.11, rank: 2 },
    { id: 'coppermine', n: '銅鉱山の権益取得',         cat: 'metal',  link: 'copper', ctry: ['TG', 'KR', 'BV'], cost: 600000,  build: 40, y: 0.19, rank: 3 },
    { id: 'ironmine',   n: '鉄鉱石鉱山の権益取得',     cat: 'metal',  link: 'iron',   ctry: ['SC', 'BV'],       cost: 900000,  build: 40, y: 0.16, rank: 3 },
    { id: 'lngbase',    n: 'LNG液化基地の権益取得',    cat: 'energy', link: 'lng',    ctry: ['ZM', 'SC', 'CR'], cost: 2500000, build: 48, y: 0.17, rank: 4 }
  ];
  D.INVTM = {};
  D.INVT.forEach(t => { D.INVTM[t.id] = t; });

  D.POL = {
    dbl:    { n: '送金ダブルチェック',     c: 5,  d: '送金前に別の社員が口座と金額を照合する。誤送金がほぼなくなる。' },
    mon:    { n: '与信モニタリング契約',   c: 10, d: '調査会社から取引先の異変を速報で受け取る。倒産の前兆を見逃しにくくなる。' },
    legal:  { n: '契約書リーガルチェック', c: 8,  d: '法務が全契約を確認する。クレーム時に仕入先から取り戻せる額が増える。' },
    ethics: { n: 'コンプライアンス研修',   c: 4,  d: '全員に定期研修を行う。コンプラリスクの下がり方が速くなる。' },
    deleg:  { n: '定型案件の権限委譲',     c: 0,  d: '審査・監督が50以上の部下に限り、問題のない起案の承認、発注、好成績案件のレビューを任せる。事案への対応と、問題のある起案はあなたに上がってくる。' }
  };

  D.MISSIONS = [
    { k: 'prospect', t: '取引先を開拓する',           h: '取引先タブの「開拓する」から。展示会や出張で新しい会社と出会う。' },
    { k: 'inv',      t: '信用調査を依頼する',         h: '取引先を開き、信用調査会社レポートなどを依頼する。' },
    { k: 'limit',    t: '与信限度額を設定する',       h: '調査結果をもとに、いくらまで掛けで売ってよいかを決める。' },
    { k: 'plan',     t: '案件を計画し、稟議を通す',   h: '案件タブの「新しい案件を計画」から。仕入先と販売先を組み合わせる。' },
    { k: 'order',    t: '仕入先に発注する',           h: '承認された案件を開き、仕様書・検品・船を決めて発注する。' },
    { k: 'deliver',  t: '納品まで監督する',           h: '週を進めながら、遅延や品質トラブルに対処する。' },
    { k: 'collect',  t: '代金を回収する',             h: '入金まで終わってはじめて商売になる。' },
    { k: 'review',   t: '案件レビューを行う',         h: '完了した案件を計画と比べ、次に生かす改善を1つ選ぶ。' },
    { k: 'prop',     t: '部下の起案をレビューする',   h: '部下が持ってくる稟議書の穴を見つけて、承認か差戻しを決める。' }
  ];

  root.DATA = D;
})(typeof window !== 'undefined' ? window : globalThis);
