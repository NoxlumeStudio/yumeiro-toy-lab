/* ==========================================================================
   YUMEIRO TOY LAB Ver.3.0.1 — Magic Phenomenon System & Emergent Chain Engine
   Fixes YTL-003 (role-based participant social updates, invariant to neighbor
   array order, zero double-credit on same causal chain), phenomenon saturation
   (balanced pacing & memorable persistent events), and YTL-006 (region × party
   skill coupling).
   ========================================================================== */

import { species } from '../data.mjs';
import { SIM_LIMITS, SOCIAL_CONFIG, PHENOMENON_CONFIG } from './simulation-config.mjs';
import { recordMemory, addExperience } from './agent-memory.mjs';
import { setEmotionImpulse } from './agent-needs.mjs';
import {
  recordPersistentEvent,
  recordCausalOriginEvent,
  findPersistentEventRaw,
} from './simulation-events.mjs';

export const PHENOMENON_DEFS = {
  // ---- Workshop Resonant Phenomena (Emergent from Toimel skills & lab objects) ----
  lab_starlight: {
    id: 'lab_starlight',
    name: '工房の星粒めぐり',
    scope: 'lab',
    durationSec: 11,
    cooldownSec: 76,
    radius: 260,
    particleKind: 'starlight',
    lightColor: 'rgba(255, 224, 150, 0.24)',
    triggerActions: ['skill_glow', 'observe_dome', 'explore_spot'],
    synergySkills: ['発光', '夢占い'],
    soundCue: 'slot',
    desc: '光に反応した星粒が工房のあちこちへ舞い広がった。',
  },
  lab_harmony: {
    id: 'lab_harmony',
    name: 'オルゴールの共鳴音',
    scope: 'lab',
    durationSec: 12,
    cooldownSec: 82,
    radius: 280,
    particleKind: 'notes',
    lightColor: 'rgba(232, 180, 245, 0.22)',
    triggerActions: ['skill_sing', 'play_toy'],
    synergySkills: ['歌唱', '夢占い'],
    soundCue: 'care',
    desc: 'やさしい歌声とオルゴールが響き合い、音の粒が浮かび上がった。',
  },
  lab_crystal_glow: {
    id: 'lab_crystal_glow',
    name: '宝石のやさしい光輪',
    scope: 'lab',
    durationSec: 11,
    cooldownSec: 86,
    radius: 250,
    particleKind: 'crystal',
    lightColor: 'rgba(150, 232, 235, 0.24)',
    triggerActions: ['skill_magic', 'skill_divine', 'inspect_object'],
    synergySkills: ['魔法操作', '発光', '夢占い'],
    soundCue: 'magic',
    desc: '魔法装置と宝石皿が共鳴し、淡いプリズムの光輪が生まれた。',
  },
  lab_dream_mist: {
    id: 'lab_dream_mist',
    name: 'ゆめいろの微光',
    scope: 'lab',
    durationSec: 10,
    cooldownSec: 92,
    radius: 260,
    particleKind: 'dream',
    lightColor: 'rgba(246, 178, 214, 0.22)',
    triggerActions: ['social_play', 'social_greet', 'co_rest', 'skill_fly'],
    synergySkills: ['飛行', '歌唱', '水泳'],
    soundCue: 'slot',
    desc: '仲間たちの穏やかな気配に呼応して、淡い夢色の光が漂った。',
  },

  // ---- 6-Region Signature Phenomena ----
  pollen_glimmer: {
    id: 'pollen_glimmer',
    name: '砂糖花の花粉きらめき',
    scope: 'region',
    areaIds: [0],
    preferredSkills: ['嗅覚', '発光', '歌唱'],
    minMagic: 35,
    durationSec: 14,
    cooldownSec: 26,
    particleKind: 'pollen',
    lightColor: 'rgba(255, 214, 176, 0.22)',
    desc: '砂糖花から甘い金色の花粉がふわりと舞い上がっている。',
  },
  starfall: {
    id: 'starfall',
    name: '星降りのきらめき',
    scope: 'region',
    areaIds: [0, 1, 5],
    preferredSkills: ['発光', '夢占い', '飛行'],
    minMagic: 45,
    durationSec: 15,
    cooldownSec: 30,
    particleKind: 'starlight',
    lightColor: 'rgba(255, 236, 170, 0.22)',
    desc: '淡い星屑がゆっくりと空から降りそそいでいる。',
  },
  cloud_rainbow: {
    id: 'cloud_rainbow',
    name: 'マシュマロの虹',
    scope: 'region',
    areaIds: [1],
    preferredSkills: ['飛行', '発光', '歌唱'],
    minMagic: 40,
    durationSec: 16,
    cooldownSec: 28,
    particleKind: 'rainbow',
    lightColor: 'rgba(255, 215, 240, 0.20)',
    desc: '雲海の上にやわらかな七色の光の弧が浮かんでいる。',
  },
  crystal_resonance: {
    id: 'crystal_resonance',
    name: '結晶柱の共鳴光',
    scope: 'region',
    areaIds: [2],
    preferredSkills: ['発光', '魔法操作', '怪力'],
    minMagic: 42,
    durationSec: 15,
    cooldownSec: 28,
    particleKind: 'crystal',
    lightColor: 'rgba(130, 224, 255, 0.24)',
    desc: '洞窟の結晶同士が光の波紋を響かせ合っている。',
  },
  singing_bubbles: {
    id: 'singing_bubbles',
    name: '歌うソーダの泡',
    scope: 'region',
    areaIds: [3],
    preferredSkills: ['水泳', '歌唱', '魔法操作'],
    minMagic: 40,
    durationSec: 15,
    cooldownSec: 26,
    particleKind: 'bubble',
    lightColor: 'rgba(130, 242, 228, 0.22)',
    desc: '真珠色の泡が小さな音色を奏でながら水面へ浮かび上がる。',
  },
  moonlight_bloom: {
    id: 'moonlight_bloom',
    name: '月光花の開花光',
    scope: 'region',
    areaIds: [4],
    preferredSkills: ['夢占い', '発光', '嗅覚'],
    minMagic: 40,
    durationSec: 16,
    cooldownSec: 28,
    particleKind: 'moon',
    lightColor: 'rgba(196, 186, 255, 0.26)',
    desc: '銀色の月光花が一斉にほころび、記憶の光を放っている。',
  },
  dream_carousel: {
    id: 'dream_carousel',
    name: '遊園地の星屑めぐり',
    scope: 'region',
    areaIds: [5],
    preferredSkills: ['魔法操作', '歌唱', '怪力', '夢占い'],
    minMagic: 38,
    durationSec: 16,
    cooldownSec: 28,
    particleKind: 'starlight',
    lightColor: 'rgba(255, 198, 232, 0.24)',
    desc: '回転木馬と古い電飾から温かい夢の星屑が巡り出している。',
  },
  dream_halo: {
    id: 'dream_halo',
    name: '夢の光輪',
    scope: 'region',
    areaIds: [2, 3, 4],
    preferredSkills: ['夢占い', '魔法操作', '発光'],
    minMagic: 55,
    durationSec: 14,
    cooldownSec: 32,
    particleKind: 'dream',
    lightColor: 'rgba(235, 196, 255, 0.24)',
    desc: '夢エネルギーが共鳴し、淡い光輪が空気に描かれている。',
  },
};

