/* ==========================================================================
   YUMEIRO TOY LAB Ver.3.0 — 6-Region Dynamic Ecology, Dream Circulation
   & Non-Combat Wildlife Toimel Simulation
   Strictly bounded state variables; never alters Ver.2.1 drop/unlock rules.
   ========================================================================== */

import { areas, species } from '../data.mjs';
import { ECOLOGY_BOUNDS, SIM_LIMITS } from './simulation-config.mjs';
import { SeededRandom, hashString } from './simulation-clock.mjs';

const clampEco = (v) => Math.round(Math.min(ECOLOGY_BOUNDS.max, Math.max(ECOLOGY_BOUNDS.min, Number(v) || 0)) * 10) / 10;

/**
 * 6 Formal Regions: unique ecological signatures, dream circulation links,
 * and lore-faithful wild Toimel rosters (strictly non-capturable).
 */
export const REGION_PROFILES = [
  {
    id: 0,
    key: 'forest',
    name: 'こんぺいとうの森',
    links: [1],
    signatureKey: 'sugarBloom',
    signatureLabel: '砂糖花の開花度',
    base: { dreamEnergy: 46, magicActivity: 42, envStability: 48, resourceVitality: 52, wildlifeActivity: 50, phenomenonTendency: 44, signature: 42 },
    restoredTarget: { dreamEnergy: 84, magicActivity: 80, envStability: 88, resourceVitality: 84, wildlifeActivity: 82, phenomenonTendency: 78, signature: 88 },
    wildlifePool: ['cot', 'mia', 'ber', 'por'],
    preferredPhase: 0,
    atmosphere: { day: '木漏れ日と甘い花粉が揺れる森', evening: '夕焼けに砂糖花がきらめく森', night: '星屑が花びらに降りそそぐ森' },
    phenomena: ['pollen_glimmer', 'starfall'],
    roamZone: { minX: 110, maxX: 520, minY: 165, maxY: 365 },
  },
  {
    id: 1,
    key: 'clouds',
    name: 'マシュマロ雲海',
    links: [0, 2],
    signatureKey: 'rainbowClarity',
    signatureLabel: '虹の輝き',
    base: { dreamEnergy: 44, magicActivity: 46, envStability: 42, resourceVitality: 48, wildlifeActivity: 48, phenomenonTendency: 50, signature: 34 },
    restoredTarget: { dreamEnergy: 86, magicActivity: 84, envStability: 86, resourceVitality: 82, wildlifeActivity: 84, phenomenonTendency: 82, signature: 90 },
    wildlifePool: ['vel', 'arc', 'pap', 'coro'],
    preferredPhase: 0,
    atmosphere: { day: '綿雲と虹色の風が流れる空の道', evening: '茜雲に羽根が舞う静かな雲海', night: '星雲のように光粒が漂う雲海' },
    phenomena: ['cloud_rainbow', 'starfall'],
    roamZone: { minX: 110, maxX: 520, minY: 145, maxY: 350 },
  },
  {
    id: 2,
    key: 'cavern',
    name: 'ジュエルクリスタル洞窟',
    links: [1, 3],
    signatureKey: 'crystalResonance',
    signatureLabel: '結晶の共鳴度',
    base: { dreamEnergy: 42, magicActivity: 50, envStability: 45, resourceVitality: 46, wildlifeActivity: 42, phenomenonTendency: 52, signature: 38 },
    restoredTarget: { dreamEnergy: 86, magicActivity: 90, envStability: 85, resourceVitality: 84, wildlifeActivity: 78, phenomenonTendency: 86, signature: 92 },
    wildlifePool: ['gem', 'gran', 'pri', 'opal'],
    preferredPhase: 2,
    atmosphere: { day: '澄んだ青晶が静かに脈打つ地底', evening: '紫色の反射光が広がる結晶洞', night: '宝石柱が歌うように共鳴する洞窟' },
    phenomena: ['crystal_resonance', 'dream_halo'],
    roamZone: { minX: 115, maxX: 520, minY: 160, maxY: 365 },
  },
  {
    id: 3,
    key: 'lake',
    name: '人魚のソーダ湖',
    links: [2, 4],
    signatureKey: 'shellHarmony',
    signatureLabel: '歌う貝殻の響き',
    base: { dreamEnergy: 46, magicActivity: 48, envStability: 46, resourceVitality: 50, wildlifeActivity: 48, phenomenonTendency: 48, signature: 36 },
    restoredTarget: { dreamEnergy: 88, magicActivity: 86, envStability: 88, resourceVitality: 86, wildlifeActivity: 86, phenomenonTendency: 84, signature: 92 },
    wildlifePool: ['mer', 'sod', 'mel', 'noa'],
    preferredPhase: 1,
    atmosphere: { day: '真珠色の泡が陽光を弾く浅瀬', evening: '淡い珊瑚色に水面が揺れる湖', night: '歌声に合わせて泡が光る夜の湖' },
    phenomena: ['singing_bubbles', 'dream_halo'],
    roamZone: { minX: 110, maxX: 520, minY: 170, maxY: 375 },
  },
  {
    id: 4,
    key: 'moon',
    name: '月うさぎの花園',
    links: [3, 5],
    signatureKey: 'moonBloom',
    signatureLabel: '月光花の開花度',
    base: { dreamEnergy: 48, magicActivity: 52, envStability: 44, resourceVitality: 46, wildlifeActivity: 44, phenomenonTendency: 54, signature: 36 },
    restoredTarget: { dreamEnergy: 90, magicActivity: 92, envStability: 88, resourceVitality: 84, wildlifeActivity: 84, phenomenonTendency: 88, signature: 94 },
    wildlifePool: ['lun', 'noa', 'cres', 'mira'],
    preferredPhase: 2,
    atmosphere: { day: '蕾を閉じて静かにまどろむ花園', evening: '銀色のつぼみがほころぶ薄明の花園', night: '月光花が満開に輝く銀世界' },
    phenomena: ['moonlight_bloom', 'dream_halo'],
    roamZone: { minX: 110, maxX: 520, minY: 165, maxY: 370 },
  },
  {
    id: 5,
    key: 'park',
    name: '忘れられた夢の遊園地',
    links: [4, 0],
    signatureKey: 'parkIllumination',
    signatureLabel: '夢の灯りと循環',
    base: { dreamEnergy: 38, magicActivity: 46, envStability: 38, resourceVitality: 44, wildlifeActivity: 40, phenomenonTendency: 50, signature: 28 },
    restoredTarget: { dreamEnergy: 94, magicActivity: 94, envStability: 92, resourceVitality: 90, wildlifeActivity: 90, phenomenonTendency: 92, signature: 96 },
    wildlifePool: ['tock', 'reine', 'ete', 'mim'],
    preferredPhase: 2,
    atmosphere: { day: '穏やかな記憶の残響が漂う広場', evening: '古い電飾がぽつりぽつりと灯る遊園地', night: '星飾りと回転木馬が夢を巡らせる遊園地' },
    phenomena: ['dream_carousel', 'starfall'],
    roamZone: { minX: 110, maxX: 520, minY: 160, maxY: 370 },
  },
];

