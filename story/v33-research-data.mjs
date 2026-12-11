/* ==========================================================================
   VER.3.3 — "これから生まれる夢" CANONICAL DEFINITIONS
   - 6 Post-Game Story Arcs (pg_arc1 .. pg_arc6)
   - 6 Advanced Symbiosis Research Fields × 3 Tiers = 18 Tasks (L01 .. C03)
   - 12 Magic Phenomena Encyclopedia Metadata mapped 1:1 to real PHENOMENON_DEFS
   - 15 Commemorative Research Achievements & Titles (zero gameplay buffs)
   ========================================================================== */

import {PHENOMENON_DEFS} from '../sim/magic-phenomena.mjs';
import {areas} from '../data.mjs';

export const V33_POSTGAME_FINAL_EVENT_ID = 'pg_06_02_dreams_yet_to_be_born';
export const V33_POSTGAME_INTRO_EVENT_ID = 'pg_01_01_new_morning';
export const V33_POSTGAME_ARC1_END_EVENT_ID = 'pg_01_03_small_question';

export const POSTGAME_CHAPTERS = Object.freeze([
  {
    id: 'pg_arc1',
    index: 31,
    act: 5,
    actTitle: 'クリア後ストーリー：これから生まれる夢',
    code: '第一話群',
    title: '新しい朝の研究所',
    areaId: null,
    stageName: '星屑工房',
    theme: '世界再生後の静かな朝・新しい研究の始まり',
    summary: '夢の循環が戻った星屑工房で、ティティは「使命の終わり」ではなく「自分の疑問から始まる研究」の扉を開く。'
  },
  {
    id: 'pg_arc2',
    index: 32,
    act: 5,
    actTitle: 'クリア後ストーリー：これから生まれる夢',
    code: '第二話群',
    title: '受け継がれた研究の続き',
    areaId: null,
    stageName: '星屑工房・記録棚',
    theme: '祖母セレスティアの余白・仮説としての継承',
    summary: '祖母セレスティアの残した既存の研究記録と手紙を読み直し、答えではなく「問い」を受け継いで自らの観察を始める。'
  },
  {
    id: 'pg_arc3',
    index: 33,
    act: 5,
    actTitle: 'クリア後ストーリー：これから生まれる夢',
    code: '第三話群',
    title: '再び巡る六つの夢',
    areaId: null,
    stageName: 'ユメリア六地域',
    theme: '修復後の六地域再訪・環境と循環の再観察',
    summary: '再生されたこんぺいとうの森から夢の遊園地まで六つの地域を再び巡り、それぞれの夢の役割と変化を確かめる。'
  },
  {
    id: 'pg_arc4',
    index: 34,
    act: 5,
    actTitle: 'クリア後ストーリー：これから生まれる夢',
    code: '第四話群',
    title: '小さな生命、大きな発見',
    areaId: null,
    stageName: '星屑工房・ユメリア各地',
    theme: '個性・能力の共鳴・友情と共同生活',
    summary: '同じ種族でも異なる個性、複数の能力が響き合う瞬間、そして共に暮らす時間から、ティティは生命共生の本質を見つめる。'
  },
  {
    id: 'pg_arc5',
    index: 35,
    act: 5,
    actTitle: 'クリア後ストーリー：これから生まれる夢',
    code: '第五話群',
    title: '思い出が夢になるとき',
    areaId: null,
    stageName: '星屑工房・思い出アルバム',
    theme: '記憶の継続・変化と成長・未来への余白',
    summary: '思い出アルバムの頁を開き、これまでの歩みや成長・変化の記憶が、どのように次の新しい夢を育てていくのかを確かめる。'
  },
  {
    id: 'pg_arc6',
    index: 36,
    act: 5,
    actTitle: 'クリア後ストーリー：これから生まれる夢',
    code: '第六話群',
    title: 'わたしの夢の研究',
    areaId: null,
    stageName: '星屑工房',
    theme: '生命共生研究書・これから生まれる夢へ',
    summary: '六つの分野の観察を「小さな生命共生研究書」として一冊にまとめ、ティティと仲間たちはまだ見ぬ未来の研究へと歩み続ける。'
  }
]);

