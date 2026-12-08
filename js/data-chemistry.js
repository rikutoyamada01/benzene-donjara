// =========================================================================
// 1. PARAMETERS & CHEMICAL DATA (Externalized & Tunable — Sakurai #11)
// =========================================================================
const GROUPS = {
  H:    { id: 'H',    html: 'H',              name: 'すいそ',         basePt: 0,  weight: 0,  bg: '#f8fafc', fg: '#64748b' },
  CH3:  { id: 'CH3',  html: 'CH<sub>3</sub>', name: 'メチル',         basePt: 10, weight: 15, bg: '#bbf7d0', fg: '#14532d' },
  OH:   { id: 'OH',   html: 'OH',             name: 'ヒドロキシ',     basePt: 15, weight: 15, bg: '#bae6fd', fg: '#0c4a6e' },
  Cl:   { id: 'Cl',   html: 'Cl',             name: 'クロロ',         basePt: 15, weight: 11, bg: '#d9f99d', fg: '#365314' },
  COOH: { id: 'COOH', html: 'COOH',           name: 'カルボキシ',     basePt: 20, weight: 12, bg: '#fed7aa', fg: '#7c2d12' },
  NH2:  { id: 'NH2',  html: 'NH<sub>2</sub>', name: 'アミノ',         basePt: 25, weight: 11, bg: '#bfdbfe', fg: '#1e3a8a' },
  Br:   { id: 'Br',   html: 'Br',             name: 'ブロモ',         basePt: 25, weight: 12, bg: '#fecdd3', fg: '#881337' },
  NO2:  { id: 'NO2',  html: 'NO<sub>2</sub>', name: 'ニトロ',         basePt: 30, weight: 16, bg: '#fde047', fg: '#713f12' },
  SO3H: { id: 'SO3H', html: 'SO<sub>3</sub>H',name: 'スルホ',         basePt: 35, weight: 8,  bg: '#fdba74', fg: '#431407' },
};

const DRAWABLE_KEYS = ['CH3', 'OH', 'COOH', 'Cl', 'NH2', 'NO2', 'Br', 'SO3H'];

function canonicalKey(ring6) {
  let best = null;
  const rev = [...ring6].reverse();
  for (let s = 0; s < 6; s++) {
    const a = ring6.slice(s).concat(ring6.slice(0, s)).join('|');
    const b = rev.slice(s).concat(rev.slice(0, s)).join('|');
    if (best === null || a < best) best = a;
    if (b < best) best = b;
  }
  return best;
}

function pat(map) {
  const a = ['H', 'H', 'H', 'H', 'H', 'H'];
  for (const [k, v] of Object.entries(map)) a[Number(k) - 1] = v;
  return a;
}

