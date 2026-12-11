import {resolveStoryVisual,storyFallbackSvg} from './story-assets.mjs';
import {CHAPTERS,getChapterStatus,getCurrentStoryObjective} from './story-chapters.mjs';
import {isStoryCompleted,isStoryReplayUnlocked} from './story-save.mjs';
import {escapeStoryHtml} from './story-cast.mjs';
import {ALBUM_CATEGORIES,buildMemoryAlbumView} from './memory-album.mjs';
import {getAvailableLifeStories} from './life-story-director.mjs';
import {SPECIES_LORE_32} from './data/v32-species-lore.mjs';
import {areas,species,toys} from '../data.mjs';
import {svgIcon,filigreeCorners,areaBackdropSvg,labBackdropSvg,openingBackdropSvg} from '../ui-ornaments.mjs';
import {getFullscreenButtonMarkup} from '../display.mjs';

/* ==========================================================================
   STORY OVERLAY & RESEARCH JOURNAL / REPLAY UI RENDERER (Ver.3.1)
   - Fits cleanly inside the 960x540 16:9 stage.
   - Distinct presentation for dialogue, narration, letter, research journal,
     field observation, choices, and dynamic ending memory montage.
   - Zero broken images: uses `resolveStoryVisual` + crisp SVG/CSS fallbacks.
   ========================================================================== */

function renderVisualBg(assetId, failedArt) {
  const vis = resolveStoryVisual(assetId, failedArt);
  if (vis.mode === 'image') {
    return `<img class="story-bg-img" src="${vis.imgPath}" alt="${escapeStoryHtml(vis.alt)}" decoding="async">`;
  }
  if (vis.mode === 'image-with-overlay') {
    return `<img class="story-bg-img is-tinted" src="${vis.imgPath}" alt="${escapeStoryHtml(vis.alt)}" decoding="async"><div class="story-bg-overlay-svg">${storyFallbackSvg(vis.fallbackKind)}</div>`;
  }
  if (assetId?.startsWith('area-')) {
    const idx = Number(assetId.replace('area-', ''));
    return `<div class="story-bg-fallback">${areaBackdropSvg(Number.isFinite(idx) ? idx : 0)}</div>`;
  }
  if (assetId === 'event-opening') {
    return `<div class="story-bg-fallback">${openingBackdropSvg(0)}</div>`;
  }
  if (assetId === 'scene-lab') {
    return `<div class="story-bg-fallback">${labBackdropSvg(0)}</div>`;
  }
  return `<div class="story-bg-fallback">${storyFallbackSvg(vis.fallbackKind)}</div>`;
}

function renderVisualActor(actorObj, side, failedArt) {
  if (!actorObj || !actorObj.asset) return '';
  const vis = resolveStoryVisual(actorObj.asset, failedArt);
  const echoCls = actorObj.echo ? ' is-echo' : '';
  const finalCls = vis.mode === 'image' ? ' has-final-art' : '';
  const exprCls = vis.expressionTone ? ` expr-${vis.expressionTone}` : '';
  let inner = '';
  if (vis.mode === 'image' || vis.mode === 'image-fallback') {
    inner = `<img class="story-actor-img" src="${vis.imgPath}" alt="${escapeStoryHtml(vis.alt)}" decoding="async">`;
  } else {
    inner = storyFallbackSvg(vis.fallbackKind);
  }
  const placeholderTag = vis.isPlaceholder && vis.mode === 'fallback-svg'
    ? '<span class="story-placeholder-tag" aria-hidden="true">仮素材</span>'
    : '';
  return `<div class="story-actor-slot is-${side}${echoCls}${finalCls}${exprCls}">${inner}${placeholderTag}</div>`;
}

function renderVisualPet(petObj, side, failedArt) {
  if (!petObj || !petObj.asset) return '';
  const vis = resolveStoryVisual(petObj.asset, failedArt);
  const img = vis.imgPath
    ? `<img class="story-pet-img" src="${vis.imgPath}" alt="${escapeStoryHtml(vis.alt)}" decoding="async">`
    : storyFallbackSvg(vis.fallbackKind);
  return `<div class="story-pet-slot is-${side}">${img}${petObj.label ? `<span class="story-pet-chip">${escapeStoryHtml(petObj.label)}</span>` : ''}</div>`;
}

