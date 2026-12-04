# ゆめいろトイラボ Ver.3.0.2 — ストーリー連携インターフェース仕様書

## 1. 目的
将来のストーリーイベント・会話分岐・サブエピソード拡張（Ver.3.x / Ver.4.0）が、シミュレーション内部状態へ直接依存・破壊することなく、「個体性格」「仲間関係」「思い出」「地域生態」「発生中の魔法現象」「永続イベント履歴・因果関係」を安全に参照できる**読み取り専用クエリ層**を提供します。

## 2. 公開API（`sim/simulation-save.mjs` → `SimulationManager.story`）
`SimulationManager` インスタンスの `.story` プロパティ経由で利用可能です。すべてのメソッドは**ディープクローン＆ディープフリーズ済みの値またはプリミティブ値**を返し、正式進行データ（`g`）およびシミュレーション内部状態（`g.sim`）を一切書き換えません。

| メソッド | 引数 | 戻り値 / 用途 |
|---|---|---|
| `hasMetCompanion(uidA, uidB)` | `number, number` | `boolean` — 2体が過去に交流したことがあるか |
| `getRelationship(uidA, uidB)` | `number, number` | `{ ...edge, label } \| null` — 仲良し度・信頼度・日本語関係ラベル（例：`大切な親友`） |
| `hasMemoryKind(petUid, kind, filter?)` | `number, string, { areaId?, otherUid?, phenomenonId? }` | `boolean` — 特定の節目記憶（`evolve`, `area_restored`, `contest_win` 等）を保持しているか |
| `getPersonalityProfile(petUid)` | `number` | `{ raw, summary: { tags, blurb } } \| null` — 8軸数値と日本語の個性タグ・紹介文 |
| `getRegionEcology(areaId)` | `number (0..5)` | `{ state, description } \| null` — 6地域の夢エネルギー・固有指標・日本語雰囲気描写 |
| `getActivePhenomena()` | なし | `Array<{ id, defId, name, scope, areaId, participants }>` — 現在発生中の魔法現象一覧 |
| `getRecentStructuredEvents(limit=20)` | `number` | `Array<SimEvent>` — `SimulationEventBus` の直近イベント履歴（チェーンID・参加者UID含む） |

---

## 3. Ver.3.0.1 拡張クエリ・不変性基盤（YTL-002 / YTL-004）
### 3.1 厳格な不変性保証（YTL-002 解消）
- `SimulationEventBus.emit()` は発行時点で `snapshotEventPayload()` + `deepFreeze()` によりライブ参照（`g.pets` 等）を完全に遮断します。
- ストーリー連携API の**全メソッド**が `deepFreeze(deepClone(...))` 済みの DTO を返却するため、外部ストーリー処理が戻り値を改変しようとしても `TypeError` で防御され、`g` / `g.sim` / 過去イベント履歴へ一切影響しません。

### 3.2 拡張クエリ API 一覧
| メソッド | 引数 | 戻り値 / 役割 |
|---|---|---|
| `getPetSnapshot(petUid)` | `number` | 正式状態（`formal`）とシミュレーション状態（`simulation`・`labStatus`含む）を分離した凍結スナップショット |
| `queryRelationships(petUid?, filter?)` | `number \| null, filter` | 指定個体または全ペアの関係一覧（`minAffinity`, `minTrust`, `minComfort`, `minSharedTrips`, `label` で絞込可） |
| `queryMemories(petUid, filter?)` | `number, filter` | `scope` (`'all'`/`'important'`/`'recent'`), `kind`, `areaId`, `otherUid`, `eventId` 等で構造化記憶を検索 |
| `queryPersistentEvents(filter?)` | `filter` | Tier 3 永続台帳（`g.sim.events.items`）および長期軽量アーカイブ（`g.sim.events.archive`）を横断検索 |
| `getRegionSnapshot(areaId)` | `number (0..5)` | 正式解放・修復状態と生態系スナップショットを分離返却。**未解放地域は `simulation.locked: true, ecology: null` でネタバレ情報をマスク** |
| `evaluateStoryCondition(spec, context?)` | `spec, { consumedEventIds }` | 合成条件（`allOf` / `anyOf` / `not`）、個体・関係・記憶・地域修復・スキル反応観察・永続イベントおよび消費済みイベント重複発火防止を評価 |

