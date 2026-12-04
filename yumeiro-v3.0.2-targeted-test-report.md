# ゆめいろトイラボ Ver.3.0.2 重点検証報告書

## 1. 総合判定
Ver.3.0.2 対象課題（YTL-004 残存・YTL-008・YTL-009）および直接関連する既存回帰テストについて、Node.js 上の自動検証および DOM ハーネスによる実 `ui.mjs` 検証を実行し、**全テスト項目 PASS（失敗 0件）** を確認しました。

| 検証スイート | 結果 | 実行ログ / 証跡 |
|---|---|---|
| `tests/v3.0.2-verification.test.mjs`（YTL-004 / YTL-008 / YTL-009 重点検証） | **10/10 PASS, 0 FAIL** | `yumeiro-v3.0.2-test-run.log` |
| `tests/v3-simulation.test.mjs`（Ver.2.1/Ver.3.0 基盤・30体負荷・HTTP 200配信） | **16/16 PASS, 0 FAIL** | T01–T15 全PASS（17エンドポイント HTTP 200） |
| `tests/v3.0.1-verification.test.mjs`（`SKIP_LONG=1` 既存解消済み回帰確認） | **9/9 PASS, 0 FAIL** | YTL-001, YTL-002, YTL-003a, YTL-004, YTL-005, YTL-006, YTL-007, V08 全PASS |

---

## 2. YTL-004：永続イベント参照整合性・容量制御の計測結果
詳細データ: `yumeiro-v3.0.2-event-capacity-metrics.csv`

| シナリオ | アクティブ件数 (上限120) | アーカイブ件数 (上限320) | 参照切れ件数 | 記憶参照切れ | 因果参照切れ | 旧版復元不能ID | セーブ容量 (UTF-8) | 判定 |
|---|---:|---:|---:|---:|---:|---:|---:|---|
| `T01_seed3901_140_normal_flood`（シード3901＋通常140件投入） | 120 | 0 | **0** | 0 | 0 | 0 | 65,257 B | PASS |
| `T02_250_equal_priority_milestone_flood`（`importance:5` 250件投入） | 120 | 0 | **0** | 0 | 0 | 0 | 65,076 B | PASS |
| `T04_legacy_v301_broken_ref_migration`（旧版参照切れセーブ移行） | 2 | 2 | **0** | 0 | 0 | 1 (`pe_vanished_404`) | 7,788 B | PASS |
| `T05_100h_seed3901_1h`（1時間経過） | 17 | 11 | **0** | 0 | 0 | 0 | 49,738 B | PASS |
| `T05_100h_seed3901_10h`（10時間経過） | 113 | 96 | **0** | 0 | 0 | 0 | 230,800 B | PASS |
| `T05_100h_seed3901_25h`（25時間経過） | 120 | 101 | **0** | 0 | 0 | 0 | 245,930 B | PASS |
| `T05_100h_seed3901_50h`（50時間経過） | 120 | 109 | **0** | 0 | 0 | 0 | 257,463 B | PASS |
| `T05_100h_seed3901_100h`（100時間・360,000秒経過） | 120 | 159 | **0** | 0 | 0 | 0 | 299,114 B | PASS |
| `T05_100h_seed3901_after_flush_reload`（100時間後保存・再読込） | 64 | 167 | **0** | 0 | 0 | 0 | **259,050 B** | PASS |

### 確認済みポイント
- シード 3901 の通常イベント 140件投入試験で、低優先度の原因イベントとそれを参照する重要記憶・子イベントが同一 `eventId` のまま完全解決（`getEventCausalChain` 長さ 2）。
- `importance: 5` イベント 250件投入後も、`pet:awakened`, `pet:evolved`, `pet:fused`, `region:first_visit`, `region:restored` の5種すべてが保持。
- 短期行動（`co_rest`）起因の工房現象は `causal:action_origin`（`causeKind: 'action_origin'`）として軽量アーカイブへ保存され因果連鎖が解決。一方、自然発生現象は `causeEventId: null, causeKind: 'spontaneous'` を維持し原因を捏造しない。
- 旧版 Ver.3.0.1 参照切れセーブ（`tests/fixtures/v3.0.2-legacy-broken-refs-save.json`）の移行では、記憶事実のある 2件を `recovered_summary`（`simTime: null`、時刻捏造なし）へ復元し、事実のない `pe_vanished_404` は捏造せず `status: 'missing_legacy_history'` として扱うことを確認。既存記憶は1件も削除されない。
- 100時間相当（72,000ステップ / 360,000論理秒）の連続稼働および保存・再読込（`tests/fixtures/v3.0.2-verified-story-save.json`）で参照切れ **0件**、最終セーブ容量 **259,050 B**（約 253 KB、`localStorage` 5MB 枠の約 5% に収束）。

---

## 3. YTL-008：時間条件照会（`sinceSimTime`）検証結果
詳細データ: `yumeiro-v3.0.2-time-query-results.csv`

