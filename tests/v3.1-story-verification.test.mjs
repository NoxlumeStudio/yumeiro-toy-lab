import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

import * as game from '../game.mjs';
import {areas, species, starters, craft, materials} from '../data.mjs';
import {regionalResearch} from '../research.mjs';
import {assets} from '../assets.mjs';
import {installed as FINAL_ART_FILES} from '../asset-files.mjs';
import {SimulationManager} from '../sim/simulation-manager.mjs';

import {
  MAIN_STORY_EVENTS,
  createMainStoryEngine
} from '../story/story-registry.mjs';
import {StoryEngine} from '../story/story-engine.mjs';
import {validateStoryEvents} from '../story/story-validator.mjs';
import {
  ensureStoryState,
  isStoryCompleted,
  isStoryReplayUnlocked,
  STORY_SAVE_VERSION
} from '../story/story-save.mjs';
import {evaluateCondition} from '../story/story-conditions.mjs';
import {resolveStoryCast, interpolateText} from '../story/story-cast.mjs';
import {
  CHAPTERS,
  CELESTIA_ARCHIVES,
  getChapterStatus
} from '../story/story-chapters.mjs';
import {storyAssetCatalog, resolveStoryVisual} from '../story/story-assets.mjs';
import {renderStoryOverlay, renderStoryJournalScreen} from '../story/story-ui.mjs';
import {V32_DEVELOPER_SAMPLES} from '../story/samples/v3.2-extensibility-samples.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

/* ==========================================================================
   TEST HARNESS UTILITIES
   ========================================================================== */

let passed = 0;
let failed = 0;

async function test(name, fn) {
  const start = Date.now();
  try {
    await fn();
    passed++;
    console.log(`PASS [${Date.now() - start}ms] ${name}`);
  } catch (err) {
    failed++;
    console.error(`FAIL [${Date.now() - start}ms] ${name}`);
    console.error('  ', err?.stack || err);
  }
}

function playToIdle(engine, {choiceMap = {}, maxSteps = 300} = {}) {
  const seenEvents = [];
  let guard = 0;
  while (engine.isActive() && guard < maxSteps) {
    guard++;
    const vs = engine.getViewState();
    if (vs.eventId && seenEvents[seenEvents.length - 1] !== vs.eventId) {
      seenEvents.push(vs.eventId);
    }
    assert.ok(!String(vs.text || '').includes('undefined'), `Text leaked "undefined" in ${vs.eventId}/${vs.stepId}: ${vs.text}`);
    assert.ok(!String(vs.text || '').includes('null'), `Text leaked "null" in ${vs.eventId}/${vs.stepId}: ${vs.text}`);
    assert.ok(!String(vs.speaker || '').includes('undefined'), `Speaker leaked "undefined" in ${vs.eventId}/${vs.stepId}`);

    const html = renderStoryOverlay(vs, {showBacklog: false});
    assert.ok(html.includes('story-overlay'), `Overlay HTML missing root class on ${vs.eventId}/${vs.stepId}`);
    assert.ok(!html.includes('>undefined<'), `Overlay HTML leaked undefined on ${vs.eventId}/${vs.stepId}`);

    if (vs.stepType === 'choice') {
      assert.ok(vs.options.length >= 2, `Choice ${vs.stepId} must have >=2 options`);
      const pick = choiceMap[vs.stepId] ?? choiceMap[vs.eventId] ?? vs.options[0].id;
      assert.equal(engine.choose(pick), true, `Failed to choose ${pick} on ${vs.eventId}/${vs.stepId}`);
    } else {
      assert.equal(engine.next(), true, `Failed to advance ${vs.eventId}/${vs.stepId}`);
    }
  }
  assert.ok(!engine.isActive(), `Engine failed to reach idle within ${maxSteps} steps (stuck on ${engine.activeEvent?.id}/${engine.currentStep?.id})`);
  return seenEvents;
}

function stockAllMaterials(g, qty = 30) {
  for (const id of Object.keys(materials)) {
    g.inv[id] = Math.max(g.inv[id] ?? 0, qty);
    if (!g.catalog.materials.includes(id)) g.catalog.materials.push(id);
  }
}

function ensurePartyCoversSkills(g, neededSkills) {
  const chosenUids = [];
  for (const sk of neededSkills) {
    let pet = g.pets.find(p => species[p.id]?.skill === sk);
    if (!pet) {
      const sp = Object.values(species).find(s => s.skill === sk);
      assert.ok(sp, `No species found with skill ${sk}`);
      pet = {
        uid: ++g.serial,
        id: sp.id,
        name: sp.name,
        bond: 12,
        xp: 56, // Lv.15 -> satisfies all stat minimums cleanly
        bonus: [5, 5, 5, 5, 5],
        fatigue: 0,
        trips: 2,
        legacyTrips: 0,
        uses: 2,
        history: []
      };
      g.pets.push(pet);
      if (!g.catalog.species.includes(sp.id)) g.catalog.species.push(sp.id);
    } else {
      pet.xp = Math.max(pet.xp, 56);
      pet.bonus = pet.bonus.map(v => Math.max(v, 5));
      pet.fatigue = 0;
    }
    if (!chosenUids.includes(pet.uid)) chosenUids.push(pet.uid);
  }
  for (const p of g.pets) {
    if (chosenUids.length >= 3) break;
    if (!chosenUids.includes(p.uid)) chosenUids.push(p.uid);
  }
  g.party = chosenUids.slice(0, 3);
}

