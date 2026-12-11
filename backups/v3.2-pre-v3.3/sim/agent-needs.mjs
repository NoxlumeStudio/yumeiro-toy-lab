/* ==========================================================================
   YUMEIRO TOY LAB Ver.3.0 — Action Needs & Emotion Derivation System
   Gentle internal motivations only — zero penalties, illness, or decay harm.
   ========================================================================== */

import { NEED_RATES } from './simulation-config.mjs';
import { SeededRandom, hashString } from './simulation-clock.mjs';

export const NEED_KEYS = ['rest', 'play', 'social', 'affection', 'explore', 'magic', 'comfort'];

export const EMOTIONS = {
  calm:      { id: 'calm',      label: '穏やか',   symbol: '✦',  tone: '#ead2a4' },
  happy:     { id: 'happy',     label: '楽しい',   symbol: '♪',  tone: '#ffd58e' },
  excited:   { id: 'excited',   label: 'わくわく', symbol: '★',  tone: '#ffbe7d' },
  sleepy:    { id: 'sleepy',    label: '眠たい',   symbol: 'zZ', tone: '#c8b8f5' },
  cozy:      { id: 'cozy',      label: '安心',     symbol: '♥',  tone: '#f5a8c8' },
  surprised: { id: 'surprised', label: '驚き',     symbol: '！', tone: '#ffe68a' },
  shy:       { id: 'shy',       label: '照れ',     symbol: '✿',  tone: '#f6b3cf' },
  curious:   { id: 'curious',   label: '好奇心',   symbol: '？', tone: '#9ce6d4' },
  focused:   { id: 'focused',   label: '集中',     symbol: '◈',  tone: '#b9d6ff' },
};

const clampNeed = (v) => Math.round(Math.min(NEED_RATES.maxValue, Math.max(NEED_RATES.minValue, v)) * 10) / 10;

export function createInitialNeeds(uid, rng = null) {
  const localRng = rng
    ? rng.fork(hashString(`needs:${uid}`))
    : new SeededRandom(hashString(`needs:${uid}`));
  const needs = {};
  for (const k of NEED_KEYS) {
    needs[k] = clampNeed(localRng.range(NEED_RATES.initialMin, NEED_RATES.initialMax));
  }
  return needs;
}

export function sanitizeNeeds(raw, uid, rng = null) {
  if (!raw || typeof raw !== 'object') return createInitialNeeds(uid, rng);
  const fallback = createInitialNeeds(uid, rng);
  const clean = {};
  for (const k of NEED_KEYS) {
    const v = Number(raw[k]);
    clean[k] = Number.isFinite(v) ? clampNeed(v) : fallback[k];
  }
  return clean;
}

/**
 * Gently drift needs over simulation seconds.
 * Modulated subtly by personality & time phase (e.g. rest dips gently at night).
 */
export function tickNeeds(needs, personality, dtSec, phase = 0) {
  if (!needs || dtSec <= 0) return;
  const p = personality || {};
  const nightRestFactor = phase === 2 ? 1.35 : phase === 1 ? 1.08 : 0.85;
  const nightMagicFactor = phase === 2 ? 1.25 : 1.0;

  needs.rest = clampNeed(needs.rest + NEED_RATES.driftPerSec.rest * dtSec * nightRestFactor * (1.15 - (p.activity ?? 0.5) * 0.25));
  needs.play = clampNeed(needs.play + NEED_RATES.driftPerSec.play * dtSec * (0.75 + (p.activity ?? 0.5) * 0.55));
  needs.social = clampNeed(needs.social + NEED_RATES.driftPerSec.social * dtSec * (0.7 + (p.sociability ?? 0.5) * 0.65));
  needs.affection = clampNeed(needs.affection + NEED_RATES.driftPerSec.affection * dtSec * (0.65 + (p.affection ?? 0.5) * 0.7));
  needs.explore = clampNeed(needs.explore + NEED_RATES.driftPerSec.explore * dtSec * (0.7 + (p.curiosity ?? 0.5) * 0.65));
  needs.magic = clampNeed(needs.magic + NEED_RATES.driftPerSec.magic * dtSec * nightMagicFactor * (0.75 + (p.sensitivity ?? 0.5) * 0.5));
  needs.comfort = clampNeed(needs.comfort + NEED_RATES.driftPerSec.comfort * dtSec * (0.75 + (p.caution ?? 0.5) * 0.45));
}

/**
 * Satisfy one or more needs from an autonomous action or interaction.
 */
export function satisfyNeeds(needs, deltas) {
  if (!needs || !deltas) return;
  for (const [k, delta] of Object.entries(deltas)) {
    if (k in needs && Number.isFinite(delta)) {
      needs[k] = clampNeed(needs[k] + delta);
    }
  }
}

/**
 * Compute need urgency (0..1, higher = more eager to satisfy that need).
 */
export function needUrgency(needs, key) {
  const val = needs?.[key] ?? 65;
  return Math.max(0, Math.min(1, (100 - val) / (100 - NEED_RATES.minValue)));
}

/**
 * Derive transient emotional state from personality, needs, active impulse, action & environment.
 * Always gentle, naturally returning to calm/cozy — never stuck in distress.
 */
export function deriveEmotion(agent, simTime = 0, envContext = {}) {
  // Active short-lived impulse (e.g., greeted by Titi, magic phenomenon, friend play)
  if (agent.emotionImpulse && agent.emotionImpulse.until > simTime) {
    return EMOTIONS[agent.emotionImpulse.id] || EMOTIONS.calm;
  }

  const n = agent.needs;
  const p = agent.personality;
  const act = agent.currentAction?.type || 'idle';

  if (agent.fsmState === 'SLEEPING' || act === 'sleep' || n.rest < 28) {
    return EMOTIONS.sleepy;
  }
  if (act === 'rest' || act === 'sit' || act === 'co_rest') {
    return EMOTIONS.cozy;
  }
  if (act === 'play_toy' || act === 'hop' || act === 'social_play' || act === 'chase' || act === 'skill_sing') {
    return (p?.activity ?? 0.5) > 0.58 ? EMOTIONS.excited : EMOTIONS.happy;
  }
  if (act === 'approach_titi' || act === 'snuggle' || act === 'social_greet') {
    return (p?.caution ?? 0.5) > 0.65 && (agent.emotionSeed ?? 0) > 0.5 ? EMOTIONS.shy : EMOTIONS.cozy;
  }
  if (act === 'inspect_object' || act === 'explore_spot' || act === 'skill_sniff' || act === 'observe_friend') {
    return (p?.focus ?? 0.5) > 0.62 ? EMOTIONS.focused : EMOTIONS.curious;
  }
  if (act === 'skill_magic' || act === 'skill_glow' || act === 'skill_divine' || act === 'watch_phenomenon') {
    return envContext.hasPhenomenon ? EMOTIONS.excited : EMOTIONS.focused;
  }

  // Ambient baseline mood
  if (n.comfort > 78 && n.rest > 65) return EMOTIONS.cozy;
  if (n.explore < 38 && (p?.curiosity ?? 0.5) > 0.55) return EMOTIONS.curious;
  if (n.play < 38 && (p?.activity ?? 0.5) > 0.55) return EMOTIONS.excited;
  return EMOTIONS.calm;
}

export function setEmotionImpulse(agent, emotionId, simTime, durationSec = 5.0) {
  if (!EMOTIONS[emotionId]) return;
  agent.emotionImpulse = { id: emotionId, until: simTime + durationSec };
}
