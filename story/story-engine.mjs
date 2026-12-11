import {
  ensureStoryState,
  isStoryCompleted,
  isStoryReplayUnlocked,
  markStoryCompleted,
  setStoryFlag,
  recordStoryChoice,
  consumeSimEventsForStory,
  recordEventHistory,
  normalizeQueueEntry,
  sanitizeTriggerPayloadForQueue,
  canonicalPairKey,
  recordPetStoryProgress,
  recordPairStoryCompleted,
  recordCooldown,
  recordEmergentSeen,
  appendAlbumEntry
} from './story-save.mjs';
import {syncPostGameUnlock, evaluateAndGrantAchievements} from './v33-research-engine.mjs';
import {V33_POSTGAME_FINAL_EVENT_ID} from './v33-research-data.mjs';
import {evaluateCondition} from './story-conditions.mjs';
import {
  resolveStoryCast,
  buildHistoricalReplayCast,
  buildCompactAlbumCast,
  interpolateText,
  buildEndingMemoryMontage
} from './story-cast.mjs';
import {CHAPTER_MAP, CELESTIA_ARCHIVES} from './story-chapters.mjs';

/* ==========================================================================
   GENERIC DATA-DRIVEN SCENARIO ENGINE (Ver.3.1 — Stage 20)
   State machine: 'idle' | 'playing' | 'awaiting_choice' | 'paused' | 'completed' | 'replay'
   - Reusable for Ver.3.1 Main Story, Ver.3.2 Species/Individual/Friendship/
     Daily/Ecology/Emergent stories, and Ver.3.3 Post-Game stories.
   - Zero `eval`, pure data-driven step interpreter.
   - Replay mode is strictly read-only (never mutates `g`, `g.sim`, or `g.story`).
   - Safe mid-dialogue persistence & resume via stable `stepId`.
   ========================================================================== */

export const MAX_BACKLOG_ENTRIES = 120;
export const MAX_AUTO_STEP_HOPS = 64;

const PRESENTABLE_TYPES = new Set(['say', 'narrate', 'letter', 'journal', 'observe', 'choice', 'memoryMontage']);

export class StoryEngine {
  constructor(options = {}) {
    this.events = new Map();
    this.eventList = [];
    this.onStateChange = options.onStateChange ?? (() => {});
    this.onPersist = options.onPersist ?? (() => {});
    this.onBgm = options.onBgm ?? (() => {});
    this.onSe = options.onSe ?? (() => {});
    this.onComplete = options.onComplete ?? (() => {});

    this.g = null;
    this.simStory = null;
    this.simEnabled = true;

    this.status = 'idle'; // 'idle' | 'playing' | 'awaiting_choice' | 'paused' | 'completed' | 'replay'
    this.mode = 'live';   // 'live' | 'replay'
    this.activeEvent = null;
    this.stepIndex = 0;
    this.currentStep = null;
    this.queue = [];
    this.backlog = [];
    this.cast = null;
    this.stageVisual = {
      bg: 'scene-lab',
      bgLabel: '',
      portraitLeft: null,
      portraitRight: null,
      petLeft: null,
      petRight: null,
      prop: null,
      fx: null,
      bgm: null,
      mood: 'normal'
    };
    this.montageData = null;
    this.fastForward = false;
    this.autoMode = false;
    this.revealed = false;
    this._autoTimer = null;
    this._waitTimer = null;
    this._tempReplayFlags = {};
    this._tempReplayChoices = {};
    this._contextAreaId = null;
    this._currentScreen = null;
    this._locked = false;
  }

  registerEvents(eventsArray) {
    for (const ev of eventsArray) {
      if (!ev || !ev.id) continue;
      if (this.events.has(ev.id)) {
        throw new Error(`Duplicate story event ID: ${ev.id}`);
      }
      this.events.set(ev.id, ev);
      this.eventList.push(ev);
    }
  }

  getEvent(id) {
    return this.events.get(id) ?? null;
  }

  getAllEvents() {
    return [...this.eventList];
  }

  getEventsByChapter(chapterId) {
    return this.eventList.filter(ev => ev.chapterId === chapterId);
  }

  bindContext({g, simStory = null, simEnabled = true, screen = undefined}) {
    const prevG = this.g;
    this.g = g;
    this.simStory = simStory;
    this.simEnabled = Boolean(simEnabled);
    if (typeof screen === 'string' && screen) this._currentScreen = screen;
    if (this.g) {
      const st = ensureStoryState(this.g);
      // YTL-018: Hydrate persisted pendingQueue when binding a freshly loaded save while idle
      if (!this.isActive() && (prevG !== this.g || this.queue.length === 0) && Array.isArray(st.pendingQueue) && st.pendingQueue.length > 0) {
        this.queue = st.pendingQueue
          .map(normalizeQueueEntry)
          .filter(entry => entry && this.events.has(entry.eventId) && !isStoryCompleted(this.g, entry.eventId));
      }
    }
  }

  setCurrentScreen(screen) {
    if (typeof screen === 'string' && screen) {
      this._currentScreen = screen;
    }
  }

  isActive() {
    return this.status === 'playing' || this.status === 'awaiting_choice' || this.status === 'paused' || this.status === 'replay';
  }

  isReplay() {
    return this.mode === 'replay';
  }

  clearTimers() {
    if (this._autoTimer) {
      clearTimeout(this._autoTimer);
      this._autoTimer = null;
    }
    if (this._waitTimer) {
      clearTimeout(this._waitTimer);
      this._waitTimer = null;
    }
  }

  resetTransient() {
    this.clearTimers();
    this.status = 'idle';
    this.mode = 'live';
    this.activeEvent = null;
    this.stepIndex = 0;
    this.currentStep = null;
    this.queue = [];
    this.backlog = [];
    this.cast = null;
    this.montageData = null;
    this.fastForward = false;
    this.autoMode = false;
    this.revealed = false;
    this._tempReplayFlags = {};
    this._tempReplayChoices = {};
    this._contextAreaId = null;
    this._locked = false;
  }

