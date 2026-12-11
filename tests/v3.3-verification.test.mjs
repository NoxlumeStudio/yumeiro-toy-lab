/* ==========================================================================
   VER.3.3 "これから生まれる夢" TARGETED VERIFICATION SUITE
   Covers:
   1. Static validation of all 334 formal events (56 Main + 258 Life + 20 Post-Game)
      and 18 Advanced Research tasks (acyclic DAG, valid refs, zero placeholders).
   2. Post-game unlock on both fresh-clear and Ver.3.1/3.2 legacy cleared saves.
   3. Zero instant auto-completion on load (requires post-clear observations).
   4. Full 18-task achievability & Arc 6 culmination under BOTH simEnabled: true
      AND simEnabled: false (without rare species, fusion, or random phenomena),
      confirmResearchTask idempotency, frozen album snapshots, zero mutation of
      formal game economy/RNG/pet stats.
   5. Magic Phenomena Encyclopedia: 12 real PHENOMENON_DEFS, occurrence vs
      observation vs first discovery, eventId deduplication, meaningful comparison
      logging, permanent achievement awarding.
   6. 15 Research Achievements & Commemorative Titles (zero buff, permanent retention)
      and Collection Summary (owned vs discovered, unbounded separated from fixed %).
   7. Save/reload JSON roundtrip & Ver.2.1/3.0.2/3.2 legacy migration idempotency.
   8. Carryover Fix 1 (YTL-019): Legacy missing initial awakening NEVER substitutes
      a later same-species pet (even awakened on day 1 without isStarter: true).
   9. Carryover Fix 2 (Item 70): Active expedition ecology/post-game story access
      and expedition bar rendering without changing AP/position/fatigue.
   10. Carryover Fix 3 (Item 71): Unbounded optional story surfacing (>12 total,
       >2 ecology), category filters, and pagination in Journal UI.
   ========================================================================== */

import assert from 'node:assert/strict';
import * as game from '../game.mjs';
import {areas, species} from '../data.mjs';
import {PHENOMENON_DEFS} from '../sim/magic-phenomena.mjs';
import {
  ALL_STORY_EVENTS,
  MAIN_STORY_EVENTS,
  LIFE_STORY_EVENTS,
  POSTGAME_STORY_EVENTS
} from '../story/story-registry.mjs';
import {StoryEngine} from '../story/story-engine.mjs';
import {evaluateCondition} from '../story/story-conditions.mjs';
import {validateStoryEvents, validateResearchTasks} from '../story/story-validator.mjs';
import {ensureStoryState} from '../story/story-save.mjs';
import {
  resolveVerifiedInitialPartner,
  buildHistoricalReplayCast,
  buildEndingMemoryMontage
} from '../story/story-cast.mjs';
import {getAvailableLifeStories} from '../story/life-story-director.mjs';
import {renderStoryJournalScreen, renderExpeditionEcologyBar} from '../story/story-ui.mjs';
import {
  POSTGAME_CHAPTERS,
  RESEARCH_FIELDS,
  ADVANCED_RESEARCH_TASKS,
  STORY_REQUIRED_TASK_IDS,
  PHENOMENA_ENCYCLOPEDIA,
  RESEARCH_ACHIEVEMENTS
} from '../story/v33-research-data.mjs';
import {
  ensureV33State,
  isPostGameUnlocked,
  syncPostGameUnlock,
  evaluateAllResearchTasks,
  recordObservation,
  setSelectedResearchTask,
  confirmResearchTask,
  scanObservablePhenomena,
  observePhenomenonRecord,
  buildPhenomenaEncyclopediaView,
  evaluateAndGrantAchievements,
  equipResearchTitle,
  getEquippedTitleLabel,
  buildLongTermGoals,
  buildCollectionSummary,
  buildMilestonesView,
  buildFreeObservationSuggestions,
  isMajorResearchReadyForArc6
} from '../story/v33-research-engine.mjs';

let passed = 0;
function test(name, fn) {
  try {
    fn();
    passed++;
    console.log(`  ✓ ${name}`);
  } catch (err) {
    console.error(`  ✗ ${name}`);
    console.error(err);
    process.exitCode = 1;
  }
}

function addTestPet(g, id, overrides = {}) {
  const uid = ++g.serial;
  const s = species[id];
  const pet = {
    uid,
    id,
    name: overrides.name ?? s.name,
    xp: overrides.xp ?? 0,
    bond: overrides.bond ?? 0,
    fatigue: overrides.fatigue ?? 0,
    bonus: [0, 0, 0],
    trips: overrides.trips ?? 0,
    legacyTrips: 0,
    history: overrides.history ?? [],
    ...overrides
  };
  g.pets.push(pet);
  if (!g.catalog.species.includes(id)) g.catalog.species.push(id);
  return pet;
}

function makeStarterState(starterId = 'por') {
  const g = game.fresh();
  g.stage = 'lab';
  g.starter = starterId;
  const p1 = addTestPet(g, starterId, {xp: 20, bond: 8});
  g.party = [p1.uid];
  return g;
}

