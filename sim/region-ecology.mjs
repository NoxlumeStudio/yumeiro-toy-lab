/* ==========================================================================
   YUMEIRO TOY LAB Ver.3.0.1 — 6-Region Dynamic Ecology, Dream Circulation,
   All 8 Formal Skills × 6 Regions Interaction Engine & Diverse Wildlife
   Fixes YTL-006: couples all 8 formal skills & multi-skill synergies across
   all 6 regions for the full expedition party (never leader-only), diversifies
   wildlife spawns within each area's formal pool, and keeps Ver.2.1 economy
   strictly untouched.
   ========================================================================== */

import { species } from '../data.mjs';
import { ECOLOGY_BOUNDS, SIM_LIMITS } from './simulation-config.mjs';
import { SeededRandom, hashString } from './simulation-clock.mjs';

const clampEco = (v) => Math.round(Math.min(ECOLOGY_BOUNDS.max, Math.max(ECOLOGY_BOUNDS.min, Number(v) || 0)) * 10) / 10;

/**
 * 6 Formal Regions: unique ecological signatures, dream circulation links,
 * and lore-faithful wild Toimel rosters (strictly non-capturable).
 */
export const REGION_PROFILES = [
  {
    id: 0,
    key: 'forest',
    name: 'こんぺいとうの森',
    links: [1],
    signatureKey: 'sugarBloom',
    signatureLabel: '砂糖花の開花度',
    base: { dreamEnergy: 46, magicActivity: 42, envStability: 48, resourceVitality: 52, wildlifeActivity: 50, phenomenonTendency: 44, signature: 42 },
    restoredTarget: { dreamEnergy: 84, magicActivity: 80, envStability: 88, resourceVitality: 84, wildlifeActivity: 82, phenomenonTendency: 78, signature: 88 },
    wildlifePool: ['cot', 'mia', 'ber', 'por'],
    preferredPhase: 0,
    atmosphere: { day: '木漏れ日と甘い花粉が揺れる森', evening: '夕焼けに砂糖花がきらめく森', night: '星屑が花びらに降りそそぐ森' },
    phenomena: ['pollen_glimmer', 'starfall'],
    roamZone: { minX: 110, maxX: 520, minY: 165, maxY: 365 },
  },
  {
    id: 1,
    key: 'clouds',
    name: 'マシュマロ雲海',
    links: [0, 2],
    signatureKey: 'rainbowClarity',
    signatureLabel: '虹の輝き',
    base: { dreamEnergy: 44, magicActivity: 46, envStability: 42, resourceVitality: 48, wildlifeActivity: 48, phenomenonTendency: 50, signature: 34 },
    restoredTarget: { dreamEnergy: 86, magicActivity: 84, envStability: 86, resourceVitality: 82, wildlifeActivity: 84, phenomenonTendency: 82, signature: 90 },
    wildlifePool: ['vel', 'arc', 'pap', 'coro'],
    preferredPhase: 0,
    atmosphere: { day: '綿雲と虹色の風が流れる空の道', evening: '茜雲に羽根が舞う静かな雲海', night: '星雲のように光粒が漂う雲海' },
    phenomena: ['cloud_rainbow', 'starfall'],
    roamZone: { minX: 110, maxX: 520, minY: 145, maxY: 350 },
  },
  {
    id: 2,
    key: 'cavern',
    name: 'ジュエルクリスタル洞窟',
    links: [1, 3],
    signatureKey: 'crystalResonance',
    signatureLabel: '結晶の共鳴度',
    base: { dreamEnergy: 42, magicActivity: 50, envStability: 45, resourceVitality: 46, wildlifeActivity: 42, phenomenonTendency: 52, signature: 38 },
    restoredTarget: { dreamEnergy: 86, magicActivity: 90, envStability: 85, resourceVitality: 84, wildlifeActivity: 78, phenomenonTendency: 86, signature: 92 },
    wildlifePool: ['gem', 'gran', 'pri', 'opal'],
    preferredPhase: 2,
    atmosphere: { day: '澄んだ青晶が静かに脈打つ地底', evening: '紫色の反射光が広がる結晶洞', night: '宝石柱が歌うように共鳴する洞窟' },
    phenomena: ['crystal_resonance', 'dream_halo'],
    roamZone: { minX: 115, maxX: 520, minY: 160, maxY: 365 },
  },
  {
    id: 3,
    key: 'lake',
    name: '人魚のソーダ湖',
    links: [2, 4],
    signatureKey: 'shellHarmony',
    signatureLabel: '歌う貝殻の響き',
    base: { dreamEnergy: 46, magicActivity: 48, envStability: 46, resourceVitality: 50, wildlifeActivity: 48, phenomenonTendency: 48, signature: 36 },
    restoredTarget: { dreamEnergy: 88, magicActivity: 86, envStability: 88, resourceVitality: 86, wildlifeActivity: 86, phenomenonTendency: 84, signature: 92 },
    wildlifePool: ['mer', 'sod', 'mel', 'noa'],
    preferredPhase: 1,
    atmosphere: { day: '真珠色の泡が陽光を弾く浅瀬', evening: '淡い珊瑚色に水面が揺れる湖', night: '歌声に合わせて泡が光る夜の湖' },
    phenomena: ['singing_bubbles', 'dream_halo'],
    roamZone: { minX: 110, maxX: 520, minY: 170, maxY: 375 },
  },
  {
    id: 4,
    key: 'moon',
    name: '月うさぎの花園',
    links: [3, 5],
    signatureKey: 'moonBloom',
    signatureLabel: '月光花の開花度',
    base: { dreamEnergy: 48, magicActivity: 52, envStability: 44, resourceVitality: 46, wildlifeActivity: 44, phenomenonTendency: 54, signature: 36 },
    restoredTarget: { dreamEnergy: 90, magicActivity: 92, envStability: 88, resourceVitality: 84, wildlifeActivity: 84, phenomenonTendency: 88, signature: 94 },
    wildlifePool: ['lun', 'noa', 'cres', 'mira'],
    preferredPhase: 2,
    atmosphere: { day: '蕾を閉じて静かにまどろむ花園', evening: '銀色のつぼみがほころぶ薄明の花園', night: '月光花が満開に輝く銀世界' },
    phenomena: ['moonlight_bloom', 'dream_halo'],
    roamZone: { minX: 110, maxX: 520, minY: 165, maxY: 370 },
  },
  {
    id: 5,
    key: 'park',
    name: '忘れられた夢の遊園地',
    links: [4, 0],
    signatureKey: 'parkIllumination',
    signatureLabel: '夢の灯りと循環',
    base: { dreamEnergy: 38, magicActivity: 46, envStability: 38, resourceVitality: 44, wildlifeActivity: 40, phenomenonTendency: 50, signature: 28 },
    restoredTarget: { dreamEnergy: 94, magicActivity: 94, envStability: 92, resourceVitality: 90, wildlifeActivity: 90, phenomenonTendency: 92, signature: 96 },
    wildlifePool: ['tock', 'reine', 'ete', 'mim'],
    preferredPhase: 2,
    atmosphere: { day: '穏やかな記憶の残響が漂う広場', evening: '古い電飾がぽつりぽつりと灯る遊園地', night: '星飾りと回転木馬が夢を巡らせる遊園地' },
    phenomena: ['dream_carousel', 'starfall'],
    roamZone: { minX: 110, maxX: 520, minY: 160, maxY: 370 },
  },
];

