/* ==========================================================================
   YUMEIRO TOY LAB Ver.3.0 — Episodic Memory, Experience & Story Data Model
   Stores structured memories (important + recent), aggregated experience,
   and generates concise natural Japanese recollections on demand.
   ========================================================================== */

import { areas, species, toys, materials, contests } from '../data.mjs';
import { SIM_LIMITS, UTILITY_WEIGHTS } from './simulation-config.mjs';

export const IMPORTANT_MEMORY_KINDS = new Set([
  'awaken',
  'first_area',
  'area_restored',
  'evolve',
  'fusion_birth',
  'first_friend',
  'contest_win',
  'rare_phenomenon',
  'toy_found',
]);

export function createPetMemoryStore() {
  return {
    important: [], // High-priority protected milestones
    recent: [],    // Rolling recent episodes
  };
}

export function createPetExperienceStore() {
  return {
    objects: {},    // envObjectId -> count
    actions: {},    // actionType -> count
    areas: {},      // areaId -> visit count
    friends: {},    // otherUid -> count
    phenomena: {},  // phenomenonId -> count
    titiCount: 0,
  };
}

export function sanitizeMemoryStore(raw) {
  const store = createPetMemoryStore();
  if (!raw || typeof raw !== 'object') return store;
  const cleanEntry = (m) => {
    if (!m || typeof m !== 'object' || typeof m.kind !== 'string') return null;
    return {
      kind: m.kind,
      day: Math.max(1, Math.floor(Number(m.day) || 1)),
      phase: Math.min(2, Math.max(0, Math.floor(Number(m.phase) || 0))),
      importance: Math.min(5, Math.max(1, Math.floor(Number(m.importance) || 1))),
      mood: typeof m.mood === 'string' ? m.mood : 'calm',
      otherUid: Number.isInteger(m.otherUid) ? m.otherUid : null,
      otherName: typeof m.otherName === 'string' ? m.otherName.slice(0, 20) : '',
      areaId: Number.isInteger(m.areaId) ? m.areaId : null,
      objectId: typeof m.objectId === 'string' ? m.objectId : null,
      phenomenonId: typeof m.phenomenonId === 'string' ? m.phenomenonId : null,
      extra: typeof m.extra === 'string' ? m.extra.slice(0, 40) : '',
    };
  };
  if (Array.isArray(raw.important)) {
    store.important = raw.important.map(cleanEntry).filter(Boolean).slice(-SIM_LIMITS.maxImportantMemories);
  }
  if (Array.isArray(raw.recent)) {
    store.recent = raw.recent.map(cleanEntry).filter(Boolean).slice(-SIM_LIMITS.maxRecentMemories);
  }
  return store;
}

export function sanitizeExperienceStore(raw) {
  const exp = createPetExperienceStore();
  if (!raw || typeof raw !== 'object') return exp;
  const copyMap = (src) => {
    const out = {};
    if (!src || typeof src !== 'object') return out;
    const entries = Object.entries(src)
      .filter(([, v]) => Number.isFinite(Number(v)) && Number(v) > 0)
      .sort((a, b) => Number(b[1]) - Number(a[1]))
      .slice(0, SIM_LIMITS.maxExperienceEntries);
    for (const [k, v] of entries) out[k] = Math.min(999, Math.floor(Number(v)));
    return out;
  };
  exp.objects = copyMap(raw.objects);
  exp.actions = copyMap(raw.actions);
  exp.areas = copyMap(raw.areas);
  exp.friends = copyMap(raw.friends);
  exp.phenomena = copyMap(raw.phenomena);
  exp.titiCount = Math.max(0, Math.min(999, Math.floor(Number(raw.titiCount) || 0)));
  return exp;
}

/**
 * Record a structured episodic memory with deduplication and capacity control.
 * Important memories are never displaced by high-frequency everyday actions.
 */
