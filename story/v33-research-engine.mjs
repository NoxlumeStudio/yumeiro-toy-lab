/* ==========================================================================
   VER.3.3 — ADVANCED SYMBIOSIS RESEARCH, MAGIC PHENOMENA ENCYCLOPEDIA,
   ACHIEVEMENTS, MILESTONES, LONG-TERM GOALS & FREE OBSERVATION ENGINE
   - Strictly read-only with respect to formal game economy, stats, and RNG.
   - All Ver.3.3 persistent state lives isolated under `g.story.v33`.
   - Fully achievable with BOTH `simEnabled: true` AND `simEnabled: false`.
   - Zero duplicate credit (strict dedupeKey & eventId tracking).
   - Never fabricates legacy records or auto-marks unseen phenomena discovered.
   ========================================================================== */

import {areas, phases, species, materials, toys} from '../data.mjs';
import * as game from '../game.mjs';
import {
  ADVANCED_RESEARCH_TASKS,
  RESEARCH_TASK_MAP,
  RESEARCH_FIELDS,
  STORY_REQUIRED_TASK_IDS,
  PHENOMENA_ENCYCLOPEDIA,
  PHENOMENA_ENCYCLOPEDIA_MAP,
  RESEARCH_ACHIEVEMENTS,
  V33_POSTGAME_ARC1_END_EVENT_ID,
  V33_POSTGAME_FINAL_EVENT_ID
} from './v33-research-data.mjs';
import {appendAlbumEntry, ensureStoryState} from './story-save.mjs';
import {resolveVerifiedInitialPartner} from './story-cast.mjs';

export const MAX_V33_OBSERVATIONS = 180;
export const MAX_V33_PHENOM_COMPARISONS = 24;
export const MAX_V33_PHENOM_EVENTS = 60;

export function createFreshV33State() {
  return {
    version: 1,
    unlocked: false,
    unlockedAtDay: null,
    selectedTaskId: null,
    tasks: {},
    observations: [],
    obsSeq: 0,
    aggregates: {
      postClearObsCount: 0,
      postClearVisitedAreas: [],
      postClearAreaPhases: {},
      postClearAreaObsCount: {},
      postClearPhasesObserved: [],
      observedPetUids: [],
      observedSpeciesIds: [],
      skillsObserved: [],
      multiSkillObsCount: 0,
      tripleSkillObsCount: 0,
      coplayObsCount: 0,
      careObsCount: 0,
      returnWithPartyCount: 0,
      lineageObsCount: 0,
      comparisonCount: 0,
      freeObsCount: 0,
      petActionCountByUid: {}
    },
    phenomena: {},
    achievements: {},
    equippedTitleId: null,
    selectedGoalId: null,
    milestones: {},
    seenObservationKeys: []
  };
}

function uniqueStrings(arr, limit = 200) {
  if (!Array.isArray(arr)) return [];
  const seen = new Set();
  const out = [];
  for (const v of arr) {
    if (typeof v === 'string' && v && !seen.has(v)) {
      seen.add(v);
      out.push(v);
    }
  }
  return out.slice(-limit);
}

function uniqueInts(arr, min = 0, max = 999999) {
  if (!Array.isArray(arr)) return [];
  const seen = new Set();
  const out = [];
  for (const v of arr) {
    if (Number.isInteger(v) && v >= min && v <= max && !seen.has(v)) {
      seen.add(v);
      out.push(v);
    }
  }
  return out;
}

export function sanitizeV33State(raw) {
  const fresh = createFreshV33State();
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return fresh;

  const out = createFreshV33State();
  out.unlocked = Boolean(raw.unlocked);
  out.unlockedAtDay = Number.isInteger(raw.unlockedAtDay) && raw.unlockedAtDay > 0 ? raw.unlockedAtDay : null;
  out.selectedTaskId = typeof raw.selectedTaskId === 'string' && RESEARCH_TASK_MAP[raw.selectedTaskId]
    ? raw.selectedTaskId : null;
  out.obsSeq = Number.isInteger(raw.obsSeq) && raw.obsSeq >= 0 ? raw.obsSeq : 0;

  // Tasks
  if (raw.tasks && typeof raw.tasks === 'object' && !Array.isArray(raw.tasks)) {
    for (const [taskId, rec] of Object.entries(raw.tasks)) {
      if (!RESEARCH_TASK_MAP[taskId] || !rec || typeof rec !== 'object') continue;
      if (rec.completed) {
        out.tasks[taskId] = {
          completed: true,
          completedAtDay: Number.isInteger(rec.completedAtDay) && rec.completedAtDay > 0 ? rec.completedAtDay : 1,
          essaySnapshot: rec.essaySnapshot && typeof rec.essaySnapshot === 'object'
            ? {
                fact: String(rec.essaySnapshot.fact || ''),
                comparison: String(rec.essaySnapshot.comparison || ''),
                unknown: String(rec.essaySnapshot.unknown || ''),
                nextInquiry: String(rec.essaySnapshot.nextInquiry || ''),
                evidenceLines: Array.isArray(rec.essaySnapshot.evidenceLines)
                  ? rec.essaySnapshot.evidenceLines.map(x => String(x)).slice(0, 6)
                  : []
              }
            : null
        };
      }
    }
  }

  // Observations
  if (Array.isArray(raw.observations)) {
    out.observations = raw.observations
      .filter(o => o && typeof o === 'object' && typeof o.id === 'string' && typeof o.summary === 'string')
      .slice(-MAX_V33_OBSERVATIONS)
      .map(o => ({
        id: o.id,
        dedupeKey: typeof o.dedupeKey === 'string' ? o.dedupeKey : o.id,
        kind: typeof o.kind === 'string' ? o.kind : 'general',
        areaId: Number.isInteger(o.areaId) && o.areaId >= 0 && o.areaId < areas.length ? o.areaId : null,
        phase: Number.isInteger(o.phase) && o.phase >= 0 && o.phase <= 2 ? o.phase : 0,
        petUids: uniqueInts(o.petUids, 1),
        speciesIds: uniqueStrings(o.speciesIds, 6),
        skills: uniqueStrings(o.skills, 6),
        phenomenonId: typeof o.phenomenonId === 'string' ? o.phenomenonId : null,
        summary: o.summary.slice(0, 220),
        day: Number.isInteger(o.day) && o.day > 0 ? o.day : 1,
        postClear: Boolean(o.postClear),
        isComparison: Boolean(o.isComparison),
        sourceRef: typeof o.sourceRef === 'string' ? o.sourceRef : null
      }));
  }

  // Aggregates
  const agg = raw.aggregates && typeof raw.aggregates === 'object' ? raw.aggregates : {};
  const nonNeg = (v) => (Number.isInteger(v) && v >= 0 ? v : 0);
  out.aggregates.postClearObsCount = nonNeg(agg.postClearObsCount);
  out.aggregates.postClearVisitedAreas = uniqueInts(agg.postClearVisitedAreas, 0, areas.length - 1);
  out.aggregates.postClearPhasesObserved = uniqueInts(agg.postClearPhasesObserved, 0, 2);
  out.aggregates.observedPetUids = uniqueInts(agg.observedPetUids, 1);
  out.aggregates.observedSpeciesIds = uniqueStrings(agg.observedSpeciesIds, 40);
  out.aggregates.skillsObserved = uniqueStrings(agg.skillsObserved, 20);
  out.aggregates.multiSkillObsCount = nonNeg(agg.multiSkillObsCount);
  out.aggregates.tripleSkillObsCount = nonNeg(agg.tripleSkillObsCount);
  out.aggregates.coplayObsCount = nonNeg(agg.coplayObsCount);
  out.aggregates.careObsCount = nonNeg(agg.careObsCount);
  out.aggregates.returnWithPartyCount = nonNeg(agg.returnWithPartyCount);
  out.aggregates.lineageObsCount = nonNeg(agg.lineageObsCount);
  out.aggregates.comparisonCount = nonNeg(agg.comparisonCount);
  out.aggregates.freeObsCount = nonNeg(agg.freeObsCount);

  if (agg.postClearAreaPhases && typeof agg.postClearAreaPhases === 'object') {
    for (const [k, v] of Object.entries(agg.postClearAreaPhases)) {
      const aId = Number(k);
      if (Number.isInteger(aId) && aId >= 0 && aId < areas.length) {
        out.aggregates.postClearAreaPhases[String(aId)] = uniqueInts(v, 0, 2);
      }
    }
  }
  if (agg.postClearAreaObsCount && typeof agg.postClearAreaObsCount === 'object') {
    for (const [k, v] of Object.entries(agg.postClearAreaObsCount)) {
      const aId = Number(k);
      if (Number.isInteger(aId) && aId >= 0 && aId < areas.length && Number.isInteger(v) && v >= 0) {
        out.aggregates.postClearAreaObsCount[String(aId)] = v;
      }
    }
  }
  if (agg.petActionCountByUid && typeof agg.petActionCountByUid === 'object') {
    for (const [k, v] of Object.entries(agg.petActionCountByUid)) {
      const uid = Number(k);
      if (Number.isInteger(uid) && uid > 0 && Number.isInteger(v) && v >= 0) {
        out.aggregates.petActionCountByUid[String(uid)] = v;
      }
    }
  }

  // Phenomena Encyclopedia
  if (raw.phenomena && typeof raw.phenomena === 'object' && !Array.isArray(raw.phenomena)) {
    for (const [defId, rec] of Object.entries(raw.phenomena)) {
      if (!PHENOMENA_ENCYCLOPEDIA_MAP[defId] || !rec || typeof rec !== 'object') continue;
      if (!rec.discovered) continue;
      out.phenomena[defId] = {
        discovered: true,
        totalObserved: Number.isInteger(rec.totalObserved) && rec.totalObserved > 0 ? rec.totalObserved : 1,
        firstObserved: rec.firstObserved && typeof rec.firstObserved === 'object'
          ? {
              day: Number.isInteger(rec.firstObserved.day) && rec.firstObserved.day > 0 ? rec.firstObserved.day : 1,
              areaId: Number.isInteger(rec.firstObserved.areaId) ? rec.firstObserved.areaId : null,
              phase: Number.isInteger(rec.firstObserved.phase) ? rec.firstObserved.phase : 0,
              participants: Array.isArray(rec.firstObserved.participants)
                ? rec.firstObserved.participants.map(x => String(x)).slice(0, 4)
                : [],
              skills: uniqueStrings(rec.firstObserved.skills, 6),
              summary: String(rec.firstObserved.summary || ''),
              sourceEventId: typeof rec.firstObserved.sourceEventId === 'string' ? rec.firstObserved.sourceEventId : null
            }
          : null,
        observedEventIds: uniqueStrings(rec.observedEventIds, MAX_V33_PHENOM_EVENTS),
        observedAreas: uniqueInts(rec.observedAreas, 0, areas.length - 1),
        observedPhases: uniqueInts(rec.observedPhases, 0, 2),
        observedSkillSignatures: uniqueStrings(rec.observedSkillSignatures, 24),
        observedParticipantSignatures: uniqueStrings(rec.observedParticipantSignatures, 24),
        comparisons: Array.isArray(rec.comparisons)
          ? rec.comparisons
              .filter(c => c && typeof c === 'object' && typeof c.note === 'string')
              .slice(-MAX_V33_PHENOM_COMPARISONS)
              .map(c => ({
                day: Number.isInteger(c.day) ? c.day : 1,
                areaId: Number.isInteger(c.areaId) ? c.areaId : null,
                phase: Number.isInteger(c.phase) ? c.phase : 0,
                diffLabel: String(c.diffLabel || '別条件の観察'),
                note: String(c.note).slice(0, 180)
              }))
          : []
      };
    }
  }

  // Achievements (once earned, never lost)
  if (raw.achievements && typeof raw.achievements === 'object' && !Array.isArray(raw.achievements)) {
    const validIds = new Set(RESEARCH_ACHIEVEMENTS.map(a => a.id));
    for (const [achId, rec] of Object.entries(raw.achievements)) {
      if (!validIds.has(achId) || !rec || typeof rec !== 'object') continue;
      out.achievements[achId] = {
        earnedAtDay: Number.isInteger(rec.earnedAtDay) && rec.earnedAtDay > 0 ? rec.earnedAtDay : 1
      };
    }
  }

  out.equippedTitleId = typeof raw.equippedTitleId === 'string' && out.achievements[raw.equippedTitleId]
    ? raw.equippedTitleId
    : null;
  out.selectedGoalId = typeof raw.selectedGoalId === 'string' ? raw.selectedGoalId : null;

  // Milestones
  if (raw.milestones && typeof raw.milestones === 'object' && !Array.isArray(raw.milestones)) {
    for (const [k, v] of Object.entries(raw.milestones)) {
      if (typeof k === 'string' && v && typeof v === 'object' && typeof v.label === 'string') {
        out.milestones[k] = {
          day: Number.isInteger(v.day) && v.day > 0 ? v.day : null,
          label: String(v.label).slice(0, 140),
          detail: String(v.detail || '').slice(0, 200)
        };
      }
    }
  }

  out.seenObservationKeys = uniqueStrings(raw.seenObservationKeys, 400);
  return out;
}

