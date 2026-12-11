import {areas,species,toys,phases} from '../data.mjs';
import * as game from '../game.mjs';

/* ==========================================================================
   STORY CAST RESOLVER, TEMPLATE INTERPOLATOR & ENDING MONTAGE BUILDER
   (Ver.3.1.1 — YTL-010, YTL-011, YTL-014 fixes)
   - Tracks concrete individuals by `uid` (including evolved starter pets).
   - Correctly extracts Pet objects or integer UIDs for actual repair/research
     participants; falls back to common expression (never starter/leader) when
     an explicit repair actor cannot be identified.
   - Correctly reads Ver.3.0.2 relationship DTOs (`aUid`/`bUid`/`edge.affinity`)
     and persistent phenomenon events (`phenomenon:lab`, `phenomenon:region`)
     across both active ledger and lightweight archive.
   - Replay mode uses saved historical snapshots or verifiable historical records
     / common fallback — NEVER reconstructs past companions from live `g.party`.
   - Never fabricates friendships, memories, or party members.
   ========================================================================== */

export const PHENOMENON_EVENT_TYPES = Object.freeze([
  'phenomenon:lab',
  'phenomenon:region',
  'phenomenon:triggered'
]);

const PHENOMENON_NAME_BY_ID = Object.freeze({
  lab_starlight: '星屑の共鳴光',
  lab_harmony: '工房の小さな合唱',
  lab_crystal_glow: '結晶ランプのきらめき',
  lab_dream_mist: 'ゆめいろの微光',
  starfall: '星くずの降り注ぐ時間',
  pollen_glimmer: '砂糖花粉のきらめき',
  cloud_rainbow: '二重の虹の架け橋',
  crystal_resonance: '青晶の共鳴',
  singing_bubbles: '歌う泡の群れ',
  moonlight_bloom: '月光花の一斉開花',
  dream_carousel: '幻の回転木馬の光',
  dream_halo: '夢の光輪'
});

export function escapeStoryHtml(v) {
  return String(v ?? '').replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));
}

export function extractPetUid(candidate) {
  if (Number.isInteger(candidate)) return candidate;
  if (candidate && typeof candidate === 'object' && Number.isInteger(candidate.uid)) {
    return candidate.uid;
  }
  return null;
}

function summarizePet(p, g) {
  if (!p) return null;
  const sp = species[p.id];
  if (!sp) return null;
  const inParty = Boolean(g?.party?.includes(p.uid));
  const evolved = Array.isArray(p.history) && p.history.length > 0;
  return {
    uid: p.uid,
    id: p.id,
    name: p.name || sp.name,
    speciesName: sp.name,
    originalSpeciesId: evolved ? p.history[0] : p.id,
    originalSpeciesName: evolved ? (species[p.history[0]]?.name ?? sp.name) : sp.name,
    attr: sp.attr,
    skill: sp.skill,
    assetId: sp.assetId,
    inParty,
    evolved,
    level: game.level(p)
  };
}

function makeCommonActor(name = '仲間たち', skill = '探索能力') {
  return {
    uid: null,
    id: null,
    name,
    speciesName: 'トイメル',
    attr: null,
    skill,
    assetId: null,
    inParty: false,
    isCommonFallback: true
  };
}

export function findStarterPet(g) {
  if (!g?.pets?.length) return null;
  // YTL-019: In game.mjs, starter toy consumes serial=1 so the authentic first starter pet has uid===2 (or uid===1 in fixtures without starter toy).
  // Any second/later pet always has uid >= 3, so never falsely substitute a later same-species pet as the original first partner.
  const candidates = g.pets
    .filter(p => p.uid === 1 || p.uid === 2)
    .sort((a, b) => a.uid - b.uid);
  for (const p of candidates) {
    if (!g.starter || p.id === g.starter || (Array.isArray(p.history) && p.history[0] === g.starter)) {
      return p;
    }
  }
  return null;
}

export function resolveVerifiedInitialPartner(g, simStory = null, simEnabled = false) {
  const starterId = (typeof g?.starter === 'string' && species[g.starter]) ? g.starter : null;
  const starterSpec = starterId ? species[starterId] : null;

  // 1) Frozen live historical record of ch0_05_first_awakening
  const histStarter = g?.story?.eventHistory?.['ch0_05_first_awakening']?.cast?.starter;
  if (histStarter && !histStarter.isCommonFallback && histStarter.name) {
    const uidOk = histStarter.uid === 1 || histStarter.uid === 2 || histStarter.uid === null;
    const spOk = !starterId || histStarter.id === starterId || histStarter.originalSpeciesId === starterId;
    if (uidOk && spOk) {
      return {
        verified: true,
        uid: histStarter.uid ?? 2,
        id: histStarter.id || starterId,
        name: histStarter.name,
        speciesName: histStarter.speciesName || starterSpec?.name || histStarter.name,
        assetId: histStarter.assetId || starterSpec?.assetId || null,
        day: g?.story?.eventHistory?.['ch0_05_first_awakening']?.recordedAtDay ?? 1,
        isCommonFallback: false
      };
    }
  }

  // 2) Verified persistent sim pet:awakened event for official initial starter
  const simAwaken = findHistoricalAwakeningFromSim(simStory, simEnabled, starterId);
  if (simAwaken) {
    return {
      verified: true,
      uid: simAwaken.uid ?? 1,
      id: simAwaken.id,
      name: simAwaken.name,
      speciesName: simAwaken.speciesName,
      assetId: simAwaken.assetId,
      day: simAwaken.day ?? 1,
      isCommonFallback: false
    };
  }

  // 3) Live uid === 1 still in g.pets matching g.starter (or evolved from g.starter)
  const liveStarter = findStarterPet(g);
  if (liveStarter) {
    const sp = species[liveStarter.id];
    return {
      verified: true,
      uid: liveStarter.uid,
      id: liveStarter.id,
      name: liveStarter.name,
      speciesName: sp?.name || liveStarter.name,
      assetId: sp?.assetId || null,
      day: 1,
      isCommonFallback: false
    };
  }

  // 4) Unverifiable on legacy save: return common fallback with omitted portrait
  return {
    verified: false,
    uid: null,
    id: null,
    name: 'はじめの仲間',
    speciesName: 'トイメル',
    assetId: null,
    day: null,
    isCommonFallback: true
  };
}

/* --------------------------------------------------------------------------
   YTL-011: READ-ONLY VER.3.0.2 FRIENDSHIP & PHENOMENON ADAPTERS
   -------------------------------------------------------------------------- */

