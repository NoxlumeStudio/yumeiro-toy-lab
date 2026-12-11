/* ==========================================================================
   MAIN STORY ACT 3: FINAL CHAPTER (Ch.6) & EPILOGUE (Ch.7) — 15 EVENTS
   - Strictly respects 3-stage Park progression (`stage1` Ferris Wheel,
     `stage2` Memory Clocktower, `goal` Dream Mainspring) and formal `returnLab`
     confirmation before triggering climax & epilogue.
   - Preserves official `event-ending.webp` untouched in Ch.7 and uses dynamic
     grounded memory montage with safe fallback when sim is OFF / low memory.
   ========================================================================== */

export const ACT3_EVENTS = [
  /* ========================================================================
     最終章「忘れられた夢の遊園地」 (ch6 — Area 5 — 10 events)
     ======================================================================== */
  {
    id: 'ch6_01_park_arrival',
    chapterId: 'ch6',
    order: 1,
    title: '色褪せた正門の前で',
    category: 'main',
    required: true,
    priority: 90,
    areaId: 5,
    nodeId: 'start',
    locationLabel: '忘れられた夢の遊園地・色褪せた正門',
    defaultBg: 'area-5',
    bgm: 'ritual',
    allowedScreens: ['map'],
    triggers: ['depart'],
    conditions: {tripArea: 5, areaNotDone: 5},
    replayable: true,
    steps: [
      {
        id: 'c6_01_1',
        type: 'narrate',
        bg: 'area-5',
        text: '星屑の空の下に静かに佇む「忘れられた夢の遊園地」。かつて世界中の夢が集まり、新しい光となって旅立っていった中枢の領域は、長い眠りについていた。'
      },
      {
        id: 'c6_01_2',
        type: 'say',
        speaker: 'ティティ',
        portrait: 'titi',
        pet: '$leader',
        text: '「ここが最後の場所なんだね……。寂しいけれど、なんだか懐かしい匂いがする。名札を外された人形も、ずっと誰かを待っていたみたい。」'
      },
      {
        id: 'c6_01_3',
        type: 'say',
        speaker: 'ティティ',
        portrait: 'titi-determined',
        pet: '$leader',
        text: '「一度に全部は無理でも大丈夫。観覧車、時計塔、そして夢の大ぜんまい――ひとつずつ丁寧に調べて、動かしていこうね、{{leader.name}}。」'
      },
      {id: 'c6_01_fin', type: 'end'}
    ]
  },

  {
    id: 'ch6_02_sleeping_attractions',
    chapterId: 'ch6',
    order: 2,
    title: '静かに眠る遊具たち',
    category: 'main',
    required: false,
    priority: 80,
    areaId: 5,
    nodeId: 'gather',
    locationLabel: '忘れられた夢の遊園地',
    defaultBg: 'area-5',
    bgm: 'map',
    allowedScreens: ['map'],
    triggers: ['explore'],
    conditions: {tripArea: 5, areaNotDone: 5, tripAt: ['gather', 'toy', 'wild']},
    replayable: true,
    steps: [
      {
        id: 'c6_02_1',
        type: 'observe',
        portrait: 'titi',
        pet: '$leader',
        text: '止まった回転木馬や色褪せた屋台は、荒らされた跡もなく、まるで大切に布を掛けられて眠っているかのようだった。'
      },
      {
        id: 'c6_02_2',
        type: 'say',
        speaker: 'ティティ',
        portrait: 'titi',
        text: '「壊れて棄てられた場所じゃない。大封夢のあと、もう一度灯りがつく日をずっと待っていたんだね。」'
      },
      {id: 'c6_02_fin', type: 'end'}
    ]
  },

  {
    id: 'ch6_03_ferris_wheel_study',
    chapterId: 'ch6',
    order: 3,
    title: '第一段階・止まった観覧車の調査',
    category: 'main',
    required: true,
    priority: 82,
    areaId: 5,
    nodeId: 'stage1',
    locationLabel: '忘れられた夢の遊園地・止まった観覧車',
    defaultBg: 'area-5',
    bgm: 'map',
    allowedScreens: ['map'],
    triggers: ['explore', 'move'],
    conditions: {
      tripArea: 5,
      areaNotDone: 5,
      anyOf: [{tripAt: 'stage1'}, {researchHas: {areaId: 5, id: 'park-large', includePending: true}}]
    },
    preferredSkills: ['怪力', '飛行', '魔法操作'],
    replayable: true,
    steps: [
      {
        id: 'c6_03_1',
        type: 'narrate',
        text: '遊園地の北側にそびえる「止まった観覧車」。巨大な車輪の軸は、森や雲海へと続く夢の送風管に直結していた。'
      },
      {
        id: 'c6_03_2',
        type: 'say',
        speaker: 'ティティ',
        portrait: 'titi',
        pet: '$helper',
        text: '「この観覧車は、各地域からの運搬経路とつながる大きな送風機なんだね。歯車をはめ直して動かさないと、時計塔へ光が届かないみたい。」'
      },
      {id: 'c6_03_fin', type: 'end'}
    ]
  },

  {
    id: 'ch6_04_ferris_wheel_restored',
    chapterId: 'ch6',
    order: 4,
    title: '回り始めた観覧車と接続経路',
    category: 'main',
    required: true,
    priority: 86,
    areaId: 5,
    nodeId: 'stage1',
    locationLabel: '忘れられた夢の遊園地・止まった観覧車',
    defaultBg: 'area-5',
    bgm: 'map',
    allowedScreens: ['map'],
    triggers: ['explore'],
    conditions: {tripArea: 5, areaNotDone: 5, tripCleared: 'stage1'},
    preferredSkills: ['怪力', '飛行', '魔法操作'],
    replayable: true,
    steps: [
      {
        id: 'c6_04_1',
        type: 'narrate',
        fx: 'sparkle',
        se: 'repair',
        pet: '$helper',
        text: '幻の歯車を噛み合わせ、{{helper.name}}の力を借りて軸を回すと、止まっていた観覧車が低く優しい音を立ててゆっくりと動き出した。'
      },
      {
        id: 'c6_04_2',
        type: 'say',
        speaker: 'ティティ',
        portrait: 'titi-smile',
        pet: '$helper',
        text: '「動いた……！ ゴンドラの灯りが、時計塔の方へ一筋の光を送ってる。」'
      },
      {
        id: 'c6_04_3',
        type: 'say',
        speaker: 'ティティ',
        portrait: 'titi',
        text: '「まだ世界全体の循環が戻ったわけじゃないけれど、これで各地との接続状態を確かめる準備が整ったよ。次は『記憶の時計塔』へ向かおう。」'
      },
      {id: 'c6_04_fin', type: 'end'}
    ]
  },

  {
    id: 'ch6_05_clocktower_investigation',
    chapterId: 'ch6',
    order: 5,
    title: '第二段階・記憶の時計塔',
    category: 'main',
    required: true,
    priority: 83,
    areaId: 5,
    nodeId: 'stage2',
    locationLabel: '忘れられた夢の遊園地・記憶の時計塔',
    defaultBg: 'area-5',
    bgm: 'ritual',
    allowedScreens: ['map'],
    triggers: ['explore', 'move'],
    conditions: {
      tripArea: 5,
      areaNotDone: 5,
      anyOf: [{tripAt: 'stage2'}, {researchHas: {areaId: 5, id: 'park-memory', includePending: true}}]
    },
    preferredSkills: ['発光', '夢占い', '歌唱'],
    replayable: true,
    steps: [
      {
        id: 'c6_05_1',
        type: 'narrate',
        text: '観覧車からの柔らかな光が差し込んだ「記憶の時計塔」。その扉の前には、前任者の記憶を静かに見守ってきたトイメルたちの気配が残っていた。'
      },
      {
        id: 'c6_05_2',
        type: 'say',
        speaker: 'ティティ',
        portrait: 'titi',
        pet: '$helper',
        text: '「ここに、おばあちゃんが最後に残した鍵穴と記録があるんだね。……大丈夫、無理に壊したりしないよ。おばあちゃんが守っていたものを受け取りに来ただけだから。」'
      },
      {id: 'c6_05_fin', type: 'end'}
    ]
  },

  {
    id: 'ch6_06_celestia_final_log',
    chapterId: 'ch6',
    order: 6,
    title: 'セレスティア最後の研究記録',
    category: 'main',
    required: true,
    priority: 89,
    areaId: 5,
    nodeId: 'stage2',
    locationLabel: '忘れられた夢の遊園地・記憶の時計塔',
    defaultBg: 'area-5',
    bgm: 'ritual',
    allowedScreens: ['map'],
    triggers: ['explore'],
    conditions: {
      tripArea: 5,
      areaNotDone: 5,
      anyOf: [{tripCleared: 'stage2'}, {researchHas: {areaId: 5, id: 'park-memory', includePending: true}}]
    },
    replayable: true,
    chainNext: 'ch6_07_five_regions_synthesis',
    steps: [
      {
        id: 'c6_06_1',
        type: 'narrate',
        fx: 'moonlight',
        se: 'page',
        prop: 'item-celestia-journal',
        text: '記憶の時計塔の調律盤が開くと、一冊の革装日誌と淡い光の残響が現れた。そこには、祖母・セレスティアが最期に残した研究の結論が丁寧に綴られていた。'
      },
      {
        id: 'c6_06_2',
        type: 'journal',
        title: 'セレスティア最後の研究記録',
        portraitRight: 'celestia-portrait',
        portraitRightName: 'セレスティア（最後の研究記録）',
        prop: 'item-celestia-journal',
        text: '「残された夢を守るため、わたしは流れを止めた。あのときは、それが必要だと考えた。\nけれど、夢を保つことと、夢が生まれ続けることは同じではなかった。」'
      },
      {
        id: 'c6_06_3',
        type: 'journal',
        title: 'セレスティア最後の研究記録（続き）',
        portraitRight: 'celestia-echo',
        portraitRightName: 'セレスティア（夢の残響）',
        echoRight: true,
        prop: 'item-celestia-journal',
        text: '「循環を戻すには、装置を直すだけでなく、この世界に暮らす生命の力を理解しなければならない。\n次に研究を続ける人には、わたしの記録を答えではなく、出発点として使ってほしい。」'
      },
      {
        id: 'c6_06_4',
        type: 'say',
        speaker: 'ティティ',
        portrait: 'titi-thoughtful',
        portraitRight: null,
        prop: null,
        text: '「おばあちゃん……。自分の間違いを隠さずに、全部書き残してくれていたんだね。わたしが最初からやり直さなくていいように、次の人のための『出発点』にしてくれてたんだ……。」'
      },
      {id: 'c6_06_fin', type: 'end'}
    ]
  },

  {
    id: 'ch6_07_five_regions_synthesis',
    chapterId: 'ch6',
    order: 7,
    title: '五つの地域がつないだ答え',
    category: 'main',
    required: true,
    priority: 88,
    areaId: 5,
    locationLabel: '忘れられた夢の遊園地',
    defaultBg: 'area-5',
    bgm: 'salon',
    allowedScreens: ['map', 'story'],
    triggers: ['chain'],
    requires: ['ch6_06_celestia_final_log'],
    conditions: {areaNotDone: 5},
    replayable: true,
    steps: [
      {
        id: 'c6_07_1',
        type: 'narrate',
        text: 'ティティは自分の研究ノートをめくり、これまで仲間たちと歩いてきた五つの地域の記録を静かに並べた。'
      },
      {
        id: 'c6_07_2',
        type: 'say',
        speaker: 'ティティ',
        portrait: 'titi',
        text: '「こんぺいとうの森で知った『夢の生成と成長』。マシュマロ雲海でつないだ『運搬と分配』。ジュエルクリスタル洞窟で学んだ『蓄積と放出』。」'
      },
      {
        id: 'c6_07_3',
        type: 'say',
        speaker: 'ティティ',
        portrait: 'titi-smile',
        pet: '$leader',
        text: '「人魚のソーダ湖で見つけた『共鳴と多様さ』。そして月うさぎの花園で受け取った『記憶と継承』。どれか一つでも欠けていたら、きっと大ぜんまいは安全に動かせなかったね。」'
      },
      {
        id: 'c6_07_4',
        type: 'narrate',
        text: '特別な万能魔法があるわけではない。ここまで一歩ずつ積み重ねてきた研究と、仲間たちの力こそが、世界を再生する鍵だったのだ。'
      },
      {id: 'c6_07_fin', type: 'end'}
    ]
  },

  {
    id: 'ch6_08_titi_final_choice',
    chapterId: 'ch6',
    order: 8,
    title: '第三段階・夢の大ぜんまいの前で',
    category: 'main',
    required: true,
    priority: 87,
    areaId: 5,
    nodeId: 'goal',
    locationLabel: '忘れられた夢の遊園地・夢の大ぜんまい',
    defaultBg: 'area-5',
    bgm: 'ritual',
    allowedScreens: ['map'],
    triggers: ['explore', 'move'],
    conditions: {
      tripArea: 5,
      areaNotDone: 5,
      anyOf: [{tripAt: 'goal'}, {researchHas: {areaId: 5, id: 'park-flow', includePending: true}}]
    },
    preferredSkills: ['発光', '魔法操作', '夢占い', '歌唱'],
    replayable: true,
    steps: [
      {
        id: 'c6_08_1',
        type: 'narrate',
        text: '遊園地の最奥、止まったメリーゴーラウンドの先にそびえる中枢調律装置――「夢の大ぜんまい」。観覧車と時計塔から届いた二筋の光が、その中心を静かに照らしている。'
      },
      {
        id: 'c6_08_2',
        type: 'say',
        speaker: 'ティティ',
        portrait: 'titi-determined',
        pet: '$leader',
        text: '「ハートの魔法鍵には、夢を閉じる力も、開く力もある。でも鍵だけで世界を直せるわけじゃない。五つの地域の修復と、ここで一緒に生きてきた仲間たちの力があるから、今なら安全に開けるよ。」'
      },
      {
        id: 'c6_08_3',
        type: 'say',
        speaker: 'ティティ',
        portrait: 'titi-determined',
        pet: '$leader',
        se: 'slot',
        text: '「おばあちゃんが守りたかった夢を、わたしも守りたい。でも、ずっと同じ場所に留めておくんじゃなくて、また新しい夢へつながっていけるようにしたい。」'
      },
      {
        id: 'c6_08_choice',
        type: 'choice',
        choiceKey: 'ch6_final_vow',
        speaker: 'ティティ',
        portrait: 'titi-determined',
        pet: '$leader',
        text: 'ハートの魔法鍵を掲げ、ティティは最後の調律に込める願いを静かに言葉にした。',
        options: [
          {id: 'connect', label: 'これまでの思い出と、これから生まれる夢を両方つなごう', goto: 'c6_08_br_a', setFlag: {key: 'ch6FinalVow', value: 'connect'}},
          {id: 'entrust', label: '仲間たちと世界が自分で歩んでいける未来を信じよう', goto: 'c6_08_br_b', setFlag: {key: 'ch6FinalVow', value: 'entrust'}}
        ]
      },
      {
        id: 'c6_08_br_a',
        type: 'say',
        speaker: 'ティティ',
        portrait: 'titi-smile',
        pet: '$leader',
        text: '「誰かが大切にした記憶も、今日これから芽生える夢も、どちらもこぼれ落ちずにめぐり続けられるように――わたしたちの調律を届けよう。」'
      },
      {id: 'c6_08_j1', type: 'goto', target: 'c6_08_4'},
      {
        id: 'c6_08_br_b',
        type: 'say',
        speaker: 'ティティ',
        portrait: 'titi-smile',
        pet: '$leader',
        text: '「わたしが全部を決めなくても大丈夫。生命も世界も、自分で選びながら新しい夢を育てていける――ここまで一緒に歩いた仲間たちが、それを教えてくれたから。」'
      },
      {
        id: 'c6_08_4',
        type: 'narrate',
        pet: '$leader',
        text: '{{partyNames}}がティティの足元で力強く応えた。大切なものを守りながら、生命が自由に未来へ進める世界へ――最後の調律の時が来た。'
      },
      {id: 'c6_08_fin', type: 'end'}
    ]
  },

  {
    id: 'ch6_09_mainspring_reserved',
    chapterId: 'ch6',
    order: 9,
    title: '回り始める夢の大ぜんまい',
    category: 'main',
    required: false,
    priority: 92,
    areaId: 5,
    nodeId: 'goal',
    locationLabel: '忘れられた夢の遊園地・夢の大ぜんまい',
    defaultBg: 'event-dream-spring',
    bgm: 'ritual',
    allowedScreens: ['map'],
    triggers: ['explore'],
    conditions: {tripArea: 5, areaNotDone: 5, justRepairedProvisional: true},
    preferredSkills: ['発光', '魔法操作', '夢占い', '歌唱'],
    replayable: true,
    steps: [
      {
        id: 'c6_09_1',
        type: 'narrate',
        bg: 'event-dream-spring',
        fx: 'radiance',
        se: 'magic',
        pet: '$helper',
        text: '夢の結晶を大ぜんまいの核へ収め、{{helper.name}}とともにハートの魔法鍵を回すと、巨大な歯車がまばゆい星屑の音を響かせてゆっくりと噛み合った。'
      },
      {
        id: 'c6_09_2',
        type: 'say',
        speaker: 'ティティ',
        portrait: 'titi-smile',
        pet: '$helper',
        text: '「循環がつながり始めてる……！ みんな、このまま一緒に星屑工房へ帰って、世界再生の調律を仕上げよう！」'
      },
      {id: 'c6_09_fin', type: 'end'}
    ]
  },

  {
    id: 'ch6_10_world_regeneration_climax',
    chapterId: 'ch6',
    order: 10,
    title: '世界再生・六つの夢の循環',
    category: 'main',
    required: true,
    priority: 100,
    areaId: 5,
    locationLabel: 'ユメリア全域・夢の循環',
    defaultBg: 'event-dream-spring',
    bgm: 'ritual',
    allowedScreens: ['lab'],
    triggers: ['returnLab'],
    conditions: {justClearedEnding: true},
    replayable: true,
    chainNext: 'ch7_01_world_regenerated',
    steps: [
      {
        id: 'c6_10_1',
        type: 'narrate',
        bg: 'event-dream-spring',
        fx: 'radiance',
        se: 'rare',
        text: '星屑工房へ戻り、最後の調律記録を閉じた瞬間――遠く忘れられた夢の遊園地から、温かな光の波紋がユメリアの空へ広がっていった。'
      },
      {
        id: 'c6_10_2',
        type: 'narrate',
        bg: 'area-0',
        bgLabel: 'こんぺいとうの森',
        fx: 'sparkle',
        text: 'すでに息を吹き返していたこんぺいとうの森の砂糖花たちが、生まれたばかりの夢の光を高く空へ送り出す。'
      },
      {
        id: 'c6_10_3',
        type: 'narrate',
        bg: 'area-1',
        bgLabel: 'マシュマロ雲海',
        fx: 'sparkle',
        text: 'マシュマロ雲海の虹がその光を受け取り、色鮮やかな風に乗せて世界の隅々へ運んでいく。'
      },
      {
        id: 'c6_10_4',
        type: 'narrate',
        bg: 'area-2',
        bgLabel: 'ジュエルクリスタル洞窟',
        fx: 'sparkle',
        text: 'ジュエルクリスタル洞窟の結晶柱は過去の記憶を優しく守りながら、豊かなユメルを穏やかに大地へ返す。'
      },
      {
        id: 'c6_10_5',
        type: 'narrate',
        bg: 'area-3',
        bgLabel: '人魚のソーダ湖',
        fx: 'sparkle',
        text: '人魚のソーダ湖では異なる夢の旋律が響き合い、新しい和音となって水辺に広がっていく。'
      },
      {
        id: 'c6_10_6',
        type: 'narrate',
        bg: 'area-4',
        bgLabel: '月うさぎの花園',
        fx: 'moonlight',
        text: '月うさぎの花園の月時計が静かに時を刻み、過去の思い出を未来への祝福として受け渡す。'
      },
      {
        id: 'c6_10_7',
        type: 'narrate',
        bg: 'area-5',
        bgLabel: '忘れられた夢の遊園地',
        fx: 'radiance',
        se: 'goal',
        text: 'そして五つの地域の光が夢の大ぜんまいで一つに結ばれ、止まっていたメリーゴーラウンドと観覧車に、あたたかな灯りがともった。'
      },
      {
        id: 'c6_10_8',
        type: 'say',
        speaker: 'ティティ',
        portrait: 'titi-smile',
        pet: '$leader',
        text: '「前任者が夢を閉じ込めたのは、忘れられた玩具を守るため。これからは夢がどこへでも帰れるよ。」'
      },
      {id: 'c6_10_fin', type: 'end'}
    ]
  },

  /* ========================================================================
     終章「これから生まれる夢」 (ch7 — 5 events)
     ======================================================================== */
  {
    id: 'ch7_01_world_regenerated',
    chapterId: 'ch7',
    order: 1,
    title: 'めぐり始めた世界',
    category: 'main',
    required: true,
    priority: 99,
    areaId: 5,
    locationLabel: '再生された夢の遊園地',
    defaultBg: 'area-5',
    bgm: 'title',
    allowedScreens: ['lab', 'story'],
    triggers: ['chain'],
    requires: ['ch6_10_world_regeneration_climax'],
    conditions: {areaDone: 5},
    replayable: true,
    chainNext: 'ch7_02_memory_montage',
    steps: [
      {
        id: 'c7_01_1',
        type: 'narrate',
        bg: 'area-5',
        fx: 'sparkle',
        text: '夢の循環が再びつながった遊園地の空には、星屑のように柔らかなユメルの粒が舞っていた。仲間たちも消えたり離れたりすることなく、嬉しそうに新しい光を見上げている。'
      },
      {
        id: 'c7_01_br',
        type: 'branch',
        cases: [
          {when: {starterIs: 'por'}, goto: 'c7_01_por'},
          {when: {starterIs: 'pap'}, goto: 'c7_01_pap'},
          {when: {starterIs: 'mel'}, goto: 'c7_01_mel'}
        ],
        elseGoto: 'c7_01_por'
      },
      {
        id: 'c7_01_por',
        type: 'say',
        speaker: 'ティティ',
        portrait: 'titi-smile',
        pet: '$starter',
        text: '「最初に工房で目を覚ましたとき、{{starter.name}}が灯してくれた小さな光。あの光が、とうとう世界ぜんぶとつながったんだね。」'
      },
      {id: 'c7_01_j1', type: 'goto', target: 'c7_01_fin'},
      {
        id: 'c7_01_pap',
        type: 'say',
        speaker: 'ティティ',
        portrait: 'titi-smile',
        pet: '$starter',
        text: '「最初に窓の外を見上げて羽ばたいた{{starter.name}}。いま、あのときよりずっと広くて自由な空が、どこまでも続いているよ。」'
      },
      {id: 'c7_01_j2', type: 'goto', target: 'c7_01_fin'},
      {
        id: 'c7_01_mel',
        type: 'say',
        speaker: 'ティティ',
        portrait: 'titi-smile',
        pet: '$starter',
        text: '「最初に工房で優しく響いた{{starter.name}}の歌。その音色が、いまは世界中の夢と重なって合唱しているみたいだね。」'
      },
      {id: 'c7_01_fin', type: 'end'}
    ]
  },

  {
    id: 'ch7_02_memory_montage',
    chapterId: 'ch7',
    order: 2,
    title: 'わたしたちの思い出の軌跡',
    category: 'main',
    required: true,
    priority: 98,
    areaId: 5,
    locationLabel: '星屑の記憶の回廊',
    defaultBg: 'area-5',
    bgm: 'title',
    allowedScreens: ['lab', 'story'],
    triggers: ['chain'],
    requires: ['ch7_01_world_regenerated'],
    conditions: {areaDone: 5},
    replayable: true,
    chainNext: 'ch7_03_restored_park_still',
    steps: [
      {
        id: 'c7_02_1',
        type: 'narrate',
        text: '穏やかに舞う光の中で、これまで星屑工房とユメリア各地で重ねてきた日々の記録が、温かな走馬灯のように浮かび上がった。'
      },
      {
        id: 'c7_02_montage',
        type: 'memoryMontage',
        title: 'これまでの旅と仲間たちの記録',
        text: 'あなたが歩んだ研究と出会いの記録が、これからの世界を支えていく。'
      },
      {
        id: 'c7_02_2',
        type: 'say',
        speaker: 'ティティ',
        portrait: 'titi-smile',
        text: '「ひとつひとつの出会いや試行錯誤が、ちゃんと今につながっていたんだね。みんな、ここまで一緒に歩いてくれて本当にありがとう。」'
      },
      {id: 'c7_02_fin', type: 'end'}
    ]
  },

  {
    id: 'ch7_03_restored_park_still',
    chapterId: 'ch7',
    order: 3,
    title: '夢が帰る場所',
    category: 'main',
    required: true,
    priority: 97,
    areaId: 5,
    locationLabel: '再生された夢の遊園地',
    defaultBg: 'event-ending',
    bgm: 'title',
    allowedScreens: ['lab', 'story'],
    triggers: ['chain'],
    requires: ['ch7_02_memory_montage'],
    conditions: {areaDone: 5},
    replayable: true,
    chainNext: 'ch7_04_workshop_journal',
    steps: [
      {
        id: 'c7_03_1',
        type: 'narrate',
        bg: 'event-ending',
        portrait: null,
        pet: null,
        fx: 'radiance',
        se: 'care',
        text: '灯りの戻ったメリーゴーラウンドが静かに回り、色とりどりの光が夜空へ溶けていく。かつて忘れられた玩具たちが、もう一度新しい夢と出会える場所がここに戻ってきた。'
      },
      {
        id: 'c7_03_2',
        type: 'say',
        speaker: 'ティティ',
        bg: 'event-ending',
        text: '「おばあちゃん、見てるかな……。大切なものを守ることと、自由に生きていけること。その両方がかなう場所を、これからもみんなで育てていくね。」'
      },
      {id: 'c7_03_fin', type: 'end'}
    ]
  },

  {
    id: 'ch7_04_workshop_journal',
    chapterId: 'ch7',
    order: 4,
    title: '星屑工房とあたらしい研究日誌',
    category: 'main',
    required: true,
    priority: 96,
    areaId: null,
    locationLabel: '星屑工房',
    defaultBg: 'scene-lab-night',
    bgm: 'lab',
    allowedScreens: ['lab', 'story'],
    triggers: ['chain'],
    requires: ['ch7_03_restored_park_still'],
    conditions: {areaDone: 5},
    replayable: true,
    chainNext: 'ch7_05_new_dream_era',
    steps: [
      {
        id: 'c7_04_1',
        type: 'narrate',
        bg: 'scene-lab-night',
        fx: null,
        pet: '$leader',
        text: '星屑工房へ戻ると、あたたかなランプの下で仲間たちがそれぞれのんびりと過ごしていた。ティティは祖母の日誌の隣に、自分自身の新しい研究日誌を開いてペンを走らせた。'
      },
      {
        id: 'c7_04_2',
        type: 'journal',
        title: 'ティティの研究日誌 ―― 新夢時代の記録',
        prop: 'item-celestia-journal',
        se: 'page',
        text: '「夢の循環の再生を確認。各地域の環境状態は、これからも観察を続ける必要がある。\nトイメルたちは同じ種族であっても異なる行動を選び、仲間との経験によって新しい関係を築いていく。\nわたしがまだ知らない夢が、この世界にはたくさんある。だから、研究はここで終わりじゃない。」'
      },
      {
        id: 'c7_04_3',
        type: 'narrate',
        portrait: 'titi-gentle',
        prop: null,
        text: 'インクが乾くのを待って日誌を閉じると、胸元のハートの魔法鍵が穏やかにきらめいた。'
      },
      {id: 'c7_04_fin', type: 'end'}
    ]
  },

  {
    id: 'ch7_05_new_dream_era',
    chapterId: 'ch7',
    order: 5,
    title: 'これから生まれる夢',
    category: 'main',
    required: true,
    priority: 95,
    areaId: null,
    locationLabel: '星屑工房',
    defaultBg: 'scene-lab',
    bgm: 'lab',
    allowedScreens: ['lab', 'story'],
    triggers: ['chain'],
    requires: ['ch7_04_workshop_journal'],
    conditions: {areaDone: 5},
    replayable: true,
    onCompleteFlags: {mainStoryCleared: true},
    steps: [
      {
        id: 'c7_05_1',
        type: 'narrate',
        bg: 'scene-lab',
        pet: '$leader',
        text: 'ティティは星屑工房の扉をそっと押し開けた。朝の光に似た柔らかな星明かりが、仲間たちの待つ世界へと続いている。'
      },
      {
        id: 'c7_05_2',
        type: 'say',
        speaker: 'ティティ',
        portrait: 'titi-smile',
        pet: '$leader',
        se: 'goal',
        text: '「さあ、今日はどんな夢を見つけようか。」'
      },
      {
        id: 'c7_05_3',
        type: 'narrate',
        text: '――メインストーリー完結。星屑工房での研究、全32種の収集、育成、進化、夢融合、探索、コンテストはこれからも自由に続けられます。'
      },
      {id: 'c7_05_fin', type: 'end'}
    ]
  }
];