export function ensureV33State(g) {
  if (!g || typeof g !== 'object') return null;
  const st = ensureStoryState(g);
  if (!st.v33 || typeof st.v33 !== 'object') {
    st.v33 = createFreshV33State();
  } else {
    st.v33 = sanitizeV33State(st.v33);
  }
  return st.v33;
}

/* ==========================================================================
   POST-GAME UNLOCK CHECK (Item 08 & 67)
   - Formal clear is `g.done.includes(5)`.
   - Fresh playthroughs naturally complete `ch7_05_new_dream_era` before
     entering post-game.
   - Legacy cleared saves (where `g.done.includes(5)` and epilogue is in
     `unlockedReplays` without fabricating `completed`) unlock cleanly too!
   ========================================================================== */

export function isPostGameUnlocked(g) {
  if (!g || !Array.isArray(g.done) || !g.done.includes(5)) return false;
  const st = g.story;
  if (!st) return false;
  if (st.v33?.unlocked) return true;
  const epilogueDone = Array.isArray(st.completed) && st.completed.includes('ch7_05_new_dream_era');
  const legacyCleared = Array.isArray(st.unlockedReplays) && st.unlockedReplays.includes('ch7_05_new_dream_era');
  return epilogueDone || legacyCleared;
}

export function syncPostGameUnlock(g) {
  if (!g) return false;
  const v33 = ensureV33State(g);
  if (!v33) return false;
  if (isPostGameUnlocked(g)) {
    if (!v33.unlocked) {
      v33.unlocked = true;
      v33.unlockedAtDay = game.day(g);
    }
    if (!v33.milestones.postGameStart) {
      v33.milestones.postGameStart = {
        day: v33.unlockedAtDay || game.day(g),
        label: 'クリア後の新しい研究を開始',
        detail: '六地域の夢の循環が戻り、ティティ自身の疑問から始まる高度研究が幕を開けた。'
      };
    }
    return true;
  }
  return false;
}

/* ==========================================================================
   HELPERS FOR REAL EVIDENCE INSPECTION (NO FABRICATION)
   ========================================================================== */

function getSimFriendshipCount(g, simStory, simEnabled) {
  if (!simEnabled || !simStory?.queryRelationships) return 0;
  try {
    const edges = simStory.queryRelationships(null, {minAffinity: 45}) || [];
    const alive = new Set((g?.pets || []).map(p => p.uid));
    return edges.filter(e => {
      const a = e.aUid ?? e.uidA ?? e.edge?.a;
      const b = e.bUid ?? e.uidB ?? e.edge?.b;
      return alive.has(a) && alive.has(b);
    }).length;
  } catch {
    return 0;
  }
}

export function hasSameSpeciesPair(g) {
  if (!Array.isArray(g?.pets) || g.pets.length < 2) return false;
  const counts = {};
  for (const p of g.pets) {
    counts[p.id] = (counts[p.id] || 0) + 1;
    if (counts[p.id] >= 2) return true;
  }
  return false;
}

export function hasAnyEvolutionHistory(g) {
  if (!Array.isArray(g?.pets)) return false;
  return g.pets.some(p => Array.isArray(p.history) && p.history.length >= 2);
}

export function hasAnyFusionHistory(g) {
  if (!Array.isArray(g?.pets)) return false;
  return g.pets.some(p => Boolean(p.fusion));
}

function getCompletedTaskIds(v33) {
  return Object.entries(v33?.tasks || {})
    .filter(([, rec]) => rec?.completed)
    .map(([id]) => id);
}

export function isResearchTaskCompleted(g, taskId) {
  return Boolean(g?.story?.v33?.tasks?.[taskId]?.completed);
}

export function getCompletedResearchCount(g) {
  return getCompletedTaskIds(g?.story?.v33).length;
}

export function isMajorResearchReadyForArc6(g) {
  const v33 = g?.story?.v33;
  if (!v33) return false;
  return STORY_REQUIRED_TASK_IDS.every(id => Boolean(v33.tasks?.[id]?.completed));
}

/* ==========================================================================
   EVALUATE ALL 18 ADVANCED RESEARCH TASKS (PURE / SIDE-EFFECT FREE)
   ========================================================================== */