function renderVisualProp(propAsset, failedArt) {
  if (!propAsset) return '';
  const vis = resolveStoryVisual(propAsset, failedArt);
  const inner = vis.imgPath
    ? `<img class="story-prop-img" src="${vis.imgPath}" alt="${escapeStoryHtml(vis.alt)}" decoding="async">`
    : storyFallbackSvg(vis.fallbackKind);
  return `<div class="story-prop-card">${inner}${vis.isPlaceholder ? '<span class="story-placeholder-tag" aria-hidden="true">仮素材</span>' : ''}</div>`;
}

function renderMemoryMontage(montage, failedArt) {
  if (!montage?.cards?.length) return '';
  const cardsHtml = montage.cards.map(c => {
    const bgVis = resolveStoryVisual(c.bgAsset, failedArt);
    const petVis = resolveStoryVisual(c.petAsset, failedArt);
    const pet2Vis = c.secondPetAsset ? resolveStoryVisual(c.secondPetAsset, failedArt) : null;
    return `<article class="story-montage-card">
      <div class="story-montage-thumb">
        ${bgVis.imgPath ? `<img class="story-montage-bg" src="${bgVis.imgPath}" alt="" decoding="async">` : ''}
        <div class="story-montage-pets">
          ${petVis.imgPath ? `<img class="story-montage-pet" src="${petVis.imgPath}" alt="${escapeStoryHtml(petVis.alt)}" decoding="async">` : ''}
          ${pet2Vis?.imgPath ? `<img class="story-montage-pet is-second" src="${pet2Vis.imgPath}" alt="${escapeStoryHtml(pet2Vis.alt)}" decoding="async">` : ''}
        </div>
      </div>
      <div class="story-montage-copy">
        <h4>${escapeStoryHtml(c.title)}</h4>
        <p>${escapeStoryHtml(c.caption)}</p>
      </div>
    </article>`;
  }).join('');

  return `<section class="story-montage-panel ornate-panel" aria-label="旅の思い出の記録">
    ${filigreeCorners()}
    <header class="story-montage-head">
      <span class="ritual-kicker">Memories of Yumelia</span>
      <h3>これまでの旅と仲間たちの記録（${montage.builtAtDay}日目 ／ 仲間 ${montage.petCount}体 ／ 図鑑 ${montage.speciesCount}/32）</h3>
    </header>
    <div class="story-montage-grid">${cardsHtml}</div>
    <div class="story-montage-foot">
      <button type="button" class="btn jewel-cta jewel-gold story-next-btn" data-story-act="next"><span>次へ進む</span></button>
    </div>
  </section>`;
}

