/* ==========================================================================
   YUMEIRO TOY LAB Ver.3.0.1 — 3-Tier Event System & Immutable Snapshot Layer
   Tier 1: Live Event Bus (snapshot-on-emit, loop & duplicate protection)
   Tier 2: Short-term History Ring Buffer (80 immutable snapshots)
   Tier 3: Persistent Important Event Ledger (g.sim.events, stable IDs, causality)
   Fixes YTL-002 (reference leakage) & YTL-004 (persistent emergent event history).
   ========================================================================== */

import { SIM_LIMITS } from './simulation-config.mjs';

/**
 * Recursively clone plain JSON-safe values, detaching all live object/array/Set references.
 * Strips functions, DOM nodes, and circular references safely.
 */
export function deepClone(value, seen = new WeakSet(), depth = 0) {
  if (value === null || typeof value !== 'object') return value;
  if (depth > 12) return null;
  if (seen.has(value)) return null;

  if (value instanceof Date) return value.toISOString();
  if (value instanceof Set) {
    seen.add(value);
    return [...value].map((v) => deepClone(v, seen, depth + 1));
  }
  if (value instanceof Map) {
    seen.add(value);
    const out = {};
    for (const [k, v] of value.entries()) {
      out[String(k)] = deepClone(v, seen, depth + 1);
    }
    return out;
  }
  if (Array.isArray(value)) {
    seen.add(value);
    return value.map((item) => deepClone(item, seen, depth + 1));
  }

  seen.add(value);
  const out = {};
  for (const [k, v] of Object.entries(value)) {
    if (typeof v === 'function' || typeof v === 'symbol' || v === undefined) continue;
    out[k] = deepClone(v, seen, depth + 1);
  }
  return out;
}

/**
 * Recursively freeze an object graph so external callers (e.g. Story API)
 * cannot mutate returned DTOs or shared snapshots.
 */
export function deepFreeze(value, seen = new WeakSet()) {
  if (value === null || typeof value !== 'object' || seen.has(value)) return value;
  seen.add(value);
  for (const v of Object.values(value)) {
    if (v !== null && typeof v === 'object') deepFreeze(v, seen);
  }
  return Object.freeze(value);
}

/**
 * Extract a minimal, serializable snapshot of a formal pet object so live g.pets
 * references can NEVER leak into event histories or story queries (YTL-002).
 */
export function snapshotPetRef(pet) {
  if (!pet || typeof pet !== 'object') return null;
  return {
    uid: Number.isInteger(pet.uid) ? pet.uid : null,
    id: typeof pet.id === 'string' ? pet.id : '',
    name: typeof pet.name === 'string' ? pet.name : '',
    bond: Number.isFinite(Number(pet.bond)) ? Number(pet.bond) : 0,
    trips: Number.isFinite(Number(pet.trips)) ? Number(pet.trips) : 0,
  };
}

/**
 * Sanitize and snapshot arbitrary event payloads at emit time (YTL-002).
 * Replaces live game entities (pet, donorA, donorB, result.a, etc.) with plain value snapshots.
 */
export function snapshotEventPayload(payload) {
  if (!payload || typeof payload !== 'object') return {};
  const out = {};
  for (const [k, v] of Object.entries(payload)) {
    if (v === undefined || typeof v === 'function' || typeof v === 'symbol') continue;
    if ((k === 'pet' || k === 'donorA' || k === 'donorB') && v && typeof v === 'object') {
      out[k] = snapshotPetRef(v);
    } else if (k === 'result' && v && typeof v === 'object') {
      // Compact safe snapshot of formal action/return/contest result
      const r = {};
      if (v.a && typeof v.a === 'object') r.areaId = v.a.id;
      if (v.toy && typeof v.toy === 'object') r.toyId = v.toy.id;
      if (typeof v.credit === 'boolean') r.credit = v.credit;
      if (typeof v.newGoal === 'boolean') r.newGoal = v.newGoal;
      if (typeof v.ending === 'boolean') r.ending = v.ending;
      if (typeof v.forced === 'boolean') r.forced = v.forced;
      if (typeof v.won === 'boolean') r.won = v.won;
      if (Number.isFinite(v.score)) r.score = v.score;
      if (Number.isFinite(v.count)) r.count = v.count;
      if (typeof v.observed === 'string') r.observed = v.observed;
      if (v.rewards && typeof v.rewards === 'object') r.rewards = deepClone(v.rewards);
      if (Array.isArray(v.records)) r.records = v.records.slice();
      out[k] = r;
    } else {
      out[k] = deepClone(v);
    }
  }
  return out;
}