| テストケース | 条件 | 期待件数 | 実測件数 | 判定 |
|---|---|---:|---:|---|
| `repro_since_6`（独立再テスト再現: 3s / 9s に `sinceSimTime: 6`） | `sinceSimTime: 6` | 1（9sのみ） | 1 (`pe_30i_2`) | PASS |
| `exact_boundary_3`（境界一致・下限含む） | `sinceSimTime: 3` | 2 | 2 | PASS |
| `exact_boundary_9`（境界一致・上限含む） | `sinceSimTime: 9` | 1 | 1 | PASS |
| `above_max_9.01`（範囲外） | `sinceSimTime: 9.01` | 0 | 0 | PASS |
| `zero_excludes_legacy_null`（`simTime: null` 除外） | `sinceSimTime: 0` | 2 | 2 | PASS |
| `omitted_includes_legacy_null`（省略時は全対象） | 省略 | 3 | 3 | PASS |
| `explicit_null_omitted`（明示 `null` は省略扱い） | `sinceSimTime: null` | 3 | 3 | PASS |
| `invalid_NaN` / `invalid_Infinity` / `invalid_string` | 不正値3種 | 各0 | 各0（例外なし） | PASS |
| `untilSimTime_5` / `window_3_to_6` | 上限・区間指定 | 1 / 1 | 1 / 1 | PASS |
| `compound_filter_before_limit` | 複合条件＋`sinceSimTime: 50`＋`limit: 1` | 1 | 1 (`pe_30j_3`) | PASS |
| `archive_inclusion_toggle` | `includeArchived: true` vs `false` | 1 vs 0 | 1 vs 0 | PASS |
| `monotonic_reload_simTime` | 45s→画面遷移→50s保存→再読込→65s（`sinceSimTime: 55`） | 5 | 5（45s除外・進化/融合含む） | PASS |

- `evaluateStoryCondition` でも `sinceSimTime`、`requireUnconsumedEvent` + `consumedEventIds`、無効値安全フォールバック、および正式状態・シミュレーション状態の不変性（YTL-002 維持）を確認済み。

---

## 4. YTL-009：工房自動交代時の表示同期検証結果（YTL-007 表示完結）
詳細データ: `yumeiro-v3.0.2-lab-sync-results.csv`

| シナリオ | 保有体数 | 交代前UID | 交代後内部UID | 交代後DOM UID | 退出除去 | 新規描画 | 重複ノード | `g.party` 不変 | 判定 |
|---|---:|---|---|---|---|---|---:|---|---|
| `roster_6_pets` | 6 | `2;3;4;5;6` | `2;3;4;7;6` | `2;3;4;6;7` | `5` | `7` | 0 | `true` | PASS |
| `roster_10_pets` | 10 | `2;3;4;5;6` | `2;3;4;5;7` | `2;3;4;5;7` | `6` | `7` | 0 | `true` | PASS |
| `lifecycle_protect_manual_pin_nav_settings_reload` | 8 | 8体構成 | `2;3;4;7;9` | `2;3;4;7;9` | `5` | `5` | 0 | `true` | PASS |

### 確認済みポイント（実 `ui.mjs` + ミニDOMツリー検証）
- 自動交代発生時、全面再描画を行わずに退出UIDノードを `.workshop-actors` から即座に除去し、新規入場UIDノードを通常描画と同一テンプレート（画像・影・感情バッジ・名札・`data-act="greetLabPet"`・`data-arg`）で追加し、`sim.syncLabDOMNow()` により `--actor-x` / `--actor-y` / `data-fsm` / `data-action` が即時反映されることを確認。
- 新規入場ノードのクリックで新しいトイメルへの呼びかけが正常動作し、`.ws-whisper` と `.ws-sim-detail-btn[data-arg]` が新UIDへ切り替わることを確認。
- 呼びかけ中・観察中のトイメルは `playerInteractGraceSec`（18秒）の間自動交代から保護され、保護解除後に退出した場合は古い `labInteraction` と `.ws-sim-actions` が掃除されてティティの通常メッセージへ戻ることを確認。
- 手動交代ボタン、観察ピン固定・解除、画面往復（`lab ↔ pets` ×3回）、設定 `simEnabled` OFF→ON、ストレージ再読込を通じて、`lab:residents_rotated` のリスナー数は常に **1件固定（多重登録 0）**、重複ノード **0件**、`g.party` は完全不変。

---

## 5. 未検証項目（透明開示）
本コンテナ環境には Chromium / Playwright 等の実ブラウザおよび実機モバイル端末、ならびに GitHub リモートへのプッシュ権限が存在しないため、以下の項目は**未実施**です。
1. 実ブラウザ（Chrome / Safari / Firefox）上での描画・アニメーション滑らかさ・FPS の目視確認。
2. 実機スマートフォン（縦持ち回転案内・横持ちタップ領域・縮小率）の目視操作確認。
3. GitHub Pages 公開 URL へのデプロイ反映および公開版配信ファイルのオンライン SHA-256 照合。