export function normalizeRelationshipRecord(rec, g, queryPetUid = null) {
  if (!rec || typeof rec !== 'object' || !Array.isArray(g?.pets)) return null;
  const edge = rec.edge && typeof rec.edge === 'object' ? rec.edge : null;

  let uidA = Number.isInteger(rec.aUid) ? rec.aUid
    : (Number.isInteger(rec.uidA) ? rec.uidA : (Number.isInteger(edge?.a) ? edge.a : null));
  let uidB = Number.isInteger(rec.bUid) ? rec.bUid
    : (Number.isInteger(rec.uidB) ? rec.uidB : (Number.isInteger(edge?.b) ? edge.b : null));

  if ((uidA === null || uidB === null) && Number.isInteger(queryPetUid) && Number.isInteger(rec.otherUid)) {
    uidA = queryPetUid;
    uidB = rec.otherUid;
  }
  if (!Number.isInteger(uidA) || !Number.isInteger(uidB) || uidA === uidB) return null;

  const pA = g.pets.find(p => p.uid === uidA);
  const pB = g.pets.find(p => p.uid === uidB);
  if (!pA || !pB) return null;

  const affinity = typeof edge?.affinity === 'number'
    ? edge.affinity
    : (typeof rec.affinity === 'number' ? rec.affinity : 0);

  const label = (typeof rec.label === 'string' && rec.label.trim())
    ? rec.label.trim()
    : '仲良しの仲間';

  return {
    uidA,
    uidB,
    petA: summarizePet(pA, g),
    petB: summarizePet(pB, g),
    label,
    affinity
  };
}

export function findBestFriendshipPair(g, simStory, simEnabled, {minAffinity = 55} = {}) {
  if (!simEnabled || !simStory?.queryRelationships || !Array.isArray(g?.pets)) return null;
  try {
    const rawEdges = simStory.queryRelationships(null, {minAffinity});
    if (!Array.isArray(rawEdges) || rawEdges.length === 0) return null;
    const normalized = rawEdges
      .map(rec => normalizeRelationshipRecord(rec, g, null))
      .filter(pair => pair && pair.petA && pair.petB && pair.affinity >= minAffinity);
    if (!normalized.length) return null;
    normalized.sort((a, b) => {
      if (b.affinity !== a.affinity) return b.affinity - a.affinity;
      if (a.uidA !== b.uidA) return a.uidA - b.uidA;
      return a.uidB - b.uidB;
    });
    return normalized[0];
  } catch {
    return null;
  }
}

export function findLatestVerifiedPhenomenon(simStory, simEnabled, g = null, options = {}) {
  if (!simEnabled || !simStory?.queryPersistentEvents) return null;
  const {allowLivePetLookup = true, maxSimTime = null} = options || {};
  try {
    const rawEvents = simStory.queryPersistentEvents({
      type: [...PHENOMENON_EVENT_TYPES],
      includeArchived: true
    });
    if (!Array.isArray(rawEvents) || rawEvents.length === 0) return null;

    // Prefer the most recent resolvable event (active or archived/recovered)
    for (let i = rawEvents.length - 1; i >= 0; i--) {
      const ev = rawEvents[i];
      if (!ev?.eventId) continue;
      const resolved = simStory.resolvePersistentEvent
        ? simStory.resolvePersistentEvent(ev.eventId)
        : {found: true, status: ev.isArchived ? 'archived' : 'active', event: ev};
      if (!resolved?.found) continue;
      const src = resolved.event || ev;
      if (typeof maxSimTime === 'number' && typeof src.simTime === 'number' && src.simTime > maxSimTime) {
        continue;
      }
      const phenomenonId = src.phenomenonId || null;
      const phenomenonName = src.outcome?.phenomenonName
        || (phenomenonId ? PHENOMENON_NAME_BY_ID[phenomenonId] : null)
        || null;
      const areaId = Number.isInteger(src.areaId) ? src.areaId : null;

      // Determine grounded participant asset if available (never read live g.pets during historical replay)
      let participantAssetId = null;
      if (Array.isArray(src.participants)) {
        for (const pt of src.participants) {
          const spId = pt?.speciesId || (allowLivePetLookup && Number.isInteger(pt?.uid) ? g?.pets?.find(x => x.uid === pt.uid)?.id : null);
          if (spId && species[spId]?.assetId) {
            participantAssetId = species[spId].assetId;
            break;
          }
        }
      }

      const rawSummary = typeof src.summary === 'string' && src.summary.trim() ? src.summary.trim() : '';
      let captionBody = rawSummary;
      if (!captionBody || captionBody.startsWith('旧セーブの記憶記録から復元された出来事')) {
        if (phenomenonName) {
          const placeLabel = Number.isInteger(areaId) && areas[areaId] ? areas[areaId].name : '星屑工房';
          captionBody = `${placeLabel}で特別な魔法現象「${phenomenonName}」が観測された。`;
        } else {
          captionBody = '仲間たちの行動と夢の環境が共鳴し、特別な魔法現象が観測された。';
        }
      } else if (!/[。！？!?]$/.test(captionBody)) {
        captionBody += '。';
      }

      return {
        eventId: src.eventId,
        type: src.type,
        status: resolved.status || (resolved.isArchived ? 'archived' : 'active'),
        areaId,
        phenomenonId,
        phenomenonName,
        summary: captionBody,
        participantAssetId
      };
    }
    return null;
  } catch {
    return null;
  }
}

/* --------------------------------------------------------------------------
   LIVE CAST RESOLVER (YTL-010 & YTL-011)
   -------------------------------------------------------------------------- */

function resolveExplicitActorPet(g, triggerPayload, resolvedAreaId, requireExplicitActor) {
  const candidates = [
    triggerPayload?.repairUserUid,
    triggerPayload?.choice?.pet,
    triggerPayload?.choice?.pets?.[0],
    triggerPayload?.choicePetUid
  ];

  const isRepairContext = Boolean(
    requireExplicitActor
    || triggerPayload?.result?.goal
    || triggerPayload?.result?.newGoal
  );

  if (isRepairContext) {
    if (g?.trip && (resolvedAreaId === null || g.trip.index === resolvedAreaId)) {
      candidates.push(g.trip.repairUser);
    }
    if (Number.isInteger(resolvedAreaId)) {
      const areaRec = g?.story?.areaHistory?.[String(resolvedAreaId)];
      if (areaRec?.repairUser) candidates.push(areaRec.repairUser);
    }
  }

  for (const cand of candidates) {
    const uid = extractPetUid(cand);
    if (uid !== null) {
      const pet = g?.pets?.find(p => p.uid === uid);
      if (pet) return summarizePet(pet, g);
    }
    // If areaHistory stored a pet snapshot whose uid no longer exists in g.pets, use snapshot fields cleanly
    if (cand && typeof cand === 'object' && typeof cand.name === 'string' && cand.name && !Number.isInteger(cand.uid)) {
      const sp = cand.id ? species[cand.id] : null;
      return {
        uid: null,
        id: cand.id ?? null,
        name: cand.name,
        speciesName: cand.speciesName || sp?.name || 'トイメル',
        attr: sp?.attr ?? null,
        skill: cand.skill || sp?.skill || '探索能力',
        assetId: cand.assetId || sp?.assetId || null,
        inParty: false
      };
    }
  }
  return null;
}

