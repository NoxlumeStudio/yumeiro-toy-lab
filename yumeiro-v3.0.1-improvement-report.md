# ゆめいろトイラボ Ver.3.0.1 改善完了報告書
**バージョン**: Ver.3.0.1「生命シミュレーション統合改善・ストーリー連携基盤完成」  
**作成日**: 2026-12-04  
**対象範囲**: 独立テスト報告の課題 YTL-001〜YTL-007 全7件、自律行動バランス改善、ストーリー連携インターフェース完成、Ver.2.1 / Ver.3.0 セーブ互換性維持

---

## 1. エグゼクティブサマリー

Ver.3.0 に対する独立プレイテストで検出された全7件の不具合・構造課題（**P0: 1件 / P1: 3件 / P2: 3件**）および長期自律シミュレーションにおける行動偏重（`social_play` 過多・`workbench` 利用極少・工房魔法現象の過飽和）を、既存の Ver.2.1 ゲームロジック（`game.mjs` / `data.mjs` / `formal-data.mjs` / `research.mjs`）および正式イラスト132点へ一切破壊的変更を加えずに解消しました。

| 課題ID | 優先度 | 状態 | Ver.3.0（修正前） | Ver.3.0.1（修正後・実測値） |
|---|---|---|---|---|
| **YTL-001** | P0 | **解消** | 初回覚醒後・つづきから復帰時に `ui.mjs:341` で `ReferenceError: claimable is not defined` ソフトロック | 3初期トイメル × sim on/off × unclaimed 0/1 の全12復帰シナリオ＋初回覚醒→スキップ→工房遷移（計13シナリオ）でエラー0件 |
| **YTL-002** | P1 | **解消** | イベントバス・Story API が `pet` 等の生参照を返却・外部変更が内部状態へ波及 | 全イベント payload・履歴・Story Query API 返却値をディープクローン＆ディープフリーズ化、未解放地域の内部値マスク実装 |
| **YTL-003** | P1 | **解消** | 10時間で全10ペアが `100/100` に均質化。現象の社会更新が配列順依存・二重計上 | **10h**: `100/100` は **0/10ペア**（親密度幅 `15.0` / 信頼度幅 `16.6` / 3ラベル）<br>**100h**: `100/100` は **0/10ペア**（親密度幅 `13.0` / 信頼度幅 `12.0` / 4ラベル）<br>配列順入替差分 `0`・同一因果 `chainId` 重複加算 `0` |
| **YTL-004** | P1 | **解消** | 80件の短期イベントバスのみで永続イベント台帳なし。記憶に安定ID・因果関係なし | Tier-3 永続イベント台帳（`g.sim.events`、上限120件、節目保護）＋10種イベント記録＋記憶 `eventId`/`role`/`skill` 連携＋Story API `consumedEventIds` 対応 |
| **YTL-005** | P2 | **解消** | 個別記憶が Utility AI に未接続。`social_play` 40.4%、`workbench` 1回/100h、魔法現象 22,342回/100h | 個別記憶由来 `breakdown.mem` を `breakdown.exp` と分離実装（A/B実験で `musicbox` 選択 `0/60 → 12/60`）<br>**100h**: `social_play` **17.73%**、`workbench` **5,986回**、工房魔法現象 **2,504回**（88.8%削減） |
| **YTL-006** | P2 | **解消** | 探検時の生態系反応が先頭依存・一部特技のみ。野生種が `pool[i % pool.length]` 固定 | **全6地域 × 正式8特技（48通り）**＋**6地域複数特技シナジー**をパーティ順不変で実装。野生編成は12シードで各地域3〜4通りへ多様化。Ver.2.1報酬・RPは100%不変 |
| **YTL-007** | P2 | **解消** | 工房上限5体を超える控えトイメルが工房生活に一切参加不可 | 手動ローテーション・ケアサロンでの常駐ピン留め・安全アイドル自動交代を実装。10体編成で **10/10体** 参加、家具予約リーク `0`、`g.party` 不変、30体編成でも記憶捏造 `0` |

---

## 2. 課題別の根本原因と設計・実装内容

