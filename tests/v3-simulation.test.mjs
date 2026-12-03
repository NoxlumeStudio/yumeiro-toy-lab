/**
 * YUMEIRO TOY LAB — Ver.3.0 Dream World Life Simulation Verification Suite
 * Covers Sections 83–94:
 *  - Ver.2.1 master data & 132 official assets integrity
 *  - Fixed-seed determinism & multi-seed personality behavioral divergence
 *  - Needs & emotions boundedness & zero-harm neglect immunity
 *  - Social graph, compatibility, multi-agent session lifecycle & interrupt teardown
 *  - Memory & experience recording, Utility AI bias, dedup, caps, evolution & fusion rules
 *  - Environment objects, reservations, A* waypoint pathfinding, steering & bounds safety
 *  - 6-region dynamic ecology, restoration bloom, dream circulation, non-combat wildlife
 *  - Emergent workshop & region magic phenomena, chain-depth loop protection
 *  - Time separation & idle immunity (Ver.2.1 stats/RP/tick completely untouched)
 *  - Full Ver.2.1 regression suite with simEnabled=true AND simEnabled=false
 *  - Ver.2.1 -> Ver.3.0 save migration idempotency, 30-pet save size & ms/tick benchmark
 *  - Story integration read-only interface & local HTTP delivery check
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { performance } from 'node:perf_hooks';

import * as game from '../game.mjs';
import {
  areas,
  species,
  toys,
  materials,
  awakening,
  evolution,
  fusion,
  craft,
  missions,
  contests,
} from '../data.mjs';
import { installed } from '../asset-files.mjs';
import { regionalResearch } from '../research.mjs';

import { SIM_VERSION, SIM_LIMITS, STAGE_LOGICAL, simSettingsDefaults } from '../sim/simulation-config.mjs';
import { SeededRandom, hashString } from '../sim/simulation-clock.mjs';
import { SimulationEventBus } from '../sim/simulation-events.mjs';
import {
  PERSONALITY_KEYS,
  getSpeciesBaseline,
  getSpeciesLocomotion,
  generateIndividualPersonality,
  derivePersonalitySummary,
} from '../sim/agent-personality.mjs';
import {
  NEED_KEYS,
  createInitialNeeds,
  satisfyNeeds,
} from '../sim/agent-needs.mjs';
import { SocialGraph, pairKey, computeCompatibility, deriveRelationLabel } from '../sim/agent-social.mjs';
import {
  createPetMemoryStore,
  createPetExperienceStore,
  recordMemory,
  addExperience,
  experienceBias,
  formatMemoryText,
} from '../sim/agent-memory.mjs';
import {
  LAB_OBJECT_DEFS,
  LAB_WAYPOINTS,
  findWaypointPath,
  clampToWalkable,
  EnvironmentObjectManager,
} from '../sim/environment-objects.mjs';
import { FSM } from '../sim/agent-ai.mjs';
import {
  REGION_PROFILES,
  createInitialEcology,
  updateRegionEcologyOnTick,
  applyRegionRestoration,
  describeRegionEcology,
  WildlifeController,
} from '../sim/region-ecology.mjs';
import { PHENOMENON_DEFS } from '../sim/magic-phenomena.mjs';
import { computeProceduralPose, computeDepthMetrics } from '../sim/simulation-visuals.mjs';
import {
  ensureSimState,
  enforceSaveSizeBudget,
  recordEvolutionInSim,
  recordFusionBirthInSim,
  getPetLifeProfile,
} from '../sim/simulation-save.mjs';
import { SimulationManager } from '../sim/simulation-manager.mjs';

const results = [];
const metrics = {};

async function runTest(id, name, fn) {
  const t0 = performance.now();
  try {
    const detail = await fn();
    const ms = Math.round((performance.now() - t0) * 100) / 100;
    results.push({ id, name, ok: true, ms, detail: detail || '' });
    console.log(`PASS [${id}] ${name} (${ms}ms)${detail ? ' — ' + detail : ''}`);
  } catch (err) {
    const ms = Math.round((performance.now() - t0) * 100) / 100;
    results.push({ id, name, ok: false, ms, error: err?.stack || String(err) });
    console.error(`FAIL [${id}] ${name} (${ms}ms)\n  ${err?.message || err}`);
  }
}

function makeStartedGame() {
  const g = game.fresh();
  assert.equal(game.advanceOpening(g), true);
  assert.equal(game.advanceOpening(g), true);
  assert.equal(game.advanceOpening(g), true);
  assert.equal(g.stage, 'choose');
  game.choose(g, 'por');
  assert.equal(g.stage, 'tutorial');
  const starterToy = g.toys[0];
  assert.ok(starterToy, 'starter toy granted');
  assert.equal(game.repair(g, starterToy.uid), true);
  const pet = game.awaken(g, starterToy.uid, 'por', species.por.cost);
  assert.ok(pet, 'starter awakened');
  assert.equal(g.stage, 'lab');
  return g;
}

function makeSyntheticPet(g, id) {
  const s = species[id];
  const pet = {
    uid: ++g.serial,
    id,
    name: s.name,
    bond: 2,
    xp: 0,
    bonus: [0, 0, 0, 0, 0],
    fatigue: 0,
    trips: 0,
    legacyTrips: 0,
    uses: 0,
    history: [],
  };
  g.pets.push(pet);
  if (g.party.length < 3) g.party.push(pet.uid);
  return pet;
}

function addDemoPets(g, ids) {
  for (const id of ids) makeSyntheticPet(g, id);
  return g;
}

function createHeadlessManager(g, seed = 42, extraSettings = {}) {
  const mgr = new SimulationManager();
  mgr.configure({ ...simSettingsDefaults, simEnabled: true, simAudio: false, ...extraSettings });
  mgr.bindGameState(g, seed);
  mgr.syncContext(g, 'lab', null);
  return mgr;
}

function stepSeconds(mgr, totalSec, stepSec = 0.25) {
  const steps = Math.round(totalSec / stepSec);
  mgr.stepSimulation(steps, stepSec);
}

// ============================================================================
// T01: Master Data & Formal Asset Integrity (Ver.2.1 untouched)
// ============================================================================
await runTest('T01', 'Ver.2.1 master data & 132 official assets untouched', () => {
  assert.equal(Object.keys(species).length, 32, '32 formal species');
  assert.equal(Object.keys(toys).length, 11, '11 formal toys');
  assert.equal(Object.keys(materials).length, 31, '31 formal materials');
  const awakeCount = Object.values(awakening).filter((a) => a && a.cost).length;
  assert.equal(awakeCount, 24, '24 awakening recipes');
  assert.equal(evolution.length, 6, '6 evolutions');
  assert.equal(fusion.length, 2, '2 fusions');
  assert.equal(craft.length, 3, '3 craft recipes');
  assert.equal(areas.length, 6, '6 formal areas');
  const totalNodes = areas.reduce((s, a) => s + Object.keys(a.nodes).length, 0);
  const totalEdges = areas.reduce((s, a) => s + a.edges.length, 0);
  assert.equal(totalNodes, 44, '44 exploration nodes');
  assert.equal(totalEdges, 53, '53 exploration edges');
  assert.equal(missions.length, 12, '12 missions');
  assert.equal(contests.length, 3, '3 contests');
  assert.equal(installed.length, 132, '132 installed official assets');

  for (const spId of Object.keys(species)) {
    const base = getSpeciesBaseline(spId);
    for (const k of PERSONALITY_KEYS) {
      assert.ok(base[k] >= 0 && base[k] <= 1, `${spId}.${k} out of bounds`);
    }
    const loco = getSpeciesLocomotion(spId);
    assert.ok(['walk', 'hop', 'float', 'fly', 'swim_edge'].includes(loco.mode), `valid loco for ${spId}`);
  }
  return '32 species, 6 areas, 44 nodes, 53 edges, 132 assets verified';
});

// ============================================================================
// T02: Deterministic Fixed-Seed Repeatability (Section 84)
// ============================================================================
await runTest('T02', 'Fixed-seed deterministic simulation repeatability (120s)', () => {
  const buildAndRun = () => {
    const g = makeStartedGame();
    addDemoPets(g, ['pap', 'mel', 'mia', 'gem']);
    const mgr = createHeadlessManager(g, 1337);
    stepSeconds(mgr, 120, 0.25);
    return {
      agents: mgr.agents.map((a) => ({
        uid: a.uid,
        x: Math.round(a.x * 100) / 100,
        y: Math.round(a.y * 100) / 100,
        fsm: a.fsmState,
        act: a.currentAction?.type || null,
        needs: { ...a.needs },
      })),
      social: mgr.socialGraph.serialize(),
      elapsed: Math.round(mgr.clock.elapsedSec * 100) / 100,
    };
  };

  const runA = buildAndRun();
  const runB = buildAndRun();
  assert.deepEqual(runA, runB, 'Two fixed-seed runs must match identically');
  return `seed=1337 identical across 120s (${runA.agents.length} agents)`;
});

// ============================================================================
// T03: Same-Species Individuality & Behavioral Divergence (Sections 84-85)
// ============================================================================
await runTest('T03', 'Same-species individual trait differences & behavioral divergence', () => {
  const traitsList = [];
  for (let i = 1; i <= 6; i++) {
    const t = generateIndividualPersonality('por', `pet_same_${i}`, new SeededRandom(hashString(`same_${i}`)));
    traitsList.push(t);
    const summary = derivePersonalitySummary(t, 'por');
    assert.ok(summary.tags.length >= 2 && summary.blurb.length > 0);
  }
  let maxDiff = 0;
  for (let i = 0; i < traitsList.length; i++) {
    for (let j = i + 1; j < traitsList.length; j++) {
      for (const k of PERSONALITY_KEYS) {
        maxDiff = Math.max(maxDiff, Math.abs(traitsList[i][k] - traitsList[j][k]));
      }
    }
  }
  assert.ok(maxDiff >= 0.12, `expected individual spread >= 0.12, got ${maxDiff.toFixed(3)}`);

  const runWithTraits = (customTraits, seed) => {
    const g = makeStartedGame();
    addDemoPets(g, ['por']);
    ensureSimState(g, seed);
    const targetPet = g.pets[1];
    g.sim.pets[String(targetPet.uid)].personality = { ...customTraits };
    const mgr = createHeadlessManager(g, seed);
    const counts = {};
    for (let i = 0; i < 1600; i++) {
      mgr.stepSimulation(1, 0.25);
      const ag = mgr.agents.find((a) => a.uid === targetPet.uid);
      if (ag?.fsmState === FSM.INTERACTING || ag?.fsmState === FSM.SLEEPING || ag?.fsmState === FSM.RESTING) {
        const k = ag.currentAction?.type || ag.fsmState;
        counts[k] = (counts[k] || 0) + 1;
      }
    }
    return counts;
  };

  const curiousCounts = runWithTraits(
    { curiosity: 0.96, sociability: 0.25, activity: 0.88, caution: 0.2, affection: 0.4, focus: 0.8, sensitivity: 0.75, independence: 0.7 },
    77
  );
  const sleepyCounts = runWithTraits(
    { curiosity: 0.15, sociability: 0.25, activity: 0.15, caution: 0.85, affection: 0.8, focus: 0.35, sensitivity: 0.3, independence: 0.3 },
    78
  );
  const curiousActive = (curiousCounts.inspect_object || 0) + (curiousCounts.observe_window || 0) + (curiousCounts.play_with_toy || 0) + (curiousCounts.roam || 0) + (curiousCounts.skill_glow || 0) + (curiousCounts.explore_corner || 0);
  const sleepyRest = (sleepyCounts.nap || 0) + (sleepyCounts.rest_cushion || 0) + (sleepyCounts.sleep || 0) + (sleepyCounts.rest || 0);
  assert.ok(Object.keys(curiousCounts).length >= 2, 'curious pet exhibits varied behaviors');
  assert.ok(Object.keys(sleepyCounts).length >= 2, 'sleepy pet exhibits varied behaviors');
  assert.notDeepEqual(curiousCounts, sleepyCounts, 'behavioral distributions diverge');
  return `maxTraitSpread=${maxDiff.toFixed(2)}, curiousKinds=${Object.keys(curiousCounts).length}, sleepyRestTicks=${sleepyRest}, curiousActiveTicks=${curiousActive}`;
});

// ============================================================================
// T04: Needs Boundedness, Fulfillment & Zero-Harm Neglect Immunity (Section 85)
// ============================================================================
await runTest('T04', 'Needs stay bounded [0,100], fulfill cleanly, and neglect causes zero harm', () => {
  const g = makeStartedGame();
  addDemoPets(g, ['pap', 'mel']);
  const snapBefore = g.pets.map((p) => ({ uid: p.uid, xp: p.xp, bond: p.bond, fatigue: p.fatigue, bonus: [...p.bonus] }));
  const mgr = createHeadlessManager(g, 99);

  const emotionsSeen = new Set();
  for (let i = 0; i < 2400; i++) {
    mgr.stepSimulation(1, 0.25); // 600 simulated seconds
    for (const a of mgr.agents) {
      for (const k of NEED_KEYS) {
        assert.ok(Number.isFinite(a.needs[k]) && a.needs[k] >= 0 && a.needs[k] <= 100, `need ${k} out of range: ${a.needs[k]}`);
      }
      if (a.emotion?.id) emotionsSeen.add(a.emotion.id);
    }
  }

  const snapAfter = g.pets.map((p) => ({ uid: p.uid, xp: p.xp, bond: p.bond, fatigue: p.fatigue, bonus: [...p.bonus] }));
  assert.deepEqual(snapAfter, snapBefore, '600s neglect must not alter formal pet stats');
  assert.ok(emotionsSeen.size >= 2, `expected >= 2 emotion states over 600s, got ${[...emotionsSeen].join(',')}`);

  const needs = createInitialNeeds('test_u');
  needs.play = 20;
  satisfyNeeds(needs, { play: 35 });
  assert.ok(needs.play >= 54 && needs.play <= 100, 'satisfyNeeds increases need cleanly');

  return `600s neglect safe; emotionsSeen=[${[...emotionsSeen].join(', ')}]`;
});

// ============================================================================
// T05: Social Graph, Multi-Agent Sessions & Safe Interrupt Teardown (Section 86)
// ============================================================================
await runTest('T05', 'Social graph, multi-agent session lifecycle, group cap & interrupt safety', () => {
  const sg = new SocialGraph();
  const pA = { uid: 1, id: 'por' };
  const pB = { uid: 2, id: 'pap' };
  const persA = generateIndividualPersonality('por', 1, new SeededRandom(1));
  const persB = generateIndividualPersonality('pap', 2, new SeededRandom(2));

  assert.equal(Object.keys(sg.edges).length, 0, 'store starts empty');
  const compat = computeCompatibility(pA, persA, pB, persB);
  assert.ok(compat >= 0 && compat <= 1);
  assert.equal(sg.getEdge(1, 2), null, 'getEdge does not mutate');

  assert.equal(pairKey(2, 1), pairKey(1, 2));
  const rec1 = sg.recordInteraction(pA, persA, pB, persB, 'play', 1);
  assert.ok(rec1 && rec1.isFirstMeeting === true);
  assert.ok(rec1.edge.affinity > 0);
  assert.ok(deriveRelationLabel(rec1.edge).length > 0);

  // Oversized group rejected (> maxGroupSize)
  const tooBig = sg.startSession({
    kind: 'play',
    initiatorUid: 1,
    partnerUids: [2, 3, 4, 5],
    anchorX: 460,
    anchorY: 360,
    durationSec: 6,
    simTime: 10,
  });
  assert.equal(tooBig, null, `group larger than maxGroupSize(${SIM_LIMITS.maxGroupSize}) rejected`);

  // Valid 2-agent session start & busy guard
  const sess = sg.startSession({
    kind: 'play',
    initiatorUid: 1,
    partnerUids: [2],
    anchorX: 460,
    anchorY: 360,
    durationSec: 6,
    simTime: 10,
  });
  assert.ok(sess, 'session started');
  assert.equal(sg.isBusy(1), true);
  assert.equal(sg.isBusy(2), true);

  // Duplicate start while busy rejected
  const dupSess = sg.startSession({
    kind: 'greet',
    initiatorUid: 1,
    partnerUids: [3],
    anchorX: 460,
    anchorY: 360,
    durationSec: 5,
    simTime: 11,
  });
  assert.equal(dupSess, null, 'busy agent cannot start overlapping session');

  // Interrupt teardown: one member leaving a 2-agent session tears down cleanly for both
  sg.leaveSession(1);
  assert.equal(sg.getSessionFor(1), null, 'agent 1 released');
  assert.equal(sg.getSessionFor(2), null, 'partner 2 also released cleanly');

  // Prune orphan UIDs
  sg.recordInteraction(pA, persA, { uid: 999, id: 'mel' }, persB, 'greet', 2);
  sg.prune(new Set([1, 2, 3]));
  assert.equal(sg.getEdge(1, 999), null, 'orphan edge pruned');

  return `compat=${compat.toFixed(2)}, label=${deriveRelationLabel(sg.getEdge(1, 2))}`;
});

// ============================================================================
// T06: Memory, Experience Bias, Dedup, Caps, Evolution & Fusion Rules (Section 87)
// ============================================================================
await runTest('T06', 'Memory recording, Utility AI experience bias, dedup, caps, evolution & fusion', () => {
  const mem = createPetMemoryStore();
  const exp = createPetExperienceStore();

  recordMemory(mem, { kind: 'awaken', day: 1, phase: 0, mood: 'happy' });
  recordMemory(mem, { kind: 'evolve', day: 2, phase: 1, extra: 'pors', mood: 'excited' });
  for (let i = 0; i < 40; i++) {
    recordMemory(mem, { kind: 'play_object', day: 3 + i, phase: i % 3, objectId: `obj_${i}`, mood: 'happy' });
  }
  assert.equal(mem.important.length, 2, 'important memories protected under recent flood');
  assert.ok(mem.recent.length <= SIM_LIMITS.maxRecentMemories, `recent capped at ${SIM_LIMITS.maxRecentMemories}`);

  // Unique milestone dedup
  const dupAwaken = recordMemory(mem, { kind: 'awaken', day: 5, phase: 0, mood: 'happy' });
  assert.equal(dupAwaken, false, 'duplicate awaken milestone rejected');

  // Back-to-back identical recent dedup
  recordMemory(mem, { kind: 'titi_interact', day: 10, phase: 0, objectId: 'titi_spot', mood: 'happy' });
  const dupRecent = recordMemory(mem, { kind: 'titi_interact', day: 10, phase: 0, objectId: 'titi_spot', mood: 'happy' });
  assert.equal(dupRecent, false, 'back-to-back duplicate recent memory rejected');

  assert.equal(experienceBias(exp, 'objects', 'musicbox'), 0);
  addExperience(exp, 'objects', 'musicbox', 12);
  const b = experienceBias(exp, 'objects', 'musicbox');
  assert.ok(b > 0 && b <= 0.14, `experience bias bounded: ${b}`);

  const text = formatMemoryText(mem.important[0]);
  assert.ok(text.length > 0, 'Japanese memory formatting produces text');

  // Evolution preserves memories & experience; Fusion keeps both donors alive with lineage memory
  const g = makeStartedGame();
  addDemoPets(g, ['pap']);
  ensureSimState(g, 55);
  const pPor = g.pets[0];
  const pPap = g.pets[1];
  const recPor = g.sim.pets[String(pPor.uid)];
  recordMemory(recPor.memory, { kind: 'expedition', day: 2, phase: 0, areaId: 0, mood: 'curious' });
  addExperience(recPor.experience, 'actions', 'skill_sing', 4);
  const recentBeforeEvo = recPor.memory.recent.length;

  recordEvolutionInSim(g, pPor);
  assert.equal(recPor.memory.recent.length, recentBeforeEvo, 'recent memories preserved on evolution');
  assert.equal(recPor.experience.actions.skill_sing, 4, 'experience preserved on evolution');
  assert.ok(recPor.memory.important.some((m) => m.kind === 'evolve'), 'evolution memory added');

  const fused = makeSyntheticPet(g, 'fusea');
  recordFusionBirthInSim(g, fused, pPor, pPap, new SeededRandom(55));
  assert.ok(g.pets.some((p) => p.uid === pPor.uid), 'donor A preserved');
  assert.ok(g.pets.some((p) => p.uid === pPap.uid), 'donor B preserved');
  const recFused = g.sim.pets[String(fused.uid)];
  assert.ok(recFused, 'fused pet has sim record');
  assert.ok(recFused.memory.important.some((m) => m.kind === 'fusion_birth'), 'fused birth memory recorded');
  assert.ok(recPor.memory.important.some((m) => m.kind === 'phenomenon' && m.otherUid === fused.uid), 'donor A recorded fusion birth pride');

  return `expBias=${b.toFixed(3)}, important=${mem.important.length}, recentCap=${mem.recent.length}`;
});

// ============================================================================
// T07: Environment Objects, Reservations, Pathfinding & Bounds (Section 88)
// ============================================================================
await runTest('T07', 'Workshop environment objects, reservations, A* pathfinding & walkable bounds', () => {
  assert.equal(LAB_OBJECT_DEFS.length, 10, '10 scene-aligned workshop objects');
  assert.equal(LAB_WAYPOINTS.length, 14, '14 connected waypoints');

  for (const obj of LAB_OBJECT_DEFS) {
    assert.ok(obj.x >= 0 && obj.x <= STAGE_LOGICAL.width, `${obj.id}.x inside stage`);
    assert.ok(obj.y >= 0 && obj.y <= STAGE_LOGICAL.height, `${obj.id}.y inside stage`);
  }

  const pathPts = findWaypointPath(210, 390, 740, 345, false);
  assert.ok(pathPts.length >= 2, 'valid path found');
  const clamped = clampToWalkable(10, 10, false);
  assert.ok(clamped.x >= STAGE_LOGICAL.walkBounds.minX && clamped.y >= STAGE_LOGICAL.walkBounds.minY);

  const envMgr = new EnvironmentObjectManager();
  const r1 = envMgr.reserve('musicbox', 1, 10);
  assert.ok(r1, 'first slot reserved');
  const r2 = envMgr.reserve('musicbox', 2, 10);
  assert.ok(r2, 'second slot reserved (capacity=2)');
  const r3 = envMgr.reserve('musicbox', 3, 10);
  assert.equal(r3, null, 'third slot rejected at capacity');

  envMgr.releaseAllFor(1, 11);
  const r4 = envMgr.reserve('musicbox', 3, 11);
  assert.ok(r4, 'slot available immediately after releaseAllFor');

  envMgr.expireStale(40);
  const snap = envMgr.getReservationsSnapshot();
  assert.equal((snap.musicbox || []).length, 0, 'stale reservations purged');

  return `10 objects, 14 waypoints, pathLen=${pathPts.length}`;
});

// ============================================================================
// T08: 6-Region Ecology, Restoration Bloom, Circulation & Wildlife (Section 89)
// ============================================================================
await runTest('T08', '6-region dynamic ecology, restoration bloom, circulation & non-combat wildlife', () => {
  assert.equal(REGION_PROFILES.length, 6, '6 formal region profiles');
  const g = makeStartedGame();
  const eco = createInitialEcology([]);
  assert.equal(eco.length, 6);

  const forestBefore = eco[0].dreamEnergy;
  const cloudBefore = eco[1].dreamEnergy;

  g.done.push(0);
  applyRegionRestoration(eco, 0, g);
  assert.ok(eco[0].dreamEnergy > forestBefore, 'restoration boosts region dream energy');
  assert.equal(eco[0].restored, true);

  const rng = new SeededRandom(2026);
  for (let t = 0; t < 120; t++) {
    updateRegionEcologyOnTick(eco, g, rng);
    for (const r of eco) {
      assert.ok(r.dreamEnergy >= 0 && r.dreamEnergy <= 100);
      assert.ok(r.magicActivity >= 0 && r.magicActivity <= 100);
      assert.ok(r.wildlifeActivity >= 0 && r.wildlifeActivity <= 100);
      assert.ok(r.resourceVitality >= 0 && r.resourceVitality <= 100);
      assert.ok(r.signature >= 0 && r.signature <= 100);
    }
  }
  assert.ok(eco[1].dreamEnergy !== cloudBefore, 'linked region responded to circulation/tick');

  for (let i = 0; i < 6; i++) {
    const desc = describeRegionEcology(eco[i], 0);
    assert.ok(desc.atmosphere.length > 0 && desc.signatureLabel.length > 0);
  }

  const wc = new WildlifeController();
  const spawned = wc.spawnForRegion(0, eco[0], rng);
  assert.ok(spawned.length >= 1 && spawned.length <= SIM_LIMITS.maxWildlifeAgents);
  wc.step(1.0, 1.0, eco[0], rng);
  const greet = wc.interact(spawned[0].id, [g.pets[0]], 2.0);
  assert.ok(greet && greet.text.length > 0, 'wildlife greeting produces warm non-combat reaction');

  return `forestEnergy ${forestBefore}->${eco[0].dreamEnergy}, wildlife=${spawned.length}`;
});

// ============================================================================
// T09: Emergent Magic Phenomena & Chain-Depth Guard (Section 90)
// ============================================================================
await runTest('T09', 'Emergent workshop & region phenomena + chain-depth loop protection', () => {
  const g = makeStartedGame();
  addDemoPets(g, ['pap', 'mel']);
  const mgr = createHeadlessManager(g, 314);

  // Run enough ticks / emit resonant lab action to test emergent chain
  const ph = mgr.triggerDebugPhenomenon('lab_starlight');
  assert.ok(ph, 'workshop phenomenon triggered');
  assert.ok(mgr.phenomena.getActive('lab').length >= 1);

  // Test emergent trigger from resonant workshop action (high-synergy near agents)
  const petsByUid = new Map(g.pets.map((p) => [p.uid, p]));
  let emergentSpawned = null;
  for (let attempt = 0; attempt < 20 && !emergentSpawned; attempt++) {
    mgr.phenomena.clearScope('lab');
    emergentSpawned = mgr.phenomena.maybeTriggerFromLabEvent(
      {
        type: 'agent:action_start',
        payload: { actionType: 'skill_sing', x: mgr.agents[0].x, y: mgr.agents[0].y },
        chainId: `test_c_${attempt}`,
        chainDepth: 0,
      },
      mgr.agents,
      200 + attempt * 60,
      new SeededRandom(10 + attempt),
      mgr.eventBus,
      g,
      mgr.socialGraph,
      petsByUid,
      () => {}
    );
  }
  assert.ok(emergentSpawned, 'emergent phenomenon sparked from resonant lab action');
  const hasPhenMem = mgr.agents.some((a) =>
    g.sim.pets[String(a.uid)]?.memory?.recent?.some((m) => m.kind === 'phenomenon')
  );
  assert.ok(hasPhenMem, 'participating workshop pets recorded shared phenomenon memory');

  // Event bus chain depth guard prevents infinite recursion
  const bus = new SimulationEventBus();
  let received = 0;
  bus.on('test_ping', (ev) => {
    received++;
    bus.emit('test_ping', { n: received }, { chainId: ev.chainId, chainDepth: ev.chainDepth + 1, simTime: 1, dedupKey: `k${received}` });
  });
  bus.emit('test_ping', { n: 0 }, { simTime: 1, dedupKey: 'k0' });
  assert.ok(received <= SIM_LIMITS.maxChainDepth + 1, `chain guard stopped recursion at ${received}`);

  const defs = Object.values(PHENOMENON_DEFS);
  assert.equal(defs.filter((d) => d.scope === 'lab').length, 4, '4 workshop phenomena');
  assert.equal(defs.filter((d) => d.scope === 'region').length, 8, '8 region phenomena');

  return `emergent=${emergentSpawned.name}, chainStoppedAt=${received}, defs=${defs.length}`;
});

// ============================================================================
// T10: Time Separation & Idle Immunity (Section 91)
// ============================================================================
await runTest('T10', 'Time separation & idle immunity (600s sim leaves Ver.2.1 state unchanged)', () => {
  const g = makeStartedGame();
  addDemoPets(g, ['pap', 'mel', 'mia']);
  const mgr = createHeadlessManager(g, 777);

  const before = {
    tick: g.tick,
    rp: g.rp,
    inv: { ...g.inv },
    done: [...g.done],
    pets: g.pets.map((p) => ({ uid: p.uid, xp: p.xp, bond: p.bond, fatigue: p.fatigue, bonus: [...p.bonus] })),
  };

  stepSeconds(mgr, 600, 0.25);

  const after = {
    tick: g.tick,
    rp: g.rp,
    inv: { ...g.inv },
    done: [...g.done],
    pets: g.pets.map((p) => ({ uid: p.uid, xp: p.xp, bond: p.bond, fatigue: p.fatigue, bonus: [...p.bonus] })),
  };

  assert.deepEqual(after, before, 'Ver.2.1 progression/resources/stats must be bit-for-bit identical after 600s idle sim');
  assert.ok(mgr.clock.elapsedSec >= 599, 'simulation clock actually advanced 600s');

  const greetRes = mgr.greetLabPet(g.pets[0].uid);
  assert.ok(greetRes?.line?.length > 0);
  assert.equal(g.rp, before.rp);
  assert.equal(g.pets[0].bond, before.pets[0].bond);
  assert.equal(g.pets[0].xp, before.pets[0].xp);

  return `600s sim elapsed (${mgr.clock.elapsedSec.toFixed(0)}s), 0 formal state mutations`;
});

// ============================================================================
// T11: Full Ver.2.1 Regression Test (simEnabled=true AND simEnabled=false)
// ============================================================================
async function runFullV21Progression(simEnabled) {
  const g = game.fresh();
  const mgr = new SimulationManager();
  mgr.configure({ ...simSettingsDefaults, simEnabled, simAudio: false });
  mgr.bindGameState(g, 101);

  // 1. Prologue -> choose starter -> repair -> awaken
  assert.equal(game.advanceOpening(g), true);
  assert.equal(game.advanceOpening(g), true);
  assert.equal(game.advanceOpening(g), true);
  game.choose(g, 'por');
  const starterToy = g.toys[0];
  assert.equal(game.repair(g, starterToy.uid), true);
  const p0 = game.awaken(g, starterToy.uid, 'por', species.por.cost);
  assert.ok(p0);
  mgr.onGameEvent('awaken', { pet: p0 });
  mgr.syncContext(g, 'lab', null);
  if (simEnabled) stepSeconds(mgr, 5, 0.25);

  // 2. Repair second toy & awaken 'pap'
  const secondToy = game.keepToy(g, species.pap.toy);
  game.grant(g, toys[secondToy.id].repair);
  game.grant(g, species.pap.cost);
  assert.equal(game.repair(g, secondToy.uid), true);
  const p1 = game.awaken(g, secondToy.uid, 'pap', species.pap.cost);
  assert.ok(p1);
  mgr.onGameEvent('awaken', { pet: p1 });

  // 3. Train & Rest
  game.grant(g, { sugar: 2 });
  const tr = game.train(g, p0, 'feed', 'sugar');
  assert.ok(tr, 'train succeeded');
  mgr.onGameEvent('train', { pet: p0, label: 'おやつ' });
  const tickBeforeRest = g.tick;
  game.restLab(g);
  assert.equal(g.tick, tickBeforeRest + 1);
  mgr.onGameEvent('rest_lab', {});

  // 4. Depart -> empty return must NOT credit trip progress / XP / bond
  assert.equal(game.depart(g, 0), true);
  const emptyRet = game.returnLab(g);
  assert.ok(emptyRet);
  assert.equal(emptyRet.credit, false, 'empty return must have credit=false');
  assert.equal(emptyRet.xp, 0, 'empty return grants 0 XP');
  assert.equal(emptyRet.bond, 0, 'empty return grants 0 bond');
  assert.equal(p0.trips, 0, 'empty return must not increment pet.trips');

  // 5. Depart -> move & explore enough nodes for valid trip credit -> return
  assert.equal(game.depart(g, 0), true);
  mgr.syncContext(g, 'expedition', null);
  if (simEnabled) stepSeconds(mgr, 4, 0.25);

  const area0 = areas[0];
  let performed = 0;
  const visitedNodes = new Set([g.trip.at]);
  for (let step = 0; step < 8 && performed < 2; step++) {
    const chList = game.choices(g);
    const usable = chList.find((c) => !game.actionReason(g, c));
    if (usable && game.exploreAction(g, usable.kind)) {
      performed++;
      if (performed >= 2) break;
    }
    const adj = area0.edges
      .filter(([a, b]) => a === g.trip.at || b === g.trip.at)
      .map(([a, b]) => (a === g.trip.at ? b : a));
    const next = adj.find((n) => !visitedNodes.has(n)) ?? adj[0];
    if (!next || !game.move(g, next)) break;
    visitedNodes.add(next);
  }
  assert.ok(performed >= 1, 'performed expedition actions');
  const ret = game.returnLab(g);
  assert.ok(ret);
  assert.equal(ret.credit, true, 'real expedition grants valid trip credit');
  assert.equal(p0.trips, 1, 'real expedition increments pet.trips');
  mgr.onGameEvent('expedition_return', { areaId: 0, repaired: false });

  // 6. Region restoration check (record all required regional research per Ver.2.1 invariant)
  for (const req of regionalResearch[0].required) {
    if (!g.regions[0].records.includes(req.id)) g.regions[0].records.push(req.id);
  }
  g.done.push(0);
  mgr.onGameEvent('area_restored', { areaId: 0 });
  assert.equal(game.openArea(g, 1), true, 'area 1 unlocked after area 0 done');
  assert.equal(game.openArea(g, 2), false, 'area 2 remains locked until area 1 done');

  // 7. Mission claim
  let claimedAny = false;
  for (const m of missions) {
    if (game.missionProgress(g, m) >= m.n && game.claim(g, m.id)) {
      claimedAny = true;
      break;
    }
  }
  assert.ok(claimedAny, 'at least one formal mission claimable after awakening + trip');

  // 8. Craft recipe
  const craftRec = craft[0];
  game.grant(g, craftRec.cost);
  const cr = game.craftItem(g, craftRec.out);
  assert.ok(cr, 'craft succeeded');

  // 9. Evolve p0 -> pors
  const evoRec = evolution.find((e) => e.from === 'por');
  g.rp = Math.max(g.rp, 60);
  p0.xp = 20;
  p0.bond = 15;
  p0.trips = 3;
  p0.bonus[3] = 6;
  game.grant(g, evoRec.cost);
  const evRes = game.evolve(g, p0, evoRec.to);
  assert.ok(evRes, 'evolution succeeded');
  assert.equal(p0.id, evoRec.to);
  mgr.onGameEvent('evolve', { pet: p0 });

  // 10. Fusion (donors must NOT be deleted)
  const fusRec = fusion[0];
  g.rp = Math.max(g.rp, 120);
  const donorA = makeSyntheticPet(g, 'por');
  const donorB = makeSyntheticPet(g, 'pap');
  donorA.xp = 24; donorA.bond = 14;
  donorB.xp = 24; donorB.bond = 14;
  const wandItem = game.keepToy(g, fusRec.toy);
  wandItem.fixed = true;
  game.grant(g, fusRec.cost);
  const petCountBeforeFuse = g.pets.length;
  const fuPet = game.fuse(g, fusRec.id, donorA, donorB, wandItem);
  assert.ok(fuPet, 'fusion succeeded');
  assert.equal(g.pets.length, petCountBeforeFuse + 1, 'fusion adds child and keeps both donors');
  assert.ok(g.pets.some((p) => p.uid === donorA.uid) && g.pets.some((p) => p.uid === donorB.uid), 'both donors remain in roster');
  mgr.onGameEvent('fuse', { pet: fuPet, donorA, donorB });

  // 11. Contest
  p0.fatigue = 0;
  const ct = game.enterContest(g, p0, 0, false);
  assert.ok(ct, 'contest entry succeeded');
  mgr.onGameEvent('contest', { pet: p0, won: ct.won, contestName: contests[0].name });

  // 12. Encode/Decode round-trip preserves both Ver.2.1 and Ver.3.0 state
  const encoded = JSON.stringify(g);
  const decoded = game.decode(encoded);
  assert.ok(decoded, 'game.decode succeeded');
  assert.equal(decoded.pets.length, g.pets.length);
  assert.equal(decoded.rp, g.rp);
  if (simEnabled) {
    assert.ok(decoded.sim && decoded.sim.simVersion === SIM_VERSION, 'sim state survived decode round-trip');
  }

  return { pets: g.pets.length, rp: g.rp, saveBytes: encoded.length };
}

await runTest('T11a', 'Full Ver.2.1 regression (simEnabled=true)', async () => {
  const out = await runFullV21Progression(true);
  return `pets=${out.pets}, rp=${out.rp}, saveBytes=${out.saveBytes}`;
});

await runTest('T11b', 'Full Ver.2.1 regression (simEnabled=false)', async () => {
  const out = await runFullV21Progression(false);
  return `pets=${out.pets}, rp=${out.rp}, saveBytes=${out.saveBytes}`;
});

// ============================================================================
// T12: Ver.2.1 Save Migration Idempotency & No Fabricated Memories (Section 93)
// ============================================================================
await runTest('T12', 'Ver.2.1 legacy save migration is idempotent & fabricates zero memories', () => {
  const legacy = makeStartedGame();
  addDemoPets(legacy, ['pap', 'mel']);
  delete legacy.sim;

  const decoded = game.decode(JSON.stringify(legacy));
  assert.ok(decoded && !decoded.sim, 'legacy save decodes cleanly without sim');

  ensureSimState(decoded, 4242);
  assert.equal(decoded.sim.simVersion, SIM_VERSION);
  assert.equal(Object.keys(decoded.sim.pets).length, decoded.pets.length);

  assert.equal(decoded.sim.migratedFromV2, true, 'v2 migration flag recorded');
  for (const p of decoded.pets) {
    const ps = decoded.sim.pets[String(p.uid)];
    assert.equal(ps.memory.important.length, 0, 'no fabricated important memories');
    assert.equal(ps.memory.recent.length, 0, 'no fabricated recent memories');
  }

  const snap1 = JSON.stringify(decoded.sim);
  ensureSimState(decoded, 4242);
  const snap2 = JSON.stringify(decoded.sim);
  assert.equal(snap2, snap1, 'second migration pass is strictly idempotent');

  return `migrated ${decoded.pets.length} pets idempotently with 0 fabricated memories`;
});

// ============================================================================
// T13: 30-Pet Large-Roster Performance & Save Size Budget (Section 93)
// ============================================================================
await runTest('T13', '30-pet roster performance benchmark & save size budget enforcement', () => {
  const g = makeStartedGame();
  const allSpecies = Object.keys(species);
  for (let i = 1; i < 30; i++) {
    makeSyntheticPet(g, allSpecies[i % allSpecies.length]);
  }
  assert.equal(g.pets.length, 30);

  const mgr = createHeadlessManager(g, 808);
  assert.ok(mgr.agents.length <= SIM_LIMITS.maxLabAgents, `active workshop agents capped at ${SIM_LIMITS.maxLabAgents}`);

  for (const p of g.pets) {
    const ps = g.sim.pets[String(p.uid)];
    for (let k = 0; k < 20; k++) {
      recordMemory(ps.memory, { kind: 'play_object', day: k + 1, phase: k % 3, objectId: `obj_${k}`, mood: 'happy' });
    }
    addExperience(ps.experience, 'objects', 'musicbox', 5);
  }

  const t0 = performance.now();
  mgr.stepSimulation(400, 0.25);
  const elapsedMs = performance.now() - t0;
  const avgStepMs = elapsedMs / 400;

  enforceSaveSizeBudget(g.sim);
  const simBytes = JSON.stringify(g.sim).length;
  const fullSaveBytes = JSON.stringify(g).length;
  assert.ok(simBytes <= SIM_LIMITS.maxSimSaveBytes, `sim bytes ${simBytes} <= budget ${SIM_LIMITS.maxSimSaveBytes}`);
  assert.ok(avgStepMs < 10, `average step time ${avgStepMs.toFixed(3)}ms < 10ms budget`);

  metrics.roster30AvgStepMs = Math.round(avgStepMs * 1000) / 1000;
  metrics.roster30SimBytes = simBytes;
  metrics.roster30FullSaveBytes = fullSaveBytes;

  return `avgStep=${avgStepMs.toFixed(3)}ms, simBytes=${simBytes}B, fullSave=${fullSaveBytes}B`;
});

// ============================================================================
// T14: Story Integration Read-Only Interface & Procedural Pose Sanity (Sections 71-72)
// ============================================================================
await runTest('T14', 'Story Integration API & procedural animation reduced-motion compliance', () => {
  const g = makeStartedGame();
  addDemoPets(g, ['pap']);
  const mgr = createHeadlessManager(g, 515);
  stepSeconds(mgr, 15, 0.25);

  const story = mgr.story;
  const petProf = story.getPersonalityProfile(g.pets[0].uid);
  assert.ok(petProf && petProf.summary.tags.length >= 2);
  const regEco = story.getRegionEcology(0);
  assert.ok(regEco && regEco.description.atmosphere.length > 0);
  assert.equal(typeof story.hasMetCompanion(g.pets[0].uid, g.pets[1].uid), 'boolean');
  assert.ok(Array.isArray(story.getActivePhenomena()));
  assert.ok(Array.isArray(story.getRecentStructuredEvents(10)));

  const ag = mgr.agents[0];
  const poseNormal = computeProceduralPose(ag, 12.5, false);
  const poseReduced = computeProceduralPose(ag, 12.5, true);
  assert.equal(poseReduced.offsetY, 0, 'reducedMotion zeros vertical bob');
  assert.equal(poseReduced.rotDeg, 0, 'reducedMotion zeros rotation');
  assert.ok(Number.isFinite(poseNormal.scaleX));
  const depth = computeDepthMetrics(380, false);
  assert.ok(depth.scale >= 0.8 && depth.scale <= 1.2);

  const profile = getPetLifeProfile(g, g.pets[0].uid, mgr.socialGraph);
  assert.ok(profile && profile.summary.blurb.length > 0);

  return `storyAPI=OK, reducedMotion=OK, region0Energy=${regEco.state.dreamEnergy}`;
});

// ============================================================================
// T15: Local HTTP Server Delivery Check (index + all /sim/*.mjs)
// ============================================================================
await runTest('T15', 'HTTP 200 delivery of / and all /sim/*.mjs modules on port 3000', async () => {
  const simDir = path.resolve('sim');
  const files = fs.readdirSync(simDir).filter((f) => f.endsWith('.mjs')).sort();
  assert.ok(files.length >= 14, `expected >= 14 sim modules, found ${files.length}`);

  const urls = ['/', '/ui.mjs', '/style.css', ...files.map((f) => `/sim/${f}`)];
  for (const u of urls) {
    const res = await fetch(`http://127.0.0.1:3000${u}`);
    assert.equal(res.status, 200, `HTTP 200 expected for ${u}, got ${res.status}`);
    if (u.endsWith('.mjs')) {
      const ct = res.headers.get('content-type') || '';
      assert.ok(ct.includes('javascript'), `expected JS content-type for ${u}, got ${ct}`);
    }
  }
  return `${urls.length} endpoints verified HTTP 200`;
});

// ============================================================================
// Summary
// ============================================================================
const passed = results.filter((r) => r.ok).length;
const failed = results.filter((r) => !r.ok).length;
console.log('\n============================================================');
console.log(`VER.3.0 TEST SUMMARY: ${passed}/${results.length} PASSED, ${failed} FAILED`);
if (Object.keys(metrics).length) {
  console.log('METRICS:', JSON.stringify(metrics));
}
console.log('============================================================');

if (failed > 0) {
  process.exitCode = 1;
}
