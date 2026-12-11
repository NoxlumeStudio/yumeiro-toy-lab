/* ==========================================================================
   YUMEIRO TOY LAB Ver.3.0.1 — Sparse Social Graph & Multi-Agent Interaction
   Fixes YTL-003: prevents 100/100 homogenization via distinct dimensions
   (affinity, trust, comfort, playSynergy), pair-aptitude diminishing returns,
   novelty damping, causal-chain deduplication, and stabilized relationship labels.
   Zero neglect decay; preserves existing Ver.3.0 max-value saves intact.
   ========================================================================== */

import { species } from '../data.mjs';
import { SIM_LIMITS, SOCIAL_CONFIG } from './simulation-config.mjs';

export function pairKey(uidA, uidB) {
  const a = Number(uidA);
  const b = Number(uidB);
  return a < b ? `${a}:${b}` : `${b}:${a}`;
}

/**
 * Compute natural compatibility (0.28..0.95) between two individual Toimels.
 * Combines trait similarity, complementarity (social + cautious), and species resonance.
 */
export function computeCompatibility(petA, persA, petB, persB) {
  if (!persA || !persB) return 0.55;
  const sA = species[petA?.id];
  const sB = species[petB?.id];

  // Wider individual differentiation across traits
  const simActivity = 1 - Math.abs(persA.activity - persB.activity);
  const simSens = 1 - Math.abs(persA.sensitivity - persB.sensitivity);
  const simCuriosity = 1 - Math.abs(persA.curiosity - persB.curiosity);
  const simFocus = 1 - Math.abs(persA.focus - persB.focus);

  // Complementary pairing: a sociable gentle partner warms up a cautious partner
  const compWarmth =
    (persA.sociability * (0.45 + persB.caution * 0.55) +
      persB.sociability * (0.45 + persA.caution * 0.55)) / 2;

  // Species attribute resonance (gentle harmony, never negative hostility)
  let attrBonus = 0.02;
  if (sA && sB) {
    if (sA.attr === sB.attr) attrBonus = 0.11;
    else if (
      (sA.attr === '星' && sB.attr === '夢') || (sA.attr === '夢' && sB.attr === '星') ||
      (sA.attr === '花' && sB.attr === '雲') || (sA.attr === '雲' && sB.attr === '花') ||
      (sA.attr === '水' && sB.attr === '結晶') || (sA.attr === '結晶' && sB.attr === '水')
    ) {
      attrBonus = 0.14;
    }
  }

  const raw =
    0.16 +
    simActivity * 0.22 +
    simSens * 0.16 +
    simCuriosity * 0.14 +
    simFocus * 0.08 +
    compWarmth * 0.16 +
    attrBonus;
  return Math.round(Math.min(0.95, Math.max(0.28, raw)) * 100) / 100;
}

/**
 * Compute organic pair-specific soft ceilings for affinity and trust (YTL-003).
 * High-compatibility pairs and expedition partners can reach deeper ceilings (up to ~96),
 * while quieter/different pairs settle naturally in distinct mid-high bands (~66..84),
 * preventing all pairs from saturating identically at 100/100 over 10h-100h.
 */
export function computePairSoftCaps(edge) {
  const compat = Math.min(0.95, Math.max(0.28, Number(edge?.compatibility) || 0.55));
  const norm = (compat - 0.28) / (0.95 - 0.28); // 0..1
  const tripLift = Math.min(8, (edge?.sharedTrips || 0) * 2.5);
  const phenLift = Math.min(4, Math.floor((edge?.sharedPhenomena || 0) / 3) * 1.2);

  // Deterministic subtle pair spread from UIDs so even equal-compatibility pairs keep slight individuality
  const pairHash = (((edge?.a || 1) * 31 + (edge?.b || 2) * 17) % 11) - 5; // -5..+5

  const affinityCap = Math.min(
    98,
    Math.max(
      SOCIAL_CONFIG.softCapMin,
      SOCIAL_CONFIG.softCapMin + norm * (SOCIAL_CONFIG.softCapMax - SOCIAL_CONFIG.softCapMin - 6) + tripLift * 0.5 + phenLift + pairHash * 0.7
    )
  );
  const trustCap = Math.min(
    98,
    Math.max(
      SOCIAL_CONFIG.trustSoftCapMin,
      SOCIAL_CONFIG.trustSoftCapMin + norm * (SOCIAL_CONFIG.trustSoftCapMax - SOCIAL_CONFIG.trustSoftCapMin - 8) + tripLift + phenLift * 0.7 - pairHash * 0.5
    )
  );

  return {
    affinityCap: Math.round(affinityCap * 10) / 10,
    trustCap: Math.round(trustCap * 10) / 10,
  };
}