function buildTaskEvidenceAndProgress(task, g, v33, ctx = {}) {
  const {simStory = null, simEnabled = false} = ctx;
  const agg = v33.aggregates;
  const pets = Array.isArray(g?.pets) ? g.pets : [];
  const catalogSpeciesCount = Array.isArray(g?.catalog?.species) ? g.catalog.species.length : 0;
  const completedIds = new Set(getCompletedTaskIds(v33));
  const simFriends = getSimFriendshipCount(g, simStory, simEnabled);
  const albumCount = Array.isArray(g?.story?.album) ? g.story.album.length : 0;
  const phenomDiscoveredCount = Object.values(v33.phenomena || {}).filter(p => p?.discovered).length;

  const partyNames = (g?.party || [])
    .map(uid => pets.find(p => p.uid === uid)?.name)
    .filter(Boolean);
  const samplePetNames = pets.slice(0, 3).map(p => p.name);
  const areaNamesObserved = agg.postClearVisitedAreas.map(id => areas[id]?.name).filter(Boolean);

  let checks = [];
  let dynamicFact = '';
  let dynamicComparison = '';

  switch (task.id) {
    case 'L01': {
      const diversityOk = catalogSpeciesCount >= 6 || pets.length >= 2;
      const obsOk = agg.postClearObsCount >= 1;
      checks = [
        {label: `仲間の多様性（図鑑 ${catalogSpeciesCount}/6種 または 仲間 ${pets.length}/2体）`, done: diversityOk},
        {label: `クリア後の仲間・生命観察（${Math.min(1, agg.postClearObsCount)}/1件）`, done: obsOk}
      ];
      dynamicFact = `現在までに${catalogSpeciesCount}種のトイメルを図鑑へ記録し、工房には${pets.length}体の仲間（${samplePetNames.join('・') || '仲間たち'}など）が暮らしている。`;
      dynamicComparison = `異なる種族を並べて観察すると、属性や探索能力だけでなく日々の仕草や得意分野にも明確な広がりが見られた。`;
      break;
    }
    case 'L02': {
      const distinctObserved = agg.observedPetUids.length;
      const multiPetOk = distinctObserved >= 2 || (pets.length >= 2 && agg.careObsCount + agg.postClearObsCount >= 2);
      const samePair = hasSameSpeciesPair(g);
      checks = [
        {label: `異なる複数個体の観察・記録（${Math.min(2, distinctObserved)}/2体）`, done: distinctObserved >= 2},
        {label: `クリア後の個性比較・交流（${Math.min(2, agg.postClearObsCount)}/2件）`, done: multiPetOk && agg.postClearObsCount >= 2}
      ];
      dynamicFact = samePair
        ? `同じ種族の仲間同士を含め、${Math.max(2, distinctObserved)}体以上の個体をクリア後に観察・比較した。`
        : `${Math.max(1, distinctObserved)}体以上の仲間（${samplePetNames.join('・') || '仲間たち'}）それぞれの様子を丁寧に観察した。`;
      dynamicComparison = samePair
        ? `同じ種族であっても反応の速さや好み、これまでの歩みによってまったく違う表情を見せることが確認できた。`
        : `異なる種族・異なる経験を持つ仲間同士を比べ、名前と日々がそれぞれの個性をくっきり際立たせていることが分かった。`;
      break;
    }
    case 'L03': {
      const grownPet = pets.find(p => game.level(p) >= 5 || (p.bond || 0) >= 5);
      const multiAngle = agg.postClearObsCount + agg.careObsCount >= 3;
      checks = [
        {label: '十分に経験を積んだ仲間（Lv.5以上 または 親密度5以上）', done: Boolean(grownPet)},
        {label: `多角的な成長観察記録（${Math.min(3, agg.postClearObsCount + agg.careObsCount)}/3件）`, done: multiAngle}
      ];
      dynamicFact = grownPet
        ? `${grownPet.name}（Lv.${game.level(grownPet)}・親密度${grownPet.bond}）をはじめ、経験を積んだ仲間たちの歩みを複数の場面で観察した。`
        : `経験を積んだ仲間たちの日々の変化を複数の角度から観察した。`;
      dynamicComparison = `覚醒直後のぎこちない仕草と、探索や育成を重ねた後の落ち着いた振る舞いを比べると、経験が確かに個性を深めている。`;
      break;
    }
    case 'A01': {
      const skillCount = agg.skillsObserved.length;
      checks = [
        {label: `クリア後に探索能力の働きを観察（${Math.min(1, skillCount)}/1種）`, done: skillCount >= 1}
      ];
      dynamicFact = `クリア後の探索で「${agg.skillsObserved.slice(0, 3).join('・') || '探索能力'}」が再生後の環境にどう応えるかを実地で確認した。`;
      dynamicComparison = `修復前には障害を開くための力として見えていた能力が、修復後は自然や野生トイメルと響き合う力として働いている。`;
      break;
    }
    case 'A02': {
      const skills2 = agg.skillsObserved.length >= 2;
      const multi2 = agg.multiSkillObsCount >= 2;
      checks = [
        {label: `異なる2種類以上の能力を記録（${Math.min(2, agg.skillsObserved.length)}/2種）`, done: skills2},
        {label: `異なる能力編成での観察・探索（${Math.min(2, agg.multiSkillObsCount)}/2回）`, done: multi2}
      ];
      dynamicFact = `「${agg.skillsObserved.slice(0, 4).join('・') || '複数の能力'}」を組み合わせた編成で探索と観察を行い、それぞれの役割分担を記録した。`;
      dynamicComparison = `単独の能力では気づきにくい地形や気配も、異なる力を持つ仲間が並ぶことで互いに補い合えることが見えてきた。`;
      break;
    }
    case 'A03': {
      const skills3 = agg.skillsObserved.length >= 3;
      const resonanceEvidence = agg.tripleSkillObsCount + agg.multiSkillObsCount + phenomDiscoveredCount;
      checks = [
        {label: `3種類以上の能力を記録（${Math.min(3, agg.skillsObserved.length)}/3種）`, done: skills3},
        {label: `複数能力の連携・共鳴観察（${Math.min(3, resonanceEvidence)}/3件）`, done: resonanceEvidence >= 3}
      ];
      dynamicFact = `${agg.skillsObserved.length}種の能力と${phenomDiscoveredCount > 0 ? `${phenomDiscoveredCount}種の魔法現象観察を含む` : ''}複数体の連携記録を整理した。`;
      dynamicComparison = `異なる能力が同じ場で重なるとき、単なる足し算ではなく環境そのものが応える柔らかな「共鳴」が生まれる。`;
      break;
    }
    case 'S01': {
      const hasTwo = pets.length >= 2;
      const coCount = agg.coplayObsCount + agg.careObsCount;
      checks = [
        {label: `仲間が2体以上いる（現在 ${pets.length}体）`, done: hasTwo},
        {label: `クリア後の交流・共同観察（${Math.min(2, coCount)}/2回）`, done: coCount >= 2}
      ];
      dynamicFact = `${partyNames.length ? partyNames.join('・') : samplePetNames.join('・') || '仲間たち'}とともに星屑工房や探索先で過ごす時間を丁寧に記録した。`;
      dynamicComparison = `一匹だけで過ごす静かな時間と、仲間がそばにいる時間を比べると、互いの気配が安心感を生んでいるのが分かる。`;
      break;
    }
    case 'S02': {
      const supportScore = agg.returnWithPartyCount + agg.coplayObsCount + (simFriends > 0 ? 1 : 0);
      checks = [
        {label: `2体以上での探索帰還または共同生活記録（${Math.min(2, supportScore)}/2件）`, done: supportScore >= 2}
      ];
      dynamicFact = simFriends > 0
        ? `複数体での探索や工房での寄り添い、そして実際に芽生えた仲間同士の親しい関係（${simFriends}組）を観察した。`
        : `2体以上の編成での探索や日々の育成・休息を通じて、仲間たちが自然に歩調を合わせて支え合う姿を観察した。`;
      dynamicComparison = `探索の疲労を分け合い、工房で隣り合って休む姿は、研究対象ではなく「共に暮らす仲間」そのものだった。`;
      break;
    }
    case 'S03': {
      const bond4Count = pets.filter(p => (p.bond || 0) >= 4).length;
      const bond8Count = pets.filter(p => (p.bond || 0) >= 8).length;
      const bondOk = bond4Count >= 2 || bond8Count >= 1;
      const relCount = agg.coplayObsCount + agg.returnWithPartyCount + agg.careObsCount + simFriends;
      checks = [
        {label: '親密度の成長（親密度4以上が2体 または 親密度8以上が1体）', done: bondOk},
        {label: `クリア後の関係性・共同行動記録（${Math.min(4, relCount)}/4件）`, done: relCount >= 4}
      ];
      dynamicFact = `親密度を深めた仲間たち（親密度4以上：${bond4Count}体）と重ねた共同行動・交流の歩みを時系列で振り返った。`;
      dynamicComparison = `出会ったばかりの頃と現在を比べると、ティティへの信頼だけでなく仲間同士の距離感も穏やかに近づいている。`;
      break;
    }
    case 'E01': {
      const visited = agg.postClearVisitedAreas.length;
      checks = [
        {label: `クリア後に修復済み地域を観察（${Math.min(1, visited)}/1地域）`, done: visited >= 1}
      ];
      dynamicFact = `${areaNamesObserved[0] || '修復後の地域'}を再び訪れ、夢の循環が戻った後の風景と野生トイメルの気配を確かめた。`;
      dynamicComparison = `修復前の静まり返った頃と比べると、光や音、空気のめぐりがはっきりと息を吹き返している。`;
      break;
    }
    case 'E02': {
      const visited = agg.postClearVisitedAreas.length;
      checks = [
        {label: `全6地域の再生後観察を完了（${visited}/6地域）`, done: visited >= 6}
      ];
      dynamicFact = `こんぺいとうの森から忘れられた夢の遊園地まで、再生した六地域すべてを自らの足で巡って観察記録を揃えた。`;
      dynamicComparison = `生成・輸送・蓄積・共鳴・記憶・統合という六つの働きは、どれか一つでも欠けると成り立たない見事な連関だった。`;
      break;
    }
    case 'E03': {
      const phaseCount = agg.postClearPhasesObserved.length;
      const envObsTotal = Object.values(agg.postClearAreaObsCount).reduce((s, n) => s + n, 0);
      const compScore = agg.comparisonCount + Math.max(0, envObsTotal - 6);
      checks = [
        {label: `異なる2つ以上の時間帯で地域観察（${Math.min(2, phaseCount)}/2時間帯）`, done: phaseCount >= 2},
        {label: `環境条件の比較・追加観察（${Math.min(3, Math.max(compScore, envObsTotal >= 8 ? 3 : compScore))}/3件）`, done: compScore >= 3 || envObsTotal >= 8}
      ];
      const phaseNames = agg.postClearPhasesObserved.map(i => phases[i]).filter(Boolean);
      dynamicFact = `${phaseNames.join('・') || '複数の時間帯'}にわたって地域を再観察し、時間帯や訪れる仲間ごとの環境反応を記録した。`;
      dynamicComparison = `同じ地域でも朝・昼・夜で光や音の質感、野生の気配が移り変わり、環境が生きているように呼吸していた。`;
      break;
    }
    case 'M01': {
      const starter = resolveVerifiedInitialPartner(g, simStory, simEnabled);
      const actOk = agg.lineageObsCount >= 1 || agg.careObsCount >= 1 || agg.postClearObsCount >= 1;
      checks = [
        {label: `クリア後に誕生・育成・工房観察を記録（${actOk ? 1 : 0}/1件）`, done: actOk}
      ];
      dynamicFact = starter.verified
        ? `最初の仲間である${starter.name}との出会いから現在まで、眠っていた玩具が生命として目覚める意味を改めて見つめ直した。`
        : `はじめの仲間との出会いから現在まで、眠っていた玩具に夢の核が宿り生命として目覚める意味を改めて見つめ直した。`;
      dynamicComparison = `同じ玩具修復と覚醒の儀式であっても、迎えた日の風景や寄り添う仲間によって一つひとつの誕生はかけがえのない記憶になる。`;
      break;
    }
    case 'M02': {
      const continuityCount = agg.postClearObsCount + Math.min(3, albumCount);
      const postObsOk = agg.postClearObsCount >= 3;
      checks = [
        {label: `クリア後の実記録を蓄積（${Math.min(3, agg.postClearObsCount)}/3件）`, done: postObsOk},
        {label: `思い出・記録の継続確認（アルバム・記録 ${Math.min(3, continuityCount)}/3件）`, done: continuityCount >= 3}
      ];
      const hasEvo = hasAnyEvolutionHistory(g);
      const hasFuse = hasAnyFusionHistory(g);
      dynamicFact = `思い出アルバムの${albumCount}件の記録とクリア後の観察をもとに、仲間たちの歩みが途切れず続いていることを確かめた。`;
      dynamicComparison = hasEvo || hasFuse
        ? `進化や新しい姿への変化を経た仲間であっても、それまでに積み重ねた名前や思い出は確かに今へと受け継がれている。`
        : `大きな姿の変化がなくても、日々の探索・育成・交流の一つひとつが思い出アルバムの頁を増やし、確かな連続性を刻んでいる。`;
      break;
    }
    case 'M03': {
      const breadthOk = pets.length >= 5 || catalogSpeciesCount >= 12;
      const lineageScore = agg.lineageObsCount + agg.careObsCount + Math.min(2, agg.postClearObsCount);
      checks = [
        {label: `仲間の広がり（仲間 ${pets.length}/5体 または 図鑑 ${catalogSpeciesCount}/12種）`, done: breadthOk},
        {label: `継承・育成・観察の積み重ね（${Math.min(4, lineageScore)}/4件）`, done: lineageScore >= 4}
      ];
      dynamicFact = `${pets.length}体の仲間と${catalogSpeciesCount}種の図鑑記録、そしてクリア後の丁寧な育成・観察を通じて、記憶が次代へ渡る姿を整理した。`;
      dynamicComparison = `ひとつの出会いが次の探索や新しい目覚めを呼び、過去の思い出がそのまま未来の夢の種になっていることが見えてきた。`;
      break;
    }
    case 'C01': {
      const visited = agg.postClearVisitedAreas.length;
      checks = [
        {label: `クリア後に2地域以上の夢の巡りを観察（${Math.min(2, visited)}/2地域）`, done: visited >= 2}
      ];
      dynamicFact = `${areaNamesObserved.slice(0, 3).join('・') || '複数の地域'}の再生後観察を通じ、夢の大ぜんまいから各地へユメルが巡り戻っていることを確認した。`;
      dynamicComparison = `封じ込めることで守っていた過去と比べ、巡り続ける今の夢は少しずつ姿を変えながらも決して枯れない強さを持っている。`;
      break;
    }
    case 'C02': {
      const multiFieldCount = agg.postClearObsCount;
      checks = [
        {label: `複数分野にわたるクリア後観察の蓄積（${Math.min(6, multiFieldCount)}/6件）`, done: multiFieldCount >= 6}
      ];
      dynamicFact = `生命の個性・能力の共鳴・地域の循環を結びつけ、計${multiFieldCount}件のクリア後観察から生命と世界の双方向な関係を見出した。`;
      dynamicComparison = `世界がトイメルを育てるだけでなく、トイメルたちの日々の暮らしや能力の響き合いもまた、世界の夢を豊かにしている。`;
      break;
    }
    case 'C03': {
      const base12 = STORY_REQUIRED_TASK_IDS.filter(id => id !== 'C03');
      const baseDone = base12.filter(id => completedIds.has(id)).length;
      const obs8 = agg.postClearObsCount >= 8;
      checks = [
        {label: `6分野の基礎・応用研究12課題を完了（${baseDone}/12課題）`, done: baseDone >= base12.length},
        {label: `クリア後観察の総蓄積（${Math.min(8, agg.postClearObsCount)}/8件）`, done: obs8}
      ];
      dynamicFact = `六つの研究分野すべての基礎・応用成果と、${agg.postClearObsCount}件の観察記録を「小さな生命共生研究書」へと結び上げた。`;
      dynamicComparison = `祖母セレスティアが残した保存の知恵と、ティティ自身が仲間たちと確かめた循環の知恵が重なり、新しい夢の循環が言葉になった。`;
      break;
    }
  }

  const doneChecks = checks.filter(c => c.done).length;
  const allMet = checks.length > 0 && doneChecks === checks.length;
  const ratio = checks.length ? doneChecks / checks.length : 0;

  return {
    checks,
    doneChecks,
    totalChecks: checks.length,
    allMet,
    ratio,
    essayPreview: {
      fact: dynamicFact,
      comparison: dynamicComparison,
      unknown: task.essayTemplate.unknown,
      nextInquiry: task.essayTemplate.nextInquiry,
      evidenceLines: checks.map(c => `${c.done ? '✓' : '・'} ${c.label}`)
    }
  };
}