export function renderStoryOverlay(viewState, {failedArt = null, showBacklog = false, displayedText = null} = {}) {
  if (!viewState || !viewState.active) return '';

  const {visual, stepType, speaker, title, text, options, pageNumber, totalPages, mode, chapterCode, chapterTitle, eventTitle, fastForward, autoMode, montage, backlog} = viewState;
  const shownText = displayedText !== null ? displayedText : text;
  const formattedText = escapeStoryHtml(shownText).replace(/\n/g, '<br>');

  const fxClass = visual.fx ? ` story-fx-${visual.fx}` : '';
  const isReplay = mode === 'replay';
  const isChoice = stepType === 'choice';
  const isMontage = stepType === 'memoryMontage';

  const boxKindClass = `is-${stepType}`;
  const kickerLabel = stepType === 'letter'
    ? '祖母からの手紙'
    : stepType === 'journal'
      ? '研究記録'
      : stepType === 'observe'
        ? '観察メモ'
        : stepType === 'narrate'
          ? ''
          : '';

  const dialogueBoxHtml = isMontage
    ? renderMemoryMontage(montage, failedArt)
    : `<section class="story-dialogue-box ornate-panel ${boxKindClass}" role="dialog" aria-label="${escapeStoryHtml(eventTitle)}">
        ${filigreeCorners()}
        <div class="story-box-header">
          ${speaker ? `<div class="story-speaker-ribbon">${escapeStoryHtml(speaker)}</div>` : ''}
          ${title ? `<div class="story-doc-title">${escapeStoryHtml(title)}</div>` : ''}
          ${kickerLabel ? `<span class="story-kind-tag">${kickerLabel}</span>` : ''}
          <span class="story-page-counter">${pageNumber} / ${totalPages}</span>
        </div>
        <div class="story-box-body" ${!isChoice ? 'data-story-act="advance"' : ''}>
          <p class="story-text">${formattedText}</p>
        </div>
        ${isChoice
          ? `<div class="story-choices" role="group" aria-label="選択肢">
              ${options.map(o => `<button type="button" class="btn story-choice-btn" data-story-act="choose" data-story-arg="${escapeStoryHtml(o.id)}"><span class="story-choice-gem" aria-hidden="true">✦</span><span>${escapeStoryHtml(o.label)}</span></button>`).join('')}
            </div>`
          : `<div class="story-box-footer">
              <div class="story-hint-text">${isReplay ? '回想再生中（ゲーム進行には影響しません）' : 'クリックまたは Enter / Space で次へ'}</div>
              <button type="button" class="btn jewel-cta jewel-gold story-next-btn" data-story-act="advance"><span>${pageNumber >= totalPages ? 'つづける' : '次へ'}</span></button>
            </div>`
        }
      </section>`;

  const backlogModal = showBacklog
    ? `<div class="story-backlog-backdrop" role="dialog" aria-label="会話バックログ">
        <div class="story-backlog-panel ornate-panel">
          ${filigreeCorners()}
          <header class="story-backlog-head">
            <h3>会話の記録（バックログ）</h3>
            <button type="button" class="btn brass-btn" data-story-act="backlogClose">閉じる</button>
          </header>
          <div class="story-backlog-list">
            ${backlog.length
              ? backlog.map(b => `<div class="story-backlog-item is-${b.type}">
                  ${b.speaker || b.title ? `<div class="story-backlog-speaker">${escapeStoryHtml(b.speaker || b.title)}</div>` : ''}
                  <p>${escapeStoryHtml(b.text).replace(/\n/g, '<br>')}</p>
                </div>`).join('')
              : '<p class="muted">まだ記録された会話がありません。</p>'
            }
          </div>
        </div>
      </div>`
    : '';

  return `<div class="story-overlay stage-root${fxClass}${isReplay ? ' is-replay-mode' : ''}" data-story-event="${escapeStoryHtml(viewState.eventId)}" data-story-step="${escapeStoryHtml(viewState.stepId)}">
    <div class="stage-layer layer-bg story-bg-layer">
      ${renderVisualBg(visual.bg, failedArt)}
      <div class="story-bg-vignette" aria-hidden="true"></div>
    </div>
    <div class="stage-layer layer-env story-env-layer" aria-hidden="true">
      <span class="sparkle s1"></span><span class="sparkle s2"></span><span class="sparkle s3"></span><span class="sparkle s4"></span>
    </div>
    <div class="stage-layer layer-actor story-actor-layer">
      ${renderVisualActor(visual.portraitLeft, 'left', failedArt)}
      ${renderVisualActor(visual.portraitRight, 'right', failedArt)}
      ${renderVisualPet(visual.petLeft, 'left', failedArt)}
      ${renderVisualPet(visual.petRight, 'right', failedArt)}
      ${renderVisualProp(visual.prop, failedArt)}
    </div>
    <div class="stage-layer layer-hud story-hud-layer">
      <header class="story-topbar">
        <div class="story-chapter-badge">
          <span class="story-chapter-code">${escapeStoryHtml(chapterCode)}</span>
          <div class="story-chapter-titles">
            <strong>${escapeStoryHtml(chapterTitle)}</strong>
            <small>${escapeStoryHtml(visual.bgLabel || eventTitle)}</small>
          </div>
          ${isReplay ? '<span class="story-replay-pill">回想</span>' : ''}
        </div>
        <div class="story-toolbar" role="toolbar" aria-label="会話操作">
          <button type="button" class="btn story-tool-btn${autoMode ? ' is-on' : ''}" data-story-act="auto" ${isChoice ? 'disabled' : ''}>オート</button>
          <button type="button" class="btn story-tool-btn${fastForward ? ' is-on' : ''}" data-story-act="ff" ${isChoice ? 'disabled' : ''}>早送り</button>
          <button type="button" class="btn story-tool-btn" data-story-act="backlog">ログ</button>
          <button type="button" class="btn story-tool-btn" data-story-act="skip">スキップ</button>
          ${isReplay ? '<button type="button" class="btn brass-btn story-exit-btn" data-story-act="exitReplay">回想を終了</button>' : ''}
          ${getFullscreenButtonMarkup('story')}
        </div>
      </header>
      <div class="story-stage-bottom">
        ${dialogueBoxHtml}
      </div>
    </div>
    ${backlogModal}
  </div>`;
}