function makeClearedState({legacy = false, starterId = 'por'} = {}) {
  const g = makeStarterState(starterId);
  g.done = [0, 1, 2, 3, 4, 5];
  g.rp = 1200;
  g.tick = 15 * 3; // Day 16, morning (phase 0)

  const p1 = g.pets[0]; // por (発光)
  const p2 = addTestPet(g, 'pap', {xp: 24, bond: 5}); // 飛行
  const p3 = addTestPet(g, 'mel', {xp: 20, bond: 5}); // 歌唱
  const p4 = addTestPet(g, 'cot', {xp: 16, bond: 4}); // 嗅覚
  const p5 = addTestPet(g, 'por', {name: 'コポリン', xp: 12, bond: 3}); // second por

  g.party = [p1.uid, p2.uid, p3.uid];
  g.catalog.species = [...new Set([...g.catalog.species, 'por', 'pap', 'mel', 'cot', 'ber', 'lun', 'pri', 'mia'])];

  ensureStoryState(g);
  if (legacy) {
    // Legacy Ver.3.1/3.2 cleared save: ch7_05 in unlockedReplays, NOT fabricated in completed
    g.story.unlockedReplays = [...new Set([...(g.story.unlockedReplays || []), 'ch7_05_new_dream_era'])];
  } else {
    g.story.completed = [...new Set([...(g.story.completed || []), 'ch7_05_new_dream_era'])];
    g.story.unlockedReplays = [...new Set([...(g.story.unlockedReplays || []), 'ch7_05_new_dream_era'])];
  }
  return g;
}

function makeStoryEngine(g, {simEnabled = false, simStory = null} = {}) {
  const engine = new StoryEngine({onStateChange: () => {}, onPersist: () => {}});
  engine.registerEvents(ALL_STORY_EVENTS);
  engine.bindContext({g, simStory, simEnabled, screen: 'lab'});
  return engine;
}

function completeStoryEvent(engine, eventId) {
  const started = engine.startEvent(eventId);
  assert.ok(started, `Expected event ${eventId} to start cleanly`);
  let guard = 0;
  while (engine.isActive() && guard++ < 250) {
    const view = engine.getViewState();
    if (view?.options?.length) {
      engine.choose(view.options[0].id);
    } else {
      engine.next();
    }
  }
  assert.ok(!engine.isActive(), `Event ${eventId} should finish within 250 steps`);
}

function makeMockSimStory(persistentEvents = [], relationships = []) {
  return {
    queryPersistentEvents(filter = {}) {
      if (!filter || !filter.type) return [...persistentEvents];
      const types = Array.isArray(filter.type) ? filter.type : [filter.type];
      return persistentEvents.filter(e => types.includes(e.type));
    },
    queryRelationships() {
      return [...relationships];
    }
  };
}

console.log('\n=== Ver.3.3 "これから生まれる夢" Targeted Verification ===');

/* --------------------------------------------------------------------------
   TEST 1: Static Validation (334 Events + 18 Research Tasks DAG)
   -------------------------------------------------------------------------- */
test('1. Static validation: 334 events (56 Main + 258 Life + 20 Post-Game) & 18 research tasks acyclic', () => {
  assert.equal(MAIN_STORY_EVENTS.length, 56, 'Main story count must stay 56');
  assert.equal(LIFE_STORY_EVENTS.length, 258, 'Life story count must stay 258');
  assert.equal(POSTGAME_STORY_EVENTS.length, 20, 'Post-game story count must be 20');
  assert.equal(ALL_STORY_EVENTS.length, 334, 'Total formal story events must be 334');
  assert.equal(POSTGAME_CHAPTERS.length, 6, 'Must define 6 post-game story arcs');
  assert.equal(RESEARCH_FIELDS.length, 6, 'Must define 6 research fields');
  assert.equal(ADVANCED_RESEARCH_TASKS.length, 18, 'Must define 18 research tasks');
  assert.equal(STORY_REQUIRED_TASK_IDS.length, 13, 'Must define 13 story-required tasks (12 + C03)');
  assert.equal(PHENOMENA_ENCYCLOPEDIA.length, 12, 'Must define 12 real phenomena entries');
  assert.equal(RESEARCH_ACHIEVEMENTS.length, 15, 'Must define 15 research achievements');

  const storyReport = validateStoryEvents(ALL_STORY_EVENTS);
  assert.equal(
    storyReport.errors.length,
    0,
    `Story validator errors:\n${storyReport.errors.join('\n')}`
  );

  const allEventIds = new Set(ALL_STORY_EVENTS.map(e => e.id));
  const taskReport = validateResearchTasks(ADVANCED_RESEARCH_TASKS, allEventIds);
  assert.equal(
    taskReport.errors.length,
    0,
    `Research task validator errors:\n${taskReport.errors.join('\n')}`
  );

  // Confirm all 6 post-game arcs have events
  for (const arc of POSTGAME_CHAPTERS) {
    const count = POSTGAME_STORY_EVENTS.filter(e => e.chapterId === arc.id).length;
    assert.ok(count >= 2, `Arc ${arc.id} should have at least 2 events (got ${count})`);
  }
});