export function evaluateAllResearchTasks(g, ctx = {}) {
  const v33 = g?.story?.v33 || createFreshV33State();
  const postGameOpen = isPostGameUnlocked(g);
  const completedIds = new Set(getCompletedTaskIds(v33));

  return ADVANCED_RESEARCH_TASKS.map(task => {
    const savedRec = v33.tasks?.[task.id];
    const prereqsMet = postGameOpen && task.prerequisites.every(p => completedIds.has(p));
    const evalRes = buildTaskEvidenceAndProgress(task, g, v33, ctx);

    let status = 'locked';
    if (savedRec?.completed) {
      status = 'completed';
    } else if (!prereqsMet) {
      status = 'locked';
    } else if (evalRes.allMet) {
      status = 'claimable';
    } else if (v33.selectedTaskId === task.id) {
      status = 'active';
    } else {
      status = 'available';
    }

    const statusLabel = {
      locked: '未解放',
      available: '観察可能',
      active: '観察中',
      claimable: '成果確認可能',
      completed: '研究完了'
    }[status];

    return {
      ...task,
      status,
      statusLabel,
      prereqsMet,
      missingPrereqs: task.prerequisites.filter(p => !completedIds.has(p)),
      checks: evalRes.checks,
      doneChecks: evalRes.doneChecks,
      totalChecks: evalRes.totalChecks,
      ratio: status === 'completed' ? 1 : evalRes.ratio,
      completedAtDay: savedRec?.completedAtDay ?? null,
      essay: savedRec?.essaySnapshot || evalRes.essayPreview
    };
  });
}

