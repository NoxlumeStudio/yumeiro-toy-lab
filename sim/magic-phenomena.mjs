/* ==========================================================================
   YUMEIRO TOY LAB Ver.3.0 — Magic Phenomenon System & Emergent Chain Engine
   Handles 8 region-specific + 4 workshop resonant magic phenomena with
   cooldowns, active caps, spatial radius, participation, and chain guards.
   ========================================================================== */

import { species } from '../data.mjs';
import { SIM_LIMITS } from './simulation-config.mjs';
import { recordMemory, addExperience } from './agent-memory.mjs';
import { setEmotionImpulse } from './agent-needs.mjs';

export const PHENOMENON_DEFS = {
  // ---- Workshop Resonant Phenomena (Emergent from Toimel skills & lab objects) ----
  lab_starlight: {
    id: 'lab_starlight',
    name: '工房の星粒めぐり',
    scope: 'lab',
    durationSec: 11,
    cooldownSec: 26,
    radius: 260,
    particleKind: 'starlight',
    lightColor: 'rgba(255, 224, 150, 0.24)',
    triggerActions: ['skill_glow', 'observe_dome', 'explore_spot'],
    soundCue: 'slot',
    desc: '光に反応した星粒が工房のあちこちへ舞い広がった。',
  },
  lab_harmony: {
    id: 'lab_harmony',
    name: 'オルゴールの共鳴音',
    scope: 'lab',
    durationSec: 12,
    cooldownSec: 28,
    radius: 280,
    particleKind: 'notes',
    lightColor: 'rgba(232, 180, 245, 0.22)',
    triggerActions: ['skill_sing', 'play_toy'],
    soundCue: 'care',
    desc: 'やさしい歌声とオルゴールが響き合い、音の粒が浮かび上がった。',
  },
  lab_crystal_glow: {
    id: 'lab_crystal_glow',
    name: '宝石のやさしい光輪',
    scope: 'lab',
    durationSec: 11,
    cooldownSec: 28,
    radius: 250,
    particleKind: 'crystal',
    lightColor: 'rgba(150, 232, 235, 0.24)',
    triggerActions: ['skill_magic', 'skill_divine'],
    soundCue: 'magic',
    desc: '魔法装置と宝石皿が共鳴し、淡いプリズムの光輪が生まれた。',
  },
  lab_dream_mist: {
    id: 'lab_dream_mist',
    name: 'ゆめいろの微光',
    scope: 'lab',
    durationSec: 10,
    cooldownSec: 24,
    radius: 260,
    particleKind: 'dream',
    lightColor: 'rgba(246, 178, 214, 0.22)',
    triggerActions: ['social_play', 'social_greet', 'skill_fly'],
    soundCue: 'slot',
    desc: '仲間たちの楽しそうな気配に呼応して、淡い夢色の光が漂った。',
  },

  // ---- 6-Region Signature Phenomena ----
  pollen_glimmer: {
    id: 'pollen_glimmer',
    name: '砂糖花の花粉きらめき',
    scope: 'region',
    areaIds: [0],
    minMagic: 35,
    durationSec: 14,
    cooldownSec: 22,
    particleKind: 'pollen',
    lightColor: 'rgba(255, 214, 176, 0.22)',
    desc: '砂糖花から甘い金色の花粉がふわりと舞い上がっている。',
  },
  starfall: {
    id: 'starfall',
    name: '星降りのきらめき',
    scope: 'region',
    areaIds: [0, 1, 5],
    minMagic: 45,
    durationSec: 15,
    cooldownSec: 26,
    particleKind: 'starlight',
    lightColor: 'rgba(255, 236, 170, 0.22)',
    desc: '淡い星屑がゆっくりと空から降りそそいでいる。',
  },
  cloud_rainbow: {
    id: 'cloud_rainbow',
    name: 'マシュマロの虹',
    scope: 'region',
    areaIds: [1],
    minMagic: 40,
    durationSec: 16,
    cooldownSec: 24,
    particleKind: 'rainbow',
    lightColor: 'rgba(255, 215, 240, 0.20)',
    desc: '雲海の上にやわらかな七色の光の弧が浮かんでいる。',
  },
  crystal_resonance: {
    id: 'crystal_resonance',
    name: '結晶柱の共鳴光',
    scope: 'region',
    areaIds: [2],
    minMagic: 42,
    durationSec: 15,
    cooldownSec: 24,
    particleKind: 'crystal',
    lightColor: 'rgba(130, 224, 255, 0.24)',
    desc: '洞窟の結晶同士が光の波紋を響かせ合っている。',
  },
  singing_bubbles: {
    id: 'singing_bubbles',
    name: '歌うソーダの泡',
    scope: 'region',
    areaIds: [3],
    minMagic: 40,
    durationSec: 15,
    cooldownSec: 22,
    particleKind: 'bubble',
    lightColor: 'rgba(130, 242, 228, 0.22)',
    desc: '真珠色の泡が小さな音色を奏でながら水面へ浮かび上がる。',
  },
  moonlight_bloom: {
    id: 'moonlight_bloom',
    name: '月光花の開花光',
    scope: 'region',
    areaIds: [4],
    minMagic: 40,
    durationSec: 16,
    cooldownSec: 24,
    particleKind: 'moon',
    lightColor: 'rgba(196, 186, 255, 0.26)',
    desc: '銀色の月光花が一斉にほころび、記憶の光を放っている。',
  },
  dream_carousel: {
    id: 'dream_carousel',
    name: '遊園地の星屑めぐり',
    scope: 'region',
    areaIds: [5],
    minMagic: 38,
    durationSec: 16,
    cooldownSec: 24,
    particleKind: 'starlight',
    lightColor: 'rgba(255, 198, 232, 0.24)',
    desc: '回転木馬と古い電飾から温かい夢の星屑が巡り出している。',
  },
  dream_halo: {
    id: 'dream_halo',
    name: '夢の光輪',
    scope: 'region',
    areaIds: [2, 3, 4],
    minMagic: 55,
    durationSec: 14,
    cooldownSec: 28,
    particleKind: 'dream',
    lightColor: 'rgba(235, 196, 255, 0.24)',
    desc: '夢エネルギーが共鳴し、淡い光輪が空気に描かれている。',
  },
};