/**
 * Apply smooth diminishing returns toward a soft cap.
 * IMPORTANT: Never reduces a value that is already at or above the soft cap (preserves Ver.3.0 100/100 saves!).
 */
function applyDiminishingGain(current, rawDelta, softCap, hardMax = 100) {
  if (rawDelta <= 0) return current;
  if (current >= hardMax) return current;
  // Already at or above natural soft cap: allow only tiny milestone trickle (or hold steady without decay)
  if (current >= softCap) {
    const trickle = rawDelta >= 3.5 ? Math.min(0.4, rawDelta * 0.06) : 0;
    return Math.round(Math.min(hardMax, current + trickle) * 10) / 10;
  }
  const headroom = Math.max(0, 1 - current / softCap);
  const scale = Math.pow(headroom, SOCIAL_CONFIG.diminishingExponent);
  const delta = Math.max(0.05, rawDelta * scale);
  return Math.round(Math.min(softCap, current + delta) * 10) / 10;
}

const LABEL_RANK = {
  'まだこれから': 0,
  '顔なじみ': 1,
  '仲良くなりかけ': 2,
  'よく一緒にいる仲間': 3,
  '気の合う仲間': 4,
  '遊び仲間': 4,
  '安心できる仲間': 4,
  '信頼できる探索仲間': 5,
  '大切な親友': 6,
};

/**
 * Derive rich, stabilized relationship label from multi-dimensional edge state (YTL-003).
 * Uses gentle hysteresis via `edge.label` so labels don't flicker back and forth.
 */
export function deriveRelationLabel(edge) {
  if (!edge) return 'まだこれから';
  const {
    affinity = 0,
    trust = 0,
    comfort = 0,
    playSynergy = 0,
    compatibility = 0.55,
    sharedPlay = 0,
    sharedRest = 0,
    sharedTrips = 0,
    interactions = 0,
    label: prevLabel = '',
  } = edge;

  let candidate = '顔なじみ';
  if (affinity >= 76 && trust >= 72 && interactions >= 14 && (comfort >= 42 || sharedTrips >= 1)) {
    candidate = '大切な親友';
  } else if (sharedTrips >= 2 && trust >= 48) {
    candidate = '信頼できる探索仲間';
  } else if (comfort >= 36 && sharedRest >= 3 && comfort >= playSynergy + 3) {
    candidate = '安心できる仲間';
  } else if (playSynergy >= 36 && sharedPlay >= 4 && playSynergy >= comfort + 4) {
    candidate = '遊び仲間';
  } else if (compatibility >= 0.68 && affinity >= 44 && interactions >= 6) {
    candidate = '気の合う仲間';
  } else if (interactions >= 8 || affinity >= 36) {
    candidate = 'よく一緒にいる仲間';
  } else if (interactions >= 2 || affinity >= 16) {
    candidate = '仲良くなりかけ';
  }

  // Hysteresis: never downgrade to a strictly lower rank
  if (prevLabel && Object.hasOwn(LABEL_RANK, prevLabel)) {
    if (LABEL_RANK[prevLabel] > LABEL_RANK[candidate]) {
      return prevLabel;
    }
    // Between equal specialist rank-4 labels, require clear lead (+8) before switching
    if (LABEL_RANK[prevLabel] === 4 && LABEL_RANK[candidate] === 4 && prevLabel !== candidate) {
      if (prevLabel === '遊び仲間' && candidate === '安心できる仲間' && comfort < playSynergy + 8) return prevLabel;
      if (prevLabel === '安心できる仲間' && candidate === '遊び仲間' && playSynergy < comfort + 8) return prevLabel;
    }
  }

  return candidate;
}

export class SocialGraph {
  constructor(initialEdges = {}) {
    this.edges = {};
    this.load(initialEdges);
    // Ephemeral runtime active interactions: interactionId -> session
    this.activeSessions = new Map();
    this.agentSession = new Map(); // uid -> interactionId
    // Runtime causal-chain dedup: `${chainId}|${pairKey}` -> true (prevents double credit in one chain!)
    this._creditedChains = new Map();
    this._seq = 0;
  }

