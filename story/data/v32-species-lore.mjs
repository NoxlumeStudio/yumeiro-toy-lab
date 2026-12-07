/* ==========================================================================
   VER.3.2 — STAGE 22: COMPLETE 32-SPECIES LORE CATALOG
   - Grounded strictly in official Ver.2.1 master data (`data.mjs` / `formal-data.mjs`).
   - Explicitly separates species characteristics (origin toy / lineage, elemental
     resonance, habitat affinity, instinctual magic) from individual personality.
   - Evolution (6 species): identity & memory continuity of the same individual.
   - Dream Fusion (2 species): brand-new independent life born from two overlapping
     dreams (never inherits donor memories or replaces donors).
   ========================================================================== */

export const SPECIES_LORE_32 = Object.freeze({
  por: {
    id: 'por', name: 'ポルル', attr: '星', skill: '発光', originKind: 'toy', originRef: 'rabbit',
    habitat: '星屑工房・こんぺいとうの森の木漏れ日',
    cry: 'ぴるるっ',
    speciesTrait: '胸部の透明な星結晶に微かな夢の光を蓄え、暗い小径や夜更けの工房を柔らかく照らす習性を持つ。',
    individualNote: '種としては慎重な面もあるが、個体によっては率先して暗がりを覗き込む大胆な子や、光の色合いを遊ぶ芸術家気質の子も現れる。',
    celestiaNote: '「最初の灯りになる子ほど、小さな影にもよく気づく。急かさず隣に座れば、自分で光量を決めてくれる」'
  },
  pap: {
    id: 'pap', name: 'パピュロン', attr: '雲', skill: '飛行', originKind: 'toy', originRef: 'pup',
    habitat: '星屑工房・マシュマロ雲海の風上',
    cry: 'ぱふっ、わん♪',
    speciesTrait: '背中のハート型ゼンマイが気流と同調すると半透明の蝶羽が震え、綿毛のように軽やかに宙へ浮かぶ。',
    individualNote: '種としては活発で風を追う性質が強いが、高い棚の上で静かに雲を眺めるのが好きな思索的な個体もいる。',
    celestiaNote: '「ゼンマイは命令で巻くものではない。嬉しい風が吹いたとき、自分の鼓動で回るのだ」'
  },
  mel: {
    id: 'mel', name: 'メロロ', attr: '夢', skill: '歌唱', originKind: 'toy', originRef: 'bear',
    habitat: '星屑工房・柔らかな布や音箱のそば',
    cry: 'めろぉ……♪',
    speciesTrait: '胸部のハート型オルゴール機構が周囲の夢の揺らぎを拾い、穏やかな子守歌や和音として響かせる。',
    individualNote: '世話好きな傾向が知られるが、自分の旋律を一人で静かに編み続ける職人肌の個体も珍しくない。',
    celestiaNote: '「同じ曲は二度と鳴らない。その日その子が見た光と風のぶんだけ、拍子が少し変わる」'
  },
  cot: {
    id: 'cot', name: 'コットンラビ', attr: '花', skill: '嗅覚', originKind: 'toy', originRef: 'rabbit',
    habitat: 'こんぺいとうの森・砂糖花の根元',
    cry: 'もふぅ……',
    speciesTrait: '綿菓子のように柔らかな体毛に花の香りをまとわせ、地面の奥に隠れた甘い実や糸の匂いを嗅ぎ分ける。',
    individualNote: 'のんびり屋が多い種だが、お気に入りの香りを見つけると驚くほど素早く駆け回る個体もいる。',
    celestiaNote: '「眠っているように見えて、鼻先はずっと森の季節を数えている」'
  },
  ber: {
    id: 'ber', name: 'ベリーチェ', attr: '花', skill: '嗅覚', originKind: 'toy', originRef: 'rabbit',
    habitat: 'こんぺいとうの森・甘い果実の茂み',
    cry: 'ちゅるっ♪',
    speciesTrait: '苺型の宝石尾に果実と花の香気を映し、周囲へほのかな甘い香りの輪を広げる習性を持つ。',
    individualNote: '飾りにこだわる気まぐれな傾向がある一方、仲間のリボンをそっと整えてあげる面倒見のよい個体もいる。',
    celestiaNote: '「おしゃれは誰かに見せるためだけではない。自分のご機嫌を自分で守る小さな魔法だ」'
  },
  lun: {
    id: 'lun', name: 'ルナリエ', attr: '夢', skill: '夢占い', originKind: 'toy', originRef: 'rabbit',
    habitat: '月うさぎの花園・銀の池のほとり',
    cry: 'るぅ……ん',
    speciesTrait: '三日月形に曲がった耳と額の月光石で、眠る者の周囲に漂う夢の断片や記憶の余韻を静かに聴き取る。',
    individualNote: '思慮深い種だが、月夜の池で波紋を追いかけたり、珍しい香りに目を輝かせたりする無邪気な一面を持つ個体もいる。',
    celestiaNote: '「夢を読む力は覗き見ではない。迷子になった夢が帰り道を見つけられるよう、そっと耳を澄ませるだけだ」'
  },
  pri: {
    id: 'pri', name: 'プリズメル', attr: '雲', skill: '飛行', originKind: 'toy', originRef: 'rabbit',
    habitat: 'マシュマロ雲海の高層・光差す窓辺',
    cry: 'ぷりぃん✧',
    speciesTrait: 'オーロラ素材の翼と七色の尾が光を屈折させ、羽ばたいた軌跡に小さな虹の弧を残す。',
    individualNote: '自由奔放で高所を好むが、気に入った仲間の肩の近くをゆっくり旋回する甘えん坊な個体も見られる。',
    celestiaNote: '「虹は捕まえて閉じ込めると消えてしまう。プリズメルが飛ぶたびに新しく生まれるから美しい」'
  },
  ete: {
    id: 'ete', name: 'エテルナラビ', attr: '星', skill: '夢占い', originKind: 'toy', originRef: 'royal',
    habitat: '忘れられた夢の遊園地・星降る夜空の下',
    cry: 'えるぅ……✧',
    speciesTrait: '胸部の透明宝石窓に小さな星空を宿し、忘れられた思い出を夢の結晶として静かに保存する伝説的な種。',
    individualNote: '悠然とした気品を持つが、好奇心の向く先や甘え方は個体ごとに異なり、小さな玩具に目を細める茶目っ気も見せる。',
    celestiaNote: '「記憶を抱くうさぎは過去へ縛るためにいるのではない。大切だった日々を胸に、次の一歩を照らすために目覚める」'
  },
  mia: {
    id: 'mia', name: 'ミャロット', attr: '花', skill: '嗅覚', originKind: 'toy', originRef: 'cat',
    habitat: 'こんぺいとうの森の草むら・工房の空き箱',
    cry: 'みゃろっ！',
    speciesTrait: '左右で色の違うリボンと花形の肉球を持ち、狭い物陰や箱の奥に転がり込んだ素材を鋭い嗅覚で見つけ出す。',
    individualNote: 'いたずら好きが多い種だが、静かに本棚の隅で日向ぼっこを続ける落ち着いた個体もいる。',
    celestiaNote: '「縫い目のほつれは昔の遊び傷。直してやると、新しい冒険の地図みたいに誇らしげに見せてくる」'
  },
  noa: {
    id: 'noa', name: 'ノワリル', attr: '夢', skill: '夢占い', originKind: 'toy', originRef: 'cat',
    habitat: '月うさぎの花園の夜陰・工房の窓辺',
    cry: 'のわ……',
    speciesTrait: '紫紺ベルベットの毛並みと星屑刺繍の尾で夜気になじみ、静寂の中に残る忘れられた夢の痕跡を探し当てる。',
    individualNote: '秘密主義で距離を保つことが多いが、信頼した相手には静かに隣へ座り、お気に入りの窓辺を分け合う個体もいる。',
    celestiaNote: '「ひとりでいる時間を大切にする子は、誰かを嫌っているのではない。自分の星を磨いているのだ」'
  },
  mim: {
    id: 'mim', name: 'ミモレット', attr: '花', skill: '歌唱', originKind: 'toy', originRef: 'bear',
    habitat: 'こんぺいとうの森の花壇・陽だまりの机',
    cry: 'みもっ、らんらん♪',
    speciesTrait: 'ミモザの花冠と花びら型オルゴール機構を備え、花が開く瞬間の微かな夢の振動を明るい旋律へ変える。',
    individualNote: '陽気でおしゃべりなリズムを刻む子が多いが、夕暮れになると柔らかなハミングだけで寄り添う穏やかな個体もいる。',
    celestiaNote: '「花が開く音は人の耳には届かない。けれどミモレットが歌うと、春の気配が部屋いっぱいに広がる」'
  },
  vel: {
    id: 'vel', name: 'ベルパフ', attr: '雲', skill: '飛行', originKind: 'toy', originRef: 'bird',
    habitat: 'マシュマロ雲海・綿雲の巣',
    cry: 'ちりん、ぱふっ',
    speciesTrait: '綿菓子のように丸い体で雲間を飛び、羽ばたきと頭頂部の小さな鈴が澄んだリズムを奏でる。',
    individualNote: 'のんきで社交的な性質があるが、風の向きを細かく確かめてから飛び立つ几帳面な個体もいる。',
    celestiaNote: '「鈴の音が軽やかな日は、雲海の風も穏やかだ。ベルパフは空のご機嫌を知らせてくれる」'
  },
  arc: {
    id: 'arc', name: 'アルクィル', attr: '星', skill: '発光', originKind: 'toy', originRef: 'bird',
    habitat: 'マシュマロ雲海の高台・星空の下',
    cry: 'きゅるぃっ✧',
    speciesTrait: '星型結晶の羽先で空の高い層から光を集め、暗い洞窟や夕闇の道へと流れ星のように光を運ぶ。',
    individualNote: '集中力の高い冒険家気質を持つ一方、工房ではランタンのそばで羽繕いを楽しむのんびり屋な個体もいる。',
    celestiaNote: '「高い空を知る小鳥が、暗い道の足元を照らしてくれる。その落差に、夢の優しさがある」'
  },
  gem: {
    id: 'gem', name: 'ジェミナ', attr: '結晶', skill: '魔法操作', originKind: 'toy', originRef: 'wand',
    habitat: 'ジュエルクリスタル洞窟・魔法蒸留装置のそば',
    cry: 'きゅいん、こんっ',
    speciesTrait: '透明結晶の大きな耳で魔力の乱れを聴き分け、星杖の先端に似た尾で魔法装置の歯車や回路を繊細に調律する。',
    individualNote: '理知的で几帳面な傾向があるが、美しい色の結晶を見つけると夢中で並べて遊ぶ無邪気な個体もいる。',
    celestiaNote: '「装置を直す手つきが私より丁寧なこともある。理屈だけでなく、結晶の息づかいを聞いているのだろう」'
  },
  gran: {
    id: 'gran', name: 'グラニット', attr: '結晶', skill: '怪力', originKind: 'toy', originRef: 'wand',
    habitat: 'ジュエルクリスタル洞窟・結晶扉の近く',
    cry: 'ぐらんっ、ぶるる！',
    speciesTrait: 'ミントグリーンの宝石の体と結晶の角に驚くほどの安定感を宿し、重い岩や崩れた結晶柱を優しく支え上げる。',
    individualNote: '真面目で頑張り屋が多いが、小さな花を踏みつけないよう大回りして歩く繊細な優しさを見せる個体も多い。',
    celestiaNote: '「力とは押しのけるためのものではない。誰かの道が崩れないよう支えるためにあると、グラニットが教えてくれた」'
  },
  mer: {
    id: 'mer', name: 'メルシェル', attr: '水', skill: '水泳', originKind: 'toy', originRef: 'doll',
    habitat: '人魚のソーダ湖・泡の浜辺',
    cry: 'ぷるる……♪',
    speciesTrait: '白磁の愛らしい姿と半透明の魚尾で澄んだ水面を滑り、夢の泡を集めて迷った仲間の道標を作る。',
    individualNote: '人懐っこく穏やかな子が多いが、水底の珍しい貝殻を探すときは誰より負けず嫌いな探究心を見せる個体もいる。',
    celestiaNote: '「湖に沈んだ玩具の寂しさを、メルシェルは歌と泡の揺りかごへ変えてくれる」'
  },
  ros: {
    id: 'ros', name: 'ロゼリカ', attr: '花', skill: '歌唱', originKind: 'toy', originRef: 'doll',
    habitat: '人魚のソーダ湖の岸辺・花びらの舞う窓辺',
    cry: 'ろぜぇ……♪',
    speciesTrait: '花びらを重ねたドレスとレースの翼を揺らし、散りゆく花びらに宿る夢を澄んだソプラノの旋律へ紡ぎ出す。',
    individualNote: '誇り高く繊細な種とされるが、お気に入りの仲間と目が合うと恥ずかしそうに羽をたたむ愛嬌のある個体もいる。',
    celestiaNote: '「美しさを誇ることと、誰かを見下すことは違う。ロゼリカは花が咲くのと同じように、まっすぐ歌う」'
  },
  sod: {
    id: 'sod', name: 'ソーダリウム', attr: '水', skill: '水泳', originKind: 'toy', originRef: 'globe',
    habitat: '人魚のソーダ湖・ソーダ浅瀬',
    cry: 'しゅわっ、きゅるる！',
    speciesTrait: '透明な丸い胴体の内部に星形のソーダ泡を浮かべ、気持ちが高ぶるほど涼やかな炭酸のきらめきを増す。',
    individualNote: '陽気に旋回する子が多いが、工房のガラスドームの前で自分の泡と外の光をじっくり見比べる静かな個体もいる。',
    celestiaNote: '「はじける泡はすぐ消えるからこそ、いまこの瞬間が楽しいのだと伝えてくれる」'
  },
  opal: {
    id: 'opal', name: 'オパリュン', attr: '結晶', skill: '魔法操作', originKind: 'toy', originRef: 'globe',
    habitat: '人魚のソーダ湖の深み・工房の宝石皿のそば',
    cry: 'ぽわぁん……✧',
    speciesTrait: '乳白色のオパール傘の内部に虹色の魔力流を映し、目に見えない夢の濃度や循環の変化を色の揺らぎで示す。',
    individualNote: '静かな探究者気質だが、仲間の気配を感じると真珠の触手をそっと揺らして挨拶する柔らかな個体もいる。',
    celestiaNote: '「観測計よりも正確に、オパリュンは部屋の空気の優しさを色で見せてくれる」'
  },
  mira: {
    id: 'mira', name: 'ミラネージュ', attr: '夢', skill: '夢占い', originKind: 'toy', originRef: 'mirror',
    habitat: '月うさぎの花園・銀の池の上空',
    cry: 'みらぁ……',
    speciesTrait: '背中の丸い鏡面に淡い星空と周囲の夢の情景を映し出し、銀のレース翼で音もなく舞う小鳥型生命。',
    individualNote: '控えめな観察好きが多いが、面白い光景を見つけると鏡面を傾けてティティにも見せようとする茶目っ気のある個体もいる。',
    celestiaNote: '「鏡は嘘をつかないが、映す角度を選ぶことはできる。ミラネージュはいつも優しい角度を知っている」'
  },
  cres: {
    id: 'cres', name: 'セレネティア', attr: '星', skill: '発光', originKind: 'toy', originRef: 'mirror',
    habitat: '月うさぎの花園・月桂樹の小径',
    cry: 'せれぇん……✧',
    speciesTrait: '背負った三日月形の銀鏡に月光を蓄え、夜の小径を歩むたびに足元へ静かな銀星の道を灯す小鹿型生命。',
    individualNote: '優雅で慎重な歩みを見せるが、信頼した相手には額の金星を近づけて挨拶する温かな個体もいる。',
    celestiaNote: '「夜の森は怖くない。セレネティアが運ぶ月光は、眠っている花を起こさずに道だけを照らす」'
  },
  tock: {
    id: 'tock', name: 'トキベル', attr: '結晶', skill: '怪力', originKind: 'toy', originRef: 'clock',
    habitat: '忘れられた夢の遊園地・時計塔のそば',
    cry: 'かちっ、ほぅっ！',
    speciesTrait: '時計盤の胸部とゼンマイ式の翼を持ち、一定のリズムを刻みながら止まった大型機構を力強く押し動かす。',
    individualNote: '規則正しい責任感を持つ種だが、休日の午後には時計の針を気にせず丸くなって昼寝を楽しむマイペースな個体もいる。',
    celestiaNote: '「止まった時計を動かすには力だけでは足りない。次の一秒を信じる拍動が必要だ」'
  },
  reine: {
    id: 'reine', name: 'レーヌメモリア', attr: '夢', skill: '魔法操作', originKind: 'toy', originRef: 'clock',
    habitat: '忘れられた夢の遊園地・記憶の時計塔',
    cry: 'れいぬ……✧',
    speciesTrait: '時計針の冠と浮遊する歯車の輪を操り、絡み合った夢の記憶をほどいて複雑な魔法装置を安定へ導く。',
    individualNote: '落ち着いた気品を持つが、工房の小さなオルゴールや仲間たちの戯れを微笑ましそうに見守る柔らかな個体も多い。',
    celestiaNote: '「記憶を管理するのではなく、循環へ返すこと。レーヌメモリアの歯車はいつも開かれた円を描いている」'
  },
  coro: {
    id: 'coro', name: 'コロパピ', attr: '花', skill: '嗅覚', originKind: 'toy', originRef: 'pup',
    habitat: 'こんぺいとうの森・マシュマロ雲海の花草地',
    cry: 'ころっ、わんわん！',
    speciesTrait: '花びらの背中飾りとハート型の鼻を持ち、甘い香りや珍しい素材を見つけると尾を大きく振って周囲へ知らせる。',
    individualNote: '元気で食いしん坊な子が多いが、見つけた木の実を自分より先に仲間へ転がして渡す気配り上手な個体もいる。',
    celestiaNote: '「嬉しい発見を独り占めしないから、コロパピの周りには自然と笑い声が集まる」'
  },
  pors: {
    id: 'pors', name: 'ポルラステラ', attr: '星', skill: '発光', originKind: 'evolution', originRef: 'por',
    habitat: '星屑工房・暗い洞窟や星降る道',
    cry: 'すてらっ、ぴるる✧',
    speciesTrait: 'ポルルが魔力を育み成長した姿。大型の星結晶と流星のように分岐した尾で広範囲を照らし、仲間の先導役となる。',
    individualNote: '進化しても同じ個体としての記憶と癖はそのまま残り、かつて臆病だった子が「みんなを守る光になりたい」と一歩前へ出る姿が胸を打つ。',
    celestiaNote: '「大きく光るようになっても、最初の小さな瞬きを忘れていない。それが成長というものだ」'
  },
  pord: {
    id: 'pord', name: 'ポルラノクタ', attr: '夢', skill: '夢占い', originKind: 'evolution', originRef: 'por',
    habitat: '星屑工房の窓辺・月うさぎの花園',
    cry: 'のくた……ぴるぅ',
    speciesTrait: 'ポルルが知性を深めて成長した姿。三日月形の耳と月星の複合結晶で、言葉にならない夢の奥の記憶を読み解く。',
    individualNote: 'ポルルだった頃の歩みや好きな場所は変わらず息づいており、静かな光で寄り添うその優しさがより深く澄んでいく。',
    celestiaNote: '「照らすだけでなく、耳を澄ませることを選んだポルル。夜の静けさを恐れない知恵を身につけたのだ」'
  },
  pape: {
    id: 'pape', name: 'パピュシエル', attr: '雲', skill: '飛行', originKind: 'evolution', originRef: 'pap',
    habitat: 'マシュマロ雲海・星屑工房の吹き抜け',
    cry: 'しえるっ、わふぅん♪',
    speciesTrait: 'パピュロンが体力を培って成長した姿。立体的な雲色の翼と虹色宝石のゼンマイにより、強い風の中でも仲間を安定して導く。',
    individualNote: '子どもの頃にリボンを追いかけていた無邪気な癖を今も残しつつ、迷う仲間の風よけになる頼もしさを併せ持つ。',
    celestiaNote: '「高く飛べるようになっても、振り返ってみんなの歩幅に合わせられる。空を愛する心が育った証だ」'
  },
  mele: {
    id: 'mele', name: 'メロロカンタータ', attr: '夢', skill: '歌唱', originKind: 'evolution', originRef: 'mel',
    habitat: '星屑工房・貝殻の舞台や花壇',
    cry: 'かぁん……めろぉ♪',
    speciesTrait: 'メロロが魅力を育んで成長した姿。宝石鍵盤のオルゴールと蓄音機型の耳で複数の夢の旋律を織り上げ、場の空気を調和させる。',
    individualNote: '小さなオルゴールだった日々の子守歌を土台に、旅で出会った仲間たちの記憶を和音として重ねていく同一の個体の物語が宿る。',
    celestiaNote: '「ひとつの旋律が和音になったのは、たくさんの声に耳を傾けてきたからだ」'
  },
  miae: {
    id: 'miae', name: 'ミャロフルール', attr: '花', skill: '嗅覚', originKind: 'evolution', originRef: 'mia',
    habitat: 'こんぺいとうの森・工房の棚と花鉢',
    cry: 'みゃるるっ♪',
    speciesTrait: 'ミャロットが力を育んで成長した姿。花房のような尾と花冠の首飾りを揺らし、幾重にも重なった香りの中から大切な素材を見抜く。',
    individualNote: '仔猫時代の空き箱好きや少しのいたずら心はそのままに、年下の仲間を見守るしなやかな優しさが加わる。',
    celestiaNote: '「花が開くように大きくなっても、お気に入りの箱のサイズを確かめる仕草は変わらないものだね」'
  },
  geme: {
    id: 'geme', name: 'ジェムオーロラ', attr: '結晶', skill: '魔法操作', originKind: 'evolution', originRef: 'gem',
    habitat: 'ジュエルクリスタル洞窟・魔法蒸留装置',
    cry: 'おーろらっ、きゅいん✧',
    speciesTrait: 'ジェミナが魔力と経験を重ねて成長した姿。浮遊するオーロラ結晶の尾と内部の魔法回路で、複雑な魔力の流れを自在に組み直す。',
    individualNote: '宝石を几帳面に並べていた頃の研究心を受け継ぎながら、完璧さだけでなく「生きているゆらぎ」を慈しむ視点を得る。',
    celestiaNote: '「綺麗な設計図の美しさと、計算外のきらめき。その両方を愛せるのがジェムオーロラだ」'
  },
  fusea: {
    id: 'fusea', name: 'オーロラポルカ', attr: '星', skill: '魔法操作', originKind: 'fusion', originRef: '星×雲',
    habitat: '星屑工房の天窓・虹の残る空',
    cry: 'ぽるかっ、しゃらん✧',
    speciesTrait: '星の夢と雲の夢が響き合うことで誕生する小型天馬型の新しい生命。星型の角とオーロラ尾で光と風の軌道を描く。',
    individualNote: '夢融合の媒介となった仲間たちの記憶や人格を引き継ぐのではなく、ゼロから自分の好みと歩幅を築き始める完全に独立した一個体。',
    celestiaNote: '「二つの夢が重なった場所に咲くのは、どちらの代わりでもない、新しい名前を持つ生命だ」'
  },
  fuseb: {
    id: 'fuseb', name: 'シレーヌルナ', attr: '水', skill: '夢占い', originKind: 'fusion', originRef: '水×夢',
    habitat: '人魚のソーダ湖の月夜・星屑工房の静かな水盤',
    cry: 'しれぇぬ……♪',
    speciesTrait: '水の夢と夢属性の響きが重なって生まれる真珠色の小型人魚竜。水面に映る記憶の余韻を月光の水泡へそっと封じる。',
    individualNote: '誰の記憶の続きでもない独立した新しい生命として目覚め、自分自身の目で工房と世界を確かめながら初めての思い出を紡いでいく。',
    celestiaNote: '「水面に月が映るとき、水は月の写し絵ではなく、その夜だけの景色になる。シレーヌルナの誕生も、それに似ている」'
  }
});

export const SPECIES_IDS_32 = Object.freeze(Object.keys(SPECIES_LORE_32));