export function createInitialEcology(doneAreas = []) {
  return REGION_PROFILES.map((prof) => {
    const restored = doneAreas.includes(prof.id);
    const src = restored ? prof.restoredTarget : prof.base;
    return {
      id: prof.id,
      dreamEnergy: src.dreamEnergy,
      magicActivity: src.magicActivity,
      envStability: src.envStability,
      resourceVitality: src.resourceVitality,
      wildlifeActivity: src.wildlifeActivity,
      phenomenonTendency: src.phenomenonTendency,
      signature: src.signature,
      restored,
      lastUpdatedTick: 0,
      observedPhenomenaCount: 0,
      wildlifeGreetCount: 0,
    };
  });
}

export function sanitizeEcology(raw, doneAreas = []) {
  const fresh = createInitialEcology(doneAreas);
  if (!Array.isArray(raw)) return fresh;
  return fresh.map((def, i) => {
    const r = raw[i];
    if (!r || typeof r !== 'object') return def;
    const restored = doneAreas.includes(i);
    return {
      id: i,
      dreamEnergy: clampEco(r.dreamEnergy ?? def.dreamEnergy),
      magicActivity: clampEco(r.magicActivity ?? def.magicActivity),
      envStability: clampEco(r.envStability ?? def.envStability),
      resourceVitality: clampEco(r.resourceVitality ?? def.resourceVitality),
      wildlifeActivity: clampEco(r.wildlifeActivity ?? def.wildlifeActivity),
      phenomenonTendency: clampEco(r.phenomenonTendency ?? def.phenomenonTendency),
      signature: clampEco(r.signature ?? def.signature),
      restored,
      lastUpdatedTick: Math.max(0, Math.floor(Number(r.lastUpdatedTick) || 0)),
      observedPhenomenaCount: Math.max(0, Math.floor(Number(r.observedPhenomenaCount) || 0)),
      wildlifeGreetCount: Math.max(0, Math.floor(Number(r.wildlifeGreetCount) || 0)),
    };
  });
}

