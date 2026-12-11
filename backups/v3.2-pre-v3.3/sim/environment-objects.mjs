/* ==========================================================================
   YUMEIRO TOY LAB Ver.3.0 — Logical Workshop Space, Affordance Objects,
   Waypoint Navigation Graph, Reservation Manager & Steering Behavior
   Coordinates match actual furniture drawn in art/final/scene-lab.webp (960x540).
   ========================================================================== */

import { STAGE_LOGICAL, SIM_CADENCE } from './simulation-config.mjs';

/**
 * Environment objects aligned strictly to visible furniture & foreground assets
 * on scene-lab.webp, fg-lab-belljar.webp, and fg-lab-lantern.webp.
 */
export const LAB_OBJECT_DEFS = [
  {
    id: 'belljar',
    name: 'ガラスドーム',
    x: 499, y: 344,
    spots: [{ x: 499, y: 344 }, { x: 446, y: 358 }],
    actions: ['observe_dome', 'rest', 'skill_glow'],
    requiredSkills: [],
    preferredSkills: ['発光', '夢占い'],
    preferredTraits: { sensitivity: 0.65, affection: 0.6 },
    satisfies: { comfort: 18, magic: 10, rest: 10 },
    capacity: 2,
    durationSec: [5.5, 9.0],
    cooldownSec: 7,
    effect: 'sparkle_halo',
    eventKind: 'object_interact',
  },
  {
    id: 'workbench',
    name: '研究机',
    x: 682, y: 356,
    spots: [{ x: 664, y: 358 }, { x: 708, y: 368 }],
    actions: ['inspect_object', 'explore_spot', 'skill_sniff', 'skill_magic', 'skill_strength'],
    requiredSkills: [],
    preferredSkills: ['嗅覚', '魔法操作', '怪力', '発光'],
    preferredTraits: { curiosity: 0.72, focus: 0.7 },
    satisfies: { explore: 26, magic: 16, comfort: 10 },
    capacity: 2,
    durationSec: [5.0, 8.5],
    cooldownSec: 5,
    effect: 'curious_dust',
    eventKind: 'object_interact',
  },
  {
    id: 'cushion',
    name: 'ベルベットクッション',
    x: 742, y: 404,
    spots: [{ x: 726, y: 404 }, { x: 762, y: 398 }],
    actions: ['rest', 'sleep', 'sit'],
    requiredSkills: [],
    preferredSkills: [],
    preferredTraits: { caution: 0.55, affection: 0.55 },
    satisfies: { rest: 28, comfort: 24 },
    capacity: 2,
    durationSec: [6.5, 11.0],
    cooldownSec: 6,
    effect: 'cozy_warmth',
    eventKind: 'object_interact',
  },
  {
    id: 'toyshelf',
    name: '玩具棚',
    x: 758, y: 336,
    spots: [{ x: 744, y: 340 }, { x: 768, y: 348 }],
    actions: ['play_toy', 'inspect_object', 'skill_strength'],
    requiredSkills: [],
    preferredSkills: ['怪力', '飛行'],
    preferredTraits: { activity: 0.7, curiosity: 0.68 },
    satisfies: { play: 24, explore: 14 },
    capacity: 2,
    durationSec: [5.0, 8.0],
    cooldownSec: 6,
    effect: 'toy_notes',
    eventKind: 'object_interact',
  },
  {
    id: 'musicbox',
    name: 'オルゴール小箱',
    x: 204, y: 388,
    spots: [{ x: 214, y: 386 }, { x: 256, y: 394 }],
    actions: ['skill_sing', 'play_toy', 'inspect_object'],
    requiredSkills: [],
    preferredSkills: ['歌唱', '夢占い'],
    preferredTraits: { sensitivity: 0.75, sociability: 0.6 },
    satisfies: { play: 18, comfort: 16, magic: 12 },
    capacity: 2,
    durationSec: [6.0, 9.5],
    cooldownSec: 8,
    effect: 'music_notes',
    eventKind: 'object_interact',
  },
  {
    id: 'window_light',
    name: 'ステンドグラスの光だまり',
    x: 368, y: 356,
    spots: [{ x: 356, y: 356 }, { x: 398, y: 364 }, { x: 334, y: 374 }],
    actions: ['explore_spot', 'sit', 'skill_fly', 'skill_divine'],
    requiredSkills: [],
    preferredSkills: ['飛行', '発光', '夢占い'],
    preferredTraits: { sensitivity: 0.72, curiosity: 0.62 },
    satisfies: { comfort: 18, explore: 14, magic: 14 },
    capacity: 3,
    durationSec: [5.5, 9.0],
    cooldownSec: 7,
    effect: 'sunbeam_motes',
    eventKind: 'object_interact',
  },
  {
    id: 'magic_apparatus',
    name: '魔法蒸留装置',
    x: 562, y: 334,
    spots: [{ x: 556, y: 336 }, { x: 604, y: 342 }],
    actions: ['skill_magic', 'inspect_object', 'skill_swim'],
    requiredSkills: [],
    preferredSkills: ['魔法操作', '水泳', '発光'],
    preferredTraits: { focus: 0.74, curiosity: 0.7, sensitivity: 0.65 },
    satisfies: { magic: 26, explore: 16 },
    capacity: 2,
    durationSec: [5.5, 9.0],
    cooldownSec: 8,
    effect: 'arcane_sparks',
    eventKind: 'object_interact',
  },
  {
    id: 'crystal_dish',
    name: '宝石皿',
    x: 248, y: 406,
    spots: [{ x: 248, y: 404 }, { x: 288, y: 408 }],
    actions: ['skill_glow', 'inspect_object', 'play_toy'],
    requiredSkills: [],
    preferredSkills: ['発光', '魔法操作', '嗅覚'],
    preferredTraits: { curiosity: 0.7, sensitivity: 0.72 },
    satisfies: { magic: 20, explore: 16, play: 10 },
    capacity: 2,
    durationSec: [4.8, 7.5],
    cooldownSec: 7,
    effect: 'crystal_glint',
    eventKind: 'object_interact',
  },
  {
    id: 'lantern',
    name: 'ランタンの灯り',
    x: 184, y: 356,
    spots: [{ x: 192, y: 356 }],
    actions: ['inspect_object', 'skill_glow', 'sit'],
    requiredSkills: [],
    preferredSkills: ['発光', '夢占い'],
    preferredTraits: { sensitivity: 0.68, caution: 0.6 },
    satisfies: { comfort: 18, magic: 16, explore: 10 },
    capacity: 1,
    durationSec: [5.0, 8.0],
    cooldownSec: 6,
    effect: 'lantern_glow',
    eventKind: 'object_interact',
  },
  {
    id: 'titi_spot',
    name: 'ティティのそば',
    x: 278, y: 352,
    spots: [{ x: 274, y: 352 }, { x: 308, y: 364 }],
    actions: ['approach_titi', 'snuggle'],
    requiredSkills: [],
    preferredSkills: [],
    preferredTraits: { affection: 0.8, sociability: 0.6 },
    satisfies: { affection: 30, comfort: 20 },
    capacity: 2,
    durationSec: [5.0, 8.5],
    cooldownSec: 7,
    effect: 'heart_float',
    eventKind: 'titi_interact',
  },
];

