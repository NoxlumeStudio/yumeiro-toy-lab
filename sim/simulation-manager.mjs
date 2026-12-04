/* ==========================================================================
   YUMEIRO TOY LAB Ver.3.0.1 — Central Simulation Manager
   Orchestrates Clock, 3-Tier Event System, Utility AI + Episodic Memory Recall,
   FSM, Multi-Dimensional Social Graph, Environment, 6-Region Ecology × All 8
   Skills, Diverse Wildlife, Magic Phenomena, Safe Bench Rotation (YTL-007),
   Visuals & Formal Game Event Bridge.
   ========================================================================== */

import { species, toys, areas, contests } from '../data.mjs';
import {
  SIM_CADENCE,
  SIM_LIMITS,
  STAGE_LOGICAL,
  ROTATION_CONFIG,
  simSettingsDefaults,
} from './simulation-config.mjs';
import { SeededRandom, SimulationClock } from './simulation-clock.mjs';
import { SimulationEventBus, recordPersistentEvent } from './simulation-events.mjs';
import { getSpeciesLocomotion } from './agent-personality.mjs';
import { tickNeeds, deriveEmotion, setEmotionImpulse, satisfyNeeds } from './agent-needs.mjs';
import { SocialGraph } from './agent-social.mjs';
import { recordMemory, addExperience } from './agent-memory.mjs';
import {
  EnvironmentObjectManager,
  updateAgentPerception,
  clampToWalkable,
  findWaypointPath,
} from './environment-objects.mjs';
import {
  FSM,
  ACTION_LABELS,
  evaluateCandidates,
  startAction,
  stepAgentFSM,
  interruptAgent,
  releaseAgentBindings,
} from './agent-ai.mjs';
import {
  updateRegionEcologyOnTick,
  applyRegionRestoration,
  describeRegionEcology,
  evaluatePartyRegionInteractions,
  WildlifeController,
} from './region-ecology.mjs';
import { MagicPhenomenonManager } from './magic-phenomena.mjs';
import {
  computeProceduralPose,
  computeDepthMetrics,
  SimulationCanvasRenderer,
} from './simulation-visuals.mjs';
import {
  ensureSimState,
  createPetSimRecord,
  recordEvolutionInSim,
  recordFusionBirthInSim,
  getPetLifeProfile,
  createStoryIntegrationInterface,
  enforceSaveSizeBudget,
} from './simulation-save.mjs';

export class SimulationManager {
  constructor(opts = {}) {
    this.onPersist = opts.onPersist || null;
    this.onPlaySound = opts.onPlaySound || null;
    this.onWhisper = opts.onWhisper || null;

    this.settings = { ...simSettingsDefaults };
    this.clock = new SimulationClock();
    this.eventBus = new SimulationEventBus();
    this.envManager = new EnvironmentObjectManager();
    this.socialGraph = new SocialGraph();
    this.phenomena = new MagicPhenomenonManager();
    this.wildlife = new WildlifeController();
    this.renderer = new SimulationCanvasRenderer();
    this.rng = new SeededRandom(0x5a17c3d1);

    this.gameState = null;
    this.activeScreen = 'title';
    this.agents = []; // Active workshop live agents (capped by SIM_LIMITS.maxLabAgents)
    this.stageRoot = null;
    this.debugRoot = null;

    // Tiered update accumulators
    this._accPerception = 0;
    this._accAi = 0;
    this._accNeeds = 0;
    this._accPhenom = 0;
    this._accDebug = 0;
    this._lastSoundAt = -10;
    this._lastAutoRotateAt = 0;
    this._lastRegionReaction = null;
    this._lastPlayerInteractByUid = new Map(); // uid -> simTime (protects greeted pet from immediate auto-eviction)
    this._observedLabUid = null;
    this._dirty = false;
    this._saveTimer = null;
    this._lastUpdateMs = 0;
    this._visibilityBound = false;

    this.story = createStoryIntegrationInterface(
      () => this.gameState,
      () => this.socialGraph,
      () => this.phenomena,
      () => this.eventBus,
      () => this.agents,
      (uid) => this.getLabParticipationStatus(uid),
      () => this.clock.elapsedSec
    );

    this._bindInternalEvents();
    this._bindVisibility();
  }

  _bindVisibility() {
    if (this._visibilityBound || typeof document === 'undefined') return;
    this._visibilityBound = true;
    document.addEventListener('visibilitychange', () => {
      this.clock.setHidden(document.hidden);
    });
  }

  _bindInternalEvents() {
    const handleEmergent = (ev) => {
      if (this.activeScreen !== 'lab' || !this.settings.simEnabled) return;
      const petsByUid = new Map((this.gameState?.pets || []).map((p) => [p.uid, p]));
      const ph = this.phenomena.maybeTriggerFromLabEvent(
        ev,
        this.agents,
        this.clock.elapsedSec,
        this.rng,
        this.eventBus,
        this.gameState,
        this.socialGraph,
        petsByUid,
        () => this.markDirty()
      );
      if (ph) {
        this._playSimSound(ph.soundCue || 'slot');
        this.renderer.burstAt(ph.x, ph.y, ph.particleKind === 'notes' ? 'note' : 'sparkle', 8, this._currentParticleCap());
      }
    };

    this.eventBus.on('agent:action_start', (ev) => {
      const act = ev.payload?.actionType;
      if (act === 'skill_sing') {
        this._playSimSound('care');
        this.renderer.burstAt(ev.payload.x, ev.payload.y - 42, 'note', 4, this._currentParticleCap());
      } else if (act === 'skill_glow' || act === 'skill_magic' || act === 'skill_divine') {
        this._playSimSound('slot');
        this.renderer.burstAt(ev.payload.x, ev.payload.y - 42, 'sparkle', 5, this._currentParticleCap());
      } else if (act === 'approach_titi' || act === 'snuggle') {
        this.renderer.burstAt(ev.payload.x, ev.payload.y - 46, 'heart', 3, this._currentParticleCap());
      }
      handleEmergent(ev);
    });

    this.eventBus.on('social:completed', (ev) => {
      this._playSimSound('slot');
      this.renderer.burstAt(ev.payload.x, ev.payload.y - 44, 'heart', 5, this._currentParticleCap());
      handleEmergent(ev);
    });
  }

  _playSimSound(cue) {
    if (!this.settings.simEnabled || !this.settings.simAudio || !this.onPlaySound) return;
    if (this.clock.elapsedSec - this._lastSoundAt < 2.8) return;
    this._lastSoundAt = this.clock.elapsedSec;
    this.onPlaySound(cue);
  }

  _currentParticleCap() {
    const isMobile = typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches;
    return this.renderer.getMaxParticles(this.settings.particleDensity, isMobile);
  }

  configure(partial = {}) {
    const prevEnabled = this.settings.simEnabled;
    this.settings = { ...this.settings, ...partial };
    if (prevEnabled && !this.settings.simEnabled) {
      this.pauseAndClearTransient();
    } else if (!prevEnabled && this.settings.simEnabled) {
      this.syncContext(this.gameState, this.activeScreen, this.stageRoot);
    }
  }

  /**
   * Bind game state (on boot, newGame, continue, or save import) & migrate v2.1/v3.0 saves safely.
   */
  bindGameState(g, fixedSeed = null) {
    this.gameState = g;
    this.agents = [];
    this.envManager.clearAll();
    this.socialGraph.clearAllSessions();
    this.phenomena.clearAll();
    this.wildlife.clear();
    this._lastRegionReaction = null;
    this._lastPlayerInteractByUid.clear();
    this._observedLabUid = null;

    if (!g) {
      this.clock.elapsedSec = 0;
      this._lastAutoRotateAt = 0;
      return;
    }
    const sim = ensureSimState(g, fixedSeed);
    // Restore monotonic logical simTime across save/load & screen transitions (YTL-008 Section 12)
    this.clock.elapsedSec = Number.isFinite(sim.simTime) && sim.simTime >= 0 ? sim.simTime : 0;
    this._lastAutoRotateAt = this.clock.elapsedSec;
    this.rng.reseed(fixedSeed !== null ? fixedSeed : sim.seed);
    this.socialGraph.load(sim.social || {});
  }