/**
 * Event-driven ecology step triggered ONLY when formal in-game time (g.tick) advances
 * or a formal region restoration completes (Section 37 & 46 & 48).
 * Bounded damped equilibrium guarantees zero runaway oscillation or NaN.
 */
export function updateRegionEcologyOnTick(ecologyList, g, rng = null) {
  if (!Array.isArray(ecologyList) || ecologyList.length !== REGION_PROFILES.length) return;
  const tick = g?.tick || 0;
  const phase = tick % 3;
  const done = g?.done || [];
  const pMod = ECOLOGY_BOUNDS.phaseModifiers[phase] || ECOLOGY_BOUNDS.phaseModifiers[0];

  // Snapshot dream energy for gentle neighbor circulation
  const prevDream = ecologyList.map((e) => e.dreamEnergy);

  for (let i = 0; i < REGION_PROFILES.length; i++) {
    const prof = REGION_PROFILES[i];
    const st = ecologyList[i];
    st.restored = done.includes(i);
    const target = st.restored ? prof.restoredTarget : prof.base;

    // Dream circulation from directly linked regions (Section 46)
    let linkFlow = 0;
    for (const nbId of prof.links) {
      // Unrestored final park doesn't leak backward until restored; restored regions uplift neighbors
      const diff = prevDream[nbId] - prevDream[i];
      if (diff > 0 && (done.includes(nbId) || nbId < i)) {
        linkFlow += diff * ECOLOGY_BOUNDS.circulationRate;
      }
    }
    // Global harmony lift once all 6 regions are restored
    const harmonyBonus = done.length >= 6 ? 6 : done.length * 0.9;

    const jitter = rng ? (rng.next() - 0.5) * 3.0 : 0;
    const phaseShift = prof.preferredPhase === phase ? 5.5 : (prof.id === 4 && phase === 0 ? -8 : 0);

    // Damped approach toward region equilibrium (prevents drift to 0 or infinity)
    const pull = (cur, tgt, extra = 0) => clampEco(cur + (tgt + extra - cur) * 0.28 + jitter * 0.4);

    st.dreamEnergy = pull(st.dreamEnergy, target.dreamEnergy * pMod.dreamEnergy, linkFlow + harmonyBonus);
    st.magicActivity = pull(st.magicActivity, target.magicActivity * pMod.magicActivity, phaseShift + linkFlow * 0.5);
    st.envStability = pull(st.envStability, target.envStability, harmonyBonus * 0.6);
    st.resourceVitality = pull(st.resourceVitality, target.resourceVitality, (st.dreamEnergy - 50) * 0.12);
    st.wildlifeActivity = pull(st.wildlifeActivity, target.wildlifeActivity * pMod.wildlifeActivity, phaseShift * 0.8);
    st.phenomenonTendency = pull(st.phenomenonTendency, target.phenomenonTendency, (st.magicActivity - 50) * 0.22);
    st.signature = pull(st.signature, target.signature, phaseShift + (st.restored ? 4 : 0));
    st.lastUpdatedTick = tick;
  }
}

/**
 * Immediate ecological bloom when a region is formally restored on normal return (Section 48).
 */