function advancePhaseTo(g, targetPhase) {
  let guard = 0;
  while (game.phase(g) !== targetPhase && guard < 10) {
    g.tick++;
    guard++;
  }
}

function neighborsOf(areaId, nodeId) {
  const a = areas[areaId];
  const out = [];
  for (const [u, v] of a.edges) {
    if (u === nodeId) out.push(v);
    else if (v === nodeId) out.push(u);
  }
  return out;
}

function walkToNode(g, engine, areaId, targetNodeId, playedEvents) {
  const start = g.trip.at;
  if (start === targetNodeId) return;
  const visited = new Set([start]);
  const q = [[start]];
  let foundPath = null;
  while (q.length) {
    const curPath = q.shift();
    const cur = curPath[curPath.length - 1];
    if (cur === targetNodeId) {
      foundPath = curPath;
      break;
    }
    for (const nxt of neighborsOf(areaId, cur)) {
      if (visited.has(nxt)) continue;
      // Only traverse edges currently passable OR target itself
      const a = areas[areaId];
      const key1 = `${cur}:${nxt}`;
      const key2 = `${nxt}:${cur}`;
      const barrier = a.barriers?.[key1] ?? a.barriers?.[key2];
      if (barrier && !g.trip.cleared.includes(barrier)) continue;
      visited.add(nxt);
      q.push([...curPath, nxt]);
    }
  }
  assert.ok(foundPath, `No passable path in area ${areaId} from ${start} to ${targetNodeId} (cleared=${JSON.stringify(g.trip.cleared)})`);

  for (let i = 1; i < foundPath.length; i++) {
    const nextNode = foundPath[i];
    const reason = game.moveReason(g, nextNode);
    assert.equal(reason, '', `Cannot move to ${nextNode} in area ${areaId}: ${reason}`);
    assert.equal(game.move(g, nextNode), true, `game.move failed to ${nextNode}`);
    engine.evaluateTriggers({
      screen: 'map',
      trigger: 'move',
      triggerPayload: {areaId, nodeId: nextNode}
    });
    if (engine.isActive()) playedEvents.push(...playToIdle(engine));
  }
}

function doNodeAction(g, engine, sim, areaId, targetNodeId, playedEvents, {preferType = null, runAllResearch = true} = {}) {
  walkToNode(g, engine, areaId, targetNodeId, playedEvents);

  // Keep trip power & pet fatigue healthy during scripted test walk
  for (const uid of g.party) {
    const p = g.pets.find(x => x.uid === uid);
    if (p) p.fatigue = 0;
  }
  if (g.trip.power < 6) g.trip.power = g.trip.max;

  const execChoice = choice => {
    const res = game.exploreAction(g, choice.kind);
    assert.ok(res, `exploreAction(${choice.kind}) returned null at area ${areaId}/${targetNodeId} (reason=${game.actionReason(g, choice)})`);
    if (sim) sim.onGameEvent('explore', {areaId, result: res});
    engine.evaluateTriggers({
      screen: 'map',
      trigger: 'explore',
      triggerPayload: {areaId, result: res, choice}
    });
    if (engine.isActive()) playedEvents.push(...playToIdle(engine));
    return res;
  };

  let lastRes = null;
  let guard = 0;
  while (guard < 6) {
    guard++;
    const list = game.choices(g).filter(c => !game.actionReason(g, c));
    if (!list.length) break;

    if (preferType) {
      const picked = list.find(c => c.type === preferType);
      if (picked) {
        lastRes = execChoice(picked);
        break;
      }
    }

    // Prefer special regional research / survey / skill actions first
    const researchChoice = list.find(c => (c.records?.length > 0 || c.steps?.length > 0 || c.type === 'survey') && c.type !== 'repair');
    if (researchChoice) {
      lastRes = execChoice(researchChoice);
      if (!runAllResearch) break;
      // Keep power topped up between multiple steps on same node
      if (g.trip.power < 6) g.trip.power = g.trip.max;
      for (const uid of g.party) {
        const p = g.pets.find(x => x.uid === uid);
        if (p) p.fatigue = 0;
      }
      continue;
    }

    // Otherwise run main general/ability action once if node not yet cleared
    if (!g.trip.cleared.includes(targetNodeId)) {
      const mainChoice = list.find(c => c.type === 'ability') ?? list.find(c => c.type !== 'rest' && c.type !== 'repair') ?? list[0];
      if (mainChoice) {
        lastRes = execChoice(mainChoice);
      }
    }
    break;
  }
  return lastRes;
}

