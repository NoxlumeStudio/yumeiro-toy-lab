import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

import * as game from '../game.mjs';
import {species, areas} from '../data.mjs';
import {SimulationManager} from '../sim/simulation-manager.mjs';
import {ensureSimState} from '../sim/simulation-save.mjs';
import {LAB_OBJECT_DEFS} from '../sim/environment-objects.mjs';
import {
  MAIN_STORY_EVENTS,
  LIFE_STORY_EVENTS,
  ALL_STORY_EVENTS,
  createMainStoryEngine
} from '../story/story-registry.mjs';
import {validateStoryEvents} from '../story/story-validator.mjs';
import {getStoryAsset} from '../story/story-assets.mjs';
import {
  ensureStoryState,
  canonicalPairKey,
  getPetStoryStage,
  isPairStoryCompleted
} from '../story/story-save.mjs';
import {SPECIES_LORE_32, SPECIES_IDS_32} from '../story/data/v32-species-lore.mjs';
import {V32_DAILY_EVENTS} from '../story/data/v32-daily-events.mjs';
import {V32_ECOLOGY_EVENTS} from '../story/data/v32-ecology-events.mjs';
import {V32_EMERGENT_EVENTS} from '../story/data/v32-emergent-stories.mjs';
import {findReadyEmergentStories, composeEmergentStoryInstance} from '../story/emergent-narrator.mjs';
import {
  getAvailableLifeStories,
  getAmbientWorkshopNote,
  startLifeStoryCandidate
} from '../story/life-story-director.mjs';
import {buildMemoryAlbumView, ALBUM_CATEGORIES} from '../story/memory-album.mjs';
import {renderStoryJournalScreen, renderLabLifeNotice, renderMapEcologyNotice} from '../story/story-ui.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

let passed = 0;
let failed = 0;

function runTest(name, fn) {
  const t0 = Date.now();
  try {
    fn();
    passed++;
    console.log(`PASS [${Date.now() - t0}ms] ${name}`);
  } catch (err) {
    failed++;
    console.error(`FAIL [${Date.now() - t0}ms] ${name}`);
    console.error(err);
  }
}

function makeFreshLabState(starterId = 'por', extraSpecies = []) {
  const g = game.fresh();
  while (g.stage === 'opening') game.advanceOpening(g);
  game.choose(g, starterId);
  const starterToy = g.toys[0];
  game.repair(g, starterToy.uid);
  const starterSpec = species[starterId];
  const slots = {...starterSpec.cost};
  for (const [mat, qty] of Object.entries(slots)) {
    g.inv[mat] = Math.max(g.inv[mat] || 0, qty + 2);
  }
  const starterPet = game.awaken(g, starterToy.uid, starterId, slots);
  const extras = [];
  for (const sid of extraSpecies) {
    const sp = species[sid];
    const uid = ++g.serial;
    const pet = {
      uid,
      id: sid,
      name: sp.name,
      xp: 12,
      bond: 30,
      fatigue: 0,
      trips: 2,
      legacyTrips: 0,
      bonus: [1, 1, 1, 1, 1],
      history: []
    };
    g.pets.push(pet);
    if (!g.catalog.species.includes(sid)) g.catalog.species.push(sid);
    extras.push(pet);
  }
  ensureSimState(g);
  ensureStoryState(g);
  return {g, starterPet, extras};
}

function drainStory(engine) {
  const steps = [];
  let guard = 0;
  while (engine.isActive() && guard++ < 80) {
    const vs = engine.getViewState();
    steps.push(vs);
    if (vs.stepType === 'choice' && vs.options?.length) {
      engine.choose(vs.options[0].id);
    } else {
      engine.next();
    }
  }
  assert.equal(engine.isActive(), false, 'Story should finish cleanly within 80 steps');
  return steps;
}

function completeCh0(g) {
  const ch0Ids = MAIN_STORY_EVENTS.filter(e => e.chapterId === 'ch0').map(e => e.id);
  for (const id of ch0Ids) {
    if (!g.story.completed.includes(id)) g.story.completed.push(id);
    g.story.readEvents[id] = true;
  }
}

/* ==========================================================================
   V32-01. Static validation, exact counts, priorities, and asset registry
   ========================================================================== */
