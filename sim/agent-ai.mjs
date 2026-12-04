/* ==========================================================================
   YUMEIRO TOY LAB Ver.3.0.1 — Utility AI & Finite State Machine
   Fixes YTL-005 (individual episodic memory recall influencing Utility AI
   independently from aggregated experience) and prevents social_play monotony.
   Links social milestones & first meetings to Persistent Event Ledger (YTL-004).
   ========================================================================== */

import { species } from '../data.mjs';
import { UTILITY_WEIGHTS, STAGE_LOGICAL } from './simulation-config.mjs';
import { needUrgency, satisfyNeeds, setEmotionImpulse, deriveEmotion } from './agent-needs.mjs';
import {
  experienceBias,
  recallContextualMemory,
  formatMemoryCue,
  addExperience,
  recordMemory,
} from './agent-memory.mjs';
import { recordPersistentEvent } from './simulation-events.mjs';
import {
  LAB_OBJECT_MAP,
  dist,
  clampToWalkable,
  findWaypointPath,
  stepSteering,
} from './environment-objects.mjs';

export const FSM = Object.freeze({
  IDLE: 'IDLE',
  PREPARE_MOVE: 'PREPARE_MOVE',
  MOVING: 'MOVING',
  INSPECT_TARGET: 'INSPECT_TARGET',
  INTERACT_START: 'INTERACT_START',
  INTERACTING: 'INTERACTING',
  FINISH: 'FINISH',
  RESTING: 'RESTING',
  SLEEPING: 'SLEEPING',
  INTERRUPTED: 'INTERRUPTED',
});

export const ACTION_LABELS = {
  idle: 'のんびり周囲を眺めている',
  look_around: 'きょろきょろ見渡している',
  wander: '工房を気ままに散歩中',
  sit: 'ちょこんと座ってひと休み',
  rest: 'ゆっくり体を休めている',
  sleep: 'すやすや夢を見ている',
  inspect_object: '気になる小物を調べている',
  explore_spot: '光や景色を観察している',
  observe_dome: 'ガラスドームをのぞいている',
  play_toy: 'おもちゃで楽しく遊んでいる',
  hop: 'うれしそうに跳ねている',
  approach_titi: 'ティティのそばへ寄り添っている',
  snuggle: '安心した様子で寄り添っている',
  social_greet: '仲間に挨拶している',
  social_play: '仲間と一緒に遊んでいる',
  co_rest: '仲間と並んで休んでいる',
  observe_friend: '仲間の様子をそっと見ている',
  watch_phenomenon: '魔法のきらめきに見とれている',
  skill_glow: 'やさしい光を灯している',
  skill_fly: 'ふわっと宙を舞っている',
  skill_sing: '小さな子守歌を奏でている',
  skill_magic: 'ふしぎな魔力を巡らせている',
  skill_sniff: '甘い香りをたどって調査中',
  skill_swim: '水辺の夢を思い浮かべている',
  skill_strength: '小物をよいしょと整えている',
  skill_divine: '静かに夢占いをしている',
};

const ACTION_NEED_MAP = {
  idle: { comfort: 4, rest: 4 },
  look_around: { explore: 6 },
  wander: { explore: 14, play: 8 },
  sit: { rest: 14, comfort: 12 },
  rest: { rest: 24, comfort: 18 },
  sleep: { rest: 38, comfort: 22 },
  inspect_object: { explore: 22, magic: 10 },
  explore_spot: { explore: 20, comfort: 12 },
  observe_dome: { comfort: 18, magic: 12 },
  play_toy: { play: 26, explore: 10 },
  hop: { play: 18 },
  approach_titi: { affection: 28, comfort: 18 },
  snuggle: { affection: 24, comfort: 22 },
  social_greet: { social: 22, comfort: 14 },
  social_play: { social: 19, play: 18 },
  co_rest: { social: 18, rest: 24, comfort: 24 },
  observe_friend: { social: 15, explore: 16 },
  watch_phenomenon: { magic: 24, explore: 16, comfort: 12 },
  skill_glow: { magic: 22, explore: 10 },
  skill_fly: { play: 20, magic: 14 },
  skill_sing: { social: 18, play: 14, comfort: 14 },
  skill_magic: { magic: 28, explore: 12 },
  skill_sniff: { explore: 24 },
  skill_swim: { comfort: 18, magic: 14 },
  skill_strength: { play: 20, explore: 12 },
  skill_divine: { magic: 26, comfort: 14 },
};