export function applyRegionRestoration(ecologyList, areaId, g) {
  const st = ecologyList?.[areaId];
  const prof = REGION_PROFILES[areaId];
  if (!st || !prof) return null;
  st.restored = true;
  st.dreamEnergy = clampEco(Math.max(st.dreamEnergy + ECOLOGY_BOUNDS.restoredBonus, prof.restoredTarget.dreamEnergy - 4));
  st.magicActivity = clampEco(Math.max(st.magicActivity + 22, prof.restoredTarget.magicActivity - 4));
  st.envStability = clampEco(Math.max(st.envStability + 24, prof.restoredTarget.envStability - 4));
  st.resourceVitality = clampEco(Math.max(st.resourceVitality + 18, prof.restoredTarget.resourceVitality - 4));
  st.wildlifeActivity = clampEco(Math.max(st.wildlifeActivity + 20, prof.restoredTarget.wildlifeActivity - 4));
  st.phenomenonTendency = clampEco(Math.max(st.phenomenonTendency + 20, prof.restoredTarget.phenomenonTendency - 4));
  st.signature = clampEco(prof.restoredTarget.signature);
  st.lastUpdatedTick = g?.tick || st.lastUpdatedTick;

  // Propagate gentle dream wave to directly connected regions
  for (const nbId of prof.links) {
    const nb = ecologyList[nbId];
    if (nb) {
      nb.dreamEnergy = clampEco(nb.dreamEnergy + 8);
      nb.magicActivity = clampEco(nb.magicActivity + 5);
    }
  }
  return st;
}

/**
 * Friendly Japanese descriptive summary for UI integration (Section 60).
 */
export function describeRegionEcology(ecologyState, phase = 0) {
  if (!ecologyState) return null;
  const prof = REGION_PROFILES[ecologyState.id];
  if (!prof) return null;
  const pKey = phase === 2 ? 'night' : phase === 1 ? 'evening' : 'day';
  const energyLabel =
    ecologyState.dreamEnergy >= 80 ? '豊かに巡っている'
    : ecologyState.dreamEnergy >= 60 ? '穏やかに満ちている'
    : ecologyState.dreamEnergy >= 42 ? '静かに揺らいでいる'
    : '微かに眠っている';
  const wildLabel =
    ecologyState.wildlifeActivity >= 75 ? '活発に集っている'
    : ecologyState.wildlifeActivity >= 50 ? '気ままに過ごしている'
    : '木陰や奥で静かに休んでいる';
  const resourceLabel =
    ecologyState.resourceVitality >= 75 ? 'きらめきが豊か'
    : ecologyState.resourceVitality >= 52 ? '穏やかに息づいている'
    : '静かに力を蓄えている';

  return {
    areaName: prof.name,
    atmosphere: prof.atmosphere[pKey],
    signatureLabel: prof.signatureLabel,
    signatureValue: Math.round(ecologyState.signature),
    energyLabel,
    wildLabel,
    resourceLabel,
    dreamEnergy: Math.round(ecologyState.dreamEnergy),
    magicActivity: Math.round(ecologyState.magicActivity),
    restored: ecologyState.restored,
  };
}

/* ==========================================================================
   LIGHTWEIGHT WILDLIFE TOIMEL AGENTS (Expedition Visual Life)
   Strictly non-combat, non-capturable, separate from formal research unlock.
   ========================================================================== */

const WILD_ACTIONS = ['roam', 'rest', 'observe', 'react_env', 'social'];
const WILD_ACTION_TEXT = {
  roam: 'あたりを気ままに巡っている',
  rest: '心地よさそうにひと休みしている',
  observe: 'ティティたちの様子をそっと眺めている',
  react_env: '地域の夢の光にうっとり反応している',
  social: '近くの仲間と寄り添って挨拶している',
};

export class WildlifeController {
  constructor() {
    this.areaId = null;
    this.agents = [];
    this._seq = 0;
  }

  clear() {
    this.areaId = null;
    this.agents = [];
  }

