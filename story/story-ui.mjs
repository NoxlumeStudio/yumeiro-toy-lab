import {resolveStoryVisual,storyFallbackSvg} from './story-assets.mjs';
import {CHAPTERS,getChapterStatus,getCurrentStoryObjective} from './story-chapters.mjs';
import {isStoryCompleted,isStoryReplayUnlocked} from './story-save.mjs';
import {escapeStoryHtml} from './story-cast.mjs';
import {svgIcon,filigreeCorners,areaBackdropSvg,labBackdropSvg,openingBackdropSvg} from '../ui-ornaments.mjs';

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
  return `<div class="story-actor-slot is-${side}${echoCls}${exprCls}">${inner}${placeholderTag}</div>`;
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
   STORY JOURNAL & REPLAY SCREEN (研究日誌・物語回想)
   ========================================================================== */

export function renderStoryJournalScreen(g, storyEngine, {selectedChapterId = null, journalTab = 'chapters'} = {}) {
  const obj = getCurrentStoryObjective(g);
  const activeChId = selectedChapterId || obj.chapter.id;
  const activeCh = CHAPTERS.find(c => c.id === activeChId) ?? CHAPTERS[0];
  const chEvents = storyEngine.getEventsByChapter(activeCh.id).filter(e => !e.developerSampleOnly);
  const allMain = storyEngine.getAllEvents().filter(e => !e.developerSampleOnly);
  const readCount = allMain.filter(e => isStoryCompleted(g, e.id)).length;
  const unlockedCount = allMain.filter(e => isStoryReplayUnlocked(g, e.id)).length;
  const archives = storyEngine.getUnlockedArchives();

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

  return `<div class="heading">
      <div>
        <h2>研究日誌・物語の回想</h2>
        <p class="muted">全8章のメインストーリー進行・回想と、祖母セレスティアの研究記録を確認できます。</p>
      </div>
      <span class="hud-chip">${svgIcon('book', 'ico')}既読 <b>${readCount}</b> / ${allMain.length}（回想可 ${unlockedCount}）</span>
    </div>
    <section class="sj-objective-banner ornate-panel">
      ${filigreeCorners()}
      <div class="sj-obj-left">
        <span class="ritual-kicker">${escapeStoryHtml(obj.chapter.code)} ・ ${escapeStoryHtml(obj.chapter.title)}</span>
        <h3>現在の物語目標：${escapeStoryHtml(obj.label)}</h3>
        <p class="muted">${escapeStoryHtml(obj.detail)}</p>
      </div>
      <div class="sj-tab-switch">
        <button type="button" class="btn ${journalTab === 'chapters' ? 'primary' : 'brass-btn'}" data-act="storyTab" data-arg="chapters">章・回想一覧</button>
        <button type="button" class="btn ${journalTab === 'archives' ? 'primary' : 'brass-btn'}" data-act="storyTab" data-arg="archives">研究記録（${archives.filter(a => a.unlocked).length}/${archives.length}）</button>
      </div>
    </section>
    ${journalTab === 'archives'
      ? `<div class="sj-archive-grid">${archiveCardsHtml}</div>`
      : `<div class="sj-layout">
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
        </div>`
    }`;
}
