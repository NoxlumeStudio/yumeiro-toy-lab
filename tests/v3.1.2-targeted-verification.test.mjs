import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

import {species} from '../data.mjs';
import {regionalResearch} from '../research.mjs';
import * as game from '../game.mjs';
import {SimulationManager} from '../sim/simulation-manager.mjs';
import {ensureSimState} from '../sim/simulation-save.mjs';
import {StoryEngine} from '../story/story-engine.mjs';
import {createMainStoryEngine} from '../story/story-registry.mjs';
import {
  ensureStoryState,
  recordAreaRestorationHistory,
  setStoryFlag
} from '../story/story-save.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const FIXTURE_DIR = path.join(ROOT, 'tests', 'fixtures', 'v3.1.1-saves');

let passed = 0;
let failed = 0;

function runTest(name, fn) {
  const t0 = Date.now();
  try {
    fn();
    const ms = Date.now() - t0;
    passed++;
    console.log(`PASS [${ms}ms] ${name}`);
  } catch (err) {
    const ms = Date.now() - t0;
    failed++;
    console.error(`FAIL [${ms}ms] ${name}\n  ${err?.stack || err}`);
  }
}

function makePet(g, id, name = null, bond = 40) {
  if (!Number.isInteger(g.serial)) g.serial = 0;
  const uid = ++g.serial;
  const pet = {
    uid,
    id,
    name: name || species[id].name,
    xp: 24,
    bond,
    bonus: [0, 0, 0, 0, 0],
    fatigue: 0,
    trips: 0,
    legacyTrips: 0,
    uses: 0,
    history: []
  };
  g.pets.push(pet);
  if (!g.catalog.species.includes(id)) g.catalog.species.push(id);
  return pet;
}

function markAreasDone(g, areaIds) {
  g.done = [...areaIds];
  for (const i of areaIds) {
    g.regions[i].records = regionalResearch[i].required.map(r => r.id);
    if (!g.catalog.areas.includes(i)) g.catalog.areas.push(i);
    if (g.visits[i] < 1) g.visits[i] = 1;
  }
}

function createLabGame({starter = 'por', extraSpecies = ['pap', 'mel']} = {}) {
  const g = game.fresh();
  g.stage = 'lab';
  g.starter = starter;
  const p0 = makePet(g, starter);
  const extras = extraSpecies.map(id => makePet(g, id));
  g.party = [p0.uid, ...extras.slice(0, 2).map(p => p.uid)];
  ensureSimState(g);
  ensureStoryState(g);
  return {g, starterPet: p0, extraPets: extras};
}

function drainCurrentEvent(engine, choiceOverrides = {}) {
  const seen = [];
  let safety = 0;
  while (engine.isActive() && safety < 150) {
    safety++;
    const vs = engine.getViewState();
    seen.push(vs);
    if (vs.stepType === 'choice') {
      const key = engine.currentStep.choiceKey || engine.currentStep.id;
      const pick = choiceOverrides[key] ?? vs.options[0].id;
      assert.equal(engine.choose(pick), true);
    } else {
      assert.equal(engine.next(), true);
    }
  }
  assert.ok(safety < 150, 'Infinite loop guard triggered');
  return seen;
}

/* ==========================================================================
   YTL-013 & YTL-016: Deferred autoStart:false Queue Validation & No Stranding
   ========================================================================== */

