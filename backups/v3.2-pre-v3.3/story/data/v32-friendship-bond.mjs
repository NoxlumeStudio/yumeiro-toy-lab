/* ==========================================================================
   VER.3.2 — STAGE 24: INTER-PET FRIENDSHIP (18) & FORMAL TITI BOND (14) = 32
   - Strictly separates:
     1) Inter-Pet Friendship (`scope: 'pair'`, `albumCategory: 'friendship'`):
        driven ONLY by real Ver.3.0.2 `sim` relationship affinity/trust/shared
        experiences (`simEnabled: true`, `focusPairMinAffinity`, `focusPairStoryNotDone`).
        Never fabricated when `sim` is OFF or when no real bond exists.
        Zero penalty for low friendship or independent pets.
     2) Formal Titi Bond (`scope: 'pet'`, `albumCategory: 'bond'`):
        driven ONLY by formal `pet.bond` (`focusPetBondMin`, `focusPetStoryNotDone`).
        Works seamlessly whether `sim` is ON or OFF.
   ========================================================================== */

const pairEv = ({
  id, order, title, summary, albumSummary,
  minAffinity = 25, bg = 'scene-lab', bgLabel = '星屑工房',
  extraCond = {}, steps
}) => ({
  id,
  chapterId: 'life_friendship',
  albumCategory: 'friendship',
  scope: 'pair',
  repeatable: true,
  required: false,
  order,
  priority: 25,
  title,
  summary,
  albumSummary: albumSummary || summary,
  defaultBg: bg,
  locationLabel: bgLabel,
  triggers: ['life_friendship', 'manual'],
  allowedScreens: ['lab', 'journal'],
  conditions: {
    simEnabled: true,
    focusPairMinAffinity: minAffinity,
    focusPairStoryNotDone: id,
    ...extraCond
  },
  steps
});

const bondEv = ({
  id, order, title, summary, albumSummary,
  bondMin = 2, bg = 'scene-lab', bgLabel = '星屑工房',
  extraCond = {}, steps
}) => ({
  id,
  chapterId: 'life_friendship',
  albumCategory: 'bond',
  scope: 'pet',
  repeatable: true,
  required: false,
  order,
  priority: 25,
  title,
  summary,
  albumSummary: albumSummary || summary,
  defaultBg: bg,
  locationLabel: bgLabel,
  triggers: ['life_bond', 'manual'],
  allowedScreens: ['lab', 'journal'],
  conditions: {
    focusPetOwned: true,
    focusPetBondMin: bondMin,
    focusPetStoryNotDone: id,
    ...extraCond
  },
  steps
});

