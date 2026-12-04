import {areas,species,toys,phases} from '../data.mjs';
import * as game from '../game.mjs';

/* ==========================================================================
   STORY CAST RESOLVER, TEMPLATE INTERPOLATOR & ENDING MONTAGE BUILDER
   - Tracks concrete individuals by `uid` (including evolved starter pets).
   - Never fabricates friendships, memories, or party members.
   - Safe template interpolation: never emits `undefined` or `null`.
   ========================================================================== */

export function escapeStoryHtml(v) {
  return String(v ?? '').replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));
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

export function findStarterPet(g) {
  if (!g?.pets?.length) return null;
  if (g.starter) {
    const exact = g.pets.find(p => p.id === g.starter || (Array.isArray(p.history) && p.history[0] === g.starter));
    if (exact) return exact;
  }
  return g.pets[0];
}

export function resolveStoryCast(g, options = {}) {
  const {simStory = null, simEnabled = false, areaId = null, preferredSkills = [], triggerPayload = null} = options;

  const starterPet = findStarterPet(g);
  const starterInfo = summarizePet(starterPet, g);

  const partyPets = (g?.party ?? [])
    .map(uid => g?.pets?.find(p => p.uid === uid))
    .filter(Boolean)
    .map(p => summarizePet(p, g))
    .filter(Boolean);

  const leaderInfo = partyPets[0] ?? starterInfo ?? null;

  // Resolve helper for a research/repair skill:
  // 1) Explicit actor from explore choice if available
  // 2) Matching party member (checks ALL party members, not just leader!)
  // 3) Matching owned pet
  // 4) Leader fallback
  let helperInfo = null;
  const explicitUid = triggerPayload?.choice?.pet ?? triggerPayload?.choice?.pets?.[0] ?? null;
  if (Number.isInteger(explicitUid)) {
    const explicitPet = g?.pets?.find(p => p.uid === explicitUid);
    if (explicitPet) helperInfo = summarizePet(explicitPet, g);
  }
  if (!helperInfo && Array.isArray(preferredSkills) && preferredSkills.length > 0) {
    helperInfo = partyPets.find(p => preferredSkills.includes(p.skill)) ?? null;
    if (!helperInfo && g?.pets?.length) {
      const owned = g.pets.find(p => preferredSkills.includes(species[p.id]?.skill));
      if (owned) helperInfo = summarizePet(owned, g);
    }
  }
  if (!helperInfo) {
    helperInfo = leaderInfo;
  }

  // Secondary companion (distinct from helper/leader if present in party)
  const companionInfo = partyPets.find(p => p.uid !== (helperInfo?.uid ?? -1))
    ?? partyPets.find(p => p.uid !== (leaderInfo?.uid ?? -1))
    ?? null;

  // Friendship pair (strictly read-only from Ver.3.0.2 simStory, never fabricated)
  let friendPair = null;
  if (simEnabled && simStory?.queryRelationships) {
    try {
      const edges = simStory.queryRelationships(null, {minAffinity: 55});
      if (Array.isArray(edges) && edges.length > 0) {
        const sorted = [...edges].sort((a, b) => (b.affinity ?? 0) - (a.affinity ?? 0));
        const top = sorted[0];
        const pA = g?.pets?.find(p => p.uid === top.uidA);
        const pB = g?.pets?.find(p => p.uid === top.uidB);
        if (pA && pB) {
          friendPair = {
            petA: summarizePet(pA, g),
            petB: summarizePet(pB, g),
            label: top.label || '仲良しの仲間',
            affinity: top.affinity
          };
        }
      }
    } catch {
      friendPair = null;
    }
  }

  // Wild species context
  const resolvedAreaId = Number.isInteger(areaId) ? areaId : (g?.trip?.index ?? null);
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
    leader: leaderInfo ?? {
      uid: null, id: starterSpec.id, name: '仲間', speciesName: 'トイメル',
      attr: starterSpec.attr, skill: starterSpec.skill, assetId: starterSpec.assetId, inParty: false
    },
    helper: helperInfo ?? {
      uid: null, id: starterSpec.id, name: '仲間たち', speciesName: 'トイメル',
      attr: starterSpec.attr, skill: '探索能力', assetId: starterSpec.assetId, inParty: false
    },
    companion: companionInfo,
    party: partyPets,
    partyNames: partyPets.length ? partyPets.map(p => p.name).join('と') : '仲間たち',
    friendPair,
    wild: wildObj,
    activePhenomenon,
    area: areaObj ? {id: areaObj.id, name: areaObj.name, goal: areaObj.goal, aff: areaObj.aff} : null,
    day: g ? game.day(g) : 1,
    phaseName: g ? phases[g.trip ? g.trip.phase : game.phase(g)] : '昼',
    petCount: g?.pets?.length ?? 0,
    doneCount: g?.done?.length ?? 0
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
      // Safe Japanese fallback per common placeholder
      if (path.includes('name')) return '仲間';
      if (path.includes('skill')) return '能力';
      if (path.includes('area')) return '夢の世界';
      return '';
    }
    return String(cur);
  });
}