  /* ------------------------------------------------------------------------
     SCHEDULER & TRIGGER EVALUATION
     ------------------------------------------------------------------------ */

  _isEventQueued(eventId) {
    return this.queue.some(item => (typeof item === 'string' ? item : item?.eventId) === eventId);
  }

  _inferLiveScreen(fallbackScreen = null) {
    if (this._currentScreen) return this._currentScreen;
    if (fallbackScreen) return fallbackScreen;
    if (!this.g) return 'lab';
    if (this.g.stage === 'lab') return this.g.trip ? 'map' : 'lab';
    return this.g.stage || 'lab';
  }

  _classifyQueuedEntry(ev, entry) {
    if (!ev || !this.g) return 'drop';
    if (ev.developerSampleOnly) return 'drop';
    if (ev.repeatable !== true && isStoryCompleted(this.g, ev.id)) return 'drop';

    const storyState = ensureStoryState(this.g);
    const trigger = entry.isChain
      ? 'chain'
      : (entry.trigger || (Array.isArray(ev.triggers) && ev.triggers[0]) || 'screen');

    // Legacy suppression guards (unchanged from findMatchingEvents)
    if (storyState.flags.legacyMigratedLab && ev.chapterId === 'ch0' && trigger !== 'manual') {
      return 'drop';
    }
    if (
      Array.isArray(storyState.flags.legacyClearedAreas)
      && Number.isInteger(ev.areaId)
      && storyState.flags.legacyClearedAreas.includes(ev.areaId)
      && trigger !== 'manual'
    ) {
      return 'drop';
    }

    // Re-check prerequisites
    if (Array.isArray(ev.requires) && ev.requires.some(reqId => !isStoryCompleted(this.g, reqId))) {
      return 'drop';
    }

    // Re-check trigger compatibility
    if (Array.isArray(ev.triggers) && ev.triggers.length && !ev.triggers.includes(trigger)) {
      return 'drop';
    }

    // Re-check screen gating against current live screen
    const liveScreen = this._inferLiveScreen(entry.screen);
    let screenMatches = true;
    if (Array.isArray(ev.allowedScreens) && ev.allowedScreens.length) {
      if (entry.isChain) {
        screenMatches = ev.allowedScreens.includes('story') || ev.allowedScreens.includes(liveScreen);
      } else {
        screenMatches = ev.allowedScreens.includes(liveScreen);
      }
    }

    // Re-evaluate declarative conditions against current live game/story/sim state
    const evalScreen = entry.isChain ? 'story' : (screenMatches ? liveScreen : (entry.screen || liveScreen));
    const ctx = {
      g: this.g,
      simStory: this.simStory,
      screen: evalScreen,
      trigger,
      triggerPayload: entry.triggerPayload ?? null,
      storyState,
      simEnabled: this.simEnabled
    };
    if (!evaluateCondition(ev.conditions, ctx)) {
      return 'drop';
    }

    if (!screenMatches) {
      // Confirmed returnLab milestone (region restored / ending cleared): never start on wrong screen,
      // but keep deferred until player returns to allowed screen instead of silently losing it.
      const isConfirmedMilestone = Boolean(
        ev.required
        && trigger === 'returnLab'
        && (entry.triggerPayload?.result?.newGoal || entry.triggerPayload?.result?.ending)
      );
      return isConfirmedMilestone ? 'defer' : 'drop';
    }

    return 'start';
  }

  _canStartQueuedEntry(ev, entry) {
    return this._classifyQueuedEntry(ev, entry) === 'start';
  }

  findMatchingEvents({screen = 'lab', trigger = 'screen', triggerPayload = null} = {}) {
    if (!this.g) return [];
    const storyState = ensureStoryState(this.g);
    const ctx = {
      g: this.g,
      simStory: this.simStory,
      screen,
      trigger,
      triggerPayload,
      storyState,
      simEnabled: this.simEnabled
    };

    const matches = [];
    for (const ev of this.eventList) {
      if (ev.developerSampleOnly) continue;
      if (ev.repeatable !== true && isStoryCompleted(this.g, ev.id)) continue;
      // Avoid queuing already-active or already-queued event
      if (this.activeEvent?.id === ev.id || this._isEventQueued(ev.id)) continue;

      // Safe screen gating
      if (Array.isArray(ev.allowedScreens) && ev.allowedScreens.length && !ev.allowedScreens.includes(screen)) {
        continue;
      }
      // Trigger matching
      if (Array.isArray(ev.triggers) && ev.triggers.length && !ev.triggers.includes(trigger)) {
        continue;
      }
      // Suppress auto-playing legacy cleared chapters on migrated saves (they stay in Journal/Replay!)
      if (storyState.flags.legacyMigratedLab && ev.chapterId === 'ch0' && trigger !== 'manual') {
        continue;
      }
      if (Array.isArray(storyState.flags.legacyClearedAreas) && Number.isInteger(ev.areaId) && storyState.flags.legacyClearedAreas.includes(ev.areaId) && trigger !== 'manual') {
        continue;
      }
      // Prerequisite events
      if (Array.isArray(ev.requires) && ev.requires.some(reqId => !isStoryCompleted(this.g, reqId))) {
        continue;
      }
      // Evaluate declarative condition
      if (!evaluateCondition(ev.conditions, ctx)) continue;

      matches.push(ev);
    }

    matches.sort((a, b) => {
      const pa = a.priority ?? 50;
      const pb = b.priority ?? 50;
      if (pb !== pa) return pb - pa;
      const ca = CHAPTER_MAP[a.chapterId]?.index ?? 99;
      const cb = CHAPTER_MAP[b.chapterId]?.index ?? 99;
      if (ca !== cb) return ca - cb;
      return (a.order ?? 0) - (b.order ?? 0);
    });

    return matches;
  }