export const LAB_OBJECT_MAP = Object.fromEntries(LAB_OBJECT_DEFS.map((o) => [o.id, o]));
export const LAB_OBJECT_NAMES = Object.fromEntries(LAB_OBJECT_DEFS.map((o) => [o.id, o.name]));

/**
 * Connected Waypoint Graph spanning the safe wooden workbench surface.
 * Ensures smooth detours around the central glass dome and HUD areas.
 */
export const LAB_WAYPOINTS = [
  { id: 'wp_lantern',   x: 192, y: 356, links: ['wp_musicbox', 'wp_titi'] },
  { id: 'wp_musicbox',  x: 222, y: 392, links: ['wp_lantern', 'wp_crystal', 'wp_titi'] },
  { id: 'wp_crystal',   x: 278, y: 406, links: ['wp_musicbox', 'wp_sun_front', 'wp_titi'] },
  { id: 'wp_titi',      x: 288, y: 354, links: ['wp_lantern', 'wp_musicbox', 'wp_crystal', 'wp_window'] },
  { id: 'wp_window',    x: 372, y: 356, links: ['wp_titi', 'wp_sun_front', 'wp_dome_l'] },
  { id: 'wp_sun_front', x: 386, y: 402, links: ['wp_crystal', 'wp_window', 'wp_center_f'] },
  { id: 'wp_dome_l',    x: 448, y: 356, links: ['wp_window', 'wp_center_f', 'wp_apparatus'] },
  { id: 'wp_center_f',  x: 506, y: 404, links: ['wp_sun_front', 'wp_dome_l', 'wp_dome_r', 'wp_right_f'] },
  { id: 'wp_apparatus', x: 564, y: 338, links: ['wp_dome_l', 'wp_dome_r', 'wp_desk'] },
  { id: 'wp_dome_r',    x: 610, y: 368, links: ['wp_center_f', 'wp_apparatus', 'wp_desk', 'wp_right_f'] },
  { id: 'wp_desk',      x: 686, y: 354, links: ['wp_apparatus', 'wp_dome_r', 'wp_shelf', 'wp_cushion'] },
  { id: 'wp_shelf',     x: 752, y: 344, links: ['wp_desk', 'wp_cushion'] },
  { id: 'wp_right_f',   x: 652, y: 406, links: ['wp_center_f', 'wp_dome_r', 'wp_cushion'] },
  { id: 'wp_cushion',   x: 738, y: 402, links: ['wp_right_f', 'wp_desk', 'wp_shelf'] },
];