/* ==========================================================================
   TIER 1 & TIER 2 — LIVE EVENT BUS + SHORT-TERM RING BUFFER
   ========================================================================== */

export class SimulationEventBus {
  constructor() {
    this.listeners = new Map();
    this.history = [];
    this.seq = 0;
    this.recentKeys = new Map(); // dedupKey -> simTime
    this.chainCounts = new Map(); // chainId -> count
  }

  on(type, handler) {
    if (!this.listeners.has(type)) this.listeners.set(type, new Set());
    this.listeners.get(type).add(handler);
    return () => this.off(type, handler);
  }

  off(type, handler) {
    this.listeners.get(type)?.delete(handler);
  }

  clear() {
    this.listeners.clear();
    this.history = [];
    this.recentKeys.clear();
    this.chainCounts.clear();
  }

  /**
   * Emit a structured simulation event with snapshot isolation, chain-depth,
   * and dedup protection. Stored events are deeply frozen value snapshots.
   */
  emit(type, payload = {}, meta = {}) {
    const simTime = Number.isFinite(meta.simTime) ? meta.simTime : 0;
    const chainDepth = Number.isInteger(meta.chainDepth) ? meta.chainDepth : 0;

    // Guard against runaway recursive event chains
    if (chainDepth > SIM_LIMITS.maxChainDepth) return null;

    const chainId = meta.chainId || `ch_${++this.seq}`;
    const chainCount = (this.chainCounts.get(chainId) ?? 0) + 1;
    if (chainCount > SIM_LIMITS.maxChainDepth + 2) return null;

    // Guard against short-window duplicate floods
    if (meta.dedupKey) {
      const prev = this.recentKeys.get(meta.dedupKey);
      const win = Number(meta.dedupWindowSec) || 2.0;
      if (prev !== undefined && simTime - prev < win) return null;
      this.recentKeys.set(meta.dedupKey, simTime);
      if (this.recentKeys.size > 200) {
        const oldest = this.recentKeys.keys().next().value;
        this.recentKeys.delete(oldest);
      }
    }

    this.chainCounts.set(chainId, chainCount);
    if (this.chainCounts.size > 160) {
      const oldest = this.chainCounts.keys().next().value;
      this.chainCounts.delete(oldest);
    }

    const event = deepFreeze({
      id: `ev_${++this.seq}`,
      type,
      source: meta.source || 'sim',
      agents: Array.isArray(meta.agents) ? meta.agents.slice() : [],
      simTime: Math.round(simTime * 100) / 100,
      chainId,
      chainDepth,
      causeEventId: typeof meta.causeEventId === 'string' ? meta.causeEventId : null,
      payload: snapshotEventPayload(payload),
    });

    this.history.push(event);
    if (this.history.length > SIM_LIMITS.maxEventHistory) {
      this.history.shift();
    }

    const direct = this.listeners.get(type);
    if (direct) {
      for (const fn of direct) {
        try { fn(event); } catch (err) { console.error('[SimEventBus]', type, err); }
      }
    }
    const wildcard = this.listeners.get('*');
    if (wildcard) {
      for (const fn of wildcard) {
        try { fn(event); } catch (err) { console.error('[SimEventBus]', '*', err); }
      }
    }
    return event;
  }

  /**
   * Return deeply cloned, deeply frozen immutable copies of recent events (YTL-002).
   */
  getHistory(limit = 30) {
    const n = Math.max(0, Math.min(SIM_LIMITS.maxEventHistory, Math.floor(Number(limit) || 0)));
    if (n === 0) return deepFreeze([]);
    return deepFreeze(deepClone(this.history.slice(-n)));
  }
}