  _startNextValidQueuedEvent({livePayloads = null} = {}) {
    if (!this.g || this._locked || this.isActive() || this.queue.length === 0) return null;
    const tried = new Set();
    const deferred = [];
    let startedId = null;

    while (this.queue.length > 0) {
      const rawEntry = this.queue.shift();
      const entry = normalizeQueueEntry(rawEntry);
      if (!entry || tried.has(entry.eventId)) continue;
      tried.add(entry.eventId);

      const cand = this.events.get(entry.eventId);
      if (!cand) continue;

      const decision = this._classifyQueuedEntry(cand, entry);
      if (decision === 'defer') {
        deferred.push(entry);
        continue;
      }
      if (decision !== 'start') continue;

      const payload = (livePayloads && livePayloads.has(cand.id))
        ? livePayloads.get(cand.id)
        : entry.triggerPayload;

      this.status = 'idle';
      const started = this.startEvent(cand.id, {
        mode: 'live',
        triggerPayload: payload
      });
      if (started) {
        startedId = cand.id;
        break;
      }
    }

    if (deferred.length > 0) {
      for (const item of deferred) {
        if (!this._isEventQueued(item.eventId) && this.activeEvent?.id !== item.eventId) {
          this.queue.push(item);
        }
      }
      if (this.isActive() && this.mode === 'live') {
        this._syncActiveSessionToSave();
      }
    }

    return startedId;
  }

  _syncPendingQueueToSave({persist = false} = {}) {
    if (!this.g || this.mode !== 'live') return;
    const st = ensureStoryState(this.g);
    st.pendingQueue = this.queue.map(normalizeQueueEntry).filter(Boolean);
    if (persist) this.onPersist();
  }

  flushQueue({screen = undefined} = {}) {
    if (!this.g || this._locked) return null;
    if (typeof screen === 'string' && screen) this._currentScreen = screen;
    if (this.isActive() || this.queue.length === 0) return null;
    const startedId = this._startNextValidQueuedEvent();
    this._syncPendingQueueToSave({persist: true});
    return startedId ? true : null;
  }

  evaluateTriggers({screen = 'lab', trigger = 'screen', triggerPayload = null, autoStart = true} = {}) {
    if (!this.g || this._locked) return null;
    if (typeof screen === 'string' && screen) this._currentScreen = screen;
    if (this.mode === 'replay' && this.isActive()) return null;

    const matches = this.findMatchingEvents({screen, trigger, triggerPayload});
    const livePayloads = new Map();
    let enqueuedAny = false;

    if (matches.length > 0) {
      const safePayload = sanitizeTriggerPayloadForQueue(triggerPayload);
      for (const ev of matches) {
        if (!this._isEventQueued(ev.id) && this.activeEvent?.id !== ev.id) {
          this.queue.push({
            eventId: ev.id,
            screen,
            trigger,
            triggerPayload: safePayload,
            isChain: false
          });
          if (triggerPayload) livePayloads.set(ev.id, triggerPayload);
          enqueuedAny = true;
        }
      }
    }

    if (enqueuedAny) {
      if (this.isActive() && this.mode === 'live') {
        this._syncActiveSessionToSave();
      } else {
        this._syncPendingQueueToSave({persist: true});
      }
    }

    // YTL-013 / YTL-016 / YTL-018: Always drain through shared pre-start validation whenever autoStart is enabled
    // and engine is idle — even if `matches` is empty (releases previously deferred valid events and
    // discards expired queued entries without stranding mandatory events).
    if (autoStart && !this.isActive() && this.queue.length > 0) {
      const startedId = this._startNextValidQueuedEvent({livePayloads});
      this._syncPendingQueueToSave({persist: true});
      return startedId ? true : null;
    }
    return matches[0] ?? null;
  }

  /* ------------------------------------------------------------------------
     START / RESUME / REPLAY
     ------------------------------------------------------------------------ */

  startEvent(eventId, {mode = 'live', triggerPayload = null, resumeStepId = null, resumeStepIndex = null, savedCast = null} = {}) {
    const ev = this.events.get(eventId);
    if (!ev || !this.g) return false;
    if (this.isActive() && this.activeEvent?.id === eventId && this.mode === mode) return false;

    this.clearTimers();
    this.mode = mode === 'replay' ? 'replay' : 'live';
    this.activeEvent = ev;
    this.backlog = [];
    this.fastForward = false;
    this.autoMode = false;
    this.revealed = false;
    this._tempReplayFlags = {};
    this._tempReplayChoices = {};
    this._contextAreaId = Number.isInteger(ev.areaId) ? ev.areaId : (this.g.trip?.index ?? null);

    // Resolve cast:
    // - Replay mode uses historical event/area snapshot or common historical fallback (NEVER live g.party — YTL-014)
    // - Live mode uses explicit repair/research actor when applicable (YTL-010)
    if (this.mode === 'replay') {
      this.cast = savedCast || buildHistoricalReplayCast(this.g, ev, {
        simStory: this.simStory,
        simEnabled: this.simEnabled
      });
    } else {
      const requireExplicitActor = Boolean(
        ev.requireExplicitActor || ev.conditions?.justRepairedProvisional
      );
      this.cast = savedCast || resolveStoryCast(this.g, {
        simStory: this.simStory,
        simEnabled: this.simEnabled,
        areaId: this._contextAreaId,
        preferredSkills: ev.preferredSkills ?? [],
        triggerPayload,
        requireExplicitActor
      });
    }

    // Reset visual stage defaults
    const defaultBg = ev.defaultBg || (Number.isInteger(ev.areaId) ? `area-${ev.areaId}` : 'scene-lab');
    this.stageVisual = {
      bg: defaultBg,
      bgLabel: ev.locationLabel || (CHAPTER_MAP[ev.chapterId]?.stageName ?? ''),
      portraitLeft: null,
      portraitRight: null,
      petLeft: null,
      petRight: null,
      prop: null,
      fx: null,
      bgm: ev.bgm ?? null,
      mood: 'normal'
    };
    this.montageData = null;

    if (ev.bgm) this.onBgm(ev.bgm);

    // Determine start step index (safe resume via stable stepId)
    let startIdx = 0;
    if (resumeStepId) {
      const found = ev.steps.findIndex(s => s.id === resumeStepId);
      if (found >= 0) startIdx = found;
    } else if (Number.isInteger(resumeStepIndex) && resumeStepIndex >= 0 && resumeStepIndex < ev.steps.length) {
      startIdx = resumeStepIndex;
    }

    // Reconstruct visual directives before startIdx when resuming mid-dialogue
    if (startIdx > 0) {
      for (let i = 0; i < startIdx; i++) {
        this._applyVisualDirectiveOnly(ev.steps[i]);
      }
    }

    this.stepIndex = startIdx;
    this.status = this.mode === 'replay' ? 'replay' : 'playing';

    this._advanceToPresentableStep();
    this._syncActiveSessionToSave();
    this.onStateChange(this.getViewState());
    return true;
  }