const WP_MAP = Object.fromEntries(LAB_WAYPOINTS.map((w) => [w.id, w]));

export function dist(ax, ay, bx, by) {
  return Math.hypot(bx - ax, by - ay);
}

export function clampToWalkable(x, y, canAirHover = false) {
  const b = canAirHover ? STAGE_LOGICAL.airBounds : STAGE_LOGICAL.walkBounds;
  let cx = Math.min(b.maxX, Math.max(b.minX, x));
  let cy = Math.min(b.maxY, Math.max(b.minY, y));
  // Keep clear of top-right note card if hovering high
  if (canAirHover && cx > 675 && cy < 292) {
    cy = 292;
  }
  return { x: cx, y: cy };
}

export function nearestWaypoint(x, y) {
  let best = LAB_WAYPOINTS[0];
  let bestD = Infinity;
  for (const wp of LAB_WAYPOINTS) {
    const d = dist(x, y, wp.x, wp.y);
    if (d < bestD) { bestD = d; best = wp; }
  }
  return best;
}

/**
 * A* shortest path on the Workshop Waypoint Graph, returning intermediate logical points.
 */
export function findWaypointPath(startX, startY, goalX, goalY, canAirHover = false) {
  const safeGoal = clampToWalkable(goalX, goalY, canAirHover);
  // Short direct stroll without obstacle crossing
  if (dist(startX, startY, safeGoal.x, safeGoal.y) < 115) {
    return [safeGoal];
  }

  const startWp = nearestWaypoint(startX, startY);
  const goalWp = nearestWaypoint(safeGoal.x, safeGoal.y);
  if (startWp.id === goalWp.id) return [safeGoal];

  const open = new Set([startWp.id]);
  const cameFrom = new Map();
  const gScore = new Map([[startWp.id, 0]]);
  const fScore = new Map([[startWp.id, dist(startWp.x, startWp.y, goalWp.x, goalWp.y)]]);

  while (open.size > 0) {
    let curId = null;
    let lowestF = Infinity;
    for (const id of open) {
      const f = fScore.get(id) ?? Infinity;
      if (f < lowestF) { lowestF = f; curId = id; }
    }
    if (!curId) break;
    if (curId === goalWp.id) {
      const chain = [];
      let k = curId;
      while (k && k !== startWp.id) {
        const w = WP_MAP[k];
        chain.push({ x: w.x, y: w.y });
        k = cameFrom.get(k);
      }
      chain.reverse();
      chain.push(safeGoal);
      return chain;
    }
    open.delete(curId);
    const cur = WP_MAP[curId];
    for (const nbId of cur.links) {
      const nb = WP_MAP[nbId];
      if (!nb) continue;
      const tentativeG = (gScore.get(curId) ?? Infinity) + dist(cur.x, cur.y, nb.x, nb.y);
      if (tentativeG < (gScore.get(nbId) ?? Infinity)) {
        cameFrom.set(nbId, curId);
        gScore.set(nbId, tentativeG);
        fScore.set(nbId, tentativeG + dist(nb.x, nb.y, goalWp.x, goalWp.y));
        open.add(nbId);
      }
    }
  }
  return [safeGoal];
}

