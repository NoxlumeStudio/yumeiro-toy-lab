import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

import {areas} from '../data.mjs';
import {assets} from '../assets.mjs';
import {installed} from '../asset-files.mjs';
import {MAIN_STORY_EVENTS} from '../story/story-registry.mjs';
import {CHAPTERS, CHAPTER_MAP, CELESTIA_ARCHIVES} from '../story/story-chapters.mjs';
import {storyAssetCatalog} from '../story/story-assets.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

function csvEscape(v) {
  const s = String(v ?? '');
  if (/[",\n\r]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

/* ==========================================================================
   1. AUTO-GENERATE FULL SCRIPT (yumeiro-v3.1-main-story-full-script.md)
   ========================================================================== */

let totalDialogueSteps = 0;
let totalChoiceSteps = 0;
let totalChars = 0;

const scriptLines = [];
scriptLines.push('# ゆめいろトイラボ Ver.3.1 メインストーリー全8章 完全台本（実装データ自動生成版）');
scriptLines.push('');
scriptLines.push('本台本は現行実装の `story/data/act1-prologue-ch2.mjs`、`story/data/act2-ch3-ch5.mjs`、`story/data/act3-final-epilogue.mjs` から直接自動生成されたものであり、ゲーム内で再生される全56イベントと100%一致する。');
scriptLines.push('');
scriptLines.push('## 目次（全8章・全56イベント）');
for (const ch of CHAPTERS) {
  const evs = MAIN_STORY_EVENTS.filter(e => e.chapterId === ch.id);
  scriptLines.push(`- **${ch.code}「${ch.title}」**（${ch.actTitle} ／ 舞台：${ch.stageName} ／ ${evs.length}イベント）`);
}
scriptLines.push('');

for (const ch of CHAPTERS) {
  const evs = MAIN_STORY_EVENTS.filter(e => e.chapterId === ch.id);
  scriptLines.push('---');
  scriptLines.push('');
  scriptLines.push(`## ${ch.code}「${ch.title}」`);
  scriptLines.push(`- **幕**: ${ch.actTitle}`);
  scriptLines.push(`- **舞台**: ${ch.stageName}${Number.isInteger(ch.areaId) ? `（areaId=${ch.areaId}：${areas[ch.areaId].name}）` : ''}`);
  scriptLines.push(`- **テーマ**: ${ch.theme}`);
  scriptLines.push(`- **あらすじ**: ${ch.summary}`);
  scriptLines.push('');

  for (const ev of evs) {
    scriptLines.push(`### ${ev.order}. ${ev.title} (\`${ev.id}\`)`);
    scriptLines.push(`- **発生場所**: ${ev.locationLabel || ch.stageName} ／ **背景**: \`${ev.defaultBg || 'scene-lab'}\` ／ **BGM**: \`${ev.bgm || 'inherit'}\``);
    scriptLines.push(`- **発火画面**: \`${(ev.allowedScreens || []).join(', ')}\` ／ **トリガー**: \`${(ev.triggers || []).join(', ')}\` ／ **優先度**: ${ev.priority ?? 50}`);
    if (ev.requires?.length) scriptLines.push(`- **前提イベント**: \`${ev.requires.join(', ')}\``);
    if (ev.chainNext) scriptLines.push(`- **連続再生先**: \`${ev.chainNext}\``);
    if (ev.conditions) scriptLines.push(`- **発生条件**: \`${JSON.stringify(ev.conditions)}\``);
    scriptLines.push('');

    for (const s of ev.steps) {
      if (s.type === 'say') {
        totalDialogueSteps++;
        totalChars += (s.text || '').length;
        const meta = [s.portrait ? `portrait:${s.portrait}` : '', s.pet ? `pet:${s.pet}` : '', s.prop ? `prop:${s.prop}` : '', s.se ? `se:${s.se}` : '', s.when ? `when:${JSON.stringify(s.when)}` : ''].filter(Boolean).join(' / ');
        scriptLines.push(`- **${s.speaker || 'ティティ'}**${meta ? ` *(${meta})*` : ''}: ${s.text}`);
      } else if (s.type === 'narrate') {
        totalDialogueSteps++;
        totalChars += (s.text || '').length;
        const meta = [s.bg ? `bg:${s.bg}` : '', s.pet ? `pet:${s.pet}` : '', s.prop ? `prop:${s.prop}` : '', s.fx ? `fx:${s.fx}` : '', s.when ? `when:${JSON.stringify(s.when)}` : ''].filter(Boolean).join(' / ');
        scriptLines.push(`- *[地の文${meta ? ` / ${meta}` : ''}]* ${s.text}`);
      } else if (s.type === 'letter') {
        totalDialogueSteps++;
        totalChars += (s.text || '').length;
        scriptLines.push(`- **[手紙：${s.title || 'セレスティアの手紙'}]**`);
        scriptLines.push(`  > ${String(s.text || '').replace(/\n/g, '\n  > ')}`);
      } else if (s.type === 'journal') {
        totalDialogueSteps++;
        totalChars += (s.text || '').length;
        scriptLines.push(`- **[研究記録：${s.title || '研究日誌'}]**`);
        scriptLines.push(`  > ${String(s.text || '').replace(/\n/g, '\n  > ')}`);
      } else if (s.type === 'observe') {
        totalDialogueSteps++;
        totalChars += (s.text || '').length;
        const meta = [s.pet ? `pet:${s.pet}` : '', s.when ? `when:${JSON.stringify(s.when)}` : ''].filter(Boolean).join(' / ');
        scriptLines.push(`- **[観察メモ${meta ? ` / ${meta}` : ''}]** ${s.text}`);
      } else if (s.type === 'choice') {
        totalChoiceSteps++;
        totalChars += (s.text || '').length;
        scriptLines.push(`- **[選択肢 \`${s.choiceKey || s.id}\`]** ${s.text}`);
        for (const opt of (s.options || [])) {
          totalChars += (opt.label || '').length;
          scriptLines.push(`  - \`${opt.id}\`: ${opt.label}${opt.goto ? ` → \`${opt.goto}\`` : ''}${opt.setFlag ? ` *(flag: ${opt.setFlag.key}=${JSON.stringify(opt.setFlag.value)})*` : ''}`);
        }
      } else if (s.type === 'memoryMontage') {
        totalDialogueSteps++;
        scriptLines.push(`- **[動的演出：旅の思い出モンタージュ \`memoryMontage\`]** プレイヤーの実際の覚醒・地域修復・進化/夢融合・Ver.3.0.2友情/魔法現象（ON時）・最終同行メンバーから3〜5枚のカードを動的生成表示。`);
      } else if (s.type === 'branch') {
        const branches = (s.cases || []).map(c => `${JSON.stringify(c.when)}→${c.goto}`).join(', ');
        scriptLines.push(`- *[条件分岐 \`${s.id}\`]* ${branches}${s.elseGoto ? `, else→${s.elseGoto}` : ''}`);
      }
    }
    scriptLines.push('');
  }
}

scriptLines.push('---');
scriptLines.push('');
scriptLines.push('## 付録：セレスティア研究記録アーカイブ（全7件）');
for (const arc of CELESTIA_ARCHIVES) {
  scriptLines.push(`- **${arc.title}** (\`${arc.id}\` / ${CHAPTER_MAP[arc.chapterId]?.code ?? arc.chapterId})`);
  scriptLines.push(`  > ${arc.excerpt}`);
}
scriptLines.push('');
scriptLines.push(`## 統計サマリ`);
scriptLines.push(`- 章数: ${CHAPTERS.length}章`);
scriptLines.push(`- メインストーリーイベント数: ${MAIN_STORY_EVENTS.length}件`);
scriptLines.push(`- 表示ステップ総数（会話・地の文・手紙・記録・観察・モンタージュ）: ${totalDialogueSteps}ステップ`);
scriptLines.push(`- 選択肢ステップ数: ${totalChoiceSteps}箇所`);
scriptLines.push(`- 実装台本総文字数（本文・選択肢ラベル合計）: ${totalChars.toLocaleString('ja-JP')}文字`);

fs.writeFileSync(path.join(ROOT, 'yumeiro-v3.1-main-story-full-script.md'), scriptLines.join('\n') + '\n', 'utf8');

/* ==========================================================================
   2. AUTO-GENERATE EVENTS CSV (yumeiro-v3.1-main-story-events.csv)
   ========================================================================== */

const evCsvHeader = [
  'event_id', 'chapter_id', 'chapter_code', 'chapter_title', 'order',
  'title', 'category', 'required', 'area_id', 'area_name', 'location_label',
  'allowed_screens', 'triggers', 'priority', 'requires', 'chain_next',
  'conditions_json', 'default_bg', 'bgm', 'presentable_steps', 'has_choice',
  'has_sim_branch', 'replayable', 'new_assets_used'
];

const newAssetIds = new Set(Object.keys(storyAssetCatalog));

function collectEventAssets(ev) {
  const found = new Set();
  if (ev.defaultBg) found.add(ev.defaultBg);
  for (const s of ev.steps) {
    for (const k of ['bg', 'portrait', 'portraitRight', 'pet', 'prop', 'asset']) {
      if (s[k] && typeof s[k] === 'string' && !s[k].startsWith('$')) found.add(s[k]);
    }
  }
  return [...found];
}

const evCsvRows = [evCsvHeader.map(csvEscape).join(',')];
for (const ev of MAIN_STORY_EVENTS) {
  const ch = CHAPTER_MAP[ev.chapterId];
  const presentable = ev.steps.filter(s => ['say', 'narrate', 'letter', 'journal', 'observe', 'choice', 'memoryMontage'].includes(s.type)).length;
  const hasChoice = ev.steps.some(s => s.type === 'choice');
  const hasSimBranch = JSON.stringify(ev.steps).includes('simEnabled') || JSON.stringify(ev.steps).includes('simRelationship') || JSON.stringify(ev.steps).includes('simRegionEcology') || ev.steps.some(s => s.type === 'memoryMontage');
  const usedNew = collectEventAssets(ev).filter(a => newAssetIds.has(a));

  evCsvRows.push([
    ev.id,
    ev.chapterId,
    ch?.code ?? '',
    ch?.title ?? '',
    ev.order,
    ev.title,
    ev.category || 'main',
    ev.required !== false ? 'true' : 'false',
    Number.isInteger(ev.areaId) ? ev.areaId : '',
    Number.isInteger(ev.areaId) ? areas[ev.areaId].name : '星屑工房',
    ev.locationLabel || ch?.stageName || '',
    (ev.allowedScreens || []).join('|'),
    (ev.triggers || []).join('|'),
    ev.priority ?? 50,
    (ev.requires || []).join('|'),
    ev.chainNext || '',
    JSON.stringify(ev.conditions ?? true),
    ev.defaultBg || '',
    ev.bgm || '',
    presentable,
    hasChoice ? 'true' : 'false',
    hasSimBranch ? 'true' : 'false',
    ev.replayable !== false ? 'true' : 'false',
    usedNew.join('|')
  ].map(csvEscape).join(','));
}

fs.writeFileSync(path.join(ROOT, 'yumeiro-v3.1-main-story-events.csv'), evCsvRows.join('\n') + '\n', 'utf8');

/* ==========================================================================
   3. AUTO-GENERATE ASSETS CSV (yumeiro-v3.1-story-assets.csv)
   ========================================================================== */

// Scan which existing official assets are directly referenced by Main Story
const existingAssetUsage = new Map();
for (const ev of MAIN_STORY_EVENTS) {
  for (const assetId of collectEventAssets(ev)) {
    if (!newAssetIds.has(assetId) && Object.hasOwn(assets, assetId)) {
      if (!existingAssetUsage.has(assetId)) existingAssetUsage.set(assetId, []);
      existingAssetUsage.get(assetId).push(ev.id);
    }
  }
}

const assetCsvHeader = [
  'asset_id', 'filename', 'relative_path', 'classification', 'priority',
  'kind', 'aspect_ratio', 'gen_resolution', 'delivery_resolution', 'transparent',
  'layer', 'status', 'fallback_strategy', 'used_in_events', 'alt_description'
];

const assetCsvRows = [assetCsvHeader.map(csvEscape).join(',')];

// First list the 9 new Ver.3.1 story assets
for (const a of Object.values(storyAssetCatalog)) {
  assetCsvRows.push([
    a.id,
    a.filename,
    a.path,
    'new_v3.1_story',
    a.priority,
    a.kind,
    a.aspect,
    a.genResolution,
    a.deliveryResolution,
    a.transparent ? 'true' : 'false',
    a.layer,
    'placeholder_waiting_art',
    a.fallbackExistingId ? `existing:${a.fallbackExistingId}+${a.fallbackKind}` : a.fallbackKind,
    (a.usedIn || []).join('|'),
    a.alt
  ].map(csvEscape).join(','));
}

// Then list all directly reused official Ver.2.1 assets (out of 132 total)
for (const [id, evIds] of [...existingAssetUsage.entries()].sort((a, b) => a[0].localeCompare(b[0]))) {
  const meta = assets[id];
  assetCsvRows.push([
    id,
    `${id}.webp`,
    meta.path || `./art/final/${id}.webp`,
    'reused_existing_132',
    'existing',
    id.startsWith('area-') || id.startsWith('scene-') ? 'bg' : id.startsWith('event-') ? 'still' : id.startsWith('titi') ? 'portrait' : id.startsWith('species-') ? 'species' : 'prop',
    id.startsWith('titi') || id.startsWith('species-') ? '3:4 / 1:1' : '16:9',
    'existing_official',
    'existing_official',
    id.startsWith('titi') || id.startsWith('species-') || id.startsWith('toy-') ? 'true' : 'false',
    id.startsWith('area-') || id.startsWith('scene-') || id.startsWith('event-') ? 'bg' : 'actor',
    installed.includes(id) ? 'official_installed' : 'missing',
    'none_needed',
    evIds.join('|'),
    meta.alt || id
  ].map(csvEscape).join(','));
}

fs.writeFileSync(path.join(ROOT, 'yumeiro-v3.1-story-assets.csv'), assetCsvRows.join('\n') + '\n', 'utf8');

console.log(JSON.stringify({
  chapters: CHAPTERS.length,
  events: MAIN_STORY_EVENTS.length,
  dialogueSteps: totalDialogueSteps,
  choiceSteps: totalChoiceSteps,
  totalChars,
  newStoryAssets: Object.keys(storyAssetCatalog).length,
  directlyReusedOfficialAssets: existingAssetUsage.size,
  totalOfficialInstalled: installed.length
}, null, 2));