---

## 4. Ver.3.0.2 最終安定化改訂（YTL-004 / YTL-008 正式仕様）

### 4.1 永続イベントの4分類と参照整合性保証（YTL-004）
`g.sim.events` は**アクティブ台帳（`items` 上限 120件）**と**長期軽量アーカイブ（`archive` 上限 320件）**の2層構造で管理されます。

| 保存分類 (`retentionClass`) | 対象イベント | 容量整理時の扱い |
|---|---|---|
| `core_milestone` | `pet:awakened`, `pet:evolved`, `pet:fused`, `region:first_visit`, `region:restored` | 通常イベントや同重要度（`importance: 5`）イベントの大量発生でも**絶対に削除しない**。アクティブ上限超過時は同一 `eventId` のまま軽量アーカイブへ退避し永続保護 |
| `referenced` | 重要記憶・通常記憶・`causeEventId`・`relatedEventIds` から（推移的を含め）参照されているイベント | 参照元が存在する限り削除しない。アクティブ上限超過時は同一 `eventId` のまま `archive_summary` へ退避し参照整合性を維持 |
| `causal_origin` | 短期行動（`co_rest`, `inspect_object` 等）が永続創発イベントを誘発した際の起点記録（`causal:action_origin`） | アクティブ台帳 120件枠を圧迫せず軽量アーカイブへ直接格納し、子イベントの `causeEventId` から追跡可能 |
| `emergent` | 参照されていない通常の創発イベント | アクティブ台帳上限 120件超過時、重要度の低い古いものから整理（新規登録直後の自己削除を防止） |

- **レコード種別（`recordKind` / `isArchived`）**:
  - `'full'` (`isArchived: false`): アクティブ台帳の完全レコード
  - `'archive_summary'` (`isArchived: true`): 長期軽量アーカイブへ退避された要約レコード（`eventId`, `type`, `simTime`, `day`, `phase`, `areaId`, `participants`, `skills`, `causeEventId`, `causeKind`, `chainId`, `importance`, `summary` を保持）
  - `'recovered_summary'` (`isArchived: true`): 旧版 Ver.3.0.1 セーブの参照切れをセーブ内の事実（記憶等）のみから安全復元したレコード（**`simTime: null` のまま保持し、時刻を捏造しない**）
- **因果関係の扱い（`causeKind`）**:
  - `'persistent_event'`: 既存の永続イベントを原因とする
  - `'action_origin'`: 短期行動を起点とした `causal:action_origin` を原因とする
  - `'spontaneous'`: 明確な原因のない自然発生イベント（`causeEventId: null`、原因を捏造しない）
- **旧版セーブの復元不能IDの扱い**:
  - 旧版 Ver.3.0.1 で既に本体が消失し、セーブ内のどこにも事実が残っていない参照IDは捏造せず `g.sim.events.metrics.unrecoverableLegacyIds` に記録します。
  - `resolvePersistentEvent(id)` は `{ found: false, status: 'missing_legacy_history', recordKind: 'unrecoverable_legacy', event: null }` を返し、既存の記憶や正式進行は一切削除しません。

