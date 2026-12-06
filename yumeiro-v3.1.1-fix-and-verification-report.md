# ゆめいろトイラボ Ver.3.1.1「シナリオ基盤・生命記憶連携安定化」修正・検証報告書

## 01. 概要・対象範囲

- **基準バージョン**: Ver.3.1（独立検証対象コミット `f562b7e8b262` / バックアップ `backups/yumeiro-v3.1-backup.tar.gz`）
- **対象課題**: 独立検証で報告された **YTL-010〜YTL-015 の全6件**（P1×3、P2×3）
- **保護領域の確認**: `game.mjs` / `data.mjs` / `formal-data.mjs` / `research.mjs` / `assets.mjs` / `asset-files.mjs` / `audio.mjs` / `sim/*.mjs` / `art/final/*`（正式画像132点）および全8章・56イベント構成・世界観・エンディングスチルは **変更なし（0件）**。

---

## 02. 課題別 原因・修正内容・検証結果

### YTL-011（P1）友情・魔法現象の反映不良
- **原因**:
  1. `simStory.queryRelationships(null, {minAffinity})` が返す Ver.3.0.2 実DTOのキーは `aUid` / `bUid` / `edge.affinity` / `label` だが、シナリオ側が旧想定キー（`uidA` / `uidB` / `affinity`）のみ参照していた。
  2. `simStory.queryPersistentEvents` で魔法現象照会時に `type: 'phenomenon:triggered'` のみ照会し、実データ上の `phenomenon:lab` / `phenomenon:region` や軽量アーカイブ（`includeArchived: true`）・旧セーブ復元イベントを取得していなかった。
- **修正内容**:
  - `story/story-cast.mjs`: 読み取り専用ヘルパー `normalizeRelationshipRecord` / `findBestFriendshipPair` / `findLatestVerifiedPhenomenon` を追加。`PHENOMENON_EVENT_TYPES = ['phenomenon:lab', 'phenomenon:region', 'phenomenon:triggered']` と `includeArchived: true` および `resolvePersistentEvent` を用いてアクティブ台帳・軽量アーカイブ・旧セーブ復元イベントから参照可能な情報を取得。
  - `story/story-conditions.mjs`: `simRelationship` 条件を実DTO（`aUid` / `bUid` / `edge.affinity`）と実在個体 `g.pets` に照合するよう修正。
  - 正式親密度（`pet.bond`）と個体間友情（`g.sim.social` の `affinity`）を厳格に分離し、不在時は共通会話・カード省略にフォールバック（架空データ生成ゼロ・元データ非変更）。
- **検証結果**: `YTL-011A`（親密度70.3の関係が第4章 `ch4_04_symbiosis_research` と終章 `mem_friendship` カードに実個体名・関係ラベルで反映、かつ `g.sim` 非改変）、`YTL-011B`（アクティブ／アーカイブのみ／旧セーブ復元イベントすべてで `mem_phenomenon` カード生成）、`YTL-011C`（`pet.bond=100` でも友情未成立なら生成せずフォールバック）— **すべて PASS**。

### YTL-012（P1）正式研究条件の参照誤り
- **原因**:
  - `story/story-conditions.mjs` が `g.regions[areaId].research` を参照していたが、正式な研究記録の保存先は `g.regions[areaId].records`（暫定探索中は `g.trip.research`）。
  - さらに `researchAllDone: 0` の評価で `if (!val) return false;` により地域ID `0`（こんぺいとうの森）が常に `false` 扱いになる不具合も潜在していた。
- **修正内容**:
  - `story/story-conditions.mjs`: `hasResearchRecord` / `hasAllRegionResearch` / `hasVisitedArea` を `g.regions[areaId].records` 参照に統一（コードベース全体から誤参照 `regions[].research` を0件に解消）。
  - `researchHas` / `researchAllDone` はデフォルトで帰還確定後の正式研究（`includePending: false`）のみ判定し、探索中のマップ演出でのみ `includePending: true` により暫定研究 `g.trip.research` を許容。
  - 未知の `areaId` / `recordId` や不正型は常に `false`、`areaId === 0` も正常判定。`story/story-validator.mjs` にも `researchAllDone` / `includePending` の静的検証を追加。
  - `story/data/act1-prologue-ch2.mjs` / `act2-ch3-ch5.mjs` / `act3-final-epilogue.mjs` の探索中マップイベント条件に `includePending: true` を明示。
- **検証結果**: `YTL-012`（暫定研究のみ vs 帰還後正式研究、部分達成・全達成、`areaId=0`、未知地域ID・未知研究ID）— **PASS**。