export class MagicPhenomenonManager {
  constructor() {
    this.active = [];
    this.cooldowns = new Map(); // defId -> simTime
    this._seq = 0;
  }

  clearScope(scope) {
    this.active = this.active.filter((p) => p.scope !== scope);
  }

  clearAll() {
    this.active = [];
  }

  getActive(scope = null) {
    return scope ? this.active.filter((p) => p.scope === scope) : this.active.slice();
  }

  step(simTime, eventBus) {
    const expired = [];
    this.active = this.active.filter((ph) => {
      if (simTime >= ph.endsAt) {
        expired.push(ph);
        return false;
      }
      return true;
    });
    for (const ph of expired) {
      eventBus?.emit(
        'phenomenon:ended',
        { id: ph.id, defId: ph.defId, name: ph.name, scope: ph.scope },
        { source: 'magic-phenomena', agents: [...ph.participants], simTime }
      );
    }
  }

  /**
   * Spawn a phenomenon if caps & cooldowns allow (or forced by debug test).
   */
  spawn(defId, opts = {}) {
    const def = PHENOMENON_DEFS[defId];
    if (!def) return null;
    const {
      simTime = 0,
      x = 480,
      y = 330,
      areaId = null,
      participants = [],
      chainId = null,
      chainDepth = 0,
      force = false,
      eventBus = null,
    } = opts;

    if (!force) {
      const sameScope = this.active.filter((p) => p.scope === def.scope);
      if (sameScope.length >= SIM_LIMITS.maxActivePhenomena) return null;
      if (this.active.some((p) => p.defId === defId)) return null;
      if ((this.cooldowns.get(defId) || 0) > simTime) return null;
      if (chainDepth >= SIM_LIMITS.maxChainDepth) return null;
    }

    const ph = {
      id: `ph_${++this._seq}`,
      defId: def.id,
      name: def.name,
      scope: def.scope,
      areaId,
      x, y,
      radius: def.radius || 320,
      particleKind: def.particleKind,
      lightColor: def.lightColor,
      desc: def.desc,
      soundCue: def.soundCue || null,
      startedAt: simTime,
      endsAt: simTime + def.durationSec,
      participants: new Set(participants),
      chainId: chainId || `phch_${this._seq}`,
      chainDepth,
    };

    this.active.push(ph);
    this.cooldowns.set(defId, simTime + def.cooldownSec);

    eventBus?.emit(
      'phenomenon:started',
      { id: ph.id, defId: ph.defId, name: ph.name, scope: ph.scope, areaId, x, y, desc: ph.desc, soundCue: ph.soundCue },
      {
        source: 'magic-phenomena',
        agents: [...ph.participants],
        simTime,
        chainId: ph.chainId,
        chainDepth: chainDepth + 1,
        dedupKey: `phenstart:${defId}`,
        dedupWindowSec: 8,
      }
    );

    return ph;
  }

