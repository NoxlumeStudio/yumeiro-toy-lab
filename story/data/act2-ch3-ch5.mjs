/* ==========================================================================
   MAIN STORY ACT 2: CHAPTER 3, CHAPTER 4, CHAPTER 5 — 22 EVENTS
   - Explores storage vs. circulation, symbiosis research, Celestia's records,
     dream echoes (past fragments, never a living ghost), and the truth of
     the Great Seal (大封夢) without villainizing Celestia.
   ========================================================================== */

export const ACT2_EVENTS = [
  /* ========================================================================
     第3章「結晶に眠る記憶」 (ch3 — Area 2: ジュエルクリスタル洞窟 — 7 events)
     ======================================================================== */
  {
    id: 'ch3_01_cavern_arrival',
    chapterId: 'ch3',
    order: 1,
    title: '青晶の坑口にて',
    category: 'main',
    required: true,
    priority: 85,
    areaId: 2,
    nodeId: 'start',
    locationLabel: 'ジュエルクリスタル洞窟・青晶の坑口',
    defaultBg: 'area-2',
    bgm: 'map',
    allowedScreens: ['map'],
    triggers: ['depart'],
    conditions: {tripArea: 2, areaNotDone: 2},
    replayable: true,
    steps: [
      {
        id: 'c3_01_1',
        type: 'narrate',
        bg: 'area-2',
        text: 'ひんやりと澄んだ空気が流れる「ジュエルクリスタル洞窟」。天井から垂れ下がる結晶は美しい形を保っているのに、どこか深い眠りに沈んだように静かだった。'
      },
      {
        id: 'c3_01_2',
        type: 'say',
        speaker: 'ティティ',
        portrait: 'titi-explore',
        pet: '$leader',
        text: '「ここが夢の集まる洞窟なんだね。足元に気をつけて進もう、{{leader.name}}。」'
      },
      {id: 'c3_01_fin', type: 'end'}
    ]
  },

  {
    id: 'ch3_02_silent_crystals',
    chapterId: 'ch3',
    order: 2,
    title: '光を閉ざした結晶',
    category: 'main',
    required: true,
    priority: 80,
    areaId: 2,
    nodeId: 'gather',
    locationLabel: 'ジュエルクリスタル洞窟',
    defaultBg: 'area-2',
    bgm: 'map',
    allowedScreens: ['map'],
    triggers: ['explore'],
    conditions: {
      tripArea: 2,
      areaNotDone: 2,
      anyOf: [{tripAt: ['gather', 'wild', 'gate']}, {researchHas: {areaId: 2, id: 'crystal-structure', includePending: true}}]
    },
    preferredSkills: ['発光', '魔法操作'],
    replayable: true,
    steps: [
      {
        id: 'c3_02_1',
        type: 'observe',
        portrait: 'titi',
        pet: '$helper',
        text: '水晶の断面へそっと光を当てると、奥底に古い夢の輝きがぎっしりと封じ込められているのが見えた。空っぽではない――むしろ、満ちたまま外へ出られずにいるのだ。'
      },
      {
        id: 'c3_02_2',
        type: 'say',
        speaker: 'ティティ',
        portrait: 'titi',
        text: '「不思議だね……洞窟の中はこんなに暗いのに、結晶の芯にはちゃんとユメルが眠ってる。どうして外へ届かないんだろう？」'
      },
      {id: 'c3_02_fin', type: 'end'}
    ]
  },

  {
    id: 'ch3_03_crystal_flow_research',
    chapterId: 'ch3',
    order: 3,
    title: '結晶構造と魔力経路',
    category: 'main',
    required: true,
    priority: 81,
    areaId: 2,
    nodeId: 'gate',
    locationLabel: 'ジュエルクリスタル洞窟・かみ合う結晶扉',
    defaultBg: 'area-2',
    bgm: 'map',
    allowedScreens: ['map'],
    triggers: ['explore'],
    conditions: {
      tripArea: 2,
      areaNotDone: 2,
      anyOf: [{researchHas: {areaId: 2, id: 'crystal-flow', includePending: true}}, {researchAllDone: {areaId: 2, includePending: true}}]
    },
    preferredSkills: ['発光', '魔法操作', '怪力'],
    replayable: true,
    steps: [
      {
        id: 'c3_03_1',
        type: 'narrate',
        pet: '$helper',
        text: '{{helper.name}}とともに結晶の模様と魔力経路をたどると、夢を受け入れる入口は開いているのに、周囲へ穏やかに返す出口の機構だけが固く閉じられていた。'
      },
      {
        id: 'c3_03_2',
        type: 'say',
        speaker: 'ティティ',
        portrait: 'titi',
        pet: '$helper',
        text: '「ありがとう、{{helper.name}}。これで仕組みが見えてきたよ。結晶は壊れてたんじゃなくて、意図的に『溜める側』へ強く調整されていたんだね。」'
      },
      {id: 'c3_03_fin', type: 'end'}
    ]
  },

  {
    id: 'ch3_04_celestia_storage_notes',
    chapterId: 'ch3',
    order: 4,
    title: 'セレスティアの保存研究記録',
    category: 'main',
    required: true,
    priority: 84,
    areaId: 2,
    nodeId: 'toy',
    locationLabel: 'ジュエルクリスタル洞窟',
    defaultBg: 'area-2',
    bgm: 'ritual',
    allowedScreens: ['map'],
    triggers: ['explore', 'move'],
    conditions: {
      tripArea: 2,
      areaNotDone: 2,
      anyOf: [{tripAt: ['toy', 'goal']}, {researchHas: {areaId: 2, id: 'crystal-structure', includePending: true}}]
    },
    replayable: true,
    steps: [
      {
        id: 'c3_04_1',
        type: 'narrate',
        prop: 'item-celestia-journal',
        text: '結晶柱の近くの防湿ケースの中に、星屑工房と同じ意匠の古い研究写本が納められていた。几帳面な筆跡は、間違いなく祖母のものだった。'
      },
      {
        id: 'c3_04_2',
        type: 'journal',
        title: 'セレスティアの洞窟調査記録',
        portraitRight: 'celestia-portrait',
        portraitRightName: 'セレスティア（過去の記録）',
        prop: 'item-celestia-journal',
        se: 'page',
        text: '「循環機構の老朽化により、各地でユメルの異常流出を確認。このままでは忘れられた玩具に宿る夢の核まで消えてしまう。流出する夢を一時的に結晶柱へ保存する調整を施した。ただし、安全に利用するためには放出経路の再調整が不可欠である。」'
      },
      {
        id: 'c3_04_3',
        type: 'say',
        speaker: 'ティティ',
        portrait: 'titi',
        portraitRight: null,
        prop: null,
        text: '「おばあちゃんは、消えそうだった夢を守るためにここへ一時避難させていたんだね……。でも、どうして放出経路の調整が途中のままなんだろう。」'
      },
      {id: 'c3_04_fin', type: 'end'}
    ]
  },

  {
    id: 'ch3_05_storage_vs_circulation',
    chapterId: 'ch3',
    order: 5,
    title: '保存することと、めぐること',
    category: 'main',
    required: true,
    priority: 83,
    areaId: 2,
    nodeId: 'goal',
    locationLabel: 'ジュエルクリスタル洞窟・沈黙の結晶柱',
    defaultBg: 'area-2',
    bgm: 'map',
    allowedScreens: ['map'],
    triggers: ['explore', 'move'],
    conditions: {
      tripArea: 2,
      areaNotDone: 2,
      anyOf: [{tripAt: 'goal'}, {researchAllDone: {areaId: 2, includePending: true}}]
    },
    replayable: true,
    steps: [
      {
        id: 'c3_05_1',
        type: 'narrate',
        text: '洞窟の最奥にそびえる「沈黙の結晶柱」。その表面には、かつて誰かに大切にされた思い出の残響と、静かに眠るユメルの層が重なっていた。'
      },
      {
        id: 'c3_05_2',
        type: 'say',
        speaker: 'ティティ',
        portrait: 'titi-thoughtful',
        text: '「夢がなくなったわけじゃない。それなのに、必要な場所へ届いていないんだ。」'
      },
      {
        id: 'c3_05_choice',
        type: 'choice',
        choiceKey: 'ch3_storage_view',
        speaker: 'ティティ',
        portrait: 'titi-thoughtful',
        text: '結晶柱に封じられた光を前に、ティティは「守ること」と「めぐらせること」の意味を考えた。',
        options: [
          {id: 'preserve', label: '過去の思い出を壊さず守り残すことも、やっぱり大切だよね', goto: 'c3_05_br_a', setFlag: {key: 'ch3StorageView', value: 'preserve'}},
          {id: 'circulate', label: '溜め込むだけじゃなく、今の世界へ光をめぐらせてあげたい', goto: 'c3_05_br_b', setFlag: {key: 'ch3StorageView', value: 'circulate'}}
        ]
      },
      {
        id: 'c3_05_br_a',
        type: 'say',
        speaker: 'ティティ',
        portrait: 'titi',
        text: '「うん……おばあちゃんがここへ避難させた思い出の欠片まで、むやみにほどくわけにはいかないよね。記憶の響きはちゃんと残したままにする方法を考えよう。」'
      },
      {id: 'c3_05_j1', type: 'goto', target: 'c3_05_3'},
      {
        id: 'c3_05_br_b',
        type: 'say',
        speaker: 'ティティ',
        portrait: 'titi-determined',
        text: '「そうだよね。光がここに留まり続けたら、森や雲海がもう一度寂しくなってしまう。思い出を傷つけずに、流れだけをそっと外へ開いてあげよう。」'
      },
      {
        id: 'c3_05_3',
        type: 'say',
        speaker: 'ティティ',
        portrait: 'titi',
        text: '「それに、思い出そのものを燃やして使うわけじゃない。結晶に残った記憶の響きはそのまま大切に守りながら、あふれたユメルの光だけを穏やかに循環へ戻せばいいんだね。」'
      },
      {
        id: 'c3_05_4',
        type: 'narrate',
        text: '記憶の保存と、エネルギーの循環は別のものだ。過去を壊さずに未来へ光を渡す――その確かな手応えを胸に、ティティは結晶柱の修復へ向き合った。'
      },
      {id: 'c3_05_fin', type: 'end'}
    ]
  },

  {
    id: 'ch3_06_pillar_repair_reserved',
    chapterId: 'ch3',
    order: 6,
    title: '結晶柱に返る脈動',
    category: 'main',
    required: false,
    priority: 88,
    areaId: 2,
    nodeId: 'goal',
    locationLabel: 'ジュエルクリスタル洞窟・沈黙の結晶柱',
    defaultBg: 'area-2',
    bgm: 'map',
    allowedScreens: ['map'],
    triggers: ['explore'],
    conditions: {tripArea: 2, areaNotDone: 2, justRepairedProvisional: true},
    preferredSkills: ['発光', '魔法操作', '怪力'],
    replayable: true,
    steps: [
      {
        id: 'c3_06_1',
        type: 'narrate',
        fx: 'sparkle',
        se: 'magic',
        pet: '$helper',
        text: '光の結晶を柱の受座へはめ込み、{{helper.name}}とともに放出経路の弁をそっと緩めると、透き通った青い光が柱の内部をゆっくりと巡り始めた。'
      },
      {
        id: 'c3_06_2',
        type: 'say',
        speaker: 'ティティ',
        portrait: 'titi-smile',
        pet: '$helper',
        text: '「うまく流れ始めたよ！ この安定した調律を工房へ持ち帰って仕上げようね。」'
      },
      {id: 'c3_06_fin', type: 'end'}
    ]
  },

  {
    id: 'ch3_07_cavern_restored',
    chapterId: 'ch3',
    order: 7,
    title: 'ガラス玉みたいな輝き',
    category: 'main',
    required: true,
    priority: 95,
    areaId: 2,
    locationLabel: 'ジュエルクリスタル洞窟・星屑工房',
    defaultBg: 'area-2',
    bgm: 'lab',
    allowedScreens: ['lab'],
    triggers: ['returnLab'],
    conditions: {justRestoredArea: 2},
    replayable: true,
    steps: [
      {
        id: 'c3_07_1',
        type: 'narrate',
        bg: 'area-2',
        fx: 'sparkle',
        se: 'goal',
        text: '沈黙の結晶柱の正式修復が完了し、洞窟いっぱいに柔らかな光が満ち渡った。記憶を傷つけることなく、穏やかなユメルの流れが地底から溢れ出していく。'
      },
      {
        id: 'c3_07_2',
        type: 'say',
        speaker: 'ティティ',
        portrait: 'titi-smile',
        pet: '$leader',
        text: '「どの結晶も、昔だれかが大切にしたガラス玉みたい。」'
      },
      {
        id: 'c3_07_3',
        type: 'say',
        speaker: 'ティティ',
        portrait: 'titi',
        bg: 'scene-lab',
        text: '「森で生まれ、雲海をわたり、洞窟で蓄えられた夢の光……。次は地下の水脈を通って『人魚のソーダ湖』へ流れ込んでいるみたいだね。」'
      },
      {
        id: 'c3_07_4',
        type: 'say',
        speaker: 'ティティ',
        portrait: 'titi-determined',
        text: '「違う性質の夢が湖でどうやって響き合っているのか、見に行ってみよう。」'
      },
      {id: 'c3_07_fin', type: 'end'}
    ]
  },

  /* ========================================================================
     第4章「ふたつの夢が響く湖」 (ch4 — Area 3: 人魚のソーダ湖 — 7 events)
     ======================================================================== */
  {
    id: 'ch4_01_lake_arrival',
    chapterId: 'ch4',
    order: 1,
    title: '泡の浜辺の静けさ',
    category: 'main',
    required: true,
    priority: 85,
    areaId: 3,
    nodeId: 'start',
    locationLabel: '人魚のソーダ湖・泡の浜辺',
    defaultBg: 'area-3',
    bgm: 'map',
    allowedScreens: ['map'],
    triggers: ['depart'],
    conditions: {tripArea: 3, areaNotDone: 3},
    replayable: true,
    steps: [
      {
        id: 'c4_01_1',
        type: 'narrate',
        bg: 'area-3',
        text: '真珠色の小さな泡が波打ち際ではじける「人魚のソーダ湖」。澄んだ水底からは、かつての歌の切れ端のような音が、ぽつん、ぽつんと浮かび上がっては消えていた。'
      },
      {
        id: 'c4_01_2',
        type: 'say',
        speaker: 'ティティ',
        portrait: 'titi-explore',
        pet: '$leader',
        text: '「きれいな湖……。でも、波の音が少し寂しいね。それぞれの音がばらばらに鳴っていて、まだ和音になっていないみたい。」'
      },
      {id: 'c4_01_fin', type: 'end'}
    ]
  },

  {
    id: 'ch4_02_quiet_waters',
    chapterId: 'ch4',
    order: 2,
    title: '水中の機構と途切れた旋律',
    category: 'main',
    required: true,
    priority: 80,
    areaId: 3,
    nodeId: 'dive',
    locationLabel: '人魚のソーダ湖',
    defaultBg: 'area-3',
    bgm: 'map',
    allowedScreens: ['map'],
    triggers: ['explore'],
    conditions: {
      tripArea: 3,
      areaNotDone: 3,
      anyOf: [{tripAt: ['gather', 'dive', 'wild']}, {researchHas: {areaId: 3, id: 'lake-depth', includePending: true}}]
    },
    preferredSkills: ['水泳', '歌唱'],
    replayable: true,
    steps: [
      {
        id: 'c4_02_1',
        type: 'observe',
        portrait: 'titi',
        pet: '$helper',
        text: '浅瀬から水中の共鳴管を調べると、一つひとつの貝殻や水流機構は健在なのに、音同士を受け渡す調律板が沈黙していた。'
      },
      {
        id: 'c4_02_2',
        type: 'say',
        speaker: 'ティティ',
        portrait: 'titi',
        text: '「ここでは、森の夢も、雲の夢も、洞窟の夢も、ぜんぶ違う音色になって混ざり合うんだね。水中の仕組みと貝殻の響き、両方から調べてみよう。」'
      },
      {id: 'c4_02_fin', type: 'end'}
    ]
  },

  {
    id: 'ch4_03_shell_resonance_study',
    chapterId: 'ch4',
    order: 3,
    title: '貝殻が伝える共鳴',
    category: 'main',
    required: true,
    priority: 81,
    areaId: 3,
    nodeId: 'wild',
    locationLabel: '人魚のソーダ湖・人魚の回廊',
    defaultBg: 'area-3',
    bgm: 'map',
    allowedScreens: ['map'],
    triggers: ['explore'],
    conditions: {
      tripArea: 3,
      areaNotDone: 3,
      anyOf: [{researchHas: {areaId: 3, id: 'lake-song', includePending: true}}, {tripAt: 'wild'}]
    },
    preferredSkills: ['歌唱', '水泳'],
    replayable: true,
    steps: [
      {
        id: 'c4_03_1',
        type: 'narrate',
        pet: '$helper',
        se: 'care',
        text: '{{helper.name}}が水辺の貝殻へ応えるように力を響かせると、離れた場所の泡がわずかに震え、思いがけない柔らかな和音が湖面を渡った。'
      },
      {
        id: 'c4_03_2',
        type: 'say',
        speaker: 'ティティ',
        portrait: 'titi-surprised',
        pet: '$helper',
        text: '「聴こえた……！ 同じ音を重ねるんじゃなくて、違う高さや違う得意分野が合わさったとき、湖が応えてくれるんだね。」'
      },
      {id: 'c4_03_fin', type: 'end'}
    ]
  },

  {
    id: 'ch4_04_symbiosis_research',
    chapterId: 'ch4',
    order: 4,
    title: '生命共生研究のはじまり',
    category: 'main',
    required: true,
    priority: 83,
    areaId: 3,
    nodeId: 'goal',
    locationLabel: '人魚のソーダ湖',
    defaultBg: 'area-3',
    bgm: 'salon',
    allowedScreens: ['map'],
    triggers: ['explore', 'move'],
    conditions: {
      tripArea: 3,
      areaNotDone: 3,
      anyOf: [{researchAllDone: {areaId: 3, includePending: true}}, {tripAt: 'goal'}]
    },
    preferredSkills: ['歌唱', '水泳'],
    replayable: true,
    steps: [
      {
        id: 'c4_04_1',
        type: 'say',
        speaker: 'ティティ',
        portrait: 'titi-smile',
        pet: '$helper',
        text: '「ひとつの歌だけでは届かなかった場所に、違う音が重なると響くんだね。」'
      },
      {
        id: 'c4_04_friend',
        type: 'observe',
        when: {simRelationship: {minAffinity: 55}},
        pet: '$friendA',
        text: '星屑工房で{{friendPair.petA.name}}と{{friendPair.petB.name}}が自然と寄り添い、「{{friendPair.label}}」になっていった日々を、ティティはふと思い出した。'
      },
      {
        id: 'c4_04_common_note',
        type: 'observe',
        when: {not: {simRelationship: {minAffinity: 55}}},
        pet: '$leader',
        text: 'これまでに出会った仲間たちが、それぞれ違う属性や能力を持ちながら探索を支え合ってきた記憶が、湖の旋律と重なって見えた。'
      },
      {
        id: 'c4_04_2',
        type: 'say',
        speaker: 'ティティ',
        portrait: 'titi-determined',
        text: '「同じ形に変える必要なんてないんだ。違う個性を持つ生命同士や、生命と環境が響き合って新しい夢を生む――これを、わたし自身の研究『生命共生研究』として記録していきたいな。」'
      },
      {id: 'c4_04_fin', type: 'end'}
    ]
  },

  {
    id: 'ch4_05_tuning_trace',
    chapterId: 'ch4',
    order: 5,
    title: '大規模調律の痕跡',
    category: 'main',
    required: true,
    priority: 84,
    areaId: 3,
    nodeId: 'goal',
    locationLabel: '人魚のソーダ湖・貝殻の舞台',
    defaultBg: 'area-3',
    bgm: 'ritual',
    allowedScreens: ['map'],
    triggers: ['explore', 'move'],
    requires: ['ch4_04_symbiosis_research'],
    conditions: {tripArea: 3, areaNotDone: 3},
    replayable: true,
    steps: [
      {
        id: 'c4_05_1',
        type: 'narrate',
        prop: 'item-celestia-journal',
        text: '貝殻の舞台の裏側にある防水筒から、かつての観測記録が見つかった。そこには、老朽化だけでは説明できない大きな出来事の痕跡が記されていた。'
      },
      {
        id: 'c4_05_2',
        type: 'journal',
        title: '湖畔の観測記録（セレスティアの筆跡）',
        prop: 'item-celestia-journal',
        se: 'page',
        text: '「世界全体の夢の経路に対する大規模な遮断調律の直後、ソーダ湖の共鳴機能が急速に低下した。流出は抑えられたが、異なる夢が交差する流れを止めた代償はあまりに大きい。詳細は月うさぎの花園の記録へ保管する。」'
      },
      {
        id: 'c4_05_3',
        type: 'say',
        speaker: 'ティティ',
        portrait: 'titi-thoughtful',
        prop: null,
        text: '「大規模な遮断調律……？ 洞窟で見た老朽化だけじゃなくて、誰かが意図的に流れを止めた時期があったんだ。おばあちゃんがそれを知っていて、花園に記録を残したのなら……。」'
      },
      {
        id: 'c4_05_4',
        type: 'say',
        speaker: 'ティティ',
        portrait: 'titi',
        text: '「決めつけずに、ちゃんと確かめよう。まずはこの湖の貝殻の舞台を直して、歌を戻してあげなくちゃ。」'
      },
      {id: 'c4_05_fin', type: 'end'}
    ]
  },

  {
    id: 'ch4_06_stage_repair_reserved',
    chapterId: 'ch4',
    order: 6,
    title: 'よみがえる水辺の和音',
    category: 'main',
    required: false,
    priority: 88,
    areaId: 3,
    nodeId: 'goal',
    locationLabel: '人魚のソーダ湖・貝殻の舞台',
    defaultBg: 'area-3',
    bgm: 'map',
    allowedScreens: ['map'],
    triggers: ['explore'],
    conditions: {tripArea: 3, areaNotDone: 3, justRepairedProvisional: true},
    preferredSkills: ['歌唱', '水泳'],
    replayable: true,
    steps: [
      {
        id: 'c4_06_1',
        type: 'narrate',
        fx: 'sparkle',
        se: 'magic',
        pet: '$helper',
        text: '歌う貝殻と真珠を舞台へ戻し、{{helper.name}}が澄んだ響きを重ねると、湖面の泡が一斉に軽やかなリズムを刻み始めた。'
      },
      {
        id: 'c4_06_2',
        type: 'say',
        speaker: 'ティティ',
        portrait: 'titi-smile',
        pet: '$helper',
        text: '「きれいな和音……！ 無事に星屑工房へ帰って、この共鳴をちゃんと定着させようね。」'
      },
      {id: 'c4_06_fin', type: 'end'}
    ]
  },

  {
    id: 'ch4_07_lake_restored',
    chapterId: 'ch4',
    order: 7,
    title: '湖ぜんぶの合唱',
    category: 'main',
    required: true,
    priority: 95,
    areaId: 3,
    locationLabel: '人魚のソーダ湖・星屑工房',
    defaultBg: 'area-3',
    bgm: 'lab',
    allowedScreens: ['lab'],
    triggers: ['returnLab'],
    conditions: {justRestoredArea: 3},
    replayable: true,
    steps: [
      {
        id: 'c4_07_1',
        type: 'narrate',
        bg: 'area-3',
        fx: 'sparkle',
        se: 'goal',
        text: '貝殻の舞台が正式に復旧し、異なる属性の夢が美しい和音となって湖一帯へ広がっていった。'
      },
      {
        id: 'c4_07_2',
        type: 'say',
        speaker: 'ティティ',
        portrait: 'titi-smile',
        pet: '$leader',
        text: '「沈んだ玩具の歌に合わせて、湖ぜんぶが歌ってる。」'
      },
      {
        id: 'c4_07_3',
        type: 'say',
        speaker: 'ティティ',
        portrait: 'titi',
        bg: 'scene-lab',
        text: '「次は『月うさぎの花園』……。おばあちゃんが記録を残した、月光花と記憶の場所だね。夜にしか開かない花もあるみたいだから、時間帯にも気をつけて調べに行こう。」'
      },
      {id: 'c4_07_fin', type: 'end'}
    ]
  },

  /* ========================================================================
     第5章「月時計と祖母の手紙」 (ch5 — Area 4: 月うさぎの花園 — 8 events)
     ======================================================================== */
  {
    id: 'ch5_01_garden_arrival',
    chapterId: 'ch5',
    order: 1,
    title: '月桂樹の門をくぐって',
    category: 'main',
    required: true,
    priority: 85,
    areaId: 4,
    nodeId: 'start',
    locationLabel: '月うさぎの花園・月桂樹の門',
    defaultBg: 'area-4',
    bgm: 'ritual',
    allowedScreens: ['map'],
    triggers: ['depart'],
    conditions: {tripArea: 4, areaNotDone: 4},
    replayable: true,
    steps: [
      {
        id: 'c5_01_1',
        type: 'narrate',
        bg: 'area-4',
        text: '静かな銀色の光が漂う「月うさぎの花園」。ここは過去の夢の残響をそっと宿し、時の巡りに合わせて世界へ受け渡す場所だ。'
      },
      {
        id: 'c5_01_2',
        type: 'say',
        speaker: 'ティティ',
        portrait: 'titi',
        pet: '$leader',
        text: '「空気がとても澄んでるね……。月光花は夜に開くって記録にあったから、昼と夜の違いもよく観察しよう、{{leader.name}}。」'
      },
      {id: 'c5_01_fin', type: 'end'}
    ]
  },

  {
    id: 'ch5_02_moonflowers_and_night',
    chapterId: 'ch5',
    order: 2,
    title: '月光花と夜の記憶',
    category: 'main',
    required: true,
    priority: 80,
    areaId: 4,
    nodeId: 'gather',
    locationLabel: '月うさぎの花園・まどろみ花壇',
    defaultBg: 'area-4',
    bgm: 'ritual',
    allowedScreens: ['map'],
    triggers: ['explore'],
    conditions: {
      tripArea: 4,
      areaNotDone: 4,
      anyOf: [{tripAt: ['gather', 'gate', 'wild']}, {phaseIs: 2}]
    },
    preferredSkills: ['夢占い', '発光'],
    replayable: true,
    steps: [
      {
        id: 'c5_02_1',
        type: 'observe',
        portrait: 'titi',
        pet: '$helper',
        text: '花壇に咲く月光花のつぼみは、夜の気配を帯びたときにだけ淡く開き、古い夢の欠片――「夢の残響」を露のように宿す。'
      },
      {
        id: 'c5_02_2',
        type: 'say',
        speaker: 'ティティ',
        portrait: 'titi',
        text: '「夢占いの力で読み取れるのは、未来の予言じゃなくて、ここに残っている過去の夢の気配や今の流れなんだね。月時計が止まっているせいで、その調律が乱れているみたい。」'
      },
      {id: 'c5_02_fin', type: 'end'}
    ]
  },

  {
    id: 'ch5_03_moonclock_structure',
    chapterId: 'ch5',
    order: 3,
    title: '止まった月時計の構造',
    category: 'main',
    required: true,
    priority: 81,
    areaId: 4,
    nodeId: 'goal',
    locationLabel: '月うさぎの花園・止まった月時計',
    defaultBg: 'area-4',
    bgm: 'ritual',
    allowedScreens: ['map'],
    triggers: ['explore', 'move'],
    conditions: {
      tripArea: 4,
      areaNotDone: 4,
      anyOf: [{researchHas: {areaId: 4, id: 'garden-clock', includePending: true}}, {tripAt: 'goal'}]
    },
    replayable: true,
    steps: [
      {
        id: 'c5_03_1',
        type: 'narrate',
        text: '花園の奥に立つ大きな月時計。その文字盤の針は、星屑工房のハートの魔法鍵と寸分違わぬ溝を持つ鍵穴の前でぴたりと止まっていた。'
      },
      {
        id: 'c5_03_2',
        type: 'say',
        speaker: 'ティティ',
        portrait: 'titi-surprised',
        se: 'slot',
        text: '「この鍵穴……わたしが持っているハートの魔法鍵と、ぴったり同じ形だ。おばあちゃんは、ここへもこの鍵で来ていたんだね……。」'
      },
      {id: 'c5_03_fin', type: 'end'}
    ]
  },

  {
    id: 'ch5_04_celestia_dream_echo',
    chapterId: 'ch5',
    order: 4,
    title: '月光に浮かぶ夢の残響',
    category: 'main',
    required: true,
    priority: 86,
    areaId: 4,
    nodeId: 'goal',
    locationLabel: '月うさぎの花園',
    defaultBg: 'area-4',
    bgm: 'ritual',
    allowedScreens: ['map'],
    triggers: ['explore'],
    conditions: {
      tripArea: 4,
      areaNotDone: 4,
      anyOf: [{researchHas: {areaId: 4, id: 'garden-dream', includePending: true}}, {researchAllDone: {areaId: 4, includePending: true}}]
    },
    replayable: true,
    chainNext: 'ch5_05_truth_of_great_seal',
    steps: [
      {
        id: 'c5_04_1',
        type: 'narrate',
        fx: 'moonlight',
        se: 'magic',
        text: '夜の夢の記録を読み取った瞬間、月光花の露が淡く光り、空中に懐かしい声の断片がふわりと浮かび上がった。それは生きた霊魂ではなく、かつてこの場に刻まれた「夢の残響」だった。'
      },
      {
        id: 'c5_04_2',
        type: 'say',
        speaker: 'セレスティアの夢の残響',
        portraitRight: 'celestia-echo',
        portraitRightName: 'セレスティア（夢の残響）',
        echoRight: true,
        text: '「……この子たちがもう一度夢を失わないように、今は流れを止めるしかない。」'
      },
      {
        id: 'c5_04_3',
        type: 'say',
        speaker: 'ティティ',
        portrait: 'titi-surprised',
        portraitRight: 'celestia-echo',
        echoRight: true,
        text: '「おばあちゃん……！？ ううん、これは過去の記憶が残した『残響』……。あのとき、おばあちゃんがひとりで呟いた言葉なんだ。」'
      },
      {
        id: 'c5_04_4',
        type: 'say',
        speaker: 'セレスティアの夢の残響',
        portraitRight: 'celestia-echo',
        echoRight: true,
        text: '「……ごめんね。閉じてしまえば、新しい夢が育ちにくくなることも分かっている。けれど、消えてしまうよりは……。流れを戻せる方法を、必ず見つけなければ。」'
      },
      {
        id: 'c5_04_5',
        type: 'narrate',
        portraitRight: null,
        text: '銀色の光の粒は、問いかけに応えることなく静かに花びらへ溶けていった。ただ、その震える声の奥にあった切実な願いだけが、ティティの胸に重く残った。'
      },
      {id: 'c5_04_fin', type: 'end'}
    ]
  },

  {
    id: 'ch5_05_truth_of_great_seal',
    chapterId: 'ch5',
    order: 5,
    title: '大封夢の真相',
    category: 'main',
    required: true,
    priority: 85,
    areaId: 4,
    locationLabel: '月うさぎの花園',
    defaultBg: 'event-great-seal',
    bgm: 'ritual',
    allowedScreens: ['map', 'story'],
    triggers: ['chain'],
    requires: ['ch5_04_celestia_dream_echo'],
    conditions: {areaNotDone: 4},
    replayable: true,
    chainNext: 'ch5_06_titi_conflict',
    steps: [
      {
        id: 'c5_05_1',
        type: 'narrate',
        bg: 'event-great-seal',
        prop: 'item-celestia-journal',
        text: '残響の言葉と、月時計の基部に収められていた研究記録を照らし合わせたとき、これまで点と点だった謎が一本の線につながった。'
      },
      {
        id: 'c5_05_2',
        type: 'journal',
        title: 'セレスティアの記録：大封夢について',
        portraitRight: 'celestia-portrait',
        portraitRightName: 'セレスティア（研究時代の記録）',
        se: 'page',
        text: '「老朽化した循環機構からユメルが急激に流出し、忘れられた玩具やトイメルの夢の核が次々と弱まった。緊急の保全措置として、わたしはハートの魔法鍵で各地域の循環経路を閉じた――『大封夢』である。」'
      },
      {
        id: 'c5_05_3',
        type: 'journal',
        title: 'セレスティアの記録（続き）',
        portraitRight: 'celestia-portrait',
        text: '「この処置で、失われかけた多くの夢を守り留めることができた。しかし封鎖が長引くにつれ、世界全体の夢の生成と共鳴が衰えていった。装置を直すだけでは足りない。完全な再生方法を確立する前に、わたしの時間の方が尽きようとしている。」'
      },
      {
        id: 'c5_05_4',
        type: 'say',
        speaker: 'ティティ',
        portrait: 'titi-thoughtful',
        portraitRight: null,
        prop: null,
        text: '「世界の夢の流れを止めたのは……おばあちゃんだったんだ。でも、世界を壊したかったんじゃない。消えそうだった玩具やトイメルたちを守るために、苦渋の決断をしたんだね……。」'
      },
      {id: 'c5_05_fin', type: 'end'}
    ]
  },

  {
    id: 'ch5_06_titi_conflict',
    chapterId: 'ch5',
    order: 6,
    title: '守りたい気持ちと、ひらく勇気',
    category: 'main',
    required: true,
    priority: 84,
    areaId: 4,
    locationLabel: '月うさぎの花園',
    defaultBg: 'area-4',
    bgm: 'salon',
    allowedScreens: ['map', 'story'],
    triggers: ['chain'],
    requires: ['ch5_05_truth_of_great_seal'],
    conditions: {areaNotDone: 4},
    replayable: true,
    steps: [
      {
        id: 'c5_06_1',
        type: 'narrate',
        bg: 'area-4',
        pet: '$leader',
        text: 'ティティは胸元のハートの魔法鍵をそっと握りしめた。静かに寄り添う{{leader.name}}の温もりが、かえって胸をぎゅっと締め付ける。'
      },
      {
        id: 'c5_06_2',
        type: 'say',
        speaker: 'ティティ',
        portrait: 'titi-thoughtful',
        pet: '$leader',
        text: '「正直、おばあちゃんの気持ち、すごく分かるんだよ……。もし目の前で{{leader.name}}たちの光が消えそうになったら、わたしだって必死に閉じ込めてでも守りたくなっちゃうかもしれない。」'
      },
      {
        id: 'c5_06_3',
        type: 'choice',
        choiceKey: 'ch5_titi_reflection',
        speaker: 'ティティ',
        portrait: 'titi-thoughtful',
        text: 'だからこそ、ティティは自分自身の答えを探した。',
        options: [
          {id: 'empathy', label: 'おばあちゃんが守ってくれたから、今こうして仲間たちと出会えた', goto: 'c5_06_br_a', setFlag: {key: 'ch5Reflection', value: 'empathy'}},
          {id: 'forward', label: '閉じ込めるだけじゃない、新しい守り方をわたしたちで見つけたい', goto: 'c5_06_br_b', setFlag: {key: 'ch5Reflection', value: 'forward'}}
        ]
      },
      {
        id: 'c5_06_br_a',
        type: 'say',
        speaker: 'ティティ',
        portrait: 'titi',
        text: '「うん……あのときおばあちゃんが必死に繋ぎ止めてくれた夢があったから、いま星屑工房のあの子たちは目を覚ませた。その優しさを否定したくはないよ。」'
      },
      {id: 'c5_06_j1', type: 'goto', target: 'c5_06_end'},
      {
        id: 'c5_06_br_b',
        type: 'say',
        speaker: 'ティティ',
        portrait: 'titi-determined',
        text: '「大切にすることと、自由に生きられることは、きっと両立できるはず。森でも、雲海でも、洞窟でも、湖でも、仲間たちがそれを教えてくれたから。」'
      },
      {
        id: 'c5_06_end',
        type: 'say',
        speaker: 'ティティ',
        portrait: 'titi-determined',
        pet: '$leader',
        text: '「月時計を直して、おばあちゃんが残した『再生研究』の続きを読もう。手紙で『自分で決めていい』って言ってくれたから……これは、わたしが選ぶ研究だよ。」'
      },
      {id: 'c5_06_fin', type: 'end'}
    ]
  },

  {
    id: 'ch5_07_moonclock_repair_reserved',
    chapterId: 'ch5',
    order: 7,
    title: '動き出した月の針',
    category: 'main',
    required: false,
    priority: 88,
    areaId: 4,
    nodeId: 'goal',
    locationLabel: '月うさぎの花園・止まった月時計',
    defaultBg: 'area-4',
    bgm: 'ritual',
    allowedScreens: ['map'],
    triggers: ['explore'],
    conditions: {tripArea: 4, areaNotDone: 4, justRepairedProvisional: true},
    preferredSkills: ['夢占い', '魔法操作', '発光'],
    replayable: true,
    steps: [
      {
        id: 'c5_07_1',
        type: 'narrate',
        fx: 'moonlight',
        se: 'magic',
        pet: '$helper',
        text: '月光花と夜の雫を盤面へ捧げ、{{helper.name}}と力を合わせてハートの魔法鍵を回すと、止まっていた月時計の針が澄んだ鐘の音とともに動き出した。'
      },
      {
        id: 'c5_07_2',
        type: 'say',
        speaker: 'ティティ',
        portrait: 'titi-smile',
        pet: '$helper',
        text: '「鍵の光と花園の月光が溶け合ってる……。急いで工房へ戻って、月時計の記録を完成させよう！」'
      },
      {id: 'c5_07_fin', type: 'end'}
    ]
  },

  {
    id: 'ch5_08_garden_restored',
    chapterId: 'ch5',
    order: 8,
    title: '鍵と同じ光、最後の目的地',
    category: 'main',
    required: true,
    priority: 95,
    areaId: 4,
    locationLabel: '月うさぎの花園・星屑工房',
    defaultBg: 'area-4',
    bgm: 'lab',
    allowedScreens: ['lab'],
    triggers: ['returnLab'],
    conditions: {justRestoredArea: 4},
    replayable: true,
    steps: [
      {
        id: 'c5_08_1',
        type: 'narrate',
        bg: 'area-4',
        fx: 'moonlight',
        se: 'goal',
        text: '月時計の正式修復が完了し、月うさぎの花園に穏やかな時間の巡りが戻った。乱れていた夢の残響が静かに整い、封印されていた再生研究の索引が開かれる。'
      },
      {
        id: 'c5_08_2',
        type: 'say',
        speaker: 'ティティ',
        portrait: 'titi-smile',
        pet: '$leader',
        text: '「花の中の夢が目を覚ました。研究所の鍵と同じ光だね。」'
      },
      {
        id: 'c5_08_3',
        type: 'say',
        speaker: 'ティティ',
        portrait: 'titi-determined',
        bg: 'scene-lab',
        text: '「五つの地域の局所的な修復がそろった今なら、中枢調律装置を安全に再起動できるかもしれない……。最後の場所は『忘れられた夢の遊園地』。」'
      },
      {
        id: 'c5_08_4',
        type: 'say',
        speaker: 'ティティ',
        portrait: 'titi-determined',
        pet: '$leader',
        text: '「おばあちゃんの研究を引き継ぐだけじゃない。わたしたちが見つけてきた生命の力を信じて、世界の夢の循環をもう一度つなごう！」'
      },
      {id: 'c5_08_fin', type: 'end'}
    ]
  }
];