export class MagicPhenomenonManager {
  constructor() {
    this.active = [];
    this.cooldowns = new Map(); // defId -> simTime
    this.lastLabPhenomenonAt = -999;
    this.lastMemorableLabAt = -999;
    this._seq = 0;
  }

  clearScope(scope) {
    this.active = this.active.filter((p) => p.scope !== scope);
  }

  clearAll() {
    this.active = [];
    this.cooldowns.clear();
    this.lastLabPhenomenonAt = -999;
    this.lastMemorableLabAt = -999;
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
      participantRoles = [],
      initiatorUid = null,
      skills = [],
      causeEventId = null,
      chainId = null,
      chainDepth = 0,
      force = false,
      eventBus = null,
      descOverride = null,
    } = opts;

    if (!force) {
      const sameScope = this.active.filter((p) => p.scope === def.scope);
      if (sameScope.length >= SIM_LIMITS.maxActivePhenomena) return null;
      if (this.active.some((p) => p.defId === defId)) return null;
      if ((this.cooldowns.get(defId) || 0) > simTime) return null;
      if (def.scope === 'lab' && simTime - this.lastLabPhenomenonAt < PHENOMENON_CONFIG.globalLabCooldownSec) {
        return null;
      }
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
      desc: descOverride || def.desc,
      soundCue: def.soundCue || null,
      startedAt: simTime,
      endsAt: simTime + def.durationSec,
      initiatorUid,
      participants: new Set(participants),
      participantRoles: Array.isArray(participantRoles) ? participantRoles.slice() : [],
      skills: Array.isArray(skills) ? [...new Set(skills)] : [],
      causeEventId: causeEventId || null,
      chainId: chainId || `phch_${this._seq}`,
      chainDepth,
    };