runTest('YTL-013/016-A. Deferred autoStart:false skips expired optional event & starts valid mandatory event immediately', () => {
  const {g} = createLabGame();
  setStoryFlag(g, 'optCond', true);

  const engine = new StoryEngine();
  engine.registerEvents([
    {
      id: 'ev_opt_deferred',
      chapterId: 'ch1',
      order: 1,
      title: '任意イベント（失効予定）',
      required: false,
      priority: 60,
      allowedScreens: ['lab'],
      triggers: ['screen'],
      conditions: {flagSet: 'optCond'},
      steps: [{id: 's1', type: 'narrate', text: '任意イベント本文'}, {id: 's2', type: 'end'}]
    },
    {
      id: 'ev_mandatory_milestone',
      chapterId: 'ch1',
      order: 2,
      title: '必須マイルストーン',
      required: true,
      priority: 90,
      allowedScreens: ['lab'],
      triggers: ['returnLab'],
      conditions: {justRestoredArea: 0},
      steps: [{id: 'm1', type: 'narrate', text: '必須イベント本文'}, {id: 'm2', type: 'end'}]
    }
  ]);
  engine.bindContext({g, simStory: null, simEnabled: false, screen: 'lab'});

  // 1) Queue optional event with autoStart: false
  const matchedOpt = engine.evaluateTriggers({screen: 'lab', trigger: 'screen', autoStart: false});
  assert.equal(matchedOpt?.id, 'ev_opt_deferred');
  assert.equal(engine.isActive(), false);
  assert.equal(engine.queue.length, 1);

  // 2) Duplicate autoStart: false call must NOT duplicate queue entry
  const dupOpt = engine.evaluateTriggers({screen: 'lab', trigger: 'screen', autoStart: false});
  assert.equal(dupOpt, null);
  assert.equal(engine.queue.length, 1);

  // 3) Condition for optional event expires BEFORE autoStart is released!
  setStoryFlag(g, 'optCond', false);

  // 4) Trigger mandatory milestone with autoStart: true
  //    MUST discard expired ev_opt_deferred and start ev_mandatory_milestone immediately!
  const started = engine.evaluateTriggers({
    screen: 'lab',
    trigger: 'returnLab',
    triggerPayload: {areaId: 0, result: {newGoal: true, ending: false, a: {id: 0}}},
    autoStart: true
  });
  assert.equal(started, true, 'Expected valid mandatory event to start');
  assert.equal(engine.activeEvent?.id, 'ev_mandatory_milestone', 'Must skip expired optional event and start mandatory event');

  drainCurrentEvent(engine);
  assert.equal(engine.isActive(), false);
  assert.equal(engine.queue.length, 0);
  assert.equal(g.story.completed.includes('ev_opt_deferred'), false, 'Expired optional event must NEVER complete');
  assert.equal(g.story.completed.includes('ev_mandatory_milestone'), true, 'Mandatory event must complete');
});

runTest('YTL-013/016-B. Deferred mandatory event does NOT strand when autoStart hold releases with zero new matches', () => {
  const {g} = createLabGame();
  setStoryFlag(g, 'tempFlag', true);

  const engine = new StoryEngine();
  engine.registerEvents([
    {
      id: 'ev_opt_stale',
      chapterId: 'ch1',
      order: 1,
      title: '失効する任意イベント',
      required: false,
      priority: 60,
      allowedScreens: ['lab'],
      triggers: ['screen'],
      conditions: {flagSet: 'tempFlag'},
      steps: [{id: 'o1', type: 'narrate', text: 'stale'}, {id: 'o2', type: 'end'}]
    },
    {
      id: 'ev_req_deferred',
      chapterId: 'ch1',
      order: 2,
      title: '保留された必須イベント',
      required: true,
      priority: 90,
      allowedScreens: ['lab'],
      triggers: ['returnLab'],
      conditions: {justRestoredArea: 0},
      steps: [{id: 'r1', type: 'narrate', text: 'mandatory'}, {id: 'r2', type: 'end'}]
    }
  ]);
  engine.bindContext({g, simStory: null, simEnabled: false, screen: 'lab'});

  // Queue both with autoStart: false
  engine.evaluateTriggers({screen: 'lab', trigger: 'screen', autoStart: false});
  engine.evaluateTriggers({
    screen: 'lab',
    trigger: 'returnLab',
    triggerPayload: {areaId: 0, result: {newGoal: true, ending: false, a: {id: 0}}},
    autoStart: false
  });
  assert.equal(engine.queue.length, 2);
  assert.equal(engine.isActive(), false);

  // Expire optional event
  setStoryFlag(g, 'tempFlag', false);

  // Release autoStart hold via regular screen check (where findMatchingEvents returns []!)
  const released = engine.evaluateTriggers({screen: 'lab', trigger: 'screen', autoStart: true});
  assert.equal(released, true, 'Releasing autoStart hold MUST drain valid queued mandatory event even when matches=[]');
  assert.equal(engine.activeEvent?.id, 'ev_req_deferred');
  drainCurrentEvent(engine);
  assert.equal(g.story.completed.includes('ev_opt_stale'), false);
  assert.equal(g.story.completed.includes('ev_req_deferred'), true);
  assert.equal(engine.queue.length, 0);

  // Also verify flushQueue() works identically for a deferred valid mandatory event
  const {g: g2} = createLabGame();
  const eng2 = new StoryEngine();
  eng2.registerEvents([
    {
      id: 'ev_req_flush',
      chapterId: 'ch1',
      order: 1,
      title: '保留解除用必須イベント',
      required: true,
      priority: 90,
      allowedScreens: ['lab'],
      triggers: ['returnLab'],
      conditions: {justRestoredArea: 1},
      steps: [{id: 'f1', type: 'narrate', text: 'flush ok'}, {id: 'f2', type: 'end'}]
    }
  ]);
  eng2.bindContext({g: g2, simStory: null, simEnabled: false, screen: 'lab'});
  eng2.evaluateTriggers({
    screen: 'lab',
    trigger: 'returnLab',
    triggerPayload: {areaId: 1, result: {newGoal: true, ending: false, a: {id: 1}}},
    autoStart: false
  });
  assert.equal(eng2.isActive(), false);
  assert.equal(eng2.queue.length, 1);

  assert.equal(eng2.flushQueue({screen: 'lab'}), true);
  assert.equal(eng2.activeEvent?.id, 'ev_req_flush');
  drainCurrentEvent(eng2);
  assert.equal(g2.story.completed.includes('ev_req_flush'), true);
});