  setSeed(seed) {
    const s = (Number(seed) >>> 0) || 1;
    this.rng.reseed(s);
    if (this.gameState?.sim) this.gameState.sim.seed = s;
  }

  markDirty() {
    this._dirty = true;
    if (!this.onPersist || !this.gameState?.sim) return;
    if (this._saveTimer) return;
    this._saveTimer = setTimeout(() => {
      this._saveTimer = null;
      this.flushSave();
    }, SIM_CADENCE.saveDebounceMs);
  }

  flushSave() {
    if (!this._dirty || !this.gameState?.sim) return;
    this._dirty = false;
    this.gameState.sim.simTime = Math.round(this.clock.elapsedSec * 10) / 10;
    this.gameState.sim.social = this.socialGraph.serialize();
    enforceSaveSizeBudget(this.gameState.sim, this.gameState);
    if (this.onPersist) this.onPersist();
  }

  pauseAndClearTransient() {
    for (const a of this.agents) {
      releaseAgentBindings(a, this.envManager, this.socialGraph, this.clock.elapsedSec);
    }
    this.envManager.clearAll();
    this.socialGraph.clearAllSessions();
    this.renderer.clearParticles();
    this.clock.stop();
  }

  /**
   * Attach to the current rendered screen DOM (called after ui.mjs render()).
   */
  syncContext(g, screenName, appRoot = null) {
    if (g && g !== this.gameState) {
      this.bindGameState(g);
    } else if (g && !g.sim) {
      this.bindGameState(g);
    }

    const prevScreen = this.activeScreen;
    this.activeScreen = screenName;
    this.stageRoot = appRoot;

    if (prevScreen === 'lab' && screenName !== 'lab') {
      for (const a of this.agents) {
        releaseAgentBindings(a, this.envManager, this.socialGraph, this.clock.elapsedSec);
      }
      this.phenomena.clearScope('lab');
      this.flushSave();
    }
    if (prevScreen === 'expedition' && screenName !== 'expedition') {
      this.phenomena.clearScope('region');
      this.wildlife.clear();
      this._lastRegionReaction = null;
    }

    if (!this.settings.simEnabled || !g) {
      this.clock.stop();
      return;
    }

    const canvas = appRoot?.querySelector?.('.sim-fx-canvas') || null;
    this.renderer.attach(canvas);

    if (screenName === 'lab') {
      const enteringFromOther = prevScreen !== 'lab' && prevScreen !== 'title' && this.agents.length > 0;
      if (enteringFromOther && g.pets.length > SIM_LIMITS.maxLabAgents) {
        this.rotateLabResidents({ count: 1, forceSafe: true, reason: 'screen_return' });
      } else {
        this._syncLabAgents(g);
      }
      this._applyLabDOM();
      this.clock.start((dt, t) => this._tick(dt, t));
    } else if (screenName === 'expedition' && g.trip) {
      const areaId = g.trip.index;
      const eco = g.sim?.ecology?.[areaId];
      const partyPets = g.party.map((uid) => g.pets.find((p) => p.uid === uid)).filter(Boolean);
      if (this.wildlife.areaId !== areaId) {
        this.wildlife.spawnForRegion(areaId, eco, g.trip.phase, this.rng, { partyPets });
      }
      this._applyExpeditionDOM();
      this.clock.start((dt, t) => this._tick(dt, t));
    } else {
      this.clock.stop();
    }
  }

  /* ==========================================================================
     YTL-007: BENCH PARTICIPATION, MANUAL PINNING & SAFE LAB ROTATION
     Never alters formal g.party; never exceeds SIM_LIMITS.maxLabAgents (5);
     never vanishes an agent mid-social-interaction or mid-greeting!
     ========================================================================== */

  getLabParticipationStatus(uid) {
    const g = this.gameState;
    const nUid = Number(uid);
    const rot = g?.sim?.rotation;
    const leaderUid = g?.party?.[0] ?? null;
    const activeInLab = this.agents.some((a) => a.uid === nUid);
    const isPinned = Boolean(rot?.pinnedUids?.includes(nUid));
    return {
      uid: nUid,
      activeInLab,
      isBelljarLeader: leaderUid === nUid,
      isPinned,
      showCount: rot?.showCounts?.[String(nUid)] || 0,
      lastShownAt: rot?.lastShownAt?.[String(nUid)] || 0,
    };
  }

  /**
   * Manually pin or unpin a Toimel for workshop observation without changing g.party!
   */
  togglePinLabPet(uid) {
    const g = this.gameState;
    if (!g?.sim) return { ok: false, reason: 'no_state' };
    const nUid = Number(uid);
    if (!g.pets.some((p) => p.uid === nUid)) return { ok: false, reason: 'not_found' };
    if (g.party?.[0] === nUid) return { ok: false, pinned: true, reason: 'is_leader' };

    const prevUids = this.agents.map((a) => a.uid);
    const rot = g.sim.rotation;
    const idx = rot.pinnedUids.indexOf(nUid);
    let pinned = false;
    if (idx >= 0) {
      rot.pinnedUids.splice(idx, 1);
      pinned = false;
    } else {
      if (rot.pinnedUids.length >= SIM_LIMITS.maxPinnedLabPets) {
        rot.pinnedUids.shift(); // Evict oldest pin cleanly so new invitation always succeeds
      }
      rot.pinnedUids.push(nUid);
      pinned = true;
    }
    this._syncLabAgents(g);
    const nextUids = this.agents.map((a) => a.uid);
    const prevSet = new Set(prevUids);
    const nextSet = new Set(nextUids);
    const inUids = nextUids.filter((u) => !prevSet.has(u));
    const outUids = prevUids.filter((u) => !nextSet.has(u));
    if (inUids.length > 0 || outUids.length > 0) {
      this.eventBus.emit(
        'lab:residents_rotated',
        { reason: 'pin_toggle', inUids, outUids, activeUids: nextUids },
        { source: 'lab-rotation', agents: [...inUids, ...outUids], simTime: this.clock.elapsedSec }
      );
    }
    this.markDirty();
    return { ok: true, pinned, uid: nUid };
  }

  /**
   * Mark or clear the currently observed/focused workshop pet UID so live auto-rotation
   * never evicts the pet the player is actively watching (YTL-009 Section 16).
   */
  setObservedLabPet(uid = null) {
    this._observedLabUid = Number.isInteger(Number(uid)) && uid !== null ? Number(uid) : null;
  }

  /**
   * Immediately apply live DOM positions, poses, shadows, emotions & action states.
   */
  syncLabDOMNow(reducedMotion = null) {
    const rm = reducedMotion !== null
      ? Boolean(reducedMotion)
      : Boolean(this.settings.reduce || (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches));
    this._applyLabDOM(rm);
  }

  /**
   * Check whether an active workshop agent can be safely rotated out right now.
   */
  _isSafeToRotateOut(agent, simTime, forceSafe = false) {
    if (!agent) return false;
    if (agent.isBelljarResident) return false;
    const rot = this.gameState?.sim?.rotation;
    if (rot?.pinnedUids?.includes(agent.uid)) return false;
    if (this.socialGraph.isBusy(agent.uid)) return false;
    if (agent.reactUntil > simTime) return false;
    if (!forceSafe) {
      if (this._observedLabUid !== null && agent.uid === this._observedLabUid) return false;
      if (agent.reservedObjectId) return false;
      const lastPlayerAt = this._lastPlayerInteractByUid.get(agent.uid);
      if (lastPlayerAt !== undefined && simTime - lastPlayerAt < (ROTATION_CONFIG.playerInteractGraceSec ?? 18)) {
        return false;
      }
      const staySec = simTime - (agent.joinedLabAt || 0);
      if (staySec < ROTATION_CONFIG.minStaySec) return false;
      // Only rotate at a safe idle/finish boundary during live workshop play!
      if (agent.fsmState !== FSM.IDLE && agent.fsmState !== FSM.FINISH) return false;
    }
    return true;
  }

