/* ==========================================================================
   VER.3.2 — STAGE 23: INDIVIDUAL PET STORIES (36 TEMPLATES, PER-UID TRACKED)
   - Every template has `scope: 'pet'` and `repeatable: true`, tracked per-`uid`
     via `g.story.petStories[uid]` (`focusPetStoryNotDone` / `focusPetStoryStageEq`).
   - Same species with different `uid`s progress completely independently.
   - Evolution keeps the same `uid`, preserving individual story continuity.
   - Dream Fusion creates a brand-new `uid`, starting individual tracks fresh at 0.
   - Covers all 8 `sim` PERSONALITY_KEYS (curiosity, sociability, activity, caution,
     affection, focus, sensitivity, independence) with respectful, non-punitive framing,
     plus moods/favorites/experience and 4 multi-stage growth tracks (4 × 3 = 12).
   ========================================================================== */

const indEv = ({
  id, order, title, summary, albumSummary,
  bg = 'scene-lab', bgLabel = '星屑工房',
  trackKey = null, trackStage = null,
  conditions = {}, steps
}) => ({
  id,
  chapterId: 'life_individual',
  albumCategory: 'individual',
  scope: 'pet',
  repeatable: true,
  required: false,
  trackKey,
  trackStage,
  order,
  priority: 24,
  title,
  summary,
  albumSummary: albumSummary || summary,
  defaultBg: bg,
  locationLabel: bgLabel,
  triggers: ['life_individual', 'manual'],
  allowedScreens: ['lab', 'journal'],
  conditions: {
    focusPetOwned: true,
    focusPetStoryNotDone: id,
    ...(trackKey !== null && Number.isInteger(trackStage)
      ? {focusPetStoryStageEq: {track: trackKey, stage: trackStage}}
      : {}),
    ...conditions
  },
  steps
});