export function resolveStoryCast(g, options = {}) {
  const {
    simStory = null,
    simEnabled = false,
    areaId = null,
    preferredSkills = [],
    triggerPayload = null,
    requireExplicitActor = false
  } = options;

  const starterPet = findStarterPet(g);
  const starterInfo = summarizePet(starterPet, g);

  const partyPets = (g?.party ?? [])
    .map(uid => g?.pets?.find(p => p.uid === uid))
    .filter(Boolean)
    .map(p => summarizePet(p, g))
    .filter(Boolean);

  const leaderInfo = partyPets[0] ?? starterInfo ?? null;
  const resolvedAreaId = Number.isInteger(areaId) ? areaId : (g?.trip?.index ?? null);

  // Resolve helper for a research/repair skill (YTL-010):
  // 1) Explicit actor from explore choice (Pet object or UID) / trip.repairUser / areaHistory.repairUser
  // 2) If requireExplicitActor (provisional/confirmed repair) and no actor can be identified:
  //    use common expression ('仲間たち', assetId: null) — NEVER substitute starter/leader!
  // 3) Otherwise (general exploration): match party member -> owned pet -> leader fallback
  let helperInfo = resolveExplicitActorPet(g, triggerPayload, resolvedAreaId, requireExplicitActor);
  if (!helperInfo && requireExplicitActor) {
    helperInfo = makeCommonActor('仲間たち', preferredSkills[0] || '探索能力');
  }
  if (!helperInfo && Array.isArray(preferredSkills) && preferredSkills.length > 0) {
    helperInfo = partyPets.find(p => preferredSkills.includes(p.skill)) ?? null;
    if (!helperInfo && g?.pets?.length) {
      const owned = g.pets.find(p => preferredSkills.includes(species[p.id]?.skill));
      if (owned) helperInfo = summarizePet(owned, g);
    }
  }
  if (!helperInfo) {
    helperInfo = leaderInfo ?? makeCommonActor('仲間たち', '探索能力');
  }

  // Secondary companion (distinct from helper/leader if present in party)
  const companionInfo = partyPets.find(p => p.uid !== (helperInfo?.uid ?? -1))
    ?? partyPets.find(p => p.uid !== (leaderInfo?.uid ?? -1))
    ?? null;

  // Friendship pair (strictly read-only from Ver.3.0.2 simStory, never fabricated — YTL-011)
  const friendPair = findBestFriendshipPair(g, simStory, simEnabled, {minAffinity: 55});

  // Wild species context
  const areaObj = Number.isInteger(resolvedAreaId) ? areas[resolvedAreaId] : null;
  let wildSpeciesId = triggerPayload?.result?.observed ?? null;
  if (!wildSpeciesId && areaObj?.nodes?.wild?.observationSpecies?.length) {
    const observedInRegion = g?.regions?.[resolvedAreaId]?.wild ?? [];
    wildSpeciesId = observedInRegion[0] ?? areaObj.nodes.wild.observationSpecies[0];
  }
  const wildObj = wildSpeciesId && species[wildSpeciesId]
    ? {id: wildSpeciesId, name: species[wildSpeciesId].name, assetId: species[wildSpeciesId].assetId, skill: species[wildSpeciesId].skill}
    : null;

  // Active regional phenomenon (strictly real if sim enabled)
  let activePhenomenon = null;
  if (simEnabled && simStory?.getActivePhenomena && Number.isInteger(resolvedAreaId)) {
    try {
      const list = simStory.getActivePhenomena();
      const found = Array.isArray(list) ? list.find(p => p.areaId === resolvedAreaId) : null;
      if (found) activePhenomenon = {id: found.defId || found.id, name: found.name};
    } catch {
      activePhenomenon = null;
    }
  }

  // Ver.3.2 Focus pet (individual / species / bond / daily stories)
  const focusUid = Number.isInteger(triggerPayload?.focusPetUid) ? triggerPayload.focusPetUid : null;
  let focusPetObj = focusUid !== null ? (g?.pets?.find(p => p.uid === focusUid) ?? null) : null;
  if (!focusPetObj && typeof triggerPayload?.focusSpeciesId === 'string') {
    focusPetObj = g?.pets?.find(p => p.id === triggerPayload.focusSpeciesId) ?? null;
  }
  let focusInfo = focusPetObj ? summarizePet(focusPetObj, g) : null;
  if (focusInfo && focusPetObj) {
    focusInfo = {
      ...focusInfo,
      bond: focusPetObj.bond ?? 0,
      isFused: focusPetObj.id === 'fusea' || focusPetObj.id === 'fuseb',
      moodLabel: triggerPayload?.focusMoodLabel ?? 'おだやか',
      dominantTrait: triggerPayload?.focusDominantTrait ?? '',
      favoriteObjName: triggerPayload?.focusFavoriteObjName ?? '星屑工房の窓辺'
    };
  }

  // Ver.3.2 Focus friendship pair (strictly from real sim pair passed via triggerPayload or friendPair)
  let pairInfo = null;
  if (triggerPayload?.focusPair && Number.isInteger(triggerPayload.focusPair.uidA) && Number.isInteger(triggerPayload.focusPair.uidB)) {
    const pA = g?.pets?.find(p => p.uid === triggerPayload.focusPair.uidA);
    const pB = g?.pets?.find(p => p.uid === triggerPayload.focusPair.uidB);
    if (pA && pB) {
      pairInfo = {
        uidA: pA.uid,
        uidB: pB.uid,
        petA: summarizePet(pA, g),
        petB: summarizePet(pB, g),
        label: triggerPayload.focusPair.label || '仲良しの仲間',
        affinity: typeof triggerPayload.focusPair.affinity === 'number' ? triggerPayload.focusPair.affinity : 0,
        sharedPlay: triggerPayload.focusPair.sharedPlay ?? 0,
        sharedTrips: triggerPayload.focusPair.sharedTrips ?? 0
      };
    }
  } else if (friendPair) {
    pairInfo = friendPair;
  }

  // Ver.3.2 Emergent grounded narrative context (deterministic narrator payload, never fabricated)
  const emergentInfo = triggerPayload?.emergentContext && typeof triggerPayload.emergentContext === 'object'
    ? {...triggerPayload.emergentContext}
    : null;

  const starterId = g?.starter ?? starterInfo?.originalSpeciesId ?? 'por';
  const starterSpec = species[starterId] ?? species.por;
  const starterToy = toys[starterSpec.toy];

  return {
    starterId,
    starter: starterInfo ?? {
      uid: null,
      id: starterSpec.id,
      name: starterSpec.name,
      speciesName: starterSpec.name,
      originalSpeciesId: starterSpec.id,
      originalSpeciesName: starterSpec.name,
      attr: starterSpec.attr,
      skill: starterSpec.skill,
      assetId: starterSpec.assetId,
      inParty: false,
      evolved: false,
      level: 1
    },
    starterToy: starterToy ? {id: starterToy.id, name: starterToy.name, assetId: starterToy.assetId} : {id: 'rabbit', name: 'ぬいぐるみ', assetId: 'toy-rabbit'},
    leader: leaderInfo ?? makeCommonActor('仲間', starterSpec.skill),
    helper: helperInfo,
    companion: companionInfo,
    focus: focusInfo ?? leaderInfo ?? makeCommonActor('仲間', starterSpec.skill),
    pair: pairInfo,
    emergent: emergentInfo,
    party: partyPets,
    partyNames: partyPets.length ? partyPets.map(p => p.name).join('と') : '仲間たち',
    friendPair: pairInfo ?? friendPair,
    wild: wildObj,
    activePhenomenon,
    area: areaObj ? {id: areaObj.id, name: areaObj.name, goal: areaObj.goal, aff: areaObj.aff} : null,
    day: g ? game.day(g) : 1,
    phaseName: g ? phases[g.trip ? g.trip.phase : game.phase(g)] : '昼',
    petCount: g?.pets?.length ?? 0,
    doneCount: g?.done?.length ?? 0
  };
}