  startReplay(eventId) {
    if (!this.g) return false;
    if (!isStoryReplayUnlocked(this.g, eventId)) return false;
    if (this.isActive()) return false;
    return this.startEvent(eventId, {mode: 'replay'});
  }

  startAlbumReplay(albumEntry) {
    if (!this.g || !albumEntry || !albumEntry.eventId) return false;
    if (!this.events.has(albumEntry.eventId)) return false;
    if (this.isActive()) return false;
    let frozenCast = null;
    if (albumEntry.replayCast && typeof albumEntry.replayCast === 'object') {
      try {
        frozenCast = JSON.parse(JSON.stringify(albumEntry.replayCast));
      } catch {}
    }
    return this.startEvent(albumEntry.eventId, {
      mode: 'replay',
      savedCast: frozenCast
    });
  }

  resumeSavedSession() {
    if (!this.g) return false;
    const st = ensureStoryState(this.g);
    const sess = st.activeSession;

    if (sess?.screen && !this._currentScreen) {
      this._currentScreen = sess.screen;
    }

    // Merge session queue + independent top-level pendingQueue (YTL-018), deduplicating by eventId
    const seenIds = new Set();
    const restoredQueue = [];
    const sources = [
      ...(Array.isArray(sess?.queue) ? sess.queue : []),
      ...(Array.isArray(st.pendingQueue) ? st.pendingQueue : [])
    ];
    for (const raw of sources) {
      const entry = normalizeQueueEntry(raw);
      if (!entry || seenIds.has(entry.eventId)) continue;
      const cand = this.events.get(entry.eventId);
      if (!cand) continue;
      if (cand.repeatable !== true && isStoryCompleted(this.g, entry.eventId)) continue;
      seenIds.add(entry.eventId);
      restoredQueue.push(entry);
    }

    // No active dialogue session: still restore & validate independent pendingQueue (YTL-018)
    if (!sess || !sess.eventId) {
      this.queue = restoredQueue;
      if (this.queue.length === 0) return false;
      const startedId = this._startNextValidQueuedEvent();
      this._syncPendingQueueToSave({persist: true});
      return Boolean(startedId);
    }

    const ev = this.events.get(sess.eventId);
    if (!ev || (ev.repeatable !== true && isStoryCompleted(this.g, ev.id))) {
      st.activeSession = null;
      this.queue = restoredQueue;
      if (this.queue.length > 0) {
        const startedId = this._startNextValidQueuedEvent();
        this._syncPendingQueueToSave({persist: true});
        if (startedId) return true;
      }
      this._syncPendingQueueToSave({persist: true});
      return false;
    }

    this.queue = restoredQueue;
    return this.startEvent(ev.id, {
      mode: 'live',
      resumeStepId: sess.stepId,
      resumeStepIndex: sess.stepIndex,
      savedCast: sess.castSnapshot
    });
  }

  /* ------------------------------------------------------------------------
     STEP INTERPRETER (NO EVAL, PURE DATA)
     ------------------------------------------------------------------------ */

  _evalStepCondition(cond) {
    if (!cond) return true;
    // In replay mode, consult replay temp flags/choices merged over saved flags/choices (without mutating g.story!)
    // and never query live sim relationships/ecology so historical replays stay immune to later state changes (YTL-014).
    if (this.mode === 'replay') {
      if (cond.simRelationship) {
        const minAff = typeof cond.simRelationship === 'object' ? (cond.simRelationship.minAffinity ?? 0) : 0;
        return Boolean(this.cast?.friendPair && (this.cast.friendPair.affinity ?? 0) >= minAff);
      }
      if (cond.not && cond.not.simRelationship) {
        const minAff = typeof cond.not.simRelationship === 'object' ? (cond.not.simRelationship.minAffinity ?? 0) : 0;
        return !Boolean(this.cast?.friendPair && (this.cast.friendPair.affinity ?? 0) >= minAff);
      }
    }

    const baseStory = ensureStoryState(this.g);
    const effectiveStory = this.mode === 'replay'
      ? {
        ...baseStory,
        flags: {...baseStory.flags, ...this._tempReplayFlags},
        choices: {...baseStory.choices, ...this._tempReplayChoices}
      }
      : baseStory;

    const fakeG = this.mode === 'replay' ? {...this.g, story: effectiveStory} : this.g;
    return evaluateCondition(cond, {
      g: fakeG,
      simStory: this.mode === 'replay' ? null : this.simStory,
      screen: 'story',
      trigger: 'step',
      triggerPayload: null,
      storyState: effectiveStory,
      simEnabled: this.simEnabled
    });
  }

  _resolveActorAsset(ref) {
    if (!ref) return null;
    if (ref === '$starter') {
      if (this.cast?.starter?.isCommonFallback) return null;
      return this.cast?.starter?.assetId ?? null;
    }
    if (ref === '$starterToy') return this.cast?.starterToy?.assetId ?? 'toy-rabbit';
    if (ref === '$leader') {
      if (this.cast?.leader?.isCommonFallback) return null;
      return this.cast?.leader?.assetId ?? null;
    }
    if (ref === '$helper') {
      if (this.cast?.helper?.isCommonFallback) return null;
      return this.cast?.helper?.assetId ?? null;
    }
    if (ref === '$companion') {
      if (this.cast?.companion?.isCommonFallback) return null;
      return this.cast?.companion?.assetId ?? null;
    }
    if (ref === '$wild') return this.cast?.wild?.assetId ?? null;
    if (ref === '$friendA') return this.cast?.friendPair?.petA?.assetId ?? null;
    if (ref === '$friendB') return this.cast?.friendPair?.petB?.assetId ?? null;
    if (ref === '$focus') {
      if (this.cast?.focus?.isCommonFallback) return null;
      return this.cast?.focus?.assetId ?? null;
    }
    if (ref === '$pairA') return this.cast?.pair?.petA?.assetId ?? this.cast?.friendPair?.petA?.assetId ?? null;
    if (ref === '$pairB') return this.cast?.pair?.petB?.assetId ?? this.cast?.friendPair?.petB?.assetId ?? null;
    return ref;
  }

