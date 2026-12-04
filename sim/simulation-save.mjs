/* ==========================================================================
   YUMEIRO TOY LAB Ver.3.0.2 — Persistent Save Schema, Ver.2.1 / Ver.3.0 /
   Ver.3.0.1 Migration & Read-Only Immutable Story Integration Interface
   Fixes YTL-002 (deeply cloned & frozen DTOs), YTL-004 (reference-safe
   persistent ledger + lightweight archive + legacy reconciliation),
   YTL-007 (lab rotation state), and YTL-008 (monotonic simTime & sinceSimTime).
   ========================================================================== */

import { species, areas } from '../data.mjs';
import { SIM_VERSION, SIM_LIMITS } from './simulation-config.mjs';
import { SeededRandom, hashString } from './simulation-clock.mjs';
import {
  deepClone,
  deepFreeze,
  createPersistentEventStore,
  sanitizePersistentEventStore,
  enforcePersistentEventCap,
  enforceArchiveCap,
  collectActiveEventReferences,
  reconcilePersistentEventReferences,
  resolvePersistentEvent,
  getEventCausalChain,
  auditPersistentEventIntegrity,
  findPersistentEventRaw,
  recordPersistentEvent,
  queryPersistentEvents,
} from './simulation-events.mjs';
import {
  generateIndividualPersonality,
  sanitizePersonality,
  derivePersonalitySummary,
} from './agent-personality.mjs';
import { createInitialNeeds, sanitizeNeeds } from './agent-needs.mjs';
import {
  createPetMemoryStore,
  createPetExperienceStore,
  sanitizeMemoryStore,
  sanitizeExperienceStore,
  recordMemory,
  deriveFavorites,
  formatMemoryText,
} from './agent-memory.mjs';
import { SocialGraph, deriveRelationLabel } from './agent-social.mjs';
import { createInitialEcology, sanitizeEcology, describeRegionEcology } from './region-ecology.mjs';
import { LAB_OBJECT_NAMES } from './environment-objects.mjs';
import { ACTION_LABELS } from './agent-ai.mjs';

export function createEmptyRotationState() {
  return {
    pinnedUids: [],  // User-selected non-leader UIDs kept in workshop (max SIM_LIMITS.maxPinnedLabPets)
    lastShownAt: {}, // uid (string) -> monotonic rotation counter
    showCounts: {},  // uid (string) -> times shown in workshop
    turnSeq: 0,      // Monotonic counter incremented on rotation
  };
}

export function sanitizeRotationState(raw, validUids = null) {
  const out = createEmptyRotationState();
  if (!raw || typeof raw !== 'object') return out;
  const isValid = (uid) => Number.isInteger(uid) && (!validUids || validUids.has(uid));

  if (Array.isArray(raw.pinnedUids)) {
    const seen = new Set();
    for (const u of raw.pinnedUids) {
      const n = Number(u);
      if (isValid(n) && !seen.has(n)) {
        seen.add(n);
        out.pinnedUids.push(n);
        if (out.pinnedUids.length >= SIM_LIMITS.maxPinnedLabPets) break;
      }
    }
  }
  if (raw.lastShownAt && typeof raw.lastShownAt === 'object') {
    for (const [k, v] of Object.entries(raw.lastShownAt)) {
      const n = Number(k);
      if (isValid(n) && Number.isFinite(Number(v)) && Number(v) >= 0) {
        out.lastShownAt[String(n)] = Math.floor(Number(v));
      }
    }
  }
  if (raw.showCounts && typeof raw.showCounts === 'object') {
    for (const [k, v] of Object.entries(raw.showCounts)) {
      const n = Number(k);
      if (isValid(n) && Number.isFinite(Number(v)) && Number(v) >= 0) {
        out.showCounts[String(n)] = Math.min(99999, Math.floor(Number(v)));
      }
    }
  }
  out.turnSeq = Math.max(0, Math.floor(Number(raw.turnSeq) || 0));
  return out;
}

/**
 * Create a clean Ver.3.0.1 simulation data block attached to g.sim.
 * Ephemeral runtime state (positions, paths, reservations, particles) is NEVER saved.
 */
