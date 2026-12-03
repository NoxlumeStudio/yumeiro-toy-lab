/* ==========================================================================
   YUMEIRO TOY LAB Ver.3.0 — Persistent Save Schema, Ver.2.1 Migration
   & Future Story Integration Query Interface (Sections 63, 64, 65, 71, 72)
   ========================================================================== */

import { species } from '../data.mjs';
import { SIM_VERSION, SIM_LIMITS } from './simulation-config.mjs';
import { SeededRandom, hashString } from './simulation-clock.mjs';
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

/**
 * Create a clean Ver.3.0 simulation data block attached to g.sim.
 * Ephemeral runtime state (positions, paths, reservations, particles) is NEVER saved.
 */
export function createEmptySimState(seed = null, doneAreas = []) {
  return {
    simVersion: SIM_VERSION,
    seed: (Number(seed) >>> 0) || ((Date.now() ^ 0x9e3779b9) >>> 0),
    pets: {}, // uid (string) -> { personality, needs, memory, experience, awakenedDay, origin }
    social: {}, // "uidA:uidB" -> sparse social edge
    ecology: createInitialEcology(doneAreas),
    migratedFromV2: false,
  };
}

/**
 * Create persistent simulation record for a newly awakened/fused/migrated Toimel.
 */
export function createPetSimRecord(pet, opts = {}) {
  const { rng = null, day = 1, phase = 0, isMigration = false, origin = 'awaken', donorNames = [] } = opts;
  const personality = generateIndividualPersonality(pet.id, pet.uid, rng);
  const needs = createInitialNeeds(pet.uid, rng);
  const memory = createPetMemoryStore();
  const experience = createPetExperienceStore();

  // Only record verifiable facts — never fabricate past episodes during old-save migration (Section 64)
  if (!isMigration) {
    if (origin === 'fusion') {
      recordMemory(memory, {
        kind: 'fusion_birth',
        day,
        phase,
        importance: 5,
        mood: 'excited',
        extra: donorNames.join('と'),
      });
    } else {
      recordMemory(memory, {
        kind: 'awaken',
        day,
        phase,
        importance: 5,
        mood: 'happy',
      });
    }
  } else if (Array.isArray(pet.history) && pet.history.length > 0) {
    // Verifiable fact from existing v2.1 pet.history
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
 * Idempotently initialize or migrate g.sim from Ver.2.1 (or older Ver.3.0) save data.
 * Running this multiple times produces zero duplicate memories, edges, or pet records.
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

  const sim = {
    simVersion: SIM_VERSION,
    seed,
    pets: {},
    social: {},
    ecology: sanitizeEcology(raw.ecology, doneAreas),
    migratedFromV2: isNewMigration ? (g.pets?.length > 0 || g.tick > 0) : Boolean(raw.migratedFromV2),
  };

  const validUids = new Set((g.pets || []).map((p) => p.uid));

  // Reconcile every existing pet record without losing data or creating duplicates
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

  // Reconcile sparse Social Graph and prune any orphaned pet references
  const graph = new SocialGraph(raw.social || {});
  graph.prune(validUids);
  sim.social = graph.serialize();

  g.sim = sim;
  enforceSaveSizeBudget(g.sim);
  return g.sim;
}

/**
 * Guardrail ensuring g.sim stays well under localStorage limits even after long play (Section 65).
 */
export function enforceSaveSizeBudget(sim) {
  if (!sim) return;
  let size = JSON.stringify(sim).length;
  if (size <= SIM_LIMITS.maxSimSaveBytes) return;

  // Trim recent non-important memories first (important milestones remain protected)
  for (const rec of Object.values(sim.pets || {})) {
    if (rec?.memory?.recent?.length > 8) {
      rec.memory.recent = rec.memory.recent.slice(-8);
    }
  }
  size = JSON.stringify(sim).length;
  if (size <= SIM_LIMITS.maxSimSaveBytes) return;

  // Trim lowest-affinity social edges if still large
  const keys = Object.keys(sim.social || {});
  if (keys.length > 60) {
    keys.sort((a, b) => (sim.social[a].affinity + sim.social[a].trust) - (sim.social[b].affinity + sim.social[b].trust));
    for (let i = 0; i < keys.length - 60; i++) delete sim.social[keys[i]];
  }
}

/**
 * Handle formal Evolution: preserve UID, personality, memory, social edges, experience,
 * and append an important evolution milestone memory (Section 24).
 */
export function recordEvolutionInSim(g, pet) {
  if (!g?.sim || !pet) return;
  const key = String(pet.uid);
  const rec = g.sim.pets[key];
  if (!rec) return;
  const day = 1 + Math.floor((g.tick || 0) / 3);
  const phase = (g.tick || 0) % 3;
  recordMemory(rec.memory, {
    kind: 'evolve',
    day,
    phase,
    importance: 5,
    mood: 'excited',
    extra: pet.id,
  });
}

/**
 * Handle formal Dream Fusion: create fresh independent record for new pet UID,
 * record donor lineage in birth memory without copying donor logs (Section 24).
 */
export function recordFusionBirthInSim(g, newPet, donorA, donorB, rng = null) {
  if (!g?.sim || !newPet) return;
  const day = 1 + Math.floor((g.tick || 0) / 3);
  const phase = (g.tick || 0) % 3;
  const donorNames = [donorA?.name, donorB?.name].filter(Boolean);
  g.sim.pets[String(newPet.uid)] = createPetSimRecord(newPet, {
    rng,
    day,
    phase,
    isMigration: false,
    origin: 'fusion',
    donorNames,
  });
  // Also record a shared pride memory on the donor pets (who remain in the lab)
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
      });
    }
  }
}