  _applyVisualDirectiveOnly(step) {
    if (!step) return;
    if (step.type === 'bg') {
      this.stageVisual.bg = step.asset || this.stageVisual.bg;
      if (step.label !== undefined) this.stageVisual.bgLabel = step.label;
      if (step.mood !== undefined) this.stageVisual.mood = step.mood;
    } else if (step.type === 'portrait') {
      const slot = step.slot === 'right' ? 'portraitRight' : 'portraitLeft';
      this.stageVisual[slot] = step.asset ? {asset: this._resolveActorAsset(step.asset), name: step.name || '', echo: Boolean(step.echo)} : null;
      if (step.prop !== undefined) this.stageVisual.prop = step.prop ? this._resolveActorAsset(step.prop) : null;
    } else if (step.type === 'pet') {
      const slot = step.slot === 'left' ? 'petLeft' : 'petRight';
      const resolved = step.asset ? this._resolveActorAsset(step.asset) : null;
      this.stageVisual[slot] = resolved ? {asset: resolved, label: interpolateText(step.label || '', this.cast)} : null;
    } else if (step.type === 'fx') {
      this.stageVisual.fx = step.effect || null;
    } else if (step.type === 'prop') {
      this.stageVisual.prop = step.asset ? this._resolveActorAsset(step.asset) : null;
    }
  }

  _findLabelIndex(label) {
    if (!this.activeEvent || !label) return -1;
    return this.activeEvent.steps.findIndex(s => s.id === label || s.label === label);
  }

  _advanceToPresentableStep() {
    if (!this.activeEvent) return;
    const steps = this.activeEvent.steps;
    let hops = 0;

    while (this.stepIndex < steps.length && hops < MAX_AUTO_STEP_HOPS) {
      hops++;
      const step = steps[this.stepIndex];
      if (!step) {
        this.stepIndex++;
        continue;
      }

      // Optional per-step condition guard
      if (step.when && !this._evalStepCondition(step.when)) {
        this.stepIndex++;
        continue;
      }

      if (step.type === 'end') {
        this._finishCurrentEvent();
        return;
      }

      if (step.type === 'goto') {
        const target = this._findLabelIndex(step.target);
        if (target >= 0) {
          this.stepIndex = target;
        } else {
          this.stepIndex++;
        }
        continue;
      }

      if (step.type === 'branch') {
        let jumped = false;
        for (const br of (step.cases ?? [])) {
          if (this._evalStepCondition(br.when)) {
            const target = this._findLabelIndex(br.goto);
            if (target >= 0) {
              this.stepIndex = target;
              jumped = true;
              break;
            }
          }
        }
        if (!jumped) {
          if (step.elseGoto) {
            const target = this._findLabelIndex(step.elseGoto);
            this.stepIndex = target >= 0 ? target : this.stepIndex + 1;
          } else {
            this.stepIndex++;
          }
        }
        continue;
      }

      if (step.type === 'setFlag') {
        if (this.mode === 'replay') {
          this._tempReplayFlags[step.key] = step.value;
        } else {
          setStoryFlag(this.g, step.key, step.value);
        }
        this.stepIndex++;
        continue;
      }

      if (step.type === 'bg' || step.type === 'portrait' || step.type === 'pet' || step.type === 'fx' || step.type === 'prop') {
        this._applyVisualDirectiveOnly(step);
        this.stepIndex++;
        continue;
      }

      if (step.type === 'bgm') {
        this.stageVisual.bgm = step.track || null;
        if (step.track) this.onBgm(step.track);
        this.stepIndex++;
        continue;
      }

      if (step.type === 'se') {
        if (step.cue) this.onSe(step.cue);
        this.stepIndex++;
        continue;
      }

      if (step.type === 'wait') {
        // Non-blocking in headless/fast-forward mode; advances immediately on step
        this.stepIndex++;
        continue;
      }

      if (PRESENTABLE_TYPES.has(step.type)) {
        // Inline visual overrides allowed directly on dialogue steps for concise authoring
        if (step.bg) this.stageVisual.bg = step.bg;
        if (step.bgLabel !== undefined) this.stageVisual.bgLabel = step.bgLabel;
        if (step.portrait !== undefined) {
          this.stageVisual.portraitLeft = step.portrait ? {asset: this._resolveActorAsset(step.portrait), name: step.speaker || '', echo: Boolean(step.echo)} : null;
        }
        if (step.portraitRight !== undefined) {
          this.stageVisual.portraitRight = step.portraitRight ? {asset: this._resolveActorAsset(step.portraitRight), name: step.portraitRightName || '', echo: Boolean(step.echoRight)} : null;
        }
        if (step.pet !== undefined) {
          const resolvedPet = step.pet ? this._resolveActorAsset(step.pet) : null;
          this.stageVisual.petRight = resolvedPet ? {asset: resolvedPet, label: interpolateText(step.petLabel || '', this.cast)} : null;
        }
        if (step.prop !== undefined) {
          this.stageVisual.prop = step.prop ? this._resolveActorAsset(step.prop) : null;
        }
        if (step.fx !== undefined) this.stageVisual.fx = step.fx;
        if (step.se) this.onSe(step.se);
        if (step.bgm) {
          this.stageVisual.bgm = step.bgm;
          this.onBgm(step.bgm);
        }

        if (step.type === 'memoryMontage') {
          const savedSnap = this.g?.story?.endingSnapshot;
          if (this.mode === 'replay') {
            if (savedSnap?.cards?.length) {
              this.montageData = JSON.parse(JSON.stringify(savedSnap));
            } else {
              // Historical replay on legacy cleared save: NEVER read live g.party (YTL-014)
              this.montageData = buildEndingMemoryMontage(this.g, this.simStory, this.simEnabled, {
                isHistoricalReplay: true
              });
            }
          } else {
            const built = buildEndingMemoryMontage(this.g, this.simStory, this.simEnabled, {
              isHistoricalReplay: false
            });
            this.montageData = built;
            if (!this.g.story.endingSnapshot) {
              this.g.story.endingSnapshot = built;
            }
          }
        }

        this.currentStep = step;
        this.revealed = false;
        this.status = step.type === 'choice'
          ? 'awaiting_choice'
          : (this.mode === 'replay' ? 'replay' : 'playing');

        if (step.type !== 'choice') {
          this._pushBacklog(step);
        }
        if (step.type === 'choice') {
          // Always stop auto/fast-forward at a meaningful choice
          this.autoMode = false;
          this.fastForward = false;
          this.clearTimers();
        }
        return;
      }

      // Unknown step type: skip safely
      this.stepIndex++;
    }

    // Reached end of steps array
    this._finishCurrentEvent();
  }

