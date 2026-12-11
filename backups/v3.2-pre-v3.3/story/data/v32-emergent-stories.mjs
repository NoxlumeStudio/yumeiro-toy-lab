/* ==========================================================================
   VER.3.2 — STAGE 27: EMERGENT STORY TEMPLATES (36 DETERMINISTIC TEMPLATES)
   - Strictly grounded in real Ver.3.0.2 persistent events, causal chains,
     shared memories, and real active/archived magical phenomena.
   - Assembled deterministically by `story/emergent-narrator.mjs` — ZERO external
     AI/API calls, ZERO fabricated events or lost details.
   - Uses `{{emergent.*}}` slots (leadLine, causeLine, toneLine, summary,
     placeName, phenomenonName, actorNames) for rich personality/relationship
     variation and archive-safe fallback.
   ========================================================================== */

const emEv = ({
  id, order, eventTypes, title, summary, albumSummary,
  bg = 'scene-lab', bgLabel = '星屑工房・創発の記録',
  variantTag = 'default', steps
}) => ({
  id,
  chapterId: 'life_emergent',
  albumCategory: 'emergent',
  scope: 'emergent',
  emergentEventTypes: Array.isArray(eventTypes) ? eventTypes : [eventTypes],
  variantTag,
  repeatable: true,
  required: false,
  order,
  priority: 23,
  title,
  summary,
  albumSummary: albumSummary || summary,
  defaultBg: bg,
  locationLabel: bgLabel,
  triggers: ['life_emergent', 'manual'],
  allowedScreens: ['lab', 'map', 'journal'],
  conditions: {
    simEnabled: true,
    emergentEventType: Array.isArray(eventTypes) ? eventTypes : [eventTypes]
  },
  steps
});

