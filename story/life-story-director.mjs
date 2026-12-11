import {species} from '../data.mjs';
import {evaluateCondition} from './story-conditions.mjs';
import {
  ensureStoryState,
  isStoryCompleted,
  canTriggerWithCooldown
} from './story-save.mjs';
import {
  normalizeRelationshipRecord,
  interpolateText,
  resolveStoryCast
} from './story-cast.mjs';
import {findReadyEmergentStories, stableHash} from './emergent-narrator.mjs';

/* ==========================================================================
   VER.3.2 — LIFE-STORY DIRECTOR (OPTIONAL NON-INTRUSIVE ORCHESTRATOR)
   - Evaluates available Ver.3.2 stories across all 6 life-story streams:
     species, individual, friendship, bond, daily, ecology, emergent.
   - Strictly yields to required Main Story events and active story playback.
   - Enforces cooldowns for daily/ambient events to prevent spam.
   - Works seamlessly with simEnabled = true AND simEnabled = false (omits
     sim-only friendship/trait/emergent/phenomenon stories without errors).
   - Never mutates formal game state (`g.pets`, `g.done`, `g.bag`, `g.sim`).
   ========================================================================== */

const LAB_OBJECT_NAMES = Object.freeze({
  belljar: 'ガラスドーム',
  workbench: '研究机',
  cushion: 'ベルベットクッション',
  toyshelf: '玩具棚',
  musicbox: 'オルゴール小箱',
  window_light: 'ステンドグラスの光だまり',
  magic_apparatus: '魔法蒸留装置',
  crystal_dish: '宝石皿',
  lantern: 'ランタンの灯り',
  titi_spot: 'ティティのそば'
});

export const CATEGORY_LABELS = Object.freeze({
  postgame: 'クリア後の研究物語',
  species: '種族のものがたり',
  individual: '個体のものがたり',
  friendship: '仲間どうしの友情',
  bond: 'ティティとのきずな',
  daily: '星屑工房の日常',
  ecology: '地域の生態系',
  emergent: '創発のひとこま'
});

function hasPendingMainStory(engine, screen) {
  if (!engine || !engine.g) return false;
  if (engine.isActive()) return true;
  if (Array.isArray(engine.queue) && engine.queue.some(q => engine.getEvent(q.eventId)?.required)) {
    return true;
  }
  const matches = engine.findMatchingEvents({screen, trigger: 'screen'});
  return matches.some(ev => ev.required);
}

function buildPetTriggerContext(g, pet, simStory, simEnabled) {
  let moodLabel = 'おだやか';
  let favoriteObjName = '星屑工房の窓辺';
  let dominantTrait = '';
  if (simEnabled && simStory && pet) {
    try {
      const snap = simStory.getPetSnapshot?.(pet.uid);
      if (snap?.mood) moodLabel = snap.mood;
      const favId = snap?.favoriteObjectId || snap?.currentObjectId || null;
      if (favId && LAB_OBJECT_NAMES[favId]) favoriteObjName = LAB_OBJECT_NAMES[favId];
      const prof = simStory.getPersonalityProfile?.(pet.uid);
      if (prof?.dominant) dominantTrait = prof.dominant;
    } catch {}
  }
  return {
    focusPetUid: pet.uid,
    focusSpeciesId: pet.id,
    focusMoodLabel: moodLabel,
    focusFavoriteObjName: favoriteObjName,
    focusDominantTrait: dominantTrait
  };
}

function getAllVerifiedPairs(g, simStory, simEnabled) {
  if (!simEnabled || !simStory?.queryRelationships || !Array.isArray(g?.pets) || g.pets.length < 2) {
    return [];
  }
  try {
    const raw = simStory.queryRelationships(null, {minAffinity: 25});
    if (!Array.isArray(raw)) return [];
    const seen = new Set();
    const out = [];
    for (const rec of raw) {
      const norm = normalizeRelationshipRecord(rec, g, null);
      if (!norm) continue;
      const key = norm.uidA < norm.uidB ? `${norm.uidA}:${norm.uidB}` : `${norm.uidB}:${norm.uidA}`;
      if (seen.has(key)) continue;
      seen.add(key);
      out.push(norm);
    }
    out.sort((a, b) => b.affinity - a.affinity);
    return out;
  } catch {
    return [];
  }
}

