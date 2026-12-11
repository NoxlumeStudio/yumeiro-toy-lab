/* ==========================================================================
   VER.3.3 — STORYBOOK JOURNAL UI SECTIONS
   - Advanced Symbiosis Research (6 fields × 3 tiers = 18 tasks + Free Obs)
   - Magic Phenomena Encyclopedia (12 real phenomena + live/recorded observe)
   - Archives, Long-Term Goals, Collection Overview, 15 Achievements & Titles,
     and Verified Milestones
   - Strictly adheres to 960×540 antique storybook parchment & brass aesthetic.
   ========================================================================== */

import {areas, phases} from '../data.mjs';
import {filigreeCorners} from '../ui-ornaments.mjs';
import {resolveStoryVisual} from './story-assets.mjs';
import {isStoryCompleted, isStoryReplayUnlocked} from './story-save.mjs';
import {
  RESEARCH_FIELDS,
  TIER_LABELS,
  STORY_REQUIRED_TASK_IDS,
  RESEARCH_ACHIEVEMENTS
} from './v33-research-data.mjs';
import {
  isPostGameUnlocked,
  evaluateAllResearchTasks,
  buildPhenomenaEncyclopediaView,
  buildLongTermGoals,
  buildCollectionSummary,
  buildMilestonesView,
  buildFreeObservationSuggestions,
  getEquippedTitleLabel
} from './v33-research-engine.mjs';