/* ==========================================================================
   DATA-DRIVEN REGION × ALL 8 FORMAL SKILLS INTERACTION MATRIX (YTL-006)
   Covers all 8 formal skills: 発光, 飛行, 歌唱, 魔法操作, 嗅覚, 水泳, 怪力, 夢占い
   across all 6 formal regions + Multi-Skill Resonance Reactions.
   Strictly simulation-layer: never modifies Ver.2.1 loot/RP/stats/unlocks.
   ========================================================================== */

export const REGION_SKILL_INTERACTIONS = {
  // 0: こんぺいとうの森
  0: {
    '発光': { id: 'forest_glow', label: '木漏れ日の砂糖灯り', primary: true, deltas: { signature: 3.2, magicActivity: 2.4, phenomenonTendency: 2.5 }, phenomenonId: 'pollen_glimmer', text: '木陰の砂糖花が淡い光に応えてほころび、金色の花粉がふわりと舞った。' },
    '嗅覚': { id: 'forest_sniff', label: '甘い花粉の道しるべ', primary: true, deltas: { resourceVitality: 3.0, signature: 2.6, wildlifeActivity: 2.0 }, phenomenonId: 'pollen_glimmer', text: '森に漂うこんぺいとうの甘い香りをたどり、隠れた花だまりを見つけた。' },
    '歌唱': { id: 'forest_sing', label: '森の小径のやさしい旋律', primary: true, deltas: { wildlifeActivity: 3.4, envStability: 2.2 }, phenomenonId: 'pollen_glimmer', text: '柔らかな歌声に誘われて、木陰の野生トイメルたちがそっと顔を出した。' },
    '飛行': { id: 'forest_fly', label: '樹冠の星粒みちびき', primary: false, deltas: { dreamEnergy: 2.0, phenomenonTendency: 2.2 }, phenomenonId: 'starfall', text: '枝先をふわりと舞い上がり、高い梢にたまった星粒を森へ落とした。' },
    '怪力': { id: 'forest_strength', label: '倒木わきの花畑おこし', primary: false, deltas: { envStability: 2.6, resourceVitality: 2.0 }, phenomenonId: null, text: '落ち枝をそっと整えると、下の小さな砂糖花のつぼみに光が届いた。' },
    '魔法操作': { id: 'forest_magic', label: '蜜の魔力ゆらぎ', primary: false, deltas: { magicActivity: 2.8, dreamEnergy: 1.8 }, phenomenonId: 'pollen_glimmer', text: '空気に満ちる甘い魔力をそっと束ね、森の気配を穏やかに整えた。' },
    '水泳': { id: 'forest_swim', label: '朝露の小川めぐり', primary: false, deltas: { envStability: 2.0, resourceVitality: 1.8 }, phenomenonId: null, text: '砂糖露のたまった小川に波紋を広げ、辺りに澄んだ涼風を運んだ。' },
    '夢占い': { id: 'forest_divine', label: '森の記憶ささやき', primary: false, deltas: { dreamEnergy: 2.5, magicActivity: 2.0 }, phenomenonId: 'starfall', text: '古い木の年輪に宿る優しい夢の気配を静かに読み取った。' },
  },
  // 1: マシュマロ雲海
  1: {
    '飛行': { id: 'clouds_fly', label: '綿雲の気流あそび', primary: true, deltas: { signature: 3.6, wildlifeActivity: 2.8, phenomenonTendency: 3.0 }, phenomenonId: 'cloud_rainbow', text: '柔らかな上昇気流に乗って雲の層を抜け、淡い虹の弧を呼び起こした。' },
    '発光': { id: 'clouds_glow', label: '雲間のプリズム反射', primary: true, deltas: { signature: 3.2, magicActivity: 2.6, phenomenonTendency: 2.8 }, phenomenonId: 'cloud_rainbow', text: '雲粒にやさしい光が差し込み、辺り一面が七色にきらめいた。' },
    '歌唱': { id: 'clouds_sing', label: '空の風に響くハーモニー', primary: true, deltas: { wildlifeActivity: 3.0, dreamEnergy: 2.4 }, phenomenonId: 'cloud_rainbow', text: '澄んだ歌声が雲海を渡り、遠くの綿雲から小さな羽音が応えた。' },
    '夢占い': { id: 'clouds_divine', label: '雲模様の夢よみ', primary: false, deltas: { dreamEnergy: 2.6, magicActivity: 2.2 }, phenomenonId: 'starfall', text: '流れゆく雲の形から、空の彼方に巡る夢の潮目を感じ取った。' },
    '魔法操作': { id: 'clouds_magic', label: '綿雲の渦づくり', primary: false, deltas: { magicActivity: 2.8, envStability: 2.0 }, phenomenonId: 'cloud_rainbow', text: 'ふわふわの雲粒を魔力でやさしく編み、足場に虹色の輝きを添えた。' },
    '嗅覚': { id: 'clouds_sniff', label: '甘い雲霧の香りさがし', primary: false, deltas: { resourceVitality: 2.4, wildlifeActivity: 1.8 }, phenomenonId: null, text: 'バニラのように甘い雲霧の流れを嗅ぎ分け、豊かな層を見つけた。' },
    '水泳': { id: 'clouds_swim', label: 'しずく雲のゆらぎ', primary: false, deltas: { signature: 2.2, envStability: 2.0 }, phenomenonId: 'cloud_rainbow', text: '霧のしずくと親しみ、柔らかな水蒸気が虹の光輪を濃くした。' },
    '怪力': { id: 'clouds_strength', label: 'ふかふか雲塊ならし', primary: false, deltas: { envStability: 2.6, wildlifeActivity: 1.6 }, phenomenonId: null, text: '弾む綿雲を元気に踏み固め、仲間たちが歩きやすい雲の道を作った。' },
  },
  // 2: ジュエルクリスタル洞窟
  2: {
    '発光': { id: 'cavern_glow', label: '結晶柱の多重反射', primary: true, deltas: { signature: 3.8, magicActivity: 3.0, phenomenonTendency: 3.2 }, phenomenonId: 'crystal_resonance', text: '柔らかな光が宝石柱を次々と反射し、洞窟の奥まで青い星海が広がった。' },
    '魔法操作': { id: 'cavern_magic', label: '宝石脈の魔力調律', primary: true, deltas: { magicActivity: 3.6, signature: 3.0, dreamEnergy: 2.4 }, phenomenonId: 'crystal_resonance', text: '結晶同士の魔力波長をそっと合わせ、澄んだ共鳴の波紋を生み出した。' },
    '怪力': { id: 'cavern_strength', label: '水晶の響きならし', primary: true, deltas: { signature: 2.8, envStability: 2.6, resourceVitality: 2.2 }, phenomenonId: 'crystal_resonance', text: '大きな結晶の欠片を優しく整えると、鐘のような澄んだ音が響き渡った。' },
    '歌唱': { id: 'cavern_sing', label: '地底結晶のエコー', primary: false, deltas: { signature: 2.6, wildlifeActivity: 2.4 }, phenomenonId: 'crystal_resonance', text: '洞窟に響く歌声が結晶を震わせ、奥に潜む宝石トイメルが興味を示した。' },
    '夢占い': { id: 'cavern_divine', label: '結晶記憶の透視', primary: false, deltas: { dreamEnergy: 3.0, magicActivity: 2.4 }, phenomenonId: 'dream_halo', text: '澄んだ結晶の奥に閉じ込められた古い夢の断片を優しく読み解いた。' },
    '嗅覚': { id: 'cavern_sniff', label: '鉱石露の気配たどり', primary: false, deltas: { resourceVitality: 2.8, envStability: 1.6 }, phenomenonId: null, text: 'ひんやりした鉱石の澄んだ匂いから、清らかな結晶脈を探り当てた。' },
    '水泳': { id: 'cavern_swim', label: '地底泉のきらめき', primary: false, deltas: { envStability: 2.4, resourceVitality: 2.0 }, phenomenonId: 'dream_halo', text: '洞窟の澄んだ地下水にそっと触れ、結晶の反射光を揺らめかせた。' },
    '飛行': { id: 'cavern_fly', label: '鍾乳結晶の回廊めぐり', primary: false, deltas: { wildlifeActivity: 2.2, phenomenonTendency: 2.0 }, phenomenonId: 'crystal_resonance', text: '天井の結晶群の間を軽やかに巡り、高い場所の光粒を揺らした。' },
  },
  // 3: 人魚のソーダ湖
  3: {
    '水泳': { id: 'lake_swim', label: '真珠泡のゆらめき泳ぎ', primary: true, deltas: { signature: 3.6, wildlifeActivity: 3.2, envStability: 2.6 }, phenomenonId: 'singing_bubbles', text: '澄んだソーダ水をしなやかに泳ぎ、真珠色の泡の帯が軽やかに舞い上がった。' },
    '歌唱': { id: 'lake_sing', label: '歌う貝殻との二重奏', primary: true, deltas: { signature: 3.8, phenomenonTendency: 3.2, wildlifeActivity: 3.0 }, phenomenonId: 'singing_bubbles', text: '湖畔の貝殻が歌声に呼応し、音符のような泡が水面へ弾け上がった。' },
    '魔法操作': { id: 'lake_magic', label: 'ソーダ泡の光の輪', primary: true, deltas: { magicActivity: 3.0, signature: 2.4, phenomenonTendency: 2.6 }, phenomenonId: 'singing_bubbles', text: '水面の泡に淡い魔力を宿らせ、虹色にきらめく光の泡を浮かべた。' },
    '発光': { id: 'lake_glow', label: '水面下の星影ゆらぎ', primary: false, deltas: { magicActivity: 2.4, dreamEnergy: 2.2 }, phenomenonId: 'dream_halo', text: '湖底の真珠貝が柔らかな光に照らされ、水面が淡く輝いた。' },
    '夢占い': { id: 'lake_divine', label: '水鏡の夢うつし', primary: false, deltas: { dreamEnergy: 2.8, magicActivity: 2.2 }, phenomenonId: 'dream_halo', text: '静かな水鏡に映る夢の波紋から、湖に眠る優しい記憶を感じ取った。' },
    '飛行': { id: 'lake_fly', label: 'しぶき越えの滑空', primary: false, deltas: { wildlifeActivity: 2.4, resourceVitality: 1.8 }, phenomenonId: 'singing_bubbles', text: '水面すれすれを軽やかに飛び、爽やかなソーダの飛沫をきらめかせた。' },
    '嗅覚': { id: 'lake_sniff', label: '爽やかソーダ潮の察知', primary: false, deltas: { resourceVitality: 2.6, envStability: 1.8 }, phenomenonId: null, text: 'はじけるソーダの爽やかな香りから、清らかな湧水ポイントを見つけた。' },
    '怪力': { id: 'lake_strength', label: '珊瑚岩の潮みち整え', primary: false, deltas: { envStability: 2.6, resourceVitality: 2.0 }, phenomenonId: null, text: '浅瀬の丸石をそっと並べ替え、泡が心地よく巡る小さな入り江を整えた。' },
  },
  // 4: 月うさぎの花園
  4: {
    '夢占い': { id: 'moon_divine', label: '月光花の記憶ひらく調べ', primary: true, deltas: { signature: 4.0, dreamEnergy: 3.4, phenomenonTendency: 3.4 }, phenomenonId: 'moonlight_bloom', text: '月光花のつぼみに宿る夢の記憶へそっと寄り添い、銀色の花びらが開いた。' },
    '発光': { id: 'moon_glow', label: '銀月と花の光めぐり', primary: true, deltas: { signature: 3.6, magicActivity: 3.0, phenomenonTendency: 3.0 }, phenomenonId: 'moonlight_bloom', text: '淡い光が花園に満ち、月光花の露が一斉に銀色の輝きを返した。' },
    '歌唱': { id: 'moon_sing', label: '月夜の子守歌ハーモニー', primary: true, deltas: { wildlifeActivity: 3.2, envStability: 2.6, dreamEnergy: 2.4 }, phenomenonId: 'moonlight_bloom', text: '静かな子守歌が花園を包み、月うさぎたちが安心して寄り添ってきた。' },
    '嗅覚': { id: 'moon_sniff', label: '夜香る月露の探索', primary: false, deltas: { resourceVitality: 2.8, signature: 2.4 }, phenomenonId: 'moonlight_bloom', text: '月光花がかすかに放つ銀の香りをたどり、満開に近い花群れを見つけた。' },
    '魔法操作': { id: 'moon_magic', label: '月影の露あつめ', primary: false, deltas: { magicActivity: 3.2, dreamEnergy: 2.4 }, phenomenonId: 'dream_halo', text: '花びらに降りた月光の魔力をそっと巡らせ、花園に淡い光輪を描いた。' },
    '飛行': { id: 'moon_fly', label: '月光粉の夜風めぐり', primary: false, deltas: { signature: 2.4, phenomenonTendency: 2.4 }, phenomenonId: 'moonlight_bloom', text: '花畑の上を静かに舞い、銀色の花粉を花園全体へそっと広げた。' },
    '水泳': { id: 'moon_swim', label: '月映えの泉ゆらし', primary: false, deltas: { envStability: 2.2, dreamEnergy: 2.0 }, phenomenonId: 'dream_halo', text: '花園の小さな月見泉に波紋を描き、澄んだ月影を花々へ反射させた。' },
    '怪力': { id: 'moon_strength', label: '花壇の石灯籠おこし', primary: false, deltas: { envStability: 2.6, resourceVitality: 1.8 }, phenomenonId: null, text: '傾いた小さな石灯籠をやさしく支え直し、花園の並木道が落ち着いた。' },
  },
  // 5: 忘れられた夢の遊園地
  5: {
    '魔法操作': { id: 'park_magic', label: '古い電飾の夢ともし', primary: true, deltas: { signature: 4.0, magicActivity: 3.4, phenomenonTendency: 3.2 }, phenomenonId: 'dream_carousel', text: '眠っていた回転木馬の回路へ柔らかな魔力が巡り、温かい電飾が灯り始めた。' },
    '夢占い': { id: 'park_divine', label: '忘れられた夢の呼び戻し', primary: true, deltas: { dreamEnergy: 3.8, signature: 3.4, phenomenonTendency: 3.0 }, phenomenonId: 'dream_carousel', text: '遊園地に残る懐かしい笑い声の記憶をたどり、夢の循環が息を吹き返した。' },
    '怪力': { id: 'park_strength', label: 'ぜんまい仕掛けのひと押し', primary: true, deltas: { envStability: 3.4, signature: 3.0, wildlifeActivity: 2.2 }, phenomenonId: 'dream_carousel', text: '止まっていたぜんまい歯車をやさしく回すと、広場に心地よい駆動音が響いた。' },
    '歌唱': { id: 'park_sing', label: 'パレード音楽の再演', primary: true, deltas: { wildlifeActivity: 3.4, signature: 3.0, dreamEnergy: 2.4 }, phenomenonId: 'dream_carousel', text: '楽しいパレードの旋律に合わせて、古いオルゴールと電飾が呼応した。' },
    '発光': { id: 'park_glow', label: '星飾りアーチの点灯', primary: false, deltas: { signature: 3.0, phenomenonTendency: 2.8 }, phenomenonId: 'starfall', text: '広場の星飾りが光を受けてきらめき、夜空へ淡い星屑が舞い上がった。' },
    '飛行': { id: 'park_fly', label: '観覧車ゴンドラめぐり', primary: false, deltas: { wildlifeActivity: 2.6, dreamEnergy: 2.2 }, phenomenonId: 'starfall', text: '高いアーチと観覧車の周りを軽やかに巡り、眠っていた星灯りを揺らした。' },
    '嗅覚': { id: 'park_sniff', label: '甘い屋台記憶のたどり', primary: false, deltas: { resourceVitality: 2.8, dreamEnergy: 2.0 }, phenomenonId: null, text: '懐かしい綿あめや星菓子の気配を感じ取り、広場のぬくもりを思い出した。' },
    '水泳': { id: 'park_swim', label: '星屑噴水のさざなみ', primary: false, deltas: { envStability: 2.4, magicActivity: 2.2 }, phenomenonId: 'dream_carousel', text: '止まっていた噴水の水盤に澄んだ波紋を広げ、光の反射が広場を彩った。' },
  },
};

