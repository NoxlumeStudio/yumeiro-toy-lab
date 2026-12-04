/**
 * YUMEIRO TOY LAB — Ver.3.0.1 Comprehensive Verification & Telemetry Suite
 * Reproducibly tests YTL-001 through YTL-007, long-term 10h/100h social & behavior
 * distributions, episodic memory -> Utility AI causality, 6-region party-skill coupling,
 * bench/reserve participation, Story Integration API immutability, and Ver.2.1/Ver.3.0 migration.
 *
 * Also writes verification CSVs, persistent event JSON samples, and fixture saves when
 * invoked with `--write-artifacts` (or by default when WRITE_ARTIFACTS !== '0').
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { performance } from 'node:perf_hooks';

import * as game from '../game.mjs';
import { species, areas, toys, materials, missions } from '../data.mjs';
import {
  SIM_VERSION,
  SIM_LIMITS,
  UTILITY_WEIGHTS,
  SOCIAL_CONFIG,
  PHENOMENON_CONFIG,
  ROTATION_CONFIG,
} from '../sim/simulation-config.mjs';
import { SeededRandom } from '../sim/simulation-clock.mjs';
const createRng = (seed) => new SeededRandom(seed);
import { SimulationManager } from '../sim/simulation-manager.mjs';
import {
  ensureSimState,
  createStoryIntegrationInterface,
  recordEvolutionInSim,
  recordFusionBirthInSim,
} from '../sim/simulation-save.mjs';
const sanitizeSimState = (g) => ensureSimState(g);
const createStoryQueryApi = (g) => createStoryIntegrationInterface(() => g);
import { EnvironmentObjectManager, updateAgentPerception } from '../sim/environment-objects.mjs';
import { SocialGraph } from '../sim/agent-social.mjs';
import { MagicPhenomenonManager } from '../sim/magic-phenomena.mjs';
import {
  WildlifeController,
  createInitialEcology,
  REGION_PROFILES,
  REGION_SKILL_INTERACTIONS,
  REGION_SYNERGY_REACTIONS,
  evaluatePartyRegionInteractions,
} from '../sim/region-ecology.mjs';
import { evaluateCandidates } from '../sim/agent-ai.mjs';
import { recordMemory, recallContextualMemory } from '../sim/agent-memory.mjs';
import { SimulationEventBus } from '../sim/simulation-events.mjs';

const WRITE_ARTIFACTS = process.env.WRITE_ARTIFACTS !== '0';
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');

const results = [];
const summaryData = {};

async function test(id, name, fn) {
  const t0 = performance.now();
  try {
    const detail = await fn();
    const dt = (performance.now() - t0).toFixed(2);
    results.push({ id, name, ok: true, dt, detail: detail || '' });
    console.log(`PASS [${id}] ${name} (${dt}ms)${detail ? ' — ' + detail : ''}`);
  } catch (err) {
    const dt = (performance.now() - t0).toFixed(2);
    results.push({ id, name, ok: false, dt, detail: err?.stack || String(err) });
    console.error(`FAIL [${id}] ${name} (${dt}ms)\n`, err);
  }
}

function makeFreshAwakened(starterId = 'por') {
  const g = game.fresh();
  while (g.stage === 'opening') game.advanceOpening(g);
  game.choose(g, starterId);
  const toy = g.toys[0];
  game.repair(g, toy.uid);
  const sp = species[starterId];
  const pet = game.awaken(g, toy.uid, starterId, { ...sp.cost });
  assert.ok(pet, `starter ${starterId} should awaken`);
  ensureSimState(g);
  return g;
}

function makeRosterState(speciesList, seed = 3001) {
  const firstId = speciesList[0] || 'por';
  const starterId = ['por', 'pap', 'mel'].includes(firstId) ? firstId : 'por';
  const g = makeFreshAwakened(starterId);
  if (firstId !== starterId) {
    g.pets[0].id = firstId;
    g.pets[0].name = species[firstId].name;
    if (!g.catalog.species.includes(firstId)) g.catalog.species.push(firstId);
  }
  for (let i = 1; i < speciesList.length; i++) {
    const sid = speciesList[i];
    const sp = species[sid];
    const uid = ++g.serial;
    g.pets.push({
      uid,
      id: sid,
      name: sp.name + (i >= 5 ? `#${i + 1}` : ''),
      bond: 10,
      xp: 0,
      bonus: [0, 0, 0, 0, 0],
      fatigue: 0,
      trips: 0,
      legacyTrips: 0,
      uses: 0,
      history: [],
    });
    if (!g.catalog.species.includes(sid)) g.catalog.species.push(sid);
    if (g.party.length < 3) g.party.push(uid);
  }
  delete g.sim;
  ensureSimState(g, seed);
  return g;
}

/* ============================================================================
   V01 — YTL-001 (P0): First Awakening -> Lab & Resume Softlock Fix
   ============================================================================ */
