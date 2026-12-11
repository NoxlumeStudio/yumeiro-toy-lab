/* ==========================================================================
   VER.3.2 — STAGE 26: 6-REGION ECOLOGY STORIES (36 EVENTS: 6 PER REGION)
   - Regions 0..5 match official `data.mjs` names, themes, wild species,
     and restoration goals:
     0: こんぺいとうの森 (花 / 砂糖花の泉 / cot, mia)
     1: マシュマロ雲海 (雲 / 虹の紡ぎ台 / vel, arc)
     2: ジュエルクリスタル洞窟 (結晶 / 沈黙の結晶柱 / gem, gran)
     3: 人魚のソーダ湖 (水 / 貝殻の舞台 / mer, sod)
     4: 月うさぎの花園 (夢 / 止まった月時計 / lun, noa)
     5: 忘れられた夢の遊園地 (星 / 夢の大ぜんまい / tock, reine)
   - Each region has 6 distinct episodes:
     1) Pre-restoration ecology observation
     2) Wild species habitat vignette
     3) Companion skill ecological response
     4) Post-restoration ecological revival
     5) Regional circulation / harmony reflection
     6) Real active regional magical phenomenon (strictly gated on real `sim` phenomenon!)
   - Never alters game balance, exploration rules, or required main story.
   ========================================================================== */

const ecoEv = ({
  id, areaId, order, title, summary, albumSummary,
  preferredSkills = [], conditions = {}, steps
}) => ({
  id,
  chapterId: 'life_ecology',
  albumCategory: 'ecology',
  scope: 'ecology',
  areaId,
  preferredSkills,
  repeatable: false,
  required: false,
  order,
  priority: 22,
  title,
  summary,
  albumSummary: albumSummary || summary,
  defaultBg: `area-${areaId}`,
  triggers: ['life_ecology', 'manual'],
  allowedScreens: ['map', 'lab', 'journal'],
  conditions: {
    visitedArea: areaId,
    ...conditions
  },
  steps
});