export const RESEARCH_FIELDS = Object.freeze([
  {
    id: 'L',
    code: 'L',
    name: '生命と個性',
    subtitle: '種族・個体差・経験による成長',
    accent: 'rose',
    description: 'トイメルの多様な種族の姿、同じ種族でも異なる性格や好み、そして日々の経験が育てる個性を観察する分野。'
  },
  {
    id: 'A',
    code: 'A',
    name: '能力と共鳴',
    subtitle: '能力と環境・複数力の協働・共鳴',
    accent: 'violet',
    description: '探索能力が環境とどう関わり、異なる力を持つ仲間同士が組み合わさったときにどんな可能性が生まれるかを探る分野。'
  },
  {
    id: 'S',
    code: 'S',
    name: '友情と共同生活',
    subtitle: '共に過ごす時間・支え合い・関係の発達',
    accent: 'amber',
    description: '星屑工房や探索の道中で仲間たちが寄り添い、助け合い、時間をかけて絆を育んでいく過程を見つめる分野。'
  },
  {
    id: 'E',
    code: 'E',
    name: '地域と生態系',
    subtitle: '修復後六地域・役割・時間帯と環境',
    accent: 'emerald',
    description: '再生された六地域がそれぞれ担う夢の働きと、朝昼夜や環境の変化に対する生命の反応を観察する分野。'
  },
  {
    id: 'M',
    code: 'M',
    name: '夢と記憶',
    subtitle: '誕生の記憶・経験の継続・継承',
    accent: 'indigo',
    description: '眠る玩具から目覚めた記憶、思い出アルバムに刻まれた歩み、そして成長や新しい誕生へつながる継承を辿る分野。'
  },
  {
    id: 'C',
    code: 'C',
    name: '夢の循環',
    subtitle: '六地域の連関・生命と世界・新しい循環',
    accent: 'gold',
    description: '六つの地域の働きとトイメルたちの生命が結びつき、ユメリア全体の新しい夢の循環を形づくる仕組みを統合する分野。'
  }
]);

export const RESEARCH_FIELD_MAP = Object.freeze(
  Object.fromEntries(RESEARCH_FIELDS.map(f => [f.id, f]))
);

export const TIER_LABELS = Object.freeze({
  basic: '基礎研究',
  applied: '応用研究',
  synthesis: '統合研究'
});