runTest('V32-01. Static validation: 56 Main + 258 Ver.3.2 = 314 events with 0 errors, 0 warnings, 0 missing assets', () => {
  assert.equal(MAIN_STORY_EVENTS.length, 56);
  assert.equal(LIFE_STORY_EVENTS.length, 258);
  assert.equal(ALL_STORY_EVENTS.length, 314);

  const res = validateStoryEvents(ALL_STORY_EVENTS);
  assert.equal(res.ok, true, `Validation errors: ${res.errors.slice(0, 5).join('; ')}`);
  assert.equal(res.errors.length, 0);
  assert.equal(res.warnings.length, 0);

  for (const ev of LIFE_STORY_EVENTS) {
    assert.ok((ev.priority ?? 0) < 50, `Life story ${ev.id} priority ${ev.priority} must stay below Main Story priorities`);
    assert.equal(ev.required, false, `Life story ${ev.id} must be optional (required: false)`);
    if (ev.defaultBg) {
      assert.ok(getStoryAsset(ev.defaultBg), `Unregistered defaultBg ${ev.defaultBg} in ${ev.id}`);
    }
    for (const step of ev.steps) {
      if (step.asset && !step.asset.startsWith('$')) {
        assert.ok(getStoryAsset(step.asset), `Unregistered step asset ${step.asset} in ${ev.id}`);
      }
    }
  }
});

/* ==========================================================================
   V32-02. YTL-018 — Idle pendingQueue persistence & validation on reload
   ========================================================================== */
runTest('V32-02. YTL-018: Idle pendingQueue survives save/reload without activeSession, prunes expired optional & runs mandatory', () => {
  const {g} = makeFreshLabState('por');
  completeCh0(g);
  g.done.push(0);

  const eng1 = createMainStoryEngine();
  eng1.bindContext({g, simStory: null, simEnabled: false, screen: 'lab'});

  // Enqueue a valid mandatory returnLab event + an expired optional event while autoStart is false (no activeSession!)
  const queuedEv = eng1.evaluateTriggers({
    screen: 'lab',
    trigger: 'returnLab',
    triggerPayload: {result: {a: {id: 0}, newGoal: true}},
    autoStart: false
  });
  assert.equal(queuedEv?.id, 'ch1_06_forest_restored');
  assert.equal(eng1.isActive(), false);
  assert.equal(g.story.activeSession, null, 'No activeSession when idle');
  assert.ok(g.story.pendingQueue.some(q => q.eventId === 'ch1_06_forest_restored'), 'Mandatory event persisted in g.story.pendingQueue');

  // Inject an expired optional event into pendingQueue to verify post-restore condition re-evaluation
  g.story.pendingQueue.unshift({
    eventId: 'ch1_05_spring_repair_reserved',
    trigger: 'explore',
    triggerPayload: {areaId: 0},
    screen: 'map'
  });

  // Save -> JSON round-trip -> fresh engine (NO re-emitting returnLab!)
  const savedJson = JSON.stringify(g);
  const gReloaded = JSON.parse(savedJson);
  ensureStoryState(gReloaded);
  assert.equal(gReloaded.story.activeSession, null);
  assert.ok(gReloaded.story.pendingQueue.length >= 2);

  const eng2 = createMainStoryEngine();
  eng2.bindContext({g: gReloaded, simStory: null, simEnabled: false, screen: 'lab'});
  const resumed = eng2.resumeSavedSession({screen: 'lab'});
  assert.equal(resumed, true, 'Idle pendingQueue mandatory event MUST start on resume without re-emitting returnLab');
  assert.equal(eng2.getViewState().eventId, 'ch1_06_forest_restored', 'Expired optional event skipped, valid mandatory started');

  drainStory(eng2);
  assert.equal(gReloaded.story.pendingQueue.length, 0, 'pendingQueue emptied cleanly after completion');
  assert.ok(gReloaded.story.completed.includes('ch1_06_forest_restored'));
});

/* ==========================================================================
   V32-03. YTL-019 — Strict historical starter awakening check on legacy saves
   ========================================================================== */
