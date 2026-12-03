/* ==========================================================================
   YUMEIRO TOY LAB Ver.3.0 — Centralized Simulation Configuration
   All weights, caps, cadences, and bounds are data-driven here.
   ========================================================================== */

export const SIM_VERSION = 1;

export const simSettingsDefaults = {
  simEnabled: true,
  envIntensity: 'normal', // 'low' | 'normal' | 'high'
  particleDensity: 'normal', // 'low' | 'normal' | 'high'
  simAudio: true,
  debugPanel: false,
};

export const SIM_LIMITS = {
  // Workshop & Wildlife active display caps
  maxLabAgents: 5,           // Leader + up to 4 companions/active residents
  maxWildlifeAgents: 3,      // Per expedition view
  maxConcurrentSocial: 2,    // Simultaneous pair/group interactions in lab
  maxGroupSize: 4,           // Max agents gathering around one phenomenon/object
  maxActivePhenomena: 2,     // Simultaneous magic phenomena
  maxChainDepth: 3,          // Max emergent event chain hops
  maxEventHistory: 80,       // Event bus ring buffer for debug & emergent stories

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
  aiEvalMs: 950,             // Utility AI decision interval
  perceptionMs: 320,         // Spatial perception & neighbor scan interval
  needsMs: 1000,             // Needs & emotion decay/drift tick
  phenomenonMs: 2400,        // Magic phenomenon check interval
  wildlifeAiMs: 1100,        // Lightweight wildlife agent step
  saveDebounceMs: 2500,      // Dirty-flag persistence debounce
  reservationTimeoutMs: 16000, // Stale object/social reservation auto-release
  maxDtSec: 0.1,             // Clamp frame delta to avoid jumps after pause
};

export const UTILITY_WEIGHTS = {
  need: 0.34,
  personality: 0.20,
  speciesSkill: 0.15,
  social: 0.13,
  environment: 0.08,
  memory: 0.09,
  distance: 0.08,
  continuityBonus: 0.14,     // Hysteresis bonus to avoid jittery switching
  sameActionPenalty: 0.16,   // Prevent infinite repetition of identical action
  experienceCap: 0.14,       // Max utility bias from accumulated experience
  randomJitter: 0.055,       // Small stochastic tie-breaker
  topKTemperature: 0.14,     // Softmax temperature among top-3 valid candidates
  minActionDurationSec: 4.2, // Minimum commitment unless interrupted
};

export const NEED_RATES = {
  // Per simulation minute gentle drift (0..100 scale, 100 = fully satisfied)
  // Low values simply motivate autonomous actions; NEVER causes harm/penalties.
  driftPerSec: {
    rest: -0.26,
    play: -0.32,
    social: -0.24,
    affection: -0.18,
    explore: -0.28,
    magic: -0.22,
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