export function buildCompactAlbumCast(cast) {
  if (!cast || typeof cast !== 'object') return null;
  const slimActor = (a) => {
    if (!a || typeof a !== 'object') return null;
    return {
      uid: Number.isInteger(a.uid) ? a.uid : null,
      id: a.id ?? null,
      name: a.name ?? '',
      speciesName: a.speciesName ?? '',
      originalSpeciesId: a.originalSpeciesId ?? a.id ?? null,
      originalSpeciesName: a.originalSpeciesName ?? a.speciesName ?? '',
      attr: a.attr ?? null,
      skill: a.skill ?? null,
      assetId: a.assetId ?? null,
      evolved: Boolean(a.evolved),
      isCommonFallback: Boolean(a.isCommonFallback),
      moodLabel: a.moodLabel ?? undefined,
      favoriteObjName: a.favoriteObjName ?? undefined
    };
  };
  return {
    starterId: cast.starterId ?? 'por',
    starter: slimActor(cast.starter),
    starterToy: cast.starterToy ? {id: cast.starterToy.id, name: cast.starterToy.name, assetId: cast.starterToy.assetId} : null,
    leader: slimActor(cast.leader),
    helper: slimActor(cast.helper),
    companion: slimActor(cast.companion),
    focus: slimActor(cast.focus),
    pair: cast.pair ? {
      uidA: cast.pair.uidA ?? null,
      uidB: cast.pair.uidB ?? null,
      petA: slimActor(cast.pair.petA),
      petB: slimActor(cast.pair.petB),
      label: cast.pair.label ?? '',
      affinity: typeof cast.pair.affinity === 'number' ? Math.round(cast.pair.affinity) : 0
    } : null,
    friendPair: cast.friendPair ? {
      uidA: cast.friendPair.uidA ?? null,
      uidB: cast.friendPair.uidB ?? null,
      petA: slimActor(cast.friendPair.petA),
      petB: slimActor(cast.friendPair.petB),
      label: cast.friendPair.label ?? '',
      affinity: typeof cast.friendPair.affinity === 'number' ? Math.round(cast.friendPair.affinity) : 0
    } : null,
    emergent: cast.emergent ? {...cast.emergent} : null,
    wild: cast.wild ? {id: cast.wild.id, name: cast.wild.name, assetId: cast.wild.assetId, skill: cast.wild.skill} : null,
    activePhenomenon: cast.activePhenomenon ? {id: cast.activePhenomenon.id, name: cast.activePhenomenon.name} : null,
    area: cast.area ? {id: cast.area.id, name: cast.area.name, goal: cast.area.goal, aff: cast.area.aff} : null,
    partyNames: cast.partyNames ?? '仲間たち',
    day: cast.day ?? null,
    phaseName: cast.phaseName ?? '昼'
  };
}

/* --------------------------------------------------------------------------
   HISTORICAL REPLAY CAST BUILDER (YTL-014)
   - Priority 1: Saved `g.story.eventHistory[eventId].cast` (immune to later
     party swaps, renames, evolutions, and save/reload).
   - Priority 2: Saved `g.story.areaHistory[areaId]` (historical repairUser / party).
   - Priority 3: Verifiable Ver.3.0.2 `region:restored` persistent event
     `participants` (using recorded participant snapshot fields, NEVER live `g.party`).
   - Priority 4: Common historical fallback (`仲間たち`, `assetId: null`) — NEVER
     substitutes current `g.party`!
   -------------------------------------------------------------------------- */

function findHistoricalAreaRestoredEvent(simStory, simEnabled, areaId) {
  if (!simEnabled || !simStory?.queryPersistentEvents || !Number.isInteger(areaId)) return null;
  try {
    const evs = simStory.queryPersistentEvents({
      type: 'region:restored',
      areaId,
      includeArchived: true
    });
    return Array.isArray(evs) && evs.length ? evs[0] : null;
  } catch {
    return null;
  }
}

function getHistoricalParticipantsFromSim(simStory, simEnabled, areaId) {
  const ev = findHistoricalAreaRestoredEvent(simStory, simEnabled, areaId);
  if (!ev || !Array.isArray(ev.participants) || !ev.participants.length) return [];
  const out = [];
  for (const pt of ev.participants) {
    if (!pt || typeof pt !== 'object') continue;
    const sp = pt.speciesId ? species[pt.speciesId] : null;
    const name = typeof pt.name === 'string' && pt.name.trim() ? pt.name.trim() : (sp?.name ?? null);
    if (!name) continue;
    out.push({
      uid: Number.isInteger(pt.uid) ? pt.uid : null,
      id: pt.speciesId || null,
      name,
      speciesName: sp?.name || name,
      attr: sp?.attr || null,
      skill: sp?.skill || null,
      assetId: sp?.assetId || null,
      inParty: false
    });
  }
  return out;
}