runTest('V32-03. YTL-019: Legacy save with missing/mismatched initial awakening NEVER substitutes a later pet', () => {
  // Case A: Legacy save with g.starter='por', missing day-1 awakening, ONLY later 'mel' awakening
  const {g} = makeFreshLabState('por', ['mel']);
  g.done = [0, 1, 2, 3, 4, 5];
  delete g.story;
  g.sim.events.items = [
    {
      eventId: 'pe_later_mel',
      type: 'pet:awakened',
      simTime: 200,
      day: 3,
      importance: 5,
      participants: [{uid: g.pets[1].uid, speciesId: 'mel', name: 'あとからメロロ'}],
      summary: 'あとからメロロが覚醒した'
    }
  ];
  ensureStoryState(g);

  const sim = new SimulationManager();
  sim.bindGameState(g, 3203);
  const eng = createMainStoryEngine();
  eng.bindContext({g, simStory: sim.story, simEnabled: true, screen: 'story'});

  // Replay ch0_05_first_awakening
  assert.equal(eng.startReplay('ch0_05_first_awakening'), true);
  const ch0Views = drainStory(eng);
  const ch0Text = ch0Views.map(v => v.text).join('\n');
  assert.equal(ch0Text.includes('あとからメロロ'), false, 'MUST NOT substitute later awakened mel as starter');
  assert.ok(ch0Text.includes('はじめの仲間'), 'Must use common fallback はじめの仲間');
  assert.equal(ch0Views.some(v => v.visual.petRight?.asset === 'species-mel'), false);
  assert.equal(ch0Views.some(v => v.visual.petRight?.asset === 'species-por'), false, 'Uncertain portrait must be omitted');

  // Replay ch7_02_memory_montage
  assert.equal(eng.startReplay('ch7_02_memory_montage'), true);
  const ch7Views = drainStory(eng);
  const montage = ch7Views.find(v => v.montage)?.montage;
  const firstCard = montage.cards.find(c => c.id === 'mem_first_awakening');
  assert.equal(firstCard.petAsset, null, 'Montage mem_first_awakening must omit uncertain portrait');
  assert.equal(firstCard.caption.includes('あとからメロロ'), false);

  // Case B: Authentic day-1 awakening matching official starter='por' DOES resolve cleanly
  g.sim.events.items.unshift({
    eventId: 'pe_true_starter',
    type: 'pet:awakened',
    simTime: 5,
    day: 1,
    importance: 5,
    participants: [{uid: g.pets[0].uid, speciesId: 'por', name: 'ほしぽる'}],
    summary: 'ほしぽるが最初に目を覚ました'
  });
  sim.bindGameState(g, 3204);
  eng.bindContext({g, simStory: sim.story, simEnabled: true, screen: 'story'});
  assert.equal(eng.startReplay('ch7_02_memory_montage'), true);
  const ch7ViewsB = drainStory(eng);
  const cardB = ch7ViewsB.find(v => v.montage).montage.cards.find(c => c.id === 'mem_first_awakening');
  assert.equal(cardB.petAsset, 'species-por');
  assert.ok(cardB.caption.includes('ほしぽる'));
});

/* ==========================================================================
   V32-04. Stage 22 — 32 species lore & 70 species stories (incl. evo & fusion)
   ========================================================================== */
runTest('V32-04. Stage 22: All 32 official species have complete lore & >=2 stories (70 total), honoring evo continuity & fusion new life', () => {
  const officialIds = Object.keys(species);
  assert.equal(officialIds.length, 32);
  assert.equal(SPECIES_IDS_32.length, 32);

  const speciesEvents = LIFE_STORY_EVENTS.filter(e => e.chapterId === 'life_species');
  assert.equal(speciesEvents.length, 70);

  for (const id of officialIds) {
    const lore = SPECIES_LORE_32[id];
    assert.ok(lore, `Missing lore for species ${id}`);
    assert.ok(lore.speciesTrait && lore.individualNote && lore.celestiaNote && lore.habitat && lore.cry);
    const eps = speciesEvents.filter(e => e.speciesId === id);
    assert.ok(eps.length >= 2, `Species ${id} must have >=2 stories, got ${eps.length}`);
  }

  for (const evoId of ['pors', 'pord', 'pape', 'mele', 'miae', 'geme']) {
    assert.equal(SPECIES_LORE_32[evoId].originKind, 'evolution');
  }
  for (const fuseId of ['fusea', 'fuseb']) {
    assert.equal(SPECIES_LORE_32[fuseId].originKind, 'fusion');
    const eps = speciesEvents.filter(e => e.speciesId === fuseId);
    assert.ok(eps.length >= 2);
  }
});

/* ==========================================================================
   V32-05. Stage 23 — Per-UID individual story independence, evo & fusion
   ========================================================================== */
