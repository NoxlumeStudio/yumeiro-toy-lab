/* ==========================================================================
   VER.3.2 — STAGE 25: STARDUST WORKSHOP DAILY EVENTS (48 EVENTS)
   - 16 Full Optional Daily Episodes (`dailyKind: 'episode'`)
   - 32 Ambient Short Observation Vignettes (`dailyKind: 'ambient'`)
   - Covers all 10 `sim` LAB_OBJECT_DEFS:
     belljar, workbench, cushion, toyshelf, musicbox,
     window_light, magic_apparatus, crystal_dish, lantern, titi_spot
   - Covers all 3 phases (0: 昼, 1: 夕方, 2: 夜) + rest/play/research/greeting/observation.
   - Anti-spam cooldowns enforced via `cooldownCategory` & `story-save.mjs`.
   - Zero login chores, zero penalties, never interrupts required main story.
   ========================================================================== */

const dailyEp = ({
  id, order, labObject, phase = null, subCat = 'daily_episode',
  title, summary, steps
}) => ({
  id,
  chapterId: 'life_daily',
  albumCategory: 'daily',
  scope: 'daily',
  dailyKind: 'episode',
  cooldownCategory: subCat,
  labObject,
  repeatable: true,
  required: false,
  order,
  priority: 18,
  title,
  summary,
  albumSummary: summary,
  defaultBg: phase === 2 ? 'scene-lab-night' : 'scene-lab',
  locationLabel: '星屑工房・日常',
  triggers: ['life_daily', 'manual'],
  allowedScreens: ['lab', 'journal'],
  conditions: {
    focusPetOwned: true,
    labObjectPresent: labObject,
    ...(phase !== null ? {phaseIs: phase} : {})
  },
  steps
});