function findHistoricalAwakeningFromSim(simStory, simEnabled, starterId = null) {
  // YTL-019: Must verify against official initial starter species — NEVER pick an unrelated later pet!
  if (!simEnabled || !simStory?.queryPersistentEvents || !starterId || !species[starterId]) return null;
  try {
    const evs = simStory.queryPersistentEvents({
      type: 'pet:awakened',
      includeArchived: true
    });
    if (!Array.isArray(evs) || !evs.length) return null;

    // Sort chronologically (earliest first) so a later unrelated awakening cannot masquerade as first awakening
    const sorted = [...evs].sort((a, b) => {
      const ta = typeof a?.simTime === 'number' ? a.simTime : Number.POSITIVE_INFINITY;
      const tb = typeof b?.simTime === 'number' ? b.simTime : Number.POSITIVE_INFINITY;
      if (ta !== tb) return ta - tb;
      const da = typeof a?.day === 'number' ? a.day : Number.POSITIVE_INFINITY;
      const db = typeof b?.day === 'number' ? b.day : Number.POSITIVE_INFINITY;
      return da - db;
    });

    const earliest = sorted[0];
    if (!earliest) return null;
    const pt = Array.isArray(earliest.participants) ? earliest.participants[0] : null;
    const spId = pt?.speciesId || earliest.outcome?.speciesId || null;

    // Earliest awakening species MUST match official initial starter species
    if (spId !== starterId || !species[spId]) return null;

    // Guard against missing initial record where a later same-species pet (uid >= 3) was awakened
    const isInitialUid = pt?.uid === 1 || pt?.uid === 2;
    const isMarkedStarter = earliest.outcome?.isStarter === true || isInitialUid;
    if (Number.isInteger(pt?.uid) && !isInitialUid && earliest.outcome?.isStarter !== true) {
      return null;
    }
    if ((typeof earliest.day !== 'number' || earliest.day > 1) && !isMarkedStarter) {
      return null;
    }

    const sp = species[spId];
    const recordedName = (typeof pt?.name === 'string' && pt.name.trim()) ? pt.name.trim() : sp.name;
    return {
      eventId: earliest.eventId || null,
      uid: Number.isInteger(pt?.uid) ? pt.uid : null,
      id: sp.id,
      name: recordedName,
      speciesName: sp.name,
      originalSpeciesId: sp.id,
      originalSpeciesName: sp.name,
      attr: sp.attr,
      skill: sp.skill,
      assetId: sp.assetId,
      day: typeof earliest.day === 'number' ? earliest.day : 1,
      inParty: false,
      evolved: false,
      level: 1
    };
  } catch {
    return null;
  }
}

function findHistoricalEvolutionOrFusionFromSim(simStory, simEnabled, maxSimTime) {
  if (!simEnabled || !simStory?.queryPersistentEvents || typeof maxSimTime !== 'number') return null;
  try {
    const fused = simStory.queryPersistentEvents({type: 'pet:fused', includeArchived: true}) || [];
    const validFused = fused.find(e => typeof e.simTime === 'number' && e.simTime <= maxSimTime && e.participants?.[0]?.speciesId && species[e.participants[0].speciesId]);
    if (validFused) {
      const pt = validFused.participants[0];
      const sp = species[pt.speciesId];
      return {
        kind: 'fusion',
        eventId: validFused.eventId || null,
        name: (typeof pt.name === 'string' && pt.name.trim()) ? pt.name.trim() : sp.name,
        speciesName: sp.name,
        assetId: sp.assetId
      };
    }
    const evolved = simStory.queryPersistentEvents({type: 'pet:evolved', includeArchived: true}) || [];
    const validEvo = evolved.find(e => typeof e.simTime === 'number' && e.simTime <= maxSimTime && e.participants?.[0]?.speciesId && species[e.participants[0].speciesId]);
    if (validEvo) {
      const pt = validEvo.participants[0];
      const sp = species[pt.speciesId];
      return {
        kind: 'evolution',
        eventId: validEvo.eventId || null,
        name: (typeof pt.name === 'string' && pt.name.trim()) ? pt.name.trim() : sp.name,
        speciesName: sp.name,
        assetId: sp.assetId
      };
    }
    return null;
  } catch {
    return null;
  }
}