/* ==========================================================================
   STORY JOURNAL, LIFE STORIES & MEMORY ALBUM SCREEN (Ver.3.1 + Ver.3.2)
   ========================================================================== */

const ALBUM_CAT_LABEL = Object.freeze(
  Object.fromEntries(ALBUM_CATEGORIES.map(c => [c.id, c.label]))
);

function renderAlbumTab(g, storyEngine, {albumCategory = 'all', albumPetUid = null, failedArt = null} = {}) {
  const view = buildMemoryAlbumView(g, {
    engine: storyEngine,
    simStory: storyEngine?.simStory ?? null,
    simEnabled: Boolean(storyEngine?.simEnabled),
    category: albumCategory,
    petUid: Number.isInteger(albumPetUid) ? albumPetUid : null
  });

  const catChips = ALBUM_CATEGORIES.map(cat => {
    const cnt = view.categoryCounts[cat.id] ?? 0;
    const isSel = albumCategory === cat.id;
    return `<button type="button" class="sj-album-chip${isSel ? ' is-selected' : ''}" data-act="storyAlbumCat" data-arg="${cat.id}">${escapeStoryHtml(cat.label)}<span>${cnt}</span></button>`;
  }).join('');

  const petChips = [
    `<button type="button" class="sj-album-chip${!Number.isInteger(albumPetUid) ? ' is-selected' : ''}" data-act="storyAlbumPet" data-arg="">すべての仲間</button>`,
    ...view.pets.map(p => {
      const isSel = albumPetUid === p.uid;
      return `<button type="button" class="sj-album-chip is-pet${isSel ? ' is-selected' : ''}" data-act="storyAlbumPet" data-arg="${p.uid}">${escapeStoryHtml(p.name)}<span>${p.entryCount}</span></button>`;
    })
  ].join('');

  const albumCoverVis = resolveStoryVisual('item-memory-album', failedArt);
  const albumCoverThumb = albumCoverVis.mode === 'image'
    ? `<img class="sj-album-cover-thumb" src="${albumCoverVis.imgPath}" alt="" decoding="async">`
    : '';
  const albumEmptyArt = albumCoverVis.mode === 'image'
    ? `<img class="sj-album-empty-art" src="${albumCoverVis.imgPath}" alt="${escapeStoryHtml(albumCoverVis.alt)}" decoding="async">`
    : '';

  const selectedPet = Number.isInteger(albumPetUid) ? view.pets.find(p => p.uid === albumPetUid) : null;
  const timelineNote = selectedPet
    ? `<div class="sj-album-timeline-note">${albumCoverThumb}<span>${escapeStoryHtml(selectedPet.name)}（${escapeStoryHtml(selectedPet.speciesName)}）の個別年表を古い順で表示しています。${selectedPet.isFused ? '夢融合で誕生した新しい命として、この子自身の歩みだけが記録されます。' : ''}</span></div>`
    : `<div class="sj-album-timeline-note">${albumCoverThumb}<span>出会った仲間や星屑工房での出来事が、思い出のページとして残っていきます。</span></div>`;

  const cardsHtml = view.entries.length
    ? view.entries.map(entry => {
        const bgVis = resolveStoryVisual(entry.bgAsset || 'scene-lab', failedArt);
        const placeName = Number.isInteger(entry.areaId) && areas[entry.areaId] ? areas[entry.areaId].name : '星屑工房';
        const dayText = Number.isInteger(entry.day) ? `${entry.day}日目` : '記録';
        const catLabel = ALBUM_CAT_LABEL[entry.category] || '思い出';
        const partsHtml = (entry.participants || []).slice(0, 3).map(pt => {
          const pVis = pt.assetId ? resolveStoryVisual(pt.assetId, failedArt) : null;
          return `<span class="sj-album-part">${pVis?.imgPath ? `<img src="${pVis.imgPath}" alt="" decoding="async">` : ''}${escapeStoryHtml(pt.name)}</span>`;
        }).join('');
        return `<article class="sj-album-card ornate-panel">
          <div class="sj-album-thumb">
            ${bgVis?.imgPath ? `<img class="sj-album-bg" src="${bgVis.imgPath}" alt="" decoding="async">` : ''}
            <span class="sj-album-cat-tag">${escapeStoryHtml(catLabel)}</span>
            <span class="sj-album-day-tag">${escapeStoryHtml(dayText)} ・ ${escapeStoryHtml(placeName)}</span>
          </div>
          <div class="sj-album-body">
            <h4>${escapeStoryHtml(entry.title)}</h4>
            <p>${escapeStoryHtml(entry.summary || '')}</p>
            ${partsHtml ? `<div class="sj-album-parts">${partsHtml}</div>` : ''}
            <div class="sj-album-foot">
              ${entry.canReplay
                ? `<button type="button" class="btn brass-btn sj-replay-btn" data-act="storyAlbumReplay" data-arg="${escapeStoryHtml(entry.id)}">当時の姿で回想する</button>`
                : '<span class="sj-album-readonly">記憶の記録</span>'}
            </div>
          </div>
        </article>`;
      }).join('')
    : `<div class="sj-album-empty ornate-panel">
        ${albumEmptyArt}
        <p>この条件に合う思い出のページはまだ開かれていません。</p>
        <small class="muted">星屑工房で仲間と過ごしたり、探索先での出来事を味わったりすると、自然なペースでページが増えていきます。</small>
      </div>`;

  return `<section class="sj-album-wrap" aria-label="思い出アルバム">
    <div class="sj-album-filters ornate-panel">
      <div class="sj-album-cat-row" role="group" aria-label="カテゴリ絞り込み">${catChips}</div>
      <div class="sj-album-pet-row" role="group" aria-label="仲間別年表">${petChips}</div>
    </div>
    ${timelineNote}
    <div class="sj-album-grid">${cardsHtml}</div>
  </section>`;
}