  load(rawEdges) {
    this.edges = {};
    if (!rawEdges || typeof rawEdges !== 'object') return;
    for (const [key, val] of Object.entries(rawEdges)) {
      if (!/^\d+:\d+$/.test(key) || !val || typeof val !== 'object') continue;
      const affinity = Math.min(100, Math.max(0, Number(val.affinity) || 0));
      const trust = Math.min(100, Math.max(0, Number(val.trust) || 0));
      const sharedPlay = Math.max(0, Math.floor(Number(val.sharedPlay) || 0));
      const sharedRest = Math.max(0, Math.floor(Number(val.sharedRest) || 0));
      const edge = {
        a: Number(key.split(':')[0]),
        b: Number(key.split(':')[1]),
        affinity,
        trust,
        // Backward-compatible derivation for Ver.3.0 edges without comfort/playSynergy
        comfort: Number.isFinite(Number(val.comfort))
          ? Math.min(100, Math.max(0, Number(val.comfort)))
          : Math.round(Math.min(100, trust * 0.45 + sharedRest * 4) * 10) / 10,
        playSynergy: Number.isFinite(Number(val.playSynergy))
          ? Math.min(100, Math.max(0, Number(val.playSynergy)))
          : Math.round(Math.min(100, affinity * 0.4 + sharedPlay * 3.5) * 10) / 10,
        interactions: Math.max(0, Math.floor(Number(val.interactions) || 0)),
        sharedPlay,
        sharedRest,
        sharedTrips: Math.max(0, Math.floor(Number(val.sharedTrips) || 0)),
        sharedPhenomena: Math.max(0, Math.floor(Number(val.sharedPhenomena) || 0)),
        sharedObserve: Math.max(0, Math.floor(Number(val.sharedObserve) || 0)),
        compatibility: Math.min(0.95, Math.max(0.28, Number(val.compatibility) || 0.55)),
        lastTick: Math.max(0, Math.floor(Number(val.lastTick) || 0)),
        lastKind: typeof val.lastKind === 'string' ? val.lastKind : '',
        recentKinds: Array.isArray(val.recentKinds)
          ? val.recentKinds.filter((k) => typeof k === 'string').slice(-SOCIAL_CONFIG.noveltyWindow)
          : [],
        biasAtoB: Math.min(15, Math.max(-5, Number(val.biasAtoB) || 0)),
        biasBtoA: Math.min(15, Math.max(-5, Number(val.biasBtoA) || 0)),
        label: typeof val.label === 'string' ? val.label : '',
      };
      if (!edge.label) edge.label = deriveRelationLabel(edge);
      this.edges[key] = edge;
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
      const edge = {
        a,
        b,
        affinity: 6,
        trust: 5,
        comfort: 5,
        playSynergy: 4,
        interactions: 0,
        sharedPlay: 0,
        sharedRest: 0,
        sharedTrips: 0,
        sharedPhenomena: 0,
        sharedObserve: 0,
        compatibility: computeCompatibility(petA, persA, petB, persB),
        lastTick: gameTick,
        lastKind: '',
        recentKinds: [],
        biasAtoB: 0,
        biasBtoA: 0,
        label: '顔なじみ',
      };
      this.edges[key] = edge;
    }
    return this.edges[key];
  }

  /**
   * Check whether a causal chain already updated this pair (prevents double credit across
   * e.g. social:completed -> phenomenon:started in the same chainId).
   */
  hasCreditedChain(chainId, uidA, uidB) {
    if (!chainId) return false;
    return this._creditedChains.has(`${chainId}|${pairKey(uidA, uidB)}`);
  }

  _markChainCredited(chainId, uidA, uidB) {
    if (!chainId) return;
    this._creditedChains.set(`${chainId}|${pairKey(uidA, uidB)}`, true);
    if (this._creditedChains.size > 300) {
      const oldest = this._creditedChains.keys().next().value;
      this._creditedChains.delete(oldest);
    }
  }