/* ==========================================================================
   1. STATIC VALIDATION & REGISTRY HYGIENE (Section 26-02)
   ========================================================================== */

await test('01. Static validation: all 56 Main Story events & 6 dev samples pass with 0 errors', () => {
  assert.equal(MAIN_STORY_EVENTS.length, 56, `Expected 56 Main Story events, got ${MAIN_STORY_EVENTS.length}`);
  assert.equal(CHAPTERS.length, 8, 'Expected 8 chapters');
  assert.equal(CELESTIA_ARCHIVES.length, 7, 'Expected 7 Celestia archive entries');

  assert.equal(MAIN_STORY_EVENTS.some(e => e.developerSampleOnly), false, 'Developer samples must NOT be in MAIN_STORY_EVENTS');
  assert.equal(V32_DEVELOPER_SAMPLES.length, 6, 'Expected 6 Ver.3.2 developer samples');
  assert.ok(V32_DEVELOPER_SAMPLES.every(e => e.developerSampleOnly === true));

  const mainReport = validateStoryEvents(MAIN_STORY_EVENTS);
  assert.equal(mainReport.ok, true, `Main story validation errors:\n${mainReport.errors.join('\n')}`);
  assert.equal(mainReport.errors.length, 0);

  const sampleReport = validateStoryEvents([...MAIN_STORY_EVENTS, ...V32_DEVELOPER_SAMPLES]);
  assert.equal(sampleReport.ok, true, `Sample validation errors:\n${sampleReport.errors.join('\n')}`);

  const expectedCounts = {ch0: 7, ch1: 6, ch2: 6, ch3: 7, ch4: 7, ch5: 8, ch6: 10, ch7: 5};
  for (const [chId, exp] of Object.entries(expectedCounts)) {
    const actual = MAIN_STORY_EVENTS.filter(e => e.chapterId === chId).length;
    assert.equal(actual, exp, `Chapter ${chId} expected ${exp} events, got ${actual}`);
  }
});

/* ==========================================================================
   2. ENGINE UNIT TESTS (Section 26-01)
   ========================================================================== */

await test('02. Engine unit tests: state machine, choices, skip-at-choice, fast-forward/auto, backlog, unknown condition', () => {
  const g = game.fresh();
  ensureStoryState(g);

  assert.equal(evaluateCondition({nonExistentKey: 123}, {g, storyState: g.story, simEnabled: false}), false);

  const bgmLog = [];
  const seLog = [];
  const engine = new StoryEngine({
    onBgm: t => bgmLog.push(t),
    onSe: s => seLog.push(s)
  });

  engine.registerEvents([{
    id: 'unit_test_ev',
    chapterId: 'ch0',
    order: 1,
    title: 'テスト会話',
    defaultBg: 'scene-lab',
    bgm: 'lab',
    allowedScreens: ['lab'],
    triggers: ['manual'],
    conditions: true,
    steps: [
      {id: 'u1', type: 'say', speaker: 'ティティ', text: '最初のセリフ。'},
      {id: 'u2', type: 'setFlag', key: 'unitVisited', value: true},
      {id: 'u3', type: 'choice', choiceKey: 'unit_branch', text: 'どちらにする？', options: [
        {id: 'opt_a', label: 'Aを選ぶ', goto: 'u_a', setFlag: {key: 'pickedOpt', value: 'A'}},
        {id: 'opt_b', label: 'Bを選ぶ', goto: 'u_b', setFlag: {key: 'pickedOpt', value: 'B'}}
      ]},
      {id: 'u_a', type: 'narrate', text: 'Aルートを通った。'},
      {id: 'u_a_end', type: 'goto', target: 'u_join'},
      {id: 'u_b', type: 'narrate', text: 'Bルートを通った。'},
      {id: 'u_join', type: 'observe', text: '合流地点。'},
      {id: 'u_end', type: 'end'}
    ]
  }]);
  engine.bindContext({g, simStory: null, simEnabled: false});

  assert.equal(engine.startEvent('unit_test_ev'), true);
  assert.equal(engine.status, 'playing');
  assert.equal(engine.startEvent('unit_test_ev'), false);

  assert.equal(engine.toggleAutoMode(), true);
  assert.equal(engine.autoMode, true);
  assert.equal(engine.toggleFastForward(), true);
  assert.equal(engine.fastForward, true);
  assert.equal(engine.autoMode, false);

  engine.skip({stopAtChoice: true});
  assert.equal(engine.status, 'awaiting_choice');
  assert.equal(engine.currentStep.id, 'u3');
  assert.equal(engine.autoMode, false);
  assert.equal(engine.fastForward, false);
  assert.equal(g.story.flags.unitVisited, true);

  assert.equal(engine.next(), false);

  assert.equal(engine.choose('opt_b'), true);
  assert.equal(g.story.choices.unit_branch, 'opt_b');
  assert.equal(g.story.flags.pickedOpt, 'B');
  assert.equal(engine.currentStep.id, 'u_b');

  assert.equal(engine.next(), true);
  assert.equal(engine.currentStep.id, 'u_join');
  assert.ok(engine.backlog.length >= 3);
  assert.equal(engine.next(), true);
  assert.equal(engine.isActive(), false);
  assert.equal(isStoryCompleted(g, 'unit_test_ev'), true);
  assert.ok(bgmLog.includes('lab'));
  assert.ok(seLog.includes('tap'));
});