runTest('YTL-013/016-C. Confirmed mandatory returnLab milestone defers safely off-screen & starts on lab; save/resume preserves contract', () => {
  const {g} = createLabGame();
  const engine = new StoryEngine();
  engine.registerEvents([
    {
      id: 'ev_active_intro',
      chapterId: 'ch1',
      order: 1,
      title: '先行イベント',
      required: true,
      priority: 95,
      allowedScreens: ['lab'],
      triggers: ['screen'],
      conditions: null,
      steps: [{id: 'a1', type: 'narrate', text: 'step1'}, {id: 'a2', type: 'narrate', text: 'step2'}, {id: 'a3', type: 'end'}]
    },
    {
      id: 'ev_map_opt',
      chapterId: 'ch1',
      order: 2,
      title: '探索中任意イベント',
      required: false,
      priority: 60,
      allowedScreens: ['map'],
      triggers: ['explore'],
      conditions: {onTrip: true},
      steps: [{id: 'o1', type: 'narrate', text: 'map opt'}, {id: 'o2', type: 'end'}]
    },
    {
      id: 'ev_return_req',
      chapterId: 'ch1',
      order: 3,
      title: '帰還必須イベント',
      required: true,
      priority: 90,
      allowedScreens: ['lab'],
      triggers: ['returnLab'],
      conditions: {justRestoredArea: 0},
      steps: [{id: 'r1', type: 'narrate', text: 'restored!'}, {id: 'r2', type: 'end'}]
    }
  ]);
  engine.bindContext({g, simStory: null, simEnabled: false, screen: 'lab'});

  // Queue confirmed mandatory returnLab milestone with autoStart: false
  engine.evaluateTriggers({
    screen: 'lab',
    trigger: 'returnLab',
    triggerPayload: {areaId: 0, result: {newGoal: true, ending: false, a: {id: 0}}},
    autoStart: false
  });
  assert.equal(engine.queue.length, 1);

  // Player momentarily checks journal screen -> mandatory returnLab event MUST NOT start on journal AND MUST NOT be dropped!
  const onJournal = engine.evaluateTriggers({screen: 'journal', trigger: 'screen', autoStart: true});
  assert.equal(onJournal, null);
  assert.equal(engine.isActive(), false);
  assert.equal(engine.queue.length, 1, 'Confirmed mandatory returnLab milestone must stay deferred when off-screen');

  // Returning to lab starts the deferred mandatory milestone cleanly!
  const onLab = engine.evaluateTriggers({screen: 'lab', trigger: 'returnLab', autoStart: true});
  assert.equal(onLab, true);
  assert.equal(engine.activeEvent?.id, 'ev_return_req');
  drainCurrentEvent(engine);
  assert.equal(g.story.completed.includes('ev_return_req'), true);

  // Verify resumeSavedSession drains valid queued mandatory event even if activeSession.eventId was already completed
  const {g: gSave} = createLabGame();
  const engSave = new StoryEngine();
  engSave.registerEvents(engine.getAllEvents());
  engSave.bindContext({g: gSave, simStory: null, simEnabled: false, screen: 'lab'});
  gSave.story.completed.push('ev_active_intro');
  gSave.story.activeSession = {
    eventId: 'ev_active_intro',
    stepId: 'a1',
    stepIndex: 0,
    screen: 'lab',
    queue: [
      {eventId: 'ev_map_opt', screen: 'map', trigger: 'explore', triggerPayload: null, isChain: false},
      {eventId: 'ev_return_req', screen: 'lab', trigger: 'returnLab', triggerPayload: {areaId: 0, result: {newGoal: true, ending: false, a: {id: 0}}}, isChain: false}
    ]
  };
  assert.equal(engSave.resumeSavedSession(), true);
  assert.equal(engSave.activeEvent?.id, 'ev_return_req', 'resumeSavedSession must skip expired map event and start valid queued mandatory event');
  drainCurrentEvent(engSave);
  assert.equal(gSave.story.completed.includes('ev_map_opt'), false);
  assert.equal(gSave.story.completed.includes('ev_return_req'), true);
});

