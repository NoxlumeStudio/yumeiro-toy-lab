/* ==========================================================================
   YUMEIRO TOY LAB Ver.3.0.2 — 3-Tier Event System, Reference-Safe Persistent
   Event Ledger, Lightweight Long-Term Archive & Time-Bounded Query Engine
   Tier 1: Live Event Bus (snapshot-on-emit, loop & duplicate protection)
   Tier 2: Short-term History Ring Buffer (80 immutable snapshots)
   Tier 3: Persistent Event Ledger (items <= 120) + Lightweight Archive (archive <= 320)
   Fixes YTL-002 (reference isolation), YTL-004 (referential integrity,
   core milestone protection, causal origin preservation, legacy recovery),
   and YTL-008 (formal inclusive sinceSimTime query & filter-before-limit).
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

    if (chainDepth > SIM_LIMITS.maxChainDepth) return null;

    const chainId = meta.chainId || `ch_${++this.seq}`;
    const chainCount = (this.chainCounts.get(chainId) ?? 0) + 1;
    if (chainCount > SIM_LIMITS.maxChainDepth + 2) return null;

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
   TIER 3 — PERSISTENT EVENT LEDGER + LIGHTWEIGHT ARCHIVE (YTL-004 & YTL-008)
   Retention classification:
     1. core_milestone : pet:awakened, pet:evolved, pet:fused,
                         region:first_visit, region:restored
                         (NEVER lost to normal or equal-priority floods!)
     2. referenced     : referenced by pet memories, causeEventId,
                         relatedEventIds, or story queries
     3. causal_origin  : compact origin record for emergent events triggered
                         by short-term actions (causal:action_origin)
     4. emergent       : normal persistent emergent events (bounded to 120)
   ========================================================================== */

export const PERSISTENT_EVENT_TYPES = new Set([
  'pet:awakened',
  'pet:evolved',
  'pet:fused',
  'region:first_visit',
  'region:restored',
  'social:first_meeting',
  'social:milestone',
  'phenomenon:lab',
  'phenomenon:region',
  'region:skill_reaction',
  'expedition:toy_found',
  'expedition:wildlife_meet',
  'contest:won',
  'causal:action_origin',
]);

export const CORE_MILESTONE_TYPES = new Set([
  'pet:awakened',
  'pet:evolved',
  'pet:fused',
  'region:first_visit',
  'region:restored',
]);

export const EVENT_RETENTION_CLASSES = Object.freeze({
  CORE_MILESTONE: 'core_milestone',
  REFERENCED: 'referenced',
  CAUSAL_ORIGIN: 'causal_origin',
  EMERGENT: 'emergent',
});

export function classifyPersistentEvent(ev, refIds = null) {
  if (!ev || typeof ev !== 'object') return EVENT_RETENTION_CLASSES.EMERGENT;
  if (CORE_MILESTONE_TYPES.has(ev.type)) return EVENT_RETENTION_CLASSES.CORE_MILESTONE;
  if (ev.type === 'causal:action_origin' || ev.retentionClass === EVENT_RETENTION_CLASSES.CAUSAL_ORIGIN) {
    return EVENT_RETENTION_CLASSES.CAUSAL_ORIGIN;
  }
  if (refIds && ev.eventId && refIds.has(ev.eventId)) {
    return EVENT_RETENTION_CLASSES.REFERENCED;
  }
  if (ev.retentionClass === EVENT_RETENTION_CLASSES.CORE_MILESTONE) {
    return EVENT_RETENTION_CLASSES.CORE_MILESTONE;
  }
  if (ev.retentionClass === EVENT_RETENTION_CLASSES.REFERENCED) {
    return EVENT_RETENTION_CLASSES.REFERENCED;
  }
  return EVENT_RETENTION_CLASSES.EMERGENT;
}