/* ==========================================================================
   RECORD REAL GAMEPLAY OBSERVATION (DEDUPED, NEVER MUTATES FORMAL GAME STATE)
   ========================================================================== */

export function recordObservation(g, obs = {}, ctx = {}) {
  if (!g) return {recorded: false, notices: []};
  syncPostGameUnlock(g);
  const v33 = ensureV33State(g);
  if (!v33) return {recorded: false, notices: []};

  const postClear = isPostGameUnlocked(g);
  if (!postClear && !obs.allowBeforeClear) {
    return {recorded: false, notices: []};
  }

  const day = game.day(g);
  const phase = Number.isInteger(obs.phase) ? obs.phase : game.phase(g);
  const areaId = Number.isInteger(obs.areaId) && obs.areaId >= 0 && obs.areaId < areas.length ? obs.areaId : null;
  const dedupeKey = typeof obs.dedupeKey === 'string' && obs.dedupeKey
    ? obs.dedupeKey
    : `${obs.kind || 'obs'}:${day}:${phase}:${areaId ?? 'lab'}:${(obs.petUids || []).join(',')}:${obs.tag || ''}`;

  if (v33.seenObservationKeys.includes(dedupeKey)) {
    return {recorded: false, duplicate: true, notices: []};
  }

  // Evaluate claimable tasks BEFORE update to detect newly claimable tasks cleanly
  const beforeClaimable = new Set(
    evaluateAllResearchTasks(g, ctx).filter(t => t.status === 'claimable').map(t => t.id)
  );

  const petUids = uniqueInts(obs.petUids || [], 1);
  const resolvedPets = petUids.map(uid => g.pets.find(p => p.uid === uid)).filter(Boolean);
  const speciesIds = uniqueStrings([
    ...(obs.speciesIds || []),
    ...resolvedPets.map(p => p.id)
  ], 6);
  const skillList = uniqueStrings([
    ...(obs.skills || []),
    ...resolvedPets.map(p => species[p.id]?.skill).filter(Boolean)
  ], 6);

  const agg = v33.aggregates;
  let isComparison = Boolean(obs.isComparison);

  // Detect genuine comparative observation (same area in new phase, or same species/different individual)
  if (areaId !== null) {
    const key = String(areaId);
    const prevPhases = agg.postClearAreaPhases[key] || [];
    if (prevPhases.length > 0 && !prevPhases.includes(phase)) {
      isComparison = true;
    }
    if (!prevPhases.includes(phase)) {
      agg.postClearAreaPhases[key] = [...prevPhases, phase];
    }
    if (!agg.postClearVisitedAreas.includes(areaId)) {
      agg.postClearVisitedAreas.push(areaId);
    }
    agg.postClearAreaObsCount[key] = (agg.postClearAreaObsCount[key] || 0) + 1;
    if (!agg.postClearPhasesObserved.includes(phase)) {
      agg.postClearPhasesObserved.push(phase);
    }
  }

  // Same-species different-individual comparison detection
  if (resolvedPets.length >= 2) {
    const spSeen = new Set();
    for (const p of resolvedPets) {
      if (spSeen.has(p.id)) isComparison = true;
      spSeen.add(p.id);
    }
  }

  if (postClear) {
    agg.postClearObsCount += 1;
  }
  for (const uid of petUids) {
    if (!agg.observedPetUids.includes(uid)) agg.observedPetUids.push(uid);
    agg.petActionCountByUid[String(uid)] = (agg.petActionCountByUid[String(uid)] || 0) + 1;
  }
  for (const spId of speciesIds) {
    if (!agg.observedSpeciesIds.includes(spId)) agg.observedSpeciesIds.push(spId);
  }
  for (const sk of skillList) {
    if (!agg.skillsObserved.includes(sk)) agg.skillsObserved.push(sk);
  }
  if (skillList.length >= 2) agg.multiSkillObsCount += 1;
  if (skillList.length >= 3) agg.tripleSkillObsCount += 1;
  if (petUids.length >= 2 || obs.kind === 'coplay' || obs.kind === 'lab_greet') agg.coplayObsCount += 1;
  if (obs.kind === 'care' || obs.kind === 'train' || obs.kind === 'lab_greet') agg.careObsCount += 1;
  if (obs.kind === 'returnLab' && petUids.length >= 2) agg.returnWithPartyCount += 1;
  if (obs.kind === 'awaken' || obs.kind === 'evolve' || obs.kind === 'fuse' || obs.kind === 'repair') {
    agg.lineageObsCount += 1;
  }
  if (isComparison) agg.comparisonCount += 1;
  if (obs.isFreeObservation) agg.freeObsCount += 1;

  v33.obsSeq += 1;
  const entry = {
    id: `v33_obs_${v33.obsSeq}`,
    dedupeKey,
    kind: obs.kind || 'general',
    areaId,
    phase,
    petUids,
    speciesIds,
    skills: skillList,
    phenomenonId: obs.phenomenonId || null,
    summary: String(obs.summary || '星屑工房とユメリアの様子を観察し、研究記録へ書き留めた。').slice(0, 220),
    day,
    postClear,
    isComparison,
    sourceRef: obs.sourceRef || null
  };
  v33.observations.push(entry);
  if (v33.observations.length > MAX_V33_OBSERVATIONS) {
    v33.observations = v33.observations.slice(-MAX_V33_OBSERVATIONS);
  }
  v33.seenObservationKeys.push(dedupeKey);
  if (v33.seenObservationKeys.length > 400) {
    v33.seenObservationKeys = v33.seenObservationKeys.slice(-400);
  }

  const notices = [];
  const afterTasks = evaluateAllResearchTasks(g, ctx);
  const newlyClaimable = afterTasks.filter(t => t.status === 'claimable' && !beforeClaimable.has(t.id));
  if (newlyClaimable.length === 1) {
    notices.push(`高度研究「${newlyClaimable[0].title}」の成果をまとめられるようになりました。`);
  } else if (newlyClaimable.length > 1) {
    notices.push(`高度研究 ${newlyClaimable.length}件の成果をまとめられるようになりました。`);
  }

  const newAchs = evaluateAndGrantAchievements(g, ctx);
  if (newAchs.length === 1) {
    notices.push(`研究功績「${newAchs[0].title}」を獲得しました。`);
  } else if (newAchs.length > 1) {
    notices.push(`研究功績を ${newAchs.length}件獲得しました。`);
  }

  return {
    recorded: true,
    entry,
    newlyClaimable,
    newAchievements: newAchs,
    notices
  };
}

/* ==========================================================================
   CONFIRM / COMPLETE A CLAIMABLE RESEARCH TASK (IDEMPOTENT)
   ========================================================================== */

export function setSelectedResearchTask(g, taskId) {
  const v33 = ensureV33State(g);
  if (!v33) return false;
  if (taskId === null || taskId === '') {
    v33.selectedTaskId = null;
    return true;
  }
  if (!RESEARCH_TASK_MAP[taskId]) return false;
  v33.selectedTaskId = taskId;
  return true;
}

export function confirmResearchTask(g, taskId, ctx = {}) {
  const v33 = ensureV33State(g);
  if (!v33 || !RESEARCH_TASK_MAP[taskId]) return {ok: false, reason: 'invalid'};
  if (v33.tasks[taskId]?.completed) {
    return {ok: false, alreadyCompleted: true, reason: 'already_completed'};
  }
  const evalList = evaluateAllResearchTasks(g, ctx);
  const taskView = evalList.find(t => t.id === taskId);
  if (!taskView || taskView.status !== 'claimable') {
    return {ok: false, reason: 'not_claimable'};
  }

  const day = game.day(g);
  v33.tasks[taskId] = {
    completed: true,
    completedAtDay: day,
    essaySnapshot: {
      fact: taskView.essay.fact,
      comparison: taskView.essay.comparison,
      unknown: taskView.essay.unknown,
      nextInquiry: taskView.essay.nextInquiry,
      evidenceLines: [...taskView.essay.evidenceLines]
    }
  };
  if (v33.selectedTaskId === taskId) {
    v33.selectedTaskId = null;
  }

  if (taskId === 'C03' && !v33.milestones.researchSynthesis) {
    v33.milestones.researchSynthesis = {
      day,
      label: '統合研究「新しい夢の循環」を完成',
      detail: '6分野の基礎・応用研究すべてを結び、ティティ自身の生命共生研究書をまとめ上げた。'
    };
  }
  const savedEssay = v33.tasks[taskId].essaySnapshot;

  // Record Special Research Observation in Memory Album (frozen snapshot)
  const partyPets = (g.party || [])
    .map(uid => g.pets.find(p => p.uid === uid))
    .filter(Boolean)
    .slice(0, 3);
  const fieldName = RESEARCH_FIELDS.find(f => f.id === taskView.fieldId)?.name || '高度研究';

  appendAlbumEntry(g, {
    dedupeKey: `v33_research_${taskId}`,
    category: 'research',
    eventId: null,
    title: `研究成果：${taskView.title}`,
    summary: `${fieldName}の観察をまとめた。${taskView.essay.fact}`,
    day,
    areaId: taskView.fieldId === 'E' ? (v33.aggregates.postClearVisitedAreas[0] ?? null) : null,
    bgAsset: taskId === 'C03' ? 'event-workshop-gathering' : 'item-celestia-journal',
    participants: partyPets.map(p => ({
      uid: p.uid,
      id: p.id,
      name: p.name,
      speciesName: species[p.id]?.name || p.name,
      assetId: species[p.id]?.assetId || null
    }))
  });

  const newAchievements = evaluateAndGrantAchievements(g, ctx);
  return {
    ok: true,
    task: RESEARCH_TASK_MAP[taskId],
    essay: savedEssay,
    newAchievements
  };
}