/**
 * Multi-Skill Party Resonance Reactions (when 2+ accompanying pets hold complementary skills in a region).
 */
export const REGION_SYNERGY_REACTIONS = [
  { areaId: 0, skills: ['嗅覚', '発光'], id: 'syn_forest_bloom', label: '砂糖花と星灯りの共鳴', deltas: { signature: 4.5, dreamEnergy: 3.0, phenomenonTendency: 3.5 }, phenomenonId: 'pollen_glimmer', text: '甘い香りの道しるべと淡い光が重なり、森の砂糖花が一斉にきらめいた！' },
  { areaId: 1, skills: ['飛行', '発光'], id: 'syn_clouds_prism', label: '雲海プリズムの虹橋', deltas: { signature: 4.8, magicActivity: 3.2, phenomenonTendency: 3.8 }, phenomenonId: 'cloud_rainbow', text: '雲間を舞う翼とやさしい光が交差し、マシュマロ雲海に鮮やかな虹がかかった！' },
  { areaId: 2, skills: ['発光', '魔法操作'], id: 'syn_cavern_choir', label: '結晶柱のプリズム共鳴', deltas: { signature: 5.0, magicActivity: 4.0, phenomenonTendency: 4.0 }, phenomenonId: 'crystal_resonance', text: '光と魔力調律が響き合い、洞窟の結晶柱全体が美しい和音のように輝いた！' },
  { areaId: 3, skills: ['水泳', '歌唱'], id: 'syn_lake_aria', label: '人魚湖の泡と歌声の円舞', deltas: { signature: 4.8, wildlifeActivity: 4.0, phenomenonTendency: 3.8 }, phenomenonId: 'singing_bubbles', text: '水面の泳ぎと澄んだ歌声が溶け合い、湖いっぱいに音色の泡が舞い上がった！' },
  { areaId: 4, skills: ['夢占い', '発光'], id: 'syn_moon_bloom', label: '月光花の満開共鳴', deltas: { signature: 5.2, dreamEnergy: 4.2, phenomenonTendency: 4.0 }, phenomenonId: 'moonlight_bloom', text: '夢占いの調べと柔らかな光が重なり、銀色の月光花が一面に咲き誇った！' },
  { areaId: 5, skills: ['魔法操作', '歌唱'], id: 'syn_park_parade', label: '夢の遊園地・星屑パレード', deltas: { signature: 5.4, dreamEnergy: 4.4, wildlifeActivity: 3.8 }, phenomenonId: 'dream_carousel', text: '魔力の灯りと楽しい歌声が響き合い、遊園地の回転木馬に星屑が巡り出した！' },
  { areaId: 5, skills: ['魔法操作', '怪力'], id: 'syn_park_clockwork', label: 'ぜんまい仕掛けの光の再起動', deltas: { signature: 5.0, envStability: 4.2, magicActivity: 3.6 }, phenomenonId: 'dream_carousel', text: 'ぜんまいのひと押しと魔力の灯りが重なり、古い遊具たちが穏やかに動き出した！' },
];