/**
 * Build a clean UI view-model for a Toimel's Personality, Relationships & Memories (Sections 14, 18, 25).
 */
export function getPetLifeProfile(g, petUid, socialGraph = null) {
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
    counts: {
      important: rec.memory?.important?.length || 0,
      recent: rec.memory?.recent?.length || 0,
      friends: relations.length,
    },
  };
}

/**
 * Future Story & Emergent Narrative Integration API (Sections 71 & 72).
 * Allows future story triggers to query traits, relations, memories, ecology & phenomena cleanly.
 */
export function createStoryIntegrationInterface(getGameState, getSocialGraph, getPhenomenaManager, getEventBus) {
  return {
    hasMetCompanion(uidA, uidB) {
      const graph = getSocialGraph();
      return !!graph?.getEdge(uidA, uidB);
    },
    getRelationship(uidA, uidB) {
      const edge = getSocialGraph()?.getEdge(uidA, uidB);
      return edge ? { ...edge, label: deriveRelationLabel(edge) } : null;
    },
    hasMemoryKind(petUid, kind, filter = {}) {
      const g = getGameState();
      const rec = g?.sim?.pets?.[String(petUid)];
      if (!rec) return false;
      const all = [...(rec.memory?.important || []), ...(rec.memory?.recent || [])];
      return all.some((m) =>
        m.kind === kind &&
        (filter.areaId === undefined || m.areaId === filter.areaId) &&
        (filter.otherUid === undefined || m.otherUid === filter.otherUid) &&
        (filter.phenomenonId === undefined || m.phenomenonId === filter.phenomenonId)
      );
    },
    getPersonalityProfile(petUid) {
      const g = getGameState();
      const pet = g?.pets?.find((p) => p.uid === Number(petUid));
      const rec = g?.sim?.pets?.[String(petUid)];
      if (!pet || !rec) return null;
      return {
        raw: { ...rec.personality },
        summary: derivePersonalitySummary(rec.personality, pet.id),
      };
    },
    getRegionEcology(areaId) {
      const g = getGameState();
      const eco = g?.sim?.ecology?.[areaId];
      if (!eco) return null;
      return {
        state: { ...eco },
        description: describeRegionEcology(eco, (g.tick || 0) % 3),
      };
    },
    getActivePhenomena() {
      return getPhenomenaManager()?.getActive().map((p) => ({
        id: p.id, defId: p.defId, name: p.name, scope: p.scope, areaId: p.areaId,
        participants: [...p.participants],
      })) || [];
    },
    getRecentStructuredEvents(limit = 20) {
      return getEventBus()?.getHistory(limit) || [];
    },
  };
}