  /**
   * Rotate 1..count bench pets into the workshop safely without exceeding maxLabAgents.
   * Prioritizes bench pets with the lowest showCount and oldest lastShownAt.
   */
  rotateLabResidents(opts = {}) {
    const g = this.gameState;
    if (!g?.sim || !g.pets?.length || g.pets.length <= SIM_LIMITS.maxLabAgents) {
      return { rotated: false, inUids: [], outUids: [] };
    }
    if (!this.agents.length) {
      this._syncLabAgents(g);
    }

    const { count = 1, forceSafe = false, reason = 'auto' } = opts;
    const simTime = this.clock.elapsedSec;
    const rot = g.sim.rotation;
    const activeSet = new Set(this.agents.map((a) => a.uid));

    // Bench candidates not currently in workshop, sorted by fairness (lowest showCount, then oldest lastShownAt)
    const benchCandidates = g.pets
      .filter((p) => !activeSet.has(p.uid))
      .sort((a, b) => {
        const ca = rot.showCounts[String(a.uid)] || 0;
        const cb = rot.showCounts[String(b.uid)] || 0;
        if (ca !== cb) return ca - cb;
        const la = rot.lastShownAt[String(a.uid)] || 0;
        const lb = rot.lastShownAt[String(b.uid)] || 0;
        if (la !== lb) return la - lb;
        return a.uid - b.uid;
      });

    if (!benchCandidates.length) return { rotated: false, inUids: [], outUids: [] };

    // Outgoing eligible residents, preferring those who stayed longest / non-party first, then oldest in lab
    const partySet = new Set(g.party || []);
    const outgoingCandidates = this.agents
      .filter((a) => this._isSafeToRotateOut(a, simTime, forceSafe))
      .sort((a, b) => {
        const pa = partySet.has(a.uid) ? 1 : 0;
        const pb = partySet.has(b.uid) ? 1 : 0;
        // Prefer rotating non-party first, unless party member has been shown much more than bench
        const ca = rot.showCounts[String(a.uid)] || 0;
        const cb = rot.showCounts[String(b.uid)] || 0;
        if (Math.abs(ca - cb) >= 2) return cb - ca;
        if (pa !== pb) return pa - pb;
        return (a.joinedLabAt || 0) - (b.joinedLabAt || 0);
      });

    if (!outgoingCandidates.length) return { rotated: false, inUids: [], outUids: [] };

    const swaps = Math.min(count, benchCandidates.length, outgoingCandidates.length);
    const outUids = [];
    const inUids = [];

    for (let i = 0; i < swaps; i++) {
      const outAg = outgoingCandidates[i];
      const inPet = benchCandidates[i];
      releaseAgentBindings(outAg, this.envManager, this.socialGraph, simTime);
      const idx = this.agents.findIndex((a) => a.uid === outAg.uid);
      if (idx >= 0) {
        const newAg = this._createLabAgent(g, inPet, idx, false);
        this.agents[idx] = newAg;
        rot.turnSeq = (rot.turnSeq || 0) + 1;
        rot.lastShownAt[String(inPet.uid)] = rot.turnSeq;
        rot.showCounts[String(inPet.uid)] = (rot.showCounts[String(inPet.uid)] || 0) + 1;
        outUids.push(outAg.uid);
        inUids.push(inPet.uid);
      }
    }

    if (inUids.length > 0) {
      this._lastAutoRotateAt = simTime;
      this.eventBus.emit(
        'lab:residents_rotated',
        { reason, inUids, outUids, activeUids: this.agents.map((a) => a.uid) },
        { source: 'lab-rotation', agents: [...inUids, ...outUids], simTime }
      );
      this.markDirty();
    }

    return { rotated: inUids.length > 0, inUids, outUids };
  }

  _createLabAgent(g, pet, idx, isBelljar) {
    const key = String(pet.uid);
    if (!g.sim.pets[key]) {
      g.sim.pets[key] = createPetSimRecord(pet, {
        rng: this.rng,
        day: 1 + Math.floor((g.tick || 0) / 3),
        phase: (g.tick || 0) % 3,
      });
    }
    const rec = g.sim.pets[key];
    const loco = getSpeciesLocomotion(pet.id);
    const spawnSpots = [
      { x: 499, y: 330 }, // Leader in glass dome
      { x: 654, y: 372 }, // Companion 1
      { x: 342, y: 386 }, // Companion 2
      { x: 575, y: 404 }, // Resident 3
      { x: 256, y: 392 }, // Resident 4
    ];
    const spot = spawnSpots[idx] || { x: 420 + idx * 45, y: 380 };
    const clamped = isBelljar ? spot : clampToWalkable(spot.x, spot.y, loco.canAirHover);

    return {
      uid: pet.uid,
      speciesId: pet.id,
      name: pet.name,
      petBond: pet.bond,
      isBelljarResident: isBelljar,
      locomotion: loco,
      personality: rec.personality,
      needs: rec.needs,
      memory: rec.memory,
      experience: rec.experience,
      x: clamped.x,
      y: clamped.y,
      vx: 0,
      vy: 0,
      facing: idx % 2 === 0 ? 1 : -1,
      fsmState: FSM.IDLE,
      stateEnteredAt: this.clock.elapsedSec,
      joinedLabAt: this.clock.elapsedSec,
      currentAction: { key: 'idle', type: 'idle', durationSec: 1.5 + idx * 0.7 },
      lastActionKey: '',
      recentActionTypes: [],
      targetPos: null,
      path: [],
      reservedObjectId: null,
      socialSessionId: null,
      cooldowns: {},
      memoryRecallCooldowns: {},
      lastRecalledMemory: null,
      perception: { radius: 280, nearbyAgents: [], nearbyObjects: [], nearbyPhenomena: [] },
      emotion: deriveEmotion({ needs: rec.needs, personality: rec.personality, fsmState: FSM.IDLE }),
      emotionImpulse: null,
      emotionSeed: this.rng.next(),
      animPhase: this.rng.range(0, Math.PI * 2),
      needsDecision: !isBelljar && idx > 0,
      reactUntil: 0,
      lastScores: [],
    };
  }

  /**
   * Build/reconcile active workshop agents (max SIM_LIMITS.maxLabAgents).
   * Priority:
   *  1. Party leader (Glass Bell-Jar, slot 0)
   *  2. User-pinned workshop pets (g.sim.rotation.pinnedUids)
   *  3. Currently active non-leader residents still valid in roster (preserving ongoing life!)
   *  4. Remaining party members & least-shown bench residents
   */
  _syncLabAgents(g) {
    if (!g?.pets?.length || !g.sim) {
      this.agents = [];
      return;
    }

    const byUid = new Map(g.pets.map((p) => [p.uid, p]));
    const existingByUid = new Map(this.agents.map((a) => [a.uid, a]));
    const rot = g.sim.rotation;

    const chosenPets = [];
    const picked = new Set();
    const tryAdd = (pet) => {
      if (!pet || picked.has(pet.uid) || chosenPets.length >= SIM_LIMITS.maxLabAgents) return;
      picked.add(pet.uid);
      chosenPets.push(pet);
    };

    // 1. Formal party leader always occupies slot 0 (bell-jar)
    const leader = byUid.get(g.party?.[0]) || g.pets[0];
    tryAdd(leader);

    // 2. Pinned pets (YTL-007 manual selection without changing g.party!)
    for (const pinUid of rot?.pinnedUids || []) {
      tryAdd(byUid.get(pinUid));
    }

    // 3. Keep currently active valid residents so ongoing actions/sessions aren't abruptly reset
    for (const prev of this.agents) {
      tryAdd(byUid.get(prev.uid));
    }

    // 4. Fill remaining slots with party companions, then bench pets sorted by fairness
    for (const uid of g.party || []) {
      tryAdd(byUid.get(uid));
    }
    const remainingBench = g.pets
      .filter((p) => !picked.has(p.uid))
      .sort((a, b) => {
        const ca = rot?.showCounts?.[String(a.uid)] || 0;
        const cb = rot?.showCounts?.[String(b.uid)] || 0;
        if (ca !== cb) return ca - cb;
        return a.uid - b.uid;
      });
    for (const p of remainingBench) tryAdd(p);

    const nextAgents = [];
    chosenPets.forEach((pet, idx) => {
      const key = String(pet.uid);
      if (!g.sim.pets[key]) {
        g.sim.pets[key] = createPetSimRecord(pet, {
          rng: this.rng,
          day: 1 + Math.floor((g.tick || 0) / 3),
          phase: (g.tick || 0) % 3,
        });
      }
      const rec = g.sim.pets[key];
      const isBelljar = idx === 0;
      const prev = existingByUid.get(pet.uid);
      const loco = getSpeciesLocomotion(pet.id);

      if (prev) {
        prev.speciesId = pet.id;
        prev.name = pet.name;
        prev.petBond = pet.bond;
        prev.locomotion = loco;
        prev.isBelljarResident = isBelljar;
        prev.personality = rec.personality;
        prev.needs = rec.needs;
        prev.memory = rec.memory;
        prev.experience = rec.experience;
        if (isBelljar) { prev.x = 499; prev.y = 330; }
        nextAgents.push(prev);
      } else {
        nextAgents.push(this._createLabAgent(g, pet, idx, isBelljar));
        if (rot) {
          rot.turnSeq = (rot.turnSeq || 0) + 1;
          rot.lastShownAt[key] = rot.turnSeq;
          rot.showCounts[key] = (rot.showCounts[key] || 0) + 1;
        }
      }
    });

    // Release reservations & sessions cleanly for any agent that rotated out
    const keptUids = new Set(nextAgents.map((a) => a.uid));
    for (const old of this.agents) {
      if (!keptUids.has(old.uid)) {
        releaseAgentBindings(old, this.envManager, this.socialGraph, this.clock.elapsedSec);
      }
    }
    this.agents = nextAgents;
  }

