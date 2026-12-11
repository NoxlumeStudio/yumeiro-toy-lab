/* ==========================================================================
   YUMEIRO TOY LAB Ver.3.0 — Species Baseline & Individual Personality Model
   Separates species-wide traits (32 formal species) from individual traits.
   ========================================================================== */

import { species } from '../data.mjs';
import { SeededRandom, hashString } from './simulation-clock.mjs';

export const PERSONALITY_KEYS = [
  'curiosity',    // 好奇心
  'sociability',  // 社交性
  'activity',     // 活発性
  'caution',      // 慎重性
  'affection',    // 甘えん坊度
  'focus',        // 集中力
  'sensitivity',  // 感受性
  'independence', // 自立性
];

export const PERSONALITY_JA = {
  curiosity: '好奇心',
  sociability: '社交性',
  activity: '活発性',
  caution: '慎重性',
  affection: '甘えん坊',
  focus: '集中力',
  sensitivity: '感受性',
  independence: '自立性',
};

const clamp01 = (v) => Math.round(Math.min(0.95, Math.max(0.08, v)) * 1000) / 1000;

/**
 * Derive species baseline personality vector from formal master data
 * (attr, skill, personality text, behaviorTendencies, base stats).
 */
export function getSpeciesBaseline(speciesId) {
  const s = species[speciesId];
  const base = {
    curiosity: 0.50,
    sociability: 0.50,
    activity: 0.50,
    caution: 0.46,
    affection: 0.52,
    focus: 0.50,
    sensitivity: 0.52,
    independence: 0.46,
  };
  if (!s) return base;

  // Attribute baseline influence
  const attrMod = {
    '星': { curiosity: 0.12, sensitivity: 0.10, focus: 0.06 },
    '雲': { activity: 0.14, sociability: 0.08, caution: -0.06 },
    '夢': { sensitivity: 0.14, affection: 0.08, activity: -0.05 },
    '水': { focus: 0.10, sensitivity: 0.10, caution: 0.06 },
    '花': { sociability: 0.10, affection: 0.12, caution: 0.04 },
    '結晶': { focus: 0.14, independence: 0.10, curiosity: 0.08 },
  }[s.attr];
  if (attrMod) {
    for (const [k, d] of Object.entries(attrMod)) base[k] += d;
  }

  // Skill baseline influence
  const skillMod = {
    '発光': { curiosity: 0.08, sensitivity: 0.08 },
    '飛行': { activity: 0.14, independence: 0.06 },
    '水泳': { activity: 0.06, focus: 0.08 },
    '嗅覚': { curiosity: 0.14, caution: 0.06 },
    '魔法操作': { focus: 0.14, curiosity: 0.08 },
    '歌唱': { sociability: 0.14, sensitivity: 0.12 },
    '怪力': { activity: 0.10, independence: 0.08, caution: -0.06 },
    '夢占い': { sensitivity: 0.16, focus: 0.10, independence: 0.08 },
  }[s.skill];
  if (skillMod) {
    for (const [k, d] of Object.entries(skillMod)) base[k] += d;
  }

  // Keyword cues from formal personality string & behaviorTendencies
  const text = `${s.personality || ''} ${(s.behaviorTendencies || []).join(' ')}`;
  if (/好奇心|探求|興味|調査/.test(text)) base.curiosity += 0.10;
  if (/活発|元気|跳ね|遊び|追いかけ/.test(text)) base.activity += 0.10;
  if (/人懐っこ|社交|世話好き|仲間/.test(text)) base.sociability += 0.10;
  if (/臆病|慎重|控えめ|静か|照れ/.test(text)) base.caution += 0.12;
  if (/甘え|主人公|寄り添/.test(text)) base.affection += 0.12;
  if (/穏やか|のんびり|眠|マイペース/.test(text)) { base.activity -= 0.10; base.focus += 0.06; }
  if (/気高|誇り|孤高|独立|自立/.test(text)) base.independence += 0.12;
  if (/夢|光|歌|星|月/.test(text)) base.sensitivity += 0.08;

  for (const k of PERSONALITY_KEYS) base[k] = clamp01(base[k]);
  return base;
}

/**
 * Determine species-faithful locomotion & native skill behavior profile (Section 29).
 * Prevents contradictions like non-flying species freely flying in mid-air.
 */
export function getSpeciesLocomotion(speciesId) {
  const s = species[speciesId];
  if (!s) return { mode: 'walk', speed: 46, bobAmp: 3, canAirHover: false, skillAction: 'observe' };

  const text = `${s.appearance || ''} ${s.ecology || ''} ${(s.behaviorTendencies || []).join(' ')}`;
  const skill = s.skill;

  if (skill === '飛行') {
    return { mode: 'fly', speed: 62, bobAmp: 7, canAirHover: true, skillAction: 'skill_fly' };
  }
  if (s.attr === '夢' && /浮遊|漂|雲|星屑/.test(text)) {
    return { mode: 'float', speed: 48, bobAmp: 5.5, canAirHover: true, skillAction: skillToAction(skill) };
  }
  if (skill === '水泳') {
    return { mode: 'swim_edge', speed: 44, bobAmp: 3.5, canAirHover: false, skillAction: 'skill_swim' };
  }
  if (/うさぎ|小犬|子猫|跳/.test(text)) {
    return { mode: 'hop', speed: 52, bobAmp: 6.5, canAirHover: false, skillAction: skillToAction(skill) };
  }
  return { mode: 'walk', speed: 44, bobAmp: 3.2, canAirHover: false, skillAction: skillToAction(skill) };
}