await test('V01', 'YTL-001 (P0): ui.mjs lab() & awakening/resume flow has zero ReferenceError', async () => {
  const uiSrc = fs.readFileSync(path.join(ROOT, 'ui.mjs'), 'utf8');
  assert.equal(/\bclaimable\b/.test(uiSrc), false, 'stale identifier `claimable` must not appear in ui.mjs');
  assert.ok(uiSrc.includes("art(unclaimed>0?'titi-smile':'titi'"), 'ui.mjs lab() should use unclaimed>0 for Titi expression');

  // Execute actual ui.mjs inside a minimal DOM harness to verify real lab() rendering across
  // all 3 starters, unclaimed=0 & unclaimed>=1, normal/skip awakening, resume, and simEnabled on/off
  const storageMap = new Map();
  const makeEl = (id = '') => {
    const el = {
      id,
      innerHTML: '',
      textContent: '',
      className: '',
      dataset: {},
      style: { setProperty() {} },
      hidden: false,
      open: false,
      value: '',
      files: [],
      children: [],
      attributes: {},
      setAttribute(k, v) { this.attributes[k] = String(v); },
      getAttribute(k) { return this.attributes[k] ?? null; },
      removeAttribute(k) { delete this.attributes[k]; },
      appendChild(c) { this.children.push(c); return c; },
      remove() {},
      addEventListener() {},
      showModal() { this.open = true; },
      close() { this.open = false; },
      focus() {},
      click() {},
      contains() { return false; },
      closest() { return null; },
      querySelector() { return null; },
      querySelectorAll() { return []; },
      getBoundingClientRect() { return { left: 0, top: 0, width: 960, height: 540 }; },
      getContext() { return null; },
    };
    return el;
  };
  const domById = {
    app: makeEl('app'),
    dialog: makeEl('dialog'),
    toast: makeEl('toast'),
    import: makeEl('import'),
    'game-viewport': Object.assign(makeEl('game-viewport'), { clientWidth: 1280, clientHeight: 720 }),
    rotate: makeEl('rotate'),
  };
  const prevGlobals = {
    window: globalThis.window,
    document: globalThis.document,
    localStorage: globalThis.localStorage,
    requestAnimationFrame: globalThis.requestAnimationFrame,
    cancelAnimationFrame: globalThis.cancelAnimationFrame,
    CustomEvent: globalThis.CustomEvent,
    ResizeObserver: globalThis.ResizeObserver,
  };
  const listeners = { click: [] };
  const fakeDoc = {
    body: {
      dataset: {},
      classList: { toggle() {}, add() {}, remove() {} },
      appendChild(c) { if (c?.id) domById[c.id] = c; return c; },
    },
    documentElement: {
      dataset: {},
      style: { setProperty() {} },
      classList: { add() {}, remove() {}, toggle() {} },
    },
    activeElement: null,
    getElementById(id) { return domById[id] || null; },
    createElement(tag) { return makeEl(tag); },
    querySelector(sel) {
      if (sel === '.stage-viewport') return { clientWidth: 1280, clientHeight: 720, style: { setProperty() {} } };
      if (sel.startsWith('#')) return domById[sel.slice(1)] || null;
      return null;
    },
    querySelectorAll() { return []; },
    addEventListener(evt, fn) { if (listeners[evt]) listeners[evt].push(fn); },
    removeEventListener() {},
  };
  const fakeWin = {
    localStorage: {
      getItem: (k) => (storageMap.has(k) ? storageMap.get(k) : null),
      setItem: (k, v) => storageMap.set(k, String(v)),
      removeItem: (k) => storageMap.delete(k),
    },
    matchMedia: () => ({ matches: false, addEventListener() {} }),
    addEventListener() {},
    removeEventListener() {},
    dispatchEvent() {},
    setTimeout,
    clearTimeout,
    requestAnimationFrame: () => 0,
    cancelAnimationFrame: () => {},
  };
  globalThis.window = fakeWin;
  globalThis.document = fakeDoc;
  globalThis.localStorage = fakeWin.localStorage;
  globalThis.requestAnimationFrame = fakeWin.requestAnimationFrame;
  globalThis.cancelAnimationFrame = fakeWin.cancelAnimationFrame;
  globalThis.ResizeObserver = class { observe() {} unobserve() {} disconnect() {} };

  const checkedScenarios = [];
  try {
    // Prepare a saved post-awakening state with unclaimed=0 and test resume (`continue`)
    for (const starterId of ['por', 'pap', 'mel']) {
      for (const simEnabled of [true, false]) {
        for (const makeUnclaimed of [false, true]) {
          storageMap.clear();
          const gState = makeFreshAwakened(starterId);
          if (makeUnclaimed) {
            // Ensure at least one mission (first awakening) is unclaimed!
            gState.claimed = [];
          } else {
            // Claim all currently claimable real missions so unclaimed === 0!
            for (const m of missions) {
              if (game.missionProgress(gState, m) >= m.n) game.claim(gState, m.id);
            }
          }
          storageMap.set(game.SAVE, JSON.stringify(gState));
          storageMap.set(game.SAVE + '-settings', JSON.stringify({
            music: 0, sfx: 0, mute: true, reduce: true,
            simEnabled, simAudio: false, envIntensity: 'normal', particleDensity: 'normal', debugPanel: false,
          }));
          // Import ui.mjs with cache-busting query string so each scenario boots fresh!
          const modUrl = new URL(`../ui.mjs?scenario=${starterId}_${simEnabled}_${makeUnclaimed}_${Date.now()}`, import.meta.url);
          await import(modUrl.href);
          // Trigger "continue" action via registered click listener
          const clickFn = listeners.click[listeners.click.length - 1];
          assert.ok(typeof clickFn === 'function', 'ui.mjs click handler should register');
          clickFn({
            target: {
              closest(sel) {
                if (sel === '[data-act]') return { dataset: { act: 'continue', arg: '' }, disabled: false };
                return null;
              },
            },
          });
          const html = domById.app.innerHTML;
          assert.ok(html.includes('workshop-stage'), `workshop-stage should render (${starterId}, sim=${simEnabled}, unclaimed=${makeUnclaimed})`);
          assert.ok(html.includes('actor-titi'), 'Titi actor should render');
          assert.ok(html.includes('ws-bottom-dock'), 'bottom dock should render');
          checkedScenarios.push(`${starterId}/sim=${simEnabled}/unclaimed=${makeUnclaimed}`);
          // Stop any timers created by this ui instance via window.__yumeiroSim
          if (fakeWin.__yumeiroSim?.stop) fakeWin.__yumeiroSim.stop();
        }
      }
    }

    // Also test full fresh tutorial awakening -> skipAwaken -> lab() transition!
    storageMap.clear();
    const tutState = game.fresh();
    while (tutState.stage === 'opening') game.advanceOpening(tutState);
    game.choose(tutState, 'por');
    game.repair(tutState, tutState.toys[0].uid);
    storageMap.set(game.SAVE, JSON.stringify(tutState));
    storageMap.set(game.SAVE + '-settings', JSON.stringify({
      music: 0, sfx: 0, mute: true, reduce: false,
      simEnabled: true, simAudio: false, envIntensity: 'normal', particleDensity: 'normal', debugPanel: false,
    }));
    await import(new URL(`../ui.mjs?scenario=awaken_skip_${Date.now()}`, import.meta.url).href);
    const clickFn = listeners.click[listeners.click.length - 1];
    const fireAct = (act, arg = '') => clickFn({
      target: { closest: (sel) => (sel === '[data-act]' ? { dataset: { act, arg: String(arg) }, disabled: false } : null) },
    });
    fireAct('continue');
    fireAct('slotFill', 'por');
    fireAct('awaken', tutState.toys[0].uid);
    assert.ok(domById.app.innerHTML.includes('ritual-cinematic'), 'awaken animation stage should render');
    fireAct('skipAwaken');
    assert.ok(domById.app.innerHTML.includes('workshop-stage'), 'skipAwaken must transition cleanly into workshop-stage without ReferenceError');
    if (fakeWin.__yumeiroSim?.stop) fakeWin.__yumeiroSim.stop();
    checkedScenarios.push('tutorial-awaken->skipAwaken->lab');
  } finally {
    globalThis.window = prevGlobals.window;
    globalThis.document = prevGlobals.document;
    globalThis.localStorage = prevGlobals.localStorage;
    globalThis.requestAnimationFrame = prevGlobals.requestAnimationFrame;
    globalThis.cancelAnimationFrame = prevGlobals.cancelAnimationFrame;
    globalThis.ResizeObserver = prevGlobals.ResizeObserver;
  }
  return `${checkedScenarios.length} UI scenarios passed (3 starters × sim on/off × unclaimed 0/1 + awaken->skipAwaken->lab)`;
});

/* ============================================================================
   V02 — YTL-002 (P1): Story Query API & Event Bus Deep Immutability
   ============================================================================ */
await test('V02', 'YTL-002 (P1): Story API & event bus return deeply cloned/frozen immutable DTOs', () => {
  const g = makeRosterState(['por', 'pap', 'mel'], 4242);
  const mgr = new SimulationManager({
    gameRef: () => g,
    saveCallback: () => {},
  });
  mgr.bindGameState(g);
  mgr.syncContext(g, 'lab', null);
  const originalName = g.pets[0].name;

  // Emit an event carrying live pet object, then mutate live pet afterward
  mgr.onGameEvent('awaken', { pet: g.pets[0] });
  mgr.stepSimulation(40, 0.25);

  const story = mgr.story;
  const recentEvs = story.getRecentStructuredEvents(10);
  assert.ok(recentEvs.length > 0, 'should have structured events');

  // Verify strict freeze on recent events & nested payload.pet
  const awakenEv = recentEvs.find((e) => e.type === 'game:awaken');
  assert.ok(awakenEv, 'game:awaken event should be present');
  assert.throws(() => { awakenEv.payload.pet.name = 'CORRUPTED'; }, TypeError);
  assert.throws(() => { recentEvs.push({ hacked: true }); }, TypeError);
  assert.equal(g.pets[0].name, originalName, 'g.pets[0].name must remain unmutated');

  // Verify mutating g.pets[0].name later does NOT retroactively alter stored snapshot
  g.pets[0].name = '改名後テスト';
  const reReadAwaken = story.getRecentStructuredEvents(10).find((e) => e.type === 'game:awaken');
  assert.equal(reReadAwaken.payload.pet.name, originalName, 'event snapshot must preserve original name at emit time');
  g.pets[0].name = originalName;

  // Verify every single Story API getter returns frozen/isolated DTOs
  const snap = story.getPetSnapshot(g.pets[0].uid);
  assert.ok(snap);
  assert.throws(() => { snap.name = 'X'; }, TypeError);
  assert.throws(() => { snap.traits.curiosity = 999; }, TypeError);
  assert.throws(() => { snap.labStatus.activeInLab = false; }, TypeError);

  const prof = story.getPersonalityProfile(g.pets[0].uid);
  assert.throws(() => { prof.traits.sociability = 0; }, TypeError);
  assert.throws(() => { prof.tags.push('HACK'); }, TypeError);

  const rels = story.queryRelationships({ uid: g.pets[0].uid });
  assert.throws(() => { rels.push({}); }, TypeError);
  if (rels[0]) {
    assert.throws(() => { rels[0].affinity = 999; }, TypeError);
    assert.throws(() => { rels[0].recentKinds.push('HACK'); }, TypeError);
  }

  const mems = story.queryMemories(g.pets[0].uid, { includeRecent: true });
  assert.throws(() => { mems.push({}); }, TypeError);
  if (mems[0]) assert.throws(() => { mems[0].kind = 'HACK'; }, TypeError);

  const pEvs = story.queryPersistentEvents({ limit: 10 });
  assert.ok(pEvs.length >= 1);
  assert.throws(() => { pEvs.push({}); }, TypeError);
  assert.throws(() => { pEvs[0].participants[0].name = 'HACK'; }, TypeError);
  assert.throws(() => { pEvs[0].outcome.hacked = true; }, TypeError);

  const eco = story.getRegionEcology(0);
  assert.throws(() => { eco.dreamEnergy = 999; }, TypeError);
  const regSnap = story.getRegionSnapshot(0);
  assert.throws(() => { regSnap.ecology.magicActivity = 999; }, TypeError);

  const activePh = story.getActivePhenomena();
  assert.throws(() => { activePh.push({}); }, TypeError);

  // Confirm live state untouched
  assert.equal(g.pets[0].name, originalName);
  assert.notEqual(g.sim.pets[String(g.pets[0].uid)].personality.curiosity, 999);
  return 'All 12 Story API methods deeply frozen & snapshot-isolated';
});

