/* ==========================================================================
   YUMEIRO TOY LAB Ver.3.0 — Event Bus with Loop & Duplicate Protection
   Connects AI, Social, Memory, Environment, Ecology, Phenomena & Game Events.
   ========================================================================== */

import { SIM_LIMITS } from './simulation-config.mjs';

export class SimulationEventBus {
  constructor() {
    this.listeners = new Map();
    this.history = [];
    this.seq = 0;
    this.recentKeys = new Map(); // dedupKey -> simTime
    this.chainCounts = new Map(); // chainId -> count
  }

  on(type, handler) {
    if (!this.listeners.has(type)) this.listeners.set(type, new Set());
    this.listeners.get(type).add(handler);
    return () => this.off(type, handler);
  }

  off(type, handler) {
    this.listeners.get(type)?.delete(handler);
  }

  clear() {
    this.listeners.clear();
    this.history = [];
    this.recentKeys.clear();
    this.chainCounts.clear();
  }

  /**
   * Emit a structured simulation event with chain-depth and dedup protection.
   * @param {string} type
   * @param {object} payload
   * @param {object} meta { source, agents, simTime, chainId, chainDepth, dedupKey, dedupWindowSec }
   */
  emit(type, payload = {}, meta = {}) {
    const simTime = Number.isFinite(meta.simTime) ? meta.simTime : 0;
    const chainDepth = Number.isInteger(meta.chainDepth) ? meta.chainDepth : 0;

    // Guard against runaway recursive event chains (Section 51)
    if (chainDepth > SIM_LIMITS.maxChainDepth) return null;

    const chainId = meta.chainId || `ch_${++this.seq}`;
    const chainCount = (this.chainCounts.get(chainId) ?? 0) + 1;
    if (chainCount > SIM_LIMITS.maxChainDepth + 2) return null;

    // Guard against short-window duplicate floods
    if (meta.dedupKey) {
      const prev = this.recentKeys.get(meta.dedupKey);
      const win = Number(meta.dedupWindowSec) || 2.0;
      if (prev !== undefined && simTime - prev < win) return null;
      this.recentKeys.set(meta.dedupKey, simTime);
      if (this.recentKeys.size > 200) {
        const oldest = this.recentKeys.keys().next().value;
        this.recentKeys.delete(oldest);
      }
    }

    this.chainCounts.set(chainId, chainCount);
    if (this.chainCounts.size > 160) {
      const oldest = this.chainCounts.keys().next().value;
      this.chainCounts.delete(oldest);
    }

    const event = {
      id: `ev_${++this.seq}`,
      type,
      source: meta.source || 'sim',
      agents: Array.isArray(meta.agents) ? meta.agents.slice() : [],
      simTime: Math.round(simTime * 100) / 100,
      chainId,
      chainDepth,
      payload,
    };

    this.history.push(event);
    if (this.history.length > SIM_LIMITS.maxEventHistory) {
      this.history.shift();
    }

    const direct = this.listeners.get(type);
    if (direct) {
      for (const fn of direct) {
        try { fn(event); } catch (err) { console.error('[SimEventBus]', type, err); }
      }
    }
    const wildcard = this.listeners.get('*');
    if (wildcard) {
      for (const fn of wildcard) {
        try { fn(event); } catch (err) { console.error('[SimEventBus]', '*', err); }
      }
    }
    return event;
  }

  getHistory(limit = 30) {
    return this.history.slice(-limit);
  }
}