/* ==========================================================================
   TIER 3 — PERSISTENT IMPORTANT EVENT LEDGER (g.sim.events — YTL-004)
   Survives reloads and ring-buffer rollover; links pet memories & Story API.
   ========================================================================== */

export const PERSISTENT_EVENT_TYPES = new Set([
  'pet:awakened',
  'pet:evolved',
  'pet:fused',
  'social:first_meeting',
  'social:milestone',
  'phenomenon:lab',
  'phenomenon:region',
  'region:skill_reaction',
  'region:restored',
  'expedition:toy_found',
  'expedition:wildlife_meet',
  'contest:won',
]);

export function createPersistentEventStore() {
  return {
    seq: 0,
    items: [],
  };
}

function cleanParticipant(p) {
  if (!p || typeof p !== 'object') return null;
  const uid = Number.isInteger(p.uid) ? p.uid : null;
  if (uid === null) return null;
  return {
    uid,
    speciesId: typeof p.speciesId === 'string' ? p.speciesId : '',
    name: typeof p.name === 'string' ? p.name.slice(0, 24) : '',
    role: typeof p.role === 'string' ? p.role : 'participant',
  };
}

function cleanPersistentEvent(raw) {
  if (!raw || typeof raw !== 'object' || typeof raw.eventId !== 'string' || typeof raw.type !== 'string') {
    return null;
  }
  const participants = Array.isArray(raw.participants)
    ? raw.participants.map(cleanParticipant).filter(Boolean).slice(0, 8)
    : [];
  const skills = Array.isArray(raw.skills)
    ? [...new Set(raw.skills.filter((s) => typeof s === 'string' && s.length > 0))].slice(0, 6)
    : [];
  const tags = Array.isArray(raw.tags)
    ? [...new Set(raw.tags.filter((t) => typeof t === 'string' && t.length > 0))].slice(0, 8)
    : [];

  return {
    eventId: raw.eventId.slice(0, 48),
    type: raw.type,
    day: Math.max(1, Math.floor(Number(raw.day) || 1)),
    phase: Math.min(2, Math.max(0, Math.floor(Number(raw.phase) || 0))),
    simTime: Number.isFinite(Number(raw.simTime)) ? Math.round(Number(raw.simTime) * 10) / 10 : 0,
    scope: typeof raw.scope === 'string' ? raw.scope : 'lab',
    areaId: Number.isInteger(raw.areaId) ? raw.areaId : null,
    objectId: typeof raw.objectId === 'string' ? raw.objectId : null,
    phenomenonId: typeof raw.phenomenonId === 'string' ? raw.phenomenonId : null,
    initiatorUid: Number.isInteger(raw.initiatorUid) ? raw.initiatorUid : null,
    participants,
    skills,
    causeEventId: typeof raw.causeEventId === 'string' ? raw.causeEventId.slice(0, 48) : null,
    chainId: typeof raw.chainId === 'string' ? raw.chainId.slice(0, 48) : null,
    outcome: raw.outcome && typeof raw.outcome === 'object' ? deepClone(raw.outcome) : {},
    importance: Math.min(5, Math.max(1, Math.floor(Number(raw.importance) || 3))),
    tags,
    summary: typeof raw.summary === 'string' ? raw.summary.slice(0, 140) : '',
  };
}

export function sanitizePersistentEventStore(raw) {
  const store = createPersistentEventStore();
  if (!raw || typeof raw !== 'object') return store;
  const items = Array.isArray(raw.items) ? raw.items.map(cleanPersistentEvent).filter(Boolean) : [];
  const seenIds = new Set();
  for (const item of items) {
    if (seenIds.has(item.eventId)) continue;
    seenIds.add(item.eventId);
    store.items.push(item);
  }
  store.seq = Math.max(store.items.length, Math.floor(Number(raw.seq) || 0));
  enforcePersistentEventCap(store, SIM_LIMITS.maxPersistentEvents);
  return store;
}