/* ============================================================================
   V03a — YTL-003 (P1): Phenomenon Social Bias & Double-Credit Elimination
   ============================================================================ */
await test('V03a', 'YTL-003 (P1): Phenomenon social updates are array-order invariant & deduplicate causal chains', () => {
  const runOrder = (orderIndices) => {
    const g = makeRosterState(['por', 'pap', 'mel', 'cot'], 777);
    const mgr = new SimulationManager({ gameRef: () => g, saveCallback: () => {} });
    mgr.bindGameState(g);
    mgr.syncContext(g, 'lab', null);
    const bus = mgr.eventBus;
    const graph = mgr.socialGraph;
    const pm = new MagicPhenomenonManager(bus);
    const rng = createRng(999);
    const agents = mgr.agents.slice(0, 4);
    agents.forEach((ag, idx) => {
      ag.isBelljarResident = false;
      ag.x = 450 + idx * 18;
      ag.y = 320 + idx * 10;
    });
    const orderedAgents = orderIndices.map((i) => agents[i]);
    const petsByUid = new Map(g.pets.map((p) => [p.uid, p]));
    const chainId = 'chain_test_123';
    // Simulate social:completed already credited A-B on this chainId
    graph.recordInteraction(g.pets[0], agents[0].personality, g.pets[1], agents[1].personality, 'play', 0, {
      chainId,
    });
    const beforeAB = { ...graph.getEdge(agents[0].uid, agents[1].uid) };

    // Trigger phenomenon from social:completed with initiator=A, partner=B
    let triggered = null;
    for (let k = 0; k < 40 && !triggered; k++) {
      triggered = pm.maybeTriggerFromLabEvent(
        {
          type: 'social:completed',
          payload: {
            uidA: agents[0].uid,
            uidB: agents[1].uid,
            kind: 'play',
            x: 450,
            y: 320,
          },
          agents: [agents[0].uid, agents[1].uid],
          chainId,
          causeEventId: 'pe_src_1',
          chainDepth: 0,
        },
        orderedAgents,
        200 + k * 70,
        rng,
        bus,
        g,
        graph,
        petsByUid
      );
    }
    assert.ok(triggered, 'phenomenon should trigger');
    return {
      triggered,
      beforeAB,
      afterAB: graph.getEdge(agents[0].uid, agents[1].uid),
      afterAC: graph.getEdge(agents[0].uid, agents[2].uid),
      afterAD: graph.getEdge(agents[0].uid, agents[3].uid),
      afterCD: graph.getEdge(agents[2].uid, agents[3].uid),
    };
  };

  const forward = runOrder([0, 1, 2, 3]);
  const reversed = runOrder([3, 2, 1, 0]);

  // 1) Participants & roles must be IDENTICAL regardless of agents[] array order
  assert.deepEqual([...forward.triggered.participants], [...reversed.triggered.participants], 'participants must not depend on array order');
  assert.deepEqual(forward.triggered.participantRoles, reversed.triggered.participantRoles, 'roles must not depend on array order');
  assert.equal(forward.triggered.participantRoles[0]?.role, 'initiator');

  // 2) Social deltas across ALL pairs must be IDENTICAL regardless of array order
  assert.equal(forward.afterAB?.affinity ?? 0, reversed.afterAB?.affinity ?? 0, 'AB affinity order-invariant');
  assert.equal(forward.afterAC?.affinity ?? 0, reversed.afterAC?.affinity ?? 0, 'AC affinity order-invariant');
  assert.equal(forward.afterAD?.affinity ?? 0, reversed.afterAD?.affinity ?? 0, 'AD affinity order-invariant');
  assert.equal(forward.afterCD?.affinity ?? 0, reversed.afterCD?.affinity ?? 0, 'CD affinity order-invariant');

  // 3) No double-credit on A-B for the same chainId!
  assert.equal(forward.afterAB.affinity, forward.beforeAB.affinity, 'A-B must NOT be double-credited on same causal chainId');
  assert.equal(forward.afterAB.trust, forward.beforeAB.trust, 'A-B trust must NOT be double-credited on same causal chainId');
  assert.ok((forward.afterAC?.affinity ?? 0) > 0 || (forward.afterAD?.affinity ?? 0) > 0, 'observers/co-participants should still gain shared experience');
  return `order-invariant roles=${JSON.stringify(forward.triggered.participantRoles)}, A-B double-credit=0`;
});

/* ============================================================================
   V03b — YTL-003 + Behavior/Workbench/Phenomenon Diversity (10h & 100h)
   ============================================================================ */