/* ==========================================================================
   3. ALL 3 STARTERS PROLOGUE FLOW (Section 26-03)
   ========================================================================== */

for (const starterId of starters) {
  await test(`03-${starterId}. Starter "${starterId}" full Ch.0 prologue -> choose -> repair -> awaken -> lab`, () => {
    const g = game.fresh();
    const engine = createMainStoryEngine();
    engine.bindContext({g, simStory: null, simEnabled: false});

    engine.evaluateTriggers({screen: 'opening', trigger: 'opening'});
    const openingSeen = playToIdle(engine);
    assert.deepEqual(openingSeen, [
      'ch0_01_grandmothers_letter',
      'ch0_02_workshop_door',
      'ch0_03_three_sleeping_toys'
    ]);

    game.advanceOpening(g);
    game.advanceOpening(g);
    game.advanceOpening(g);
    assert.equal(g.stage, 'choose');

    game.choose(g, starterId);
    assert.equal(g.stage, 'tutorial');
    assert.equal(g.starter, starterId);
    assert.equal(g.toys.length, 1);

    engine.evaluateTriggers({screen: 'tutorial', trigger: 'chooseConfirm', triggerPayload: {starterId}});
    const beforeRepair = playToIdle(engine);
    assert.deepEqual(beforeRepair, ['ch0_04_before_first_repair']);

    const toyUid = g.toys[0].uid;
    assert.equal(game.repair(g, toyUid), true);
    const sp = species[starterId];
    const pet = game.awaken(g, toyUid, starterId, {...sp.cost});
    assert.ok(pet, `Awaken failed for starter ${starterId}`);
    assert.equal(g.stage, 'lab');
    assert.equal(g.pets.length, 1, 'Must never duplicate starter pet');

    engine.evaluateTriggers({screen: 'lab', trigger: 'awaken', triggerPayload: {isStarter: true, pet}});
    const seenTexts = [];
    const seenIds = [];
    let guard = 0;
    while (engine.isActive() && guard < 120) {
      guard++;
      const vs = engine.getViewState();
      if (seenIds[seenIds.length - 1] !== vs.eventId) seenIds.push(vs.eventId);
      seenTexts.push(vs.text);
      if (vs.stepType === 'choice') engine.choose(vs.options[0].id);
      else engine.next();
    }
    assert.deepEqual(seenIds, [
      'ch0_05_first_awakening',
      'ch0_06_workshop_new_life',
      'ch0_07_forest_investigation_lead'
    ]);
    assert.ok(seenTexts.join('\n').includes(sp.name), `Awakening text should include starter name ${sp.name}`);
    assert.equal(getChapterStatus(g, 'ch0'), 'completed');
    assert.equal(getChapterStatus(g, 'ch1'), 'active');
  });
}

/* ==========================================================================
   4. FULL 8-CHAPTER PLAYTHROUGH (PROVISIONAL CANCEL vs FORMAL CONFIRM)
      (Section 26-03 & 26-04)
   ========================================================================== */

