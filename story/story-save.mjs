/* ==========================================================================
   STORY SAVE SCHEMA & LEGACY MIGRATION (Ver.3.1)
   - Keeps story state isolated under `g.story` without mutating formal game
     progression (`g.stage`, `g.done`, `g.pets`, `g.bag`, `g.regions`, etc.).
   - Safe idempotent migration from Ver.2.1 / Ver.3.0 / Ver.3.0.1 / Ver.3.0.2.
   - Never marks unread stories as completed or fabricates pet memories.
   ========================================================================== */

import {species} from '../data.mjs';
import * as game from '../game.mjs';

export const STORY_SAVE_VERSION = 1;

// Ordered map of which events correspond to already-cleared milestones on legacy saves
// so legacy players can unlock them in Replay/Journal WITHOUT faking `completed`.
export const LEGACY_UNLOCK_BY_CHAPTER = Object.freeze({
  ch0: [
    'ch0_01_grandmothers_letter',
    'ch0_02_workshop_door',
    'ch0_03_three_sleeping_toys',
    'ch0_04_before_first_repair',
    'ch0_05_first_awakening',
    'ch0_06_workshop_new_life',
    'ch0_07_forest_investigation_lead'
  ],
  area0: [
    'ch1_01_forest_arrival',
    'ch1_02_fading_sugar_light',
    'ch1_03_wild_toimel_encounter',
    'ch1_04_sugar_spring_research',
    'ch1_05_spring_repair_reserved',
    'ch1_06_forest_restored'
  ],
  area1: [
    'ch2_01_cloud_arrival',
    'ch2_02_broken_rainbow',
    'ch2_03_flight_discovery',
    'ch2_04_tuning_similarity',
    'ch2_05_loom_repair_reserved',
    'ch2_06_cloud_restored'
  ],
  area2: [
    'ch3_01_cavern_arrival',
    'ch3_02_silent_crystals',
    'ch3_03_crystal_flow_research',
    'ch3_04_celestia_storage_notes',
    'ch3_05_storage_vs_circulation',
    'ch3_06_pillar_repair_reserved',
    'ch3_07_cavern_restored'
  ],
  area3: [
    'ch4_01_lake_arrival',
    'ch4_02_quiet_waters',
    'ch4_03_shell_resonance_study',
    'ch4_04_symbiosis_research',
    'ch4_05_tuning_trace',
    'ch4_06_stage_repair_reserved',
    'ch4_07_lake_restored'
  ],
  area4: [
    'ch5_01_garden_arrival',
    'ch5_02_moonflowers_and_night',
    'ch5_03_moonclock_structure',
    'ch5_04_celestia_dream_echo',
    'ch5_05_truth_of_great_seal',
    'ch5_06_titi_conflict',
    'ch5_07_moonclock_repair_reserved',
    'ch5_08_garden_restored'
  ],
  area5: [
    'ch6_01_park_arrival',
    'ch6_02_sleeping_attractions',
    'ch6_03_ferris_wheel_study',
    'ch6_04_ferris_wheel_restored',
    'ch6_05_clocktower_investigation',
    'ch6_06_celestia_final_log',
    'ch6_07_five_regions_synthesis',
    'ch6_08_titi_final_choice',
    'ch6_09_mainspring_reserved',
    'ch6_10_world_regeneration_climax',
    'ch7_01_world_regenerated',
    'ch7_02_memory_montage',
    'ch7_03_restored_park_still',
    'ch7_04_workshop_journal',
    'ch7_05_new_dream_era'
  ]
});

export function createFreshStoryState() {
  return {
    version: STORY_SAVE_VERSION,
    completed: [],
    readEvents: {},
    choices: {},
    flags: {},
    consumedSimEvents: {},
    unlockedReplays: [],
    endingSnapshot: null,
    areaHistory: {},
    eventHistory: {},
    activeSession: null,
    migratedFrom: null
  };
}

function uniqueStrings(list) {
  if (!Array.isArray(list)) return [];
  const seen = new Set();
  const out = [];
  for (const item of list) {
    if (typeof item === 'string' && item && !seen.has(item)) {
      seen.add(item);
      out.push(item);
    }
  }
  return out;
}

function sanitizePrimitiveMap(obj) {
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return {};
  const out = {};
  for (const [k, v] of Object.entries(obj)) {
    if (typeof k !== 'string' || !k) continue;
    if (typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean' || v === null) {
      out[k] = v;
    } else if (Array.isArray(v) && v.every(x => typeof x === 'number' || typeof x === 'string')) {
      out[k] = [...v];
    }
  }
  return out;
}