  _pushBacklog(step) {
    const speaker = step.speaker ? interpolateText(step.speaker, this.cast) : '';
    const title = step.title ? interpolateText(step.title, this.cast) : '';
    const text = step.type === 'memoryMontage'
      ? (this.montageData?.cards?.map(c => `【${c.title}】${c.caption}`).join('\n') || '')
      : interpolateText(step.text || '', this.cast);
    if (!text && !title) return;
    this.backlog.push({
      stepId: step.id || `s_${this.stepIndex}`,
      type: step.type,
      speaker,
      title,
      text
    });
    if (this.backlog.length > MAX_BACKLOG_ENTRIES) {
      this.backlog.shift();
    }
  }

  /* ------------------------------------------------------------------------
     PLAYER ACTIONS: NEXT / CHOOSE / SKIP / FAST-FORWARD / AUTO / CLOSE REPLAY
     ------------------------------------------------------------------------ */

  next() {
    if (!this.isActive() || !this.currentStep) return false;
    if (this.status === 'awaiting_choice') return false;
    this.clearTimers();
    this.stepIndex++;
    this._advanceToPresentableStep();
    this._syncActiveSessionToSave();
    this.onStateChange(this.getViewState());
    return true;
  }

  choose(optionId) {
    if (!this.isActive() || !this.currentStep || this.currentStep.type !== 'choice') return false;
    const step = this.currentStep;
    const opt = (step.options ?? []).find(o => o.id === optionId);
    if (!opt) return false;
    if (opt.when && !this._evalStepCondition(opt.when)) return false;

    const choiceKey = step.choiceKey || step.id || `${this.activeEvent.id}_choice`;
    if (this.mode === 'replay') {
      this._tempReplayChoices[choiceKey] = opt.id;
      if (opt.setFlag) this._tempReplayFlags[opt.setFlag.key] = opt.setFlag.value;
    } else {
      recordStoryChoice(this.g, choiceKey, opt.id);
      if (opt.setFlag) setStoryFlag(this.g, opt.setFlag.key, opt.setFlag.value);
    }

    this.backlog.push({
      stepId: `${choiceKey}:${opt.id}`,
      type: 'choice_picked',
      speaker: '選択',
      title: '',
      text: interpolateText(opt.label, this.cast)
    });

    this.onSe('tap');
    if (opt.goto) {
      const target = this._findLabelIndex(opt.goto);
      this.stepIndex = target >= 0 ? target : this.stepIndex + 1;
    } else {
      this.stepIndex++;
    }
    this._advanceToPresentableStep();
    this._syncActiveSessionToSave();
    this.onStateChange(this.getViewState());
    return true;
  }

  skip({stopAtChoice = true} = {}) {
    if (!this.isActive() || !this.activeEvent) return false;
    this.clearTimers();
    this.autoMode = false;
    this.fastForward = false;

    const steps = this.activeEvent.steps;
    let safety = 0;
    while (this.isActive() && this.activeEvent && safety < 250) {
      safety++;
      if (this.currentStep?.type === 'choice') {
        const key = this.currentStep.choiceKey || this.currentStep.id;
        const alreadyChosen = this.g?.story?.choices?.[key];
        if (stopAtChoice && !alreadyChosen) {
          // Stop safely at an unchosen meaningful choice so player can decide
          this._syncActiveSessionToSave();
          this.onStateChange(this.getViewState());
          return true;
        }
        const validOpts = (this.currentStep.options ?? []).filter(o => !o.when || this._evalStepCondition(o.when));
        const pick = validOpts.find(o => o.id === alreadyChosen) ?? validOpts[0];
        if (pick) {
          this.choose(pick.id);
          continue;
        }
      }
      if (this.stepIndex >= steps.length) {
        this._finishCurrentEvent();
        break;
      }
      this.stepIndex++;
      this._advanceToPresentableStep();
    }
    this._syncActiveSessionToSave();
    this.onStateChange(this.getViewState());
    return true;
  }

  toggleFastForward() {
    if (!this.isActive() || this.status === 'awaiting_choice') return false;
    this.fastForward = !this.fastForward;
    if (this.fastForward) this.autoMode = false;
    this.onStateChange(this.getViewState());
    return this.fastForward;
  }

  toggleAutoMode() {
    if (!this.isActive() || this.status === 'awaiting_choice') return false;
    this.autoMode = !this.autoMode;
    if (this.autoMode) this.fastForward = false;
    this.onStateChange(this.getViewState());
    return this.autoMode;
  }

  exitReplay() {
    if (this.mode !== 'replay') return false;
    const finishedEv = this.activeEvent;
    this.resetTransient();
    this.onStateChange(this.getViewState());
    this.onComplete({event: finishedEv, mode: 'replay', exitedEarly: true});
    return true;
  }

