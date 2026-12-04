# ゆめいろトイラボ Ver.3.0.2「ストーリー連携基盤最終安定化」改修報告書

## 1. 修正の目的と対象範囲
Ver.3.0.1 独立再テストにおいて解消済みと確認された YTL-001 / YTL-002 / YTL-003 / YTL-005 / YTL-006 の既存実装は維持し、残存していた **3件の課題のみ** に修正範囲を厳格に限定しました。

| 課題ID | 概要 | Ver.3.0.2 状態 |
|---|---|---|
| **YTL-004（残存）** | 永続イベント容量整理時の参照切れ・重要節目消失・原因履歴欠落 | **修正済み・自動検証PASS** |
| **YTL-008** | `queryPersistentEvents` / `evaluateStoryCondition` の `sinceSimTime` 時間条件不具合・リロード時 `simTime` 巻き戻り | **修正済み・自動検証PASS** |
| **YTL-009（＋YTL-007表示完結）** | 工房自動来室ローテーション時の DOM 同期不足（内部UIDと表示ノードの乖離） | **修正済み・DOMハーネス検証PASS（実ブラウザ目視は未実施）** |

### 対象外とした項目（厳守）
- 新規の大規模システム追加、生命シミュレーション全体の再設計、Utility AI 重み・友情カーブ・魔法現象発生率・地域生態系バランス調整は**一切実施していません**。
- 正式ゲームデータおよびアート資産（`game.mjs`, `data.mjs`, `formal-data.mjs`, `research.mjs`, `assets.mjs`, `asset-files.mjs`, `art/final/*.webp` 全132点）は**一切変更していません**。
- 修正着手前に Ver.3.0.1 一式を `backups/yumeiro-v3.0.1-backup.tar.gz` へ復元可能な状態で保存しました。

---

## 2. 変更ファイル一覧（計8ファイル）
1. `sim/simulation-config.mjs` — `SIM_VERSION = 3`、`SIM_LIMITS.maxArchivedEvents = 320`、`ROTATION_CONFIG.playerInteractGraceSec = 18` を追加（AI・友情・現象の既存パラメータは未変更）。
2. `sim/simulation-events.mjs` — 永続イベント4分類、推移的参照保護、長期軽量アーカイブ（`archive`）、新規登録時の自己削除防止、孤立 `causal:action_origin` の安全スイープ、旧版参照切れ復元/記録（`reconcilePersistentEventReferences`）、`resolvePersistentEvent` / `getEventCausalChain` / `auditPersistentEventIntegrity`、および `sinceSimTime` / `untilSimTime` 正式仕様を実装。
3. `sim/magic-phenomena.mjs` — 短期行動起因の記憶に残る工房現象記録時に `recordCausalOriginEvent` で軽量アーカイブへ起点記録を保存（`causeKind: 'action_origin'`）。自然発生現象は原因を捏造せず `causeEventId: null, causeKind: 'spontaneous'` を維持。
4. `sim/agent-ai.mjs` — 永続イベント記録時に `gameState` を参照コンテキストとして渡し、記憶参照の保護を徹底。
5. `sim/simulation-save.mjs` — 単調増加論理時間 `g.sim.simTime` の永続化・旧版マイグレーション時の下限継承・参照整合性再構築、Story API 拡張（`getPersistentEventById`, `resolvePersistentEvent`, `getEventCausalChain`, `getEventIntegrityReport`, `getCurrentSimTime`）、および `evaluateStoryCondition` のフィルタ先行適用・`enforceSaveSizeBudget` のアーカイブ安全圧縮を実装。
6. `sim/simulation-manager.mjs` — `bindGameState` での `clock.elapsedSec` 復元、`_tick` / `flushSave` での `g.sim.simTime` 同期、観察中/呼びかけ直後トイメルの自動交代保護（`_observedLabUid`, `_lastPlayerInteractByUid`, `setObservedLabPet`）、`syncLabDOMNow`、`togglePinLabPet` 時の `lab:residents_rotated` 発火、および初地域訪問時の `region:first_visit` 節目記録を追加。
7. `ui.mjs` — `sim.eventBus.on('lab:residents_rotated', ...)` の単一購読、`.workshop-actors` の差分同期関数 `syncLabResidentNodes()`（退出ノード除去・新規入場ノード生成・即時 `sim.syncLabDOMNow()` 呼び出し・退出に伴う古い `labInteraction` 掃除・控え人数ボタン更新）、画面遷移/設定切替/再読込時の `setObservedLabPet(null)` 整理、エクスポート名およびデバッグヘッダの Ver.3.0.2 更新を実施。
8. `yumeiro-v3-story-integration-interface.md` — Ver.3.0.2 正式仕様（保存分類・アーカイブ・因果解決・旧版欠損履歴・`sinceSimTime` 境界/無効値/フィルタ順序）を追記。

