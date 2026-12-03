/* ==========================================================================
   YUMEIRO TOY LAB Ver.3.0 — Sparse Social Graph & Multi-Agent Interaction
   Manages pair affinity, compatibility, friendship labels, and synced social acts.
   ========================================================================== */

import { species } from '../data.mjs';
import { SIM_LIMITS } from './simulation-config.mjs';

export function pairKey(uidA, uidB) {
  const a = Number(uidA);
  const b = Number(uidB);
  return a < b ? `${a}:${b}` : `${b}:${a}`;
}

/**
 * Compute natural compatibility (0.25..0.95) between two individual Toimels.
 * Combines trait similarity, complementarity (e.g. social + cautious), and species resonance.
 */
export function computeCompatibility(petA, persA, petB, persB) {
  if (!persA || !persB) return 0.55;
  const sA = species[petA?.id];
  const sB = species[petB?.id];

  // Similarity on activity, sensitivity, curiosity
  const simActivity = 1 - Math.abs(persA.activity - persB.activity);
  const simSens = 1 - Math.abs(persA.sensitivity - persB.sensitivity);
  const simCuriosity = 1 - Math.abs(persA.curiosity - persB.curiosity);

  // Complementary pairing: a sociable gentle partner warms up a cautious partner
  const compWarmth =
    (persA.sociability * (0.5 + persB.caution * 0.5) +
      persB.sociability * (0.5 + persA.caution * 0.5)) / 2;

  // Species attribute resonance (gentle harmony, never negative hostility)
  let attrBonus = 0.04;
  if (sA && sB) {
    if (sA.attr === sB.attr) attrBonus = 0.1;
    else if (
      (sA.attr === '星' && sB.attr === '夢') || (sA.attr === '夢' && sB.attr === '星') ||
      (sA.attr === '花' && sB.attr === '雲') || (sA.attr === '雲' && sB.attr === '花') ||
      (sA.attr === '水' && sB.attr === '結晶') || (sA.attr === '結晶' && sB.attr === '水')
    ) {
      attrBonus = 0.12;
    }
  }

  const raw = 0.25 + simActivity * 0.2 + simSens * 0.15 + simCuriosity * 0.12 + compWarmth * 0.18 + attrBonus;
  return Math.round(Math.min(0.95, Math.max(0.28, raw)) * 100) / 100;
}

/**
 * Derive warm relationship label from sparse edge state (Section 18).
 */
export function deriveRelationLabel(edge) {
  if (!edge) return 'まだこれから';
  const { affinity = 0, trust = 0, sharedPlay = 0, sharedRest = 0, sharedTrips = 0, interactions = 0 } = edge;
  if (affinity >= 68 && trust >= 62) return '大切な親友';
  if (sharedTrips >= 3 && trust >= 48) return '頼れる相棒';
  if (sharedPlay >= 4 && affinity >= 36) return '遊び仲間';
  if (sharedRest >= 3 && trust >= 36) return '安心できる相手';
  if (interactions >= 5 || affinity >= 30) return 'よく一緒にいる仲間';
  if (interactions >= 2 || affinity >= 15) return '仲良くなりかけ';
  return '顔なじみ';
}

export class SocialGraph {
  constructor(initialEdges = {}) {
    this.edges = {};
    this.load(initialEdges);
    // Ephemeral runtime active interactions: interactionId -> session
    this.activeSessions = new Map();
    this.agentSession = new Map(); // uid -> interactionId
    this._seq = 0;
  }

  load(rawEdges) {
    this.edges = {};
    if (!rawEdges || typeof rawEdges !== 'object') return;
    for (const [key, val] of Object.entries(rawEdges)) {
      if (!/^\d+:\d+$/.test(key) || !val || typeof val !== 'object') continue;
      this.edges[key] = {
        a: Number(key.split(':')[0]),
        b: Number(key.split(':')[1]),
        affinity: Math.min(100, Math.max(0, Number(val.affinity) || 0)),
        trust: Math.min(100, Math.max(0, Number(val.trust) || 0)),
        interactions: Math.max(0, Math.floor(Number(val.interactions) || 0)),
        sharedPlay: Math.max(0, Math.floor(Number(val.sharedPlay) || 0)),
        sharedRest: Math.max(0, Math.floor(Number(val.sharedRest) || 0)),
        sharedTrips: Math.max(0, Math.floor(Number(val.sharedTrips) || 0)),
        sharedPhenomena: Math.max(0, Math.floor(Number(val.sharedPhenomena) || 0)),
        compatibility: Math.min(0.95, Math.max(0.25, Number(val.compatibility) || 0.55)),
        lastTick: Math.max(0, Math.floor(Number(val.lastTick) || 0)),
        lastKind: typeof val.lastKind === 'string' ? val.lastKind : '',
        // One-way preference bias (a -> b and b -> a)
        biasAtoB: Math.min(15, Math.max(-5, Number(val.biasAtoB) || 0)),
        biasBtoA: Math.min(15, Math.max(-5, Number(val.biasBtoA) || 0)),
      };
    }
  }