  /**
   * Main simulation tick driven by SimulationClock (or manual stepSimulation() in tests).
   */
  _tick(dtSec, simTime) {
    const t0 = typeof performance !== 'undefined' ? performance.now() : 0;
    if (!this.settings.simEnabled || !this.gameState) return;
    if (this.gameState.sim) {
      this.gameState.sim.simTime = Math.round(simTime * 10) / 10;
    }

    const reducedMotion = Boolean(
      this.settings.reduce ||
      (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)
    );
    const isMobile = typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches;
    const phase = this.activeScreen === 'expedition' && this.gameState.trip
      ? this.gameState.trip.phase
      : (this.gameState.tick || 0) % 3;

    // 1. Always step active magic phenomena expiration
    this.phenomena.step(simTime, this.eventBus);

    if (this.activeScreen === 'lab') {
      const petsByUid = new Map((this.gameState.pets || []).map((p) => [p.uid, p]));
      const labPhen = this.phenomena.getActive('lab');

      // Needs decay cadence (1s)
      this._accNeeds += dtSec * 1000;
      if (this._accNeeds >= SIM_CADENCE.needsMs) {
        const ndt = this._accNeeds / 1000;
        this._accNeeds = 0;
        for (const a of this.agents) {
          tickNeeds(a.needs, a.personality, ndt, phase);
        }
        this.envManager.expireStale(simTime);
      }

      // Spatial perception cadence (~320ms)
      this._accPerception += dtSec * 1000;
      if (this._accPerception >= SIM_CADENCE.perceptionMs) {
        this._accPerception = 0;
        for (const a of this.agents) {
          updateAgentPerception(a, this.agents, this.envManager, labPhen, simTime);
        }
      }

      // Utility AI decision cadence (~950ms)
      this._accAi += dtSec * 1000;
      if (this._accAi >= SIM_CADENCE.aiEvalMs) {
        this._accAi = 0;

        // Safe automatic bench rotation check when roster > maxLabAgents (YTL-007)
        if (
          this.gameState.pets.length > SIM_LIMITS.maxLabAgents &&
          simTime - this._lastAutoRotateAt >= ROTATION_CONFIG.autoRotateIntervalSec
        ) {
          this.rotateLabResidents({ count: 1, forceSafe: false, reason: 'auto_idle_boundary' });
        }

        for (const a of this.agents) {
          if (a.needsDecision || (a.fsmState === FSM.IDLE && simTime - a.stateEnteredAt > 3.2)) {
            a.needsDecision = false;
            updateAgentPerception(a, this.agents, this.envManager, labPhen, simTime);
            const chosen = evaluateCandidates(a, {
              allAgents: this.agents,
              envManager: this.envManager,
              socialGraph: this.socialGraph,
              activePhenomena: labPhen,
              phase,
              simTime,
              rng: this.rng,
            });
            startAction(a, chosen, {
              allAgents: this.agents,
              envManager: this.envManager,
              socialGraph: this.socialGraph,
              petsByUid,
              simTime,
            });
          }
        }
      }

      // Smooth per-frame FSM & Steering kinematics
      const ctx = {
        allAgents: this.agents,
        envManager: this.envManager,
        socialGraph: this.socialGraph,
        eventBus: this.eventBus,
        gameState: this.gameState,
        activePhenomena: labPhen,
        simTime,
        petsByUid,
        onDirty: () => this.markDirty(),
      };
      for (const a of this.agents) {
        stepAgentFSM(a, dtSec, ctx);
      }

      this._applyLabDOM(reducedMotion);

      this.renderer.renderFrame(dtSec, simTime, {
        mode: 'lab',
        phase,
        agents: this.agents,
        phenomena: labPhen,
        envIntensity: this.settings.envIntensity,
        particleDensity: this.settings.particleDensity,
        reducedMotion,
        isMobile,
        rng: this.rng,
      });
    } else if (this.activeScreen === 'expedition' && this.gameState.trip) {
      const areaId = this.gameState.trip.index;
      const eco = this.gameState.sim?.ecology?.[areaId];
      const regPhen = this.phenomena.getActive('region');
      const partyPets = this.gameState.party
        .map((uid) => this.gameState.pets.find((p) => p.uid === uid))
        .filter(Boolean);

      this.wildlife.step(dtSec, simTime, eco, this.rng);

      this._accPhenom += dtSec * 1000;
      if (this._accPhenom >= SIM_CADENCE.phenomenonMs) {
        this._accPhenom = 0;
        const ph = this.phenomena.maybeTriggerForRegion(
          areaId,
          eco,
          phase,
          simTime,
          this.rng,
          this.eventBus,
          partyPets
        );
        if (ph) {
          this.markDirty();
          this._updateExpeditionPhenomenonBanner(ph);
        }
      }

      this._applyExpeditionDOM(reducedMotion);

      this.renderer.renderFrame(dtSec, simTime, {
        mode: 'expedition',
        phase,
        areaId,
        ecology: eco,
        agents: [],
        phenomena: regPhen,
        envIntensity: this.settings.envIntensity,
        particleDensity: this.settings.particleDensity,
        reducedMotion,
        isMobile,
        rng: this.rng,
      });
    }

    if (typeof performance !== 'undefined') {
      this._lastUpdateMs = Math.round((performance.now() - t0) * 100) / 100;
    }

    if (this.settings.debugPanel) {
      this._accDebug += dtSec * 1000;
      if (this._accDebug >= 400) {
        this._accDebug = 0;
        this._renderDebugPanel();
      }
    }
  }