export const V32_INDIVIDUAL_EVENTS = [
  // ========================================================================
  // A. 8 PERSONALITY TRAITS × 2 = 16 INDIVIDUAL TEMPLATES
  // ========================================================================
  // 1. curiosity (好奇心)
  indEv({
    id: 'ind_curiosity_01_glass_lens',
    order: 301,
    title: '拡大鏡の向こう側',
    summary: '好奇心旺盛な{{focus.name}}が、ティティの拡大鏡を覗き込んで目を輝かせる。',
    conditions: {focusPetTrait: {trait: 'curiosity', minValue: 0.62}},
    steps: [
      {id: 's1', type: 'bg', asset: 'scene-lab', label: '星屑工房・研究机'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$focus', label: '{{focus.name}}'},
      {id: 's4', type: 'narrate', text: '机の拡大鏡の奥に星砂の粒が大きく映るのを見つけた{{focus.name}}は、顔をぐっと近づけて不思議そうに首をかしげた。'},
      {id: 's5', type: 'say', speaker: '{{focus.name}}', text: '「……きゅっ！？」'},
      {id: 's6', type: 'say', speaker: 'ティティ', text: '「ふふ、同じ{{focus.speciesName}}でも、こんなに拡大鏡へ食いつくのは{{focus.name}}ならではだね。ほら、こっちの結晶も見てみる？」'},
      {id: 's7', type: 'narrate', text: '{{focus.name}}は前足で小さく机を叩き、次の標本を待ちきれない様子で瞳を輝かせた。'},
      {id: 's8', type: 'end'}
    ]
  }),
  indEv({
    id: 'ind_curiosity_02_new_drawer',
    order: 302,
    title: '小さな引き出しの発見家',
    summary: '好奇心の強い{{focus.name}}が、まだ見ぬ小瓶の匂いや光をひとつずつ確かめる。',
    conditions: {focusPetTrait: {trait: 'curiosity', minValue: 0.68}, focusPetLevelMin: 2},
    steps: [
      {id: 's1', type: 'bg', asset: 'scene-lab', label: '星屑工房・標本棚'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$focus', label: '{{focus.name}}'},
      {id: 's4', type: 'narrate', text: '標本棚の新しい引き出しが開くと、真っ先に駆けつけたのは{{focus.name}}だった。小瓶を倒さないようそっと顔を寄せて順番に確かめていく。'},
      {id: 's5', type: 'say', speaker: 'ティティ', text: '「知らないものを怖がるより『なにこれ？』が先に出るんだね。その目が、工房に毎日新しい発見を連れてきてくれるよ」'},
      {id: 's6', type: 'end'}
    ]
  }),

  // 2. sociability (社交性)
  indEv({
    id: 'ind_sociability_01_morning_greet',
    order: 303,
    title: 'みんなへ配る朝の挨拶',
    summary: '社交的な{{focus.name}}が、工房の仲間やティティへ順番に挨拶して回る。',
    conditions: {focusPetTrait: {trait: 'sociability', minValue: 0.62}},
    steps: [
      {id: 's1', type: 'bg', asset: 'scene-lab', label: '星屑工房・中央絨毯'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$focus', label: '{{focus.name}}'},
      {id: 's4', type: 'narrate', text: '工房が動き出すと、{{focus.name}}は部屋の隅々を軽やかに回り、ティティの足元まで来てくるりとひと回りしてみせた。'},
      {id: 's5', type: 'say', speaker: '{{focus.name}}', text: '「るんっ♪」'},
      {id: 's6', type: 'say', speaker: 'ティティ', text: '「おはよう、{{focus.name}}！ 誰かと目が合うと嬉しそうにするの、見ているこっちまで温かくなるね」'},
      {id: 's7', type: 'end'}
    ]
  }),
  indEv({
    id: 'ind_sociability_02_welcome_circle',
    order: 304,
    title: '自然と輪ができる場所',
    summary: '人懐っこい{{focus.name}}のそばに、工房の穏やかなにぎわいが集まる。',
    conditions: {focusPetTrait: {trait: 'sociability', minValue: 0.68}, petCountMin: 2},
    steps: [
      {id: 's1', type: 'bg', asset: 'scene-lab', label: '星屑工房・クッション周り'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$focus', label: '{{focus.name}}'},
      {id: 's4', type: 'narrate', text: '{{focus.name}}が楽しそうに小さな音や光で合図すると、離れて休んでいた仲間たちも自然と顔を向けた。無理に引っ張るのではなく、隣に座る余白を空けて待っている。'},
      {id: 's5', type: 'say', speaker: 'ティティ', text: '「一緒に遊べる子も、遠くから見たい子も、{{focus.name}}は上手に受け入れてくれるんだね」'},
      {id: 's6', type: 'end'}
    ]
  }),

  // 3. activity (活発さ)
  indEv({
    id: 'ind_activity_01_bounce_rhythm',
    order: 305,
    title: '弾む足取りの合図',
    summary: '活発な{{focus.name}}が、出発前の荷造りを見て張り切って足踏みする。',
    conditions: {focusPetTrait: {trait: 'activity', minValue: 0.62}},
    steps: [
      {id: 's1', type: 'bg', asset: 'scene-lab', label: '星屑工房・扉の前'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$focus', label: '{{focus.name}}'},
      {id: 's4', type: 'narrate', text: 'ティティが探索鞄の留め金を鳴らしただけで、{{focus.name}}は軽快に跳ね上がり、扉の前でとんとんと楽しげに足踏みを始めた。'},
      {id: 's5', type: 'say', speaker: '{{focus.name}}', text: '「ぴょんっ！ くるるっ！」'},
      {id: 's6', type: 'say', speaker: 'ティティ', text: '「元気いっぱいだね、{{focus.name}}！ 外へ出るのも、ここで体を動かすのも大好きなんだね」'},
      {id: 's7', type: 'end'}
    ]
  }),
  indEv({
    id: 'ind_activity_02_workshop_lap',
    order: 306,
    title: '工房一周の小さな競争',
    summary: '活動的な{{focus.name}}が、自分なりのコースで工房を軽やかに駆け巡る。',
    conditions: {focusPetTrait: {trait: 'activity', minValue: 0.68}},
    steps: [
      {id: 's1', type: 'bg', asset: 'scene-lab', label: '星屑工房・絨毯の小道'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$focus', label: '{{focus.name}}'},
      {id: 's4', type: 'narrate', text: '棚をかわし、クッションを飛び越え、ガラス瓶には指一本触れずに旋回する{{focus.name}}。見事な身のこなしにティティは思わず拍手した。'},
      {id: 's5', type: 'say', speaker: 'ティティ', text: '「すごい身のこなし！ 元気だけど、ちゃんと壊れものを避ける器用さも身についてるんだね」'},
      {id: 's6', type: 'end'}
    ]
  }),

  // 4. caution (慎重さ — respected positively, never punished!)
  indEv({
    id: 'ind_caution_01_safe_distance',
    order: 307,
    title: 'ゆっくり確かめる歩幅',
    summary: '慎重な{{focus.name}}が、新しい道具を遠くからじっくり観察してから近づく。',
    conditions: {focusPetTrait: {trait: 'caution', minValue: 0.62}},
    steps: [
      {id: 's1', type: 'bg', asset: 'scene-lab', label: '星屑工房・研究机のそば'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$focus', label: '{{focus.name}}'},
      {id: 's4', type: 'narrate', text: '新しく並べた真鍮の計量器を見て、{{focus.name}}はすぐには近づかず、二歩ほど離れた位置からじっと動きや匂いを確かめていた。'},
      {id: 's5', type: 'say', speaker: 'ティティ', text: '「急がなくて大丈夫だよ、{{focus.name}}。ちゃんと安全だって確かめてから動くのは、すごく賢くて大切なことだからね」'},
      {id: 's6', type: 'narrate', text: 'ティティが手を引いて待つと、しばらくして{{focus.name}}は安心したように一歩近づき、小さく鼻先を寄せた。'},
      {id: 's7', type: 'end'}
    ]
  }),
  indEv({
    id: 'ind_caution_02_careful_eyes',
    order: 308,
    title: '小さな異変に気づく目',
    summary: '慎重な{{focus.name}}が、ぐらついた小瓶を誰より早く見つけて知らせてくれる。',
    conditions: {focusPetTrait: {trait: 'caution', minValue: 0.68}},
    steps: [
      {id: 's1', type: 'bg', asset: 'scene-lab', label: '星屑工房・薬瓶棚'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$focus', label: '{{focus.name}}'},
      {id: 's4', type: 'narrate', text: '棚の端で落ちかけていた小瓶の前で、{{focus.name}}がじっと立ち止まり、ティティの袖をそっと引いて視線をそちらへ向けた。'},
      {id: 's5', type: 'say', speaker: 'ティティ', text: '「わっ、危なかった……！ {{focus.name}}が慎重に周りを見てくれていたおかげで助かったよ。ありがとう！」'},
      {id: 's6', type: 'end'}
    ]
  }),

  // 5. affection (親愛・甘え)
  indEv({
    id: 'ind_affection_01_sleeve_nuzzle',
    order: 309,
    title: '袖口のあたたかい重み',
    summary: '甘えん坊な{{focus.name}}が、作業中のティティの肘のそばへそっと寄り添う。',
    conditions: {focusPetTrait: {trait: 'affection', minValue: 0.62}},
    steps: [
      {id: 's1', type: 'bg', asset: 'scene-lab', label: '星屑工房・研究机'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$focus', label: '{{focus.name}}'},
      {id: 's4', type: 'narrate', text: 'ペンを動かすティティのすぐ横で、{{focus.name}}が邪魔にならないよう小さく丸くなり、温かい体を袖口へそっと預けた。'},
      {id: 's5', type: 'say', speaker: '{{focus.name}}', text: '「ふぅ……♪」'},
      {id: 's6', type: 'say', speaker: 'ティティ', text: '「ふふ、すぐそばにいてくれるんだね。少しだけ手を止めて、頭をなでてもいい？」'},
      {id: 's7', type: 'end'}
    ]
  }),
  indEv({
    id: 'ind_affection_02_welcome_home_step',
    order: 310,
    title: '帰る場所のぬくもり',
    summary: '親愛の深い{{focus.name}}が、ティティの気配を感じると嬉しそうに迎えに来る。',
    conditions: {focusPetTrait: {trait: 'affection', minValue: 0.68}, focusPetBondMin: 3},
    steps: [
      {id: 's1', type: 'bg', asset: 'scene-lab', label: '星屑工房・入口'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$focus', label: '{{focus.name}}'},
      {id: 's4', type: 'narrate', text: 'ティティが工房へ戻ると、{{focus.name}}はいち早く駆け寄ってきて、安心したように足元をくるりと回った。'},
      {id: 's5', type: 'say', speaker: 'ティティ', text: '「ただいま、{{focus.name}}。待っててくれたんだね。わたしも戻ってくるとほっとするよ」'},
      {id: 's6', type: 'end'}
    ]
  }),

  // 6. focus (集中力)
  indEv({
    id: 'ind_focus_01_still_observer',
    order: 311,
    title: 'ひとつの光を見つめる時間',
    summary: '集中力の高い{{focus.name}}が、蒸留装置の雫が落ちる間隔を飽きずに見守る。',
    conditions: {focusPetTrait: {trait: 'focus', minValue: 0.62}},
    steps: [
      {id: 's1', type: 'bg', asset: 'scene-lab', label: '星屑工房・魔法蒸留装置'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$focus', label: '{{focus.name}}'},
      {id: 's4', type: 'narrate', text: 'ぽたり、ぽたり。蒸留管から落ちる光の雫を、{{focus.name}}はまばたきも忘れてじっと見守り続けていた。'},
      {id: 's5', type: 'say', speaker: 'ティティ', text: '「すごい集中力だね、{{focus.name}}。途中で声をかけたらもったいないくらい、真剣な目をしてるよ」'},
      {id: 's6', type: 'end'}
    ]
  }),
  indEv({
    id: 'ind_focus_02_neat_practice',
    order: 312,
    title: 'こつこつ磨く自分だけの技',
    summary: '粘り強い{{focus.name}}が、小さな動作を何度も納得いくまで繰り返す。',
    conditions: {focusPetTrait: {trait: 'focus', minValue: 0.68}, focusPetLevelMin: 2},
    steps: [
      {id: 's1', type: 'bg', asset: 'scene-lab', label: '星屑工房・絨毯の端'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$focus', label: '{{focus.name}}'},
      {id: 's4', type: 'narrate', text: '小さな木の実を鼻先や光でそっと転がし、狙った線の上でぴたりと止める遊びを、{{focus.name}}は何度も静かに繰り返していた。'},
      {id: 's5', type: 'say', speaker: 'ティティ', text: '「誰に頼まれたわけでもないのに、自分で納得するまで工夫してるんだね。その姿勢、わたしも見習いたいな」'},
      {id: 's6', type: 'end'}
    ]
  }),

  // 7. sensitivity (繊細さ)
  indEv({
    id: 'ind_sensitivity_01_weather_ear',
    order: 313,
    title: '空気の揺らぎを感じる耳',
    summary: '繊細な{{focus.name}}が、空の色が変わる気配をいち早く察して窓辺へ目を向ける。',
    conditions: {focusPetTrait: {trait: 'sensitivity', minValue: 0.62}},
    steps: [
      {id: 's1', type: 'bg', asset: 'scene-lab', label: '星屑工房・ステンドグラス前'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$focus', label: '{{focus.name}}'},
      {id: 's4', type: 'narrate', text: 'まだ誰も気づかないほどかすかに風向きが変わった瞬間、{{focus.name}}は窓の外を見つめ、柔らかな光をまとうように身じろぎした。'},
      {id: 's5', type: 'say', speaker: 'ティティ', text: '「光や風のちょっとした変化にすぐ気づくんだね。繊細な感覚があるからこそ、世界の細かい美しさが見えるのかも」'},
      {id: 's6', type: 'end'}
    ]
  }),
  indEv({
    id: 'ind_sensitivity_02_quiet_comfort',
    order: 314,
    title: '言葉のいらない気遣い',
    summary: '感受性豊かな{{focus.name}}が、少し疲れたティティのそばへ静かに座る。',
    conditions: {focusPetTrait: {trait: 'sensitivity', minValue: 0.68}},
    steps: [
      {id: 's1', type: 'bg', asset: 'scene-lab', label: '星屑工房・夕暮れの机'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$focus', label: '{{focus.name}}'},
      {id: 's4', type: 'narrate', text: 'ティティが小さくため息をついたとき、{{focus.name}}は騒ぐこともなく、そっと隣へ来て柔らかな音をひとつだけ響かせた。'},
      {id: 's5', type: 'say', speaker: 'ティティ', text: '「……気づいてくれたの？ ありがとう、{{focus.name}}。無理に元気を出さなくていいよって言ってくれてるみたい」'},
      {id: 's6', type: 'end'}
    ]
  }),

  // 8. independence (独立心 — celebrated positively, NEVER penalized!)
  indEv({
    id: 'ind_independence_01_own_corner',
    order: 315,
    title: '自分だけの静かな特等席',
    summary: '独立心の高い{{focus.name}}が、誰にも干渉されず自分の時間を楽しむ姿をティティが尊重する。',
    conditions: {focusPetTrait: {trait: 'independence', minValue: 0.62}},
    steps: [
      {id: 's1', type: 'bg', asset: 'scene-lab', label: '星屑工房・高い棚のそば'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$focus', label: '{{focus.name}}'},
      {id: 's4', type: 'narrate', text: 'にぎやかな輪から少し離れた窓辺で、{{focus.name}}は満ち足りた表情で外の雲を眺めている。寂しそうではなく、むしろ自分の世界を心地よく味わっているようだ。'},
      {id: 's5', type: 'say', speaker: 'ティティ', text: '「ひとりで過ごす時間が好きなのも、立派な個性だよね。大切にすることと、自由にいられることはちゃんと両立できるから」'},
      {id: 's6', type: 'narrate', text: 'ティティが邪魔をせず微笑んで離れようとすると、{{focus.name}}は尻尾を小さく一度だけ揺らして応えた。'},
      {id: 's7', type: 'end'}
    ]
  }),
  indEv({
    id: 'ind_independence_02_solo_choice',
    order: 316,
    title: '自分の足で戻る距離感',
    summary: '自立した{{focus.name}}が、気の向いたときに自分からティティのもとへ立ち寄る。',
    conditions: {focusPetTrait: {trait: 'independence', minValue: 0.68}},
    steps: [
      {id: 's1', type: 'bg', asset: 'scene-lab', label: '星屑工房・研究机'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$focus', label: '{{focus.name}}'},
      {id: 's4', type: 'narrate', text: 'いつもマイペースな{{focus.name}}が、ふらりと机の端まで歩いてきて、ティティの手元をしばらく眺めてから満足そうにまた自分の場所へ戻っていった。'},
      {id: 's5', type: 'say', speaker: 'ティティ', text: '「呼んだからじゃなくて、自分で来たいと思ったときに来てくれる。それがなんだか、一番嬉しい信頼のかたちだね」'},
      {id: 's6', type: 'end'}
    ]
  }),

  // ========================================================================
  // B. MOOD, FAVORITE OBJECT & EXPERIENCE STORIES (8 TEMPLATES — SIM ON/OFF SAFE)
  // ========================================================================
  indEv({
    id: 'ind_exp_01_favorite_spot',
    order: 317,
    title: 'いちばん落ち着く場所',
    summary: '{{focus.name}}が工房の中で見つけたお気に入りの定位置について記録する。',
    conditions: {focusPetLevelMin: 1},
    steps: [
      {id: 's1', type: 'bg', asset: 'scene-lab', label: '星屑工房・定位置'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$focus', label: '{{focus.name}}'},
      {id: 's4', type: 'narrate', text: '気づくと{{focus.name}}はいつも{{focus.favoriteObjName}}の近くにいる。同じ{{focus.speciesName}}でも、落ち着く場所は個体ごとにまるで違うらしい。'},
      {id: 's5', type: 'say', speaker: 'ティティ', text: '「そこが{{focus.name}}の特等席なんだね。片づけるときも、そのスペースはちゃんと空けておくよ」'},
      {id: 's6', type: 'end'}
    ]
  }),
  indEv({
    id: 'ind_exp_02_after_outing',
    order: 318,
    title: '旅の埃を払う時間',
    summary: '探索を経験した{{focus.name}}が、帰還後に工房でほっと息を抜く。',
    conditions: {doneCountMin: 1},
    steps: [
      {id: 's1', type: 'bg', asset: 'scene-lab', label: '星屑工房・帰還後の休息'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$focus', label: '{{focus.name}}'},
      {id: 's4', type: 'narrate', text: '外の世界の香りや光を持ち帰った{{focus.name}}は、毛並みや飾りを軽く震わせ、工房のクッションへ気持ちよさそうに沈み込んだ。'},
      {id: 's5', type: 'say', speaker: 'ティティ', text: '「お疲れさま、{{focus.name}}。外の世界を見てきたあとの工房って、なんだか少し違って見えるよね」'},
      {id: 's6', type: 'end'}
    ]
  }),
  indEv({
    id: 'ind_exp_03_evening_glow',
    order: 319,
    title: '茜色の窓辺と長い影',
    summary: '夕方の光の中で、{{focus.name}}が自分の影を面白そうに揺らして遊ぶ。',
    conditions: {phaseIs: 1},
    steps: [
      {id: 's1', type: 'bg', asset: 'scene-lab', label: '星屑工房・夕暮れの窓'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$focus', label: '{{focus.name}}'},
      {id: 's4', type: 'narrate', text: '夕陽が床へ長く伸びると、{{focus.name}}は大きく広がった自分の影に気づき、体を揺らして影が踊る様子をじっと眺めていた。'},
      {id: 's5', type: 'say', speaker: 'ティティ', text: '「ふふ、夕方の影ってずいぶん大きく見えるよね。{{focus.name}}の影、なんだか誇らしげだよ」'},
      {id: 's6', type: 'end'}
    ]
  }),
  indEv({
    id: 'ind_exp_04_night_lantern',
    order: 320,
    bg: 'scene-lab-night',
    title: '夜のランタンと小さなあくび',
    summary: '夜の静かな工房で、{{focus.name}}がランタンの灯りに目を細める。',
    conditions: {phaseIs: 2},
    steps: [
      {id: 's1', type: 'bg', asset: 'scene-lab-night', label: '星屑工房・夜のランタン'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi-gentle', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$focus', label: '{{focus.name}}'},
      {id: 's4', type: 'narrate', text: 'ランタンの琥珀色の光が揺れると、{{focus.name}}は小さなあくびをひとつ漏らし、安心したように瞳をとろんとさせた。'},
      {id: 's5', type: 'say', speaker: 'ティティ', text: '「眠たくなってきたかな？ おやすみ、{{focus.name}}。今夜もいい夢が見られますように」'},
      {id: 's6', type: 'end'}
    ]
  }),
  indEv({
    id: 'ind_exp_05_midday_sunbeam',
    order: 321,
    bg: 'event-workshop-gathering',
    title: '昼の光だまりを測る',
    summary: '昼下がりの光だまりの移動に合わせて、{{focus.name}}が少しずつ場所をずらす。',
    conditions: {phaseIs: 0},
    steps: [
      {id: 's1', type: 'bg', asset: 'event-workshop-gathering', label: '星屑工房・昼の絨毯'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi-gentle', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$focus', label: '{{focus.name}}'},
      {id: 's4', type: 'narrate', text: 'ステンドグラスから落ちる光だまりが数センチ動くたび、{{focus.name}}も丸くなったまま少しずつ移動して、常に一番あたたかい場所を保っていた。'},
      {id: 's5', type: 'say', speaker: 'ティティ', text: '「ふふ、日時計みたいだね、{{focus.name}}。心地よい場所を見つけるのが本当に上手だよ」'},
      {id: 's6', type: 'end'}
    ]
  }),
  indEv({
    id: 'ind_exp_06_happy_spark',
    order: 322,
    title: 'ご機嫌な午後の小さな合図',
    summary: '明るい気分の{{focus.name}}が見せる、その子特有の喜びの仕草を記録する。',
    conditions: {focusPetMood: {minValence: 0.15}},
    steps: [
      {id: 's1', type: 'bg', asset: 'scene-lab', label: '星屑工房・研究机のそば'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$focus', label: '{{focus.name}}'},
      {id: 's4', type: 'narrate', text: '今日の{{focus.name}}はひときわ足取りが軽く、小さな声と弾む仕草で工房の空気を明るくしている。'},
      {id: 's5', type: 'say', speaker: 'ティティ', text: '「すごくいい気分なんだね！ 言葉がなくても、{{focus.name}}が今楽しいってちゃんと伝わってくるよ」'},
      {id: 's6', type: 'end'}
    ]
  }),
  indEv({
    id: 'ind_exp_07_evolved_reflection',
    order: 323,
    title: '成長した姿と変わらぬしぐさ',
    summary: '進化を経た{{focus.name}}が、以前の姿のままの愛らしい癖を見せる。',
    conditions: {focusPetEvolved: true},
    steps: [
      {id: 's1', type: 'bg', asset: 'scene-lab', label: '星屑工房・姿見の前'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$focus', label: '{{focus.name}}'},
      {id: 's4', type: 'narrate', text: '{{focus.originalSpeciesName}}から{{focus.speciesName}}へと成長した{{focus.name}}。けれど嬉しいときに首を小さく傾ける仕草は、出会った最初の日と何ひとつ変わっていない。'},
      {id: 's5', type: 'say', speaker: 'ティティ', text: '「姿が変わっても、記憶も癖もちゃんと繋がってるんだね。これまでの日々ごと、今の{{focus.name}}が大好きだよ」'},
      {id: 's6', type: 'end'}
    ]
  }),
  indEv({
    id: 'ind_exp_08_fusion_own_page',
    order: 324,
    title: 'まっさらな一ページ目',
    summary: '夢融合で生まれた{{focus.name}}が、誰の模倣でもない自分の癖を初めて見せる。',
    conditions: {focusPetFused: true},
    steps: [
      {id: 's1', type: 'bg', asset: 'scene-lab', label: '星屑工房・新しい日記帳'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$focus', label: '{{focus.name}}'},
      {id: 's4', type: 'narrate', text: '工房での暮らしを重ねるうち、{{focus.name}}にも「眠る前にくるりと半周する」という独特の癖が生まれていた。それは他のどの仲間とも違う、この子だけのものだ。'},
      {id: 's5', type: 'say', speaker: 'ティティ', text: '「{{focus.name}}だけのページが、ちゃんと埋まり始めたね。これからもっと、あなた自身の物語を見せてね」'},
      {id: 's6', type: 'end'}
    ]
  }),

  // ========================================================================
  // C. 4 MULTI-STAGE PER-UID GROWTH TRACKS × 3 STAGES = 12 TEMPLATES
  //    Each track progresses 0 -> 1 -> 2 -> 3 independently per `uid`!
  // ========================================================================
  // Track 1: track_craft (工房のしぐさ)
  indEv({
    id: 'ind_track_craft_s1',
    order: 325,
    trackKey: 'track_craft',
    trackStage: 0,
    title: '工房の暮らし・第一歩',
    summary: '{{focus.name}}が星屑工房の音や匂いに少しずつ馴染み始める。',
    conditions: {focusPetLevelMin: 1},
    steps: [
      {id: 's1', type: 'bg', asset: 'scene-lab', label: '星屑工房・作業台'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$focus', label: '{{focus.name}}'},
      {id: 's4', type: 'narrate', text: 'まだ工房の棚や道具を不思議そうに見ていた{{focus.name}}が、今日はティティの作業の音に驚かず、近くでゆっくり呼吸を合わせていた。'},
      {id: 's5', type: 'say', speaker: 'ティティ', text: '「少しずつ、この部屋のリズムに慣れてきたみたいだね、{{focus.name}}。ここはあなたの家でもあるからね」'},
      {id: 's6', type: 'end'}
    ]
  }),
  indEv({
    id: 'ind_track_craft_s2',
    order: 326,
    trackKey: 'track_craft',
    trackStage: 1,
    title: '工房の暮らし・小さな手伝い',
    summary: '{{focus.name}}が道具の置き場所を覚え、作業の合間にそっと合図してくれる。',
    conditions: {focusPetLevelMin: 2},
    steps: [
      {id: 's1', type: 'bg', asset: 'scene-lab', label: '星屑工房・道具棚'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$focus', label: '{{focus.name}}'},
      {id: 's4', type: 'narrate', text: 'ティティが布や糸を探してきょろきょろすると、{{focus.name}}が棚の下段へ駆け寄り、そっと視線で場所を教えてくれた。'},
      {id: 's5', type: 'say', speaker: 'ティティ', text: '「わあ、いつの間に置き場所を覚えたの！ もう立派な星屑工房の住人だね、{{focus.name}}」'},
      {id: 's6', type: 'end'}
    ]
  }),
  indEv({
    id: 'ind_track_craft_s3',
    order: 327,
    trackKey: 'track_craft',
    trackStage: 2,
    title: '工房の暮らし・ここだけの居場所',
    summary: '{{focus.name}}にとって星屑工房が「守られる場所」から「自分で選ぶ居場所」へ変わる。',
    conditions: {focusPetLevelMin: 4},
    steps: [
      {id: 's1', type: 'bg', asset: 'scene-lab', label: '星屑工房・窓辺'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$focus', label: '{{focus.name}}'},
      {id: 's4', type: 'narrate', text: '扉が少し開いていても、外の風をひとしきり味わったあと、{{focus.name}}は自分の意思で工房の絨毯へ戻って腰を下ろした。'},
      {id: 's5', type: 'say', speaker: 'ティティ', text: '「閉じ込められているんじゃなくて、自分でここを選んでくれてるんだね。ありがとう、{{focus.name}}」'},
      {id: 's6', type: 'end'}
    ]
  }),

  // Track 2: track_wander (旅のまなざし)
  indEv({
    id: 'ind_track_wander_s1',
    order: 328,
    trackKey: 'track_wander',
    trackStage: 0,
    title: '外の世界への小さな窓',
    summary: '{{focus.name}}が窓の外の景色に目を留め、未知の地域への興味を見せる。',
    conditions: {focusPetLevelMin: 1},
    steps: [
      {id: 's1', type: 'bg', asset: 'scene-lab', label: '星屑工房・窓辺'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$focus', label: '{{focus.name}}'},
      {id: 's4', type: 'narrate', text: '遠くの森や雲海の気配が風に乗って届くと、{{focus.name}}は窓枠へ前足を乗せ、外の世界をじっと見つめた。'},
      {id: 's5', type: 'say', speaker: 'ティティ', text: '「外にはどんな匂いや音があるんだろうね。準備ができたら、一緒に見に行こうか、{{focus.name}}」'},
      {id: 's6', type: 'end'}
    ]
  }),
  indEv({
    id: 'ind_track_wander_s2',
    order: 329,
    trackKey: 'track_wander',
    trackStage: 1,
    title: '旅支度を覚えた瞳',
    summary: '{{focus.name}}が地図帳を広げるティティのそばで、得意な能力を発揮する構えを見せる。',
    conditions: {focusPetLevelMin: 3, doneCountMin: 1},
    steps: [
      {id: 's1', type: 'bg', asset: 'scene-lab', label: '星屑工房・地図机'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$focus', label: '{{focus.name}}'},
      {id: 's4', type: 'narrate', text: '地域地図を広げると、{{focus.name}}は自信に満ちた眼差しで地図の端をちょんと踏み、{{focus.skill}}の気配を小さくきらめかせた。'},
      {id: 's5', type: 'say', speaker: 'ティティ', text: '「頼もしい顔になったね！ 自分の{{focus.skill}}で何ができるか、ちゃんと分かってきたみたいだ」'},
      {id: 's6', type: 'end'}
    ]
  }),
  indEv({
    id: 'ind_track_wander_s3',
    order: 330,
    trackKey: 'track_wander',
    trackStage: 2,
    title: '世界と響き合う旅人',
    summary: '数多の景色を知った{{focus.name}}が、広々とした落ち着きをまとう。',
    conditions: {focusPetLevelMin: 5, doneCountMin: 2},
    steps: [
      {id: 's1', type: 'bg', asset: 'scene-lab', label: '星屑工房・星見の窓'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$focus', label: '{{focus.name}}'},
      {id: 's4', type: 'narrate', text: '窓の外を眺める{{focus.name}}の横顔には、最初の日のような迷いはない。知っている景色が増えた分だけ、その佇まいは穏やかで自由だ。'},
      {id: 's5', type: 'say', speaker: 'ティティ', text: '「いろんな地域を一緒に歩いてきたね。これからも{{focus.name}}の目で見た世界を、たくさん教えてほしいな」'},
      {id: 's6', type: 'end'}
    ]
  }),

  // Track 3: track_voice (伝えるリズム)
  indEv({
    id: 'ind_track_voice_s1',
    order: 331,
    trackKey: 'track_voice',
    trackStage: 0,
    title: '最初のサイン探し',
    summary: 'ティティが{{focus.name}}の鳴き声や仕草の違いを少しずつ覚え始める。',
    conditions: {focusPetBondMin: 2},
    steps: [
      {id: 's1', type: 'bg', asset: 'scene-lab', label: '星屑工房・研究ノート'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$focus', label: '{{focus.name}}'},
      {id: 's4', type: 'narrate', text: 'お腹がすいたときと遊びたいときで、{{focus.name}}の鳴き声の高さと尻尾の揺れ方がわずかに違うことにティティは気づいた。'},
      {id: 's5', type: 'say', speaker: 'ティティ', text: '「全部をすぐには分からなくても、毎日見ていれば少しずつ伝わるんだね。わたし、ちゃんと覚えるからね」'},
      {id: 's6', type: 'end'}
    ]
  }),
  indEv({
    id: 'ind_track_voice_s2',
    order: 332,
    trackKey: 'track_voice',
    trackStage: 1,
    title: 'ふたりの小さな合図',
    summary: '{{focus.name}}がティティに伝わりやすい仕草を自分から工夫して見せる。',
    conditions: {focusPetBondMin: 5},
    steps: [
      {id: 's1', type: 'bg', asset: 'scene-lab', label: '星屑工房・研究机'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$focus', label: '{{focus.name}}'},
      {id: 's4', type: 'narrate', text: '窓を開けてほしいとき、{{focus.name}}は窓とティティを交互に見てから軽く一度だけ鳴くようになった。伝わるまで落ち着いて待ってくれる。'},
      {id: 's5', type: 'say', speaker: 'ティティ', text: '「わあ、わたしに分かりやすいように教えてくれたの？ ありがとう、{{focus.name}}！」'},
      {id: 's6', type: 'end'}
    ]
  }),
  indEv({
    id: 'ind_track_voice_s3',
    order: 333,
    trackKey: 'track_voice',
    trackStage: 2,
    title: '言葉を越えた息づかい',
    summary: '長い時間を過ごしたティティと{{focus.name}}のあいだに、自然な呼吸の一致が生まれる。',
    conditions: {focusPetBondMin: 9},
    steps: [
      {id: 's1', type: 'bg', asset: 'scene-lab', label: '星屑工房・夕暮れ'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$focus', label: '{{focus.name}}'},
      {id: 's4', type: 'narrate', text: 'お茶を淹れる音だけで、{{focus.name}}がいつもの席へやって来て目を細める。特別な魔法がなくても、積み重ねた日々がふたりの言葉になっていた。'},
      {id: 's5', type: 'say', speaker: 'ティティ', text: '「心を読む魔法なんてなくても、一緒に過ごしてきた時間があれば、こんなに分かり合えるんだね」'},
      {id: 's6', type: 'end'}
    ]
  }),

  // Track 4: track_dream (自分だけの夢)
  indEv({
    id: 'ind_track_dream_s1',
    order: 334,
    trackKey: 'track_dream',
    trackStage: 0,
    title: 'おもちゃだった日の名残',
    summary: '{{focus.name}}が古い玩具棚を見つめ、今の自分の手足をそっと確かめる。',
    conditions: {focusPetLevelMin: 1},
    steps: [
      {id: 's1', type: 'bg', asset: 'scene-lab', label: '星屑工房・玩具棚'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$focus', label: '{{focus.name}}'},
      {id: 's4', type: 'narrate', text: '眠っている玩具たちを静かに眺めたあと、{{focus.name}}は自分の小さな前足をふわりと動かし、生きている温もりを確かめるように鳴いた。'},
      {id: 's5', type: 'say', speaker: 'ティティ', text: '「昔だれかが注いでくれた夢がきっかけでも、今ここで息をしているのは{{focus.name}}自身だよ」'},
      {id: 's6', type: 'end'}
    ]
  }),
  indEv({
    id: 'ind_track_dream_s2',
    order: 335,
    trackKey: 'track_dream',
    trackStage: 1,
    title: '新しく芽生えた好きの輪郭',
    summary: '{{focus.name}}が工房での体験を通じて、自分だけの「好き」を広げていく。',
    conditions: {focusPetLevelMin: 3, focusPetBondMin: 4},
    steps: [
      {id: 's1', type: 'bg', asset: 'scene-lab', label: '星屑工房・午後の光'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$focus', label: '{{focus.name}}'},
      {id: 's4', type: 'narrate', text: '好きな音、好きな光の角度、好きな遊び相手。{{focus.name}}の毎日は、誰かに決められた役割ではなく、自分で選んだ小さな喜びで彩られている。'},
      {id: 's5', type: 'say', speaker: 'ティティ', text: '「『こういう種だからこうする』だけじゃなくて、{{focus.name}}だけの毎日がどんどん広がってるね」'},
      {id: 's6', type: 'end'}
    ]
  }),
  indEv({
    id: 'ind_track_dream_s3',
    order: 336,
    bg: 'scene-lab-night',
    trackKey: 'track_dream',
    trackStage: 2,
    title: '明日へつづく夢の持ち主',
    summary: '{{focus.name}}が、誰かの過去の夢ではなく自分自身の未来を歩んでいることをティティが実感する。',
    conditions: {focusPetLevelMin: 5, focusPetBondMin: 8},
    steps: [
      {id: 's1', type: 'bg', asset: 'scene-lab-night', label: '星屑工房・星降る天窓'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi-gentle', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$focus', label: '{{focus.name}}'},
      {id: 's4', type: 'fx', effect: 'sparkle'},
      {id: 's5', type: 'narrate', text: '天窓の下で静かに光を浴びる{{focus.name}}は、穏やかで揺るぎない眼差しを明日へ向けていた。'},
      {id: 's6', type: 'say', speaker: 'ティティ', text: '「大切に見守ることと、自由に生きてもらうこと。{{focus.name}}と過ごしてきた毎日が、その答えを教えてくれたよ」'},
      {id: 's7', type: 'end'}
    ]
  })
];