function renderLifeStoriesTab(g, storyEngine, {lifeCandidates = null, failedArt = null} = {}) {
  const candidates = Array.isArray(lifeCandidates)
    ? lifeCandidates
    : getAvailableLifeStories(storyEngine, {screen: 'lab', maxTotal: 12});

  const readyHtml = candidates.length
    ? `<div class="sj-life-list">${candidates.map((cand, idx) => {
        const petVis = cand.petAsset ? resolveStoryVisual(cand.petAsset, failedArt) : null;
        return `<article class="sj-life-card ornate-panel">
          <div class="sj-life-left">
            ${petVis?.imgPath ? `<img class="sj-life-thumb" src="${petVis.imgPath}" alt="" decoding="async">` : '<span class="sj-life-gem" aria-hidden="true">✦</span>'}
            <div class="sj-life-meta">
              <span class="sj-life-cat">${escapeStoryHtml(cand.categoryLabel)}</span>
              <h4>${escapeStoryHtml(cand.title)}</h4>
              <small>${escapeStoryHtml(cand.subtitle)}</small>
            </div>
          </div>
          <button type="button" class="btn primary sj-replay-btn" data-act="storyLifeStart" data-arg="${idx}">見に行く</button>
        </article>`;
      }).join('')}</div>`
    : `<div class="sj-album-empty ornate-panel">
        <p>いま星屑工房は、穏やかな時間が流れています。</p>
        <small class="muted">仲間と過ごしたり、探索や育成を重ねたりすると、ふとした瞬間に新しい小さな物語が訪れます。</small>
      </div>`;

  const discoveredIds = Array.isArray(g?.catalog?.species) ? g.catalog.species : [];
  const loreCards = discoveredIds
    .map(id => ({id, sp: species[id], lore: SPECIES_LORE_32[id]}))
    .filter(x => x.sp && x.lore)
    .map(({sp, lore}) => {
      const pVis = resolveStoryVisual(sp.assetId, failedArt);
      const originTag = lore.originKind === 'fusion'
        ? `夢融合の新生命（${lore.originRef}）`
        : lore.originKind === 'evolution'
          ? `進化した姿（元：${species[lore.originRef]?.name ?? lore.originRef}）`
          : `原型：${toys[lore.originRef]?.name ?? lore.originRef}`;
      return `<article class="sj-lore-card ornate-panel">
        <div class="sj-lore-head">
          ${pVis?.imgPath ? `<img class="sj-lore-thumb" src="${pVis.imgPath}" alt="" decoding="async">` : ''}
          <div>
            <h4>${escapeStoryHtml(sp.name)}</h4>
            <small>${escapeStoryHtml(originTag)} ／ ${escapeStoryHtml(sp.attr)}属性・${escapeStoryHtml(sp.skill)}</small>
          </div>
        </div>
        <p>${escapeStoryHtml(lore.speciesTrait)}</p>
        <small class="sj-lore-note">セレスティアの記録：${escapeStoryHtml(lore.celestiaNote)}</small>
      </article>`;
    }).join('');

  return `<section class="sj-life-wrap" aria-label="仲間と工房の物語">
    <div class="sj-life-section">
      <div class="sj-life-section-head">
        <h3>いま訪れている小さな物語</h3>
        <small class="muted">気になったときだけ自由に立ち寄れる、任意の物語です。</small>
      </div>
      ${readyHtml}
    </div>
    ${loreCards ? `<div class="sj-life-section">
      <div class="sj-life-section-head">
        <h3>出会ったトイメルの生態と記録</h3>
        <small class="muted">同じ種族でも、個性や思い出は一匹ごとに異なります。</small>
      </div>
      <div class="sj-lore-grid">${loreCards}</div>
    </div>` : ''}
  </section>`;
}