async function runFullCampaign({simEnabled}) {
  const g = game.fresh();
  const sim = simEnabled ? new SimulationManager() : null;
  if (sim) {
    sim.bindGameState(g, 3101);
    sim.syncContext(g, 'lab');
  }
  const engine = createMainStoryEngine();
  engine.bindContext({g, simStory: sim ? sim.story : null, simEnabled});

  const playedEvents = [];

  // Ch.0
  engine.evaluateTriggers({screen: 'opening', trigger: 'opening'});
  playedEvents.push(...playToIdle(engine));
  game.advanceOpening(g);
  game.advanceOpening(g);
  game.advanceOpening(g);
  game.choose(g, 'por');
  engine.evaluateTriggers({screen: 'tutorial', trigger: 'chooseConfirm', triggerPayload: {starterId: 'por'}});
  playedEvents.push(...playToIdle(engine));
  assert.equal(game.repair(g, g.toys[0].uid), true);
  const starterPet = game.awaken(g, g.toys[0].uid, 'por', {...species.por.cost});
  if (sim) {
    sim.onGameEvent('awaken', {pet: starterPet});
    sim.syncContext(g, 'lab');
    sim.stepSimulation(60, 0.5);
  }
  engine.evaluateTriggers({screen: 'lab', trigger: 'awaken', triggerPayload: {isStarter: true, pet: starterPet}});
  playedEvents.push(...playToIdle(engine));

  // Stock materials & RP so all areas unlock sequentially after each area clears
  stockAllMaterials(g, 50);
  g.rp = 200;

  // Test Ch.1 PROVISIONAL REPAIR CANCELLATION via forced return!
  ensurePartyCoversSkills(g, ['発光', '歌唱', '飛行']);
  advancePhaseTo(g, 0);
  assert.equal(game.depart(g, 0), true);
  if (sim) sim.onGameEvent('depart', {areaId: 0});
  engine.evaluateTriggers({screen: 'map', trigger: 'depart', triggerPayload: {areaId: 0}});
  playedEvents.push(...playToIdle(engine));

  doNodeAction(g, engine, sim, 0, 'gather', playedEvents);
  doNodeAction(g, engine, sim, 0, 'dark', playedEvents);
  doNodeAction(g, engine, sim, 0, 'toy', playedEvents);
  doNodeAction(g, engine, sim, 0, 'wild', playedEvents);
  doNodeAction(g, engine, sim, 0, 'goal', playedEvents, {preferType: 'repair'});
  assert.equal(g.trip.goal, true, 'Provisional repair should be reserved on trip');
  assert.equal(g.done.includes(0), false, 'Area 0 must NOT be formally done before returnLab');
  assert.equal(isStoryCompleted(g, 'ch1_06_forest_restored'), false);

  const forcedRes = game.returnLab(g, true);
  assert.equal(forcedRes.forced, true);
  assert.equal(forcedRes.newGoal, false);
  assert.equal(g.done.includes(0), false, 'Forced return MUST cancel provisional repair');
  if (sim) sim.onGameEvent('returnLab', {result: forcedRes});
  engine.evaluateTriggers({screen: 'lab', trigger: 'returnLab', triggerPayload: {result: forcedRes}});
  assert.equal(engine.isActive(), false, 'Forced return MUST NOT fire ch1_06_forest_restored');
  assert.equal(isStoryCompleted(g, 'ch1_06_forest_restored'), false);

  // Now cleanly complete ALL 6 areas!
  const areaPlans = [
    {
      areaId: 0, phase: 0, skills: ['発光', '歌唱', '飛行'],
      visits: ['gather', 'dark', 'toy', 'wild', 'bridge'], repair: true
    },
    {
      areaId: 1, phase: 0, skills: ['飛行', '歌唱', '魔法操作'],
      visits: ['gather', 'bridge', 'rest', 'wild', 'toy'], repair: true
    },
    {
      areaId: 2, phase: 0, skills: ['発光', '魔法操作', '怪力'],
      visits: ['gather', 'wild', 'gate', 'toy', 'rest'], repair: true
    },
    {
      areaId: 3, phase: 0, skills: ['水泳', '歌唱', '発光'],
      visits: ['gather', 'dive', 'wild', 'toy', 'rest'], repair: true
    },
    {
      areaId: 4, phase: 2, skills: ['夢占い', '魔法操作', '発光'],
      visits: ['gather', 'gate', 'toy', 'wild'], repair: true
    },
    {
      areaId: 5, phase: 0, skills: ['怪力', '夢占い', '発光'],
      visits: ['gather', 'stage1', 'toy', 'wild', 'stage2'], repair: true
    }
  ];

  for (const plan of areaPlans) {
    stockAllMaterials(g, 50);
    ensurePartyCoversSkills(g, plan.skills);
    if (sim) {
      sim.syncContext(g, 'lab');
      sim.stepSimulation(60, 0.5);
    }
    advancePhaseTo(g, plan.phase);
    assert.equal(game.depart(g, plan.areaId), true, `Failed depart area ${plan.areaId}`);
    if (sim) sim.onGameEvent('depart', {areaId: plan.areaId});
    engine.evaluateTriggers({screen: 'map', trigger: 'depart', triggerPayload: {areaId: plan.areaId}});
    playedEvents.push(...playToIdle(engine));

    for (const nodeId of plan.visits) {
      doNodeAction(g, engine, sim, plan.areaId, nodeId, playedEvents);
    }

    // Ensure any research at goal node itself (e.g. survey/special research) runs before repair!
    doNodeAction(g, engine, sim, plan.areaId, 'goal', playedEvents, {runAllResearch: true});
    // Now perform formal repair reservation on goal node
    doNodeAction(g, engine, sim, plan.areaId, 'goal', playedEvents, {preferType: 'repair'});
    assert.equal(g.trip.goal, true, `Area ${plan.areaId} provisional repair should be reserved`);

    const ret = game.returnLab(g, false);
    assert.equal(ret.forced, false);
    assert.equal(ret.newGoal, true, `Area ${plan.areaId} returnLab must confirm newGoal`);
    if (plan.areaId === 5) assert.equal(ret.ending, true, 'Area 5 returnLab must set result.ending = true');
    if (sim) {
      sim.onGameEvent('returnLab', {result: ret});
      sim.syncContext(g, 'lab');
      sim.stepSimulation(40, 0.5);
    }
    engine.evaluateTriggers({screen: 'lab', trigger: 'returnLab', triggerPayload: {result: ret}});
    playedEvents.push(...playToIdle(engine));
  }

  for (const ch of CHAPTERS) {
    assert.equal(getChapterStatus(g, ch.id), 'completed', `Chapter ${ch.id} should be completed (simEnabled=${simEnabled})`);
  }

  const missingEvents = MAIN_STORY_EVENTS.filter(e => !isStoryCompleted(g, e.id)).map(e => e.id);
  assert.deepEqual(missingEvents, [], `Missing main story events (simEnabled=${simEnabled}): ${missingEvents.join(', ')}`);

  assert.ok(g.story.endingSnapshot && g.story.endingSnapshot.cards.length >= 3, 'Ending montage snapshot should have >=3 cards');

  const archives = engine.getUnlockedArchives();
  assert.equal(archives.filter(a => a.unlocked).length, 7, 'All 7 Celestia archives must unlock');

  // Verify post-game continuation still works (train, craft, depart)
  stockAllMaterials(g, 30);
  assert.equal(game.train(g, g.pets[0], 'feed', 'sugar'), true, 'Post-game train must work');
  assert.equal(game.craftItem(g, craft[0].out), true, 'Post-game craft must work');
  assert.equal(game.depart(g, 0), true, 'Post-game depart must work');
  const postRet = game.returnLab(g, false);
  assert.equal(postRet.forced, false);

  return {g, sim, engine, playedEvents};
}