const COMPOUNDS = [
  // 4置換・SS / S
  { name: 'ピクリン酸', iupac: '2,4,6-トリニトロフェノール', pattern: pat({1:'OH',2:'NO2',4:'NO2',6:'NO2'}), score: 3500, rank: 'SS', cat: '4置換・伝説の大役', trivia: '鮮やかな黄色の結晶で強い酸性を示します。爆薬や染料として高校化学で必ず登場する超有名物質！' },
  { name: 'TNT', iupac: '2,4,6-トリニトロトルエン', pattern: pat({1:'CH3',2:'NO2',4:'NO2',6:'NO2'}), score: 3100, rank: 'SS', cat: '4置換・伝説の大役', trivia: 'TNT火薬の正体！トルエンにニトロ基を3つ導入して作られ、衝撃に比較的安定なため広く使われました。' },
  { name: '2,4,6-トリブロモアニリン', iupac: '2,4,6-トリブロモアニリン', pattern: pat({1:'NH2',2:'Br',4:'Br',6:'Br'}), score: 2700, rank: 'S', cat: '4置換・大役', trivia: 'アニリンに臭素水を加えると瞬時にできる白色沈殿。アミノ基の強いオルト・パラ配向性が働きます。' },
  { name: '2,4,6-トリブロモフェノール', iupac: '2,4,6-トリブロモフェノール', pattern: pat({1:'OH',2:'Br',4:'Br',6:'Br'}), score: 2600, rank: 'S', cat: '4置換・大役', trivia: 'フェノールの検出反応でおなじみの白色沈殿！臭素水を入れるだけで一気に3つの臭素が2,4,6位に入ります。' },
  // 3置換・S
  { name: '1,3,5-トリニトロベンゼン', iupac: '1,3,5-トリニトロベンゼン', pattern: pat({1:'NO2',3:'NO2',5:'NO2'}), score: 1850, rank: 'S', cat: '3置換・高難度役', trivia: 'メタ配向性で1,3,5位に並びます。実は現実の合成ではTNTより作るのがずっと難しい高難度化合物！' },
  { name: 'ピロガロール', iupac: 'ベンゼン-1,2,3-トリオール', pattern: pat({1:'OH',2:'OH',3:'OH'}), score: 1700, rank: 'S', cat: '3置換・レア役', trivia: 'アルカリ水溶液中で酸素をぐんぐん吸収するため、気体分析の酸素吸収剤や写真の現像液に使われます。' },
  { name: 'メシチレン', iupac: '1,3,5-トリメチルベンゼン', pattern: pat({1:'CH3',3:'CH3',5:'CH3'}), score: 1600, rank: 'S', cat: '3置換・対称役', trivia: '美しい3回対称性をもつ芳香族炭化水素。アセトン3分子の脱水縮合で作ることができます。' },
  // 2置換・A
  { name: 'スルファニル酸', iupac: '4-アミノベンゼンスルホン酸', pattern: pat({1:'NH2',4:'SO3H'}), score: 1300, rank: 'A', cat: '2置換・有名役', trivia: 'アミノ基とスルホ基を併せ持つ「両性イオン」の代表格。抗菌薬（サルファ剤）の出発物質です。' },
  { name: 'サリチル酸', iupac: '2-ヒドロキシ安息香酸', pattern: pat({1:'COOH',2:'OH'}), score: 1200, rank: 'A', cat: '2置換・超有名役', trivia: '解熱鎮痛薬「アスピリン」や湿布薬の原料！ヤナギの樹皮から発見されたことでも有名です。' },
  { name: 'p-アミノ安息香酸', iupac: '4-アミノ安息香酸 (PABA)', pattern: pat({1:'COOH',4:'NH2'}), score: 1100, rank: 'A', cat: '2置換・有名役', trivia: 'ビタミンB群の葉酸の構成成分。紫外線を吸収する性質から日焼け止めにも使われました。' },
  { name: 'テレフタル酸', iupac: 'ベンゼン-1,4-ジカルボン酸', pattern: pat({1:'COOH',4:'COOH'}), score: 1050, rank: 'A', cat: '2置換・超有名役', trivia: 'ペットボトル（PET＝ポリエチレンテレフタレート）の原料！p-キシレンを酸化して大量生産されます。' },
  { name: 'フタル酸', iupac: 'ベンゼン-1,2-ジカルボン酸', pattern: pat({1:'COOH',2:'COOH'}), score: 980, rank: 'A', cat: '2置換・有名役', trivia: '隣り合うCOOH基（オルト位）を加熱すると簡単に水が抜けて「無水フタル酸」になります。' },
  { name: 'イソフタル酸', iupac: 'ベンゼン-1,3-ジカルボン酸', pattern: pat({1:'COOH',3:'COOH'}), score: 950, rank: 'A', cat: '2置換・有名役', trivia: 'フタル酸のメタ異性体。耐熱性樹脂や丈夫な繊維の原料として工業的に大活躍します。' },
  { name: 'ヒドロキノン', iupac: 'ベンゼン-1,4-ジオール', pattern: pat({1:'OH',4:'OH'}), score: 950, rank: 'A', cat: '2置換・有名役', trivia: '強い還元作用をもち、写真の現像液や美容の美白クリームにも使われる身近な化合物です。' },
  { name: 'p-ニトロフェノール', iupac: '4-ニトロフェノール', pattern: pat({1:'OH',4:'NO2'}), score: 920, rank: 'A', cat: '2置換・有名役', trivia: 'pH指示薬としても使われ、塩基性になると鮮やかな黄色に変わります。' },
  { name: 'o-ニトロフェノール', iupac: '2-ニトロフェノール', pattern: pat({1:'OH',2:'NO2'}), score: 900, rank: 'A', cat: '2置換・有名役', trivia: '分子内で水素結合をつくるため融点が低く、水蒸気蒸留で簡単に分離できます。' },
  { name: 'カテコール', iupac: 'ベンゼン-1,2-ジオール', pattern: pat({1:'OH',2:'OH'}), score: 900, rank: 'A', cat: '2置換・有名役', trivia: 'リンゴが茶色くなる反応など、植物のポリフェノール構造の基本ユニットです。' },
  { name: 'レゾルシノール', iupac: 'ベンゼン-1,3-ジオール', pattern: pat({1:'OH',3:'OH'}), score: 900, rank: 'A', cat: '2置換・有名役', trivia: 'タイヤのゴム接着剤やニキビ治療薬にも利用されるメタ置換ジヒドロキシベンゼンです。' },
  { name: 'p-ジクロロベンゼン', iupac: '1,4-ジクロロベンゼン', pattern: pat({1:'Cl',4:'Cl'}), score: 880, rank: 'A', cat: '2置換・身近な役', trivia: 'タンスの防虫剤やトイレの芳香剤の主成分！固体から直接気体になる「昇華性」で有名です。' },
  { name: 'p-トルイジン', iupac: '4-メチルアニリン', pattern: pat({1:'NH2',4:'CH3'}), score: 820, rank: 'A', cat: '2置換・定番役', trivia: 'アニリンにメチル基がついた芳香族アミン。アゾ染料などの合成原料になります。' },
  { name: 'p-クレゾール', iupac: '4-メチルフェノール', pattern: pat({1:'OH',4:'CH3'}), score: 800, rank: 'A', cat: '2置換・定番役', trivia: 'クレゾール石けん液（消毒剤）の成分。独特の病院っぽいにおいがするフェノール類です。' },
  { name: 'o-クレゾール', iupac: '2-メチルフェノール', pattern: pat({1:'OH',2:'CH3'}), score: 780, rank: 'A', cat: '2置換・定番役', trivia: 'クレゾールのオルト異性体。消毒液や合成樹脂の中間体として使われます。' },
  { name: 'm-クレゾール', iupac: '3-メチルフェノール', pattern: pat({1:'OH',3:'CH3'}), score: 780, rank: 'A', cat: '2置換・定番役', trivia: 'クレゾールのメタ異性体。ビタミンE合成の原料にも使われます。' },
  { name: 'p-キシレン', iupac: '1,4-ジメチルベンゼン', pattern: pat({1:'CH3',4:'CH3'}), score: 760, rank: 'A', cat: '2置換・定番役', trivia: 'ペットボトルの原料「テレフタル酸」の前駆体！工業的価値がとても高い異性体です。' },
  { name: 'o-キシレン', iupac: '1,2-ジメチルベンゼン', pattern: pat({1:'CH3',2:'CH3'}), score: 720, rank: 'A', cat: '2置換・定番役', trivia: '酸化すると無水フタル酸になるオルト異性体。有機溶媒として広く使われます。' },
  { name: 'm-キシレン', iupac: '1,3-ジメチルベンゼン', pattern: pat({1:'CH3',3:'CH3'}), score: 720, rank: 'A', cat: '2置換・定番役', trivia: '酸化するとイソフタル酸になるメタ異性体。塗料の溶剤などに使われます。' },
  // 1置換・B (300pt以上 > 役なし最大210pt)
  { name: 'ベンゼンスルホン酸', iupac: 'ベンゼンスルホン酸', pattern: pat({1:'SO3H'}), score: 450, rank: 'B', cat: '1置換・基本役', trivia: '濃硫酸を加えて加熱（スルホン化）して生成。アルカリ融解でフェノールに変身します。' },
  { name: 'ニトロベンゼン', iupac: 'ニトロベンゼン', pattern: pat({1:'NO2'}), score: 420, rank: 'B', cat: '1置換・基本役', trivia: '混酸でニトロ化して作る淡黄色の油状液体。アーモンド（杏仁）に似た甘い香りがあります。' },
  { name: 'アニリン', iupac: 'アミノベンゼン', pattern: pat({1:'NH2'}), score: 400, rank: 'B', cat: '1置換・基本役', trivia: 'ニトロベンゼンを還元して作る弱塩基性液体。さらし粉水溶液で赤紫色に呈色します！' },
  { name: '安息香酸', iupac: '安息香酸', pattern: pat({1:'COOH'}), score: 380, rank: 'B', cat: '1置換・基本役', trivia: 'トルエンを酸化して得る白色結晶。ナトリウム塩は清涼飲料水などの保存料として身近です。' },
  { name: 'ブロモベンゼン', iupac: 'ブロモベンゼン', pattern: pat({1:'Br'}), score: 360, rank: 'B', cat: '1置換・基本役', trivia: '鉄粉を触媒にしてベンゼンと臭素を反応させて作る、有機合成の便利な出発原料です。' },
  { name: 'フェノール', iupac: 'ヒドロキシベンゼン', pattern: pat({1:'OH'}), score: 350, rank: 'B', cat: '1置換・基本役', trivia: '塩化鉄(III)水溶液で青紫色に呈色！プラスチックや医薬品の母体となる超重要物質です。' },
  { name: 'クロロベンゼン', iupac: 'クロロベンゼン', pattern: pat({1:'Cl'}), score: 320, rank: 'B', cat: '1置換・基本役', trivia: 'ベンゼンと塩素の置換反応で作られる無色液体。高温高圧のNaOHでフェノールになります。' },
  { name: 'トルエン', iupac: 'メチルベンゼン', pattern: pat({1:'CH3'}), score: 300, rank: 'B', cat: '1置換・基本役', trivia: '最も基本的な芳香族炭化水素のひとつ。安息香酸やTNTの出発原料になります。' },
];

const COMPOUND_MAP = new Map();
COMPOUNDS.forEach(c => {
  c.canonical = canonicalKey(c.pattern);
  COMPOUND_MAP.set(c.canonical, c);
});

function lookupCompound(ring6) {
  return COMPOUND_MAP.get(canonicalKey(ring6)) || null;
}

function calcFallbackScore(ring6) {
  let sum = 0;
  const parts = [];
  ring6.forEach(g => {
    if (g !== 'H') {
      sum += GROUPS[g].basePt;
      parts.push(`${g}(+${GROUPS[g].basePt})`);
    }
  });
  return { sum, parts };
}

function findReaches(ring6, curComp) {
  const curScore = curComp ? curComp.score : 0;
  const found = new Map();
  for (let i = 0; i < 6; i++) {
    const orig = ring6[i];
    for (const g of ['H', ...DRAWABLE_KEYS]) {
      if (g === orig) continue;
      const next = [...ring6];
      next[i] = g;
      const comp = lookupCompound(next);
      if (comp && comp.score > curScore && !found.has(comp.canonical)) {
        found.set(comp.canonical, { compound: comp, posIndex: i, needGroup: g });
      }
    }
  }
  return Array.from(found.values()).sort((a, b) => b.compound.score - a.compound.score);
}