  /**
   * Populate 1..3 lightweight wildlife agents appropriate for the active region & phase.
   */
  spawnForRegion(areaId, ecologyState, phase = 0, rng = null) {
    this.areaId = areaId;
    this.agents = [];
    const prof = REGION_PROFILES[areaId];
    if (!prof) return this.agents;

    const localRng = rng || new SeededRandom(hashString(`wild:${areaId}:${phase}`));
    const actLevel = ecologyState?.wildlifeActivity ?? 50;
    const count = Math.min(
      SIM_LIMITS.maxWildlifeAgents,
      ecologyState?.restored ? 3 : actLevel >= 58 ? 2 : 1
    );

    const pool = prof.wildlifePool.filter((id) => species[id]);
    const zone = prof.roamZone;

    for (let i = 0; i < count; i++) {
      const spId = pool[i % pool.length];
      const sp = species[spId];
      const x = localRng.range(zone.minX + 30, zone.maxX - 30);
      const y = localRng.range(zone.minY + 25, zone.maxY - 25);
      this.agents.push({
        id: `wild_${areaId}_${++this._seq}`,
        speciesId: spId,
        name: sp.name,
        skill: sp.skill,
        attr: sp.attr,
        x, y,
        tx: x, ty: y,
        facing: localRng.next() < 0.5 ? -1 : 1,
        action: i === 0 ? 'observe' : 'roam',
        actionUntil: 4 + localRng.range(1, 4),
        greeted: false,
        mood: 'calm',
        moodUntil: 0,
        phaseOffset: localRng.range(0, Math.PI * 2),
      });
    }
    return this.agents;
  }

  step(dtSec, simTime, ecologyState, rng) {
    if (!this.agents.length || this.areaId === null) return;
    const prof = REGION_PROFILES[this.areaId];
    if (!prof) return;
    const zone = prof.roamZone;

    for (const w of this.agents) {
      if (w.moodUntil > 0 && simTime >= w.moodUntil) {
        w.mood = 'calm';
        w.moodUntil = 0;
      }
      if (simTime >= w.actionUntil) {
        const nextAct = rng.pick(WILD_ACTIONS);
        w.action = nextAct;
        w.actionUntil = simTime + rng.range(4.5, 8.5);
        if (nextAct === 'roam' || nextAct === 'react_env') {
          w.tx = rng.range(zone.minX + 24, zone.maxX - 24);
          w.ty = rng.range(zone.minY + 20, zone.maxY - 20);
        } else if (nextAct === 'social' && this.agents.length > 1) {
          const other = this.agents.find((o) => o.id !== w.id);
          if (other) {
            w.tx = Math.min(zone.maxX - 20, Math.max(zone.minX + 20, other.x + (w.x < other.x ? -42 : 42)));
            w.ty = other.y;
          }
        }
      }

      if (w.action === 'roam' || w.action === 'social' || w.action === 'react_env') {
        const dx = w.tx - w.x;
        const dy = w.ty - w.y;
        const d = Math.hypot(dx, dy);
        if (d > 5) {
          const spd = w.skill === '飛行' ? 38 : 26;
          w.x += (dx / d) * spd * dtSec;
          w.y += (dy / d) * spd * dtSec;
          w.facing = dx < 0 ? -1 : 1;
        }
      }
    }
  }

  /**
   * Non-combat player interaction with a wildlife Toimel (observe / greet / partner echo).
   * Strictly visual & memory-recording; never captures or grants formal loot/progress.
   */
  interact(wildId, partyPets, simTime) {
    const w = this.agents.find((a) => a.id === wildId);
    if (!w) return null;
    w.greeted = true;
    w.mood = 'happy';
    w.moodUntil = simTime + 6.0;
    w.action = 'observe';
    w.actionUntil = simTime + 5.0;

    const leader = partyPets?.[0];
    const leaderSp = leader ? species[leader.id] : null;
    const sameAttr = leaderSp && leaderSp.attr === w.attr;
    const text = sameAttr
      ? `野生の${w.name}が、同じ${w.attr}の気配を持つ${leader.name}へ嬉しそうに挨拶を返した！`
      : leader
        ? `野生の${w.name}が${leader.name}と見つめ合い、${w.skill}の小さな光を見せてくれた。`
        : `野生の${w.name}がこちらに気づき、穏やかに微笑むように揺れている。`;

    return {
      wild: w,
      text,
      actionLabel: WILD_ACTION_TEXT[w.action] || '穏やかに過ごしている',
      sameAttr,
    };
  }
}