runTest('V32-05. Stage 23: Two same-species pets progress per-UID tracks independently; evolution keeps UID, fusion starts fresh', () => {
  const {g, starterPet: petA, extras} = makeFreshLabState('por', ['por']);
  const petB = extras[0];
  petA.name = 'あかりポルル';
  petB.name = 'しずくポルル';
  petA.bond = 60;
  petB.bond = 60;
  petA.trips = 6;
  petB.trips = 6;
  completeCh0(g);

  const sim = new SimulationManager();
  sim.bindGameState(g, 3205);
  // Set distinct personalities: petA = curious, petB = cautious & independent
  g.sim.pets[petA.uid].personality.curiosity = 92;
  g.sim.pets[petA.uid].personality.caution = 20;
  g.sim.pets[petB.uid].personality.caution = 92;
  g.sim.pets[petB.uid].personality.independence = 88;
  g.sim.pets[petB.uid].personality.curiosity = 20;

  const eng = createMainStoryEngine();
  eng.bindContext({g, simStory: sim.story, simEnabled: true, screen: 'lab'});

  // Run multi-stage track (track_craft: 0 -> 1 -> 2 -> 3) for petA ONLY
  petA.xp = 20;
  const trackIds = ['ind_track_craft_s1', 'ind_track_craft_s2', 'ind_track_craft_s3'];
  for (let i = 0; i < trackIds.length; i++) {
    assert.equal(getPetStoryStage(g, petA.uid, 'track_craft'), i);
    const ok = eng.startEvent(trackIds[i], {
      mode: 'live',
      triggerPayload: {focusPetUid: petA.uid, focusSpeciesId: petA.id}
    });
    assert.equal(ok, true, `Failed to start ${trackIds[i]} for petA`);
    const views = drainStory(eng);
    assert.ok(views.some(v => v.text.includes('あかりポルル')));
    assert.equal(getPetStoryStage(g, petA.uid, 'track_craft'), i + 1);
  }

  // petB (same species 'por', different uid) MUST still be at stage 0!
  assert.equal(getPetStoryStage(g, petB.uid, 'track_craft'), 0, 'Same-species petB must have completely independent track progress');

  // Evolve petA (por -> pors) preserving same UID -> track progress stays 3!
  petA.history.push('por');
  petA.id = 'pors';
  assert.equal(getPetStoryStage(g, petA.uid, 'track_craft'), 3, 'Evolution preserves same-UID individual track');

  // Dream Fusion creates a brand-new UID -> starts at stage 0 with zero donor inheritance
  const fusedUid = ++g.serial;
  g.pets.push({
    uid: fusedUid, id: 'fusea', name: 'あたらしい星翼', xp: 0, bond: 10, fatigue: 0, trips: 0, legacyTrips: 0, bonus: [0, 0, 0, 0, 0], history: []
  });
  assert.equal(getPetStoryStage(g, fusedUid, 'track_craft'), 0, 'Dream-fused pet starts at stage 0 (no donor inheritance)');
});

/* ==========================================================================
   V32-06. Stage 24 — Sim-grounded Friendship vs Formal Titi Bond separation
   ========================================================================== */