### YTL-013（P1）待機キュー内イベントの開始前再評価不足
- **原因**:
  - `story/story-engine.mjs` でイベント再生中に待機キューへ積まれたイベントが、直前イベント終了後または途中保存再開後に開始される際、`completed` のみ確認して `requires`・現在画面（`allowedScreens`）・レガシー抑制・最新 `conditions` を再評価していなかった。
- **修正内容**:
  - `story/story-save.mjs`: `activeSession.queue` を構造化エントリ `{eventId, screen, trigger, triggerPayload, isChain}`（旧文字列配列との後方互換あり）と `activeSession.screen` に対応させ、重複排除・サニタイズを実施。
  - `story/story-engine.mjs`: `_currentScreen` と `setCurrentScreen(screen)`、`ui.mjs` の `route()` からの画面同期を追加。`_canStartQueuedEntry(ev, entry)` を新設し、キュー取り出し直前および `resumeSavedSession()` 完了後に `completed`・`requires`・画面適合・レガシー抑制・最新 `conditions` を再評価。確定済みの必須節目トリガー（`justRestoredArea` / `justClearedEnding` を含む帰還マイルストーンおよびチェーン後続）は取りこぼさないよう保護し、重複・ループを防止。
- **検証結果**: `YTL-013`（条件失効・画面遷移後の待機イベント自動破棄、確定済み修復マイルストーンの保護、重複・ループ防止、セーブ／再開を跨ぐ再評価）— **PASS**。

### YTL-010（P2）修復・研究担当個体の誤表示
- **原因**:
  - `game.choices(g)` の `choice.pet` は整数UIDではなく Pet オブジェクトであり、`story-cast.mjs` が数値UID前提で参照したため取得に失敗し、先頭個体やパートナー（例: ポルル）へフォールバックしていた。
  - また `game.returnLab()` 実行時に `g.trip` がクリアされるため、帰還直後の修復完了イベントで `g.trip.repairUser` が失われていた。
- **修正内容**:
  - `story/story-cast.mjs`: `extractPetUid()` を追加し、Pet オブジェクト・整数UIDの双方から実担当個体を抽出。`choice.pet` / `choice.pets[0]` / `triggerPayload.repairUserUid` / `g.trip.repairUser` / `g.story.areaHistory[areaId].repairUser` の順で解決し、修復イベント（`requireExplicitActor`）で実担当が特定できない場合はパートナーや先頭個体へ代替せず共通表現「仲間たち」（`assetId: null`、立ち絵なし）にフォールバック。
  - `ui.mjs`: `finishExpedition()` で `game.returnLab()` 呼び出し前に `areaId`・`repairUserUid`・`tripPartyUids` を退避し、修復成功時に `recordAreaRestorationHistory(g, preReturnContext)` で永続保存しつつ `triggerPayload` へ渡すよう修正。
- **検証結果**: `YTL-010`（先頭ポルル・修復担当ノワリルの編成で `choice.pet` が Pet オブジェクトでもノワリル名・`species-noa` 立ち絵を表示、帰還後も履歴保持、担当不明時は「仲間たち」かつ立ち絵 `null`）— **PASS**。

### YTL-014（P2）回想再生の歴史整合性不足
- **原因**:
  - 回想モード（`replay`）でイベント再生や終章メモリモンタージュを生成する際、当時の履歴が存在しない場合でも現在の `g.party` から仲間リストや立ち絵を再構築していたため、後からの編成変更・改名・進化により過去の回想内容が書き換わっていた。
- **修正内容**:
  - `story/story-save.mjs`: `areaHistory`（地域別の修復担当・同行パーティのスナップショット）と `eventHistory`（ライブ完了時の主要キャスト・修復担当スナップショット）を追加。旧セーブ移行時は履歴を捏造せず空オブジェクトのまま保持。
  - `story/story-cast.mjs` / `story/story-engine.mjs`: `buildHistoricalReplayCast()` および `buildEndingMemoryMontage(..., {isHistoricalReplay: true})` を追加。回想時は **保存済み履歴（`eventHistory` / `areaHistory` / `endingSnapshot`）→ Ver.3.0.2 永続イベント `region:restored` の `participants` → 共通歴史フォールバック（「仲間たち」）** の順のみで解決し、現在の `g.party` を一切参照しない。セーブ／ゲーム状態への副作用ゼロを維持。
- **検証結果**: `YTL-014A`（旧クリア済みセーブで `g.party` 全面入替後も回想会話・モンタージュが完全不変かつ副作用ゼロ）、`YTL-014B`（Ver.3.1.1 ライブ完了後に改名・進化・編成入替・`game.decode` 再読込を行っても当時の「ノワリル」「ポルル、メロロ、ノワリル」をそのまま回想再現）— **PASS**。