  serialize() {
    this.prune();
    return this.edges;
  }

  getEdge(uidA, uidB) {
    if (uidA === uidB) return null;
    return this.edges[pairKey(uidA, uidB)] || null;
  }

  /**
   * Lazily create an edge only when two Toimels actually interact or share an experience.
   */
  ensureEdge(petA, persA, petB, persB, gameTick = 0) {
    if (!petA || !petB || petA.uid === petB.uid) return null;
    const key = pairKey(petA.uid, petB.uid);
    if (!this.edges[key]) {
      const a = Math.min(petA.uid, petB.uid);
      const b = Math.max(petA.uid, petB.uid);
      this.edges[key] = {
        a,
        b,
        affinity: 6,
        trust: 5,
        interactions: 0,
        sharedPlay: 0,
        sharedRest: 0,
        sharedTrips: 0,
        sharedPhenomena: 0,
        compatibility: computeCompatibility(petA, persA, petB, persB),
        lastTick: gameTick,
        lastKind: '',
        biasAtoB: 0,
        biasBtoA: 0,
      };
    }
    return this.edges[key];
  }

  /**
   * Record a completed social interaction or shared milestone.
   * Returns { edge, isFirstMeeting, labelChanged, label }.
   */
  recordInteraction(petA, persA, petB, persB, kind, gameTick = 0) {
    if (!petA || !petB || petA.uid === petB.uid) return null;
    const existed = !!this.getEdge(petA.uid, petB.uid);
    const edge = this.ensureEdge(petA, persA, petB, persB, gameTick);
    const prevLabel = deriveRelationLabel(edge);

    const compat = edge.compatibility || 0.55;
    const mult = 0.75 + compat * 0.6;
    const gains = ({
      greet:      { aff: 2.2, tr: 1.6 },
      play:       { aff: 3.6, tr: 2.0, play: 1 },
      rest:       { aff: 2.4, tr: 3.2, rest: 1 },
      observe:    { aff: 1.6, tr: 1.8 },
      sing:       { aff: 3.0, tr: 2.4 },
      glow:       { aff: 2.8, tr: 2.4 },
      phenomenon: { aff: 3.4, tr: 3.0, phen: 1 },
      trip:       { aff: 4.5, tr: 4.8, trip: 1 },
    })[kind] || { aff: 2.0, tr: 1.5 };

    edge.affinity = Math.round(Math.min(100, edge.affinity + gains.aff * mult) * 10) / 10;
    edge.trust = Math.round(Math.min(100, edge.trust + gains.tr * mult) * 10) / 10;
    edge.interactions++;
    if (gains.play) edge.sharedPlay += gains.play;
    if (gains.rest) edge.sharedRest += gains.rest;
    if (gains.trip) edge.sharedTrips += gains.trip;
    if (gains.phen) edge.sharedPhenomena += gains.phen;
    edge.lastTick = gameTick;
    edge.lastKind = kind;

    // Gentle directional warmth based on initiator's affection/sociability
    if (petA.uid === edge.a) {
      edge.biasAtoB = Math.round(Math.min(15, edge.biasAtoB + (persA?.affection ?? 0.5) * 0.8) * 10) / 10;
    } else {
      edge.biasBtoA = Math.round(Math.min(15, edge.biasBtoA + (persA?.affection ?? 0.5) * 0.8) * 10) / 10;
    }

    const label = deriveRelationLabel(edge);
    this.prune();
    return {
      edge,
      isFirstMeeting: !existed || edge.interactions === 1,
      labelChanged: existed && prevLabel !== label,
      label,
    };
  }