export function renderStoryJournalScreen(g, storyEngine, {
  selectedChapterId = null,
  journalTab = 'chapters',
  albumCategory = 'all',
  albumPetUid = null,
  lifeCandidates = null,
  failedArt = null
} = {}) {
  const obj = getCurrentStoryObjective(g);
  const activeChId = selectedChapterId || obj.chapter.id;
  const activeCh = CHAPTERS.find(c => c.id === activeChId) ?? CHAPTERS[0];
  const chEvents = storyEngine.getEventsByChapter(activeCh.id).filter(e => !e.developerSampleOnly);
  const allMain = storyEngine.getAllEvents().filter(e => !e.developerSampleOnly && !e.chapterId?.startsWith('life_'));
  const readCount = allMain.filter(e => isStoryCompleted(g, e.id)).length;
  const unlockedCount = allMain.filter(e => isStoryReplayUnlocked(g, e.id)).length;
  const archives = storyEngine.getUnlockedArchives();
  const readyLifeCount = Array.isArray(lifeCandidates)
    ? lifeCandidates.length
    : getAvailableLifeStories(storyEngine, {screen: 'lab', maxTotal: 12}).length;

  const statusBadge = st => st === 'completed'
    ? '<span class="sj-status is-done">完結</span>'
    : st === 'active'
      ? '<span class="sj-status is-active">進行中</span>'
      : '<span class="sj-status is-locked">未解放</span>';

  const chapterListHtml = CHAPTERS.map(ch => {
    const st = getChapterStatus(g, ch.id);
    const evs = storyEngine.getEventsByChapter(ch.id).filter(e => !e.developerSampleOnly);
    const chUnlocked = evs.filter(e => isStoryReplayUnlocked(g, e.id)).length;
    return `<button type="button" class="sj-chapter-btn${ch.id === activeCh.id ? ' is-selected' : ''}${st === 'locked' ? ' is-locked' : ''}" data-act="storyChapter" data-arg="${ch.id}">
      <div class="sj-chapter-btn-top"><span class="sj-chapter-code">${ch.code}</span>${statusBadge(st)}</div>
      <strong>${escapeStoryHtml(ch.title)}</strong>
      <small>${escapeStoryHtml(ch.stageName)} ・ 回想 ${chUnlocked}/${evs.length}</small>
    </button>`;
  }).join('');

  const eventCardsHtml = chEvents.map((ev, idx) => {
    const completed = isStoryCompleted(g, ev.id);
    const unlocked = isStoryReplayUnlocked(g, ev.id);
    return `<article class="sj-event-card${unlocked ? ' is-unlocked' : ' is-locked'}">
      <div class="sj-event-meta">
        <span class="sj-event-num">${String(idx + 1).padStart(2, '0')}</span>
        <div>
          <h4>${unlocked ? escapeStoryHtml(ev.title) : '未開放の物語'}</h4>
          <small>${unlocked ? `${escapeStoryHtml(ev.locationLabel || activeCh.stageName)} ・ ${completed ? '既読' : '移行解放（未読）'}` : '冒険や研究を進めると解放されます'}</small>
        </div>
      </div>
      <div class="sj-event-act">
        ${unlocked
          ? `<button type="button" class="btn brass-btn sj-replay-btn" data-act="storyReplay" data-arg="${escapeStoryHtml(ev.id)}">回想する</button>`
          : '<span class="sj-lock-label">未解放</span>'}
      </div>
    </article>`;
  }).join('');

  const archiveCardsHtml = archives.map(arc => {
    return `<article class="sj-archive-card ornate-panel${arc.unlocked ? '' : ' is-locked'}">
      <div class="sj-archive-head">
        <strong>${arc.unlocked ? escapeStoryHtml(arc.title) : '未解読の研究記録'}</strong>
        <span class="sj-status ${arc.unlocked ? 'is-done' : 'is-locked'}">${arc.unlocked ? '閲覧可' : '未発見'}</span>
      </div>
      <p>${arc.unlocked ? escapeStoryHtml(arc.excerpt) : '物語と各地の研究を進めると、セレスティアやティティの研究記録がここへ集まります。'}</p>
    </article>`;
  }).join('');

  let tabBody = '';
  if (journalTab === 'archives') {
    tabBody = `<div class="sj-archive-grid">${archiveCardsHtml}</div>`;
  } else if (journalTab === 'life') {
    tabBody = renderLifeStoriesTab(g, storyEngine, {lifeCandidates, failedArt});
  } else if (journalTab === 'album') {
    tabBody = renderAlbumTab(g, storyEngine, {albumCategory, albumPetUid, failedArt});
  } else {
    tabBody = `<div class="sj-layout">
      <aside class="sj-chapter-list ornate-panel" aria-label="章の一覧">${chapterListHtml}</aside>
      <section class="sj-detail-pane ornate-panel" aria-label="イベント回想一覧">
        ${filigreeCorners()}
        <header class="sj-detail-head">
          <div>
            <small>${escapeStoryHtml(activeCh.actTitle)} ／ ${escapeStoryHtml(activeCh.theme)}</small>
            <h3>${escapeStoryHtml(activeCh.code)}「${escapeStoryHtml(activeCh.title)}」</h3>
            <p class="muted">${escapeStoryHtml(activeCh.summary)}</p>
          </div>
          ${statusBadge(getChapterStatus(g, activeCh.id))}
        </header>
        <div class="sj-event-list">${eventCardsHtml}</div>
      </section>
    </div>`;
  }

  const storyIconVis = resolveStoryVisual('ui-icon-story', failedArt);
  const storyChipIcon = storyIconVis.mode === 'image'
    ? `<img class="sj-story-icon-chip" src="${storyIconVis.imgPath}" alt="" decoding="async">`
    : svgIcon('book', 'ico');

  return `<div class="heading">
      <div>
        <h2>研究日誌・物語の回想</h2>
        <p class="muted">全8章のメインストーリー、仲間と工房の小さな物語、思い出アルバム、研究記録をいつでも見返せます。</p>
      </div>
      <span class="hud-chip">${storyChipIcon}既読 <b>${readCount}</b> / ${allMain.length}（回想可 ${unlockedCount}）</span>
    </div>
    <section class="sj-objective-banner ornate-panel">
      ${filigreeCorners()}
      <div class="sj-obj-left">
        <span class="ritual-kicker">${escapeStoryHtml(obj.chapter.code)} ・ ${escapeStoryHtml(obj.chapter.title)}</span>
        <h3>現在の物語目標：${escapeStoryHtml(obj.label)}</h3>
        <p class="muted">${escapeStoryHtml(obj.detail)}</p>
      </div>
      <div class="sj-tab-switch">
        <button type="button" class="btn ${journalTab === 'chapters' ? 'primary' : 'brass-btn'}" data-act="storyTab" data-arg="chapters">章・回想</button>
        <button type="button" class="btn ${journalTab === 'life' ? 'primary' : 'brass-btn'}" data-act="storyTab" data-arg="life">仲間の物語${readyLifeCount > 0 ? ` (${readyLifeCount})` : ''}</button>
        <button type="button" class="btn ${journalTab === 'album' ? 'primary' : 'brass-btn'}" data-act="storyTab" data-arg="album">思い出アルバム</button>
        <button type="button" class="btn ${journalTab === 'archives' ? 'primary' : 'brass-btn'}" data-act="storyTab" data-arg="archives">研究記録（${archives.filter(a => a.unlocked).length}/${archives.length}）</button>
      </div>
    </section>
    ${tabBody}`;
}