### 2.1 YTL-001 (P0): 初回覚醒後・つづきから復帰ソフトロック
- **根本原因**: `ui.mjs:341` でミッション通知バッジの判定に未定義識別子 `claimable` を参照していた（正しくは直前で計算された `unclaimed > 0`）。また `reloadIfChanged()` でセーブ再読込後に `ensureSimState(g)` / `sim.bindGameState(g)` の再同期が行われていなかった。
- **修正内容**:
  - `ui.mjs:341` を `unclaimed > 0` に修正。
  - `lab()` 内の `sim.getLabResidents?.()` および `sim.syncContext(...)` を `try/catch` で安全にガードし、万一シミュレーション側で例外が起きても Ver.2.1 画面描画が停止しない構成とした。
  - `reloadIfChanged()` で `ensureSimState(g); sim.bindGameState(g);` を実行するよう修正。

### 2.2 YTL-002 (P1): Story Query API / イベントバス参照漏洩
- **根本原因**: `SimulationEventBus` が `emit()` 時の `payload` を生参照のままリスナーと履歴配列へ渡し、`createStoryIntegrationInterface()` の各クエリも一部オブジェクトを凍結せず返却していた。
- **修正内容**:
  - `sim/simulation-events.mjs` に再帰的 `deepCloneFreeze()` を導入し、emit 時点の完全スナップショットを凍結して配信・履歴保持。元の `g.pets` 等を後から変更してもイベント履歴へ逆流しない。
  - `sim/simulation-save.mjs` の Story Integration Interface 全返却値をディープクローン＆ディープフリーズ化。さらに未解放地域（`areaId` 未解放）に対する `getRegionSnapshot()` では内部詳細値をマスクして `locked: true` として安全に返却するよう整備。

### 2.3 YTL-003 (P1): 長期社会関係の全員100/100均質化 & 配列順バイアス
- **根本原因**:
  1. 親密度・信頼度が線形加算のみで上限100まで短時間で張り付き、10時間時点で全10ペアが `100/100「大切な親友」` に収束していた。
  2. 魔法現象の社会更新が参加者配列の先頭メンバー基準のループになっており、配列順序によって誰が加算されるかが変わり、同一イベントで重複加算が発生していた。
- **修正内容**:
  - **時間減衰ゼロの原則を厳守**しつつ、性格・属性・特技相性から決まる**ペア別ソフトキャップ**、高帯域での**収穫逓減**、直近同種行動の**新鮮味減衰（novelty damping）**を導入（`sim/agent-social.mjs`, `sim/simulation-config.mjs`）。
  - 関係軸を `affinity` / `trust` に加えて `comfort`（安心感）・`playSynergy`（遊びの息）・`sharedObserve`（共同観察数）・`recentKinds` へ拡張し、8種の日本語関係ラベルをヒステリシス付きで算出。
  - 魔法現象・社会交流の双方に `chainId` 重複排除を導入し、参加者ロール（`initiator` / `partner` / `observer`）に基づく**完全配列順不変**のペア更新へ刷新（`sim/magic-phenomena.mjs`, `sim/agent-social.mjs`）。

### 2.4 YTL-004 (P1): 永続イベント台帳と記憶の因果・役割リンク
- **根本原因**: Ver.3.0 には80件の揮発性短期イベントバスしかなく、覚醒・進化・合体・初交流・関係節目・工房/地域現象などの重要な創発出来事がセーブを跨いでストーリー層へ引き継げなかった。
- **修正内容**:
  - **Tier-3 永続イベント台帳** `g.sim.events = { seq, items }` を `sim/simulation-events.mjs` および `sim/simulation-save.mjs` に実装（上限120件、`importance >= 5` の節目イベント保護付き）。
  - 記録対象イベント種別: `pet:awakened`, `pet:evolved`, `pet:fused`, `social:first_meeting`, `social:milestone`, `phenomenon:lab`, `phenomenon:region`, `region:skill_reaction`, `region:restored`, `expedition:toy_found`, `expedition:wildlife_meet`, `contest:won` 等。
  - `sim/agent-memory.mjs` の記憶レコードに `eventId`, `role`, `skill`, `tags` を追加し、永続イベントと記憶を双方向に辿れる構造へ統一。
  - Story API に `queryPersistentEvents(filter)` と `evaluateStoryCondition(cond)`（`consumedEventIds` による重複発火防止を含む）を実装。

### 2.5 YTL-005 (P2): 個別エピソード記憶の Utility AI 接続と行動・現象バランス再設計
- **根本原因**:
  1. Utility AI が `memory.experience`（集計値）のみ参照し、個別記憶（`recent` / `important`）を候補評価に使っていなかった。
  2. `social_play` の効用重みが高く連発する一方、`workbench` の基本効用が低く100時間で1回しか使われず、工房魔法現象はクールダウン不足で100時間に22,342回発生していた。