/* ==========================================================================
   MAGIC PHENOMENA ENCYCLOPEDIA (OCCURRENCE vs OBSERVATION vs DISCOVERY)
   - Never auto-marks unseen background occurrences as discovered.
   - Deduplicates by persistent `eventId` / active instance ID.
   - Logs meaningful comparisons (different area, phase, participants, skills).
   ========================================================================== */

export function scanObservablePhenomena(g, {simStory = null, simEnabled = false, activePhenomena = []} = {}) {
  const v33 = g?.story?.v33 || createFreshV33State();
  const candidates = [];
  const seenKeys = new Set();

  // 1. Currently active visible phenomena in Lab / Region
  for (const act of (activePhenomena || [])) {
    if (!act || !PHENOMENA_ENCYCLOPEDIA_MAP[act.id]) continue;
    const key = act.eventId || `active:${act.id}:${act.areaId ?? 'lab'}:${Math.floor(act.startedAt || 0)}`;
    if (seenKeys.has(key)) continue;
    seenKeys.add(key);
    const rec = v33.phenomena[act.id];
    const alreadyObserved = rec?.observedEventIds?.includes(key);
    candidates.push({
      defId: act.id,
      name: PHENOMENA_ENCYCLOPEDIA_MAP[act.id].name,
      eventId: key,
      areaId: Number.isInteger(act.areaId) ? act.areaId : null,
      phase: game.phase(g),
      participants: Array.isArray(act.participants) ? act.participants : [],
      skills: [],
      summary: act.desc || PHENOMENA_ENCYCLOPEDIA_MAP[act.id].desc,
      isLiveActive: true,
      alreadyObserved: Boolean(alreadyObserved),
      isFirstDiscovery: !rec?.discovered
    });
  }

  // 2. Persistent phenomenon records stored in `simStory` (occurred in world, waiting for Titi's observation)
  if (simEnabled && simStory?.queryPersistentEvents) {
    try {
      const raw = simStory.queryPersistentEvents({
        type: ['phenomenon:lab', 'phenomenon:region'],
        includeArchived: true
      }) || [];
      for (let i = raw.length - 1; i >= 0; i--) {
        const ev = raw[i];
        const defId = ev?.phenomenonId || ev?.outcome?.phenomenonId || null;
        if (!defId || !PHENOMENA_ENCYCLOPEDIA_MAP[defId]) continue;
        const evKey = ev.eventId || `sim:${defId}:${i}`;
        if (seenKeys.has(evKey)) continue;
        seenKeys.add(evKey);
        const rec = v33.phenomena[defId];
        const alreadyObserved = rec?.observedEventIds?.includes(evKey);
        if (alreadyObserved) continue;

        const participantNames = [];
        const skillSet = [];
        for (const pt of (ev.participants || [])) {
          if (pt?.name) participantNames.push(pt.name);
          const sp = pt?.speciesId ? species[pt.speciesId] : null;
          if (sp?.skill && !skillSet.includes(sp.skill)) skillSet.push(sp.skill);
        }

        candidates.push({
          defId,
          name: PHENOMENA_ENCYCLOPEDIA_MAP[defId].name,
          eventId: evKey,
          areaId: Number.isInteger(ev.areaId) ? ev.areaId : null,
          phase: Number.isInteger(ev.phase) ? ev.phase : game.phase(g),
          participants: participantNames,
          skills: skillSet,
          summary: ev.summary || PHENOMENA_ENCYCLOPEDIA_MAP[defId].desc,
          isLiveActive: false,
          alreadyObserved: false,
          isFirstDiscovery: !rec?.discovered
        });
      }
    } catch {
      // Ignore safely if simStory unavailable
    }
  }

  return candidates;
}

export function observePhenomenonRecord(g, payload = {}, ctx = {}) {
  const v33 = ensureV33State(g);
  if (!v33) return {ok: false, reason: 'no_state'};
  const defId = payload.defId;
  const meta = PHENOMENA_ENCYCLOPEDIA_MAP[defId];
  if (!meta) return {ok: false, reason: 'unknown_phenomenon'};

  const day = game.day(g);
  const phase = Number.isInteger(payload.phase) ? payload.phase : game.phase(g);
  const areaId = Number.isInteger(payload.areaId) && payload.areaId >= 0 && payload.areaId < areas.length
    ? payload.areaId
    : null;
  const eventId = typeof payload.eventId === 'string' && payload.eventId
    ? payload.eventId
    : `obs_phenom:${defId}:${day}:${phase}:${areaId ?? 'lab'}`;

  const partyPets = (g.party || []).map(uid => g.pets.find(p => p.uid === uid)).filter(Boolean);
  const participants = Array.isArray(payload.participants) && payload.participants.length
    ? payload.participants.map(p => (typeof p === 'string' ? p : p?.name)).filter(Boolean).slice(0, 4)
    : partyPets.map(p => p.name).slice(0, 3);
  const skillList = uniqueStrings([
    ...(payload.skills || []),
    ...partyPets.map(p => species[p.id]?.skill).filter(Boolean)
  ], 6);

  const skillSig = [...skillList].sort().join('+');
  const partSig = [...participants].sort().join('+');
  const summaryText = String(payload.summary || meta.desc).slice(0, 200);

  let rec = v33.phenomena[defId];
  if (rec && rec.observedEventIds.includes(eventId)) {
    return {ok: false, duplicate: true, reason: 'already_observed'};
  }

  let isFirstDiscovery = false;
  let comparisonLogged = false;
  let diffLabel = '';

  if (!rec || !rec.discovered) {
    isFirstDiscovery = true;
    rec = {
      discovered: true,
      totalObserved: 1,
      firstObserved: {
        day,
        areaId,
        phase,
        participants,
        skills: skillList,
        summary: summaryText,
        sourceEventId: eventId
      },
      observedEventIds: [eventId],
      observedAreas: areaId !== null ? [areaId] : [],
      observedPhases: [phase],
      observedSkillSignatures: skillSig ? [skillSig] : [],
      observedParticipantSignatures: partSig ? [partSig] : [],
      comparisons: []
    };
    v33.phenomena[defId] = rec;

    if (!v33.milestones.firstPhenomenon) {
      v33.milestones.firstPhenomenon = {
        day,
        label: `魔法現象「${meta.name}」を初観察`,
        detail: `${areaId !== null ? areas[areaId].name : '星屑工房'}で初めての魔法現象を図鑑へ記録した。`
      };
    }

    appendAlbumEntry(g, {
      dedupeKey: `v33_phenom_${defId}`,
      category: 'research',
      eventId: null,
      title: `特別観察：${meta.name}`,
      summary: `${areaId !== null ? areas[areaId].name : '星屑工房'}で魔法現象「${meta.name}」を初めて観察・記録した。`,
      day,
      areaId,
      bgAsset: meta.visualBg,
      participants: partyPets.slice(0, 3).map(p => ({
        uid: p.uid,
        id: p.id,
        name: p.name,
        speciesName: species[p.id]?.name || p.name,
        assetId: species[p.id]?.assetId || null
      }))
    });
  } else {
    rec.totalObserved += 1;
    rec.observedEventIds = uniqueStrings([...rec.observedEventIds, eventId], MAX_V33_PHENOM_EVENTS);

    const diffs = [];
    if (areaId !== null && !rec.observedAreas.includes(areaId)) {
      rec.observedAreas.push(areaId);
      diffs.push(`新しい地域（${areas[areaId].name}）`);
    }
    if (!rec.observedPhases.includes(phase)) {
      rec.observedPhases.push(phase);
      diffs.push(`新しい時間帯（${phases[phase]}）`);
    }
    if (skillSig && !rec.observedSkillSignatures.includes(skillSig)) {
      rec.observedSkillSignatures.push(skillSig);
      diffs.push(`異なる能力構成（${skillList.join('・')}）`);
    }
    if (partSig && !rec.observedParticipantSignatures.includes(partSig)) {
      rec.observedParticipantSignatures.push(partSig);
      diffs.push(`異なる仲間（${participants.join('・')}）`);
    }

    if (diffs.length > 0) {
      comparisonLogged = true;
      diffLabel = diffs.join(' ／ ');
      rec.comparisons.push({
        day,
        areaId,
        phase,
        diffLabel,
        note: `${areaId !== null ? areas[areaId].name : '星屑工房'}（${phases[phase]}）にて${participants.join('・') || '仲間たち'}と再観察。初回とは異なる条件での変化を記録した。`
      });
      if (rec.comparisons.length > MAX_V33_PHENOM_COMPARISONS) {
        rec.comparisons = rec.comparisons.slice(-MAX_V33_PHENOM_COMPARISONS);
      }
      v33.aggregates.comparisonCount += 1;
    }
  }

  // Also register as a real observation if post-game is unlocked
  recordObservation(g, {
    dedupeKey: `phenom_obs:${eventId}`,
    kind: 'phenomenon',
    areaId,
    phase,
    petUids: partyPets.map(p => p.uid),
    skills: skillList,
    phenomenonId: defId,
    isComparison: comparisonLogged,
    summary: `魔法現象「${meta.name}」を観察し、${isFirstDiscovery ? '図鑑へ初記録した' : (comparisonLogged ? `比較観察（${diffLabel}）を追記した` : '再観察した')}。`,
    allowBeforeClear: false
  }, ctx);

  const newAchievements = evaluateAndGrantAchievements(g, ctx);
  return {
    ok: true,
    defId,
    name: meta.name,
    isFirstDiscovery,
    comparisonLogged,
    diffLabel,
    newAchievements
  };
}

