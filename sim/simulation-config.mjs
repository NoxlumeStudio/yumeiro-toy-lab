/* ==========================================================================
   YUMEIRO TOY LAB Ver.3.0.2 — Centralized Simulation Configuration
   All weights, caps, cadences, social diminishing-return curves, rotation rules,
   and phenomenon pacing are data-driven here.
   ========================================================================== */

export const SIM_VERSION = 3;

export const simSettingsDefaults = {
  simEnabled: true,
  envIntensity: 'normal', // 'low' | 'normal' | 'high'
  particleDensity: 'normal', // 'low' | 'normal' | 'high'
  simAudio: true,
  debugPanel: false,
};

export const SIM_LIMITS = {
  // Workshop & Wildlife active display caps
  maxLabAgents: 5,           // Leader (belljar) + up to 4 companions/active residents
  maxPinnedLabPets: 4,       // Max manually pinned non-leader residents in workshop
  maxWildlifeAgents: 3,      // Per expedition view
  maxConcurrentSocial: 2,    // Simultaneous pair/group interactions in lab
  maxGroupSize: 4,           // Max agents gathering around one phenomenon/object
  maxActivePhenomena: 2,     // Simultaneous magic phenomena
  maxChainDepth: 3,          // Max emergent event chain hops
  maxEventHistory: 80,       // Short-term event bus ring buffer

  // Persistent important event ledger & lightweight archive (YTL-004 Ver.3.0.2)
  maxPersistentEvents: 120,
  maxArchivedEvents: 320,
  protectedMilestoneEvents: 64,

  // Save & memory capacity caps (prevents localStorage bloat)
  maxImportantMemories: 24,
  maxRecentMemories: 20,
  maxSocialEdgesPerPet: 16,
  maxTotalSocialEdges: 120,
  maxExperienceEntries: 24,
  maxSimSaveBytes: 180_000,

  // Particle pool caps by density preset
  particleCaps: {
    low: 24,
    normal: 56,
    high: 96,
  },
  // Mobile / coarse pointer particle multiplier
  mobileParticleScale: 0.6,
};

export const SIM_CADENCE = {
  aiEvalMs: 950,               // Utility AI decision interval
  perceptionMs: 320,           // Spatial perception & neighbor scan interval
  needsMs: 1000,               // Needs & emotion decay/drift tick
  phenomenonMs: 2400,          // Magic phenomenon check interval
  wildlifeAiMs: 1100,          // Lightweight wildlife agent step
  saveDebounceMs: 2500,        // Dirty-flag persistence debounce
  reservationTimeoutMs: 16000, // Stale object/social reservation auto-release
  maxDtSec: 0.1,               // Clamp frame delta to avoid jumps after pause
};

export const UTILITY_WEIGHTS = {
  need: 0.34,
  personality: 0.20,
  speciesSkill: 0.15,
  social: 0.12,
  environment: 0.08,
  memory: 0.11,
  distance: 0.08,
  continuityBonus: 0.13,       // Hysteresis bonus to avoid jittery switching
  sameActionPenalty: 0.20,     // Prevent infinite repetition of identical action
  recentActionWindow: 6,       // Track recent actions to prevent single-action monopoly
  recentActionDecay: 0.075,    // Penalty per repeat within recentActionWindow
  experienceCap: 0.12,         // Max utility bias from accumulated experience
  memoryRecallCap: 0.12,       // Max utility bias from individual episodic memory recall (YTL-005)
  memoryRecallCooldownSec: 55, // Cooldown per recalled memory entry so one episode doesn't lock AI
  randomJitter: 0.055,         // Small stochastic tie-breaker
  topKTemperature: 0.15,       // Softmax temperature among top-K valid candidates
  minActionDurationSec: 4.2,   // Minimum commitment unless interrupted
};

export const SOCIAL_CONFIG = {
  // Zero neglect decay: relationships never drop over time.
  // Diminishing returns & pair-aptitude soft ceilings preserve long-term diversity (YTL-003).
  softCapMin: 64,
  softCapMax: 96,
  trustSoftCapMin: 58,
  trustSoftCapMax: 94,
  diminishingExponent: 1.75,
  noveltyWindow: 5,
  noveltyRepeatPenalty: 0.72,  // Each repeat of same kind in window divides gain by (1 + count * 0.72)
  phenomenonRoleWeights: {
    initiator: 1.0,
    partner: 0.82,
    co_participant: 0.62,
    observer: 0.22,
  },
};

export const PHENOMENON_CONFIG = {
  // Pacing for workshop emergent phenomena so 100h remains meaningful rather than saturated
  globalLabCooldownSec: 130,
  memorableEventCooldownSec: 260,
  labBaseProbSolo: 0.05,
  labBaseProbGroup: 0.12,
  labSynergyBonus: 0.07,
};

export const ROTATION_CONFIG = {
  // Safe bench participation rotation when g.pets.length > SIM_LIMITS.maxLabAgents (YTL-007 / YTL-009)
  autoRotateIntervalSec: 75,
  minStaySec: 42,
  playerInteractGraceSec: 18,
};

export const NEED_RATES = {
  // Per simulation second gentle drift (0..100 scale, 100 = fully satisfied)
  // Low values simply motivate autonomous actions; NEVER causes harm/penalties.
  driftPerSec: {
    rest: -0.26,
    play: -0.30,
    social: -0.22,
    affection: -0.18,
    explore: -0.30,
    magic: -0.24,
    comfort: -0.16,
  },
  initialMin: 52,
  initialMax: 84,
  minValue: 12,
  maxValue: 100,
};

export const ECOLOGY_BOUNDS = {
  min: 8,
  max: 100,
  restoredBonus: 26,
  circulationRate: 0.12,
  naturalRecovery: 1.8,
  phaseModifiers: [
    // 0: 昼 (Day)
    { dreamEnergy: 1.0, magicActivity: 0.92, wildlifeActivity: 1.05, bloom: 1.1 },
    // 1: 夕方 (Evening)
    { dreamEnergy: 1.05, magicActivity: 1.04, wildlifeActivity: 1.0, bloom: 0.96 },
    // 2: 夜 (Night)
    { dreamEnergy: 1.12, magicActivity: 1.18, wildlifeActivity: 0.95, bloom: 0.88 },
  ],
};

export const STAGE_LOGICAL = {
  width: 960,
  height: 540,
  // Safe walkable workbench & studio area on scene-lab.webp (clear of left rail, top bar, right note, bottom dock)
  walkBounds: {
    minX: 162,
    maxX: 786,
    minY: 326,
    maxY: 422,
  },
  // Flying/floating creatures can gently hover slightly higher above the desk without hitting HUD
  airBounds: {
    minX: 170,
    maxX: 775,
    minY: 256,
    maxY: 410,
  },
  // HUD exclusion rectangles (agents steer away from these)
  exclusions: [
    { id: 'top-hud', x: 0, y: 0, w: 960, h: 76 },
    { id: 'left-rail', x: 0, y: 76, w: 126, h: 350 },
    { id: 'right-note', x: 690, y: 70, w: 270, h: 170 },
    { id: 'bottom-dock', x: 90, y: 442, w: 780, h: 98 },
  ],
};