let completedSimOnState = null;

await test('04. Full 8-chapter playthrough with simEnabled = true (56/56 events, provisional cancel, post-game)', async () => {
  completedSimOnState = await runFullCampaign({simEnabled: true});
  const integrity = completedSimOnState.sim.story.getEventIntegrityReport();
  assert.equal(integrity.totalBrokenRefsCount, 0, 'Life simulation event integrity must have 0 broken refs');
});

await test('05. Full 8-chapter playthrough with simEnabled = false (56/56 events & ending montage fallback)', async () => {
  const res = await runFullCampaign({simEnabled: false});
  assert.equal(res.g.story.endingSnapshot.simModeUsed, false);
  assert.ok(res.g.story.endingSnapshot.cards.length >= 3);
});

/* ==========================================================================
   6. CAST RESOLUTION EDGE CASES (Section 26-06)
   ========================================================================== */

await test('06. Cast resolution: evolved starter by uid, starter off-party, slot-2 skill helper, missing memory', () => {
  const g = game.fresh();
  game.advanceOpening(g);
  game.advanceOpening(g);
  game.advanceOpening(g);
  game.choose(g, 'por');
  game.repair(g, g.toys[0].uid);
  const starterPet = game.awaken(g, g.toys[0].uid, 'por', {...species.por.cost});
  // Evolved starter using real species ID ('por' -> 'pors')
  starterPet.history.push('por');
  starterPet.id = 'pors';
  starterPet.name = '星影ポルル';

  const helper1 = {uid: ++g.serial, id: 'pap', name: 'パピィ', bond: 5, xp: 8, bonus: [0,0,0,0,0], fatigue: 0, trips: 1, legacyTrips: 0, uses: 0, history: []};
  const helper2 = {uid: ++g.serial, id: 'mer', name: 'マリン', bond: 6, xp: 8, bonus: [0,0,0,0,0], fatigue: 0, trips: 1, legacyTrips: 0, uses: 0, history: []};
  const helper3 = {uid: ++g.serial, id: 'por', name: '二代目ポルル', bond: 3, xp: 0, bonus: [0,0,0,0,0], fatigue: 0, trips: 0, legacyTrips: 0, uses: 0, history: []};
  g.pets.push(helper1, helper2, helper3);
  g.party = [helper1.uid, helper2.uid, helper3.uid]; // starterPet is NOT in party!

  const cast = resolveStoryCast(g, {
    simStory: null,
    simEnabled: false,
    areaId: 3,
    preferredSkills: ['水泳'] // mer at party slot 2 has 水泳!
  });

  assert.equal(cast.starter.uid, starterPet.uid, 'Starter must track evolved individual by uid/history');
  assert.equal(cast.starter.name, '星影ポルル');
  assert.equal(cast.starter.evolved, true);
  assert.equal(cast.leader.uid, helper1.uid);
  assert.equal(cast.helper.uid, helper2.uid, 'Helper must prefer non-leader party member with required skill');

  const rendered = interpolateText('{{starter.name}} / {{leader.name}} / {{helper.name}} / {{wild.name}}', cast);
  assert.ok(!rendered.includes('undefined') && !rendered.includes('null'));
  assert.ok(rendered.includes('星影ポルル'));
  assert.ok(rendered.includes('マリン'));
});

/* ==========================================================================
   7. REPLAY ZERO-SIDE-EFFECT INVARIANT (Section 26-07)
   ========================================================================== */

