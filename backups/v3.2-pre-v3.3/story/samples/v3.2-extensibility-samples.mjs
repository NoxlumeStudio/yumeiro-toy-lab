/* ==========================================================================
   DEVELOPER EXTENSIBILITY SAMPLES FOR VER.3.2 (Section 27-15)
   - STRICTLY FOR DEVELOPER REFERENCE & AUTOMATED ENGINE TESTS ONLY.
   - Marked `developerSampleOnly: true` and NOT registered in `story-registry.mjs`.
   - Demonstrates how Ver.3.2 (Stages 22-28) plugs directly into the Ver.3.1
     StoryEngine without modifying engine code:
       1) Species story (`hasSpecies`)
       2) Individual personality story (`simPersonality`)
       3) Friendship / Bond event (`simRelationship`)
       4) Shared important memory event (`simMemory`)
       5) Regional ecology & active phenomenon event (`simRegionEcology`)
       6) Emergent persistent-event & causal-chain story (`simPersistentEvent` + `consumeSimEventFilter`)
   ========================================================================== */

export const V32_DEVELOPER_SAMPLES = [
  {
    id: 'dev_sample_species_por',
    chapterId: 'ch1',
    order: 901,
    title: '【開発例】種族別物語：ポルルの星あかり',
    category: 'species',
    required: false,
    developerSampleOnly: true,
    priority: 20,
    areaId: null,
    defaultBg: 'scene-lab',
    allowedScreens: ['lab'],
    triggers: ['manual'],
    conditions: {stage: 'lab', hasSpecies: 'por'},
    replayable: true,
    steps: [
      {id: 'ds_sp_1', type: 'observe', pet: 'species-por', text: '種族別シナリオの動作例：ポルルが星屑の瓶を見つめながら耳先を淡く光らせている。'},
      {id: 'ds_sp_2', type: 'say', speaker: 'ティティ', portrait: 'titi-smile', text: '「暗い棚の奥まで照らしてくれるんだね。ありがとう。」'},
      {id: 'ds_sp_fin', type: 'end'}
    ]
  },
  {
    id: 'dev_sample_personality_curious',
    chapterId: 'ch1',
    order: 902,
    title: '【開発例】個体性格イベント：好奇心の強い仲間',
    category: 'individual',
    required: false,
    developerSampleOnly: true,
    priority: 20,
    areaId: null,
    defaultBg: 'scene-lab',
    allowedScreens: ['lab'],
    triggers: ['manual'],
    conditions: {stage: 'lab', simEnabled: true, simPersonality: {trait: 'curiosity', minValue: 0.65}},
    replayable: true,
    steps: [
      {id: 'ds_per_1', type: 'observe', pet: '$leader', text: '個体性格シナリオの動作例：好奇心の高い{{leader.name}}が、新しい標本の小瓶を熱心にのぞき込んでいる。'},
      {id: 'ds_per_fin', type: 'end'}
    ]
  },
  {
    id: 'dev_sample_friendship_pair',
    chapterId: 'ch4',
    order: 903,
    title: '【開発例】友情イベント：寄り添う二人',
    category: 'friendship',
    required: false,
    developerSampleOnly: true,
    priority: 20,
    areaId: null,
    defaultBg: 'scene-lab',
    allowedScreens: ['lab'],
    triggers: ['manual'],
    conditions: {stage: 'lab', simEnabled: true, simRelationship: {minAffinity: 60}},
    replayable: true,
    steps: [
      {id: 'ds_fr_1', type: 'observe', pet: '$friendA', text: '友情イベントの動作例：{{friendPair.petA.name}}と{{friendPair.petB.name}}（{{friendPair.label}}）が工房の窓辺で仲良く過ごしている。'},
      {id: 'ds_fr_fin', type: 'end'}
    ]
  },
  {
    id: 'dev_sample_shared_memory',
    chapterId: 'ch4',
    order: 904,
    title: '【開発例】共有記憶イベント：地域修復の思い出',
    category: 'memory',
    required: false,
    developerSampleOnly: true,
    priority: 20,
    areaId: 0,
    defaultBg: 'area-0',
    allowedScreens: ['lab'],
    triggers: ['manual'],
    conditions: {stage: 'lab', simEnabled: true, simMemory: {kind: 'area_restored', areaId: 0}},
    replayable: true,
    steps: [
      {id: 'ds_mem_1', type: 'say', speaker: 'ティティ', portrait: 'titi-smile', text: '「こんぺいとうの森を直した日のこと、ちゃんと覚えていてくれたんだね。」'},
      {id: 'ds_mem_fin', type: 'end'}
    ]
  },
  {
    id: 'dev_sample_ecology_phenomenon',
    chapterId: 'ch2',
    order: 905,
    title: '【開発例】生態系連動イベント：森の夢エネルギー活性',
    category: 'ecology',
    required: false,
    developerSampleOnly: true,
    priority: 20,
    areaId: 0,
    defaultBg: 'area-0',
    allowedScreens: ['map'],
    triggers: ['manual'],
    conditions: {simEnabled: true, areaDone: 0, simRegionEcology: {areaId: 0, minDreamEnergy: 50}},
    replayable: true,
    steps: [
      {id: 'ds_eco_1', type: 'observe', text: '生態系イベントの動作例：こんぺいとうの森の夢エネルギーが高まり、砂糖花の香りがいつも以上に濃くなっている。'},
      {id: 'ds_eco_fin', type: 'end'}
    ]
  },
  {
    id: 'dev_sample_emergent_persistent',
    chapterId: 'ch4',
    order: 906,
    title: '【開発例】創発的ストーリー：永続イベント消費連携',
    category: 'emergent',
    required: false,
    developerSampleOnly: true,
    priority: 20,
    areaId: 0,
    defaultBg: 'area-0',
    allowedScreens: ['lab'],
    triggers: ['manual'],
    conditions: {
      stage: 'lab',
      simEnabled: true,
      simPersistentEvent: {type: 'region:skill_reaction', areaId: 0, minCount: 1, unconsumedFor: 'dev_sample_emergent_persistent'}
    },
    consumeSimEventFilter: {type: 'region:skill_reaction', areaId: 0},
    replayable: false,
    steps: [
      {id: 'ds_em_1', type: 'observe', text: '創発的ストーリーの動作例：地域スキル反応の永続イベントを参照し、完了時に消費済みとして重複発火を防ぐ。'},
      {id: 'ds_em_fin', type: 'end'}
    ]
  }
];