### 4.2 Ver.3.0.2 追加 API 一覧
| メソッド | 引数 | 戻り値 / 役割 |
|---|---|---|
| `getPersistentEventById(eventId)` | `string` | `PersistentEvent \| null` — アクティブ台帳およびアーカイブから ID 一致する凍結イベントを取得 |
| `resolvePersistentEvent(eventId)` | `string` | `{ found, status, recordKind, isArchived, event, causeEvent }` — 存在状態（`'active'` / `'archived'` / `'recovered_legacy'` / `'missing_legacy_history'` / `'not_found'`）と原因イベントを安全に解決 |
| `getEventCausalChain(eventId, maxDepth=6)` | `string, number?` | `Array<PersistentEvent>` — 最古の原因イベントから対象イベントまでの因果連鎖を循環安全に解決 |
| `getEventIntegrityReport()` | なし | `{ totalActive, totalArchived, totalCombined, coreMilestoneCount, brokenMemoryRefsCount, brokenCausalRefsCount, totalBrokenRefsCount, legacyUnrecoverableCount, brokenMemoryRefs, brokenCausalRefs, legacyUnrecoverableRefs, metrics }` — 参照整合性監査レポート |
| `getCurrentSimTime()` | なし | `number` — 単調増加する現在の論理シミュレーション時間（秒、`g.sim.simTime` と同期） |

### 4.3 時間条件照会（`sinceSimTime` / `untilSimTime`）正式仕様（YTL-008）
- **時間軸の定義**:
  - `simTime` は `g.sim.simTime` に保存される**単調増加の論理シミュレーション時間（秒）**です。
  - セーブ・ロード、画面遷移を跨いでも `0` に巻き戻らず継続します。
  - 正式進行の日数・時間帯（`g.day` / `g.phase`）および実世界時刻（`Date.now()`）とは完全に分離されています。
- **境界条件・検証ルール**:
  - `sinceSimTime`: **境界を含む（`ev.simTime >= sinceSimTime`）**。
  - `untilSimTime`（任意）: **境界を含む（`ev.simTime <= untilSimTime`）**。
  - 省略（`undefined` または `null`）: 時間絞り込みを行わず、全イベント（`simTime: null` の旧復元イベント含む）を対象とします。
  - 無効値（`NaN`, `Infinity`, `-Infinity`, 文字列・オブジェクト等の非数値）: 例外を投げず安全に空配列 `[]`（`evaluateStoryCondition` では `false`）を返します。
  - `simTime: null` の旧復元イベントは、時間条件（`sinceSimTime` / `untilSimTime`）が指定されたクエリでは**除外**されます（時刻捏造禁止）。
- **フィルタ適用順序**:
  - `type`, `scope`, `areaId`, `objectId`, `phenomenonId`, `initiatorUid`, `participantUid` / `petUid`, `role`, `skill`, `tag`, `causeEventId`, `chainId`, `minImportance`, `retentionClass`, `recordKind`, `includeArchived`（既定 `true`）, `sinceSimTime`, `untilSimTime`, および `evaluateStoryCondition` の `consumedEventIds` 除外を**すべて適用した後に `limit` を適用**します。

### 4.4 Ver.3.0.2 ストーリー連携実装例
```js
// 1. 基準時刻以降に発生した未消費の地域スキル反応を評価（YTL-008）
const checkpointTime = simManager.story.getCurrentSimTime();
const canFire = simManager.story.evaluateStoryCondition({
  storyEventId: 'ep_forest_resonance_01',
  allOf: [
    { areaRestored: 0 },
    { regionSkillObserved: { areaId: 0 } },
    { relationship: { uidA: petA.uid, uidB: petB.uid, minAffinity: 60 } },
    { persistentEvent: { type: 'region:skill_reaction', areaId: 0, sinceSimTime: checkpointTime, minCount: 1 } },
  ],
}, { consumedEventIds: playerStoryLog.consumed });

// 2. 重要記憶に紐づくイベントと因果連鎖の安全な解決（YTL-004）
const res = simManager.story.resolvePersistentEvent(memory.eventId);
if (res.found) {
  const chain = simManager.story.getEventCausalChain(res.event.eventId);
  // res.isArchived / res.recordKind により完全履歴・アーカイブ要約・旧復元要約を判別可能
} else if (res.status === 'missing_legacy_history') {
  // 旧版で消失した履歴として安全にフォールバック（記憶は保持）
}
```