/* ==========================================================================
   YTL-014: Legacy Cleared Save Historical Replay Isolation (Rename/Evolution/Party)
   ========================================================================== */

runTest('YTL-014-Legacy-A. Ver.2.1 legacy cleared save replay is 100% immune to rename, evolution, and party swap (zero side effects)', () => {
  const {g, starterPet, extraPets} = createLabGame({starter: 'por', extraSpecies: ['pap', 'mel']});
  const noa = makePet(g, 'noa');
  const ber = makePet(g, 'ber');
  const lun = makePet(g, 'lun');
  markAreasDone(g, [0, 1, 2, 3, 4, 5]);
  // Legacy Ver.2.1 save (no g.story, no g.sim)
  delete g.story;
  delete g.sim;
  ensureStoryState(g);

  const replayTargets = [
    'ch0_05_first_awakening',
    'ch4_04_symbiosis_research',
    'ch6_09_mainspring_reserved',
    'ch7_01_world_regenerated',
    'ch7_02_memory_montage'
  ];

  function captureReplaySnapshot(state) {
    const eng = createMainStoryEngine();
    eng.bindContext({g: state, simStory: null, simEnabled: false, screen: 'story'});
    const out = {};
    for (const id of replayTargets) {
      const beforeJson = JSON.stringify(state);
      assert.equal(eng.startReplay(id), true, `Expected legacy replay unlocked for ${id}`);
      const views = drainCurrentEvent(eng);
      assert.equal(JSON.stringify(state), beforeJson, `Replay of ${id} must NOT mutate save state`);
      out[id] = views.map(v => ({
        stepId: v.stepId,
        text: v.text,
        petLeft: v.visual.petLeft,
        petRight: v.visual.petRight,
        montage: v.montage
      }));
    }
    return out;
  }

  // Capture BEFORE rename / evolution / party swap
  const before = captureReplaySnapshot(g);

  // Heavily mutate live pets: rename starter & allies, evolve starter por -> pors, swap g.party completely!
  starterPet.name = '改名スターター';
  starterPet.history = ['por'];
  starterPet.id = 'pors';
  if (!g.catalog.species.includes('pors')) g.catalog.species.push('pors');
  if (!g.catalog.evolution.includes('pors')) g.catalog.evolution.push('pors');
  extraPets[0].name = '改名パピュロン';
  extraPets[1].name = '改名メロロ';
  g.party = [noa.uid, ber.uid, lun.uid];

  // Capture AFTER rename / evolution / party swap
  const after = captureReplaySnapshot(g);

  // 1) Byte-for-byte historical stability before vs after!
  assert.deepEqual(after, before, 'Legacy cleared save replay MUST be identical before & after rename/evolution/party swap');

  // 2) Zero leak of current renamed names, evolved species name, or evolved portrait anywhere!
  const serializedAfter = JSON.stringify(after);
  for (const forbidden of ['改名スターター', '改名パピュロン', '改名メロロ', 'ポルラステラ', 'species-pors', 'ベリーチェ', 'ルナリエ']) {
    assert.equal(serializedAfter.includes(forbidden), false, `Legacy replay leaked current pet info: ${forbidden}`);
  }

  // 3) Check ch7_01_world_regenerated & ch7_02_memory_montage specific historical isolation
  const ch701Step = after['ch7_01_world_regenerated'].find(s => s.stepId === 'c7_01_por');
  assert.ok(ch701Step);
  assert.ok(ch701Step.text.includes('はじめの仲間'), `Expected common expression in ch7_01_world_regenerated, got: ${ch701Step.text}`);
  assert.equal(ch701Step.petRight, null, 'ch7_01_world_regenerated must omit uncertain starter portrait on legacy save');

  const montage = after['ch7_02_memory_montage'].find(s => s.montage)?.montage;
  assert.ok(montage && montage.cards.length >= 3);
  assert.equal(montage.cards.find(c => c.id === 'mem_evolution'), undefined, 'Post-clear evolution must NOT appear in legacy montage');
  assert.equal(montage.cards.find(c => c.id === 'mem_first_awakening').petAsset, 'species-por', 'First awakening uses immutable original starter species, never evolved species-pors');
  assert.equal(montage.cards.find(c => c.id === 'mem_forest_and_regions').petAsset, null, 'Uncertain area-0 portrait must be omitted');
  assert.equal(montage.cards.find(c => c.id === 'mem_final_party').petAsset, null, 'Uncertain final-party portrait must be omitted');

  // 4) Prohibited: replay must NOT write current pet info into eventHistory / areaHistory / endingSnapshot!
  assert.deepEqual(g.story.eventHistory, {});
  assert.deepEqual(g.story.areaHistory, {});
  assert.equal(g.story.endingSnapshot, null);
});

