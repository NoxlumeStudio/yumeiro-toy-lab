/* ==========================================================================
   VER.3.2 — STAGE 22: SPECIES STORIES PART 2 (16 SPECIES, 34 HANDCRAFTED EPISODES)
   Species covered: mer(2), ros(2), sod(2), opal(2), mira(2), cres(2), tock(2), reine(2),
                    Evolutions: pors(2), pord(2), pape(2), mele(2), miae(2), geme(2),
                    Dream Fusions: fusea(3), fuseb(3)
   Total Stage 22 species events: 36 (Part 1) + 34 (Part 2) = 70 across all 32 species.
   - Evolution stories explicitly honor continuity of the same individual's memory & quirks.
   - Dream Fusion stories explicitly honor brand-new independent life (never inheriting
     or overwriting donor memories/identities).
   ========================================================================== */

const spEv = ({
  id, speciesId, order, title, summary, albumSummary,
  bg = 'scene-lab', bgLabel = '星屑工房', phase = null,
  bondMin = 0, levelMin = 0, extraCond = {},
  steps
}) => ({
  id,
  chapterId: 'life_species',
  albumCategory: 'species',
  scope: 'pet',
  speciesId,
  repeatable: false,
  required: false,
  order,
  priority: 26,
  title,
  summary,
  albumSummary: albumSummary || summary,
  defaultBg: bg,
  locationLabel: bgLabel,
  triggers: ['life_species', 'manual'],
  allowedScreens: ['lab', 'map', 'journal'],
  conditions: {
    focusSpecies: speciesId,
    ...(phase !== null ? {phaseIs: phase} : {}),
    ...(bondMin > 0 ? {focusPetBondMin: bondMin} : {}),
    ...(levelMin > 0 ? {focusPetLevelMin: levelMin} : {}),
    ...extraCond
  },
  steps
});

