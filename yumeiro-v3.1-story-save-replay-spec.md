# ゆめいろトイラボ Ver.3.1 セーブ・旧セーブ移行・途中再開・回想仕様書

## 01. セーブスキーマ（`g.story`）

`game.mjs`（正式ゲームロジック）を改変せず、`game.decode()` が未知トップレベルキーを安全に保持する仕様を活用して、ストーリー専用状態を `g.story` に完全分離した。

```json
{
  "version": 1,
  "completed": ["ch0_01_grandmothers_letter", "..."],
  "readEvents": { "ch0_01_grandmothers_letter": true },
  "choices": {
    "ch0_visit_motive": "repair",
    "ch1_wilt_hypothesis": "flow",
    "ch2_freedom_thought": "trust",
    "ch3_storage_view": "circulate",
    "ch5_titi_reflection": "forward",
    "ch6_final_vow": "connect"
  },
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
  "areaHistory": {
    "5": {
      "areaId": 5,
      "restoredAtDay": 14,
      "repairUser": { "uid": 3, "id": "noa", "name": "ノワリル", "speciesName": "ノワリル", "assetId": "species-noa", "skill": "夢占い" },
      "party": [ ... ]
    }
  },
  "eventHistory": {
    "ch6_09_mainspring_reserved": { "recordedAtDay": 14, "cast": { ... } }
  },
  "activeSession": {
    "eventId": "ch0_01_grandmothers_letter",
    "stepId": "c0_01_3",
    "stepIndex": 2,
    "queue": [
      { "eventId": "ch0_02_workshop_door", "screen": "opening", "trigger": "chain", "triggerPayload": null, "isChain": true }
    ],
    "castSnapshot": { ... },
    "contextAreaId": null,
    "screen": "opening"
  },
  "migratedFrom": null
}
```

- JSONエクスポートファイル名: `yumeiro-toy-lab-save-v3.1.json`（既存セーブおよび Ver.3.1 文字列キューとの後方互換を維持）。
- `areaHistory`・`eventHistory` はライブプレイでの確定時にのみ記録され、旧セーブ移行時には一切捏造しない。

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
   - 正式データ（`g.stage`, `g.done`, `g.pets`, `g.party`, `g.inv`, `g.regions`）や生命シミュレーションの記憶・イベント台帳、および `areaHistory` / `eventHistory` は一切変更・補完捏造しない。
   - Ver.3.0.2 移行後の `missing_legacy_history` が含まれるセーブでも例外を起こさず安全に動作する。

---

## 03. 会話途中セーブ・待機キュー再評価と安全復帰（`activeSession`）

- ライブモード（`mode === 'live'`）でステップが進むたびに、`StoryEngine._syncActiveSessionToSave()` が安定した `stepId`・`stepIndex`・構造化待機キュー（`{eventId, screen, trigger, triggerPayload, isChain}`）・`castSnapshot`・現在画面 `screen` を `g.story.activeSession` に保存する。
- **開始直前の待機キュー条件再評価（Ver.3.1.1 / YTL-013）**:
  - 先行イベント完了後および `resumeSavedSession()` 復帰後の待機キュー取り出し時に、`_canStartQueuedEntry(ev, entry)` で `completed`・`requires`・現在の実画面と `allowedScreens`・旧セーブ抑止・最新状態の `conditions` を毎回再評価する。
  - 状態変化や画面遷移で無効化された任意・動的イベントは開始前に自動キャンセルし、確定済み節目イベント（`justRestoredArea` / `justClearedEnding` 等）はキュー内ペイロードを保持して取りこぼさない。
- ページ再読込・タブ復帰・セーブインポート後、`ui.mjs` の起動処理が `storyEngine.resumeSavedSession()` を呼び出す。
  - `stepId` 検索により、将来のデータ行追加があっても同じステップから安全に再開する。
  - `startIdx > 0` の場合、`0..startIdx-1` の演出指令（`bg` / `portrait` / `pet` / `prop` / `fx`）のみを副作用なしで再適用し、背景や立ち絵が欠落しない状態で復帰する。
  - イベント完了済みのセッションや不明IDのセッションが残っていた場合は自動破棄し、進行不能を完全に防ぐ。

---

## 04. 回想モード（Replay Mode）の履歴整合性と副作用ゼロ保証（Ver.3.1.1 / YTL-014）

- 研究日誌・物語回想画面（`story` 画面）から、`isStoryReplayUnlocked(g, eventId)` が真のイベントをいつでも再生できる。
- **履歴整合性（過去メンバーの保護）**:
  1. ライブ完了時に記録された `g.story.eventHistory[eventId]`・`g.story.areaHistory[areaId]`・`g.story.endingSnapshot` がある場合は、それらを最優先して再生する（後日の改名・進化・パーティ編成変更・セーブ再読込の影響を受けない）。
  2. 旧セーブ移行等で履歴スナップショットが存在しない場合は、検証可能な Ver.3.0.2 永続イベント（`region:restored` の記録済み `participants`）または共通過去表現（「仲間たち」）へフォールバックし、**現在の `g.party` から過去の同行メンバーや修復担当を再構成しない**。
- **完全副作用ゼロ保証**:
  1. `completed`・`readEvents`・`choices`・`flags`・`consumedSimEvents`・`areaHistory`・`eventHistory`・`activeSession`・`endingSnapshot` へ一切書き込まない。
  2. 回想中に別の選択肢を選んだ場合も、一時メモリ（`_tempReplayFlags` / `_tempReplayChoices`）のみに隔離し、終了時に完全破棄する。
  3. 終了時の `onPersist()` や正式ゲーム進行（`g.stage` 更新等）を一切発火させない。
  4. `tests/v3.1-story-verification.test.mjs` および `tests/v3.1.1-targeted-verification.test.mjs` において、回想前後で `JSON.stringify(g)` が**1バイトの差異もなく完全一致**することを自動検証済み。