await test('07. Replay mode zero-side-effect invariant: g & g.story & g.sim remain byte-for-byte identical', () => {
  const {g, sim, engine} = completedSimOnState;
  const beforeSnapshot = JSON.stringify(g);

  const replayTargets = [
    'ch0_05_first_awakening',
    'ch1_06_forest_restored',
    'ch5_06_titi_conflict',
    'ch6_08_titi_final_choice',
    'ch6_10_world_regeneration_climax',
    'ch7_02_memory_montage'
  ];

  for (const id of replayTargets) {
    assert.equal(engine.startReplay(id), true, `startReplay failed for ${id}`);
    assert.equal(engine.isReplay(), true);
    playToIdle(engine, {choiceMap: {ch5_conflict: 'balance', ch6_final_vow: 'grow'}});
  }

  assert.equal(engine.startReplay('ch0_01_grandmothers_letter'), true);
  assert.equal(engine.exitReplay(), true);
  assert.equal(engine.isActive(), false);

  const afterSnapshot = JSON.stringify(g);
  assert.equal(afterSnapshot, beforeSnapshot, 'Replay mode MUST NOT mutate any byte of g / g.story / g.sim');
  assert.equal(sim.story.getEventIntegrityReport().totalBrokenRefsCount, 0);
});

/* ==========================================================================
   8. MID-DIALOGUE SAVE & RESUME (Section 26-08)
   ========================================================================== */

await test('08. Mid-dialogue save & resume: saves activeSession stepId and resumes cleanly on reload', () => {
  const g = game.fresh();
  const engine1 = createMainStoryEngine();
  engine1.bindContext({g, simStory: null, simEnabled: false});

  engine1.evaluateTriggers({screen: 'opening', trigger: 'opening'});
  assert.equal(engine1.activeEvent.id, 'ch0_01_grandmothers_letter');
  engine1.next();
  engine1.next();
  const savedStepId = engine1.currentStep.id;
  assert.ok(savedStepId);
  assert.equal(g.story.activeSession.eventId, 'ch0_01_grandmothers_letter');
  assert.equal(g.story.activeSession.stepId, savedStepId);

  const serialized = JSON.stringify(g);
  const reloadedG = game.decode(serialized);
  ensureStoryState(reloadedG);
  assert.equal(reloadedG.story.activeSession.eventId, 'ch0_01_grandmothers_letter');
  assert.equal(reloadedG.story.activeSession.stepId, savedStepId);

  const engine2 = createMainStoryEngine();
  engine2.bindContext({g: reloadedG, simStory: null, simEnabled: false});
  assert.equal(engine2.resumeSavedSession(), true);
  assert.equal(engine2.activeEvent.id, 'ch0_01_grandmothers_letter');
  assert.equal(engine2.currentStep.id, savedStepId);

  const resumedEvents = playToIdle(engine2);
  assert.deepEqual(resumedEvents, [
    'ch0_01_grandmothers_letter',
    'ch0_02_workshop_door',
    'ch0_03_three_sleeping_toys'
  ]);
  assert.equal(reloadedG.story.activeSession, null);
});

/* ==========================================================================
   9. LEGACY SAVE MIGRATION TESTS & FIXTURE GENERATION (Section 26-08)
   ========================================================================== */