export function recordMemory(memStore, entry) {
  if (!memStore || !entry?.kind) return false;
  const item = {
    kind: entry.kind,
    day: Math.max(1, Math.floor(Number(entry.day) || 1)),
    phase: Math.min(2, Math.max(0, Math.floor(Number(entry.phase) || 0))),
    importance: Math.min(5, Math.max(1, Math.floor(Number(entry.importance) || (IMPORTANT_MEMORY_KINDS.has(entry.kind) ? 4 : 2)))),
    mood: entry.mood || 'calm',
    otherUid: Number.isInteger(entry.otherUid) ? entry.otherUid : null,
    otherName: typeof entry.otherName === 'string' ? entry.otherName.slice(0, 20) : '',
    areaId: Number.isInteger(entry.areaId) ? entry.areaId : null,
    objectId: typeof entry.objectId === 'string' ? entry.objectId : null,
    phenomenonId: typeof entry.phenomenonId === 'string' ? entry.phenomenonId : null,
    extra: typeof entry.extra === 'string' ? entry.extra.slice(0, 40) : '',
  };

  const isImportant = IMPORTANT_MEMORY_KINDS.has(item.kind) || item.importance >= 4;
  const targetList = isImportant ? memStore.important : memStore.recent;

  // Deduplication: avoid identical milestones or back-to-back duplicate recent events
  const sameKey = (a, b) =>
    a.kind === b.kind &&
    a.otherUid === b.otherUid &&
    a.areaId === b.areaId &&
    a.objectId === b.objectId &&
    a.phenomenonId === b.phenomenonId &&
    a.extra === b.extra;

  if (isImportant) {
    // Unique milestones like awaken / first_area / first_friend / area_restored are stored once
    if (['awaken', 'first_area', 'first_friend', 'area_restored', 'fusion_birth'].includes(item.kind)) {
      if (targetList.some((m) => sameKey(m, item))) return false;
    } else if (targetList.length && sameKey(targetList[targetList.length - 1], item) && targetList[targetList.length - 1].day === item.day) {
      return false;
    }
    targetList.push(item);
    if (targetList.length > SIM_LIMITS.maxImportantMemories) {
      // Drop lowest-importance oldest item while keeping awaken/fusion_birth pinned
      let dropIdx = targetList.findIndex((m) => m.kind !== 'awaken' && m.kind !== 'fusion_birth');
      if (dropIdx < 0) dropIdx = 0;
      targetList.splice(dropIdx, 1);
    }
  } else {
    // Recent rolling history: collapse duplicate within the last 3 items
    const tail = targetList.slice(-3);
    if (tail.some((m) => sameKey(m, item))) return false;
    targetList.push(item);
    if (targetList.length > SIM_LIMITS.maxRecentMemories) {
      targetList.shift();
    }
  }
  return true;
}

/**
 * Increment long-term experience counters (drives favorites & bounded AI preference).
 */
export function addExperience(expStore, category, key, amount = 1) {
  if (!expStore || !key) return;
  if (category === 'titi') {
    expStore.titiCount = Math.min(999, (expStore.titiCount || 0) + amount);
    return;
  }
  const bucket = expStore[category];
  if (!bucket) return;
  const k = String(key);
  bucket[k] = Math.min(999, (bucket[k] || 0) + amount);
  const keys = Object.keys(bucket);
  if (keys.length > SIM_LIMITS.maxExperienceEntries) {
    keys.sort((a, b) => bucket[a] - bucket[b]);
    delete bucket[keys[0]];
  }
}

/**
 * Bounded Utility AI preference bonus (0..UTILITY_WEIGHTS.experienceCap)
 * so favorites form naturally without locking the agent into one eternal loop.
 */
export function experienceBias(expStore, category, key) {
  if (!expStore || !key) return 0;
  const count = category === 'titi' ? (expStore.titiCount || 0) : (expStore[category]?.[String(key)] || 0);
  if (count <= 0) return 0;
  // Asymptotic curve saturating smoothly below experienceCap
  return Math.min(UTILITY_WEIGHTS.experienceCap, (count / (count + 8)) * UTILITY_WEIGHTS.experienceCap);
}

/**
 * Summarize favorite object, favorite action, and top companion from experience.
 */
export function deriveFavorites(expStore, objectNameMap = {}, actionNameMap = {}) {
  const pickTop = (obj) => {
    let bestKey = null, bestVal = 0;
    for (const [k, v] of Object.entries(obj || {})) {
      if (v > bestVal) { bestVal = v; bestKey = k; }
    }
    return bestKey ? { key: bestKey, count: bestVal } : null;
  };
  const topObj = pickTop(expStore?.objects);
  const topAct = pickTop(expStore?.actions);
  return {
    favoriteSpotId: topObj?.key || null,
    favoriteSpotName: topObj ? (objectNameMap[topObj.key] || topObj.key) : 'まだ探し中',
    favoriteActionId: topAct?.key || null,
    favoriteActionName: topAct ? (actionNameMap[topAct.key] || topAct.key) : '気ままに過ごす',
    titiBondingCount: expStore?.titiCount || 0,
  };
}

