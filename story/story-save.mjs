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
    pendingQueue: [],
    activeSession: null,
    petStories: {},
    pairStories: {},
    dailyCooldowns: {
      lastGlobalDay: -1,
      lastGlobalTick: -1,
      byEvent: {},
      byPet: {},
      byCategory: {}
    },
    emergentSeen: {},
    album: [],
    albumSeq: 0,
    v33: null,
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

export function sanitizeQueueList(list) {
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

function sanitizePetStories(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const out = {};
  for (const [uidKey, rec] of Object.entries(raw)) {
    if (!/^\d+$/.test(uidKey) || !rec || typeof rec !== 'object') continue;
    const stages = {};
    if (rec.stages && typeof rec.stages === 'object') {
      for (const [k, v] of Object.entries(rec.stages)) {
        if (typeof k === 'string' && Number.isInteger(v) && v >= 0) stages[k] = v;
      }
    }
    out[uidKey] = {
      completed: uniqueStrings(rec.completed),
      stages,
      lastDay: Number.isInteger(rec.lastDay) ? rec.lastDay : 0
    };
  }
  return out;
}

function sanitizePairStories(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const out = {};
  for (const [pairKey, rec] of Object.entries(raw)) {
    if (!/^\d+:\d+$/.test(pairKey) || !rec || typeof rec !== 'object') continue;
    out[pairKey] = {
      completed: uniqueStrings(rec.completed),
      lastDay: Number.isInteger(rec.lastDay) ? rec.lastDay : 0
    };
  }
  return out;
}

function sanitizeDailyCooldowns(raw) {
  const src = raw && typeof raw === 'object' ? raw : {};
  const cleanNumMap = (m, cap = 80) => {
    if (!m || typeof m !== 'object') return {};
    const entries = Object.entries(m)
      .filter(([k, v]) => typeof k === 'string' && Number.isFinite(v))
      .slice(-cap);
    return Object.fromEntries(entries);
  };
  return {
    lastGlobalDay: Number.isFinite(src.lastGlobalDay) ? src.lastGlobalDay : -1,
    lastGlobalTick: Number.isFinite(src.lastGlobalTick) ? src.lastGlobalTick : -1,
    byEvent: cleanNumMap(src.byEvent, 80),
    byPet: cleanNumMap(src.byPet, 64),
    byCategory: cleanNumMap(src.byCategory, 24)
  };
}

function sanitizeEmergentSeen(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const entries = Object.entries(raw)
    .filter(([k, v]) => typeof k === 'string' && k && v && typeof v === 'object')
    .slice(-160)
    .map(([k, v]) => [k, {
      templateId: typeof v.templateId === 'string' ? v.templateId : null,
      day: Number.isInteger(v.day) ? v.day : null
    }]);
  return Object.fromEntries(entries);
}

const MAX_ALBUM_ENTRIES = 240;

function sanitizeAlbumEntry(raw) {
  if (!raw || typeof raw !== 'object' || typeof raw.id !== 'string' || !raw.id) return null;
  const rawParts = Array.isArray(raw.participants) ? raw.participants : (Array.isArray(raw.pets) ? raw.pets : []);
  const participants = rawParts.map(sanitizePetSnapshot).filter(Boolean).slice(0, 3);
  const bgVal = typeof raw.bgAsset === 'string' && raw.bgAsset
    ? raw.bgAsset
    : (typeof raw.bg === 'string' && raw.bg ? raw.bg : null);
  return {
    id: raw.id,
    dedupeKey: typeof raw.dedupeKey === 'string' && raw.dedupeKey ? raw.dedupeKey : raw.id,
    category: typeof raw.category === 'string' && raw.category ? raw.category : 'milestone',
    title: typeof raw.title === 'string' ? raw.title : '',
    summary: typeof raw.summary === 'string' ? raw.summary : '',
    day: Number.isInteger(raw.day) ? raw.day : null,
    areaId: Number.isInteger(raw.areaId) ? raw.areaId : null,
    eventId: typeof raw.eventId === 'string' && raw.eventId ? raw.eventId : null,
    replayCast: raw.replayCast && typeof raw.replayCast === 'object' ? raw.replayCast : null,
    sourceSimEventId: typeof raw.sourceSimEventId === 'string' && raw.sourceSimEventId ? raw.sourceSimEventId : null,
    participants,
    bgAsset: bgVal,
    order: Number.isInteger(raw.order) ? raw.order : 0
  };
}

function sanitizeAlbumList(list) {
  if (!Array.isArray(list)) return [];
  const seen = new Set();
  const out = [];
  for (const raw of list) {
    const entry = sanitizeAlbumEntry(raw);
    if (!entry || seen.has(entry.dedupeKey)) continue;
    seen.add(entry.dedupeKey);
    out.push(entry);
  }
  return out.length > MAX_ALBUM_ENTRIES ? out.slice(-MAX_ALBUM_ENTRIES) : out;
}

export function ensureStoryState(g) {
  if (!g || typeof g !== 'object') return createFreshStoryState();
  const legacyFrom = detectLegacySource(g);
  const raw = g.story && typeof g.story === 'object' ? g.story : null;

  const album = sanitizeAlbumList(raw?.album);
  const maxOrder = album.reduce((m, e) => Math.max(m, e.order || 0), 0);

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
    pendingQueue: sanitizeQueueList(raw?.pendingQueue),
    activeSession: sanitizeActiveSession(raw?.activeSession),
    petStories: sanitizePetStories(raw?.petStories),
    pairStories: sanitizePairStories(raw?.pairStories),
    dailyCooldowns: sanitizeDailyCooldowns(raw?.dailyCooldowns),
    emergentSeen: sanitizeEmergentSeen(raw?.emergentSeen),
    album,
    albumSeq: Number.isInteger(raw?.albumSeq) ? Math.max(raw.albumSeq, maxOrder) : maxOrder,
    v33: raw?.v33 && typeof raw.v33 === 'object' && !Array.isArray(raw.v33) ? cloneJsonSafe(raw.v33) : null,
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

/* ==========================================================================
   VER.3.2 LIFE-STORY & MEMORY ALBUM STATE HELPERS
   - Strictly isolated under `g.story` (never mutates formal game or sim state).
   - Bounded capacities prevent unbounded save growth across long campaigns.
   ========================================================================== */

export function canonicalPairKey(uidA, uidB) {
  if (!Number.isInteger(uidA) || !Number.isInteger(uidB) || uidA === uidB) return null;
  return uidA < uidB ? `${uidA}:${uidB}` : `${uidB}:${uidA}`;
}

export function isPetStoryCompleted(g, uid, eventId) {
  if (!Number.isInteger(uid) || typeof eventId !== 'string' || !eventId) return false;
  const completed = g?.story?.petStories?.[String(uid)]?.completed;
  return Array.isArray(completed) && completed.includes(eventId);
}

export function getPetStoryStage(g, uid, trackKey) {
  if (!Number.isInteger(uid) || typeof trackKey !== 'string' || !trackKey) return 0;
  const val = g?.story?.petStories?.[String(uid)]?.stages?.[trackKey];
  return Number.isInteger(val) && val >= 0 ? val : 0;
}

export function recordPetStoryProgress(g, uid, eventId, {trackKey = null, nextStage = null} = {}) {
  if (!g || !Number.isInteger(uid) || typeof eventId !== 'string' || !eventId) return null;
  const st = ensureStoryState(g);
  const key = String(uid);
  if (!st.petStories[key]) {
    st.petStories[key] = {completed: [], stages: {}, lastDay: 0};
  }
  const rec = st.petStories[key];
  if (!rec.completed.includes(eventId)) rec.completed.push(eventId);
  if (typeof trackKey === 'string' && trackKey && Number.isInteger(nextStage) && nextStage > (rec.stages[trackKey] ?? 0)) {
    rec.stages[trackKey] = nextStage;
  }
  rec.lastDay = game.day(g);
  return rec;
}

export function isPairStoryCompleted(g, uidA, uidB, eventId) {
  const pairKey = canonicalPairKey(uidA, uidB);
  if (!pairKey || typeof eventId !== 'string' || !eventId) return false;
  const rec = g?.story?.pairStories?.[pairKey];
  const list = Array.isArray(rec) ? rec : rec?.completed;
  return Array.isArray(list) && list.includes(eventId);
}

export function recordPairStoryCompleted(g, uidA, uidB, eventId) {
  const pairKey = canonicalPairKey(uidA, uidB);
  if (!g || !pairKey || typeof eventId !== 'string' || !eventId) return null;
  const st = ensureStoryState(g);
  if (!st.pairStories[pairKey]) {
    st.pairStories[pairKey] = {completed: [], lastDay: 0};
  }
  const rec = st.pairStories[pairKey];
  if (!rec.completed.includes(eventId)) rec.completed.push(eventId);
  rec.lastDay = game.day(g);
  return rec;
}

export function canTriggerWithCooldown(g, {eventId = null, petUid = null, category = null, minEventGap = 6, minPetGap = 2, minCategoryGap = 2, minGlobalGap = 1} = {}) {
  if (!g) return false;
  const st = ensureStoryState(g);
  const cd = st.dailyCooldowns;
  const nowTick = Number.isInteger(g.step) ? g.step : 0;

  if (minGlobalGap > 0 && cd.lastGlobalTick >= 0 && (nowTick - cd.lastGlobalTick) < minGlobalGap) {
    return false;
  }
  if (eventId && typeof cd.byEvent[eventId] === 'number' && (nowTick - cd.byEvent[eventId]) < minEventGap) {
    return false;
  }
  if (Number.isInteger(petUid)) {
    const pKey = String(petUid);
    if (typeof cd.byPet[pKey] === 'number' && (nowTick - cd.byPet[pKey]) < minPetGap) {
      return false;
    }
  }
  if (category && typeof cd.byCategory[category] === 'number' && (nowTick - cd.byCategory[category]) < minCategoryGap) {
    return false;
  }
  return true;
}

export function recordCooldown(g, {eventId = null, petUid = null, category = null} = {}) {
  if (!g) return;
  const st = ensureStoryState(g);
  const cd = st.dailyCooldowns;
  const nowTick = Number.isInteger(g.step) ? g.step : 0;
  cd.lastGlobalDay = game.day(g);
  cd.lastGlobalTick = nowTick;
  if (eventId) cd.byEvent[eventId] = nowTick;
  if (Number.isInteger(petUid)) cd.byPet[String(petUid)] = nowTick;
  if (category) cd.byCategory[category] = nowTick;
  // Re-trim maps to bounded sizes
  st.dailyCooldowns = sanitizeDailyCooldowns(cd);
}

export function isEmergentSeen(g, key) {
  if (!g || typeof key !== 'string' || !key) return false;
  return Boolean(g.story?.emergentSeen?.[key]);
}

export function recordEmergentSeen(g, key, templateId = null) {
  if (!g || typeof key !== 'string' || !key) return;
  const st = ensureStoryState(g);
  st.emergentSeen[key] = {
    templateId: typeof templateId === 'string' ? templateId : null,
    day: game.day(g)
  };
  st.emergentSeen = sanitizeEmergentSeen(st.emergentSeen);
}

export function appendAlbumEntry(g, rawEntry) {
  if (!g || !rawEntry || typeof rawEntry !== 'object') return null;
  const st = ensureStoryState(g);
  const dedupeKey = typeof rawEntry.dedupeKey === 'string' && rawEntry.dedupeKey
    ? rawEntry.dedupeKey
    : (rawEntry.id || `${rawEntry.eventId || 'mem'}_${st.albumSeq + 1}`);
  const existing = st.album.find(e => e.dedupeKey === dedupeKey);
  if (existing) return existing;

  st.albumSeq = (Number.isInteger(st.albumSeq) ? st.albumSeq : 0) + 1;
  const safeEntry = sanitizeAlbumEntry({
    ...rawEntry,
    id: rawEntry.id || `alb_${st.albumSeq}`,
    dedupeKey,
    day: Number.isInteger(rawEntry.day) ? rawEntry.day : game.day(g),
    order: st.albumSeq,
    replayCast: rawEntry.replayCast ? cloneJsonSafe(rawEntry.replayCast) : null
  });
  if (!safeEntry) return null;

  st.album.push(safeEntry);
  if (st.album.length > MAX_ALBUM_ENTRIES) {
    // Preserve milestones & Ver.3.3 research/special observation entries first when trimming
    const trimIdx = st.album.findIndex(e => e.category === 'daily');
    if (trimIdx >= 0) {
      st.album.splice(trimIdx, 1);
    } else {
      const nonPermanentIdx = st.album.findIndex(e => e.category !== 'milestone' && e.category !== 'research');
      if (nonPermanentIdx >= 0) {
        st.album.splice(nonPermanentIdx, 1);
      } else {
        st.album.shift();
      }
    }
  }
  return safeEntry;
}