export function buildHistoricalReplayCast(g, ev, {simStory = null, simEnabled = false} = {}) {
  // 1) Exact saved historical snapshot from live completion (Ver.3.1.1+ records — unchanged)
  const savedHist = g?.story?.eventHistory?.[ev?.id]?.cast;
  if (savedHist && typeof savedHist === 'object') {
    try {
      return JSON.parse(JSON.stringify(savedHist));
    } catch {}
  }

  // 2) Legacy save without eventHistory: NEVER read current live `g.pets`, `g.party`, or live `g.sim.social`!
  //    Only use verifiable historical records (`areaHistory`, immutable `g.starter` at Ch.0 awakening,
  //    or recorded Ver.3.0.2 persistent event participant snapshots); otherwise use common expression
  //    and omit pet portraits (`assetId: null`).
  const starterId = (typeof g?.starter === 'string' && species[g.starter]) ? g.starter : null;
  const starterSpec = starterId ? species[starterId] : null;
  const starterToy = starterSpec ? toys[starterSpec.toy] : null;

  const isPrologueOrStarterFocused = ev?.chapterId === 'ch0';
  let historicalStarter = null;

  if (isPrologueOrStarterFocused) {
    // YTL-019: Only use verified historical `pet:awakened` record matching official `g.starter`.
    // When missing or unmatched, fall back to common expression ('はじめの仲間') with omitted portrait (`assetId: null`).
    historicalStarter = findHistoricalAwakeningFromSim(simStory, simEnabled, starterId);
  }

  if (!historicalStarter) {
    historicalStarter = {
      uid: null,
      id: null,
      name: 'はじめの仲間',
      speciesName: 'トイメル',
      originalSpeciesId: starterSpec?.id ?? null,
      originalSpeciesName: starterSpec?.name ?? 'トイメル',
      attr: starterSpec?.attr ?? null,
      skill: starterSpec?.skill ?? '探索能力',
      assetId: null,
      inParty: false,
      evolved: false,
      level: 1,
      isCommonFallback: true
    };
  }

  const resolvedAreaId = Number.isInteger(ev?.areaId) ? ev.areaId : null;
  const areaObj = Number.isInteger(resolvedAreaId) ? areas[resolvedAreaId] : null;

  const areaHist = Number.isInteger(resolvedAreaId) ? g?.story?.areaHistory?.[String(resolvedAreaId)] : null;
  const simAreaEv = Number.isInteger(resolvedAreaId) ? findHistoricalAreaRestoredEvent(simStory, simEnabled, resolvedAreaId) : null;
  let historicalParty = Array.isArray(areaHist?.party) && areaHist.party.length
    ? areaHist.party.map(p => ({...p, inParty: false}))
    : [];

  if (!historicalParty.length && Number.isInteger(resolvedAreaId)) {
    historicalParty = getHistoricalParticipantsFromSim(simStory, simEnabled, resolvedAreaId);
  }

  const historicalRepairActor = areaHist?.repairUser
    ? {...areaHist.repairUser, inParty: false}
    : null;

  const leaderInfo = historicalParty[0]
    ?? (isPrologueOrStarterFocused ? historicalStarter : makeCommonActor('仲間たち', '探索能力'));

  const isRepairEvent = Boolean(ev?.conditions?.justRepairedProvisional);
  const helperInfo = historicalRepairActor
    ?? (isRepairEvent
      ? makeCommonActor('仲間たち', ev?.preferredSkills?.[0] || '探索能力')
      : (historicalParty[0] ?? makeCommonActor('仲間たち', ev?.preferredSkills?.[0] || '探索能力')));

  const companionInfo = historicalParty.find(p => p.uid !== (helperInfo?.uid ?? -1))
    ?? historicalParty[1]
    ?? null;

  // Wild species context (canonical area species — never depends on live pet renames/evolutions)
  let wildSpeciesId = null;
  if (areaObj?.nodes?.wild?.observationSpecies?.length) {
    const observedInRegion = g?.regions?.[resolvedAreaId]?.wild ?? [];
    wildSpeciesId = observedInRegion[0] ?? areaObj.nodes.wild.observationSpecies[0];
  }
  const wildObj = wildSpeciesId && species[wildSpeciesId]
    ? {id: wildSpeciesId, name: species[wildSpeciesId].name, assetId: species[wildSpeciesId].assetId, skill: species[wildSpeciesId].skill}
    : null;

  return {
    starterId: starterId ?? 'por',
    starter: historicalStarter,
    starterToy: starterToy ? {id: starterToy.id, name: starterToy.name, assetId: starterToy.assetId} : {id: 'rabbit', name: 'ぬいぐるみ', assetId: 'toy-rabbit'},
    leader: leaderInfo,
    helper: helperInfo,
    companion: companionInfo,
    party: historicalParty,
    partyNames: historicalParty.length ? historicalParty.map(p => p.name).join('と') : '仲間たち',
    friendPair: null,
    wild: wildObj,
    activePhenomenon: null,
    area: areaObj ? {id: areaObj.id, name: areaObj.name, goal: areaObj.goal, aff: areaObj.aff} : null,
    day: areaHist?.restoredAtDay ?? (Number.isInteger(simAreaEv?.day) ? simAreaEv.day : null),
    phaseName: '昼',
    petCount: null,
    doneCount: null,
    isHistoricalFallback: !historicalParty.length && !historicalRepairActor
  };
}

export function interpolateText(template, cast) {
  if (typeof template !== 'string') return '';
  return template.replace(/\{\{([a-zA-Z0-9_.]+)\}\}/g, (_, path) => {
    const parts = path.split('.');
    let cur = cast;
    for (const part of parts) {
      if (cur && typeof cur === 'object' && Object.hasOwn(cur, part)) {
        cur = cur[part];
      } else {
        cur = undefined;
        break;
      }
    }
    if (cur === undefined || cur === null || cur === '') {
      if (path.includes('name')) return '仲間';
      if (path.includes('skill')) return '能力';
      if (path.includes('area')) return '夢の世界';
      return '';
    }
    return String(cur);
  });
}

/* ==========================================================================
   ENDING MEMORY MONTAGE BUILDER (Ver.3.1.2 — YTL-011 & YTL-014)
   - Strictly grounded in actual formal progress & verified Ver.3.0.2 events.
   - Always succeeds cleanly even with simEnabled=false or legacy saves.
   - When `isHistoricalReplay: true` (e.g. legacy cleared save without saved
     endingSnapshot), NEVER reads live `g.pets`, live `g.party`, or live
     `g.sim.social` — uses only verifiable historical records or common
     expressions with omitted pet portraits (`petAsset: null`).
   ========================================================================== */

