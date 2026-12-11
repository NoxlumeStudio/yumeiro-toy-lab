import {species} from '../data.mjs';
import {regionalResearch} from '../research.mjs';
import * as game from '../game.mjs';
import {
  isPostGameUnlocked,
  isResearchTaskCompleted,
  getCompletedResearchCount,
  isMajorResearchReadyForArc6,
  hasSameSpeciesPair,
  hasAnyEvolutionHistory,
  hasAnyFusionHistory
} from './v33-research-engine.mjs';
import {resolveVerifiedInitialPartner, findBestFriendshipPair} from './story-cast.mjs';

/* ==========================================================================
   PURE, SIDE-EFFECT-FREE STORY CONDITION EVALUATOR (Ver.3.1)
   - Reads formal state (`g`), story state (`g.story`), UI trigger context,
     and Ver.3.0.2 read-only `simStory` interface without mutating anything.
   - Every condition type is explicitly listed in KNOWN_CONDITION_KEYS for
     static validation. Unknown condition keys return `false` safely.
   ========================================================================== */

export const KNOWN_CONDITION_KEYS = Object.freeze(new Set([
  // Combinators
  'allOf', 'anyOf', 'not',
  // Formal game state
  'stage', 'screen', 'trigger',
  'areaOpen', 'areaDone', 'areaNotDone', 'doneCountMin', 'visitedArea',
  'researchHas', 'researchAllDone', 'rankMin', 'petCountMin',
  'starterIs', 'hasSpecies', 'hasSkill', 'partyHasSkill', 'phaseIs',
  'inTrip', 'tripArea', 'tripAt', 'tripCleared', 'tripGoalReserved', 'tripStageDone',
  // Trigger payload checks (ephemeral event context)
  'justReturnedArea', 'justRestoredArea', 'justClearedEnding',
  'justObservedWild', 'justRepairedProvisional', 'justLearnedResearch',
  'justAwakenedStarter',
  // Story state
  'storyCompleted', 'storyNotCompleted', 'flagEq', 'flagSet', 'flagNotSet', 'choiceEq',
  // Ver.3.0.2 life simulation read-only queries
  'simEnabled', 'simRelationship', 'simMemory', 'simPersistentEvent',
  'simRegionEcology', 'simPersonality', 'simCondition',
  // Ver.3.2 life-story conditions (per-UID, pair, bond, lab object, emergent)
  'focusSpecies', 'focusPetOwned', 'focusPetEvolved', 'focusPetFused',
  'focusPetBondMin', 'focusPetLevelMin', 'focusPetTrait', 'focusPetMood',
  'focusPetHasMemory', 'focusPetStoryNotDone', 'focusPetStoryStageEq',
  'focusPairMinAffinity', 'focusPairStoryNotDone',
  'hasOwnedSpecies', 'hasEvolvedPet', 'hasFusedPet',
  'labObjectPresent', 'emergentEventType', 'simRegionState',
  // Ver.3.3 post-game story & advanced research conditions
  'postGameUnlocked', 'v33ResearchCompleted', 'v33ResearchCountMin',
  'v33MajorResearchReady', 'v33PostClearAreaObserved', 'v33PhenomenonDiscoveredMin',
  'hasSameSpeciesPair', 'hasVerifiedInitialPartner', 'hasAnyEvolutionOrFusion',
  'hasFriendshipPair'
]));

function matchScalarOrList(actual, expected) {
  return Array.isArray(expected) ? expected.includes(actual) : actual === expected;
}

function isValidAreaId(areaId) {
  return Number.isInteger(areaId) && areaId >= 0 && areaId < regionalResearch.length;
}

function isValidResearchId(areaId, recordId) {
  if (!isValidAreaId(areaId) || typeof recordId !== 'string' || !recordId) return false;
  const req = regionalResearch[areaId]?.required;
  return Array.isArray(req) && req.some(r => r.id === recordId);
}

function hasResearchRecord(g, areaId, recordId, includePending = false) {
  if (!g || !isValidResearchId(areaId, recordId)) return false;
  const reg = g.regions?.[areaId];
  if (Array.isArray(reg?.records) && reg.records.includes(recordId)) return true;
  if (includePending === true && g.trip?.index === areaId && Array.isArray(g.trip.research) && g.trip.research.includes(recordId)) {
    return true;
  }
  return false;
}

function hasAllRegionResearch(g, areaId, includePending = false) {
  if (!g || !isValidAreaId(areaId)) return false;
  const req = regionalResearch[areaId]?.required ?? [];
  return req.length > 0 && req.every(r => hasResearchRecord(g, areaId, r.id, includePending));
}