export function createInitialEcology(doneAreas = []) {
  return REGION_PROFILES.map((prof) => {
    const restored = doneAreas.includes(prof.id);
    const src = restored ? prof.restoredTarget : prof.base;
    return {
      id: prof.id,
      dreamEnergy: src.dreamEnergy,
      magicActivity: src.magicActivity,
      envStability: src.envStability,
      resourceVitality: src.resourceVitality,
      wildlifeActivity: src.wildlifeActivity,
      phenomenonTendency: src.phenomenonTendency,
      signature: src.signature,
      restored,
      lastUpdatedTick: 0,
      observedPhenomenaCount: 0,
      wildlifeGreetCount: 0,
      observedSkillInteractions: [], // Recorded reaction IDs (YTL-006)
    };
  });
}

export function sanitizeEcology(raw, doneAreas = []) {
  const fresh = createInitialEcology(doneAreas);
  if (!Array.isArray(raw)) return fresh;
  return fresh.map((def, i) => {
    const r = raw[i];
    if (!r || typeof r !== 'object') return def;
    const restored = doneAreas.includes(i);
    return {
      id: i,
      dreamEnergy: clampEco(r.dreamEnergy ?? def.dreamEnergy),
      magicActivity: clampEco(r.magicActivity ?? def.magicActivity),
      envStability: clampEco(r.envStability ?? def.envStability),
      resourceVitality: clampEco(r.resourceVitality ?? def.resourceVitality),
      wildlifeActivity: clampEco(r.wildlifeActivity ?? def.wildlifeActivity),
      phenomenonTendency: clampEco(r.phenomenonTendency ?? def.phenomenonTendency),
      signature: clampEco(r.signature ?? def.signature),
      restored,
      lastUpdatedTick: Math.max(0, Math.floor(Number(r.lastUpdatedTick) || 0)),
      observedPhenomenaCount: Math.max(0, Math.floor(Number(r.observedPhenomenaCount) || 0)),
      wildlifeGreetCount: Math.max(0, Math.floor(Number(r.wildlifeGreetCount) || 0)),
      observedSkillInteractions: Array.isArray(r.observedSkillInteractions)
        ? [...new Set(r.observedSkillInteractions.filter((id) => typeof id === 'string'))].slice(0, 20)
        : [],
    };
  });
}