- **修正内容**:
  - `sim/agent-memory.mjs` に `recallContextualMemory(memStore, cand, { simTime, cooldowns, speciesSkill })` を実装。`sim/agent-ai.mjs` のスコア内訳で `breakdown.mem`（上限 `0.12`・クールダウン `55s`）を `breakdown.exp` と厳密分離して加算し、記憶想起キュー（`recallCue`）を演出・ログへ接続。
  - 直近行動多様性ウィンドウ（連続同種行動の自然な減衰）、`workbench` / `lantern` の効用・利用条件再設計、昼間 `co_rest` の解禁を実施（`sim/agent-ai.mjs`, `sim/environment-objects.mjs`）。
  - 工房魔法現象に全体クールダウン（`130s`）・記憶記録クールダウン（`260s`）・単独/グループ基礎発生率（`0.05` / `0.12`）を設定し、希少で印象的な「特別な瞬間」へ調整（`sim/simulation-config.mjs`, `sim/magic-phenomena.mjs`）。

### 2.6 YTL-006 (P2): 6地域生態系 × 正式8特技の全パーティ連動 & 野生種多様化
- **根本原因**: 探検時の生態系反応がパーティ先頭基準かつ一部特技のみ対応しており、野生トイメル出現も `pool[i % pool.length]` の固定順だった。
- **修正内容**:
  - `sim/region-ecology.mjs` に**6地域 × 正式8特技（`発光`・`飛行`・`歌唱`・`嗅覚`・`夢占い`・`魔法操作`・`怪力`・`水泳`）= 全48通り**の反応定義（`REGION_SKILL_INTERACTIONS`）と、全6地域の**複数特技シナジー**（`REGION_SYNERGY_REACTIONS`）を実装。
  - `evaluatePartyRegionInteractions()` でパーティ全員（先頭だけでなく同行メンバー全員）の特技・属性・性格を**パーティ並び順不変**で評価。
  - `WildlifeController.spawnForRegion()` を地域生態値・時間帯・同行特技で重み付けした非復元サンプリングへ刷新（各地域の正式野生プールのみ使用、捕獲不可を維持）。
  - 探検画面に控えめな生態系反応メモ（`.sim-eco-skill-note`）を追加。Ver.2.1 の探検報酬・RP・解放進行は100%不変。

### 2.7 YTL-007 (P2): 控えトイメルの工房参加（ピン留め・手動入替・安全自動交代）
- **根本原因**: 工房エージェントが常に `g.pets.slice(0, 5)` 固定で、6体目以降のトイメルが一切工房に登場しなかった。
- **修正内容**:
  - `sim/simulation-manager.mjs` に `getLabParticipationStatus()`, `togglePinLabPet(uid)`, `rotateLabResidents()` および安全アイドル時の自動ローテーション（`ROTATION_CONFIG`: `autoRotateIntervalSec: 180`）を実装。
  - 交代は必ず行動・家具予約の完了後に行い、家具予約リーク0件・工房上限5体・`g.party` 不変・控え個体の記憶捏造0件を厳守。
  - `ui.mjs` / `style.css` に最小限の操作UIを追加（所持6体以上のとき工房ノートに「工房メンバー入替」ボタン、ケアサロン一覧に「工房常駐ピン留め」ボタンと常駐バッジ）。

---

## 3. 主要調整パラメータ一覧（`sim/simulation-config.mjs`）