export function buildPhenomenaEncyclopediaView(g, ctx = {}) {
  const v33 = g?.story?.v33 || createFreshV33State();
  const observable = scanObservablePhenomena(g, ctx);
  const entries = PHENOMENA_ENCYCLOPEDIA.map(meta => {
    const rec = v33.phenomena[meta.id] || null;
    const discovered = Boolean(rec?.discovered);
    const matchingObservable = observable.filter(c => c.defId === meta.id && !c.alreadyObserved);
    return {
      ...meta,
      discovered,
      totalObserved: rec?.totalObserved || 0,
      firstObserved: rec?.firstObserved || null,
      comparisons: rec?.comparisons || [],
      observableNow: matchingObservable
    };
  });

  return {
    total: PHENOMENA_ENCYCLOPEDIA.length,
    discoveredCount: entries.filter(e => e.discovered).length,
    observableCount: observable.filter(c => !c.alreadyObserved).length,
    observable,
    entries
  };
}

/* ==========================================================================
   15 RESEARCH ACHIEVEMENTS & TITLES (PERMANENT, ZERO BUFF)
   ========================================================================== */

export function evaluateAndGrantAchievements(g, ctx = {}) {
  if (!g) return [];
  const v33 = ensureV33State(g);
  if (!v33) return [];

  const day = game.day(g);
  const completedStories = new Set(g.story?.completed || []);
  const completedTasks = new Set(getCompletedTaskIds(v33));
  const fieldDone = (prefix) => [1, 2, 3].every(n => completedTasks.has(`${prefix}0${n}`));
  const phenomCount = Object.values(v33.phenomena || {}).filter(p => p?.discovered).length;
  const speciesCount = Array.isArray(g.catalog?.species) ? g.catalog.species.length : 0;

  const checks = {
    ach_01_new_researcher: completedStories.has(V33_POSTGAME_ARC1_END_EVENT_ID),
    ach_02_life_observer: fieldDone('L'),
    ach_03_ability_tuner: fieldDone('A'),
    ach_04_bond_keeper: fieldDone('S'),
    ach_05_six_dreams_traveler: fieldDone('E'),
    ach_06_memory_weaver: fieldDone('M'),
    ach_07_circulation_knower: fieldDone('C'),
    ach_08_first_phenomenon: phenomCount >= 1,
    ach_09_phenomenon_observer: phenomCount >= 4,
    ach_10_comparative_researcher: (v33.aggregates.comparisonCount || 0) >= 1,
    ach_11_six_regions_record: completedTasks.has('E02'),
    ach_12_memory_researcher: completedTasks.has('M02'),
    ach_13_dream_naturalist: speciesCount >= Object.keys(species).length,
    ach_14_symbiosis_researcher: ADVANCED_RESEARCH_TASKS.every(t => completedTasks.has(t.id)),
    ach_15_future_research: completedStories.has(V33_POSTGAME_FINAL_EVENT_ID)
  };

  const newlyEarned = [];
  for (const ach of RESEARCH_ACHIEVEMENTS) {
    if (v33.achievements[ach.id]) continue;
    if (checks[ach.id]) {
      v33.achievements[ach.id] = {earnedAtDay: day};
      newlyEarned.push(ach);
    }
  }
  return newlyEarned;
}

export function equipResearchTitle(g, achId) {
  const v33 = ensureV33State(g);
  if (!v33) return false;
  if (!achId) {
    v33.equippedTitleId = null;
    return true;
  }
  if (!v33.achievements[achId]) return false;
  v33.equippedTitleId = achId;
  return true;
}

export function getEquippedTitleLabel(g) {
  const id = g?.story?.v33?.equippedTitleId;
  if (!id || !g?.story?.v33?.achievements?.[id]) return null;
  const ach = RESEARCH_ACHIEVEMENTS.find(a => a.id === id);
  return ach ? ach.title : null;
}

/* ==========================================================================
   LONG-TERM GOALS, COLLECTION OVERVIEW, MILESTONES & FREE OBSERVATION
   ========================================================================== */

export function buildLongTermGoals(g, storyEngine, ctx = {}) {
  const v33 = g?.story?.v33 || createFreshV33State();
  const tasks = evaluateAllResearchTasks(g, ctx);
  const phenom = buildPhenomenaEncyclopediaView(g, ctx);
  const goals = [];

  // 1. Recommended post-game story / research culmination
  const claimable = tasks.filter(t => t.status === 'claimable');
  if (claimable.length) {
    goals.push({
      id: `goal_claim_${claimable[0].id}`,
      category: '高度研究',
      title: `研究成果「${claimable[0].title}」をまとめる`,
      detail: `${claimable.length}件の高度研究で成果確認が可能です。`,
      progressText: `${claimable.length}件 確認可能`,
      done: false,
      action: {act: 'storyTab', arg: 'v33_research'}
    });
  }

  const remainingStoryTasks = STORY_REQUIRED_TASK_IDS.filter(id => !v33.tasks[id]?.completed);
  if (isPostGameUnlocked(g) && remainingStoryTasks.length > 0) {
    const nextTask = tasks.find(t => t.id === remainingStoryTasks[0] && t.prereqsMet)
      || tasks.find(t => t.requiredForStory && (t.status === 'active' || t.status === 'available'));
    goals.push({
      id: 'goal_postgame_research',
      category: '生命共生研究書',
      title: nextTask ? `高度研究「${nextTask.title}」を進める` : '6分野の高度研究を統合する',
      detail: `「小さな生命共生研究書」完成まで残り ${remainingStoryTasks.length}課題。`,
      progressText: `${STORY_REQUIRED_TASK_IDS.length - remainingStoryTasks.length} / ${STORY_REQUIRED_TASK_IDS.length}`,
      done: false,
      action: {act: 'storyTab', arg: 'v33_research'}
    });
  }

  // 2. Six-region post-restoration observation
  const visited6 = v33.aggregates.postClearVisitedAreas.length;
  if (isPostGameUnlocked(g)) {
    const missingArea = areas.find(a => !v33.aggregates.postClearVisitedAreas.includes(a.id));
    goals.push({
      id: 'goal_six_regions',
      category: '地域観察',
      title: missingArea ? `再生後の「${missingArea.name}」を訪ねて観察する` : '六地域の再生後観察を完了済み',
      detail: missingArea ? '修復が終わった六つの地域すべてをもう一度巡り、変化を確かめましょう。' : '六地域すべての再生後の姿を記録しました。時間帯を変えた比較観察も楽しめます。',
      progressText: `${visited6} / 6地域`,
      done: visited6 >= 6,
      action: {act: 'nav', arg: 'map'}
    });
  }

  // 3. Magic phenomena encyclopedia
  goals.push({
    id: 'goal_phenomena',
    category: '魔法現象図鑑',
    title: phenom.observableCount > 0
      ? `観測可能な魔法現象（${phenom.observableCount}件）を記録する`
      : (phenom.discoveredCount < phenom.total ? 'まだ見ぬ魔法現象を探して観察する' : '全12種の魔法現象を発見済み'),
    detail: ctx.simEnabled
      ? '工房や六地域で起こる魔法現象を観察し、図鑑の頁を満たしていきましょう。'
      : '自律生活設定を有効にすると、工房や地域で魔法現象と出会えるようになります。',
    progressText: `${phenom.discoveredCount} / ${phenom.total}種`,
    done: phenom.discoveredCount >= phenom.total,
    action: {act: 'storyTab', arg: 'v33_phenomena'}
  });

  // 4. Toimel Species Catalog (32)
  const spOwned = g.catalog?.species?.length || 0;
  const spTotal = Object.keys(species).length;
  goals.push({
    id: 'goal_species_32',
    category: '博物収集',
    title: spOwned < spTotal ? '全32種のトイメルを研究図鑑へ集める' : '全32種のトイメル図鑑を完成済み',
    detail: '玩具の覚醒・進化・夢融合を通じて、ユメリアのすべてのトイメルと出会いましょう。',
    progressText: `${spOwned} / ${spTotal}種`,
    done: spOwned >= spTotal,
    action: {act: 'nav', arg: 'book'}
  });

  // 5. All 18 Advanced Research Mastery
  const totalDone18 = tasks.filter(t => t.status === 'completed').length;
  if (isPostGameUnlocked(g)) {
    goals.push({
      id: 'goal_all_18',
      category: '高度研究完全制覇',
      title: totalDone18 < 18 ? '6分野・全18課題の高度研究を極める' : '全18課題の高度生命共生研究を達成済み',
      detail: '統合課題（L03・A03・S03・E03・M03）まで含めたすべての研究をまとめましょう。',
      progressText: `${totalDone18} / 18課題`,
      done: totalDone18 >= 18,
      action: {act: 'storyTab', arg: 'v33_research'}
    });
  }

  return goals;
}