  _applyLabDOM(reducedMotion = false) {
    if (!this.stageRoot) return;
    const simTime = this.clock.elapsedSec;
    for (const a of this.agents) {
      const el = this.stageRoot.querySelector(`[data-sim-uid="${a.uid}"]`);
      if (!el) continue;

      const pose = computeProceduralPose(a, simTime, reducedMotion);
      const depth = computeDepthMetrics(a.y, a.isBelljarResident);

      if (!a.isBelljarResident) {
        el.style.setProperty('--actor-x', `${((a.x / STAGE_LOGICAL.width) * 100).toFixed(2)}%`);
        el.style.setProperty('--actor-y', `${((a.y / STAGE_LOGICAL.height) * 100).toFixed(2)}%`);
        el.style.setProperty('--actor-z', String(depth.zIndex));
        el.style.setProperty('--sim-depth-scale', String(depth.scale));
      }

      const spriteEl = el.querySelector('.sim-anim-sprite');
      if (spriteEl) {
        spriteEl.style.transform = `translateY(${pose.offsetY}px) scale(${pose.scaleX}, ${pose.scaleY}) rotate(${pose.rotDeg}deg)`;
        spriteEl.style.filter = pose.glowAlpha > 0.05
          ? `drop-shadow(0 0 ${Math.round(10 + pose.glowAlpha * 14)}px rgba(255, 232, 165, ${pose.glowAlpha}))`
          : '';
      }

      const emoEl = el.querySelector('.sim-emotion-badge');
      if (emoEl && a.emotion) {
        if (emoEl.dataset.emo !== a.emotion.id) {
          emoEl.dataset.emo = a.emotion.id;
          emoEl.textContent = a.emotion.symbol;
          emoEl.style.setProperty('--emo-tone', a.emotion.tone);
          emoEl.title = `${a.emotion.label} · ${ACTION_LABELS[a.currentAction?.type] || ''}`;
        }
      }
      el.dataset.fsm = a.fsmState;
      el.dataset.action = a.currentAction?.type || 'idle';
    }

    const phenPill = this.stageRoot.querySelector('.sim-phenomenon-pill');
    if (phenPill) {
      const active = this.phenomena.getActive('lab')[0];
      if (active) {
        phenPill.hidden = false;
        phenPill.textContent = `✦ ${active.name}`;
      } else {
        phenPill.hidden = true;
      }
    }
  }

  _applyExpeditionDOM(reducedMotion = false) {
    if (!this.stageRoot) return;
    const simTime = this.clock.elapsedSec;
    for (const w of this.wildlife.agents) {
      const el = this.stageRoot.querySelector(`[data-wild-id="${w.id}"]`);
      if (!el) continue;
      const bob = reducedMotion ? 0 : Math.sin(simTime * 2.8 + w.phaseOffset) * (w.skill === '飛行' ? 6 : 3);
      el.style.left = `${((w.x / STAGE_LOGICAL.width) * 100).toFixed(2)}%`;
      el.style.top = `${((w.y / STAGE_LOGICAL.height) * 100).toFixed(2)}%`;
      const img = el.querySelector('.sim-wild-sprite');
      if (img) {
        img.style.transform = `translateY(${bob.toFixed(1)}px) scaleX(${w.facing})`;
      }
      const badge = el.querySelector('.sim-wild-badge');
      if (badge) {
        badge.textContent = w.mood === 'happy' ? '♥' : '✦';
      }
    }
  }

  _updateExpeditionPhenomenonBanner(ph) {
    if (!this.stageRoot || !ph) return;
    const banner = this.stageRoot.querySelector('.sim-region-phen-live');
    if (banner) {
      banner.textContent = `発生中：${ph.name} — ${ph.desc}`;
      banner.hidden = false;
    }
  }

  /* ==========================================================================
     DIRECT PLAYER INTERACTIONS (Workshop Greeting & Expedition Wildlife)
     Zero infinite stat/RP farming — purely affectionate life simulation!
     ========================================================================== */

  greetLabPet(uid) {
    const g = this.gameState;
    if (!g?.sim || !this.settings.simEnabled) return null;
    const agent = this.agents.find((a) => a.uid === Number(uid));
    const pet = g.pets.find((p) => p.uid === Number(uid));
    if (!agent || !pet) return null;

    const simTime = this.clock.elapsedSec;
    const day = 1 + Math.floor((g.tick || 0) / 3);
    const phase = (g.tick || 0) % 3;
    const p = agent.personality;
    const sp = species[pet.id];

    agent.reactUntil = simTime + 2.4;
    this._lastPlayerInteractByUid.set(pet.uid, simTime);
    this._observedLabUid = pet.uid;
    satisfyNeeds(agent.needs, { affection: 18, comfort: 12 });
    addExperience(agent.experience, 'titi', 'titi', 1);
    recordMemory(agent.memory, { kind: 'titi_interact', day, phase, objectId: 'titi_spot', mood: 'happy' });

    let reactionLine = '';
    let emo = 'happy';
    let particle = 'heart';

    if (agent.fsmState === FSM.SLEEPING) {
      emo = 'cozy';
      particle = 'sparkle';
      reactionLine = `${pet.name}は目をこすりながら、ティティの声に安心してふわりと微笑んだ。`;
    } else if (p.caution > 0.66 && pet.bond < 10) {
      emo = 'shy';
      particle = 'sparkle';
      reactionLine = `${pet.name}は少し照れながら、そっとこちらを見つめている。`;
    } else if (sp?.skill === '歌唱') {
      emo = 'happy';
      particle = 'note';
      reactionLine = `${pet.name}は呼びかけに応えて、ちいさな音色を奏でてくれた！`;
    } else if (sp?.skill === '発光') {
      emo = 'excited';
      particle = 'sparkle';
      reactionLine = `${pet.name}は嬉しそうに淡い光をきらめかせて応えてくれた！`;
    } else if (p.affection > 0.6 || pet.bond >= 12) {
      emo = 'cozy';
      particle = 'heart';
      reactionLine = `${pet.name}は嬉しそうに跳ねて、ティティのそばへ寄り添おうとしている！`;
      if (!agent.isBelljarResident) {
        interruptAgent(agent, this.envManager, this.socialGraph, simTime, 'titi_call');
        const dest = clampToWalkable(284, 360, agent.locomotion?.canAirHover);
        agent.currentAction = { key: 'obj:titi_spot:approach_titi', type: 'approach_titi', objectId: 'titi_spot', target: dest, durationSec: 5.0 };
        agent.targetPos = dest;
        agent.path = findWaypointPath(agent.x, agent.y, dest.x, dest.y, agent.locomotion?.canAirHover);
        agent.fsmState = FSM.PREPARE_MOVE;
        agent.stateEnteredAt = simTime;
      }
    } else {
      emo = 'excited';
      particle = 'sparkle';
      reactionLine = `${pet.name}は元気よく振り返って、今の気持ち（${agent.emotion?.label || '穏やか'}）を伝えてくれた。`;
    }

    // Surface subtle episodic memory recollection cue if recently recalled (YTL-005)
    const recallCue =
      agent.lastRecalledMemory && simTime - agent.lastRecalledMemory.at <= 30
        ? agent.lastRecalledMemory.cueText
        : '';

    setEmotionImpulse(agent, emo, simTime, 5.5);
    agent.emotion = deriveEmotion(agent, simTime);
    this.renderer.burstAt(agent.x, agent.y - 46, particle, 6, this._currentParticleCap());
    this._playSimSound(particle === 'note' ? 'care' : 'slot');

    this.eventBus.emit(
      'player:greet_pet',
      { uid: pet.uid, name: pet.name, emotion: emo, line: reactionLine, recallCue },
      { source: 'player', agents: [pet.uid], simTime, dedupKey: `greetpet:${pet.uid}`, dedupWindowSec: 1.0 }
    );
    this.markDirty();
    return {
      pet,
      agent,
      emotion: agent.emotion,
      actionLabel: recallCue || ACTION_LABELS[agent.currentAction?.type] || '穏やかに過ごしている',
      recallCue,
      line: reactionLine,
    };
  }