export function buildEndingMemoryMontage(g, simStory = null, simEnabled = false, options = {}) {
  const {isHistoricalReplay = false} = options || {};
  const cards = [];

  if (isHistoricalReplay) {
    // ----------------------------------------------------------------------
    // STRICT HISTORICAL REPLAY MODE FOR LEGACY SAVES (NO LIVE g.pets READS!)
    // ----------------------------------------------------------------------
    const starterId = (typeof g?.starter === 'string' && species[g.starter]) ? g.starter : null;
    const starterSpec = starterId ? species[starterId] : null;
    const area5Ev = findHistoricalAreaRestoredEvent(simStory, simEnabled, 5);
    const maxSimTime = typeof area5Ev?.simTime === 'number' ? area5Ev.simTime : null;

    // 1) First Awakening (YTL-019: verified initial `pet:awakened` matching official starter -> common fallback with omitted portrait)
    const awakenHist = findHistoricalAwakeningFromSim(simStory, simEnabled, starterId);
    if (awakenHist) {
      cards.push({
        id: 'mem_first_awakening',
        kind: 'awakening',
        title: 'はじめての目覚め',
        caption: `星屑工房の研究台で最初に目を覚ました${awakenHist.name}（${awakenHist.speciesName}）。あの小さな瞬きが、すべての旅のはじまりだった。`,
        bgAsset: 'scene-lab',
        petAsset: awakenHist.assetId,
        sourceEventId: awakenHist.eventId,
        groundedIn: 'persistent_event'
      });
    } else {
      cards.push({
        id: 'mem_first_awakening',
        kind: 'awakening',
        title: 'はじめての目覚め',
        caption: '星屑工房の研究台で、眠っていた最初の玩具がそっと目を覚ました。あの小さな瞬きが、すべての旅のはじまりだった。',
        bgAsset: 'scene-lab',
        petAsset: null,
        sourceEventId: null,
        groundedIn: 'historical_fallback'
      });
    }

    // 2) First Forest Restoration / Regional Journey
    const restoredCount = g?.done?.length ?? 0;
    const forestEv = findHistoricalAreaRestoredEvent(simStory, simEnabled, 0);
    const forestEventId = forestEv?.eventId ?? null;
    const forestHistAsset = g?.story?.areaHistory?.['0']?.party?.[0]?.assetId
      ?? getHistoricalParticipantsFromSim(simStory, simEnabled, 0)[0]?.assetId
      ?? null;

    cards.push({
      id: 'mem_forest_and_regions',
      kind: 'restoration',
      title: '夢の道をつないだ旅路',
      caption: restoredCount >= 6
        ? 'こんぺいとうの森から月うさぎの花園、そして忘れられた夢の遊園地まで。六つの地域の研究と修復が、いま一つの循環になった。'
        : `仲間たちと各地を調査し、${restoredCount}つの地域の夢の流れを丁寧に整えてきた。`,
      bgAsset: 'area-0',
      petAsset: forestHistAsset,
      sourceEventId: forestEventId,
      groundedIn: forestEventId ? 'persistent_event' : 'historical_fallback'
    });

    // 3) Optional: Pre-clear Evolution / Dream Fusion ONLY from verifiable persistent event before clearing
    const histEvo = findHistoricalEvolutionOrFusionFromSim(simStory, simEnabled, maxSimTime);
    if (histEvo?.kind === 'fusion') {
      cards.push({
        id: 'mem_fusion',
        kind: 'fusion',
        title: '重なり合った二つの夢',
        caption: `異なる夢が響き合い、新しい仲間・${histEvo.name}（${histEvo.speciesName}）が工房に誕生した。多様さが新しい可能性を生むことを、その姿が教えてくれた。`,
        bgAsset: 'scene-awaken',
        petAsset: histEvo.assetId,
        sourceEventId: histEvo.eventId,
        groundedIn: 'persistent_event'
      });
    } else if (histEvo?.kind === 'evolution') {
      cards.push({
        id: 'mem_evolution',
        kind: 'evolution',
        title: '変わっていくことの喜び',
        caption: `${histEvo.name}は一緒の旅と研究を重ねて${histEvo.speciesName}へと成長した。変化は喪失ではなく、未来への歩みだった。`,
        bgAsset: 'scene-awaken',
        petAsset: histEvo.assetId,
        sourceEventId: histEvo.eventId,
        groundedIn: 'persistent_event'
      });
    }

    // 4) Optional: Verified Magical Phenomenon (no live g.pets lookup, no post-clear leak)
    if (simEnabled && simStory) {
      const phen = findLatestVerifiedPhenomenon(simStory, simEnabled, null, {
        allowLivePetLookup: false,
        maxSimTime
      });
      if (phen) {
        cards.push({
          id: 'mem_phenomenon',
          kind: 'phenomenon',
          title: '世界が応えた魔法現象',
          caption: `${phen.summary} それは、生きている世界からの静かな返事のようだった。`,
          bgAsset: Number.isInteger(phen.areaId) ? 'area-' + phen.areaId : 'scene-lab',
          petAsset: phen.participantAssetId ?? null,
          sourceEventId: phen.eventId,
          groundedIn: phen.status === 'active' ? 'persistent_event' : 'archived_persistent_event'
        });
      }
    }

    // 5) Final Expedition Companions (areaHistory -> Ver.3.0.2 region:restored -> common fallback, NEVER live g.party)
    const savedArea5Party = g?.story?.areaHistory?.['5']?.party;
    let finalParty = [];
    let partySource = 'historical_fallback';
    if (Array.isArray(savedArea5Party) && savedArea5Party.length > 0) {
      finalParty = savedArea5Party;
      partySource = 'area_history';
    } else {
      const simArea5 = getHistoricalParticipantsFromSim(simStory, simEnabled, 5);
      if (simArea5.length > 0) {
        finalParty = simArea5;
        partySource = 'persistent_event';
      }
    }

    if (finalParty.length > 0) {
      const partyNames = finalParty.map(p => p.name).join('、');
      cards.push({
        id: 'mem_final_party',
        kind: 'party',
        title: '最後の扉をひらいた仲間',
        caption: `${partyNames}と一緒に夢の大ぜんまいへ手を伸ばした日。星屑工房から始まった長い旅の記録は、これからも続いていく。`,
        bgAsset: 'area-5',
        petAsset: finalParty[0]?.assetId ?? null,
        secondPetAsset: finalParty[1]?.assetId ?? null,
        thirdPetAsset: finalParty[2]?.assetId ?? null,
        sourceEventId: area5Ev?.eventId ?? null,
        groundedIn: partySource
      });
    } else {
      cards.push({
        id: 'mem_final_party',
        kind: 'party',
        title: '最後の扉をひらいた仲間',
        caption: '仲間たちと一緒に夢の大ぜんまいへ手を伸ばした日。星屑工房から始まった長い旅の記録は、これからも続いていく。',
        bgAsset: 'area-5',
        petAsset: null,
        secondPetAsset: null,
        thirdPetAsset: null,
        sourceEventId: null,
        groundedIn: 'historical_fallback'
      });
    }

    return {
      builtAtDay: null,
      petCount: null,
      speciesCount: null,
      doneCount: restoredCount,
      simModeUsed: Boolean(simEnabled),
      cards: cards.slice(0, 6)
    };
  }

  // ------------------------------------------------------------------------
  // LIVE MODE (Ver.3.1.1+ live ending montage — unchanged)
  // ------------------------------------------------------------------------
  const starterPet = findStarterPet(g);
  const starterSum = summarizePet(starterPet, g);

  // 1) First Awakening (guaranteed factual anchor)
  let awakenEventId = null;
  if (simEnabled && simStory?.queryPersistentEvents && starterSum?.uid) {
    try {
      const evs = simStory.queryPersistentEvents({type: 'pet:awakened', participantUid: starterSum.uid, includeArchived: true});
      if (evs?.length) awakenEventId = evs[0].eventId;
    } catch {}
  }
  cards.push({
    id: 'mem_first_awakening',
    kind: 'awakening',
    title: 'はじめての目覚め',
    caption: starterSum
      ? (starterSum.evolved
        ? `星屑工房で最初に目を覚ました${starterSum.name}（${starterSum.originalSpeciesName}から${starterSum.speciesName}へ成長）。小さな光が、すべての研究のはじまりだった。`
        : `星屑工房の研究台で最初に目を覚ました${starterSum.name}（${starterSum.speciesName}）。あの小さな瞬きが、すべての旅のはじまりだった。`)
      : '星屑工房の研究台で、眠っていた最初の玩具がそっと目を覚ました。',
    bgAsset: 'scene-lab',
    petAsset: starterSum?.assetId ?? null,
    sourceEventId: awakenEventId,
    groundedIn: awakenEventId ? 'persistent_event' : 'formal_state'
  });

  // 2) First Forest Restoration / Regional Journey (guaranteed factual anchor)
  const restoredCount = g?.done?.length ?? 0;
  let forestEventId = null;
  if (simEnabled && simStory?.queryPersistentEvents) {
    try {
      const evs = simStory.queryPersistentEvents({type: 'region:restored', areaId: 0, includeArchived: true});
      if (evs?.length) forestEventId = evs[0].eventId;
    } catch {}
  }
  const regionCardPetAsset = (g?.party?.[0] ? species[g.pets.find(p => p.uid === g.party[0])?.id]?.assetId : null) ?? starterSum?.assetId ?? 'species-por';

  cards.push({
    id: 'mem_forest_and_regions',
    kind: 'restoration',
    title: '夢の道をつないだ旅路',
    caption: restoredCount >= 6
      ? 'こんぺいとうの森から月うさぎの花園、そして忘れられた夢の遊園地まで。六つの地域の研究と修復が、いま一つの循環になった。'
      : `仲間たちと各地を調査し、${restoredCount}つの地域の夢の流れを丁寧に整えてきた。`,
    bgAsset: 'area-0',
    petAsset: regionCardPetAsset,
    sourceEventId: forestEventId,
    groundedIn: forestEventId ? 'persistent_event' : 'formal_state'
  });

  // 3) Optional: Real Evolution or Dream Fusion (grounded in formal catalog/history)
  const fusedPet = g?.pets?.find(p => p.id === 'fusea' || p.id === 'fuseb');
  const evolvedPet = g?.pets?.find(p => Array.isArray(p.history) && p.history.length > 0);
  if (fusedPet) {
    const sp = species[fusedPet.id];
    cards.push({
      id: 'mem_fusion',
      kind: 'fusion',
      title: '重なり合った二つの夢',
      caption: `異なる夢が響き合い、新しい仲間・${fusedPet.name}（${sp.name}）が工房に誕生した。多様さが新しい可能性を生むことを、その姿が教えてくれた。`,
      bgAsset: 'scene-awaken',
      petAsset: sp.assetId,
      sourceEventId: null,
      groundedIn: 'formal_state'
    });
  } else if (evolvedPet) {
    const sp = species[evolvedPet.id];
    const fromSp = species[evolvedPet.history[0]];
    cards.push({
      id: 'mem_evolution',
      kind: 'evolution',
      title: '変わっていくことの喜び',
      caption: `${fromSp?.name ?? 'かつての姿'}だった${evolvedPet.name}は、一緒の旅と研究を重ねて${sp.name}へと成長した。変化は喪失ではなく、未来への歩みだった。`,
      bgAsset: 'scene-awaken',
      petAsset: sp.assetId,
      sourceEventId: null,
      groundedIn: 'formal_state'
    });
  }

  // 4) Optional: Real Friendship & Verified Magical Phenomenon from Ver.3.0.2 simStory (YTL-011)
  if (simEnabled && simStory) {
    const bestPair = findBestFriendshipPair(g, simStory, simEnabled, {minAffinity: 55});
    if (bestPair && bestPair.petA && bestPair.petB) {
      cards.push({
        id: 'mem_friendship',
        kind: 'friendship',
        title: '工房で育まれたきずな',
        caption: `${bestPair.petA.name}と${bestPair.petB.name}は、日々の暮らしや探索を通じて「${bestPair.label}」になった。誰かに教えられなくても、生命は自分たちで関係を作っていける。`,
        bgAsset: 'area-3',
        petAsset: bestPair.petA.assetId ?? 'species-mel',
        secondPetAsset: bestPair.petB.assetId ?? null,
        sourceEventId: null,
        groundedIn: 'sim_relationship'
      });
    }

    const phen = findLatestVerifiedPhenomenon(simStory, simEnabled, g);
    if (phen) {
      cards.push({
        id: 'mem_phenomenon',
        kind: 'phenomenon',
        title: '世界が応えた魔法現象',
        caption: `${phen.summary} それは、生きている世界からの静かな返事のようだった。`,
        bgAsset: Number.isInteger(phen.areaId) ? 'area-' + phen.areaId : 'scene-lab',
        petAsset: phen.participantAssetId ?? starterSum?.assetId ?? 'species-por',
        sourceEventId: phen.eventId,
        groundedIn: phen.status === 'active' ? 'persistent_event' : 'archived_persistent_event'
      });
    }
  }

  // 5) Final Expedition Companions (areaHistory -> live g.party in live mode)
  let finalParty = [];
  let partySource = 'formal_state';
  const savedArea5Party = g?.story?.areaHistory?.['5']?.party;
  if (Array.isArray(savedArea5Party) && savedArea5Party.length > 0) {
    finalParty = savedArea5Party;
    partySource = 'area_history';
  } else {
    finalParty = (g?.party ?? [])
      .map(uid => g.pets.find(p => p.uid === uid))
      .filter(Boolean)
      .map(p => summarizePet(p, g))
      .filter(Boolean);
    partySource = 'formal_state';
  }

  if (finalParty.length > 0) {
    const partyNames = finalParty.map(p => p.name).join('、');
    const dayCount = g?.story?.areaHistory?.['5']?.restoredAtDay ?? (g ? game.day(g) : 1);
    cards.push({
      id: 'mem_final_party',
      kind: 'party',
      title: '最後の扉をひらいた仲間',
      caption: `${partyNames}と一緒に夢の大ぜんまいへ手を伸ばした日。${g?.pets?.length ?? 1}体の仲間たちと過ごした${dayCount}日間の記録は、これからも星屑工房で続いていく。`,
      bgAsset: 'area-5',
      petAsset: finalParty[0]?.assetId ?? (starterSum?.assetId ?? 'species-por'),
      secondPetAsset: finalParty[1]?.assetId ?? null,
      thirdPetAsset: finalParty[2]?.assetId ?? null,
      sourceEventId: null,
      groundedIn: partySource
    });
  } else {
    cards.push({
      id: 'mem_final_party',
      kind: 'party',
      title: '最後の扉をひらいた仲間',
      caption: '仲間たちと一緒に夢の大ぜんまいへ手を伸ばした日。星屑工房から始まった長い旅の記録は、これからも続いていく。',
      bgAsset: 'area-5',
      petAsset: starterSum?.assetId ?? 'species-por',
      secondPetAsset: null,
      thirdPetAsset: null,
      sourceEventId: null,
      groundedIn: 'formal_state'
    });
  }

  return {
    builtAtDay: g ? game.day(g) : 1,
    petCount: g?.pets?.length ?? 0,
    speciesCount: g?.catalog?.species?.length ?? 0,
    doneCount: restoredCount,
    simModeUsed: Boolean(simEnabled),
    cards: cards.slice(0, 6)
  };
}
