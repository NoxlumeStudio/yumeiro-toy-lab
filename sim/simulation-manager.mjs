/* ==========================================================================
   YUMEIRO TOY LAB Ver.3.0 — Central Simulation Manager
   Orchestrates Clock, EventBus, AI, FSM, Social, Memory, Environment,
   6-Region Ecology, Wildlife, Magic Phenomena, Visuals & Game Event Bridge.
   ========================================================================== */

import { species, toys, areas } from '../data.mjs';
import {
  SIM_CADENCE,
  SIM_LIMITS,
  STAGE_LOGICAL,
  simSettingsDefaults,
} from './simulation-config.mjs';
import { SeededRandom, SimulationClock } from './simulation-clock.mjs';
import { SimulationEventBus } from './simulation-events.mjs';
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
    this._dirty = false;
    this._saveTimer = null;
    this._lastUpdateMs = 0;
    this._visibilityBound = false;

    this.story = createStoryIntegrationInterface(
      () => this.gameState,
      () => this.socialGraph,
      () => this.phenomena,
      () => this.eventBus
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
    // Emergent chain hook: agent actions or social completions can spark workshop phenomena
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
    // Rate-limit ambient simulation sounds so overlapping agents never clutter audio (Section 57)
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
   * Bind game state (on boot, newGame, continue, or save import) & migrate v2.1 saves safely.
   */
  bindGameState(g, fixedSeed = null) {
    this.gameState = g;
    this.agents = [];
    this.envManager.clearAll();
    this.socialGraph.clearAllSessions();
    this.phenomena.clearAll();
    this.wildlife.clear();

    if (!g) return;
    const sim = ensureSimState(g, fixedSeed);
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
    this.gameState.sim.social = this.socialGraph.serialize();
    enforceSaveSizeBudget(this.gameState.sim);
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

    // Safely release reservations when leaving the workshop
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
    }

    if (!this.settings.simEnabled || !g) {
      this.clock.stop();
      return;
    }

    const canvas = appRoot?.querySelector?.('.sim-fx-canvas') || null;
    this.renderer.attach(canvas);

    if (screenName === 'lab') {
      this._syncLabAgents(g);
      this._applyLabDOM();
      this.clock.start((dt, t) => this._tick(dt, t));
    } else if (screenName === 'expedition' && g.trip) {
      const areaId = g.trip.index;
      const eco = g.sim?.ecology?.[areaId];
      if (this.wildlife.areaId !== areaId) {
        this.wildlife.spawnForRegion(areaId, eco, g.trip.phase, this.rng);
      }
      this._applyExpeditionDOM();
      this.clock.start((dt, t) => this._tick(dt, t));
    } else {
      // Other screens (menus, modals, grimoire, etc.): stop heavy loop to save battery/CPU
      this.clock.stop();
    }
  }

  /**
   * Build/reconcile active workshop agents (max SIM_LIMITS.maxLabAgents).
   * Priority: Party leader (in Glass Bell-Jar) -> Party companions -> Most recently active residents.
   */
  _syncLabAgents(g) {
    if (!g?.pets?.length || !g.sim) {
      this.agents = [];
      return;
    }

    const partyPets = g.party.map((uid) => g.pets.find((p) => p.uid === uid)).filter(Boolean);
    const others = g.pets.filter((p) => !g.party.includes(p.uid));
    const ordered = [...partyPets, ...others].slice(0, SIM_LIMITS.maxLabAgents);
    const existingByUid = new Map(this.agents.map((a) => [a.uid, a]));

    const spawnSpots = [
      { x: 499, y: 330 }, // Leader in glass dome
      { x: 654, y: 372 }, // Companion 1
      { x: 342, y: 386 }, // Companion 2
      { x: 575, y: 404 }, // Resident 3
      { x: 256, y: 392 }, // Resident 4
    ];

    const nextAgents = [];
    ordered.forEach((pet, idx) => {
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
        const spot = spawnSpots[idx] || { x: 420 + idx * 45, y: 380 };
        const clamped = isBelljar ? spot : clampToWalkable(spot.x, spot.y, loco.canAirHover);
        const ag = {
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
          currentAction: { key: 'idle', type: 'idle', durationSec: 1.5 + idx * 0.7 },
          lastActionKey: '',
          targetPos: null,
          path: [],
          reservedObjectId: null,
          socialSessionId: null,
          cooldowns: {},
          perception: { radius: 280, nearbyAgents: [], nearbyObjects: [], nearbyPhenomena: [] },
          emotion: deriveEmotion({ needs: rec.needs, personality: rec.personality, fsmState: FSM.IDLE }),
          emotionImpulse: null,
          emotionSeed: this.rng.next(),
          animPhase: this.rng.range(0, Math.PI * 2),
          needsDecision: !isBelljar && idx > 0,
          reactUntil: 0,
          lastScores: [],
        };
        nextAgents.push(ag);
      }
    });

    // Release reservations for any agent that rotated out of the active view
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

      // Update live Workshop DOM transforms (zero innerHTML rebuilds!)
      this._applyLabDOM(reducedMotion);

      // Render Canvas Dynamic Lighting & Particles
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

      this.wildlife.step(dtSec, simTime, eco, this.rng);

      this._accPhenom += dtSec * 1000;
      if (this._accPhenom >= SIM_CADENCE.phenomenonMs) {
        this._accPhenom = 0;
        const ph = this.phenomena.maybeTriggerForRegion(areaId, eco, phase, simTime, this.rng, this.eventBus);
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

    // Update debug panel at low 400ms cadence if open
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

    // Update subtle phenomenon pill if present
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

  /**
   * Called when player taps/calls a Toimel in the Workshop (Section 33).
   * Returns a warm reaction text & mood without modifying formal Ver.2.1 stats/RP.
   */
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

    // Safe reaction impulse
    agent.reactUntil = simTime + 1.4;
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
      // Gently walk closer to Titi if not in the glass bell-jar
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

    setEmotionImpulse(agent, emo, simTime, 5.5);
    agent.emotion = deriveEmotion(agent, simTime);
    this.renderer.burstAt(agent.x, agent.y - 46, particle, 6, this._currentParticleCap());
    this._playSimSound(particle === 'note' ? 'care' : 'slot');

    this.eventBus.emit(
      'player:greet_pet',
      { uid: pet.uid, name: pet.name, emotion: emo, line: reactionLine },
      { source: 'player', agents: [pet.uid], simTime, dedupKey: `greetpet:${pet.uid}`, dedupWindowSec: 1.0 }
    );
    this.markDirty();
    return {
      pet,
      agent,
      emotion: agent.emotion,
      actionLabel: ACTION_LABELS[agent.currentAction?.type] || '穏やかに過ごしている',
      line: reactionLine,
    };
  }

  /**
   * Non-combat visual interaction with a Wildlife Toimel during expedition (Section 39).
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

    // Record memory on party leader without touching formal observation/unlock records
    const leader = partyPets[0];
    if (leader && g.sim.pets?.[String(leader.uid)]) {
      recordMemory(g.sim.pets[String(leader.uid)].memory, {
        kind: 'wildlife_meet',
        day,
        phase,
        areaId,
        extra: res.wild.speciesId,
        mood: 'happy',
      });
    }

    this.renderer.burstAt(res.wild.x, res.wild.y - 26, res.sameAttr ? 'heart' : 'sparkle', 6, this._currentParticleCap());
    this._playSimSound('care');
    this.eventBus.emit(
      'wildlife:greeted',
      { wildId, speciesId: res.wild.speciesId, areaId, text: res.text },
      { source: 'player', agents: partyPets.map((p) => p.uid), simTime: this.clock.elapsedSec }
    );
    this.markDirty();
    return res;
  }

  /* ==========================================================================
     FORMAL GAME EVENT BRIDGE (Section 58)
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
          g.sim.pets[String(pet.uid)] = createPetSimRecord(pet, {
            rng: this.rng,
            day,
            phase,
            isMigration: false,
            origin: 'awaken',
          });
          this.markDirty();
        }
        break;
      }

      case 'evolve': {
        if (payload.pet) {
          recordEvolutionInSim(g, payload.pet);
          this.markDirty();
        }
        break;
      }

      case 'fuse': {
        if (payload.pet) {
          recordFusionBirthInSim(g, payload.pet, payload.donorA, payload.donorB, this.rng);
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

      case 'restLab': {
        for (const rec of Object.values(g.sim.pets)) {
          satisfyNeeds(rec.needs, { rest: 35, comfort: 20 });
        }
        updateRegionEcologyOnTick(g.sim.ecology, g, this.rng);
        this.markDirty();
        break;
      }

      case 'depart': {
        const areaId = payload.areaId;
        const partyPets = g.party.map((uid) => g.pets.find((p) => p.uid === uid)).filter(Boolean);
        for (const p of partyPets) {
          const rec = g.sim.pets[String(p.uid)];
          if (!rec) continue;
          const prevVisits = rec.experience.areas[String(areaId)] || 0;
          addExperience(rec.experience, 'areas', String(areaId), 1);
          recordMemory(rec.memory, {
            kind: prevVisits === 0 ? 'first_area' : 'area_visit',
            day,
            phase: g.trip?.phase ?? phase,
            areaId,
            mood: 'excited',
          });
        }
        this.markDirty();
        break;
      }

      case 'explore': {
        const areaId = payload.areaId;
        const result = payload.result;
        const partyPets = g.party.map((uid) => g.pets.find((p) => p.uid === uid)).filter(Boolean);
        if (result?.toy) {
          for (const p of partyPets) {
            const rec = g.sim.pets[String(p.uid)];
            if (rec) recordMemory(rec.memory, { kind: 'toy_found', day, phase, areaId, extra: result.toy.id, mood: 'excited' });
          }
          this.markDirty();
        } else if (result?.rewards && Object.keys(result.rewards).length) {
          const firstMat = Object.keys(result.rewards)[0];
          const leader = partyPets[0];
          const rec = leader ? g.sim.pets[String(leader.uid)] : null;
          if (rec) recordMemory(rec.memory, { kind: 'material_found', day, phase, areaId, extra: firstMat, mood: 'curious' });
          this.markDirty();
        }
        break;
      }

      case 'returnLab': {
        const res = payload.result;
        const areaId = res?.a?.id;
        const partyPets = g.party.map((uid) => g.pets.find((p) => p.uid === uid)).filter(Boolean);

        // Shared expedition bonds among companions!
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

        // Formal Region Restoration confirmed ONLY on normal return (Section 48)
        if (res?.newGoal && Number.isInteger(areaId)) {
          applyRegionRestoration(g.sim.ecology, areaId, g);
          for (const p of partyPets) {
            const rec = g.sim.pets[String(p.uid)];
            if (rec) {
              recordMemory(rec.memory, { kind: 'area_restored', day, phase, areaId, importance: 5, mood: 'excited' });
            }
          }
        }

        updateRegionEcologyOnTick(g.sim.ecology, g, this.rng);
        this.markDirty();
        break;
      }

      case 'contest': {
        const pet = payload.pet;
        const res = payload.result;
        if (pet && g.sim.pets[String(pet.uid)]) {
          const rec = g.sim.pets[String(pet.uid)];
          recordMemory(rec.memory, {
            kind: res?.won ? 'contest_win' : 'contest',
            day,
            phase,
            importance: res?.won ? 5 : 2,
            mood: res?.won ? 'excited' : 'happy',
            extra: String(payload.index ?? 0),
          });
        }
        updateRegionEcologyOnTick(g.sim.ecology, g, this.rng);
        this.markDirty();
        break;
      }

      default:
        break;
    }

    this.eventBus.emit(`game:${type}`, payload, { source: 'game-bridge', simTime });
  }

  /* ==========================================================================
     UI QUERY HELPERS
     ========================================================================== */

  getPetProfile(uid) {
    return getPetLifeProfile(this.gameState, uid, this.socialGraph);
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

  getWildlifeList() {
    return this.wildlife.agents;
  }

  getActivePhenomena(scope = null) {
    return this.phenomena.getActive(scope);
  }

  /* ==========================================================================
     DEBUG & DETERMINISTIC TEST CONTROLS (Section 68 & 69)
     Hidden during normal play; toggled via Settings or Ctrl+Shift+D.
     ========================================================================== */

  stepSimulation(steps = 1, dtSec = 0.1) {
    for (let i = 0; i < steps; i++) {
      this._tick(dtSec, (this.clock.elapsedSec += dtSec));
    }
  }

  triggerDebugPhenomenon(defId = 'lab_starlight') {
    const scope = this.activeScreen === 'expedition' ? 'region' : 'lab';
    const areaId = scope === 'region' ? (this.gameState?.trip?.index ?? 0) : null;
    const id = scope === 'region' ? (['pollen_glimmer', 'cloud_rainbow', 'crystal_resonance', 'singing_bubbles', 'moonlight_bloom', 'dream_carousel'][areaId] || 'starfall') : defId;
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