  _finishCurrentEvent() {
    this.clearTimers();
    const finishedEv = this.activeEvent;
    const finishedMode = this.mode;
    const finishedCast = this.cast;

    if (finishedMode === 'live' && finishedEv && this.g) {
      markStoryCompleted(this.g, finishedEv.id);
      if (finishedCast) {
        recordEventHistory(this.g, finishedEv.id, finishedCast);
      }
      if (finishedEv.onCompleteFlags) {
        for (const [k, v] of Object.entries(finishedEv.onCompleteFlags)) {
          setStoryFlag(this.g, k, v);
        }
      }
      if (finishedEv.consumeSimEventFilter && this.simEnabled && this.simStory?.queryPersistentEvents) {
        try {
          const matched = this.simStory.queryPersistentEvents(finishedEv.consumeSimEventFilter);
          if (Array.isArray(matched) && matched.length) {
            consumeSimEventsForStory(this.g, finishedEv.id, matched.map(m => m.eventId));
          }
        } catch {}
      }

      // Ver.3.2 Life-Story & Ver.3.3 Post-Game Progress, Cooldowns & Frozen Memory Album Entry
      if (finishedEv.chapterId?.startsWith('life_') || finishedEv.albumCategory) {
        this._recordLifeStoryCompletion(finishedEv, finishedCast);
      }
      if (finishedEv.id === 'ch7_05_new_dream_era') {
        syncPostGameUnlock(this.g);
      }
      if (finishedEv.chapterId?.startsWith('pg_arc')) {
        if (finishedEv.id === V33_POSTGAME_FINAL_EVENT_ID && this.g.story?.v33) {
          if (!this.g.story.v33.milestones.postGameCulmination) {
            this.g.story.v33.milestones.postGameCulmination = {
              day: this.cast?.day ?? 1,
              label: '「これから生まれる夢」へ到達',
              detail: 'ティティ自身の生命共生研究書を棚に収め、未来の自由観察と新しい夢へ歩み出した。'
            };
          }
        }
        evaluateAndGrantAchievements(this.g, {simStory: this.simStory, simEnabled: this.simEnabled});
      }
      // Enqueue explicit chain next event if condition holds
      if (finishedEv.chainNext && this.events.has(finishedEv.chainNext) && !isStoryCompleted(this.g, finishedEv.chainNext)) {
        const nextEv = this.events.get(finishedEv.chainNext);
        const chainEntry = {
          eventId: nextEv.id,
          screen: 'story',
          trigger: 'chain',
          triggerPayload: {previousEventId: finishedEv.id},
          isChain: true
        };
        if (this._canStartQueuedEntry(nextEv, chainEntry) && !this._isEventQueued(nextEv.id)) {
          this.queue.unshift(chainEntry);
        }
      }
    }

    this.activeEvent = null;
    this.currentStep = null;
    this.stepIndex = 0;
    this.autoMode = false;
    this.fastForward = false;

    // In live mode, pull next queued event ONLY through shared pre-start validation (YTL-013 / YTL-016 / YTL-018)
    this.status = 'idle';
    if (finishedMode === 'live' && this.queue.length > 0 && this.g) {
      const nextEventId = this._startNextValidQueuedEvent();
      if (nextEventId) {
        this._syncPendingQueueToSave({persist: false});
        this.onComplete({event: finishedEv, mode: finishedMode, chainedTo: nextEventId});
        return;
      }
    }

    this.mode = 'live';
    this.montageData = null;
    if (finishedMode === 'live' && this.g) {
      const st = ensureStoryState(this.g);
      st.activeSession = null;
      st.pendingQueue = this.queue.map(normalizeQueueEntry).filter(Boolean);
      this.onPersist();
    }
    this.onStateChange(this.getViewState());
    this.onComplete({event: finishedEv, mode: finishedMode, chainedTo: null});
  }

  _syncActiveSessionToSave() {
    if (!this.g || this.mode !== 'live') return;
    const st = ensureStoryState(this.g);
    const normQueue = this.queue.map(normalizeQueueEntry).filter(Boolean);
    st.pendingQueue = normQueue;
    if (this.isActive() && this.activeEvent) {
      st.activeSession = {
        eventId: this.activeEvent.id,
        stepId: this.currentStep?.id ?? null,
        stepIndex: this.stepIndex,
        queue: normQueue,
        castSnapshot: this.cast,
        contextAreaId: this._contextAreaId,
        screen: this._currentScreen
      };
    } else {
      st.activeSession = null;
    }
    this.onPersist();
  }