export const ADVANCED_RESEARCH_TASKS = Object.freeze([
  // =========================================================================
  // L: 生命と個性
  // =========================================================================
  {
    id: 'L01',
    fieldId: 'L',
    tier: 'basic',
    order: 1,
    requiredForStory: true,
    prerequisites: [],
    title: '生命のさまざまな姿',
    purpose: '異なる種族のトイメルたちが持つ姿・属性・行動の広がりを確かめる。',
    observationMethod: '複数種族の仲間（図鑑6種以上または仲間2体以上）を迎え、クリア後に工房や探索で仲間を観察する。',
    simOnHint: '工房でくつろぐ仲間へ挨拶したり、探索や日誌の「いまの様子を観察」から記録できます。',
    simOffHint: 'トイメルの育成・探索・または「いまの様子を観察」ボタンから確実に記録できます。',
    relatedEventIds: ['pg_01_03_small_question', 'pg_04_01_nameless_individuality'],
    essayTemplate: {
      focus: '種族ごとの姿や属性・能力の違い',
      unknown: 'まだ出会っていない種族や、季節ごとの細かな仕草の違いには未知の部分が残っている。',
      nextInquiry: '同じ種族や異なる経験を持つ個体同士を並べたとき、どんな違いが現れるだろうか。'
    }
  },
  {
    id: 'L02',
    fieldId: 'L',
    tier: 'applied',
    order: 2,
    requiredForStory: true,
    prerequisites: ['L01'],
    title: 'それぞれの個性',
    purpose: '個体ごとの性格・好み・歩みの違いに注目し、一匹一匹がかけがえのない存在であることを記録する。',
    observationMethod: 'クリア後に異なる2体以上の仲間（または同種の2体）を観察・育成・探索して、それぞれの違いを比べる。',
    simOnHint: '工房で2体以上に挨拶するか、育成・探索で複数の個体を観察すると比較記録が集まります。',
    simOffHint: '2体以上の仲間を育成したり探索パーティーに入れて観察することで達成できます。',
    relatedEventIds: ['pg_04_01_nameless_individuality'],
    essayTemplate: {
      focus: '個体ごとの反応・得意なこと・好みの違い',
      unknown: '個性の芽が覚醒の瞬間からあるのか、出会ったあとの日々で強まるのかはまだ見極めきれていない。',
      nextInquiry: '長く一緒に過ごした経験は、その子の個性をどのように深めていくのだろう。'
    }
  },
  {
    id: 'L03',
    fieldId: 'L',
    tier: 'synthesis',
    order: 3,
    requiredForStory: false,
    prerequisites: ['L02'],
    title: '経験が育てる個性',
    purpose: '探索・育成・コンテスト・工房での暮らしなど、積み重ねた経験が個性を形づくる過程をまとめる。',
    observationMethod: '成長した仲間（Lv.5以上または親密度5以上）を含め、クリア後に3件以上の多角的な観察・育成・探索記録を集める。',
    simOnHint: '成長した仲間との育成・探索・工房観察・個体物語の記録がそのまま成果になります。',
    simOffHint: 'Lv.5以上または親密度5以上の仲間と、育成・探索・観察を計3回以上行うと完了できます。',
    relatedEventIds: ['pg_04_01_nameless_individuality', 'pg_05_02_changing_form_continuing_memory'],
    essayTemplate: {
      focus: '日々の経験と成長がもたらす個性の深まり',
      unknown: '同じ出来事を経験しても受け止め方が異なる理由は、これからも丁寧に見守り続ける必要がある。',
      nextInquiry: 'それぞれの個性が他の仲間の力と出会ったとき、どんな響き合いが生まれるのだろう。'
    }
  },

  // =========================================================================
  // A: 能力と共鳴
  // =========================================================================
  {
    id: 'A01',
    fieldId: 'A',
    tier: 'basic',
    order: 4,
    requiredForStory: true,
    prerequisites: [],
    title: '能力と環境の関係',
    purpose: 'トイメルの探索能力が、修復後の地域や自然環境とどのように響き合うかを確かめる。',
    observationMethod: 'クリア後の探索で、仲間の能力を活かした調査または地域での観察を1回以上行う。',
    simOnHint: '探索先で能力を使う調査や、探索画面の「周囲を観察」から記録できます。',
    simOffHint: '探索先で地点調査（能力を使う行動や観察）を1回以上行うと達成できます。',
    relatedEventIds: ['pg_04_02_light_beyond_one'],
    essayTemplate: {
      focus: 'トイメルの探索能力と地域の環境要素の対応',
      unknown: '環境が穏やかに保たれているとき、能力の使われ方が修復前とどう変わるかはさらに観察が必要だ。',
      nextInquiry: 'ひとつの能力だけでなく、異なる二つの能力が並んだとき環境はどう応えるだろうか。'
    }
  },
  {
    id: 'A02',
    fieldId: 'A',
    tier: 'applied',
    order: 5,
    requiredForStory: true,
    prerequisites: ['A01'],
    title: '異なる力の組み合わせ',
    purpose: '異なる能力を持つ仲間たちが組んで行動したときの相補的な働きを記録する。',
    observationMethod: '異なる能力を持つ2体以上の編成でクリア後に探索・観察を行い、2種類以上の能力の働きを記録する。',
    simOnHint: '異なる能力を持つ仲間を2体以上パーティーに編成して探索や観察を2回行いましょう。',
    simOffHint: '異なる能力の仲間2体以上で探索に出かけ、地点調査や観察を2回行うと達成できます。',
    relatedEventIds: ['pg_04_02_light_beyond_one'],
    essayTemplate: {
      focus: '異なる探索能力の組み合わせによる補い合い',
      unknown: 'どの能力の組み合わせが最も穏やかな調和を生むのか、まだすべての組を試せたわけではない。',
      nextInquiry: '複数の能力が同時に響き合う「共鳴」は、環境にどんな新しい現象をもたらすのだろう。'
    }
  },
  {
    id: 'A03',
    fieldId: 'A',
    tier: 'synthesis',
    order: 6,
    requiredForStory: false,
    prerequisites: ['A02'],
    title: '共鳴の可能性',
    purpose: '複数体の能力連携や環境との共鳴から、単独では届かない広がりを考察する。',
    observationMethod: 'クリア後に3種類以上の能力を観察・活用し、複数能力の探索連携や魔法現象観察などを計3件以上記録する。',
    simOnHint: '3体編成での探索、異なる3種以上の能力活用、魔法現象の観察がいずれも成果になります。',
    simOffHint: '異なる3種以上の能力を持つ仲間と探索・観察を計3回以上行うことで確実に達成できます。',
    relatedEventIds: ['pg_04_02_light_beyond_one', 'pg_06_01_little_symbiosis_monograph'],
    essayTemplate: {
      focus: '多種の能力が重なり合う共鳴の広がり',
      unknown: '意図して起こす共鳴と、仲間たちが自然に遊ぶ中で起きる共鳴の違いにはまだ深い謎がある。',
      nextInquiry: '能力の共鳴を支えているのは、仲間同士の信頼や暮らしの時間ではないだろうか。'
    }
  },

  // =========================================================================
  // S: 友情と共同生活
  // =========================================================================
  {
    id: 'S01',
    fieldId: 'S',
    tier: 'basic',
    order: 7,
    requiredForStory: true,
    prerequisites: [],
    title: 'ともに過ごす時間',
    purpose: '星屑工房や探索の道中で、複数のトイメルが同じ空間を共有する暮らしの基盤を観察する。',
    observationMethod: '2体以上の仲間とともにクリア後の探索・育成・工房挨拶・観察を計2回以上行う。',
    simOnHint: '工房での挨拶、複数体での探索、育成や観察を通じて穏やかに記録が集まります。',
    simOffHint: '2体以上の仲間がいる状態で、複数体探索・育成・観察を計2回行うと達成できます。',
    relatedEventIds: ['pg_04_03_living_together'],
    essayTemplate: {
      focus: '仲間たちが共に過ごす空間と安心感',
      unknown: '隣にいるだけで落ち着く相手と、活発に刺激し合う相手の違いはこれからもっと見えてくるはずだ。',
      nextInquiry: '一緒に過ごす時間が積み重なると、仲間同士はどんなふうに支え合うようになるのだろう。'
    }
  },
  {
    id: 'S02',
    fieldId: 'S',
    tier: 'applied',
    order: 8,
    requiredForStory: true,
    prerequisites: ['S01'],
    title: '支え合う仲間たち',
    purpose: '探索での助け合いや工房での寄り添いを通じて、仲間同士が互いを支える姿を確かめる。',
    observationMethod: 'クリア後に2体以上のパーティーでの探索帰還、または育成・休息・工房交流の協働記録を計2件以上集める。',
    simOnHint: '2体以上での探索帰還や工房での仲間交流・友情の記録が成果に反映されます。',
    simOffHint: '2体以上の編成で探索から帰還する、または複数の仲間を育成・休息して記録します。',
    relatedEventIds: ['pg_04_03_living_together'],
    essayTemplate: {
      focus: '探索と暮らしの両面に見られる仲間同士の支え合い',
      unknown: '言葉を持たないトイメルたちがどうやって相手の疲れや気持ちを察しているのかはまだ不思議だ。',
      nextInquiry: '支え合いを重ねた関係は、長い時間の中でどのように深まっていくのだろう。'
    }
  },
  {
    id: 'S03',
    fieldId: 'S',
    tier: 'synthesis',
    order: 9,
    requiredForStory: false,
    prerequisites: ['S02'],
    title: '関係が育つ過程',
    purpose: 'ティティとの信頼や仲間同士の絆が、日々の時間の中で少しずつ育っていく過程をまとめる。',
    observationMethod: '親密度が育った仲間（親密度4以上が2体、または親密度8以上が1体）とともに、クリア後の共同行動・交流記録を4件以上集める。',
    simOnHint: '親密度を高めながら、探索帰還・育成・工房交流・友情記録を計4件以上積み重ねましょう。',
    simOffHint: '育成や探索で親密度を高め、クリア後の共同行動・育成・観察を計4回行うと達成できます。',
    relatedEventIds: ['pg_04_03_living_together', 'pg_06_01_little_symbiosis_monograph'],
    essayTemplate: {
      focus: '信頼と共同生活が育む関係性の変化',
      unknown: '新しく工房へ迎えた仲間が既存の輪へ溶け込む過程には、また別の優しさがあるに違いない。',
      nextInquiry: '仲間たちの穏やかな暮らしは、ユメリア各地の環境にも良い巡りを届けているのだろうか。'
    }
  },

  // =========================================================================
  // E: 地域と生態系
  // =========================================================================
  {
    id: 'E01',
    fieldId: 'E',
    tier: 'basic',
    order: 10,
    requiredForStory: true,
    prerequisites: [],
    title: '再生した地域の観察',
    purpose: '夢の循環が戻った後の地域を実際に再訪し、修復前との違いを自分の目で確かめる。',
    observationMethod: '修復済みのいずれか1地域以上をクリア後に探索または観察する。',
    simOnHint: '修復済みの地域へ出発し、地点を調査するか探索画面の「地域を観察」を押しましょう。',
    simOffHint: '修復済みの地域へ出発し、1地点以上調査するか「地域を観察」を行うと達成できます。',
    relatedEventIds: ['pg_03_01_sugar_flowers_again', 'pg_03_02_what_rainbow_carries'],
    essayTemplate: {
      focus: '修復後に息を吹き返した地域の光と生態',
      unknown: 'ひとつの地域で起きた回復が、隣の地域へ届くまでにどれほどの時間がかかるのかはまだ分からない。',
      nextInquiry: '六つの地域すべてをもう一度巡ったら、世界全体の輪郭はどう見えるだろうか。'
    }
  },
  {
    id: 'E02',
    fieldId: 'E',
    tier: 'applied',
    order: 11,
    requiredForStory: true,
    prerequisites: ['E01'],
    title: '六地域の役割',
    purpose: '生成・輸送・蓄積・共鳴・記憶・統合という六地域それぞれの役割を、再生後の現地観察で裏付ける。',
    observationMethod: '修復済みの全6地域（こんぺいとうの森〜忘れられた夢の遊園地）すべてをクリア後に訪れて観察する。',
    simOnHint: '6つの地域それぞれに一度ずつ足を運び、再生後の様子を観察・調査しましょう。',
    simOffHint: '6つの地域すべてへクリア後に出かけ、各地で調査または観察を行うと完了します。',
    relatedEventIds: [
      'pg_03_01_sugar_flowers_again',
      'pg_03_02_what_rainbow_carries',
      'pg_03_03_crystals_holding_light',
      'pg_03_04_overlapping_songs',
      'pg_03_05_dreams_from_memory',
      'pg_03_06_turning_mainspring'
    ],
    essayTemplate: {
      focus: '六つの地域がそれぞれ担う夢の循環の役割',
      unknown: '六地域の間を流れるユメルが季節や時間帯でどれほど揺らぐのか、まだ長期の記録が足りない。',
      nextInquiry: '朝・昼・夜や訪れる仲間の違いによって、同じ地域でもどんな表情の変化が見えるのだろう。'
    }
  },
  {
    id: 'E03',
    fieldId: 'E',
    tier: 'synthesis',
    order: 12,
    requiredForStory: false,
    prerequisites: ['E02'],
    title: '環境の変化と生命',
    purpose: '時間帯（朝・昼・夜）や環境条件の違いによって、地域の表情と生命の反応がどう変化するかを比較する。',
    observationMethod: 'クリア後に異なる2つ以上の時間帯で地域を観察し、地域環境の比較記録を計3件以上集める。',
    simOnHint: '休息で朝・昼・夜を切り替えながら地域を訪れ、時間帯や仲間の違いを観察しましょう。',
    simOffHint: '工房で休息して時間帯を変え、2つ以上の時間帯で地域探索・観察を計3回行うと達成できます。',
    relatedEventIds: ['pg_03_05_dreams_from_memory', 'pg_03_06_turning_mainspring'],
    essayTemplate: {
      focus: '時間帯と環境条件に応じた地域・生命の応答',
      unknown: '穏やかな変化が何年も続いたとき、地域の生態系がさらに新しい姿へ育つのかは未来の楽しみだ。',
      nextInquiry: '環境の変化を覚えているのは大地だけでなく、生命自身の記憶でもあるのではないだろうか。'
    }
  },

  // =========================================================================
  // M: 夢と記憶
  // =========================================================================
  {
    id: 'M01',
    fieldId: 'M',
    tier: 'basic',
    order: 13,
    requiredForStory: true,
    prerequisites: [],
    title: '夢から生まれる生命',
    purpose: '眠っていた玩具に夢の核が宿り、生命として目覚める最初の瞬間とその後を見つめ直す。',
    observationMethod: 'これまでの誕生記録や思い出アルバムを振り返りつつ、クリア後に工房観察・修復・覚醒・育成のいずれかを1回以上行う。',
    simOnHint: '工房での観察や玩具修復・覚醒・育成を行い、生命の始まりを振り返りましょう。',
    simOffHint: 'クリア後に工房で仲間を観察・育成する、または玩具修復・覚醒を1回行うと達成できます。',
    relatedEventIds: ['pg_05_01_first_page'],
    essayTemplate: {
      focus: '玩具に宿る夢の核と、最初の目覚めの意味',
      unknown: '目覚める前の玩具がどれほど長く眠っていたのか、その夢の内容まではまだ測れない。',
      nextInquiry: '目覚めたあとに重ねた経験や思い出は、仲間の中でどのように続いていくのだろう。'
    }
  },
  {
    id: 'M02',
    fieldId: 'M',
    tier: 'applied',
    order: 14,
    requiredForStory: true,
    prerequisites: ['M01'],
    title: '経験と記録の継続',
    purpose: '思い出アルバムや研究記録に残る実際の歩みをたどり、姿や日々が変わっても記憶が途切れないことを確かめる。',
    observationMethod: '実際の思い出・探索・育成・観察の記録をクリア後に計3件以上重ね、記憶の連続性をまとめる（進化・夢融合は必須ではありません）。',
    simOnHint: '思い出アルバムの記録やクリア後の探索・育成・観察が3件以上集まると成果を確認できます。',
    simOffHint: 'クリア後の探索・育成・観察・思い出記録を計3件以上集めることで確実に達成できます。',
    relatedEventIds: ['pg_05_02_changing_form_continuing_memory'],
    essayTemplate: {
      focus: '経験の蓄積と、思い出アルバムに刻まれる連続性',
      unknown: '記録に残せなかった小さな仕草や静かな午後も、きっと仲間たちの記憶の奥に息づいている。',
      nextInquiry: 'こうして積み重なった記憶は、次の成長や新しい誕生へどう受け渡されていくのだろう。'
    }
  },
  {
    id: 'M03',
    fieldId: 'M',
    tier: 'synthesis',
    order: 15,
    requiredForStory: false,
    prerequisites: ['M02'],
    title: '生命の継承と新しい誕生',
    purpose: '仲間が増え、育ち、あるいは新しい姿へと歩む中で、記憶が次の夢へと受け継がれる姿をまとめる。',
    observationMethod: '仲間5体以上（または図鑑12種以上）の広がりとともに、クリア後の覚醒・育成・進化・融合・観察などの記録を計4件以上重ねる。',
    simOnHint: '新しい仲間の覚醒や育成、進化や夢融合、丁寧な観察の積み重ねが成果になります。',
    simOffHint: '夢融合や特定進化は不要です。仲間5体以上（または図鑑12種以上）とクリア後記録4件で達成できます。',
    relatedEventIds: ['pg_05_03_blank_pages_ahead'],
    essayTemplate: {
      focus: '記憶の継承と、次の生命・次の夢へつながる余白',
      unknown: '受け継がれた記憶がまったく新しい夢へと姿を変える瞬間は、これからも静かに見守り続けたい。',
      nextInquiry: '記憶が未来の夢を生むのなら、ユメリア全体の循環もまた生きていると言えるのではないだろうか。'
    }
  },

  // =========================================================================
  // C: 夢の循環
  // =========================================================================
  {
    id: 'C01',
    fieldId: 'C',
    tier: 'basic',
    order: 16,
    requiredForStory: true,
    prerequisites: ['E01'],
    title: '夢が巡る世界',
    purpose: '六地域の修復によって再びつながったユメルの循環が、実際に世界を巡っていることを確かめる。',
    observationMethod: 'クリア後に2つ以上の地域を観察し、地域同士が支え合う夢の流れを記録する。',
    simOnHint: '再生した地域を2箇所以上訪れて観察すると、夢の循環のつながりが整理できます。',
    simOffHint: '修復済みの地域をクリア後に2箇所以上探索・観察することで達成できます。',
    relatedEventIds: ['pg_02_03_my_observation_log', 'pg_03_06_turning_mainspring'],
    essayTemplate: {
      focus: '六地域の修復によって再開した世界規模の夢の循環',
      unknown: '循環が安定した先で、ユメルの流れがどんな新しいリズムを刻むかはまだ始まったばかりだ。',
      nextInquiry: '世界の循環は地形や機構だけでなく、そこに暮らすトイメルたちともどう結びついているのだろう。'
    }
  },
  {
    id: 'C02',
    fieldId: 'C',
    tier: 'applied',
    order: 17,
    requiredForStory: true,
    prerequisites: ['C01', 'L01', 'A01'],
    title: '生命と世界のつながり',
    purpose: '生命の個性・能力・地域の循環が切り離されたものではなく、互いに支え合う一つの輪であることを確かめる。',
    observationMethod: '生命(L01)・能力(A01)・夢の巡り(C01)の知見を結び、クリア後に複数分野にわたる観察を計6件以上記録する。',
    simOnHint: '工房での仲間観察、地域探索、能力活用などを組み合わせて計6件以上記録しましょう。',
    simOffHint: '探索・育成・工房観察などを組み合わせてクリア後記録を計6件以上集めると達成できます。',
    relatedEventIds: ['pg_06_01_little_symbiosis_monograph'],
    essayTemplate: {
      focus: '生命の営みと世界の夢の循環の双方向な結びつき',
      unknown: '人間や工房のささやかな手入れが、遠い地域の夢にどこまで届いているかはまだ測りきれない。',
      nextInquiry: '六つの分野すべての観察をひとつの本にまとめたとき、どんな「これから」が見えるだろうか。'
    }
  },
  {
    id: 'C03',
    fieldId: 'C',
    tier: 'synthesis',
    order: 18,
    requiredForStory: true,
    prerequisites: ['L02', 'A02', 'S02', 'E02', 'M02', 'C02'],
    title: '新しい夢の循環',
    purpose: '六分野すべての基礎・応用研究を統合し、祖母から受け継いだ研究の先にある「ティティ自身の生命共生研究」をまとめる。',
    observationMethod: '6分野の基礎・応用研究12課題（L01-02, A01-02, S01-02, E01-02, M01-02, C01-02）をすべて完了し、クリア後の観察記録を計8件以上積み重ねる。',
    simOnHint: '6分野の応用研究までを終え、これまでの観察記録をまとめることで最終統合研究が完了します。',
    simOffHint: 'sim設定に関わらず、12の基礎・応用研究とクリア後記録8件以上で確実に完了できます。',
    relatedEventIds: ['pg_06_01_little_symbiosis_monograph', 'pg_06_02_dreams_yet_to_be_born'],
    essayTemplate: {
      focus: '受け継いだ保存と循環の知恵から、生命と共に育てる新しい夢の循環へ',
      unknown: '完成した研究書はゴールではなく、これから生まれる未知の夢を迎えるための最初の頁に過ぎない。',
      nextInquiry: '次にどんな小さな疑問と出会い、仲間たちとどんな景色を確かめに行こうか。'
    }
  }
]);