const OBJECT_LABEL_FALLBACK = {
  belljar: 'ガラスドーム',
  workbench: '研究机',
  cushion: 'ベルベットクッション',
  toyshelf: '玩具棚',
  musicbox: 'オルゴール小箱',
  window_light: 'ステンドグラスの光だまり',
  magic_apparatus: '魔法蒸留装置',
  crystal_dish: '宝石皿',
  lantern: 'ランタンの灯り',
  titi_spot: 'ティティのそば',
};

const PHENOMENON_LABEL_FALLBACK = {
  lab_starlight: '研究所の星粒',
  lab_harmony: 'オルゴールの共鳴音',
  lab_crystal_glow: '宝石のやさしい光輪',
  lab_dream_mist: 'ゆめいろの微光',
  starfall: 'こんぺいとうの星降り',
  pollen_glimmer: '砂糖花の花粉きらめき',
  cloud_rainbow: 'マシュマロの虹',
  crystal_resonance: '結晶柱の共鳴光',
  singing_bubbles: '歌うソーダの泡',
  moonlight_bloom: '月光花の開花光',
  dream_carousel: '遊園地の星屑めぐり',
  dream_halo: '夢の光輪',
};

/**
 * Render a concise, warm Japanese recollection sentence from structured memory data (Section 25).
 */
export function formatMemoryText(mem, petsByUid = null) {
  if (!mem) return '';
  const friendName = (mem.otherUid && petsByUid?.get(mem.otherUid)?.name) || mem.otherName || '仲間';
  const areaName = Number.isInteger(mem.areaId) && areas[mem.areaId] ? areas[mem.areaId].name : '夢の世界';
  const objName = OBJECT_LABEL_FALLBACK[mem.objectId] || mem.objectId || '研究所';
  const phenName = PHENOMENON_LABEL_FALLBACK[mem.phenomenonId] || mem.extra || '不思議な光';
  const dayTag = `${mem.day}日目`;

  switch (mem.kind) {
    case 'awaken':
      return `${dayTag}：魔法研究台で夢を宿して目覚めた`;
    case 'fusion_birth':
      return `${dayTag}：${mem.extra || 'ふたつの夢'}の響きから誕生した`;
    case 'evolve': {
      const sp = species[mem.extra];
      return `${dayTag}：${sp ? sp.name : '新しい姿'}へと進化した`;
    }
    case 'first_area':
      return `${dayTag}：初めて${areaName}を訪れた`;
    case 'area_visit':
      return `${dayTag}：${areaName}を探索した`;
    case 'area_restored':
      return `${dayTag}：${areaName}の環境修復を見届けた`;
    case 'toy_found': {
      const t = toys[mem.extra];
      return `${dayTag}：${areaName}で${t ? t.name : '眠った玩具'}を見つけた`;
    }
    case 'material_found': {
      const mat = materials[mem.extra];
      return `${dayTag}：${areaName}で${mat ? mat.name : '素材'}を集めた`;
    }
    case 'first_friend':
      return `${dayTag}：${friendName}と初めて挨拶を交わした`;
    case 'social_play':
      return `${dayTag}：${friendName}と一緒に楽しく遊んだ`;
    case 'social_rest':
      return `${dayTag}：${friendName}と${objName}のそばで寄り添って休んだ`;
    case 'social_greet':
      return `${dayTag}：${friendName}と仲良くおしゃべりした`;
    case 'titi_interact':
      return `${dayTag}：ティティに呼びかけられて嬉しそうに応えた`;
    case 'training':
      return `${dayTag}：ティティと一緒に${mem.extra || 'お手入れ'}をして過ごした`;
    case 'phenomenon':
    case 'rare_phenomenon':
      return mem.otherUid
        ? `${dayTag}：${friendName}と${phenName}を眺めた`
        : `${dayTag}：${phenName}のきらめきに見とれた`;
    case 'object_interact':
      return `${dayTag}：${objName}で思い思いの時間を過ごした`;
    case 'contest': {
      const c = contests[Number(mem.extra)];
      return `${dayTag}：${c ? c.name : 'コンテスト'}の舞台に参加した`;
    }
    case 'contest_win': {
      const c = contests[Number(mem.extra)];
      return `${dayTag}：${c ? c.name : 'コンテスト'}で入賞して拍手を浴びた`;
    }
    case 'wildlife_meet': {
      const w = species[mem.extra];
      return `${dayTag}：${areaName}で野生の${w ? w.name : 'トイメル'}と心を通わせた`;
    }
    default:
      return `${dayTag}：研究所で穏やかなひとときを過ごした`;
  }
}