function sanitizeConsumedMap(obj) {
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return {};
  const out = {};
  for (const [k, v] of Object.entries(obj)) {
    if (typeof k === 'string' && Array.isArray(v)) {
      out[k] = uniqueStrings(v).slice(-60);
    }
  }
  return out;
}

function sanitizePetSnapshot(p) {
  if (!p || typeof p !== 'object') return null;
  const uid = Number.isInteger(p.uid) ? p.uid : null;
  const id = typeof p.id === 'string' && p.id ? p.id : null;
  const sp = id ? species[id] : null;
  const name = typeof p.name === 'string' && p.name ? p.name : (sp?.name ?? null);
  if (!name) return null;
  return {
    uid,
    id,
    name,
    speciesName: typeof p.speciesName === 'string' && p.speciesName ? p.speciesName : (sp?.name ?? name),
    assetId: typeof p.assetId === 'string' && p.assetId ? p.assetId : (sp?.assetId ?? null),
    skill: typeof p.skill === 'string' && p.skill ? p.skill : (sp?.skill ?? null)
  };
}

function sanitizeAreaHistory(obj) {
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return {};
  const out = {};
  for (const [k, v] of Object.entries(obj)) {
    if (!v || typeof v !== 'object' || Array.isArray(v)) continue;
    const areaId = Number.isInteger(v.areaId) ? v.areaId : Number(k);
    if (!Number.isInteger(areaId) || areaId < 0) continue;
    const party = Array.isArray(v.party)
      ? v.party.map(sanitizePetSnapshot).filter(Boolean).slice(0, 6)
      : [];
    out[String(areaId)] = {
      areaId,
      restoredAtDay: Number.isInteger(v.restoredAtDay) && v.restoredAtDay > 0 ? v.restoredAtDay : null,
      repairUser: sanitizePetSnapshot(v.repairUser),
      party
    };
  }
  return out;
}

function cloneJsonSafe(value) {
  if (value === null || value === undefined) return null;
  try {
    return JSON.parse(JSON.stringify(value));
  } catch {
    return null;
  }
}

function sanitizeEventHistory(obj) {
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return {};
  const out = {};
  for (const [eventId, rec] of Object.entries(obj)) {
    if (typeof eventId !== 'string' || !eventId || !rec || typeof rec !== 'object' || Array.isArray(rec)) continue;
    if (!rec.cast || typeof rec.cast !== 'object' || Array.isArray(rec.cast)) continue;
    const safeCast = cloneJsonSafe(rec.cast);
    if (!safeCast) continue;
    out[eventId] = {
      recordedAtDay: Number.isInteger(rec.recordedAtDay) && rec.recordedAtDay > 0 ? rec.recordedAtDay : null,
      cast: safeCast
    };
  }
  return out;
}

function extractUidFromAny(val) {
  if (Number.isInteger(val)) return val;
  if (val && typeof val === 'object' && Number.isInteger(val.uid)) return val.uid;
  return null;
}

export function sanitizeTriggerPayloadForQueue(payload) {
  if (!payload || typeof payload !== 'object') return null;
  const out = {};
  if (Number.isInteger(payload.areaId)) out.areaId = payload.areaId;
  if (typeof payload.nodeId === 'string' && payload.nodeId) out.nodeId = payload.nodeId;
  if (typeof payload.isStarter === 'boolean') out.isStarter = payload.isStarter;
  if (typeof payload.starterId === 'string' && payload.starterId) out.starterId = payload.starterId;
  if (typeof payload.previousEventId === 'string' && payload.previousEventId) out.previousEventId = payload.previousEventId;

  const repairUserUid = extractUidFromAny(payload.repairUserUid);
  if (repairUserUid !== null) out.repairUserUid = repairUserUid;

  const choicePetUid = extractUidFromAny(payload.choicePetUid ?? payload.choice?.pet ?? payload.choice?.pets?.[0]);
  if (choicePetUid !== null) out.choicePetUid = choicePetUid;

  if (Array.isArray(payload.tripPartyUids)) {
    out.tripPartyUids = payload.tripPartyUids.filter(Number.isInteger).slice(0, 6);
  }

  if (payload.result && typeof payload.result === 'object') {
    const r = payload.result;
    const safeRes = {};
    if (r.a && Number.isInteger(r.a.id)) safeRes.a = {id: r.a.id};
    if (typeof r.newGoal === 'boolean') safeRes.newGoal = r.newGoal;
    if (typeof r.ending === 'boolean') safeRes.ending = r.ending;
    if (typeof r.goal === 'boolean') safeRes.goal = r.goal;
    if (typeof r.observed === 'string' && r.observed) safeRes.observed = r.observed;
    if (Array.isArray(r.records)) safeRes.records = r.records.filter(x => typeof x === 'string');
    if (Object.keys(safeRes).length > 0) out.result = safeRes;
  }

  return Object.keys(out).length > 0 ? out : null;
}