/**
 * Evaluate accompanying party skills, traits & multi-skill synergies against a region's ecology (YTL-006).
 * Strictly evaluates ALL accompanying pets (up to 3), independent of party slot order!
 * Applies gentle bounded sim-only ecology deltas; NEVER alters Ver.2.1 loot/RP/stats/unlocks.
 */
export function evaluatePartyRegionInteractions(areaId, partyPets, ecologyState, phase = 0, g = null, rng = null) {
  const prof = REGION_PROFILES[areaId];
  const table = REGION_SKILL_INTERACTIONS[areaId];
  if (!prof || !table || !ecologyState || !Array.isArray(partyPets) || !partyPets.length) {
    return null;
  }

  // Canonicalize party order by UID + skill fit so slot ordering [A,B] vs [B,A] gives consistent quality!
  const members = partyPets
    .map((pet) => {
      const sp = species[pet.id];
      const skill = sp?.skill || '';
      const def = table[skill] || null;
      const pers = g?.sim?.pets?.[String(pet.uid)]?.personality || null;
      const traitBoost = pers ? (pers.sensitivity * 0.4 + pers.curiosity * 0.35 + pers.focus * 0.25) : 0.5;
      return {
        pet,
        uid: pet.uid,
        speciesId: pet.id,
        name: pet.name,
        skill,
        attr: sp?.attr || '',
        def,
        primary: Boolean(def?.primary),
        fitScore: (def?.primary ? 1.0 : def ? 0.55 : 0) + traitBoost * 0.35,
      };
    })
    .filter((m) => m.def);

  if (!members.length) return null;

  // Check multi-skill synergy across the whole party (order-invariant!)
  const skillSet = new Set(members.map((m) => m.skill));
  const matchedSynergies = REGION_SYNERGY_REACTIONS.filter(
    (syn) => syn.areaId === areaId && syn.skills.every((sk) => skillSet.has(sk))
  );

  let selected = null;
  let isSynergy = false;
  let activeMembers = [];

  if (matchedSynergies.length > 0) {
    isSynergy = true;
    selected = matchedSynergies[0];
    // Pick the best-fitting pet for each required synergy skill, sorted canonically by skill order then UID
    activeMembers = selected.skills
      .map((sk) =>
        members
          .filter((m) => m.skill === sk)
          .sort((a, b) => b.fitScore - a.fitScore || a.uid - b.uid)[0]
      )
      .filter(Boolean);
  } else {
    // Pick highest fitScore (primary region skill beats secondary), tie-broken deterministically by UID
    const sorted = members.slice().sort((a, b) => b.fitScore - a.fitScore || a.uid - b.uid);
    const lead = sorted[0];
    selected = lead.def;
    activeMembers = [lead];
  }

  // Apply gentle bounded sim-layer ecological resonance (diminishing softly near 100)
  const phaseMult = prof.preferredPhase === phase ? 1.15 : 1.0;
  const appliedDeltas = {};
  for (const [k, rawDelta] of Object.entries(selected.deltas || {})) {
    if (typeof ecologyState[k] !== 'number') continue;
    const before = ecologyState[k];
    const headroom = Math.max(0.15, 1 - before / 105);
    const nextVal = clampEco(before + rawDelta * phaseMult * headroom);
    ecologyState[k] = nextVal;
    appliedDeltas[k] = Math.round((nextVal - before) * 10) / 10;
  }

  if (!Array.isArray(ecologyState.observedSkillInteractions)) {
    ecologyState.observedSkillInteractions = [];
  }
  const isFirstObservation = !ecologyState.observedSkillInteractions.includes(selected.id);
  if (isFirstObservation) {
    ecologyState.observedSkillInteractions.push(selected.id);
    if (ecologyState.observedSkillInteractions.length > 20) {
      ecologyState.observedSkillInteractions.shift();
    }
  }

  const activeUidSet = new Set(activeMembers.map((m) => m.uid));
  const participants = partyPets.map((p) => {
    const isAct = activeUidSet.has(p.uid);
    const role = activeMembers[0]?.uid === p.uid
      ? 'initiator'
      : isAct
        ? 'co_participant'
        : 'observer';
    return {
      uid: p.uid,
      speciesId: p.id,
      name: p.name,
      skill: species[p.id]?.skill || '',
      role,
    };
  });

  const actorNames = activeMembers.map((m) => m.name).join('と');
  const skillsUsed = [...new Set(activeMembers.map((m) => m.skill))];

  return {
    reactionId: selected.id,
    label: selected.label,
    isSynergy,
    isPrimary: isSynergy || Boolean(selected.primary),
    isFirstObservation,
    areaId,
    areaName: prof.name,
    initiatorUid: activeMembers[0]?.uid ?? null,
    activeUids: activeMembers.map((m) => m.uid),
    participants,
    skills: skillsUsed,
    phenomenonId: selected.phenomenonId || null,
    appliedDeltas,
    text: `${actorNames}の${skillsUsed.join('×')}が響き、${selected.text}`,
    shortExtra: selected.label,
  };
}