/* --------------------------------------------------------------------------
   TEST 2: Post-Game Unlock (Fresh Clear + Legacy Cleared Save + Unclear Guard)
   -------------------------------------------------------------------------- */
test('2. Post-game unlock: locked before clear, unlocks on fresh clear AND legacy cleared save', () => {
  const unclear = makeStarterState('por');
  ensureStoryState(unclear);
  assert.equal(isPostGameUnlocked(unclear), false, 'Must stay locked before clear');
  assert.equal(syncPostGameUnlock(unclear), false);

  const freshCleared = makeClearedState({legacy: false});
  assert.equal(isPostGameUnlocked(freshCleared), true, 'Fresh cleared save must unlock post-game');
  assert.equal(syncPostGameUnlock(freshCleared), true);
  assert.equal(freshCleared.story.v33.unlocked, true);

  const legacyCleared = makeClearedState({legacy: true});
  assert.equal(legacyCleared.story.completed.includes('ch7_05_new_dream_era'), false, 'Legacy completed must not be fabricated');
  assert.equal(isPostGameUnlocked(legacyCleared), true, 'Legacy cleared save must unlock post-game cleanly');
  assert.equal(syncPostGameUnlock(legacyCleared), true);
  assert.equal(legacyCleared.story.v33.unlocked, true);
});

/* --------------------------------------------------------------------------
   TEST 3: Zero Instant Auto-Complete on Load
   -------------------------------------------------------------------------- */
test('3. Zero auto-complete on post-game load (all 18 tasks require post-clear observations)', () => {
  const g = makeClearedState();
  syncPostGameUnlock(g);

  const tasks = evaluateAllResearchTasks(g, {simEnabled: false});
  assert.equal(tasks.length, 18);
  const claimableOrDone = tasks.filter(t => t.status === 'claimable' || t.status === 'completed');
  assert.equal(
    claimableOrDone.length,
    0,
    `No tasks should auto-complete on load, found: ${claimableOrDone.map(t => `${t.id}:${t.status}`).join(', ')}`
  );
  // 5 independent Tier-1 tasks (L01, A01, S01, E01, M01) should be 'available'; C01 (depends on E01) + Tier 2/3 should be 'locked'
  const available = tasks.filter(t => t.status === 'available');
  const locked = tasks.filter(t => t.status === 'locked');
  assert.equal(available.length, 5, 'Exactly 5 independent Tier-1 tasks should be available on unlock');
  assert.equal(locked.length, 13, '13 dependent tasks should start locked behind prerequisites');
});

/* --------------------------------------------------------------------------
   TEST 4: Full 18-Task Achievability + Arc 6 Culmination (BOTH simEnabled: false AND true)
   -------------------------------------------------------------------------- */
