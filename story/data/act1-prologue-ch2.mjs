/* ==========================================================================
   MAIN STORY ACT 1: PROLOGUE (Ch.0), CHAPTER 1, CHAPTER 2 — 19 EVENTS
   - Canonical world: ユメリア / ユメル / 星屑工房 / ティティ・メルレット /
     セレスティア・メルレット
   - Preserves existing opening lines and formal area restoration lines.
   - Zero placeholders; full literary Japanese scripts.
   ========================================================================== */

export const ACT1_EVENTS = [
  /* ========================================================================
     序章「ちいさな鍵と眠る玩具」 (ch0 — 7 events)
     ======================================================================== */
  {
    id: 'ch0_01_grandmothers_letter',
    chapterId: 'ch0',
    order: 1,
    title: '祖母の手紙とハートの鍵',
    category: 'main',
    required: true,
    priority: 100,
    areaId: null,
    locationLabel: '星屑工房の前・夕暮れの小道',
    defaultBg: 'event-opening',
    bgm: 'title',
    allowedScreens: ['opening'],
    triggers: ['opening'],
    conditions: {stage: 'opening'},
    replayable: true,
    chainNext: 'ch0_02_workshop_door',
    steps: [
      {
        id: 'c0_01_1',
        type: 'narrate',
        bg: 'event-opening',
        prop: 'item-celestia-letter',
        text: '一年ほど前、優しかった祖母・セレスティアが穏やかに旅立ったあと、ティティの手元には一通の封書と、小さなハートの魔法鍵が残された。'
      },
      {
        id: 'c0_01_2',
        type: 'say',
        speaker: 'ティティ',
        portrait: 'titi',
        prop: 'item-celestia-letter',
        text: '「おばあちゃんが昔話してくれた、おもちゃと夢の世界……。本当に、この鍵で開く扉があるんだね。」'
      },
      {
        id: 'c0_01_3',
        type: 'letter',
        title: 'セレスティアからの手紙',
        prop: 'item-celestia-letter',
        se: 'page',
        text: '「ティティへ。\nもし古い玩具の修理を続けたいと思うなら、この鍵で工房を訪ねてみてください。\nそこには、まだ誰かに見つけてもらうのを待っている小さな夢があります。\n研究を続けるかどうかは、あなた自身が決めて構いません。\nあなたが大切にしたいと思えるものを、あなたの目で選んでね。　――セレスティア」'
      },
      {
        id: 'c0_01_4',
        type: 'choice',
        choiceKey: 'ch0_visit_motive',
        speaker: 'ティティ',
        portrait: 'titi',
        text: '鍵を握りしめながら、ティティは胸の奥の気持ちを確かめた。',
        options: [
          {id: 'stories', label: 'おばあちゃんのおとぎ話の続きを、自分の目で見てみたい', goto: 'c0_01_br_a', setFlag: {key: 'prologueMotive', value: 'stories'}},
          {id: 'repair', label: '眠ったままのおもちゃを、もう一度やさしく直してあげたい', goto: 'c0_01_br_b', setFlag: {key: 'prologueMotive', value: 'repair'}}
        ]
      },
      {
        id: 'c0_01_br_a',
        type: 'say',
        speaker: 'ティティ',
        portrait: 'titi-smile',
        text: '「小さいころ何度も聞かせてくれた、星屑の工房のお話。きっと、まだ知らない景色がこの先にある気がするんだ。」'
      },
      {id: 'c0_01_jmp_a', type: 'goto', target: 'c0_01_end'},
      {
        id: 'c0_01_br_b',
        type: 'say',
        speaker: 'ティティ',
        portrait: 'titi-smile',
        text: '「ほころびた縫い目や止まったぜんまいを直すたび、おもちゃが少しほっとした顔をする気がして……。その続きを、ここで確かめたいな。」'
      },
      {
        id: 'c0_01_end',
        type: 'narrate',
        prop: null,
        text: '古い木扉の鍵穴へハートの魔法鍵を差し込むと、柔らかな星明かりが隙間からこぼれ出した。'
      },
      {id: 'c0_01_fin', type: 'end'}
    ]
  },

  {
    id: 'ch0_02_workshop_door',
    chapterId: 'ch0',
    order: 2,
    title: '星屑工房の扉',
    category: 'main',
    required: true,
    priority: 99,
    areaId: null,
    locationLabel: '星屑工房',
    defaultBg: 'event-opening',
    bgm: 'title',
    allowedScreens: ['opening', 'story'],
    triggers: ['chain'],
    requires: ['ch0_01_grandmothers_letter'],
    conditions: {stage: 'opening'},
    replayable: true,
    chainNext: 'ch0_03_three_sleeping_toys',
    steps: [
      {
        id: 'c0_02_1',
        type: 'say',
        speaker: 'ティティ',
        portrait: 'titi',
        se: 'magic',
        fx: 'sparkle',
        text: '「ここが、受け継いだ研究所……。まだ、ランプが灯ってる。」'
      },
      {
        id: 'c0_02_2',
        type: 'narrate',
        text: '星明かりの下、ティティはハートの魔法鍵で扉を開けた。現実の街の静けさとは違う、甘い星屑の匂いと柔らかな光が満ちている。'
      },
      {
        id: 'c0_02_3',
        type: 'say',
        speaker: 'ティティ',
        portrait: 'titi-surprised',
        bg: 'scene-lab',
        text: '「すごい……外から見たときよりずっと広いよ。窓の向こうに、見たこともない色の森や雲が見える……！」'
      },
      {
        id: 'c0_02_4',
        type: 'narrate',
        text: '棚にはアンティークの裁縫道具、ぜんまい回し、星砂の小瓶が丁寧に並べられていた。誰かが戻ってくる日を待っていたかのように、工房は静かに息づいている。'
      },
      {id: 'c0_02_fin', type: 'end'}
    ]
  },

  {
    id: 'ch0_03_three_sleeping_toys',
    chapterId: 'ch0',
    order: 3,
    title: '眠る三つの玩具と研究記録',
    category: 'main',
    required: true,
    priority: 98,
    areaId: null,
    locationLabel: '星屑工房・研究机',
    defaultBg: 'scene-lab',
    bgm: 'title',
    allowedScreens: ['opening', 'story'],
    triggers: ['chain'],
    requires: ['ch0_02_workshop_door'],
    conditions: {stage: 'opening'},
    replayable: true,
    steps: [
      {
        id: 'c0_03_1',
        type: 'say',
        speaker: 'ティティ',
        portrait: 'titi',
        prop: 'item-celestia-journal',
        se: 'page',
        text: '「『大切にされた玩具には夢の核が宿る』……前の研究者が残した記録だ。」'
      },
      {
        id: 'c0_03_2',
        type: 'journal',
        title: '星屑工房の基礎記録より',
        prop: 'item-celestia-journal',
        text: '「夢のエネルギー『ユメル』が穏やかに満ちるとき、大切にされた玩具の奥で眠る『夢の核』は、新しい生命――トイメルとして目を覚ます。修復とは過去へ閉じ込めることではなく、再び夢を歩めるよう手を添えることである。」'
      },
      {
        id: 'c0_03_3',
        type: 'narrate',
        prop: null,
        text: '机には小さな玩具が三つ――うさぎのぬいぐるみ、ぜんまい仕掛けの小犬、小さなクマのオルゴール。夢の光が弱まり、どの玩具も深く眠っている。'
      },
      {
        id: 'c0_03_4',
        type: 'say',
        speaker: 'ティティ',
        portrait: 'titi-smile',
        se: 'slot',
        text: '「まずは一つ、傷を直してみよう。きみたちと一緒なら、森の光も取り戻せるかも。」'
      },
      {
        id: 'c0_03_5',
        type: 'narrate',
        text: 'ティティが研究台に手を伸ばすと、胸元のハートの魔法鍵があたたかくなった。まずは最初に目覚めさせる玩具を一つ選ぼう。'
      },
      {id: 'c0_03_fin', type: 'end'}
    ]
  },

  {
    id: 'ch0_04_before_first_repair',
    chapterId: 'ch0',
    order: 4,
    title: '最初の玩具と研究台',
    category: 'main',
    required: true,
    priority: 95,
    areaId: null,
    locationLabel: '星屑工房・修復作業台',
    defaultBg: 'scene-lab',
    bgm: 'lab',
    allowedScreens: ['tutorial'],
    triggers: ['chooseConfirm'],
    conditions: {stage: 'tutorial'},
    replayable: true,
    steps: [
      {
        id: 'c0_04_1',
        type: 'narrate',
        pet: '$starterToy',
        text: 'ティティは選んだ{{starterToy.name}}を、やわらかな布を敷いた修復台の上へそっと置いた。'
      },
      {
        id: 'c0_04_br',
        type: 'branch',
        cases: [
          {when: {starterIs: 'por'}, goto: 'c0_04_por'},
          {when: {starterIs: 'pap'}, goto: 'c0_04_pap'},
          {when: {starterIs: 'mel'}, goto: 'c0_04_mel'}
        ],
        elseGoto: 'c0_04_por'
      },
      {
        id: 'c0_04_por',
        type: 'say',
        speaker: 'ティティ',
        portrait: 'titi',
        pet: '$starterToy',
        text: '「ほころんだ耳の縫い目を整えたら、きっと中から星みたいに小さな光が目を覚ますね。急がず、丁寧に直そう。」'
      },
      {id: 'c0_04_j1', type: 'goto', target: 'c0_04_common'},
      {
        id: 'c0_04_pap',
        type: 'say',
        speaker: 'ティティ',
        portrait: 'titi',
        pet: '$starterToy',
        text: '「小さな歯車に少し埃がたまっているみたい。羽ばたくみたいに軽やかに動けるよう、ぜんまいを整えてあげようね。」'
      },
      {id: 'c0_04_j2', type: 'goto', target: 'c0_04_common'},
      {
        id: 'c0_04_mel',
        type: 'say',
        speaker: 'ティティ',
        portrait: 'titi',
        pet: '$starterToy',
        text: '「オルゴールの櫛歯はちゃんと綺麗に残ってる。ほころびを直したら、きっと優しい音色がまた聴こえるよ。」'
      },
      {
        id: 'c0_04_common',
        type: 'say',
        speaker: 'ティティ',
        portrait: 'titi-smile',
        text: '「必要な素材は机の上にそろってる。傷を直したら、魔法の研究台で鍵を回してみよう。」'
      },
      {id: 'c0_04_fin', type: 'end'}
    ]
  },

  {
    id: 'ch0_05_first_awakening',
    chapterId: 'ch0',
    order: 5,
    title: 'はじめての目覚め',
    category: 'main',
    required: true,
    priority: 100,
    areaId: null,
    locationLabel: '星屑工房・魔法の研究台',
    defaultBg: 'scene-awaken',
    bgm: 'ritual',
    allowedScreens: ['lab', 'awaken'],
    triggers: ['awaken'],
    conditions: {justAwakenedStarter: true},
    replayable: true,
    chainNext: 'ch0_06_workshop_new_life',
    steps: [
      {
        id: 'c0_05_1',
        type: 'narrate',
        fx: 'sparkle',
        se: 'magic',
        pet: '$starter',
        text: '魔法陣の淡い光がほどけると、研究台の上で小さな影がゆっくりとまばたきをした。もうただの静止した玩具ではない――たしかな温もりと呼吸を持つ、新しい生命だった。'
      },
      {
        id: 'c0_05_br',
        type: 'branch',
        cases: [
          {when: {starterIs: 'por'}, goto: 'c0_05_por'},
          {when: {starterIs: 'pap'}, goto: 'c0_05_pap'},
          {when: {starterIs: 'mel'}, goto: 'c0_05_mel'}
        ],
        elseGoto: 'c0_05_por'
      },
      {
        id: 'c0_05_por',
        type: 'observe',
        portrait: 'titi-surprised',
        pet: '$starter',
        text: '{{starter.name}}は自分の耳先からこぼれた柔らかな星光に目を丸くし、不思議なものでも見るように何度も小さな前足を動かした。'
      },
      {
        id: 'c0_05_por_2',
        type: 'say',
        speaker: 'ティティ',
        portrait: 'titi-smile',
        pet: '$starter',
        text: '「わあ……ランプとは違う、あったかくて澄んだ光。きみ自身の中から生まれているんだね。」'
      },
      {id: 'c0_05_j1', type: 'goto', target: 'c0_05_greet'},

      {
        id: 'c0_05_pap',
        type: 'observe',
        portrait: 'titi-surprised',
        pet: '$starter',
        text: '{{starter.name}}は小さな翼をぱたぱたと試し羽ばたきし、窓の向こうに広がる星明かりの空へ好奇心いっぱいの視線を向けた。'
      },
      {
        id: 'c0_05_pap_2',
        type: 'say',
        speaker: 'ティティ',
        portrait: 'titi-smile',
        pet: '$starter',
        text: '「もう外の世界が気になるんだね。ぜんまい仕掛けだったのに、いまは自分の意思で風を感じてるみたい。」'
      },
      {id: 'c0_05_j2', type: 'goto', target: 'c0_05_greet'},

      {
        id: 'c0_05_mel',
        type: 'observe',
        portrait: 'titi-surprised',
        pet: '$starter',
        text: '{{starter.name}}は胸の奥からオルゴールのような小さな旋律を響かせ、工房のランプやガラス瓶が微かに共鳴する音を楽しそうに聞き入った。'
      },
      {
        id: 'c0_05_mel_2',
        type: 'say',
        speaker: 'ティティ',
        portrait: 'titi-smile',
        pet: '$starter',
        text: '「きれいな音色……。同じメロディを繰り返すんじゃなくて、いま見た景色に合わせて歌ってくれているんだね。」'
      },

      {
        id: 'c0_05_greet',
        type: 'say',
        speaker: 'ティティ',
        portrait: 'titi-smile',
        pet: '$starter',
        se: 'care',
        text: '「はじめまして。わたしはティティ。ここなら、きっと安心して過ごせるよ。」'
      },
      {
        id: 'c0_05_react',
        type: 'narrate',
        pet: '$starter',
        text: '{{starter.name}}はティティの差し出した指先へそっと触れ、安心したように小さく鳴いた。眠っていた玩具が、自分だけの時間を生き始めた瞬間だった。'
      },
      {id: 'c0_05_fin', type: 'end'}
    ]
  },

  {
    id: 'ch0_06_workshop_new_life',
    chapterId: 'ch0',
    order: 6,
    title: '星屑工房のあたらしい暮らし',
    category: 'main',
    required: true,
    priority: 97,
    areaId: null,
    locationLabel: '星屑工房',
    defaultBg: 'scene-lab',
    bgm: 'lab',
    allowedScreens: ['lab', 'story'],
    triggers: ['chain'],
    requires: ['ch0_05_first_awakening'],
    conditions: {stage: 'lab'},
    replayable: true,
    chainNext: 'ch0_07_forest_investigation_lead',
    steps: [
      {
        id: 'c0_06_1',
        type: 'narrate',
        bg: 'scene-lab',
        pet: '$starter',
        text: '研究台から降りた{{starter.name}}は、ティティに命じられなくても自分で周囲を見回し、星屑工房の匂いや灯りを確かめ始めた。'
      },
      {
        id: 'c0_06_sim_on',
        type: 'say',
        when: {simEnabled: true},
        speaker: 'ティティ',
        portrait: 'titi-smile',
        pet: '$starter',
        text: '「ふふ、工房のあちこちが気になるみたい。好きな場所でお昼寝したり遊んだり、きみのペースで過ごしていいんだよ。」'
      },
      {
        id: 'c0_06_sim_off',
        type: 'say',
        when: {simEnabled: false},
        speaker: 'ティティ',
        portrait: 'titi-smile',
        pet: '$starter',
        text: '「工房の中は静かで落ち着くね。疲れたら一緒に休んで、準備ができたら外の世界も見てみよう。」'
      },
      {
        id: 'c0_06_2',
        type: 'narrate',
        text: '残りの二つの玩具は、いまはまだ静かな保管棚で眠っている。森の環境が落ち着けば、きっとまた目を覚ます機会が来るだろう。'
      },
      {id: 'c0_06_fin', type: 'end'}
    ]
  },

  {
    id: 'ch0_07_forest_investigation_lead',
    chapterId: 'ch0',
    order: 7,
    title: 'こんぺいとうの森への手掛かり',
    category: 'main',
    required: true,
    priority: 96,
    areaId: null,
    locationLabel: '星屑工房',
    defaultBg: 'scene-lab',
    bgm: 'lab',
    allowedScreens: ['lab', 'story'],
    triggers: ['chain'],
    requires: ['ch0_06_workshop_new_life'],
    conditions: {stage: 'lab'},
    replayable: true,
    steps: [
      {
        id: 'c0_07_1',
        type: 'narrate',
        prop: 'item-celestia-journal',
        text: '研究机の端には、祖母が残した新しい栞が挟まっていた。そこには工房から一番近い地域――「こんぺいとうの森」についての覚書が記されている。'
      },
      {
        id: 'c0_07_2',
        type: 'journal',
        title: 'セレスティアの机上メモ',
        prop: 'item-celestia-journal',
        text: '「こんぺいとうの森の砂糖花が、ここ数年しおれやすくなっている。森の奥『砂糖花の泉』の調子と、素材・野生トイメルの様子を確かめること。」'
      },
      {
        id: 'c0_07_3',
        type: 'say',
        speaker: 'ティティ',
        portrait: 'titi',
        pet: '$starter',
        prop: null,
        text: '「森のお花が弱ってるんだ……。ねえ、{{starter.name}}。準備ができたら、一緒にこんぺいとうの森を見に行ってみようか。」'
      },
      {
        id: 'c0_07_4',
        type: 'narrate',
        text: 'こうしてティティと最初の仲間の研究生活が幕を開けた。まずは探索から「こんぺいとうの森」を訪ねてみよう。'
      },
      {id: 'c0_07_fin', type: 'end'}
    ]
  },

  /* ========================================================================
     第1章「砂糖花に灯る夢」 (ch1 — Area 0: こんぺいとうの森 — 6 events)
     ======================================================================== */
  {
    id: 'ch1_01_forest_arrival',
    chapterId: 'ch1',
    order: 1,
    title: '砂糖花の森へ',
    category: 'main',
    required: true,
    priority: 85,
    areaId: 0,
    nodeId: 'start',
    locationLabel: 'こんぺいとうの森・研究所の小径',
    defaultBg: 'area-0',
    bgm: 'map',
    allowedScreens: ['map'],
    triggers: ['depart'],
    conditions: {tripArea: 0, areaNotDone: 0},
    replayable: true,
    steps: [
      {
        id: 'c1_01_1',
        type: 'narrate',
        bg: 'area-0',
        text: '工房の裏扉を抜けると、甘い香りのする木々の間へ小径が続いていた。けれど、足元の砂糖花はどこか色褪せてうつむいている。'
      },
      {
        id: 'c1_01_2',
        type: 'say',
        speaker: 'ティティ',
        portrait: 'titi-explore',
        pet: '$leader',
        text: '「ここがこんぺいとうの森……。きれいだけど、なんだか木漏れ日が少しだけ心細いね。」'
      },
      {
        id: 'c1_01_3',
        type: 'say',
        speaker: 'ティティ',
        portrait: 'titi',
        pet: '$leader',
        text: '「{{leader.name}}、無理はしないでね。素材や森の様子を調べながら、奥にある砂糖花の泉を目指そう。」'
      },
      {id: 'c1_01_fin', type: 'end'}
    ]
  },

  {
    id: 'ch1_02_fading_sugar_light',
    chapterId: 'ch1',
    order: 2,
    title: '弱まった夢の光',
    category: 'main',
    required: true,
    priority: 80,
    areaId: 0,
    nodeId: 'gather',
    locationLabel: 'こんぺいとうの森',
    defaultBg: 'area-0',
    bgm: 'map',
    allowedScreens: ['map'],
    triggers: ['explore'],
    conditions: {
      tripArea: 0,
      areaNotDone: 0,
      anyOf: [{tripAt: ['gather', 'dark', 'bridge']}, {researchHas: {areaId: 0, id: 'forest-material', includePending: true}}]
    },
    replayable: true,
    steps: [
      {
        id: 'c1_02_1',
        type: 'observe',
        portrait: 'titi',
        pet: '$helper',
        text: 'しおれた砂糖花の茎に触れると、土はほどよく湿っていた。ただの水不足ではない――花びらに宿る淡い夢の光そのものが薄れているのだ。'
      },
      {
        id: 'c1_02_2',
        type: 'choice',
        choiceKey: 'ch1_wilt_hypothesis',
        speaker: 'ティティ',
        portrait: 'titi',
        text: 'ティティは研究ノートを開き、最初の仮説を書き留めた。',
        options: [
          {id: 'flow', label: '森へ届く「夢の流れ」そのものが細くなっているのかも', goto: 'c1_02_br_a', setFlag: {key: 'ch1Hypothesis', value: 'flow'}},
          {id: 'balance', label: '森の生き物や泉とのバランスが崩れているのかも', goto: 'c1_02_br_b', setFlag: {key: 'ch1Hypothesis', value: 'balance'}}
        ]
      },
      {
        id: 'c1_02_br_a',
        type: 'say',
        speaker: 'ティティ',
        portrait: 'titi',
        text: '「お水があるのに元気がないなら、足りないのは夢のエネルギー……ユメルかな。奥の泉を調べれば手がかりがあるはず。」'
      },
      {id: 'c1_02_j1', type: 'goto', target: 'c1_02_end'},
      {
        id: 'c1_02_br_b',
        type: 'say',
        speaker: 'ティティ',
        portrait: 'titi',
        text: '「植物だけじゃなくて、森全体のリズムがゆっくりになっているみたい。野生の仲間や泉の様子も合わせて観察しよう。」'
      },
      {
        id: 'c1_02_end',
        type: 'narrate',
        text: '小さな違和感を書き留めるたび、ティティの目はただの修理見習いから研究者へと近づいていく。'
      },
      {id: 'c1_02_fin', type: 'end'}
    ]
  },

  {
    id: 'ch1_03_wild_toimel_encounter',
    chapterId: 'ch1',
    order: 3,
    title: '森で暮らす野生の仲間',
    category: 'main',
    required: true,
    priority: 82,
    areaId: 0,
    nodeId: 'wild',
    locationLabel: 'こんぺいとうの森・ひつじの木陰',
    defaultBg: 'area-0',
    bgm: 'map',
    allowedScreens: ['map'],
    triggers: ['explore'],
    conditions: {
      tripArea: 0,
      areaNotDone: 0,
      anyOf: [{tripAt: 'wild'}, {justObservedWild: true}, {researchHas: {areaId: 0, id: 'forest-ecology', includePending: true}}]
    },
    replayable: true,
    steps: [
      {
        id: 'c1_03_1',
        type: 'narrate',
        pet: '$wild',
        text: '甘い香りのする葉陰の奥で、小さな影がふわりと揺れた。研究所で目覚めた子ではない――森の夢から自然に生まれた、野生の{{wild.name}}だ。'
      },
      {
        id: 'c1_03_2',
        type: 'observe',
        portrait: 'titi-surprised',
        pet: '$wild',
        text: 'ティティたちが距離を保って見守ると、{{wild.name}}は実をついばみ、しおれかけた花びらのそばをくるりと回ってから、軽やかに木陰へ戻っていった。'
      },
      {
        id: 'c1_03_3',
        type: 'say',
        speaker: 'ティティ',
        portrait: 'titi',
        pet: '$leader',
        text: '「わたしが目を覚まさせたわけじゃないのに、この子たちはちゃんと自分で暮らしているんだ。」'
      },
      {
        id: 'c1_03_4',
        type: 'say',
        speaker: 'ティティ',
        portrait: 'titi-smile',
        pet: '$leader',
        text: '「そうだよね、{{leader.name}}。トイメルは誰かの道具じゃなくて、自分で感じて選べる生命なんだ。森が元気を取り戻したら、この子たちももっと伸びやかに暮らせるはず。」'
      },
      {id: 'c1_03_fin', type: 'end'}
    ]
  },

  {
    id: 'ch1_04_sugar_spring_research',
    chapterId: 'ch1',
    order: 4,
    title: '砂糖花の泉の異常',
    category: 'main',
    required: true,
    priority: 81,
    areaId: 0,
    nodeId: 'goal',
    locationLabel: 'こんぺいとうの森・砂糖花の泉',
    defaultBg: 'area-0',
    bgm: 'map',
    allowedScreens: ['map'],
    triggers: ['explore', 'move'],
    conditions: {
      tripArea: 0,
      areaNotDone: 0,
      anyOf: [{tripAt: 'goal'}, {researchAllDone: {areaId: 0, includePending: true}}]
    },
    preferredSkills: ['発光', '飛行', '歌唱'],
    replayable: true,
    steps: [
      {
        id: 'c1_04_1',
        type: 'narrate',
        text: '森の最奥に佇む「砂糖花の泉」は、澄んだ水面を湛えながらも、中心の結晶受けが空になったまま静まり返っていた。'
      },
      {
        id: 'c1_04_2',
        type: 'say',
        speaker: 'ティティ',
        portrait: 'titi',
        pet: '$helper',
        text: '「ここが森の夢を育てる泉なんだね。研究記録と照らし合わせると、結晶が欠けてユメルを生み出す循環が弱まっているみたい。」'
      },
      {
        id: 'c1_04_3',
        type: 'say',
        speaker: 'ティティ',
        portrait: 'titi-smile',
        pet: '$helper',
        text: '「{{helper.name}}、森の調査記録と砂糖結晶がそろったら、一緒にこの泉へ光を戻そう。」'
      },
      {id: 'c1_04_fin', type: 'end'}
    ]
  },

  {
    id: 'ch1_05_spring_repair_reserved',
    chapterId: 'ch1',
    order: 5,
    title: '泉に灯るちいさな兆し',
    category: 'main',
    required: false,
    priority: 88,
    areaId: 0,
    nodeId: 'goal',
    locationLabel: 'こんぺいとうの森・砂糖花の泉',
    defaultBg: 'area-0',
    bgm: 'map',
    allowedScreens: ['map'],
    triggers: ['explore'],
    conditions: {tripArea: 0, areaNotDone: 0, justRepairedProvisional: true},
    preferredSkills: ['発光', '飛行', '歌唱'],
    replayable: true,
    steps: [
      {
        id: 'c1_05_1',
        type: 'narrate',
        fx: 'sparkle',
        se: 'magic',
        pet: '$helper',
        text: '砂糖結晶を泉の中央へ収め、{{helper.name}}の力を借りて優しく調律すると、水底から淡い金色の光がぽつりと浮かび上がった。'
      },
      {
        id: 'c1_05_2',
        type: 'say',
        speaker: 'ティティ',
        portrait: 'titi-smile',
        pet: '$helper',
        text: '「あたたかい反応が返ってきた……！ まだ定着したばかりだから、このまま無事に研究所へ持ち帰って記録を確定させようね。」'
      },
      {id: 'c1_05_fin', type: 'end'}
    ]
  },

  {
    id: 'ch1_06_forest_restored',
    chapterId: 'ch1',
    order: 6,
    title: '砂糖花に灯る夢',
    category: 'main',
    required: true,
    priority: 95,
    areaId: 0,
    locationLabel: 'こんぺいとうの森・星屑工房',
    defaultBg: 'area-0',
    bgm: 'lab',
    allowedScreens: ['lab'],
    triggers: ['returnLab'],
    conditions: {justRestoredArea: 0},
    replayable: true,
    steps: [
      {
        id: 'c1_06_1',
        type: 'narrate',
        bg: 'area-0',
        fx: 'sparkle',
        se: 'goal',
        text: '研究所へ無事に帰還し、泉の調律記録を仕上げたそのとき――窓の向こうのこんぺいとうの森で、砂糖花が一斉に柔らかな光を灯した。'
      },
      {
        id: 'c1_06_2',
        type: 'say',
        speaker: 'ティティ',
        portrait: 'titi-smile',
        pet: '$leader',
        text: '「咲いた花から、あったかい夢の光がこぼれてる……！」'
      },
      {
        id: 'c1_06_3',
        type: 'observe',
        pet: '$wild',
        text: '光を浴びた森の奥では、野生のトイメルたちが花の間を軽やかに駆け巡り、森そのものが深く息を吹き返したようだった。'
      },
      {
        id: 'c1_06_phen',
        type: 'observe',
        when: {simRegionEcology: {areaId: 0, activePhenomenon: true}},
        text: 'さらに森の上空では、回復した夢エネルギーに呼応して幻想的な魔法現象が淡く揺らめき、風の道筋を照らしている。'
      },
      {
        id: 'c1_06_4',
        type: 'say',
        speaker: 'ティティ',
        portrait: 'titi',
        bg: 'scene-lab',
        pet: '$leader',
        text: '「ねえ見て、{{leader.name}}。森で生まれた夢の光が、空の上へゆっくり流れていくよ。……でも、雲のあたりで途切れてるみたい。」'
      },
      {
        id: 'c1_06_5',
        type: 'say',
        speaker: 'ティティ',
        portrait: 'titi-determined',
        text: '「この光がどこへ運ばれているのか知りたい。次は『マシュマロ雲海』を調べに行こう！」'
      },
      {id: 'c1_06_fin', type: 'end'}
    ]
  },

  /* ========================================================================
     第2章「虹の向こうへ」 (ch2 — Area 1: マシュマロ雲海 — 6 events)
     ======================================================================== */
  {
    id: 'ch2_01_cloud_arrival',
    chapterId: 'ch2',
    order: 1,
    title: '雲の桟橋にて',
    category: 'main',
    required: true,
    priority: 85,
    areaId: 1,
    nodeId: 'start',
    locationLabel: 'マシュマロ雲海・雲の桟橋',
    defaultBg: 'area-1',
    bgm: 'map',
    allowedScreens: ['map'],
    triggers: ['depart'],
    conditions: {tripArea: 1, areaNotDone: 1},
    replayable: true,
    steps: [
      {
        id: 'c2_01_1',
        type: 'narrate',
        bg: 'area-1',
        text: '足元にふわふわと白い雲が広がる「マシュマロ雲海」。森から立ち昇った淡い光は、この空の途中で行き場を失い、細かな霧のように散っていた。'
      },
      {
        id: 'c2_01_2',
        type: 'say',
        speaker: 'ティティ',
        portrait: 'titi-explore',
        pet: '$leader',
        text: '「わあ、空の上なのにあたたかい風……。でも、あそこの虹が途中でぷつりと切れてしまってるね。」'
      },
      {
        id: 'c2_01_3',
        type: 'narrate',
        text: '途切れた虹の端では、雲の小鳥たちが羽を休めながら、渡れない空の向こうを静かに見つめていた。'
      },
      {id: 'c2_01_fin', type: 'end'}
    ]
  },

  {
    id: 'ch2_02_broken_rainbow',
    chapterId: 'ch2',
    order: 2,
    title: '途切れた風の道',
    category: 'main',
    required: true,
    priority: 80,
    areaId: 1,
    nodeId: 'bridge',
    locationLabel: 'マシュマロ雲海',
    defaultBg: 'area-1',
    bgm: 'map',
    allowedScreens: ['map'],
    triggers: ['explore'],
    conditions: {
      tripArea: 1,
      areaNotDone: 1,
      anyOf: [{tripAt: ['gather', 'bridge', 'wild']}, {researchHas: {areaId: 1, id: 'cloud-wind', includePending: true}}]
    },
    replayable: true,
    steps: [
      {
        id: 'c2_02_1',
        type: 'observe',
        portrait: 'titi',
        pet: '$helper',
        text: '雲の切れ目から吹き抜ける風を計測すると、気流そのものは生きているのに、夢の粒を運ぶ虹の橋だけが途中で途絶えていた。'
      },
      {
        id: 'c2_02_2',
        type: 'say',
        speaker: 'ティティ',
        portrait: 'titi',
        text: '「森で生まれた夢は、きっとこの雲海の風と虹に乗って別の地域へ運ばれていたんだね。運ぶ道が止まっていたら、先の場所にも届かないわけだ……。」'
      },
      {id: 'c2_02_fin', type: 'end'}
    ]
  },

  {
    id: 'ch2_03_flight_discovery',
    chapterId: 'ch2',
    order: 3,
    title: '翼がひらく景色',
    category: 'main',
    required: true,
    priority: 82,
    areaId: 1,
    nodeId: 'wild',
    locationLabel: 'マシュマロ雲海',
    defaultBg: 'area-1',
    bgm: 'map',
    allowedScreens: ['map'],
    triggers: ['explore'],
    conditions: {
      tripArea: 1,
      areaNotDone: 1,
      anyOf: [{researchHas: {areaId: 1, id: 'cloud-wind', includePending: true}}, {partyHasSkill: '飛行'}]
    },
    preferredSkills: ['飛行', '魔法操作'],
    replayable: true,
    steps: [
      {
        id: 'c2_03_1',
        type: 'observe',
        portrait: 'titi-smile',
        pet: '$helper',
        text: '雲の切れ目の向こうを調べるため、{{helper.name}}が軽やかに風の流れを読み、ティティ一人では届かない高台の気配を確かめて戻ってきた。'
      },
      {
        id: 'c2_03_2',
        type: 'say',
        speaker: 'ティティ',
        portrait: 'titi-smile',
        pet: '$helper',
        text: '「遠くまで行ける子がいるから、わたしたちの知らなかった景色にも出会えるんだね。」'
      },
      {
        id: 'c2_03_3',
        type: 'choice',
        choiceKey: 'ch2_freedom_thought',
        speaker: 'ティティ',
        portrait: 'titi',
        text: '自由に風へ乗る仲間や雲海の小鳥たちを見ながら、ティティはふと思った。',
        options: [
          {id: 'trust', label: '安全な工房に閉じ込めるより、自分の力で進めるほうがきっと幸せだよね', goto: 'c2_03_br_a', setFlag: {key: 'ch2FreedomView', value: 'trust'}},
          {id: 'together', label: '遠くへ行ける力があっても、また同じ場所へ帰ってこられたら安心だね', goto: 'c2_03_br_b', setFlag: {key: 'ch2FreedomView', value: 'together'}}
        ]
      },
      {
        id: 'c2_03_br_a',
        type: 'say',
        speaker: 'ティティ',
        portrait: 'titi-smile',
        text: '「守るって、ずっとそばに留めておくことだけじゃないのかも。それぞれの得意な力を信じて送り出せる関係になれたらいいな。」'
      },
      {id: 'c2_03_j1', type: 'goto', target: 'c2_03_end'},
      {
        id: 'c2_03_br_b',
        type: 'say',
        speaker: 'ティティ',
        portrait: 'titi-smile',
        text: '「うん。好きなところへ羽ばたいて、見つけた景色を『ただいま』って分け合える。そんな場所が星屑工房だったら素敵だね。」'
      },
      {
        id: 'c2_03_end',
        type: 'narrate',
        text: '異なる能力を持つ生命が自由に動くことと、仲間として支え合うこと。その両立の芽が、ティティの胸に静かに根を下ろした。'
      },
      {id: 'c2_03_fin', type: 'end'}
    ]
  },

  {
    id: 'ch2_04_tuning_similarity',
    chapterId: 'ch2',
    order: 4,
    title: '虹の紡ぎ台と工房の技術',
    category: 'main',
    required: true,
    priority: 83,
    areaId: 1,
    nodeId: 'goal',
    locationLabel: 'マシュマロ雲海・虹の紡ぎ台',
    defaultBg: 'area-1',
    bgm: 'map',
    allowedScreens: ['map'],
    triggers: ['explore', 'move'],
    conditions: {
      tripArea: 1,
      areaNotDone: 1,
      anyOf: [{tripAt: 'goal'}, {researchHas: {areaId: 1, id: 'cloud-rainbow', includePending: true}}]
    },
    preferredSkills: ['飛行', '魔法操作'],
    replayable: true,
    steps: [
      {
        id: 'c2_04_1',
        type: 'narrate',
        text: '雲海の奥に据えられた「虹の紡ぎ台」。ティティがその内部の調律盤と歯車の刻み目を調べたとき、思わず息を呑んだ。'
      },
      {
        id: 'c2_04_2',
        type: 'say',
        speaker: 'ティティ',
        portrait: 'titi-surprised',
        se: 'slot',
        text: '「あれ……この調律の仕組み、星屑工房の研究台やわたしのハートの魔法鍵と、まったく同じ共鳴理論でできてる……！」'
      },
      {
        id: 'c2_04_3',
        type: 'observe',
        portrait: 'titi',
        text: '胸元の魔法鍵を近づけると、紡ぎ台の共鳴針がわずかに震えて応えた。この世界の地域機構と祖母の工房は、決して無関係ではない。'
      },
      {
        id: 'c2_04_4',
        type: 'say',
        speaker: 'ティティ',
        portrait: 'titi',
        text: '「おばあちゃんは昔、この空の機構も調べていたのかな……。まずは虹のしずくと雲の綿毛で、紡ぎ台を直してみよう。」'
      },
      {id: 'c2_04_fin', type: 'end'}
    ]
  },

  {
    id: 'ch2_05_loom_repair_reserved',
    chapterId: 'ch2',
    order: 5,
    title: '紡がれ始めた光の糸',
    category: 'main',
    required: false,
    priority: 88,
    areaId: 1,
    nodeId: 'goal',
    locationLabel: 'マシュマロ雲海・虹の紡ぎ台',
    defaultBg: 'area-1',
    bgm: 'map',
    allowedScreens: ['map'],
    triggers: ['explore'],
    conditions: {tripArea: 1, areaNotDone: 1, justRepairedProvisional: true},
    preferredSkills: ['飛行', '魔法操作'],
    replayable: true,
    steps: [
      {
        id: 'c2_05_1',
        type: 'narrate',
        fx: 'sparkle',
        se: 'magic',
        pet: '$helper',
        text: '虹のしずくと雲の綿毛を紡ぎ台へ収め、{{helper.name}}とともに風の調律を合わせると、七色の細い光糸が空の向こうへ伸び始めた。'
      },
      {
        id: 'c2_05_2',
        type: 'say',
        speaker: 'ティティ',
        portrait: 'titi-smile',
        pet: '$helper',
        text: '「つながりそう……！ この調律記録を工房へ持ち帰って、正式に安定させようね。」'
      },
      {id: 'c2_05_fin', type: 'end'}
    ]
  },

  {
    id: 'ch2_06_cloud_restored',
    chapterId: 'ch2',
    order: 6,
    title: '虹の向こうへ届く風',
    category: 'main',
    required: true,
    priority: 95,
    areaId: 1,
    locationLabel: 'マシュマロ雲海・星屑工房',
    defaultBg: 'area-1',
    bgm: 'lab',
    allowedScreens: ['lab'],
    triggers: ['returnLab'],
    conditions: {justRestoredArea: 1},
    replayable: true,
    steps: [
      {
        id: 'c2_06_1',
        type: 'narrate',
        bg: 'area-1',
        fx: 'sparkle',
        se: 'goal',
        text: '工房で虹の紡ぎ台の記録を定着させると、雲海を横断する大きな虹の架け橋が鮮やかに蘇り、小鳥たちが歓声を上げるように羽ばたいた。'
      },
      {
        id: 'c2_06_2',
        type: 'say',
        speaker: 'ティティ',
        portrait: 'titi-smile',
        pet: '$leader',
        text: '「羽ばたいた先まで虹が届く。あの子たち、もう迷わないね。」'
      },
      {
        id: 'c2_06_3',
        type: 'say',
        speaker: 'ティティ',
        portrait: 'titi',
        bg: 'scene-lab',
        text: '「森で生まれた夢が、雲海の虹を通って運ばれていく……。光の行き先を追うと、大地の奥――『ジュエルクリスタル洞窟』へ降りているみたい。」'
      },
      {
        id: 'c2_06_4',
        type: 'say',
        speaker: 'ティティ',
        portrait: 'titi-determined',
        text: '「運ばれた夢が、洞窟の中でどうなっているのか確かめに行こう。おばあちゃんの研究の続きも、きっとそこにあるはずだよ。」'
      },
      {id: 'c2_06_fin', type: 'end'}
    ]
  }
];