function hasVisitedArea(g, areaId) {
  if (!g || !isValidAreaId(areaId)) return false;
  if (Array.isArray(g.done) && g.done.includes(areaId)) return true;
  if (g.trip?.index === areaId) return true;
  if (Array.isArray(g.visits) && (g.visits[areaId] ?? 0) > 0) return true;
  const reg = g.regions?.[areaId];
  if (!reg) return false;
  return Boolean(
    (Array.isArray(reg.records) && reg.records.length > 0) ||
    (Array.isArray(reg.toys) && reg.toys.length > 0) ||
    (Array.isArray(reg.materials) && reg.materials.length > 0) ||
    (Array.isArray(reg.wild) && reg.wild.length > 0)
  );
}

function isValidRelationshipMatch(rec, g, queryPetUid, minAffinity) {
  if (!rec || typeof rec !== 'object' || !Array.isArray(g?.pets)) return false;
  const edge = rec.edge && typeof rec.edge === 'object' ? rec.edge : null;
  let uidA = Number.isInteger(rec.aUid) ? rec.aUid
    : (Number.isInteger(rec.uidA) ? rec.uidA : (Number.isInteger(edge?.a) ? edge.a : null));
  let uidB = Number.isInteger(rec.bUid) ? rec.bUid
    : (Number.isInteger(rec.uidB) ? rec.uidB : (Number.isInteger(edge?.b) ? edge.b : null));
  if ((uidA === null || uidB === null) && Number.isInteger(queryPetUid) && Number.isInteger(rec.otherUid)) {
    uidA = queryPetUid;
    uidB = rec.otherUid;
  }
  if (!Number.isInteger(uidA) || !Number.isInteger(uidB) || uidA === uidB) return false;
  const hasA = g.pets.some(p => p.uid === uidA);
  const hasB = g.pets.some(p => p.uid === uidB);
  if (!hasA || !hasB) return false;
  const aff = typeof edge?.affinity === 'number'
    ? edge.affinity
    : (typeof rec.affinity === 'number' ? rec.affinity : null);
  if (typeof minAffinity === 'number' && (aff === null || aff < minAffinity)) return false;
  return true;
}