export function getAvailableLifeStories(engine, {
  screen = 'lab',
  areaId = null,
  maxTotal = 8,
  unbounded = false,
  categoryFilter = null,
  includeDailyEpisodes = true,
  includeAmbient = false,
  includePostGame = true
} = {}) {
  if (!engine || !engine.g) return [];
  const g = engine.g;
  if (g.stage !== 'lab') return [];
  if (hasPendingMainStory(engine, screen)) return [];

  const simStory = engine.simStory;
  const simEnabled = Boolean(engine.simEnabled);
  const storyState = ensureStoryState(g);
  const allEvents = engine.getAllEvents();
  const pets = Array.isArray(g.pets) ? g.pets : [];
  const results = [];

  const testCond = (ev, trigger, triggerPayload) => {
    if (Array.isArray(ev.allowedScreens) && ev.allowedScreens.length && !ev.allowedScreens.includes(screen)) {
      return false;
    }
    if (ev.repeatable !== true && isStoryCompleted(g, ev.id)) return false;
    return evaluateCondition(ev.conditions, {
      g,
      simStory,
      screen,
      trigger,
      triggerPayload,
      storyState,
      simEnabled
    });
  };

  // 0) Ver.3.3 Post-Game Stories (ready optional post-game episodes)
  if (includePostGame) {
    const pgEvents = allEvents.filter(e => e.chapterId && e.chapterId.startsWith('pg_arc'));
    const resolvedAreaForPg = Number.isInteger(areaId) ? areaId : (g.trip?.index ?? null);
    for (const ev of pgEvents) {
      if (screen === 'map' && resolvedAreaForPg !== null && ev.areaId !== resolvedAreaForPg) continue;
      if (Array.isArray(ev.requires) && !ev.requires.every(reqId => isStoryCompleted(g, reqId))) continue;
      const payload = Number.isInteger(ev.areaId) ? {areaId: ev.areaId} : {};
      if (!testCond(ev, 'manual', payload)) continue;
      results.push({
        event: ev,
        category: 'postgame',
        categoryLabel: CATEGORY_LABELS.postgame,
        title: ev.title,
        subtitle: ev.locationLabel || 'クリア後の研究物語',
        petAsset: null,
        priority: ev.priority ?? 32,
        triggerPayload: payload
      });
    }
  }

  // 1) Species stories (Stage 22)
  const speciesEvents = allEvents.filter(e => e.chapterId === 'life_species');
  for (const pet of pets) {
    const petCtx = buildPetTriggerContext(g, pet, simStory, simEnabled);
    for (const ev of speciesEvents) {
      if (ev.speciesId !== pet.id) continue;
      if (!testCond(ev, 'life_species', petCtx)) continue;
      results.push({
        event: ev,
        category: 'species',
        categoryLabel: CATEGORY_LABELS.species,
        title: ev.title,
        subtitle: `${pet.name}（${species[pet.id]?.name ?? ''}）`,
        petAsset: species[pet.id]?.assetId ?? null,
        priority: ev.priority ?? 26,
        triggerPayload: petCtx
      });
      break; // At most 1 ready species episode per pet at a time
    }
  }

  // 2) Inter-pet Friendship stories (Stage 24A — strictly sim-grounded)
  if (simEnabled && screen === 'lab') {
    const pairs = getAllVerifiedPairs(g, simStory, simEnabled);
    const friendEvents = allEvents.filter(e => e.chapterId === 'life_friendship' && e.scope === 'pair');
    for (const pair of pairs) {
      const payload = {focusPair: pair, focusPetUid: pair.uidA};
      for (const ev of friendEvents) {
        if (!testCond(ev, 'life_friendship', payload)) continue;
        const cast = resolveStoryCast(g, {simStory, simEnabled, triggerPayload: payload});
        results.push({
          event: ev,
          category: 'friendship',
          categoryLabel: CATEGORY_LABELS.friendship,
          title: interpolateText(ev.title, cast),
          subtitle: `${pair.petA.name} ＆ ${pair.petB.name}（${pair.label}）`,
          petAsset: pair.petA.assetId,
          priority: ev.priority ?? 25,
          triggerPayload: payload
        });
        break;
      }
    }
  }

  // 3) Formal Titi Bond stories (Stage 24B — works with sim ON and OFF)
  if (screen === 'lab') {
    const bondEvents = allEvents.filter(e => e.chapterId === 'life_friendship' && e.scope === 'pet');
    for (const pet of pets) {
      const petCtx = buildPetTriggerContext(g, pet, simStory, simEnabled);
      for (const ev of bondEvents) {
        if (!testCond(ev, 'life_bond', petCtx)) continue;
        results.push({
          event: ev,
          category: 'bond',
          categoryLabel: CATEGORY_LABELS.bond,
          title: ev.title,
          subtitle: `${pet.name}とのきずな`,
          petAsset: species[pet.id]?.assetId ?? null,
          priority: ev.priority ?? 25,
          triggerPayload: petCtx
        });
        break;
      }
    }
  }

  // 4) Individual per-UID stories (Stage 23)
  if (screen === 'lab') {
    const indEvents = allEvents.filter(e => e.chapterId === 'life_individual');
    for (const pet of pets) {
      const petCtx = buildPetTriggerContext(g, pet, simStory, simEnabled);
      for (const ev of indEvents) {
        if (!testCond(ev, 'life_individual', petCtx)) continue;
        results.push({
          event: ev,
          category: 'individual',
          categoryLabel: CATEGORY_LABELS.individual,
          title: ev.title,
          subtitle: `${pet.name}の個性と歩み`,
          petAsset: species[pet.id]?.assetId ?? null,
          priority: ev.priority ?? 24,
          triggerPayload: petCtx
        });
        break;
      }
    }
  }

  // 5) Emergent stories (Stage 27 — strictly grounded in real Ver.3.0.2 persistent events)
  if (simEnabled) {
    const readyEmergent = findReadyEmergentStories(g, simStory, simEnabled, {includeArchived: true, limit: 3});
    for (const inst of readyEmergent) {
      if (!testCond(inst.template, 'life_emergent', inst.triggerPayload)) continue;
      const cast = resolveStoryCast(g, {simStory, simEnabled, areaId: inst.areaId, triggerPayload: inst.triggerPayload});
      const focusPet = Number.isInteger(inst.focusPetUid) ? pets.find(p => p.uid === inst.focusPetUid) : null;
      results.push({
        event: inst.template,
        category: 'emergent',
        categoryLabel: CATEGORY_LABELS.emergent,
        title: interpolateText(inst.template.title, cast),
        subtitle: inst.triggerPayload.emergentContext.placeName,
        petAsset: focusPet ? (species[focusPet.id]?.assetId ?? null) : null,
        priority: inst.template.priority ?? 23,
        triggerPayload: inst.triggerPayload
      });
    }
  }

  // 6) 6-Region Ecology stories (Stage 26 — prioritize active regional phenomena first)
  const ecoEvents = allEvents
    .filter(e => e.chapterId === 'life_ecology')
    .sort((a, b) => Number(Boolean(b.conditions?.simRegionState?.activePhenomenon)) - Number(Boolean(a.conditions?.simRegionState?.activePhenomenon)));
  const resolvedArea = Number.isInteger(areaId) ? areaId : (g.trip?.index ?? null);
  for (const ev of ecoEvents) {
    if (screen === 'map' && resolvedArea !== null && ev.areaId !== resolvedArea) continue;
    const payload = {areaId: ev.areaId};
    if (!testCond(ev, 'life_ecology', payload)) continue;
    results.push({
      event: ev,
      category: 'ecology',
      categoryLabel: CATEGORY_LABELS.ecology,
      title: ev.title,
      subtitle: ev.locationLabel || '地域の生態系',
      petAsset: null,
      priority: ev.conditions?.simRegionState?.activePhenomenon ? 24 : (ev.priority ?? 22),
      triggerPayload: payload
    });
    if (!unbounded && results.filter(r => r.category === 'ecology').length >= 2) break;
  }

  // 7) Stardust Workshop Daily Episodes (Stage 25 — cooldown-guarded)
  if (screen === 'lab' && includeDailyEpisodes && pets.length > 0) {
    const dailyPool = allEvents.filter(e =>
      e.chapterId === 'life_daily' && (includeAmbient ? true : e.dailyKind === 'episode')
    );
    const petIdx = stableHash(`daily:${g.step ?? 0}:${pets.length}`) % pets.length;
    const chosenPet = pets[petIdx];
    const petCtx = buildPetTriggerContext(g, chosenPet, simStory, simEnabled);
    const matchingDaily = dailyPool.filter(ev =>
      testCond(ev, 'life_daily', petCtx)
      && canTriggerWithCooldown(g, {
        eventId: ev.id,
        petUid: chosenPet.uid,
        category: ev.cooldownCategory || 'daily_episode',
        minEventGap: 6,
        minPetGap: 2,
        minCategoryGap: 2,
        minGlobalGap: 1
      })
    );
    if (matchingDaily.length > 0) {
      const pick = matchingDaily[stableHash(`pick:${g.step ?? 0}:${chosenPet.uid}`) % matchingDaily.length];
      results.push({
        event: pick,
        category: 'daily',
        categoryLabel: CATEGORY_LABELS.daily,
        title: pick.title,
        subtitle: `${chosenPet.name}との工房の日常`,
        petAsset: species[chosenPet.id]?.assetId ?? null,
        priority: pick.priority ?? 18,
        triggerPayload: petCtx
      });
    }
  }

  results.sort((a, b) => (b.priority - a.priority) || ((a.event.order ?? 0) - (b.event.order ?? 0)));
  const filtered = categoryFilter && categoryFilter !== 'all'
    ? results.filter(r => r.category === categoryFilter)
    : results;
  if (unbounded || !Number.isFinite(maxTotal)) return filtered;
  return filtered.slice(0, maxTotal);
}