    this.active.push(ph);
    this.cooldowns.set(defId, simTime + def.cooldownSec);
    if (def.scope === 'lab') {
      this.lastLabPhenomenonAt = simTime;
    }

    eventBus?.emit(
      'phenomenon:started',
      {
        id: ph.id,
        defId: ph.defId,
        name: ph.name,
        scope: ph.scope,
        areaId,
        x, y,
        desc: ph.desc,
        soundCue: ph.soundCue,
        initiatorUid: ph.initiatorUid,
        participantRoles: ph.participantRoles,
        skills: ph.skills,
      },
      {
        source: 'magic-phenomena',
        agents: [...ph.participants],
        simTime,
        chainId: ph.chainId,
        causeEventId: ph.causeEventId,
        chainDepth: chainDepth + 1,
        dedupKey: `phenstart:${defId}`,
        dedupWindowSec: 8,
      }
    );

    return ph;
  }

  /**
   * Role-based Emergent Workshop Trigger (Fixes YTL-003 & Phenomenon Saturation).
   * Assigns explicit roles (initiator / partner / co_participant / observer) from the actual
   * triggering event — strictly independent of the order of `agents`!
   * Prevents double-crediting pairs already updated in the same causal `chainId`.
   */
  maybeTriggerFromLabEvent(event, agents, simTime, rng, eventBus, gameState, socialGraph, petsByUid, onDirty) {
    if (!event || event.chainDepth >= SIM_LIMITS.maxChainDepth) return null;
    if (simTime - this.lastLabPhenomenonAt < PHENOMENON_CONFIG.globalLabCooldownSec) return null;

    const actionType =
      event.payload?.actionType ||
      (event.type === 'social:completed'
        ? (event.payload?.kind === 'rest' ? 'co_rest' : event.payload?.kind === 'greet' ? 'social_greet' : 'social_play')
        : '');
    if (!actionType) return null;

    const matchingDefs = Object.values(PHENOMENON_DEFS).filter(
      (d) => d.scope === 'lab' && d.triggerActions?.includes(actionType) && (this.cooldowns.get(d.id) || 0) <= simTime
    );
    if (!matchingDefs.length) return null;

    const x = event.payload?.x ?? 480;
    const y = event.payload?.y ?? 350;

    // Identify true initiator & partner from triggering event payload (never by agents array order!)
    const initiatorUid = Number.isInteger(event.payload?.uid)
      ? event.payload.uid
      : Number.isInteger(event.payload?.uidA)
        ? event.payload.uidA
        : (Array.isArray(event.agents) && Number.isInteger(event.agents[0]) ? event.agents[0] : null);
    const directPartnerUid = Number.isInteger(event.payload?.partnerUid)
      ? event.payload.partnerUid
      : Number.isInteger(event.payload?.uidB)
        ? event.payload.uidB
        : null;

    // Sort nearby agents deterministically by distance then UID so outcome is strictly order-invariant!
    const nearby = agents
      .filter((a) => Math.hypot(a.x - x, a.y - y) <= 230 || a.uid === initiatorUid || a.uid === directPartnerUid)
      .slice()
      .sort((a, b) => {
        const ra = a.uid === initiatorUid ? 0 : a.uid === directPartnerUid ? 1 : 2;
        const rb = b.uid === initiatorUid ? 0 : b.uid === directPartnerUid ? 1 : 2;
        if (ra !== rb) return ra - rb;
        const da = Math.hypot(a.x - x, a.y - y);
        const db = Math.hypot(b.x - x, b.y - y);
        if (Math.abs(da - db) > 1) return da - db;
        return a.uid - b.uid;
      });

    const def = rng.pick(matchingDefs);
    const hasSkillSynergy = nearby.some((a) => def.synergySkills?.includes(species[a.speciesId]?.skill));
    const prob =
      (nearby.length >= 2 ? PHENOMENON_CONFIG.labBaseProbGroup : PHENOMENON_CONFIG.labBaseProbSolo) +
      (hasSkillSynergy ? PHENOMENON_CONFIG.labSynergyBonus : 0);

    if (rng.next() > prob) return null;

    const group = nearby.slice(0, SIM_LIMITS.maxGroupSize);
    const participantRoles = group.map((a) => {
      const spSkill = species[a.speciesId]?.skill || '';
      let role = 'observer';
      if (a.uid === initiatorUid) role = 'initiator';
      else if (a.uid === directPartnerUid) role = 'partner';
      else if (def.synergySkills?.includes(spSkill)) role = 'co_participant';
      return {
        uid: a.uid,
        speciesId: a.speciesId,
        name: petsByUid?.get(a.uid)?.name || a.name || '',
        role,
        skill: spSkill,
      };
    });

    const skillsInvolved = [...new Set(participantRoles.filter((p) => p.role !== 'observer' && p.skill).map((p) => p.skill))];

    const ph = this.spawn(def.id, {
      simTime,
      x,
      y,
      initiatorUid,
      participants: group.map((a) => a.uid),
      participantRoles,
      skills: skillsInvolved,
      causeEventId: event.causeEventId || event.id || null,
      chainId: event.chainId,
      chainDepth: event.chainDepth + 1,
      eventBus,
    });

    if (ph && group.length > 0) {
      const day = gameState ? 1 + Math.floor((gameState.tick || 0) / 3) : 1;
      const phase = gameState ? (gameState.tick || 0) % 3 : 0;

      // Record persistent emergent phenomenon event when memorable (multi-agent or cooled down)
      let persistentEv = null;
      const isMemorable =
        group.length >= 2 &&
        simTime - this.lastMemorableLabAt >= PHENOMENON_CONFIG.memorableEventCooldownSec;
      if (gameState?.sim?.events && isMemorable) {
        this.lastMemorableLabAt = simTime;
        const initName = participantRoles.find((r) => r.role === 'initiator')?.name || participantRoles[0]?.name || '仲間たち';

        // YTL-004 (Ver.3.0.2 Section 08): preserve causal origin for persistent emergent phenomena.
        // If event.causeEventId already exists in the persistent ledger/archive, link it directly;
        // otherwise, if triggered by a real short-term action, persist a compact causal:action_origin
        // record in the lightweight archive so causality is always resolvable (never fabricating causes
        // for genuinely spontaneous phenomena).
        let resolvedCauseId = null;
        let causeKind = 'spontaneous';
        if (event.causeEventId && findPersistentEventRaw(gameState.sim.events, event.causeEventId)) {
          resolvedCauseId = event.causeEventId;
          causeKind = 'persistent_event';
        } else if (actionType) {
          const originParticipants = participantRoles
            .filter((r) => r.role === 'initiator' || r.role === 'partner' || r.role === 'co_participant')
            .map(({ uid, speciesId, name, role }) => ({ uid, speciesId, name, role }));
          const originEv = recordCausalOriginEvent(
            gameState.sim.events,
            {
              actionType,
              sourceEventType: event.type || 'agent:action_start',
              sourceEventId: event.id || null,
              label: event.payload?.label || null,
              day,
              phase,
              simTime: Number.isFinite(event.simTime) ? event.simTime : simTime,
              scope: 'lab',
              objectId: event.payload?.objectId || null,
              initiatorUid,
              participants: originParticipants.length
                ? originParticipants
                : participantRoles.slice(0, 2).map(({ uid, speciesId, name, role }) => ({ uid, speciesId, name, role })),
              skills: skillsInvolved,
              chainId: ph.chainId,
              summary: `${initName}の行動（${actionType}）が工房の共鳴のきっかけになった`,
            },
            gameState.sim.seed,
            gameState
          );
          if (originEv) {
            resolvedCauseId = originEv.eventId;
            causeKind = 'action_origin';
          }
        }

        persistentEv = recordPersistentEvent(
          gameState.sim.events,
          {
            type: 'phenomenon:lab',
            day,
            phase,
            simTime,
            scope: 'lab',
            objectId: event.payload?.objectId || null,
            phenomenonId: def.id,
            initiatorUid,
            participants: participantRoles.map(({ uid, speciesId, name, role }) => ({ uid, speciesId, name, role })),
            skills: skillsInvolved,
            causeEventId: resolvedCauseId,
            causeKind,
            chainId: ph.chainId,
            outcome: { phenomenonName: def.name, triggerAction: actionType, groupSize: group.length },
            importance: group.length >= 3 || hasSkillSynergy ? 4 : 3,
            tags: ['phenomenon', 'lab', def.id],
            summary: `${initName}たちの気配が共鳴し、工房で「${def.name}」がきらめいた`,
          },
          gameState.sim.seed,
          gameState
        );
      }

      const initiatorAgent = group.find((a) => a.uid === initiatorUid) || group[0];

      for (const a of group) {
        const pInfo = participantRoles.find((r) => r.uid === a.uid);
        const role = pInfo?.role || 'observer';
        setEmotionImpulse(a, role === 'observer' ? 'curious' : 'excited', simTime, 5.5);
        addExperience(a.experience, 'phenomena', def.id, 1);

        // Choose meaningful companion reference (initiator or partner, never random array[0]!)
        const refCompanion =
          a.uid !== initiatorAgent.uid
            ? initiatorAgent
            : group.find((o) => o.uid === directPartnerUid) || group.find((o) => o.uid !== a.uid) || null;

        recordMemory(a.memory, {
          kind: isMemorable && role !== 'observer' ? 'rare_phenomenon' : 'phenomenon',
          day,
          phase,
          phenomenonId: def.id,
          otherUid: refCompanion ? refCompanion.uid : null,
          otherName: refCompanion ? (petsByUid?.get(refCompanion.uid)?.name || '') : '',
          eventId: persistentEv?.eventId || null,
          role,
          skill: pInfo?.skill || null,
          importance: isMemorable && role !== 'observer' ? 4 : 2,
          mood: 'excited',
        });
      }

      // Role-based social updates (YTL-003):
      // Update initiator <-> partner / co_participants / observers using explicit role weights,
      // and skip any pair already credited in `ph.chainId` (eliminates social->phenomenon double-credit!).
      if (group.length >= 2 && socialGraph && petsByUid && initiatorAgent) {
        const initPet = petsByUid.get(initiatorAgent.uid);
        if (initPet) {
          for (const other of group) {
            if (other.uid === initiatorAgent.uid) continue;
            const otherPet = petsByUid.get(other.uid);
            if (!otherPet) continue;
            const otherRole = participantRoles.find((r) => r.uid === other.uid)?.role || 'observer';
            const roleWeight = SOCIAL_CONFIG.phenomenonRoleWeights[otherRole] ?? 0.25;
            socialGraph.recordInteraction(
              initPet,
              initiatorAgent.personality,
              otherPet,
              other.personality,
              'phenomenon',
              gameState?.tick || 0,
              { chainId: ph.chainId, roleWeight }
            );
          }
        }
      }
      if (onDirty) onDirty();
    }
    return ph;
  }

  /**
   * Periodic check for Region-Specific Magic Phenomena during expedition (YTL-006).
   * Couples accompanying party skills (all members, not leader-only) with regional ecology.
   */
  maybeTriggerForRegion(areaId, ecologyState, phase, simTime, rng, eventBus, partyPets = [], opts = {}) {
    if (!ecologyState) return null;
    const candidates = Object.values(PHENOMENON_DEFS).filter(
      (d) =>
        d.scope === 'region' &&
        d.areaIds?.includes(areaId) &&
        ecologyState.magicActivity >= (d.minMagic || 30) &&
        (this.cooldowns.get(d.id) || 0) <= simTime
    );
    if (!candidates.length) return null;

    // Evaluate ALL accompanying party pets for skill resonance with region phenomena
    const partySkills = (partyPets || []).map((p) => ({
      uid: p.uid,
      speciesId: p.id,
      name: p.name,
      skill: species[p.id]?.skill || '',
    }));

    const matchingSkillCandidates = candidates.filter((c) =>
      partySkills.some((ps) => c.preferredSkills?.includes(ps.skill))
    );
    const hasPartySkillMatch = matchingSkillCandidates.length > 0;

    const baseProb =
      0.18 +
      (ecologyState.phenomenonTendency / 100) * 0.30 +
      (ecologyState.restored ? 0.14 : 0) +
      (hasPartySkillMatch ? 0.16 : 0);

    if (!opts.force && rng.next() > baseProb) return null;

    let chosen = hasPartySkillMatch && rng.next() < 0.72
      ? rng.pick(matchingSkillCandidates)
      : rng.pick(candidates);
    if (areaId === 4 && phase === 2 && candidates.some((c) => c.id === 'moonlight_bloom')) {
      chosen = PHENOMENON_DEFS.moonlight_bloom;
    }

    const resonantPets = partySkills.filter((ps) => chosen.preferredSkills?.includes(ps.skill));
    const initiator = resonantPets[0] || partySkills[0] || null;
    const participantRoles = partySkills.map((ps) => ({
      uid: ps.uid,
      speciesId: ps.speciesId,
      name: ps.name,
      role: initiator && ps.uid === initiator.uid && resonantPets.length > 0
        ? 'initiator'
        : chosen.preferredSkills?.includes(ps.skill)
          ? 'co_participant'
          : 'observer',
    }));

    const descOverride = resonantPets.length
      ? `${resonantPets.map((r) => r.name).join('と')}の${[...new Set(resonantPets.map((r) => r.skill))].join('・')}に呼応して、${chosen.desc}`
      : chosen.desc;

    const ph = this.spawn(chosen.id, {
      simTime,
      x: rng.range(160, 520),
      y: rng.range(150, 340),
      areaId,
      initiatorUid: initiator?.uid ?? null,
      participants: partySkills.map((p) => p.uid),
      participantRoles,
      skills: [...new Set(resonantPets.map((r) => r.skill))],
      descOverride,
      force: Boolean(opts.force),
      eventBus,
    });

    if (ph) {
      ecologyState.observedPhenomenaCount = (ecologyState.observedPhenomenaCount || 0) + 1;
    }
    return ph;
  }
}