runTest('YTL-014-Legacy-B. Ver.3.0.2 legacy save with live social + recorded persistent events uses recorded history & blocks post-clear leaks', () => {
  const {g, starterPet, extraPets} = createLabGame({starter: 'por', extraSpecies: ['mel', 'noa']});
  const melPet = extraPets[0];
  const noaPet = extraPets[1];
  markAreasDone(g, [0, 1, 2, 3, 4, 5]);
  delete g.story;

  // Record authentic historical Ver.3.0.2 persistent events (awakening + area 5 restoration at simTime=500)
  g.sim.events.items = [
    {
      eventId: 'pe_awaken_1',
      type: 'pet:awakened',
      day: 1,
      phase: 0,
      simTime: 10,
      scope: 'formal',
      participants: [{uid: starterPet.uid, speciesId: 'por', name: 'ポルル', role: 'initiator'}],
      outcome: {speciesId: 'por', speciesName: 'ポルル'},
      summary: 'ポルルが目を覚ました'
    },
    {
      eventId: 'pe_restore_5',
      type: 'region:restored',
      day: 12,
      phase: 1,
      simTime: 500,
      scope: 'region',
      areaId: 5,
      participants: [
        {uid: starterPet.uid, speciesId: 'por', name: 'ポルル', role: 'leader'},
        {uid: melPet.uid, speciesId: 'mel', name: 'メロロ', role: 'member'},
        {uid: noaPet.uid, speciesId: 'noa', name: 'ノワリル', role: 'member'}
      ],
      summary: '忘れられた夢の遊園地を修復した'
    }
  ];

  // Add live high-affinity social edge (has NO historical name/species snapshot!)
  const skey = `${Math.min(starterPet.uid, melPet.uid)}:${Math.max(starterPet.uid, melPet.uid)}`;
  g.sim.social[skey] = {
    a: Math.min(starterPet.uid, melPet.uid),
    b: Math.max(starterPet.uid, melPet.uid),
    affinity: 75,
    trust: 70,
    comfort: 70,
    playSynergy: 70,
    interactions: 40,
    sharedPlay: 12,
    sharedRest: 8,
    sharedTrips: 3,
    sharedPhenomena: 1,
    sharedObserve: 4,
    compatibility: 0.8,
    lastTick: 500,
    lastKind: 'play',
    recentKinds: ['play'],
    biasAtoB: 10,
    biasBtoA: 10
  };

  ensureStoryState(g);
  const sim = new SimulationManager();
  sim.bindGameState(g);

  function captureWithSim() {
    const eng = createMainStoryEngine();
    eng.bindContext({g, simStory: sim.story, simEnabled: true, screen: 'story'});
    const out = {};
    for (const id of ['ch0_05_first_awakening', 'ch4_04_symbiosis_research', 'ch7_02_memory_montage']) {
      const snapBefore = JSON.stringify(g);
      assert.equal(eng.startReplay(id), true);
      out[id] = drainCurrentEvent(eng).map(v => ({stepId: v.stepId, text: v.text, petRight: v.visual.petRight, montage: v.montage}));
      assert.equal(JSON.stringify(g), snapBefore, `Zero side effects during sim replay of ${id}`);
    }
    return out;
  }

  const before = captureWithSim();

  // Post-clear mutations: rename & evolve starter, rename mel, add post-clear pet:evolved event at simTime=999
  starterPet.name = 'クリア後改名';
  starterPet.history = ['por'];
  starterPet.id = 'pors';
  melPet.name = 'クリア後メロ改名';
  g.sim.events.items.push({
    eventId: 'pe_evolve_post',
    type: 'pet:evolved',
    day: 20,
    phase: 0,
    simTime: 999,
    scope: 'formal',
    participants: [{uid: starterPet.uid, speciesId: 'pors', name: 'クリア後改名', role: 'initiator'}],
    outcome: {newSpeciesId: 'pors', newSpeciesName: 'ポルラステラ'},
    summary: 'クリア後に進化した'
  });

  const after = captureWithSim();
  assert.deepEqual(after, before, 'Ver.3.0.2 legacy replay must stay identical across post-clear rename & evolution');

  const dump = JSON.stringify(after);
  for (const forbidden of ['クリア後改名', 'クリア後メロ改名', 'species-pors', 'ポルラステラ']) {
    assert.equal(dump.includes(forbidden), false, `Must NOT leak post-clear info: ${forbidden}`);
  }

  // Recorded historical area-5 participants from region:restored ARE used cleanly!
  const finalCard = after['ch7_02_memory_montage'].find(s => s.montage).montage.cards.find(c => c.id === 'mem_final_party');
  assert.ok(finalCard.caption.includes('ポルル、メロロ、ノワリル'));
  assert.equal(finalCard.petAsset, 'species-por');
  assert.equal(finalCard.secondPetAsset, 'species-mel');

  // Ch.4 legacy replay uses common note instead of leaking live renamed friendship pair
  const ch4StepIds = after['ch4_04_symbiosis_research'].map(s => s.stepId);
  assert.ok(ch4StepIds.includes('c4_04_common_note'));
  assert.equal(ch4StepIds.includes('c4_04_friend'), false);
});

