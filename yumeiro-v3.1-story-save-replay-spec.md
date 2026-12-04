# ゆめいろトイラボ Ver.3.1 セーブ・旧セーブ移行・途中再開・回想仕様書

## 01. セーブスキーマ（`g.story`）

`game.mjs`（正式ゲームロジック）を改変せず、`game.decode()` が未知トップレベルキーを安全に保持する仕様を活用して、ストーリー専用状態を `g.story` に完全分離した。

```json
{
  "version": 1,
  "completed": ["ch0_01_grandmothers_letter", "..."],
  "readEvents": { "ch0_01_grandmothers_letter": true },
  "choices": { "ch3_storage_view": "circulate", "ch5_conflict": "both", "ch6_final_vow": "open" },
  "flags": { "legacyMigratedLab": false, "legacyClearedAreas": [] },
  "consumedSimEvents": { "<storyEventId>": ["pe_..."] },
  "unlockedReplays": ["..."],
  "endingSnapshot": {
    "builtAtDay": 14,
    "petCount": 6,
    "speciesCount": 6,
    "doneCount": 6,
    "simModeUsed": true,
    "cards": [ ... ]
  },
  "activeSession": {
    "eventId": "ch0_01_grandmothers_letter",
    "stepId": "c0_01_3",
    "stepIndex": 2,
    "queue": ["ch0_02_workshop_door"],
    "castSnapshot": { ... },
    "contextAreaId": null
  },
  "migratedFrom": null
}
```

- JSONエクスポートファイル名: `yumeiro-toy-lab-save-v3.1.json`（既存セーブ読み込みとの後方互換を維持）。

---

## 02. 旧セーブ移行仕様（Ver.2.1 / Ver.3.0 / Ver.3.0.1 / Ver.3.0.2）

`story/story-save.mjs` の `ensureStoryState(g)` により、以下を**冪等（何度呼んでも結果不変）**に実行する。

1. **移行元の自動判定**:
   - `g.story.version` なし かつ進行済みセーブの場合：
     - `g.sim?.events?.archive` あり → `migratedFrom = 'v3.0.2'`
     - `g.sim?.events` あり → `migratedFrom = 'v3.0.1'`
     - `g.sim` あり → `migratedFrom = 'v3.0'`
     - `g.sim` なし → `migratedFrom = 'v2.1'`
2. **未読イベントを既読偽装しない原則**:
   - 旧セーブの `completed` は必ず空配列 `[]` のまま維持する（実際に読んでいない物語を既読扱いにしない）。
   - 代わりに、既に達成済みの節目（研究所到達→序章7件、修復済み各地域→該当章イベント、全6地域完了→最終章＋終章含む全56件）を **`unlockedReplays`** に登録し、研究日誌画面から「移行解放（未読）」として自由に回想再生できるようにする。
3. **既存セーブでの不要な割り込み防止**:
   - `flags.legacyMigratedLab = true` および `flags.legacyClearedAreas = [...g.done]` を記録し、既にクリア済みの序章や地域イベントが自動発火して操作を妨げないよう抑止する。
4. **捏造ゼロの保証**:
   - 正式データ（`g.stage`, `g.done`, `g.pets`, `g.party`, `g.inv`, `g.regions`）や生命シミュレーションの記憶・イベント台帳は一切変更・補完捏造しない。
   - Ver.3.0.2 移行後の `missing_legacy_history` が含まれるセーブでも例外を起こさず安全に動作する。

---

## 03. 会話途中セーブと安全復帰（`activeSession`）

- ライブモード（`mode === 'live'`）でステップが進むたびに、`StoryEngine._syncActiveSessionToSave()` が安定した `stepId`・`stepIndex`・待機キュー・`castSnapshot` を `g.story.activeSession` に保存する。
- ページ再読込・タブ復帰・セーブインポート後、`ui.mjs` の起動処理が `storyEngine.resumeSavedSession()` を呼び出す。
  - `stepId` 検索により、将来のデータ行追加があっても同じステップから安全に再開する。
  - `startIdx > 0` の場合、`0..startIdx-1` の演出指令（`bg` / `portrait` / `pet` / `prop` / `fx`）のみを副作用なしで再適用し、背景や立ち絵が欠落しない状態で復帰する。
  - イベント完了済みのセッションや不明IDのセッションが残っていた場合は自動破棄し、進行不能を完全に防ぐ。

---

## 04. 回想モード（Replay Mode）の完全副作用ゼロ保証

- 研究日誌・物語回想画面（`story` 画面）から、`isStoryReplayUnlocked(g, eventId)` が真のイベントをいつでも再生できる。
- 回想モード（`mode === 'replay'`）では以下を強制する：
  1. `completed`・`readEvents`・`choices`・`flags`・`consumedSimEvents`・`activeSession`・`endingSnapshot` へ一切書き込まない。
  2. 回想中に別の選択肢を選んだ場合も、一時メモリ（`_tempReplayFlags` / `_tempReplayChoices`）のみに隔離し、終了時に完全破棄する。
  3. 終了時の `onPersist()` や正式ゲーム進行（`g.stage` 更新等）を一切発火させない。
  4. `tests/v3.1-story-verification.test.mjs` Test 07 において、複数イベント（選択肢含む）および途中終了（`exitReplay`）の前後で `JSON.stringify(g)` が**1バイトの差異もなく完全一致**することを自動検証済み。