export function createEmptySimState(seed = null, doneAreas = []) {
  return {
    simVersion: SIM_VERSION,
    seed: (Number(seed) >>> 0) || ((Date.now() ^ 0x9e3779b9) >>> 0),
    simTime: 0,
    pets: {},
    social: {},
    ecology: createInitialEcology(doneAreas),
    events: createPersistentEventStore(),
    rotation: createEmptyRotationState(),
    migratedFromV2: false,
  };
}

/**
 * Create persistent simulation record for a newly awakened/fused/migrated Toimel.
 */
export function createPetSimRecord(pet, opts = {}) {
  const {
    rng = null,
    day = 1,
    phase = 0,
    isMigration = false,
    origin = 'awaken',
    donorNames = [],
    eventId = null,
  } = opts;
  const personality = generateIndividualPersonality(pet.id, pet.uid, rng);
  const needs = createInitialNeeds(pet.uid, rng);
  const memory = createPetMemoryStore();
  const experience = createPetExperienceStore();

  // Only record verifiable facts — never fabricate past episodes during old-save migration
  if (!isMigration) {
    if (origin === 'fusion') {
      recordMemory(memory, {
        kind: 'fusion_birth',
        day,
        phase,
        importance: 5,
        mood: 'excited',
        extra: donorNames.join('と'),
        eventId,
        role: 'child',
      });
    } else {
      recordMemory(memory, {
        kind: 'awaken',
        day,
        phase,
        importance: 5,
        mood: 'happy',
        eventId,
        role: 'initiator',
      });
    }
  } else if (Array.isArray(pet.history) && pet.history.length > 0) {
    recordMemory(memory, {
      kind: 'evolve',
      day,
      phase,
      importance: 5,
      mood: 'happy',
      extra: pet.id,
    });
  }

  return {
    personality,
    needs,
    memory,
    experience,
    awakenedDay: isMigration ? null : day,
    origin,
  };
}

/**
 * Idempotently initialize or migrate g.sim from Ver.2.1 or Ver.3.0 (simVersion=1) save data.
 * Running this multiple times produces zero duplicate memories, edges, events, or pet records.
 * Existing Ver.3.0 high social values (including 100/100) are preserved strictly without reduction.
 */
export function ensureSimState(g, fixedSeed = null) {
  if (!g || typeof g !== 'object') return null;

  const isNewMigration = !g.sim || typeof g.sim !== 'object';
  const raw = isNewMigration ? {} : g.sim;
  const doneAreas = Array.isArray(g.done) ? g.done : [];
  const seed = fixedSeed !== null
    ? (Number(fixedSeed) >>> 0) || 1
    : (Number(raw.seed) >>> 0) || hashString(`yumeiro:${g.serial || 1}:${g.starter || 'none'}:${g.tick || 0}`);

  const rng = new SeededRandom(seed);
  const currentDay = 1 + Math.floor((g.tick || 0) / 3);
  const currentPhase = (g.tick || 0) % 3;
  const validUids = new Set((g.pets || []).map((p) => p.uid));

  const sim = {
    simVersion: SIM_VERSION,
    seed,
    simTime: Number.isFinite(Number(raw.simTime)) && Number(raw.simTime) >= 0
      ? Math.round(Number(raw.simTime) * 10) / 10
      : 0,
    pets: {},
    social: {},
    ecology: sanitizeEcology(raw.ecology, doneAreas),
    events: createPersistentEventStore(),
    rotation: sanitizeRotationState(raw.rotation, validUids),
    migratedFromV2: isNewMigration ? (g.pets?.length > 0 || g.tick > 0) : Boolean(raw.migratedFromV2),
  };

  for (const pet of g.pets || []) {
    const key = String(pet.uid);
    const prev = raw.pets?.[key];
    if (prev && typeof prev === 'object') {
      sim.pets[key] = {
        personality: sanitizePersonality(prev.personality, pet.id, pet.uid, rng),
        needs: sanitizeNeeds(prev.needs, pet.uid, rng),
        memory: sanitizeMemoryStore(prev.memory),
        experience: sanitizeExperienceStore(prev.experience),
        awakenedDay: Number.isInteger(prev.awakenedDay) ? prev.awakenedDay : null,
        origin: typeof prev.origin === 'string' ? prev.origin : 'awaken',
      };
    } else {
      sim.pets[key] = createPetSimRecord(pet, {
        rng,
        day: currentDay,
        phase: currentPhase,
        isMigration: isNewMigration,
        origin: 'awaken',
      });
    }
  }

  // Sanitize persistent events AFTER pets are populated so reference-aware cap knows all memories!
  const memoryRefs = collectActiveEventReferences({ sim });
  sim.events = sanitizePersistentEventStore(raw.events, memoryRefs);

  // Preserve monotonic simTime floor across Ver.3.0.1 -> Ver.3.0.2 migration and reloads (Section 12)
  let maxEventTime = sim.simTime;
  for (const ev of [...sim.events.items, ...sim.events.archive]) {
    if (typeof ev.simTime === 'number' && Number.isFinite(ev.simTime) && ev.simTime > maxEventTime) {
      maxEventTime = ev.simTime;
    }
  }
  sim.simTime = Math.round(maxEventTime * 10) / 10;

  // Reconcile sparse Social Graph (preserving Ver.3.0 values untouched) and prune orphaned UIDs
  const graph = new SocialGraph(raw.social || {});
  graph.prune(validUids);
  sim.social = graph.serialize();

  g.sim = sim;

  // Reconcile any pre-existing broken references from legacy Ver.3.0.1 saves without fabricating facts
  reconcilePersistentEventReferences(g);

  enforceSaveSizeBudget(g.sim, g);
  return g.sim;
}