export function skillToAction(skill) {
  return ({
    '発光': 'skill_glow',
    '飛行': 'skill_fly',
    '水泳': 'skill_swim',
    '嗅覚': 'skill_sniff',
    '魔法操作': 'skill_magic',
    '歌唱': 'skill_sing',
    '怪力': 'skill_strength',
    '夢占い': 'skill_divine',
  })[skill] || 'observe';
}

/**
 * Generate a deterministic individual personality for a Toimel instance.
 * Preserves species identity while guaranteeing individual differences even within the same species.
 */
export function generateIndividualPersonality(speciesId, uid, rng = null) {
  const baseline = getSpeciesBaseline(speciesId);
  const localRng = rng
    ? rng.fork(hashString(`pers:${speciesId}:${uid}`))
    : new SeededRandom(hashString(`pers:${speciesId}:${uid}`));

  const traits = {};
  for (const k of PERSONALITY_KEYS) {
    // Centered triangular variance in [-0.20, +0.20] so individuals vary noticeably yet stay true to species
    const delta = ((localRng.next() + localRng.next()) - 1) * 0.21;
    traits[k] = clamp01(baseline[k] + delta);
  }
  return traits;
}

/**
 * Derive friendly, storybook Japanese personality labels (Section 14) instead of dumping raw numbers.
 */
export function derivePersonalitySummary(traits, speciesId) {
  if (!traits) {
    return {
      primary: 'おっとり',
      tags: ['おっとり', '夢見がち'],
      blurb: '静かに研究所の光を眺めるのが好き。',
      preferredActionLabel: '周囲を見渡す',
    };
  }

  const candidates = [
    { label: '好奇心旺盛', score: traits.curiosity * 1.15 - traits.caution * 0.15, blurb: '知らないものを見つけると目を輝かせて近づく。', action: '気になる場所を調べる' },
    { label: '社交的', score: traits.sociability * 1.12 - traits.independence * 0.15, blurb: '仲間と一緒に過ごす時間を何より楽しむ。', action: '仲間と挨拶・おしゃべり' },
    { label: '遊び好き', score: traits.activity * 1.05 + traits.curiosity * 0.15, blurb: '元気いっぱいに動き回って遊びを誘う。', action: '跳ねたり玩具で遊ぶ' },
    { label: 'おっとり', score: (1 - traits.activity) * 0.92 + traits.focus * 0.2, blurb: 'ゆったりとした歩調で穏やかに過ごす。', action: 'クッションでのんびり休む' },
    { label: '甘えん坊', score: traits.affection * 1.15 - traits.independence * 0.1, blurb: 'ティティのそばにいると安心して表情がやわらぐ。', action: 'ティティの近くへ寄り添う' },
    { label: '慎重', score: traits.caution * 1.15, blurb: 'まずは遠くからよく観察して確かめるタイプ。', action: '静かに周囲を見守る' },
    { label: 'マイペース', score: traits.independence * 1.12 + traits.focus * 0.12, blurb: '自分のリズムを大切に、お気に入りの時間を楽しむ。', action: 'ひとりでお気に入りの場所を満喫' },
    { label: '夢見がち', score: traits.sensitivity * 1.14, blurb: '光や音、魔法のきらめきにうっとり心を奪われる。', action: '光や魔法現象に見とれる' },
    { label: '集中派', score: traits.focus * 1.12, blurb: '一度興味を持つとじっくり時間をかけて取り組む。', action: '装置や玩具をじっくり観察' },
  ];

  candidates.sort((a, b) => b.score - a.score);
  const top = candidates[0];
  const second = candidates[1];
  const sp = species[speciesId];

  return {
    primary: top.label,
    tags: [top.label, second.label],
    blurb: top.blurb,
    preferredActionLabel: top.action,
    speciesHint: sp ? `${sp.attr}の記憶・${sp.skill}` : '',
  };
}

/**
 * Validate/sanitize saved personality object.
 */
export function sanitizePersonality(raw, speciesId, uid, rng) {
  if (!raw || typeof raw !== 'object') return generateIndividualPersonality(speciesId, uid, rng);
  const baseline = getSpeciesBaseline(speciesId);
  const clean = {};
  for (const k of PERSONALITY_KEYS) {
    const v = Number(raw[k]);
    clean[k] = Number.isFinite(v) ? clamp01(v) : baseline[k];
  }
  return clean;
}