export const V32_ECOLOGY_EVENTS = [
  // ========================================================================
  // REGION 0: こんぺいとうの森 (6)
  // ========================================================================
  ecoEv({
    id: 'eco_r0_01_wilting_sugar',
    areaId: 0,
    order: 601,
    title: 'しおれた砂糖花のつぶやき',
    summary: '修復前のこんぺいとうの森で、かすかに残る甘い香りと光の粒を観察する。',
    conditions: {areaNotDone: 0},
    steps: [
      {id: 's1', type: 'bg', asset: 'area-0', label: 'こんぺいとうの森・こんぺいとう畑'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$leader', label: '{{leader.name}}'},
      {id: 's4', type: 'narrate', text: 'しおれかけた砂糖花の根元を{{leader.name}}がそっと覗き込むと、土の奥からまだ消えていない小さな星の結晶が淡く瞬いた。'},
      {id: 's5', type: 'say', speaker: 'ティティ', text: '「森の夢は途絶えたんじゃないんだ……根の奥で、もう一度めぐる日を待ってるんだね」'},
      {id: 's6', type: 'end'}
    ]
  }),
  ecoEv({
    id: 'eco_r0_02_wild_shade',
    areaId: 0,
    order: 602,
    title: 'ひつじの木陰の小さな住人',
    summary: '葉陰に潜む野生のコットンラビやミャロットの暮らしぶりをそっと見守る。',
    steps: [
      {id: 's1', type: 'bg', asset: 'area-0', label: 'こんぺいとうの森・ひつじの木陰'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: 'species-cot', label: '野生のコットンラビ'},
      {id: 's4', type: 'narrate', text: '甘い葉陰の奥で、野生のコットンラビが落ちた砂糖実を丁寧に集め、通りかかったミャロットと鼻先を触れ合わせてから茂みへ消えた。'},
      {id: 's5', type: 'say', speaker: 'ティティ', text: '「工房にいなくても、森の仲間たちは自分たちのやり方でちゃんと助け合って暮らしてるんだね」'},
      {id: 's6', type: 'end'}
    ]
  }),
  ecoEv({
    id: 'eco_r0_03_scent_and_light',
    areaId: 0,
    order: 603,
    title: '香りと光にこたえる蕾',
    summary: '嗅覚や発光の力を持つ仲間の気配に、森の蕾がそっと葉を揺らす。',
    preferredSkills: ['嗅覚', '発光'],
    conditions: {anyOf: [{hasSkill: '嗅覚'}, {hasSkill: '発光'}]},
    steps: [
      {id: 's1', type: 'bg', asset: 'area-0', label: 'こんぺいとうの森・薄暗い花畑'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$helper', label: '{{helper.name}}'},
      {id: 's4', type: 'narrate', text: '{{helper.name}}が{{helper.skill}}の気配をふわりと広げると、葉陰で閉じていた砂糖花の蕾が、くすぐったそうに花弁をわずかに震わせた。'},
      {id: 's5', type: 'say', speaker: 'ティティ', text: '「森の植物も、{{helper.name}}の力にちゃんと応えてくれてる！ 生きもの同士の会話みたいだね」'},
      {id: 's6', type: 'end'}
    ]
  }),
  ecoEv({
    id: 'eco_r0_04_blooming_spring',
    areaId: 0,
    order: 604,
    title: '光のこぼれる砂糖花の泉',
    summary: '修復後のこんぺいとうの森で、満開の砂糖花と木漏れ日の循環を味わう。',
    conditions: {areaDone: 0},
    steps: [
      {id: 's1', type: 'bg', asset: 'area-0', label: 'こんぺいとうの森・砂糖花の泉'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$leader', label: '{{leader.name}}'},
      {id: 's4', type: 'fx', effect: 'sparkle'},
      {id: 's5', type: 'narrate', text: '修復された泉のほとりでは、砂糖花の花弁から温かな夢の光が絶え間なくこぼれ、{{leader.name}}の足元で金平糖のように跳ねていた。'},
      {id: 's6', type: 'say', speaker: 'ティティ', text: '「最初に来たときとは別世界みたいに明るいね。でも一番嬉しいのは、森が自分の力で光を巡らせ始めたことだよ」'},
      {id: 's7', type: 'end'}
    ]
  }),
  ecoEv({
    id: 'eco_r0_05_cotton_bench_rest',
    areaId: 0,
    order: 605,
    title: '綿雲ベンチの甘い風',
    summary: '森の休息地で、戻ってきた季節の香りに包まれながら仲間とひと息つく。',
    conditions: {areaDone: 0, doneCountMin: 2},
    steps: [
      {id: 's1', type: 'bg', asset: 'area-0', label: 'こんぺいとうの森・綿雲のベンチ'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$leader', label: '{{leader.name}}'},
      {id: 's4', type: 'narrate', text: '綿雲のベンチに腰掛けると、甘い砂糖花粉を運ぶそよ風が吹き抜け、{{leader.name}}も安心したように目を細めた。'},
      {id: 's5', type: 'say', speaker: 'ティティ', text: '「他の地域へ足を延ばしても、森へ戻ってくるとやっぱりほっとするね」'},
      {id: 's6', type: 'end'}
    ]
  }),
  ecoEv({
    id: 'eco_r0_06_pollen_phenomenon',
    areaId: 0,
    order: 606,
    title: '森に舞う魔法現象のきらめき',
    summary: 'こんぺいとうの森で実際に発生した魔法現象を、仲間とともに目の当たりにする。',
    conditions: {simEnabled: true, simRegionState: {areaId: 0, activePhenomenon: true}},
    steps: [
      {id: 's1', type: 'bg', asset: 'area-0', label: 'こんぺいとうの森・現象観測'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$leader', label: '{{leader.name}}'},
      {id: 's4', type: 'fx', effect: 'sparkle'},
      {id: 's5', type: 'narrate', text: '木漏れ日の粒が一斉に空へ舞い上がり、森全体が柔らかな夢の霧に包まれた。{{leader.name}}も驚いたように空を見上げ、嬉しそうに鳴く。'},
      {id: 's6', type: 'say', speaker: 'ティティ', text: '「わあ……森の生態系が本当に共鳴してる！ こういう瞬間に出会えるから、研究はやめられないね」'},
      {id: 's7', type: 'end'}
    ]
  }),

  // ========================================================================
  // REGION 1: マシュマロ雲海 (6)
  // ========================================================================
  ecoEv({
    id: 'eco_r1_01_broken_arc',
    areaId: 1,
    order: 607,
    title: '途切れた虹のふちで',
    summary: '修復前のマシュマロ雲海で、風待ちをする雲と小鳥たちの気配を見つめる。',
    conditions: {areaNotDone: 1},
    steps: [
      {id: 's1', type: 'bg', asset: 'area-1', label: 'マシュマロ雲海・雲の桟橋'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$leader', label: '{{leader.name}}'},
      {id: 's4', type: 'narrate', text: '桟橋の向こうで虹の橋がふっつりと途切れ、綿雲の粒が迷うように渦を巻いている。{{leader.name}}が風上へ顔を向け、遠くの空を気遣うように鳴いた。'},
      {id: 's5', type: 'say', speaker: 'ティティ', text: '「空の道がつながったら、この雲海を飛ぶ子たちもきっともっと遠くまで行けるね」'},
      {id: 's6', type: 'end'}
    ]
  }),
  ecoEv({
    id: 'eco_r1_02_wild_birds',
    areaId: 1,
    order: 608,
    title: '風見鳥の高台の羽休み',
    summary: '野生のベルパフとアルクィルが気流を譲り合いながら羽を休める様子を観察する。',
    steps: [
      {id: 's1', type: 'bg', asset: 'area-1', label: 'マシュマロ雲海・風見鳥の高台'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: 'species-vel', label: '野生のベルパフ'},
      {id: 's4', type: 'narrate', text: 'ふくらむ雲の上で、丸いベルパフが鈴を鳴らすと、上空を旋回していたアルクィルが光の尾を引いて応えた。高台は空の旅人たちの小さな宿場町のようだ。'},
      {id: 's5', type: 'say', speaker: 'ティティ', text: '「風の流れを道標にして、小鳥たちなりの約束事があるんだね」'},
      {id: 's6', type: 'end'}
    ]
  }),
  ecoEv({
    id: 'eco_r1_03_flight_updraft',
    areaId: 1,
    order: 609,
    title: '上昇気流と羽ばたきの合図',
    summary: '飛行の力を持つ仲間が、雲海の上昇気流を軽やかに乗りこなす。',
    preferredSkills: ['飛行'],
    conditions: {hasSkill: '飛行'},
    steps: [
      {id: 's1', type: 'bg', asset: 'area-1', label: 'マシュマロ雲海・風の切れ目'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$helper', label: '{{helper.name}}'},
      {id: 's4', type: 'narrate', text: '{{helper.name}}がふわりと風へ身を預けると、綿雲の綿毛が螺旋を描いて舞い上がり、安全な渡り道がひと目で分かるようになった。'},
      {id: 's5', type: 'say', speaker: 'ティティ', text: '「風に逆らわずに仲良くなるのがコツなんだね！ {{helper.name}}が一緒だと空が近く感じるよ」'},
      {id: 's6', type: 'end'}
    ]
  }),
  ecoEv({
    id: 'eco_r1_04_restored_rainbow',
    areaId: 1,
    order: 610,
    title: '雲の果てまで届く虹の橋',
    summary: '修復後のマシュマロ雲海で、再生された虹のアーチをくぐる雲鳥たちを見上げる。',
    conditions: {areaDone: 1},
    steps: [
      {id: 's1', type: 'bg', asset: 'area-1', label: 'マシュマロ雲海・虹の紡ぎ台'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$leader', label: '{{leader.name}}'},
      {id: 's4', type: 'fx', effect: 'sparkle'},
      {id: 's5', type: 'narrate', text: '紡ぎ台から伸びた七色の虹が、遠くの雲島まで見事な弧を描いている。小鳥たちが鈴の音を残して虹の橋を渡っていくのを、{{leader.name}}が嬉しそうに見送った。'},
      {id: 's6', type: 'say', speaker: 'ティティ', text: '「もう迷わなくていいね。空の道が開いたおかげで、雲海ぜんぶが生き生きしてるよ」'},
      {id: 's7', type: 'end'}
    ]
  }),
  ecoEv({
    id: 'eco_r1_05_fluffy_cloud_drift',
    areaId: 1,
    order: 611,
    title: 'ふくらむ雲の白い午後',
    summary: '穏やかな気流が戻った雲海で、湧き出す綿雲の感触を楽しむ。',
    conditions: {areaDone: 1, doneCountMin: 2},
    steps: [
      {id: 's1', type: 'bg', asset: 'area-1', label: 'マシュマロ雲海・ふくらむ雲'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$leader', label: '{{leader.name}}'},
      {id: 's4', type: 'narrate', text: '足元からぽこぽこと新しい雲が湧き出し、{{leader.name}}は柔らかな雲のクッションへ身を沈めてご機嫌そうに跳ねた。'},
      {id: 's5', type: 'say', speaker: 'ティティ', text: '「夢の循環が戻ると、雲までこんなにふかふかになるんだね」'},
      {id: 's6', type: 'end'}
    ]
  }),
  ecoEv({
    id: 'eco_r1_06_rainbow_phenomenon',
    areaId: 1,
    order: 612,
    title: '雲海に架かる特別な魔法現象',
    summary: 'マシュマロ雲海で実際に起きた魔法現象の光景を胸に刻む。',
    conditions: {simEnabled: true, simRegionState: {areaId: 1, activePhenomenon: true}},
    steps: [
      {id: 's1', type: 'bg', asset: 'area-1', label: 'マシュマロ雲海・現象観測'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$leader', label: '{{leader.name}}'},
      {id: 's4', type: 'fx', effect: 'sparkle'},
      {id: 's5', type: 'narrate', text: '雲の層を突き抜けるように眩い光の輪が広がり、辺りの綿雲が真珠色に染まった。{{leader.name}}も目を丸くして空を仰ぐ。'},
      {id: 's6', type: 'say', speaker: 'ティティ', text: '「空そのものが歌ってるみたいな光……！ ちゃんとノートにもアルバムにも残しておこうね」'},
      {id: 's7', type: 'end'}
    ]
  }),

  // ========================================================================
  // REGION 2: ジュエルクリスタル洞窟 (6)
  // ========================================================================
  ecoEv({
    id: 'eco_r2_01_silent_pillars',
    areaId: 2,
    order: 613,
    title: '沈黙の結晶柱に耳を澄ませて',
    summary: '光を失った洞窟で、結晶の奥に残る微かな共鳴音を確かめる。',
    conditions: {areaNotDone: 2},
    steps: [
      {id: 's1', type: 'bg', asset: 'area-2', label: 'ジュエルクリスタル洞窟・青晶の坑口'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$leader', label: '{{leader.name}}'},
      {id: 's4', type: 'narrate', text: '冷たく静まり返った結晶柱に{{leader.name}}がそっと近づくと、ガラス玉が触れ合うようなかすかな響きが地底から返ってきた。'},
      {id: 's5', type: 'say', speaker: 'ティティ', text: '「固く閉じているように見えても、中ではまだ光を通す準備ができてるんだね」'},
      {id: 's6', type: 'end'}
    ]
  }),
  ecoEv({
    id: 'eco_r2_02_wild_crystals',
    areaId: 2,
    order: 614,
    title: '反響の窪みの宝石たち',
    summary: '野生のジェミナとグラニットが洞窟の通路を静かに整えている姿を目にする。',
    steps: [
      {id: 's1', type: 'bg', asset: 'area-2', label: 'ジュエルクリスタル洞窟・反響の窪み'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: 'species-gem', label: '野生のジェミナ'},
      {id: 's4', type: 'narrate', text: '崩れ落ちた水晶片をグラニットが軽々と運び、ジェミナが尾先で光の角度を微調整している。洞窟の奥には、静かで几帳面な営みがあった。'},
      {id: 's5', type: 'say', speaker: 'ティティ', text: '「誰も見ていなくても、自分たちの住処をこんなに大事に整えてるんだね」'},
      {id: 's6', type: 'end'}
    ]
  }),
  ecoEv({
    id: 'eco_r2_03_magic_resonance',
    areaId: 2,
    order: 615,
    title: '結晶扉に響く魔力と力',
    summary: '魔法操作や怪力を持つ仲間が、洞窟の結晶壁と心地よい反響を生み出す。',
    preferredSkills: ['魔法操作', '怪力', '発光'],
    conditions: {anyOf: [{hasSkill: '魔法操作'}, {hasSkill: '怪力'}, {hasSkill: '発光'}]},
    steps: [
      {id: 's1', type: 'bg', asset: 'area-2', label: 'ジュエルクリスタル洞窟・かみ合う結晶扉'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$helper', label: '{{helper.name}}'},
      {id: 's4', type: 'narrate', text: '{{helper.name}}の{{helper.skill}}が結晶の壁へ触れると、奥の空間まで澄んだ鐘のような残響が連鎖して広がった。'},
      {id: 's5', type: 'say', speaker: 'ティティ', text: '「洞窟ぜんぶがひとつの大きな楽器みたいだね、{{helper.name}}！」'},
      {id: 's6', type: 'end'}
    ]
  }),
  ecoEv({
    id: 'eco_r2_04_lit_cavern',
    areaId: 2,
    order: 616,
    title: 'ガラス玉のように灯る洞窟',
    summary: '修復後のジュエルクリスタル洞窟で、光が柱から柱へ受け渡される美しさを見る。',
    conditions: {areaDone: 2},
    steps: [
      {id: 's1', type: 'bg', asset: 'area-2', label: 'ジュエルクリスタル洞窟・結晶柱'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$leader', label: '{{leader.name}}'},
      {id: 's4', type: 'fx', effect: 'sparkle'},
      {id: 's5', type: 'narrate', text: '一本の柱に灯った光が隣の水晶へ跳ね、さらに地底の天井まで青と金の星図を描き出す。{{leader.name}}はうっとりと光を見上げていた。'},
      {id: 's6', type: 'say', speaker: 'ティティ', text: '「溜め込むだけじゃ暗くなっちゃうけれど、受け渡し合えばこんなに明るくなるんだね」'},
      {id: 's7', type: 'end'}
    ]
  }),
  ecoEv({
    id: 'eco_r2_05_quiet_water_room',
    areaId: 2,
    order: 617,
    title: '静水の間と澄んだ湧き水',
    summary: '光が戻った洞窟の湧き水で、仲間と一緒に旅の疲れをほぐす。',
    conditions: {areaDone: 2, doneCountMin: 3},
    steps: [
      {id: 's1', type: 'bg', asset: 'area-2', label: 'ジュエルクリスタル洞窟・静水の間'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$leader', label: '{{leader.name}}'},
      {id: 's4', type: 'narrate', text: '青晶の光を映す静水の間で、湧き水の規則正しい水音に耳を澄ませる。{{leader.name}}も冷たい水面のきらめきに目を細めた。'},
      {id: 's5', type: 'say', speaker: 'ティティ', text: '「ひんやりしてるのに、なんだか温かく感じる不思議な場所だね」'},
      {id: 's6', type: 'end'}
    ]
  }),
  ecoEv({
    id: 'eco_r2_06_crystal_phenomenon',
    areaId: 2,
    order: 618,
    title: '青晶が一斉に歌う現象',
    summary: '洞窟で実際に発生した結晶共鳴の魔法現象を仲間と見届ける。',
    conditions: {simEnabled: true, simRegionState: {areaId: 2, activePhenomenon: true}},
    steps: [
      {id: 's1', type: 'bg', asset: 'area-2', label: 'ジュエルクリスタル洞窟・現象観測'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$leader', label: '{{leader.name}}'},
      {id: 's4', type: 'fx', effect: 'sparkle'},
      {id: 's5', type: 'narrate', text: 'すべての結晶柱が同時に澄んだ和音を奏で、光の粒子が天井から雪のように降り注いだ。{{leader.name}}が目を輝かせて光を受ける。'},
      {id: 's6', type: 'say', speaker: 'ティティ', text: '「結晶同士が呼び合ってる……！ 地底の世界もちゃんと生きているんだね」'},
      {id: 's7', type: 'end'}
    ]
  }),

  // ========================================================================
  // REGION 3: 人魚のソーダ湖 (6)
  // ========================================================================
  ecoEv({
    id: 'eco_r3_01_sunken_bubbles',
    areaId: 3,
    order: 619,
    title: '泡になって浮かぶ古い歌',
    summary: '修復前の人魚のソーダ湖で、水底から昇る真珠色の泡に耳を傾ける。',
    conditions: {areaNotDone: 3},
    steps: [
      {id: 's1', type: 'bg', asset: 'area-3', label: '人魚のソーダ湖・泡の浜辺'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$leader', label: '{{leader.name}}'},
      {id: 's4', type: 'narrate', text: '波打ち際で真珠色の泡がぱちんとはじけるたび、途切れ途切れの小さな旋律が風に混じった。{{leader.name}}が水面を見つめてそっと鳴く。'},
      {id: 's5', type: 'say', speaker: 'ティティ', text: '「沈んだおもちゃたちの歌が、まだ水の中で息をしてるんだね。きっと全部つないであげよう」'},
      {id: 's6', type: 'end'}
    ]
  }),
  ecoEv({
    id: 'eco_r3_02_wild_lake_friends',
    areaId: 3,
    order: 620,
    title: '人魚の回廊の泡遊び',
    summary: '野生のメルシェルとソーダリウムが水面の泡を輪にして遊ぶ様子を見守る。',
    steps: [
      {id: 's1', type: 'bg', asset: 'area-3', label: '人魚のソーダ湖・人魚の回廊'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: 'species-sod', label: '野生のソーダリウム'},
      {id: 's4', type: 'narrate', text: '澄んだ水面を滑るメルシェルの周りを、ソーダリウムが星形の泡を残しながら軽やかに旋回している。水辺には涼やかな笑い声のような響きが満ちていた。'},
      {id: 's5', type: 'say', speaker: 'ティティ', text: '「違う姿でも、同じ湖でこんなに楽しそうに共生してるんだね」'},
      {id: 's6', type: 'end'}
    ]
  }),
  ecoEv({
    id: 'eco_r3_03_swim_and_song',
    areaId: 3,
    order: 621,
    title: '水面に応える泳ぎと歌声',
    summary: '水泳や歌唱を持つ仲間が、湖の浅瀬と共鳴し合う瞬間を観察する。',
    preferredSkills: ['水泳', '歌唱'],
    conditions: {anyOf: [{hasSkill: '水泳'}, {hasSkill: '歌唱'}]},
    steps: [
      {id: 's1', type: 'bg', asset: 'area-3', label: '人魚のソーダ湖・ソーダ浅瀬'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$helper', label: '{{helper.name}}'},
      {id: 's4', type: 'narrate', text: '{{helper.name}}が{{helper.skill}}の響きを湖へ届けると、水底の貝殻たちが一斉に小さな泡の柱を立ち昇らせて応えた。'},
      {id: 's5', type: 'say', speaker: 'ティティ', text: '「すごい、湖じゅうが{{helper.name}}へ返事をしてくれたよ！」'},
      {id: 's6', type: 'end'}
    ]
  }),
  ecoEv({
    id: 'eco_r3_04_shell_chorus',
    areaId: 3,
    order: 622,
    title: '湖ぜんぶが歌う貝殻の舞台',
    summary: '修復後の人魚のソーダ湖で、取り戻された貝の合唱に包まれる。',
    conditions: {areaDone: 3},
    steps: [
      {id: 's1', type: 'bg', asset: 'area-3', label: '人魚のソーダ湖・貝殻の舞台'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$leader', label: '{{leader.name}}'},
      {id: 's4', type: 'fx', effect: 'sparkle'},
      {id: 's5', type: 'narrate', text: '貝殻の舞台から溢れ出た清らかな和音が湖面を渡り、岸辺の小さな貝まで一緒に歌い出す。{{leader.name}}も心地よさそうに体を揺らした。'},
      {id: 's6', type: 'say', speaker: 'ティティ', text: '「ひとつの声だけじゃなくて、たくさんの泡と貝が重なるから、こんなに優しい合唱になるんだね」'},
      {id: 's7', type: 'end'}
    ]
  }),
  ecoEv({
    id: 'eco_r3_05_floating_leaf_rest',
    areaId: 3,
    order: 623,
    title: '浮き葉の休憩所の波紋',
    summary: '穏やかな波に揺られながら、湖の透明な景色を仲間と楽しむ。',
    conditions: {areaDone: 3, doneCountMin: 4},
    steps: [
      {id: 's1', type: 'bg', asset: 'area-3', label: '人魚のソーダ湖・浮き葉の休憩所'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$leader', label: '{{leader.name}}'},
      {id: 's4', type: 'narrate', text: '浮き葉に腰掛けて水底を覗くと、色とりどりの小石と真珠の泡が陽光を跳ね返していた。{{leader.name}}は水面の波紋をそっと前足で揺らす。'},
      {id: 's5', type: 'say', speaker: 'ティティ', text: '「旅の合間にこんな静かな湖で休めるなんて、贅沢だね」'},
      {id: 's6', type: 'end'}
    ]
  }),
  ecoEv({
    id: 'eco_r3_06_bubble_phenomenon',
    areaId: 3,
    order: 624,
    title: '歌う泡が空へ昇る夜昼',
    summary: '人魚のソーダ湖で実際に発生した魔法現象を仲間と観測する。',
    conditions: {simEnabled: true, simRegionState: {areaId: 3, activePhenomenon: true}},
    steps: [
      {id: 's1', type: 'bg', asset: 'area-3', label: '人魚のソーダ湖・現象観測'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$leader', label: '{{leader.name}}'},
      {id: 's4', type: 'fx', effect: 'sparkle'},
      {id: 's5', type: 'narrate', text: '湖面から無数の光る泡が旋律を奏でながら空へ昇り、まるで水と空が溶け合ったようだ。{{leader.name}}が泡のひとつを優しく見送る。'},
      {id: 's6', type: 'say', speaker: 'ティティ', text: '「わあ、泡がひとつずつ違う音で歌ってる……！ 忘れたくない景色だね」'},
      {id: 's7', type: 'end'}
    ]
  }),

  // ========================================================================
  // REGION 4: 月うさぎの花園 (6)
  // ========================================================================
  ecoEv({
    id: 'eco_r4_01_sleeping_petals',
    areaId: 4,
    order: 625,
    title: '月を待つ花壇のしずけさ',
    summary: '修復前の月うさぎの花園で、夜を待つ蕾の微かな鼓動を感じ取る。',
    conditions: {areaNotDone: 4},
    steps: [
      {id: 's1', type: 'bg', asset: 'area-4', label: '月うさぎの花園・まどろみ花壇'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$leader', label: '{{leader.name}}'},
      {id: 's4', type: 'narrate', text: '閉じたまどろみ花壇の蕾に{{leader.name}}が静かに顔を近づけると、花弁の内側で銀色の夢の雫がほのかに揺れていた。'},
      {id: 's5', type: 'say', speaker: 'ティティ', text: '「忘れたんじゃなくて、月が出る時間まで静かに守って眠ってるんだね」'},
      {id: 's6', type: 'end'}
    ]
  }),
  ecoEv({
    id: 'eco_r4_02_wild_moon_dance',
    areaId: 4,
    order: 626,
    title: '月兎の円舞のひとこま',
    summary: '夜の銀の池のそばで、野生のルナリエとノワリルが静かに夢の欠片を見守る。',
    steps: [
      {id: 's1', type: 'bg', asset: 'area-4', label: '月うさぎの花園・月兎の円舞'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: 'species-lun', label: '野生のルナリエ'},
      {id: 's4', type: 'narrate', text: '銀の池のほとりで、野生のルナリエが三日月の耳を揺らし、少し離れた生垣の上からノワリルが金色の瞳で静かに見守っていた。'},
      {id: 's5', type: 'say', speaker: 'ティティ', text: '「誰も騒がないのに、すごく深い信頼で結ばれてる空気だね」'},
      {id: 's6', type: 'end'}
    ]
  }),
  ecoEv({
    id: 'eco_r4_03_dream_reading_path',
    areaId: 4,
    order: 627,
    title: '眠れる生垣がひらく道',
    summary: '夢占いの力を持つ仲間の導きで、月明かりの小径が穏やかに姿を変える。',
    preferredSkills: ['夢占い', '発光'],
    conditions: {anyOf: [{hasSkill: '夢占い'}, {hasSkill: '発光'}]},
    steps: [
      {id: 's1', type: 'bg', asset: 'area-4', label: '月うさぎの花園・眠れる生垣'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$helper', label: '{{helper.name}}'},
      {id: 's4', type: 'narrate', text: '{{helper.name}}の{{helper.skill}}が銀の露に触れると、迷路のようだった生垣の枝がふわりと左右へ分かれ、月桂樹の小径がまっすぐ現れた。'},
      {id: 's5', type: 'say', speaker: 'ティティ', text: '「無理にこじ開けるんじゃなくて、花園の夢に歩幅を合わせたから開いてくれたんだね、{{helper.name}}」'},
      {id: 's6', type: 'end'}
    ]
  }),
  ecoEv({
    id: 'eco_r4_04_moon_clock_bloom',
    areaId: 4,
    order: 628,
    title: '月時計が刻む記憶の開花',
    summary: '修復後の月うさぎの花園で、月時計と一斉に咲く月光花の調べを味わう。',
    conditions: {areaDone: 4},
    steps: [
      {id: 's1', type: 'bg', asset: 'area-4', label: '月うさぎの花園・月時計'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$leader', label: '{{leader.name}}'},
      {id: 's4', type: 'fx', effect: 'sparkle'},
      {id: 's5', type: 'narrate', text: '動き出した月時計が月の位置を指すと、花園じゅうの月光花が銀色の光をこぼしながら花開いた。{{leader.name}}も柔らかな香りに包まれて目を細める。'},
      {id: 's6', type: 'say', speaker: 'ティティ', text: '「記憶を宿す花がちゃんと夜ごとに咲いて、また朝には休める……本来のリズムが戻ったんだね」'},
      {id: 's7', type: 'end'}
    ]
  }),
  ecoEv({
    id: 'eco_r4_05_star_bench_twilight',
    areaId: 4,
    order: 629,
    title: '星見の長椅子で待つ夕闇',
    summary: '夕闇から月夜へ移り変わる一瞬を、花園の長椅子で仲間と静かに迎える。',
    conditions: {areaDone: 4, doneCountMin: 5},
    steps: [
      {id: 's1', type: 'bg', asset: 'area-4', label: '月うさぎの花園・星見の長椅子'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$leader', label: '{{leader.name}}'},
      {id: 's4', type: 'narrate', text: '空が紫から濃紺へ沈むにつれ、花壇から涼やかな光の粒がぽつりぽつりと昇り始める。{{leader.name}}はティティの隣で静かにその移ろいを見つめた。'},
      {id: 's5', type: 'say', speaker: 'ティティ', text: '「昼と夜のあいだの時間って、こんなに優しかったんだね」'},
      {id: 's6', type: 'end'}
    ]
  }),
  ecoEv({
    id: 'eco_r4_06_moon_phenomenon',
    areaId: 4,
    order: 630,
    title: '月光花と銀の霧の魔法現象',
    summary: '月うさぎの花園で実際に観測された魔法現象に息をのむ。',
    conditions: {simEnabled: true, simRegionState: {areaId: 4, activePhenomenon: true}},
    steps: [
      {id: 's1', type: 'bg', asset: 'area-4', label: '月うさぎの花園・現象観測'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$leader', label: '{{leader.name}}'},
      {id: 's4', type: 'fx', effect: 'sparkle'},
      {id: 's5', type: 'narrate', text: '銀色の花弁の光が夜空へ舞い上がり、池の水面と空のあいだに柔らかな光のカーテンが生まれた。{{leader.name}}がそっと光へ鼻先を近づける。'},
      {id: 's6', type: 'say', speaker: 'ティティ', text: '「花園の夢が夜空へ還っていくみたい……本当に美しい現象だね」'},
      {id: 's7', type: 'end'}
    ]
  }),

  // ========================================================================
  // REGION 5: 忘れられた夢の遊園地 (6)
  // ========================================================================
  ecoEv({
    id: 'eco_r5_01_faded_gate',
    areaId: 5,
    order: 631,
    title: '色褪せた正門の静かな記憶',
    summary: '修復前の遊園地で、名札のない人形たちが守り続けてきた灯りの跡を見る。',
    conditions: {areaNotDone: 5},
    steps: [
      {id: 's1', type: 'bg', asset: 'area-5', label: '忘れられた夢の遊園地・色褪せた正門'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$leader', label: '{{leader.name}}'},
      {id: 's4', type: 'narrate', text: '錆びた門扉の奥で、小さな豆電球がひとつだけ消えずに揺れている。{{leader.name}}は怖がることもなく、そっと前へ歩いて灯りを見上げた。'},
      {id: 's5', type: 'say', speaker: 'ティティ', text: '「ここは悲しいだけの場所じゃないんだね。誰かが忘れたくなかった優しさが、まだ残ってるよ」'},
      {id: 's6', type: 'end'}
    ]
  }),
  ecoEv({
    id: 'eco_r5_02_wild_keepers',
    areaId: 5,
    order: 632,
    title: '木馬の番小屋の守り手たち',
    summary: '野生のトキベルとレーヌメモリアが、前任者の記憶を大切に守り継ぐ姿を見る。',
    steps: [
      {id: 's1', type: 'bg', asset: 'area-5', label: '忘れられた夢の遊園地・木馬の番小屋'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: 'species-tock', label: '野生のトキベル'},
      {id: 's4', type: 'narrate', text: '止まった木馬の埃をトキベルが翼で払い、レーヌメモリアが浮遊する歯車で古いオルゴールの調子を保っていた。過去の記憶を丁寧に扱うその姿は、静かで誇り高い。'},
      {id: 's5', type: 'say', speaker: 'ティティ', text: '「ずっとここを守ってくれていたんだね。これからは閉じ込めるんじゃなくて、みんなで風を通していこう」'},
      {id: 's6', type: 'end'}
    ]
  }),
  ecoEv({
    id: 'eco_r5_03_gears_and_song',
    areaId: 5,
    order: 633,
    title: '止まった機構へ届く仲間たちの力',
    summary: '仲間たちの能力が遊園地の古い歯車へ小さな拍動を伝える。',
    preferredSkills: ['怪力', '魔法操作', '夢占い', '歌唱'],
    conditions: {anyOf: [{hasSkill: '怪力'}, {hasSkill: '魔法操作'}, {hasSkill: '夢占い'}, {hasSkill: '歌唱'}]},
    steps: [
      {id: 's1', type: 'bg', asset: 'area-5', label: '忘れられた夢の遊園地・記憶の時計塔'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$helper', label: '{{helper.name}}'},
      {id: 's4', type: 'narrate', text: '{{helper.name}}が{{helper.skill}}をそっと響かせると、固まっていた観覧車の羽根がわずかに軋み、星屑のような光が時計塔の鍵穴へ走った。'},
      {id: 's5', type: 'say', speaker: 'ティティ', text: '「ちゃんと反応してくれた！ どんなに止まっていた歯車でも、今のわたしたちの力でまた動かせるんだね」'},
      {id: 's6', type: 'end'}
    ]
  }),
  ecoEv({
    id: 'eco_r5_04_turning_carousel',
    areaId: 5,
    order: 634,
    title: 'どこへでも帰れる回転木馬',
    summary: '修復後の遊園地で、優しく回り続ける回転木馬と夢の循環を見届ける。',
    conditions: {areaDone: 5},
    steps: [
      {id: 's1', type: 'bg', asset: 'area-5', label: '忘れられた夢の遊園地・夢の大ぜんまい'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$leader', label: '{{leader.name}}'},
      {id: 's4', type: 'fx', effect: 'sparkle'},
      {id: 's5', type: 'narrate', text: '大ぜんまいがゆったりと回り、遊園地の灯りが五つの地域から届く夢の風と溶け合っている。{{leader.name}}が軽やかに跳ねて光の輪をくぐった。'},
      {id: 's6', type: 'say', speaker: 'ティティ', text: '「閉じ込められていた夢が、今はどの空へも旅立てて、またここへ帰ってこられる。おばあさまの願いが、ようやく本当の姿になったね」'},
      {id: 's7', type: 'end'}
    ]
  }),
  ecoEv({
    id: 'eco_r5_05_open_park_stroll',
    areaId: 5,
    order: 635,
    title: '思い出の屋台と新しい風',
    summary: '再生された遊園地を仲間と歩き、過去と現在が優しくつながる心地よさを感じる。',
    conditions: {areaDone: 5},
    steps: [
      {id: 's1', type: 'bg', asset: 'area-5', label: '忘れられた夢の遊園地・思い出の屋台'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$leader', label: '{{leader.name}}'},
      {id: 's4', type: 'narrate', text: 'かつて寂しげだった屋台の飾り旗が今は心地よい風にはためき、{{leader.name}}が楽しそうにリボンを見上げて鳴いた。'},
      {id: 's5', type: 'say', speaker: 'ティティ', text: '「思い出を守ることは、新しい日々を止めることじゃないんだね。これからも何度でも遊びに来よう」'},
      {id: 's6', type: 'end'}
    ]
  }),
  ecoEv({
    id: 'eco_r5_06_carousel_phenomenon',
    areaId: 5,
    order: 636,
    title: '幻の回転木馬が灯る瞬間',
    summary: '遊園地で実際に観測された魔法現象の光に、仲間とともに見惚れる。',
    conditions: {simEnabled: true, simRegionState: {areaId: 5, activePhenomenon: true}},
    steps: [
      {id: 's1', type: 'bg', asset: 'area-5', label: '忘れられた夢の遊園地・現象観測'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$leader', label: '{{leader.name}}'},
      {id: 's4', type: 'fx', effect: 'sparkle'},
      {id: 's5', type: 'narrate', text: '大ぜんまいの上空に七色の光輪が広がり、星屑のような音色が遊園地いっぱいに降り注いだ。{{leader.name}}も感動したように瞳をきらめかせる。'},
      {id: 's6', type: 'say', speaker: 'ティティ', text: '「世界そのものが祝福してくれているみたい……！ 忘れられない一日になったね」'},
      {id: 's7', type: 'end'}
    ]
  })
];