/**
 * Guardrail ensuring g.sim stays well under localStorage limits even after long play,
 * while preserving core milestones and active event references (Section 09).
 */
export function enforceSaveSizeBudget(sim, gameState = null) {
  if (!sim) return;
  let size = JSON.stringify(sim).length;
  if (size <= SIM_LIMITS.maxSimSaveBytes) return;

  // 1. Trim non-important recent pet memories first (important milestones remain protected)
  for (const rec of Object.values(sim.pets || {})) {
    if (rec?.memory?.recent?.length > 8) {
      rec.memory.recent = rec.memory.recent.slice(-8);
    }
  }
  size = JSON.stringify(sim).length;
  if (size <= SIM_LIMITS.maxSimSaveBytes) return;

  // 2. Compact lower-priority persistent events reference-safely (moving referenced/milestones to archive)
  if (sim.events?.items?.length > SIM_LIMITS.protectedMilestoneEvents) {
    const refs = collectActiveEventReferences(gameState || { sim });
    enforcePersistentEventCap(sim.events, SIM_LIMITS.protectedMilestoneEvents, refs);
  }
  size = JSON.stringify(sim).length;
  if (size <= SIM_LIMITS.maxSimSaveBytes) return;

  // 2b. Trim unreferenced non-core archive entries (core_milestone & referenced entries stay protected)
  if (sim.events?.archive?.length > 40) {
    const refs = collectActiveEventReferences(gameState || { sim });
    enforceArchiveCap(sim.events, 40, refs);
  }
  size = JSON.stringify(sim).length;
  if (size <= SIM_LIMITS.maxSimSaveBytes) return;

  // 3. Trim lowest-affinity social edges if still large
  const keys = Object.keys(sim.social || {});
  if (keys.length > 60) {
    keys.sort((a, b) => (sim.social[a].affinity + sim.social[a].trust) - (sim.social[b].affinity + sim.social[b].trust));
    for (let i = 0; i < keys.length - 60; i++) delete sim.social[keys[i]];
  }
}

/**
 * Handle formal Evolution: preserve UID, personality, memory, social edges, experience,
 * append an important evolution milestone memory, and record persistent event.
 */
export function recordEvolutionInSim(g, pet, simTime = null) {
  if (!g?.sim || !pet) return null;
  const key = String(pet.uid);
  const rec = g.sim.pets[key];
  if (!rec) return null;
  const day = 1 + Math.floor((g.tick || 0) / 3);
  const phase = (g.tick || 0) % 3;
  const sp = species[pet.id];
  const evTime = Number.isFinite(simTime) ? simTime : (Number.isFinite(g.sim.simTime) ? g.sim.simTime : 0);

  let pev = null;
  if (g.sim.events) {
    pev = recordPersistentEvent(
      g.sim.events,
      {
        type: 'pet:evolved',
        day,
        phase,
        simTime: evTime,
        scope: 'formal',
        initiatorUid: pet.uid,
        participants: [{ uid: pet.uid, speciesId: pet.id, name: pet.name, role: 'initiator' }],
        skills: sp?.skill ? [sp.skill] : [],
        outcome: { newSpeciesId: pet.id, newSpeciesName: sp?.name || pet.id },
        importance: 5,
        tags: ['milestone', 'evolve', pet.id],
        uniqueKey: `evolve:${pet.uid}:${pet.id}`,
        summary: `${pet.name}が${sp?.name || pet.id}へと進化した`,
      },
      g.sim.seed,
      g
    );
  }

  recordMemory(rec.memory, {
    kind: 'evolve',
    day,
    phase,
    importance: 5,
    mood: 'excited',
    extra: pet.id,
    eventId: pev?.eventId || null,
    role: 'initiator',
    skill: sp?.skill || null,
  });
  return pev;
}