export function createPersistentEventStore() {
  return {
    seq: 0,
    items: [],
    archive: [],
    metrics: {
      prunedCount: 0,
      archivedCount: 0,
      recoveredCount: 0,
      unrecoverableLegacyIds: [],
      budgetConstrained: false,
    },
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

function cleanSimTime(rawVal) {
  if (rawVal === null || rawVal === undefined || rawVal === '') return null;
  const n = Number(rawVal);
  if (!Number.isFinite(n) || n < 0) return null;
  return Math.round(n * 10) / 10;
}

function cleanPersistentEvent(raw, opts = {}) {
  if (!raw || typeof raw !== 'object' || typeof raw.eventId !== 'string' || typeof raw.type !== 'string') {
    return null;
  }
  const isArchived = opts.forceArchived ?? Boolean(raw.isArchived);
  const recordKind = opts.forceRecordKind
    || (typeof raw.recordKind === 'string' ? raw.recordKind : (isArchived ? 'archive_summary' : 'full'));
  const maxParticipants = isArchived ? 6 : 8;
  const maxTags = isArchived ? 6 : 8;
  const maxSummary = isArchived ? 96 : 140;

  const participants = Array.isArray(raw.participants)
    ? raw.participants.map(cleanParticipant).filter(Boolean).slice(0, maxParticipants)
    : [];
  const skills = Array.isArray(raw.skills)
    ? [...new Set(raw.skills.filter((s) => typeof s === 'string' && s.length > 0))].slice(0, 6)
    : [];
  const tags = Array.isArray(raw.tags)
    ? [...new Set(raw.tags.filter((t) => typeof t === 'string' && t.length > 0))].slice(0, maxTags)
    : [];
  const relatedEventIds = Array.isArray(raw.relatedEventIds)
    ? [...new Set(raw.relatedEventIds.filter((id) => typeof id === 'string' && id.length > 0))].slice(0, 8)
    : [];

  // Preserve null for legacy events lacking simTime (never fabricate timestamps — Section 12)
  const hasSimTime = raw.simTime !== null && raw.simTime !== undefined && raw.simTime !== '';
  const simTime = hasSimTime ? cleanSimTime(raw.simTime) : null;

  const causeEventId = typeof raw.causeEventId === 'string' && raw.causeEventId.length > 0
    ? raw.causeEventId.slice(0, 48)
    : null;
  const causeKind = typeof raw.causeKind === 'string'
    ? raw.causeKind
    : (causeEventId ? 'persistent_event' : 'spontaneous');

  const cleaned = {
    eventId: raw.eventId.slice(0, 48),
    type: raw.type,
    day: Math.max(1, Math.floor(Number(raw.day) || 1)),
    phase: Math.min(2, Math.max(0, Math.floor(Number(raw.phase) || 0))),
    simTime,
    scope: typeof raw.scope === 'string' ? raw.scope : 'lab',
    areaId: Number.isInteger(raw.areaId) ? raw.areaId : null,
    objectId: typeof raw.objectId === 'string' ? raw.objectId : null,
    phenomenonId: typeof raw.phenomenonId === 'string' ? raw.phenomenonId : null,
    initiatorUid: Number.isInteger(raw.initiatorUid) ? raw.initiatorUid : null,
    participants,
    skills,
    causeEventId,
    causeKind,
    relatedEventIds,
    chainId: typeof raw.chainId === 'string' && raw.chainId.length > 0 ? raw.chainId.slice(0, 48) : null,
    outcome: raw.outcome && typeof raw.outcome === 'object' ? deepClone(raw.outcome) : {},
    importance: Math.min(5, Math.max(1, Math.floor(Number(raw.importance) || 3))),
    tags,
    summary: typeof raw.summary === 'string' ? raw.summary.slice(0, maxSummary) : '',
    retentionClass: classifyPersistentEvent(raw),
    recordKind,
    isArchived,
  };
  return cleaned;
}

/**
 * Convert a full persistent event into a compact lightweight archive summary record
 * while keeping the EXACT same eventId and all Story/Memory/Causality fields (Section 07).
 */
export function toLightweightArchiveRecord(ev) {
  if (!ev || typeof ev !== 'object') return null;
  const compactOutcome = {};
  if (ev.outcome && typeof ev.outcome === 'object') {
    for (const [k, v] of Object.entries(ev.outcome)) {
      if (v === null || typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean') {
        compactOutcome[k] = typeof v === 'string' ? v.slice(0, 48) : v;
      } else if (Array.isArray(v)) {
        compactOutcome[k] = v.slice(0, 4).map((x) => (typeof x === 'string' ? x.slice(0, 24) : x));
      }
    }
  }
  return cleanPersistentEvent(
    {
      ...ev,
      outcome: compactOutcome,
      retentionClass: classifyPersistentEvent(ev),
    },
    {
      forceArchived: true,
      forceRecordKind: ev.recordKind === 'recovered_summary' ? 'recovered_summary' : 'archive_summary',
    }
  );
}

function ensureStoreShape(store) {
  if (!store || typeof store !== 'object') return createPersistentEventStore();
  if (!Array.isArray(store.items)) store.items = [];
  if (!Array.isArray(store.archive)) store.archive = [];
  if (!Number.isInteger(store.seq)) {
    store.seq = store.items.length + store.archive.length;
  }
  if (!store.metrics || typeof store.metrics !== 'object') {
    store.metrics = {
      prunedCount: 0,
      archivedCount: 0,
      recoveredCount: 0,
      unrecoverableLegacyIds: [],
      budgetConstrained: false,
    };
  }
  if (!Array.isArray(store.metrics.unrecoverableLegacyIds)) {
    store.metrics.unrecoverableLegacyIds = [];
  }
  return store;
}

/**
 * Collect all eventIds actively referenced by pet memories, persistent events,
 * archive entries, causal chains, and optional external story references (Section 06).
 */
export function collectActiveEventReferences(gameStateOrSim, extraRefIds = null) {
  const refs = new Set();
  const sim = gameStateOrSim?.sim ? gameStateOrSim.sim : gameStateOrSim;

  if (extraRefIds) {
    for (const id of extraRefIds) {
      if (typeof id === 'string' && id.length > 0) refs.add(id);
    }
  }

  if (sim?.pets && typeof sim.pets === 'object') {
    for (const rec of Object.values(sim.pets)) {
      const mems = [
        ...(Array.isArray(rec?.memory?.important) ? rec.memory.important : []),
        ...(Array.isArray(rec?.memory?.recent) ? rec.memory.recent : []),
      ];
      for (const m of mems) {
        if (typeof m?.eventId === 'string' && m.eventId.length > 0) {
          refs.add(m.eventId);
        }
      }
    }
  }

  // Transitive closure across causeEventId & relatedEventIds in items + archive
  const store = sim?.events;
  const byId = new Map();
  for (const ev of store?.items || []) {
    if (ev?.eventId) byId.set(ev.eventId, ev);
  }
  for (const ev of store?.archive || []) {
    if (ev?.eventId && !byId.has(ev.eventId)) byId.set(ev.eventId, ev);
  }

  // Seed direct causal links from all surviving events
  for (const ev of byId.values()) {
    if (ev.causeEventId) refs.add(ev.causeEventId);
    if (Array.isArray(ev.relatedEventIds)) {
      for (const rid of ev.relatedEventIds) refs.add(rid);
    }
  }

  // Expand transitively (bounded loop to prevent cycles)
  const queue = [...refs];
  const visited = new Set(refs);
  while (queue.length > 0) {
    const id = queue.shift();
    const ev = byId.get(id);
    if (!ev) continue;
    const nextLinks = [];
    if (ev.causeEventId) nextLinks.push(ev.causeEventId);
    if (Array.isArray(ev.relatedEventIds)) nextLinks.push(...ev.relatedEventIds);
    for (const linkId of nextLinks) {
      if (!visited.has(linkId)) {
        visited.add(linkId);
        refs.add(linkId);
        queue.push(linkId);
      }
    }
  }

  return refs;
}

function buildTransitiveProtectedRefs(store, externalRefIds = null) {
  const refs = new Set();
  if (externalRefIds) {
    for (const id of externalRefIds) {
      if (typeof id === 'string' && id.length > 0) refs.add(id);
    }
  }

  const byId = new Map();
  for (const ev of store.items) if (ev?.eventId) byId.set(ev.eventId, ev);
  for (const ev of store.archive) if (ev?.eventId && !byId.has(ev.eventId)) byId.set(ev.eventId, ev);

  for (const ev of byId.values()) {
    if (ev.causeEventId) refs.add(ev.causeEventId);
    if (Array.isArray(ev.relatedEventIds)) {
      for (const rid of ev.relatedEventIds) refs.add(rid);
    }
  }

  const queue = [...refs];
  const visited = new Set(refs);
  while (queue.length > 0) {
    const id = queue.shift();
    const ev = byId.get(id);
    if (!ev) continue;
    const links = [ev.causeEventId, ...(ev.relatedEventIds || [])].filter(Boolean);
    for (const l of links) {
      if (!visited.has(l)) {
        visited.add(l);
        refs.add(l);
        queue.push(l);
      }
    }
  }
  return refs;
}

function pushArchiveRecord(store, record) {
  if (!record?.eventId) return;
  const idx = store.archive.findIndex((a) => a.eventId === record.eventId);
  if (idx >= 0) {
    // Prefer archive_summary over recovered_summary if upgrading
    if (store.archive[idx].recordKind === 'recovered_summary' && record.recordKind === 'archive_summary') {
      store.archive[idx] = record;
    }
    return;
  }
  store.archive.push(record);
}

/**
 * Enforce bounded capacity on the lightweight archive without silently breaking
 * active references or losing core milestones (Section 09).
 */
export function enforceArchiveCap(
  store,
  maxArchive = SIM_LIMITS.maxArchivedEvents,
  externalRefIds = null,
  pinnedEventId = null
) {
  ensureStoreShape(store);
  if (store.archive.length <= maxArchive) {
    store.metrics.budgetConstrained = false;
    return;
  }

  const protectedRefs = buildTransitiveProtectedRefs(store, externalRefIds);
  if (typeof pinnedEventId === 'string' && pinnedEventId) protectedRefs.add(pinnedEventId);

  while (store.archive.length > maxArchive) {
    // 1. Drop oldest unreferenced non-core_milestone archive entry
    const dropIdx = store.archive.findIndex(
      (ev) => !CORE_MILESTONE_TYPES.has(ev.type) && !protectedRefs.has(ev.eventId)
    );
    if (dropIdx >= 0) {
      store.archive.splice(dropIdx, 1);
      store.metrics.prunedCount++;
      continue;
    }
    // 2. All remaining archived entries are core_milestone or actively referenced!
    // Never silently delete a referenced or core_milestone record — mark verifiable constraint.
    store.metrics.budgetConstrained = true;
    break;
  }
}

/**
 * Reference-aware, classification-aware capacity control for g.sim.events (Sections 04–07, 09).
 * - Keeps store.items.length <= maxCount (default 120).
 * - Never deletes core_milestone or actively referenced events: compacts overflow into
 *   store.archive preserving exact eventId and causality!
 * - Protects `pinnedEventId` (e.g. a newly inserted record) from self-evicting before its
 *   caller can attach memories or causal child links.
 */
export function enforcePersistentEventCap(
  store,
  maxCount = SIM_LIMITS.maxPersistentEvents,
  refContext = null,
  pinnedEventId = null
) {
  ensureStoreShape(store);
  const externalRefIds = refContext instanceof Set
    ? refContext
    : (refContext ? collectActiveEventReferences(refContext) : null);

  let protectedRefs = buildTransitiveProtectedRefs(store, externalRefIds);
  if (typeof pinnedEventId === 'string' && pinnedEventId) protectedRefs.add(pinnedEventId);

  while (store.items.length > maxCount) {
    // Step 1: Drop oldest UNREFERENCED normal emergent event (lowest importance first)
    const findUnreferencedEmergent = (maxImp) => store.items.findIndex((ev) => {
      if (pinnedEventId && ev.eventId === pinnedEventId) return false;
      const cls = classifyPersistentEvent(ev, protectedRefs);
      return cls === EVENT_RETENTION_CLASSES.EMERGENT && ev.importance <= maxImp;
    });

    let dropIdx = findUnreferencedEmergent(3);
    if (dropIdx < 0) dropIdx = findUnreferencedEmergent(4);
    if (dropIdx < 0) dropIdx = findUnreferencedEmergent(5);

    if (dropIdx >= 0) {
      store.items.splice(dropIdx, 1);
      store.metrics.prunedCount++;
      continue;
    }

    // Step 2: All remaining >maxCount items are protected (referenced / causal_origin / core_milestone).
    // Demote the oldest non-core_milestone item into lightweight archive (exact eventId preserved!).
    // Only if ALL items in items[] are core_milestone, demote the oldest core_milestone into archive
    // (where core_milestone is permanently protected from eviction!).
    let archiveIdx = store.items.findIndex(
      (ev) => !CORE_MILESTONE_TYPES.has(ev.type) && (!pinnedEventId || ev.eventId !== pinnedEventId)
    );
    if (archiveIdx < 0) {
      archiveIdx = store.items.findIndex((ev) => !pinnedEventId || ev.eventId !== pinnedEventId);
    }
    if (archiveIdx < 0) archiveIdx = 0;

    const [demoted] = store.items.splice(archiveIdx, 1);
    const archived = toLightweightArchiveRecord(demoted);
    if (archived) {
      archived.retentionClass = classifyPersistentEvent(demoted, protectedRefs);
      pushArchiveRecord(store, archived);
      store.metrics.archivedCount++;
    }
    protectedRefs = buildTransitiveProtectedRefs(store, externalRefIds);
    if (typeof pinnedEventId === 'string' && pinnedEventId) protectedRefs.add(pinnedEventId);
  }

  // Recompute protected refs after active pruning and garbage-collect any orphaned
  // `causal:action_origin` entries whose child emergent events have been pruned and
  // which are no longer referenced by any memory or surviving event (keeps 100h saves compact!).
  protectedRefs = buildTransitiveProtectedRefs(store, externalRefIds);
  if (typeof pinnedEventId === 'string' && pinnedEventId) protectedRefs.add(pinnedEventId);
  if (store.archive.length > 0) {
    const beforeLen = store.archive.length;
    store.archive = store.archive.filter(
      (ev) => ev.type !== 'causal:action_origin' || protectedRefs.has(ev.eventId)
    );
    const swept = beforeLen - store.archive.length;
    if (swept > 0) store.metrics.prunedCount += swept;
  }

  enforceArchiveCap(store, SIM_LIMITS.maxArchivedEvents, externalRefIds, pinnedEventId);
}

export function sanitizePersistentEventStore(raw, refContext = null) {
  const store = createPersistentEventStore();
  if (!raw || typeof raw !== 'object') return store;

  const seenIds = new Set();
  const rawItems = Array.isArray(raw.items) ? raw.items : [];
  for (const r of rawItems) {
    const cleaned = cleanPersistentEvent(r, { forceArchived: false, forceRecordKind: 'full' });
    if (!cleaned || seenIds.has(cleaned.eventId)) continue;
    seenIds.add(cleaned.eventId);
    store.items.push(cleaned);
  }

  const rawArchive = Array.isArray(raw.archive) ? raw.archive : [];
  for (const r of rawArchive) {
    const cleaned = cleanPersistentEvent(r, {
      forceArchived: true,
      forceRecordKind: r?.recordKind === 'recovered_summary' ? 'recovered_summary' : 'archive_summary',
    });
    if (!cleaned || seenIds.has(cleaned.eventId)) continue;
    seenIds.add(cleaned.eventId);
    store.archive.push(cleaned);
  }

  // Extract highest sequence number from seq and existing pe_*_N IDs
  let maxSeq = Math.max(store.items.length + store.archive.length, Math.floor(Number(raw.seq) || 0));
  for (const ev of [...store.items, ...store.archive]) {
    const m = /_(\d+)$/.exec(ev.eventId);
    if (m) maxSeq = Math.max(maxSeq, Number(m[1]));
  }
  store.seq = maxSeq;

  if (raw.metrics && typeof raw.metrics === 'object') {
    store.metrics.prunedCount = Math.max(0, Math.floor(Number(raw.metrics.prunedCount) || 0));
    store.metrics.archivedCount = Math.max(0, Math.floor(Number(raw.metrics.archivedCount) || 0));
    store.metrics.recoveredCount = Math.max(0, Math.floor(Number(raw.metrics.recoveredCount) || 0));
    store.metrics.budgetConstrained = Boolean(raw.metrics.budgetConstrained);
    if (Array.isArray(raw.metrics.unrecoverableLegacyIds)) {
      store.metrics.unrecoverableLegacyIds = [...new Set(
        raw.metrics.unrecoverableLegacyIds.filter((id) => typeof id === 'string' && id.length > 0)
      )].slice(-64);
    }
  }

  enforcePersistentEventCap(store, SIM_LIMITS.maxPersistentEvents, refContext);
  return store;
}

/**
 * Find a raw event record by ID across active items and lightweight archive.
 */
export function findPersistentEventRaw(store, eventId) {
  if (!store || typeof eventId !== 'string' || !eventId) return null;
  const active = Array.isArray(store.items) ? store.items.find((e) => e.eventId === eventId) : null;
  if (active) return active;
  const archived = Array.isArray(store.archive) ? store.archive.find((e) => e.eventId === eventId) : null;
  return archived || null;
}

/**
 * Record a persistent important/emergent event into g.sim.events with a stable unique eventId.
 * Deduplicates across both items and archive when `uniqueKey` is provided.
 * Accepts optional `refContext` (gameState, sim, or Set of protected eventIds) so pruning
 * never deletes actively referenced events!
 */
export function recordPersistentEvent(store, entry, seed = 1, refContext = null) {
  if (!store || !entry || typeof entry.type !== 'string') return null;
  ensureStoreShape(store);

  if (entry.uniqueKey) {
    const ukTag = `uk:${entry.uniqueKey}`;
    const existing = store.items.find((e) => e.tags.includes(ukTag))
      || store.archive.find((e) => e.tags.includes(ukTag));
    if (existing) return existing;
  }

  const seedTag = ((Number(seed) >>> 0) || 1).toString(36).slice(0, 6);
  const nextSeq = ++store.seq;
  const eventId = `pe_${seedTag}_${nextSeq}`;

  const tags = Array.isArray(entry.tags) ? [...entry.tags] : [];
  if (entry.uniqueKey) tags.push(`uk:${entry.uniqueKey}`);

  const record = cleanPersistentEvent(
    {
      ...entry,
      eventId,
      tags,
      simTime: entry.simTime !== undefined ? entry.simTime : 0,
    },
    { forceArchived: false, forceRecordKind: 'full' }
  );
  if (!record) return null;

  store.items.push(record);
  enforcePersistentEventCap(store, SIM_LIMITS.maxPersistentEvents, refContext, record.eventId);
  return record;
}

/**
 * Record a compact causal origin record directly into the lightweight archive when a
 * persistent emergent event was triggered by a real short-term action/event (Section 08).
 * Never consumes one of the 120 active ledger slots while keeping full causal traceability!
 */
export function recordCausalOriginEvent(store, originEntry, seed = 1, refContext = null) {
  if (!store || !originEntry || typeof originEntry.actionType !== 'string' || !originEntry.actionType) {
    return null;
  }
  ensureStoreShape(store);

  const seedTag = ((Number(seed) >>> 0) || 1).toString(36).slice(0, 6);
  const nextSeq = ++store.seq;
  const eventId = `pe_${seedTag}_${nextSeq}`;

  const tags = [
    'causal_origin',
    originEntry.actionType,
    ...(Array.isArray(originEntry.tags) ? originEntry.tags : []),
  ];

  const record = cleanPersistentEvent(
    {
      eventId,
      type: 'causal:action_origin',
      day: originEntry.day ?? 1,
      phase: originEntry.phase ?? 0,
      simTime: originEntry.simTime !== undefined ? originEntry.simTime : 0,
      scope: originEntry.scope || 'lab',
      areaId: originEntry.areaId ?? null,
      objectId: originEntry.objectId ?? null,
      phenomenonId: null,
      initiatorUid: originEntry.initiatorUid ?? null,
      participants: Array.isArray(originEntry.participants) ? originEntry.participants.slice(0, 2) : [],
      skills: Array.isArray(originEntry.skills) ? originEntry.skills.slice(0, 2) : [],
      causeEventId: null,
      causeKind: 'action_root',
      relatedEventIds: [],
      chainId: originEntry.chainId || null,
      outcome: { actionType: originEntry.actionType },
      importance: 2,
      tags,
      summary: (originEntry.summary || `起点:${originEntry.actionType}`).slice(0, 40),
      retentionClass: EVENT_RETENTION_CLASSES.CAUSAL_ORIGIN,
    },
    { forceArchived: true, forceRecordKind: 'archive_summary' }
  );
  if (!record) return null;

  pushArchiveRecord(store, record);
  const externalRefs = refContext instanceof Set
    ? refContext
    : (refContext ? collectActiveEventReferences(refContext) : null);
  enforceArchiveCap(store, SIM_LIMITS.maxArchivedEvents, externalRefs, record.eventId);
  return record;
}

const MEMORY_KIND_TO_RECOVERED_TYPE = {
  awaken: 'pet:awakened',
  evolve: 'pet:evolved',
  fusion_birth: 'pet:fused',
  first_area: 'region:first_visit',
  area_restored: 'region:restored',
  first_friend: 'social:first_meeting',
  social_milestone: 'social:milestone',
  rare_phenomenon: 'phenomenon:lab',
  phenomenon: 'phenomenon:lab',
  region_skill: 'region:skill_reaction',
  toy_found: 'expedition:toy_found',
  wildlife_meet: 'expedition:wildlife_meet',
  contest_win: 'contest:won',
};

/**
 * Reconcile broken eventId references in legacy Ver.3.0.1 saves (Section 10):
 * - If factual evidence exists in pet memories for a missing eventId, reconstruct
 *   a factual `recovered_summary` archive record (NEVER fabricating simTime or fiction).
 * - If no factual data exists anywhere in the save for a dangling ID, DO NOT fabricate;
 *   record it in `store.metrics.unrecoverableLegacyIds` so API callers can explicitly
 *   distinguish missing legacy history from active/archived events.
 * - NEVER deletes existing pet memories or formal progress!
 */
export function reconcilePersistentEventReferences(g) {
  if (!g?.sim?.events) return { recovered: 0, unrecoverable: [] };
  const store = ensureStoreShape(g.sim.events);
  const petsByUid = new Map((g.pets || []).map((p) => [p.uid, p]));

  // Gather factual memory evidence grouped by missing eventId
  const missingByMemory = new Map(); // eventId -> Array<{ uid, pet, mem }>
  for (const [uidStr, rec] of Object.entries(g.sim.pets || {})) {
    const uid = Number(uidStr);
    const pet = petsByUid.get(uid) || null;
    const allMems = [
      ...(Array.isArray(rec?.memory?.important) ? rec.memory.important : []),
      ...(Array.isArray(rec?.memory?.recent) ? rec.memory.recent : []),
    ];
    for (const mem of allMems) {
      if (!mem?.eventId) continue;
      if (findPersistentEventRaw(store, mem.eventId)) continue;
      if (!missingByMemory.has(mem.eventId)) missingByMemory.set(mem.eventId, []);
      missingByMemory.get(mem.eventId).push({ uid, pet, mem });
    }
  }

  let recovered = 0;
  for (const [eventId, sources] of missingByMemory.entries()) {
    const first = sources[0];
    const m = first.mem;
    const participants = [];
    const seenUids = new Set();
    for (const src of sources) {
      if (!seenUids.has(src.uid)) {
        seenUids.add(src.uid);
        participants.push({
          uid: src.uid,
          speciesId: src.pet?.id || '',
          name: src.pet?.name || '',
          role: src.mem.role || 'participant',
        });
      }
      if (Number.isInteger(src.mem.otherUid) && !seenUids.has(src.mem.otherUid)) {
        const otherPet = petsByUid.get(src.mem.otherUid);
        seenUids.add(src.mem.otherUid);
        participants.push({
          uid: src.mem.otherUid,
          speciesId: otherPet?.id || '',
          name: otherPet?.name || src.mem.otherName || '',
          role: 'partner',
        });
      }
    }
    const skills = [...new Set(sources.map((s) => s.mem.skill).filter(Boolean))];
    const inferredType = MEMORY_KIND_TO_RECOVERED_TYPE[m.kind] || 'legacy:memory_event';
    const scope = Number.isInteger(m.areaId)
      ? 'region'
      : (['awaken', 'evolve', 'fusion_birth', 'contest_win'].includes(m.kind) ? 'formal' : 'lab');

    const record = cleanPersistentEvent(
      {
        eventId,
        type: inferredType,
        day: m.day,
        phase: m.phase,
        simTime: null, // NEVER fabricate unknown legacy simTime!
        scope,
        areaId: m.areaId ?? null,
        objectId: m.objectId ?? null,
        phenomenonId: m.phenomenonId ?? null,
        initiatorUid: participants[0]?.uid ?? null,
        participants,
        skills,
        causeEventId: null,
        causeKind: 'legacy_unknown',
        relatedEventIds: [],
        chainId: null,
        outcome: {
          recoveredFrom: 'pet_memory',
          memoryKind: m.kind,
          extra: m.extra || null,
        },
        importance: m.importance || 3,
        tags: ['recovered_from_memory', m.kind],
        summary: `旧セーブの記憶記録から復元された出来事（${m.kind}）`,
        retentionClass: CORE_MILESTONE_TYPES.has(inferredType)
          ? EVENT_RETENTION_CLASSES.CORE_MILESTONE
          : EVENT_RETENTION_CLASSES.REFERENCED,
      },
      { forceArchived: true, forceRecordKind: 'recovered_summary' }
    );
    if (record) {
      pushArchiveRecord(store, record);
      store.metrics.recoveredCount++;
      recovered++;
      // Remove from unrecoverableLegacyIds if previously listed
      store.metrics.unrecoverableLegacyIds = store.metrics.unrecoverableLegacyIds.filter((id) => id !== eventId);
    }
  }

  // Check dangling causeEventId / relatedEventIds that had NO factual source anywhere in the save
  const unrecoverableSet = new Set(store.metrics.unrecoverableLegacyIds || []);
  for (const ev of [...store.items, ...store.archive]) {
    const links = [ev.causeEventId, ...(ev.relatedEventIds || [])].filter(Boolean);
    for (const lid of links) {
      if (!findPersistentEventRaw(store, lid)) {
        unrecoverableSet.add(lid);
      } else {
        unrecoverableSet.delete(lid);
      }
    }
  }
  store.metrics.unrecoverableLegacyIds = [...unrecoverableSet].slice(-64);

  const refs = collectActiveEventReferences(g);
  enforcePersistentEventCap(store, SIM_LIMITS.maxPersistentEvents, refs);
  return { recovered, unrecoverable: store.metrics.unrecoverableLegacyIds.slice() };
}

/**
 * Resolve a single eventId across active ledger, lightweight archive, and legacy
 * unrecoverable registry (Sections 06, 07, 10).
 */
export function resolvePersistentEvent(store, eventId) {
  if (!eventId || typeof eventId !== 'string') {
    return deepFreeze({
      found: false,
      status: 'not_found',
      recordKind: null,
      isArchived: false,
      event: null,
      causeEvent: null,
    });
  }
  const active = Array.isArray(store?.items) ? store.items.find((e) => e.eventId === eventId) : null;
  const archived = !active && Array.isArray(store?.archive)
    ? store.archive.find((e) => e.eventId === eventId)
    : null;
  const ev = active || archived;

  if (ev) {
    const causeRaw = ev.causeEventId ? findPersistentEventRaw(store, ev.causeEventId) : null;
    const status = active
      ? 'active'
      : (ev.recordKind === 'recovered_summary' ? 'recovered_legacy' : 'archived');
    return deepFreeze({
      found: true,
      status,
      recordKind: ev.recordKind || (active ? 'full' : 'archive_summary'),
      isArchived: !active,
      event: deepClone(ev),
      causeEvent: causeRaw ? deepClone(causeRaw) : null,
    });
  }

  const isLegacyMissing = Array.isArray(store?.metrics?.unrecoverableLegacyIds)
    && store.metrics.unrecoverableLegacyIds.includes(eventId);
  return deepFreeze({
    found: false,
    status: isLegacyMissing ? 'missing_legacy_history' : 'not_found',
    recordKind: isLegacyMissing ? 'unrecoverable_legacy' : null,
    isArchived: false,
    event: null,
    causeEvent: null,
  });
}

/**
 * Walk causal chain from oldest root cause to target eventId (cycle-safe, deeply frozen).
 */
export function getEventCausalChain(store, eventId, maxDepth = 6) {
  const chain = [];
  const visited = new Set();
  let curId = eventId;
  let depth = 0;
  while (typeof curId === 'string' && curId && !visited.has(curId) && depth < maxDepth) {
    visited.add(curId);
    const raw = findPersistentEventRaw(store, curId);
    if (!raw) break;
    chain.unshift(deepClone(raw));
    curId = raw.causeEventId;
    depth++;
  }
  return deepFreeze(chain);
}

/**
 * Audit referential integrity across all pets' memories, active items, and archive.
 */
export function auditPersistentEventIntegrity(g) {
  const store = g?.sim?.events;
  const items = Array.isArray(store?.items) ? store.items : [];
  const archive = Array.isArray(store?.archive) ? store.archive : [];
  const unrecoverableSet = new Set(store?.metrics?.unrecoverableLegacyIds || []);

  const brokenMemoryRefs = [];
  const brokenCausalRefs = [];
  const legacyUnrecoverableRefs = [];

  for (const [uidStr, rec] of Object.entries(g?.sim?.pets || {})) {
    const uid = Number(uidStr);
    for (const scopeName of ['important', 'recent']) {
      for (const m of rec?.memory?.[scopeName] || []) {
        if (!m?.eventId) continue;
        if (!findPersistentEventRaw(store, m.eventId)) {
          if (unrecoverableSet.has(m.eventId)) {
            legacyUnrecoverableRefs.push({ source: 'memory', uid, scope: scopeName, eventId: m.eventId });
          } else {
            brokenMemoryRefs.push({ uid, scope: scopeName, kind: m.kind, eventId: m.eventId });
          }
        }
      }
    }
  }

  for (const ev of [...items, ...archive]) {
    const links = [ev.causeEventId, ...(ev.relatedEventIds || [])].filter(Boolean);
    for (const lid of links) {
      if (!findPersistentEventRaw(store, lid)) {
        if (unrecoverableSet.has(lid)) {
          legacyUnrecoverableRefs.push({ source: 'event', fromEventId: ev.eventId, eventId: lid });
        } else {
          brokenCausalRefs.push({ fromEventId: ev.eventId, targetEventId: lid });
        }
      }
    }
  }

  const all = [...items, ...archive];
  const coreMilestoneCount = all.filter((e) => CORE_MILESTONE_TYPES.has(e.type)).length;

  return deepFreeze({
    totalActive: items.length,
    totalArchived: archive.length,
    totalCombined: all.length,
    coreMilestoneCount,
    brokenMemoryRefsCount: brokenMemoryRefs.length,
    brokenCausalRefsCount: brokenCausalRefs.length,
    totalBrokenRefsCount: brokenMemoryRefs.length + brokenCausalRefs.length,
    legacyUnrecoverableCount: legacyUnrecoverableRefs.length,
    brokenMemoryRefs,
    brokenCausalRefs,
    legacyUnrecoverableRefs,
    metrics: deepClone(store?.metrics || {}),
  });
}

function getSeqOrder(ev, fallbackIdx) {
  const m = /_(\d+)$/.exec(ev?.eventId || '');
  return m ? Number(m[1]) : fallbackIdx;
}

/**
 * Filter persistent events across active ledger and (by default) lightweight archive.
 * Fixes YTL-008: formally validates & applies inclusive `sinceSimTime` (and optional
 * `untilSimTime`) across both full and archived records BEFORE applying `limit`.
 * Returns deeply cloned, deeply frozen immutable DTOs.
 */
export function queryPersistentEvents(store, filter = {}) {
  const f = filter || {};

  // Validate sinceSimTime strictly (Section 12): invalid non-finite/non-numeric value -> []
  const hasSince = f.sinceSimTime !== undefined && f.sinceSimTime !== null;
  if (hasSince && (typeof f.sinceSimTime !== 'number' || !Number.isFinite(f.sinceSimTime))) {
    return deepFreeze([]);
  }
  const hasUntil = f.untilSimTime !== undefined && f.untilSimTime !== null;
  if (hasUntil && (typeof f.untilSimTime !== 'number' || !Number.isFinite(f.untilSimTime))) {
    return deepFreeze([]);
  }

  const includeArchived = f.includeArchived !== false;
  const activeItems = Array.isArray(store?.items) ? store.items : [];
  const archivedItems = includeArchived && Array.isArray(store?.archive) ? store.archive : [];

  // Combine with active full records taking precedence if same eventId ever appeared twice
  const byId = new Map();
  for (const ev of archivedItems) {
    if (ev?.eventId) byId.set(ev.eventId, ev);
  }
  for (const ev of activeItems) {
    if (ev?.eventId) byId.set(ev.eventId, ev);
  }

  const combined = [...byId.values()].sort((a, b) => {
    const ta = typeof a.simTime === 'number' && Number.isFinite(a.simTime) ? a.simTime : -1;
    const tb = typeof b.simTime === 'number' && Number.isFinite(b.simTime) ? b.simTime : -1;
    if (ta !== tb) return ta - tb;
    return getSeqOrder(a, 0) - getSeqOrder(b, 0);
  });

  // Support participantUid and petUid alias cleanly
  const targetParticipantUid = f.participantUid !== undefined
    ? Number(f.participantUid)
    : (f.petUid !== undefined ? Number(f.petUid) : undefined);

  const matched = combined.filter((ev) => {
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
    if (f.retentionClass !== undefined && ev.retentionClass !== f.retentionClass) return false;
    if (f.recordKind !== undefined) {
      if (Array.isArray(f.recordKind)) {
        if (!f.recordKind.includes(ev.recordKind)) return false;
      } else if (ev.recordKind !== f.recordKind) {
        return false;
      }
    }
    if (f.skill !== undefined && !ev.skills.includes(f.skill)) return false;
    if (f.tag !== undefined && !ev.tags.includes(f.tag)) return false;

    // Formal time-boundary evaluation (YTL-008):
    // Legacy events with null/missing simTime NEVER match a time-bounded query (no fabrication!).
    if (hasSince) {
      if (typeof ev.simTime !== 'number' || !Number.isFinite(ev.simTime)) return false;
      if (ev.simTime < f.sinceSimTime) return false;
    }
    if (hasUntil) {
      if (typeof ev.simTime !== 'number' || !Number.isFinite(ev.simTime)) return false;
      if (ev.simTime > f.untilSimTime) return false;
    }

    if (targetParticipantUid !== undefined) {
      const found = ev.participants.find(
        (p) => p.uid === targetParticipantUid && (f.role === undefined || p.role === f.role)
      );
      if (!found) return false;
    } else if (f.role !== undefined) {
      if (!ev.participants.some((p) => p.role === f.role)) return false;
    }
    return true;
  });

  // Apply limit STRICTLY AFTER all filters (including sinceSimTime) — Section 13
  const limit = Number.isInteger(f.limit) && f.limit > 0 ? f.limit : matched.length;
  return deepFreeze(deepClone(matched.slice(-limit)));
}
