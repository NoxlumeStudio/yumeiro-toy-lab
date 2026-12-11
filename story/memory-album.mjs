import {areas, species} from '../data.mjs';
import {buildHistoricalReplayCast} from './story-cast.mjs';

/* ==========================================================================
   VER.3.2 — STAGE 28: MEMORY ALBUM (READ-ONLY VIEW & FILTER ENGINE)
   - Combines:
     1) Frozen `g.story.album` entries recorded upon live completion of Ver.3.2
        life stories (immune to subsequent renames, evolutions, party swaps).
     2) Verifiable Main Story milestone records from `g.story.eventHistory` /
        `g.story.areaHistory` / `g.done` (never fabricates missing legacy details!).
     3) Verifiable Ver.3.0.2 persistent milestone events (`pet:awakened`,
        `pet:evolved`, `pet:fused`, `region:restored`, `phenomenon:lab`,
        `phenomenon:region`) when `simEnabled` is true and not already covered.
   - STRICTLY READ-ONLY: Never mutates `g`, `g.story`, or `g.sim`.
   - STRICTLY SEPARATES Dream Fusion pets from donor pets: per-pet timeline
     filters strictly by exact participant `uid`, so a newly fused `uid` NEVER
     inherits donor album entries!
   - NO completion rate pressure, NO empty locked grids.
   ========================================================================== */

export const ALBUM_CATEGORIES = Object.freeze([
  {id: 'all', label: 'すべて'},
  {id: 'milestone', label: '節目'},
  {id: 'research', label: '研究・特別観察'},
  {id: 'species', label: '種族'},
  {id: 'individual', label: '個体'},
  {id: 'friendship', label: '友情'},
  {id: 'bond', label: 'きずな'},
  {id: 'daily', label: '日常'},
  {id: 'ecology', label: '生態系'},
  {id: 'emergent', label: '現象・創発'}
]);

const MILESTONE_EVENT_IDS = new Set([
  'ch0_05_first_awakening',
  'ch1_06_forest_restored',
  'ch2_06_cloud_restored',
  'ch3_07_cavern_restored',
  'ch4_07_lake_restored',
  'ch5_07_garden_restored',
  'ch5_08_garden_restored',
  'ch6_10_world_regeneration_climax',
  'ch7_02_memory_montage',
  'ch7_05_new_dream_era',
  'pg_06_01_little_symbiosis_monograph',
  'pg_06_02_dreams_yet_to_be_born'
]);

function normalizeParticipant(p) {
  if (!p || typeof p !== 'object') return null;
  const sp = p.id && species[p.id] ? species[p.id] : null;
  return {
    uid: Number.isInteger(p.uid) ? p.uid : null,
    id: p.id ?? null,
    name: p.name || sp?.name || '仲間',
    speciesName: p.speciesName || sp?.name || 'トイメル',
    assetId: p.assetId ?? sp?.assetId ?? null
  };
}

function buildMainMilestoneEntries(g, engine, simStory, simEnabled, existingEventIds) {
  const out = [];
  if (!g?.story) return out;
  const completed = Array.isArray(g.story.completed) ? g.story.completed : [];
  const unlocked = Array.isArray(g.story.unlockedReplays) ? g.story.unlockedReplays : [];
  const knownIds = [...new Set([...completed, ...unlocked])].filter(id => MILESTONE_EVENT_IDS.has(id));

  for (const eventId of knownIds) {
    if (existingEventIds.has(eventId)) continue;
    const ev = engine?.getEvent?.(eventId);
    if (!ev) continue;
    const savedHist = g.story.eventHistory?.[eventId];
    const cast = savedHist?.cast || buildHistoricalReplayCast(g, ev, {simStory, simEnabled});
    const participants = [];
    if (ev.id === 'ch0_05_first_awakening') {
      if (cast?.starter && !cast.starter.isCommonFallback) {
        participants.push(normalizeParticipant(cast.starter));
      }
    } else if (Array.isArray(cast?.party) && cast.party.length) {
      for (const pt of cast.party.slice(0, 3)) {
        const n = normalizeParticipant(pt);
        if (n) participants.push(n);
      }
    } else if (cast?.leader && !cast.leader.isCommonFallback) {
      participants.push(normalizeParticipant(cast.leader));
    }

    out.push({
      id: `ms_${eventId}`,
      dedupeKey: `ms_${eventId}`,
      category: 'milestone',
      title: ev.title,
      summary: ev.summary || '',
      day: Number.isInteger(savedHist?.recordedAtDay) ? savedHist.recordedAtDay : (cast?.day ?? null),
      areaId: Number.isInteger(ev.areaId) ? ev.areaId : null,
      eventId: ev.id,
      replayCast: savedHist?.cast ?? null,
      canReplay: true,
      sourceKind: savedHist ? 'event_history' : 'legacy_milestone',
      sourceSimEventId: null,
      participants: participants.filter(Boolean),
      bgAsset: ev.defaultBg || (Number.isInteger(ev.areaId) ? `area-${ev.areaId}` : 'scene-lab'),
      order: ev.order ?? 0
    });
  }
  return out;
}