runTest('YTL-014-NewRecord. Ver.3.1.1+ live-completed save replay preserves saved snapshots after rename, evolution & reload', () => {
  const {g, starterPet, extraPets} = createLabGame({starter: 'por', extraSpecies: ['mel', 'noa']});
  const melPet = extraPets[0];
  const noaPet = extraPets[1];
  const lunPet = makePet(g, 'lun');
  markAreasDone(g, [0, 1, 2, 3, 4, 5]);
  g.party = [starterPet.uid, melPet.uid, noaPet.uid];

  recordAreaRestorationHistory(g, {
    areaId: 5,
    repairUserUid: noaPet.uid,
    tripPartyUids: [starterPet.uid, melPet.uid, noaPet.uid]
  });

  const eng = createMainStoryEngine();
  eng.bindContext({g, simStory: null, simEnabled: false, screen: 'lab'});
  eng.startEvent('ch7_01_world_regenerated', {mode: 'live'});
  const liveChain = drainCurrentEvent(eng);
  const live701 = liveChain.filter(v => v.eventId === 'ch7_01_world_regenerated');
  const live702 = liveChain.filter(v => v.eventId === 'ch7_02_memory_montage');
  assert.ok(live701.length >= 2);
  assert.ok(live702.length >= 1);

  // Mutate live state + reload via strict game.decode
  starterPet.name = 'リネーム後進化';
  starterPet.history = ['por'];
  starterPet.id = 'pors';
  if (!g.catalog.species.includes('pors')) g.catalog.species.push('pors');
  if (!g.catalog.evolution.includes('pors')) g.catalog.evolution.push('pors');
  g.party = [lunPet.uid];

  const reloaded = game.decode(JSON.stringify(g));
  ensureStoryState(reloaded);

  const repEng = createMainStoryEngine();
  repEng.bindContext({g: reloaded, simStory: null, simEnabled: false, screen: 'story'});
  assert.equal(repEng.startReplay('ch7_01_world_regenerated'), true);
  const rep701 = drainCurrentEvent(repEng);
  assert.deepEqual(rep701.map(v => v.text), live701.map(v => v.text));
  assert.equal(rep701.find(v => v.stepId === 'c7_01_por').visual.petRight?.asset, 'species-por');

  assert.equal(repEng.startReplay('ch7_02_memory_montage'), true);
  const rep702 = drainCurrentEvent(repEng);
  assert.deepEqual(
    rep702.find(v => v.stepType === 'memoryMontage').montage,
    live702.find(v => v.stepType === 'memoryMontage').montage
  );
});