/* ==========================================================================
   ENDING MEMORY MONTAGE BUILDER (Ver.3.1 Section 23-03 / 23-04 / 23-05)
   - Strictly grounded in actual formal progress & verified Ver.3.0.2 events.
   - Always succeeds cleanly even with simEnabled=false or legacy saves.
   ========================================================================== */

export function buildEndingMemoryMontage(g, simStory = null, simEnabled = false) {
  const cards = [];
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
    petAsset: starterSum?.assetId ?? 'species-por',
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
  cards.push({
    id: 'mem_forest_and_regions',
    kind: 'restoration',
    title: '夢の道をつないだ旅路',
    caption: restoredCount >= 6
      ? 'こんぺいとうの森から月うさぎの花園、そして忘れられた夢の遊園地まで。六つの地域の研究と修復が、いま一つの循環になった。'
      : `仲間たちと各地を調査し、${restoredCount}つの地域の夢の流れを丁寧に整えてきた。`,
    bgAsset: 'area-0',
    petAsset: (g?.party?.[0] ? species[g.pets.find(p => p.uid === g.party[0])?.id]?.assetId : null) ?? starterSum?.assetId ?? 'species-por',
    sourceEventId: forestEventId,
    groundedIn: forestEventId ? 'persistent_event' : 'formal_state'
  });

  // 3) Optional: Real Evolution or Dream Fusion (grounded in formal catalog/history or persistent event)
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

  // 4) Optional: Real Friendship or Important Memory from Ver.3.0.2 simStory
  if (simEnabled && simStory) {
    try {
      const rels = simStory.queryRelationships?.(null, {minAffinity: 55}) ?? [];
      if (rels.length > 0) {
        const best = [...rels].sort((a, b) => (b.affinity ?? 0) - (a.affinity ?? 0))[0];
        const pA = g.pets.find(p => p.uid === best.uidA);
        const pB = g.pets.find(p => p.uid === best.uidB);
        if (pA && pB) {
          cards.push({
            id: 'mem_friendship',
            kind: 'friendship',
            title: '工房で育まれたきずな',
            caption: `${pA.name}と${pB.name}は、日々の暮らしや探索を通じて「${best.label || '大切な仲間'}」になった。誰かに教えられなくても、生命は自分たちで関係を作っていける。`,
            bgAsset: 'area-3',
            petAsset: species[pA.id]?.assetId ?? 'species-mel',
            secondPetAsset: species[pB.id]?.assetId ?? null,
            sourceEventId: null,
            groundedIn: 'sim_relationship'
          });
        }
      }
      // Check verified important memory / magical phenomenon
      const phenEvs = simStory.queryPersistentEvents?.({type: 'phenomenon:triggered', includeArchived: true}) ?? [];
      if (phenEvs.length > 0) {
        const ev = phenEvs[phenEvs.length - 1];
        const resolved = simStory.resolvePersistentEvent?.(ev.eventId);
        if (resolved?.found) {
          cards.push({
            id: 'mem_phenomenon',
            kind: 'phenomenon',
            title: '世界が応えた魔法現象',
            caption: `${ev.summary || '仲間たちの行動と夢の環境が共鳴し、特別な魔法現象が観測された。'} それは、生きている世界からの静かな返事のようだった。`,
            bgAsset: Number.isInteger(ev.areaId) ? 'area-' + ev.areaId : 'area-4',
            petAsset: starterSum?.assetId ?? 'species-por',
            sourceEventId: ev.eventId,
            groundedIn: 'persistent_event'
          });
        }
      }
    } catch {}
  }

  // 5) Final Expedition Companions (guaranteed factual anchor)
  const finalParty = (g?.party ?? []).map(uid => g.pets.find(p => p.uid === uid)).filter(Boolean);
  const partyNames = finalParty.length ? finalParty.map(p => p.name).join('、') : (starterSum?.name ?? '仲間たち');
  cards.push({
    id: 'mem_final_party',
    kind: 'party',
    title: '最後の扉をひらいた仲間',
    caption: `${partyNames}と一緒に夢の大ぜんまいへ手を伸ばした日。${g?.pets?.length ?? 1}体の仲間たちと過ごした${g ? game.day(g) : 1}日間の記録は、これからも星屑工房で続いていく。`,
    bgAsset: 'area-5',
    petAsset: finalParty[0] ? species[finalParty[0].id]?.assetId : (starterSum?.assetId ?? 'species-por'),
    secondPetAsset: finalParty[1] ? species[finalParty[1].id]?.assetId : null,
    thirdPetAsset: finalParty[2] ? species[finalParty[2].id]?.assetId : null,
    sourceEventId: null,
    groundedIn: 'formal_state'
  });

  return {
    builtAtDay: g ? game.day(g) : 1,
    petCount: g?.pets?.length ?? 0,
    speciesCount: g?.catalog?.species?.length ?? 0,
    doneCount: g?.done?.length ?? 0,
    simModeUsed: Boolean(simEnabled),
    cards: cards.slice(0, 5)
  };
}