/**
 * Event-driven ecology step triggered ONLY when formal in-game time (g.tick) advances
 * or a formal region restoration completes.
 * Bounded damped equilibrium guarantees zero runaway oscillation or NaN.
 */
export function updateRegionEcologyOnTick(ecologyList, g, rng = null) {
  if (!Array.isArray(ecologyList) || ecologyList.length !== REGION_PROFILES.length) return;
  const tick = g?.tick || 0;
  const phase = tick % 3;
  const done = g?.done || [];
  const pMod = ECOLOGY_BOUNDS.phaseModifiers[phase] || ECOLOGY_BOUNDS.phaseModifiers[0];

  const prevDream = ecologyList.map((e) => e.dreamEnergy);

  for (let i = 0; i < REGION_PROFILES.length; i++) {
    const prof = REGION_PROFILES[i];
    const st = ecologyList[i];
    st.restored = done.includes(i);
    const target = st.restored ? prof.restoredTarget : prof.base;

    let linkFlow = 0;
    for (const nbId of prof.links) {
      const diff = prevDream[nbId] - prevDream[i];
      if (diff > 0 && (done.includes(nbId) || nbId < i)) {
        linkFlow += diff * ECOLOGY_BOUNDS.circulationRate;
      }
    }
    const harmonyBonus = done.length >= 6 ? 6 : done.length * 0.9;

    const jitter = rng ? (rng.next() - 0.5) * 3.0 : 0;
    const phaseShift = prof.preferredPhase === phase ? 5.5 : (prof.id === 4 && phase === 0 ? -8 : 0);

    const pull = (cur, tgt, extra = 0) => clampEco(cur + (tgt + extra - cur) * 0.28 + jitter * 0.4);

    st.dreamEnergy = pull(st.dreamEnergy, target.dreamEnergy * pMod.dreamEnergy, linkFlow + harmonyBonus);
    st.magicActivity = pull(st.magicActivity, target.magicActivity * pMod.magicActivity, phaseShift + linkFlow * 0.5);
    st.envStability = pull(st.envStability, target.envStability, harmonyBonus * 0.6);
    st.resourceVitality = pull(st.resourceVitality, target.resourceVitality, (st.dreamEnergy - 50) * 0.12);
    st.wildlifeActivity = pull(st.wildlifeActivity, target.wildlifeActivity * pMod.wildlifeActivity, phaseShift * 0.8);
    st.phenomenonTendency = pull(st.phenomenonTendency, target.phenomenonTendency, (st.magicActivity - 50) * 0.22);
    st.signature = pull(st.signature, target.signature, phaseShift + (st.restored ? 4 : 0));
    st.lastUpdatedTick = tick;
  }
}