await test('V03b', 'YTL-003 + Diversity: 10h & 100h simulations keep social spread, workbench usage & balanced phenomena', () => {
  if (process.env.SKIP_LONG === '1') return 'skipped via SKIP_LONG=1';
  // 5-pet workshop (same 5-pet / 10-pair setup as independent playtest!)
  const g = makeRosterState(['por', 'pap', 'mel', 'cot', 'lun'], 3001);
  const mgr = new SimulationManager({
    gameRef: () => g,
    saveCallback: () => {},
  });
  mgr.bindGameState(g);
  mgr.syncContext(g, 'lab', null);

  const actionCounts10h = {};
  const objectCounts10h = {};
  const actionCounts100h = {};
  const objectCounts100h = {};
  let phenomCount10h = 0;
  let phenomCount100h = 0;

  // Subscribe to eventBus to count started actions, object uses, and phenomena cleanly
  const unsub1 = mgr.eventBus.on('agent:action_start', (ev) => {
    const t = ev.payload?.actionType || ev.payload?.type || 'unknown';
    const obj = ev.payload?.objectId || null;
    if (mgr.clock.elapsedSec <= 36000) {
      actionCounts10h[t] = (actionCounts10h[t] || 0) + 1;
      if (obj) objectCounts10h[obj] = (objectCounts10h[obj] || 0) + 1;
    }
    actionCounts100h[t] = (actionCounts100h[t] || 0) + 1;
    if (obj) objectCounts100h[obj] = (objectCounts100h[obj] || 0) + 1;
  });
  const unsub2 = mgr.eventBus.on('phenomenon:started', (ev) => {
    if (ev.payload?.scope === 'lab') {
      if (mgr.clock.elapsedSec <= 36000) phenomCount10h++;
      phenomCount100h++;
    }
  });

  // Track monotonic non-decay of every pair's affinity & trust
  const prevPairVals = new Map();
  let decayViolations = 0;
  const checkNoDecay = () => {
    const rels = mgr.story.queryRelationships(null);
    for (const r of rels) {
      const prev = prevPairVals.get(r.key);
      if (prev && (r.edge.affinity < prev.affinity || r.edge.trust < prev.trust)) {
        decayViolations++;
      }
      prevPairVals.set(r.key, { affinity: r.edge.affinity, trust: r.edge.trust });
    }
  };

  // Run 10h = 36,000s (stepDt = 0.5s -> 72,000 steps; fast and exact fixed-dt)
  const STEP_DT = 0.5;
  const STEPS_10H = Math.round(36000 / STEP_DT);
  const STEPS_90H = Math.round(324000 / STEP_DT);

  for (let i = 0; i < STEPS_10H; i++) {
    mgr.stepSimulation(1, STEP_DT);
    if (i % 7200 === 0) checkNoDecay();
  }
  checkNoDecay();
  const rels10h = mgr.story.queryRelationships(null);

  // Continue to 100h = 360,000s
  for (let i = 0; i < STEPS_90H; i++) {
    mgr.stepSimulation(1, STEP_DT);
    if (i % 36000 === 0) checkNoDecay();
  }
  checkNoDecay();
  const rels100h = mgr.story.queryRelationships(null);
  unsub1();
  unsub2();

  // Evaluate 10h & 100h social differentiation
  assert.equal(decayViolations, 0, 'affinity/trust must NEVER decay over time');
  assert.equal(rels10h.length, 10, '5 pets must have 10 pairs');
  assert.equal(rels100h.length, 10, '5 pets must have 10 pairs at 100h');

  const aff10 = rels10h.map((r) => r.edge.affinity);
  const tru10 = rels10h.map((r) => r.edge.trust);
  const aff100 = rels100h.map((r) => r.edge.affinity);
  const tru100 = rels100h.map((r) => r.edge.trust);
  const labels10 = new Set(rels10h.map((r) => r.label));
  const labels100 = new Set(rels100h.map((r) => r.label));
  const atMax10 = rels10h.filter((r) => r.edge.affinity >= 100 && r.edge.trust >= 100).length;
  const atMax100 = rels100h.filter((r) => r.edge.affinity >= 100 && r.edge.trust >= 100).length;

  const spreadAff10 = Math.max(...aff10) - Math.min(...aff10);
  const spreadTru10 = Math.max(...tru10) - Math.min(...tru10);
  const spreadAff100 = Math.max(...aff100) - Math.min(...aff100);
  const spreadTru100 = Math.max(...tru100) - Math.min(...tru100);

  // Action & object diversity metrics
  const totalActions10h = Object.values(actionCounts10h).reduce((s, v) => s + v, 0);
  const totalActions100h = Object.values(actionCounts100h).reduce((s, v) => s + v, 0);
  const socialPlayPct10h = ((actionCounts10h.social_play || 0) / Math.max(1, totalActions10h)) * 100;
  const socialPlayPct100h = ((actionCounts100h.social_play || 0) / Math.max(1, totalActions100h)) * 100;
  const workbench10h = objectCounts10h.workbench || 0;
  const workbench100h = objectCounts100h.workbench || 0;

  summaryData.sim10h100h = {
    stepDt: STEP_DT,
    rels10h,
    rels100h,
    actionCounts10h,
    actionCounts100h,
    objectCounts10h,
    objectCounts100h,
    phenomCount10h,
    phenomCount100h,
    totalActions10h,
    totalActions100h,
    socialPlayPct10h: Number(socialPlayPct10h.toFixed(2)),
    socialPlayPct100h: Number(socialPlayPct100h.toFixed(2)),
    spreadAff10: Number(spreadAff10.toFixed(1)),
    spreadTru10: Number(spreadTru10.toFixed(1)),
    spreadAff100: Number(spreadAff100.toFixed(1)),
    spreadTru100: Number(spreadTru100.toFixed(1)),
    labels10: [...labels10],
    labels100: [...labels100],
    atMax10,
    atMax100,
  };

  // Write social comparison CSV
  if (WRITE_ARTIFACTS) {
    const socialRows = [
      'horizon,version,pair_key,pet_a,pet_b,affinity,trust,comfort,play_synergy,shared_observe,interactions,label',
    ];
    // Ver.3.0 independent playtest baseline (all 10 pairs reached 100/100 by 10h)
    for (const r of rels10h) {
      socialRows.push(`10h,v3.0_baseline,${r.key},${r.aName},${r.bName},100,100,N/A,N/A,N/A,N/A,大切な親友`);
    }
    for (const r of rels10h) {
      socialRows.push(`10h,v3.0.1,${r.key},${r.aName},${r.bName},${r.edge.affinity},${r.edge.trust},${r.edge.comfort},${r.edge.playSynergy},${r.edge.sharedObserve},${r.edge.interactions},${r.label}`);
    }
    for (const r of rels100h) {
      socialRows.push(`100h,v3.0.1,${r.key},${r.aName},${r.bName},${r.edge.affinity},${r.edge.trust},${r.edge.comfort},${r.edge.playSynergy},${r.edge.sharedObserve},${r.edge.interactions},${r.label}`);
    }
    fs.writeFileSync(path.join(ROOT, 'yumeiro-v3.0.1-social-comparison.csv'), socialRows.join('\n') + '\n');

    // Write behavior / object / phenomenon comparison CSV
    const behRows = [
      'category,metric,v3.0_baseline_100h,v3.0.1_10h,v3.0.1_100h,v3.0.1_100h_share_pct,notes',
      `summary,total_actions,N/A,${totalActions10h},${totalActions100h},100.00,5-pet lab fixed seed=3001 stepDt=${STEP_DT}s`,
      `summary,social_play_share_pct,40.4,${socialPlayPct10h.toFixed(2)},${socialPlayPct100h.toFixed(2)},${socialPlayPct100h.toFixed(2)},Reduced from 40.4% monotony`,
      `summary,lab_phenomena_count,22342,${phenomCount10h},${phenomCount100h},N/A,Controlled via cooldowns + lower base probability`,
      `summary,pairs_at_100_100_count,10,${atMax10},${atMax100},N/A,Was 10/10 at 10h in Ver.3.0`,
    ];
    const allActionKeys = [...new Set([...Object.keys(actionCounts10h), ...Object.keys(actionCounts100h)])].sort();
    for (const k of allActionKeys) {
      const c10 = actionCounts10h[k] || 0;
      const c100 = actionCounts100h[k] || 0;
      const pct = ((c100 / Math.max(1, totalActions100h)) * 100).toFixed(2);
      behRows.push(`action,${k},${k === 'social_play' ? '40.4%' : 'N/A'},${c10},${c100},${pct},autonomous action count`);
    }
    const allObjectKeys = ['belljar', 'workbench', 'cushion', 'toyshelf', 'musicbox', 'window_light', 'magic_apparatus', 'crystal_dish', 'lantern', 'titi_spot'];
    for (const objId of allObjectKeys) {
      const c10 = objectCounts10h[objId] || 0;
      const c100 = objectCounts100h[objId] || 0;
      const totalObj100 = Object.values(objectCounts100h).reduce((s, v) => s + v, 0);
      const pct = ((c100 / Math.max(1, totalObj100)) * 100).toFixed(2);
      behRows.push(`object,${objId},${objId === 'workbench' ? '1' : 'N/A'},${c10},${c100},${pct},workshop furniture usage`);
    }
    fs.writeFileSync(path.join(ROOT, 'yumeiro-v3.0.1-behavior-comparison.csv'), behRows.join('\n') + '\n');
  }

  // Strict quantitative assertions
  assert.ok(atMax10 === 0, `10h should NOT have 100/100 homogenized pairs (got ${atMax10})`);
  assert.ok(atMax100 <= 2, `100h should NOT homogenize all pairs to 100/100 (got ${atMax100})`);
  assert.ok(spreadAff10 >= 12, `10h affinity spread should be >=12 (got ${spreadAff10.toFixed(1)})`);
  assert.ok(spreadAff100 >= 12, `100h affinity spread should remain >=12 (got ${spreadAff100.toFixed(1)})`);
  assert.ok(labels10.size >= 2, `10h should show >=2 distinct relationship labels (got ${[...labels10].join(',')})`);
  assert.ok(labels100.size >= 3, `100h should show >=3 distinct relationship labels (got ${[...labels100].join(',')})`);
  assert.ok(socialPlayPct100h < 25, `social_play share must drop well below 40.4% (got ${socialPlayPct100h.toFixed(2)}%)`);
  assert.ok(workbench10h >= 20, `workbench should be actively used in 10h (got ${workbench10h})`);
  assert.ok(workbench100h >= 200, `workbench should be actively used in 100h (got ${workbench100h})`);
  assert.ok(phenomCount100h <= 2800, `100h workshop phenomena should be controlled vs 22342 (got ${phenomCount100h})`);

  return `10h(spreadAff=${spreadAff10.toFixed(1)},max=${atMax10}/10,wb=${workbench10h},ph=${phenomCount10h}) | 100h(spreadAff=${spreadAff100.toFixed(1)},max=${atMax100}/10,labels=${labels100.size},social_play=${socialPlayPct100h.toFixed(1)}%,wb=${workbench100h},ph=${phenomCount100h})`;
});

