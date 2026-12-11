/* ==========================================================================
   YUMEIRO TOY LAB Ver.3.0 — Deterministic PRNG & Decoupled Simulation Clock
   Strictly separated from Ver.2.1 in-game time (g.tick).
   ========================================================================== */

import { SIM_CADENCE } from './simulation-config.mjs';

/**
 * Deterministic 32-bit PRNG (Mulberry32) with seed inspection & sub-stream forking.
 * Separate from Math.random() so simulation ticks never perturb Ver.2.1 logic.
 */
export class SeededRandom {
  constructor(seed = Date.now() >>> 0) {
    this.initialSeed = (Number(seed) >>> 0) || 0x5a17c3d1;
    this.state = this.initialSeed;
  }

  reseed(seed) {
    this.initialSeed = (Number(seed) >>> 0) || 0x5a17c3d1;
    this.state = this.initialSeed;
  }

  next() {
    let t = (this.state = (this.state + 0x6d2b79f5) >>> 0);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  range(min, max) {
    return min + this.next() * (max - min);
  }

  int(min, maxInclusive) {
    return Math.floor(this.range(min, maxInclusive + 1));
  }

  pick(list) {
    if (!list?.length) return undefined;
    return list[Math.floor(this.next() * list.length)];
  }

  weightedPick(items, weightFn) {
    if (!items?.length) return undefined;
    let total = 0;
    const weights = items.map((item) => {
      const w = Math.max(0, Number(weightFn(item)) || 0);
      total += w;
      return w;
    });
    if (total <= 0) return items[0];
    let r = this.next() * total;
    for (let i = 0; i < items.length; i++) {
      r -= weights[i];
      if (r <= 0) return items[i];
    }
    return items[items.length - 1];
  }

  fork(salt = 1) {
    const h = Math.imul(this.initialSeed ^ (Number(salt) >>> 0), 2654435761) >>> 0;
    return new SeededRandom(h || 1);
  }
}

export function hashString(str) {
  let h = 2166136261 >>> 0;
  const s = String(str ?? '');
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}

/**
 * SimulationClock manages visual & autonomous simulation time independently
 * of g.tick. Pauses cleanly when hidden/suspended and never applies offline drift.
 */
export class SimulationClock {
  constructor() {
    this.elapsedSec = 0;
    this.frameCount = 0;
    this.paused = false;
    this.hiddenPaused = false;
    this.rafId = null;
    this.lastStampMs = 0;
    this.fps = 0;
    this._fpsFrames = 0;
    this._fpsWindowMs = 0;
    this._onTick = null;
    this._boundFrame = this._frame.bind(this);
  }

  get active() {
    return !this.paused && !this.hiddenPaused;
  }

  start(onTick) {
    this._onTick = onTick;
    if (this.rafId !== null || typeof requestAnimationFrame !== 'function') return;
    this.lastStampMs = performance.now();
    this.rafId = requestAnimationFrame(this._boundFrame);
  }

  stop() {
    if (this.rafId !== null && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(this.rafId);
    }
    this.rafId = null;
    this.lastStampMs = 0;
  }

  setPaused(flag) {
    this.paused = !!flag;
    if (!this.paused) {
      this.lastStampMs = typeof performance !== 'undefined' ? performance.now() : 0;
    }
  }

  setHidden(hidden) {
    this.hiddenPaused = !!hidden;
    if (!this.hiddenPaused) {
      // Reset timestamp so hidden duration causes zero simulation catch-up/offline drift
      this.lastStampMs = typeof performance !== 'undefined' ? performance.now() : 0;
    }
  }

  /**
   * Deterministic manual step (used by unit/integration tests and debug stepper).
   */
  step(dtSec = 0.1) {
    const dt = Math.min(SIM_CADENCE.maxDtSec, Math.max(0.001, Number(dtSec) || 0.016));
    this.elapsedSec += dt;
    this.frameCount++;
    if (this._onTick) this._onTick(dt, this.elapsedSec);
  }

  _frame(nowMs) {
    this.rafId = requestAnimationFrame(this._boundFrame);
    if (!this.lastStampMs) this.lastStampMs = nowMs;
    const rawMs = Math.max(0, nowMs - this.lastStampMs);
    this.lastStampMs = nowMs;

    if (!this.active) return;

    this._fpsFrames++;
    this._fpsWindowMs += rawMs;
    if (this._fpsWindowMs >= 500) {
      this.fps = Math.round((this._fpsFrames * 1000) / this._fpsWindowMs);
      this._fpsFrames = 0;
      this._fpsWindowMs = 0;
    }

    const dt = Math.min(SIM_CADENCE.maxDtSec, rawMs / 1000);
    if (dt <= 0) return;
    this.elapsedSec += dt;
    this.frameCount++;
    if (this._onTick) this._onTick(dt, this.elapsedSec);
  }
}