---

## 3. 課題別の根本原因と実装内容

### 3.1 YTL-004：永続イベントの参照切れ・節目消失・原因履歴欠落
- **根本原因**:
  1. Ver.3.0.1 の `enforcePersistentEventCap` は重要度順・登録順のみで上限120件を超えたイベントを削除しており、トイメルの重要記憶・通常記憶および他イベントの `causeEventId` / `relatedEventIds` からの参照を検査していなかった。
  2. 覚醒・進化・夢融合・初訪問・正式修復などの重要節目と一般の `importance: 5` イベントが区別されておらず、121件以上の等優先度イベントで節目が押し出されていた。
  3. 短期行動（`co_rest`, `inspect_object` 等）が永続創発現象を誘発する際、`sim/magic-phenomena.mjs` で原因が `null` に落ちていた。
  4. 新規登録した低重要度イベントが、呼び出し元が記憶を紐付ける直前に `enforcePersistentEventCap` によって自己削除されうる競合（100時間検証で発見・同時修正）。
- **修正内容**:
  - **4分類の保存体系**: `core_milestone`（`pet:awakened`, `pet:evolved`, `pet:fused`, `region:first_visit`, `region:restored`）、`referenced`（記憶・因果リンクから推移的に参照中）、`causal_origin`（`causal:action_origin`）、`emergent`（通常創発）。
  - **2層ストレージ**: アクティブ台帳 `g.sim.events.items`（上限 120件・`recordKind: 'full'`）と長期軽量アーカイブ `g.sim.events.archive`（上限 320件・`recordKind: 'archive_summary'`）。上限超過時でも `core_milestone` や参照対象イベントは削除せず、**元の `eventId` を一切変更せず**に軽量アーカイブへ退避します。
  - **自己削除防止と孤立起点の掃除**: 登録直後の `pinnedEventId` を保護し、通常イベントが削除されて未参照となった `causal:action_origin` のみを自動回収することで、100時間稼働後もセーブ容量を安定化（約 253 KB UTF-8）。
  - **旧版セーブの安全な整合回復（捏造ゼロ）**: `reconcilePersistentEventReferences(g)` により、旧版 Ver.3.0.1 セーブの参照切れに対し、記憶等のセーブ内事実から復元できる場合のみ `recordKind: 'recovered_summary'`（`simTime: null`、時刻捏造なし）を生成。事実が一切残っていない参照IDは捏造せず `metrics.unrecoverableLegacyIds` へ記録し、`resolvePersistentEvent()` が `status: 'missing_legacy_history'` を返します。既存記憶や正式進行は一切削除しません。

### 3.2 YTL-008：時間条件照会（`sinceSimTime`）不具合と `simTime` 巻き戻り
- **根本原因**:
  1. `queryPersistentEvents` に `sinceSimTime` / `untilSimTime` フィルタ処理が未実装だった。
  2. `SimulationClock.elapsedSec` がセーブに永続化されず、リロードや `bindGameState()` のたびに `0` へリセットされていた（進化・夢融合記録でも `simTime: 0` が固定されていた）。
  3. `evaluateStoryCondition` で `limit` が `consumedEventIds` 除外より先に適用される恐れがあった。