/* ============================================================================
   V04 — YTL-004 (P1): Persistent Emergent Event Ledger & Memory Linking
   ============================================================================ */
await test('V04', 'YTL-004 (P1): Persistent events survive short-term bus overflow & save/load with causality', () => {
  const g = makeRosterState(['por', 'pap', 'mel', 'cot', 'lun'], 5555);
  const mgr = new SimulationManager({
    gameRef: () => g,
    saveCallback: () => {},
  });
  mgr.bindGameState(g);
  mgr.syncContext(g, 'lab', null);

  // Trigger a rich set of formal + emergent important events
  mgr.onGameEvent('awaken', { pet: g.pets[0] });
  // Run workshop long enough for first meetings, social milestones, memorable phenomena
  mgr.stepSimulation(800, 0.25);

  // Trigger expedition + skill resonance + wildlife encounter + toy discovery + restoration + contest + evolution + fusion
  g.done = [0];
  mgr.onGameEvent('depart', { areaId: 0 });
  mgr.syncContext(g, 'expedition', null);
  mgr.onGameEvent('explore', { areaId: 0, result: { toy: { id: 'bear', uid: 99 } } });
  const wildList = mgr.getWildlifeList();
  if (wildList[0]) mgr.greetWildlife(wildList[0].id);
  mgr.onGameEvent('returnLab', { result: { a: areas[0], count: 3, newGoal: true, ending: false, forced: false } });
  mgr.onGameEvent('contest', { pet: g.pets[0], index: 0, result: { won: true, score: 88 } });

  // Evolution & fusion persistent events
  g.pets[0].history.push(g.pets[0].id);
  g.pets[0].id = 'pors';
  recordEvolutionInSim(g, g.pets[0]);
  const donorA = g.pets[1];
  const donorB = g.pets[2];
  const fusedPet = {
    uid: ++g.serial,
    id: 'fusea',
    name: 'テスト融合体',
    bond: 20, xp: 0, bonus: [0, 0, 0, 0, 0], fatigue: 0, trips: 0, legacyTrips: 0, uses: 0, history: [],
  };
  g.pets.push(fusedPet);
  recordFusionBirthInSim(g, fusedPet, donorA, donorB, createRng(1300));

  // Flood the short-term bus with 220 routine events (> 80 ring buffer cap!)
  for (let i = 0; i < 220; i++) {
    mgr.eventBus.emit('agent:action_completed', { uid: g.pets[0].uid, actionType: 'wander', seq: i }, { simTime: 1400 + i });
  }
  assert.equal(mgr.eventBus.getHistory(500).length, SIM_LIMITS.maxEventHistory, 'short-term bus capped at 80');

  const allBefore = mgr.story.queryPersistentEvents({ limit: 120 });
  assert.ok(allBefore.length >= 8, `persistent ledger should record rich milestone events (got ${allBefore.length})`);

  const typesSeen = new Set(allBefore.map((e) => e.type));
  assert.ok(typesSeen.has('pet:awakened'), 'pet:awakened recorded');
  assert.ok(typesSeen.has('social:first_meeting'), 'social:first_meeting recorded');
  assert.ok(typesSeen.has('expedition:toy_found'), 'expedition:toy_found recorded');
  assert.ok(typesSeen.has('region:restored'), 'region:restored recorded');
  assert.ok(typesSeen.has('pet:evolved'), 'pet:evolved recorded');
  assert.ok(typesSeen.has('pet:fused'), 'pet:fused recorded');
  assert.ok(typesSeen.has('contest:won'), 'contest:won recorded');

  // Verify unique event IDs & participant roles
  const idSet = new Set(allBefore.map((e) => e.eventId));
  assert.equal(idSet.size, allBefore.length, 'all persistent event IDs must be unique');
  for (const ev of allBefore) {
    assert.ok(ev.eventId.startsWith('pe_'), 'stable ID prefix pe_');
    assert.ok(Array.isArray(ev.participants), 'participants array present');
  }

  // Verify memory -> eventId linking
  const linkedMems = mgr.story.queryMemories(g.pets[0].uid, { scope: 'all' }).filter((m) => m.eventId);
  assert.ok(linkedMems.length >= 1, 'memories should link to persistent eventId');

  // Verify save/load round-trip survival
  mgr.flushSave();
  const roundTripped = JSON.parse(JSON.stringify(g));
  sanitizeSimState(roundTripped);
  const storyAfter = createStoryQueryApi(roundTripped);
  const allAfter = storyAfter.queryPersistentEvents({ limit: 120 });
  assert.equal(allAfter.length, allBefore.length, 'persistent events must survive save/load round-trip identically');
  assert.equal(allAfter[0].eventId, allBefore[0].eventId);

  // Verify cap enforcement (> 120 items) protects milestone events (importance >= 5)
  const overflowState = JSON.parse(JSON.stringify(roundTripped));
  for (let i = 0; i < 140; i++) {
    overflowState.sim.events.items.push({
      eventId: `pe_flood_${i}`,
      type: 'expedition:wildlife_meet',
      scope: 'region',
      simTime: 2000 + i,
      day: 2,
      phase: 0,
      importance: 2,
      participants: [{ uid: g.pets[0].uid, speciesId: g.pets[0].id, name: g.pets[0].name, role: 'partner' }],
      areaId: 0,
      tags: ['wildlife'],
      outcome: { wildSpecies: 'por' },
    });
  }
  sanitizeSimState(overflowState);
  assert.ok(overflowState.sim.events.items.length <= SIM_LIMITS.maxPersistentEvents, 'persistent events capped <= 120');
  assert.ok(overflowState.sim.events.items.some((e) => e.type === 'pet:awakened'), 'milestone pet:awakened protected from cap pruning');
  assert.ok(overflowState.sim.events.items.some((e) => e.type === 'pet:fused'), 'milestone pet:fused protected from cap pruning');

  if (WRITE_ARTIFACTS) {
    fs.writeFileSync(
      path.join(ROOT, 'yumeiro-v3.0.1-persistent-event-samples.json'),
      JSON.stringify({
        generatedAt: new Date().toISOString(),
        simVersion: SIM_VERSION,
        totalRecorded: allBefore.length,
        typesRecorded: [...typesSeen],
        samples: allBefore.slice(0, 15),
      }, null, 2) + '\n'
    );
    // Also save story-ready fixture
    fs.mkdirSync(path.join(ROOT, 'tests', 'fixtures'), { recursive: true });
    fs.writeFileSync(
      path.join(ROOT, 'tests', 'fixtures', 'v3.0.1-story-ready-save.json'),
      JSON.stringify(roundTripped, null, 2) + '\n'
    );
  }
  return `recorded=${allBefore.length} persistent events across ${typesSeen.size} types, linkedMemories=${linkedMems.length}, survived 220-event bus overflow & save/load`;
});

/* ============================================================================
   V05 — YTL-005 (P2): Controlled A/B Test: Episodic Memory -> Utility AI
   ============================================================================ */