export function normalizeQueueEntry(entry) {
  if (typeof entry === 'string' && entry) {
    return {
      eventId: entry,
      screen: null,
      trigger: null,
      triggerPayload: null,
      isChain: false
    };
  }
  if (entry && typeof entry === 'object' && typeof entry.eventId === 'string' && entry.eventId) {
    return {
      eventId: entry.eventId,
      screen: typeof entry.screen === 'string' && entry.screen ? entry.screen : null,
      trigger: typeof entry.trigger === 'string' && entry.trigger ? entry.trigger : null,
      triggerPayload: sanitizeTriggerPayloadForQueue(entry.triggerPayload),
      isChain: Boolean(entry.isChain)
    };
  }
  return null;
}

function sanitizeQueueList(list) {
  if (!Array.isArray(list)) return [];
  const seen = new Set();
  const out = [];
  for (const raw of list) {
    const norm = normalizeQueueEntry(raw);
    if (norm && !seen.has(norm.eventId)) {
      seen.add(norm.eventId);
      out.push(norm);
    }
  }
  return out;
}

function sanitizeActiveSession(sess) {
  if (!sess || typeof sess !== 'object' || typeof sess.eventId !== 'string' || !sess.eventId) return null;
  return {
    eventId: sess.eventId,
    stepId: typeof sess.stepId === 'string' && sess.stepId ? sess.stepId : null,
    stepIndex: Number.isInteger(sess.stepIndex) && sess.stepIndex >= 0 ? sess.stepIndex : 0,
    queue: sanitizeQueueList(sess.queue),
    castSnapshot: sess.castSnapshot && typeof sess.castSnapshot === 'object' ? sess.castSnapshot : null,
    contextAreaId: Number.isInteger(sess.contextAreaId) ? sess.contextAreaId : null,
    screen: typeof sess.screen === 'string' && sess.screen ? sess.screen : null
  };
}

function detectLegacySource(g) {
  if (!g || typeof g !== 'object') return null;
  if (g.story && typeof g.story === 'object' && g.story.version) return null;
  const hasProgress = g.stage !== 'opening' || (Array.isArray(g.pets) && g.pets.length > 0) || (Array.isArray(g.done) && g.done.length > 0);
  if (!hasProgress) return null;
  if (g.sim && typeof g.sim === 'object') {
    if (g.sim.events?.archive) return 'v3.0.2';
    if (g.sim.events) return 'v3.0.1';
    return 'v3.0';
  }
  return 'v2.1';
}

export function ensureStoryState(g) {
  if (!g || typeof g !== 'object') return createFreshStoryState();
  const legacyFrom = detectLegacySource(g);
  const raw = g.story && typeof g.story === 'object' ? g.story : null;

  const state = {
    version: STORY_SAVE_VERSION,
    completed: uniqueStrings(raw?.completed),
    readEvents: raw?.readEvents && typeof raw.readEvents === 'object' ? Object.fromEntries(Object.entries(raw.readEvents).filter(([k, v]) => typeof k === 'string' && v === true)) : {},
    choices: sanitizePrimitiveMap(raw?.choices),
    flags: sanitizePrimitiveMap(raw?.flags),
    consumedSimEvents: sanitizeConsumedMap(raw?.consumedSimEvents),
    unlockedReplays: uniqueStrings(raw?.unlockedReplays),
    endingSnapshot: raw?.endingSnapshot && typeof raw.endingSnapshot === 'object' ? raw.endingSnapshot : null,
    areaHistory: sanitizeAreaHistory(raw?.areaHistory),
    eventHistory: sanitizeEventHistory(raw?.eventHistory),
    activeSession: sanitizeActiveSession(raw?.activeSession),
    migratedFrom: typeof raw?.migratedFrom === 'string' ? raw.migratedFrom : legacyFrom
  };

  // Legacy migration: unlock replay for already-cleared milestones WITHOUT marking unread events as completed
  // and WITHOUT fabricating historical area/event participant snapshots!
  if (legacyFrom) {
    const unlocks = new Set(state.unlockedReplays);
    if (g.stage === 'lab' || (Array.isArray(g.pets) && g.pets.length > 0)) {
      for (const id of LEGACY_UNLOCK_BY_CHAPTER.ch0) unlocks.add(id);
      state.flags.legacyMigratedLab = true;
    }
    const doneList = Array.isArray(g.done) ? g.done : [];
    state.flags.legacyClearedAreas = [...doneList];
    for (const areaId of doneList) {
      const key = 'area' + areaId;
      for (const id of (LEGACY_UNLOCK_BY_CHAPTER[key] ?? [])) {
        unlocks.add(id);
      }
    }
    state.unlockedReplays = [...unlocks];
  }

  g.story = state;
  return state;
}