### YTL-015（P2）仕様書と実装済み選択肢の不一致
- **原因**:
  - 進行設計書・セーブ仕様書に記載されていた第3章「保存と循環への見解」（`ch3_storage_view`）および第6章「最後の誓い」（`ch6_final_vow`）がイベントデータ側に未実装であり、仕様書側には未実装キー `ch5_conflict`（`ch5_titi_reflection`）が残存していた。
- **修正内容**:
  - `story/data/act2-ch3-ch5.mjs`: `ch3_05_storage_vs_circulation` に意味のある2択 `ch3_storage_view`（`preserve` / `circulate`）と応答分岐・フラグ設定を追加。
  - `story/data/act3-final-epilogue.mjs`: `ch6_08_titi_final_choice` に意味のある2択 `ch6_final_vow`（`connect` / `entrust`）と応答分岐・フラグ設定を追加。
  - 仕様書3点（`yumeiro-v3.1-story-progression-map.md` / `yumeiro-v3.1-story-save-replay-spec.md` / `yumeiro-v3.1-story-condition-reference.md`）からゴーストキー `ch5_conflict` を除去し、実装済み6選択肢（`ch0_first_feeling`, `ch1_forest_reaction`, `ch2_ruin_attitude`, `ch3_storage_view`, `ch4_bond_answer`, `ch6_final_vow`）を完全一致化。
  - `scripts/generate-v3.1-deliverables.mjs` を再実行し、`yumeiro-v3.1-main-story-full-script.md` および `yumeiro-v3.1-main-story-events.csv` を自動再生成（8章・56イベント・196会話ステップ・6選択肢ステップ・総文字数12,633文字）。
- **検証結果**: `YTL-015`（新設2選択肢のライブ／回想実行、および全6選択肢のコード・CSV・仕様書間の100%一致）— **PASS**。

---

## 03. Ver.3.2 開発向け API・スキーマ差分メモ

1. **`g.story` スキーマ拡張（後方互換維持、`version: 1`）**
   - `g.story.areaHistory[String(areaId)]`: `{areaId, restoredAtDay, repairUser, party}`（帰還確定時に自動記録）
   - `g.story.eventHistory[eventId]`: `{eventId, completedAtDay, areaId, repairUser, partner, helper, party}`（ライブ完了時に自動記録）
   - `g.story.activeSession.queue`: 構造化エントリ `{eventId, screen, trigger, triggerPayload, isChain}`（旧文字列要素も自動正規化）
   - `g.story.activeSession.screen`: 中断時点の画面名
2. **条件仕様の明確化（`story/story-conditions.mjs`）**
   - `researchHas` / `researchAllDone`: 既定で正式研究（`g.regions[areaId].records`）のみ判定。探索中暫定研究を含める場合のみ `{..., includePending: true}` を明示指定。
3. **シナリオエンジン API（`story/story-engine.mjs`）**
   - `storyEngine.setCurrentScreen(screen)`: 画面遷移時の待機キュー再評価用スクリーン同期。
4. **生命記憶連携ヘルパー（`story/story-cast.mjs`）**
   - `PHENOMENON_EVENT_TYPES`, `extractPetUid`, `normalizeRelationshipRecord`, `findBestFriendshipPair`, `findLatestVerifiedPhenomenon`, `buildHistoricalReplayCast` を公開。

---

## 04. 自動検証・回帰テスト結果

| テストスイート | 結果 | 備考 |
| --- | --- | --- |
| `node tests/v3.1.1-targeted-verification.test.mjs` | **9 / 9 PASS** | YTL-010〜YTL-015 再現・修正・回帰テスト＋検証セーブ3件出力 |
| `node tests/v3.1-story-verification.test.mjs` | **12 / 12 PASS** | Ver.3.1 全8章56イベント・旧セーブ移行・回想無副作用・132素材保護 |
| `node tests/v3.0.2-verification.test.mjs` | **10 / 10 PASS** | Ver.3.0.2 YTL-004 / YTL-008 / YTL-009（100時間耐久・時間照会・UI同期含む） |
| `compile_applet` / `lint_applet` | **PASS** | ビルド・静的検査エラーなし |
| ローカル開発サーバー (`http://localhost:3000/`) | **HTTP 200** | 起動・配信確認済み |

---

## 05. 未確認事項・制約の明示

- **実ブラウザ目視確認**: 本環境はヘッドレス Node.js 実行環境のため、実ブラウザ上でのクリック操作・アニメーション・画面描画の目視確認は **未確認** です（ロジック・DOM同期・セーブ互換・配信確認は自動テストで検証済み）。
- **GitHub Pages 反映**: 本環境から GitHub リモートへの `git push` および GitHub Pages 公開デプロイは **未実施** です。レビュー用パッケージ `yumeiro-v3.1.1-review-package.zip` を受領確認のうえ反映してください。
