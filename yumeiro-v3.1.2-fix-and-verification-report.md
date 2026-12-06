# ゆめいろトイラボ Ver.3.1.2 限定修正・重点検証報告書

## 01. 対象範囲・バックアップ
- **基準バージョン**: Ver.3.1.1（検証対象コミット `8730aa766e1e` / バックアップ `backups/yumeiro-v3.1.1-backup.tar.gz`）
- **対象課題（4件限定）**: YTL-013（残存）、YTL-014（残存）、YTL-016（新規）、YTL-017（新規）
- **保護領域の確認**: `game.mjs` / `data.mjs` / `formal-data.mjs` / `research.mjs` / `assets.mjs` / `asset-files.mjs` / `audio.mjs` / `sim/*.mjs` / `art/final/*`（正式画像132点）および解決済み YTL-010 / 011 / 012 / 015 は **変更なし・維持**。

---

## 02. 課題別 原因・修正内容・検証結果

### YTL-013（残存）・YTL-016（新規）：共通イベントキューの開始前検証と必須イベント滞留防止
- **原因**:
  1. `story/story-engine.mjs` の `evaluateTriggers()` において、過去に `autoStart: false` で保留キューへ積まれたエントリが残っている状態で後続の `evaluateTriggers({..., autoStart: true})` が呼ばれると、`this.queue.shift()` で先頭の失効イベントを `_canStartQueuedEntry()` を通さず直接開始していた（YTL-013残存）。
  2. `evaluateTriggers()` の先頭で `if (!matches.length) return null;` と早期終了していたため、`autoStart: false` で保留された有効な必須イベントが既に `this.queue` にある状態で保留解除（`autoStart: true`、新規一致0件）を行ってもキューが消費されず滞留していた（YTL-016）。
  3. `resumeSavedSession()` で `activeSession.eventId` が既に完了済みだった場合、残存する `activeSession.queue` を検証・開始せず破棄していた。
- **修正内容（`story/story-engine.mjs`）**:
  - すべてのキュー開始経路（`evaluateTriggers` / `flushQueue` / `_finishCurrentEvent` / `resumeSavedSession`）を単一の共通メソッド `_startNextValidQueuedEvent()` と `_classifyQueuedEntry()` に統一。
  - `evaluateTriggers()` は新規一致 `matches` が0件でも、`autoStart && !this.isActive() && this.queue.length > 0` の場合は必ず共通検証を通じてキューを消化するよう修正。失効した任意イベントは開始せず破棄し、後続の有効な必須イベントを即座に開始する。
  - 確定済み必須マイルストーン（`required && trigger === 'returnLab'` かつ `newGoal`/`ending` あり）のみ、条件成立中に別画面に一時滞在した場合は別画面で開始せず安全に再保留し、対象画面復帰時に重複なく開始する。
  - イベント再生中に追加キューイングされたエントリも `_syncActiveSessionToSave()` で保存同期し、セーブ／再開を跨ぐ消失を防止。
- **検証結果**: `YTL-013/016-A` / `YTL-013/016-B` / `YTL-013/016-C` — **すべて PASS**（失効任意イベントの除外、保留解除時の必須イベント即時開始、画面外での安全保留と復帰開始、保存再開・重複防止を確認）。

### YTL-014（残存）：旧クリア済みセーブの歴史的回想における現在個体情報の遮断
- **原因**:
  - `story/story-cast.mjs` の `buildHistoricalReplayCast()` および `buildEndingMemoryMontage(..., {isHistoricalReplay: true})` が、旧セーブ（`eventHistory` / `areaHistory` / `endingSnapshot` なし）でも `findStarterPet(g)` / `summarizePet()` / `g.pets.find()` / `findBestFriendshipPair()` 経由で現在の `g.pets` を参照しており、クリア後の改名・進化後の種族名・進化後立ち絵（例：`species-pors`）が過去イベント（`ch0_05`, `ch4_04`, `ch7_01`, `ch7_02` モンタージュ）へ反映されていた。
  - また `story/story-engine.mjs` の `_resolveActorAsset('$starter')` がフォールバック時に `'species-por'` を強制補完し、`_evalStepCondition()` も回想中にライブの `simStory` を参照していた。
