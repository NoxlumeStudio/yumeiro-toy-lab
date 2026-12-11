/* ==========================================================================
   VER.3.3 — STAGE 29: POST-GAME STORY PART 2 (ARCS 4–6, 8 FULL EVENTS)
   - Arc 4「小さな生命、大きな発見」 (3 events)
   - Arc 5「思い出が夢になるとき」 (3 events)
   - Arc 6「わたしの夢の研究」 (2 culmination events — NOT a replacement ending,
     NO staff roll, NO world reset!)
   - Strict anti-fabrication branching:
     * Branches cleanly when no same-species pair exists
     * Branches cleanly when sim friendship is absent / simEnabled is false
     * Branches cleanly when initial partner cannot be verified (YTL-019)
     * Branches cleanly when no evolution or dream fusion has occurred
   ========================================================================== */

export const V33_POSTGAME_EVENTS_PART2 = [
  /* ========================================================================
     第四話群「小さな生命、大きな発見」 (pg_arc4 — 3 events)
     ======================================================================== */
  {
    id: 'pg_04_01_nameless_individuality',
    chapterId: 'pg_arc4',
    order: 13,
    title: '同じ名前のない個性',
    category: 'postgame',
    albumCategory: 'research',
    required: false,
    priority: 73,
    areaId: null,
    locationLabel: '星屑工房・観察台',
    defaultBg: 'scene-lab',
    bgm: 'lab',
    allowedScreens: ['lab', 'journal'],
    triggers: ['manual'],
    requires: ['pg_01_03_small_question'],
    conditions: {postGameUnlocked: true, v33ResearchCompleted: 'L01'},
    replayable: true,
    summary: '図鑑の分類だけでは言い表せない、トイメル一匹一匹の個性と歩みの違いをティティが見つめ直す。',
    steps: [
      {
        id: 'pg4_1_1',
        type: 'narrate',
        bg: 'scene-lab',
        bgLabel: '星屑工房',
        text: '「生命と個性」の観察を書き留めていたティティは、工房でのびのびと過ごす仲間たちの姿にふとペンを止めた。'
      },
      {
        id: 'pg4_1_2',
        type: 'branch',
        cases: [
          {when: {hasSameSpeciesPair: true}, goto: 'pg4_1_same_species'}
        ],
        elseGoto: 'pg4_1_distinct_individuals'
      },
      {
        id: 'pg4_1_same_species',
        type: 'say',
        speaker: 'ティティ',
        portrait: 'titi-surprised',
        pet: '$leader',
        text: '「ふふ、不思議だよね。図鑑の上では同じ種族の仲間なのに、お気に入りの場所も、驚いたときの仕草も、ぜんぜん違うんだもの。」'
      },
      {
        id: 'pg4_1_same_2',
        type: 'narrate',
        pet: '$leader',
        text: '同じ形の耳や羽を持っていても、これまで歩いた道や重ねた時間が、その子だけの輪郭をくっきりと育てていた。'
      },
      {id: 'pg4_1_j1', type: 'goto', target: 'pg4_1_common'},
      {
        id: 'pg4_1_distinct_individuals',
        type: 'say',
        speaker: 'ティティ',
        portrait: 'titi-gentle',
        pet: '$leader',
        text: '「図鑑には種族の特徴や属性が書いてあるけれど、{{leader.name}}を見ていると、それだけじゃ半分も言い表せていないなって思うの。」'
      },
      {
        id: 'pg4_1_dist_2',
        type: 'narrate',
        pet: '$leader',
        text: '今この工房に暮らす{{petCount}}体の仲間は、どの種族であってもそれぞれ違う癖と歩みを持っている。'
      },
      {
        id: 'pg4_1_common',
        type: 'say',
        speaker: 'ティティ',
        portrait: 'titi-smile',
        pet: '$leader',
        text: '「種族の名前は入り口にすぎないんだね。大切なのは、今日ここで笑ったり眠ったりしている『その子自身』をちゃんと見ることなんだ。」'
      },
      {
        id: 'pg4_1_end_note',
        type: 'journal',
        title: '生命と個性・観察メモ',
        text: 'トイメルは図鑑の項目に収まりきる存在ではない。出会いの日、育てた時間、好きな場所の積み重ねが、同じ名前のない個性を育てる。'
      },
      {id: 'pg4_1_fin', type: 'end'}
    ]
  },

  {
    id: 'pg_04_02_light_beyond_one',
    chapterId: 'pg_arc4',
    order: 14,
    title: 'ひとつでは届かない光',
    category: 'postgame',
    albumCategory: 'research',
    required: false,
    priority: 73,
    areaId: null,
    locationLabel: '星屑工房・調律台',
    defaultBg: 'scene-lab',
    bgm: 'lab',
    allowedScreens: ['lab', 'journal'],
    triggers: ['manual'],
    requires: ['pg_01_03_small_question'],
    conditions: {postGameUnlocked: true, v33ResearchCompleted: 'A01'},
    replayable: true,
    summary: '異なる探索能力を持つ仲間同士が補い合い、環境と響き合う「共鳴」の意味を掘り下げる。',
    steps: [
      {
        id: 'pg4_2_1',
        type: 'narrate',
        bg: 'scene-lab',
        fx: 'sparkle',
        text: '「能力と共鳴」の記録を並べていたティティは、これまでの探索で仲間たちが発揮してきた力のメモを指でたどった。'
      },
      {
        id: 'pg4_2_2',
        type: 'say',
        speaker: 'ティティ',
        portrait: 'titi-thoughtful',
        pet: '$leader',
        text: '「飛行や水泳、発光に歌唱、採掘や魔法操作……どの能力も、それひとつで立派な力だよね。{{leader.name}}の{{leader.skill}}だって、何度もわたしたちを助けてくれた。」'
      },
      {
        id: 'pg4_2_3',
        type: 'say',
        speaker: 'ティティ',
        portrait: 'titi-smile',
        pet: '$leader',
        text: '「でもね、探索を続けていて気づいたの。ひとつの力が扉を開けたあと、別の力を持つ仲間がそっと隣に立つと、周りの光や空気がもっと優しく応えてくれるんだ。」'
      },
      {
        id: 'pg4_2_4',
        type: 'narrate',
        pet: '$leader',
        text: '足りないところを埋め合うだけではない。異なる性質が出会うことで初めて立ち上がる響き――それが人魚のソーダ湖で芽生えた「生命共生」の確かな手応えだった。'
      },
      {
        id: 'pg4_2_5',
        type: 'say',
        speaker: 'ティティ',
        portrait: 'titi-determined',
        pet: '$leader',
        text: '「『どれが一番強い力か』じゃなくて、『どう寄り添えば世界と響き合えるか』。それが、わたしの研究で見つけたかった答えのひとつなんだ！」'
      },
      {id: 'pg4_2_fin', type: 'end'}
    ]
  },

  {
    id: 'pg_04_03_living_together',
    chapterId: 'pg_arc4',
    order: 15,
    title: 'ともに暮らすということ',
    category: 'postgame',
    albumCategory: 'research',
    required: false,
    priority: 73,
    areaId: null,
    locationLabel: '星屑工房・夕暮れ',
    defaultBg: 'event-workshop-gathering',
    bgm: 'lab',
    allowedScreens: ['lab', 'journal'],
    triggers: ['manual'],
    requires: ['pg_01_03_small_question'],
    conditions: {postGameUnlocked: true, v33ResearchCompleted: 'S01'},
    replayable: true,
    summary: '研究対象と研究者を超え、星屑工房でともに暮らす仲間としての絆を静かに確かめる。',
    steps: [
      {
        id: 'pg4_3_1',
        type: 'narrate',
        bg: 'event-workshop-gathering',
        bgLabel: '星屑工房・語らいのひととき',
        fx: 'sparkle',
        text: '探索から帰ったあとの星屑工房に、穏やかな灯りがともる。作業台やクッションのあちこちで、仲間たちが思い思いの時間を過ごしていた。'
      },
      {
        id: 'pg4_3_2',
        type: 'branch',
        cases: [
          {when: {hasFriendshipPair: true}, goto: 'pg4_3_sim_friends'}
        ],
        elseGoto: 'pg4_3_party_bond'
      },
      {
        id: 'pg4_3_sim_friends',
        type: 'say',
        speaker: 'ティティ',
        portrait: 'titi-gentle',
        pet: '$leader',
        text: '「ほら、{{friendPair.a.name}}と{{friendPair.b.name}}、あんなに自然に寄り添って休んでる……。わたしが何か指示を出したわけでもないのにね。」'
      },
      {
        id: 'pg4_3_sim_2',
        type: 'narrate',
        text: '言葉を交わさなくても、互いの距離を測り、歩調を合わせ、安心できる場所を分け合う姿がそこにはあった。'
      },
      {id: 'pg4_3_j1', type: 'goto', target: 'pg4_3_common'},
      {
        id: 'pg4_3_party_bond',
        type: 'say',
        speaker: 'ティティ',
        portrait: 'titi-gentle',
        pet: '$leader',
        text: '「探索の途中で疲れたときも、工房でゆっくり羽を伸ばすときも、{{partyNames}}がそばにいてくれると空気がふっと温かくなるんだ。」'
      },
      {
        id: 'pg4_3_party_2',
        type: 'narrate',
        pet: '$leader',
        text: '一緒に歩き、同じ景色を見て、同じ屋根の下へ帰ってくる――その繰り返しが、言葉以上の信頼を静かに積み上げていた。'
      },
      {
        id: 'pg4_3_common',
        type: 'say',
        speaker: 'ティティ',
        portrait: 'titi-smile',
        pet: '$leader',
        text: '「ここは『トイメルを調べるだけの実験室』じゃないんだね。みんなと一緒に暮らして、一緒に明日を迎えるための、わたしたちの大切な家なんだ。」'
      },
      {id: 'pg4_3_fin', type: 'end'}
    ]
  },

  /* ========================================================================
     第五話群「思い出が夢になるとき」 (pg_arc5 — 3 events)
     ======================================================================== */
  {
    id: 'pg_05_01_first_page',
    chapterId: 'pg_arc5',
    order: 16,
    title: '最初の頁',
    category: 'postgame',
    albumCategory: 'research',
    required: false,
    priority: 73,
    areaId: null,
    locationLabel: '星屑工房・思い出アルバム',
    defaultBg: 'scene-lab',
    bgm: 'salon',
    allowedScreens: ['lab', 'journal'],
    triggers: ['manual'],
    requires: ['pg_01_03_small_question'],
    conditions: {postGameUnlocked: true, v33ResearchCompleted: 'M01'},
    replayable: true,
    summary: '思い出アルバムの最初の頁を開き、眠っていた玩具に初めて命が宿った日の記憶を振り返る。',
    steps: [
      {
        id: 'pg5_1_1',
        type: 'narrate',
        bg: 'scene-lab',
        prop: 'item-memory-album',
        text: '「夢と記憶」の観察を整理するため、ティティは机の上で思い出アルバムの最初の頁をそっと開いた。'
      },
      {
        id: 'pg5_1_2',
        type: 'branch',
        cases: [
          {when: {hasVerifiedInitialPartner: true}, goto: 'pg5_1_verified'}
        ],
        elseGoto: 'pg5_1_common_fallback'
      },
      {
        id: 'pg5_1_verified',
        type: 'say',
        speaker: 'ティティ',
        portrait: 'titi-gentle',
        pet: '$starter',
        prop: 'item-memory-album',
        text: '「最初の日、星屑工房で{{starter.name}}が目を覚ましてくれた瞬間――あの小さな鼓動を手のひらに感じたから、わたしはユメリアじゅうを歩ききれたんだよね。」'
      },
      {id: 'pg5_1_j1', type: 'goto', target: 'pg5_1_after'},
      {
        id: 'pg5_1_common_fallback',
        type: 'say',
        speaker: 'ティティ',
        portrait: 'titi-gentle',
        prop: 'item-memory-album',
        text: '「最初の日、星屑工房ではじめの仲間が目を覚ましてくれた瞬間――あの小さな鼓動を手のひらに感じたから、わたしはユメリアじゅうを歩ききれたんだよね。」'
      },
      {
        id: 'pg5_1_after',
        type: 'say',
        speaker: 'ティティ',
        portrait: 'titi-thoughtful',
        prop: 'item-memory-album',
        text: '「記録をたどるとね、始まりはいつだってすごくささやかなの。たったひとつの玩具を丁寧に修復して、夢の核にそっと手を添えた、あの小さな一歩から全部が始まったんだ。」'
      },
      {
        id: 'pg5_1_end_nar',
        type: 'narrate',
        prop: 'item-memory-album',
        text: '最初の頁は色あせることなく、今この瞬間に続くすべての出会いの根っこを静かに照らし続けていた。'
      },
      {id: 'pg5_1_fin', type: 'end'}
    ]
  },

  {
    id: 'pg_05_02_changing_form_continuing_memory',
    chapterId: 'pg_arc5',
    order: 17,
    title: '変わる姿、続いていく思い出',
    category: 'postgame',
    albumCategory: 'research',
    required: false,
    priority: 73,
    areaId: null,
    locationLabel: '星屑工房・思い出アルバム',
    defaultBg: 'scene-lab',
    bgm: 'salon',
    allowedScreens: ['lab', 'journal'],
    triggers: ['manual'],
    requires: ['pg_05_01_first_page'],
    conditions: {postGameUnlocked: true, v33ResearchCompleted: 'M02'},
    replayable: true,
    summary: '成長や変化の有無を問わず、日々の経験と思い出が途切れず続いていく生命の連続性を確かめる。',
    steps: [
      {
        id: 'pg5_2_1',
        type: 'narrate',
        bg: 'scene-lab',
        prop: 'item-memory-album',
        text: 'アルバムの頁を次々とめくるうち、そこには探索の足跡や育成の日々、そして仲間たちの小さな変化が丁寧に並んでいた。'
      },
      {
        id: 'pg5_2_2',
        type: 'branch',
        cases: [
          {when: {hasAnyEvolutionOrFusion: true}, goto: 'pg5_2_transformed'}
        ],
        elseGoto: 'pg5_2_steady_growth'
      },
      {
        id: 'pg5_2_transformed',
        type: 'say',
        speaker: 'ティティ',
        portrait: 'titi-gentle',
        pet: '$leader',
        prop: 'item-memory-album',
        text: '「姿が大きく変わったり、新しい夢のかたちへ歩み出したりしてもね――その前に過ごした日々や、呼ばれた名前や、一緒に見上げた空は、ひとつも消えずに続いてるんだよね。」'
      },
      {id: 'pg5_2_j1', type: 'goto', target: 'pg5_2_common'},
      {
        id: 'pg5_2_steady_growth',
        type: 'say',
        speaker: 'ティティ',
        portrait: 'titi-gentle',
        pet: '$leader',
        prop: 'item-memory-album',
        text: '「派手な変化がなくても、毎日少しずつ頼もしくなっていく{{leader.name}}やみんなの歩みは、ちゃんとアルバムの頁に刻まれて続いてるんだよね。」'
      },
      {
        id: 'pg5_2_common',
        type: 'say',
        speaker: 'ティティ',
        portrait: 'titi-smile',
        pet: '$leader',
        text: '「過去をそのまま凍らせて守るんじゃなくて、記憶を抱いたまま少しずつ変わっていける――それこそが、生きている夢の強さなんだと思う。」'
      },
      {
        id: 'pg5_2_note',
        type: 'journal',
        title: '夢と記憶・観察メモ',
        text: '記憶は変化を拒むものではない。姿や暮らしが移り変わっても、積み重ねた経験と思い出は新しい日々の中で確かに息づき続ける。'
      },
      {id: 'pg5_2_fin', type: 'end'}
    ]
  },

  {
    id: 'pg_05_03_blank_pages_ahead',
    chapterId: 'pg_arc5',
    order: 18,
    title: 'これからの空白',
    category: 'postgame',
    albumCategory: 'research',
    required: false,
    priority: 73,
    areaId: null,
    locationLabel: '星屑工房・窓辺',
    defaultBg: 'scene-lab-night',
    bgm: 'salon',
    allowedScreens: ['lab', 'journal'],
    triggers: ['manual'],
    requires: ['pg_05_02_changing_form_continuing_memory'],
    conditions: {postGameUnlocked: true, v33ResearchCountMin: 8},
    replayable: true,
    summary: 'アルバムの後半に残るたくさんの白い頁を見つめ、まだ見ぬ思い出を迎える喜びを言葉にする。',
    steps: [
      {
        id: 'pg5_3_1',
        type: 'narrate',
        bg: 'scene-lab-night',
        bgLabel: '星屑工房・星降る夜',
        prop: 'item-memory-album',
        text: '星明かりの差し込む窓辺で、ティティは思い出アルバムの最後の記録の、さらに先にある真っ白な頁をそっと撫でた。'
      },
      {
        id: 'pg5_3_2',
        type: 'say',
        speaker: 'ティティ',
        portrait: 'titi-gentle',
        pet: '$leader',
        prop: 'item-memory-album',
        text: '「こんなにたくさん歩いたのに、アルバムの後ろにはまだまだ白い頁がいっぱい残ってるね。」'
      },
      {
        id: 'pg5_3_3',
        type: 'say',
        speaker: 'ティティ',
        portrait: 'titi-smile',
        pet: '$leader',
        text: '「前は『空白』を見ると、何か忘れてしまったのかなって少し寂しくなってた。でも今は違うよ。この空白は、まだ出会っていない仲間や、明日生まれる思い出のための場所なんだもん。」'
      },
      {
        id: 'pg5_3_4',
        type: 'narrate',
        pet: '$leader',
        text: '過去の記憶を愛おしむ心と、未来の空白を楽しみにする心。そのふたつが揃ったとき、ティティの研究はいよいよひとつの大きな実りを迎えようとしていた。'
      },
      {id: 'pg5_3_fin', type: 'end'}
    ]
  },

  /* ========================================================================
     第六話群「わたしの夢の研究」 (pg_arc6 — 2 culmination events)
     - Reached via the 13 story-required tasks (12 basic/applied + C03).
     - Warm milestone of Titi's independence as a researcher; NOT a replacement
       ending, NO staff roll, NO world reset — play continues seamlessly!
     ======================================================================== */
  {
    id: 'pg_06_01_little_symbiosis_monograph',
    chapterId: 'pg_arc6',
    order: 19,
    title: '小さな生命共生研究書',
    category: 'postgame',
    albumCategory: 'research',
    required: false,
    priority: 85,
    areaId: null,
    locationLabel: '星屑工房・研究机',
    defaultBg: 'scene-lab',
    bgm: 'ritual',
    allowedScreens: ['lab', 'journal'],
    triggers: ['manual'],
    requires: ['pg_01_03_small_question'],
    conditions: {postGameUnlocked: true, v33MajorResearchReady: true},
    replayable: true,
    chainNext: 'pg_06_02_dreams_yet_to_be_born',
    summary: '六分野すべての観察と統合研究「新しい夢の循環」を結び、ティティ自身の最初の著作『小さな生命共生研究書』を綴じる。',
    steps: [
      {
        id: 'pg6_1_1',
        type: 'narrate',
        bg: 'scene-lab',
        bgLabel: '星屑工房',
        fx: 'sparkle',
        prop: 'item-celestia-journal',
        text: '六つの分野にわたる観察記録と、統合研究「新しい夢の循環」のまとめがすべて出揃った朝。ティティは丁寧に束ねた羊皮紙にリボンを通し、一冊の本として綴じ上げた。'
      },
      {
        id: 'pg6_1_2',
        type: 'say',
        speaker: 'ティティ',
        portrait: 'titi-smile',
        pet: '$leader',
        prop: 'item-celestia-journal',
        text: '「できた……！ 『小さな生命共生研究書』――第一巻。わたしと、{{partyNames}}、それに工房のみんなで一緒に書いた、はじめてのわたしの研究書だよ！」'
      },
      {
        id: 'pg6_1_3',
        type: 'narrate',
        prop: 'item-celestia-journal',
        text: '表紙を開くと、生命の個性、異なる能力の共鳴、仲間と暮らす時間、六つの地域の働き、思い出の連続性、そして新しい夢の循環が、飾らないティティ自身の言葉で結ばれていた。'
      },
      {
        id: 'pg6_1_4',
        type: 'journal',
        title: '小さな生命共生研究書・序文',
        text: '『夢は誰かひとりが閉じ込めて守るものではなく、異なる生命と地域が寄り添い、響き合い、記憶を次へ渡すことで巡り続ける。ここに記すのは、その始まりを仲間たちと確かめた記録である。――ティティ・メルレット』'
      },
      {
        id: 'pg6_1_5',
        type: 'say',
        speaker: 'ティティ',
        portrait: 'titi-gentle',
        pet: '$leader',
        text: '「おばあさまの保存研究録のすぐ隣に並べておこうね。……これで、受け継いだ研究の『続き』をちゃんと自分の手で書けた気がするよ。」'
      },
      {id: 'pg6_1_fin', type: 'end'}
    ]
  },

  {
    id: 'pg_06_02_dreams_yet_to_be_born',
    chapterId: 'pg_arc6',
    order: 20,
    title: 'これから生まれる夢',
    category: 'postgame',
    albumCategory: 'research',
    required: false,
    priority: 86,
    areaId: null,
    locationLabel: '星屑工房・窓辺の朝',
    defaultBg: 'event-workshop-gathering',
    bgm: 'title',
    allowedScreens: ['lab', 'journal'],
    triggers: ['chain', 'manual'],
    requires: ['pg_06_01_little_symbiosis_monograph'],
    conditions: {postGameUnlocked: true, v33MajorResearchReady: true},
    replayable: true,
    summary: '『小さな生命共生研究書』を棚に収めたティティと仲間たちは、まだ見ぬ未知の夢と自由な研究の日々へと歩み続ける。',
    steps: [
      {
        id: 'pg6_2_1',
        type: 'narrate',
        bg: 'event-workshop-gathering',
        bgLabel: '星屑工房・仲間たちと',
        fx: 'radiance',
        se: 'rare',
        text: '書棚に並んだ二冊の研究書――祖母セレスティアの保存研究録と、ティティの小さな生命共生研究書に、窓辺から柔らかな朝の光が降り注いだ。'
      },
      {
        id: 'pg6_2_2',
        type: 'say',
        speaker: 'ティティ',
        portrait: 'titi-gentle',
        pet: '$leader',
        text: '「ねえ{{leader.name}}。研究書を第一巻って書いたのはね、これで終わりにしたくなかったからなんだ。」'
      },
      {
        id: 'pg6_2_3',
        type: 'say',
        speaker: 'ティティ',
        portrait: 'titi-smile',
        pet: '$leader',
        text: '「まだ出会っていないトイメルも、見たことのない魔法現象も、時間帯を変えたら違う顔を見せる景色も、ユメリアにはきっとたくさん残ってる。」'
      },
      {
        id: 'pg6_2_4',
        type: 'choice',
        portrait: 'titi-smile',
        pet: '$leader',
        text: 'ティティはハートの魔法鍵をそっと握り、仲間たちへ笑みを向けた。',
        options: [
          {id: 'observe_more', label: 'もっとたくさんの不思議を仲間と観察し続けよう', goto: 'pg6_2_br_a', setFlag: {key: 'v33FutureWish', value: 'observe_more'}},
          {id: 'live_warmly', label: 'これからもこの工房で穏やかな日々を重ねていこう', goto: 'pg6_2_br_b', setFlag: {key: 'v33FutureWish', value: 'live_warmly'}}
        ]
      },
      {
        id: 'pg6_2_br_a',
        type: 'say',
        speaker: 'ティティ',
        portrait: 'titi-determined',
        pet: '$leader',
        text: '「うん！ 疑問が尽きないかぎり、わたしたちの冒険も研究もずっと続いていくよね。次はどんな発見が待ってるんだろう！」'
      },
      {id: 'pg6_2_j1', type: 'goto', target: 'pg6_2_5'},
      {
        id: 'pg6_2_br_b',
        type: 'say',
        speaker: 'ティティ',
        portrait: 'titi-gentle',
        pet: '$leader',
        text: '「うん！ 急がなくてもいい、競争しなくてもいい。みんなと笑いながら過ごす毎日そのものが、いちばん大切な夢なんだもんね。」'
      },
      {
        id: 'pg6_2_5',
        type: 'narrate',
        bg: 'scene-lab',
        fx: 'sparkle',
        pet: '$leader',
        text: '工房の扉の向こうには、六つの夢が巡り続ける広いユメリアが今日も広がっている。受け継いだ夢は確かにティティ自身の夢となり、これから生まれる新しい夢を静かに迎え入れていく。'
      },
      {
        id: 'pg6_2_6',
        type: 'say',
        speaker: 'ティティ',
        portrait: 'titi-smile',
        pet: '$leader',
        text: '「さあ、今日も行こうか、{{leader.name}}。これから生まれる夢に、会いに行こう！」'
      },
      {id: 'pg6_2_fin', type: 'end'}
    ]
  }
];