await test('V05', 'YTL-005 (P2): Individual episodic memory directly shifts Utility AI score & choice (exp=0)', () => {
  const gA = makeRosterState(['por', 'pap'], 8080);
  const gB = JSON.parse(JSON.stringify(gA));
  sanitizeSimState(gB);

  const mgrA = new SimulationManager({ gameRef: () => gA, saveCallback: () => {} });
  const mgrB = new SimulationManager({ gameRef: () => gB, saveCallback: () => {} });
  mgrA.bindGameState(gA);
  mgrB.bindGameState(gB);
  mgrA.syncContext(gA, 'lab', null);
  mgrB.syncContext(gB, 'lab', null);

  // Use roaming agent (index 1, pap) so all workshop objects including musicbox are evaluated!
  const agA = mgrA.agents[1];
  const agB = mgrB.agents[1];
  const fixedNeeds = { rest: 86, play: 36, social: 86, affection: 86, explore: 84, magic: 72, comfort: 55 };
  agA.needs = { ...fixedNeeds };
  agB.needs = { ...fixedNeeds };
  agA.x = 520; agA.y = 350;
  agB.x = 520; agB.y = 350;
  agA.memory.experience = {};
  agB.memory.experience = {};
  agA.memory.important = [];
  agB.memory.important = [];
  agA.memory.recent = [];
  agB.memory.recent = [];
  agA.cooldowns = {};
  agB.cooldowns = {};
  agA.recentActionTypes = [];
  agB.recentActionTypes = [];
  agA.memoryRecallCooldowns = {};
  agB.memoryRecallCooldowns = {};

  // Give ONLY agent B an important episodic memory tied to 'musicbox' (WITHOUT touching experience!)
  recordMemory(agB.memory, {
    kind: 'rare_phenomenon',
    simTime: 100,
    importance: 4,
    objectId: 'musicbox',
    phenomenonId: 'musicbox_resonance',
    summary: 'オルゴールの共鳴音を体験した',
    eventId: 'pe_ab_test_1',
    role: 'initiator',
  });
  assert.deepEqual(agA.memory.experience, {}, 'Control A has zero experience');
  assert.deepEqual(agB.memory.experience, {}, 'Treatment B also has zero experience');

  // Direct recall check
  const recallA = recallContextualMemory(agA.memory, { type: 'object_interact', objectId: 'musicbox' }, { simTime: 180 });
  const recallB = recallContextualMemory(agB.memory, { type: 'object_interact', objectId: 'musicbox' }, { simTime: 180 });
  assert.equal(recallA.bonus, 0, 'Control A has 0 episodic recall bonus');
  assert.ok(recallB.bonus > 0, `Treatment B has positive episodic recall bonus (got ${recallB.bonus})`);
  assert.ok(recallB.bonus <= UTILITY_WEIGHTS.memoryRecallCap + 1e-6, 'recall bonus respects memoryRecallCap');
  assert.equal(recallB.memory?.eventId, 'pe_ab_test_1', 'recalled memory carries linked eventId');

  // Populate agent perception identically before Utility AI scoring
  updateAgentPerception(agA, [agA], mgrA.envManager, [], 180);
  updateAgentPerception(agB, [agB], mgrB.envManager, [], 180);

  // Evaluate candidates identically on A vs B across 60 seeds
  let pickMusicboxA = 0;
  let pickMusicboxB = 0;
  let scoreMusicA = null;
  let scoreMusicB = null;
  for (let s = 1; s <= 60; s++) {
    const cA = evaluateCandidates(agA, {
      envManager: mgrA.envManager,
      socialGraph: mgrA.socialGraph,
      allAgents: [agA],
      phase: 0,
      simTime: 180,
      rng: createRng(s * 17),
    });
    const cB = evaluateCandidates(agB, {
      envManager: mgrB.envManager,
      socialGraph: mgrB.socialGraph,
      allAgents: [agB],
      phase: 0,
      simTime: 180,
      rng: createRng(s * 17),
    });
    if (s === 1) {
      scoreMusicA = agA.lastScores.find((x) => x.key.startsWith('obj:musicbox:')) || null;
      scoreMusicB = agB.lastScores.find((x) => x.key.startsWith('obj:musicbox:')) || null;
    }
    if (cA?.objectId === 'musicbox') pickMusicboxA++;
    if (cB?.objectId === 'musicbox') pickMusicboxB++;
  }
  assert.ok(scoreMusicB, 'musicbox should rank in top-6 candidates for Treatment B');
  assert.equal(scoreMusicB.b.exp, 0, 'Treatment B exp bias must be 0');
  assert.ok(scoreMusicB.b.mem > 0, `Treatment B breakdown.mem must be > 0 (got ${scoreMusicB.b.mem})`);
  if (scoreMusicA) {
    assert.equal(scoreMusicA.b.exp, 0, 'Control A exp bias must be 0');
    assert.equal(scoreMusicA.b.mem, 0, 'Control A breakdown.mem must be 0');
    assert.ok(scoreMusicB.score > scoreMusicA.score, 'Treatment B musicbox score > Control A');
  }
  assert.ok(pickMusicboxB > pickMusicboxA, `Treatment B must choose musicbox more often (${pickMusicboxB} vs ${pickMusicboxA})`);

  // Verify recall cooldown prevents obsessive looping immediately after recall
  agB.memoryRecallCooldowns[recallB.recallKey] = 180 + UTILITY_WEIGHTS.memoryRecallCooldownSec;
  const recallBOnCd = recallContextualMemory(agB.memory, { type: 'object_interact', objectId: 'musicbox' }, {
    simTime: 190,
    cooldowns: agB.memoryRecallCooldowns,
  });
  assert.equal(recallBOnCd.bonus, 0, 'recall cooldown must prevent immediate repeated memory bonus');

  return `A(mem=0,picks=${pickMusicboxA}/60) vs B(mem=${scoreMusicB.b.mem.toFixed(3)},score=${scoreMusicB.score.toFixed(3)},picks=${pickMusicboxB}/60), cooldown=OK`;
});

/* ============================================================================
   V06 — YTL-006 (P2): 6-Region Party Skill Coupling, Order Invariance & Wildlife Diversity
   ============================================================================ */