runTest('V32-06. Stage 24: Friendship requires simEnabled + real affinity; formal Titi bond works with sim ON and OFF', () => {
  const {g, starterPet, extras} = makeFreshLabState('por', ['mel']);
  const melPet = extras[0];
  starterPet.bond = 45;
  melPet.bond = 45;
  completeCh0(g);

  const sim = new SimulationManager();
  sim.bindGameState(g, 3206);
  const eng = createMainStoryEngine();

  // 1) simEnabled = false -> 0 friendship stories, >=1 formal bond story!
  eng.bindContext({g, simStory: sim.story, simEnabled: false, screen: 'lab'});
  const offCands = getAvailableLifeStories(eng, {screen: 'lab', maxTotal: 20});
  assert.equal(offCands.filter(c => c.category === 'friendship').length, 0, 'No friendship stories when sim OFF');
  assert.ok(offCands.filter(c => c.category === 'bond').length >= 1, 'Formal Titi bond stories MUST work when sim OFF');

  // Play a formal bond story with sim OFF
  const bondCand = offCands.find(c => c.category === 'bond');
  assert.equal(startLifeStoryCandidate(eng, bondCand), true);
  drainStory(eng);

  // 2) simEnabled = true with LOW affinity (<25) -> 0 friendship stories fabricated!
  eng.bindContext({g, simStory: sim.story, simEnabled: true, screen: 'lab'});
  const lowCands = getAvailableLifeStories(eng, {screen: 'lab', maxTotal: 20});
  assert.equal(lowCands.filter(c => c.category === 'friendship').length, 0, 'No friendship stories fabricated at low affinity');

  // 3) simEnabled = true with REAL affinity >= 55 -> friendship story triggers & records canonical pair
  const key = canonicalPairKey(starterPet.uid, melPet.uid);
  g.sim.social[key] = {
    a: Math.min(starterPet.uid, melPet.uid),
    b: Math.max(starterPet.uid, melPet.uid),
    affinity: 72,
    trust: 68,
    interactions: 15,
    lastInteractionDay: 2
  };
  sim.bindGameState(g, 3206);
  eng.bindContext({g, simStory: sim.story, simEnabled: true, screen: 'lab'});
  const hiCands = getAvailableLifeStories(eng, {screen: 'lab', maxTotal: 20});
  const friendCand = hiCands.find(c => c.category === 'friendship');
  assert.ok(friendCand, 'Real affinity 72 must unlock inter-pet friendship story');
  assert.equal(startLifeStoryCandidate(eng, friendCand), true);
  const fViews = drainStory(eng);
  const fText = fViews.map(v => v.text).join('\n');
  assert.ok(fText.includes(starterPet.name) || fText.includes(melPet.name));
  assert.equal(isPairStoryCompleted(g, starterPet.uid, melPet.uid, friendCand.event.id), true);
});

/* ==========================================================================
   V32-07. Stage 25 — Daily events (all 10 lab objects, 3 phases, anti-spam)
   ========================================================================== */
runTest('V32-07. Stage 25: 48 daily events cover all 10 LAB_OBJECT_DEFS & 3 phases; cooldown prevents spam with zero formal mutation', () => {
  assert.equal(V32_DAILY_EVENTS.length, 48);
  const episodes = V32_DAILY_EVENTS.filter(e => e.dailyKind === 'episode');
  const ambients = V32_DAILY_EVENTS.filter(e => e.dailyKind === 'ambient');
  assert.equal(episodes.length, 16);
  assert.equal(ambients.length, 32);

  const coveredObjects = new Set(V32_DAILY_EVENTS.map(e => e.labObject).filter(Boolean));
  for (const objDef of LAB_OBJECT_DEFS) {
    assert.ok(coveredObjects.has(objDef.id), `Missing daily coverage for lab object ${objDef.id}`);
  }
  const coveredPhases = new Set(V32_DAILY_EVENTS.map(e => e.conditions?.phaseIs).filter(p => Number.isInteger(p)));
  assert.deepEqual([...coveredPhases].sort(), [0, 1, 2], 'Must cover morning(0), day(1), night(2)');

  const {g} = makeFreshLabState('por');
  completeCh0(g);
  const sim = new SimulationManager();
  sim.bindGameState(g, 3207);
  const eng = createMainStoryEngine();
  eng.bindContext({g, simStory: sim.story, simEnabled: true, screen: 'lab'});

  const amb = getAmbientWorkshopNote(eng);
  assert.ok(amb && amb.text.length > 5);
  assert.equal(amb.text.includes('undefined'), false);
  assert.equal(amb.text.includes('{{'), false);

  const petsBefore = JSON.stringify(g.pets);
  const invBefore = JSON.stringify(g.inv);
  const dailyCand = getAvailableLifeStories(eng, {screen: 'lab', maxTotal: 20}).find(c => c.category === 'daily');
  assert.ok(dailyCand, 'Expected at least 1 ready daily episode');
  assert.equal(startLifeStoryCandidate(eng, dailyCand), true);
  drainStory(eng);

  // Anti-spam cooldown: immediately on the same step, daily episode must NOT fire again!
  const afterDaily = getAvailableLifeStories(eng, {screen: 'lab', maxTotal: 20}).filter(c => c.category === 'daily');
  assert.equal(afterDaily.length, 0, 'Cooldown must suppress immediate repeat daily episodes');
  assert.equal(JSON.stringify(g.pets), petsBefore, 'Daily story must not mutate formal g.pets');
  assert.equal(JSON.stringify(g.inv), invBefore, 'Daily story must not mutate formal g.inv');
});

/* ==========================================================================
   V32-08. Stage 26 — 6-region ecology stories & strict phenomenon gating
   ========================================================================== */