const ACTION_TRAIT_FIT = {
  idle: (p) => (1 - p.activity) * 0.6 + p.independence * 0.4,
  look_around: (p) => p.curiosity * 0.55 + p.caution * 0.45,
  wander: (p) => p.activity * 0.55 + p.curiosity * 0.45,
  sit: (p) => (1 - p.activity) * 0.6 + p.caution * 0.4,
  rest: (p) => (1 - p.activity) * 0.7 + p.focus * 0.3,
  sleep: (p) => (1 - p.activity) * 0.75 + p.sensitivity * 0.25,
  inspect_object: (p) => p.curiosity * 0.6 + p.focus * 0.4,
  explore_spot: (p) => p.curiosity * 0.55 + p.sensitivity * 0.45,
  observe_dome: (p) => p.sensitivity * 0.55 + p.affection * 0.45,
  play_toy: (p) => p.activity * 0.65 + p.curiosity * 0.35,
  hop: (p) => p.activity * 0.8 + p.sociability * 0.2,
  approach_titi: (p) => p.affection * 0.75 + p.sociability * 0.25,
  snuggle: (p) => p.affection * 0.65 + p.caution * 0.35,
  social_greet: (p) => p.sociability * 0.7 + (1 - p.independence) * 0.3,
  social_play: (p) => p.sociability * 0.52 + p.activity * 0.48,
  co_rest: (p) => p.sociability * 0.4 + (1 - p.activity) * 0.35 + p.affection * 0.25,
  observe_friend: (p) => p.caution * 0.5 + p.curiosity * 0.5,
  watch_phenomenon: (p) => p.sensitivity * 0.6 + p.curiosity * 0.4,
  skill_glow: (p) => p.sensitivity * 0.6 + p.curiosity * 0.4,
  skill_fly: (p) => p.activity * 0.7 + p.independence * 0.3,
  skill_sing: (p) => p.sociability * 0.55 + p.sensitivity * 0.45,
  skill_magic: (p) => p.focus * 0.6 + p.sensitivity * 0.4,
  skill_sniff: (p) => p.curiosity * 0.7 + p.focus * 0.3,
  skill_swim: (p) => p.sensitivity * 0.55 + p.focus * 0.45,
  skill_strength: (p) => p.activity * 0.6 + p.independence * 0.4,
  skill_divine: (p) => p.sensitivity * 0.65 + p.focus * 0.35,
};

/**
 * Generate all valid candidate actions for a workshop agent, score each using
 * the Utility AI function (with distinct Experience Bias + Episodic Memory Recall),
 * and pick via weighted top-K softmax.
 */