export const RESEARCH_TASK_MAP = Object.freeze(
  Object.fromEntries(ADVANCED_RESEARCH_TASKS.map(t => [t.id, t]))
);

export const STORY_REQUIRED_TASK_IDS = Object.freeze(
  ADVANCED_RESEARCH_TASKS.filter(t => t.requiredForStory).map(t => t.id)
);

/* ==========================================================================
   MAGIC PHENOMENA ENCYCLOPEDIA METADATA (12 REAL PHENOMENON_DEFS ONLY)
   - Grounded 1:1 in `sim/magic-phenomena.mjs` PHENOMENON_DEFS.
   - Hints derive strictly from actual scope, areaIds, preferredSkills,
     synergySkills, and triggerActions.
   ========================================================================== */

const PHENOMENON_META_OVERRIDES = Object.freeze({
  lab_starlight: {
    visualBg: 'scene-lab-night',
    fxTone: 'starlight',
    hint: '星屑工房で複数の仲間が一緒に過ごしているとき、夢の気配が高まると現れることがあります。',
    studyNote: '工房の穏やかな空気の中で、仲間同士の気配が星粒のように目に見える光へ結ばれる現象。'
  },
  lab_harmony: {
    visualBg: 'scene-lab',
    fxTone: 'harmony',
    hint: '星屑工房で仲間を育てたり、歌唱・夢占いなどの力を持つ仲間が寄り添うときに響きやすくなります。',
    studyNote: '声や音の波長が工房のオルゴール機構と共鳴し、言葉にならない安心感を広げる現象。'
  },
  lab_crystal_glow: {
    visualBg: 'scene-lab',
    fxTone: 'crystal',
    hint: '星屑工房で覚醒や進化、あるいは発光・魔法操作の力を持つ仲間が集まると淡い光輪が灯ることがあります。',
    studyNote: '結晶と魔法鍵の力が穏やかに釣り合い、小さな光輪として工房に留まる現象。'
  },
  lab_dream_mist: {
    visualBg: 'scene-lab-night',
    fxTone: 'mist',
    hint: '星屑工房で休息したり穏やかに過ごしているとき、夢占い・発光の気配と重なって霧のように揺らぎます。',
    studyNote: '落ち着いた工房の空気にユメルの微細な粒が溶け込み、柔らかな光を帯びる現象。'
  },
  pollen_glimmer: {
    visualBg: 'area-0',
    fxTone: 'pollen',
    hint: 'こんぺいとうの森で探索や観察を行うと、花と嗅覚・発光の気配に応えて甘い光の粉が舞うことがあります。',
    studyNote: '砂糖花の生成力とトイメルの気配が響き合い、森の空気に光の胞子を広げる現象。'
  },
  starfall: {
    visualBg: 'area-5',
    fxTone: 'starfall',
    hint: 'こんぺいとうの森・マシュマロ雲海・忘れられた夢の遊園地などで、発光や飛行・夢占いの仲間と探索すると見られることがあります。',
    studyNote: '空高く巡るユメルの粒が流れ星のように降り注ぎ、地域の夢を静かに潤す現象。'
  },
  cloud_rainbow: {
    visualBg: 'area-1',
    fxTone: 'rainbow',
    hint: 'マシュマロ雲海で飛行や発光の力を持つ仲間と探索すると、雲間に小さな虹の橋が架かることがあります。',
    studyNote: '夢を運ぶ雲海の気流が光を抱え込み、虹のアーチとして可視化される現象。'
  },
  crystal_resonance: {
    visualBg: 'area-2',
    fxTone: 'crystal',
    hint: 'ジュエルクリスタル洞窟で採掘・発光・魔法操作の仲間と探索すると、結晶柱同士が澄んだ音で響き合うことがあります。',
    studyNote: '結晶に蓄えられた記憶とユメルが、仲間の力に呼応して穏やかな和音を奏でる現象。'
  },
  singing_bubbles: {
    visualBg: 'area-3',
    fxTone: 'bubbles',
    hint: '人魚のソーダ湖で歌唱や水泳の仲間と探索すると、水面から歌う泡が次々と浮かび上がることがあります。',
    studyNote: '湖の共鳴力と仲間の声・水辺の動きが重なり、旋律を宿した泡となって弾ける現象。'
  },
  moonlight_bloom: {
    visualBg: 'area-4',
    fxTone: 'moonlight',
    hint: '月うさぎの花園で夢占い・発光の仲間と探索すると、月明かりに応えて花々が淡く咲き開くことがあります。',
    studyNote: '記憶を宿す花園のユメルが静かな光に呼応し、祝福のように花びらを輝かせる現象。'
  },
  dream_carousel: {
    visualBg: 'area-5',
    fxTone: 'carousel',
    hint: '忘れられた夢の遊園地で魔法操作・発光・歌唱・夢占いの仲間と探索すると、幻想的な灯りが巡ることがあります。',
    studyNote: '夢の大ぜんまいの循環が遊園地全体に広がり、記憶の灯りをくるくると巡らせる現象。'
  },
  dream_halo: {
    visualBg: 'area-4',
    fxTone: 'halo',
    hint: 'ジュエルクリスタル洞窟・人魚のソーダ湖・月うさぎの花園で、夢占い・発光・歌唱の仲間と探索すると虹色の光輪が現れることがあります。',
    studyNote: '蓄積・共鳴・記憶の力が穏やかに交差する場所で、空に柔らかな光の輪が結ばれる現象。'
  }
});