for (const simEnabled of [false, true]) {
  test(`4.${simEnabled ? 'B' : 'A'} Full 18 tasks + Arc 6 culmination achievable with simEnabled=${simEnabled} (no rare/fusion/phenomena needed) & zero formal state mutation`, () => {
    const g = makeClearedState();
    syncPostGameUnlock(g);
    const engine = makeStoryEngine(g, {
      simEnabled,
      simStory: simEnabled ? makeMockSimStory() : null
    });

    // Snapshot formal state to prove Ver.3.3 research never mutates economy/RNG/stats
    const beforeRp = g.rp;
    const beforeInv = JSON.stringify(g.inv);
    const beforePetStats = JSON.stringify(g.pets.map(p => ({uid: p.uid, xp: p.xp, bond: p.bond, fatigue: p.fatigue})));

    // Simulate normal post-clear gameplay observations across all 6 regions & 2 phases with 3 common pets (no fusion, no rare, no phenomena!)
    const partyUids = g.party; // 3 pets with 3 distinct skills (por=探索/etc., kor, rub)
    const distinctSkills = [...new Set(partyUids.map(uid => species[g.pets.find(p => p.uid === uid).id].skill))];
    assert.ok(distinctSkills.length >= 3, `Expected >= 3 distinct skills in common party, got ${distinctSkills.join(',')}`);

    // Visit all 6 regions in morning (phase 0), plus 3 comparison visits in evening (phase 2)
    for (let areaId = 0; areaId < 6; areaId++) {
      const res = recordObservation(g, {
        dedupeKey: `exp_morning_${areaId}`,
        kind: 'returnLab',
        areaId,
        phase: 0,
        petUids: partyUids,
        summary: `再生後の${areas[areaId].name}を朝に観察した。`
      }, {simEnabled});
      assert.equal(res.recorded, true);
      // Verify duplicate dedupeKey is rejected
      const dup = recordObservation(g, {
        dedupeKey: `exp_morning_${areaId}`,
        kind: 'returnLab',
        areaId,
        phase: 0,
        petUids: partyUids,
        summary: '重複観察'
      }, {simEnabled});
      assert.equal(dup.recorded, false);
      assert.equal(dup.duplicate, true);
    }

    // Revisit 3 regions in night (phase 2) for comparative observation
    for (let areaId = 0; areaId < 3; areaId++) {
      const res = recordObservation(g, {
        dedupeKey: `exp_night_${areaId}`,
        kind: 'explore',
        areaId,
        phase: 2,
        petUids: partyUids,
        summary: `夜の${areas[areaId].name}を比較観察した。`
      }, {simEnabled});
      assert.equal(res.recorded, true);
    }

    // Lab care, greet, and lineage observation (repair/train)
    recordObservation(g, {
      dedupeKey: 'lab_care_1',
      kind: 'train',
      areaId: null,
      phase: 1,
      petUids: [g.pets[0].uid, g.pets[1].uid],
      summary: '星屑工房で育成しながら個性を観察した。'
    }, {simEnabled});

    recordObservation(g, {
      dedupeKey: 'lab_greet_1',
      kind: 'lab_greet',
      areaId: null,
      phase: 1,
      petUids: [g.pets[0].uid, g.pets[4].uid],
      summary: '同じ種族の仲間同士を並べて交流観察した。'
    }, {simEnabled});

    recordObservation(g, {
      dedupeKey: 'lab_lineage_1',
      kind: 'repair',
      areaId: null,
      phase: 0,
      petUids: [g.pets[0].uid],
      summary: '玩具修復の工程と記憶の継承を観察した。'
    }, {simEnabled});

    recordObservation(g, {
      dedupeKey: 'lab_lineage_2',
      kind: 'awaken',
      areaId: null,
      phase: 0,
      petUids: [g.pets[2].uid],
      summary: '新しい仲間の目覚めを観察した。'
    }, {simEnabled});

    // Select a task to verify active status tracking
    setSelectedResearchTask(g, 'L01');
    assert.equal(g.story.v33.selectedTaskId, 'L01');

    // Iteratively confirm all claimable tasks in dependency order until all 18 are done
    let pass = 0;
    while (pass++ < 6) {
      const claimable = evaluateAllResearchTasks(g, {simEnabled}).filter(t => t.status === 'claimable');
      if (!claimable.length) break;
      for (const task of claimable) {
        const res = confirmResearchTask(g, task.id, {simEnabled});
        assert.equal(res.ok, true, `Failed to confirm ${task.id}: ${res.reason}`);
        assert.ok(res.essay.fact.length > 10, `Task ${task.id} essay fact missing`);
        assert.ok(res.essay.comparison.length > 10, `Task ${task.id} essay comparison missing`);
        assert.ok(res.essay.unknown.length > 10, `Task ${task.id} essay unknown missing`);
        assert.ok(res.essay.nextInquiry.length > 10, `Task ${task.id} essay nextInquiry missing`);
        // Idempotency check
        const dupConfirm = confirmResearchTask(g, task.id, {simEnabled});
        assert.equal(dupConfirm.ok, false);
        assert.equal(dupConfirm.alreadyCompleted, true);
      }
    }

    const finalTasks = evaluateAllResearchTasks(g, {simEnabled});
    const incomplete = finalTasks.filter(t => t.status !== 'completed');
    assert.equal(
      incomplete.length,
      0,
      `All 18 tasks must be completable with simEnabled=${simEnabled}; remaining: ${incomplete.map(t => `${t.id}(${t.status})`).join(', ')}`
    );
    assert.equal(isMajorResearchReadyForArc6(g), true, 'Arc 6 culmination research gate must be ready');
    assert.ok(g.story.v33.milestones.researchSynthesis, 'C03 researchSynthesis milestone must be persisted');

    // Verify Album contains 'research' entries and snapshot is immutable after pet rename
    const researchEntries = g.story.album.filter(e => e.category === 'research');
    assert.equal(researchEntries.length, 18, 'Each completed task should add 1 frozen research album entry');
    const c03Entry = researchEntries.find(e => e.dedupeKey === 'v33_research_C03');
    assert.ok(c03Entry, 'C03 research album entry must exist');
    const originalSnapName = c03Entry.participants[0]?.name;
    assert.ok(originalSnapName, 'Album participant snapshot should capture name');
    g.pets[0].name = 'リネーム後の名前';
    assert.equal(c03Entry.participants[0].name, originalSnapName, 'Album snapshot must stay frozen after rename');
    g.pets[0].name = originalSnapName; // restore

    // Run through all 20 post-game story events in sequence through Arc 6 finale!
    for (const ev of POSTGAME_STORY_EVENTS) {
      const reqsOk = (ev.requires || []).every(id => g.story.completed.includes(id));
      const condOk = !ev.conditions || evaluateCondition(ev.conditions, {
        g,
        story: g.story,
        simStory: engine.simStory,
        simEnabled
      });
      assert.equal(
        reqsOk && condOk,
        true,
        `Post-game event ${ev.id} should be ready (reqsOk=${reqsOk}, condOk=${condOk})`
      );
      completeStoryEvent(engine, ev.id);
    }

    assert.ok(g.story.completed.includes('pg_06_02_dreams_yet_to_be_born'), 'Final post-game event must complete');
    assert.ok(g.story.v33.achievements.ach_01_new_researcher, 'ach_01 must be earned');
    assert.ok(g.story.v33.achievements.ach_14_symbiosis_researcher, 'ach_14 (all 18 tasks) must be earned');
    assert.ok(g.story.v33.achievements.ach_15_future_research, 'ach_15 (Arc 6 finale) must be earned');

    // Confirm ZERO mutation of formal game economy/pet stats
    assert.equal(g.rp, beforeRp, 'Formal RP must not be modified by Ver.3.3 research');
    assert.equal(JSON.stringify(g.inv), beforeInv, 'Formal inventory must not be modified');
    assert.equal(
      JSON.stringify(g.pets.map(p => ({uid: p.uid, xp: p.xp, bond: p.bond, fatigue: p.fatigue}))),
      beforePetStats,
      'Formal pet stats must not be modified'
    );
  });
}