/**
 * Handle formal Dream Fusion: create fresh independent record for new pet UID,
 * record donor lineage in birth memory & persistent event without deleting donors.
 */
export function recordFusionBirthInSim(g, newPet, donorA, donorB, rng = null, simTime = null) {
  if (!g?.sim || !newPet) return null;
  const day = 1 + Math.floor((g.tick || 0) / 3);
  const phase = (g.tick || 0) % 3;
  const donorNames = [donorA?.name, donorB?.name].filter(Boolean);
  const spNew = species[newPet.id];
  const evTime = Number.isFinite(simTime) ? simTime : (Number.isFinite(g.sim.simTime) ? g.sim.simTime : 0);

  let pev = null;
  if (g.sim.events) {
    const participants = [{ uid: newPet.uid, speciesId: newPet.id, name: newPet.name, role: 'child' }];
    for (const d of [donorA, donorB]) {
      if (d) participants.push({ uid: d.uid, speciesId: d.id, name: d.name, role: 'donor' });
    }
    pev = recordPersistentEvent(
      g.sim.events,
      {
        type: 'pet:fused',
        day,
        phase,
        simTime: evTime,
        scope: 'formal',
        initiatorUid: newPet.uid,
        participants,
        skills: [spNew?.skill, species[donorA?.id]?.skill, species[donorB?.id]?.skill].filter(Boolean),
        outcome: { childSpeciesId: newPet.id, donorNames },
        importance: 5,
        tags: ['milestone', 'fusion', newPet.id],
        uniqueKey: `fusion:${newPet.uid}`,
        summary: `${donorNames.join('と')}の夢が響き合い、${newPet.name}が誕生した`,
      },
      g.sim.seed,
      g
    );
  }

  g.sim.pets[String(newPet.uid)] = createPetSimRecord(newPet, {
    rng,
    day,
    phase,
    isMigration: false,
    origin: 'fusion',
    donorNames,
    eventId: pev?.eventId || null,
  });

  for (const d of [donorA, donorB]) {
    if (!d) continue;
    const dRec = g.sim.pets[String(d.uid)];
    if (dRec) {
      recordMemory(dRec.memory, {
        kind: 'phenomenon',
        day,
        phase,
        importance: 4,
        mood: 'happy',
        otherUid: newPet.uid,
        otherName: newPet.name,
        extra: '夢融合の誕生光',
        eventId: pev?.eventId || null,
        role: 'donor',
      });
    }
  }
  return pev;
}

/**
 * Build a clean UI view-model for a Toimel's Personality, Relationships & Memories.
 */
export function getPetLifeProfile(g, petUid, socialGraph = null, labStatus = null) {
  if (!g?.sim) return null;
  const pet = (g.pets || []).find((p) => p.uid === Number(petUid));
  if (!pet) return null;
  const rec = g.sim.pets?.[String(pet.uid)];
  if (!rec) return null;

  const petsByUid = new Map((g.pets || []).map((p) => [p.uid, p]));
  const graph = socialGraph || new SocialGraph(g.sim.social || {});
  const summary = derivePersonalitySummary(rec.personality, pet.id);
  const favorites = deriveFavorites(rec.experience, LAB_OBJECT_NAMES, ACTION_LABELS);
  const relations = graph.getRelationsFor(pet.uid, petsByUid).slice(0, 4).map((r) => ({
    uid: r.otherUid,
    name: petsByUid.get(r.otherUid)?.name || '仲間',
    speciesId: petsByUid.get(r.otherUid)?.id || '',
    label: r.label,
    affinity: Math.round(r.edge.affinity),
    trust: Math.round(r.edge.trust),
    comfort: Math.round(r.edge.comfort || 0),
    playSynergy: Math.round(r.edge.playSynergy || 0),
    interactions: r.edge.interactions,
    sharedTrips: r.edge.sharedTrips,
  }));

  const importantMemories = (rec.memory?.important || [])
    .slice()
    .reverse()
    .slice(0, 6)
    .map((m) => formatMemoryText(m, petsByUid));

  const recentMemories = (rec.memory?.recent || [])
    .slice()
    .reverse()
    .slice(0, 6)
    .map((m) => formatMemoryText(m, petsByUid));

  return {
    uid: pet.uid,
    name: pet.name,
    speciesId: pet.id,
    awakenedDay: rec.awakenedDay,
    summary,
    favorites,
    relations,
    importantMemories,
    recentMemories,
    labStatus: labStatus ? { ...labStatus } : null,
    counts: {
      important: rec.memory?.important?.length || 0,
      recent: rec.memory?.recent?.length || 0,
      friends: relations.length,
    },
  };
}