  /**
   * Non-combat visual interaction with a Wildlife Toimel during expedition (YTL-006).
   * Evaluates ALL party members (not just leader!) and logs notable encounters.
   */
  greetWildlife(wildId) {
    const g = this.gameState;
    if (!g?.trip || !g.sim || !this.settings.simEnabled) return null;
    const partyPets = g.party.map((uid) => g.pets.find((p) => p.uid === uid)).filter(Boolean);
    const res = this.wildlife.interact(wildId, partyPets, this.clock.elapsedSec);
    if (!res) return null;

    const areaId = g.trip.index;
    const day = 1 + Math.floor((g.tick || 0) / 3);
    const phase = g.trip.phase;
    const eco = g.sim.ecology?.[areaId];
    if (eco) eco.wildlifeGreetCount = (eco.wildlifeGreetCount || 0) + 1;

    let pev = null;
    if (g.sim.events && (res.sameAttr || partyPets.length > 0)) {
      pev = recordPersistentEvent(
        g.sim.events,
        {
          type: 'expedition:wildlife_meet',
          day,
          phase,
          simTime: this.clock.elapsedSec,
          scope: 'region',
          areaId,
          initiatorUid: res.responderUid,
          participants: partyPets.map((p) => ({
            uid: p.uid,
            speciesId: p.id,
            name: p.name,
            role: p.uid === res.responderUid ? 'initiator' : 'observer',
          })),
          skills: [...new Set(partyPets.map((p) => species[p.id]?.skill).filter(Boolean))],
          outcome: { wildSpeciesId: res.wild.speciesId, wildName: res.wild.name, sameAttr: res.sameAttr },
          importance: res.sameAttr ? 4 : 3,
          tags: ['wildlife', res.wild.speciesId, `area:${areaId}`],
          uniqueKey: `wild:${areaId}:${res.wild.speciesId}`,
          summary: `${areas[areaId]?.name || ''}で野生の${res.wild.name}と心を通わせた`,
        },
        g.sim.seed,
        g
      );
    }

    // Record memory on responder (or all party members on attribute resonance)
    const recipients = res.sameAttr ? partyPets : partyPets.filter((p) => p.uid === res.responderUid || p === partyPets[0]);
    for (const p of recipients) {
      if (g.sim.pets?.[String(p.uid)]) {
        recordMemory(g.sim.pets[String(p.uid)].memory, {
          kind: 'wildlife_meet',
          day,
          phase,
          areaId,
          extra: res.wild.speciesId,
          eventId: pev?.eventId || null,
          role: p.uid === res.responderUid ? 'initiator' : 'observer',
          mood: 'happy',
        });
      }
    }

    this.renderer.burstAt(res.wild.x, res.wild.y - 26, res.sameAttr ? 'heart' : 'sparkle', 6, this._currentParticleCap());
    this._playSimSound('care');
    this.eventBus.emit(
      'wildlife:greeted',
      { wildId, speciesId: res.wild.speciesId, areaId, text: res.text, responderUid: res.responderUid },
      { source: 'player', agents: partyPets.map((p) => p.uid), simTime: this.clock.elapsedSec, causeEventId: pev?.eventId || null }
    );
    this.markDirty();
    return res;
  }

  /**
   * Run Region × Party Skill Coupling & record memories / persistent event / regional phenomenon (YTL-006).
   */
  _applyPartyRegionCoupling(g, areaId, phase, triggerSource = 'depart') {
    const eco = g.sim?.ecology?.[areaId];
    const partyPets = g.party.map((uid) => g.pets.find((p) => p.uid === uid)).filter(Boolean);
    if (!eco || !partyPets.length) return null;

    const reaction = evaluatePartyRegionInteractions(areaId, partyPets, eco, phase, g, this.rng);
    if (!reaction) return null;
    this._lastRegionReaction = reaction;

    const day = 1 + Math.floor((g.tick || 0) / 3);
    const simTime = this.clock.elapsedSec;
    const chainId = `regsk_${areaId}_${reaction.reactionId}_${day}_${phase}`;

    // Record persistent regional skill observation event (YTL-004 + YTL-006)
    let pev = null;
    if (g.sim.events && (reaction.isSynergy || reaction.isPrimary || reaction.isFirstObservation)) {
      pev = recordPersistentEvent(
        g.sim.events,
        {
          type: 'region:skill_reaction',
          day,
          phase,
          simTime,
          scope: 'region',
          areaId,
          phenomenonId: reaction.phenomenonId || null,
          initiatorUid: reaction.initiatorUid,
          participants: reaction.participants.map(({ uid, speciesId, name, role }) => ({ uid, speciesId, name, role })),
          skills: reaction.skills,
          chainId,
          outcome: {
            reactionId: reaction.reactionId,
            label: reaction.label,
            isSynergy: reaction.isSynergy,
            deltas: reaction.appliedDeltas,
          },
          importance: reaction.isSynergy ? 5 : reaction.isPrimary ? 4 : 3,
          tags: ['region_skill', `area:${areaId}`, reaction.reactionId, ...(reaction.isSynergy ? ['synergy'] : [])],
          uniqueKey: `regsk:${areaId}:${reaction.reactionId}`,
          summary: reaction.text,
        },
        g.sim.seed,
        g
      );
    }

    // Record episodic memory for active participants (and synergy bond between co-participants)
    for (const part of reaction.participants) {
      const rec = g.sim.pets?.[String(part.uid)];
      if (!rec) continue;
      if (part.role === 'initiator' || part.role === 'co_participant' || reaction.isSynergy) {
        const companion = reaction.participants.find((o) => o.uid !== part.uid && (o.role === 'initiator' || o.role === 'co_participant')) || null;
        recordMemory(rec.memory, {
          kind: 'region_skill',
          day,
          phase,
          areaId,
          otherUid: companion?.uid ?? null,
          otherName: companion?.name || '',
          phenomenonId: reaction.phenomenonId || null,
          extra: reaction.shortExtra,
          eventId: pev?.eventId || null,
          role: part.role,
          skill: part.skill || null,
          importance: reaction.isSynergy ? 5 : 4,
          mood: 'excited',
        });
      }
    }

    if (reaction.isSynergy && reaction.activeUids.length >= 2) {
      const pA = partyPets.find((p) => p.uid === reaction.activeUids[0]);
      const pB = partyPets.find((p) => p.uid === reaction.activeUids[1]);
      const rA = pA ? g.sim.pets[String(pA.uid)] : null;
      const rB = pB ? g.sim.pets[String(pB.uid)] : null;
      if (pA && pB && rA && rB) {
        this.socialGraph.recordInteraction(pA, rA.personality, pB, rB.personality, 'region_skill', g.tick || 0, {
          chainId,
          roleWeight: 1.0,
        });
      }
    }

    // Optionally spark the coupled region phenomenon immediately on synergy or primary match
    if (reaction.phenomenonId && (reaction.isSynergy || (triggerSource === 'explore' && reaction.isPrimary))) {
      const ph = this.phenomena.spawn(reaction.phenomenonId, {
        simTime,
        x: this.rng.range(180, 500),
        y: this.rng.range(160, 320),
        areaId,
        initiatorUid: reaction.initiatorUid,
        participants: partyPets.map((p) => p.uid),
        participantRoles: reaction.participants,
        skills: reaction.skills,
        causeEventId: pev?.eventId || null,
        chainId,
        descOverride: reaction.text,
        eventBus: this.eventBus,
      });
      if (ph) {
        eco.observedPhenomenaCount = (eco.observedPhenomenaCount || 0) + 1;
        this._updateExpeditionPhenomenonBanner(ph);
      }
    }

    this.eventBus.emit(
      'region:skill_reaction',
      {
        areaId,
        reactionId: reaction.reactionId,
        label: reaction.label,
        isSynergy: reaction.isSynergy,
        skills: reaction.skills,
        initiatorUid: reaction.initiatorUid,
        participants: reaction.participants,
        appliedDeltas: reaction.appliedDeltas,
        text: reaction.text,
      },
      {
        source: 'region-ecology',
        agents: partyPets.map((p) => p.uid),
        simTime,
        chainId,
        causeEventId: pev?.eventId || null,
      }
    );

    return reaction;
  }

  /* ==========================================================================
     FORMAL GAME EVENT BRIDGE
     Called strictly AFTER Ver.2.1 game.mjs commits a formal action.
     ========================================================================== */