  /**
   * Record a completed social interaction or shared milestone.
   * Supports optional `{ chainId, roleWeight }` for causal dedup and role-weighted phenomena.
   * Returns { edge, isFirstMeeting, labelChanged, prevLabel, label, skippedByChain }.
   */
  recordInteraction(petA, persA, petB, persB, kind, gameTick = 0, opts = {}) {
    if (!petA || !petB || petA.uid === petB.uid) return null;
    const { chainId = null, roleWeight = 1.0 } = opts || {};

    if (chainId && this.hasCreditedChain(chainId, petA.uid, petB.uid)) {
      const existing = this.getEdge(petA.uid, petB.uid);
      return existing
        ? {
            edge: existing,
            isFirstMeeting: false,
            labelChanged: false,
            prevLabel: existing.label,
            label: existing.label,
            skippedByChain: true,
          }
        : null;
    }

    const existed = !!this.getEdge(petA.uid, petB.uid);
    const edge = this.ensureEdge(petA, persA, petB, persB, gameTick);
    const prevLabel = edge.label || deriveRelationLabel(edge);

    const compat = edge.compatibility || 0.55;
    const mult = (0.68 + compat * 0.64) * Math.max(0.15, Math.min(1.2, Number(roleWeight) || 1.0));

    // Novelty damping: repeating identical interaction kind back-to-back yields softer gains
    const recentKinds = Array.isArray(edge.recentKinds) ? edge.recentKinds : [];
    const repeatCount = recentKinds.filter((k) => k === kind).length;
    const noveltyMult = kind === 'trip' || kind === 'region_skill'
      ? 1.0
      : 1 / (1 + repeatCount * SOCIAL_CONFIG.noveltyRepeatPenalty);

    // Distinct dimension gains per interaction kind (playing != resting != expedition!)
    const gains = ({
      greet:        { aff: 2.0, tr: 0.9, comf: 1.4, playSyn: 0.6 },
      play:         { aff: 2.4, tr: 0.7, comf: 0.5, playSyn: 3.4, play: 1 },
      rest:         { aff: 1.5, tr: 2.4, comf: 3.6, playSyn: 0.3, rest: 1 },
      observe:      { aff: 1.1, tr: 1.2, comf: 1.8, playSyn: 0.3, obs: 1 },
      sing:         { aff: 2.2, tr: 1.6, comf: 2.2, playSyn: 1.2 },
      glow:         { aff: 2.0, tr: 1.6, comf: 1.8, playSyn: 1.0 },
      phenomenon:   { aff: 2.1, tr: 1.9, comf: 1.5, playSyn: 1.1, phen: 1 },
      region_skill: { aff: 2.8, tr: 3.2, comf: 2.0, playSyn: 1.5, phen: 1 },
      trip:         { aff: 3.6, tr: 4.8, comf: 2.8, playSyn: 1.8, trip: 1 },
    })[kind] || { aff: 1.4, tr: 1.0, comf: 1.0, playSyn: 0.6 };

    const { affinityCap, trustCap } = computePairSoftCaps(edge);
    const comfortCap = Math.min(96, Math.max(60, trustCap * 0.95 + (edge.sharedRest >= 4 ? 6 : 0)));
    const playCap = Math.min(96, Math.max(60, affinityCap * 0.95 + (edge.sharedPlay >= 5 ? 6 : 0)));

    edge.affinity = applyDiminishingGain(edge.affinity, gains.aff * mult * noveltyMult, affinityCap);
    edge.trust = applyDiminishingGain(edge.trust, gains.tr * mult * noveltyMult, trustCap);
    edge.comfort = applyDiminishingGain(edge.comfort, gains.comf * mult * noveltyMult, comfortCap);
    edge.playSynergy = applyDiminishingGain(edge.playSynergy, gains.playSyn * mult * noveltyMult, playCap);

    edge.interactions++;
    if (gains.play) edge.sharedPlay += gains.play;
    if (gains.rest) edge.sharedRest += gains.rest;
    if (gains.trip) edge.sharedTrips += gains.trip;
    if (gains.phen) edge.sharedPhenomena += gains.phen;
    if (gains.obs) edge.sharedObserve += gains.obs;
    edge.lastTick = gameTick;
    edge.lastKind = kind;
    edge.recentKinds = [...recentKinds, kind].slice(-SOCIAL_CONFIG.noveltyWindow);

    // Gentle directional warmth based on initiator's affection/sociability (diminishing toward 15)
    const dirDelta = (persA?.affection ?? 0.5) * 0.65 * noveltyMult;
    if (petA.uid === edge.a) {
      edge.biasAtoB = applyDiminishingGain(edge.biasAtoB, dirDelta, 15, 15);
    } else {
      edge.biasBtoA = applyDiminishingGain(edge.biasBtoA, dirDelta, 15, 15);
    }

    const label = deriveRelationLabel(edge);
    edge.label = label;

    if (chainId) this._markChainCredited(chainId, petA.uid, petB.uid);
    this.prune();

    return {
      edge,
      isFirstMeeting: !existed || edge.interactions === 1,
      labelChanged: existed && prevLabel !== label,
      prevLabel,
      label,
      skippedByChain: false,
    };
  }

  /**
   * Return normalized affinity score (0..1) from uidA's perspective toward uidB.
   */
  affinityScore(uidA, uidB) {
    const edge = this.getEdge(uidA, uidB);
    if (!edge) return 0.25;
    const dir = uidA === edge.a ? edge.biasAtoB : edge.biasBtoA;
    return Math.min(1, (edge.affinity + dir * 0.65) / 100);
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
      const label = deriveRelationLabel(edge);
      list.push({
        otherUid,
        edge,
        label,
        score: edge.affinity * 0.5 + edge.trust * 0.35 + (edge.comfort || 0) * 0.15,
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
    if (session.members.length < 2) {
      return this.endSession(id);
    }
    return session;
  }

  clearAllSessions() {
    this.activeSessions.clear();
    this.agentSession.clear();
    this._creditedChains.clear();
  }
}
