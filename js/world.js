/* 商事の仕事 世界の国・地域データ
   国連加盟193か国に、日本が国として承認する4か国(バチカン・コソボ・クック諸島・ニウエ)と、
   貿易統計で独立して扱われる台湾・香港・マカオ・パレスチナを加えた201の国・地域。
   リスク区分は、OECD輸出信用アレンジメント参加国のカントリーリスク分類(0〜7、2026年7月時点)による。
   高所得のOECD加盟国などは分類の対象外で、ここでは0として扱う。一覧にない国は「区分なし」とし、ゲームでは6相当で扱う。
   輸出品目・経済規模・社名はゲーム用に簡略化したもので、登場する企業はすべて架空。 */
(function (root) {
  'use strict';
  const D = root.DATA;
  D.REGION = { EA: '東アジア', SEA: '東南アジア', SA: '南アジア', CAS: '中央アジア', ME: '中東', EU: '欧州', NAM: '北米', CAM: '中米・カリブ', SAM: '南米', AFN: '北アフリカ', AFW: '西・中部アフリカ', AFE: '東アフリカ', AFS: '南部アフリカ', OC: 'オセアニア' };
  D.REGION_ORDER = ['EA', 'SEA', 'SA', 'CAS', 'ME', 'EU', 'NAM', 'CAM', 'SAM', 'AFN', 'AFW', 'AFE', 'AFS', 'OC'];

  // ID|名前|主な商都|航路の海域|OECD区分(uは区分なし)|経済規模1-6|内陸国|主な輸出品|社名の系統
  const W = {
    EA: `JP|日本|東京|EA|0|5|0|steel cmach autop semi medic resin pharma|jp
CN|中国|上海|EA|2|6|0|apparel semi steel solar resin rare autop fert cmach alum pharma medic|zh
KR|韓国|ソウル|EA|0|5|0|semi steel autop resin cmach medic solar|ko
KP|北朝鮮|平壌|EA|7|2|0||ko
TW|台湾|台北|EA|2|4|0|semi resin steel cmach autop|zh
HK|香港|香港|EA|2|4|0|semi apparel|zh
MO|マカオ|マカオ|EA|2|2|0||zh
MN|モンゴル|ウランバートル|EA|6|2|1|coal copper|tr`,
    SEA: `VN|ベトナム|ホーチミン|SEA|3|4|0|apparel shrimp coffee rubber semi solar|sea
TH|タイ|バンコク|SEA|3|4|0|autop rubber sugar shrimp resin semi solar|sea
MY|マレーシア|クアラルンプール|SEA|2|4|0|semi rubber lng resin crude lumber solar|sea
SG|シンガポール|シンガポール|SEA|0|4|0|semi resin pharma medic|en
ID|インドネシア|ジャカルタ|SEA|3|5|0|coal rubber shrimp coffee lng apparel lumber copper steel|sea
PH|フィリピン|マニラ|SEA|3|4|0|semi copper sugar|sea
MM|ミャンマー|ヤンゴン|SEA|7|3|0|apparel lng lumber shrimp rare|sea
KH|カンボジア|プノンペン|SEA|6|3|0|apparel rubber sugar|sea
LA|ラオス|ビエンチャン|SEA|7|2|1|copper rubber coffee lumber|sea
BN|ブルネイ|バンダルスリブガワン|SEA|2|2|0|crude lng|sea
TL|東ティモール|ディリ|SEA|6|1|0|coffee crude|sea`,
    SA: `IN|インド|ムンバイ|SA|3|5|0|cotton pharma iron sugar apparel steel shrimp resin autop alum solar|in
PK|パキスタン|カラチ|SA|7|4|0|cotton apparel sugar|in
BD|バングラデシュ|ダッカ|SA|6|4|0|apparel shrimp|in
LK|スリランカ|コロンボ|SA|7|3|0|apparel rubber|in
NP|ネパール|カトマンズ|SA|6|3|1|apparel|in
BT|ブータン|ティンプー|SA|6|1|1||in
MV|モルディブ|マレ|SA|7|1|0||in
AF|アフガニスタン|カブール|SA|7|2|1||ir`,
    CAS: `KZ|カザフスタン|アルマトイ|CAS|5|4|1|crude copper wheat coal iron|tr
UZ|ウズベキスタン|タシケント|CAS|5|3|1|cotton copper fert lng|tr
TM|トルクメニスタン|アシガバット|CAS|7|3|1|lng cotton crude|tr
KG|キルギス|ビシュケク|CAS|7|2|1|coal|tr
TJ|タジキスタン|ドゥシャンベ|CAS|7|2|1|alum cotton|tr`,
    ME: `SA|サウジアラビア|リヤド|ME|2|5|0|crude lpg resin fert alum|ar
AE|アラブ首長国連邦|ドバイ|ME|2|4|0|crude lng lpg alum resin|ar
QA|カタール|ドーハ|ME|2|4|0|lng lpg crude fert resin|ar
KW|クウェート|クウェート|ME|2|4|0|crude lpg resin|ar
BH|バーレーン|マナーマ|ME|6|3|0|alum crude|ar
OM|オマーン|マスカット|ME|3|3|0|crude lng fert steel|ar
IR|イラン|テヘラン|ME|7|4|0|crude resin fert lpg steel|ir
IQ|イラク|バグダッド|ME|7|4|0|crude|ar
YE|イエメン|アデン|ME|u7|2|0|crude|ar
JO|ヨルダン|アンマン|ME|5|3|0|fert pharma apparel|ar
IL|イスラエル|テルアビブ|MED|0|4|0|semi pharma medic fert resin|il
LB|レバノン|ベイルート|MED|7|2|0||ar
SY|シリア|ダマスカス|MED|7|2|0|cotton|ar
PS|パレスチナ|ラマッラ|MED|7|2|0||ar
TR|トルコ|イスタンブール|MED|5|5|0|steel apparel autop cmach|tr`,
    EU: `DE|ドイツ|ハンブルク|NEU|0|5|0|cmach medic pharma resin autop semi steel|de
FR|フランス|パリ|NEU MED|0|5|0|pharma wheat medic autop resin sugar|fr
GB|イギリス|ロンドン|NEU|0|5|0|pharma medic crude autop cmach|en
IT|イタリア|ミラノ|MED|0|5|0|cmach pharma apparel medic steel autop|it
ES|スペイン|バルセロナ|MED NEU|0|5|0|autop pharma apparel|es
NL|オランダ|ロッテルダム|NEU|0|5|0|resin medic semi pharma fert|de
BE|ベルギー|アントワープ|NEU|0|4|0|pharma resin steel fert|fr
CH|スイス|チューリヒ|NEU|0|5|1|pharma medic cmach|de
AT|オーストリア|ウィーン|NEU|0|4|1|steel cmach lumber autop pharma|de
SE|スウェーデン|ストックホルム|NEU|0|4|0|lumber steel cmach iron autop pharma|nord
NO|ノルウェー|オスロ|NEU|0|4|0|crude lng alum fert lpg|nord
DK|デンマーク|コペンハーゲン|NEU|0|4|0|pharma medic cmach|nord
FI|フィンランド|ヘルシンキ|NEU|0|4|0|lumber steel cmach|nord
IS|アイスランド|レイキャビク|NEU|0|3|0|alum|nord
IE|アイルランド|ダブリン|NEU|0|4|0|pharma medic semi beef|en
PT|ポルトガル|リスボン|NEU MED|0|4|0|apparel lumber autop|pt
GR|ギリシャ|アテネ|MED|0|4|0|alum pharma cotton|med
PL|ポーランド|ワルシャワ|NEU|0|4|0|autop steel copper beef wheat lumber|slav
CZ|チェコ|プラハ|NEU|0|4|1|autop cmach steel semi|slav
SK|スロバキア|ブラチスラバ|NEU|0|3|1|autop steel|slav
HU|ハンガリー|ブダペスト|NEU|0|4|1|autop pharma semi wheat|slav
RO|ルーマニア|ブカレスト|MED|3|4|0|autop wheat steel lumber|slav
BG|ブルガリア|ソフィア|MED|2|3|0|wheat copper apparel|slav
HR|クロアチア|ザグレブ|MED|0|3|0|pharma lumber|slav
SI|スロベニア|リュブリャナ|MED|0|3|0|pharma autop|slav
RS|セルビア|ベオグラード|MED|4|3|1|wheat copper steel autop|slav
BA|ボスニア・ヘルツェゴビナ|サラエボ|MED|6|2|0|alum lumber steel|slav
ME|モンテネグロ|ポドゴリツァ|MED|6|1|0|alum|slav
MK|北マケドニア|スコピエ|MED|5|2|1|steel apparel|slav
AL|アルバニア|ティラナ|MED|4|2|0|apparel|med
XK|コソボ|プリシュティナ|MED|6|1|1||med
EE|エストニア|タリン|NEU|0|3|0|lumber|nord
LV|ラトビア|リガ|NEU|0|3|0|lumber wheat|nord
LT|リトアニア|ビリニュス|NEU|0|3|0|fert wheat lumber resin|nord
LU|ルクセンブルク|ルクセンブルク|NEU|0|3|1|steel|fr
MT|マルタ|バレッタ|MED|0|2|0|semi pharma|med
CY|キプロス|ニコシア|MED|0|2|0|pharma|med
UA|ウクライナ|キーウ|MED|7|4|0|wheat iron steel|slav
MD|モルドバ|キシナウ|MED|6|2|1|wheat|slav
BY|ベラルーシ|ミンスク|NEU|7|3|1|fert lumber|slav
RU|ロシア|モスクワ|NEU MED EA|7|5|0|lng coal wheat fert alum copper steel iron|slav
GE|ジョージア|トビリシ|MED|5|2|0|copper|cau
AM|アルメニア|エレバン|MED|5|2|1|copper|cau
AZ|アゼルバイジャン|バクー|MED|4|3|1|crude lng cotton|tr
AD|アンドラ|アンドララベリャ|NEU|0|1|1||es
MC|モナコ|モナコ|MED|0|1|0||fr
SM|サンマリノ|サンマリノ|MED|0|1|1||it
VA|バチカン|バチカン|MED|0|1|1||it
LI|リヒテンシュタイン|ファドゥーツ|NEU|0|1|1||de`,
    NAM: `US|アメリカ|ヒューストン|NAW NAE|0|6|0|wheat soy beef lng semi cotton lumber coal crude medic pharma resin cmach lpg|en
CA|カナダ|バンクーバー|NAW NAE|0|5|0|wheat lumber crude alum copper fert coal iron beef|en
MX|メキシコ|メキシコシティ|NAW NAE|3|5|0|autop semi crude beef sugar medic copper steel|es`,
    CAM: `GT|グアテマラ|グアテマラシティ|CAR|4|3|0|coffee sugar apparel|es
BZ|ベリーズ|ベルモパン|CAR|7|1|0|sugar shrimp|en
SV|エルサルバドル|サンサルバドル|CAR|6|3|0|apparel coffee sugar|es
HN|ホンジュラス|テグシガルパ|CAR|5|3|0|coffee apparel shrimp|es
NI|ニカラグア|マナグア|CAR|7|2|0|coffee beef apparel sugar|es
CR|コスタリカ|サンホセ|CAR|3|3|0|medic coffee|es
PA|パナマ|パナマシティ|CAR|4|3|0|shrimp|es
CU|キューバ|ハバナ|CAR|7|3|0|sugar pharma|es
JM|ジャマイカ|キングストン|CAR|5|2|0|alum|en
HT|ハイチ|ポルトープランス|CAR|7|2|0|apparel|fr
DO|ドミニカ共和国|サントドミンゴ|CAR|4|3|0|medic sugar apparel|es
BS|バハマ|ナッソー|CAR|4|2|0||en
BB|バルバドス|ブリッジタウン|CAR|u|1|0|sugar|en
TT|トリニダード・トバゴ|ポートオブスペイン|CAR|3|2|0|lng fert resin steel|en
GD|グレナダ|セントジョージズ|CAR|7|1|0||en
LC|セントルシア|カストリーズ|CAR|u|1|0||en
VC|セントビンセント・グレナディーン|キングスタウン|CAR|5|1|0||en
AG|アンティグア・バーブーダ|セントジョンズ|CAR|7|1|0||en
DM|ドミニカ国|ロゾー|CAR|5|1|0||en
KN|セントクリストファー・ネービス|バセテール|CAR|7|1|0||en`,
    SAM: `BR|ブラジル|サンパウロ|SAE|4|5|0|soy coffee iron sugar beef crude cotton lumber steel alum|pt
AR|アルゼンチン|ブエノスアイレス|SAE|7|4|0|soy wheat beef crude shrimp|es
UY|ウルグアイ|モンテビデオ|SAE|3|3|0|beef soy lumber wheat|es
PY|パラグアイ|アスンシオン|SAE|4|3|1|soy beef|es
CL|チリ|サンティアゴ|SAW|0|4|0|copper lumber rare fert|es
PE|ペルー|リマ|SAW|3|4|0|copper coffee lng iron|es
EC|エクアドル|グアヤキル|SAW|6|3|0|shrimp crude coffee|es
BO|ボリビア|サンタクルス|SAW|6|3|1|lng soy|es
CO|コロンビア|ボゴタ|CAR SAW|4|4|0|coal crude coffee sugar|es
VE|ベネズエラ|カラカス|CAR|7|3|0|crude|es
GY|ガイアナ|ジョージタウン|CAR|4|2|0|crude sugar alum lumber|en
SR|スリナム|パラマリボ|CAR|7|2|0|lumber crude|en`,
    AFN: `EG|エジプト|カイロ|MED|6|4|0|lng fert cotton apparel crude|ar
LY|リビア|トリポリ|MED|7|3|0|crude|ar
TN|チュニジア|チュニス|MED|7|3|0|fert apparel autop|ar
DZ|アルジェリア|アルジェ|MED|5|4|0|lng crude lpg fert|ar
MA|モロッコ|カサブランカ|MED WAF|3|4|0|fert autop apparel|ar
SD|スーダン|ポートスーダン|EAF|7|3|0|cotton|ar`,
    AFW: `MR|モーリタニア|ヌアクショット|WAF|6|2|0|iron copper|ar
SN|セネガル|ダカール|WAF|7|3|0|fert crude|af
GM|ガンビア|バンジュール|WAF|7|1|0||af
GW|ギニアビサウ|ビサウ|WAF|7|1|0||af
GN|ギニア|コナクリ|WAF|6|2|0|alum iron|af
SL|シエラレオネ|フリータウン|WAF|7|2|0|iron|af
LR|リベリア|モンロビア|WAF|7|2|0|iron rubber|af
CI|コートジボワール|アビジャン|WAF|5|3|0|rubber coffee crude cotton|af
GH|ガーナ|アクラ|WAF|7|3|0|crude lumber|af
TG|トーゴ|ロメ|WAF|6|2|0|fert cotton|af
BJ|ベナン|コトヌー|WAF|6|2|0|cotton|af
NG|ナイジェリア|ラゴス|WAF|6|4|0|crude lng fert|af
CM|カメルーン|ドゥアラ|WAF|7|3|0|crude lumber coffee cotton alum rubber|af
GA|ガボン|リーブルビル|WAF|6|2|0|crude lumber|af
GQ|赤道ギニア|マラボ|WAF|7|2|0|crude lng|af
CG|コンゴ共和国|ポワントノワール|WAF|7|2|0|crude lumber copper|af
CD|コンゴ民主共和国|キンシャサ|WAF|7|3|0|copper rare coffee|af
AO|アンゴラ|ルアンダ|WAF|6|3|0|crude lng|pt
ST|サントメ・プリンシペ|サントメ|WAF|7|1|0||pt
CV|カーボベルデ|プライア|WAF|5|1|0||pt
ML|マリ|バマコ|WAF|7|2|1|cotton|af
BF|ブルキナファソ|ワガドゥグー|WAF|7|2|1|cotton|af
NE|ニジェール|ニアメ|WAF|7|2|1|crude|af
TD|チャド|ンジャメナ|WAF|7|2|1|crude cotton|af
CF|中央アフリカ|バンギ|WAF|7|1|1|lumber cotton|af`,
    AFE: `ET|エチオピア|アディスアベバ|EAF|7|3|1|coffee apparel|af
KE|ケニア|ナイロビ|EAF|7|3|0|coffee apparel|af
TZ|タンザニア|ダルエスサラーム|EAF|6|3|0|coffee cotton|af
UG|ウガンダ|カンパラ|EAF|6|3|1|coffee|af
RW|ルワンダ|キガリ|EAF|6|2|1|coffee rare|af
BI|ブルンジ|ブジュンブラ|EAF|7|1|1|coffee|af
DJ|ジブチ|ジブチ|EAF|7|1|0||af
ER|エリトリア|アスマラ|EAF|7|1|0|copper|af
SO|ソマリア|モガディシュ|EAF|7|2|0||af
SS|南スーダン|ジュバ|EAF|7|1|1|crude|af
SC|セーシェル|ビクトリア|EAF|6|1|0||af
KM|コモロ|モロニ|EAF|u|1|0||af
MG|マダガスカル|アンタナナリボ|EAF|7|2|0|apparel rare|af
MU|モーリシャス|ポートルイス|EAF|3|2|0|sugar apparel|en`,
    AFS: `ZA|南アフリカ|ヨハネスブルグ|SAF|4|4|0|coal iron autop steel rare sugar|en
NA|ナミビア|ウィントフック|SAF|5|2|0|copper beef|af
BW|ボツワナ|ハボローネ|SAF|3|2|1|copper beef|af
ZW|ジンバブエ|ハラレ|SAF|7|2|1|rare cotton sugar|af
ZM|ザンビア|ルサカ|SAF|7|2|1|copper sugar cotton|af
MW|マラウイ|リロングウェ|SAF|7|2|1|sugar cotton|af
MZ|モザンビーク|マプト|SAF|7|2|0|alum coal lng sugar shrimp|pt
LS|レソト|マセル|SAF|6|1|1|apparel|af
SZ|エスワティニ|ムババーネ|SAF|6|1|1|sugar|af`,
    OC: `AU|オーストラリア|シドニー|OC|0|5|0|iron coal lng beef wheat alum copper rare sugar cotton|en
NZ|ニュージーランド|オークランド|OC|0|4|0|beef lumber alum|en
PG|パプアニューギニア|ポートモレスビー|OC|6|2|0|lng copper lumber coffee|oc
FJ|フィジー|スバ|OC|5|1|0|sugar|oc
SB|ソロモン諸島|ホニアラ|OC|7|1|0|lumber|oc
VU|バヌアツ|ポートビラ|OC|u|1|0||oc
WS|サモア|アピア|OC|4|1|0||oc
TO|トンガ|ヌクアロファ|OC|u|1|0||oc
KI|キリバス|タラワ|OC|u|1|0||oc
TV|ツバル|フナフティ|OC|u|1|0||oc
NR|ナウル|ヤレン|OC|u|1|0||oc
FM|ミクロネシア連邦|パリキール|OC|u|1|0||oc
MH|マーシャル諸島|マジュロ|OC|4|1|0||oc
PW|パラオ|マルキョク|OC|4|1|0||oc
CK|クック諸島|アバルア|OC|7|1|0||oc
NU|ニウエ|アロフィ|OC|u|1|0||oc`
  };

  // 日本の法令による輸出入の制限(ゲーム用の簡略化)
  D.RX = {
    KP: { all: true, note: '外為法にもとづき、日本との輸出入も第三国との仲介貿易も全面的に禁止されている。取引はできない。' },
    RU: { exp: ['cmach', 'autop', 'semi', 'solar'], imp: ['lumber'], note: '外為法にもとづく広範な輸出入禁止措置の対象。機械・自動車部品・電子部品などは売れず、木材や上限価格を超える原油は買えない。制裁対象の企業も多い。' },
    BY: { exp: ['cmach', 'autop', 'semi', 'solar'], imp: [], note: '外為法にもとづく輸出禁止措置の対象。機械・自動車部品・電子部品などは売れない。制裁対象の企業も多い。' }
  };
  D.SX = { RU: 1, BY: 1, IR: 1 }; // 制裁対象の企業に当たりやすい国
  // 日本とのEPA・貿易協定がある国・地域(特恵関税を使える)
  D.EPA = {};
  'SG MX MY CL TH ID BN PH CH VN IN PE AU MN KH LA MM CA NZ CN KR GB US AT BE BG HR CY CZ DK EE FI FR DE GR HU IE IT LV LT LU MT NL PL PT RO SK SI ES SE'.split(' ').forEach(k => { D.EPA[k] = 1; });
  D.DUAL = ['semi', 'cmach', 'rare', 'autop'];            // 軍事転用のおそれがある品目
  D.ESG_L = ['apparel', 'cotton', 'shrimp', 'coffee', 'sugar', 'rubber', 'solar', 'rare', 'copper']; // 強制労働・児童労働が問題になりやすい品目
  D.ESG_I = ['lumber', 'shrimp', 'copper', 'rare'];       // 違法伐採・違法漁業・紛争鉱物が問題になりやすい品目

  const ALL = D.COMMS.map(c => c.id);
  const T_DEV = 'coffee shrimp beef apparel lng crude copper rare alum rubber soy wheat solar semi lumber cotton sugar iron coal lpg autop medic'.split(' ');
  const T_EMG = 'steel cmach resin fert wheat soy crude lng coal copper alum semi medic autop pharma rubber cotton iron solar lpg sugar'.split(' ');
  const T_LOW = 'cmach medic wheat fert steel pharma solar autop apparel sugar resin lpg'.split(' ');

  D.COUNTRIES = []; D.CTRY = {};
  D.REGION_ORDER.forEach(rg => {
    W[rg].split('\n').forEach(line => {
      const a = line.split('|'); if (a.length < 9) return;
      const un = a[4].charAt(0) === 'u', cat = un ? (a[4].length > 1 ? +a[4].slice(1) : 6) : +a[4];
      const k = {
        id: a[0], n: a[1], city: a[2], zones: a[3].split(' '), cat, un, size: +a[5], ll: a[6] === '1', region: rg, lang: a[8],
        sells: a[7] ? a[7].split(' ') : [],
        risk: cat <= 1 ? 1 : cat === 2 ? 2 : cat <= 4 ? 3 : cat <= 6 ? 4 : 5
      };
      const rx = D.RX[k.id];
      if (k.id === 'JP') k.buys = ALL.slice();
      else if (rx && rx.all) { k.sells = []; k.buys = []; }
      else {
        const t = k.cat <= 1 ? T_DEV : (k.cat <= 4 && k.size >= 4 ? T_EMG : T_LOW);
        k.buys = t.filter(c => !k.sells.includes(c) && !(rx && rx.exp && rx.exp.includes(c)));
        if (rx && rx.imp) k.sells = k.sells.filter(c => !rx.imp.includes(c));
      }
      D.COUNTRIES.push(k); D.CTRY[k.id] = k;
    });
  });

  // 航路: 海域どうしの所要週数。最短経路で求める
  const Z = ['EA', 'SEA', 'SA', 'CAS', 'ME', 'EAF', 'SAF', 'WAF', 'MED', 'NEU', 'NAW', 'NAE', 'CAR', 'SAW', 'SAE', 'OC'];
  const EDGES = 'EA-SEA-1 SEA-SA-1 SA-ME-1 ME-EAF-1 SA-EAF-1 ME-MED-2 MED-NEU-1 EAF-SAF-1 SAF-WAF-2 WAF-NEU-2 WAF-MED-2 EA-NAW-2 NAW-NAE-2 NAW-CAR-1 NAE-CAR-1 NAE-NEU-2 NAE-MED-2 CAR-SAW-1 CAR-SAE-2 NAW-SAW-2 SAE-SAF-2 SAE-WAF-2 SAE-NEU-3 SAW-SAE-2 SAW-OC-3 OC-SEA-1 OC-EA-2 NAE-SAE-2 CAS-EA-2 CAS-MED-2 CAS-SA-2 CAS-NEU-2';
  const dist = {};
  Z.forEach(a => { dist[a] = {}; Z.forEach(b => { dist[a][b] = a === b ? 0 : 99; }); });
  EDGES.split(' ').forEach(e => { const p = e.split('-'); dist[p[0]][p[1]] = dist[p[1]][p[0]] = +p[2]; });
  Z.forEach(m => Z.forEach(a => Z.forEach(b => { if (dist[a][m] + dist[m][b] < dist[a][b]) dist[a][b] = dist[a][m] + dist[m][b]; })));
  D.ZDIST = dist;

  // 国・地域ごとの社名の語(架空)
  D.NPOOL = {
    en: ['ノーススター', 'ハートランド', 'サミット', 'フロンティア', 'レッドウッド', 'プレーリー', 'リバティ', 'ブルーリッジ', 'シルバーレイク', 'グレートベイ', 'オークフィールド', 'ストーンブリッジ'],
    es: ['ソル', 'コンドル', 'エスメラルダ', 'ミラドール', 'サンタクララ', 'リオブランコ', 'ラ・パロマ', 'エル・ロブレ', 'アンディーナ', 'オリエンテ'],
    pt: ['セラード', 'ミナス', 'エストレーラ', 'テラ・ロッサ', 'アトランチカ', 'ノヴァ・エラ', 'サン・ジョルジェ', 'ボア・ヴィスタ'],
    fr: ['ボーモン', 'ルミエール', 'サン・クレール', 'ヴァロワ', 'ベルフォール', 'オリゾン', 'モンブラン', 'アルモール'],
    de: ['ヴァイス', 'クローネ', 'ベルクマン', 'ヘルツ', 'シュタール', 'アドラー', 'リンデン', 'フォルクナー', 'ノルトハイム'],
    it: ['ベルモンテ', 'サン・マルコ', 'アドリアーナ', 'トスカーナ', 'ヴェローナ', 'ステラ'],
    med: ['オリンポス', 'エーゲ', 'イオニア', 'アドリア', 'バルカン', 'ヘリオス'],
    nord: ['ノルド', 'フィヨルド', 'ボレアル', 'ユール', 'スヴェア', 'ポラリス'],
    slav: ['ヴォルガ', 'ドニエプル', 'カルパチア', 'ヴィスワ', 'スラヴィア', 'ゾロト', 'ノヴァ', 'バルト'],
    cau: ['カフカス', 'コルヒダ', 'アララト', 'リオニ'],
    tr: ['アナドル', 'アルタン', 'ステップ', 'トゥラン', 'オルダ', 'カラタウ', 'ボスポラス', 'テムル'],
    ar: ['アル・ナハル', 'ジャバル', 'ヌール', 'ファリス', 'サハラ', 'ハリージュ', 'アル・ワーディ', 'バドル', 'アル・ファジュル'],
    ir: ['パールス', 'アルボルズ', 'ザグロス', 'キャビール'],
    il: ['ガリル', 'ネゲブ', 'カルメル', 'シャロン'],
    'in': ['スーリヤ', 'ヴィクラム', 'アショカ', 'マユール', 'デーヴァ', 'ガンガー', 'ヒマラヤ', 'デカン', 'マラバール'],
    sea: ['メコン', 'チャオプラヤ', 'スンダ', 'マラッカ', 'ルソン', 'バトゥ', 'タナ', 'ラワン', 'インドシナ'],
    ko: ['ハンビット', 'セロム', 'ダウォン', 'ミレ', 'ウリム', 'チョンア', 'ハンガン', 'テベク'],
    zh: ['龍江', '華明', '天河', '東嶺', '金陽', '白蓮', '海州', '長楽', '錦城', '瑞豊'],
    af: ['ウフル', 'キボコ', 'サバナ', 'バオバブ', 'ンゴマ', 'ザンベジ', 'サヘル', 'キリマ', 'アカシア', 'タンガ'],
    oc: ['コーラル', 'パシフィカ', 'ラグーン', 'サザンクロス', 'モアナ']
  };
})(typeof window !== 'undefined' ? window : globalThis);
