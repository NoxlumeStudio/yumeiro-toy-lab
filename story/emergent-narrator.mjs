import {areas, species} from '../data.mjs';
import {isEmergentSeen} from './story-save.mjs';
import {V32_EMERGENT_EVENTS} from './data/v32-emergent-stories.mjs';

/* ==========================================================================
   VER.3.2 — STAGE 27: DETERMINISTIC EMERGENT NARRATOR
   - Pure local template assembly from real Ver.3.0.2 persistent events,
     causal chains, personality profiles, and relationship records.
   - ZERO external AI / LLM / network calls.
   - ZERO fabrication: never invents phenomena, friendships, or missing history.
   - Archive-safe fallback: if a persistent event only exists in the lightweight
     archive (`status === 'archived'` or `isArchived`), cleanly selects an
     archive-safe template and phrasing without fabricating lost details.
   ========================================================================== */

const PHENOMENON_LABELS = Object.freeze({
  lab_starlight: '星屑の共鳴光',
  lab_harmony: '工房の小さな合唱',
  lab_crystal_glow: '結晶ランプのきらめき',
  lab_dream_mist: 'ゆめいろの微光',
  starfall: '星くずの降り注ぐ時間',
  pollen_glimmer: '砂糖花粉のきらめき',
  cloud_rainbow: '二重の虹の架け橋',
  crystal_resonance: '青晶の共鳴',
  singing_bubbles: '歌う泡の群れ',
  moonlight_bloom: '月光花の一斉開花',
  dream_carousel: '幻の回転木馬の光',
  dream_halo: '夢の光輪'
});

const TRAIT_LEAD_VARIANTS = Object.freeze({
  curiosity: [
    '目をきらきらさせて確かめていた{{actor}}のそばで、思いがけないひと幕が生まれた。',
    '何事にも興味津々な{{actor}}の視線の先で、柔らかな出来事が動き出した。'
  ],
  sociability: [
    'みんなの気配を嬉しそうに感じていた{{actor}}の周りから、温かな輪が広がった。',
    '仲間へ歩み寄る{{actor}}の軽やかな仕草が、場の空気をふわりと明るくした。'
  ],
  activity: [
    '元気いっぱいに工房を巡っていた{{actor}}の弾むリズムが、新しい流れを運んできた。',
    '生き生きと動く{{actor}}の足取りに合わせて、楽しい瞬間が訪れていた。'
  ],
  caution: [
    '周囲を丁寧に確かめていた{{actor}}が、静かで確かな変化にいち早く気づいた。',
    '慎重な歩幅を大切にする{{actor}}だからこそ見つけられた、穏やかな場面だった。'
  ],
  affection: [
    'ティティや仲間のぬくもりに寄り添っていた{{actor}}のそばで、優しい瞬間が芽生えた。',
    '安心した表情で寄り添う{{actor}}の気配が、工房に柔らかな余韻を広げた。'
  ],
  focus: [
    'ひとつのことへじっくり向き合っていた{{actor}}の静かな集中が、小さな実を結んだ。',
    'ぶれない眼差しで見つめ続けた{{actor}}の前に、美しい瞬間が姿を現した。'
  ],
  sensitivity: [
    '空気のわずかな揺らぎを聴き取った{{actor}}が、澄んだ反応を見せてくれた。',
    '細やかな変化を感じ取る{{actor}}の感性が、世界の優しい返事をすくい上げた。'
  ],
  independence: [
    '自分のペースで心地よく過ごしていた{{actor}}が、自由な歩みの中で素敵な場面を引き寄せた。',
    '誰にも急かされず過ごす{{actor}}の伸びやかさが、自然な出来事へと結びついた。'
  ],
  default: [
    '工房と世界をめぐる日々のなかで、{{actor}}のそばに確かな出来事が刻まれた。',
    '台本のない毎日のひとこまとして、{{actor}}と温かな瞬間を分かち合った。'
  ]
});

const TONE_VARIANTS = Object.freeze({
  curiosity: 'いつも新しい景色を面白がってくれるから、発見が尽きないね。',
  sociability: '誰かと響き合う喜びが、こんなふうに目に見える形になるんだね。',
  activity: '元気な一歩が、工房ぜんぶへ心地よい風を運んでくれるよ。',
  caution: '丁寧に周りを見守ってくれているからこそ、気づける優しさだね。',
  affection: '安心して寄り添い合える場所があるって、何より素敵だね。',
  focus: 'じっくり向き合う時間の美しさを、あらためて教えてもらったよ。',
  sensitivity: '小さな気配を受け取れる繊細さが、世界をもっと豊かにしてくれるね。',
  independence: '自分の歩幅でいられる自由さがあるから、こんな自然な瞬間が生まれるんだね。',
  default: '生きている毎日そのものが、一番の物語になっていくね。'
});