export function evaluateCandidates(agent, ctx) {
  const { envManager, socialGraph, phase, simTime, rng } = ctx;
  const p = agent.personality;
  const n = agent.needs;
  const sp = species[agent.speciesId];
  const candidates = [];
  const recentTypes = Array.isArray(agent.recentActionTypes) ? agent.recentActionTypes : [];

  const onCooldown = (key) => (agent.cooldowns?.[key] || 0) > simTime;

  const scoreCandidate = (cand) => {
    const needMap = cand.satisfies || ACTION_NEED_MAP[cand.type] || { comfort: 8 };
    // 1. Need satisfaction score
    let needScore = 0;
    for (const [nk, gain] of Object.entries(needMap)) {
      needScore += needUrgency(n, nk) * (gain / 26);
    }
    needScore = Math.min(1.15, needScore / Math.max(1, Object.keys(needMap).length * 0.75));

    // 2. Personality suitability
    const persScore = ACTION_TRAIT_FIT[cand.type] ? ACTION_TRAIT_FIT[cand.type](p) : 0.5;

    // 3. Species skill aptitude
    let skillScore = 0.2;
    if (cand.type === agent.locomotion?.skillAction) skillScore = 0.95;
    else if (cand.objectId && LAB_OBJECT_MAP[cand.objectId]?.preferredSkills?.includes(sp?.skill)) skillScore = 0.8;
    else if (cand.type === 'watch_phenomenon' && (sp?.attr === '星' || sp?.attr === '夢')) skillScore = 0.75;

    // 4. Social relationship factor
    let socialScore = 0.15;
    if (cand.partnerUid) {
      socialScore = 0.3 + socialGraph.affinityScore(agent.uid, cand.partnerUid) * 0.6;
    } else if (cand.objectId === 'titi_spot') {
      socialScore = 0.35 + Math.min(0.65, (agent.petBond || 2) / 100 + p.affection * 0.35);
    }

    // 5. Environment & Time-of-day suitability
    let envScore = 0.5;
    if (phase === 2 && (cand.type === 'sleep' || cand.type === 'rest' || cand.type === 'skill_glow' || cand.type === 'skill_divine')) {
      envScore = 0.92;
    } else if (phase === 0 && (cand.type === 'wander' || cand.type === 'play_toy' || cand.type === 'explore_spot' || cand.type === 'inspect_object')) {
      envScore = 0.82;
    } else if (cand.phenomenonId) {
      envScore = 0.95;
    }

    // 6a. Aggregated Experience bias (bounded at experienceCap)
    let expBias = experienceBias(agent.experience, 'actions', cand.type) * 0.55;
    if (cand.objectId) expBias += experienceBias(agent.experience, 'objects', cand.objectId);
    if (cand.partnerUid) expBias += experienceBias(agent.experience, 'friends', String(cand.partnerUid)) * 0.7;
    if (cand.objectId === 'titi_spot') expBias += experienceBias(agent.experience, 'titi', 'titi');
    expBias = Math.min(UTILITY_WEIGHTS.experienceCap, expBias);

    // 6b. Individual Episodic Memory Recall bonus (YTL-005, completely distinct from experienceBias!)
    const recall = recallContextualMemory(agent.memory, cand, {
      simTime,
      cooldowns: agent.memoryRecallCooldowns,
      speciesSkill: sp?.skill || null,
    });
    const memRecallBias = recall.bonus;

    // 7. Distance penalty (gentle preference for reachable nearby targets)
    const d = cand.target ? dist(agent.x, agent.y, cand.target.x, cand.target.y) : 0;
    const distScore = Math.max(0.22, 1 - d / 700);

    // 8. Continuity / Hysteresis, Anti-repetition & Recent-action diversity damping
    let continuity = 0;
    if (agent.currentAction?.key === cand.key && agent.fsmState === FSM.INTERACTING) {
      continuity += UTILITY_WEIGHTS.continuityBonus;
    }
    if (agent.lastActionKey === cand.key) {
      continuity -= UTILITY_WEIGHTS.sameActionPenalty;
    }
    const recentRepeatCount = recentTypes.filter((t) => t === cand.type).length;
    if (recentRepeatCount > 0) {
      continuity -= Math.min(0.24, recentRepeatCount * UTILITY_WEIGHTS.recentActionDecay);
    }

    // 9. Small deterministic jitter
    const jitter = (rng.next() - 0.5) * 2 * UTILITY_WEIGHTS.randomJitter;

    const total =
      needScore * UTILITY_WEIGHTS.need +
      persScore * UTILITY_WEIGHTS.personality +
      skillScore * UTILITY_WEIGHTS.speciesSkill +
      socialScore * UTILITY_WEIGHTS.social +
      envScore * UTILITY_WEIGHTS.environment +
      expBias +
      memRecallBias +
      distScore * UTILITY_WEIGHTS.distance +
      continuity +
      jitter;

    return {
      ...cand,
      recalledMemory: recall.memory,
      recalledMemoryKey: recall.recallKey,
      recalledReason: recall.reason,
      score: Math.round(Math.max(0.01, total) * 1000) / 1000,
      breakdown: {
        need: Math.round(needScore * 100) / 100,
        pers: Math.round(persScore * 100) / 100,
        skill: Math.round(skillScore * 100) / 100,
        social: Math.round(socialScore * 100) / 100,
        exp: Math.round(expBias * 1000) / 1000,
        mem: Math.round(memRecallBias * 1000) / 1000,
      },
    };
  };

  // --- Basic autonomous actions (always valid safe fallbacks) ---
  candidates.push({
    key: 'look_around',
    type: 'look_around',
    durationSec: 4.5 + p.focus * 2.5,
  });

  if (!onCooldown('wander')) {
    const b = agent.locomotion?.canAirHover ? STAGE_LOGICAL.airBounds : STAGE_LOGICAL.walkBounds;
    const wx = rng.range(b.minX + 24, b.maxX - 24);
    const wy = rng.range(b.minY + 10, b.maxY - 12);
    candidates.push({
      key: 'wander',
      type: 'wander',
      target: clampToWalkable(wx, wy, agent.locomotion?.canAirHover),
      durationSec: 4.0 + p.activity * 2.0,
    });
  }

  candidates.push({
    key: 'sit',
    type: 'sit',
    durationSec: 5.2 + (1 - p.activity) * 3.0,
  });

  if (n.rest < 58 || phase === 2) {
    candidates.push({
      key: 'sleep',
      type: 'sleep',
      durationSec: 7.5 + (1 - p.activity) * 4.0,
    });
  }

  if (!onCooldown('hop') && p.activity > 0.35) {
    candidates.push({
      key: 'hop',
      type: 'hop',
      durationSec: 4.2 + p.activity * 1.8,
    });
  }

  // --- Species-specific native skill action ---
  const skillAct = agent.locomotion?.skillAction;
  if (skillAct && skillAct !== 'observe' && !onCooldown(skillAct)) {
    candidates.push({
      key: skillAct,
      type: skillAct,
      durationSec: 5.2 + p.focus * 2.6,
    });
  }

  // --- Environment Object Affordances (all perceived available workshop objects) ---
  const perceivedObjs = agent.perception?.nearbyObjects || [];
  for (const entry of perceivedObjs) {
    const obj = entry.obj;
    if (!envManager.isAvailable(obj.id, agent.uid, simTime)) continue;
    if (onCooldown(`obj:${obj.id}`)) continue;

    let chosenAct = obj.actions[0];
    if (skillAct && obj.actions.includes(skillAct)) {
      chosenAct = skillAct;
    } else if (n.rest < 44 && obj.actions.includes('sleep')) {
      chosenAct = 'sleep';
    } else if (n.rest < 58 && obj.actions.includes('rest')) {
      chosenAct = 'rest';
    } else if (n.play < 55 && obj.actions.includes('play_toy')) {
      chosenAct = 'play_toy';
    } else if (n.explore < 60 && obj.actions.includes('inspect_object')) {
      chosenAct = 'inspect_object';
    }

    const spot = obj.spots[0] || { x: obj.x, y: obj.y };
    candidates.push({
      key: `obj:${obj.id}:${chosenAct}`,
      type: chosenAct,
      objectId: obj.id,
      target: { ...spot },
      satisfies: obj.satisfies,
      durationSec: rng.range(obj.durationSec[0], obj.durationSec[1]) * (0.85 + p.focus * 0.35),
    });
  }

  // --- Multi-Agent Social Interactions (balanced mix of greet, play, co_rest, observe) ---
  if (!socialGraph.isBusy(agent.uid)) {
    const perceivedFriends = agent.perception?.nearbyAgents || [];
    for (const f of perceivedFriends.slice(0, 3)) {
      const other = f.agent;
      if (!other || socialGraph.isBusy(other.uid)) continue;
      if (other.fsmState === FSM.SLEEPING || other.fsmState === FSM.RESTING || (n.rest < 66 && (other.needs?.rest ?? 70) < 72)) {
        if (!onCooldown(`co_rest:${other.uid}`)) {
          candidates.push({
            key: `co_rest:${other.uid}`,
            type: 'co_rest',
            partnerUid: other.uid,
            target: clampToWalkable(other.x + (agent.x < other.x ? -46 : 46), other.y, false),
            durationSec: 6.2 + p.focus * 2.2,
          });
        }
        if (other.fsmState === FSM.SLEEPING) continue;
      }

      if (!onCooldown(`greet:${other.uid}`)) {
        candidates.push({
          key: `greet:${other.uid}`,
          type: 'social_greet',
          partnerUid: other.uid,
          target: clampToWalkable((agent.x + other.x) / 2, (agent.y + other.y) / 2, false),
          durationSec: 5.0 + p.sociability * 2.0,
        });
      }
      if (!onCooldown(`play:${other.uid}`) && (n.play < 62 || (p.activity > 0.62 && n.social < 72))) {
        candidates.push({
          key: `play:${other.uid}`,
          type: 'social_play',
          partnerUid: other.uid,
          target: clampToWalkable((agent.x + other.x) / 2, (agent.y + other.y) / 2, false),
          durationSec: 5.8 + p.activity * 2.4,
        });
      }
      if (!onCooldown(`obs:${other.uid}`) && (p.caution > 0.35 || p.curiosity > 0.55)) {
        candidates.push({
          key: `obs:${other.uid}`,
          type: 'observe_friend',
          partnerUid: other.uid,
          target: clampToWalkable(other.x + (agent.x < other.x ? -68 : 68), other.y + 8, false),
          durationSec: 4.8 + p.focus * 2.0,
        });
      }
    }
  }

  // --- Active Magic Phenomena (Emergent Group Gathering) ---
  for (const ph of agent.perception?.nearbyPhenomena || []) {
    if (onCooldown(`phen:${ph.id}`)) continue;
    const angle = (agent.uid * 1.7) % (Math.PI * 2);
    const gx = ph.x + Math.cos(angle) * 52;
    const gy = ph.y + Math.sin(angle) * 20;
    candidates.push({
      key: `phen:${ph.id}`,
      type: 'watch_phenomenon',
      phenomenonId: ph.id,
      phenomenonDefId: ph.defId,
      target: clampToWalkable(gx, gy, agent.locomotion?.canAirHover),
      durationSec: Math.min(7.0, Math.max(4.2, ph.endsAt - simTime)),
    });
  }

  const scored = candidates.map(scoreCandidate).sort((a, b) => b.score - a.score);
  const topK = scored.slice(0, Math.min(3, scored.length));
  const temp = UTILITY_WEIGHTS.topKTemperature;
  const maxS = topK[0]?.score ?? 0;
  const chosen = rng.weightedPick(topK, (c) => Math.exp((c.score - maxS) / temp)) || scored[0];

  agent.lastScores = scored.slice(0, 6).map((c) => ({ key: c.key, type: c.type, score: c.score, b: c.breakdown }));
  return chosen;
}