/**
 * Steering Behavior step: arrival deceleration + neighbor separation + safe bounds clamping.
 */
export function stepSteering(agent, target, neighbors, dtSec, canAirHover = false) {
  const dx = target.x - agent.x;
  const dy = target.y - agent.y;
  const d = Math.hypot(dx, dy);

  const maxSpeed = agent.locomotion?.speed ?? 48;
  // Caution gently moderates approach speed to unfamiliar targets
  const cautionFactor = 1 - (agent.personality?.caution ?? 0.5) * 0.2;
  const speedCap = maxSpeed * cautionFactor;

  let desiredVx = 0;
  let desiredVy = 0;
  if (d > 2) {
    const slowRadius = 38;
    const targetSpeed = d < slowRadius ? speedCap * Math.max(0.28, d / slowRadius) : speedCap;
    desiredVx = (dx / d) * targetSpeed;
    desiredVy = (dy / d) * targetSpeed;
  }

  // Gentle separation from nearby Toimels so sprites don't stack on identical coordinates
  let sepX = 0;
  let sepY = 0;
  const minSep = 54;
  for (const other of neighbors) {
    if (other.uid === agent.uid) continue;
    const ox = agent.x - other.x;
    const oy = agent.y - other.y;
    const od = Math.hypot(ox, oy);
    if (od > 0.1 && od < minSep) {
      const push = ((minSep - od) / minSep) * 42;
      sepX += (ox / od) * push;
      sepY += (oy / od) * push;
    }
  }

  // Smooth acceleration steering
  const blend = Math.min(1, dtSec * 5.2);
  agent.vx = (agent.vx || 0) + (desiredVx + sepX - (agent.vx || 0)) * blend;
  agent.vy = (agent.vy || 0) + (desiredVy + sepY - (agent.vy || 0)) * blend;

  const next = clampToWalkable(agent.x + agent.vx * dtSec, agent.y + agent.vy * dtSec, canAirHover);
  agent.x = next.x;
  agent.y = next.y;

  if (Math.abs(agent.vx) > 3.5) {
    agent.facing = agent.vx < 0 ? -1 : 1;
  }
  return dist(agent.x, agent.y, target.x, target.y);
}

/**
 * EnvironmentObjectManager tracks object occupancy, multi-slot reservations,
 * cooldowns, and stale reservation expiration (Section 32).
 */
export class EnvironmentObjectManager {
  constructor() {
    this.objects = LAB_OBJECT_DEFS.map((def) => ({
      ...def,
      reservations: new Map(), // uid -> { slotIdx, reservedAt, spot }
      cooldownUntil: 0,
    }));
    this.byId = Object.fromEntries(this.objects.map((o) => [o.id, o]));
  }