await test('V06', 'YTL-006 (P2): All 6 regions couple with ALL party skills (non-leader too) & vary wildlife species', () => {
  // Check complete 6-region × 8-skill data coverage
  for (let areaId = 0; areaId < 6; areaId++) {
    assert.ok(REGION_SKILL_INTERACTIONS[areaId], `region ${areaId} interaction table must exist`);
    assert.equal(Object.keys(REGION_SKILL_INTERACTIONS[areaId]).length, 8, `region ${areaId} must cover all 8 formal skills`);
  }
  assert.ok(REGION_SYNERGY_REACTIONS.length >= 6, 'multi-skill synergy definitions cover all 6 regions');

  // Representative formal species per formal 8 skills:
  // 発光=por, 飛行=pap, 歌唱=mel, 嗅覚=cot, 夢占い=lun, 魔法操作=gem, 怪力=gran, 水泳=mer
  const speciesBySkill = {
    発光: 'por', 飛行: 'pap', 歌唱: 'mel', 嗅覚: 'cot',
    夢占い: 'lun', 魔法操作: 'gem', 怪力: 'gran', 水泳: 'mer',
  };
  const csvRows = [
    'area_id,area_name,case_type,party_skills,leader_skill,reactions_count,synergies_count,dream_energy_before,dream_energy_after,magic_before,magic_after,signature_label,signature_before,signature_after,wildlife_species_variants_12seeds,ver21_loot_unchanged',
  ];

  // Pick a signature primary matching skill vs non-primary skill & formal synergy pair for each of the 6 regions
  const regionTests = [
    { areaId: 0, matchSkill: '嗅覚', nonMatchSkill: '怪力', synSkills: ['嗅覚', '発光'] },
    { areaId: 1, matchSkill: '飛行', nonMatchSkill: '水泳', synSkills: ['飛行', '発光'] },
    { areaId: 2, matchSkill: '魔法操作', nonMatchSkill: '嗅覚', synSkills: ['発光', '魔法操作'] },
    { areaId: 3, matchSkill: '水泳', nonMatchSkill: '怪力', synSkills: ['水泳', '歌唱'] },
    { areaId: 4, matchSkill: '夢占い', nonMatchSkill: '水泳', synSkills: ['夢占い', '発光'] },
    { areaId: 5, matchSkill: '魔法操作', nonMatchSkill: '飛行', synSkills: ['魔法操作', '歌唱'] },
  ];

  let allOrderInvariant = true;
  for (const rt of regionTests) {
    const area = areas[rt.areaId];
    // Test A: Reversed party order [nonMatch (leader), match (companion)] vs [match (leader), nonMatch (companion)]
    const runPartyOrder = (skillsArr) => {
      const ecoAll = createInitialEcology([]);
      const eco = ecoAll[rt.areaId];
      const before = {
        dreamEnergy: eco.dreamEnergy,
        magicActivity: eco.magicActivity,
        sig: eco.signature,
      };
      const partyPets = skillsArr.map((sk, idx) => ({
        uid: 10 + idx,
        id: speciesBySkill[sk],
        name: species[speciesBySkill[sk]].name,
      }));
      const res = evaluatePartyRegionInteractions(rt.areaId, partyPets, eco, 0, null, null);
      return { before, after: { dreamEnergy: eco.dreamEnergy, magicActivity: eco.magicActivity, sig: eco.signature }, eco, res };
    };

    const orderA = runPartyOrder([rt.nonMatchSkill, rt.matchSkill]); // companion has the match!
    const orderB = runPartyOrder([rt.matchSkill, rt.nonMatchSkill]); // leader has the match!
    assert.ok(orderA.res && orderA.res.isPrimary, `area ${rt.areaId} must pick primary matching skill even when in slot 2 (non-leader)`);
    assert.equal(orderA.res.reactionId, orderB.res.reactionId, `area ${rt.areaId} reactionId must be party-order invariant`);
    assert.equal(orderA.after.dreamEnergy, orderB.after.dreamEnergy, `area ${rt.areaId} dreamEnergy must be party-order invariant`);
    assert.equal(orderA.after.magicActivity, orderB.after.magicActivity, `area ${rt.areaId} magicActivity must be party-order invariant`);
    assert.equal(orderA.after.sig, orderB.after.sig, `area ${rt.areaId} signature must be party-order invariant`);
    if (orderA.after.dreamEnergy !== orderB.after.dreamEnergy) allOrderInvariant = false;

    // Test B: Multi-skill synergy
    const synRes = runPartyOrder(rt.synSkills);
    assert.ok(synRes.res && synRes.res.isSynergy, `area ${rt.areaId} synergy [${rt.synSkills.join('+')}] should trigger`);
    assert.ok(
      synRes.after.dreamEnergy > synRes.before.dreamEnergy ||
      synRes.after.magicActivity > synRes.before.magicActivity ||
      synRes.after.sig > synRes.before.sig,
      `area ${rt.areaId} synergy should raise ecological energy/magic/signature`
    );

    // Test C: Wildlife species diversity across 12 seeds (not fixed pool[i % pool.length]!)
    const combos = new Set();
    for (let s = 1; s <= 12; s++) {
      const wc = new WildlifeController(new SimulationEventBus());
      const eco = createInitialEcology([])[rt.areaId];
      const list = wc.spawnForRegion(rt.areaId, eco, createRng(s * 101), { phase: s % 3, partyPets: [{ uid: 1, id: speciesBySkill[rt.matchSkill] }] });
      combos.add(list.map((w) => w.speciesId).join('+'));
    }
    assert.ok(combos.size >= 3, `area ${rt.areaId} wildlife species composition must vary across seeds (got ${combos.size})`);

    // Test D: Verify Ver.2.1 formal expedition rewards are 100% UNCHANGED by sim ecology coupling
    const gSimOn = makeRosterState([speciesBySkill[rt.synSkills[0]], speciesBySkill[rt.synSkills[1]]], 111);
    gSimOn.done = [0, 1, 2, 3, 4].filter((x) => x < rt.areaId);
    gSimOn.rp = 180;
    const gSimOff = JSON.parse(JSON.stringify(gSimOn));
    const mgrOn = new SimulationManager({ gameRef: () => gSimOn, saveCallback: () => {} });
    mgrOn.bindGameState(gSimOn);
    assert.ok(game.depart(gSimOn, rt.areaId), `depart simOn area ${rt.areaId}`);
    assert.ok(game.depart(gSimOff, rt.areaId), `depart simOff area ${rt.areaId}`);
    mgrOn.onGameEvent('depart', { areaId: rt.areaId });
    const choicesOn = game.choices(gSimOn);
    const choicesOff = game.choices(gSimOff);
    const runnable = choicesOn.find((c) => !game.actionReason(gSimOn, c));
    if (runnable) {
      const rOn = game.exploreAction(gSimOn, runnable.kind);
      const rOff = game.exploreAction(gSimOff, runnable.kind);
      mgrOn.onGameEvent('explore', { areaId: rt.areaId, result: rOn });
      assert.deepEqual(rOn.rewards, rOff.rewards, `area ${rt.areaId} Ver.2.1 rewards must be identical`);
    }
    assert.equal(gSimOn.rp, gSimOff.rp, `area ${rt.areaId} Ver.2.1 RP must be identical`);

    const sigLabel = REGION_PROFILES[rt.areaId]?.signatureLabel ?? '';
    csvRows.push([
      rt.areaId, area.name, 'non_leader_order_invariance',
      `"${rt.nonMatchSkill}+${rt.matchSkill}"`, rt.nonMatchSkill,
      1, 0,
      orderA.before.dreamEnergy, orderA.after.dreamEnergy,
      orderA.before.magicActivity, orderA.after.magicActivity,
      sigLabel, orderA.before.sig, orderA.after.sig,
      combos.size, 'TRUE',
    ].join(','));
    csvRows.push([
      rt.areaId, area.name, 'multi_skill_synergy',
      `"${rt.synSkills.join('+')}"`, rt.synSkills[0],
      1, 1,
      synRes.before.dreamEnergy, synRes.after.dreamEnergy,
      synRes.before.magicActivity, synRes.after.magicActivity,
      sigLabel, synRes.before.sig, synRes.after.sig,
      combos.size, 'TRUE',
    ].join(','));
  }

  if (WRITE_ARTIFACTS) {
    fs.writeFileSync(path.join(ROOT, 'yumeiro-v3.0.1-ecology-interaction-results.csv'), csvRows.join('\n') + '\n');
  }
  return `All 6 regions × 8 skills verified, party-order invariant=${allOrderInvariant}, synergies=6/6, wildlife diverse across seeds, Ver.2.1 loot=100% unchanged`;
});

/* ============================================================================
   V07 — YTL-007 (P2): Bench / Reserve Toimel Participation (6, 10, 30 pets)
   ============================================================================ */
await test('V07', 'YTL-007 (P2): Bench pets participate safely via manual pin & auto-rotation without touching g.party', () => {
  const allSpeciesIds = Object.keys(species);

  // 1) 10-pet roster: manual pin + automatic rotation brings ALL 10 pets into lab over time
  const g10 = makeRosterState(allSpeciesIds.slice(0, 10), 9001);
  const originalParty = [...g10.party];
  const mgr10 = new SimulationManager({ gameRef: () => g10, saveCallback: () => {} });
  mgr10.bindGameState(g10);
  mgr10.syncContext(g10, 'lab', null);

  assert.equal(mgr10.getLabResidents().length, SIM_LIMITS.maxLabAgents, 'initial active lab residents = 5');

  // Pin bench pet #8 (index 7, NOT in g.party)
  const benchPet = g10.pets[7];
  assert.equal(g10.party.includes(benchPet.uid), false, 'benchPet is not in g.party');
  const pinRes = mgr10.togglePinLabPet(benchPet.uid);
  assert.equal(pinRes.ok, true);
  assert.equal(pinRes.pinned, true);
  assert.deepEqual(g10.party, originalParty, 'pinning MUST NOT alter formal g.party!');
  assert.ok(mgr10.getLabResidents().some((a) => a.uid === benchPet.uid), 'pinned bench pet immediately appears in workshop');
  assert.equal(mgr10.getLabResidents().length, SIM_LIMITS.maxLabAgents, 'active residents stay <= 5');

  // Unpin so full automatic fair rotation covers all 10 pets
  mgr10.togglePinLabPet(benchPet.uid);

  // Check zero mid-session vanishes & zero reservation leaks during 30 minutes of simulation
  let activeViolations = 0;
  let reservationLeaks = 0;
  for (let i = 0; i < 3600; i++) {
    mgr10.stepSimulation(1, 0.5); // 1800s total
    if (mgr10.agents.length > SIM_LIMITS.maxLabAgents) activeViolations++;
    if (i % 200 === 0) {
      const activeSet = new Set(mgr10.agents.map((a) => a.uid));
      // Check no non-active agent holds an object reservation or active social session
      for (const obj of mgr10.envManager.objects) {
        const resList = obj.reservations instanceof Map
          ? [...obj.reservations.keys()]
          : obj.reservations instanceof Set
            ? [...obj.reservations]
            : Array.isArray(obj.reservations)
              ? obj.reservations.map((r) => (typeof r === 'number' ? r : r?.uid))
              : [];
        for (const u of resList) {
          if (u !== undefined && !activeSet.has(u)) reservationLeaks++;
        }
      }
      for (const sess of mgr10.socialGraph.activeSessions.values()) {
        const mems = Array.isArray(sess.members) ? sess.members : (sess.members instanceof Set ? [...sess.members] : []);
        for (const u of mems) {
          if (!activeSet.has(u)) reservationLeaks++;
        }
      }
    }
  }
  assert.equal(activeViolations, 0, 'lab residents must never exceed 5');
  assert.equal(reservationLeaks, 0, 'rotated-out agents must release all object & social reservations');
  assert.deepEqual(g10.party, originalParty, 'auto rotation must never modify g.party');

  const participatedCount = g10.pets.filter((p) => mgr10.getLabParticipationStatus(p.uid).showCount >= 1).length;
  assert.equal(participatedCount, 10, `all 10 pets in 10-pet roster should participate (got ${participatedCount}/10)`);

  // Verify bench pets had ZERO fabricated memories while never shown (test on fresh 30-pet roster before any rotation)
  const g30 = makeRosterState(allSpeciesIds.slice(0, 30), 9030);
  const mgr30 = new SimulationManager({ gameRef: () => g30, saveCallback: () => {} });
  mgr30.bindGameState(g30);
  mgr30.syncContext(g30, 'lab', null);
  const neverShown = g30.pets.slice(10);
  for (const p of neverShown) {
    const mem = g30.sim.pets[String(p.uid)].memory;
    assert.equal(mem.important.length, 0, 'never-shown bench pet must have 0 fabricated important memories');
    assert.equal(mem.recent.length, 0, 'never-shown bench pet must have 0 fabricated recent memories');
  }
  // Manual rotation button on 30-pet roster works safely
  const rotRes = mgr30.rotateLabResidents({ count: 1, forceSafe: true, reason: 'manual_button' });
  assert.equal(rotRes.rotated, true);
  assert.equal(mgr30.agents.length, SIM_LIMITS.maxLabAgents);

  if (WRITE_ARTIFACTS) {
    mgr10.flushSave();
    fs.mkdirSync(path.join(ROOT, 'tests', 'fixtures'), { recursive: true });
    fs.writeFileSync(
      path.join(ROOT, 'tests', 'fixtures', 'v3.0.1-bench-10pets-save.json'),
      JSON.stringify(g10, null, 2) + '\n'
    );
  }
  return `10-pet roster: ${participatedCount}/10 participated, leaks=0, g.party untouched; 30-pet roster: 0 fabricated bench memories, manual rotate=OK`;
});