function esc(str) {
  return String(str ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

/* ==========================================================================
   1. ADVANCED SYMBIOSIS RESEARCH TAB (6 FIELDS × 3 TIERS + FREE OBSERVATION)
   ========================================================================== */

export function renderV33ResearchTab(g, storyEngine, {
  selectedFieldId = 'L',
  selectedTaskId = null,
  failedArt = null
} = {}) {
  const simStory = storyEngine?.simStory ?? null;
  const simEnabled = Boolean(storyEngine?.simEnabled);

  if (!isPostGameUnlocked(g)) {
    const journalVis = resolveStoryVisual('item-celestia-journal', failedArt);
    return `<section class="v33-locked-box ornate-panel" aria-label="高度生命共生研究">
      ${filigreeCorners()}
      ${journalVis?.imgPath ? `<img class="v33-locked-art" src="${journalVis.imgPath}" alt="" decoding="async">` : ''}
      <h3>高度生命共生研究（クリア後に解放）</h3>
      <p>ユメリア六地域の夢の循環を再生し終章を迎えると、ティティ自身の疑問から始まる「6分野・18課題の高度研究」と「自由観察」がここに開かれます。</p>
      <small class="muted">いまの冒険や探索、仲間たちとの思い出も、そのまま未来の研究の土台になります。</small>
    </section>`;
  }

  const allTasks = evaluateAllResearchTasks(g, {simStory, simEnabled});
  const totalCompleted = allTasks.filter(t => t.status === 'completed').length;
  const storyReqDone = STORY_REQUIRED_TASK_IDS.filter(id => allTasks.find(t => t.id === id)?.status === 'completed').length;
  const activeField = RESEARCH_FIELDS.find(f => f.id === selectedFieldId) || RESEARCH_FIELDS[0];
  const fieldTasks = allTasks.filter(t => t.fieldId === activeField.id);
  const pickedTask = fieldTasks.find(t => t.id === selectedTaskId)
    || fieldTasks.find(t => t.status === 'claimable')
    || fieldTasks.find(t => t.status === 'active' || t.status === 'available')
    || fieldTasks[0];

  const fieldTabsHtml = RESEARCH_FIELDS.map(f => {
    const fTasks = allTasks.filter(t => t.fieldId === f.id);
    const doneCnt = fTasks.filter(t => t.status === 'completed').length;
    const hasClaim = fTasks.some(t => t.status === 'claimable');
    const isSel = f.id === activeField.id;
    return `<button type="button" class="v33-field-tab is-${f.accent}${isSel ? ' is-selected' : ''}${hasClaim ? ' has-claim' : ''}" data-act="v33Field" data-arg="${f.id}">
      <span class="v33-field-code">${f.code}</span>
      <span class="v33-field-name">${esc(f.name)}</span>
      <span class="v33-field-prog">${doneCnt}/3</span>
    </button>`;
  }).join('');

  const taskCardsHtml = fieldTasks.map(t => {
    const isSel = t.id === pickedTask?.id;
    const pct = Math.round((t.ratio || 0) * 100);
    return `<button type="button" class="v33-task-card is-${t.status}${isSel ? ' is-selected' : ''}" data-act="v33Task" data-arg="${t.id}">
      <div class="v33-task-top">
        <span class="v33-task-id">${t.id}・${esc(TIER_LABELS[t.tier])}</span>
        <span class="v33-status-tag is-${t.status}">${esc(t.statusLabel)}</span>
      </div>
      <strong>${esc(t.title)}</strong>
      <div class="v33-task-bar"><i style="width:${pct}%"></i></div>
      <small>${t.requiredForStory ? '研究書の主要課題' : '発展的な統合研究'}</small>
    </button>`;
  }).join('');

  let detailHtml = '';
  if (pickedTask) {
    const checksHtml = pickedTask.checks.map(c =>
      `<li class="${c.done ? 'is-done' : ''}"><span>${c.done ? '✓' : '・'}</span>${esc(c.label)}</li>`
    ).join('');

    const prereqNote = pickedTask.missingPrereqs.length
      ? `<p class="v33-prereq-note">解放条件：先に ${pickedTask.missingPrereqs.map(id => allTasks.find(x => x.id === id)?.title || id).join('・')} を完了してください。</p>`
      : '';

    let actionBar = '';
    if (pickedTask.status === 'claimable') {
      actionBar = `<button type="button" class="btn jewel-cta jewel-gold v33-confirm-btn" data-act="v33ConfirmTask" data-arg="${pickedTask.id}">研究成果をまとめる</button>`;
    } else if (pickedTask.status === 'active') {
      actionBar = `<button type="button" class="btn brass-btn" data-act="v33SelectTask" data-arg="">観察対象から外す</button>`;
    } else if (pickedTask.status === 'available') {
      actionBar = `<button type="button" class="btn primary" data-act="v33SelectTask" data-arg="${pickedTask.id}">観察対象に設定する</button>`;
    } else if (pickedTask.status === 'completed') {
      actionBar = `<span class="v33-done-seal">✦ ${pickedTask.completedAtDay}日目に研究完了</span>`;
    }

    const essayHtml = pickedTask.status === 'completed' && pickedTask.essay
      ? `<section class="v33-essay-box">
          <h4>ティティの研究エッセイ</h4>
          <div class="v33-essay-row"><strong>観察した事実</strong><p>${esc(pickedTask.essay.fact)}</p></div>
          <div class="v33-essay-row"><strong>比べて見えたこと</strong><p>${esc(pickedTask.essay.comparison)}</p></div>
          <div class="v33-essay-row"><strong>まだ分からないこと</strong><p>${esc(pickedTask.essay.unknown)}</p></div>
          <div class="v33-essay-row"><strong>次の疑問</strong><p>${esc(pickedTask.essay.nextInquiry)}</p></div>
        </section>`
      : '';

    const relatedLinks = (pickedTask.relatedEventIds || [])
      .map(evId => storyEngine?.getEvent?.(evId))
      .filter(Boolean)
      .slice(0, 3)
      .map(ev => {
        const done = isStoryCompleted(g, ev.id);
        const canOpen = done || (isStoryReplayUnlocked(g, ev.id));
        if (done) {
          return `<button type="button" class="btn brass-btn v33-rel-btn" data-act="storyReplay" data-arg="${esc(ev.id)}">回想：${esc(ev.title)}</button>`;
        }
        return `<button type="button" class="btn plain v33-rel-btn" data-act="v33StartPostGame" data-arg="${esc(ev.id)}">${canOpen ? '物語：' : '関連物語：'}${esc(ev.title)}</button>`;
      }).join('');

    detailHtml = `<section class="v33-task-detail ornate-panel">
      ${filigreeCorners()}
      <div class="v33-detail-head">
        <div>
          <small>${esc(activeField.name)} ／ ${esc(TIER_LABELS[pickedTask.tier])}（${pickedTask.id}）</small>
          <h3>${esc(pickedTask.title)}</h3>
        </div>
        <span class="v33-status-tag is-${pickedTask.status}">${esc(pickedTask.statusLabel)}</span>
      </div>
      <p class="v33-purpose">${esc(pickedTask.purpose)}</p>
      <div class="v33-method-box">
        <strong>観察の進め方</strong>
        <p>${esc(pickedTask.observationMethod)}</p>
        <small class="muted">${esc(simEnabled ? pickedTask.simOnHint : pickedTask.simOffHint)}</small>
      </div>
      ${prereqNote}
      <ul class="v33-check-list">${checksHtml}</ul>
      <div class="v33-action-row">${actionBar}</div>
      ${essayHtml}
      ${relatedLinks ? `<div class="v33-related-row"><span>関連する物語：</span>${relatedLinks}</div>` : ''}
    </section>`;
  }

  const freeSuggestions = buildFreeObservationSuggestions(g, {simStory, simEnabled});
  const freeHtml = `<section class="v33-free-obs ornate-panel">
    <div class="v33-free-head">
      <div>
        <h4>自由観察と次の発見のヒント</h4>
        <small class="muted">課題を選んでいなくても、日々の探索・育成・工房観察の成果はすべて自動で記録されます。</small>
      </div>
      <button type="button" class="btn brass-btn" data-act="v33ObserveNow" data-arg="lab">いまの工房を観察・記録</button>
    </div>
    <div class="v33-free-grid">
      ${freeSuggestions.map(s => `<div class="v33-free-card"><strong>${esc(s.title)}</strong><small>${esc(s.detail)}</small></div>`).join('')}
    </div>
  </section>`;

  return `<section class="v33-research-wrap" aria-label="高度生命共生研究">
    <div class="v33-summary-strip ornate-panel">
      <div class="v33-summary-metrics">
        <span>高度研究 <b>${totalCompleted}</b> / 18課題</span>
        <span>研究書主要課題 <b>${storyReqDone}</b> / ${STORY_REQUIRED_TASK_IDS.length}</span>
        <span>クリア後観察 <b>${g.story?.v33?.aggregates?.postClearObsCount || 0}</b>件</span>
      </div>
      <small class="muted">${esc(activeField.description)}</small>
    </div>
    <div class="v33-field-tabs" role="tablist" aria-label="研究分野">${fieldTabsHtml}</div>
    <div class="v33-research-split">
      <aside class="v33-task-list">${taskCardsHtml}</aside>
      ${detailHtml}
    </div>
    ${freeHtml}
  </section>`;
}

/* ==========================================================================
   2. MAGIC PHENOMENA ENCYCLOPEDIA TAB (12 REAL PHENOMENA)
   ========================================================================== */

export function renderV33PhenomenaTab(g, storyEngine, {
  selectedPhenomId = null,
  activePhenomena = [],
  failedArt = null
} = {}) {
  const simStory = storyEngine?.simStory ?? null;
  const simEnabled = Boolean(storyEngine?.simEnabled);
  const view = buildPhenomenaEncyclopediaView(g, {simStory, simEnabled, activePhenomena});
  const picked = view.entries.find(e => e.id === selectedPhenomId) || view.entries[0];

  const observableBanner = view.observable.filter(o => !o.alreadyObserved).length > 0
    ? `<div class="v33-phenom-alert ornate-panel">
        <div>
          <strong>✦ 観察できる魔法現象が ${view.observable.filter(o => !o.alreadyObserved).length}件 あります</strong>
          <small class="muted">発生した現象をティティが観察・記録すると、魔法現象図鑑と研究記録へ収められます。</small>
        </div>
        <div class="v33-phenom-alert-btns">
          ${view.observable.filter(o => !o.alreadyObserved).slice(0, 3).map((o, idx) =>
            `<button type="button" class="btn primary" data-act="v33ObservePhenom" data-arg="${idx}">「${esc(o.name)}」を記録${o.isFirstDiscovery ? '（初発見）' : '（比較）'}</button>`
          ).join('')}
        </div>
      </div>`
    : '';

  const gridHtml = view.entries.map(entry => {
    const isSel = entry.id === picked?.id;
    const bgVis = entry.discovered ? resolveStoryVisual(entry.visualBg, failedArt) : null;
    const hasObs = entry.observableNow.length > 0;
    return `<button type="button" class="v33-phenom-card${entry.discovered ? ' is-discovered' : ' is-unknown'}${isSel ? ' is-selected' : ''}${hasObs ? ' is-observable' : ''}" data-act="v33Phenomenon" data-arg="${entry.id}">
      <div class="v33-phenom-thumb tone-${entry.fxTone}">
        ${bgVis?.imgPath ? `<img src="${bgVis.imgPath}" alt="" decoding="async">` : '<span class="v33-phenom-sigil" aria-hidden="true">✦</span>'}
        <span class="v33-phenom-scope">${esc(entry.scopeLabel)}</span>
        ${hasObs ? '<span class="v33-phenom-live-dot">観察可</span>' : ''}
      </div>
      <strong>${entry.discovered ? esc(entry.name) : `？？？ #${String(entry.order).padStart(2, '0')}`}</strong>
      <small>${entry.discovered ? `観察 ${entry.totalObserved}回` : esc(entry.areaNames.slice(0, 2).join('・'))}</small>
    </button>`;
  }).join('');

  let detailHtml = '';
  if (picked) {
    const bgVis = resolveStoryVisual(picked.visualBg, failedArt);
    const first = picked.firstObserved;
    const firstPlace = first && Number.isInteger(first.areaId) && areas[first.areaId]
      ? areas[first.areaId].name
      : '星屑工房';
    detailHtml = `<section class="v33-phenom-detail ornate-panel">
      ${filigreeCorners()}
      <div class="v33-phenom-hero tone-${picked.fxTone}${picked.discovered ? '' : ' is-silhouette'}">
        ${picked.discovered && bgVis?.imgPath ? `<img src="${bgVis.imgPath}" alt="" decoding="async">` : ''}
        <div class="v33-phenom-hero-fx" aria-hidden="true"></div>
        <div class="v33-phenom-hero-cap">
          <span>${esc(picked.scopeLabel)} ／ No.${String(picked.order).padStart(2, '0')}</span>
          <h3>${picked.discovered ? esc(picked.name) : '未発見の魔法現象'}</h3>
        </div>
      </div>
      <div class="v33-phenom-body">
        <div class="v33-phenom-tags">
          <span>関連場所：${esc(picked.areaNames.join('・'))}</span>
          ${picked.relatedSkills.length ? `<span>関連能力：${esc(picked.relatedSkills.join('・'))}</span>` : ''}
        </div>
        ${picked.discovered
          ? `<p>${esc(picked.desc)}</p>
             <div class="v33-study-note"><strong>ティティの考察</strong><p>${esc(picked.studyNote)}</p></div>
             ${first ? `<div class="v33-first-obs-box">
               <strong>初回観察の記録</strong>
               <small>${first.day}日目 ・ ${esc(firstPlace)}（${esc(phases[first.phase] || '昼')}）</small>
               ${first.participants?.length ? `<small>居合わせた仲間：${esc(first.participants.join('・'))}</small>` : ''}
               <p>${esc(first.summary)}</p>
             </div>` : ''}
             <div class="v33-comp-box">
               <strong>比較観察の記録（${picked.comparisons.length}件）</strong>
               ${picked.comparisons.length
                 ? `<ul>${picked.comparisons.slice(-4).reverse().map(c =>
                     `<li><span>${c.day}日目・${esc(c.diffLabel)}</span><small>${esc(c.note)}</small></li>`
                   ).join('')}</ul>`
                 : '<small class="muted">別の時間帯・地域・仲間や能力の組み合わせで再観察すると、比較記録が追記されます。</small>'}
             </div>`
          : `<div class="v33-hint-box">
               <strong>発見のヒント</strong>
               <p>${esc(picked.hint)}</p>
               ${!simEnabled ? '<small class="muted">※ 設定で「トイメルの自律生活」を有効にすると、工房や探索地域で魔法現象と出会えます。</small>' : ''}
             </div>`}
      </div>
    </section>`;
  }

  return `<section class="v33-phenom-wrap" aria-label="魔法現象図鑑">
    <div class="v33-summary-strip ornate-panel">
      <div class="v33-summary-metrics">
        <span>魔法現象図鑑 <b>${view.discoveredCount}</b> / ${view.total}種</span>
        <span>比較観察 <b>${g.story?.v33?.aggregates?.comparisonCount || 0}</b>件</span>
      </div>
      <small class="muted">発生した現象を観察・記録して初めて図鑑に載ります。同じ出来事の重複計上はされません。</small>
    </div>
    ${observableBanner}
    <div class="v33-phenom-split">
      <div class="v33-phenom-grid">${gridHtml}</div>
      ${detailHtml}
    </div>
  </section>`;
}

/* ==========================================================================
   3. ARCHIVES, LONG-TERM GOALS, COLLECTION OVERVIEW, 15 ACHIEVEMENTS & MILESTONES
   ========================================================================== */

export function renderV33ArchivesAndMasteryTab(g, storyEngine, {
  archiveSubTab = 'records',
  archives = [],
  failedArt = null
} = {}) {
  const simStory = storyEngine?.simStory ?? null;
  const simEnabled = Boolean(storyEngine?.simEnabled);
  const v33 = g?.story?.v33;
  const earnedCount = Object.keys(v33?.achievements || {}).length;
  const equippedTitle = getEquippedTitleLabel(g);

  const subTabs = [
    {id: 'records', label: `研究記録（${archives.filter(a => a.unlocked).length}/${archives.length}）`},
    {id: 'goals', label: '長期目標・収集'},
    {id: 'achievements', label: `研究功績・称号（${earnedCount}/${RESEARCH_ACHIEVEMENTS.length}）`},
    {id: 'milestones', label: '記念日・節目'}
  ];

  const subBar = `<div class="v33-subtab-row" role="tablist">
    ${subTabs.map(t => `<button type="button" class="sj-album-chip${archiveSubTab === t.id ? ' is-selected' : ''}" data-act="v33ArchiveSub" data-arg="${t.id}">${esc(t.label)}</button>`).join('')}
    ${equippedTitle ? `<span class="v33-equipped-ribbon">✦ 現在の称号「${esc(equippedTitle)}」</span>` : ''}
  </div>`;

  let bodyHtml = '';

  if (archiveSubTab === 'goals') {
    const goals = buildLongTermGoals(g, storyEngine, {simStory, simEnabled});
    const col = buildCollectionSummary(g, storyEngine, {simStory, simEnabled});
    bodyHtml = `<div class="v33-goals-layout">
      <section class="ornate-panel v33-goals-box">
        <h4>いま取り組める長期目標</h4>
        <div class="v33-goal-list">
          ${goals.map(gl => `<article class="v33-goal-card${gl.done ? ' is-done' : ''}">
            <div>
              <span class="v33-goal-cat">${esc(gl.category)}</span>
              <strong>${esc(gl.title)}</strong>
              <small>${esc(gl.detail)}</small>
            </div>
            <div class="v33-goal-right">
              <span class="v33-goal-prog">${esc(gl.progressText)}</span>
              ${!gl.done && gl.action ? `<button type="button" class="btn brass-btn" data-act="${gl.action.act}" data-arg="${gl.action.arg}">開く</button>` : '<span class="v33-done-seal">達成</span>'}
            </div>
          </article>`).join('')}
        </div>
      </section>
      <section class="ornate-panel v33-col-box">
        <h4>収集・研究の全体見取り図</h4>
        <div class="v33-col-grid">
          <div class="v33-col-item"><span>トイメル図鑑（発見済）</span><b>${col.species.discovered} / ${col.species.total}種</b><small>現在所持：${col.species.ownedUnique}種（計${col.species.totalPets}体）</small></div>
          <div class="v33-col-item"><span>高度生命共生研究</span><b>${col.research.completed} / ${col.research.total}課題</b><small>6分野×3段階</small></div>
          <div class="v33-col-item"><span>魔法現象図鑑</span><b>${col.phenomena.discovered} / ${col.phenomena.total}種</b><small>工房4種・地域8種</small></div>
          <div class="v33-col-item"><span>研究功績・称号</span><b>${col.achievements.earned} / ${col.achievements.total}件</b><small>記念称号のみ（能力補正なし）</small></div>
          <div class="v33-col-item"><span>メイン物語（全8章）</span><b>${col.stories.mainCompleted} / ${col.stories.mainTotal}話</b><small>クリア後物語：${col.stories.postGameCompleted} / ${col.stories.postGameTotal}話</small></div>
          <div class="v33-col-item"><span>素材・原型玩具（発見済）</span><b>素材 ${col.materials.discovered}/${col.materials.total}</b><small>原型玩具 ${col.toys.discovered}/${col.toys.total}種</small></div>
        </div>
        <p class="v33-unbounded-note">上限のない継続記録（達成率の分母には含めません）：思い出アルバム ${col.unbounded.albumEntries}件 ／ クリア後観察 ${col.unbounded.observations}件 ／ 比較観察 ${col.unbounded.comparisons}件</p>
      </section>
    </div>`;
  } else if (archiveSubTab === 'achievements') {
    bodyHtml = `<div class="v33-ach-head-note ornate-panel">
      <p>研究功績と称号はすべて純粋な記念です。能力補正や報酬倍率、コンテンツ制限はありません。一度獲得した称号は編成や仲間が変わっても失われません。</p>
      ${equippedTitle ? '<button type="button" class="btn plain" data-act="v33EquipTitle" data-arg="">称号表示を外す</button>' : ''}
    </div>
    <div class="v33-ach-grid">
      ${RESEARCH_ACHIEVEMENTS.map(ach => {
        const rec = v33?.achievements?.[ach.id] || null;
        const earned = Boolean(rec);
        const isEquipped = v33?.equippedTitleId === ach.id;
        return `<article class="v33-ach-card ornate-panel${earned ? ' is-earned' : ' is-locked'}${isEquipped ? ' is-equipped' : ''}">
          <div class="v33-ach-top">
            <span class="v33-ach-num">#${String(ach.order).padStart(2, '0')}</span>
            <span class="v33-status-tag ${earned ? 'is-completed' : 'is-locked'}">${earned ? `${rec.earnedAtDay}日目獲得` : '未獲得'}</span>
          </div>
          <h4>称号「${esc(ach.title)}」</h4>
          <small class="v33-ach-name">${esc(ach.name)}</small>
          <p>${esc(ach.desc)}</p>
          ${earned
            ? `<button type="button" class="btn ${isEquipped ? 'primary' : 'brass-btn'}" data-act="v33EquipTitle" data-arg="${isEquipped ? '' : ach.id}">${isEquipped ? '表示中（外す）' : 'この称号をつける'}</button>`
            : ''}
        </article>`;
      }).join('')}
    </div>`;
  } else if (archiveSubTab === 'milestones') {
    const msList = buildMilestonesView(g, {simStory, simEnabled});
    bodyHtml = `<div class="v33-ms-list">
      ${msList.map(m => {
        const vis = m.assetId ? resolveStoryVisual(m.assetId, failedArt) : null;
        return `<article class="v33-ms-card ornate-panel">
          ${vis?.imgPath ? `<img class="v33-ms-thumb" src="${vis.imgPath}" alt="" decoding="async">` : '<span class="v33-ms-emblem" aria-hidden="true">✦</span>'}
          <div>
            <small>${Number.isInteger(m.day) ? `${m.day}日目` : '大切な節目の記録'}</small>
            <h4>${esc(m.label)}</h4>
            <p>${esc(m.detail)}</p>
          </div>
        </article>`;
      }).join('')}
    </div>`;
  } else {
    bodyHtml = `<div class="sj-archive-grid">${archives.map(arc => `<article class="sj-archive-card ornate-panel${arc.unlocked ? '' : ' is-locked'}">
      <div class="sj-archive-head">
        <strong>${arc.unlocked ? esc(arc.title) : '未解読の研究記録'}</strong>
        <span class="sj-status ${arc.unlocked ? 'is-done' : 'is-locked'}">${arc.unlocked ? '閲覧可' : '未発見'}</span>
      </div>
      <p>${arc.unlocked ? esc(arc.excerpt) : '物語と各地の研究を進めると、セレスティアやティティの研究記録がここへ集まります。'}</p>
    </article>`).join('')}</div>`;
  }

  return `<section class="v33-mastery-wrap" aria-label="研究記録と功績">
    ${subBar}
    ${bodyHtml}
  </section>`;
}