| カテゴリ | 定数キー | Ver.3.0.1 設定値 | 役割 |
|---|---|---|---|
| スキーマ | `SIM_VERSION` | `2` | Ver.3.0.1 永続台帳・多次元関係・ローテーション対応 |
| 上限 | `SIM_LIMITS.maxLabAgents` | `5` | 工房同時表示上限（パフォーマンス・視認性維持） |
| 上限 | `SIM_LIMITS.maxPersistentEvents` | `120` | Tier-3 永続イベント台帳の上限（節目保護付き） |
| 記憶想起 | `UTILITY_WEIGHTS.memoryRecallCap` | `0.12` | 個別記憶 `breakdown.mem` の最大加算幅 |
| 記憶想起 | `UTILITY_WEIGHTS.memoryRecallCooldownSec` | `55` | 同一記憶・同一対象への連続想起抑制 |
| 魔法現象 | `PHENOMENON_CONFIG.globalLabCooldownSec` | `130` | 工房現象の全体クールダウン（過飽和防止） |
| 魔法現象 | `PHENOMENON_CONFIG.memorableEventCooldownSec` | `260` | 永続台帳・重要記憶へ刻む現象のクールダウン |
| 魔法現象 | `PHENOMENON_CONFIG.labBaseProbSolo` / `Group` | `0.05` / `0.12` | 単独・複数行動時の現象基礎発生率 |
| 社会関係 | `SOCIAL_CONFIG.softCapBase` | `78`〜`92`（相性帯） | ペア相性に応じたソフトキャップ（100/100均質化防止） |
| 社会関係 | `SOCIAL_CONFIG.decayPerDay` | `0` | 時間減衰ゼロの厳守 |
| 交代 | `ROTATION_CONFIG.autoRotateIntervalSec` | `180` | 控えトイメルの安全自動交代間隔（実時間・秒） |

---

## 4. セーブ互換性・非破壊性の保証

1. **Ver.2.1 レガシーセーブ（`sim` フィールド無し）**:
   - `ensureSimState(g)` が冪等に `simVersion: 2` 構造を補完。過去の記憶・永続イベント・関係値は一切捏造しない（0件のまま開始）。
2. **Ver.3.0 セーブ（`simVersion: 1`、既存 `100/100` ペア含む）**:
   - `simVersion: 2` へ自動移行。既にプレイヤーが築いた `affinity: 100, trust: 100` の関係値を下方修正・リセットせずそのまま保持し、不足軸（`comfort`, `playSynergy`, `sharedObserve`）のみ安全に補完する。
3. **既存 Ver.2.1 正式ファイル・アート資産**:
   - `game.mjs`, `data.mjs`, `formal-data.mjs`, `research.mjs`, `assets.mjs`, `asset-files.mjs`, `art/final/` 配下132点の `.webp` は一切未変更。
4. **バックアップ**:
   - Ver.3.0 変更前スナップショットを `backups/yumeiro-v3.0-backup.tar.gz` に保全済み。

---

## 5. 更新済みドキュメント・成果物一覧

- **コード更新**: `sim/simulation-config.mjs`, `sim/simulation-events.mjs`, `sim/agent-memory.mjs`, `sim/agent-social.mjs`, `sim/environment-objects.mjs`, `sim/agent-ai.mjs`, `sim/magic-phenomena.mjs`, `sim/region-ecology.mjs`, `sim/simulation-save.mjs`, `sim/simulation-manager.mjs`, `ui.mjs`, `style.css`
- **Ver.3.0 仕様書・引き継ぎ書 7本改訂**:
  - `yumeiro-v3-social-memory-spec.md`
  - `yumeiro-v3-agent-ai-spec.md`
  - `yumeiro-v3-region-ecology-spec.md`
  - `yumeiro-v3-magic-phenomena-spec.md`
  - `yumeiro-v3-save-migration-spec.md`
  - `yumeiro-v3-story-integration-interface.md`
  - `yumeiro-v3-development-handoff.md`
- **Ver.3.0.1 新規報告書・実測データ**:
  - `yumeiro-v3.0.1-improvement-report.md`（本書）
  - `yumeiro-v3.0.1-targeted-test-report.md`
  - `yumeiro-v3.0.1-issues-status.csv`
  - `yumeiro-v3.0.1-social-comparison.csv`
  - `yumeiro-v3.0.1-behavior-comparison.csv`
  - `yumeiro-v3.0.1-ecology-interaction-results.csv`
  - `yumeiro-v3.0.1-persistent-event-samples.json`
- **検証テスト・フィクスチャ**:
  - `tests/v3-simulation.test.mjs`（既存16項目回帰スイート）
  - `tests/v3.0.1-verification.test.mjs`（Ver.3.0.1 課題別9項目・10h/100h実測スイート）
  - `tests/fixtures/v2.1-legacy-save.json`
  - `tests/fixtures/v3.0-max-social-save.json`
  - `tests/fixtures/v3.0.1-bench-10pets-save.json`
  - `tests/fixtures/v3.0.1-story-ready-save.json`
- **レビュー用アーカイブ**: `yumeiro-v3.0.1-review-package.zip`