function evalSingleKey(key, val, ctx) {
  const {g, simStory, screen, trigger, triggerPayload, simEnabled} = ctx;
  const story = g?.story;

  switch (key) {
    case 'allOf':
      return Array.isArray(val) && val.every(sub => evaluateCondition(sub, ctx));
    case 'anyOf':
      return Array.isArray(val) && val.some(sub => evaluateCondition(sub, ctx));
    case 'not':
      return !evaluateCondition(val, ctx);

    case 'stage':
      return Boolean(g) && matchScalarOrList(g.stage, val);
    case 'screen':
      return matchScalarOrList(screen, val);
    case 'trigger':
      return matchScalarOrList(trigger, val);

    case 'areaOpen':
      return Boolean(g) && Number.isInteger(val) && game.openArea(g, val);
    case 'areaDone':
      return Boolean(g?.done?.includes(val));
    case 'areaNotDone':
      return Boolean(g) && !g.done?.includes(val);
    case 'doneCountMin':
      return Boolean(g) && (g.done?.length ?? 0) >= Number(val);
    case 'visitedArea':
      return hasVisitedArea(g, val);

    case 'researchHas': {
      if (!g || !val || typeof val !== 'object') return false;
      if (!Number.isInteger(val.areaId) || typeof val.id !== 'string') return false;
      // Defaults to formal confirmed research (`regions[].records`).
      // Pass `includePending: true` explicitly to include provisional in-trip research (`trip.research`).
      return hasResearchRecord(g, val.areaId, val.id, val.includePending === true);
    }
    case 'researchAllDone': {
      if (!g || val === null || val === undefined) return false;
      const areaId = typeof val === 'number' ? val : (typeof val === 'object' ? val.areaId : null);
      const includePending = typeof val === 'object' && val !== null ? val.includePending === true : false;
      return Number.isInteger(areaId) && hasAllRegionResearch(g, areaId, includePending);
    }
    case 'rankMin':
      return Boolean(g) && game.rank(g) >= Number(val);
    case 'petCountMin':
      return Boolean(g) && (g.pets?.length ?? 0) >= Number(val);
    case 'starterIs':
      return Boolean(g) && matchScalarOrList(g.starter, val);
    case 'hasSpecies':
      return Boolean(g?.pets?.some(p => p.id === val || p.history?.includes(val)));
    case 'hasSkill':
      return Boolean(g?.pets?.some(p => species[p.id]?.skill === val));
    case 'partyHasSkill': {
      if (!g?.party) return false;
      return g.party.some(uid => {
        const p = g.pets?.find(x => x.uid === uid);
        return p && species[p.id]?.skill === val;
      });
    }
    case 'phaseIs': {
      if (!g) return false;
      const ph = g.trip ? g.trip.phase : game.phase(g);
      return matchScalarOrList(ph, val);
    }

    case 'inTrip':
      return Boolean(g?.trip) === Boolean(val);
    case 'tripArea':
      return Boolean(g?.trip) && g.trip.index === val;
    case 'tripAt':
      return Boolean(g?.trip) && matchScalarOrList(g.trip.at, val);
    case 'tripCleared':
      return Boolean(g?.trip?.cleared?.includes(val));
    case 'tripGoalReserved':
      return Boolean(g?.trip?.goal) === Boolean(val);
    case 'tripStageDone':
      return Boolean(g?.trip?.cleared?.includes(val) || g?.trip?.stageDone?.includes(val));

    case 'justReturnedArea':
      return trigger === 'returnLab' && triggerPayload?.result?.a?.id === val;
    case 'justRestoredArea':
      return trigger === 'returnLab' && Boolean(triggerPayload?.result?.newGoal) && triggerPayload?.result?.a?.id === val;
    case 'justClearedEnding':
      return trigger === 'returnLab' && Boolean(triggerPayload?.result?.ending) === Boolean(val);
    case 'justObservedWild':
      return trigger === 'explore' && Boolean(triggerPayload?.result?.observed) === Boolean(val);
    case 'justRepairedProvisional':
      return trigger === 'explore' && Boolean(triggerPayload?.result?.goal) === Boolean(val);
    case 'justLearnedResearch': {
      if (trigger !== 'explore' || !triggerPayload?.result) return false;
      const learned = triggerPayload.result.records ?? [];
      if (!learned.length) return false;
      if (typeof val === 'boolean') return val;
      if (val && typeof val === 'object') {
        if (Number.isInteger(val.areaId) && triggerPayload.areaId !== val.areaId) return false;
        if (typeof val.id === 'string') return learned.includes(val.id);
        return true;
      }
      return false;
    }
    case 'justAwakenedStarter':
      return trigger === 'awaken' && Boolean(triggerPayload?.isStarter) === Boolean(val);

    case 'storyCompleted':
      return Boolean(story?.completed?.includes(val));
    case 'storyNotCompleted':
      return !story?.completed?.includes(val);
    case 'flagEq':
      return Boolean(val && typeof val.key === 'string') && story?.flags?.[val.key] === val.value;
    case 'flagSet':
      return Boolean(story?.flags?.[val]);
    case 'flagNotSet':
      return !story?.flags?.[val];
    case 'choiceEq':
      return Boolean(val && typeof val.key === 'string') && story?.choices?.[val.key] === val.value;

    // Ver.3.0.2 Simulation Story API (read-only)
    case 'simEnabled':
      return Boolean(simEnabled) === Boolean(val);
    case 'simRelationship': {
      if (!simEnabled || !simStory?.queryRelationships) return false;
      try {
        const queryPetUid = Number.isInteger(val?.petUid) ? val.petUid : null;
        const list = simStory.queryRelationships(queryPetUid, val || {});
        if (!Array.isArray(list)) return false;
        const valid = list.filter(rec => isValidRelationshipMatch(rec, g, queryPetUid, val?.minAffinity));
        return valid.length >= (val?.minCount ?? 1);
      } catch {
        return false;
      }
    }
    case 'simMemory': {
      if (!simEnabled || !simStory?.queryMemories || !g?.pets?.length) return false;
      try {
        const targets = Number.isInteger(val?.petUid) ? [val.petUid] : g.pets.map(p => p.uid);
        for (const uid of targets) {
          const mems = simStory.queryMemories(uid, val || {});
          if (Array.isArray(mems) && mems.length >= (val?.minCount ?? 1)) return true;
        }
        return false;
      } catch {
        return false;
      }
    }
    case 'simPersistentEvent': {
      if (!simEnabled || !simStory?.queryPersistentEvents) return false;
      try {
        const filter = {...(val || {})};
        const minCount = filter.minCount ?? 1;
        const unconsumedFor = filter.unconsumedFor;
        delete filter.minCount;
        delete filter.unconsumedFor;
        let items = simStory.queryPersistentEvents(filter);
        if (!Array.isArray(items)) return false;
        if (unconsumedFor && story?.consumedSimEvents?.[unconsumedFor]?.length) {
          const used = new Set(story.consumedSimEvents[unconsumedFor]);
          items = items.filter(ev => !used.has(ev.eventId));
        }
        return items.length >= minCount;
      } catch {
        return false;
      }
    }
    case 'simRegionEcology': {
      if (!simEnabled || !simStory?.getRegionSnapshot || !Number.isInteger(val?.areaId)) return false;
      try {
        const snap = simStory.getRegionSnapshot(val.areaId);
        if (!snap || snap.simulation?.locked || !snap.simulation?.ecology) return false;
        const eco = snap.simulation.ecology;
        if (typeof val.minDreamEnergy === 'number' && eco.dreamEnergy < val.minDreamEnergy) return false;
        if (typeof val.minMagicActivity === 'number' && eco.magicActivity < val.minMagicActivity) return false;
        if (val.activePhenomenon) {
          const active = simStory.getActivePhenomena?.() ?? [];
          if (!active.some(p => p.areaId === val.areaId)) return false;
        }
        return true;
      } catch {
        return false;
      }
    }
    case 'simPersonality': {
      if (!simEnabled || !simStory?.getPersonalityProfile || !g?.pets?.length || !val?.trait) return false;
      try {
        const targets = Number.isInteger(val.petUid) ? [val.petUid] : g.pets.map(p => p.uid);
        for (const uid of targets) {
          const prof = simStory.getPersonalityProfile(uid);
          const v = prof?.raw?.[val.trait];
          if (typeof v === 'number' && v >= (val.minValue ?? 0.65)) return true;
        }
        return false;
      } catch {
        return false;
      }
    }
    case 'simCondition': {
      if (!simEnabled || !simStory?.evaluateStoryCondition || !val) return false;
      try {
        const consumed = val.storyEventId ? (story?.consumedSimEvents?.[val.storyEventId] ?? []) : [];
        return Boolean(simStory.evaluateStoryCondition(val, {consumedEventIds: consumed}));
      } catch {
        return false;
      }
    }

    // Ver.3.2 Life-Story Conditions (per-UID, pair, bond, lab object, emergent)
    case 'focusSpecies': {
      if (!g) return false;
      const focusUid = Number.isInteger(triggerPayload?.focusPetUid) ? triggerPayload.focusPetUid : null;
      const focusPet = focusUid !== null ? g.pets?.find(p => p.uid === focusUid) : null;
      const spId = focusPet?.id ?? triggerPayload?.focusSpeciesId ?? null;
      if (spId) return matchScalarOrList(spId, val);
      return Boolean(g.pets?.some(p => matchScalarOrList(p.id, val)));
    }
    case 'focusPetOwned': {
      if (!g?.pets?.length) return false;
      const focusUid = Number.isInteger(triggerPayload?.focusPetUid) ? triggerPayload.focusPetUid : null;
      const exists = focusUid !== null ? g.pets.some(p => p.uid === focusUid) : g.pets.length > 0;
      return exists === Boolean(val);
    }
    case 'focusPetEvolved': {
      const focusUid = Number.isInteger(triggerPayload?.focusPetUid) ? triggerPayload.focusPetUid : null;
      const focusPet = focusUid !== null ? g?.pets?.find(p => p.uid === focusUid) : null;
      if (!focusPet) return false;
      const evolved = Array.isArray(focusPet.history) && focusPet.history.length > 0;
      if (typeof val === 'boolean') return evolved === val;
      if (typeof val === 'string') return evolved && focusPet.history.includes(val);
      return false;
    }
    case 'focusPetFused': {
      const focusUid = Number.isInteger(triggerPayload?.focusPetUid) ? triggerPayload.focusPetUid : null;
      const focusPet = focusUid !== null ? g?.pets?.find(p => p.uid === focusUid) : null;
      if (!focusPet) return false;
      const fused = focusPet.id === 'fusea' || focusPet.id === 'fuseb';
      if (typeof val === 'boolean') return fused === val;
      if (typeof val === 'string') return focusPet.id === val;
      return false;
    }
    case 'focusPetBondMin': {
      const focusUid = Number.isInteger(triggerPayload?.focusPetUid) ? triggerPayload.focusPetUid : null;
      const focusPet = focusUid !== null ? g?.pets?.find(p => p.uid === focusUid) : null;
      if (focusPet) return (focusPet.bond ?? 0) >= Number(val);
      return Boolean(g?.pets?.some(p => (p.bond ?? 0) >= Number(val)));
    }
    case 'focusPetLevelMin': {
      const focusUid = Number.isInteger(triggerPayload?.focusPetUid) ? triggerPayload.focusPetUid : null;
      const focusPet = focusUid !== null ? g?.pets?.find(p => p.uid === focusUid) : null;
      if (focusPet) return game.level(focusPet) >= Number(val);
      return Boolean(g?.pets?.some(p => game.level(p) >= Number(val)));
    }
    case 'focusPetTrait': {
      if (!simEnabled || !simStory?.getPersonalityProfile || !val?.trait) return false;
      const focusUid = Number.isInteger(triggerPayload?.focusPetUid) ? triggerPayload.focusPetUid : null;
      const targets = focusUid !== null ? [focusUid] : (g?.pets?.map(p => p.uid) ?? []);
      for (const uid of targets) {
        try {
          const prof = simStory.getPersonalityProfile(uid);
          const v = prof?.raw?.[val.trait];
          if (typeof v !== 'number') continue;
          if (typeof val.minValue === 'number' && v < val.minValue) continue;
          if (typeof val.maxValue === 'number' && v > val.maxValue) continue;
          return true;
        } catch {}
      }
      return false;
    }
    case 'focusPetMood': {
      if (!simEnabled || !simStory?.getPetSnapshot) return false;
      const focusUid = Number.isInteger(triggerPayload?.focusPetUid) ? triggerPayload.focusPetUid : null;
      const targets = focusUid !== null ? [focusUid] : (g?.pets?.map(p => p.uid) ?? []);
      for (const uid of targets) {
        try {
          const snap = simStory.getPetSnapshot(uid);
          if (!snap) continue;
          const mood = snap.mood ?? snap.emotion?.label ?? null;
          if (typeof val === 'string' || Array.isArray(val)) {
            if (matchScalarOrList(mood, val)) return true;
          } else if (val && typeof val === 'object') {
            if (val.mood && !matchScalarOrList(mood, val.mood)) continue;
            if (typeof val.minValence === 'number' && (snap.emotion?.valence ?? 0) < val.minValence) continue;
            if (typeof val.maxValence === 'number' && (snap.emotion?.valence ?? 0) > val.maxValence) continue;
            return true;
          }
        } catch {}
      }
      return false;
    }
    case 'focusPetHasMemory': {
      if (!simEnabled || !simStory?.queryMemories) return false;
      const focusUid = Number.isInteger(triggerPayload?.focusPetUid) ? triggerPayload.focusPetUid : null;
      if (focusUid === null) return false;
      try {
        const mems = simStory.queryMemories(focusUid, typeof val === 'string' ? {kind: val} : (val || {}));
        return Array.isArray(mems) && mems.length >= (val?.minCount ?? 1);
      } catch {
        return false;
      }
    }
    case 'focusPetStoryNotDone': {
      const focusUid = Number.isInteger(triggerPayload?.focusPetUid) ? triggerPayload.focusPetUid : null;
      if (focusUid === null || typeof val !== 'string') return false;
      const completed = story?.petStories?.[String(focusUid)]?.completed;
      return !(Array.isArray(completed) && completed.includes(val));
    }
    case 'focusPetStoryStageEq': {
      const focusUid = Number.isInteger(triggerPayload?.focusPetUid) ? triggerPayload.focusPetUid : null;
      if (focusUid === null || !val || typeof val.track !== 'string') return false;
      const curStage = story?.petStories?.[String(focusUid)]?.stages?.[val.track] ?? 0;
      return curStage === Number(val.stage ?? 0);
    }
    case 'focusPairMinAffinity': {
      if (!simEnabled) return false;
      const pair = triggerPayload?.focusPair;
      if (pair && typeof pair.affinity === 'number') {
        return pair.affinity >= Number(val);
      }
      return false;
    }
    case 'focusPairStoryNotDone': {
      const pair = triggerPayload?.focusPair;
      if (!pair || !Number.isInteger(pair.uidA) || !Number.isInteger(pair.uidB) || typeof val !== 'string') return false;
      const key = pair.uidA < pair.uidB ? `${pair.uidA}:${pair.uidB}` : `${pair.uidB}:${pair.uidA}`;
      const rec = story?.pairStories?.[key];
      const done = Array.isArray(rec) ? rec : rec?.completed;
      return !(Array.isArray(done) && done.includes(val));
    }
    case 'hasOwnedSpecies':
      return Boolean(g?.pets?.some(p => matchScalarOrList(p.id, val)));
    case 'hasEvolvedPet': {
      if (!g?.pets?.length) return false;
      if (typeof val === 'boolean') return g.pets.some(p => Array.isArray(p.history) && p.history.length > 0) === val;
      return g.pets.some(p => Array.isArray(p.history) && p.history.length > 0 && (p.id === val || p.history.includes(val)));
    }
    case 'hasFusedPet': {
      if (!g?.pets?.length) return false;
      if (typeof val === 'boolean') return g.pets.some(p => p.id === 'fusea' || p.id === 'fuseb') === val;
      return g.pets.some(p => p.id === val);
    }
    case 'labObjectPresent': {
      const validObjects = new Set([
        'belljar', 'workbench', 'cushion', 'toyshelf', 'musicbox',
        'window_light', 'magic_apparatus', 'crystal_dish', 'lantern', 'titi_spot'
      ]);
      if (typeof val !== 'string' || !validObjects.has(val)) return false;
      if (triggerPayload?.labObject) return triggerPayload.labObject === val;
      return true;
    }
    case 'emergentEventType': {
      const evType = triggerPayload?.emergentEvent?.type ?? null;
      if (!evType) return false;
      return matchScalarOrList(evType, val);
    }
    case 'simRegionState': {
      if (!g || !val || !Number.isInteger(val.areaId)) return false;
      if (typeof val.restored === 'boolean' && Boolean(g.done?.includes(val.areaId)) !== val.restored) {
        return false;
      }
      if (val.minDreamEnergy !== undefined || val.minMagicActivity !== undefined || val.activePhenomenon) {
        if (!simEnabled || !simStory?.getRegionSnapshot) return false;
        try {
          const snap = simStory.getRegionSnapshot(val.areaId);
          if (!snap || snap.simulation?.locked || !snap.simulation?.ecology) return false;
          const eco = snap.simulation.ecology;
          if (typeof val.minDreamEnergy === 'number' && eco.dreamEnergy < val.minDreamEnergy) return false;
          if (typeof val.minMagicActivity === 'number' && eco.magicActivity < val.minMagicActivity) return false;
          if (val.activePhenomenon) {
            const active = simStory.getActivePhenomena?.() ?? [];
            if (!active.some(p => p.areaId === val.areaId)) return false;
          }
        } catch {
          return false;
        }
      }
      return true;
    }
    case 'postGameUnlocked':
      return isPostGameUnlocked(g) === Boolean(val);
    case 'v33ResearchCompleted':
      return typeof val === 'string' && isResearchTaskCompleted(g, val);
    case 'v33ResearchCountMin':
      return getCompletedResearchCount(g) >= Number(val || 0);
    case 'v33MajorResearchReady':
      return isMajorResearchReadyForArc6(g) === Boolean(val);
    case 'v33PostClearAreaObserved': {
      const visited = g?.story?.v33?.aggregates?.postClearVisitedAreas;
      return Number.isInteger(val) && Array.isArray(visited) && visited.includes(val);
    }
    case 'v33PhenomenonDiscoveredMin': {
      const count = Object.values(g?.story?.v33?.phenomena || {}).filter(p => p?.discovered).length;
      return count >= Number(val || 0);
    }
    case 'hasSameSpeciesPair':
      return hasSameSpeciesPair(g) === Boolean(val);
    case 'hasVerifiedInitialPartner':
      return resolveVerifiedInitialPartner(g, simStory, simEnabled).verified === Boolean(val);
    case 'hasAnyEvolutionOrFusion':
      return (hasAnyEvolutionHistory(g) || hasAnyFusionHistory(g)) === Boolean(val);
    case 'hasFriendshipPair':
      return Boolean(findBestFriendshipPair(g, simStory, simEnabled, {minAffinity: 50})) === Boolean(val);
    default:
      return false;
  }
}

export function evaluateCondition(cond, ctx) {
  if (cond === null || cond === undefined || cond === true) return true;
  if (cond === false || typeof cond !== 'object') return false;
  const keys = Object.keys(cond);
  if (!keys.length) return true;
  for (const key of keys) {
    if (!KNOWN_CONDITION_KEYS.has(key)) return false;
    if (!evalSingleKey(key, cond[key], ctx)) return false;
  }
  return true;
}