export const PHENOMENA_ENCYCLOPEDIA = Object.freeze(
  Object.values(PHENOMENON_DEFS).map((def, idx) => {
    const meta = PHENOMENON_META_OVERRIDES[def.id] || {};
    const areaNames = Array.isArray(def.areaIds)
      ? def.areaIds.map(id => areas[id]?.name).filter(Boolean)
      : [];
    const relatedSkills = [...new Set([
      ...(def.preferredSkills || []),
      ...(def.synergySkills || [])
    ])];
    return {
      id: def.id,
      order: idx + 1,
      name: def.name,
      scope: def.scope,
      scopeLabel: def.scope === 'lab' ? '星屑工房' : '探索地域',
      desc: def.desc,
      areaIds: Array.isArray(def.areaIds) ? [...def.areaIds] : [],
      areaNames: areaNames.length ? areaNames : ['星屑工房'],
      relatedSkills,
      triggerActions: Array.isArray(def.triggerActions) ? [...def.triggerActions] : [],
      visualBg: meta.visualBg || (def.scope === 'lab' ? 'scene-lab' : `area-${def.areaIds?.[0] ?? 0}`),
      fxTone: meta.fxTone || 'starlight',
      hint: meta.hint || '仲間たちと穏やかに過ごし、さまざまな場所や組み合わせで観察を続けると出会えることがあります。',
      studyNote: meta.studyNote || def.desc
    };
  })
);