  _recordLifeStoryCompletion(ev, cast) {
    if (!this.g || !ev || !cast) return;
    const focusUid = Number.isInteger(cast.focus?.uid) ? cast.focus.uid : null;
    const pairA = cast.pair?.petA ?? cast.friendPair?.petA ?? null;
    const pairB = cast.pair?.petB ?? cast.friendPair?.petB ?? null;
    const uidA = Number.isInteger(pairA?.uid) ? pairA.uid : null;
    const uidB = Number.isInteger(pairB?.uid) ? pairB.uid : null;

    if (ev.scope === 'pet' && focusUid !== null) {
      recordPetStoryProgress(this.g, focusUid, ev.id, {
        trackKey: ev.trackKey ?? null,
        nextStage: Number.isInteger(ev.trackStage) ? ev.trackStage + 1 : null
      });
    }
    if (ev.scope === 'pair' && uidA !== null && uidB !== null) {
      recordPairStoryCompleted(this.g, uidA, uidB, ev.id);
    }
    if (ev.scope === 'daily' || ev.cooldownCategory) {
      recordCooldown(this.g, {
        eventId: ev.id,
        petUid: focusUid,
        category: ev.cooldownCategory ?? ev.albumCategory ?? 'daily'
      });
    }
    if (ev.scope === 'emergent') {
      const emKey = cast.emergent?.dedupeKey || cast.emergent?.sourceEventId || `${ev.id}:${cast.day ?? 0}`;
      recordEmergentSeen(this.g, emKey, ev.id);
    }

    // Build frozen historical participants snapshot (immune to subsequent renames/evolutions/party swaps)
    const participants = [];
    const pushPart = (actor) => {
      if (!actor || actor.isCommonFallback) return;
      if (actor.uid !== null && participants.some(p => p.uid === actor.uid)) return;
      participants.push({
        uid: Number.isInteger(actor.uid) ? actor.uid : null,
        id: actor.id ?? null,
        name: actor.name ?? '',
        speciesName: actor.speciesName ?? '',
        assetId: actor.assetId ?? null,
        skill: actor.skill ?? null
      });
    };

    if (ev.scope === 'pair' && pairA && pairB) {
      pushPart(pairA);
      pushPart(pairB);
    } else if (ev.scope === 'emergent' && Array.isArray(cast.emergent?.participants) && cast.emergent.participants.length) {
      for (const pt of cast.emergent.participants.slice(0, 3)) pushPart(pt);
    } else if (ev.scope === 'ecology') {
      if (cast.focus && !cast.focus.isCommonFallback) pushPart(cast.focus);
      if (cast.helper && !cast.helper.isCommonFallback) pushPart(cast.helper);
      if (cast.companion && !cast.companion.isCommonFallback) pushPart(cast.companion);
    } else if (cast.focus && !cast.focus.isCommonFallback) {
      pushPart(cast.focus);
    } else if (cast.leader && !cast.leader.isCommonFallback) {
      pushPart(cast.leader);
    }

    const chapterToAlbumCat = {
      life_species: 'species',
      life_individual: 'individual',
      life_friendship: 'friendship',
      life_daily: 'daily',
      life_ecology: 'ecology',
      life_emergent: 'emergent'
    };
    const category = ev.albumCategory || chapterToAlbumCat[ev.chapterId] || 'milestone';

    let dedupeKey = ev.id;
    if (ev.scope === 'pet' && focusUid !== null) {
      dedupeKey = `${ev.id}:pet:${focusUid}`;
    } else if (ev.scope === 'pair' && uidA !== null && uidB !== null) {
      dedupeKey = `${ev.id}:pair:${canonicalPairKey(uidA, uidB)}`;
    } else if (ev.scope === 'emergent') {
      dedupeKey = `${ev.id}:em:${cast.emergent?.dedupeKey || cast.emergent?.sourceEventId || cast.day || 0}`;
    } else if (ev.scope === 'daily') {
      dedupeKey = `${ev.id}:d:${cast.day ?? 0}:p:${focusUid ?? 'lab'}`;
    }

    appendAlbumEntry(this.g, {
      dedupeKey,
      category,
      title: interpolateText(ev.albumTitle || ev.title, cast),
      summary: interpolateText(ev.albumSummary || ev.summary || '', cast),
      day: Number.isInteger(cast.day) ? cast.day : null,
      areaId: Number.isInteger(ev.areaId) ? ev.areaId : (Number.isInteger(cast.area?.id) ? cast.area.id : null),
      eventId: ev.id,
      replayCast: buildCompactAlbumCast(cast),
      sourceSimEventId: cast.emergent?.sourceEventId ?? null,
      participants: participants.slice(0, 3),
      bgAsset: ev.defaultBg || (Number.isInteger(ev.areaId) ? `area-${ev.areaId}` : 'scene-lab')
    });
  }

  /* ------------------------------------------------------------------------
     VIEW STATE DTO (SAFE FOR RENDERING)
     ------------------------------------------------------------------------ */

  getViewState() {
    if (!this.isActive() || !this.activeEvent || !this.currentStep) {
      return {
        active: false,
        status: this.status,
        mode: this.mode
      };
    }

    const step = this.currentStep;
    const chapter = CHAPTER_MAP[this.activeEvent.chapterId] ?? null;
    const totalPresentable = this.activeEvent.steps.filter(s => PRESENTABLE_TYPES.has(s.type)).length;
    const currentPresentableIdx = this.activeEvent.steps
      .slice(0, this.stepIndex + 1)
      .filter(s => PRESENTABLE_TYPES.has(s.type)).length;

    const options = step.type === 'choice'
      ? (step.options ?? [])
          .filter(o => !o.when || this._evalStepCondition(o.when))
          .map(o => ({id: o.id, label: interpolateText(o.label, this.cast), hint: o.hint ? interpolateText(o.hint, this.cast) : ''}))
      : [];

    return {
      active: true,
      status: this.status,
      mode: this.mode,
      eventId: this.activeEvent.id,
      eventTitle: this.activeEvent.title,
      chapterId: this.activeEvent.chapterId,
      chapterCode: chapter?.code ?? '',
      chapterTitle: chapter?.title ?? '',
      stepId: step.id ?? `s_${this.stepIndex}`,
      stepType: step.type,
      speaker: step.speaker ? interpolateText(step.speaker, this.cast) : '',
      title: step.title ? interpolateText(step.title, this.cast) : '',
      text: interpolateText(step.text || '', this.cast),
      subtext: step.subtext ? interpolateText(step.subtext, this.cast) : '',
      options,
      pageNumber: Math.max(1, currentPresentableIdx),
      totalPages: Math.max(1, totalPresentable),
      visual: {...this.stageVisual},
      montage: step.type === 'memoryMontage' ? this.montageData : null,
      backlog: [...this.backlog],
      fastForward: this.fastForward,
      autoMode: this.autoMode,
      isReadBefore: Boolean(this.g?.story?.readEvents?.[this.activeEvent.id])
    };
  }

  getUnlockedArchives() {
    if (!this.g) return [];
    const ctx = {
      g: this.g,
      simStory: this.simStory,
      screen: 'journal',
      trigger: 'archive',
      triggerPayload: null,
      storyState: ensureStoryState(this.g),
      simEnabled: this.simEnabled
    };
    return CELESTIA_ARCHIVES.map(arc => ({
      ...arc,
      unlocked: evaluateCondition(arc.unlockCondition, ctx)
    }));
  }
}