  /**
   * Return normalized affinity score (0..1) from uidA's perspective toward uidB.
   */
  affinityScore(uidA, uidB) {
    const edge = this.getEdge(uidA, uidB);
    if (!edge) return 0.25;
    const dir = uidA === edge.a ? edge.biasAtoB : edge.biasBtoA;
    return Math.min(1, (edge.affinity + dir * 0.7) / 100);
  }

  /**
   * Get sorted list of known companions for a given pet UID.
   */
  getRelationsFor(uid, petsByUid = null) {
    const list = [];
    for (const edge of Object.values(this.edges)) {
      if (edge.a !== uid && edge.b !== uid) continue;
      const otherUid = edge.a === uid ? edge.b : edge.a;
      if (petsByUid && !petsByUid.has(otherUid)) continue;
      list.push({
        otherUid,
        edge,
        label: deriveRelationLabel(edge),
        score: edge.affinity * 0.6 + edge.trust * 0.4,
      });
    }
    list.sort((x, y) => y.score - x.score);
    return list;
  }

  /**
   * Remove edges referencing nonexistent pet UIDs and enforce capacity cap.
   */
  prune(validUids = null) {
    if (validUids) {
      for (const [key, edge] of Object.entries(this.edges)) {
        if (!validUids.has(edge.a) || !validUids.has(edge.b)) {
          delete this.edges[key];
        }
      }
    }
    const keys = Object.keys(this.edges);
    if (keys.length <= SIM_LIMITS.maxTotalSocialEdges) return;
    keys.sort((k1, k2) => {
      const e1 = this.edges[k1], e2 = this.edges[k2];
      return (e1.affinity + e1.trust + e1.sharedTrips * 8) - (e2.affinity + e2.trust + e2.sharedTrips * 8);
    });
    const excess = keys.length - SIM_LIMITS.maxTotalSocialEdges;
    for (let i = 0; i < excess; i++) delete this.edges[keys[i]];
  }

  /* ---- Runtime Synchronized Multi-Agent Interaction Coordinator ---- */

  isBusy(uid) {
    return this.agentSession.has(uid);
  }

  getSessionFor(uid) {
    const id = this.agentSession.get(uid);
    return id ? this.activeSessions.get(id) || null : null;
  }

  canStartSession(uids) {
    if (this.activeSessions.size >= SIM_LIMITS.maxConcurrentSocial) return false;
    return uids.every((u) => !this.agentSession.has(u));
  }

  /**
   * Reserve a synchronized pair/group interaction session.
   */
  startSession({ kind, initiatorUid, partnerUids, anchorX, anchorY, durationSec, simTime }) {
    const members = [initiatorUid, ...partnerUids].filter((v, i, arr) => arr.indexOf(v) === i);
    if (members.length < 2 || members.length > SIM_LIMITS.maxGroupSize) return null;
    if (!this.canStartSession(members)) return null;

    const id = `soc_${++this._seq}`;
    const positions = {};
    const radius = members.length === 2 ? 44 : 54;
    members.forEach((uid, idx) => {
      const angle = (idx / members.length) * Math.PI * 2 + (members.length === 2 ? 0 : -Math.PI / 2);
      positions[uid] = {
        x: Math.round(anchorX + Math.cos(angle) * radius),
        y: Math.round(anchorY + Math.sin(angle) * (radius * 0.34)),
      };
    });

    const session = {
      id,
      kind,
      initiatorUid,
      members,
      positions,
      anchorX,
      anchorY,
      startedAt: simTime,
      endsAt: simTime + durationSec,
      completed: false,
    };
    this.activeSessions.set(id, session);
    for (const u of members) this.agentSession.set(u, id);
    return session;
  }

  endSession(sessionId) {
    const session = this.activeSessions.get(sessionId);
    if (!session) return null;
    this.activeSessions.delete(sessionId);
    for (const u of session.members) {
      if (this.agentSession.get(u) === sessionId) this.agentSession.delete(u);
    }
    return session;
  }

  leaveSession(uid) {
    const id = this.agentSession.get(uid);
    if (!id) return null;
    const session = this.activeSessions.get(id);
    if (!session) {
      this.agentSession.delete(uid);
      return null;
    }
    this.agentSession.delete(uid);
    session.members = session.members.filter((m) => m !== uid);
    // If fewer than 2 remain, tear down cleanly so partner isn't left talking to air
    if (session.members.length < 2) {
      return this.endSession(id);
    }
    return session;
  }

  clearAllSessions() {
    this.activeSessions.clear();
    this.agentSession.clear();
  }
}