export const V32_FRIENDSHIP_EVENTS = [
  // ========================================================================
  // PART A: INTER-PET FRIENDSHIP STORIES (18 EVENTS — STRICTLY SIM-GROUNDED)
  // ========================================================================
  // Tier 1: First acquaintance / gentle comfort (affinity 25+)
  pairEv({
    id: 'fr_01_curious_greeting',
    order: 401,
    minAffinity: 25,
    title: '鼻先どうしの小さな挨拶',
    summary: '{{pair.petA.name}}と{{pair.petB.name}}が、工房の絨毯でそっと距離を縮める。',
    bg: 'event-workshop-gathering',
    steps: [
      {id: 's1', type: 'bg', asset: 'event-workshop-gathering', label: '星屑工房・中央絨毯'},
      {id: 's2', type: 'pet', slot: 'left', asset: '$pairA', label: '{{pair.petA.name}}'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$pairB', label: '{{pair.petB.name}}'},
      {id: 's4', type: 'narrate', text: '少し離れた場所から互いを気にしていた{{pair.petA.name}}と{{pair.petB.name}}が、同時に一歩前へ出てそっと挨拶を交わした。'},
      {id: 's5', type: 'say', speaker: 'ティティ', text: '「あ……ふたりとも、自分たちのタイミングで仲良くなり始めてるんだね。わたしが無理に引き合わせなくても大丈夫なんだ」'},
      {id: 's6', type: 'end'}
    ]
  }),
  pairEv({
    id: 'fr_02_shared_sunbeam',
    order: 402,
    minAffinity: 28,
    bg: 'event-workshop-gathering',
    title: '分け合った光だまり',
    summary: '{{pair.petA.name}}と{{pair.petB.name}}が、ステンドグラスの光だまりを半分ずつ分け合う。',
    steps: [
      {id: 's1', type: 'bg', asset: 'event-workshop-gathering', label: '星屑工房・光だまり'},
      {id: 's2', type: 'pet', slot: 'left', asset: '$pairA', label: '{{pair.petA.name}}'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$pairB', label: '{{pair.petB.name}}'},
      {id: 's4', type: 'narrate', text: '先にひだまりで丸くなっていた{{pair.petA.name}}が、近づいてきた{{pair.petB.name}}のためにほんの少しだけ体をずらし、柔らかな場所を空けた。'},
      {id: 's5', type: 'say', speaker: 'ティティ', text: '「小さな譲り合いだけど、すごく温かな光景だね」'},
      {id: 's6', type: 'end'}
    ]
  }),
  pairEv({
    id: 'fr_03_respectful_space',
    order: 403,
    minAffinity: 30,
    title: 'ちょうどいい隣り合わせ',
    summary: '{{pair.petA.name}}と{{pair.petB.name}}が、互いの距離を保ちながら同じ窓の外を眺める。',
    steps: [
      {id: 's1', type: 'bg', asset: 'scene-lab', label: '星屑工房・窓辺'},
      {id: 's2', type: 'pet', slot: 'left', asset: '$pairA', label: '{{pair.petA.name}}'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$pairB', label: '{{pair.petB.name}}'},
      {id: 's4', type: 'narrate', text: 'ぴったりくっつくわけではなく、手のひらひとつ分の間を空けて並ぶ{{pair.petA.name}}と{{pair.petB.name}}。それでも視線は同じ雲を追っている。'},
      {id: 's5', type: 'say', speaker: 'ティティ', text: '「べったりしなくても、一緒にいられるっていい関係だね」'},
      {id: 's6', type: 'end'}
    ]
  }),
  pairEv({
    id: 'fr_04_glass_dome_wonder',
    order: 404,
    minAffinity: 34,
    title: 'ガラスドーム越しの顔合わせ',
    summary: '{{pair.petA.name}}と{{pair.petB.name}}が、ガラスドームを挟んで不思議そうに互いを覗き込む。',
    steps: [
      {id: 's1', type: 'bg', asset: 'scene-lab', label: '星屑工房・ガラスドーム'},
      {id: 's2', type: 'pet', slot: 'left', asset: '$pairA', label: '{{pair.petA.name}}'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$pairB', label: '{{pair.petB.name}}'},
      {id: 's4', type: 'narrate', text: 'ドームの左右から顔を覗かせた{{pair.petA.name}}と{{pair.petB.name}}は、レンズ越しに大きく見えた相手の顔に同時に小さく跳ね、すぐ楽しそうに鳴き合った。'},
      {id: 's5', type: 'say', speaker: 'ティティ', text: '「ふふ、ふたりだけの遊びを見つけちゃったみたいだね」'},
      {id: 's6', type: 'end'}
    ]
  }),

  // Tier 2: Playmates & friendly rhythm (affinity 45+)
  pairEv({
    id: 'fr_05_ribbon_pass',
    order: 405,
    minAffinity: 45,
    title: 'リボンを転がす追いかけっこ',
    summary: '{{pair.petA.name}}と{{pair.petB.name}}が、小さなリボン玉を交互に押し合って遊ぶ。',
    bg: 'event-workshop-gathering',
    steps: [
      {id: 's1', type: 'bg', asset: 'event-workshop-gathering', label: '星屑工房・絨毯'},
      {id: 's2', type: 'pet', slot: 'left', asset: '$pairA', label: '{{pair.petA.name}}'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$pairB', label: '{{pair.petB.name}}'},
      {id: 's4', type: 'narrate', text: '{{pair.petA.name}}が前足で転がしたリボン玉を、{{pair.petB.name}}がくるりと受け止めて優しく押し返す。息の合った往復が何度も続いた。'},
      {id: 's5', type: 'say', speaker: 'ティティ', text: '「いつの間にあんなに息ぴったりになったんだろう！ {{pair.label}}っていうのも納得だね」'},
      {id: 's6', type: 'end'}
    ]
  }),
  pairEv({
    id: 'fr_06_musicbox_duet',
    order: 406,
    minAffinity: 48,
    title: 'オルゴール小箱の合奏',
    summary: '{{pair.petA.name}}と{{pair.petB.name}}が、オルゴールの拍子に合わせて小さな声と光を重ねる。',
    steps: [
      {id: 's1', type: 'bg', asset: 'scene-lab', label: '星屑工房・オルゴール小箱'},
      {id: 's2', type: 'pet', slot: 'left', asset: '$pairA', label: '{{pair.petA.name}}'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$pairB', label: '{{pair.petB.name}}'},
      {id: 's4', type: 'narrate', text: 'オルゴール小箱の調べに合わせ、{{pair.petA.name}}が小さく鳴くと、{{pair.petB.name}}が一拍置いて応える。工房に微笑ましい掛け合いが響いた。'},
      {id: 's5', type: 'say', speaker: 'ティティ', text: '「誰かが教えたわけじゃないのに、お互いのリズムを聴き合ってるんだね」'},
      {id: 's6', type: 'end'}
    ]
  }),
  pairEv({
    id: 'fr_07_cushion_nest',
    order: 407,
    minAffinity: 50,
    title: 'クッションの半分こ',
    summary: '遊び疲れた{{pair.petA.name}}と{{pair.petB.name}}が、ベルベットクッションで背中合わせに眠る。',
    steps: [
      {id: 's1', type: 'bg', asset: 'scene-lab', label: '星屑工房・ベルベットクッション'},
      {id: 's2', type: 'pet', slot: 'left', asset: '$pairA', label: '{{pair.petA.name}}'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$pairB', label: '{{pair.petB.name}}'},
      {id: 's4', type: 'narrate', text: 'ベルベットクッションの上で、{{pair.petA.name}}と{{pair.petB.name}}がそっと背中を預け合ってうとうとしている。ふたりの寝息が同じ速さで上下した。'},
      {id: 's5', type: 'say', speaker: 'ティティ', text: '「背中を預けられる相手がいるって、きっとすごく安心するんだろうな」'},
      {id: 's6', type: 'end'}
    ]
  }),
  pairEv({
    id: 'fr_08_crystal_dish_show',
    order: 408,
    minAffinity: 52,
    title: '宝石皿の宝物じまん',
    summary: '{{pair.petA.name}}と{{pair.petB.name}}が、お気に入りの小石や結晶を見せ合う。',
    steps: [
      {id: 's1', type: 'bg', asset: 'scene-lab', label: '星屑工房・宝石皿'},
      {id: 's2', type: 'pet', slot: 'left', asset: '$pairA', label: '{{pair.petA.name}}'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$pairB', label: '{{pair.petB.name}}'},
      {id: 's4', type: 'narrate', text: '宝石皿の前で、{{pair.petA.name}}が選んだ結晶を{{pair.petB.name}}が丁寧に覗き込み、代わりにもう一粒をそっと並べてみせた。'},
      {id: 's5', type: 'say', speaker: 'ティティ', text: '「好きなものを教え合うのって、トイメルたちも同じなんだね」'},
      {id: 's6', type: 'end'}
    ]
  }),
  pairEv({
    id: 'fr_09_hide_and_peek',
    order: 409,
    minAffinity: 55,
    title: '玩具棚のかくれんぼ',
    summary: '{{pair.petA.name}}と{{pair.petB.name}}が、棚の影から交互に顔を出して楽しむ。',
    steps: [
      {id: 's1', type: 'bg', asset: 'scene-lab', label: '星屑工房・玩具棚'},
      {id: 's2', type: 'pet', slot: 'left', asset: '$pairA', label: '{{pair.petA.name}}'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$pairB', label: '{{pair.petB.name}}'},
      {id: 's4', type: 'narrate', text: '棚の陰に隠れた{{pair.petA.name}}を、{{pair.petB.name}}がぐるりと回り込んで見つけ出す。見つかった瞬間にふたりで嬉しそうに跳ねた。'},
      {id: 's5', type: 'say', speaker: 'ティティ', text: '「工房がこんなににぎやかな遊び場になるなんて、おばあさまもきっと喜んでるよ」'},
      {id: 's6', type: 'end'}
    ]
  }),
  pairEv({
    id: 'fr_10_groom_help',
    order: 410,
    minAffinity: 58,
    title: 'ほこりを払う優しい仕草',
    summary: '{{pair.petA.name}}が{{pair.petB.name}}の耳や飾りに付いた綿埃をそっと払ってあげる。',
    steps: [
      {id: 's1', type: 'bg', asset: 'scene-lab', label: '星屑工房・午後の絨毯'},
      {id: 's2', type: 'pet', slot: 'left', asset: '$pairA', label: '{{pair.petA.name}}'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$pairB', label: '{{pair.petB.name}}'},
      {id: 's4', type: 'narrate', text: '{{pair.petB.name}}の頭についた小さな綿毛に気づいた{{pair.petA.name}}が、そっと顔を寄せて優しく吹き飛ばした。{{pair.petB.name}}は目を細めてお返しにすり寄る。'},
      {id: 's5', type: 'say', speaker: 'ティティ', text: '「お互いに世話を焼き合ってる……ふたりだけの小さな優しさが育ってるんだね」'},
      {id: 's6', type: 'end'}
    ]
  }),

  // Tier 3: Trusted companions & shared journeys (affinity 65+)
  pairEv({
    id: 'fr_11_after_expedition',
    order: 411,
    minAffinity: 65,
    title: '旅の余韻を語り合う時間',
    summary: '{{pair.petA.name}}と{{pair.petB.name}}が、探索から戻ったあとも隣同士で落ち着いている。',
    steps: [
      {id: 's1', type: 'bg', asset: 'scene-lab', label: '星屑工房・帰還後'},
      {id: 's2', type: 'pet', slot: 'left', asset: '$pairA', label: '{{pair.petA.name}}'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$pairB', label: '{{pair.petB.name}}'},
      {id: 's4', type: 'narrate', text: '外の空気をまとったまま戻った{{pair.petA.name}}と{{pair.petB.name}}が、肩を並べて小さな声で交互に鳴き合っている。まるで今日の出来事を振り返っているようだ。'},
      {id: 's5', type: 'say', speaker: 'ティティ', text: '「同じ景色を見てきた仲間どうしだから、言葉がなくても通じるものがあるんだね」'},
      {id: 's6', type: 'end'}
    ]
  }),
  pairEv({
    id: 'fr_12_lantern_watch',
    order: 412,
    minAffinity: 68,
    title: '夜のランタンとふたりの見守り',
    summary: '夜の工房で、{{pair.petA.name}}と{{pair.petB.name}}がランタンの灯りを分け合う。',
    bg: 'scene-lab-night',
    extraCond: {phaseIs: 2},
    steps: [
      {id: 's1', type: 'bg', asset: 'scene-lab-night', label: '星屑工房・夜のランタン'},
      {id: 's2', type: 'pet', slot: 'left', asset: '$pairA', label: '{{pair.petA.name}}'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$pairB', label: '{{pair.petB.name}}'},
      {id: 's4', type: 'narrate', text: '夜の静けさの中、ランタンの温かな輪の中に{{pair.petA.name}}と{{pair.petB.name}}が並んで座り、お互いの鼓動を確かめるように目を閉じた。'},
      {id: 's5', type: 'say', speaker: 'ティティ', text: '「隣に信頼できる仲間がいる夜は、どんな暗闇よりずっと穏やかだね」'},
      {id: 's6', type: 'end'}
    ]
  }),
  pairEv({
    id: 'fr_13_treat_half',
    order: 413,
    minAffinity: 70,
    title: '甘い欠片の半分こ',
    summary: 'お気に入りの素材を見つけた{{pair.petA.name}}が、迷わず{{pair.petB.name}}の元へ運ぶ。',
    steps: [
      {id: 's1', type: 'bg', asset: 'scene-lab', label: '星屑工房・机のそば'},
      {id: 's2', type: 'pet', slot: 'left', asset: '$pairA', label: '{{pair.petA.name}}'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$pairB', label: '{{pair.petB.name}}'},
      {id: 's4', type: 'narrate', text: 'ティティが置いた砂糖菓子のかけらを受け取ると、{{pair.petA.name}}はすぐ{{pair.petB.name}}のもとへ持って行き、ふたつに分けて並んで味わった。'},
      {id: 's5', type: 'say', speaker: 'ティティ', text: '「嬉しいことを分け合える関係って素敵だね。ふたりの絆が本物だってよく分かるよ」'},
      {id: 's6', type: 'end'}
    ]
  }),
  pairEv({
    id: 'fr_14_skill_echo',
    order: 414,
    minAffinity: 73,
    title: '違う得意の響き合い',
    summary: '{{pair.petA.name}}の{{pair.petA.skill}}と{{pair.petB.name}}の{{pair.petB.skill}}が工房で小さく共鳴する。',
    steps: [
      {id: 's1', type: 'bg', asset: 'scene-lab', label: '星屑工房・蒸留装置前'},
      {id: 's2', type: 'pet', slot: 'left', asset: '$pairA', label: '{{pair.petA.name}}'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$pairB', label: '{{pair.petB.name}}'},
      {id: 's4', type: 'fx', effect: 'sparkle'},
      {id: 's5', type: 'narrate', text: '{{pair.petA.name}}の{{pair.petA.skill}}の気配に呼応して、{{pair.petB.name}}の{{pair.petB.skill}}も柔らかに瞬いた。異なる性質がぶつからず、心地よく重なり合う。'},
      {id: 's6', type: 'say', speaker: 'ティティ', text: '「同じじゃなくていい。違うふたりだからこそ生まれる響きがあるんだね」'},
      {id: 's7', type: 'end'}
    ]
  }),
  pairEv({
    id: 'fr_15_quiet_guard',
    order: 415,
    minAffinity: 76,
    title: '眠る仲間のそばで',
    summary: 'うたた寝する{{pair.petB.name}}の近くで、{{pair.petA.name}}が静かに物音を見張っている。',
    steps: [
      {id: 's1', type: 'bg', asset: 'scene-lab', label: '星屑工房・午後の隅'},
      {id: 's2', type: 'pet', slot: 'left', asset: '$pairA', label: '{{pair.petA.name}}'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$pairB', label: '{{pair.petB.name}}'},
      {id: 's4', type: 'narrate', text: '深く眠り込んだ{{pair.petB.name}}を起こさないよう、{{pair.petA.name}}は少し手前に座って静かに耳を澄ませていた。ティティがそっと歩くのに気づくと、安心して頷くように目を閉じる。'},
      {id: 's5', type: 'say', speaker: 'ティティ', text: '「（小声で）ありがとう、{{pair.petA.name}}。わたしもしずかに片づけるね」'},
      {id: 's6', type: 'end'}
    ]
  }),

  // Tier 4: Best friends / deep kinship (affinity 80+)
  pairEv({
    id: 'fr_16_twin_spark',
    order: 416,
    minAffinity: 80,
    title: '星屑を分け合う親友',
    summary: '深い信頼を築いた{{pair.petA.name}}と{{pair.petB.name}}の周囲に、温かな夢の光が揺れる。',
    steps: [
      {id: 's1', type: 'bg', asset: 'scene-lab', label: '星屑工房・天窓の下'},
      {id: 's2', type: 'pet', slot: 'left', asset: '$pairA', label: '{{pair.petA.name}}'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$pairB', label: '{{pair.petB.name}}'},
      {id: 's4', type: 'fx', effect: 'sparkle'},
      {id: 's5', type: 'narrate', text: '並んで歩む{{pair.petA.name}}と{{pair.petB.name}}のあいだに、星屑のような微かな光がふわりと浮かんだ。誰に命じられたわけでもない、ふたり自身が育てた信頼の輝きだ。'},
      {id: 's6', type: 'say', speaker: 'ティティ', text: '「{{pair.label}}になったふたりを見ていると、生命って本当に自分で幸せを見つけていくんだなって胸がいっぱいになるよ」'},
      {id: 's7', type: 'end'}
    ]
  }),
  pairEv({
    id: 'fr_17_sunset_window_pair',
    order: 417,
    minAffinity: 84,
    title: '夕焼け窓のふたりだけの約束',
    summary: '茜色の窓辺で、{{pair.petA.name}}と{{pair.petB.name}}が並んで明日の方角を見つめる。',
    extraCond: {phaseIs: 1},
    steps: [
      {id: 's1', type: 'bg', asset: 'scene-lab', label: '星屑工房・夕暮れの窓辺'},
      {id: 's2', type: 'pet', slot: 'left', asset: '$pairA', label: '{{pair.petA.name}}'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$pairB', label: '{{pair.petB.name}}'},
      {id: 's4', type: 'narrate', text: '茜色の光が差し込む窓枠に並び、{{pair.petA.name}}と{{pair.petB.name}}は長い影を重ねながら、静かに一度ずつ鳴き交わした。'},
      {id: 's5', type: 'say', speaker: 'ティティ', text: '「明日もきっと、ふたりで面白いものを見つけようって話してるみたいだね」'},
      {id: 's6', type: 'end'}
    ]
  }),
  pairEv({
    id: 'fr_18_free_companions',
    order: 418,
    minAffinity: 88,
    title: '縛られずに寄り添うふたり',
    summary: 'それぞれ自由に動き回りながらも、自然とまた隣へ戻る{{pair.petA.name}}と{{pair.petB.name}}。',
    bg: 'scene-lab-night',
    steps: [
      {id: 's1', type: 'bg', asset: 'scene-lab-night', label: '星屑工房・星降る夜'},
      {id: 's2', type: 'pet', slot: 'left', asset: '$pairA', label: '{{pair.petA.name}}'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$pairB', label: '{{pair.petB.name}}'},
      {id: 's4', type: 'narrate', text: '昼間はそれぞれ好きな場所を気ままに巡っていた{{pair.petA.name}}と{{pair.petB.name}}が、夜になると示し合わせたように同じ絨毯へ戻ってきた。'},
      {id: 's5', type: 'say', speaker: 'ティティ', text: '「自由に過ごしても、最後には隣へ帰りたくなる。それって一番すてきな友情のかたちだね」'},
      {id: 's6', type: 'end'}
    ]
  }),

  // ========================================================================
  // PART B: FORMAL TITI BOND STORIES (14 EVENTS — WORKS WITH SIM ON OR OFF!)
  // ========================================================================
  bondEv({
    id: 'bond_01_gentle_brush',
    order: 419,
    bondMin: 2,
    title: 'やわらかな手入れの時間',
    summary: 'ティティが{{focus.name}}の毛並みや飾りを丁寧に整え、ささやかな信頼が芽生える。',
    steps: [
      {id: 's1', type: 'bg', asset: 'scene-lab', label: '星屑工房・手入れ台'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi-gentle', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$focus', label: '{{focus.name}}'},
      {id: 's4', type: 'narrate', text: '柔らかい布と小さなブラシでほこりを払うと、{{focus.name}}は最初こそくすぐったそうに身じろぎしたが、やがて目を細めて身を任せてくれた。'},
      {id: 's5', type: 'say', speaker: 'ティティ', text: '「痛くない？ ……よかった。嫌なときはいつでも離れていいからね、{{focus.name}}」'},
      {id: 's6', type: 'end'}
    ]
  }),
  bondEv({
    id: 'bond_02_name_response',
    order: 420,
    bondMin: 4,
    title: '名前に振り返る瞬間',
    summary: 'ティティが名を呼ぶと、{{focus.name}}が自分の名前として嬉しそうに振り返る。',
    steps: [
      {id: 's1', type: 'bg', asset: 'scene-lab', label: '星屑工房・研究机'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi-surprised', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$focus', label: '{{focus.name}}'},
      {id: 's4', type: 'narrate', text: '「{{focus.name}}」と小さく呼ぶと、窓辺にいた{{focus.name}}がぴんと反応し、真っ直ぐティティの瞳を見つめ返した。'},
      {id: 's5', type: 'say', speaker: 'ティティ', text: '「あ……自分の名前だってちゃんと分かってくれてるんだね！ 呼ぶたびに応えてくれてありがとう」'},
      {id: 's6', type: 'end'}
    ]
  }),
  bondEv({
    id: 'bond_03_tea_pause',
    order: 421,
    bondMin: 6,
    bg: 'event-workshop-gathering',
    title: 'ハーブティーと小さな休憩',
    summary: '研究の合間のお茶の時間に、{{focus.name}}がティティの向かいへちょこんと座る。',
    steps: [
      {id: 's1', type: 'bg', asset: 'event-workshop-gathering', label: '星屑工房・丸テーブル'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi-gentle', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$focus', label: '{{focus.name}}'},
      {id: 's4', type: 'narrate', text: '温かいハーブティーの湯気が立つと、{{focus.name}}が丸テーブルの反対側へ座り、ティティが息を吐くのをじっと見守ってくれた。'},
      {id: 's5', type: 'say', speaker: 'ティティ', text: '「研究ばかりで頭がいっぱいになりそうなとき、{{focus.name}}がこうして隣にいてくれると、ちゃんと深呼吸できるよ」'},
      {id: 's6', type: 'end'}
    ]
  }),
  bondEv({
    id: 'bond_04_notebook_page',
    order: 422,
    bondMin: 8,
    title: '観察ノートの専用ページ',
    summary: 'ティティがノートに描いた{{focus.name}}のスケッチを一緒に眺める。',
    steps: [
      {id: 's1', type: 'bg', asset: 'scene-lab', label: '星屑工房・研究机'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi-gentle', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$focus', label: '{{focus.name}}'},
      {id: 's4', type: 'narrate', text: 'ティティが開いた観察ノートには、{{focus.name}}の好きな仕草や得意な{{focus.skill}}の記録が丁寧な絵とともに綴られていた。{{focus.name}}は紙の端へ鼻先を寄せる。'},
      {id: 's5', type: 'say', speaker: 'ティティ', text: '「少し照れくさいけど、{{focus.name}}の毎日を忘れたくなくて書いてるんだ。また新しいページを増やそうね」'},
      {id: 's6', type: 'end'}
    ]
  }),
  bondEv({
    id: 'bond_05_rainy_window',
    order: 423,
    bondMin: 10,
    title: '雨粒を数える静かな午後',
    summary: '外へ出られない静かな時間、ティティと{{focus.name}}が窓辺で並んで過ごす。',
    steps: [
      {id: 's1', type: 'bg', asset: 'scene-lab', label: '星屑工房・窓辺'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi-gentle', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$focus', label: '{{focus.name}}'},
      {id: 's4', type: 'narrate', text: '窓ガラスを流れる露の筋を、ティティと{{focus.name}}が並んで追いかける。何も起きない時間なのに、不思議と満たされていた。'},
      {id: 's5', type: 'say', speaker: 'ティティ', text: '「特別な事件がない日も、{{focus.name}}と一緒ならちゃんと宝物になるんだね」'},
      {id: 's6', type: 'end'}
    ]
  }),
  bondEv({
    id: 'bond_06_repair_hands',
    order: 424,
    bondMin: 12,
    title: 'あの日のおもちゃと今の温もり',
    summary: 'ティティの手を見つめる{{focus.name}}と、目覚めの日の記憶を静かに思い出す。',
    steps: [
      {id: 's1', type: 'bg', asset: 'scene-awaken', label: '星屑工房・修復台'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi-gentle', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$focus', label: '{{focus.name}}'},
      {id: 's4', type: 'narrate', text: '作業台の上でティティが掌を広げると、{{focus.name}}はそっと顔を乗せて目を閉じた。静かな体温が掌いっぱいに伝わる。'},
      {id: 's5', type: 'say', speaker: 'ティティ', text: '「わたしがやったのはほんの小さなきっかけだけ。こうして温かく生きているのは、{{focus.name}}自身の力なんだよね」'},
      {id: 's6', type: 'end'}
    ]
  }),
  bondEv({
    id: 'bond_07_shared_pace',
    order: 425,
    bondMin: 15,
    title: '迷ったときの歩幅合わせ',
    summary: '判断に迷うティティのそばで、{{focus.name}}が落ち着いた仕草で背中を押してくれる。',
    steps: [
      {id: 's1', type: 'bg', asset: 'scene-lab', label: '星屑工房・地図の前'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi-thoughtful', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$focus', label: '{{focus.name}}'},
      {id: 's4', type: 'narrate', text: '研究の方針に悩んでいたティティの膝へ、{{focus.name}}がそっと前足を置き、まっすぐ見上げて小さく鳴いた。'},
      {id: 's5', type: 'say', speaker: 'ティティ', portrait: 'titi-gentle', text: '「……ありがとう、{{focus.name}}。完璧じゃなくても、一緒に確かめていけばいいよね」'},
      {id: 's6', type: 'end'}
    ]
  }),
  bondEv({
    id: 'bond_08_keepsake_ribbon',
    order: 426,
    bondMin: 18,
    title: 'おそろいの星屑リボン',
    summary: 'ティティが自分の鞄とおそろいの小さな布片を{{focus.name}}へ見せ、旅の無事を願う。',
    steps: [
      {id: 's1', type: 'bg', asset: 'scene-lab', label: '星屑工房・裁縫箱前'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi-gentle', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$focus', label: '{{focus.name}}'},
      {id: 's4', type: 'narrate', text: '裁縫箱から取り出した小さな星模様の布をティティが結ぶと、{{focus.name}}は嬉しそうに匂いを嗅いでから自分の定位置へ運んだ。'},
      {id: 's5', type: 'say', speaker: 'ティティ', text: '「持ち主の印じゃなくて、『また帰っておいでね』っていうお守りだよ」'},
      {id: 's6', type: 'end'}
    ]
  }),
  bondEv({
    id: 'bond_09_stargaze_silence',
    order: 427,
    bondMin: 22,
    bg: 'scene-lab-night',
    title: '天窓の下の星数え',
    summary: '夜更けの天窓の下で、ティティと{{focus.name}}が静かに星を仰ぐ。',
    steps: [
      {id: 's1', type: 'bg', asset: 'scene-lab-night', label: '星屑工房・夜の天窓'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi-gentle', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$focus', label: '{{focus.name}}'},
      {id: 's4', type: 'narrate', text: '星明かりが二人の影を柔らかく包む。{{focus.name}}はティティの肩のすぐそばで、満天の星を映した瞳をゆっくり瞬かせた。'},
      {id: 's5', type: 'say', speaker: 'ティティ', text: '「おばあさまも、こんな夜に仲間たちと空を見ていたのかな。今すごく幸せだよ、{{focus.name}}」'},
      {id: 's6', type: 'end'}
    ]
  }),
  bondEv({
    id: 'bond_10_choice_of_freedom',
    order: 428,
    bondMin: 26,
    title: '開かれた扉と選ぶ心',
    summary: '「大切にすることと、自由に生きられることは両立できる」とティティが{{focus.name}}に誓う。',
    steps: [
      {id: 's1', type: 'bg', asset: 'scene-lab', label: '星屑工房・開いた扉'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi-determined', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$focus', label: '{{focus.name}}'},
      {id: 's4', type: 'narrate', text: '春の風が吹き込む開いた扉の前で、{{focus.name}}は外の光を楽しんだあと、軽やかにティティの隣へ駆け戻ってきた。'},
      {id: 's5', type: 'say', speaker: 'ティティ', text: '「大切な子だからこそ、鍵をかけて閉じ込めたりしない。どこへでも行けて、いつでも帰れる場所を、これからも一緒に守ろうね」'},
      {id: 's6', type: 'end'}
    ]
  }),
  bondEv({
    id: 'bond_11_workshop_partner',
    order: 429,
    bondMin: 30,
    title: '星屑工房の頼もしい相棒',
    summary: '長年の相棒のように呼吸を合わせるティティと{{focus.name}}の信頼を描く。',
    steps: [
      {id: 's1', type: 'bg', asset: 'scene-lab', label: '星屑工房・研究台'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi-gentle', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$focus', label: '{{focus.name}}'},
      {id: 's4', type: 'narrate', text: 'ティティが道具に手を伸ばす前に、{{focus.name}}がそっと明かりや香りで手元を助けてくれる。自然な連携に、思わず笑顔がこぼれた。'},
      {id: 's5', type: 'say', speaker: 'ティティ', text: '「育ててあげるなんて思っていたのに、いつの間にかわたしのほうがたくさん支えられてるね、{{focus.name}}」'},
      {id: 's6', type: 'end'}
    ]
  }),
  bondEv({
    id: 'bond_12_morning_promise',
    order: 430,
    bondMin: 35,
    title: '朝の光と変わらぬおはよう',
    summary: '何日目になっても新鮮な朝の挨拶を交わすティティと{{focus.name}}。',
    steps: [
      {id: 's1', type: 'bg', asset: 'scene-lab', label: '星屑工房・朝の窓辺'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi-gentle', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$focus', label: '{{focus.name}}'},
      {id: 's4', type: 'narrate', text: 'カーテンを開ける音に合わせて、{{focus.name}}がいつもの元気な声と仕草で挨拶を返す。あたりまえの朝が、何より愛おしい。'},
      {id: 's5', type: 'say', speaker: 'ティティ', text: '「おはよう、{{focus.name}}。今日もあなたの好きな一日になりますように」'},
      {id: 's6', type: 'end'}
    ]
  }),
  bondEv({
    id: 'bond_13_album_memories',
    order: 431,
    bondMin: 40,
    title: '積み重なった思い出の厚み',
    summary: 'これまでの記録を振り返りながら、ティティが{{focus.name}}へ深い感謝を伝える。',
    steps: [
      {id: 's1', type: 'bg', asset: 'scene-lab', label: '星屑工房・思い出の棚'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi-gentle', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$focus', label: '{{focus.name}}'},
      {id: 's3b', type: 'prop', asset: 'item-memory-album'},
      {id: 's4', type: 'narrate', text: '机に積まれた旅の標本や記録を見つめ、ティティは{{focus.name}}の背中をそっと撫でた。どの季節の記憶にも、この子の息づかいがある。'},
      {id: 's5', type: 'say', speaker: 'ティティ', text: '「数えきれないくらい一緒に笑って、驚いて、休んできたね。出会ってくれて本当にありがとう、{{focus.name}}」'},
      {id: 's6', type: 'end'}
    ]
  }),
  bondEv({
    id: 'bond_14_eternal_home',
    order: 432,
    bondMin: 50,
    bg: 'event-workshop-gathering',
    title: '星屑工房のたからもの',
    summary: '揺るぎない絆で結ばれたティティと{{focus.name}}が、これからの未来へ微笑む。',
    steps: [
      {id: 's1', type: 'bg', asset: 'event-workshop-gathering', label: '星屑工房・光満ちる午後'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi-gentle', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$focus', label: '{{focus.name}}'},
      {id: 's4', type: 'fx', effect: 'sparkle'},
      {id: 's5', type: 'narrate', text: 'ステンドグラスの光がふたりを包む。{{focus.name}}は穏やかで満ち足りた瞳でティティを見上げ、温かな声で応えた。'},
      {id: 's6', type: 'say', speaker: 'ティティ', text: '「どんなに季節が巡っても、{{focus.name}}と過ごした毎日はずっと星屑みたいに光ってるよ。これからも、よろしくね」'},
      {id: 's7', type: 'end'}
    ]
  })
];