/**
 * Enforce bounded capacity while protecting importance>=5 milestones over lower-priority events.
 */
export function enforcePersistentEventCap(store, maxCount = SIM_LIMITS.maxPersistentEvents) {
  if (!store || !Array.isArray(store.items)) return;
  while (store.items.length > maxCount) {
    // Prefer dropping oldest importance <= 3 first, then importance === 4, preserving milestones (5)
    let dropIdx = store.items.findIndex((e) => e.importance <= 3);
    if (dropIdx < 0) dropIdx = store.items.findIndex((e) => e.importance <= 4);
    if (dropIdx < 0) dropIdx = 0;
    store.items.splice(dropIdx, 1);
  }
}

/**
 * Record a persistent important/emergent event into g.sim.events with a stable unique eventId.
 * Returns the recorded event snapshot (or existing duplicate if suppressed).
 */
export function recordPersistentEvent(store, entry, seed = 1) {
  if (!store || !entry || typeof entry.type !== 'string') return null;
  if (!Array.isArray(store.items)) store.items = [];
  if (!Number.isInteger(store.seq)) store.seq = store.items.length;

  // Optional semantic deduplication for unique milestones (e.g. first_meeting, area_restored, pet:awakened)
  if (entry.uniqueKey) {
    const existing = store.items.find((e) => e.tags.includes(`uk:${entry.uniqueKey}`));
    if (existing) return existing;
  }

  const seedTag = ((Number(seed) >>> 0) || 1).toString(36).slice(0, 6);
  const nextSeq = ++store.seq;
  const eventId = `pe_${seedTag}_${nextSeq}`;

  const tags = Array.isArray(entry.tags) ? [...entry.tags] : [];
  if (entry.uniqueKey) tags.push(`uk:${entry.uniqueKey}`);

  const record = cleanPersistentEvent({
    ...entry,
    eventId,
    tags,
  });
  if (!record) return null;

  store.items.push(record);
  enforcePersistentEventCap(store, SIM_LIMITS.maxPersistentEvents);
  return record;
}

/**
 * Filter persistent events by ID, type, participant, role, area, skill, causality, tag, etc.
 * Returns deeply cloned, deeply frozen immutable DTOs.
 */
export function queryPersistentEvents(store, filter = {}) {
  const items = Array.isArray(store?.items) ? store.items : [];
  const f = filter || {};
  const matched = items.filter((ev) => {
    if (f.eventId !== undefined && ev.eventId !== f.eventId) return false;
    if (f.type !== undefined) {
      if (Array.isArray(f.type)) {
        if (!f.type.includes(ev.type)) return false;
      } else if (ev.type !== f.type) {
        return false;
      }
    }
    if (f.scope !== undefined && ev.scope !== f.scope) return false;
    if (f.areaId !== undefined && ev.areaId !== f.areaId) return false;
    if (f.objectId !== undefined && ev.objectId !== f.objectId) return false;
    if (f.phenomenonId !== undefined && ev.phenomenonId !== f.phenomenonId) return false;
    if (f.initiatorUid !== undefined && ev.initiatorUid !== Number(f.initiatorUid)) return false;
    if (f.causeEventId !== undefined && ev.causeEventId !== f.causeEventId) return false;
    if (f.chainId !== undefined && ev.chainId !== f.chainId) return false;
    if (f.minImportance !== undefined && ev.importance < f.minImportance) return false;
    if (f.skill !== undefined && !ev.skills.includes(f.skill)) return false;
    if (f.tag !== undefined && !ev.tags.includes(f.tag)) return false;
    if (f.participantUid !== undefined) {
      const targetUid = Number(f.participantUid);
      const found = ev.participants.find(
        (p) => p.uid === targetUid && (f.role === undefined || p.role === f.role)
      );
      if (!found) return false;
    } else if (f.role !== undefined) {
      if (!ev.participants.some((p) => p.role === f.role)) return false;
    }
    return true;
  });

  const limit = Number.isInteger(f.limit) && f.limit > 0 ? f.limit : matched.length;
  return deepFreeze(deepClone(matched.slice(-limit)));
}