  onGameEvent(type, payload = {}) {
    const g = this.gameState;
    if (!g) return;
    ensureSimState(g);
    const day = 1 + Math.floor((g.tick || 0) / 3);
    const phase = (g.tick || 0) % 3;
    const simTime = this.clock.elapsedSec;

    switch (type) {
      case 'awaken': {
        const pet = payload.pet;
        if (pet) {
          const sp = species[pet.id];
          const pev = recordPersistentEvent(
            g.sim.events,
            {
              type: 'pet:awakened',
              day,
              phase,
              simTime,
              scope: 'formal',
              initiatorUid: pet.uid,
              participants: [{ uid: pet.uid, speciesId: pet.id, name: pet.name, role: 'initiator' }],
              skills: sp?.skill ? [sp.skill] : [],
              outcome: { speciesId: pet.id, speciesName: sp?.name || pet.id },
              importance: 5,
              tags: ['milestone', 'awaken', pet.id],
              uniqueKey: `awaken:${pet.uid}`,
              summary: `${pet.name}（${sp?.name || pet.id}）が魔法研究台で目覚めた`,
            },
            g.sim.seed,
            g
          );
          g.sim.pets[String(pet.uid)] = createPetSimRecord(pet, {
            rng: this.rng,
            day,
            phase,
            isMigration: false,
            origin: 'awaken',
            eventId: pev?.eventId || null,
          });
          this.markDirty();
        }
        break;
      }

      case 'evolve': {
        if (payload.pet) {
          recordEvolutionInSim(g, payload.pet, simTime);
          this.markDirty();
        }
        break;
      }

      case 'fuse': {
        if (payload.pet) {
          recordFusionBirthInSim(g, payload.pet, payload.donorA, payload.donorB, this.rng, simTime);
          this.markDirty();
        }
        break;
      }

      case 'train': {
        const pet = payload.pet;
        if (pet && g.sim.pets[String(pet.uid)]) {
          const rec = g.sim.pets[String(pet.uid)];
          satisfyNeeds(rec.needs, { affection: 20, play: 14, comfort: 12 });
          addExperience(rec.experience, 'titi', 'titi', 1);
          recordMemory(rec.memory, { kind: 'training', day, phase, extra: payload.label || 'お手入れ', mood: 'happy' });
        }
        updateRegionEcologyOnTick(g.sim.ecology, g, this.rng);
        this.markDirty();
        break;
      }

      case 'restLab':
      case 'rest_lab': {
        for (const rec of Object.values(g.sim.pets)) {
          satisfyNeeds(rec.needs, { rest: 35, comfort: 20 });
        }
        updateRegionEcologyOnTick(g.sim.ecology, g, this.rng);
        this.markDirty();
        break;
      }

      case 'depart': {
        const areaId = payload.areaId;
        const tripPhase = g.trip?.phase ?? phase;
        const partyPets = g.party.map((uid) => g.pets.find((p) => p.uid === uid)).filter(Boolean);
        let firstVisitEv = null;
        const anyFirstVisit = partyPets.some((p) => (g.sim.pets[String(p.uid)]?.experience?.areas?.[String(areaId)] || 0) === 0);
        if (anyFirstVisit && Number.isInteger(areaId) && g.sim.events) {
          firstVisitEv = recordPersistentEvent(
            g.sim.events,
            {
              type: 'region:first_visit',
              day,
              phase: tripPhase,
              simTime,
              scope: 'region',
              areaId,
              initiatorUid: partyPets[0]?.uid ?? null,
              participants: partyPets.map((p, idx) => ({
                uid: p.uid,
                speciesId: p.id,
                name: p.name,
                role: idx === 0 ? 'initiator' : 'co_participant',
              })),
              skills: [...new Set(partyPets.map((p) => species[p.id]?.skill).filter(Boolean))],
              outcome: { areaId, areaName: areas[areaId]?.name || '' },
              importance: 5,
              tags: ['milestone', 'first_visit', `area:${areaId}`],
              uniqueKey: `first_visit:${areaId}`,
              summary: `${areas[areaId]?.name || ''}へ初めて足を踏み入れた`,
            },
            g.sim.seed,
            g
          );
        }
        for (const p of partyPets) {
          const rec = g.sim.pets[String(p.uid)];
          if (!rec) continue;
          const prevVisits = rec.experience.areas[String(areaId)] || 0;
          addExperience(rec.experience, 'areas', String(areaId), 1);
          recordMemory(rec.memory, {
            kind: prevVisits === 0 ? 'first_area' : 'area_visit',
            day,
            phase: tripPhase,
            areaId,
            eventId: prevVisits === 0 ? (firstVisitEv?.eventId || null) : null,
            mood: 'excited',
          });
        }
        // YTL-006: evaluate accompanying party skills × region ecology on expedition departure!
        this._applyPartyRegionCoupling(g, areaId, tripPhase, 'depart');
        this.markDirty();
        break;
      }

      case 'explore': {
        const areaId = payload.areaId;
        const result = payload.result;
        const tripPhase = g.trip?.phase ?? phase;
        const partyPets = g.party.map((uid) => g.pets.find((p) => p.uid === uid)).filter(Boolean);
        if (result?.toy) {
          const pev = recordPersistentEvent(
            g.sim.events,
            {
              type: 'expedition:toy_found',
              day,
              phase: tripPhase,
              simTime,
              scope: 'region',
              areaId,
              initiatorUid: partyPets[0]?.uid ?? null,
              participants: partyPets.map((p, idx) => ({
                uid: p.uid,
                speciesId: p.id,
                name: p.name,
                role: idx === 0 ? 'initiator' : 'co_participant',
              })),
              skills: [...new Set(partyPets.map((p) => species[p.id]?.skill).filter(Boolean))],
              outcome: { toyId: result.toy.id, toyName: toys[result.toy.id]?.name || result.toy.id },
              importance: 4,
              tags: ['toy_found', result.toy.id, `area:${areaId}`],
              summary: `${areas[areaId]?.name || ''}で眠った玩具「${toys[result.toy.id]?.name || result.toy.id}」を見つけた`,
            },
            g.sim.seed,
            g
          );
          for (const p of partyPets) {
            const rec = g.sim.pets[String(p.uid)];
            if (rec) {
              recordMemory(rec.memory, {
                kind: 'toy_found',
                day,
                phase: tripPhase,
                areaId,
                extra: result.toy.id,
                eventId: pev?.eventId || null,
                mood: 'excited',
              });
            }
          }
          this.markDirty();
        } else if (result?.rewards && Object.keys(result.rewards).length) {
          const firstMat = Object.keys(result.rewards)[0];
          const leader = partyPets[0];
          const rec = leader ? g.sim.pets[String(leader.uid)] : null;
          if (rec) recordMemory(rec.memory, { kind: 'material_found', day, phase: tripPhase, areaId, extra: firstMat, mood: 'curious' });
          this.markDirty();
        }
        // YTL-006: re-evaluate party skill resonance during exploration
        if (Number.isInteger(areaId)) {
          this._applyPartyRegionCoupling(g, areaId, tripPhase, 'explore');
          this.markDirty();
        }
        break;
      }

      case 'returnLab':
      case 'expedition_return': {
        const res = payload.result;
        const areaId = res?.a?.id ?? payload.areaId;
        const partyPets = g.party.map((uid) => g.pets.find((p) => p.uid === uid)).filter(Boolean);

        if (res?.credit && partyPets.length >= 2) {
          for (let i = 0; i < partyPets.length; i++) {
            for (let j = i + 1; j < partyPets.length; j++) {
              const pA = partyPets[i], pB = partyPets[j];
              const rA = g.sim.pets[String(pA.uid)], rB = g.sim.pets[String(pB.uid)];
              if (rA && rB) {
                this.socialGraph.recordInteraction(pA, rA.personality, pB, rB.personality, 'trip', g.tick);
                addExperience(rA.experience, 'friends', String(pB.uid), 1);
                addExperience(rB.experience, 'friends', String(pA.uid), 1);
              }
            }
          }
        }

        if ((res?.newGoal || payload.repaired) && Number.isInteger(areaId)) {
          applyRegionRestoration(g.sim.ecology, areaId, g);
          const pev = recordPersistentEvent(
            g.sim.events,
            {
              type: 'region:restored',
              day,
              phase,
              simTime,
              scope: 'region',
              areaId,
              initiatorUid: partyPets[0]?.uid ?? null,
              participants: partyPets.map((p, idx) => ({
                uid: p.uid,
                speciesId: p.id,
                name: p.name,
                role: idx === 0 ? 'initiator' : 'co_participant',
              })),
              skills: [...new Set(partyPets.map((p) => species[p.id]?.skill).filter(Boolean))],
              outcome: { areaId, areaName: areas[areaId]?.name || '' },
              importance: 5,
              tags: ['milestone', 'restored', `area:${areaId}`],
              uniqueKey: `restored:${areaId}`,
              summary: `${areas[areaId]?.name || ''}の環境修復を完了し、夢の光を取り戻した`,
            },
            g.sim.seed,
            g
          );
          for (const p of partyPets) {
            const rec = g.sim.pets[String(p.uid)];
            if (rec) {
              recordMemory(rec.memory, {
                kind: 'area_restored',
                day,
                phase,
                areaId,
                importance: 5,
                eventId: pev?.eventId || null,
                mood: 'excited',
              });
            }
          }
        }

        updateRegionEcologyOnTick(g.sim.ecology, g, this.rng);
        this.markDirty();
        break;
      }

      case 'area_restored': {
        const areaId = payload.areaId;
        if (Number.isInteger(areaId)) {
          applyRegionRestoration(g.sim.ecology, areaId, g);
          updateRegionEcologyOnTick(g.sim.ecology, g, this.rng);
          this.markDirty();
        }
        break;
      }

      case 'contest': {
        const pet = payload.pet;
        const res = payload.result;
        const won = Boolean(res?.won ?? payload.won);
        if (pet && g.sim.pets[String(pet.uid)]) {
          const rec = g.sim.pets[String(pet.uid)];
          let pev = null;
          if (won) {
            const cName = contests[Number(payload.index ?? 0)]?.name || payload.contestName || 'コンテスト';
            pev = recordPersistentEvent(
              g.sim.events,
              {
                type: 'contest:won',
                day,
                phase,
                simTime,
                scope: 'formal',
                initiatorUid: pet.uid,
                participants: [{ uid: pet.uid, speciesId: pet.id, name: pet.name, role: 'initiator' }],
                skills: species[pet.id]?.skill ? [species[pet.id].skill] : [],
                outcome: { contestIndex: Number(payload.index ?? 0), contestName: cName, score: res?.score ?? null },
                importance: 5,
                tags: ['milestone', 'contest_win'],
                summary: `${pet.name}が「${cName}」で入賞した`,
              },
              g.sim.seed,
              g
            );
          }
          recordMemory(rec.memory, {
            kind: won ? 'contest_win' : 'contest',
            day,
            phase,
            importance: won ? 5 : 2,
            mood: won ? 'excited' : 'happy',
            extra: String(payload.index ?? 0),
            eventId: pev?.eventId || null,
          });
        }
        updateRegionEcologyOnTick(g.sim.ecology, g, this.rng);
        this.markDirty();
        break;
      }

      default:
        break;
    }

    // EventBus sanitizes & freezes payload snapshots automatically (YTL-002)
    this.eventBus.emit(`game:${type}`, payload, { source: 'game-bridge', simTime });
  }