  /**
   * Emergent Workshop Trigger (Section 50 & 51):
   * When an agent performs a resonant action or completes social play near others,
   * chance to spark a gentle workshop phenomenon based on species skills, traits, and synergy.
   */
  maybeTriggerFromLabEvent(event, agents, simTime, rng, eventBus, gameState, socialGraph, petsByUid, onDirty) {
    if (!event || event.chainDepth >= SIM_LIMITS.maxChainDepth) return null;
    const actionType = event.payload?.actionType || (event.type === 'social:completed' ? 'social_play' : '');
    if (!actionType) return null;

    const matchingDefs = Object.values(PHENOMENON_DEFS).filter(
      (d) => d.scope === 'lab' && d.triggerActions?.includes(actionType)
    );
    if (!matchingDefs.length) return null;

    // Higher chance when multiple agents are nearby or using complementary skills (e.g., sing + glow)
    const x = event.payload?.x ?? 480;
    const y = event.payload?.y ?? 350;
    const nearby = agents.filter((a) => Math.hypot(a.x - x, a.y - y) <= 230);
    const hasSkillSynergy = nearby.some((a) => ['発光', '歌唱', '魔法操作', '夢占い'].includes(species[a.speciesId]?.skill));
    const prob = (nearby.length >= 2 ? 0.34 : 0.16) + (hasSkillSynergy ? 0.14 : 0);

    if (rng.next() > prob) return null;

    const def = rng.pick(matchingDefs);
    const ph = this.spawn(def.id, {
      simTime,
      x,
      y,
      participants: nearby.slice(0, SIM_LIMITS.maxGroupSize).map((a) => a.uid),
      chainId: event.chainId,
      chainDepth: event.chainDepth + 1,
      eventBus,
    });

    if (ph && nearby.length > 0) {
      const day = gameState ? 1 + Math.floor((gameState.tick || 0) / 3) : 1;
      const phase = gameState ? (gameState.tick || 0) % 3 : 0;
      const group = nearby.slice(0, SIM_LIMITS.maxGroupSize);

      // Shared emergent memory & gentle affinity boost among participants!
      for (const a of group) {
        setEmotionImpulse(a, 'excited', simTime, 5.5);
        addExperience(a.experience, 'phenomena', def.id, 1);
        const partner = group.find((o) => o.uid !== a.uid);
        recordMemory(a.memory, {
          kind: 'phenomenon',
          day,
          phase,
          phenomenonId: def.id,
          otherUid: partner ? partner.uid : null,
          otherName: partner ? (petsByUid?.get(partner.uid)?.name || '') : '',
          mood: 'excited',
        });
      }
      if (group.length >= 2 && socialGraph && petsByUid) {
        const pA = petsByUid.get(group[0].uid);
        const pB = petsByUid.get(group[1].uid);
        if (pA && pB) {
          socialGraph.recordInteraction(pA, group[0].personality, pB, group[1].personality, 'phenomenon', gameState?.tick || 0);
        }
      }
      if (onDirty) onDirty();
    }
    return ph;
  }

  /**
   * Periodic check for Region-Specific Magic Phenomena during expedition (Section 49).
   */
  maybeTriggerForRegion(areaId, ecologyState, phase, simTime, rng, eventBus) {
    if (!ecologyState) return null;
    const candidates = Object.values(PHENOMENON_DEFS).filter(
      (d) => d.scope === 'region' && d.areaIds?.includes(areaId) && ecologyState.magicActivity >= (d.minMagic || 30)
    );
    if (!candidates.length) return null;

    // Higher probability after restoration or during matching phase
    const baseProb = 0.22 + (ecologyState.phenomenonTendency / 100) * 0.35 + (ecologyState.restored ? 0.18 : 0);
    if (rng.next() > baseProb) return null;

    // Prefer night moonlight bloom in Moon Rabbit Garden at night
    let chosen = rng.pick(candidates);
    if (areaId === 4 && phase === 2 && candidates.some((c) => c.id === 'moonlight_bloom')) {
      chosen = PHENOMENON_DEFS.moonlight_bloom;
    }

    const ph = this.spawn(chosen.id, {
      simTime,
      x: rng.range(160, 520),
      y: rng.range(150, 340),
      areaId,
      eventBus,
    });
    if (ph) {
      ecologyState.observedPhenomenaCount = (ecologyState.observedPhenomenaCount || 0) + 1;
    }
    return ph;
  }
}
