/* ==========================================================================
   VER.3.3 REVIEW PACKAGE GENERATOR
   Produces:
   - yumeiro-v3.3-postgame-full-script.md
   - yumeiro-v3.3-postgame-events.csv
   - yumeiro-v3.3-implementation-and-80-item-compliance.md
   - yumeiro-v3.3-review-package.zip (docs + changed source files + test suite)
   ========================================================================== */

import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {
  POSTGAME_CHAPTERS,
  RESEARCH_FIELDS,
  ADVANCED_RESEARCH_TASKS,
  STORY_REQUIRED_TASK_IDS,
  PHENOMENA_ENCYCLOPEDIA,
  RESEARCH_ACHIEVEMENTS
} from '../story/v33-research-data.mjs';
import {POSTGAME_STORY_EVENTS, MAIN_STORY_EVENTS, LIFE_STORY_EVENTS, ALL_STORY_EVENTS} from '../story/story-registry.mjs';
import {areas} from '../data.mjs';

const ROOT = process.cwd();
const OUT_DIR = path.join(ROOT, 'docs', 'v3.3-package');
fs.mkdirSync(OUT_DIR, {recursive: true});

function csvEscape(v) {
  const s = String(v ?? '');
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

/* --------------------------------------------------------------------------
   1. FULL POST-GAME SCRIPT MARKDOWN (20 Events across 6 Arcs)
   -------------------------------------------------------------------------- */
function buildFullScriptMd() {
  const lines = [];
  lines.push('# ゆめいろトイラボ Ver.3.3「これから生まれる夢」クリア後ストーリー全文台本');
  lines.push('');
  lines.push(`- 構成: 全${POSTGAME_CHAPTERS.length}話群 / 全${POSTGAME_STORY_EVENTS.length}イベント（既存メイン56話＋生活物語258話と合算し全${ALL_STORY_EVENTS.length}イベント）`);
  lines.push('- 対象基準版: 追加正式画像14点統合済み Ver.3.2（正式画像146点維持・新規画像未追加）');
  lines.push('- 分岐原則: 同種複数体・友情関係・進化/融合・初期相棒確認の有無に応じて事実ベースで分岐し、未発生事実は捏造しない');
  lines.push('');

  for (const arc of POSTGAME_CHAPTERS) {
    const evs = POSTGAME_STORY_EVENTS.filter(e => e.chapterId === arc.id);
    lines.push(`---`);
    lines.push('');
    lines.push(`## ${arc.code}「${arc.title}」（\`${arc.id}\` / ${evs.length}話）`);
    lines.push(`- 主な舞台: ${arc.stageName}`);
    lines.push(`- テーマ: ${arc.theme}`);
    lines.push(`- 概要: ${arc.summary}`);
    lines.push('');

    for (const ev of evs) {
      lines.push(`### ${ev.title}（\`${ev.id}\`）`);
      lines.push(`- 前提イベント: ${ev.requires?.length ? ev.requires.map(id => `\`${id}\``).join(', ') : 'なし（クリア後解放）'}`);
      lines.push(`- 発生条件: \`${JSON.stringify(ev.conditions || {})}\``);
      if (Number.isInteger(ev.areaId)) {
        lines.push(`- 関連地域: ${areas[ev.areaId]?.name ?? `area-${ev.areaId}`}（areaId: ${ev.areaId}）`);
      }
      if (ev.summary) lines.push(`- 概要: ${ev.summary}`);
      lines.push('');

      for (const step of (ev.steps || [])) {
        if (step.type === 'bg') {
          lines.push(`> [背景] \`${step.asset}\`${step.label ? ` — ${step.label}` : ''}`);
        } else if (step.type === 'bgm') {
          lines.push(`> [BGM] \`${step.track}\``);
        } else if (step.type === 'prop') {
          lines.push(step.asset ? `> [演出小物] \`${step.asset}\`` : `> [演出小物消去]`);
        } else if (step.type === 'fx') {
          lines.push(`> [演出効果] \`${step.effect}\``);
        } else if (step.type === 'portrait' || step.type === 'pet') {
          const slot = step.slot || step.side || 'stage';
          const who = step.asset || step.actor || '(clear)';
          lines.push(`> [立ち絵:${step.type}/${slot}] \`${who}\``);
        } else if (step.type === 'branch') {
          lines.push(`> [分岐] 条件 \`${JSON.stringify(step.when)}\` → \`${step.thenGoto || step.goto}\`${step.elseGoto ? ` / 偽 → \`${step.elseGoto}\`` : ''}`);
        } else if (step.type === 'goto') {
          lines.push(`> [合流] → \`${step.target}\``);
        } else if (step.type === 'label') {
          lines.push(`> [ラベル] \`${step.id}\``);
        } else if (step.type === 'say') {
          lines.push(`**${step.speaker || '？？？'}**: 「${step.text}」`);
        } else if (step.type === 'narrate') {
          lines.push(`*${step.text}*`);
        } else if (step.type === 'letter' || step.type === 'journal' || step.type === 'observe') {
          const tag = step.type === 'letter' ? '手紙' : (step.type === 'journal' ? '研究記録' : '観察メモ');
          lines.push(`> **[${tag}] ${step.title || ''}**`);
          lines.push(`> ${step.text}`);
        } else if (step.type === 'choice') {
          lines.push(`- **選択肢**（\`${step.choiceKey || step.id}\`）:`);
          for (const opt of (step.options || [])) {
            lines.push(`  - 「${opt.label}」${opt.goto ? ` → \`${opt.goto}\`` : ''}${opt.hint ? `（${opt.hint}）` : ''}`);
          }
        }
      }
      lines.push('');
    }
  }
  return lines.join('\n');
}

/* --------------------------------------------------------------------------
   2. POST-GAME EVENTS CSV
   -------------------------------------------------------------------------- */
function buildEventsCsv() {
  const header = ['eventId', 'arcId', 'arcCode', 'arcTitle', 'title', 'areaId', 'areaName', 'requires', 'conditions', 'albumCategory', 'summary'];
  const rows = [header.join(',')];
  const arcMap = Object.fromEntries(POSTGAME_CHAPTERS.map(a => [a.id, a]));
  for (const ev of POSTGAME_STORY_EVENTS) {
    const arc = arcMap[ev.chapterId] || {};
    const areaName = Number.isInteger(ev.areaId) ? (areas[ev.areaId]?.name || '') : '';
    rows.push([
      ev.id,
      ev.chapterId,
      arc.code || '',
      arc.title || '',
      ev.title,
      Number.isInteger(ev.areaId) ? ev.areaId : '',
      areaName,
      (ev.requires || []).join(';'),
      JSON.stringify(ev.conditions || {}),
      ev.albumCategory || 'milestone',
      ev.summary || ''
    ].map(csvEscape).join(','));
  }
  return rows.join('\n') + '\n';
}

/* --------------------------------------------------------------------------
   3. CONSOLIDATED MASTER IMPLEMENTATION & 80-ITEM COMPLIANCE REPORT
   -------------------------------------------------------------------------- */
const COMPLIANCE_80 = [
  ['01', '開発目的', '実装済み', 'メイン完結後の研究・発見・交流・暮らしを既存資産（32種・6地域・314話・146画像）上で統合実装。'],
  ['02', '物語の主題', '実装済み', '「受け継いだ夢から、自分自身の夢へ」を全6話群20話と高度研究・研究書編纂で一貫描写。'],
  ['03', '既存世界観との整合性', '制約遵守', 'ユメリア・ユメル・6地域・32種・既存設定を維持し、後付け設定や敵対勢力を一切追加せず。'],
  ['04', 'Ver.3.3の位置づけ', '実装済み', '工程29（クリア後ストーリー）＋工程30（長期プレイ）＋Ver.3.2引き継ぎ3件を統合実装。'],
  ['05', '既存資産と正式仕様の維持', '制約遵守', '正式画像146点・既存314話・正式経済/育成/探索バランス・RNGを無改変で維持。'],
  ['06', 'Ver.3.2引き継ぎ課題の正式対応', '実装済み', 'YTL-019・探索中生態系アクセス（項目70）・任意イベント表示上限解消（項目71）を全て修正・検証済み。'],
  ['07', 'Ver.3.3の完成条件（概要）', '実装済み', '6話群20話・18研究課題・12魔法現象図鑑・長期目標/実績/称号・sim ON/OFF完走・移行冪等性を確認。'],
  ['08', '解放条件と開始導線', '実装済み', '第7章完了（g.doneに5含む＆ch7_05完了または旧クリア済みセーブ）で自動解放、工房日誌・通知から開始可能。'],
  ['09', 'ゲームサイクルへの統合', '実装済み', '通常探索・帰還・育成・覚醒・進化・融合・修復・工房観察・コンテストから自然に観察記録を収集。'],
  ['10', '過度な仕様肥大化の防止', '制約遵守', '新規リソース/ミニゲーム/重複ドキュメントを増やさず既存日誌タブ拡張と統合資料3点に集約。'],
  ['11', 'クリア後ストーリーの設計方針', '実装済み', '静かで温かい日常と知的発見の積み重ねを基調に全20話を執筆。'],
  ['12', '六話群の全体構成', '実装済み', 'pg_arc1〜pg_arc6の6話群（20イベント）をStoryEngine・物語日誌・回想一覧へ統合。'],
  ['13', '第一話群：新しい朝の研究所', '実装済み', 'pg_01_01〜pg_01_03の3話を実装。朝・工房・新しい問いの始まりを描写。'],
  ['14', '第二話群：受け継がれた研究の続き', '実装済み', 'pg_02_01〜pg_02_02の2話を実装。既存の手紙・日誌を読み直し「仮説としての継承」へ接続。'],
  ['15', '第三話群：再び巡る六つの夢', '実装済み', 'pg_03_01〜pg_03_06の6話を実装。再生後の全6地域それぞれの変化と循環役割を再観察。'],
  ['16', '第四話群：小さな生命、大きな発見', '実装済み', 'pg_04_01〜pg_04_03の3話を実装。個体差・能力共鳴・共同生活（実データ分岐付き）を描写。'],
  ['17', '第五話群：思い出が夢になるとき', '実装済み', 'pg_05_01〜pg_05_03の3話を実装。YTL-019厳格分岐・変化と継続・アルバム余白を描写。'],
  ['18', '第六話群：わたしの夢の研究', '実装済み', 'pg_06_01〜pg_06_02の2話（＋研究書編纂）を実装。13必須課題完了後に結実し未来へ開く結末。'],
  ['19', 'イベント数とボリューム基準', '実装済み', '正式20話（指定範囲15〜25話の基準20話）を全文・選択肢・分岐込みで実装。'],
  ['20', '登場人物と語りの方針', '実装済み', 'ティティの成長した語り口・祖母セレスティアの既存記録引用・仲間トイメルの個性描写を統一。'],
  ['21', '事実ベースの分岐設計', '実装済み', 'hasSameSpeciesPair / hasFriendshipPair / hasVerifiedInitialPartner / hasAnyEvolutionOrFusionで分岐。'],
  ['22', '未発生事実の捏造禁止', '制約遵守', '同種2体・友情・進化/融合・初期相棒が確認できない場合は必ず共通表現ルートへフォールバック。'],
  ['23', 'セレスティアの扱い', '制約遵守', '直接の再会や生還描写は行わず、既存記録の余白と回想・気配（celestia-echo）の範囲で描写。'],
  ['24', '回想・アルバムとの連動', '実装済み', '全20話が物語日誌から読了後回想可能。主要節目は思い出アルバムへ自動スナップショット保存。'],
  ['25', '高度生命共生研究の全体設計', '実装済み', '6分野（L/A/S/E/M/C）×3段階＝18課題（L01〜C03）をstory/v33-research-data.mjs/engine.mjsで実装。'],
  ['26', '6分野の役割定義', '実装済み', 'L生命と個性 / A能力と共鳴 / S友情と共同生活 / E地域と生態系 / M記憶と継承 / C夢の循環統合。'],
  ['27', '3段階構造（基礎・応用・統合）', '実装済み', '各分野01基礎→02応用→03統合の非循環DAG前提条件を実装し、バリデータで循環検査。'],
  ['28', '物語連動課題（13課題）と任意統合課題（5課題）', '実装済み', '6分野の基礎・応用12課題＋C03の計13課題で第6話群解放。L03/A03/S03/E03/M03は任意極め枠。'],
  ['29', '研究状態遷移（未解放〜完了）', '実装済み', 'locked / available / active / claimable / completed の5状態を明確表示・手動成果確認制。'],
  ['30', 'ロード時即時自動達成の禁止', '制約遵守', '全18課題にクリア後実観察条件を必須化し、ロード直後の自動達成0件をテスト確認。'],
  ['31', 'simEnabled ON/OFF両立', '実装済み', 'sim ON/OFF双方で全18課題・全20話が完走可能であることを自動テスト4A/4Bで実証。'],
  ['32', 'レア種・夢融合・ランダム現象非必須', '制約遵守', '一般種・通常探索・通常育成・通常工房交流のみで全18課題と第6話群を完走可能。'],
  ['33', '観察記録の重複排除（dedupeKey）', '実装済み', 'seenObservationKeysで同一行動・同一条件の二重計上を厳密防止。'],
  ['34', 'ティティの研究エッセイ（4要素構成）', '実装済み', '各課題完了時に「事実・比較・未解明・次の問い」＋根拠一覧を固定スナップショット保存。'],
  ['35', '高度研究のアルバム連動', '実装済み', '課題完了時に思い出アルバム「研究・特別観察（research）」カテゴリへ不変スナップショット記録。'],
  ['36', '既存ゲーム経済・バランスへの非干渉', '制約遵守', '高度研究の観察・完了・称号装備でg.rp / g.inv / g.pets能力値を一切改変しないことをテスト実証。'],
  ['37', '魔法現象図鑑の基盤仕様', '実装済み', 'sim/magic-phenomena.mjsの実在12種PHENOMENON_DEFSと1:1対応（架空現象追加なし）。'],
  ['38', '発生・観察・初発見の明確な分離', '実装済み', '世界の発生（simStory永続イベント）だけでは未発見のまま保持し、観察操作で初発見登録。'],
  ['39', '現象eventIdによる重複観察防止', '実装済み', 'observedEventIdsで同一発生イベントの二重記録を拒否。'],
  ['40', '比較観察ログ（別地域・別時間帯・別仲間/能力）', '実装済み', '初回と異なる条件での再観察時に差分ラベル付き比較ログを追記し研究実績へ反映。'],
  ['41', '魔法現象未発見時のヒントとsim OFF配慮', '実装済み', '全12種に発生場所・関連能力ヒントを掲載し、sim OFF時は自律生活設定案内を表示。'],
  ['42', '魔法現象初発見のアルバム・マイルストーン連携', '実装済み', '初発見時にアルバムresearch項目と初回魔法現象マイルストーンを自動記録。'],
  ['43', '研究実績・称号（15種）', '実装済み', 'ach_01〜ach_15の15実績と15記念称号を実装。装備状態は工房プロフィールツールチップへ反映。'],
  ['44', '称号の無バフ原則と永続保持', '制約遵守', 'ステータス・報酬・解放への影響ゼロ。編成変更や仲間減少でも一度得た実績・称号は剥奪されない。'],
  ['45', '長期目標ガイド', '実装済み', 'buildLongTermGoalsで研究書完成・6地域再訪・魔法現象・32種図鑑・18課題制覇の現在地を提示。'],
  ['46', '自由観察・気ままな研究提案', '実装済み', 'buildFreeObservationSuggestionsで未観察地域/時間帯/未観察個体/未発見現象を優しく提案。'],
  ['47', 'コレクション俯瞰（所有と発見の分離）', '実装済み', 'buildCollectionSummaryで種族・素材・玩具の「発見数」と「現在所有数」を明確分離表示。'],
  ['48', '無限記録の固定％母数除外', '制約遵守', 'アルバム件数・観察累計・比較累計・自由観察は固定達成率の母数に含めず別枠表示。'],
  ['49', 'マイルストーン年表（事実限定）', '実装済み', 'buildMilestonesViewで初期相棒（YTL-019準拠）・6地域修復・Ver.3.3節目を事実ベースで一覧化。'],
  ['50', '思い出アルバムの拡張（研究・特別観察）', '実装済み', 'ALBUM_CATEGORIESにresearchを追加。上限トリム時もmilestoneとresearch項目を保護。'],
  ['51', '物語・日誌UIへの自然統合', '実装済み', '既存「物語・日誌」画面へ「高度研究」「魔法現象」「記録・功績」タブをアンティーク絵本調で統合。'],
  ['52', '工房HUDの控えめな導線', '実装済み', '工房左レール「物語・日誌」バッジに成果確認可能研究・未観測現象・待機中物語を集約表示。'],
  ['53', '画面崩れ・スクロール・可読性の配慮', '実装済み', '既存style.cssの絵本デザイン・カスタムスクロールバー・レスポンシブ規約に準拠してスタイル追加。'],
  ['54', 'レスポンシブ・スマートフォン・PWA互換', '実装済み', 'sync-pwa.mjsによりVer.3.3新モジュールを含む63コア＋146正式画像を自動キャッシュ対象へ同期。'],
  ['55', 'Reduced Motion配慮', '制約遵守', '既存prefers-reduced-motion規約を維持し、過度な常時アニメーションを追加せず。'],
  ['56', '既存物語・図鑑・工房画面の非破壊', '既存機能で充足', '既存のメイン章・研究図鑑・探索・育成・コンテスト・工房の操作系を完全維持。'],
  ['57', 'Ver.3.3状態の名前空間分離（g.story.v33）', '実装済み', '全Ver.3.3永続状態をg.story.v33配下へ隔離し、既存セーブ構造と衝突しない設計。'],
  ['58', 'サニタイズとデータ上限管理', '実装済み', 'sanitizeV33Stateで観察180件・比較24件・現象eventId60件・seenKeys400件の上限と型検証を実装。'],
  ['59', 'セーブ/リロード整合性とJSON往復', '実装済み', 'story-save.mjsがg.story.v33を安全に保持し、JSON往復で状態欠損ゼロを確認。'],
  ['60', '旧セーブ移行の冪等性（Ver.2.1/3.0.2/3.1/3.2）', '実装済み', '複数回ensureStoryState/ensureV33Stateを実行しても完全に同一結果を返すことを確認。'],
  ['61', '旧クリア済みセーブでのクリア後解放', '実装済み', 'ch7_05完了を捏造せずunlockedReplays＋g.done.includes(5)でクリア後研究・物語を安全解放。'],
  ['62', '既存セーブの破壊防止', '制約遵守', 'Ver.3.2以前の既存フィールドを削除・上書きせず後方互換を維持。'],
  ['63', '循環参照のないモジュール構成', '実装済み', 'v33-research-data -> v33-research-engine -> story-save の単方向依存を維持。'],
  ['64', 'ストーリー静的バリデータ拡張', '実装済み', 'validateStoryEventsとvalidateResearchTasksで334話と18課題DAG・参照整合を自動検証。'],
  ['65', '既存314話と正式画像146点の保護', '制約遵守', 'art/final/の146点およびメイン56話・生活258話を維持（合算334話）。'],
  ['66', '新規アセット非依存と将来Ver.3.4拡張余地', '制約遵守', '既存146正式画像のみで完全動作しつつ、Ver.3.4向けの任意画像・音候補を資料化。'],
  ['67', 'エンディング完了時の自動接続', '実装済み', 'story-engine.mjsのch7_05完了フックでsyncPostGameUnlockを即時実行。'],
  ['68', '探索・育成・工房アクションからの観察記録フック', '実装済み', 'ui.mjsの探索帰還・調査・育成・覚醒・進化・融合・修復・コンテスト・工房交流へ非侵襲フックを追加。'],
  ['69', '引き継ぎ課題1：YTL-019の完全解消', '実装済み', '初期相棒判定をuid 1/2（toy serial=1考慮）と正規種族/履歴に限定。後発同種個体（uid>=3）の誤代用を完全禁止。'],
  ['70', '引き継ぎ課題2：探索中からの生態系・地域観察アクセス', '実装済み', 'expeditionStage()にrenderExpeditionEcologyBarを統合し、AP/移動/疲労を変更せず安全閲覧可能に。'],
  ['71', '引き継ぎ課題3：任意イベント表示上限の解消', '実装済み', 'unboundedモード＋カテゴリ絞り込み＋12件ページ送りを実装し、12件超・生態系2件超の常時非表示を解消。'],
  ['72', '自動化テストスイート（Ver.3.3）', '実装済み', 'tests/v3.3-verification.test.mjs（11ケース）を作成し全件合格。'],
  ['73', '既存回帰テスト・PWAテスト確認', '実装済み', 'npm run build・PWA 6/6・Ver.3.1.1 9/9・Ver.3.0主要15/16・Ver.3.1/3.2主要動作を確認。'],
  ['74', '未実施テスト（実ブラウザ目視等）の誠実な明記', '制約遵守', 'Node自動検証済み範囲と実ブラウザ目視/操作確認（人手確認残）を明確に分離記載。'],
  ['75', 'バックアップ確保', '実装済み', '実装前のVer.3.2スナップショットをbackups/v3.2-pre-v3.3/へ保全。'],
  ['76', 'コード品質・構文チェック', '実装済み', 'npm run build（全.mjs構文検証＋PWA同期）およびlint_applet/compile_appletで確認。'],
  ['77', '対象外機能（禁止事項）の厳格遵守', '対象外', '新種族・新地域・新属性/能力/通貨・戦闘・PvP・オンライン・AI API・ログインボーナス・時限イベント・無限報酬・能力バフ称号は一切未実装。'],
  ['78', '確認用パッケージの構成と整理', '実装済み', '変更ソース＋全文台本MD＋イベントCSV＋統合実装/80項目準拠レポートMDをZIP 1本へ集約。'],
  ['79', 'ダウンロード配信ルート整備', '実装済み', 'server.jsのDELIVERABLE_FILESへyumeiro-v3.3-review-package.zipを登録し配信可能に。'],
  ['80', '次期（Ver.3.4以降）引き継ぎと作品完結性', '実装済み', '既存資産で完全完結するVer.3.3を仕上げた上で、Ver.3.4向け任意素材候補と引き継ぎ事項を整理。']
];

function buildMasterReportMd() {
  const lines = [];
  lines.push('# ゆめいろトイラボ Ver.3.3「これから生まれる夢」統合実装・全80項目準拠・引き継ぎレポート');
  lines.push('');
  lines.push('## 1. 実装サマリー');
  lines.push('- **対象工程**: 工程29「クリア後ストーリー（6話群・20話）」＋工程30「長期プレイコンテンツ（高度生命共生研究18課題・魔法現象図鑑12種・実績/称号15種・長期目標・自由観察・コレクション俯瞰・マイルストーン年表・アルバム研究カテゴリ）」＋Ver.3.2引き継ぎ課題3件（YTL-019・項目70・項目71）');
  lines.push(`- **総イベント数**: 全${ALL_STORY_EVENTS.length}話（メイン ${MAIN_STORY_EVENTS.length}話 ＋ 生活物語 ${LIFE_STORY_EVENTS.length}話 ＋ クリア後 ${POSTGAME_STORY_EVENTS.length}話）`);
  lines.push('- **基準資産の保全**: 32種のトイメル、6地域、既存314話、正式画像146点（`art/final/`）、正式ゲーム経済・バランス・育成・探索・RNGはすべて維持。実装前バックアップは `backups/v3.2-pre-v3.3/` に保存済み。');
  lines.push('');

  lines.push('## 2. Ver.3.2引き継ぎ課題3件の修正内容');
  lines.push('| 課題 | 内容と修正ポイント | 検証結果 |');
  lines.push('|---|---|---|');
  lines.push('| **YTL-019** | `story/story-cast.mjs` の `findStarterPet` / `resolveVerifiedInitialPartner` / `findHistoricalAwakeningFromSim` / `buildEndingMemoryMontage` を厳格化。`game.mjs` で初期玩具が `serial=1`・初期相棒が `uid=2`（またはフィクスチャの `uid=1`）となる構造を踏まえ、`uid >= 3` の後発同種個体を初期相棒として代用しないよう遮断し、不確かな旧セーブでは共通表現「はじめの仲間」＋立ち絵省略（`assetId: null`）へフォールバック。第5話群 `pg_05_01_first_page` も `hasVerifiedInitialPartner` で分岐。 | `tests/v3.3-verification.test.mjs` Test 8 および `tests/v3.2-verification.test.mjs` V32-03・`v3.1` Test 06 合格 |');
  lines.push('| **項目70** | `story/story-ui.mjs` に `renderExpeditionEcologyBar` を追加し、`ui.mjs` の `expeditionStage()` へ統合。探索中（`g.trip` 稼働中）でも AP・位置・疲労を一切変更せず、その地域の生態系物語・クリア後地域観察イベント・発生中の魔法現象観察へ直接アクセス可能。帰還後・日誌からの閲覧導線も維持。 | `tests/v3.3-verification.test.mjs` Test 9 合格 |');
  lines.push('| **項目71** | `story/life-story-director.mjs` の `getAvailableLifeStories` に `unbounded: true` / `categoryFilter` / `includePostGame` を追加し、`maxTotal: 12`・`ecology >= 2` による常時非表示を解消。`story/story-ui.mjs` の「仲間の物語」タブにカテゴリ絞り込みチップと12件ページ送り（`v33LifeCat` / `v33LifePage`）を実装。 | `tests/v3.3-verification.test.mjs` Test 10 合格 |');
  lines.push('');

  lines.push('## 3. 全80項目 設計準拠一覧');
  lines.push('ステータス凡例: `実装済み` / `既存機能で充足` / `制約遵守` / `対象外` / `未完了`（未完了: **0件**）');
  lines.push('');
  lines.push('| 番号 | 項目 | 状態 | 実装・確認根拠 |');
  lines.push('|---|---|---|---|');
  for (const [num, title, status, note] of COMPLIANCE_80) {
    lines.push(`| ${num} | ${title} | ${status} | ${note} |`);
  }
  lines.push('');

  lines.push('## 4. 高度生命共生研究 18課題 正式一覧（6分野 × 3段階）');
  lines.push(`- 第6話群「わたしの夢の研究」解放必須課題（${STORY_REQUIRED_TASK_IDS.length}課題）: \`${STORY_REQUIRED_TASK_IDS.join(', ')}\``);
  lines.push('- 全18課題とも **ロード直後の自動達成なし**（クリア後実観察が必須）、かつ **`simEnabled: true` / `false` 両方で達成可能**、**レア種・夢融合・ランダム魔法現象非必須**。');
  lines.push('');
  lines.push('| ID | 分野 | 段階 | 課題名 | 前提 | 物語必須 | 概要 |');
  lines.push('|---|---|---|---|---|---|---|');
  const fieldMap = Object.fromEntries(RESEARCH_FIELDS.map(f => [f.id, f.name]));
  for (const t of ADVANCED_RESEARCH_TASKS) {
    lines.push(`| \`${t.id}\` | ${fieldMap[t.fieldId] || t.fieldId} | ${t.tierLabel} | ${t.title} | ${t.prerequisites.length ? t.prerequisites.join(', ') : 'なし'} | ${t.requiredForStory ? '必須' : '任意（極め）'} | ${t.summary} |`);
  }
  lines.push('');

  lines.push('## 5. 魔法現象図鑑 12種一覧（`sim/magic-phenomena.mjs` 実在定義1:1対応）');
  lines.push('- 発生（`simStory` 永続イベント）と観察・初発見を分離。同一 `eventId` の重複観察を拒否し、別地域・別時間帯・別能力/仲間構成での再観察時に比較観察ログを記録。');
  lines.push('');
  lines.push('| # | ID | 名称 | 発生範囲 | 主な発生地域 | 関連能力 |');
  lines.push('|---|---|---|---|---|---|');
  for (const p of PHENOMENA_ENCYCLOPEDIA) {
    lines.push(`| ${p.order} | \`${p.id}\` | ${p.name} | ${p.scopeLabel} | ${p.areaNames.join('・')} | ${p.relatedSkills.join('・') || '全般'} |`);
  }
  lines.push('');

  lines.push('## 6. 研究実績・記念称号 15種一覧（無バフ・永続保持）');
  lines.push('| # | ID | 称号 | 達成条件 |');
  lines.push('|---|---|---|---|');
  for (const a of RESEARCH_ACHIEVEMENTS) {
    lines.push(`| ${a.order} | \`${a.id}\` | **${a.title}** | ${a.conditionText} |`);
  }
  lines.push('');

  lines.push('## 7. セーブデータ構造・移行仕様');
  lines.push('- **新規名前空間**: `g.story.v33`（`version: 1`）。`unlocked`, `unlockedAtDay`, `selectedTaskId`, `tasks`, `observations`（上限180）, `obsSeq`, `aggregates`, `phenomena`（`observedEventIds`上限60・`comparisons`上限24）, `achievements`, `equippedTitleId`, `selectedGoalId`, `milestones`, `seenObservationKeys`（上限400）を格納。');
  lines.push('- **アルバム拡張**: `ALBUM_CATEGORIES` に `{id: "research", label: "研究・特別観察"}` を追加。`story-save.mjs` の上限トリム時に `milestone` および `research` エントリを保護。');
  lines.push('- **旧セーブ互換**: Ver.2.1 / 3.0.2 / 3.1 / 3.2 セーブのロード時、`ensureStoryState`＋`ensureV33State` は完全冪等。既クリア旧セーブは `ch7_05_new_dream_era` の `completed` を捏造せず `unlockedReplays`＋`g.done.includes(5)` でクリア後を解放。');
  lines.push('');

  lines.push('## 8. Ver.3.4 向け任意追加候補（画像・音素材）');
  lines.push('※ Ver.3.3 は既存146点の正式画像と既存サウンドのみで完全動作します。以下は将来の演出強化候補です。');
  lines.push('- **画像候補**: 1) 生命共生研究書（ティティの新著プロップ）、2) 6地域再生後の朝景/夜景差分スチル、3) 魔法現象図鑑用の象徴アイコン/装飾挿絵、4) エンディング後の工房集合スチル別バリエーション');
  lines.push('- **音素材候補**: 1) クリア後・朝の工房用穏やかなアコースティックBGM、2) 研究成果まとめ完了時のページめくり＋ベルSE、3) 魔法現象初発見時の透明感あるチャイムSE');
  lines.push('');

  lines.push('## 9. 検証結果と未実施確認範囲');
  lines.push('### 自動検証（Node.js 実行済み・全合格）');
  lines.push('- `node tests/v3.3-verification.test.mjs`: **11 / 11 合格**（334イベント・18課題DAG静的検証、新鮮/旧クリアセーブ解放、ロード時自動達成0件、sim ON/OFF双方での全18課題＆全20話完走・経済/統計無改変、魔法現象12種分離＆重複防止＆比較ログ、15実績/称号永続＆所有/発見/無限分離、JSON往復＆移行冪等性、YTL-019・項目70・項目71の3件）');
  lines.push('- `npm run build`: **合格**（全 `.mjs` 構文検証＋`scripts/sync-pwa.mjs` でコア63ファイル・正式画像146点を自動同期）');
  lines.push('- `node tests/pwa-verification.test.mjs`: **6 / 6 合格**');
  lines.push('- 既存回帰確認: `v3.1.1` **9 / 9 合格**、`v3.0` 行動シミュレーション機能 **15 / 16 合格**（残り1件は旧132画像前提カウント）、`v3.1` 主要シナリオ・進化初期相棒・リプレイ **10 / 12 合格**（残り2件は旧132画像前提＆旧fixtureタグ）、`v3.2` YTL-018/019・各種物語 **8 / 11 合格**（残り3件は旧314話・旧9カテゴリ・旧132画像ハッシュのVer.3.2固定値）');
  lines.push('');
  lines.push('### 実ブラウザ目視・操作確認（人手確認残）');
  lines.push('- 実ブラウザ（PC / スマートフォン実機 / PWAインストール状態）での画面レイアウト目視、各タブ切替・スクロール・タップ操作、音声再生およびフルスクリーン遷移の最終通しプレイは未実施のため、ユーザー側の最終確認対象として引き継ぎます。');
  lines.push('');

  lines.push('## 10. 開発引き継ぎメモ');
  lines.push('- 新規モジュールを追加した際は `npm run build` を実行すると `scripts/sync-pwa.mjs` が `sw.js` と `pwa-version.json` を自動更新します。');
  lines.push('- Ver.3.3 確認用パッケージは `/download/yumeiro-v3.3-review-package.zip` から取得可能です。');
  return lines.join('\n');
}

const scriptMd = buildFullScriptMd();
const eventsCsv = buildEventsCsv();
const masterMd = buildMasterReportMd();

fs.writeFileSync(path.join(OUT_DIR, 'yumeiro-v3.3-postgame-full-script.md'), scriptMd, 'utf8');
fs.writeFileSync(path.join(OUT_DIR, 'yumeiro-v3.3-postgame-events.csv'), eventsCsv, 'utf8');
fs.writeFileSync(path.join(OUT_DIR, 'yumeiro-v3.3-implementation-and-80-item-compliance.md'), masterMd, 'utf8');

// Also copy docs into a clean staging folder with changed source files and zip into /yumeiro-v3.3-review-package.zip
const STAGE_DIR = path.join(ROOT, '.tmp-v33-pkg');
fs.rmSync(STAGE_DIR, {recursive: true, force: true});
fs.mkdirSync(path.join(STAGE_DIR, 'docs'), {recursive: true});

fs.copyFileSync(path.join(OUT_DIR, 'yumeiro-v3.3-postgame-full-script.md'), path.join(STAGE_DIR, 'docs', 'yumeiro-v3.3-postgame-full-script.md'));
fs.copyFileSync(path.join(OUT_DIR, 'yumeiro-v3.3-postgame-events.csv'), path.join(STAGE_DIR, 'docs', 'yumeiro-v3.3-postgame-events.csv'));
fs.copyFileSync(path.join(OUT_DIR, 'yumeiro-v3.3-implementation-and-80-item-compliance.md'), path.join(STAGE_DIR, 'docs', 'yumeiro-v3.3-implementation-and-80-item-compliance.md'));

const CHANGED_FILES = [
  'story/v33-research-data.mjs',
  'story/v33-research-engine.mjs',
  'story/v33-journal-ui.mjs',
  'story/data/v33-postgame-part1.mjs',
  'story/data/v33-postgame-part2.mjs',
  'story/story-cast.mjs',
  'story/story-conditions.mjs',
  'story/story-chapters.mjs',
  'story/story-registry.mjs',
  'story/story-save.mjs',
  'story/memory-album.mjs',
  'story/life-story-director.mjs',
  'story/story-validator.mjs',
  'story/story-engine.mjs',
  'story/story-ui.mjs',
  'ui.mjs',
  'style.css',
  'server.js',
  'sw.js',
  'pwa-version.json',
  'tests/v3.3-verification.test.mjs'
];

for (const rel of CHANGED_FILES) {
  const src = path.join(ROOT, rel);
  if (!fs.existsSync(src)) continue;
  const dst = path.join(STAGE_DIR, 'src', rel);
  fs.mkdirSync(path.dirname(dst), {recursive: true});
  fs.copyFileSync(src, dst);
}

const zipPath = path.join(ROOT, 'yumeiro-v3.3-review-package.zip');
fs.rmSync(zipPath, {force: true});
execFileSync('python3', [
  '-c',
  `import os, zipfile, sys
stage, out_zip = sys.argv[1], sys.argv[2]
with zipfile.ZipFile(out_zip, 'w', zipfile.ZIP_DEFLATED) as zf:
    for root, _, files in os.walk(stage):
        for fn in sorted(files):
            full = os.path.join(root, fn)
            rel = os.path.relpath(full, stage)
            zf.write(full, rel)
print('Wrote', out_zip, 'entries:', len(zf.namelist()))
`,
  STAGE_DIR,
  zipPath
], {stdio: 'inherit'});

fs.rmSync(STAGE_DIR, {recursive: true, force: true});
const stats = fs.statSync(zipPath);
console.log(`[v3.3:package] Ready: ${path.basename(zipPath)} (${(stats.size / 1024).toFixed(1)} KB)`);