export function buildCollectionSummary(g, storyEngine, ctx = {}) {
  const v33 = g?.story?.v33 || createFreshV33State();
  const allSpeciesIds = Object.keys(species);
  const discoveredSpecies = new Set(g.catalog?.species || []);
  const ownedSpecies = new Set((g.pets || []).map(p => p.id));

  const allMaterialIds = Object.keys(materials);
  const ownedMaterialCount = allMaterialIds.filter(id => (g.inv?.[id] || 0) > 0).length;
  const discoveredMaterialCount = (g.catalog?.materials || []).length;

  const allToyIds = Object.keys(toys);
  const ownedToyTypes = new Set((g.toys || []).map(t => t.id));
  const discoveredToyCount = (g.catalog?.toys || []).length;

  const completedStories = new Set(g.story?.completed || []);
  const allEvents = storyEngine?.getAllEvents?.() || [];
  const mainEvents = allEvents.filter(e => e.chapterId && /^ch[0-7]$/.test(e.chapterId));
  const postGameEvents = allEvents.filter(e => e.chapterId && e.chapterId.startsWith('pg_arc'));
  const fixedLifeEvents = allEvents.filter(e => e.chapterId && e.chapterId.startsWith('life_') && e.chapterId !== 'life_emergent');

  const phenomDiscovered = Object.values(v33.phenomena || {}).filter(p => p?.discovered).length;
  const tasksDone = getCompletedResearchCount(g);
  const achsDone = Object.keys(v33.achievements || {}).length;

  return {
    species: {
      discovered: discoveredSpecies.size,
      ownedUnique: ownedSpecies.size,
      totalPets: (g.pets || []).length,
      total: allSpeciesIds.length
    },
    materials: {
      discovered: discoveredMaterialCount,
      currentlyOwnedTypes: ownedMaterialCount,
      total: allMaterialIds.length
    },
    toys: {
      discovered: discoveredToyCount,
      currentlyHoldingTypes: ownedToyTypes.size,
      total: allToyIds.length
    },
    stories: {
      mainCompleted: mainEvents.filter(e => completedStories.has(e.id)).length,
      mainTotal: mainEvents.length,
      postGameCompleted: postGameEvents.filter(e => completedStories.has(e.id)).length,
      postGameTotal: postGameEvents.length,
      lifeFixedCompleted: fixedLifeEvents.filter(e => completedStories.has(e.id)).length,
      lifeFixedTotal: fixedLifeEvents.length
    },
    research: {
      completed: tasksDone,
      total: ADVANCED_RESEARCH_TASKS.length
    },
    phenomena: {
      discovered: phenomDiscovered,
      total: PHENOMENA_ENCYCLOPEDIA.length
    },
    achievements: {
      earned: achsDone,
      total: RESEARCH_ACHIEVEMENTS.length
    },
    // Infinite / emergent records intentionally excluded from fixed percentage denominator!
    unbounded: {
      albumEntries: (g.story?.album || []).length,
      observations: v33.aggregates.postClearObsCount || 0,
      comparisons: v33.aggregates.comparisonCount || 0,
      freeObservations: v33.aggregates.freeObsCount || 0
    }
  };
}

export function buildMilestonesView(g, {simStory = null, simEnabled = false} = {}) {
  const v33 = g?.story?.v33 || createFreshV33State();
  const list = [];

  // 1. Initial partner milestone (strictly verified — YTL-019 compliant!)
  const starter = resolveVerifiedInitialPartner(g, simStory, simEnabled);
  if (starter.verified) {
    list.push({
      id: 'ms_initial_partner',
      day: starter.day ?? 1,
      label: `最初の仲間「${starter.name}」の目覚め`,
      detail: `${starter.speciesName}として星屑工房で最初に目を覚ました記念の記憶。`,
      assetId: starter.assetId
    });
  } else if (g.stage === 'lab' || (g.pets || []).length > 0) {
    list.push({
      id: 'ms_initial_partner',
      day: null,
      label: 'はじめの仲間との出会い',
      detail: '星屑工房で最初に玩具を目覚めさせた日の記録（旧セーブのため個体詳細を控えめに表示しています）。',
      assetId: null
    });
  }

  // 2. Restored regions (real areaHistory only)
  const areaHist = g.story?.areaHistory || {};
  for (const areaId of (g.done || [])) {
    const a = areas[areaId];
    if (!a) continue;
    const h = areaHist[String(areaId)];
    list.push({
      id: `ms_area_${areaId}`,
      day: h?.restoredAtDay ?? null,
      label: `${a.name}の環境修復`,
      detail: h?.repairUser?.name
        ? `${h.repairUser.name}とともに${a.goal}の調律を完了した。`
        : `${a.goal}の修復を完了し、夢の巡りを取り戻した。`,
      assetId: `area-${areaId}`
    });
  }

  // 3. Permanent Ver.3.3 milestones
  for (const [k, m] of Object.entries(v33.milestones || {})) {
    list.push({
      id: `ms_v33_${k}`,
      day: m.day ?? null,
      label: m.label,
      detail: m.detail,
      assetId: null
    });
  }

  return list;
}

export function buildFreeObservationSuggestions(g, ctx = {}) {
  const v33 = g?.story?.v33 || createFreshV33State();
  const suggestions = [];
  const currentPhase = game.phase(g);

  // Suggest an unvisited post-clear area or a new phase for a visited area
  const unvisitedArea = areas.find(a => !v33.aggregates.postClearVisitedAreas.includes(a.id));
  if (unvisitedArea) {
    suggestions.push({
      id: `free_area_${unvisitedArea.id}`,
      title: `再生後の「${unvisitedArea.name}」を観察する`,
      detail: `まだクリア後に観察していない地域です。${unvisitedArea.subtitle}の変化を確かめましょう。`
    });
  } else {
    const areaNeedingPhase = areas.find(a => !(v33.aggregates.postClearAreaPhases[String(a.id)] || []).includes(currentPhase));
    if (areaNeedingPhase) {
      suggestions.push({
        id: `free_phase_${areaNeedingPhase.id}_${currentPhase}`,
        title: `${phases[currentPhase]}の「${areaNeedingPhase.name}」を比較観察する`,
        detail: `これまでと異なる時間帯（${phases[currentPhase]}）の空気や野生の気配を比べてみましょう。`
      });
    }
  }

  // Suggest an unobserved owned pet
  const unobservedPet = (g.pets || []).find(p => !v33.aggregates.observedPetUids.includes(p.uid));
  if (unobservedPet) {
    suggestions.push({
      id: `free_pet_${unobservedPet.uid}`,
      title: `${unobservedPet.name}（${species[unobservedPet.id]?.name}）の新しい一面を観察する`,
      detail: `まだクリア後の観察記録がない仲間です。探索や工房で様子を書き留めてみましょう。`
    });
  }

  // Suggest an undiscovered phenomenon hint
  const phenom = buildPhenomenaEncyclopediaView(g, ctx);
  const nextPhenom = phenom.entries.find(e => !e.discovered);
  if (nextPhenom) {
    suggestions.push({
      id: `free_phenom_${nextPhenom.id}`,
      title: `未発見の魔法現象（${nextPhenom.scopeLabel}）を探してみる`,
      detail: nextPhenom.hint
    });
  }

  if (suggestions.length === 0) {
    suggestions.push({
      id: 'free_open_horizon',
      title: 'お気に入りの仲間と、好きな時間帯のユメリアを気ままに巡る',
      detail: '決まった目標がなくても、新しい編成や時間帯の組み合わせで自由な観察記録を残せます。'
    });
  }

  return suggestions.slice(0, 3);
}