  /* ==========================================================================
     UI QUERY HELPERS
     ========================================================================== */

  getPetProfile(uid) {
    return getPetLifeProfile(this.gameState, uid, this.socialGraph, this.getLabParticipationStatus(uid));
  }

  getLabResidents() {
    if (!this.gameState?.pets?.length) return [];
    if (this.agents.length) return this.agents;
    this._syncLabAgents(this.gameState);
    return this.agents;
  }

  getRegionEcologyInfo(areaId, phaseOverride = null) {
    if (!this.gameState?.sim?.ecology?.[areaId]) return null;
    const phase = phaseOverride !== null ? phaseOverride : (this.gameState.tick || 0) % 3;
    return describeRegionEcology(this.gameState.sim.ecology[areaId], phase);
  }

  getLastRegionReaction() {
    return this._lastRegionReaction;
  }

  getWildlifeList() {
    return this.wildlife.agents;
  }

  getActivePhenomena(scope = null) {
    return this.phenomena.getActive(scope);
  }

  /* ==========================================================================
     DEBUG & DETERMINISTIC TEST CONTROLS
     ========================================================================== */

  stepSimulation(steps = 1, dtSec = 0.1) {
    for (let i = 0; i < steps; i++) {
      this._tick(dtSec, (this.clock.elapsedSec += dtSec));
    }
  }

  triggerDebugPhenomenon(defId = 'lab_starlight') {
    const scope = this.activeScreen === 'expedition' ? 'region' : 'lab';
    const areaId = scope === 'region' ? (this.gameState?.trip?.index ?? 0) : null;
    const id = scope === 'region'
      ? (['pollen_glimmer', 'cloud_rainbow', 'crystal_resonance', 'singing_bubbles', 'moonlight_bloom', 'dream_carousel'][areaId] || 'starfall')
      : defId;
    const ph = this.phenomena.spawn(id, {
      simTime: this.clock.elapsedSec,
      x: 470,
      y: 330,
      areaId,
      participants: this.agents.map((a) => a.uid),
      force: true,
      eventBus: this.eventBus,
    });
    if (ph) {
      this.renderer.burstAt(ph.x, ph.y, 'sparkle', 10, this._currentParticleCap());
    }
    return ph;
  }

  getDebugSnapshot() {
    return {
      enabled: this.settings.simEnabled,
      paused: this.clock.paused,
      screen: this.activeScreen,
      elapsedSec: Math.round(this.clock.elapsedSec * 10) / 10,
      fps: this.clock.fps,
      updateMs: this._lastUpdateMs,
      seed: this.rng.initialSeed,
      activeParticles: this.renderer.activeCount,
      reservations: this.envManager.getReservationsSnapshot(),
      socialSessions: this.socialGraph.activeSessions.size,
      socialEdgesCount: Object.keys(this.socialGraph.edges).length,
      persistentEventsCount: this.gameState?.sim?.events?.items?.length || 0,
      archivedEventsCount: this.gameState?.sim?.events?.archive?.length || 0,
      pinnedLabUids: [...(this.gameState?.sim?.rotation?.pinnedUids || [])],
      phenomena: this.phenomena.getActive().map((p) => ({ id: p.defId, name: p.name, scope: p.scope })),
      agents: this.agents.map((a) => ({
        uid: a.uid,
        name: a.name,
        species: a.speciesId,
        fsm: a.fsmState,
        action: a.currentAction?.type,
        emotion: a.emotion?.label,
        pos: [Math.round(a.x), Math.round(a.y)],
        target: a.targetPos ? [Math.round(a.targetPos.x), Math.round(a.targetPos.y)] : null,
        reserved: a.reservedObjectId,
        social: a.socialSessionId,
        recalledMemory: a.lastRecalledMemory?.kind || null,
        needs: { ...a.needs },
        topScores: a.lastScores.slice(0, 3),
        memories: (a.memory?.important?.length || 0) + (a.memory?.recent?.length || 0),
      })),
      ecology: (this.gameState?.sim?.ecology || []).map((e) => ({
        id: e.id,
        dream: e.dreamEnergy,
        magic: e.magicActivity,
        wild: e.wildlifeActivity,
        sig: e.signature,
        skillsObserved: e.observedSkillInteractions?.length || 0,
        restored: e.restored,
      })),
      recentEvents: this.eventBus.getHistory(12).map((e) => `${e.simTime}s [${e.type}]`),
    };
  }

  attachDebugPanel(el) {
    this.debugRoot = el;
    if (el) this._renderDebugPanel();
  }

  _renderDebugPanel() {
    if (!this.debugRoot) return;
    if (!this.settings.debugPanel) {
      this.debugRoot.hidden = true;
      return;
    }
    this.debugRoot.hidden = false;
    const snap = this.getDebugSnapshot();
    const body = this.debugRoot.querySelector('.sim-debug-pre');
    if (body) {
      body.textContent = JSON.stringify(snap, null, 2);
    }
  }
}