/**
 * Immediate ecological bloom when a region is formally restored on normal return.
 */
export function applyRegionRestoration(ecologyList, areaId, g) {
  const st = ecologyList?.[areaId];
  const prof = REGION_PROFILES[areaId];
  if (!st || !prof) return null;
  st.restored = true;
  st.dreamEnergy = clampEco(Math.max(st.dreamEnergy + ECOLOGY_BOUNDS.restoredBonus, prof.restoredTarget.dreamEnergy - 4));
  st.magicActivity = clampEco(Math.max(st.magicActivity + 22, prof.restoredTarget.magicActivity - 4));
  st.envStability = clampEco(Math.max(st.envStability + 24, prof.restoredTarget.envStability - 4));
  st.resourceVitality = clampEco(Math.max(st.resourceVitality + 18, prof.restoredTarget.resourceVitality - 4));
  st.wildlifeActivity = clampEco(Math.max(st.wildlifeActivity + 20, prof.restoredTarget.wildlifeActivity - 4));
  st.phenomenonTendency = clampEco(Math.max(st.phenomenonTendency + 20, prof.restoredTarget.phenomenonTendency - 4));
  st.signature = clampEco(prof.restoredTarget.signature);
  st.lastUpdatedTick = g?.tick || st.lastUpdatedTick;

  for (const nbId of prof.links) {
    const nb = ecologyList[nbId];
    if (nb) {
      nb.dreamEnergy = clampEco(nb.dreamEnergy + 8);
      nb.magicActivity = clampEco(nb.magicActivity + 5);
    }
  }
  return st;
}

/**
 * Friendly Japanese descriptive summary for UI integration.
 */
export function describeRegionEcology(ecologyState, phase = 0) {
  if (!ecologyState) return null;
  const prof = REGION_PROFILES[ecologyState.id];
  if (!prof) return null;
  const pKey = phase === 2 ? 'night' : phase === 1 ? 'evening' : 'day';
  const energyLabel =
    ecologyState.dreamEnergy >= 80 ? '豊かに巡っている'
    : ecologyState.dreamEnergy >= 60 ? '穏やかに満ちている'
    : ecologyState.dreamEnergy >= 42 ? '静かに揺らいでいる'
    : '微かに眠っている';
  const wildLabel =
    ecologyState.wildlifeActivity >= 75 ? '活発に集っている'
    : ecologyState.wildlifeActivity >= 50 ? '気ままに過ごしている'
    : '木陰や奥で静かに休んでいる';
  const resourceLabel =
    ecologyState.resourceVitality >= 75 ? 'きらめきが豊か'
    : ecologyState.resourceVitality >= 52 ? '穏やかに息づいている'
    : '静かに力を蓄えている';

  return {
    areaName: prof.name,
    atmosphere: prof.atmosphere[pKey],
    signatureLabel: prof.signatureLabel,
    signatureValue: Math.round(ecologyState.signature),
    energyLabel,
    wildLabel,
    resourceLabel,
    dreamEnergy: Math.round(ecologyState.dreamEnergy),
    magicActivity: Math.round(ecologyState.magicActivity),
    restored: ecologyState.restored,
    observedSkillCount: Array.isArray(ecologyState.observedSkillInteractions) ? ecologyState.observedSkillInteractions.length : 0,
  };
}

/* ==========================================================================
   LIGHTWEIGHT WILDLIFE TOIMEL AGENTS (Expedition Visual Life)
   Fixes YTL-006 wildlife monotony: weighted sampling from each region's formal
   wildlifePool based on phase, restoration, ecology, party skills & seeded RNG.
   Strictly non-combat, non-capturable, separate from formal research unlock.
   ========================================================================== */

const WILD_ACTIONS = ['roam', 'rest', 'observe', 'react_env', 'social'];
const WILD_ACTION_TEXT = {
  roam: 'あたりを気ままに巡っている',
  rest: '心地よさそうにひと休みしている',
  observe: 'ティティたちの様子をそっと眺めている',
  react_env: '地域の夢の光にうっとり反応している',
  social: '近くの仲間と寄り添って挨拶している',
};

export class WildlifeController {
  constructor() {
    this.areaId = null;
    this.agents = [];
    this._seq = 0;
  }

  clear() {
    this.areaId = null;
    this.agents = [];
  }