await test('09. Legacy save migration (Ver.2.1 / Ver.3.0.1 / Ver.3.0.2 / broken-ref / cleared): unlocks replay without faking completed', () => {
  const fixtureDir = path.join(ROOT, 'tests', 'fixtures');
  const v31FixtureDir = path.join(ROOT, 'tests', 'fixtures', 'v3.1-saves');
  fs.mkdirSync(v31FixtureDir, {recursive: true});

  const legacyCases = [
    {file: 'v2.1-legacy-save.json', expectedFrom: 'v2.1', useDecode: true},
    {file: 'v3.0.1-story-ready-save.json', expectedFrom: 'v3.0.1', useDecode: false},
    {file: 'v3.0.2-verified-story-save.json', expectedFrom: 'v3.0.2', useDecode: true},
    {file: 'v3.0.2-legacy-broken-refs-save.json', expectedFrom: 'v3.0.1', useDecode: true}
  ];

  for (const c of legacyCases) {
    const rawStr = fs.readFileSync(path.join(fixtureDir, c.file), 'utf8');
    const g = c.useDecode ? game.decode(rawStr) : JSON.parse(rawStr);
    const doneBefore = [...g.done];
    const petsBefore = g.pets.length;

    const st = ensureStoryState(g);
    assert.equal(st.version, STORY_SAVE_VERSION);
    assert.equal(st.migratedFrom, c.expectedFrom, `${c.file} migratedFrom mismatch`);
    assert.deepEqual(g.done, doneBefore, `${c.file} must not alter formal g.done`);
    assert.equal(g.pets.length, petsBefore, `${c.file} must not alter formal g.pets`);
    assert.equal(st.completed.length, 0, `${c.file} MUST NOT fake unread events as completed`);
    if (g.stage === 'lab' || g.pets.length > 0) {
      assert.ok(isStoryReplayUnlocked(g, 'ch0_01_grandmothers_letter'), `${c.file} should unlock Ch.0 replay`);
      assert.equal(isStoryCompleted(g, 'ch0_01_grandmothers_letter'), false);
    }

    const snap1 = JSON.stringify(g.story);
    ensureStoryState(g);
    assert.equal(JSON.stringify(g.story), snap1, `ensureStoryState must be idempotent for ${c.file}`);

    const engine = createMainStoryEngine();
    const sim = new SimulationManager();
    sim.bindGameState(g, 3109);
    engine.bindContext({g, simStory: sim.story, simEnabled: true});
    engine.evaluateTriggers({screen: 'lab', trigger: 'lab'});
    assert.equal(engine.isActive(), false, `Migrated save ${c.file} must not auto-spam Ch.0 opening on lab`);

    const journalHtml = renderStoryJournalScreen(g, engine);
    assert.ok(journalHtml.includes('研究日誌・物語の回想'));
    assert.ok(!journalHtml.includes('undefined'));
  }

  // Generate Ver.3.1 review save fixtures
  const clearedV302 = JSON.parse(JSON.stringify(completedSimOnState.g));
  delete clearedV302.story;
  const clearedPath = path.join(v31FixtureDir, 'save-v3.0.2-cleared-legacy.json');
  fs.writeFileSync(clearedPath, JSON.stringify(clearedV302, null, 2));

  const decodedCleared = game.decode(fs.readFileSync(clearedPath, 'utf8'));
  const clearedStory = ensureStoryState(decodedCleared);
  assert.equal(clearedStory.migratedFrom, 'v3.0.2');
  assert.equal(clearedStory.completed.length, 0, 'Cleared legacy save must not fake completed');
  assert.equal(clearedStory.unlockedReplays.length, 56, 'Cleared legacy save should unlock all 56 replays');
  assert.ok(isStoryReplayUnlocked(decodedCleared, 'ch7_05_new_dream_era'));

  const midG = game.fresh();
  const midEng = createMainStoryEngine();
  midEng.bindContext({g: midG, simStory: null, simEnabled: false});
  midEng.evaluateTriggers({screen: 'opening', trigger: 'opening'});
  midEng.next();
  fs.writeFileSync(path.join(v31FixtureDir, 'save-v3.1-mid-dialogue.json'), JSON.stringify(midG, null, 2));

  fs.writeFileSync(path.join(v31FixtureDir, 'save-v3.1-completed-ending.json'), JSON.stringify(completedSimOnState.g, null, 2));
});

/* ==========================================================================
   10. ASSET FALLBACK & 132 OFFICIAL ART PROTECTION (Section 26-09 & 27-09)
   ========================================================================== */

await test('10. Asset fallback & 132 official art protection + Ver.3.2 sample extensibility execution', () => {
  const artDir = path.join(ROOT, 'art', 'final');
  const diskWebps = fs.readdirSync(artDir).filter(f => f.endsWith('.webp')).sort();
  assert.equal(diskWebps.length, 132, `Expected exactly 132 official webp files in art/final/, got ${diskWebps.length}`);
  assert.equal(FINAL_ART_FILES.length, 132, 'FINAL_ART_FILES must remain untouched at 132');
  assert.ok(diskWebps.includes('event-opening.webp'));
  assert.ok(diskWebps.includes('event-discovery.webp'));
  assert.ok(diskWebps.includes('event-ending.webp'));

  const newAssets = Object.values(storyAssetCatalog);
  assert.equal(newAssets.length, 9, 'Expected 9 new Ver.3.1 story assets');
  assert.equal(newAssets.filter(a => a.priority === 'required').length, 4);
  assert.equal(newAssets.filter(a => a.priority === 'recommended').length, 4);
  assert.equal(newAssets.filter(a => a.priority === 'optional').length, 1);

  const failedAll = new Set(Object.keys(assets));
  for (const a of newAssets) {
    const normal = resolveStoryVisual(a.id);
    assert.equal(normal.found, true);
    assert.equal(normal.isPlaceholder, true);
    const failed = resolveStoryVisual(a.id, failedAll);
    assert.equal(failed.found, true);
    assert.equal(failed.mode, 'fallback-svg');
  }

  const sampleEngine = new StoryEngine();
  sampleEngine.registerEvents(V32_DEVELOPER_SAMPLES);
  const {g, sim} = completedSimOnState;
  sampleEngine.bindContext({g, simStory: sim.story, simEnabled: true});
  assert.equal(sampleEngine.startEvent('dev_sample_species_por', {mode: 'replay'}), true);
  playToIdle(sampleEngine);
  assert.equal(sampleEngine.startEvent('dev_sample_ecology_phenomenon', {mode: 'replay'}), true);
  playToIdle(sampleEngine);
});

/* ==========================================================================
   SUMMARY
   ========================================================================== */

console.log('\n========================================');
console.log(`Ver.3.1 Verification Summary: ${passed} passed, ${failed} failed (total ${passed + failed})`);
console.log('========================================');

if (failed > 0) {
  process.exit(1);
}