function buildSimArchiveEntries(g, simStory, simEnabled, existingSimIds) {
  const out = [];
  if (!simEnabled || !simStory?.queryPersistentEvents) return out;
  try {
    const evs = simStory.queryPersistentEvents({
      type: ['pet:evolved', 'pet:fused', 'phenomenon:lab', 'phenomenon:region'],
      includeArchived: true
    });
    if (!Array.isArray(evs)) return out;
    for (const ev of evs) {
      if (!ev?.eventId || existingSimIds.has(ev.eventId)) continue;
      const isPhen = ev.type === 'phenomenon:lab' || ev.type === 'phenomenon:region';
      const areaId = Number.isInteger(ev.areaId) ? ev.areaId : null;
      const place = (areaId !== null && areas[areaId]) ? areas[areaId].name : '星屑工房';
      const participants = Array.isArray(ev.participants)
        ? ev.participants.map(pt => normalizeParticipant({
            uid: pt.uid,
            id: pt.speciesId,
            name: pt.name,
            speciesName: pt.speciesId ? species[pt.speciesId]?.name : undefined,
            assetId: pt.speciesId ? species[pt.speciesId]?.assetId : null
          })).filter(Boolean).slice(0, 3)
        : [];
      const title = ev.type === 'pet:fused'
        ? '夢融合の誕生'
        : (ev.type === 'pet:evolved'
          ? '成長と進化の記録'
          : (ev.outcome?.phenomenonName || `${place}の魔法現象`));
      const summary = (typeof ev.summary === 'string' && ev.summary.trim() && !ev.summary.startsWith('旧セーブの記憶記録から復元された出来事'))
        ? ev.summary.trim()
        : `${place}で確かな節目の出来事が記録された。`;

      out.push({
        id: `sim_${ev.eventId}`,
        dedupeKey: `sim_${ev.eventId}`,
        category: isPhen ? 'emergent' : 'milestone',
        title,
        summary,
        day: Number.isInteger(ev.day) ? ev.day : null,
        areaId,
        eventId: null,
        replayCast: null,
        canReplay: false,
        sourceKind: ev.isArchived ? 'sim_archived' : 'sim_persistent',
        sourceSimEventId: ev.eventId,
        participants,
        bgAsset: areaId !== null ? `area-${areaId}` : (ev.type === 'pet:evolved' || ev.type === 'pet:fused' ? 'scene-awaken' : 'scene-lab'),
        order: Number.isInteger(ev.day) ? ev.day * 10 : 0
      });
    }
  } catch {}
  return out;
}

export function buildMemoryAlbumView(g, {
  engine = null,
  simStory = null,
  simEnabled = false,
  category = 'all',
  petUid = null
} = {}) {
  if (!g) {
    return {entries: [], pets: [], totalCount: 0, categoryCounts: {}};
  }

  // 1) Frozen Ver.3.2 album entries (immutable copies so UI can never mutate save state)
  const savedAlbum = Array.isArray(g.story?.album) ? g.story.album : [];
  const existingEventIds = new Set();
  const existingSimIds = new Set();
  const combined = [];

  for (const raw of savedAlbum) {
    if (raw.eventId) existingEventIds.add(raw.eventId);
    if (raw.sourceSimEventId) existingSimIds.add(raw.sourceSimEventId);
    combined.push({
      ...raw,
      participants: Array.isArray(raw.participants) ? raw.participants.map(p => ({...p})) : [],
      canReplay: Boolean(raw.eventId && (!engine || engine.getEvent?.(raw.eventId))),
      sourceKind: 'frozen_album'
    });
  }

  // 2) Verifiable Main Story milestone entries (read-only hydration for Ver.3.1 / legacy saves)
  const milestones = buildMainMilestoneEntries(g, engine, simStory, simEnabled, existingEventIds);
  for (const m of milestones) combined.push(m);

  // 3) Verifiable Ver.3.0.2 persistent milestone/phenomenon entries not yet captured in frozen album
  const simEntries = buildSimArchiveEntries(g, simStory, simEnabled, existingSimIds);
  for (const s of simEntries) combined.push(s);

  // Chronological sort (newest first for album browsing; per-pet timeline sorts chronological oldest -> newest)
  const byCategory = (list) => {
    if (!category || category === 'all') return list;
    return list.filter(e => e.category === category);
  };

  const byPet = (list) => {
    if (!Number.isInteger(petUid)) return list;
    // STRICT UID MATCH: Dream-fused pets have their own unique `uid` and NEVER inherit donor entries!
    return list.filter(e =>
      Array.isArray(e.participants) && e.participants.some(p => p.uid === petUid)
    );
  };

  const categoryCounts = {all: combined.length};
  for (const cat of ALBUM_CATEGORIES) {
    if (cat.id === 'all') continue;
    categoryCounts[cat.id] = combined.filter(e => e.category === cat.id).length;
  }

  let filtered = byPet(byCategory(combined));
  if (Number.isInteger(petUid)) {
    // Individual pet chronological timeline: oldest -> newest
    filtered = [...filtered].sort((a, b) => {
      const da = Number.isInteger(a.day) ? a.day : 0;
      const db = Number.isInteger(b.day) ? b.day : 0;
      if (da !== db) return da - db;
      return (a.order ?? 0) - (b.order ?? 0);
    });
  } else {
    // General album: newest -> oldest
    filtered = [...filtered].sort((a, b) => {
      const da = Number.isInteger(a.day) ? a.day : 0;
      const db = Number.isInteger(b.day) ? b.day : 0;
      if (db !== da) return db - da;
      return (b.order ?? 0) - (a.order ?? 0);
    });
  }

  // Pet selector list (current pets + any historical UIDs present in album)
  const petMap = new Map();
  for (const p of (g.pets ?? [])) {
    const sp = species[p.id];
    petMap.set(p.uid, {
      uid: p.uid,
      name: p.name || sp?.name || '仲間',
      speciesName: sp?.name || '',
      assetId: sp?.assetId || null,
      isFused: p.id === 'fusea' || p.id === 'fuseb',
      entryCount: combined.filter(e => e.participants?.some(pt => pt.uid === p.uid)).length
    });
  }

  return {
    entries: filtered,
    pets: [...petMap.values()],
    totalCount: combined.length,
    categoryCounts
  };
}