export const PHENOMENA_ENCYCLOPEDIA_MAP = Object.freeze(
  Object.fromEntries(PHENOMENA_ENCYCLOPEDIA.map(p => [p.id, p]))
);

/* ==========================================================================
   15 COMMEMORATIVE RESEARCH ACHIEVEMENTS & TITLES (Item 43)
   - Strictly commemorative: ZERO stat buffs, ZERO economy multipliers,
     ZERO content locks. Once earned, permanently retained.
   ========================================================================== */

export const RESEARCH_ACHIEVEMENTS = Object.freeze([
  {
    id: 'ach_01_new_researcher',
    order: 1,
    title: '新しい研究者',
    name: '新しい研究のはじまり',
    desc: 'クリア後ストーリー第一話群「新しい朝の研究所」を完了し、自らの問いから高度研究を始めた証。',
    category: 'story'
  },
  {
    id: 'ach_02_life_observer',
    order: 2,
    title: '生命を見つめる者',
    name: '生命と個性の探求',
    desc: '高度研究「生命と個性」分野の全3課題（L01〜L03）を完了した証。',
    category: 'research'
  },
  {
    id: 'ach_03_ability_tuner',
    order: 3,
    title: '小さな力の調律師',
    name: '能力と共鳴の探求',
    desc: '高度研究「能力と共鳴」分野の全3課題（A01〜A03）を完了した証。',
    category: 'research'
  },
  {
    id: 'ach_04_bond_keeper',
    order: 4,
    title: '絆を見守る者',
    name: '友情と共同生活の探求',
    desc: '高度研究「友情と共同生活」分野の全3課題（S01〜S03）を完了した証。',
    category: 'research'
  },
  {
    id: 'ach_05_six_dreams_traveler',
    order: 5,
    title: '六つの夢を巡る者',
    name: '地域と生態系の探求',
    desc: '高度研究「地域と生態系」分野の全3課題（E01〜E03）を完了した証。',
    category: 'research'
  },
  {
    id: 'ach_06_memory_weaver',
    order: 6,
    title: '記憶を紡ぐ者',
    name: '夢と記憶の探求',
    desc: '高度研究「夢と記憶」分野の全3課題（M01〜M03）を完了した証。',
    category: 'research'
  },
  {
    id: 'ach_07_circulation_knower',
    order: 7,
    title: '夢の循環を知る者',
    name: '夢の循環の探求',
    desc: '高度研究「夢の循環」分野の全3課題（C01〜C03）を完了した証。',
    category: 'research'
  },
  {
    id: 'ach_08_first_phenomenon',
    order: 8,
    title: '最初の魔法観察',
    name: '魔法現象の初発見',
    desc: '魔法現象図鑑に最初の魔法現象を観察・記録した証。',
    category: 'phenomena'
  },
  {
    id: 'ach_09_phenomenon_observer',
    order: 9,
    title: '魔法の観察者',
    name: 'さまざまな魔法現象の発見',
    desc: '異なる4種類以上の魔法現象を観察し、魔法現象図鑑に収めた証。',
    category: 'phenomena'
  },
  {
    id: 'ach_10_comparative_researcher',
    order: 10,
    title: '小さな比較研究者',
    name: '比較観察の成立',
    desc: '異なる仲間・時間帯・場所などの条件で意味のある比較観察を記録した証。',
    category: 'observation'
  },
  {
    id: 'ach_11_six_regions_record',
    order: 11,
    title: '六地域の観察記録',
    name: '六地域再生後の踏破観察',
    desc: '修復完了後の六地域すべてを再訪・観察し、「六地域の役割（E02）」を完了した証。',
    category: 'ecology'
  },
  {
    id: 'ach_12_memory_researcher',
    order: 12,
    title: '思い出の研究者',
    name: '思い出と研究の架け橋',
    desc: '実際の思い出記録をもとに「経験と記録の継続（M02）」をまとめた証。',
    category: 'memory'
  },
  {
    id: 'ach_13_dream_naturalist',
    order: 13,
    title: '夢の博物誌',
    name: '正式トイメル図鑑の完成',
    desc: '正式トイメル全32種すべてを発見・登録した証。',
    category: 'collection'
  },
  {
    id: 'ach_14_symbiosis_researcher',
    order: 14,
    title: '生命共生研究者',
    name: '高度生命共生研究の全課題達成',
    desc: '6分野×3段階、全18課題の高度生命共生研究をすべて完了した証。',
    category: 'mastery'
  },
  {
    id: 'ach_15_future_research',
    order: 15,
    title: '未来へ続く研究',
    name: 'これから生まれる夢へ',
    desc: 'クリア後ストーリー最終到達イベント「これから生まれる夢」まで歩み抜いた証。',
    category: 'story'
  }
]);

export const RESEARCH_ACHIEVEMENT_MAP = Object.freeze(
  Object.fromEntries(RESEARCH_ACHIEVEMENTS.map(a => [a.id, a]))
);