const EVENT_TYPE_PRIORITY = Object.freeze({
  'phenomenon:lab': 100,
  'phenomenon:region': 98,
  'pet:fused': 92,
  'pet:evolved': 90,
  'social:milestone': 86,
  'region:restored': 84,
  'region:skill_reaction': 78,
  'contest:won': 74,
  'social:first_meeting': 70,
  'expedition:wildlife_meet': 66,
  'expedition:toy_found': 64,
  'region:first_visit': 60,
  'pet:awakened': 56,
  'causal:action_origin': 50
});

export function stableHash(str) {
  let h = 2166136261;
  const s = String(str ?? '');
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function getDominantTrait(simStory, uid) {
  if (!simStory?.getPersonalityProfile || !Number.isInteger(uid)) return 'default';
  try {
    const prof = simStory.getPersonalityProfile(uid);
    const raw = prof?.raw;
    if (!raw || typeof raw !== 'object') return 'default';
    let bestKey = 'default';
    let bestVal = -1;
    for (const [k, v] of Object.entries(raw)) {
      if (typeof v === 'number' && v > bestVal && TRAIT_LEAD_VARIANTS[k]) {
        bestVal = v;
        bestKey = k;
      }
    }
    return bestVal >= 0.55 ? bestKey : 'default';
  } catch {
    return 'default';
  }
}

function extractParticipants(ev, g) {
  const out = [];
  if (!Array.isArray(ev?.participants)) return out;
  for (const pt of ev.participants) {
    if (!pt || typeof pt !== 'object') continue;
    const livePet = Number.isInteger(pt.uid) ? g?.pets?.find(p => p.uid === pt.uid) : null;
    const spId = pt.speciesId || livePet?.id || null;
    const sp = spId ? species[spId] : null;
    const name = (typeof pt.name === 'string' && pt.name.trim())
      ? pt.name.trim()
      : (livePet?.name || sp?.name || null);
    if (!name) continue;
    out.push({
      uid: Number.isInteger(pt.uid) ? pt.uid : (livePet?.uid ?? null),
      id: spId,
      name,
      speciesName: sp?.name || name,
      assetId: sp?.assetId || null,
      skill: sp?.skill || null
    });
  }
  return out;
}

function buildCauseLine(ev, simStory, isArchived) {
  if (isArchived) {
    return '詳しい前後の経緯はアーカイブへ簡潔に収められているが、確かな記録としてここに残っている。';
  }
  if (!simStory?.getEventCausalChain || !ev?.eventId) {
    return '日々の暮らしと探索の積み重ねが、静かにこの瞬間へと繋がっていた。';
  }
  try {
    const chain = simStory.getEventCausalChain(ev.eventId);
    const causes = Array.isArray(chain)
      ? chain.filter(c => c && c.eventId !== ev.eventId)
      : (Array.isArray(chain?.causes) ? chain.causes.filter(Boolean) : []);
    if (causes.length > 0) {
      const root = causes[0];
      const rootSummary = typeof root?.summary === 'string' && root.summary.trim()
        ? root.summary.trim().replace(/[。！？!?]+$/, '')
        : null;
      if (rootSummary) {
        return `振り返れば、「${rootSummary}」という出来事が小さなきっかけになっていた。`;
      }
    }
  } catch {}
  return '工房や旅先での自然なふるまいが重なり合い、この出来事へと繋がった。';
}

function cleanSummary(ev, placeName, phenomenonName, isArchived) {
  const raw = typeof ev?.summary === 'string' ? ev.summary.trim() : '';
  if (raw && !raw.startsWith('旧セーブの記憶記録から復元された出来事')) {
    return /[。！？!?]$/.test(raw) ? raw : `${raw}。`;
  }
  if (phenomenonName) {
    return `${placeName}で特別な魔法現象「${phenomenonName}」が観測された。`;
  }
  if (isArchived) {
    return `${placeName}での確かな出来事がアーカイブ記録として残されている。`;
  }
  return `${placeName}で忘れがたいひと幕が記録された。`;
}

function selectTemplateForEvent(ev, {isArchived, hasCausalChain, dominantTrait}) {
  const matching = V32_EMERGENT_EVENTS.filter(t =>
    Array.isArray(t.emergentEventTypes) && t.emergentEventTypes.includes(ev.type)
  );
  if (!matching.length) return null;

  if (isArchived) {
    const arch = matching.find(t => t.variantTag === 'archived' || t.variantTag === 'archive_fallback');
    if (arch) return arch;
  }
  if (hasCausalChain) {
    const causal = matching.find(t => t.variantTag === 'causal' || t.variantTag === 'chain');
    if (causal) return causal;
  }
  if (dominantTrait === 'caution') {
    const c = matching.find(t => t.variantTag === 'cautious' || t.variantTag === 'quiet');
    if (c) return c;
  }
  const nonArchive = matching.filter(t => t.variantTag !== 'archived' && t.variantTag !== 'archive_fallback');
  const pool = nonArchive.length ? nonArchive : matching;
  const idx = stableHash(`${ev.eventId}:${ev.type}`) % pool.length;
  return pool[idx];
}

export function composeEmergentStoryInstance(g, simStory, simEnabled, rawEvent) {
  if (!g || !simEnabled || !simStory || !rawEvent?.eventId) return null;
  let resolved = null;
  try {
    resolved = simStory.resolvePersistentEvent
      ? simStory.resolvePersistentEvent(rawEvent.eventId)
      : {found: true, status: rawEvent.isArchived ? 'archived' : 'active', event: rawEvent};
  } catch {
    return null;
  }
  if (!resolved?.found) return null;
  const ev = resolved.event || rawEvent;
  if (!ev?.type) return null;

  const isArchived = Boolean(resolved.status === 'archived' || resolved.isArchived || ev.isArchived);
  const areaId = Number.isInteger(ev.areaId) ? ev.areaId : null;
  const placeName = (areaId !== null && areas[areaId]) ? areas[areaId].name : '星屑工房';
  const phenomenonId = ev.phenomenonId || ev.outcome?.phenomenonId || null;
  const phenomenonName = ev.outcome?.phenomenonName
    || (phenomenonId ? PHENOMENON_LABELS[phenomenonId] : null)
    || '夢の共鳴';

  const participants = extractParticipants(ev, g);
  const primaryUid = participants[0]?.uid ?? null;
  const dominantTrait = getDominantTrait(simStory, primaryUid);
  const actorNames = participants.length
    ? participants.map(p => p.name).join('と')
    : '仲間たち';

  let hasCausalChain = false;
  if (!isArchived && simStory.getEventCausalChain) {
    try {
      const ch = simStory.getEventCausalChain(ev.eventId);
      const causes = Array.isArray(ch)
        ? ch.filter(c => c && c.eventId !== ev.eventId)
        : (Array.isArray(ch?.causes) ? ch.causes.filter(Boolean) : []);
      hasCausalChain = causes.length > 0;
    } catch {}
  }

  const template = selectTemplateForEvent(ev, {isArchived, hasCausalChain, dominantTrait});
  if (!template) return null;

  const leadPool = TRAIT_LEAD_VARIANTS[dominantTrait] || TRAIT_LEAD_VARIANTS.default;
  const leadRaw = leadPool[stableHash(`${ev.eventId}:lead`) % leadPool.length];
  const leadLine = leadRaw.replace(/\{\{actor\}\}/g, actorNames);
  const causeLine = buildCauseLine(ev, simStory, isArchived);
  const toneLine = TONE_VARIANTS[dominantTrait] || TONE_VARIANTS.default;
  const summary = cleanSummary(ev, placeName, phenomenonId ? phenomenonName : null, isArchived);

  return {
    template,
    eventId: template.id,
    sourceEventId: ev.eventId,
    sourceEventType: ev.type,
    isArchived,
    focusPetUid: primaryUid,
    areaId,
    triggerPayload: {
      focusPetUid: primaryUid,
      emergentEvent: {
        eventId: ev.eventId,
        type: ev.type,
        areaId,
        isArchived
      },
      emergentContext: {
        sourceEventId: ev.eventId,
        dedupeKey: ev.eventId,
        type: ev.type,
        isArchived,
        placeName,
        phenomenonId,
        phenomenonName,
        actorNames,
        participants,
        leadLine,
        causeLine,
        toneLine,
        summary
      }
    }
  };
}

export function findReadyEmergentStories(g, simStory, simEnabled, {includeArchived = true, limit = 6} = {}) {
  if (!g || !simEnabled || !simStory?.queryPersistentEvents) return [];
  try {
    const all = simStory.queryPersistentEvents({includeArchived});
    if (!Array.isArray(all) || !all.length) return [];

    // Filter unseen events and sort by significance + recency deterministically
    const candidates = all
      .filter(ev => ev?.eventId && ev?.type && !isEmergentSeen(g, ev.eventId))
      .sort((a, b) => {
        const pa = EVENT_TYPE_PRIORITY[a.type] ?? 40;
        const pb = EVENT_TYPE_PRIORITY[b.type] ?? 40;
        if (pb !== pa) return pb - pa;
        const ta = typeof a.simTime === 'number' ? a.simTime : 0;
        const tb = typeof b.simTime === 'number' ? b.simTime : 0;
        return tb - ta;
      });

    const out = [];
    for (const ev of candidates) {
      if (out.length >= limit) break;
      const composed = composeEmergentStoryInstance(g, simStory, simEnabled, ev);
      if (composed) out.push(composed);
    }
    return out;
  } catch {
    return [];
  }
}