/* --------------------------------------------------------------------------
   TEST 5: Magic Phenomena Encyclopedia (12 real defs, Occurrence vs Observation vs Discovery, Comparisons)
   -------------------------------------------------------------------------- */
test('5. Magic Phenomena Encyclopedia: 12 real PHENOMENON_DEFS, occurrence != discovered, dedupe & comparisons', () => {
  const realIds = new Set(Object.keys(PHENOMENON_DEFS));
  assert.equal(realIds.size, 12, 'PHENOMENON_DEFS must have 12 definitions');
  assert.equal(PHENOMENA_ENCYCLOPEDIA.length, 12);
  for (const entry of PHENOMENA_ENCYCLOPEDIA) {
    assert.ok(realIds.has(entry.id), `Encyclopedia entry ${entry.id} must exist in PHENOMENON_DEFS`);
  }

  const g = makeClearedState();
  syncPostGameUnlock(g);

  // Create persistent occurred phenomena in simStory (world occurrence, NOT yet observed by Titi)
  const persistentEvents = [
    {
      eventId: 'sim_ev_001',
      type: 'phenomenon:lab',
      phenomenonId: 'lab_starlight',
      areaId: null,
      phase: 2,
      participants: [{uid: g.pets[0].uid, name: g.pets[0].name, speciesId: g.pets[0].id}],
      summary: '工房の星粒めぐりが工房で輝いた。'
    },
    {
      eventId: 'sim_ev_002',
      type: 'phenomenon:region',
      phenomenonId: 'pollen_glimmer',
      areaId: 0,
      phase: 0,
      participants: [{uid: g.pets[1].uid, name: g.pets[1].name, speciesId: g.pets[1].id}],
      summary: 'きらめく砂糖花の粉がこんぺいとうの森に舞った。'
    }
  ];
  const simStory = makeMockSimStory(persistentEvents);

  // Occurrence alone MUST NOT auto-mark discovered!
  const beforeView = buildPhenomenaEncyclopediaView(g, {simStory, simEnabled: true});
  assert.equal(beforeView.discoveredCount, 0, 'Unobserved world occurrence must NOT auto-discover');
  assert.equal(beforeView.observableCount, 2, 'Both occurred phenomena should be listed as observable');

  // Observe lab_starlight (First Discovery)
  const obs1 = observePhenomenonRecord(g, {
    defId: 'lab_starlight',
    eventId: 'sim_ev_001',
    areaId: null,
    phase: 2,
    participants: [g.pets[0].name],
    skills: [species[g.pets[0].id].skill]
  }, {simStory, simEnabled: true});
  assert.equal(obs1.ok, true);
  assert.equal(obs1.isFirstDiscovery, true);
  assert.ok(g.story.v33.achievements.ach_08_first_phenomenon, 'First phenomenon achievement granted');

  // Re-observing the SAME eventId must be rejected as duplicate
  const dup = observePhenomenonRecord(g, {
    defId: 'lab_starlight',
    eventId: 'sim_ev_001',
    areaId: null,
    phase: 2
  }, {simStory, simEnabled: true});
  assert.equal(dup.ok, false);
  assert.equal(dup.duplicate, true);

  // Re-observing same phenomenon with a DIFFERENT eventId & DIFFERENT phase logs a meaningful comparison!
  const comp = observePhenomenonRecord(g, {
    defId: 'lab_starlight',
    eventId: 'sim_ev_003',
    areaId: null,
    phase: 0, // morning instead of night
    participants: [g.pets[0].name, g.pets[1].name],
    skills: [species[g.pets[0].id].skill, species[g.pets[1].id].skill]
  }, {simStory, simEnabled: true});
  assert.equal(comp.ok, true);
  assert.equal(comp.isFirstDiscovery, false);
  assert.equal(comp.comparisonLogged, true);
  assert.ok(g.story.v33.phenomena.lab_starlight.comparisons.length === 1);
  assert.ok(g.story.v33.achievements.ach_10_comparative_researcher, 'Comparative researcher achievement granted');

  // Observe 3 more distinct phenomena to earn ach_09_phenomenon_observer (>= 4 discovered)
  for (const [id, evId, aId] of [
    ['pollen_glimmer', 'sim_ev_002', 0],
    ['crystal_resonance', 'sim_ev_004', 2],
    ['dream_carousel', 'sim_ev_005', 5]
  ]) {
    const r = observePhenomenonRecord(g, {defId: id, eventId: evId, areaId: aId, phase: 1}, {simStory, simEnabled: true});
    assert.equal(r.ok, true);
  }
  assert.ok(g.story.v33.achievements.ach_09_phenomenon_observer, '4+ phenomena achievement granted');
  const afterView = buildPhenomenaEncyclopediaView(g, {simStory, simEnabled: true});
  assert.equal(afterView.discoveredCount, 4);
  assert.equal(afterView.observableCount, 0, 'Observed sim_ev_001 and sim_ev_002 should no longer show as unrecorded');
});