export const V32_EMERGENT_EVENTS = [
  // 1-3: Lab Magical Phenomenon (phenomenon:lab)
  emEv({
    id: 'em_01_lab_phenomenon_glow',
    order: 701,
    eventTypes: 'phenomenon:lab',
    variantTag: 'light',
    title: '工房に宿った{{emergent.phenomenonName}}',
    summary: '{{emergent.summary}}',
    steps: [
      {id: 's1', type: 'bg', asset: 'scene-lab', label: '星屑工房・魔法現象の余韻'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$focus', label: '{{focus.name}}'},
      {id: 's4', type: 'fx', effect: 'sparkle'},
      {id: 's5', type: 'narrate', text: '{{emergent.leadLine}}'},
      {id: 's6', type: 'observe', title: '観測された現象・{{emergent.phenomenonName}}', text: '{{emergent.summary}} {{emergent.causeLine}}'},
      {id: 's7', type: 'say', speaker: 'ティティ', text: '「{{emergent.toneLine}} 誰かに命じられたんじゃなく、工房での暮らしそのものが生んだ光なんだね」'},
      {id: 's8', type: 'end'}
    ]
  }),
  emEv({
    id: 'em_02_lab_phenomenon_harmony',
    order: 702,
    eventTypes: 'phenomenon:lab',
    variantTag: 'harmony',
    title: '暮らしが奏でた小さな共鳴',
    summary: '{{emergent.summary}}',
    steps: [
      {id: 's1', type: 'bg', asset: 'scene-lab', label: '星屑工房・響き合う部屋'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$focus', label: '{{focus.name}}'},
      {id: 's4', type: 'narrate', text: '{{emergent.leadLine}}'},
      {id: 's5', type: 'narrate', text: '{{emergent.causeLine}} 部屋じゅうに{{emergent.phenomenonName}}の柔らかな気配が満ちていく。'},
      {id: 's6', type: 'say', speaker: 'ティティ', text: '「{{emergent.toneLine}} 毎日のちいさな積み重ねが、こんなに優しい魔法になるんだね」'},
      {id: 's7', type: 'end'}
    ]
  }),
  emEv({
    id: 'em_03_lab_phenomenon_causal',
    order: 703,
    eventTypes: 'phenomenon:lab',
    variantTag: 'causal',
    title: 'ひとつの行動から広がった奇跡',
    summary: '{{emergent.summary}}',
    steps: [
      {id: 's1', type: 'bg', asset: 'scene-lab', label: '星屑工房・因果の記録'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$focus', label: '{{focus.name}}'},
      {id: 's4', type: 'fx', effect: 'sparkle'},
      {id: 's5', type: 'narrate', text: '{{emergent.causeLine}}'},
      {id: 's6', type: 'narrate', text: 'その小さな出来事がきっかけとなり、工房で{{emergent.phenomenonName}}が静かに花開いた。'},
      {id: 's7', type: 'say', speaker: 'ティティ', text: '「{{emergent.toneLine}} 思いがけないつながりが生まれるのって、本当に生きている世界ならではだね」'},
      {id: 's8', type: 'end'}
    ]
  }),

  // 4-6: Region Magical Phenomenon (phenomenon:region)
  emEv({
    id: 'em_04_region_phenomenon_wonder',
    order: 704,
    eventTypes: 'phenomenon:region',
    variantTag: 'wonder',
    title: '{{emergent.placeName}}に灯った{{emergent.phenomenonName}}',
    summary: '{{emergent.summary}}',
    steps: [
      {id: 's1', type: 'bg', asset: 'scene-lab', label: '{{emergent.placeName}}の観測記'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$focus', label: '{{focus.name}}'},
      {id: 's4', type: 'fx', effect: 'sparkle'},
      {id: 's5', type: 'narrate', text: '{{emergent.leadLine}}'},
      {id: 's6', type: 'observe', title: '地域魔法現象・{{emergent.phenomenonName}}', text: '{{emergent.summary}} {{emergent.causeLine}}'},
      {id: 's7', type: 'say', speaker: 'ティティ', text: '「{{emergent.toneLine}} {{emergent.placeName}}がわたしたちの歩みに応えてくれたみたいだね」'},
      {id: 's8', type: 'end'}
    ]
  }),
  emEv({
    id: 'em_05_region_phenomenon_echo',
    order: 705,
    eventTypes: 'phenomenon:region',
    variantTag: 'echo',
    title: '旅先から届いた光の余韻',
    summary: '{{emergent.summary}}',
    steps: [
      {id: 's1', type: 'bg', asset: 'scene-lab', label: '星屑工房・旅の振り返り'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$focus', label: '{{focus.name}}'},
      {id: 's4', type: 'narrate', text: '{{emergent.placeName}}で観測した{{emergent.phenomenonName}}の記憶が、工房へ戻ったあとも{{emergent.actorNames}}のそばに温かく残っている。'},
      {id: 's5', type: 'narrate', text: '{{emergent.causeLine}}'},
      {id: 's6', type: 'say', speaker: 'ティティ', text: '「{{emergent.toneLine}} また季節が変わったら、あそこへ会いに行こうね」'},
      {id: 's7', type: 'end'}
    ]
  }),
  emEv({
    id: 'em_06_region_phenomenon_archive',
    order: 706,
    eventTypes: 'phenomenon:region',
    variantTag: 'archived',
    title: '記録の奥に残る{{emergent.phenomenonName}}',
    summary: '{{emergent.summary}}',
    steps: [
      {id: 's1', type: 'bg', asset: 'scene-lab', label: '星屑工房・古い観測記録'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi', name: 'ティティ'},
      {id: 's3', type: 'journal', title: '保存された現象記録', text: '{{emergent.summary}}'},
      {id: 's4', type: 'say', speaker: 'ティティ', text: '「細かい出来事までは薄れても、{{emergent.placeName}}であの光を見た日の確かな記憶は、ちゃんとここに残っているんだね」'},
      {id: 's5', type: 'end'}
    ]
  }),

  // 7-9: Social First Meeting (social:first_meeting)
  emEv({
    id: 'em_07_social_first_hello',
    order: 707,
    eventTypes: 'social:first_meeting',
    variantTag: 'warm',
    title: '{{emergent.actorNames}}のはじめての挨拶',
    summary: '{{emergent.summary}}',
    steps: [
      {id: 's1', type: 'bg', asset: 'scene-lab', label: '星屑工房・出会いの瞬間'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$focus', label: '{{focus.name}}'},
      {id: 's4', type: 'narrate', text: '{{emergent.leadLine}}'},
      {id: 's5', type: 'narrate', text: '{{emergent.summary}}'},
      {id: 's6', type: 'say', speaker: 'ティティ', text: '「{{emergent.toneLine}} これからどんな関係になっていくのか、そっと見守っていこうね」'},
      {id: 's7', type: 'end'}
    ]
  }),
  emEv({
    id: 'em_08_social_first_cautious',
    order: 708,
    eventTypes: 'social:first_meeting',
    variantTag: 'cautious',
    title: 'そっと距離を測る初対面',
    summary: '{{emergent.summary}}',
    steps: [
      {id: 's1', type: 'bg', asset: 'scene-lab', label: '星屑工房・静かな出会い'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$focus', label: '{{focus.name}}'},
      {id: 's4', type: 'narrate', text: '{{emergent.actorNames}}は急に近づくのではなく、お互いの気配を丁寧に確かめ合いながら初めて向き合った。'},
      {id: 's5', type: 'say', speaker: 'ティティ', text: '「ゆっくりでいいんだよ。お互いの歩幅を大事にできる出会いって、素敵だね」'},
      {id: 's6', type: 'end'}
    ]
  }),
  emEv({
    id: 'em_09_social_first_spark',
    order: 709,
    eventTypes: 'social:first_meeting',
    variantTag: 'playful',
    title: '気が合いそうな小さな合図',
    summary: '{{emergent.summary}}',
    steps: [
      {id: 's1', type: 'bg', asset: 'scene-lab', label: '星屑工房・弾む出会い'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$focus', label: '{{focus.name}}'},
      {id: 's4', type: 'narrate', text: '{{emergent.leadLine}} {{emergent.summary}}'},
      {id: 's5', type: 'say', speaker: 'ティティ', text: '「{{emergent.toneLine}} はじめて会ったばかりなのに、もう楽しそうなリズムが生まれてるね」'},
      {id: 's6', type: 'end'}
    ]
  }),

  // 10-12: Social Milestone (social:milestone)
  emEv({
    id: 'em_10_social_milestone_bond',
    order: 710,
    eventTypes: 'social:milestone',
    variantTag: 'bond',
    title: '育まれたきずなの節目',
    summary: '{{emergent.summary}}',
    steps: [
      {id: 's1', type: 'bg', asset: 'scene-lab', label: '星屑工房・友情の節目'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$focus', label: '{{focus.name}}'},
      {id: 's4', type: 'fx', effect: 'sparkle'},
      {id: 's5', type: 'narrate', text: '{{emergent.leadLine}} {{emergent.summary}}'},
      {id: 's6', type: 'narrate', text: '{{emergent.causeLine}}'},
      {id: 's7', type: 'say', speaker: 'ティティ', text: '「{{emergent.toneLine}} 自分たちの時間で育てた絆だからこそ、こんなに自然で強いんだね」'},
      {id: 's8', type: 'end'}
    ]
  }),
  emEv({
    id: 'em_11_social_milestone_quiet',
    order: 711,
    eventTypes: 'social:milestone',
    variantTag: 'quiet',
    title: '言わずとも通じる隣り合わせ',
    summary: '{{emergent.summary}}',
    steps: [
      {id: 's1', type: 'bg', asset: 'scene-lab', label: '星屑工房・穏やかな信頼'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$focus', label: '{{focus.name}}'},
      {id: 's4', type: 'narrate', text: '{{emergent.actorNames}}のあいだに確かな安心感が根づいたことが、その穏やかな距離感から伝わってくる。'},
      {id: 's5', type: 'say', speaker: 'ティティ', text: '「{{emergent.toneLine}} こうして工房のあちこちに温かい関係が増えていくのが嬉しいよ」'},
      {id: 's6', type: 'end'}
    ]
  }),
  emEv({
    id: 'em_12_social_milestone_archive',
    order: 712,
    eventTypes: 'social:milestone',
    variantTag: 'archived',
    title: '友情のあしあとをたどる',
    summary: '{{emergent.summary}}',
    steps: [
      {id: 's1', type: 'bg', asset: 'scene-lab', label: '星屑工房・思い出の記録'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi', name: 'ティティ'},
      {id: 's3', type: 'journal', title: '残された友情の記憶', text: '{{emergent.summary}}'},
      {id: 's4', type: 'say', speaker: 'ティティ', text: '「日々の記録を読み返すと、どの関係もちゃんと自分たちの歩みから生まれていたんだなって実感するよ」'},
      {id: 's5', type: 'end'}
    ]
  }),

  // 13-15: Pet Awakened (pet:awakened)
  emEv({
    id: 'em_13_awaken_welcome',
    order: 713,
    eventTypes: 'pet:awakened',
    variantTag: 'welcome',
    title: '新しい鼓動が灯った日',
    summary: '{{emergent.summary}}',
    bg: 'scene-awaken',
    steps: [
      {id: 's1', type: 'bg', asset: 'scene-awaken', label: '星屑工房・目覚めの記録'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$focus', label: '{{focus.name}}'},
      {id: 's4', type: 'narrate', text: '{{emergent.leadLine}} {{emergent.summary}}'},
      {id: 's5', type: 'say', speaker: 'ティティ', text: '「{{emergent.toneLine}} 目を開けた最初の瞬間のこと、アルバムにもしっかり残しておくね」'},
      {id: 's6', type: 'end'}
    ]
  }),
  emEv({
    id: 'em_14_awaken_first_look',
    order: 714,
    eventTypes: 'pet:awakened',
    variantTag: 'curious',
    title: 'はじめて見渡す星屑工房',
    summary: '{{emergent.summary}}',
    bg: 'scene-awaken',
    steps: [
      {id: 's1', type: 'bg', asset: 'scene-awaken', label: '星屑工房・新しい仲間'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$focus', label: '{{focus.name}}'},
      {id: 's4', type: 'narrate', text: '{{emergent.actorNames}}が目を覚まし、工房の窓や棚を興味深そうに見回した。その瞬間から、この子だけの新しい物語が始まった。'},
      {id: 's5', type: 'say', speaker: 'ティティ', text: '「これからどんな好きを見つけてくれるんだろう。焦らず、ゆっくり暮らしていこうね」'},
      {id: 's6', type: 'end'}
    ]
  }),
  emEv({
    id: 'em_15_awaken_quiet_breath',
    order: 715,
    eventTypes: 'pet:awakened',
    variantTag: 'gentle',
    title: '静かな瞬きの記憶',
    summary: '{{emergent.summary}}',
    bg: 'scene-awaken',
    steps: [
      {id: 's1', type: 'bg', asset: 'scene-awaken', label: '星屑工房・穏やかな覚醒'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$focus', label: '{{focus.name}}'},
      {id: 's4', type: 'narrate', text: '{{emergent.summary}} 穏やかな光の中で、小さな生命が自分の呼吸を始めた。'},
      {id: 's5', type: 'say', speaker: 'ティティ', text: '「出会えた日の静けさまで、大切な宝物だよ」'},
      {id: 's6', type: 'end'}
    ]
  }),

  // 16-18: Pet Evolved (pet:evolved)
  emEv({
    id: 'em_16_evolved_continuity',
    order: 716,
    eventTypes: 'pet:evolved',
    variantTag: 'growth',
    title: 'これまでの日々が実った進化',
    summary: '{{emergent.summary}}',
    bg: 'scene-awaken',
    steps: [
      {id: 's1', type: 'bg', asset: 'scene-awaken', label: '星屑工房・進化の記憶'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$focus', label: '{{focus.name}}'},
      {id: 's4', type: 'fx', effect: 'sparkle'},
      {id: 's5', type: 'narrate', text: '{{emergent.leadLine}} {{emergent.summary}}'},
      {id: 's6', type: 'say', speaker: 'ティティ', text: '「{{emergent.toneLine}} 姿が変わっても、これまで一緒に歩いてきた記憶は全部そのまま繋がっているんだね」'},
      {id: 's7', type: 'end'}
    ]
  }),
  emEv({
    id: 'em_17_evolved_new_stride',
    order: 717,
    eventTypes: 'pet:evolved',
    variantTag: 'stride',
    title: '新しくなった歩幅の確かめ合い',
    summary: '{{emergent.summary}}',
    steps: [
      {id: 's1', type: 'bg', asset: 'scene-lab', label: '星屑工房・成長のあと'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$focus', label: '{{focus.name}}'},
      {id: 's4', type: 'narrate', text: '成長したばかりの{{emergent.actorNames}}は、自分の新しい姿や光の強さを確かめるように工房をひと巡りしてから、以前と同じようにティティの前へ戻ってきた。'},
      {id: 's5', type: 'say', speaker: 'ティティ', text: '「変わっていくことって、寂しいことじゃなくて嬉しい未来なんだね」'},
      {id: 's6', type: 'end'}
    ]
  }),
  emEv({
    id: 'em_18_evolved_archive',
    order: 718,
    eventTypes: 'pet:evolved',
    variantTag: 'archived',
    title: '成長の節目の記録',
    summary: '{{emergent.summary}}',
    steps: [
      {id: 's1', type: 'bg', asset: 'scene-awaken', label: '星屑工房・成長記録'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi', name: 'ティティ'},
      {id: 's3', type: 'journal', title: '進化の記録', text: '{{emergent.summary}}'},
      {id: 's4', type: 'say', speaker: 'ティティ', text: '「あの日の光の強さを、これからも忘れずに覚えていよう」'},
      {id: 's5', type: 'end'}
    ]
  }),

  // 19-21: Pet Fused (pet:fused) — Strictly celebrates NEW independent life!
  emEv({
    id: 'em_19_fused_new_life',
    order: 719,
    eventTypes: 'pet:fused',
    variantTag: 'birth',
    title: '二つの夢から生まれた新しい命',
    summary: '{{emergent.summary}}',
    bg: 'scene-awaken',
    steps: [
      {id: 's1', type: 'bg', asset: 'scene-awaken', label: '星屑工房・夢融合の誕生'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$focus', label: '{{focus.name}}'},
      {id: 's4', type: 'fx', effect: 'sparkle'},
      {id: 's5', type: 'narrate', text: '{{emergent.summary}} 誰の記憶の続きでもない、まったく新しい一個体が星屑工房へやって来た。'},
      {id: 's6', type: 'say', speaker: 'ティティ', text: '「{{emergent.toneLine}} これからあなた自身だけの思い出を、一ページ目から一緒に作っていこうね」'},
      {id: 's7', type: 'end'}
    ]
  }),
  emEv({
    id: 'em_20_fused_first_wonder',
    order: 720,
    eventTypes: 'pet:fused',
    variantTag: 'wonder',
    title: 'まっさらな瞳に映る工房',
    summary: '{{emergent.summary}}',
    bg: 'scene-lab',
    steps: [
      {id: 's1', type: 'bg', asset: 'scene-lab', label: '星屑工房・新しい歩み'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$focus', label: '{{focus.name}}'},
      {id: 's4', type: 'narrate', text: '夢融合で生まれた{{emergent.actorNames}}は、他の誰とも違う独自の歩幅で窓の光や棚の音を確かめている。'},
      {id: 's5', type: 'say', speaker: 'ティティ', text: '「誰かと比べる必要なんてないよ。{{focus.name}}の好きなものを、これから見つけていこうね」'},
      {id: 's6', type: 'end'}
    ]
  }),
  emEv({
    id: 'em_21_fused_archive',
    order: 721,
    eventTypes: 'pet:fused',
    variantTag: 'archived',
    title: '重なる夢の誕生記',
    summary: '{{emergent.summary}}',
    steps: [
      {id: 's1', type: 'bg', asset: 'scene-awaken', label: '星屑工房・誕生の記録'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi', name: 'ティティ'},
      {id: 's3', type: 'journal', title: '夢融合の記録', text: '{{emergent.summary}}'},
      {id: 's4', type: 'say', speaker: 'ティティ', text: '「異なる夢が響き合って新しい生命が生まれる奇跡、大切に記録しておこう」'},
      {id: 's5', type: 'end'}
    ]
  }),

  // 22-24: Region First Visit & Restored (region:first_visit, region:restored)
  emEv({
    id: 'em_22_region_first_step',
    order: 722,
    eventTypes: 'region:first_visit',
    variantTag: 'discovery',
    title: '{{emergent.placeName}}へ踏み出した日',
    summary: '{{emergent.summary}}',
    steps: [
      {id: 's1', type: 'bg', asset: 'scene-lab', label: '{{emergent.placeName}}・初探索の記憶'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$focus', label: '{{focus.name}}'},
      {id: 's4', type: 'narrate', text: '{{emergent.leadLine}} {{emergent.summary}}'},
      {id: 's5', type: 'say', speaker: 'ティティ', text: '「{{emergent.toneLine}} はじめての景色に出会ったときの高鳴りは、いつまでも色褪せないね」'},
      {id: 's6', type: 'end'}
    ]
  }),
  emEv({
    id: 'em_23_region_restored_celebration',
    order: 723,
    eventTypes: 'region:restored',
    variantTag: 'restored',
    title: '{{emergent.placeName}}に巡り戻った夢',
    summary: '{{emergent.summary}}',
    steps: [
      {id: 's1', type: 'bg', asset: 'scene-lab', label: '{{emergent.placeName}}・修復の記録'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$focus', label: '{{focus.name}}'},
      {id: 's4', type: 'fx', effect: 'sparkle'},
      {id: 's5', type: 'narrate', text: '{{emergent.summary}} {{emergent.causeLine}}'},
      {id: 's6', type: 'say', speaker: 'ティティ', text: '「{{emergent.toneLine}} {{emergent.actorNames}}と一緒に繋いだ光が、今もあの地域を巡っているんだね」'},
      {id: 's7', type: 'end'}
    ]
  }),
  emEv({
    id: 'em_24_region_restored_afterglow',
    order: 724,
    eventTypes: 'region:restored',
    variantTag: 'archived',
    title: '修復を終えた地域の余韻',
    summary: '{{emergent.summary}}',
    steps: [
      {id: 's1', type: 'bg', asset: 'scene-lab', label: '星屑工房・地域記録'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi', name: 'ティティ'},
      {id: 's3', type: 'journal', title: '修復のあしあと', text: '{{emergent.summary}}'},
      {id: 's4', type: 'say', speaker: 'ティティ', text: '「ひとつずつ丁寧に取り戻してきた夢の道が、今の世界を支えているよ」'},
      {id: 's5', type: 'end'}
    ]
  }),

  // 25-27: Skill Reaction in Region (region:skill_reaction)
  emEv({
    id: 'em_25_skill_reaction_harmony',
    order: 725,
    eventTypes: 'region:skill_reaction',
    variantTag: 'harmony',
    title: '生態系が応えた{{emergent.placeName}}の一幕',
    summary: '{{emergent.summary}}',
    steps: [
      {id: 's1', type: 'bg', asset: 'scene-lab', label: '{{emergent.placeName}}・生態反応'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$focus', label: '{{focus.name}}'},
      {id: 's4', type: 'narrate', text: '{{emergent.leadLine}} {{emergent.summary}}'},
      {id: 's5', type: 'say', speaker: 'ティティ', text: '「{{emergent.toneLine}} 同行した仲間の得意が、こんなふうに地域の自然と響き合うんだね」'},
      {id: 's6', type: 'end'}
    ]
  }),
  emEv({
    id: 'em_26_skill_reaction_causal',
    order: 726,
    eventTypes: 'region:skill_reaction',
    variantTag: 'causal',
    title: '得意な力が呼び込んだ変化',
    summary: '{{emergent.summary}}',
    steps: [
      {id: 's1', type: 'bg', asset: 'scene-lab', label: '星屑工房・生態メモ'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$focus', label: '{{focus.name}}'},
      {id: 's4', type: 'narrate', text: '{{emergent.causeLine}} {{emergent.summary}}'},
      {id: 's5', type: 'say', speaker: 'ティティ', text: '「誰と旅するかで、世界の見え方まで変わるって本当に面白いね」'},
      {id: 's6', type: 'end'}
    ]
  }),
  emEv({
    id: 'em_27_skill_reaction_note',
    order: 727,
    eventTypes: 'region:skill_reaction',
    variantTag: 'note',
    title: '風と光と能力のメモ',
    summary: '{{emergent.summary}}',
    steps: [
      {id: 's1', type: 'bg', asset: 'scene-lab', label: '星屑工房・研究机'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi', name: 'ティティ'},
      {id: 's3', type: 'journal', title: '同行能力と生態系の記録', text: '{{emergent.summary}}'},
      {id: 's4', type: 'say', speaker: 'ティティ', text: '「またいろんな組み合わせで{{emergent.placeName}}を歩いてみたいな」'},
      {id: 's5', type: 'end'}
    ]
  }),

  // 28-30: Expedition Toy Found & Wildlife Meet (expedition:toy_found, expedition:wildlife_meet)
  emEv({
    id: 'em_28_toy_found_keepsake',
    order: 728,
    eventTypes: 'expedition:toy_found',
    variantTag: 'toy',
    title: '{{emergent.placeName}}で見つけた眠れる玩具',
    summary: '{{emergent.summary}}',
    steps: [
      {id: 's1', type: 'bg', asset: 'scene-lab', label: '星屑工房・見つけた玩具'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$focus', label: '{{focus.name}}'},
      {id: 's4', type: 'narrate', text: '{{emergent.leadLine}} {{emergent.summary}}'},
      {id: 's5', type: 'say', speaker: 'ティティ', text: '「{{emergent.toneLine}} 誰かが大切にしていた玩具を、ちゃんと見つけ出せてよかったね」'},
      {id: 's6', type: 'end'}
    ]
  }),
  emEv({
    id: 'em_29_wildlife_meet_gentle',
    order: 729,
    eventTypes: 'expedition:wildlife_meet',
    variantTag: 'wild',
    title: '{{emergent.placeName}}の野生の仲間との遭遇',
    summary: '{{emergent.summary}}',
    steps: [
      {id: 's1', type: 'bg', asset: 'scene-lab', label: '{{emergent.placeName}}・観察記録'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$focus', label: '{{focus.name}}'},
      {id: 's4', type: 'narrate', text: '{{emergent.leadLine}} {{emergent.summary}}'},
      {id: 's5', type: 'say', speaker: 'ティティ', text: '「{{emergent.toneLine}} 野生の仲間たちものびのび生きていてくれて安心したよ」'},
      {id: 's6', type: 'end'}
    ]
  }),
  emEv({
    id: 'em_30_expedition_memory_pair',
    order: 730,
    eventTypes: ['expedition:toy_found', 'expedition:wildlife_meet'],
    variantTag: 'shared',
    title: '旅先から持ち帰った小さな驚き',
    summary: '{{emergent.summary}}',
    steps: [
      {id: 's1', type: 'bg', asset: 'scene-lab', label: '星屑工房・旅の土産話'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$focus', label: '{{focus.name}}'},
      {id: 's4', type: 'narrate', text: '{{emergent.placeName}}での出来事を思い出すように、{{emergent.actorNames}}が工房で嬉しそうに体を揺らした。'},
      {id: 's5', type: 'say', speaker: 'ティティ', text: '「外で見つけた驚きを、帰ってからまた味わえるのも旅の楽しみだね」'},
      {id: 's6', type: 'end'}
    ]
  }),

  // 31-33: Contest Won (contest:won)
  emEv({
    id: 'em_31_contest_applause',
    order: 731,
    eventTypes: 'contest:won',
    variantTag: 'pride',
    title: '晴れ舞台のあとの小さな誇り',
    summary: '{{emergent.summary}}',
    steps: [
      {id: 's1', type: 'bg', asset: 'scene-lab', label: '星屑工房・祝いの午後'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$focus', label: '{{focus.name}}'},
      {id: 's4', type: 'fx', effect: 'sparkle'},
      {id: 's5', type: 'narrate', text: '{{emergent.leadLine}} {{emergent.summary}}'},
      {id: 's6', type: 'say', speaker: 'ティティ', text: '「{{emergent.toneLine}} 勝ち負け以上に、{{focus.name}}が自分の輝きを楽しめたのが一番嬉しいよ」'},
      {id: 's7', type: 'end'}
    ]
  }),
  emEv({
    id: 'em_32_contest_relaxed',
    order: 732,
    eventTypes: 'contest:won',
    variantTag: 'relax',
    title: '賞賛のあとのいつものクッション',
    summary: '{{emergent.summary}}',
    steps: [
      {id: 's1', type: 'bg', asset: 'scene-lab', label: '星屑工房・休息'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$focus', label: '{{focus.name}}'},
      {id: 's4', type: 'narrate', text: '見事な活躍を見せたあとも、{{focus.name}}は工房へ戻ると普段通りクッションの上でほっと力を抜いた。'},
      {id: 's5', type: 'say', speaker: 'ティティ', text: '「お疲れさま！ 今日は特別にゆっくり休んでいいんだよ」'},
      {id: 's6', type: 'end'}
    ]
  }),
  emEv({
    id: 'em_33_contest_archive',
    order: 733,
    eventTypes: 'contest:won',
    variantTag: 'archived',
    title: '輝いた日の記念ページ',
    summary: '{{emergent.summary}}',
    steps: [
      {id: 's1', type: 'bg', asset: 'scene-lab', label: '星屑工房・記念アルバム'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi', name: 'ティティ'},
      {id: 's3', type: 'journal', title: '活躍の記録', text: '{{emergent.summary}}'},
      {id: 's4', type: 'say', speaker: 'ティティ', text: '「晴れ舞台での一コマも、大切な思い出として大事に残しておこう」'},
      {id: 's5', type: 'end'}
    ]
  }),

  // 34-36: Causal Action Origin & General Chain (causal:action_origin)
  emEv({
    id: 'em_34_causal_ripple',
    order: 734,
    eventTypes: 'causal:action_origin',
    variantTag: 'ripple',
    title: '小さな行動が起こした波紋',
    summary: '{{emergent.summary}}',
    steps: [
      {id: 's1', type: 'bg', asset: 'scene-lab', label: '星屑工房・小さなきっかけ'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$focus', label: '{{focus.name}}'},
      {id: 's4', type: 'narrate', text: '{{emergent.leadLine}} {{emergent.summary}}'},
      {id: 's5', type: 'narrate', text: '{{emergent.causeLine}}'},
      {id: 's6', type: 'say', speaker: 'ティティ', text: '「{{emergent.toneLine}} 何気ない一つの行動が、次の出来事へと優しく繋がっていくんだね」'},
      {id: 's7', type: 'end'}
    ]
  }),
  emEv({
    id: 'em_35_causal_chain_story',
    order: 735,
    eventTypes: 'causal:action_origin',
    variantTag: 'chain',
    title: 'つながり合う工房の一日',
    summary: '{{emergent.summary}}',
    steps: [
      {id: 's1', type: 'bg', asset: 'scene-lab', label: '星屑工房・つながりの記録'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi', name: 'ティティ'},
      {id: 's3', type: 'pet', slot: 'right', asset: '$focus', label: '{{focus.name}}'},
      {id: 's4', type: 'narrate', text: '{{emergent.causeLine}} 工房の暮らしには、決まった台本のない小さな連鎖が息づいている。'},
      {id: 's5', type: 'say', speaker: 'ティティ', text: '「次はどんな素敵な偶然が起きるのかなって思うと、明日が楽しみになるね」'},
      {id: 's6', type: 'end'}
    ]
  }),
  emEv({
    id: 'em_36_causal_archive_fallback',
    order: 736,
    eventTypes: ['causal:action_origin', 'phenomenon:lab', 'phenomenon:region', 'social:milestone', 'region:restored'],
    variantTag: 'archive_fallback',
    title: '時を越えて残った出来事のしおり',
    summary: '{{emergent.summary}}',
    steps: [
      {id: 's1', type: 'bg', asset: 'scene-lab', label: '星屑工房・アーカイブのしおり'},
      {id: 's2', type: 'portrait', slot: 'left', asset: 'titi', name: 'ティティ'},
      {id: 's3', type: 'journal', title: '残された出来事の記録', text: '{{emergent.summary}}'},
      {id: 's4', type: 'say', speaker: 'ティティ', text: '「詳しい場面が薄れてしまっても、確かな出来事のしおりが残っていれば、何度でも温かな記憶を思い出せるね」'},
      {id: 's5', type: 'end'}
    ]
  })
];