const dailyAmb = ({
  id, order, labObject, phase = null, subCat = 'daily_ambient',
  title, line, titiLine
}) => {
  const ambBg = phase === 2 ? 'scene-lab-night' : 'scene-lab';
  const ambPortrait = phase === 2 ? 'titi-gentle' : 'titi';
  return {
    id,
    chapterId: 'life_daily',
    albumCategory: 'daily',
    scope: 'daily',
    dailyKind: 'ambient',
    cooldownCategory: subCat,
    labObject,
    repeatable: true,
    required: false,
    order,
    priority: 15,
    title,
    summary: line,
    albumSummary: line,
    ambientLine: line,
    defaultBg: ambBg,
    locationLabel: '星屑工房・ひとこま',
    triggers: ['life_daily_ambient', 'manual'],
    allowedScreens: ['lab', 'journal'],
    conditions: {
      focusPetOwned: true,
      labObjectPresent: labObject,
      ...(phase !== null ? {phaseIs: phase} : {})
    },
    steps: [
      {id: 's1', type: 'bg', asset: ambBg, label: phase === 2 ? '星屑工房・夜のひとこま' : '星屑工房・小さな日常'},
      {id: 's2', type: 'portrait', slot: 'left', asset: ambPortrait, name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$focus', label: '{{focus.name}}'},
      {id: 's4', type: 'observe', title, text: line},
      {id: 's5', type: 'say', speaker: 'ティティ', text: titiLine},
      {id: 's6', type: 'end'}
    ]
  };
};

export const V32_DAILY_EVENTS = [
  // ========================================================================
  // PART A: 16 FULL OPTIONAL WORKSHOP DAILY EPISODES (ALL 10 LAB OBJECTS)
  // ========================================================================
  dailyEp({
    id: 'daily_ep_01_belljar_dust',
    order: 501,
    labObject: 'belljar',
    phase: 0,
    title: 'ガラスドームの小さな星霧',
    summary: '昼の光を受けたガラスドームの前で、{{focus.name}}が揺れる星霧を見つめる。',
    steps: [
      {id: 's1', type: 'bg', asset: 'scene-lab', label: '星屑工房・ガラスドーム'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi-gentle', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$focus', label: '{{focus.name}}'},
      {id: 's4', type: 'narrate', text: '昼の陽射しがガラスドームへ差し込み、内側の星砂が雪のようにふわりと舞い上がった。{{focus.name}}はガラスへ鼻先を近づけ、小さな軌跡を目で追っている。'},
      {id: 's5', type: 'say', speaker: 'ティティ', text: '「綺麗だね、{{focus.name}}。ドームの中は小さくても、光が入ると宇宙みたいに見えるよ」'},
      {id: 's6', type: 'end'}
    ]
  }),
  dailyEp({
    id: 'daily_ep_02_workbench_ink',
    order: 502,
    labObject: 'workbench',
    phase: 0,
    title: '研究机の羽ペン遊び',
    summary: '羽ペンの揺れに気を取られた{{focus.name}}が、ティティの執筆を見守る。',
    steps: [
      {id: 's1', type: 'bg', asset: 'scene-lab', label: '星屑工房・研究机'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$focus', label: '{{focus.name}}'},
      {id: 's4', type: 'narrate', text: 'ノートへ記録を書くたび、羽ペンの先端がふわふわりと揺れる。{{focus.name}}はインク瓶を倒さないよう慎重に、揺れる羽根の先だけを目で追っていた。'},
      {id: 's5', type: 'say', speaker: 'ティティ', text: '「ふふ、気になるよね。書き終わったら、インクのついてない羽根でちょっとだけ遊ぼうか」'},
      {id: 's6', type: 'end'}
    ]
  }),
  dailyEp({
    id: 'daily_ep_03_cushion_afternoon',
    order: 503,
    labObject: 'cushion',
    phase: 0,
    title: 'ベルベットクッションのお昼寝',
    summary: '柔らかなクッションの上で、{{focus.name}}が気持ちよさそうに丸くなる。',
    steps: [
      {id: 's1', type: 'bg', asset: 'event-workshop-gathering', label: '星屑工房・ベルベットクッション'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi-gentle', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$focus', label: '{{focus.name}}'},
      {id: 's4', type: 'narrate', text: 'ベルベットクッションの中央を前足でとんとん整えてから、{{focus.name}}はころんと丸くなった。午後の穏やかな静けさが部屋に満ちる。'},
      {id: 's5', type: 'say', speaker: 'ティティ', text: '「おやすみ、{{focus.name}}。急ぐ用事なんてないから、好きなだけお昼寝していいよ」'},
      {id: 's6', type: 'end'}
    ]
  }),
  dailyEp({
    id: 'daily_ep_04_toyshelf_memory',
    order: 504,
    labObject: 'toyshelf',
    title: '玩具棚の静かなあいさつ',
    summary: '{{focus.name}}が玩具棚に並ぶ眠れるおもちゃたちを優しく見上げる。',
    steps: [
      {id: 's1', type: 'bg', asset: 'scene-lab', label: '星屑工房・玩具棚'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi-gentle', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$focus', label: '{{focus.name}}'},
      {id: 's4', type: 'narrate', text: '古いぬいぐるみや時計が並ぶ玩具棚の前で、{{focus.name}}は立ち止まり、小さな声で優しく呼びかけるように鳴いた。'},
      {id: 's5', type: 'say', speaker: 'ティティ', text: '「まだ眠っているおもちゃたちへ挨拶してくれたの？ いつかまた新しい仲間が目覚めるといいね」'},
      {id: 's6', type: 'end'}
    ]
  }),
  dailyEp({
    id: 'daily_ep_05_musicbox_evening',
    order: 505,
    labObject: 'musicbox',
    phase: 1,
    title: '夕暮れのオルゴール小箱',
    summary: '夕方の光の中で、オルゴール小箱の旋律に{{focus.name}}が耳を傾ける。',
    steps: [
      {id: 's1', type: 'bg', asset: 'event-workshop-gathering', label: '星屑工房・オルゴール小箱'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi-gentle', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$focus', label: '{{focus.name}}'},
      {id: 's4', type: 'narrate', text: '茜色の光が差し込むころ、オルゴール小箱の蓋が開くと、{{focus.name}}はすぐそばに座って澄んだ高音に合わせ小さく体を揺らした。'},
      {id: 's5', type: 'say', speaker: 'ティティ', text: '「夕方のオルゴールって、昼間より少し懐かしく聞こえるね。{{focus.name}}もこの曲が好き？」'},
      {id: 's6', type: 'end'}
    ]
  }),
  dailyEp({
    id: 'daily_ep_06_window_prism',
    order: 506,
    labObject: 'window_light',
    phase: 0,
    title: 'ステンドグラスの七色模様',
    summary: '床に落ちたステンドグラスの色光を、{{focus.name}}が不思議そうに踏んで遊ぶ。',
    steps: [
      {id: 's1', type: 'bg', asset: 'scene-lab', label: '星屑工房・ステンドグラス前'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$focus', label: '{{focus.name}}'},
      {id: 's4', type: 'narrate', text: '紫や金色のステンドグラス模様が床へ落ちると、{{focus.name}}は色の枠から出ないようにちょんちょんと跳ねて遊んでいる。'},
      {id: 's5', type: 'say', speaker: 'ティティ', text: '「光の石けりみたいだね！ {{focus.name}}の体に色光が映って、すごくきれいだよ」'},
      {id: 's6', type: 'end'}
    ]
  }),
  dailyEp({
    id: 'daily_ep_07_apparatus_hum',
    order: 507,
    labObject: 'magic_apparatus',
    title: '魔法蒸留装置のやさしい唸り',
    summary: '蒸留装置のガラス管を巡る光の粒を、{{focus.name}}が興味深そうに観察する。',
    steps: [
      {id: 's1', type: 'bg', asset: 'scene-lab', label: '星屑工房・魔法蒸留装置'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$focus', label: '{{focus.name}}'},
      {id: 's4', type: 'narrate', text: '螺旋のガラス管を淡い魔力の雫が上り下りするたび、{{focus.name}}の視線も上下に揺れる。やがて装置の温かいリズムに満足したように小さく鳴いた。'},
      {id: 's5', type: 'say', speaker: 'ティティ', text: '「今日の蒸留装置はすごく順調みたい。{{focus.name}}が点検してくれたおかげかな」'},
      {id: 's6', type: 'end'}
    ]
  }),
  dailyEp({
    id: 'daily_ep_08_crystal_dish_sort',
    order: 508,
    labObject: 'crystal_dish',
    title: '宝石皿のきらめき探し',
    summary: '宝石皿の中から、{{focus.name}}が一番光る一粒をそっと見つけ出す。',
    steps: [
      {id: 's1', type: 'bg', asset: 'scene-lab', label: '星屑工房・宝石皿'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$focus', label: '{{focus.name}}'},
      {id: 's4', type: 'narrate', text: '色とりどりの水晶片が盛られた宝石皿の前で、{{focus.name}}は淡く輝く一粒に鼻先を寄せ、角度を変えて反射光を楽しんでいる。'},
      {id: 's5', type: 'say', speaker: 'ティティ', text: '「いいのを見つけたね！ 角度を変えると違う色に見えるって、よく気づいたなあ」'},
      {id: 's6', type: 'end'}
    ]
  }),
  dailyEp({
    id: 'daily_ep_09_lantern_night',
    order: 509,
    labObject: 'lantern',
    phase: 2,
    title: 'ランタンの灯りと夜更けの静けさ',
    summary: '夜のランタンのそばで、{{focus.name}}とティティが静かに一日を締めくくる。',
    steps: [
      {id: 's1', type: 'bg', asset: 'scene-lab-night', label: '星屑工房・夜のランタン'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi-gentle', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$focus', label: '{{focus.name}}'},
      {id: 's4', type: 'narrate', text: 'ランタンの柔らかな琥珀色の光が床を丸く照らす。{{focus.name}}はその光の縁にちょこんと座り、夜の静けさに耳を澄ませていた。'},
      {id: 's5', type: 'say', speaker: 'ティティ', text: '「今日もおつかれさま、{{focus.name}}。ランタンが灯ると、工房が小さな舟みたいに落ち着くね」'},
      {id: 's6', type: 'end'}
    ]
  }),
  dailyEp({
    id: 'daily_ep_10_titi_spot_greet',
    order: 510,
    labObject: 'titi_spot',
    title: 'ティティのそばの小さなご挨拶',
    summary: '{{focus.name}}がふらりとティティの足元へ来て、今日のご機嫌を教えてくれる。',
    steps: [
      {id: 's1', type: 'bg', asset: 'scene-lab', label: '星屑工房・ティティのそば'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi-gentle', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$focus', label: '{{focus.name}}'},
      {id: 's4', type: 'narrate', text: '道具を片づけていたティティのすぐそばへ、{{focus.name}}がとことこやって来て、小さく鳴いて顔を上げた。'},
      {id: 's5', type: 'say', speaker: 'ティティ', text: '「なあに、{{focus.name}}？ ただ顔を見せに来てくれたのかな。嬉しいよ、ありがとう」'},
      {id: 's6', type: 'end'}
    ]
  }),
  dailyEp({
    id: 'daily_ep_11_evening_tea',
    order: 511,
    labObject: 'workbench',
    phase: 1,
    title: '夕暮れの整理とおやつ',
    summary: '夕方の片づけのあと、ティティと{{focus.name}}がささやかなおやつ時間を楽しむ。',
    steps: [
      {id: 's1', type: 'bg', asset: 'event-workshop-gathering', label: '星屑工房・夕暮れの机'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi-gentle', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$focus', label: '{{focus.name}}'},
      {id: 's4', type: 'narrate', text: '夕陽が机をオレンジ色に染める頃、小さな小皿に砂糖菓子のかけらを置くと、{{focus.name}}は嬉しそうに目を輝かせた。'},
      {id: 's5', type: 'say', speaker: 'ティティ', text: '「夕方の一息って大切だよね。今日もよく頑張ったね、{{focus.name}}」'},
      {id: 's6', type: 'end'}
    ]
  }),
  dailyEp({
    id: 'daily_ep_12_night_stargaze',
    order: 512,
    labObject: 'window_light',
    phase: 2,
    title: '夜のステンドグラスと月影',
    summary: '月光を受けたステンドグラスの下で、{{focus.name}}が淡い青い光を浴びる。',
    steps: [
      {id: 's1', type: 'bg', asset: 'scene-lab-night', label: '星屑工房・月光の床'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi-gentle', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$focus', label: '{{focus.name}}'},
      {id: 's4', type: 'narrate', text: '昼間とはまるで違う深い藍色の模様が床へ広がり、{{focus.name}}はその真ん中で静かに夜空を見上げていた。'},
      {id: 's5', type: 'say', speaker: 'ティティ', text: '「昼と夜でこんなに見え方が変わるんだね。夜の工房も、{{focus.name}}がいると寂しくないよ」'},
      {id: 's6', type: 'end'}
    ]
  }),
  dailyEp({
    id: 'daily_ep_13_evening_cushion',
    order: 513,
    labObject: 'cushion',
    phase: 1,
    title: '夕焼け色のうたた寝',
    summary: '夕方の柔らかな光に包まれ、{{focus.name}}がクッションで目を細める。',
    steps: [
      {id: 's1', type: 'bg', asset: 'event-workshop-gathering', label: '星屑工房・夕暮れのクッション'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi-gentle', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$focus', label: '{{focus.name}}'},
      {id: 's4', type: 'narrate', text: '夕陽のぬくもりが残るクッションへ顎を乗せ、{{focus.name}}はとろりとした瞳でティティの後ろ姿を眺めている。'},
      {id: 's5', type: 'say', speaker: 'ティティ', text: '「もうすぐ夜だね。今日はここでゆっくり休もうか」'},
      {id: 's6', type: 'end'}
    ]
  }),
  dailyEp({
    id: 'daily_ep_14_night_musicbox',
    order: 514,
    labObject: 'musicbox',
    phase: 2,
    title: '星降る夜のオルゴール',
    summary: '夜更けに響くオルゴール小箱の音色が、{{focus.name}}の夢をやさしく誘う。',
    steps: [
      {id: 's1', type: 'bg', asset: 'scene-lab-night', label: '星屑工房・夜のオルゴール'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi-gentle', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$focus', label: '{{focus.name}}'},
      {id: 's4', type: 'narrate', text: 'ゆっくりと回るオルゴールの歯車に合わせ、{{focus.name}}の呼吸も穏やかになっていく。夜気の中に柔らかな音粒が溶けた。'},
      {id: 's5', type: 'say', speaker: 'ティティ', text: '「いい音だね……この曲が止まるころには、きっとぐっすり眠れるよ」'},
      {id: 's6', type: 'end'}
    ]
  }),
  dailyEp({
    id: 'daily_ep_15_day_apparatus_bubble',
    order: 515,
    labObject: 'magic_apparatus',
    phase: 0,
    title: '昼の蒸留泡と小さな驚き',
    summary: '蒸留装置のフラスコからぽこんと弾けた泡に、{{focus.name}}が愛らしく驚く。',
    steps: [
      {id: 's1', type: 'bg', asset: 'scene-lab', label: '星屑工房・蒸留装置'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi-surprised', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$focus', label: '{{focus.name}}'},
      {id: 's4', type: 'narrate', text: 'ぽこん、とフラスコの中で大きな光の泡が弾けると、{{focus.name}}は小さく跳ねてから「もう一度」と言うように装置をじっと見つめた。'},
      {id: 's5', type: 'say', speaker: 'ティティ', text: '「びっくりした？ でも怖がらずにまた見てるの、さすがだね！」'},
      {id: 's6', type: 'end'}
    ]
  }),
  dailyEp({
    id: 'daily_ep_16_morning_clean',
    order: 516,
    labObject: 'titi_spot',
    phase: 0,
    title: '朝の換気とすずしい風',
    summary: '工房の窓を開けると、{{focus.name}}が新しい朝の風を胸いっぱいに吸い込む。',
    steps: [
      {id: 's1', type: 'bg', asset: 'scene-lab', label: '星屑工房・開けた窓'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$focus', label: '{{focus.name}}'},
      {id: 's4', type: 'narrate', text: '朝の光とともに涼やかな風が入ってくると、{{focus.name}}は毛並みを揺らしながら気持ちよさそうに鼻先を空へ向けた。'},
      {id: 's5', type: 'say', speaker: 'ティティ', text: '「気持ちいい風だね、{{focus.name}}！ 今日はどんな一日になるかな」'},
      {id: 's6', type: 'end'}
    ]
  }),

  // ========================================================================
  // PART B: 32 AMBIENT SHORT OBSERVATION VIGNETTES (NON-INTRUSIVE MOMENTS)
  // ========================================================================
  dailyAmb({id: 'daily_amb_01', order: 517, labObject: 'belljar', phase: 0, title: 'ドーム越しの光遊び', line: '{{focus.name}}がガラスドームに映る自分の姿を不思議そうに覗き込んでいる。', titiLine: '「ふふ、ガラスの向こうにもう一人いるみたいだね」'}),
  dailyAmb({id: 'daily_amb_02', order: 518, labObject: 'belljar', phase: 1, title: '夕焼けドームのきらめき', line: '夕陽を反射したガラスドームのそばで、{{focus.name}}が金色の粒を見つめている。', titiLine: '「夕暮れのドームは琥珀みたいで落ち着くね」'}),
  dailyAmb({id: 'daily_amb_03', order: 519, labObject: 'belljar', phase: 2, title: '夜の星砂びん', line: '暗い工房の中で、ガラスドームの淡い星明かりへ{{focus.name}}が顔を寄せている。', titiLine: '「小さなプラネタリウムみたいだね、{{focus.name}}」'}),
  dailyAmb({id: 'daily_amb_04', order: 520, labObject: 'workbench', phase: 0, title: '地図の端のおさえ役', line: '広げた地図が丸まらないよう、{{focus.name}}がちょこんと角へ座ってくれた。', titiLine: '「ありがとう！ とっても可愛い文鎮だね」'}),
  dailyAmb({id: 'daily_amb_05', order: 521, labObject: 'workbench', phase: 1, title: 'インク瓶の匂いチェック', line: '{{focus.name}}が蓋の閉まったインク瓶をくんくん確かめて、満足そうに頷いた。', titiLine: '「ちゃんと閉まってるか点検してくれたの？ えらいね」'}),
  dailyAmb({id: 'daily_amb_06', order: 522, labObject: 'workbench', phase: 2, title: '夜更けのノート番', line: '研究ノートの上を照らすランプの隅で、{{focus.name}}が静かにまどろんでいる。', titiLine: '「もうすぐ片づけるからね、おやすみ」'}),
  dailyAmb({id: 'daily_amb_07', order: 523, labObject: 'cushion', phase: 0, title: 'ふわふわの踏みごこち', line: '{{focus.name}}がクッションをふみふみと確かめてから、気持ちよさそうに伸びをした。', titiLine: '「ふかふかで気持ちよさそう！」'}),
  dailyAmb({id: 'daily_amb_08', order: 524, labObject: 'cushion', phase: 1, title: 'クッションの端っこ', line: '夕陽の当たるクッションの端で、{{focus.name}}がうとうと舟をこいでいる。', titiLine: '「あたたかい場所をよく知ってるね」'}),
  dailyAmb({id: 'daily_amb_09', order: 525, labObject: 'cushion', phase: 2, title: '丸くなった寝姿', line: 'ベルベットクッションの中央で、{{focus.name}}が小さな毛玉のように丸くなって眠っている。', titiLine: '「いい夢が見られますように」'}),
  dailyAmb({id: 'daily_amb_10', order: 526, labObject: 'toyshelf', phase: 0, title: '棚の見上げ時間', line: '{{focus.name}}が玩具棚の高い段をじっと見上げ、何があるのか確かめている。', titiLine: '「気になるおもちゃがあったのかな？」'}),
  dailyAmb({id: 'daily_amb_11', order: 527, labObject: 'toyshelf', phase: 1, title: '棚の前の小さな挨拶', line: '玩具棚の前を通るたび、{{focus.name}}が軽く尻尾や羽を揺らして通り過ぎる。', titiLine: '「昔のお友達へ挨拶してるみたいだね」'}),
  dailyAmb({id: 'daily_amb_12', order: 528, labObject: 'toyshelf', phase: 2, title: '静かな玩具棚の見守り', line: '夜の玩具棚の下で、{{focus.name}}が静かに耳を澄ませている。', titiLine: '「棚のおもちゃたちも安心して眠れそうだね」'}),
  dailyAmb({id: 'daily_amb_13', order: 529, labObject: 'musicbox', phase: 0, title: 'オルゴールの小さな拍子', line: 'オルゴール小箱の前で、{{focus.name}}が小さなリズムに合わせて首を傾げている。', titiLine: '「お気に入りのメロディかな？」'}),
  dailyAmb({id: 'daily_amb_14', order: 530, labObject: 'musicbox', phase: 1, title: '夕方の音粒', line: 'オルゴールの余韻が消えるまで、{{focus.name}}がじっと耳を澄ませていた。', titiLine: '「最後のひと音まで丁寧に聴くんだね」'}),
  dailyAmb({id: 'daily_amb_15', order: 531, labObject: 'musicbox', phase: 2, title: '夜の子守拍子', line: 'オルゴール小箱のすぐ横で、{{focus.name}}が穏やかな表情で目を閉じている。', titiLine: '「音のゆりかごみたいだね」'}),
  dailyAmb({id: 'daily_amb_16', order: 532, labObject: 'window_light', phase: 0, title: '光だまりの日向ぼっこ', line: 'ステンドグラスの明るい光だまりの中で、{{focus.name}}が気持ちよさそうに目を細めている。', titiLine: '「太陽の匂いがしそうだね」'}),
  dailyAmb({id: 'daily_amb_17', order: 533, labObject: 'window_light', phase: 1, title: '茜色の窓辺', line: '茜色に染まった窓辺で、{{focus.name}}が外の雲が流れるのを眺めている。', titiLine: '「夕方の空ってずっと見ていられるよね」'}),
  dailyAmb({id: 'daily_amb_18', order: 534, labObject: 'window_light', phase: 2, title: '月明かりのシルエット', line: '青い月光が差し込む窓辺で、{{focus.name}}の輪郭が銀色に縁取られている。', titiLine: '「なんだか絵本の一ページみたいだよ」'}),
  dailyAmb({id: 'daily_amb_19', order: 535, labObject: 'magic_apparatus', phase: 0, title: 'ガラス管の観察', line: '蒸留装置のガラス管を通る光の雫を、{{focus.name}}が熱心に見上げている。', titiLine: '「研究助手さんみたいだね、{{focus.name}}」'}),
  dailyAmb({id: 'daily_amb_20', order: 536, labObject: 'magic_apparatus', phase: 1, title: '装置のぬくもり', line: 'ほのかに温かい魔法蒸留装置の近くで、{{focus.name}}が心地よさそうに佇んでいる。', titiLine: '「ちょうどいい暖かさなんだね」'}),
  dailyAmb({id: 'daily_amb_21', order: 537, labObject: 'magic_apparatus', phase: 2, title: '夜の淡い蒸留光', line: '夜間の待機光が揺れる蒸留装置の前で、{{focus.name}}が静かに光を見守っている。', titiLine: '「工房の心臓の音みたいに落ち着くね」'}),
  dailyAmb({id: 'daily_amb_22', order: 538, labObject: 'crystal_dish', phase: 0, title: '水晶の輝きチェック', line: '宝石皿の水晶が放つ小さな反射光を、{{focus.name}}が楽しそうに追いかけている。', titiLine: '「天井にキラキラが跳ねてるね！」'}),
  dailyAmb({id: 'daily_amb_23', order: 539, labObject: 'crystal_dish', phase: 1, title: '夕陽の宝石皿', line: '夕陽を受けて金色に光る宝石皿の前で、{{focus.name}}がうっとり眺めている。', titiLine: '「まるで宝物箱みたいだね」'}),
  dailyAmb({id: 'daily_amb_24', order: 540, labObject: 'crystal_dish', phase: 2, title: '星光を集める皿', line: '月明かりを吸い込んだ宝石皿を、{{focus.name}}がそっと見下ろしている。', titiLine: '「夜の水晶はしずかに光るんだね」'}),
  dailyAmb({id: 'daily_amb_25', order: 541, labObject: 'lantern', phase: 0, title: '消えたランタンの点検', line: '昼間の消えたランタンを、{{focus.name}}が「いつ灯るのかな」と言うように見上げている。', titiLine: '「また夕方になったら火を灯そうね」'}),
  dailyAmb({id: 'daily_amb_26', order: 542, labObject: 'lantern', phase: 1, title: '点灯の瞬間', line: 'ランタンに最初の灯りがともると、{{focus.name}}が嬉しそうに小さく跳ねた。', titiLine: '「この瞬間がいちばんあたたかいよね」'}),
  dailyAmb({id: 'daily_amb_27', order: 543, labObject: 'lantern', phase: 2, title: '灯りの輪のなか', line: '夜のランタンの丸い光の中で、{{focus.name}}が安心したように毛づくろいをしている。', titiLine: '「ゆっくり休んでね、{{focus.name}}」'}),
  dailyAmb({id: 'daily_amb_28', order: 544, labObject: 'titi_spot', phase: 0, title: '足元の小さな見守り', line: '{{focus.name}}がティティの足元をぐるりと一周し、ご機嫌そうに鳴いた。', titiLine: '「おはよう！ 今日も元気そうだね」'}),
  dailyAmb({id: 'daily_amb_29', order: 545, labObject: 'titi_spot', phase: 1, title: '夕方のただいま挨拶', line: '夕方になると、{{focus.name}}がティティのそばへ寄ってきてそっと顔を上げた。', titiLine: '「今日もいろいろあったね、{{focus.name}}」'}),
  dailyAmb({id: 'daily_amb_30', order: 546, labObject: 'titi_spot', phase: 2, title: 'おやすみの気配', line: '{{focus.name}}がティティの裾へそっと触れてから、自分の寝床へ歩いていった。', titiLine: '「おやすみ、また明日ね」'}),
  dailyAmb({id: 'daily_amb_31', order: 547, labObject: 'window_light', title: '埃の舞う光すじ', line: '光のすじに浮かぶ小さな塵を、{{focus.name}}が星屑のように不思議そうに見つめている。', titiLine: '「見慣れた部屋でも、光の角度でこんなに綺麗なんだね」'}),
  dailyAmb({id: 'daily_amb_32', order: 548, labObject: 'cushion', title: 'ふっくら伸びの時間', line: '{{focus.name}}がクッションのそばでぐーっと気持ちよさそうに伸びをした。', titiLine: '「いい伸び！ 工房でリラックスしてくれてて嬉しいよ」'})
];