  expireStale(simTime) {
    const timeoutSec = SIM_CADENCE.reservationTimeoutMs / 1000;
    for (const obj of this.objects) {
      for (const [uid, rec] of obj.reservations.entries()) {
        if (simTime - rec.reservedAt > timeoutSec) {
          obj.reservations.delete(uid);
        }
      }
    }
  }

  isAvailable(objectId, uid, simTime) {
    const obj = this.byId[objectId];
    if (!obj) return false;
    if (obj.reservations.has(uid)) return true;
    if (obj.cooldownUntil > simTime && obj.reservations.size === 0) return false;
    return obj.reservations.size < obj.capacity;
  }

  reserve(objectId, uid, simTime) {
    const obj = this.byId[objectId];
    if (!obj) return null;
    if (obj.reservations.has(uid)) return obj.reservations.get(uid);
    if (obj.reservations.size >= obj.capacity) return null;

    const usedSlots = new Set([...obj.reservations.values()].map((r) => r.slotIdx));
    let slotIdx = 0;
    for (let i = 0; i < obj.spots.length; i++) {
      if (!usedSlots.has(i)) { slotIdx = i; break; }
    }
    const spot = obj.spots[slotIdx] || { x: obj.x, y: obj.y };
    const rec = { objectId, slotIdx, reservedAt: simTime, spot: { ...spot } };
    obj.reservations.set(uid, rec);
    return rec;
  }

  release(objectId, uid, simTime = 0, applyCooldown = false) {
    const obj = this.byId[objectId];
    if (!obj) return;
    obj.reservations.delete(uid);
    if (applyCooldown && obj.reservations.size === 0) {
      obj.cooldownUntil = simTime + obj.cooldownSec;
    }
  }

  releaseAllFor(uid, simTime = 0) {
    for (const obj of this.objects) {
      if (obj.reservations.has(uid)) {
        obj.reservations.delete(uid);
      }
    }
  }

  clearAll() {
    for (const obj of this.objects) {
      obj.reservations.clear();
      obj.cooldownUntil = 0;
    }
  }

  getReservationsSnapshot() {
    const out = {};
    for (const obj of this.objects) {
      if (obj.reservations.size > 0) {
        out[obj.id] = [...obj.reservations.keys()];
      }
    }
    return out;
  }
}

/**
 * Spatial Perception helper (Section 26): computes nearby objects, companions,
 * and active phenomena within an agent's trait-modulated sensory radius.
 */
export function updateAgentPerception(agent, allAgents, envManager, activePhenomena, simTime) {
  const baseRadius = 260;
  const sensBonus = (agent.personality?.sensitivity ?? 0.5) * 90 + (agent.personality?.curiosity ?? 0.5) * 60;
  const radius = baseRadius + sensBonus;

  const nearbyAgents = [];
  for (const other of allAgents) {
    if (other.uid === agent.uid) continue;
    const d = dist(agent.x, agent.y, other.x, other.y);
    if (d <= radius) nearbyAgents.push({ uid: other.uid, dist: Math.round(d), agent: other });
  }
  nearbyAgents.sort((a, b) => a.dist - b.dist);

  const nearbyObjects = [];
  for (const obj of envManager.objects) {
    const d = dist(agent.x, agent.y, obj.x, obj.y);
    if (d <= radius + 160) {
      nearbyObjects.push({
        id: obj.id,
        dist: Math.round(d),
        available: envManager.isAvailable(obj.id, agent.uid, simTime),
        obj,
      });
    }
  }
  nearbyObjects.sort((a, b) => a.dist - b.dist);

  const nearbyPhenomena = (activePhenomena || []).filter(
    (ph) => ph.scope === 'lab' && dist(agent.x, agent.y, ph.x, ph.y) <= (ph.radius || 260) + 120
  );

  agent.perception = {
    radius: Math.round(radius),
    nearbyAgents,
    nearbyObjects,
    nearbyPhenomena,
    updatedAt: simTime,
  };
  return agent.perception;
}