runTest('V32-08. Stage 26: 36 ecology stories (6 per region); phenomenon stories strictly gated on real active phenomenon', () => {
  assert.equal(V32_ECOLOGY_EVENTS.length, 36);
  for (let a = 0; a < areas.length; a++) {
    const list = V32_ECOLOGY_EVENTS.filter(e => e.areaId === a);
    assert.equal(list.length, 6, `Region ${a} must have 6 ecology stories`);
  }

  const {g} = makeFreshLabState('por');
  completeCh0(g);
  g.regions[0].materials.push('sugar'); // Region 0 officially visited
  const sim = new SimulationManager();
  sim.bindGameState(g, 3208);
  const eng = createMainStoryEngine();

  // No active phenomenon in Region 0 -> eco_r0_06_pollen_phenomenon MUST NOT be eligible
  eng.bindContext({g, simStory: sim.story, simEnabled: true, screen: 'map'});
  const noPhen = getAvailableLifeStories(eng, {screen: 'map', areaId: 0, maxTotal: 20});
  assert.equal(noPhen.some(c => c.event.id === 'eco_r0_06_pollen_phenomenon'), false, 'Phenomenon story must NOT trigger without active phenomenon');

  // Inject real active regional phenomenon in Region 0 -> now eligible!
  sim.phenomena.active.push({
    id: 'ph_test_1',
    defId: 'sugar_snowfall',
    scope: 'region',
    areaId: 0,
    name: 'こんぺいとうの星雪',
    participants: [],
    participantRoles: [],
    skills: [],
    remaining: 30,
    duration: 30
  });
  const withPhen = getAvailableLifeStories(eng, {screen: 'map', areaId: 0, maxTotal: 20});
  assert.ok(withPhen.some(c => c.event.id === 'eco_r0_06_pollen_phenomenon'), 'Active regional phenomenon must unlock eco_r0_06_pollen_phenomenon');

  // With simEnabled = false -> phenomenon story strictly disabled!
  eng.bindContext({g, simStory: sim.story, simEnabled: false, screen: 'map'});
  const simOff = getAvailableLifeStories(eng, {screen: 'map', areaId: 0, maxTotal: 20});
  assert.equal(simOff.some(c => c.event.id === 'eco_r0_06_pollen_phenomenon'), false);
});

/* ==========================================================================
   V32-09. Stage 27 — Deterministic local emergent narrator & archive-safe fallback
   ========================================================================== */
runTest('V32-09. Stage 27: 36 emergent templates, deterministic local composition, causal chains & archive-safe fallback', () => {
  assert.equal(V32_EMERGENT_EVENTS.length, 36);
  const {g, starterPet, extras} = makeFreshLabState('por', ['pap']);
  completeCh0(g);

  // Add real active causal chain + an archived minimal persistent event
  g.sim.events.items.push(
    {
      eventId: 'pe_cause_1',
      type: 'action:completed',
      simTime: 100,
      day: 2,
      importance: 3,
      participants: [{uid: starterPet.uid, speciesId: 'por', name: starterPet.name}],
      summary: `${starterPet.name}がオルゴールをそっと鳴らした`
    },
    {
      eventId: 'pe_phen_2',
      type: 'phenomenon:lab',
      simTime: 104,
      day: 2,
      importance: 5,
      causeEventId: 'pe_cause_1',
      participants: [
        {uid: starterPet.uid, speciesId: 'por', name: starterPet.name},
        {uid: extras[0].uid, speciesId: 'pap', name: extras[0].name}
      ],
      outcome: {phenomenonName: '星屑の共鳴光'},
      summary: '星屑工房に星屑の共鳴光が広がった'
    }
  );
  g.sim.events.archive.push({
    eventId: 'pe_arch_1',
    type: 'phenomenon:region',
    simTime: null,
    day: 1,
    areaId: 0,
    importance: 4,
    isArchived: true,
    participants: [],
    summary: '旧セーブの記憶記録から復元された出来事'
  });

  const sim = new SimulationManager();
  sim.bindGameState(g, 3209);

  // simEnabled = false -> silent!
  assert.deepEqual(findReadyEmergentStories(g, sim.story, false), []);

  // Deterministic check: calling twice yields identical result
  const r1 = findReadyEmergentStories(g, sim.story, true, {includeArchived: true, limit: 5});
  const r2 = findReadyEmergentStories(g, sim.story, true, {includeArchived: true, limit: 5});
  assert.ok(r1.length >= 1, 'Expected ready emergent story from real persistent events');
  assert.deepEqual(r1.map(x => `${x.eventId}:${x.sourceEventId}`), r2.map(x => `${x.eventId}:${x.sourceEventId}`), 'Emergent composition must be deterministic');

  // Verify causal-chain emergent story plays cleanly
  const phenInst = r1.find(x => x.sourceEventId === 'pe_phen_2');
  assert.ok(phenInst, 'Expected emergent instance for pe_phen_2');
  assert.ok(phenInst.triggerPayload.emergentContext.causeLine.includes('オルゴール'));

  const eng = createMainStoryEngine();
  eng.bindContext({g, simStory: sim.story, simEnabled: true, screen: 'lab'});
  assert.equal(eng.startEvent(phenInst.template.id, {mode: 'live', triggerPayload: phenInst.triggerPayload}), true);
  const views = drainStory(eng);
  const allText = views.map(v => v.text).join('\n');
  assert.equal(allText.includes('undefined'), false);
  assert.equal(allText.includes('{{'), false);

  // Archive-safe fallback check: archived event with missing details NEVER leaks placeholder text or fabricates names
  const archEv = sim.story.queryPersistentEvents({type: 'phenomenon:region', includeArchived: true}).find(e => e.eventId === 'pe_arch_1');
  assert.ok(archEv);
  const archInst = composeEmergentStoryInstance(g, sim.story, true, archEv);
  assert.ok(archInst);
  assert.equal(archInst.triggerPayload.emergentContext.isArchived, true);
  assert.equal(archInst.triggerPayload.emergentContext.summary.includes('旧セーブの記憶記録から復元された出来事'), false);
  assert.equal(archInst.triggerPayload.emergentContext.summary.includes('undefined'), false);
});