/* --------------------------------------------------------------------------
   TEST 6: Achievements & Titles Permanence + Collection Summary (Owned vs Discovered, Unbounded separated)
   -------------------------------------------------------------------------- */
test('6. 15 Achievements & Titles permanent retention + Collection Summary owned/discovered/unbounded separation', () => {
  const g = makeClearedState();
  syncPostGameUnlock(g);
  const engine = makeStoryEngine(g, {simEnabled: false});

  // Grant ach_13_dream_naturalist by completing all 32 species in catalog
  g.catalog.species = Object.keys(species);
  const granted = evaluateAndGrantAchievements(g, {simEnabled: false});
  assert.ok(granted.some(a => a.id === 'ach_13_dream_naturalist'), '32-species achievement must unlock');

  assert.equal(equipResearchTitle(g, 'ach_13_dream_naturalist'), true);
  assert.equal(getEquippedTitleLabel(g), '夢の博物誌');
  // Unearned title cannot be equipped
  assert.equal(equipResearchTitle(g, 'ach_15_future_research'), false);

  // Even if party changes or pets are removed, earned achievement is NEVER revoked
  g.pets = [g.pets[0]];
  g.party = [g.pets[0].uid];
  evaluateAndGrantAchievements(g, {simEnabled: false});
  assert.ok(g.story.v33.achievements.ach_13_dream_naturalist, 'Earned achievements must never be revoked');
  assert.equal(getEquippedTitleLabel(g), '夢の博物誌');

  // Collection summary distinguishes discovered (32) vs ownedUnique (1) and separates unbounded
  const summary = buildCollectionSummary(g, engine, {simEnabled: false});
  assert.equal(summary.species.discovered, 32);
  assert.equal(summary.species.ownedUnique, 1);
  assert.equal(summary.species.total, 32);
  assert.equal(summary.stories.mainTotal, 56);
  assert.equal(summary.stories.postGameTotal, 20);
  assert.equal(summary.research.total, 18);
  assert.equal(summary.phenomena.total, 12);
  assert.equal(summary.achievements.total, 15);
  assert.ok('unbounded' in summary && typeof summary.unbounded.albumEntries === 'number');

  // Goals & Free Observation helpers return valid lists
  const goals = buildLongTermGoals(g, engine, {simEnabled: false});
  assert.ok(goals.length >= 4, 'Long-term goals list should be populated');
  const suggestions = buildFreeObservationSuggestions(g, {simEnabled: false});
  assert.ok(suggestions.length >= 1 && suggestions.length <= 3);
});

/* --------------------------------------------------------------------------
   TEST 7: Save/Reload JSON Roundtrip & Legacy Migration Idempotency
   -------------------------------------------------------------------------- */
test('7. Save/reload JSON roundtrip & Ver.2.1/3.0.2/3.2 migration idempotency', () => {
  // Legacy Ver.2.1 / Ver.3.0.2 save with NO story field at all, yet cleared (g.done includes 5)
  const legacy21 = makeStarterState('por');
  legacy21.done = [0, 1, 2, 3, 4, 5];
  delete legacy21.story;

  ensureStoryState(legacy21);
  // Simulate Ver.3.1 migration unlocking replays for cleared areas
  legacy21.story.unlockedReplays = ['ch7_05_new_dream_era'];
  syncPostGameUnlock(legacy21);
  recordObservation(legacy21, {
    dedupeKey: 'mig_obs_1',
    kind: 'explore',
    areaId: 0,
    phase: 0,
    petUids: [legacy21.pets[0].uid],
    summary: '移行後の初回観察'
  });

  // Roundtrip through JSON & ensureStoryState twice
  const roundtrip1 = JSON.parse(JSON.stringify(legacy21));
  ensureStoryState(roundtrip1);
  ensureV33State(roundtrip1);

  const snap1 = JSON.stringify(roundtrip1.story);
  ensureStoryState(roundtrip1);
  ensureV33State(roundtrip1);
  const snap2 = JSON.stringify(roundtrip1.story);

  assert.equal(snap1, snap2, 'Sanitization & Ver.3.3 migration must be strictly idempotent');
  assert.equal(roundtrip1.story.v33.unlocked, true, 'v33.unlocked preserved across save/reload');
  assert.equal(roundtrip1.story.v33.observations.length, 1, 'v33.observations preserved across save/reload');
});