/**
 * Safely release all reservations and social sessions held by an agent.
 */
export function releaseAgentBindings(agent, envManager, socialGraph, simTime) {
  if (agent.reservedObjectId) {
    envManager.release(agent.reservedObjectId, agent.uid, simTime, false);
    agent.reservedObjectId = null;
  }
  if (agent.socialSessionId) {
    socialGraph.leaveSession(agent.uid);
    agent.socialSessionId = null;
  }
  agent.path = [];
}

/**
 * Interrupt an agent safely (e.g., player called them, screen switched, target invalid).
 */
export function interruptAgent(agent, envManager, socialGraph, simTime, reason = 'interrupted') {
  releaseAgentBindings(agent, envManager, socialGraph, simTime);
  agent.fsmState = FSM.INTERRUPTED;
  agent.stateEnteredAt = simTime;
  agent.interruptReason = reason;
  agent.vx = 0;
  agent.vy = 0;
}

/**
 * Assign a newly chosen Utility AI action into the agent's FSM, acquiring
 * environment/social reservations BEFORE movement begins.
 */
export function startAction(agent, action, ctx) {
  const { envManager, socialGraph, allAgents, simTime, petsByUid } = ctx;
  releaseAgentBindings(agent, envManager, socialGraph, simTime);

  if (!action) {
    agent.currentAction = { key: 'idle', type: 'idle', durationSec: 4.5 };
    agent.fsmState = FSM.IDLE;
    agent.stateEnteredAt = simTime;
    return false;
  }

  // Record contextual memory recall cue & per-memory cooldown if this action was inspired by a memory (YTL-005)
  if (action.recalledMemory && action.recalledMemoryKey) {
    agent.memoryRecallCooldowns = agent.memoryRecallCooldowns || {};
    agent.memoryRecallCooldowns[action.recalledMemoryKey] = simTime + UTILITY_WEIGHTS.memoryRecallCooldownSec;
    agent.lastRecalledMemory = {
      kind: action.recalledMemory.kind,
      eventId: action.recalledMemory.eventId || null,
      reason: action.recalledReason || '',
      cueText: formatMemoryCue(action.recalledMemory, petsByUid || null),
      at: simTime,
    };
  }

  // Acquire object reservation
  let moveTarget = action.target ? { ...action.target } : null;
  if (action.objectId) {
    const res = envManager.reserve(action.objectId, agent.uid, simTime);
    if (!res) {
      agent.currentAction = { key: 'look_around', type: 'look_around', durationSec: 4.2 };
      agent.fsmState = FSM.IDLE;
      agent.stateEnteredAt = simTime;
      return false;
    }
    agent.reservedObjectId = action.objectId;
    moveTarget = { ...res.spot };
  }

  // Acquire synchronized Multi-Agent Social Session
  if (action.partnerUid && (action.type === 'social_greet' || action.type === 'social_play' || action.type === 'co_rest')) {
    const partner = allAgents.find((a) => a.uid === action.partnerUid);
    if (!partner || socialGraph.isBusy(partner.uid) || (action.type !== 'co_rest' && partner.fsmState === FSM.SLEEPING)) {
      releaseAgentBindings(agent, envManager, socialGraph, simTime);
      agent.currentAction = { key: 'look_around', type: 'look_around', durationSec: 4.0 };
      agent.fsmState = FSM.IDLE;
      agent.stateEnteredAt = simTime;
      return false;
    }
    const anchor = clampToWalkable((agent.x + partner.x) / 2, (agent.y + partner.y) / 2, false);
    const kind = action.type === 'social_play' ? 'play' : action.type === 'co_rest' ? 'rest' : 'greet';
    const session = socialGraph.startSession({
      kind,
      initiatorUid: agent.uid,
      partnerUids: [partner.uid],
      anchorX: anchor.x,
      anchorY: anchor.y,
      durationSec: action.durationSec || 5.5,
      simTime,
    });
    if (!session) {
      releaseAgentBindings(agent, envManager, socialGraph, simTime);
      agent.currentAction = { key: 'look_around', type: 'look_around', durationSec: 4.0 };
      agent.fsmState = FSM.IDLE;
      agent.stateEnteredAt = simTime;
      return false;
    }
    agent.socialSessionId = session.id;
    moveTarget = clampToWalkable(session.positions[agent.uid].x, session.positions[agent.uid].y, false);

    if (partner.fsmState !== FSM.SLEEPING) {
      releaseAgentBindings(partner, envManager, socialGraph, simTime);
      partner.socialSessionId = session.id;
      partner.currentAction = {
        key: action.key,
        type: action.type,
        partnerUid: agent.uid,
        durationSec: action.durationSec || 5.5,
        isResponder: true,
      };
      const pTarget = clampToWalkable(session.positions[partner.uid].x, session.positions[partner.uid].y, false);
      partner.targetPos = pTarget;
      partner.path = findWaypointPath(partner.x, partner.y, pTarget.x, pTarget.y, partner.locomotion?.canAirHover);
      partner.fsmState = FSM.PREPARE_MOVE;
      partner.stateEnteredAt = simTime;
    }
  }

  agent.currentAction = { ...action, startedAt: simTime };
  agent.targetPos = moveTarget;

  if (moveTarget && dist(agent.x, agent.y, moveTarget.x, moveTarget.y) > 16) {
    agent.path = findWaypointPath(agent.x, agent.y, moveTarget.x, moveTarget.y, agent.locomotion?.canAirHover);
    agent.fsmState = FSM.PREPARE_MOVE;
  } else {
    agent.path = [];
    agent.fsmState = FSM.INTERACT_START;
  }
  agent.stateEnteredAt = simTime;
  return true;
}