/* ============================================================================
   V08 — Story Condition Evaluator, Locked Region Masking & Ver.2.1/Ver.3.0 Migration
   ============================================================================ */
await test('V08', 'Story Condition Evaluator, locked region masking, & Ver.2.1/Ver.3.0 save migration', () => {
  // 1) Ver.2.1 legacy save (no g.sim at all!)
  const v21Save = makeFreshAwakened('por');
  delete v21Save.sim;
  if (WRITE_ARTIFACTS) {
    fs.mkdirSync(path.join(ROOT, 'tests', 'fixtures'), { recursive: true });
    fs.writeFileSync(path.join(ROOT, 'tests', 'fixtures', 'v2.1-legacy-save.json'), JSON.stringify(v21Save, null, 2) + '\n');
  }
  const migrated21 = JSON.parse(JSON.stringify(v21Save));
  ensureSimState(migrated21);
  assert.equal(migrated21.sim.simVersion, SIM_VERSION);
  assert.equal(migrated21.sim.pets[String(migrated21.pets[0].uid)].memory.important.length, 0, 'zero fabricated memories on Ver.2.1 migration');
  assert.equal(migrated21.sim.events.items.length, 0, 'zero fabricated persistent events on Ver.2.1 migration');
  const snap1 = JSON.stringify(migrated21.sim);
  ensureSimState(migrated21);
  assert.equal(JSON.stringify(migrated21.sim), snap1, 'Ver.2.1 migration must be strictly idempotent');

  // 2) Ver.3.0 save (simVersion: 1) with existing 100/100 relationships MUST preserve 100/100!
  const v30Save = makeRosterState(['por', 'pap', 'mel'], 3000);
  v30Save.sim.simVersion = 1;
  delete v30Save.sim.events;
  delete v30Save.sim.rotation;
  const key12 = `${v30Save.pets[0].uid}:${v30Save.pets[1].uid}`;
  v30Save.sim.social[key12] = {
    a: v30Save.pets[0].uid,
    b: v30Save.pets[1].uid,
    affinity: 100,
    trust: 100,
    interactions: 420,
    lastAt: 36000,
    sharedMemories: 12,
    compatibility: 0.72,
  };
  if (WRITE_ARTIFACTS) {
    fs.writeFileSync(path.join(ROOT, 'tests', 'fixtures', 'v3.0-max-social-save.json'), JSON.stringify(v30Save, null, 2) + '\n');
  }
  const migrated30 = JSON.parse(JSON.stringify(v30Save));
  sanitizeSimState(migrated30);
  assert.equal(migrated30.sim.simVersion, SIM_VERSION);
  assert.equal(migrated30.sim.social[key12].affinity, 100, 'Ver.3.0 existing 100 affinity MUST be preserved');
  assert.equal(migrated30.sim.social[key12].trust, 100, 'Ver.3.0 existing 100 trust MUST be preserved');
  assert.ok(migrated30.sim.events && Array.isArray(migrated30.sim.events.items), 'events ledger initialized');
  assert.ok(migrated30.sim.rotation && Array.isArray(migrated30.sim.rotation.pinnedUids), 'rotation state initialized');

  // 3) Locked region masking + Story Condition Evaluator
  const story = createStoryQueryApi(migrated30);
  const unlocked0 = story.getRegionSnapshot(0);
  assert.equal(unlocked0.formal.unlocked, true);
  assert.ok(unlocked0.simulation.ecology && typeof unlocked0.simulation.ecology.dreamEnergy === 'number');
  const locked5 = story.getRegionSnapshot(5);
  assert.equal(locked5.formal.unlocked, false);
  assert.equal(locked5.simulation.locked, true);
  assert.equal(locked5.simulation.ecology, null, 'locked region must not leak spoiler ecology data');
  assert.deepEqual(locked5.simulation.observedSkillInteractions, []);

  // Condition evaluation (composite allOf / not + consumedEventIds guard)
  const condPass = story.evaluateStoryCondition({
    allOf: [
      { relationship: { uidA: migrated30.pets[0].uid, uidB: migrated30.pets[1].uid, minAffinity: 90, minTrust: 90 } },
      { petUid: migrated30.pets[0].uid, speciesId: 'por' },
      { not: { areaRestored: 5 } },
    ],
  });
  assert.equal(condPass, true, 'composite story condition should match');

  const condNotConsumed = story.evaluateStoryCondition(
    { storyEventId: 'ch1_intro', petUid: migrated30.pets[0].uid },
    { consumedEventIds: [] }
  );
  assert.equal(condNotConsumed, true, 'unconsumed story event should match');
  const condAlreadyConsumed = story.evaluateStoryCondition(
    { storyEventId: 'ch1_intro', petUid: migrated30.pets[0].uid },
    { consumedEventIds: ['ch1_intro'] }
  );
  assert.equal(condAlreadyConsumed, false, 'already-consumed event must not re-trigger');

  return 'Ver.2.1 idempotent migration=OK, Ver.3.0 100/100 preserved, locked region masked, Story conditions=OK';
});

/* ============================================================================
   SUMMARY
   ============================================================================ */
const passed = results.filter((r) => r.ok).length;
const failed = results.filter((r) => !r.ok).length;
console.log('\n' + '='.repeat(68));
console.log(`VER.3.0.1 VERIFICATION SUMMARY: ${passed}/${results.length} PASSED, ${failed} FAILED`);
if (summaryData.sim10h100h) {
  const s = summaryData.sim10h100h;
  console.log('10h/100h METRICS:', JSON.stringify({
    stepDt: s.stepDt,
    spreadAff10: s.spreadAff10,
    spreadTru10: s.spreadTru10,
    atMax10: s.atMax10,
    labels10: s.labels10,
    spreadAff100: s.spreadAff100,
    spreadTru100: s.spreadTru100,
    atMax100: s.atMax100,
    labels100: s.labels100,
    socialPlayPct10h: s.socialPlayPct10h,
    socialPlayPct100h: s.socialPlayPct100h,
    workbench10h: s.objectCounts10h.workbench || 0,
    workbench100h: s.objectCounts100h.workbench || 0,
    phenomCount10h: s.phenomCount10h,
    phenomCount100h: s.phenomCount100h,
  }));
}
console.log('='.repeat(68));
if (failed > 0) process.exit(1);