/* ==========================================================================
   YTL-017: Official Verification Save Fixtures Load Strictly via game.decode
   ========================================================================== */

runTest('YTL-017. Official ytl010-repair-noaril-save.json & all v3.1.1 fixtures pass strict game.decode with full formal records', () => {
  const targetFixtures = [
    'ytl010-repair-noaril-save.json',
    'ytl011-friendship-70.3-save.json',
    'ytl014-legacy-cleared-party-changed-save.json'
  ];
  for (const name of targetFixtures) {
    const filePath = path.join(FIXTURE_DIR, name);
    assert.ok(fs.existsSync(filePath), `Fixture missing: ${filePath}`);
    const raw = fs.readFileSync(filePath, 'utf8');
    const decoded = game.decode(raw);
    assert.ok(decoded && decoded.stage === 'lab', `Failed strict decode for ${name}`);
    for (const areaId of decoded.done) {
      for (const req of regionalResearch[areaId].required) {
        assert.ok(
          decoded.regions[areaId].records.includes(req.id),
          `${name}: area ${areaId} missing formal research record ${req.id}`
        );
      }
    }
  }

  // Verify YTL-010 fixture retains ノワリル repair history
  const ytl010 = game.decode(fs.readFileSync(path.join(FIXTURE_DIR, 'ytl010-repair-noaril-save.json'), 'utf8'));
  ensureStoryState(ytl010);
  assert.equal(ytl010.story.areaHistory['5'].repairUser.name, 'ノワリル');
  assert.equal(ytl010.story.areaHistory['5'].repairUser.id, 'noa');
});

console.log('========================================');
console.log(`Ver.3.1.2 Targeted Verification Summary: ${passed} passed, ${failed} failed (total ${passed + failed})`);
console.log('========================================');
if (failed > 0) process.exit(1);