/**
 * Step a single agent's Finite State Machine and movement kinematics.
 */
export function stepAgentFSM(agent, dtSec, ctx) {
  const { allAgents, envManager, socialGraph, eventBus, simTime } = ctx;
  const act = agent.currentAction;
  const elapsedInState = simTime - (agent.stateEnteredAt || 0);

  if (agent.isBelljarResident) {
    agent.x = 499;
    agent.y = 330;
    agent.vx = 0;
    agent.vy = 0;
    if (agent.fsmState === FSM.PREPARE_MOVE || agent.fsmState === FSM.MOVING) {
      agent.fsmState = FSM.INTERACT_START;
      agent.stateEnteredAt = simTime;
    }
  }

  switch (agent.fsmState) {
    case FSM.INTERRUPTED: {
      if (elapsedInState >= 0.45) {
        agent.fsmState = FSM.IDLE;
        agent.stateEnteredAt = simTime;
        agent.currentAction = { key: 'idle', type: 'idle', durationSec: 3.0 };
      }
      break;
    }

    case FSM.IDLE: {
      agent.vx *= 0.85;
      agent.vy *= 0.85;
      if (elapsedInState >= (act?.durationSec || 3.5)) {
        agent.needsDecision = true;
      }
      break;
    }

    case FSM.PREPARE_MOVE: {
      if (agent.targetPos) {
        agent.facing = agent.targetPos.x < agent.x ? -1 : 1;
      }
      if (elapsedInState >= 0.25) {
        if (!agent.path?.length) {
          agent.fsmState = FSM.INTERACT_START;
        } else {
          agent.fsmState = FSM.MOVING;
        }
        agent.stateEnteredAt = simTime;
      }
      break;
    }

    case FSM.MOVING: {
      if (!agent.path?.length) {
        agent.fsmState = FSM.INSPECT_TARGET;
        agent.stateEnteredAt = simTime;
        break;
      }
      if (elapsedInState > 10.5) {
        interruptAgent(agent, envManager, socialGraph, simTime, 'move_timeout');
        break;
      }
      const nextPt = agent.path[0];
      const rem = stepSteering(agent, nextPt, allAgents, dtSec, agent.locomotion?.canAirHover);
      if (rem < 11) {
        agent.path.shift();
        if (!agent.path.length) {
          agent.vx = 0;
          agent.vy = 0;
          agent.fsmState = FSM.INSPECT_TARGET;
          agent.stateEnteredAt = simTime;
        }
      }
      break;
    }

    case FSM.INSPECT_TARGET: {
      agent.vx *= 0.7;
      agent.vy *= 0.7;
      if (agent.socialSessionId) {
        const sess = socialGraph.activeSessions.get(agent.socialSessionId);
        if (!sess) {
          interruptAgent(agent, envManager, socialGraph, simTime, 'partner_left');
          break;
        }
        const partner = allAgents.find((a) => a.uid === act?.partnerUid);
        if (partner) agent.facing = partner.x < agent.x ? -1 : 1;
      } else if (act?.objectId && LAB_OBJECT_MAP[act.objectId]) {
        const obj = LAB_OBJECT_MAP[act.objectId];
        if (Math.abs(obj.x - agent.x) > 8) agent.facing = obj.x < agent.x ? -1 : 1;
      }
      if (elapsedInState >= 0.35) {
        agent.fsmState = FSM.INTERACT_START;
        agent.stateEnteredAt = simTime;
      }
      break;
    }

    case FSM.INTERACT_START: {
      agent.vx = 0;
      agent.vy = 0;
      if (act?.type === 'sleep') {
        agent.fsmState = FSM.SLEEPING;
      } else if (act?.type === 'rest' || act?.type === 'sit' || act?.type === 'co_rest') {
        agent.fsmState = FSM.RESTING;
      } else {
        agent.fsmState = FSM.INTERACTING;
      }
      agent.stateEnteredAt = simTime;

      eventBus.emit(
        'agent:action_start',
        {
          uid: agent.uid,
          speciesId: agent.speciesId,
          actionType: act?.type || 'idle',
          objectId: act?.objectId || null,
          partnerUid: act?.partnerUid || null,
          x: agent.x,
          y: agent.y,
        },
        {
          source: 'agent-fsm',
          agents: [agent.uid, ...(act?.partnerUid ? [act.partnerUid] : [])],
          simTime,
          dedupKey: `actstart:${agent.uid}:${act?.type}`,
          dedupWindowSec: 2.5,
        }
      );
      break;
    }

    case FSM.INTERACTING:
    case FSM.RESTING:
    case FSM.SLEEPING: {
      if (agent.socialSessionId) {
        const sess = socialGraph.activeSessions.get(agent.socialSessionId);
        if (!sess) {
          interruptAgent(agent, envManager, socialGraph, simTime, 'session_ended');
          break;
        }
        const partner = allAgents.find((a) => a.uid === act?.partnerUid);
        if (partner && dist(agent.x, agent.y, partner.x, partner.y) > 155 && partner.fsmState !== FSM.MOVING && partner.fsmState !== FSM.PREPARE_MOVE) {
          interruptAgent(agent, envManager, socialGraph, simTime, 'partner_too_far');
          break;
        }
      }

      const dur = Math.max(UTILITY_WEIGHTS.minActionDurationSec, act?.durationSec || 5.0);
      if (elapsedInState >= dur) {
        agent.fsmState = FSM.FINISH;
        agent.stateEnteredAt = simTime;
      }
      break;
    }

    case FSM.FINISH: {
      completeAction(agent, ctx);
      agent.fsmState = FSM.IDLE;
      agent.stateEnteredAt = simTime;
      agent.lastActionKey = act?.key || '';
      agent.recentActionTypes = [...(agent.recentActionTypes || []), act?.type || 'idle'].slice(-UTILITY_WEIGHTS.recentActionWindow);
      agent.currentAction = { key: 'idle', type: 'idle', durationSec: 1.8 };
      agent.needsDecision = true;
      break;
    }
  }

  agent.emotion = deriveEmotion(agent, simTime, { hasPhenomenon: (ctx.activePhenomena?.length || 0) > 0 });
}

