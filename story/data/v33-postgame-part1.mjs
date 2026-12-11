/* ==========================================================================
   VER.3.3 — STAGE 29: POST-GAME STORY PART 1 (ARCS 1–3, 12 FULL EVENTS)
   - Arc 1「新しい朝の研究所」 (3 events)
   - Arc 2「受け継がれた研究の続き」 (3 events)
   - Arc 3「再び巡る六つの夢」 (6 regional post-restoration events: areas 0..5)
   - Strictly grounded in Ver.3.1/3.2 world bible:
     * Celestia's voice appears ONLY through her existing written journals/letters.
     * Uses ONLY existing 146 official assets & valid cast/template refs.
     * Replayable & preserves formal game state intact.
   ========================================================================== */

export const V33_POSTGAME_EVENTS_PART1 = [
  /* ========================================================================
     第一話群「新しい朝の研究所」 (pg_arc1 — 3 events)
     ======================================================================== */
  {
    id: 'pg_01_01_new_morning',
    chapterId: 'pg_arc1',
    order: 1,
    title: '新しい朝',
    category: 'postgame',
    albumCategory: 'research',
    required: false,
    priority: 82,
    areaId: null,
    locationLabel: '星屑工房・新しい朝',
    defaultBg: 'scene-lab',
    bgm: 'lab',
    allowedScreens: ['lab', 'journal'],
    triggers: ['postgame_lab', 'manual'],
    conditions: {postGameUnlocked: true},
    replayable: true,
    chainNext: 'pg_01_02_blank_research_page',
    summary: '夢の循環が戻った後の星屑工房で、ティティは使命が終わったその先の穏やかな朝を迎える。',
    steps: [
      {
        id: 'pg1_1_1',
        type: 'narrate',
        bg: 'scene-lab',
        bgLabel: '星屑工房',
        fx: 'sparkle',
        text: '六つの地域をめぐる夢の光が戻ってから、星屑工房の窓辺に差し込む光は、どこか柔らかな色を帯びるようになった。'
      },
      {
        id: 'pg1_1_2',
        type: 'say',
        speaker: 'ティティ',
        portrait: 'titi-gentle',
        pet: '$leader',
        text: '「おはよう、{{leader.name}}。……なんだか今日は、いつもよりずっと空気が軽い気がするね。」'
      },
      {
        id: 'pg1_1_3',
        type: 'narrate',
        pet: '$leader',
        text: '作業台の上では{{leader.name}}が心地よさそうに耳や羽を揺らし、窓の外から届いた淡いユメルの粒に鼻先を近づけている。'
      },
      {
        id: 'pg1_1_4',
        type: 'say',
        speaker: 'ティティ',
        portrait: 'titi-thoughtful',
        pet: '$leader',
        text: '「こんぺいとうの森から夢の遊園地まで、全部の修復が終わったとき……少しだけ『これで役目は終わりなのかな』って思ってたんだ。」'
      },
      {
        id: 'pg1_1_5',
        type: 'say',
        speaker: 'ティティ',
        portrait: 'titi-smile',
        pet: '$leader',
        text: '「でも違うね。みんなは今もここで伸びをしたり、新しい遊びを見つけたりしてる。世界も、昨日とは少し違うリズムで息をしているんだもん。」'
      },
      {
        id: 'pg1_1_6',
        type: 'narrate',
        pet: '$leader',
        text: '大きな使命を終えた朝は、終わりではなく始まりだった。机の端には、まだ一度も開いていない新しい研究日誌が静かに置かれている。'
      },
      {id: 'pg1_1_fin', type: 'end'}
    ]
  },

  {
    id: 'pg_01_02_blank_research_page',
    chapterId: 'pg_arc1',
    order: 2,
    title: 'まっさらな研究の頁',
    category: 'postgame',
    albumCategory: 'research',
    required: false,
    priority: 81,
    areaId: null,
    locationLabel: '星屑工房・研究机',
    defaultBg: 'scene-lab',
    bgm: 'lab',
    allowedScreens: ['lab', 'journal'],
    triggers: ['chain', 'manual'],
    requires: ['pg_01_01_new_morning'],
    conditions: {postGameUnlocked: true},
    replayable: true,
    chainNext: 'pg_01_03_small_question',
    summary: 'ティティはまっさらな頁を開き、誰かから与えられた課題ではない「自分の研究」の扉を開く。',
    steps: [
      {
        id: 'pg1_2_1',
        type: 'narrate',
        bg: 'scene-lab',
        prop: 'item-celestia-journal',
        text: 'ティティはこれまで使い込んできた研究日誌の横に、新しい革装の帳面をそっと広げた。インクの染みひとつない、まっさらな羊皮紙の頁だった。'
      },
      {
        id: 'pg1_2_2',
        type: 'say',
        speaker: 'ティティ',
        portrait: 'titi-thoughtful',
        prop: 'item-celestia-journal',
        text: '「今まではね、『止まった夢を戻さなきゃ』『おばあさまの記録をたどらなきゃ』って、いつも目の前の目標を追いかけていたんだ。」'
      },
      {
        id: 'pg1_2_3',
        type: 'say',
        speaker: 'ティティ',
        portrait: 'titi-gentle',
        pet: '$leader',
        text: '「でもこれからは、誰かに急かされて書く記録じゃない。わたしが『どうしてだろう？』『もっと知りたいな』って思ったことを、自分の言葉で書いていいんだよね。」'
      },
      {
        id: 'pg1_2_4',
        type: 'choice',
        portrait: 'titi-smile',
        pet: '$leader',
        text: 'ティティは羽ペンを構え、新しい研究日誌の一行目に込める気持ちを思い浮かべた。',
        options: [
          {id: 'wonder', label: '仲間たちの小さな不思議をたくさん見つけたい', goto: 'pg1_2_br_a', setFlag: {key: 'v33FirstNote', value: 'wonder'}},
          {id: 'world', label: '再生した世界がどう育つのかを見届けたい', goto: 'pg1_2_br_b', setFlag: {key: 'v33FirstNote', value: 'world'}}
        ]
      },
      {
        id: 'pg1_2_br_a',
        type: 'say',
        speaker: 'ティティ',
        portrait: 'titi-smile',
        pet: '$leader',
        text: '「うん！ {{leader.name}}やみんなの、同じようで少しずつ違う仕草や気持ち――そういう小さな不思議を、ひとつずつ大事に書き留めていこう。」'
      },
      {id: 'pg1_2_j1', type: 'goto', target: 'pg1_2_5'},
      {
        id: 'pg1_2_br_b',
        type: 'say',
        speaker: 'ティティ',
        portrait: 'titi-smile',
        pet: '$leader',
        text: '「うん！ 夢が巡り始めた六つの地域と、そこに生きる生命がこれからどんなふうに響き合うのか――わたしの目で確かめに行こう。」'
      },
      {
        id: 'pg1_2_5',
        type: 'journal',
        title: '新しい研究日誌・扉の言葉',
        text: '『生命共生研究・続編』――受け継いだ夢の先で、仲間たちと共に見つける新しい問いの記録。'
      },
      {id: 'pg1_2_fin', type: 'end'}
    ]
  },

  {
    id: 'pg_01_03_small_question',
    chapterId: 'pg_arc1',
    order: 3,
    title: '小さな疑問から',
    category: 'postgame',
    albumCategory: 'research',
    required: false,
    priority: 80,
    areaId: null,
    locationLabel: '星屑工房',
    defaultBg: 'scene-lab',
    bgm: 'lab',
    allowedScreens: ['lab', 'journal'],
    triggers: ['chain', 'manual'],
    requires: ['pg_01_02_blank_research_page'],
    conditions: {postGameUnlocked: true},
    replayable: true,
    summary: '高度生命共生研究・魔法現象図鑑・自由観察という三つの新しい学び方が日誌に開かれる。',
    steps: [
      {
        id: 'pg1_3_1',
        type: 'say',
        speaker: 'ティティ',
        portrait: 'titi',
        pet: '$leader',
        text: '「せっかくだから、これからの観察を六つの分野に分けて整理してみようと思うの。」'
      },
      {
        id: 'pg1_3_2',
        type: 'say',
        speaker: 'ティティ',
        portrait: 'titi-determined',
        pet: '$leader',
        text: '「『生命と個性』『能力と共鳴』『友情と共同生活』『地域と生態系』『夢と記憶』、そして『夢の循環』――六つの扉から、ゆっくり調べていこう！」'
      },
      {
        id: 'pg1_3_3',
        type: 'narrate',
        prop: 'item-celestia-journal',
        text: 'さらにティティは、工房や地域で時おり現れる不思議な光の揺らぎを書き留めるための「魔法現象図鑑」と、決まった枠にとらわれずに気づきを残す「自由観察」の余白も用意した。'
      },
      {
        id: 'pg1_3_4',
        type: 'say',
        speaker: 'ティティ',
        portrait: 'titi-smile',
        pet: '$leader',
        text: '「急がなくていいんだよね。{{leader.name}}たちと一緒に歩いて、見つけて、比べてみて――『物語・日誌』の『高度研究』からいつでも記録をまとめられるよ！」'
      },
      {id: 'pg1_3_fin', type: 'end'}
    ]
  },

  /* ========================================================================
     第二話群「受け継がれた研究の続き」 (pg_arc2 — 3 events)
     ======================================================================== */
  {
    id: 'pg_02_01_grandmothers_margin',
    chapterId: 'pg_arc2',
    order: 4,
    title: '祖母が残した余白',
    category: 'postgame',
    albumCategory: 'research',
    required: false,
    priority: 72,
    areaId: null,
    locationLabel: '星屑工房・記録棚',
    defaultBg: 'scene-lab',
    bgm: 'lab',
    allowedScreens: ['lab', 'journal'],
    triggers: ['manual'],
    requires: ['pg_01_03_small_question'],
    conditions: {postGameUnlocked: true},
    replayable: true,
    summary: '祖母セレスティアの既存の研究記録を読み返したティティは、記録のあちこちに残された意図的な「余白」に気づく。',
    steps: [
      {
        id: 'pg2_1_1',
        type: 'narrate',
        bg: 'scene-lab',
        prop: 'item-celestia-journal',
        text: '新しい研究の計画を立てるうち、ティティは書棚に並んだ祖母セレスティアの古い研究記録をもう一度そっと手に取り、頁をめくり直した。'
      },
      {
        id: 'pg2_1_2',
        type: 'say',
        speaker: 'ティティ',
        portrait: 'titi-surprised',
        prop: 'item-celestia-journal',
        text: '「あれ……前に読んだときは気づかなかったけど、おばあさまの記録、どの章の終わりにも少しだけ白い余白が残ってる。」'
      },
      {
        id: 'pg2_1_3',
        type: 'letter',
        speaker: 'セレスティアの既存記録より',
        portrait: 'celestia-portrait',
        title: '保存研究録・末尾の覚書',
        text: '『保存は生命と記憶を嵐から守るための手段にすぎない。やがて再び夢が巡る日には、わたしとは違う目で生命を見つめる誰かが、この先の頁を書き継ぐであろう。』'
      },
      {
        id: 'pg2_1_4',
        type: 'say',
        speaker: 'ティティ',
        portrait: 'titi-gentle',
        pet: '$leader',
        text: '「そうだったんだ……。おばあさまは、自分の記録を完成品だとは思っていなかったんだね。」'
      },
      {
        id: 'pg2_1_5',
        type: 'narrate',
        pet: '$leader',
        text: 'セレスティアが残したのは絶対の正解ではなく、未来の研究者が自らの観察で確かめ直せるように開かれた余白だった。'
      },
      {id: 'pg2_1_fin', type: 'end'}
    ]
  },

  {
    id: 'pg_02_02_questions_not_answers',
    chapterId: 'pg_arc2',
    order: 5,
    title: '答えではなく問い',
    category: 'postgame',
    albumCategory: 'research',
    required: false,
    priority: 71,
    areaId: null,
    locationLabel: '星屑工房・夜の机',
    defaultBg: 'scene-lab-night',
    bgm: 'lab',
    allowedScreens: ['lab', 'journal'],
    triggers: ['manual'],
    requires: ['pg_02_01_grandmothers_margin'],
    conditions: {postGameUnlocked: true, v33ResearchCountMin: 1},
    replayable: true,
    summary: '祖母の記述をひとつの仮説として捉え直し、ティティは「答え」ではなく「問い」を受け継ぐ覚悟を持つ。',
    steps: [
      {
        id: 'pg2_2_1',
        type: 'narrate',
        bg: 'scene-lab-night',
        bgLabel: '星屑工房・夜',
        text: 'ランプの柔らかな灯りの下、ティティは祖母の記録と自分の最初の高度研究メモを並べて見比べていた。'
      },
      {
        id: 'pg2_2_2',
        type: 'say',
        speaker: 'ティティ',
        portrait: 'titi-thoughtful',
        pet: '$leader',
        text: '「ねえ{{leader.name}}。おばあさまの時代は、夢が失われかけていたから『どうやって守るか』を一番に考えていたんだよね。」'
      },
      {
        id: 'pg2_2_3',
        type: 'say',
        speaker: 'ティティ',
        portrait: 'titi-determined',
        pet: '$leader',
        text: '「だから今のユメリアで起きていることは、おばあさまの記録をそのまま写すだけじゃ足りないんだ。記録を大切な『仮説』として読んで、今の仲間たちの姿で確かめ直さなくちゃ。」'
      },
      {
        id: 'pg2_2_4',
        type: 'say',
        speaker: 'ティティ',
        portrait: 'titi-gentle',
        pet: '$leader',
        text: '「もし昔と違う結果が出たとしても、それはおばあさまが間違っていたんじゃなくて、世界がちゃんと前に進んだ証なんだと思う。」'
      },
      {
        id: 'pg2_2_5',
        type: 'narrate',
        pet: '$leader',
        text: '机の上で{{leader.name}}が小さく頷くように鳴いた。受け継ぐとは繰り返すことではなく、問いを自分の手へ抱き直すことなのだと、ティティは静かに腑に落ちた。'
      },
      {id: 'pg2_2_fin', type: 'end'}
    ]
  },

  {
    id: 'pg_02_03_my_observation_log',
    chapterId: 'pg_arc2',
    order: 6,
    title: 'わたしの観察記録',
    category: 'postgame',
    albumCategory: 'research',
    required: false,
    priority: 70,
    areaId: null,
    locationLabel: '星屑工房',
    defaultBg: 'scene-lab',
    bgm: 'lab',
    allowedScreens: ['lab', 'journal'],
    triggers: ['manual'],
    requires: ['pg_02_02_questions_not_answers'],
    conditions: {postGameUnlocked: true, v33ResearchCountMin: 3},
    replayable: true,
    summary: '複数の高度研究をまとめたティティは、祖母の筆跡の隣に並ぶ「自分だけの研究の言葉」を手に入れ始める。',
    steps: [
      {
        id: 'pg2_3_1',
        type: 'narrate',
        bg: 'scene-lab',
        prop: 'item-celestia-journal',
        text: '数件の高度研究を書き終えた新しい研究日誌は、いつの間にか付箋やスケッチで賑やかな厚みを持つようになっていた。'
      },
      {
        id: 'pg2_3_2',
        type: 'say',
        speaker: 'ティティ',
        portrait: 'titi-smile',
        pet: '$leader',
        text: '「見て見て、{{leader.name}}！ 『観察した事実』と『比べて気づいたこと』、それに『まだ分からないこと』――並べて書くと、次の疑問がどんどん浮かんでくるね。」'
      },
      {
        id: 'pg2_3_3',
        type: 'say',
        speaker: 'ティティ',
        portrait: 'titi-gentle',
        pet: '$leader',
        text: '「おばあさまの文字はいつも静かで真っすぐだけど、わたしのノートはみんなの足跡やちょっとした寄り道がいっぱい。……でも、それがわたしらしい研究なのかもしれない。」'
      },
      {
        id: 'pg2_3_4',
        type: 'narrate',
        pet: '$leader',
        text: '誰かの影を追うのではなく、仲間たちと歩いた等身大の記録を重ねること。その手応えが、六つの地域をもう一度巡る力になっていった。'
      },
      {id: 'pg2_3_fin', type: 'end'}
    ]
  },

  /* ========================================================================
     第三話群「再び巡る六つの夢」 (pg_arc3 — 6 regional events, areas 0..5)
     ======================================================================== */
  {
    id: 'pg_03_01_sugar_flowers_again',
    chapterId: 'pg_arc3',
    order: 7,
    title: 'ふたたび咲く砂糖花',
    category: 'postgame',
    albumCategory: 'research',
    required: false,
    priority: 74,
    areaId: 0,
    locationLabel: 'こんぺいとうの森・砂糖花の泉',
    defaultBg: 'area-0',
    bgm: 'map',
    allowedScreens: ['map', 'lab', 'journal'],
    triggers: ['manual'],
    requires: ['pg_01_03_small_question'],
    conditions: {postGameUnlocked: true, v33PostClearAreaObserved: 0},
    replayable: true,
    summary: '再生後のこんぺいとうの森を再訪し、夢の「生成と成長」が再び息づいている姿を確かめる。',
    steps: [
      {
        id: 'pg3_1_1',
        type: 'narrate',
        bg: 'area-0',
        bgLabel: 'こんぺいとうの森',
        fx: 'sparkle',
        text: '再び足を踏み入れたこんぺいとうの森では、かつてしおれかけていた砂糖花たちが、朝露のような光の粒を花弁に宿して揺れていた。'
      },
      {
        id: 'pg3_1_2',
        type: 'say',
        speaker: 'ティティ',
        portrait: 'titi-smile',
        pet: '$leader',
        text: '「わあ……最初に来たときと、森の匂いがまるで違うね！ 甘いだけじゃなくて、生まれたばかりの芽みたいにみずみずしいよ。」'
      },
      {
        id: 'pg3_1_3',
        type: 'narrate',
        pet: '$leader',
        text: '{{leader.name}}が泉のほとりで足を止めると、水面から小さな光の泡がいくつも昇り、風に揺れる花びらへ溶け込んでいった。'
      },
      {
        id: 'pg3_1_4',
        type: 'say',
        speaker: 'ティティ',
        portrait: 'titi-thoughtful',
        pet: '$leader',
        text: '「ここは夢が生まれ、育つ場所なんだね。ただ昔と同じ花が咲くだけじゃなく、毎日新しい色の粒が芽生えている……。ちゃんと日誌に書き留めておこう！」'
      },
      {
        id: 'pg3_1_5',
        type: 'observe',
        title: '地域観察記録・こんぺいとうの森',
        text: '役割：夢の生成と成長。修復後の砂糖花の泉は安定してユメルを湧き出させ、森の植物と野生トイメルの暮らしを支えている。'
      },
      {id: 'pg3_1_fin', type: 'end'}
    ]
  },

  {
    id: 'pg_03_02_what_rainbow_carries',
    chapterId: 'pg_arc3',
    order: 8,
    title: '虹が運ぶもの',
    category: 'postgame',
    albumCategory: 'research',
    required: false,
    priority: 74,
    areaId: 1,
    locationLabel: 'マシュマロ雲海・虹の紡ぎ台',
    defaultBg: 'area-1',
    bgm: 'map',
    allowedScreens: ['map', 'lab', 'journal'],
    triggers: ['manual'],
    requires: ['pg_01_03_small_question'],
    conditions: {postGameUnlocked: true, v33PostClearAreaObserved: 1},
    replayable: true,
    summary: '再生後のマシュマロ雲海を再訪し、夢の「輸送と分配」を担う虹と風のめぐりを確かめる。',
    steps: [
      {
        id: 'pg3_2_1',
        type: 'narrate',
        bg: 'area-1',
        bgLabel: 'マシュマロ雲海',
        fx: 'sparkle',
        text: 'マシュマロ雲海の空には幾筋もの淡い虹が伸び、ふわふわと浮かぶ雲の島々を緩やかに結び合わせていた。'
      },
      {
        id: 'pg3_2_2',
        type: 'say',
        speaker: 'ティティ',
        portrait: 'titi-smile',
        pet: '$leader',
        text: '「虹の紡ぎ台が止まっていた頃は、空の向こうまでずっと静まり返っていたのに……今は風が色の帯を運んでいるみたい！」'
      },
      {
        id: 'pg3_2_3',
        type: 'narrate',
        pet: '$leader',
        text: '通り抜けるそよ風に{{leader.name}}が目を細めると、森の方角から届いた柔らかな光の帯が雲海で枝分かれし、遠くの山や湖の方へ流れ去っていくのが見えた。'
      },
      {
        id: 'pg3_2_4',
        type: 'say',
        speaker: 'ティティ',
        portrait: 'titi-gentle',
        pet: '$leader',
        text: '「一箇所に溜め込むんじゃなくて、必要なところへ届けて分ける――それがこの空の役目なんだね。誰かの夢を遠くの誰かへ運ぶ、やさしい橋みたいに。」'
      },
      {
        id: 'pg3_2_5',
        type: 'observe',
        title: '地域観察記録・マシュマロ雲海',
        text: '役割：夢の輸送と分配。虹の紡ぎ台から伸びる気流が、各地で生まれたユメルを偏りなくユメリア全域へと運び分けている。'
      },
      {id: 'pg3_2_fin', type: 'end'}
    ]
  },

  {
    id: 'pg_03_03_crystals_holding_light',
    chapterId: 'pg_arc3',
    order: 9,
    title: '光を蓄える結晶',
    category: 'postgame',
    albumCategory: 'research',
    required: false,
    priority: 74,
    areaId: 2,
    locationLabel: 'ジュエルクリスタル洞窟・結晶柱',
    defaultBg: 'area-2',
    bgm: 'map',
    allowedScreens: ['map', 'lab', 'journal'],
    triggers: ['manual'],
    requires: ['pg_01_03_small_question'],
    conditions: {postGameUnlocked: true, v33PostClearAreaObserved: 2},
    replayable: true,
    summary: '再生後のジュエルクリスタル洞窟を再訪し、閉じ込めるのではない「蓄積と放出」の調和を見つめる。',
    steps: [
      {
        id: 'pg3_3_1',
        type: 'narrate',
        bg: 'area-2',
        bgLabel: 'ジュエルクリスタル洞窟',
        fx: 'sparkle',
        text: 'かつて凍りついたように沈黙していた結晶柱は、いま穏やかな呼吸のように光を取り込み、また静かに洞窟の奥へと返し続けていた。'
      },
      {
        id: 'pg3_3_2',
        type: 'say',
        speaker: 'ティティ',
        portrait: 'titi-thoughtful',
        pet: '$leader',
        text: '「ここでおばあさまの保存研究を読んだとき、『蓄えること』と『閉じ込めること』は同じなのかなって悩んだのを覚えてる。」'
      },
      {
        id: 'pg3_3_3',
        type: 'narrate',
        pet: '$leader',
        text: '{{leader.name}}が結晶のそばに寄り添うと、透き通った柱の内部で淡い光が脈打ち、まるで応え返すように小さな澄んだ音が響いた。'
      },
      {
        id: 'pg3_3_4',
        type: 'say',
        speaker: 'ティティ',
        portrait: 'titi-gentle',
        pet: '$leader',
        text: '「でも今の結晶は違うね。大切な記憶を壊れないように抱きしめながら、必要なときにはちゃんと外へ分け与えてる。守ることと巡らせることは、両立できるんだ。」'
      },
      {
        id: 'pg3_3_5',
        type: 'observe',
        title: '地域観察記録・ジュエルクリスタル洞窟',
        text: '役割：夢の蓄積と放出。結晶群は過剰なユメルを穏やかに蓄え、静かな時間帯や不足する場所へ少しずつ解き放つ調律の要となっていた。'
      },
      {id: 'pg3_3_fin', type: 'end'}
    ]
  },

  {
    id: 'pg_03_04_overlapping_songs',
    chapterId: 'pg_arc3',
    order: 10,
    title: '重なり合う歌',
    category: 'postgame',
    albumCategory: 'research',
    required: false,
    priority: 74,
    areaId: 3,
    locationLabel: '人魚のソーダ湖・貝殻の舞台',
    defaultBg: 'area-3',
    bgm: 'map',
    allowedScreens: ['map', 'lab', 'journal'],
    triggers: ['manual'],
    requires: ['pg_01_03_small_question'],
    conditions: {postGameUnlocked: true, v33PostClearAreaObserved: 3},
    replayable: true,
    summary: '再生後の人魚のソーダ湖を再訪し、異なる声や力が重なり合う「共鳴と多様性」を確かめる。',
    steps: [
      {
        id: 'pg3_4_1',
        type: 'narrate',
        bg: 'area-3',
        bgLabel: '人魚のソーダ湖',
        fx: 'sparkle',
        text: '透き通る水面からは細かなソーダの泡が絶え間なく弾け、貝殻の舞台の周囲にはいくつもの柔らかな旋律が波紋のように重なっていた。'
      },
      {
        id: 'pg3_4_2',
        type: 'say',
        speaker: 'ティティ',
        portrait: 'titi-smile',
        pet: '$leader',
        text: '「耳を澄ませてみて、{{leader.name}}。ひとつの歌だけじゃなくて、水の音も風の音も、野生の仲間たちの声も、全部ちがう高さなのに不思議とケンカしてないよ！」'
      },
      {
        id: 'pg3_4_3',
        type: 'narrate',
        pet: '$leader',
        text: '{{leader.name}}が小さく声を合わせると、湖面の波紋が一瞬だけ金色にきらめき、遠くの岩陰から返ってくる別の響きと優しく溶け合った。'
      },
      {
        id: 'pg3_4_4',
        type: 'say',
        speaker: 'ティティ',
        portrait: 'titi-gentle',
        pet: '$leader',
        text: '「みんな同じじゃなくてもいいんだよね。違う属性、違う能力、違う性格――違うからこそ、出会ったときに新しい和音が生まれるんだ。」'
      },
      {
        id: 'pg3_4_5',
        type: 'observe',
        title: '地域観察記録・人魚のソーダ湖',
        text: '役割：共鳴と多様性。異なる性質のユメルと生命の響きがぶつかり合わず重なり合い、より豊かな調和を生み出す場として息づいている。'
      },
      {id: 'pg3_4_fin', type: 'end'}
    ]
  },

  {
    id: 'pg_03_05_dreams_from_memory',
    chapterId: 'pg_arc3',
    order: 11,
    title: '記憶から育つ夢',
    category: 'postgame',
    albumCategory: 'research',
    required: false,
    priority: 74,
    areaId: 4,
    locationLabel: '月うさぎの花園・月時計',
    defaultBg: 'area-4',
    bgm: 'map',
    allowedScreens: ['map', 'lab', 'journal'],
    triggers: ['manual'],
    requires: ['pg_01_03_small_question'],
    conditions: {postGameUnlocked: true, v33PostClearAreaObserved: 4},
    replayable: true,
    summary: '再生後の月うさぎの花園を再訪し、過去の記憶が未来を縛らず祝福する「記憶と継承」の姿を確かめる。',
    steps: [
      {
        id: 'pg3_5_1',
        type: 'narrate',
        bg: 'area-4',
        bgLabel: '月うさぎの花園',
        fx: 'moonlight',
        text: '静かに針を進め続ける月時計のまわりでは、淡く光る月花が花びらを開き、穏やかな夜の気配を花園じゅうに満たしていた。'
      },
      {
        id: 'pg3_5_2',
        type: 'say',
        speaker: 'ティティ',
        portrait: 'titi-gentle',
        pet: '$leader',
        text: '「ここでおばあさまの夢の残響を聞いたとき、胸がきゅっとなったのを今でもはっきり覚えてる。」'
      },
      {
        id: 'pg3_5_3',
        type: 'say',
        speaker: 'ティティ',
        portrait: 'titi-thoughtful',
        pet: '$leader',
        text: '「でも今、動き続けている月時計を見ていると分かるの。思い出って、過去へ引き戻すための鎖じゃないんだね。」'
      },
      {
        id: 'pg3_5_4',
        type: 'narrate',
        pet: '$leader',
        text: '{{leader.name}}の足元で、古い花びらのすぐ隣から新しい蕾がゆっくりと頭をもたげている。過去の光を受けた土が、次の季節の花を育てていた。'
      },
      {
        id: 'pg3_5_5',
        type: 'say',
        speaker: 'ティティ',
        portrait: 'titi-smile',
        pet: '$leader',
        text: '「誰かが大切にした記憶があるから、その上に新しい夢が育っていける。……おばあさま、わたし、ちゃんと受け取ったよ。」'
      },
      {
        id: 'pg3_5_6',
        type: 'observe',
        title: '地域観察記録・月うさぎの花園',
        text: '役割：記憶と継承。動き続ける月時計のもとで、過去の記憶は停滞ではなく次の夢を芽吹かせるための土壌として受け渡されている。'
      },
      {id: 'pg3_5_fin', type: 'end'}
    ]
  },

  {
    id: 'pg_03_06_turning_mainspring',
    chapterId: 'pg_arc3',
    order: 12,
    title: '巡り続けるぜんまい',
    category: 'postgame',
    albumCategory: 'research',
    required: false,
    priority: 75,
    areaId: 5,
    locationLabel: '忘れられた夢の遊園地・夢の大ぜんまい',
    defaultBg: 'area-5',
    bgm: 'map',
    allowedScreens: ['map', 'lab', 'journal'],
    triggers: ['manual'],
    requires: ['pg_01_03_small_question'],
    conditions: {postGameUnlocked: true, v33PostClearAreaObserved: 5},
    replayable: true,
    summary: '再生後の忘れられた夢の遊園地を再訪し、五つの地域の光を結ぶ「夢の統合と再生」を見届ける。',
    steps: [
      {
        id: 'pg3_6_1',
        type: 'narrate',
        bg: 'area-5',
        bgLabel: '忘れられた夢の遊園地',
        fx: 'radiance',
        text: '観覧車の灯りがゆったりと夜空を描き、メリーゴーラウンドの柔らかな旋律が夢の大ぜんまいの規則正しい鼓動と重なっていた。'
      },
      {
        id: 'pg3_6_2',
        type: 'say',
        speaker: 'ティティ',
        portrait: 'titi-smile',
        pet: '$leader',
        text: '「ちゃんと回り続けてる……！ 誰かが無理に巻き続けなくても、六つの地域の光が互いに支え合って、ぜんまいを動かしているんだね。」'
      },
      {
        id: 'pg3_6_3',
        type: 'narrate',
        bg: 'event-dream-spring',
        fx: 'sparkle',
        pet: '$leader',
        text: '大ぜんまいの歯車の隙間を、森の甘やかな光、雲海の虹、洞窟の澄んだ輝き、湖の旋律、花園の月明かりがひとつに溶け合いながら通り抜けていく。'
      },
      {
        id: 'pg3_6_4',
        type: 'say',
        speaker: 'ティティ',
        portrait: 'titi-determined',
        pet: '$leader',
        text: '「『忘れられた』場所だったここは、もう終わりじゃなくて始まりの中継点なんだ。みんなと一緒に見たこの循環を、研究書にしっかり残そう！」'
      },
      {
        id: 'pg3_6_5',
        type: 'observe',
        title: '地域観察記録・忘れられた夢の遊園地',
        text: '役割：夢の統合と再生。五地域から届く異なる夢の流れが夢の大ぜんまいで結ばれ、再び世界全域へと送り出される循環が完成している。'
      },
      {id: 'pg3_6_fin', type: 'end'}
    ]
  }
];