- **修正内容（`story/story-cast.mjs`, `story/story-engine.mjs`）**:
  - 旧セーブの回想経路（`eventHistory` / `endingSnapshot` 不在時）から現在の `g.pets`・`g.party`・ライブ `g.sim.social` への参照を完全に遮断。
  - 当時の名前・種族・姿を確定できる記録（`eventHistory` / `areaHistory` / Ver.3.0.2 の `pet:awakened`・`region:restored`・クリア前 `pet:evolved`/`pet:fused` の `participants`、および覚醒場面の不変 `g.starter`）のみを使用し、確定できない項目は共通表現（「はじめの仲間」「仲間たち」）と立ち絵省略（`assetId: null` / `petAsset: null`）で表現。
  - 回想中の `_evalStepCondition()` はライブ `simStory` を照会せず、凍結された `cast.friendPair` のみに基づいて判定するよう修正。
  - 回想時に現在個体情報をスナップショットとして新規保存しない無副作用契約を維持し、Ver.3.1.1+ 新規記録（`eventHistory` / `endingSnapshot` あり）の回想動作はそのまま維持。
- **検証結果**: `YTL-014-Legacy-A`（Ver.2.1 旧クリア済みセーブで改名・進化・編成入替の前後完全一致、現在名・進化後立ち絵の混入0件、無副作用）、`YTL-014-Legacy-B`（Ver.3.0.2 旧セーブで記録済み参加者を再現しつつクリア後の改名・進化イベントを遮断）、`YTL-014-NewRecord`（新規記録の回想維持）— **すべて PASS**。

### YTL-017（新規）：YTL-010 公式検証用セーブの正式研究記録不足
- **原因**:
  - `tests/v3.1.1-targeted-verification.test.mjs` の YTL-010 テスト内で `g.done = [0, 1, 2, 3, 4]` を直接代入して `g.regions[0..4].records` を未設定のまま出力したため、`tests/fixtures/v3.1.1-saves/ytl010-repair-noaril-save.json` が `game.decode()` の正式研究記録整合性チェック（`game.mjs:578`）を満たしていなかった。
- **修正内容（`tests/v3.1.1-targeted-verification.test.mjs`, `tests/fixtures/v3.1.1-saves/ytl010-repair-noaril-save.json`）**:
  - 正式ゲーム側の `game.mjs` および研究条件は一切緩和せず、検証用セーブ生成時に `markAreasDone(g, [0, 1, 2, 3, 4])` で全クリア地域の正式研究記録を付与したうえで、出力前に `game.decode()` による厳格検証を通して有効な検証セーブを再生成。
- **検証結果**: `YTL-017` — **PASS**（`ytl010-repair-noaril-save.json` および他2件の検証用セーブが `game.decode()` で正常読込可能、かつ地域0〜5の全正式研究記録とノワリル修復履歴を保持）。

---

## 03. 重点検証結果・未確認事項
- **重点検証 (`node tests/v3.1.2-targeted-verification.test.mjs`)**: **7 / 7 PASS**（ログ: `yumeiro-v3.1.2-verification.log`）
- **Ver.3.1.1 対象テスト確認 (`node tests/v3.1.1-targeted-verification.test.mjs`)**: **9 / 9 PASS**（YTL-010 / 011 / 012 / 015 維持確認）
- **ビルド・静的構文検査 (`compile_applet` / `lint_applet`)**: **PASS** / ローカル配信 `http://localhost:3000/` **HTTP 200**
- **未確認・未実施事項**:
  - 本環境はヘッドレス Node.js 実行環境のため、実ブラウザー上での視覚表示・手動クリック操作・演出タイミングの目視確認は **未確認** です。
  - GitHub リモートへの `git push` および GitHub Pages 反映は **未実施** です。