function completeAction(agent, ctx) {
  const { envManager, socialGraph, eventBus, gameState, simTime, petsByUid, onDirty } = ctx;
  const act = agent.currentAction;
  if (!act) return;

  const day = gameState ? 1 + Math.floor((gameState.tick || 0) / 3) : 1;
  const phase = gameState ? (gameState.tick || 0) % 3 : 0;

  // 1. Satisfy needs
  const deltas = act.satisfies || ACTION_NEED_MAP[act.type];
  if (deltas) satisfyNeeds(agent.needs, deltas);

  // 2. Apply cooldowns to prevent monotonous repetition (especially social_play)
  agent.cooldowns = agent.cooldowns || {};
  if (act.objectId) agent.cooldowns[`obj:${act.objectId}`] = simTime + 11;
  else if (act.type) agent.cooldowns[act.type] = simTime + 9;
  if (act.partnerUid) {
    agent.cooldowns[`greet:${act.partnerUid}`] = simTime + 22;
    agent.cooldowns[`play:${act.partnerUid}`] = simTime + 34;
    agent.cooldowns[`co_rest:${act.partnerUid}`] = simTime + 24;
    agent.cooldowns[`obs:${act.partnerUid}`] = simTime + 20;
  }

  // 3. Accumulate experience
  addExperience(agent.experience, 'actions', act.type, 1);
  if (act.objectId) {
    addExperience(agent.experience, 'objects', act.objectId, 1);
    if (act.objectId === 'titi_spot') addExperience(agent.experience, 'titi', 'titi', 1);
  }
  if (act.phenomenonDefId) {
    addExperience(agent.experience, 'phenomena', act.phenomenonDefId, 1);
  }

  // 4. Record Social Graph update + Persistent Event Ledger on milestones
  if (act.partnerUid && !act.isResponder && (act.type === 'social_greet' || act.type === 'social_play' || act.type === 'co_rest' || act.type === 'observe_friend')) {
    const petA = petsByUid.get(agent.uid);
    const petB = petsByUid.get(act.partnerUid);
    const partnerAgent = ctx.allAgents.find((a) => a.uid === act.partnerUid);
    if (petA && petB && partnerAgent) {
      const kind = act.type === 'social_play' ? 'play' : act.type === 'co_rest' ? 'rest' : act.type === 'observe_friend' ? 'observe' : 'greet';
      const socialChainId = `socch_${Math.round(simTime * 10)}_${petA.uid}_${petB.uid}`;
      const res = socialGraph.recordInteraction(
        petA,
        agent.personality,
        petB,
        partnerAgent.personality,
        kind,
        gameState?.tick || 0,
        { chainId: socialChainId, roleWeight: 1.0 }
      );
      addExperience(agent.experience, 'friends', String(petB.uid), 1);
      addExperience(partnerAgent.experience, 'friends', String(petA.uid), 1);

      if (res && !res.skippedByChain) {
        let persistentEv = null;
        if (gameState?.sim?.events && (res.isFirstMeeting || res.labelChanged)) {
          const isFirst = res.isFirstMeeting;
          const pairTag = petA.uid < petB.uid ? `${petA.uid}:${petB.uid}` : `${petB.uid}:${petA.uid}`;
          persistentEv = recordPersistentEvent(
            gameState.sim.events,
            {
              type: isFirst ? 'social:first_meeting' : 'social:milestone',
              day,
              phase,
              simTime,
              scope: 'lab',
              objectId: act.objectId || null,
              initiatorUid: petA.uid,
              participants: [
                { uid: petA.uid, speciesId: petA.id, name: petA.name, role: 'initiator' },
                { uid: petB.uid, speciesId: petB.id, name: petB.name, role: 'partner' },
              ],
              skills: [species[petA.id]?.skill, species[petB.id]?.skill].filter(Boolean),
              chainId: socialChainId,
              outcome: { kind, label: res.label, prevLabel: res.prevLabel || null },
              importance: isFirst ? 5 : 4,
              tags: isFirst ? ['social', 'first_meeting'] : ['social', 'milestone', res.label],
              uniqueKey: isFirst ? `first_meet:${pairTag}` : `soc_lbl:${pairTag}:${res.label}`,
              summary: isFirst
                ? `${petA.name}と${petB.name}が工房で初めて心を通わせた`
                : `${petA.name}と${petB.name}の関係が「${res.label}」に深まった`,
            },
            gameState.sim.seed,
            gameState
          );
        }

        const memKind = res.isFirstMeeting
          ? 'first_friend'
          : res.labelChanged
            ? 'social_milestone'
            : (act.type === 'co_rest' ? 'social_rest' : act.type === 'observe_friend' ? 'social_greet' : act.type);

        recordMemory(agent.memory, {
          kind: memKind,
          day,
          phase,
          otherUid: petB.uid,
          otherName: petB.name,
          objectId: act.objectId || null,
          extra: res.labelChanged ? res.label : '',
          eventId: persistentEv?.eventId || null,
          role: 'initiator',
          mood: kind === 'rest' ? 'cozy' : 'happy',
        });
        recordMemory(partnerAgent.memory, {
          kind: memKind,
          day,
          phase,
          otherUid: petA.uid,
          otherName: petA.name,
          objectId: act.objectId || null,
          extra: res.labelChanged ? res.label : '',
          eventId: persistentEv?.eventId || null,
          role: 'partner',
          mood: kind === 'rest' ? 'cozy' : 'happy',
        });

        setEmotionImpulse(agent, kind === 'rest' ? 'cozy' : 'happy', simTime, 5.5);
        setEmotionImpulse(partnerAgent, kind === 'rest' ? 'cozy' : 'happy', simTime, 5.5);
        eventBus.emit(
          'social:completed',
          {
            uidA: petA.uid,
            uidB: petB.uid,
            kind,
            label: res.label,
            isFirstMeeting: res.isFirstMeeting,
            x: agent.x,
            y: agent.y,
          },
          {
            source: 'agent-social',
            agents: [petA.uid, petB.uid],
            simTime,
            chainId: socialChainId,
            causeEventId: persistentEv?.eventId || null,
            dedupKey: `soc:${petA.uid}:${petB.uid}:${kind}`,
            dedupWindowSec: 6,
          }
        );
        if (onDirty) onDirty();
      }
    }
  } else if (act.objectId && act.objectId === 'titi_spot') {
    recordMemory(agent.memory, { kind: 'titi_interact', day, phase, objectId: 'titi_spot', mood: 'cozy' });
    setEmotionImpulse(agent, 'cozy', simTime, 4.5);
    if (onDirty) onDirty();
  } else if (act.phenomenonDefId) {
    recordMemory(agent.memory, { kind: 'phenomenon', day, phase, phenomenonId: act.phenomenonDefId, mood: 'excited' });
    setEmotionImpulse(agent, 'excited', simTime, 4.5);
    if (onDirty) onDirty();
  } else if (act.objectId) {
    recordMemory(agent.memory, { kind: 'object_interact', day, phase, objectId: act.objectId, mood: 'calm' });
    if (onDirty) onDirty();
  }

  // 5. Release environment reservation & social session cleanly
  if (agent.reservedObjectId) {
    envManager.release(agent.reservedObjectId, agent.uid, simTime, true);
    agent.reservedObjectId = null;
  }
  if (agent.socialSessionId) {
    socialGraph.endSession(agent.socialSessionId);
    agent.socialSessionId = null;
  }

  eventBus.emit(
    'agent:action_complete',
    { uid: agent.uid, speciesId: agent.speciesId, actionType: act.type, objectId: act.objectId || null, x: agent.x, y: agent.y },
    { source: 'agent-fsm', agents: [agent.uid], simTime, dedupKey: `actend:${agent.uid}:${act.type}`, dedupWindowSec: 2.0 }
  );
}