export function renderLabLifeNotice(candidates = [], ambientNote = null) {
  const parts = [];
  if (Array.isArray(candidates) && candidates.length > 0) {
    const top = candidates[0];
    const more = candidates.length > 1 ? `<span class="ws-life-more">+${candidates.length - 1}</span>` : '';
    parts.push(
      `<div class="ws-life-notice">` +
        `<button type="button" class="ws-life-btn" data-act="storyLifeStart" data-arg="0" title="任意の小さな物語を見る">` +
          `<span class="ws-life-tag">✦ ${escapeStoryHtml(top.categoryLabel)}</span>` +
          `<span class="ws-life-title">${escapeStoryHtml(top.title)}</span>` +
          more +
        `</button>` +
      `</div>`
    );
  }
  if (ambientNote?.text) {
    parts.push(`<p class="ws-ambient-note" title="星屑工房のひとこま">${escapeStoryHtml(ambientNote.text)}</p>`);
  }
  return parts.join('');
}

export function renderMapEcologyNotice(candidates = []) {
  if (!Array.isArray(candidates) || candidates.length === 0) return '';
  const items = candidates.slice(0, 2).map((cand, idx) =>
    `<button type="button" class="atlas-eco-btn" data-act="mapEcoStart" data-arg="${idx}">` +
      `<span class="atlas-eco-tag">✦ 地域観察</span>` +
      `<span class="atlas-eco-title">${escapeStoryHtml(cand.title)}</span>` +
      `<small>${escapeStoryHtml(cand.subtitle)}</small>` +
    `</button>`
  ).join('');
  return `<div class="atlas-eco-strip" aria-label="地域の小さな観察記録">${items}</div>`;
}