/* ==========================================================================
   V32-10. Stage 28 — Memory Album read-only, frozen cast, fusion UID isolation & UI
   ========================================================================== */
runTest('V32-10. Stage 28: Memory Album is read-only, freezes cast against rename/evolve/swap, isolates fused UID, replays cleanly', () => {
  const {g, starterPet, extras} = makeFreshLabState('por', ['pap']);
  starterPet.name = 'さいしょのポルル';
  completeCh0(g);

  const sim = new SimulationManager();
  sim.bindGameState(g, 3210);
  const eng = createMainStoryEngine();
  eng.bindContext({g, simStory: sim.story, simEnabled: true, screen: 'lab'});

  // Complete a species story for starterPet live
  const ok = eng.startEvent('sp_por_01_starlight_breath', {
    mode: 'live',
    triggerPayload: {focusPetUid: starterPet.uid, focusSpeciesId: 'por'}
  });
  assert.equal(ok, true);
  drainStory(eng);
  assert.ok(g.story.album.length >= 1);

  // Now heavily mutate starterPet: rename + evolve por -> pors + swap party!
  starterPet.name = '進化後ステラ';
  starterPet.history.push('por');
  starterPet.id = 'pors';
  g.party = [extras[0].uid];

  // Add a Dream-Fused pet with brand-new UID
  const fusedUid = ++g.serial;
  g.pets.push({
    uid: fusedUid, id: 'fuseb', name: '新生セラフィ', xp: 0, bond: 15, fatigue: 0, trips: 0, legacyTrips: 0, bonus: [0, 0, 0, 0, 0], history: []
  });

  // 1) Read-only check
  const snapBefore = JSON.stringify(g);
  const albumAll = buildMemoryAlbumView(g, {engine: eng, simStory: sim.story, simEnabled: true, category: 'all'});
  assert.equal(JSON.stringify(g), snapBefore, 'buildMemoryAlbumView MUST be strictly read-only');
  assert.equal(ALBUM_CATEGORIES.length, 9);

  // 2) Frozen cast check on album card & replay
  const spEntry = albumAll.entries.find(e => e.eventId === 'sp_por_01_starlight_breath');
  assert.ok(spEntry, 'Frozen species album entry must exist');
  assert.equal(spEntry.participants[0].name, 'さいしょのポルル', 'Album must keep frozen original name');
  assert.equal(spEntry.participants[0].assetId, 'species-por', 'Album must keep frozen original portrait');

  assert.equal(eng.startAlbumReplay(spEntry), true);
  const replayViews = drainStory(eng);
  const replayText = replayViews.map(v => v.text).join('\n');
  assert.ok(replayText.includes('さいしょのポルル'), 'Frozen replay must show original name');
  assert.equal(replayText.includes('進化後ステラ'), false, 'Frozen replay must NOT leak renamed/evolved name');
  assert.equal(JSON.stringify(g), snapBefore, 'startAlbumReplay MUST NOT mutate save state');

  // 3) Dream-fusion per-UID timeline isolation
  const fusedTimeline = buildMemoryAlbumView(g, {engine: eng, simStory: sim.story, simEnabled: true, petUid: fusedUid});
  assert.equal(fusedTimeline.entries.length, 0, 'Newly fused pet MUST NOT inherit donor album entries');

  // 4) Journal UI rendering check across all 4 tabs & Main Story count stays / 56
  for (const tab of ['chapters', 'life', 'album', 'archives']) {
    const html = renderStoryJournalScreen(g, eng, {journalTab: tab, albumCategory: 'all'});
    assert.ok(html.includes('研究日誌・物語の回想'));
    assert.ok(html.includes('/ 56'), `Main story count on tab ${tab} must remain / 56`);
    assert.equal(html.includes('/ 314'), false, 'Must NEVER show / 314 completion pressure');
    assert.equal(html.includes('undefined'), false, `Found undefined in journal tab ${tab}`);
  }

  // Non-intrusive Lab & Map helpers render cleanly
  const labHtml = renderLabLifeNotice(getAvailableLifeStories(eng, {screen: 'lab', maxTotal: 4}), getAmbientWorkshopNote(eng));
  assert.equal(labHtml.includes('undefined'), false);
  const mapHtml = renderMapEcologyNotice(getAvailableLifeStories(eng, {screen: 'map', maxTotal: 4, includeDailyEpisodes: false}).filter(c => c.category === 'ecology'));
  assert.equal(mapHtml.includes('undefined'), false);
});