- **修正内容**:
  - 単調増加する論理時間 `g.sim.simTime`（秒）を導入し、`bindGameState` で復元・`_tick` と `flushSave` で同期。旧版マイグレーション時は既存イベントの最大 `simTime` 以上を引き継ぎます。
  - 正式進行（`g.day` / `g.phase`）および実世界時刻（`Date.now()`）とは完全分離。
  - `queryPersistentEvents` で境界を含む `ev.simTime >= sinceSimTime`（および `ev.simTime <= untilSimTime`）を厳格実装。省略（`undefined` / `null`）時は絞り込みなし、無効値（`NaN`, `Infinity`, 非数値）時は例外を投げず安全に `[]` / `false` を返却。`simTime: null` の旧復元イベントは時間条件付きクエリから除外。
  - 全条件フィルタおよび `consumedEventIds` 除外を **`limit` の前** に適用。

### 3.3 YTL-009：工房自動交代時の表示同期不足（YTL-007 表示完結）
- **根本原因**:
  1. `SimulationManager` が自動交代時に `lab:residents_rotated` を発火しても、`ui.mjs` が購読しておらず、`.workshop-actors` 内の退出ノードが残り続け、新規入場UIDのDOMノードが存在しないため `_applyLabDOM()` がスキップしていた。
  2. 呼びかけ直後・観察中のトイメルを自動交代から保護する仕組みと、退出時に古い `labInteraction` を掃除する処理が不足していた。
- **修正内容**:
  - `ui.mjs` でモジュール初期化時に `sim.eventBus.on('lab:residents_rotated', () => syncLabResidentNodes())` を**1回だけ**登録（画面遷移・設定変更・再読込で多重登録されない）。
  - `syncLabResidentNodes()` が `.workshop-actors` 内の `[data-sim-uid]` を差分同期（退出・重複ノードを除去、新規入場トイメルのボタン・画像・影・感情バッジ・名札・`data-act="greetLabPet"`・`data-arg` を通常描画と同一テンプレートで生成、控え人数ラベルを更新）し、直後に `sim.syncLabDOMNow()` を呼んで座標・FSM・行動属性を即時反映。毎フレーム全画面再描画は行いません。
  - 呼びかけ中・観察中トイメルを `playerInteractGraceSec`（18秒）保護し、退出時は古い `labInteraction` と `.ws-whisper` / `.ws-sim-actions` を安全にリセット。`g.party` は一切変更しません。

---

## 4. 公開版（GitHub Pages）反映手順と確認事項
本コンテナ環境には `.git` リモート認証情報および実ブラウザ実行環境が存在しないため、**GitHub Pages への実際のプッシュおよび公開 URL での実ブラウザ目視確認は未実施**です。リポジトリ側で以下の手順にて反映・確認してください。

1. `yumeiro-v3.0.2-review-package.zip` 内の改修済みソース（`ui.mjs`, `sim/*.mjs`, `yumeiro-v3-story-integration-interface.md`, `tests/v3.0.2-verification.test.mjs`, `tests/fixtures/v3.0.2-*.json`）をリポジトリへ反映する。
2. 変更対象外の `game.mjs`, `data.mjs`, `formal-data.mjs`, `research.mjs`, `assets.mjs`, `asset-files.mjs`, `art/final/*.webp`（132点）が未変更であることを `git status` / `sha256sum` で確認する。
3. ローカルで以下を実行し全PASSを確認する:
   - `node tests/v3.0.2-verification.test.mjs`
   - `node tests/v3-simulation.test.mjs`
   - `SKIP_LONG=1 WRITE_ARTIFACTS=0 node tests/v3.0.1-verification.test.mjs`
4. コミット・プッシュ後、GitHub Pages 公開 URL で `ui.mjs` と `sim/*.mjs` がキャッシュ残りなく最新版（`yumeiro-v3.0.2-core-sha256.txt` と一致）で配信されていること、および PC・スマートフォン画面での工房自動交代表示を目視確認する。