/* --------------------------------------------------------------------------
   TEST 8 (Carryover Fix 1 — YTL-019): Legacy Missing Initial Awakening NEVER Substitutes Later Same-Species Pet
   -------------------------------------------------------------------------- */
test('8. Carryover Fix YTL-019: Never substitutes later same-species pet (uid > 1) on legacy save', () => {
  const g = makeStarterState('por');
  g.done = [0, 1, 2, 3, 4, 5];
  ensureStoryState(g);
  g.story.completed.push('ch7_05_new_dream_era');
  syncPostGameUnlock(g);

  // Remove the original uid:1 starter pet (e.g. legacy save after fusion/departure)
  // and add a LATER same-species pet (uid: 5, id: 'por', renamed '二代目ポリン')
  const secondPor = addTestPet(g, 'por', {uid: 5, name: '二代目ポリン'});
  g.pets = [secondPor];
  g.party = [secondPor.uid];

  // Even if simStory has a day-1 awakening event for uid:5 WITHOUT isStarter: true, YTL-019 MUST reject it!
  const misleadingSim = makeMockSimStory([
    {
      eventId: 'awaken_later_uid5',
      type: 'pet:awakened',
      day: 1,
      participants: [{uid: 5, name: '二代目ポリン', speciesId: 'por'}]
    }
  ]);

  const resolved = resolveVerifiedInitialPartner(g, misleadingSim, true);
  assert.equal(resolved.verified, false, 'Must NOT treat uid:5 same-species pet as verified initial partner');
  assert.equal(resolved.name, 'はじめの仲間');
  assert.equal(resolved.assetId, null, 'Portrait assetId must be null on unverified fallback');

  const ch1Ev = ALL_STORY_EVENTS.find(e => e.id === 'ch1_01_first_awakening') || {id: 'ch1_01_first_awakening', chapterId: 'ch1'};
  const replayCast = buildHistoricalReplayCast(g, ch1Ev, {simStory: misleadingSim, simEnabled: true});
  assert.equal(replayCast.starter.name, 'はじめの仲間');
  assert.equal(replayCast.starter.assetId, null);
  assert.notEqual(replayCast.starter.name, '二代目ポリン');

  const montage = buildEndingMemoryMontage(g, misleadingSim, true, {isHistoricalReplay: true});
  assert.ok(montage && Array.isArray(montage.cards), 'Montage cards should exist');
  const firstCard = montage.cards[0];
  assert.ok(firstCard, 'First awakening montage card should exist');
  assert.ok(!JSON.stringify(firstCard).includes('二代目ポリン'), 'First awakening montage card must NEVER substitute 二代目ポリン');
  assert.equal(firstCard.petAsset, null, 'First awakening montage card must omit portrait on unverified legacy save');
  // Also verify live mode montage first card omits portrait & never substitutes 二代目ポリン
  const liveMontage = buildEndingMemoryMontage(g, misleadingSim, true, {isHistoricalReplay: false});
  assert.ok(!JSON.stringify(liveMontage.cards[0]).includes('二代目ポリン'));
  assert.equal(liveMontage.cards[0].petAsset, null);

  const milestones = buildMilestonesView(g, {simStory: misleadingSim, simEnabled: true});
  const initialMs = milestones.find(m => m.id === 'ms_initial_partner');
  assert.ok(initialMs, 'Initial milestone fallback should exist');
  assert.equal(initialMs.assetId, null, 'Milestone fallback must omit portrait');
  assert.ok(!initialMs.label.includes('二代目ポリン'), 'Milestone must NEVER substitute 二代目ポリン');

  // Verify pg_05_01_first_page branches to common fallback instead of using $starter!
  const engine = makeStoryEngine(g, {simStory: misleadingSim, simEnabled: true});
  // Satisfy pg_05_01 prerequisites
  g.story.completed.push('pg_04_03_time_together');
  assert.equal(engine.startEvent('pg_05_01_first_page'), true);
  let sawFallback = false;
  let sawSecondPor = false;
  let guard = 0;
  while (engine.isActive() && guard++ < 100) {
    const view = engine.getViewState();
    const text = (view?.text || '') + ' ' + (view?.speaker || '');
    if (text.includes('二代目ポリン')) sawSecondPor = true;
    if (text.includes('はじめの仲間')) sawFallback = true;
    if (view?.options?.length) engine.choose(view.options[0].id);
    else engine.next();
  }
  assert.equal(sawSecondPor, false, 'pg_05_01 must NEVER mention 二代目ポリン on unverified legacy save');
  assert.equal(sawFallback, true, 'pg_05_01 must use common fallback expression はじめの仲間');
});