export function getAmbientWorkshopNote(engine) {
  if (!engine || !engine.g || engine.g.stage !== 'lab') return null;
  const g = engine.g;
  const pets = Array.isArray(g.pets) ? g.pets : [];
  if (!pets.length) return null;

  const simStory = engine.simStory;
  const simEnabled = Boolean(engine.simEnabled);
  const storyState = ensureStoryState(g);
  const ambientEvents = engine.getAllEvents().filter(e => e.chapterId === 'life_daily' && e.dailyKind === 'ambient');
  if (!ambientEvents.length) return null;

  const pet = pets[stableHash(`ambPet:${g.step ?? 0}:${g.pets.length}`) % pets.length];
  const petCtx = buildPetTriggerContext(g, pet, simStory, simEnabled);
  const matching = ambientEvents.filter(ev => evaluateCondition(ev.conditions, {
    g,
    simStory,
    screen: 'lab',
    trigger: 'life_daily_ambient',
    triggerPayload: petCtx,
    storyState,
    simEnabled
  }));
  if (!matching.length) return null;

  const pick = matching[stableHash(`ambEv:${g.step ?? 0}:${pet.uid}`) % matching.length];
  const cast = resolveStoryCast(g, {simStory, simEnabled, triggerPayload: petCtx});
  return {
    event: pick,
    petUid: pet.uid,
    petName: pet.name,
    petAsset: species[pet.id]?.assetId ?? null,
    title: pick.title,
    text: interpolateText(pick.ambientLine || pick.summary, cast),
    triggerPayload: petCtx
  };
}

export function startLifeStoryCandidate(engine, candidate) {
  if (!engine || !candidate?.event?.id) return false;
  if (engine.isActive()) return false;
  return engine.startEvent(candidate.event.id, {
    mode: 'live',
    triggerPayload: candidate.triggerPayload ?? null
  });
}