export const V32_SPECIES_EVENTS_PART2 = [
  // ======================== 17. mer: メルシェル (2) ========================
  spEv({
    id: 'sp_mer_01_bubble_cradle',
    speciesId: 'mer',
    order: 201,
    title: '真珠泡のゆりかご',
    summary: '水盤のそばで、メルシェルが半透明の魚尾を揺らして夢の泡を浮かべる。',
    steps: [
      {id: 's1', type: 'bg', asset: 'scene-lab', label: '星屑工房・水盤のそば'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$focus', label: '{{focus.name}}'},
      {id: 's4', type: 'narrate', text: '淡い水色の巻き髪を揺らしながら、{{focus.name}}が水盤の縁へ手を添えると、真珠色の小さな泡がいくつもふわりと浮かび上がった。'},
      {id: 's5', type: 'say', speaker: '{{focus.name}}', text: '「ぷるる……♪」'},
      {id: 's6', type: 'narrate', text: '泡が割れるたび、遠くのソーダ湖の波音のような涼やかな響きが工房へ広がる。'},
      {id: 's7', type: 'say', speaker: 'ティティ', text: '「白磁の人形だった頃は声も出せなかったのに、今はこんなに優しい泡で挨拶してくれるんだね」'},
      {id: 's8', type: 'end'}
    ]
  }),
  spEv({
    id: 'sp_mer_02_shell_keepsake',
    speciesId: 'mer',
    order: 202,
    title: 'お気に入りの小さな貝殻',
    summary: 'メルシェルが大切に磨いた貝殻をティティに見せて、湖の歌を思い出させる。',
    bondMin: 4,
    steps: [
      {id: 's1', type: 'bg', asset: 'area-3', label: '人魚のソーダ湖の記憶'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$focus', label: '{{focus.name}}'},
      {id: 's4', type: 'narrate', text: '{{focus.name}}は胸元の貝殻飾りと同じ色をした小貝を両手で差し出し、ティティの耳元へそっと近づけた。'},
      {id: 's5', type: 'say', speaker: '{{focus.name}}', text: '「ぷるっ、るぅ♪」'},
      {id: 's6', type: 'say', speaker: 'ティティ', text: '「あ、波の音がする……！ 大切な宝物を聞かせてくれてありがとう、{{focus.name}}」'},
      {id: 's7', type: 'end'}
    ]
  }),

  // ======================== 18. ros: ロゼリカ (2) ========================
  spEv({
    id: 'sp_ros_01_petal_aria',
    speciesId: 'ros',
    order: 203,
    title: '花びらドレスの独唱',
    summary: '散り際の花びらへ向けて、ロゼリカが澄んだ高音の旋律を捧げる。',
    steps: [
      {id: 's1', type: 'bg', asset: 'scene-lab', label: '星屑工房・窓辺の花瓶'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$focus', label: '{{focus.name}}'},
      {id: 's4', type: 'narrate', text: '花瓶からひとひら花びらがこぼれ落ちると、{{focus.name}}はレースの小さな翼を広げ、花びらが机へ着地するまで澄んだ歌声を乗せた。'},
      {id: 's5', type: 'say', speaker: '{{focus.name}}', text: '「ろぜぇ……らぁ♪」'},
      {id: 's6', type: 'narrate', text: 'ローズ色の巻き髪がふわりと揺れ、まるで散る瞬間さえ祝福するような凛とした余韻が部屋に残る。'},
      {id: 's7', type: 'say', speaker: 'ティティ', text: '「花びらが終わる寂しさまで、きれいな歌に変えてしまうんだね。すごく誇り高くて優しい歌だったよ」'},
      {id: 's8', type: 'end'}
    ]
  }),
  spEv({
    id: 'sp_ros_02_shy_curtsy',
    speciesId: 'ros',
    order: 204,
    title: '拍手のあとの小さな礼',
    summary: 'ティティの拍手に少し照れたロゼリカが、花びらドレスの裾をつまんでお辞儀する。',
    bondMin: 4,
    steps: [
      {id: 's1', type: 'bg', asset: 'scene-lab', label: '星屑工房・小さな舞台'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$focus', label: '{{focus.name}}'},
      {id: 's4', type: 'narrate', text: '歌い終えた{{focus.name}}へティティが小さく拍手を送ると、{{focus.name}}は少し恥ずかしそうに羽をたたみ、それでも丁寧にドレスの裾をつまんで一礼した。'},
      {id: 's5', type: 'say', speaker: '{{focus.name}}', text: '「ろぜっ……♪」'},
      {id: 's6', type: 'say', speaker: 'ティティ', text: '「ふふ、ありがとう。誰かに褒められるためじゃなくて、自分で誇れる歌を歌ってるからこそ、あんなに素敵なんだね」'},
      {id: 's7', type: 'end'}
    ]
  }),

  // ======================== 19. sod: ソーダリウム (2) ========================
  spEv({
    id: 'sp_sod_01_star_fizz',
    speciesId: 'sod',
    order: 205,
    title: '胴体に弾ける星形の泡',
    summary: '楽しい気持ちに合わせて、ソーダリウムの中の星形の泡が一斉にきらめく。',
    steps: [
      {id: 's1', type: 'bg', asset: 'scene-lab', label: '星屑工房・窓光の下'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$focus', label: '{{focus.name}}'},
      {id: 's4', type: 'narrate', text: '陽射しをくぐり抜けるたび、透明な丸い胴体の内側で星形のソーダ泡がしゅわしゅわと立ち昇り、青緑色のヒレが軽やかに翻る。'},
      {id: 's5', type: 'say', speaker: '{{focus.name}}', text: '「しゅわっ、きゅるる！」'},
      {id: 's6', type: 'narrate', text: '{{focus.name}}はティティの周りをくるりと二周して、涼やかな炭酸の香りだけをふわりと残していった。'},
      {id: 's7', type: 'say', speaker: 'ティティ', text: '「ご機嫌なときは泡まで星形に弾むんだね！ 見てるだけでこっちまで夏空みたいに爽やかになるよ」'},
      {id: 's8', type: 'end'}
    ]
  }),
  spEv({
    id: 'sp_sod_02_globe_reflection',
    speciesId: 'sod',
    order: 206,
    title: 'ガラスドーム越しの泡比べ',
    summary: 'スノードーム由来のソーダリウムが、ガラスドームの光と自分の泡を静かに見比べる。',
    bondMin: 3,
    steps: [
      {id: 's1', type: 'bg', asset: 'scene-lab', label: '星屑工房・ガラスドーム前'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$focus', label: '{{focus.name}}'},
      {id: 's4', type: 'narrate', text: 'いつも元気な{{focus.name}}が、ガラスドームの前にふわりと浮かび、自分の胸の中の小さな貝殻とドームの光を静かに見比べていた。'},
      {id: 's5', type: 'say', speaker: '{{focus.name}}', text: '「きゅる……ぽこ」'},
      {id: 's6', type: 'say', speaker: 'ティティ', text: '「閉じ込められたスノードームじゃなくて、今は自分で泳ぎたい場所へ動けるんだもんね。その泡、ずっと自由だよ」'},
      {id: 's7', type: 'end'}
    ]
  }),

  // ======================== 20. opal: オパリュン (2) ========================
  spEv({
    id: 'sp_opal_01_aura_palette',
    speciesId: 'opal',
    order: 207,
    title: '魔力を映す虹色の傘',
    summary: 'オパリュンの乳白色のドームに、工房の穏やかな魔力流が虹色の縞となって現れる。',
    steps: [
      {id: 's1', type: 'bg', asset: 'scene-lab', label: '星屑工房・宝石皿と装置の間'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$focus', label: '{{focus.name}}'},
      {id: 's4', type: 'fx', effect: 'sparkle'},
      {id: 's5', type: 'narrate', text: '宙を漂う{{focus.name}}の乳白色の傘に、淡い水色から桃色へと移ろう虹色の光脈がゆっくりと流れた。'},
      {id: 's6', type: 'say', speaker: '{{focus.name}}', text: '「ぽわぁん……✧」'},
      {id: 's7', type: 'narrate', text: '真珠を連ねた短い触手が魔法蒸留装置のほうへ揺れ、異常がないことを確かめるように穏やかな乳白へ戻っていく。'},
      {id: 's8', type: 'say', speaker: 'ティティ', text: '「目に見えない夢の流れを、色で見せてくれてるんだね。今が穏やかな色だってわかって、ほっとしたよ」'},
      {id: 's9', type: 'end'}
    ]
  }),
  spEv({
    id: 'sp_opal_02_pearl_greeting',
    speciesId: 'opal',
    order: 208,
    title: 'リボン触手の静かな挨拶',
    summary: '静かな探究者であるオパリュンが、ティティの指先へリボン状の触手をそっと添える。',
    bondMin: 4,
    steps: [
      {id: 's1', type: 'bg', asset: 'scene-lab', label: '星屑工房・静かな午後'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$focus', label: '{{focus.name}}'},
      {id: 's4', type: 'narrate', text: '宝石皿を観察していた{{focus.name}}が、ふとティティのほうへ漂い寄り、長いリボン状の触手を手の甲へそっと触れさせた。ひんやりして柔らかい。'},
      {id: 's5', type: 'say', speaker: '{{focus.name}}', text: '「ぽわっ……♪」'},
      {id: 's6', type: 'say', speaker: 'ティティ', text: '「わたしにも虹色を分けてくれたの？ 静かにそばにいてくれるの、すごく落ち着くよ」'},
      {id: 's7', type: 'end'}
    ]
  }),

  // ======================== 21. mira: ミラネージュ (2) ========================
  spEv({
    id: 'sp_mira_01_back_mirror',
    speciesId: 'mira',
    order: 209,
    title: '背中の丸鏡に映る星空',
    summary: 'ミラネージュが銀のレース翼をたたみ、背中の鏡面に工房の優しい光を映す。',
    steps: [
      {id: 's1', type: 'bg', asset: 'scene-lab', label: '星屑工房・夕暮れの窓'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$focus', label: '{{focus.name}}'},
      {id: 's4', type: 'narrate', text: '音もなく研究机へ降り立った{{focus.name}}の背中で、丸い銀鏡の奥に淡い星空と工房のランプが重なって映っていた。'},
      {id: 's5', type: 'say', speaker: '{{focus.name}}', text: '「みらぁ……」'},
      {id: 's6', type: 'narrate', text: '{{focus.name}}は鏡面を少し傾け、疲れて眉を寄せていたティティの顔ではなく、窓の外に光る一番星を映し出して見せる。'},
      {id: 's7', type: 'say', speaker: 'ティティ', text: '「あ……一番星が見えてたんだね。おばあさまの言葉通り、{{focus.name}}はいつも優しい角度を知ってるんだね」'},
      {id: 's8', type: 'end'}
    ]
  }),
  spEv({
    id: 'sp_mira_02_snow_feather',
    speciesId: 'mira',
    order: 210,
    title: '雪色の翼の見守り',
    summary: '控えめなミラネージュが、眠る仲間たちの気配を高い棚の上から静かに見守る。',
    bondMin: 4,
    steps: [
      {id: 's1', type: 'bg', asset: 'area-4', label: '月影の静けさ'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$focus', label: '{{focus.name}}'},
      {id: 's4', type: 'narrate', text: '雪色の羽毛と銀レースの翼をそっと広げた{{focus.name}}は、みんなの邪魔にならない高さで工房全体を静かに見守っていた。'},
      {id: 's5', type: 'say', speaker: '{{focus.name}}', text: '「みらっ……♪」'},
      {id: 's6', type: 'say', speaker: 'ティティ', text: '「前に出なくても、ちゃんとみんなの安心を作ってくれてるんだね。ありがとう、{{focus.name}}」'},
      {id: 's7', type: 'end'}
    ]
  }),

  // ======================== 22. cres: セレネティア (2) ========================
  spEv({
    id: 'sp_cres_01_crescent_path',
    speciesId: 'cres',
    order: 211,
    bg: 'scene-lab-night',
    title: '三日月鏡が運ぶ銀の光',
    summary: '夜の工房で、セレネティアが背中の三日月鏡から眠りを妨げない月光を放つ。',
    phase: 2,
    steps: [
      {id: 's1', type: 'bg', asset: 'scene-lab-night', label: '星屑工房・月夜の床'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi-gentle', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$focus', label: '{{focus.name}}'},
      {id: 's4', type: 'fx', effect: 'sparkle'},
      {id: 's5', type: 'narrate', text: '透かし模様の細い脚で音もなく歩む{{focus.name}}の背中から、三日月型の銀鏡に蓄えた月光が水のように床へ広がった。'},
      {id: 's6', type: 'say', speaker: '{{focus.name}}', text: '「せれぇん……✧」'},
      {id: 's7', type: 'narrate', text: '耳元の真珠が微かに揺れ、足元だけを柔らかく照らすその光は、近くで眠る花や仲間を少しも起こさない。'},
      {id: 's8', type: 'say', speaker: 'ティティ', text: '「夜の暗さを追い払うんじゃなくて、夜と仲良く歩ける光なんだね。とても静かで綺麗だよ」'},
      {id: 's9', type: 'end'}
    ]
  }),
  spEv({
    id: 'sp_cres_02_golden_star_bow',
    speciesId: 'cres',
    order: 212,
    title: '額の金星と静かな挨拶',
    summary: '慎重なセレネティアが、信頼の証として額の金星をティティの手へ近づける。',
    bondMin: 4,
    steps: [
      {id: 's1', type: 'bg', asset: 'area-4', label: '月うさぎの花園の余韻'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$focus', label: '{{focus.name}}'},
      {id: 's4', type: 'narrate', text: 'いつも優雅に距離を保つ{{focus.name}}が、今日はゆっくりと歩み寄り、額の金色の星をティティの指先へそっと触れさせた。'},
      {id: 's5', type: 'say', speaker: '{{focus.name}}', text: '「せれぇ……っ♪」'},
      {id: 's6', type: 'say', speaker: 'ティティ', text: '「信じてくれてありがとう。あなたのペースをこれからもずっと大切にするね」'},
      {id: 's7', type: 'end'}
    ]
  }),

  // ======================== 23. tock: トキベル (2) ========================
  spEv({
    id: 'sp_tock_01_brass_pulse',
    speciesId: 'tock',
    order: 213,
    title: '真鍮の胸が刻む確かな拍動',
    summary: 'トキベルが工房の掛け時計と自分の胸の時計盤を照らし合わせ、巡回を始める。',
    steps: [
      {id: 's1', type: 'bg', asset: 'scene-lab', label: '星屑工房・掛け時計の前'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$focus', label: '{{focus.name}}'},
      {id: 's4', type: 'narrate', text: 'かち、かち、かち。丸い真鍮色の体を揺らし、{{focus.name}}は胸の時計盤と壁の時計の針をじっと見比べていた。'},
      {id: 's5', type: 'say', speaker: '{{focus.name}}', text: '「かちっ、ほぅっ！」'},
      {id: 's6', type: 'narrate', text: 'わずかに傾いていた道具棚を太い脚で踏ん張って真っ直ぐ押し戻すと、ゼンマイ式の翼を満足そうに一度だけ羽ばたかせる。'},
      {id: 's7', type: 'say', speaker: 'ティティ', text: '「規則正しい巡回ありがとう！ 止まった時計から目覚めたからこそ、今の一秒を大事にしてるんだね」'},
      {id: 's8', type: 'end'}
    ]
  }),
  spEv({
    id: 'sp_tock_02_off_duty_nap',
    speciesId: 'tock',
    order: 214,
    title: '針を休める午後',
    summary: '責任感の強いトキベルが、ティティの勧めでクッションの上で羽を休める。',
    bondMin: 4,
    steps: [
      {id: 's1', type: 'bg', asset: 'scene-lab', label: '星屑工房・ベルベットクッション'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$focus', label: '{{focus.name}}'},
      {id: 's4', type: 'narrate', text: '巡回を終えてもまだ周囲を気にしていた{{focus.name}}のそばへ、ティティは柔らかなクッションをそっと置いた。'},
      {id: 's5', type: 'say', speaker: 'ティティ', text: '「今は見張り番のお休み時間だよ。時計だって、休む時間があるからずっと動けるんだよね」'},
      {id: 's6', type: 'say', speaker: '{{focus.name}}', text: '「ほぅ……かち……♪」'},
      {id: 's7', type: 'narrate', text: '{{focus.name}}は宝石の瞳をゆっくりと閉じ、胸の拍動を穏やかな子守歌のリズムへと落とした。'},
      {id: 's8', type: 'end'}
    ]
  }),

  // ======================== 24. reine: レーヌメモリア (2) ========================
  spEv({
    id: 'sp_reine_01_open_gears',
    speciesId: 'reine',
    order: 215,
    title: '開かれた歯車の輪',
    summary: 'レーヌメモリアが浮遊する歯車を回し、工房の複雑な魔法装置を静かに整える。',
    steps: [
      {id: 's1', type: 'bg', asset: 'scene-lab', label: '星屑工房・魔法蒸留装置'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$focus', label: '{{focus.name}}'},
      {id: 's4', type: 'fx', effect: 'sparkle'},
      {id: 's5', type: 'narrate', text: '時計の針状の冠が淡く光り、{{focus.name}}の背後に浮かぶ金色の歯車の輪が、絡まりかけた夢の魔力をすっと滑らかな円へほどいた。'},
      {id: 's6', type: 'say', speaker: '{{focus.name}}', text: '「れいぬ……✧」'},
      {id: 's7', type: 'narrate', text: '白磁の頬をわずかに傾け、紫の宝石ドレスを揺らしながら、{{focus.name}}は装置だけでなく工房のみんなの様子を優しく見渡す。'},
      {id: 's8', type: 'say', speaker: 'ティティ', text: '「閉じ込めるための歯車じゃなくて、巡らせるための歯車……おばあさまが願っていた未来を、{{focus.name}}はもう体現してるんだね」'},
      {id: 's9', type: 'end'}
    ]
  }),
  spEv({
    id: 'sp_reine_02_queen_smile',
    speciesId: 'reine',
    order: 216,
    title: '小さな女王とオルゴール',
    summary: '気品あるレーヌメモリアが、工房の小さなオルゴールに目を細めて耳を傾ける。',
    bondMin: 4,
    steps: [
      {id: 's1', type: 'bg', asset: 'scene-lab', label: '星屑工房・オルゴール小箱'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$focus', label: '{{focus.name}}'},
      {id: 's4', type: 'narrate', text: 'ティティが古いオルゴール小箱の蓋を開けると、{{focus.name}}は浮遊する歯車の回転を音楽の拍子にぴったり合わせてみせた。'},
      {id: 's5', type: 'say', speaker: '{{focus.name}}', text: '「れいぬ……♪」'},
      {id: 's6', type: 'say', speaker: 'ティティ', text: '「どんなに高貴な姿でも、小さな音や日々の記憶を大事にしてくれるんだね。一緒の工房にいられて嬉しいよ」'},
      {id: 's7', type: 'end'}
    ]
  }),

  // ======================== EVOLUTIONS (6 SPECIES, 12 EPISODES) ========================
  // 25. pors: ポルラステラ (2) — Continuity from por
  spEv({
    id: 'sp_pors_01_bigger_star',
    speciesId: 'pors',
    order: 217,
    bg: 'scene-lab-night',
    title: '小さな瞬きから流星の道標へ',
    summary: 'ポルルから進化したポルラステラが、かつての臆病な癖を残しつつ仲間を照らす。',
    steps: [
      {id: 's1', type: 'bg', asset: 'scene-lab-night', label: '星屑工房・夜の床'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi-gentle', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$focus', label: '{{focus.name}}'},
      {id: 's4', type: 'fx', effect: 'sparkle'},
      {id: 's5', type: 'narrate', text: '大きく立った耳と胸の大型星結晶。流星の尾の周りに金色の軌道が浮かぶ{{focus.name}}は、それでも暗い棚を覗く前に、ポルルだった頃と同じように耳をきゅっと一度だけ揺らした。'},
      {id: 's6', type: 'say', speaker: '{{focus.name}}', text: '「すてらっ、ぴるる✧」'},
      {id: 's7', type: 'say', speaker: 'ティティ', text: '「ふふ……大きくなっても、その耳の動かし方はポルルのときの{{focus.name}}そのままだね。昔の光が消えたんじゃなくて、もっと広く届くようになったんだ」'},
      {id: 's8', type: 'end'}
    ]
  }),
  spEv({
    id: 'sp_pors_02_orbit_guide',
    speciesId: 'pors',
    order: 218,
    title: '金色の軌道が示す進路',
    summary: 'ポルラステラが周囲の星の軌道を広げ、暗い帰り道でも迷わない光を灯す。',
    bondMin: 6,
    steps: [
      {id: 's1', type: 'bg', asset: 'area-2', label: '星光に満ちる小径'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$focus', label: '{{focus.name}}'},
      {id: 's4', type: 'narrate', text: '{{focus.name}}が前へ一歩踏み出すと、周囲を巡る金色の星軌道がふわりと広がり、ティティの足元まで優しい光の輪で包んだ。'},
      {id: 's5', type: 'say', speaker: '{{focus.name}}', text: '「ぴるるっ✧」'},
      {id: 's6', type: 'say', speaker: 'ティティ', text: '「最初はわたしが灯りを運んでたのに、今は{{focus.name}}が先を照らしてくれるんだね。ずっと同じ{{focus.name}}のまま、頼もしくなったよ」'},
      {id: 's7', type: 'end'}
    ]
  }),

  // 26. pord: ポルラノクタ (2) — Continuity from por
  spEv({
    id: 'sp_pord_01_night_ribbon',
    speciesId: 'pord',
    order: 219,
    bg: 'scene-lab-night',
    title: '夜空をまとった同じ瞳',
    summary: 'ポルルからポルラノクタへ成長した個体が、かつて好きだった窓辺で夜空を読む。',
    phase: 2,
    steps: [
      {id: 's1', type: 'bg', asset: 'scene-lab-night', label: '星屑工房・夜の窓辺'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi-gentle', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$focus', label: '{{focus.name}}'},
      {id: 's4', type: 'narrate', text: '夜空色のグラデーションと三日月の耳。姿は大きく変わったのに、{{focus.name}}が座ったのはポルルだった頃とまったく同じ窓枠の隅だった。'},
      {id: 's5', type: 'say', speaker: '{{focus.name}}', text: '「のくた……ぴるぅ」'},
      {id: 's6', type: 'say', speaker: 'ティティ', text: '「声が少し落ち着いても、最後に小さく『ぴるぅ』って鳴くのは変わらないね。照らすだけじゃなくて、夜の夢を静かに聴けるようになったんだ」'},
      {id: 's7', type: 'end'}
    ]
  }),
  spEv({
    id: 'sp_pord_02_moon_star_crystal',
    speciesId: 'pord',
    order: 220,
    title: '月と星の複合結晶',
    summary: 'ポルラノクタが胸の月星結晶を淡く揺らし、眠る工房の記憶をそっと包み込む。',
    bondMin: 6,
    steps: [
      {id: 's1', type: 'bg', asset: 'area-4', label: '月と星の静かな記憶'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$focus', label: '{{focus.name}}'},
      {id: 's4', type: 'narrate', text: '半透明の夜空リボンが音もなく揺れ、{{focus.name}}はティティの手元へそっと寄り添った。胸の月と星の結晶が穏やかに鼓動している。'},
      {id: 's5', type: 'say', speaker: '{{focus.name}}', text: '「のくた……✧」'},
      {id: 's6', type: 'say', speaker: 'ティティ', text: '「変化って、前の自分を失うことじゃないんだね。ポルルの日の思い出ごと、今の{{focus.name}}になってる」'},
      {id: 's7', type: 'end'}
    ]
  }),

  // 27. pape: パピュシエル (2) — Continuity from pap
  spEv({
    id: 'sp_pape_01_rainbow_key',
    speciesId: 'pape',
    order: 221,
    title: '雲色の翼と変わらない垂れ耳',
    summary: 'パピュロンから進化したパピュシエルが、大きな翼をたたんで昔の遊びを誘う。',
    steps: [
      {id: 's1', type: 'bg', asset: 'scene-lab', label: '星屑工房・吹き抜け'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$focus', label: '{{focus.name}}'},
      {id: 's4', type: 'narrate', text: '立派な立体的な雲色の翼と虹色宝石のゼンマイ。それでも床に転がったリボンを見ると、{{focus.name}}はパピュロンだった頃のまま目を輝かせて飛びついた。'},
      {id: 's5', type: 'say', speaker: '{{focus.name}}', text: '「しえるっ、わふぅん♪」'},
      {id: 's6', type: 'say', speaker: 'ティティ', text: '「ふふっ、翼はこんなに頼もしくなったのに、リボンが大好きなのは変わらないんだね！ ほら、もう一回飛ばすよ」'},
      {id: 's7', type: 'end'}
    ]
  }),
  spEv({
    id: 'sp_pape_02_wind_shield',
    speciesId: 'pape',
    order: 222,
    title: 'みんなの歩幅に合わせる風',
    summary: '高く速く飛べるパピュシエルが、仲間の速度に合わせてゆっくり並走する。',
    bondMin: 6,
    steps: [
      {id: 's1', type: 'bg', asset: 'area-1', label: 'マシュマロ雲海の上空'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$focus', label: '{{focus.name}}'},
      {id: 's4', type: 'narrate', text: '強い向かい風を受けてもびくともしない翼で、{{focus.name}}は先へ飛び抜ける代わりに、ティティの肩の少し前をゆっくりと舞って風を和らげた。'},
      {id: 's5', type: 'say', speaker: '{{focus.name}}', text: '「しえるっ♪」'},
      {id: 's6', type: 'say', speaker: 'ティティ', text: '「昔は風に乗るので精一杯だったのに、今は風を読んでみんなを案内してくれるんだね。本当に大きくなったよ」'},
      {id: 's7', type: 'end'}
    ]
  }),

  // 28. mele: メロロカンタータ (2) — Continuity from mel
  spEv({
    id: 'sp_mele_01_chord_memory',
    speciesId: 'mele',
    order: 223,
    title: 'ひとつの旋律から重なる和音へ',
    summary: 'メロロから進化したメロロカンタータが、最初の子守歌に旅の和音を重ねる。',
    steps: [
      {id: 's1', type: 'bg', asset: 'scene-lab', label: '星屑工房・オルゴール小箱前'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$focus', label: '{{focus.name}}'},
      {id: 's4', type: 'narrate', text: '胸部の立体的な宝石鍵盤が柔らかに輝き、{{focus.name}}から豊かな重音の調べが響き渡った。その主旋律は、メロロだった日に聴いた最初の子守歌そのものだ。'},
      {id: 's5', type: 'say', speaker: '{{focus.name}}', text: '「かぁん……めろぉ♪」'},
      {id: 's6', type: 'say', speaker: 'ティティ', text: '「……あ、あの日の子守歌だ！ そこに森や湖や、工房の仲間たちの音が増えて和音になってるんだね」'},
      {id: 's7', type: 'end'}
    ]
  }),
  spEv({
    id: 'sp_mele_02_concert_frill',
    speciesId: 'mele',
    order: 224,
    title: '音楽会のフリルと穏やかな午後',
    summary: '華やかな姿になったメロロカンタータが、変わらぬ温もりで工房を包む。',
    bondMin: 6,
    steps: [
      {id: 's1', type: 'bg', asset: 'area-3', label: '旋律の満ちる水辺の記憶'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$focus', label: '{{focus.name}}'},
      {id: 's4', type: 'narrate', text: '蓄音機のような曲線を描く耳を傾け、{{focus.name}}は工房の小さな物音ひとつまで優しくすくい上げて旋律へ編み込んだ。'},
      {id: 's5', type: 'say', speaker: '{{focus.name}}', text: '「めろぉ……らんらん♪」'},
      {id: 's6', type: 'say', speaker: 'ティティ', text: '「立派になっても、誰かの呼吸に寄り添う優しさは少しも変わらないね。これからも一緒にたくさんの音を聴こう」'},
      {id: 's7', type: 'end'}
    ]
  }),

  // 29. miae: ミャロフルール (2) — Continuity from mia
  spEv({
    id: 'sp_miae_01_box_still_fits',
    speciesId: 'miae',
    order: 225,
    title: '花房の尾とお気に入りの空き箱',
    summary: 'ミャロットから成長したミャロフルールが、昔入った空き箱にそっと前足を入れてみる。',
    steps: [
      {id: 's1', type: 'bg', asset: 'scene-lab', label: '星屑工房・梱包箱の隅'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$focus', label: '{{focus.name}}'},
      {id: 's4', type: 'narrate', text: '花冠の首飾りと大きな花房のような尾を持つ{{focus.name}}が、かつてすっぽり収まっていた空き箱へ前足を入れてみた——けれど、今は少しきゅうくつそうだ。'},
      {id: 's5', type: 'say', speaker: '{{focus.name}}', text: '「みゃるるっ……みゃっ♪」'},
      {id: 's6', type: 'say', speaker: 'ティティ', text: '「ふふっ、大きくなったもんね！ じゃあ次は{{focus.name}}の花房のしっぽまでゆったり入る箱を用意するよ」'},
      {id: 's7', type: 'end'}
    ]
  }),
  spEv({
    id: 'sp_miae_02_layered_scent',
    speciesId: 'miae',
    order: 226,
    title: '幾重の香りを見分ける鼻先',
    summary: '成長したミャロフルールが、複雑な香りの中から必要な素材を迷わず見つけ出す。',
    bondMin: 6,
    steps: [
      {id: 's1', type: 'bg', asset: 'area-0', label: 'こんぺいとうの森の花道'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$focus', label: '{{focus.name}}'},
      {id: 's4', type: 'narrate', text: '花の香りと砂糖の香りが混じり合う棚の前で、{{focus.name}}はひと嗅ぎしただけで目的の小瓶を軽やかに選び出し、年下の仲間へも鼻先で合図した。'},
      {id: 's5', type: 'say', speaker: '{{focus.name}}', text: '「みゃるっ♪」'},
      {id: 's6', type: 'say', speaker: 'ティティ', text: '「いたずらっ子だった頃の好奇心が、こんなに頼もしい探索の力になったんだね」'},
      {id: 's7', type: 'end'}
    ]
  }),

  // 30. geme: ジェムオーロラ (2) — Continuity from gem
  spEv({
    id: 'sp_geme_01_living_circuit',
    speciesId: 'geme',
    order: 227,
    title: '計算の先のオーロラ回路',
    summary: 'ジェミナから進化したジェムオーロラが、整列の美しさと揺らぎの両方を楽しむ。',
    steps: [
      {id: 's1', type: 'bg', asset: 'scene-lab', label: '星屑工房・魔法蒸留装置'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$focus', label: '{{focus.name}}'},
      {id: 's4', type: 'fx', effect: 'sparkle'},
      {id: 's5', type: 'narrate', text: '耳と四肢の奥に魔法回路の光が走り、浮遊するオーロラ結晶の尾が空間に繊細な図形を描く。それでも仕上げに一粒だけ斜めに置かれた水晶を、{{focus.name}}はそのままにして微笑んだように尾を振った。'},
      {id: 's6', type: 'say', speaker: '{{focus.name}}', text: '「おーろらっ、きゅいん✧」'},
      {id: 's7', type: 'say', speaker: 'ティティ', text: '「きっちり並べる美しさだけじゃなくて、生きているゆらぎも面白いって気づいたんだね。ジェミナの頃からの研究の続きだね」'},
      {id: 's8', type: 'end'}
    ]
  }),
  spEv({
    id: 'sp_geme_02_aurora_reconstruct',
    speciesId: 'geme',
    order: 228,
    title: 'ほどいて編み直す魔力',
    summary: 'ジェムオーロラが乱れた魔力流を優しく分解し、澄んだ光へ組み直す。',
    bondMin: 8,
    steps: [
      {id: 's1', type: 'bg', asset: 'area-2', label: 'ジュエルクリスタル洞窟の輝き'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$focus', label: '{{focus.name}}'},
      {id: 's4', type: 'narrate', text: '立体的に発達した胸の魔法機構が低く共鳴し、{{focus.name}}は工房全体の魔力流を柔らかなオーロラ色へ整えた。'},
      {id: 's5', type: 'say', speaker: '{{focus.name}}', text: '「きゅいん……✧」'},
      {id: 's6', type: 'say', speaker: 'ティティ', text: '「力ずくで抑えるんじゃなくて、ほどいて流れやすくしてくれる。本当に頼もしい研究パートナーだね、{{focus.name}}」'},
      {id: 's7', type: 'end'}
    ]
  }),

  // ======================== DREAM FUSIONS (2 SPECIES, 6 EPISODES) ========================
  // 31. fusea: オーロラポルカ (3) — Brand-new independent life (NEVER donor continuation!)
  spEv({
    id: 'sp_fusea_01_brand_new_steps',
    speciesId: 'fusea',
    order: 229,
    title: 'はじめて踏み出す虹の軌道',
    summary: '星と雲の夢が響き合って誕生したオーロラポルカが、誰の続きでもない自分の一歩を踏み出す。',
    bg: 'scene-awaken',
    bgLabel: '星屑工房・覚醒の間',
    steps: [
      {id: 's1', type: 'bg', asset: 'scene-awaken', label: '星屑工房・光満ちる作業台'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$focus', label: '{{focus.name}}'},
      {id: 's4', type: 'fx', effect: 'sparkle'},
      {id: 's5', type: 'narrate', text: '白い毛並みに虹色の宝石、星型の角と小さな翼。{{focus.name}}は生まれたばかりの目で工房を見回し、はじめて見る棚や窓を不思議そうに眺めた。'},
      {id: 's6', type: 'say', speaker: '{{focus.name}}', text: '「ぽるかっ……しゃらん✧」'},
      {id: 's7', type: 'say', speaker: 'ティティ', text: '「ようこそ、{{focus.name}}。あなたは誰かの代わりでも、誰かの記憶の続きでもない……今ここで生まれた、あなた自身の物語のはじまりだよ」'},
      {id: 's8', type: 'journal', title: '研究記録・夢融合の独立生命', text: '夢融合で誕生したオーロラポルカは、媒介となった仲間の記憶を引き継がず、真っ白な視点から自分の好みと関係を築き始める独立した生命である。'},
      {id: 's9', type: 'end'}
    ]
  }),
  spEv({
    id: 'sp_fusea_02_sky_ribbon_arc',
    speciesId: 'fusea',
    order: 230,
    title: '星角が描く自由な曲線',
    summary: 'オーロラポルカが光と風の軌道を自分なりの遊びとして空中に描く。',
    bondMin: 4,
    steps: [
      {id: 's1', type: 'bg', asset: 'scene-lab', label: '星屑工房・天窓の下'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$focus', label: '{{focus.name}}'},
      {id: 's4', type: 'narrate', text: '{{focus.name}}が小さく宙を蹴ると、星型の角からオーロラ色の光の線が伸び、風の筋に沿って楽しげなループを描いた。'},
      {id: 's5', type: 'say', speaker: '{{focus.name}}', text: '「ぽるか！ しゃらんっ♪」'},
      {id: 's6', type: 'say', speaker: 'ティティ', text: '「星の光と雲の風、両方の響きを持っているけど、描き方はすっかり{{focus.name}}だけのものだね！」'},
      {id: 's7', type: 'end'}
    ]
  }),
  spEv({
    id: 'sp_fusea_03_own_favorite',
    speciesId: 'fusea',
    order: 231,
    title: '自分で選んだ最初の宝物',
    summary: 'オーロラポルカが工房の中で初めて自分だけの好きな場所と遊びを見つける。',
    levelMin: 3,
    steps: [
      {id: 's1', type: 'bg', asset: 'scene-lab', label: '星屑工房・ステンドグラス前'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$focus', label: '{{focus.name}}'},
      {id: 's4', type: 'narrate', text: 'ステンドグラスの色光が床に落ちる時間になると、{{focus.name}}は決まってその真ん中へ降り立ち、オーロラの尾と色光を重ねて遊んでいる。'},
      {id: 's5', type: 'say', speaker: '{{focus.name}}', text: '「しゃらん……♪」'},
      {id: 's6', type: 'say', speaker: 'ティティ', text: '「誰に教わったわけでもない、{{focus.name}}自身が見つけた一番好きな場所だね。これからもあなたの好きなものをたくさん増やしていこう」'},
      {id: 's7', type: 'end'}
    ]
  }),

  // 32. fuseb: シレーヌルナ (3) — Brand-new independent life (NEVER donor continuation!)
  spEv({
    id: 'sp_fuseb_01_first_reflection',
    speciesId: 'fuseb',
    order: 232,
    title: '新しい水面に映るはじめての夜',
    summary: '水と夢の響きから誕生したシレーヌルナが、独立した新しい命として工房の夜と出会う。',
    bg: 'scene-awaken',
    bgLabel: '星屑工房・月光の水盤',
    steps: [
      {id: 's1', type: 'bg', asset: 'scene-awaken', label: '星屑工房・月光の作業台'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$focus', label: '{{focus.name}}'},
      {id: 's4', type: 'fx', effect: 'sparkle'},
      {id: 's5', type: 'narrate', text: '真珠色の半透明の鱗と三日月形のヒレ。額の鏡状宝石を静かに輝かせながら、{{focus.name}}ははじめて目にする工房の明かりをゆっくりと見つめた。'},
      {id: 's6', type: 'say', speaker: '{{focus.name}}', text: '「しれぇぬ……♪」'},
      {id: 's7', type: 'say', speaker: 'ティティ', text: '「はじめまして、{{focus.name}}。水面に月が映るたび新しい景色が生まれるみたいに、あなたも誰の写し絵でもない、たったひとりの仲間だよ」'},
      {id: 's8', type: 'journal', title: '研究記録・シレーヌルナの誕生', text: 'シレーヌルナは媒介となった個体の歴史を継承しない独立した新生命。これから自身の経験によって初めて、固有の記憶と水泡の記録が刻まれていく。'},
      {id: 's9', type: 'end'}
    ]
  }),
  spEv({
    id: 'sp_fuseb_02_moon_bubble_keep',
    speciesId: 'fuseb',
    order: 233,
    bg: 'scene-lab-night',
    title: '月光の水泡にしまう今日',
    summary: 'シレーヌルナが、今日の穏やかな工房の情景を自分だけの月光水泡へそっと残す。',
    phase: 2,
    bondMin: 4,
    steps: [
      {id: 's1', type: 'bg', asset: 'scene-lab-night', label: '星屑工房・静かな水盤'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi-gentle', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$focus', label: '{{focus.name}}'},
      {id: 's4', type: 'narrate', text: '長いリボン状の尾が水盤の上をそっと撫でると、銀色の光を宿した水泡がひとつ浮かび上がり、ティティの笑顔と窓の月を小さく閉じ込めた。'},
      {id: 's5', type: 'say', speaker: '{{focus.name}}', text: '「しれぇ……ぬぅ✧」'},
      {id: 's6', type: 'say', speaker: 'ティティ', text: '「今日の景色を水泡にしまってくれたの？ ……それなら、きっとあなたにとっても大切な一日だったんだね」'},
      {id: 's7', type: 'end'}
    ]
  }),
  spEv({
    id: 'sp_fuseb_03_serene_swim',
    speciesId: 'fuseb',
    order: 234,
    title: '自分だけの波紋をえがく旅',
    summary: 'シレーヌルナが工房と外の世界を自分の目で確かめ、確かな自信を宿していく。',
    levelMin: 3,
    steps: [
      {id: 's1', type: 'bg', asset: 'area-3', label: '月光が揺れる湖面'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$focus', label: '{{focus.name}}'},
      {id: 's4', type: 'narrate', text: '額の鏡状宝石が静かに水面と響き合い、{{focus.name}}は穏やかな孤を描いて旋回してからティティのもとへ戻ってきた。'},
      {id: 's5', type: 'say', speaker: '{{focus.name}}', text: '「しれぇぬっ♪」'},
      {id: 's6', type: 'say', speaker: 'ティティ', text: '「最初の日よりずっと伸びやかな泳ぎ方だね。{{focus.name}}だけの思い出が、もうこんなに増えたんだ」'},
      {id: 's7', type: 'end'}
    ]
  })
];