  /**
   * Populate 1..3 lightweight wildlife agents appropriate for the active region,
   * phase, restoration, and party presence using weighted sampling without replacement.
   * Backward-compatible with legacy signature spawnForRegion(areaId, ecologyState, rng).
   */
  spawnForRegion(areaId, ecologyState, phaseOrRng = 0, maybeRng = null, opts = {}) {
    this.areaId = areaId;
    this.agents = [];
    const prof = REGION_PROFILES[areaId];
    if (!prof) return this.agents;

    let phase = 0;
    let rng = maybeRng;
    if (typeof phaseOrRng === 'number') {
      phase = phaseOrRng;
    } else if (phaseOrRng && typeof phaseOrRng.next === 'function') {
      rng = phaseOrRng;
      phase = 0;
    }

    const partyPets = Array.isArray(opts.partyPets) ? opts.partyPets : [];
    const localRng = rng || new SeededRandom(hashString(`wild:${areaId}:${phase}:${++this._seq}`));
    const actLevel = ecologyState?.wildlifeActivity ?? 50;
    const count = Math.min(
      SIM_LIMITS.maxWildlifeAgents,
      ecologyState?.restored ? 3 : actLevel >= 58 ? 2 : 1
    );

    const pool = prof.wildlifePool.filter((id) => species[id]);
    const zone = prof.roamZone;
    const partyAttrs = new Set(partyPets.map((p) => species[p.id]?.attr).filter(Boolean));
    const partySkills = new Set(partyPets.map((p) => species[p.id]?.skill).filter(Boolean));

    // Weighted sampling without replacement so initial wildlife species vary naturally!
    const remaining = pool.slice();
    const chosenIds = [];
    for (let i = 0; i < count && remaining.length > 0; i++) {
      const picked = localRng.weightedPick(remaining, (spId) => {
        const sp = species[spId];
        let w = 1.0;
        if (phase === 2 && (sp.attr === '星' || sp.attr === '夢' || sp.skill === '発光' || sp.skill === '夢占い')) w += 0.65;
        if (phase === 0 && (sp.attr === '花' || sp.attr === '雲' || sp.skill === '飛行' || sp.skill === '嗅覚')) w += 0.55;
        if (ecologyState?.restored && sp.rarity >= 3) w += 0.5;
        if (partyAttrs.has(sp.attr)) w += 0.35;
        if (partySkills.has('歌唱')) w += 0.25;
        return w;
      }) || remaining[0];
      chosenIds.push(picked);
      const idx = remaining.indexOf(picked);
      if (idx >= 0) remaining.splice(idx, 1);
    }

    for (let i = 0; i < chosenIds.length; i++) {
      const spId = chosenIds[i];
      const sp = species[spId];
      const x = localRng.range(zone.minX + 30, zone.maxX - 30);
      const y = localRng.range(zone.minY + 25, zone.maxY - 25);
      this.agents.push({
        id: `wild_${areaId}_${++this._seq}`,
        speciesId: spId,
        name: sp.name,
        skill: sp.skill,
        attr: sp.attr,
        x, y,
        tx: x, ty: y,
        facing: localRng.next() < 0.5 ? -1 : 1,
        action: i === 0 ? 'observe' : 'roam',
        actionUntil: 4 + localRng.range(1, 4),
        greeted: false,
        mood: 'calm',
        moodUntil: 0,
        phaseOffset: localRng.range(0, Math.PI * 2),
      });
    }
    return this.agents;
  }

  step(dtSec, simTime, ecologyState, rng) {
    if (!this.agents.length || this.areaId === null) return;
    const prof = REGION_PROFILES[this.areaId];
    if (!prof) return;
    const zone = prof.roamZone;

    for (const w of this.agents) {
      if (w.moodUntil > 0 && simTime >= w.moodUntil) {
        w.mood = 'calm';
        w.moodUntil = 0;
      }
      if (simTime >= w.actionUntil) {
        const nextAct = rng.pick(WILD_ACTIONS);
        w.action = nextAct;
        w.actionUntil = simTime + rng.range(4.5, 8.5);
        if (nextAct === 'roam' || nextAct === 'react_env') {
          w.tx = rng.range(zone.minX + 24, zone.maxX - 24);
          w.ty = rng.range(zone.minY + 20, zone.maxY - 20);
        } else if (nextAct === 'social' && this.agents.length > 1) {
          const other = this.agents.find((o) => o.id !== w.id);
          if (other) {
            w.tx = Math.min(zone.maxX - 20, Math.max(zone.minX + 20, other.x + (w.x < other.x ? -42 : 42)));
            w.ty = other.y;
          }
        }
      }

      if (w.action === 'roam' || w.action === 'social' || w.action === 'react_env') {
        const dx = w.tx - w.x;
        const dy = w.ty - w.y;
        const d = Math.hypot(dx, dy);
        if (d > 5) {
          const spd = w.skill === '飛行' ? 38 : 26;
          w.x += (dx / d) * spd * dtSec;
          w.y += (dy / d) * spd * dtSec;
          w.facing = dx < 0 ? -1 : 1;
        }
      }
    }
  }

  /**
   * Non-combat player interaction with a wildlife Toimel (evaluates ALL party pets, not leader-only!).
   * Strictly visual & memory-recording; never captures or grants formal loot/progress.
   */
  interact(wildId, partyPets, simTime) {
    const w = this.agents.find((a) => a.id === wildId);
    if (!w) return null;
    w.greeted = true;
    w.mood = 'happy';
    w.moodUntil = simTime + 6.0;
    w.action = 'observe';
    w.actionUntil = simTime + 5.0;

    const list = Array.isArray(partyPets) ? partyPets : [];
    const sameAttrPet = list.find((p) => species[p.id]?.attr === w.attr) || null;
    const singerPet = list.find((p) => species[p.id]?.skill === '歌唱') || null;
    const responder = sameAttrPet || singerPet || list[0] || null;

    let text = '';
    if (sameAttrPet) {
      text = `野生の${w.name}が、同じ${w.attr}の気配を持つ${sameAttrPet.name}へ嬉しそうに挨拶を返した！`;
    } else if (singerPet) {
      text = `${singerPet.name}のやさしい歌声に安心して、野生の${w.name}がそばで${w.skill}の小さな光を見せてくれた！`;
    } else if (responder) {
      text = `野生の${w.name}が${responder.name}と見つめ合い、${w.skill}の小さな光を見せてくれた。`;
    } else {
      text = `野生の${w.name}がこちらに気づき、穏やかに微笑むように揺れている。`;
    }

    return {
      wild: w,
      text,
      actionLabel: WILD_ACTION_TEXT[w.action] || '穏やかに過ごしている',
      sameAttr: Boolean(sameAttrPet),
      responderUid: responder?.uid ?? null,
    };
  }
}