/* ==========================================================================
   READ-ONLY IMMUTABLE STORY INTEGRATION INTERFACE (YTL-002 & Story Readiness)
   Every return value is deeply cloned and deeply frozen — external mutations
   CANNOT leak into g, g.sim, SocialGraph, EventBus, or active runtime state!
   ========================================================================== */

export function createStoryIntegrationInterface(
  getGameState,
  getSocialGraph,
  getPhenomenaManager,
  getEventBus,
  getAgents = () => [],
  getLabStatus = null,
  getSimTime = null
) {
  const toEdgeDTO = (edge) => {
    if (!edge) return null;
    return {
      a: edge.a,
      b: edge.b,
      affinity: edge.affinity,
      trust: edge.trust,
      comfort: edge.comfort ?? 0,
      playSynergy: edge.playSynergy ?? 0,
      interactions: edge.interactions,
      sharedPlay: edge.sharedPlay,
      sharedRest: edge.sharedRest,
      sharedTrips: edge.sharedTrips,
      sharedPhenomena: edge.sharedPhenomena,
      sharedObserve: edge.sharedObserve ?? 0,
      compatibility: edge.compatibility,
      lastTick: edge.lastTick,
      lastKind: edge.lastKind,
      recentKinds: Array.isArray(edge.recentKinds) ? edge.recentKinds.slice() : [],
      biasAtoB: edge.biasAtoB,
      biasBtoA: edge.biasBtoA,
      label: deriveRelationLabel(edge),
    };
  };

  const resolveGraph = () => {
    const live = getSocialGraph?.();
    if (live) return live;
    const g = getGameState();
    return g?.sim?.social ? new SocialGraph(g.sim.social) : null;
  };

  const api = {
    hasMetCompanion(uidA, uidB) {
      const graph = resolveGraph();
      return !!graph?.getEdge(uidA, uidB);
    },

    getRelationship(uidA, uidB) {
      const edge = resolveGraph()?.getEdge(uidA, uidB);
      return edge ? deepFreeze(deepClone(toEdgeDTO(edge))) : null;
    },

    queryRelationships(petUid = null, filter = {}) {
      const g = getGameState();
      const graph = resolveGraph();
      if (!g || !graph) return deepFreeze([]);
      const petsByUid = new Map((g.pets || []).map((p) => [p.uid, p]));
      const f = filter || {};
      const matchesFilter = (edge, label) => {
        if (f.minAffinity !== undefined && edge.affinity < f.minAffinity) return false;
        if (f.minTrust !== undefined && edge.trust < f.minTrust) return false;
        if (f.minComfort !== undefined && (edge.comfort || 0) < f.minComfort) return false;
        if (f.minSharedTrips !== undefined && edge.sharedTrips < f.minSharedTrips) return false;
        if (f.label !== undefined) {
          if (Array.isArray(f.label)) {
            if (!f.label.includes(label)) return false;
          } else if (label !== f.label) {
            return false;
          }
        }
        return true;
      };
      if (petUid === null || petUid === undefined) {
        const all = Object.entries(graph.edges || {})
          .map(([key, edge]) => {
            const label = deriveRelationLabel(edge);
            return { key, aUid: edge.a, bUid: edge.b, label, edge };
          })
          .filter((r) => matchesFilter(r.edge, r.label))
          .map((r) => ({
            key: r.key,
            aUid: r.aUid,
            bUid: r.bUid,
            aName: petsByUid.get(r.aUid)?.name || '',
            bName: petsByUid.get(r.bUid)?.name || '',
            label: r.label,
            edge: toEdgeDTO(r.edge),
          }));
        return deepFreeze(deepClone(all));
      }
      const list = graph.getRelationsFor(Number(petUid), petsByUid)
        .filter((r) => matchesFilter(r.edge, r.label))
        .map((r) => ({
          otherUid: r.otherUid,
          otherName: petsByUid.get(r.otherUid)?.name || '',
          otherSpeciesId: petsByUid.get(r.otherUid)?.id || '',
          label: r.label,
          edge: toEdgeDTO(r.edge),
        }));
      return deepFreeze(deepClone(list));
    },

    queryMemories(petUid, filter = {}) {
      const g = getGameState();
      const rec = g?.sim?.pets?.[String(petUid)];
      if (!rec) return deepFreeze([]);
      const f = filter || {};
      const scope = f.scope || 'all';
      const source = scope === 'important'
        ? (rec.memory?.important || [])
        : scope === 'recent'
          ? (rec.memory?.recent || [])
          : [...(rec.memory?.important || []), ...(rec.memory?.recent || [])];

      const petsByUid = new Map((g.pets || []).map((p) => [p.uid, p]));
      const matched = source
        .filter((m) =>
          (f.kind === undefined || (Array.isArray(f.kind) ? f.kind.includes(m.kind) : m.kind === f.kind)) &&
          (f.areaId === undefined || m.areaId === f.areaId) &&
          (f.otherUid === undefined || m.otherUid === Number(f.otherUid)) &&
          (f.objectId === undefined || m.objectId === f.objectId) &&
          (f.phenomenonId === undefined || m.phenomenonId === f.phenomenonId) &&
          (f.eventId === undefined || m.eventId === f.eventId) &&
          (f.role === undefined || m.role === f.role) &&
          (f.skill === undefined || m.skill === f.skill) &&
          (f.minImportance === undefined || m.importance >= f.minImportance) &&
          (f.tag === undefined || (Array.isArray(m.tags) && m.tags.includes(f.tag)))
        )
        .map((m) => ({
          ...deepClone(m),
          text: formatMemoryText(m, petsByUid),
        }));
      return deepFreeze(matched);
    },

    hasMemoryKind(petUid, kind, filter = {}) {
      return api.queryMemories(petUid, { ...filter, kind }).length > 0;
    },

    queryPersistentEvents(filter = {}) {
      const g = getGameState();
      return queryPersistentEvents(g?.sim?.events, filter);
    },

    getPersistentEventById(eventId) {
      const g = getGameState();
      const raw = findPersistentEventRaw(g?.sim?.events, eventId);
      return raw ? deepFreeze(deepClone(raw)) : null;
    },

    resolvePersistentEvent(eventId) {
      const g = getGameState();
      return resolvePersistentEvent(g?.sim?.events, eventId);
    },

    getEventCausalChain(eventId, maxDepth = 6) {
      const g = getGameState();
      return getEventCausalChain(g?.sim?.events, eventId, maxDepth);
    },

    getEventIntegrityReport() {
      const g = getGameState();
      return auditPersistentEventIntegrity(g);
    },

    getCurrentSimTime() {
      const live = typeof getSimTime === 'function' ? getSimTime() : null;
      if (typeof live === 'number' && Number.isFinite(live)) {
        return Math.round(live * 10) / 10;
      }
      const g = getGameState();
      return Number.isFinite(g?.sim?.simTime) ? g.sim.simTime : 0;
    },

    getPersonalityProfile(petUid) {
      const g = getGameState();
      const pet = g?.pets?.find((p) => p.uid === Number(petUid));
      const rec = g?.sim?.pets?.[String(petUid)];
      if (!pet || !rec) return null;
      return deepFreeze(deepClone({
        raw: { ...rec.personality },
        summary: derivePersonalitySummary(rec.personality, pet.id),
      }));
    },

    getPetSnapshot(petUid) {
      const g = getGameState();
      const pet = g?.pets?.find((p) => p.uid === Number(petUid));
      const rec = g?.sim?.pets?.[String(petUid)];
      if (!pet || !rec) return null;
      const sp = species[pet.id];
      const liveAgent = (getAgents?.() || []).find((a) => a.uid === pet.uid) || null;
      const petsByUid = new Map((g.pets || []).map((p) => [p.uid, p]));
      const graph = resolveGraph();
      const relations = graph
        ? graph.getRelationsFor(pet.uid, petsByUid).map((r) => ({
            otherUid: r.otherUid,
            otherName: petsByUid.get(r.otherUid)?.name || '',
            label: r.label,
            affinity: r.edge.affinity,
            trust: r.edge.trust,
            comfort: r.edge.comfort ?? 0,
            playSynergy: r.edge.playSynergy ?? 0,
            sharedTrips: r.edge.sharedTrips,
          }))
        : [];

      const snapshot = {
        uid: pet.uid,
        speciesId: pet.id,
        speciesName: sp?.name || pet.id,
        name: pet.name,
        attr: sp?.attr || '',
        skill: sp?.skill || '',
        formal: {
          bond: pet.bond,
          xp: pet.xp,
          fatigue: pet.fatigue,
          trips: pet.trips,
          history: Array.isArray(pet.history) ? pet.history.slice() : [],
          inParty: Array.isArray(g.party) ? g.party.includes(pet.uid) : false,
        },
        simulation: {
          awakenedDay: rec.awakenedDay,
          origin: rec.origin,
          personality: { ...rec.personality },
          personalitySummary: derivePersonalitySummary(rec.personality, pet.id),
          needs: { ...rec.needs },
          emotion: liveAgent?.emotion ? { ...liveAgent.emotion } : null,
          currentAction: liveAgent?.currentAction?.type || null,
          favorites: deriveFavorites(rec.experience, LAB_OBJECT_NAMES, ACTION_LABELS),
          experience: deepClone(rec.experience),
          importantMemories: (rec.memory?.important || []).map((m) => ({ ...deepClone(m), text: formatMemoryText(m, petsByUid) })),
          recentMemories: (rec.memory?.recent || []).map((m) => ({ ...deepClone(m), text: formatMemoryText(m, petsByUid) })),
          relations,
          labStatus: getLabStatus ? getLabStatus(pet.uid) : null,
        },
      };
      return deepFreeze(deepClone(snapshot));
    },

    getRegionEcology(areaId) {
      const g = getGameState();
      const eco = g?.sim?.ecology?.[areaId];
      if (!eco) return null;
      return deepFreeze(deepClone({
        state: { ...eco, observedSkillInteractions: [...(eco.observedSkillInteractions || [])] },
        description: describeRegionEcology(eco, (g.tick || 0) % 3),
      }));
    },

    /**
     * Complete region snapshot cleanly separating formal progression from simulation ecology.
     * Masks unrevealed deep simulation details for locked regions.
     */
    getRegionSnapshot(areaId) {
      const g = getGameState();
      const area = areas[areaId];
      const eco = g?.sim?.ecology?.[areaId];
      if (!g || !area || !eco) return null;
      const restored = Array.isArray(g.done) && g.done.includes(areaId);
      const unlocked = areaId === 0 || (Array.isArray(g.done) && g.done.includes(areaId - 1));

      return deepFreeze(deepClone({
        areaId,
        name: area.name,
        formal: {
          unlocked,
          restored,
          recordsCount: g.regions?.[areaId]?.records?.length || 0,
          toysFoundCount: g.regions?.[areaId]?.toys?.length || 0,
          wildObservedCount: g.regions?.[areaId]?.wild?.length || 0,
        },
        simulation: unlocked
          ? {
              ecology: { ...eco, observedSkillInteractions: [...(eco.observedSkillInteractions || [])] },
              description: describeRegionEcology(eco, (g.tick || 0) % 3),
              observedSkillInteractions: [...(eco.observedSkillInteractions || [])],
            }
          : {
              locked: true,
              ecology: null,
              description: null,
              observedSkillInteractions: [],
            },
      }));
    },

    getActivePhenomena() {
      const list = getPhenomenaManager()?.getActive().map((p) => ({
        id: p.id,
        defId: p.defId,
        name: p.name,
        scope: p.scope,
        areaId: p.areaId,
        initiatorUid: p.initiatorUid ?? null,
        participants: [...p.participants],
        participantRoles: Array.isArray(p.participantRoles) ? deepClone(p.participantRoles) : [],
        skills: Array.isArray(p.skills) ? p.skills.slice() : [],
        chainId: p.chainId || null,
        causeEventId: p.causeEventId || null,
      })) || [];
      return deepFreeze(deepClone(list));
    },

    getRecentStructuredEvents(limit = 20) {
      return getEventBus()?.getHistory(limit) || deepFreeze([]);
    },

    /**
     * Reusable read-only Story Condition Evaluator.
     * Supports trait thresholds, relationship thresholds/labels, memory queries,
     * region restoration, skill-region observations, persistent event checks,
     * consumed-event duplicate-fire guards, and boolean combinators (allOf / anyOf / not).
     */
    evaluateStoryCondition(spec, context = {}) {
      if (!spec || typeof spec !== 'object') return false;
      const g = getGameState();
      if (!g?.sim) return false;

      // Combinators
      if (Array.isArray(spec.allOf)) {
        return spec.allOf.every((sub) => api.evaluateStoryCondition(sub, context));
      }
      if (Array.isArray(spec.anyOf)) {
        return spec.anyOf.some((sub) => api.evaluateStoryCondition(sub, context));
      }
      if (spec.not) {
        return !api.evaluateStoryCondition(spec.not, context);
      }

      const consumed = new Set(Array.isArray(context?.consumedEventIds) ? context.consumedEventIds : []);
      if (spec.storyEventId && consumed.has(spec.storyEventId)) {
        return false;
      }

      // Check pet species / trait condition
      if (spec.petUid !== undefined) {
        const snap = api.getPetSnapshot(spec.petUid);
        if (!snap) return false;
        if (spec.speciesId !== undefined && snap.speciesId !== spec.speciesId) return false;
        if (spec.skill !== undefined && snap.skill !== spec.skill) return false;
        if (spec.minTrait && typeof spec.minTrait === 'object') {
          for (const [tk, minV] of Object.entries(spec.minTrait)) {
            if ((snap.simulation.personality[tk] ?? 0) < minV) return false;
          }
        }
        if (spec.hasMemory && !api.hasMemoryKind(spec.petUid, spec.hasMemory.kind, spec.hasMemory)) {
          return false;
        }
      }

      // Check relationship condition
      if (spec.relationship && typeof spec.relationship === 'object') {
        const rel = api.getRelationship(spec.relationship.uidA, spec.relationship.uidB);
        if (!rel) return false;
        if (spec.relationship.minAffinity !== undefined && rel.affinity < spec.relationship.minAffinity) return false;
        if (spec.relationship.minTrust !== undefined && rel.trust < spec.relationship.minTrust) return false;
        if (spec.relationship.minComfort !== undefined && rel.comfort < spec.relationship.minComfort) return false;
        if (spec.relationship.minSharedTrips !== undefined && rel.sharedTrips < spec.relationship.minSharedTrips) return false;
        if (spec.relationship.label !== undefined) {
          const allowed = Array.isArray(spec.relationship.label) ? spec.relationship.label : [spec.relationship.label];
          if (!allowed.includes(rel.label)) return false;
        }
      }

      // Check formal region restoration & skill observation
      if (spec.areaRestored !== undefined) {
        if (!Array.isArray(g.done) || !g.done.includes(spec.areaRestored)) return false;
      }
      if (spec.regionSkillObserved && typeof spec.regionSkillObserved === 'object') {
        const { areaId, reactionId } = spec.regionSkillObserved;
        const eco = g.sim.ecology?.[areaId];
        if (!eco || !Array.isArray(eco.observedSkillInteractions)) return false;
        if (reactionId && !eco.observedSkillInteractions.includes(reactionId)) return false;
        if (!reactionId && eco.observedSkillInteractions.length === 0) return false;
      }

      // Check persistent event query (with time bounds, archive search, and filter-before-limit!)
      if (spec.persistentEvent && typeof spec.persistentEvent === 'object') {
        const queryFilter = { ...spec.persistentEvent };
        // Always evaluate all matches BEFORE applying consumed filter & minCount (Section 13)
        delete queryFilter.limit;
        delete queryFilter.minCount;
        const matches = api.queryPersistentEvents(queryFilter);
        const filtered = spec.requireUnconsumedEvent
          ? matches.filter((ev) => !consumed.has(ev.eventId))
          : matches;
        const minCount = Number.isInteger(spec.persistentEvent.minCount) ? spec.persistentEvent.minCount : 1;
        if (filtered.length < minCount) return false;
      }

      return true;
    },
  };

  return Object.freeze(api);
}