/* ==========================================================================
   V32-11. Main Story priority preemption & Formal Core SHA-256 preservation
   ========================================================================== */
runTest('V32-11. Main Story preempts all Ver.3.2 stories; formal core & 132 art files match Ver.3.1 SHA-256 100%', () => {
  const {g} = makeFreshLabState('por');
  // Leave ch0_06_workshop_new_life incomplete so a required Main Story event is matching on 'lab'
  const eng = createMainStoryEngine();
  eng.bindContext({g, simStory: null, simEnabled: false, screen: 'lab'});
  // Queue a required main story event
  eng.queue.push({eventId: 'ch0_06_workshop_new_life', trigger: 'chain', triggerPayload: null, screen: 'lab'});
  const yielded = getAvailableLifeStories(eng, {screen: 'lab', maxTotal: 10});
  assert.deepEqual(yielded, [], 'Life-story director MUST yield completely when a required Main Story event is queued');

  // Verify SHA-256 of untouched formal core + 132 official art assets against yumeiro-v3.1-core-sha256.txt
  const manifest = fs.readFileSync(path.join(ROOT, 'yumeiro-v3.1-core-sha256.txt'), 'utf8');
  const expectedUntouched = new Set([
    'asset-files.mjs', 'assets.mjs', 'audio.mjs', 'data.mjs', 'formal-data.mjs',
    'game.mjs', 'index.html', 'package.json', 'research.mjs', 'server.js', 'ui-ornaments.mjs'
  ]);
  let checkedCount = 0;
  for (const line of manifest.split('\n')) {
    const m = line.match(/^([0-9a-f]{64})  (.+)$/);
    if (!m) continue;
    const [, expectedHash, relPath] = m;
    if (expectedUntouched.has(relPath) || relPath.startsWith('art/final/')) {
      const actualHash = crypto.createHash('sha256').update(fs.readFileSync(path.join(ROOT, relPath))).digest('hex');
      assert.equal(actualHash, expectedHash, `SHA-256 mismatch on protected file ${relPath}`);
      checkedCount++;
    }
  }
  assert.equal(checkedCount, 11 + 132, 'Must verify all 11 core files + 132 official art files');
});

console.log('============================================================');
console.log(`VER.3.2 VERIFICATION SUMMARY: ${passed} passed, ${failed} failed (total ${passed + failed})`);
console.log('============================================================');
if (failed > 0) process.exit(1);