export function isStoryCompleted(g, eventId) {
  return Boolean(g?.story?.completed?.includes(eventId));
}

export function isStoryReplayUnlocked(g, eventId) {
  if (!g?.story) return false;
  return g.story.completed.includes(eventId) || g.story.unlockedReplays.includes(eventId);
}

export function markStoryCompleted(g, eventId) {
  const st = ensureStoryState(g);
  if (!st.completed.includes(eventId)) st.completed.push(eventId);
  st.readEvents[eventId] = true;
}

export function setStoryFlag(g, key, value) {
  const st = ensureStoryState(g);
  st.flags[key] = value;
}

export function recordStoryChoice(g, choiceKey, optionId) {
  const st = ensureStoryState(g);
  st.choices[choiceKey] = optionId;
}

export function consumeSimEventsForStory(g, storyEventId, simEventIds) {
  if (!Array.isArray(simEventIds) || !simEventIds.length) return;
  const st = ensureStoryState(g);
  const prev = new Set(st.consumedSimEvents[storyEventId] ?? []);
  for (const id of simEventIds) {
    if (typeof id === 'string' && id) prev.add(id);
  }
  st.consumedSimEvents[storyEventId] = [...prev].slice(-60);
}

function buildPetSnapshotFromUid(g, uid) {
  if (!Number.isInteger(uid) || !Array.isArray(g?.pets)) return null;
  const p = g.pets.find(x => x.uid === uid);
  if (!p) return null;
  const sp = species[p.id];
  return {
    uid: p.uid,
    id: p.id,
    name: p.name || sp?.name || '仲間',
    speciesName: sp?.name || '',
    assetId: sp?.assetId || null,
    skill: sp?.skill || null
  };
}

export function recordAreaRestorationHistory(g, {areaId, repairUserUid = null, tripPartyUids = null} = {}) {
  if (!g || !Number.isInteger(areaId) || areaId < 0) return null;
  const st = ensureStoryState(g);
  const key = String(areaId);
  const existing = st.areaHistory[key];

  const resolvedRepairUid = extractUidFromAny(repairUserUid);
  const repairSnap = resolvedRepairUid !== null ? buildPetSnapshotFromUid(g, resolvedRepairUid) : null;
  const partyUids = Array.isArray(tripPartyUids) && tripPartyUids.length
    ? tripPartyUids
    : (Array.isArray(g.party) ? g.party : []);
  const partySnaps = partyUids
    .map(uid => buildPetSnapshotFromUid(g, extractUidFromAny(uid)))
    .filter(Boolean);

  if (existing) {
    // Preserve original historical record; only backfill missing repairUser if newly provided
    if (!existing.repairUser && repairSnap) existing.repairUser = repairSnap;
    return existing;
  }

  const record = {
    areaId,
    restoredAtDay: game.day(g),
    repairUser: repairSnap,
    party: partySnaps
  };
  st.areaHistory[key] = record;
  return record;
}

export function recordEventHistory(g, eventId, castSnapshot) {
  if (!g || typeof eventId !== 'string' || !eventId || !castSnapshot || typeof castSnapshot !== 'object') return null;
  const st = ensureStoryState(g);
  // Preserve first live historical record so subsequent renames/evolutions/party swaps cannot alter past replay
  if (st.eventHistory[eventId]) return st.eventHistory[eventId];
  const safeCast = cloneJsonSafe(castSnapshot);
  if (!safeCast) return null;
  const rec = {
    recordedAtDay: game.day(g),
    cast: safeCast
  };
  st.eventHistory[eventId] = rec;
  return rec;
}
