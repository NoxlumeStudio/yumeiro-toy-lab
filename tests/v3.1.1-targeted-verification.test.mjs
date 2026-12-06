import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

import {areas, species} from '../data.mjs';
import {regionalResearch} from '../research.mjs';
import * as game from '../game.mjs';
import {SimulationManager} from '../sim/simulation-manager.mjs';
import {ensureSimState} from '../sim/simulation-save.mjs';
import {StoryEngine} from '../story/story-engine.mjs';
import {createMainStoryEngine, MAIN_STORY_EVENTS} from '../story/story-registry.mjs';
import {validateStoryEvents} from '../story/story-validator.mjs';
import {evaluateCondition} from '../story/story-conditions.mjs';
import {
  ensureStoryState,
  recordAreaRestorationHistory
} from '../story/story-save.mjs';
import {
  buildEndingMemoryMontage,
  findBestFriendshipPair,
  findLatestVerifiedPhenomenon
} from '../story/story-cast.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const FIXTURE_DIR = path.join(ROOT, 'tests', 'fixtures', 'v3.1.1-saves');
fs.mkdirSync(FIXTURE_DIR, {recursive: true});

let passed = 0;
let failed = 0;
const results = [];

function runTest(name, fn) {
  const t0 = Date.now();
  try {
    fn();
    const ms = Date.now() - t0;
    passed++;
    results.push({name, status: 'PASS', ms});
    console.log(`PASS [${ms}ms] ${name}`);
  } catch (err) {
    const ms = Date.now() - t0;
    failed++;
    results.push({name, status: 'FAIL', ms, error: err?.stack || String(err)});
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
  const seenSteps = [];
  let safety = 0;
  while (engine.isActive() && safety < 150) {
    safety++;
    const vs = engine.getViewState();
    seenSteps.push(vs);
    if (vs.stepType === 'choice') {
      const key = engine.currentStep.choiceKey || engine.currentStep.id;
      const pickId = choiceOverrides[key] ?? vs.options[0].id;
      assert.equal(engine.choose(pickId), true, `choose(${pickId}) failed on ${vs.eventId}`);
    } else {
      assert.equal(engine.next(), true, `next() failed on ${vs.eventId}`);
    }
  }
  assert.ok(safety < 150, 'Infinite loop guard triggered while draining story event');
  return seenSteps;
}

/* ==========================================================================
   YTL-011: Friendship (70.3 affinity) & Active/Archived/Legacy Phenomenon
   ========================================================================== */
runTest('YTL-011A. Ch.4 & Ch.7 reflect real 70.3 friendship with exact pet names & label (read-only)', () => {
  const {g, starterPet, extraPets} = createLabGame({starter: 'por', extraSpecies: ['mel', 'pap']});
  const petA = starterPet; // ポルル
  const petB = extraPets[0]; // メロロ
  const key = `${Math.min(petA.uid, petB.uid)}:${Math.max(petA.uid, petB.uid)}`;
  g.sim.social[key] = {
    a: Math.min(petA.uid, petB.uid),
    b: Math.max(petA.uid, petB.uid),
    affinity: 70.3,
    trust: 66,
    comfort: 68,
    playSynergy: 70,
    interactions: 42,
    sharedPlay: 14,
    sharedRest: 10,
    sharedTrips: 2,
    sharedPhenomena: 1,
    sharedObserve: 6,
    compatibility: 0.78,
    lastTick: 100,
    lastKind: 'play',
    recentKinds: ['play'],
    biasAtoB: 10,
    biasBtoA: 10,
    label: '大切な親友'
  };
  markAreasDone(g, [0, 1, 2, 3, 4, 5]);

  const sim = new SimulationManager();
  sim.bindGameState(g);
  const beforeSimJson = JSON.stringify(g.sim);

  // Verify best friendship pair extraction
  const pair = findBestFriendshipPair(g, sim.story, true, {minAffinity: 55});
  assert.ok(pair, 'Expected friendship pair to resolve');
  assert.equal(pair.petA.uid, petA.uid);
  assert.equal(pair.petB.uid, petB.uid);
  assert.equal(pair.petA.name, 'ポルル');
  assert.equal(pair.petB.name, 'メロロ');
  assert.ok(pair.label && pair.label.length > 0, 'Expected non-empty relationship label');
  assert.equal(pair.affinity, 70.3);

  // Play Ch.4 ch4_04_symbiosis_research and verify real pet names & relationship label appear
  const engine = createMainStoryEngine();
  engine.bindContext({g, simStory: sim.story, simEnabled: true, screen: 'map'});
  assert.equal(engine.startEvent('ch4_04_symbiosis_research', {mode: 'live'}), true);
  const ch4Views = drainCurrentEvent(engine);
  const friendStep = ch4Views.find(v => v.stepId === 'c4_04_friend');
  assert.ok(friendStep, 'Expected Ch.4 friendship observation step c4_04_friend to render');
  assert.ok(friendStep.text.includes('ポルル'), `Expected ポルル in Ch.4 text: ${friendStep.text}`);
  assert.ok(friendStep.text.includes('メロロ'), `Expected メロロ in Ch.4 text: ${friendStep.text}`);
  assert.ok(friendStep.text.includes(pair.label), `Expected relationship label "${pair.label}" in Ch.4 text: ${friendStep.text}`);
  assert.equal(friendStep.visual.petRight?.asset, 'species-por');

  // Build Ch.7 ending montage and verify mem_friendship card appears
  const montage = buildEndingMemoryMontage(g, sim.story, true);
  const friendCard = montage.cards.find(c => c.id === 'mem_friendship');
  assert.ok(friendCard, 'Expected mem_friendship card in Ch.7 montage');
  assert.ok(friendCard.caption.includes('ポルル') && friendCard.caption.includes('メロロ') && friendCard.caption.includes(pair.label));
  assert.equal(friendCard.petAsset, 'species-por');
  assert.equal(friendCard.secondPetAsset, 'species-mel');

  // Read-only invariant on g.sim
  assert.equal(JSON.stringify(g.sim), beforeSimJson, 'Reading friendship must not mutate g.sim');

  // Save fixture for review package
  fs.writeFileSync(path.join(FIXTURE_DIR, 'ytl011-friendship-70.3-save.json'), JSON.stringify(g, null, 2));
});

runTest('YTL-011B. Ch.7 phenomenon card reads active, archived-only, and resolvable legacy phenomenon events', () => {
  // 1) Real Ver.3.0.2 verified save (phenomenon:lab in items & archive)
  const verifiedRaw = JSON.parse(fs.readFileSync(path.join(ROOT, 'tests', 'fixtures', 'v3.0.2-verified-story-save.json'), 'utf8'));
  verifiedRaw.done = [0, 1, 2, 3, 4, 5];
  ensureSimState(verifiedRaw);
  ensureStoryState(verifiedRaw);
  const sim1 = new SimulationManager();
  sim1.bindGameState(verifiedRaw);
  const m1 = buildEndingMemoryMontage(verifiedRaw, sim1.story, true);
  const phenCard1 = m1.cards.find(c => c.id === 'mem_phenomenon');
  assert.ok(phenCard1, 'Expected mem_phenomenon card on v3.0.2-verified-story-save');
  assert.ok(phenCard1.sourceEventId, 'Expected real sourceEventId on phenomenon card');
  assert.ok(m1.cards.some(c => c.id === 'mem_final_party'), 'Expected mem_final_party not truncated');

  // 2) Archived-only phenomenon:region (items has ZERO phenomena, archive has phenomenon:region)
  const {g: gArch, starterPet} = createLabGame({starter: 'por', extraSpecies: ['mel']});
  gArch.done = [0, 1, 2, 3, 4, 5];
  gArch.sim.events.items = [];
  gArch.sim.events.archive = [
    {
      eventId: 'pe_arch_reg_1',
      type: 'phenomenon:region',
      day: 4,
      phase: 2,
      simTime: 1200,
      scope: 'region',
      areaId: 4,
      objectId: null,
      phenomenonId: 'moonlight_bloom',
      initiatorUid: starterPet.uid,
      participants: [{uid: starterPet.uid, speciesId: 'por', name: 'ポルル', role: 'initiator'}],
      skills: ['発光'],
      causeEventId: null,
      causeKind: 'spontaneous',
      relatedEventIds: [],
      chainId: null,
      outcome: {phenomenonName: '月光花の一斉開花'},
      importance: 4,
      tags: ['phenomenon', 'region', 'moonlight_bloom'],
      summary: '月うさぎの花園で「月光花の一斉開花」が観測された',
      retentionClass: 'referenced',
      recordKind: 'archive_summary',
      isArchived: true
    }
  ];
  const simArch = new SimulationManager();
  simArch.bindGameState(gArch);
  const phenInfo = findLatestVerifiedPhenomenon(simArch.story, true, gArch);
  assert.ok(phenInfo, 'Expected archived phenomenon:region to resolve');
  assert.equal(phenInfo.eventId, 'pe_arch_reg_1');
  assert.equal(phenInfo.areaId, 4);
  const mArch = buildEndingMemoryMontage(gArch, simArch.story, true);
  const phenCardArch = mArch.cards.find(c => c.id === 'mem_phenomenon');
  assert.ok(phenCardArch, 'Expected mem_phenomenon card from archive-only event');
  assert.equal(phenCardArch.bgAsset, 'area-4');
  assert.equal(phenCardArch.sourceEventId, 'pe_arch_reg_1');
  assert.ok(phenCardArch.caption.includes('月光花の一斉開花'));

  // 3) Legacy broken-ref save: has resolvable phenomenon:lab AND unrecoverable causeEventId pe_vanished_404
  const legacyRaw = JSON.parse(fs.readFileSync(path.join(ROOT, 'tests', 'fixtures', 'v3.0.2-legacy-broken-refs-save.json'), 'utf8'));
  legacyRaw.done = [0, 1, 2, 3, 4, 5];
  ensureSimState(legacyRaw);
  ensureStoryState(legacyRaw);
  const simLeg = new SimulationManager();
  simLeg.bindGameState(legacyRaw);
  const mLeg = buildEndingMemoryMontage(legacyRaw, simLeg.story, true, {isHistoricalReplay: true});
  const phenCardLeg = mLeg.cards.find(c => c.id === 'mem_phenomenon');
  assert.ok(phenCardLeg, 'Expected resolvable legacy phenomenon card on v3.0.2-legacy-broken-refs-save');
  assert.ok(phenCardLeg.sourceEventId === 'pe_orphan_99' || phenCardLeg.sourceEventId === 'pe_30d_3');
});

runTest('YTL-011C. Absence of friendship/phenomenon falls back cleanly without fabrication; formal bond != inter-pet affinity', () => {
  const {g, starterPet, extraPets} = createLabGame({starter: 'por', extraSpecies: ['mel']});
  // Max formal bond with player, but NO inter-pet friendship >= 55 and NO phenomena
  starterPet.bond = 100;
  extraPets[0].bond = 100;
  const key = `${Math.min(starterPet.uid, extraPets[0].uid)}:${Math.max(starterPet.uid, extraPets[0].uid)}`;
  g.sim.social[key] = {
    a: Math.min(starterPet.uid, extraPets[0].uid),
    b: Math.max(starterPet.uid, extraPets[0].uid),
    affinity: 22.5,
    trust: 20,
    comfort: 25,
    interactions: 1,
    label: '知り合い'
  };
  g.sim.events.items = [];
  g.sim.events.archive = [];

  const sim = new SimulationManager();
  sim.bindGameState(g);

  // Formal bond must NEVER trigger simRelationship
  assert.equal(
    evaluateCondition({simRelationship: {minAffinity: 55}}, {g, simStory: sim.story, simEnabled: true}),
    false
  );

  // Ch.4 falls back to common note cleanly
  const engine = createMainStoryEngine();
  engine.bindContext({g, simStory: sim.story, simEnabled: true, screen: 'map'});
  engine.startEvent('ch4_04_symbiosis_research', {mode: 'live'});
  const ch4Views = drainCurrentEvent(engine);
  assert.equal(ch4Views.some(v => v.stepId === 'c4_04_friend'), false);
  assert.equal(ch4Views.some(v => v.stepId === 'c4_04_common_note'), true);

  // Ch.7 omits friendship & phenomenon cards cleanly without fabrication
  const m = buildEndingMemoryMontage(g, sim.story, true);
  assert.equal(m.cards.some(c => c.id === 'mem_friendship'), false);
  assert.equal(m.cards.some(c => c.id === 'mem_phenomenon'), false);
  assert.ok(m.cards.length >= 3, 'Guaranteed factual anchor cards still present');
});

/* ==========================================================================
   YTL-012: Formal Research Conditions (regions[].records vs trip.research)
   ========================================================================== */
runTest('YTL-012. researchHas, researchAllDone, visitedArea distinguish formal records vs provisional trip & reject unknown IDs', () => {
  const {g} = createLabGame({starter: 'por', extraSpecies: ['pap']});
  const ctx = {g, simStory: null, simEnabled: false, screen: 'lab', trigger: 'screen', triggerPayload: null};

  // Fresh save: nothing researched
  assert.equal(evaluateCondition({researchHas: {areaId: 0, id: 'forest-material'}}, ctx), false);
  assert.equal(evaluateCondition({researchAllDone: 0}, ctx), false);
  assert.equal(evaluateCondition({visitedArea: 0}, ctx), false);

  // Legacy broken property `regions[0].research` must NOT be trusted
  g.regions[0].research = ['forest-material', 'forest-ecology'];
  assert.equal(evaluateCondition({researchHas: {areaId: 0, id: 'forest-material'}}, ctx), false);
  assert.equal(evaluateCondition({researchAllDone: 0}, ctx), false);
  delete g.regions[0].research;

  // Provisional research during trip ONLY (not yet returned to lab)
  g.trip = {
    index: 0,
    at: 'gather',
    phase: 0,
    ap: 10,
    cleared: [],
    stageDone: [],
    research: ['forest-material', 'forest-ecology'],
    studied: [],
    goal: false,
    repairUser: null
  };
  // Default = formal confirmed only -> FALSE!
  assert.equal(evaluateCondition({researchHas: {areaId: 0, id: 'forest-material'}}, ctx), false);
  assert.equal(evaluateCondition({researchAllDone: 0}, ctx), false);
  assert.equal(evaluateCondition({researchAllDone: {areaId: 0, includePending: false}}, ctx), false);
  // Explicit includePending: true -> TRUE!
  assert.equal(evaluateCondition({researchHas: {areaId: 0, id: 'forest-material', includePending: true}}, ctx), true);
  assert.equal(evaluateCondition({researchAllDone: {areaId: 0, includePending: true}}, ctx), true);
  assert.equal(evaluateCondition({visitedArea: 0}, ctx), true);

  // End trip without confirming (forced return) -> still false formally
  g.trip = null;
  assert.equal(evaluateCondition({researchHas: {areaId: 0, id: 'forest-material'}}, ctx), false);
  assert.equal(evaluateCondition({researchAllDone: 0}, ctx), false);

  // Partial formal research in g.regions[0].records
  g.regions[0].records.push('forest-material');
  assert.equal(evaluateCondition({researchHas: {areaId: 0, id: 'forest-material'}}, ctx), true);
  assert.equal(evaluateCondition({researchHas: {areaId: 0, id: 'forest-ecology'}}, ctx), false);
  assert.equal(evaluateCondition({researchAllDone: 0}, ctx), false);
  assert.equal(evaluateCondition({visitedArea: 0}, ctx), true);

  // Full formal research in g.regions[0].records (specifically tests areaId = 0!)
  g.regions[0].records.push('forest-ecology');
  assert.equal(evaluateCondition({researchHas: {areaId: 0, id: 'forest-ecology'}}, ctx), true);
  assert.equal(evaluateCondition({researchAllDone: 0}, ctx), true);
  assert.equal(evaluateCondition({researchAllDone: {areaId: 0}}, ctx), true);

  // Also test real game.returnLab(g, false) formal confirmation flow for Area 1
  g.done.push(0);
  assert.equal(game.depart(g, 1), true);
  g.trip.research = regionalResearch[1].required.map(r => r.id);
  g.trip.count = 1;
  assert.equal(evaluateCondition({researchAllDone: 1}, ctx), false, 'Before returnLab, Area 1 formal research must be false');
  const ret = game.returnLab(g, false);
  assert.ok(ret);
  assert.equal(evaluateCondition({researchAllDone: 1}, ctx), true, 'After returnLab, Area 1 formal research must be true');

  // Unknown recordId / unknown areaId -> ALWAYS false
  assert.equal(evaluateCondition({researchHas: {areaId: 0, id: 'nonexistent-record'}}, ctx), false);
  assert.equal(evaluateCondition({researchHas: {areaId: 99, id: 'forest-material'}}, ctx), false);
  assert.equal(evaluateCondition({researchHas: {areaId: -1, id: 'forest-material'}}, ctx), false);
  assert.equal(evaluateCondition({researchAllDone: 99}, ctx), false);
  assert.equal(evaluateCondition({researchAllDone: -1}, ctx), false);
  assert.equal(evaluateCondition({visitedArea: 99}, ctx), false);
  assert.equal(evaluateCondition({visitedArea: -1}, ctx), false);
});

/* ==========================================================================
   YTL-013: Queued Event Re-evaluation Right Before Start
   ========================================================================== */
runTest('YTL-013. Queued events re-evaluate conditions/screen before start, never drop confirmed milestones, work across save/resume', () => {
  const {g} = createLabGame({starter: 'por', extraSpecies: ['pap']});

  const engine = new StoryEngine();
  engine.registerEvents([
    {
      id: 'q_ev_first',
      chapterId: 'ch1',
      order: 1,
      title: '先行イベントA',
      priority: 90,
      allowedScreens: ['map'],
      triggers: ['explore'],
      conditions: {stage: 'lab'},
      onCompleteFlags: {invalidateB: true},
      steps: [
        {id: 'a1', type: 'narrate', text: 'イベントAの1ページ目。'},
        {id: 'a2', type: 'narrate', text: 'イベントAの2ページ目。'},
        {id: 'a_end', type: 'end'}
      ]
    },
    {
      id: 'q_ev_invalidated',
      chapterId: 'ch1',
      order: 2,
      title: '条件無効化イベントB',
      priority: 80,
      allowedScreens: ['map'],
      triggers: ['explore'],
      conditions: {flagNotSet: 'invalidateB'},
      steps: [
        {id: 'b1', type: 'narrate', text: '条件が崩れたら再生されてはいけないイベントB。'},
        {id: 'b_end', type: 'end'}
      ]
    },
    {
      id: 'q_ev_still_valid',
      chapterId: 'ch1',
      order: 3,
      title: '有効イベントC',
      priority: 70,
      allowedScreens: ['map'],
      triggers: ['explore'],
      conditions: {flagSet: 'invalidateB'},
      steps: [
        {id: 'c1', type: 'narrate', text: 'イベントAの完了後も有効なイベントC。'},
        {id: 'c_end', type: 'end'}
      ]
    },
    {
      id: 'q_ev_wrong_screen',
      chapterId: 'ch1',
      order: 4,
      title: '探索画面限定イベントD',
      priority: 65,
      allowedScreens: ['map'],
      triggers: ['explore'],
      conditions: {stage: 'lab'},
      steps: [
        {id: 'd1', type: 'narrate', text: 'labへ遷移済みなら再生してはいけないイベントD。'},
        {id: 'd_end', type: 'end'}
      ]
    }
  ]);

  // 1) Invalidation via preceding event's flag mutation + duplicate guard + save/resume
  engine.bindContext({g, simStory: null, simEnabled: false, screen: 'map'});
  engine.evaluateTriggers({screen: 'map', trigger: 'explore'});
  assert.equal(engine.activeEvent?.id, 'q_ev_first');
  // Manually also enqueue q_ev_still_valid & duplicate q_ev_invalidated to test dedup & valid survival
  engine.queue.push({eventId: 'q_ev_invalidated', screen: 'map', trigger: 'explore', triggerPayload: null, isChain: false});
  engine.queue.push({eventId: 'q_ev_still_valid', screen: 'map', trigger: 'explore', triggerPayload: null, isChain: false});

  // Save mid-Event A and reload in a brand-new engine instance!
  engine.next(); // step a2 -> syncs activeSession
  const savedJson = JSON.stringify(g);
  const reloadedG = JSON.parse(savedJson);
  ensureStoryState(reloadedG);

  const resumedEngine = new StoryEngine();
  resumedEngine.registerEvents(engine.getAllEvents());
  resumedEngine.bindContext({g: reloadedG, simStory: null, simEnabled: false, screen: 'map'});
  assert.equal(resumedEngine.resumeSavedSession(), true);
  assert.equal(resumedEngine.activeEvent?.id, 'q_ev_first');
  assert.equal(resumedEngine.currentStep?.id, 'a2');

  // Finish Event A -> sets invalidateB = true -> B MUST BE SKIPPED, D plays, C plays!
  // Let's switch screen BEFORE C/D? First let's verify B is skipped and C starts (wait: D has priority 65 and was queued before C)
  const playedIds = [];
  resumedEngine.onComplete = ({event}) => { if (event) playedIds.push(event.id); };
  resumedEngine.next(); // finishes q_ev_first!
  assert.ok(resumedEngine.isActive());
  assert.notEqual(resumedEngine.activeEvent?.id, 'q_ev_invalidated', 'Invalidated queued event B MUST NOT start!');
  // Finish remaining valid events
  drainCurrentEvent(resumedEngine);
  assert.equal(reloadedG.story.completed.includes('q_ev_invalidated'), false, 'Invalidated event B must remain uncompleted');
  assert.equal(reloadedG.story.completed.includes('q_ev_still_valid'), true, 'Valid queued event C must complete');

  // 2) Screen-change invalidation: Event A playing on map, Event D queued on map, screen changes to lab
  const {g: gScreen} = createLabGame();
  const eng2 = new StoryEngine();
  eng2.registerEvents([
    {
      id: 'scr_a', chapterId: 'ch1', order: 1, title: 'A', priority: 90,
      allowedScreens: ['map'], triggers: ['explore'], conditions: {stage: 'lab'},
      steps: [{id: 'sa1', type: 'narrate', text: 'A'}, {id: 'sa_end', type: 'end'}]
    },
    {
      id: 'scr_b', chapterId: 'ch1', order: 2, title: 'B', priority: 80,
      allowedScreens: ['map'], triggers: ['explore'], conditions: {stage: 'lab'},
      steps: [{id: 'sb1', type: 'narrate', text: 'B'}, {id: 'sb_end', type: 'end'}]
    }
  ]);
  eng2.bindContext({g: gScreen, simStory: null, simEnabled: false, screen: 'map'});
  eng2.evaluateTriggers({screen: 'map', trigger: 'explore'});
  assert.equal(eng2.activeEvent?.id, 'scr_a');
  assert.equal(eng2.queue.length, 1);
  // Screen moves to lab while scr_a finishes
  eng2.setCurrentScreen('lab');
  eng2.next();
  assert.equal(eng2.isActive(), false, 'Queued map-only event must be canceled when current screen is lab');
  assert.equal(gScreen.story.completed.includes('scr_b'), false);

  // 3) Confirmed mandatory milestone event (justRestoredArea) queued behind another lab event MUST NOT be dropped
  const {g: gMile} = createLabGame();
  gMile.done.push(0);
  const eng3 = createMainStoryEngine();
  eng3.registerEvents([
    {
      id: 'lab_preceding_notice', chapterId: 'ch1', order: 0, title: '先行通知', priority: 100,
      allowedScreens: ['lab'], triggers: ['screen'], conditions: {stage: 'lab'},
      steps: [{id: 'ln1', type: 'narrate', text: '帰還直前の通知。'}, {id: 'ln_end', type: 'end'}]
    }
  ]);
  eng3.bindContext({g: gMile, simStory: null, simEnabled: false, screen: 'lab'});
  eng3.startEvent('lab_preceding_notice', {mode: 'live'});
  // Enqueue confirmed returnLab restoration milestone while lab_preceding_notice is active
  eng3.evaluateTriggers({
    screen: 'lab',
    trigger: 'returnLab',
    triggerPayload: {result: {a: areas[0], newGoal: true, ending: false, records: []}}
  });
  assert.ok(eng3._isEventQueued('ch1_06_forest_restored'), 'Confirmed milestone event must be queued');
  // Complete preceding notice -> ch1_06_forest_restored MUST immediately start!
  eng3.next();
  assert.equal(eng3.activeEvent?.id, 'ch1_06_forest_restored', 'Confirmed milestone event must NEVER be dropped');
  drainCurrentEvent(eng3);
  assert.ok(gMile.story.completed.includes('ch1_06_forest_restored'));
});

/* ==========================================================================
   YTL-010: Actual Repair / Research Participant (No Starter/Leader Substitution)
   ========================================================================== */
runTest('YTL-010. Repair event shows actual participant (ノワリル, Pet object in choice.pet) & common fallback when unknown', () => {
  const {g, starterPet, extraPets} = createLabGame({starter: 'por', extraSpecies: ['pap', 'noa']});
  const noaPet = extraPets[1]; // slot 2 = ノワリル (夢占い), slot 0 = ポルル (発光, starter/leader)
  assert.equal(starterPet.id, 'por');
  assert.equal(noaPet.id, 'noa');

  // Prepare Area 5 final trip at goal node using real game.depart() with valid formal records for areas 0..4 (YTL-017)
  markAreasDone(g, [0, 1, 2, 3, 4]);
  g.regions[5].records = regionalResearch[5].required.map(r => r.id);
  assert.equal(game.depart(g, 5), true);
  g.trip.at = 'goal';
  g.trip.cleared.push('stage1', 'stage2');
  g.trip.stageDone = ['stage1', 'stage2'];
  g.trip.goal = true;
  g.trip.repairUser = noaPet.uid;
  g.trip.count = 3;

  // Mimic exact game.choices(g) object shape: choice.pet is a Pet OBJECT, NOT an integer UID!
  const mockChoiceObj = {
    kind: 'goal',
    pet: noaPet,
    pets: [noaPet]
  };

  const engine = createMainStoryEngine();
  engine.bindContext({g, simStory: null, simEnabled: false, screen: 'map'});
  const started = engine.evaluateTriggers({
    screen: 'map',
    trigger: 'explore',
    triggerPayload: {
      areaId: 5,
      result: {goal: true, records: [], rewards: {}},
      choice: mockChoiceObj
    }
  });
  assert.ok(started, 'Expected ch6_09_mainspring_reserved to trigger');
  assert.equal(engine.activeEvent?.id, 'ch6_09_mainspring_reserved');

  const views = drainCurrentEvent(engine);
  const firstStep = views[0];
  assert.ok(firstStep.text.includes('ノワリル'), `Expected ノワリル in repair dialogue, got: ${firstStep.text}`);
  assert.equal(firstStep.text.includes('ポルル'), false, `Must NOT display leader ポルル when ノワリル repaired: ${firstStep.text}`);
  assert.equal(firstStep.visual.petRight?.asset, 'species-noa', 'Portrait must be species-noa (ノワリル)');

  // Preserve repairUser across returnLab (which clears g.trip = null)
  const preReturn = {areaId: g.trip.index, repairUserUid: g.trip.repairUser, tripPartyUids: [...g.party]};
  const ret = game.returnLab(g, false);
  assert.ok(ret?.newGoal && ret?.ending);
  assert.equal(g.trip, null, 'game.returnLab clears g.trip');
  recordAreaRestorationHistory(g, preReturn);
  assert.equal(g.story.areaHistory['5'].repairUser.uid, noaPet.uid);
  assert.equal(g.story.areaHistory['5'].repairUser.name, 'ノワリル');
  assert.equal(g.story.areaHistory['5'].party.map(p => p.name).join(','), 'ポルル,パピュロン,ノワリル');

  // Verify strict formal game.decode validity before writing fixture (YTL-017)
  const serializedYtl010 = JSON.stringify(g, null, 2);
  const decodedYtl010 = game.decode(serializedYtl010);
  assert.deepEqual(decodedYtl010.done, [0, 1, 2, 3, 4, 5]);
  for (let i = 0; i <= 5; i++) {
    for (const req of regionalResearch[i].required) {
      assert.ok(decodedYtl010.regions[i].records.includes(req.id), `Missing formal record ${req.id} in area ${i}`);
    }
  }
  fs.writeFileSync(path.join(FIXTURE_DIR, 'ytl010-repair-noaril-save.json'), serializedYtl010);

  // Unidentifiable repair actor -> MUST fall back to common expression ('仲間たち', null portrait), NEVER starter ポルル!
  const {g: gUnknown} = createLabGame({starter: 'por', extraSpecies: ['pap', 'noa']});
  gUnknown.done = [0, 1, 2, 3, 4];
  gUnknown.trip = {index: 5, at: 'goal', phase: 2, ap: 8, cleared: ['stage1', 'stage2'], stageDone: [], research: [], goal: true, repairUser: null};
  const engUnknown = createMainStoryEngine();
  engUnknown.bindContext({g: gUnknown, simStory: null, simEnabled: false, screen: 'map'});
  engUnknown.evaluateTriggers({
    screen: 'map',
    trigger: 'explore',
    triggerPayload: {areaId: 5, result: {goal: true, records: [], rewards: {}}, choice: null}
  });
  assert.equal(engUnknown.activeEvent?.id, 'ch6_09_mainspring_reserved');
  const unknownViews = drainCurrentEvent(engUnknown);
  assert.ok(unknownViews[0].text.includes('仲間たち'), `Expected common expression 仲間たち when actor unknown, got: ${unknownViews[0].text}`);
  assert.equal(unknownViews[0].text.includes('ポルル'), false, 'Must NEVER substitute starter ポルル when repair actor is unknown');
  assert.equal(unknownViews[0].visual.petRight, null, 'Must NOT render starter portrait when repair actor is unknown');
});

/* ==========================================================================
   YTL-014: Replay Historical Integrity (Legacy Party Change & Live Rename/Evolve)
   ========================================================================== */
runTest('YTL-014A. Legacy cleared save replay is immune to current g.party changes & has zero side effects', () => {
  const {g} = createLabGame({starter: 'por', extraSpecies: ['pap', 'mel']});
  const noa = makePet(g, 'noa'); // ノワリル
  const ber = makePet(g, 'ber'); // ベリーチェ
  const lun = makePet(g, 'lun'); // ルナリエ
  markAreasDone(g, [0, 1, 2, 3, 4, 5]);
  // Simulate legacy cleared save (no g.story yet -> migrate)
  delete g.story;
  ensureStoryState(g);
  assert.equal(g.story.endingSnapshot, null);
  assert.deepEqual(g.story.areaHistory, {});
  assert.deepEqual(g.story.eventHistory, {});

  const engine = createMainStoryEngine();
  engine.bindContext({g, simStory: null, simEnabled: false, screen: 'story'});

  // Replay ch7_02_memory_montage & ch6_09_mainspring_reserved with party = [por, pap, mel]
  const beforeReplay1 = JSON.stringify(g);
  assert.equal(engine.startReplay('ch7_02_memory_montage'), true);
  const montageViews1 = drainCurrentEvent(engine);
  const cards1 = montageViews1.find(v => v.stepType === 'memoryMontage')?.montage?.cards;
  assert.ok(cards1?.length >= 3);

  assert.equal(engine.startReplay('ch6_09_mainspring_reserved'), true);
  const ch609Views1 = drainCurrentEvent(engine);
  assert.equal(JSON.stringify(g), beforeReplay1, 'Replay must have zero side effects');

  // Now completely swap live g.party to [noa, ber, lun]!
  g.party = [noa.uid, ber.uid, lun.uid];
  const beforeReplay2 = JSON.stringify(g);

  assert.equal(engine.startReplay('ch7_02_memory_montage'), true);
  const montageViews2 = drainCurrentEvent(engine);
  const cards2 = montageViews2.find(v => v.stepType === 'memoryMontage')?.montage?.cards;

  assert.equal(engine.startReplay('ch6_09_mainspring_reserved'), true);
  const ch609Views2 = drainCurrentEvent(engine);
  assert.equal(JSON.stringify(g), beforeReplay2, 'Replay after party change must have zero side effects');

  // Assert historical replay did NOT change when current g.party changed!
  assert.deepEqual(cards2, cards1, 'Legacy replay montage MUST NOT change when live g.party changes');
  assert.deepEqual(
    ch609Views2.map(v => v.text),
    ch609Views1.map(v => v.text),
    'Legacy replay dialogue MUST NOT change when live g.party changes'
  );
  const finalPartyCard = cards2.find(c => c.id === 'mem_final_party');
  assert.ok(finalPartyCard);
  assert.equal(finalPartyCard.caption.includes('ノワリル'), false);
  assert.equal(finalPartyCard.caption.includes('ベリーチェ'), false);
  assert.equal(finalPartyCard.caption.includes('ルナリエ'), false);
  assert.ok(finalPartyCard.caption.includes('仲間たち'), `Expected common historical fallback, got: ${finalPartyCard.caption}`);

  fs.writeFileSync(path.join(FIXTURE_DIR, 'ytl014-legacy-cleared-party-changed-save.json'), JSON.stringify(g, null, 2));
});

runTest('YTL-014B. Live-completed Ver.3.1.1 replay stays immune to rename, evolution, party swap, and save/reload', () => {
  const {g, starterPet, extraPets} = createLabGame({starter: 'por', extraSpecies: ['mel', 'noa']});
  const melPet = extraPets[0];
  const noaPet = extraPets[1];
  const lunPet = makePet(g, 'lun'); // ルナリエ
  markAreasDone(g, [0, 1, 2, 3, 4, 5]);
  g.party = [starterPet.uid, melPet.uid, noaPet.uid];

  // Record Area 5 restoration history with ノワリル as repairUser & [ポルル, メロロ, ノワリル] as party
  recordAreaRestorationHistory(g, {
    areaId: 5,
    repairUserUid: noaPet.uid,
    tripPartyUids: [starterPet.uid, melPet.uid, noaPet.uid]
  });

  const engine = createMainStoryEngine();
  engine.bindContext({g, simStory: null, simEnabled: false, screen: 'map'});

  // Live-complete ch6_09_mainspring_reserved with ノワリル
  engine.startEvent('ch6_09_mainspring_reserved', {
    mode: 'live',
    triggerPayload: {areaId: 5, result: {goal: true}, choice: {kind: 'goal', pet: noaPet, pets: [noaPet]}}
  });
  drainCurrentEvent(engine);

  // Live-complete ch7_02_memory_montage (saves endingSnapshot)
  engine.startEvent('ch7_02_memory_montage', {mode: 'live'});
  const liveMontageViews = drainCurrentEvent(engine);
  const livePartyCaption = liveMontageViews.find(v => v.stepType === 'memoryMontage').montage.cards.find(c => c.id === 'mem_final_party').caption;
  assert.ok(livePartyCaption.includes('ポルル、メロロ、ノワリル'));

  // Now mutate live state heavily: rename ノワリル, evolve ポルル -> ポルラステラ(pors), swap g.party to [lunPet], save & reload!
  noaPet.name = 'リネーム後ノワ';
  starterPet.history = ['por'];
  starterPet.id = 'pors';
  starterPet.name = '進化後ポルラステラ';
  if (!g.catalog.species.includes('pors')) g.catalog.species.push('pors');
  if (!g.catalog.evolution.includes('pors')) g.catalog.evolution.push('pors');
  g.party = [lunPet.uid];

  const reloaded = game.decode(JSON.stringify(g));
  ensureStoryState(reloaded);

  const beforeReplay = JSON.stringify(reloaded);
  const replayEngine = createMainStoryEngine();
  replayEngine.bindContext({g: reloaded, simStory: null, simEnabled: false, screen: 'story'});

  // Replay ch6_09_mainspring_reserved -> MUST still show historical ノワリル (NOT リネーム後ノワ or ルナリエ)!
  assert.equal(replayEngine.startReplay('ch6_09_mainspring_reserved'), true);
  const rep609 = drainCurrentEvent(replayEngine);
  assert.ok(rep609[0].text.includes('ノワリル'), `Expected historical ノワリル in replay, got: ${rep609[0].text}`);
  assert.equal(rep609[0].text.includes('リネーム後ノワ'), false);
  assert.equal(rep609[0].text.includes('ルナリエ'), false);
  assert.equal(rep609[0].visual.petRight?.asset, 'species-noa');

  // Replay ch7_02_memory_montage -> MUST still show historical party [ポルル、メロロ、ノワリル]!
  assert.equal(replayEngine.startReplay('ch7_02_memory_montage'), true);
  const rep702 = drainCurrentEvent(replayEngine);
  const repPartyCaption = rep702.find(v => v.stepType === 'memoryMontage').montage.cards.find(c => c.id === 'mem_final_party').caption;
  assert.equal(repPartyCaption, livePartyCaption);
  assert.equal(repPartyCaption.includes('ルナリエ'), false);
  assert.equal(repPartyCaption.includes('リネーム後ノワ'), false);

  // Zero side effects
  assert.equal(JSON.stringify(reloaded), beforeReplay);
});

/* ==========================================================================
   YTL-015: Choices Implementation & Progression Map / Spec Alignment
   ========================================================================== */
runTest('YTL-015. ch3_storage_view & ch6_final_vow choices work in live/replay and all 6 choices match specs 100%', () => {
  // 1) Static validator passes with 0 errors after adding new choices
  const v = validateStoryEvents(MAIN_STORY_EVENTS);
  assert.equal(v.ok, true, `Static validation failed: ${v.errors.join('; ')}`);
  assert.equal(v.totalEvents, 56);

  // 2) Live execution of ch3_05_storage_vs_circulation & ch6_08_titi_final_choice
  const {g} = createLabGame({starter: 'por', extraSpecies: ['pap', 'mel']});
  const engine = createMainStoryEngine();
  engine.bindContext({g, simStory: null, simEnabled: false, screen: 'map'});

  // Ch.3 choice
  engine.startEvent('ch3_05_storage_vs_circulation', {mode: 'live'});
  const ch3Views = drainCurrentEvent(engine, {ch3_storage_view: 'circulate'});
  const ch3ChoiceStep = ch3Views.find(s => s.stepType === 'choice');
  assert.ok(ch3ChoiceStep, 'Expected choice step in ch3_05_storage_vs_circulation');
  assert.deepEqual(ch3ChoiceStep.options.map(o => o.id), ['preserve', 'circulate']);
  assert.equal(g.story.choices.ch3_storage_view, 'circulate');
  assert.equal(g.story.flags.ch3StorageView, 'circulate');
  assert.ok(ch3Views.some(s => s.stepId === 'c3_05_br_b'));
  assert.ok(ch3Views.some(s => s.stepId === 'c3_05_4'), 'Must converge cleanly at c3_05_4');

  // Ch.6 choice
  engine.startEvent('ch6_08_titi_final_choice', {mode: 'live'});
  const ch6Views = drainCurrentEvent(engine, {ch6_final_vow: 'entrust'});
  const ch6ChoiceStep = ch6Views.find(s => s.stepType === 'choice');
  assert.ok(ch6ChoiceStep, 'Expected choice step in ch6_08_titi_final_choice');
  assert.deepEqual(ch6ChoiceStep.options.map(o => o.id), ['connect', 'entrust']);
  assert.equal(g.story.choices.ch6_final_vow, 'entrust');
  assert.equal(g.story.flags.ch6FinalVow, 'entrust');
  assert.ok(ch6Views.some(s => s.stepId === 'c6_08_br_b'));
  assert.ok(ch6Views.some(s => s.stepId === 'c6_08_4'), 'Must converge cleanly at c6_08_4');

  // Replay alternative options -> zero mutation on g.story.choices / flags!
  const beforeReplay = JSON.stringify(g);
  assert.equal(engine.startReplay('ch3_05_storage_vs_circulation'), true);
  const rep3 = drainCurrentEvent(engine, {ch3_storage_view: 'preserve'});
  assert.ok(rep3.some(s => s.stepId === 'c3_05_br_a'));
  assert.equal(engine.startReplay('ch6_08_titi_final_choice'), true);
  const rep6 = drainCurrentEvent(engine, {ch6_final_vow: 'connect'});
  assert.ok(rep6.some(s => s.stepId === 'c6_08_br_a'));
  assert.equal(JSON.stringify(g), beforeReplay, 'Choosing alternative options in replay must not mutate save');

  // 3) Cross-check EVERY implemented choiceKey against progression map & save/replay spec
  const implementedChoices = [];
  for (const ev of MAIN_STORY_EVENTS) {
    for (const s of ev.steps) {
      if (s.type === 'choice') implementedChoices.push({eventId: ev.id, choiceKey: s.choiceKey});
    }
  }
  assert.equal(implementedChoices.length, 6, `Expected 6 choices across 56 events, found ${implementedChoices.length}`);
  const progMap = fs.readFileSync(path.join(ROOT, 'yumeiro-v3.1-story-progression-map.md'), 'utf8');
  const saveSpec = fs.readFileSync(path.join(ROOT, 'yumeiro-v3.1-story-save-replay-spec.md'), 'utf8');
  for (const {choiceKey} of implementedChoices) {
    assert.ok(progMap.includes(choiceKey), `Progression map missing choiceKey: ${choiceKey}`);
    assert.ok(saveSpec.includes(choiceKey), `Save/replay spec missing choiceKey: ${choiceKey}`);
  }
  // Ensure old ghost key `ch5_conflict` is gone from specs
  assert.equal(progMap.includes('ch5_conflict'), false, 'Progression map still contains outdated ch5_conflict');
  assert.equal(saveSpec.includes('ch5_conflict'), false, 'Save/replay spec still contains outdated ch5_conflict');
});

console.log('========================================');
console.log(`Ver.3.1.1 Targeted Verification Summary: ${passed} passed, ${failed} failed (total ${passed + failed})`);
console.log('========================================');

if (failed > 0) process.exit(1);