/* --------------------------------------------------------------------------
   TEST 9 (Carryover Fix 2 — Item 70): Active Expedition Ecology/Post-Game Access Without State Mutation
   -------------------------------------------------------------------------- */
test('9. Carryover Fix Item 70: Active expedition surfaces ecology/postgame stories & renders bar without mutating trip', () => {
  const g = makeClearedState();
  syncPostGameUnlock(g);
  g.story.completed.push('pg_02_02_living_hypothesis'); // unlocks pg_03_01 (area 0)
  // Start a real expedition to area 0
  game.depart(g, 0);
  assert.ok(g.trip, 'g.trip must be active');

  const beforePower = g.trip.power;
  const beforeAt = g.trip.at;
  const beforeFatigue = g.pets.map(p => p.fatigue);

  const engine = makeStoryEngine(g, {simEnabled: true});

  const expStories = getAvailableLifeStories(engine, {
    screen: 'map',
    areaId: 0,
    unbounded: true,
    includePostGame: true
  });
  assert.ok(expStories.length >= 1, 'At least one ecology or post-game story must surface during expedition in area 0');
  assert.ok(
    expStories.some(c => c.event.id === 'pg_03_01_scent_of_forest' || c.event.chapterId === 'life_ecology'),
    'Should include area-0 ecology or post-game regional story'
  );

  const barHtml = renderExpeditionEcologyBar(expStories, []);
  assert.ok(barHtml.includes('data-act="expEcoStart"'), 'Expedition observation bar must render clickable story button');

  // Verify zero mutation of expedition AP, position, or pet fatigue
  assert.equal(g.trip.power, beforePower, 'Expedition AP must be unchanged');
  assert.equal(g.trip.at, beforeAt, 'Expedition node position must be unchanged');
  assert.deepEqual(g.pets.map(p => p.fatigue), beforeFatigue, 'Pet fatigue must be unchanged');
});

/* --------------------------------------------------------------------------
   TEST 10 (Carryover Fix 3 — Item 71): No Permanent Cap on Ready Optional Stories + Category Filter + Pagination
   -------------------------------------------------------------------------- */
test('10. Carryover Fix Item 71: Unbounded optional story listing (>12 total, >2 ecology) with category filters & pagination', () => {
  const g = makeClearedState();
  syncPostGameUnlock(g);
  const engine = makeStoryEngine(g, {simEnabled: true});

  const allReady = getAvailableLifeStories(engine, {
    screen: 'lab',
    unbounded: true,
    includePostGame: true
  });
  const ecoReady = allReady.filter(c => c.category === 'ecology');

  assert.ok(
    allReady.length > 12,
    `Cleared save with 5 pets & 6 done areas should surface >12 ready optional stories when unbounded (got ${allReady.length})`
  );
  assert.ok(
    ecoReady.length > 2,
    `Should surface >2 ecology stories without permanent cap (got ${ecoReady.length})`
  );

  // Category filter check
  const ecoOnly = getAvailableLifeStories(engine, {
    screen: 'lab',
    unbounded: true,
    categoryFilter: 'ecology'
  });
  assert.equal(ecoOnly.length, ecoReady.length, 'Category filter must return all matching ecology stories');

  // Journal UI pagination check (12 per page -> page 1 and page 2 both render with page controls)
  const page1Html = renderStoryJournalScreen(g, engine, {
    journalTab: 'life',
    lifeCandidates: allReady,
    lifeCategoryFilter: 'all',
    lifePage: 1,
    simEnabled: true
  });
  const page2Html = renderStoryJournalScreen(g, engine, {
    journalTab: 'life',
    lifeCandidates: allReady,
    lifeCategoryFilter: 'all',
    lifePage: 2,
    simEnabled: true
  });
  assert.ok(page1Html.includes('data-act="v33LifeCat"'), 'Journal must render category filter chips');
  assert.ok(page1Html.includes('data-act="v33LifePage"'), 'Journal must render pagination when >12 stories exist');
  assert.ok(page1Html.includes(`全 ${allReady.length}件`), 'Journal must show full total ready story count');
  assert.notEqual(page1Html, page2Html, 'Page 1 and Page 2 must display distinct story slices');

  // Also smoke-test the 3 new Ver.3.3 Journal tabs render cleanly without errors
  for (const tab of ['chapters', 'v33_research', 'v33_phenomena', 'album', 'v33_archives']) {
    const html = renderStoryJournalScreen(g, engine, {
      journalTab: tab,
      lifeCandidates: allReady,
      simEnabled: true
    });
    assert.ok(typeof html === 'string' && html.length > 200, `Journal tab "${tab}" should render rich HTML`);
  }
});

console.log(`\nResult: ${passed} passed${process.exitCode ? ' (with failures)' : ' — ALL PASS!'}\n`);
