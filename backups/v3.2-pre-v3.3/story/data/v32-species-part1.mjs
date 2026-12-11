/* ==========================================================================
   VER.3.2 — STAGE 22: SPECIES STORIES PART 1 (16 SPECIES, 36 HANDCRAFTED EPISODES)
   Species covered: por(3), pap(3), mel(3), cot(2), ber(2), lun(2), pri(2), ete(3),
                    mia(2), noa(2), mim(2), vel(2), arc(2), gem(2), gran(2), coro(2)
   - Strict worldview compliance: Toimels speak via cries/gestures/light/music,
     never long human sentences; Titi learns through careful observation.
   - Distinguishes species characteristics from individual personality variation.
   ========================================================================== */

const spEv = ({
  id, speciesId, order, title, summary, albumSummary,
  bg = 'scene-lab', bgLabel = '星屑工房', phase = null,
  bondMin = 0, levelMin = 0, areaDone = null, extraCond = {},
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
    ...(areaDone !== null ? {areaDone} : {}),
    ...extraCond
  },
  steps
});

export const V32_SPECIES_EVENTS_PART1 = [
  // ======================== 1. por: ポルル (3) ========================
  spEv({
    id: 'sp_por_01_starlight_breath',
    speciesId: 'por',
    order: 101,
    title: '小さな星結晶の呼吸',
    summary: '夕暮れの工房で、ポルルが胸の星結晶をそっと点滅させる習性を観察する。',
    bg: 'scene-lab',
    steps: [
      {id: 's1', type: 'bg', asset: 'scene-lab', label: '星屑工房・窓辺'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$focus', label: '{{focus.name}}'},
      {id: 's4', type: 'narrate', text: 'ランプに火を灯す前の薄暗い工房で、{{focus.name}}の胸の透明な星結晶が、ほのかに淡い金色を帯びた。'},
      {id: 's5', type: 'say', speaker: '{{focus.name}}', text: '「ぴるる……っ」'},
      {id: 's6', type: 'narrate', text: '耳元の星飾りを小さく揺らすと、{{focus.name}}は自分の足元だけを照らすように光量をすっと絞ってみせる。'},
      {id: 's7', type: 'say', speaker: 'ティティ', text: '「……あ、眩しくならないように加減してるんだね。暗がりを見つけると自然に灯るのに、強さは自分で選んでるみたい」'},
      {id: 's8', type: 'journal', title: '観察メモ・ポルル', text: 'ポルルは胸の星結晶に夢の光を蓄える種。けれどいつ、どれくらい照らすかは、その子自身の気分と優しさで決まるらしい。'},
      {id: 's9', type: 'end'}
    ]
  }),
  spEv({
    id: 'sp_por_02_shadow_lantern',
    speciesId: 'por',
    order: 102,
    title: '影の隅を照らす道標',
    summary: '棚の下に転がったボタンを、ポルルが自分の光でそっと探してくれる。',
    bondMin: 4,
    steps: [
      {id: 's1', type: 'bg', asset: 'scene-lab', label: '星屑工房・裁縫机の下'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$focus', label: '{{focus.name}}'},
      {id: 's4', type: 'narrate', text: '裁縫箱から小さな真珠ボタンが転がり落ち、本棚の影の奥へ消えてしまった。'},
      {id: 's5', type: 'say', speaker: 'ティティ', text: '「うーん、ランタンを持ってこないと見えないかな……」'},
      {id: 's6', type: 'narrate', text: 'そのとき、{{focus.name}}がぴょんと机から降りて、慎重に耳を立てながら棚の隙間へ顔を寄せた。'},
      {id: 's7', type: 'say', speaker: '{{focus.name}}', text: '「ぴるるっ！ ぴる！」'},
      {id: 's8', type: 'fx', effect: 'sparkle'},
      {id: 's9', type: 'narrate', text: '流れ星のようなリボンの尾がふわっと揺れ、柔らかい光がボタンの輪郭を浮かび上がらせる。{{focus.name}}は前足でそっと手前へ押し出した。'},
      {id: 's10', type: 'say', speaker: 'ティティ', text: '「ありがとう、{{focus.name}}！ おばあさまのメモに『迷った仲間の道標』って書いてあったけど、本当に頼もしいね」'},
      {id: 's11', type: 'end'}
    ]
  }),
  spEv({
    id: 'sp_por_03_ribbon_tail_dance',
    speciesId: 'por',
    order: 103,
    bg: 'scene-lab-night',
    title: '流れ星のリボンがえがく弧',
    summary: '夜空の下で、ポルルが自分の光と星空を見比べながら静かに尾を揺らす。',
    phase: 2,
    levelMin: 3,
    steps: [
      {id: 's1', type: 'bg', asset: 'scene-lab-night', label: '星屑工房・夜の天窓'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi-gentle', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$focus', label: '{{focus.name}}'},
      {id: 's4', type: 'narrate', text: '夜の天窓から星明かりが差し込むと、{{focus.name}}は窓枠のそばに座り、青紫の瞳で夜空をじっと見上げていた。'},
      {id: 's5', type: 'say', speaker: '{{focus.name}}', text: '「ぴる……るぅ✧」'},
      {id: 's6', type: 'choice', choiceKey: 'sp_por_03_reply', options: [
        {id: 'quiet', label: '黙って隣に座り、同じ空を見上げる', goto: 'c_quiet'},
        {id: 'prism', label: '小さなガラス玉をそっと転がして光を合わせる', goto: 'c_prism'}
      ]},
      {id: 'c_quiet', type: 'narrate', text: 'ティティが隣に腰を下ろすと、{{focus.name}}は安心したようにリボンの尾をティティの袖へそっと触れさせた。', goto: 'join'},
      {id: 'c_prism', type: 'narrate', text: 'ガラス玉が{{focus.name}}の星光を七色に分け、天井へ小さな星図が広がる。{{focus.name}}は嬉しそうに耳を弾ませた。', goto: 'join'},
      {id: 'join', type: 'say', speaker: 'ティティ', text: '「ポルルの光は星に似ているけれど、{{focus.name}}だけの色とリズムがあるんだね。これからも、あなたの好きな明るさでいてね」'},
      {id: 's11', type: 'end'}
    ]
  }),

  // ======================== 2. pap: パピュロン (3) ========================
  spEv({
    id: 'sp_pap_01_wind_key',
    speciesId: 'pap',
    order: 104,
    title: '風が回すハートのゼンマイ',
    summary: '窓からのそよ風に反応して、パピュロンの背中のゼンマイがひとりでに回り出す。',
    steps: [
      {id: 's1', type: 'bg', asset: 'scene-lab', label: '星屑工房・開いた小窓'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$focus', label: '{{focus.name}}'},
      {id: 's4', type: 'narrate', text: '工房の小窓から甘い風が吹き込むと、{{focus.name}}の背中にある金色のハート型ゼンマイが、かちかちと軽快な音を立てた。'},
      {id: 's5', type: 'say', speaker: '{{focus.name}}', text: '「ぱふっ、わん♪」'},
      {id: 's6', type: 'narrate', text: '誰が巻いたわけでもないのに、半透明の蝶羽がきらりと広がり、{{focus.name}}は机の上をふわっとひと回りする。'},
      {id: 's7', type: 'say', speaker: 'ティティ', text: '「……なるほど。おもちゃだった頃のゼンマイは人が巻くものだったけど、今の{{focus.name}}は自分の嬉しい気持ちで回せるんだね」'},
      {id: 's8', type: 'journal', title: '観察メモ・パピュロン', text: 'パピュロンのゼンマイは命令ではなく気流と高揚感で回る。垂れ耳が風を受ける角度にも、その子ごとの個性が出る。'},
      {id: 's9', type: 'end'}
    ]
  }),
  spEv({
    id: 'sp_pap_02_ribbon_chase',
    speciesId: 'pap',
    order: 105,
    title: '綿毛とリボンの追いかけっこ',
    summary: '窓辺の綿毛を追って旋回するパピュロンが、最後にティティの前へ着地する。',
    bondMin: 4,
    steps: [
      {id: 's1', type: 'bg', asset: 'scene-lab', label: '星屑工房・午後の光だまり'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$focus', label: '{{focus.name}}'},
      {id: 's4', type: 'narrate', text: '光だまりの中をひとひらの綿毛が舞い上がると、{{focus.name}}は桃色の瞳をきらきらさせ、空中でくるりと宙返りをした。'},
      {id: 's5', type: 'say', speaker: '{{focus.name}}', text: '「わんっ！ ぱふふっ♪」'},
      {id: 's6', type: 'narrate', text: '捕まえそうで捕まえず、風の輪で綿毛をふわりと押し上げて遊ぶ{{focus.name}}。やがて綿毛をティティの掌の上へそっと導く。'},
      {id: 's7', type: 'say', speaker: 'ティティ', text: '「わっ、わたしにも見せてくれたの？ ただ走るんじゃなくて、風ごと遊ぶのが上手なんだね」'},
      {id: 's8', type: 'say', speaker: '{{focus.name}}', text: '「ぱふぅん♪」'},
      {id: 's9', type: 'end'}
    ]
  }),
  spEv({
    id: 'sp_pap_03_cloud_breeze',
    speciesId: 'pap',
    order: 106,
    title: '雲の上の道しるべ',
    summary: '雲の気配を感じ取ったパピュロンが、高所から工房全体を見渡す。',
    levelMin: 3,
    steps: [
      {id: 's1', type: 'bg', asset: 'area-1', label: 'マシュマロ雲海を望む風'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$focus', label: '{{focus.name}}'},
      {id: 's4', type: 'narrate', text: '高い棚の梁にとまった{{focus.name}}が、長い垂れ耳を風見鶏のように傾け、遠くの雲の流れをじっと眺めていた。'},
      {id: 's5', type: 'say', speaker: '{{focus.name}}', text: '「ぱふ……くぅん」'},
      {id: 's6', type: 'narrate', text: 'ひとしきり空を見つめたあと、{{focus.name}}はティティの肩の高さまで降りてきて、安心させるように頬をすり寄せた。'},
      {id: 's7', type: 'say', speaker: 'ティティ', text: '「遠くの空を飛びたい気持ちと、ここへ帰ってくる安心感。その両方を持ってるから、{{focus.name}}の羽はあんなに軽やかなんだね」'},
      {id: 's8', type: 'end'}
    ]
  }),

  // ======================== 3. mel: メロロ (3) ========================
  spEv({
    id: 'sp_mel_01_heart_musicbox',
    speciesId: 'mel',
    order: 107,
    title: '胸のオルゴールが拾う拍子',
    summary: '静かな工房で、メロロが胸のオルゴールを独自の拍子で鳴らす場面を見守る。',
    steps: [
      {id: 's1', type: 'bg', asset: 'scene-lab', label: '星屑工房・オルゴール小箱のそば'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$focus', label: '{{focus.name}}'},
      {id: 's4', type: 'narrate', text: '古いオルゴール小箱の前で、{{focus.name}}が小さな丸い耳を傾けていた。やがて胸部のハート型オルゴールから、透明な金属音がこぼれる。'},
      {id: 's5', type: 'say', speaker: '{{focus.name}}', text: '「めろぉ……らん♪」'},
      {id: 's6', type: 'narrate', text: '小箱の決まった旋律をなぞるのではなく、途中でふわりと優しい寄り道をするような、新しい和音だった。'},
      {id: 's7', type: 'say', speaker: 'ティティ', text: '「同じ曲じゃないんだ……！ その日の空気や{{focus.name}}の気持ちで、少しずつ違うメロディになるんだね」'},
      {id: 's8', type: 'journal', title: '観察メモ・メロロ', text: 'メロロは胸のオルゴール機構で周囲の夢の揺らぎを旋律へ変える種。決まった譜面をなぞるだけではなく、自分だけの間合いを奏でる。'},
      {id: 's9', type: 'end'}
    ]
  }),
  spEv({
    id: 'sp_mel_02_lullaby_stitch',
    speciesId: 'mel',
    order: 108,
    bg: 'scene-lab-night',
    title: '眠れない夜の子守歌',
    summary: '夜更けに記録を整理するティティのそばで、メロロが柔らかな子守歌を奏でる。',
    phase: 2,
    bondMin: 4,
    steps: [
      {id: 's1', type: 'bg', asset: 'scene-lab-night', label: '星屑工房・夜の研究机'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi-gentle', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$focus', label: '{{focus.name}}'},
      {id: 's4', type: 'narrate', text: '夜のランプの下、研究記録を書き進めるティティのそばへ、{{focus.name}}がそっと歩み寄ってきた。'},
      {id: 's5', type: 'say', speaker: '{{focus.name}}', text: '「めろ……めろぉ……♪」'},
      {id: 's6', type: 'narrate', text: 'ラベンダー色の柔らかな毛並みがふわりと揺れ、胸のオルゴールから急かさないゆっくりとした子守歌が流れる。'},
      {id: 's7', type: 'say', speaker: 'ティティ', text: '「ふふ……『もうひと休みしよう』って聞こえる気がする。押しつけないのに、肩の力がすっと抜ける音だね」'},
      {id: 's8', type: 'narrate', text: 'ティティがペンを置くと、{{focus.name}}は安心したようにローズ色の瞳を細め、クッションの端へ丸くなった。'},
      {id: 's9', type: 'end'}
    ]
  }),
  spEv({
    id: 'sp_mel_03_gold_embroidery',
    speciesId: 'mel',
    order: 109,
    title: '金糸の刺繍と共鳴',
    summary: '工房のさまざまな音に耳を澄ませ、メロロが自分なりの響きを重ねる。',
    levelMin: 3,
    steps: [
      {id: 's1', type: 'bg', asset: 'scene-lab', label: '星屑工房・窓辺の絨毯'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$focus', label: '{{focus.name}}'},
      {id: 's4', type: 'narrate', text: '蒸留装置の湯気の音、窓を叩く風、棚のガラス瓶が鳴る微かな響き。{{focus.name}}はその一つひとつに合わせて小さな鼻歌を乗せていた。'},
      {id: 's5', type: 'say', speaker: '{{focus.name}}', text: '「めろっ、るん♪」'},
      {id: 's6', type: 'say', speaker: 'ティティ', text: '「工房の音ぜんぶが合奏みたいになってる。メロロは誰かを落ち着かせるだけじゃなくて、音そのものを楽しんでるんだね」'},
      {id: 's7', type: 'end'}
    ]
  }),

  // ======================== 4. cot: コットンラビ (2) ========================
  spEv({
    id: 'sp_cot_01_sweet_nose',
    speciesId: 'cot',
    order: 110,
    title: '綿毛の尾と甘い匂い',
    summary: 'コットンラビが鼻先をひくひくさせ、棚の奥の砂糖結晶を見つけ出す。',
    steps: [
      {id: 's1', type: 'bg', asset: 'scene-lab', label: '星屑工房・素材棚'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$focus', label: '{{focus.name}}'},
      {id: 's4', type: 'narrate', text: 'クッションの上でうとうとしていたはずの{{focus.name}}が、急に短い垂れ耳をぴくりと動かした。'},
      {id: 's5', type: 'say', speaker: '{{focus.name}}', text: '「もふっ……くんくん」'},
      {id: 's6', type: 'narrate', text: '桃色の丸い体がとことこと棚の下へ潜り込み、包み紙の隙間に落ちていた砂糖のかけらをちょんと前足で指し示す。'},
      {id: 's7', type: 'say', speaker: 'ティティ', text: '「すごい！ のんびり休んでるように見えても、甘い香りの変化だけはしっかり嗅ぎ分けてるんだね」'},
      {id: 's8', type: 'end'}
    ]
  }),
  spEv({
    id: 'sp_cot_02_flower_root_nap',
    speciesId: 'cot',
    order: 111,
    title: '小花の刺繍とひだまり',
    summary: '森の花の香りを思い出すように、コットンラビがひだまりで毛並みを整える。',
    bondMin: 3,
    steps: [
      {id: 's1', type: 'bg', asset: 'area-0', label: 'こんぺいとうの森の記憶'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$focus', label: '{{focus.name}}'},
      {id: 's4', type: 'narrate', text: 'ステンドグラスの光が落ちる床で、{{focus.name}}は白い小花の刺繍を日の光へ透かすようにごろんと横になった。'},
      {id: 's5', type: 'say', speaker: '{{focus.name}}', text: '「もふぅ……♪」'},
      {id: 's6', type: 'say', speaker: 'ティティ', text: '「森の柔らかな木の根元と同じくらい、この光だまりが落ち着くのかな。急がない時間って、こういう顔をしてるんだね」'},
      {id: 's7', type: 'end'}
    ]
  }),

  // ======================== 5. ber: ベリーチェ (2) ========================
  spEv({
    id: 'sp_ber_01_berry_fragrance',
    speciesId: 'ber',
    order: 112,
    title: '苺宝石の尾と香りの輪',
    summary: 'ベリーチェがお気に入りの花と果実の香りを確かめながらフリルを整える。',
    steps: [
      {id: 's1', type: 'bg', asset: 'scene-lab', label: '星屑工房・飾り棚の前'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$focus', label: '{{focus.name}}'},
      {id: 's4', type: 'narrate', text: '棚のガラス瓶に映る自分を覗き込みながら、{{focus.name}}が白い胸フリルと苺の葉のような耳先を丁寧に整えている。'},
      {id: 's5', type: 'say', speaker: '{{focus.name}}', text: '「ちゅるっ♪」'},
      {id: 's6', type: 'narrate', text: '赤い宝石の尾が小さく揺れるたび、ふわりと摘みたての苺と砂糖花を合わせたような甘い香りが広がった。'},
      {id: 's7', type: 'say', speaker: 'ティティ', text: '「わあ、いい香り！ 自分の好きな香りをまとうと、それだけで気分が華やぐって知ってるんだね」'},
      {id: 's8', type: 'end'}
    ]
  }),
  spEv({
    id: 'sp_ber_02_whimsical_gift',
    speciesId: 'ber',
    order: 113,
    title: '気まぐれな花飾り',
    summary: 'ベリーチェが選んだ小さな押し花を、ティティのノートの角へそっと置く。',
    bondMin: 4,
    steps: [
      {id: 's1', type: 'bg', asset: 'scene-lab', label: '星屑工房・研究机'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$focus', label: '{{focus.name}}'},
      {id: 's4', type: 'narrate', text: '花瓶のそばで花びらを品定めしていた{{focus.name}}が、一番色鮮やかなひとひらをくわえて机へ飛び乗った。'},
      {id: 's5', type: 'say', speaker: '{{focus.name}}', text: '「ちゅるんっ！」'},
      {id: 's6', type: 'narrate', text: 'ノートの余白へちょこんと花びらを置くと、{{focus.name}}は少しすました顔でしっぽを揺らし、すぐに窓辺へ駆けていく。'},
      {id: 's7', type: 'say', speaker: 'ティティ', text: '「ふふ、照れ隠しかな？ ありがとう、{{focus.name}}。今日のページのしおりにするね」'},
      {id: 's8', type: 'end'}
    ]
  }),

  // ======================== 6. lun: ルナリエ (2) ========================
  spEv({
    id: 'sp_lun_01_moon_ear_listen',
    speciesId: 'lun',
    order: 114,
    bg: 'scene-lab-night',
    title: '三日月の耳が聴く夢の余韻',
    summary: '月明かりの夜、ルナリエが額の月光石を淡く光らせながら工房の気配を見守る。',
    phase: 2,
    steps: [
      {id: 's1', type: 'bg', asset: 'scene-lab-night', label: '星屑工房・月光の窓辺'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi-gentle', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$focus', label: '{{focus.name}}'},
      {id: 's4', type: 'narrate', text: '月明かりが銀白色の長い毛並みを照らし、{{focus.name}}の額の月光石が波紋のように静かに瞬いた。'},
      {id: 's5', type: 'say', speaker: '{{focus.name}}', text: '「るぅ……ん」'},
      {id: 's6', type: 'narrate', text: '三日月形に曲がった耳がそっと揺れ、薄紫のベールが風のない部屋で微かにたなびく。眠る仲間の夢の輪郭を、驚かせないように見守っているようだ。'},
      {id: 's7', type: 'say', speaker: 'ティティ', text: '「夢を読む力って、無理に覗くものじゃないんだね。ただ静かに『大丈夫だよ』ってそばにいてくれる光みたい」'},
      {id: 's8', type: 'end'}
    ]
  }),
  spEv({
    id: 'sp_lun_02_pearl_silence',
    speciesId: 'lun',
    order: 115,
    title: '真珠と月雫の静かな時間',
    summary: '月うさぎの花園を思い出すように、ルナリエが水盤の月影へ耳を傾ける。',
    bondMin: 4,
    steps: [
      {id: 's1', type: 'bg', asset: 'area-4', label: '月うさぎの花園・銀の池の記憶'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$focus', label: '{{focus.name}}'},
      {id: 's4', type: 'narrate', text: 'ガラスの器に張った水に月が映ると、{{focus.name}}は真珠飾りを鳴らさないよう慎重に顔を近づけ、水面をじっと見つめた。'},
      {id: 's5', type: 'say', speaker: '{{focus.name}}', text: '「るぅ……✧」'},
      {id: 's6', type: 'narrate', text: 'やがて満足したようにティティを振り返り、小さな前足で水面の輪をそっと揺らす。静かな夜が少しだけ柔らかくほどけた。'},
      {id: 's7', type: 'say', speaker: 'ティティ', text: '「静かな時間を一緒に過ごしてくれるのって、すごく贅沢なことだね、{{focus.name}}」'},
      {id: 's8', type: 'end'}
    ]
  }),

  // ======================== 7. pri: プリズメル (2) ========================
  spEv({
    id: 'sp_pri_01_rainbow_wake',
    speciesId: 'pri',
    order: 116,
    title: '羽ばたきのあとに残る虹',
    summary: 'ステンドグラスを横切ったプリズメルの軌跡に、小さな七色の弧が浮かぶ。',
    steps: [
      {id: 's1', type: 'bg', asset: 'scene-lab', label: '星屑工房・吹き抜け'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$focus', label: '{{focus.name}}'},
      {id: 's4', type: 'fx', effect: 'sparkle'},
      {id: 's5', type: 'narrate', text: 'オーロラ素材の翼が陽光を横切ると、{{focus.name}}の背後へ細い七色の光の帯がふわりと描かれた。'},
      {id: 's6', type: 'say', speaker: '{{focus.name}}', text: '「ぷりぃん✧」'},
      {id: 's7', type: 'narrate', text: '胸元の浮遊するハート型宝石がくるりと回転し、{{focus.name}}は一番高い梁の上へ優雅に着地して見下ろす。'},
      {id: 's8', type: 'say', speaker: 'ティティ', text: '「綺麗……！ 捕まえて飾っておく虹じゃなくて、{{focus.name}}が自由に飛ぶたびに生まれる虹なんだね」'},
      {id: 's9', type: 'end'}
    ]
  }),
  spEv({
    id: 'sp_pri_02_prism_high_perch',
    speciesId: 'pri',
    order: 117,
    title: '高所の特等席から',
    summary: '高い場所を好むプリズメルが、ふわりと降りて光のしずくを分け合う。',
    bondMin: 4,
    steps: [
      {id: 's1', type: 'bg', asset: 'area-1', label: '光の満ちる高い空'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$focus', label: '{{focus.name}}'},
      {id: 's4', type: 'narrate', text: '普段は高い棚の上で羽を休める{{focus.name}}が、今日はゆっくりと螺旋を描きながらティティの手の届く高さまで舞い降りてきた。'},
      {id: 's5', type: 'say', speaker: '{{focus.name}}', text: '「ぷりぃ……ん♪」'},
      {id: 's6', type: 'narrate', text: '虹色に透ける長い耳がそっと触れ、七色の尾リボンが机のガラス瓶へ小さなプリズムを映し出す。'},
      {id: 's7', type: 'say', speaker: 'ティティ', text: '「降りてきてくれたんだね。空を飛ぶ自由も、こうやってそばで休む時間も、どちらも{{focus.name}}のものだよ」'},
      {id: 's8', type: 'end'}
    ]
  }),

  // ======================== 8. ete: エテルナラビ (3) ========================
  spEv({
    id: 'sp_ete_01_starry_window',
    speciesId: 'ete',
    order: 118,
    title: '胸の窓に揺れる小さな星空',
    summary: '伝説的なうさぎ・エテルナラビの胸部宝石窓に、穏やかな星明かりが瞬く。',
    steps: [
      {id: 's1', type: 'bg', asset: 'scene-lab', label: '星屑工房・星見の窓'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$focus', label: '{{focus.name}}'},
      {id: 's4', type: 'fx', effect: 'sparkle'},
      {id: 's5', type: 'narrate', text: '{{focus.name}}の胸の透明な宝石窓の奥で、濃紺と金色の小さな星雲が呼吸するようにゆっくりと回っている。'},
      {id: 's6', type: 'say', speaker: '{{focus.name}}', text: '「えるぅ……✧」'},
      {id: 's7', type: 'narrate', text: '時計の針と流れ星を思わせる尾が静かに弧を描き、部屋の埃まで星屑のように輝いた。'},
      {id: 's8', type: 'say', speaker: 'ティティ', text: '「おばあさまが『記憶を抱くうさぎ』って呼んでいた姿……でも、過去を閉じ込めるんじゃなくて、温かく抱いて歩いてくれるんだね」'},
      {id: 's9', type: 'end'}
    ]
  }),
  spEv({
    id: 'sp_ete_02_clock_tail_rhythm',
    speciesId: 'ete',
    order: 119,
    title: '止まらない針と流れ星',
    summary: 'エテルナラビの尾が描くリズムが、工房の時計の音とやさしく重なり合う。',
    bondMin: 4,
    steps: [
      {id: 's1', type: 'bg', asset: 'area-5', label: '星降る時計の記憶'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$focus', label: '{{focus.name}}'},
      {id: 's4', type: 'narrate', text: '壁掛け時計の振り子に合わせるように、{{focus.name}}の王冠状の星の輪がゆるやかに回り始めた。'},
      {id: 's5', type: 'say', speaker: '{{focus.name}}', text: '「えるぅん……✧」'},
      {id: 's6', type: 'say', speaker: 'ティティ', text: '「時間が進んでも、大切だった記憶は消えない。だから前へ進めるって、{{focus.name}}の姿を見ていると思えるよ」'},
      {id: 's7', type: 'end'}
    ]
  }),
  spEv({
    id: 'sp_ete_03_gentle_crown',
    speciesId: 'ete',
    order: 120,
    title: '星の輪と小さな玩具',
    summary: '悠然としたエテルナラビが、古い糸巻きにそっと鼻先を寄せる愛らしい一面を見せる。',
    levelMin: 3,
    steps: [
      {id: 's1', type: 'bg', asset: 'scene-lab', label: '星屑工房・玩具棚'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$focus', label: '{{focus.name}}'},
      {id: 's4', type: 'narrate', text: '神秘的な佇まいの{{focus.name}}が、ふと玩具棚の低い段に置かれた木の糸巻きへ鼻先を近づけ、ころんと転がした。'},
      {id: 's5', type: 'say', speaker: '{{focus.name}}', text: '「えるっ♪」'},
      {id: 's6', type: 'say', speaker: 'ティティ', text: '「ふふ……伝説的な種って言われても、目の前の{{focus.name}}はちゃんと今を生きて、小さな遊びを楽しめる仲間なんだね」'},
      {id: 's7', type: 'end'}
    ]
  }),

  // ======================== 9. mia: ミャロット (2) ========================
  spEv({
    id: 'sp_mia_01_box_explorer',
    speciesId: 'mia',
    order: 121,
    title: '空き箱の小さな探検家',
    summary: '資材の空き箱へ飛び込んだミャロットが、底に隠れていた糸玉を見つけ出す。',
    steps: [
      {id: 's1', type: 'bg', asset: 'scene-lab', label: '星屑工房・梱包箱のそば'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$focus', label: '{{focus.name}}'},
      {id: 's4', type: 'narrate', text: '首輪の鈴がちりん、と鳴ったかと思うと、ミルクティー色の尾だけが空き箱の縁からぴんと突き出た。'},
      {id: 's5', type: 'say', speaker: '{{focus.name}}', text: '「みゃろっ！ みゃっ！」'},
      {id: 's6', type: 'narrate', text: '箱から顔を出した{{focus.name}}は、左右で色の違うリボンを誇らしげに揺らしながら、花形の肉球で銀色の糸玉をちょんと押した。'},
      {id: 's7', type: 'say', speaker: 'ティティ', text: '「あ、探してた銀糸だ！ いたずらしてるように見えて、ちゃんと隠れた宝物を見つけてくれるんだね」'},
      {id: 's8', type: 'end'}
    ]
  }),
  spEv({
    id: 'sp_mia_02_stitch_pride',
    speciesId: 'mia',
    order: 122,
    title: '縫い目の勲章',
    summary: '布玩具の名残である縫い目をティティがそっと撫でると、ミャロットが喉を鳴らす。',
    bondMin: 3,
    steps: [
      {id: 's1', type: 'bg', asset: 'scene-lab', label: '星屑工房・ベルベットクッション'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$focus', label: '{{focus.name}}'},
      {id: 's4', type: 'narrate', text: '毛づくろいの合間、{{focus.name}}は自分の脇腹にある細かな縫い目を気にするように舐めてから、ティティの膝元へすり寄った。'},
      {id: 's5', type: 'say', speaker: '{{focus.name}}', text: '「みゃろぉ……ごろごろ」'},
      {id: 's6', type: 'say', speaker: 'ティティ', text: '「昔だれかにたくさん抱っこされた跡だね。今は{{focus.name}}自身の毛並みとして、ちゃんとあたたかいよ」'},
      {id: 's7', type: 'end'}
    ]
  }),

  // ======================== 10. noa: ノワリル (2) ========================
  spEv({
    id: 'sp_noa_01_velvet_shadow',
    speciesId: 'noa',
    order: 123,
    bg: 'scene-lab-night',
    title: '夜の窓辺と金色の瞳',
    summary: '静かな距離感を好むノワリルが、夜の窓辺で忘れられた夢の気配を辿る。',
    phase: 2,
    steps: [
      {id: 's1', type: 'bg', asset: 'scene-lab-night', label: '星屑工房・夜の窓辺'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi-gentle', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$focus', label: '{{focus.name}}'},
      {id: 's4', type: 'narrate', text: 'ランプの光の届かない棚の影で、月のような金色の瞳がふたつ、静かに瞬いた。{{focus.name}}の星屑刺繍の尾が夜気を撫でる。'},
      {id: 's5', type: 'say', speaker: '{{focus.name}}', text: '「のわ……」'},
      {id: 's6', type: 'say', speaker: 'ティティ', text: '「無理にこっちへ呼ばなくても大丈夫だよ。{{focus.name}}には、静かに夜を見る時間が大切なんだよね」'},
      {id: 's7', type: 'narrate', text: 'ティティがそっと距離を保ったまま微笑むと、{{focus.name}}は銀のレース襟をわずかに揺らし、ゆっくりと目を細めて応えた。'},
      {id: 's8', type: 'end'}
    ]
  }),
  spEv({
    id: 'sp_noa_02_secret_trace',
    speciesId: 'noa',
    order: 124,
    title: '銀のレースと小さな秘密',
    summary: '信頼を寄せたノワリルが、自分のお気に入りの物陰へそっとティティを招く。',
    bondMin: 4,
    steps: [
      {id: 's1', type: 'bg', asset: 'scene-lab', label: '星屑工房・本棚の隅'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$focus', label: '{{focus.name}}'},
      {id: 's4', type: 'narrate', text: 'いつも一人で過ごす本棚の隅から、{{focus.name}}が小さな星砂の欠片をそっと押し出し、ティティの足元へ止めた。'},
      {id: 's5', type: 'say', speaker: '{{focus.name}}', text: '「のわっ……♪」'},
      {id: 's6', type: 'say', speaker: 'ティティ', text: '「見つけた宝物を分けてくれたの？ 静かにしていても、ちゃんと工房のみんなのことを見てくれてるんだね」'},
      {id: 's7', type: 'end'}
    ]
  }),

  // ======================== 11. mim: ミモレット (2) ========================
  spEv({
    id: 'sp_mim_01_bloom_melody',
    speciesId: 'mim',
    order: 125,
    title: '蕾がひらく音符',
    summary: '窓辺の鉢植えが花開く瞬間に合わせ、ミモレットが花びらオルゴールを響かせる。',
    steps: [
      {id: 's1', type: 'bg', asset: 'scene-lab', label: '星屑工房・窓辺の花鉢'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$focus', label: '{{focus.name}}'},
      {id: 's4', type: 'narrate', text: '鉢植えの蕾がわずかにほどけた瞬間、{{focus.name}}の胸にある花びら型オルゴールが、弾むような明るい三和音を奏でた。'},
      {id: 's5', type: 'say', speaker: '{{focus.name}}', text: '「みもっ、らんらん♪」'},
      {id: 's6', type: 'narrate', text: 'ミモザの花冠を揺らしながら小さなステップを踏む{{focus.name}}。バタークリーム色の体が陽光を浴びてふわふわと弾む。'},
      {id: 's7', type: 'say', speaker: 'ティティ', text: '「花が咲く振動を歌に変えてるんだ……！ 聞こえないはずの春の音が、{{focus.name}}のおかげで部屋に響くね」'},
      {id: 's8', type: 'end'}
    ]
  }),
  spEv({
    id: 'sp_mim_02_sunny_waltz',
    speciesId: 'mim',
    order: 126,
    title: '陽だまりの小さな舞踊',
    summary: '陽気なミモレットが、夕暮れには優しいハミングへ調子を変える細やかさを見せる。',
    bondMin: 3,
    steps: [
      {id: 's1', type: 'bg', asset: 'scene-lab', label: '星屑工房・夕暮れの床'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$focus', label: '{{focus.name}}'},
      {id: 's4', type: 'narrate', text: '昼間は元気いっぱいに歌っていた{{focus.name}}が、光が茜色に変わると、黄緑のリボンを揺らしながら静かなハミングへ切り替えた。'},
      {id: 's5', type: 'say', speaker: '{{focus.name}}', text: '「みもぉ……ふふ♪」'},
      {id: 's6', type: 'say', speaker: 'ティティ', text: '「にぎやかなだけじゃなくて、今の時間帯に合う音を選べるんだね。すごく優しい耳をしてるよ」'},
      {id: 's7', type: 'end'}
    ]
  }),

  // ======================== 12. vel: ベルパフ (2) ========================
  spEv({
    id: 'sp_vel_01_bell_wingbeat',
    speciesId: 'vel',
    order: 127,
    title: '羽ばたきと頭頂の鈴',
    summary: '丸い綿雲のようなベルパフが、鈴を鳴らしながら工房の風向きを教えてくれる。',
    steps: [
      {id: 's1', type: 'bg', asset: 'scene-lab', label: '星屑工房・天窓の下'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$focus', label: '{{focus.name}}'},
      {id: 's4', type: 'narrate', text: 'ちりん、ちりん。軽やかな鈴の音とともに、綿菓子のように丸い{{focus.name}}が雲形の翼をぱたぱたと動かして通り過ぎた。'},
      {id: 's5', type: 'say', speaker: '{{focus.name}}', text: '「ちりん、ぱふっ♪」'},
      {id: 's6', type: 'narrate', text: '着地したかと思うと、そのままクッションの上でころんと丸くなり、淡い黄色のくちばしを羽へ埋める。'},
      {id: 's7', type: 'say', speaker: 'ティティ', text: '「雲海から来た小鳥だけあって、風の機嫌がいいときは鈴の音まで弾んでるみたいだね」'},
      {id: 's8', type: 'end'}
    ]
  }),
  spEv({
    id: 'sp_vel_02_cloud_nap_chime',
    speciesId: 'vel',
    order: 128,
    title: '丸い雲のうたた寝',
    summary: 'ベルパフの腹部のゼンマイが、寝息に合わせてゆっくりと休む様子を眺める。',
    bondMin: 3,
    steps: [
      {id: 's1', type: 'bg', asset: 'area-1', label: 'マシュマロ雲海の風'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$focus', label: '{{focus.name}}'},
      {id: 's4', type: 'narrate', text: 'ティティの指先がそっと頭頂の鈴を避けて羽を撫でると、{{focus.name}}は安心したように鈴を一度だけ小さく鳴らした。'},
      {id: 's5', type: 'say', speaker: '{{focus.name}}', text: '「ぱふぅ……ちり」'},
      {id: 's6', type: 'say', speaker: 'ティティ', text: '「のんきに見えるけど、ちゃんと自分の安心できる場所を選んで丸くなってるんだね」'},
      {id: 's7', type: 'end'}
    ]
  }),

  // ======================== 13. arc: アルクィル (2) ========================
  spEv({
    id: 'sp_arc_01_star_feather',
    speciesId: 'arc',
    order: 129,
    title: '空から運ぶ星型の羽先',
    summary: 'アルクィルが窓辺で蓄えた光を、薄暗い廊下の隅へと届けてみせる。',
    steps: [
      {id: 's1', type: 'bg', asset: 'scene-lab', label: '星屑工房・高い書棚'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$focus', label: '{{focus.name}}'},
      {id: 's4', type: 'fx', effect: 'sparkle'},
      {id: 's5', type: 'narrate', text: '高い書棚の上で羽を広げていた{{focus.name}}の、星型結晶の羽先がきらりと金色に輝いた。'},
      {id: 's6', type: 'say', speaker: '{{focus.name}}', text: '「きゅるぃっ✧」'},
      {id: 's7', type: 'narrate', text: '流れ星の軌跡のような長い尾羽を引いて滑空すると、暗い物置棚の前にふわりと降り立ち、星明かりを置いていく。'},
      {id: 's8', type: 'say', speaker: 'ティティ', text: '「空から集めた光を、暗い場所へ届けてくれるんだね。遠くを見通す目と、足元を気にかける優しさの両方を持ってるよ」'},
      {id: 's9', type: 'end'}
    ]
  }),
  spEv({
    id: 'sp_arc_02_tail_comet',
    speciesId: 'arc',
    order: 130,
    title: '高い視線の休息',
    summary: '冒険好きなアルクィルが、工房ではランタンの灯りで静かに羽繕いをする。',
    bondMin: 4,
    steps: [
      {id: 's1', type: 'bg', asset: 'scene-lab', label: '星屑工房・ランタンのそば'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$focus', label: '{{focus.name}}'},
      {id: 's4', type: 'narrate', text: 'ランタンの柔らかな灯りのそばで、{{focus.name}}が淡い青と金の羽を一本ずつ丁寧に整えている。'},
      {id: 's5', type: 'say', speaker: '{{focus.name}}', text: '「きゅる……っ」'},
      {id: 's6', type: 'say', speaker: 'ティティ', text: '「外ではあんなに凛々しく飛ぶのに、ここでは羽先まで緩んでるね。次の冒険まで、ゆっくり休んでいいよ」'},
      {id: 's7', type: 'end'}
    ]
  }),

  // ======================== 14. gem: ジェミナ (2) ========================
  spEv({
    id: 'sp_gem_01_crystal_tuning',
    speciesId: 'gem',
    order: 131,
    title: '透明結晶の耳と蒸留装置',
    summary: 'ジェミナが魔法蒸留装置の微かな音ズレを聴き分け、尾先で軽く調律する。',
    steps: [
      {id: 's1', type: 'bg', asset: 'scene-lab', label: '星屑工房・魔法蒸留装置'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$focus', label: '{{focus.name}}'},
      {id: 's4', type: 'narrate', text: '魔法蒸留装置のガラス管がわずかにカタカタと震えると、{{focus.name}}の大きな透明結晶の耳がぴたりとそちらを向いた。'},
      {id: 's5', type: 'say', speaker: '{{focus.name}}', text: '「きゅいん、こんっ」'},
      {id: 's6', type: 'narrate', text: '星杖の先端に似た尾で留め具をちょんと軽く叩くと、管の振動が嘘のように収まり、澄んだ魔力の光が均一に流れ出す。'},
      {id: 's7', type: 'say', speaker: 'ティティ', text: '「わあ……！ わたしより先にズレに気づいて直してくれたの？ ジェミナの耳には、魔力の流れが音みたいに響いてるのかな」'},
      {id: 's8', type: 'end'}
    ]
  }),
  spEv({
    id: 'sp_gem_02_gem_row',
    speciesId: 'gem',
    order: 132,
    title: '宝石皿の規則正しい並び',
    summary: '几帳面なジェミナが、宝石皿の欠片を色と光の順に並べ直す。',
    bondMin: 4,
    steps: [
      {id: 's1', type: 'bg', asset: 'scene-lab', label: '星屑工房・宝石皿'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$focus', label: '{{focus.name}}'},
      {id: 's4', type: 'narrate', text: '宝石皿の前で、淡い桃色の宝石キツネ{{focus.name}}が、前足で水晶のかけらを大きさ順に一列へ並べていた。'},
      {id: 's5', type: 'say', speaker: '{{focus.name}}', text: '「こんっ♪」'},
      {id: 's6', type: 'say', speaker: 'ティティ', text: '「きれい……！ 几帳面なだけじゃなくて、並んだ光が反射し合うのを見て楽しんでるんだね」'},
      {id: 's7', type: 'end'}
    ]
  }),

  // ======================== 15. gran: グラニット (2) ========================
  spEv({
    id: 'sp_gran_01_gentle_strength',
    speciesId: 'gran',
    order: 133,
    title: 'ミント結晶のやさしい怪力',
    summary: '重い木箱を軽々と押し動かしたグラニットが、床の小さな花びらを避けて歩く。',
    steps: [
      {id: 's1', type: 'bg', asset: 'scene-lab', label: '星屑工房・資材置き場'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$focus', label: '{{focus.name}}'},
      {id: 's4', type: 'narrate', text: '金属素材が詰まった重い木箱をティティが動かそうとすると、{{focus.name}}がとことこ歩み寄り、額の結晶の角をそっと当てて滑らかに壁際へ寄せた。'},
      {id: 's5', type: 'say', speaker: '{{focus.name}}', text: '「ぐらんっ！ ぶるる！」'},
      {id: 's6', type: 'narrate', text: 'そのまま戻る途中、床に落ちた小さな押し花を見つけると、{{focus.name}}は短い四肢で丁寧に大回りして通り過ぎた。'},
      {id: 's7', type: 'say', speaker: 'ティティ', text: '「すごい力持ちなのに、小さなものを傷つけないよう気をつけてるんだね。その優しさが一番かっこいいよ、{{focus.name}}」'},
      {id: 's8', type: 'end'}
    ]
  }),
  spEv({
    id: 'sp_gran_02_steady_steps',
    speciesId: 'gran',
    order: 134,
    title: '金色の関節と確かな一歩',
    summary: '焦らず一歩ずつ進むグラニットの歩幅に、ティティが安心感を覚える。',
    bondMin: 4,
    steps: [
      {id: 's1', type: 'bg', asset: 'area-2', label: 'ジュエルクリスタル洞窟の記憶'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$focus', label: '{{focus.name}}'},
      {id: 's4', type: 'narrate', text: '重い素材を運ぶ日も、ただ工房を巡回する日も、{{focus.name}}の歩みはいつもぶれず、ミントグリーンの結晶が静かに光る。'},
      {id: 's5', type: 'say', speaker: '{{focus.name}}', text: '「ぶるるっ♪」'},
      {id: 's6', type: 'say', speaker: 'ティティ', text: '「速くなくても、止まらず支えてくれる仲間がいるって、こんなに心強いんだね」'},
      {id: 's7', type: 'end'}
    ]
  }),

  // ======================== 16. coro: コロパピ (2) ========================
  spEv({
    id: 'sp_coro_01_heart_nose_share',
    speciesId: 'coro',
    order: 135,
    title: 'ハート型の鼻と分け合う実',
    summary: '甘い木の実を見つけたコロパピが、食べる前にティティや仲間の前へ転がす。',
    steps: [
      {id: 's1', type: 'bg', asset: 'scene-lab', label: '星屑工房・バスケットのそば'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$focus', label: '{{focus.name}}'},
      {id: 's4', type: 'narrate', text: 'バスケットから転がった木の実を真っ先に見つけた{{focus.name}}は、背中の花びら飾りを揺らしながら尻尾を大きく振った。'},
      {id: 's5', type: 'say', speaker: '{{focus.name}}', text: '「ころっ、わんわん！」'},
      {id: 's6', type: 'narrate', text: 'そのまま独り占めするかと思いきや、ハート型の鼻で木の実をころんとティティの足元まで転がし、嬉しそうに見上げる。'},
      {id: 's7', type: 'say', speaker: 'ティティ', text: '「食いしん坊なのに、見つけた嬉しさを一緒に分けたいんだね！ じゃあ半分こしようか」'},
      {id: 's8', type: 'end'}
    ]
  }),
  spEv({
    id: 'sp_coro_02_petal_sprint',
    speciesId: 'coro',
    order: 136,
    title: '葉っぱの耳と元気な巡回',
    summary: '工房の隅々を元気に駆け回るコロパピが、疲れたあとは素直に膝で丸くなる。',
    bondMin: 3,
    steps: [
      {id: 's1', type: 'bg', asset: 'scene-lab', label: '星屑工房・絨毯'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$focus', label: '{{focus.name}}'},
      {id: 's4', type: 'narrate', text: '耳先の葉の刺繍をひらひらさせながら工房を三周した{{focus.name}}は、満足するとぷはっと息を吐いてクッションへ倒れ込んだ。'},
      {id: 's5', type: 'say', speaker: '{{focus.name}}', text: '「ころぉ……わん♪」'},
      {id: 's6', type: 'say', speaker: 'ティティ', text: '「全力で遊んで、全力で休むんだね。{{focus.name}}がいると工房の空気まで弾むみたいだよ」'},
      {id: 's7', type: 'end'}
    ]
  })
];
