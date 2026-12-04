# ゆめいろトイラボ Ver.3.0 — ストーリー連携インターフェース仕様書

## 1. 目的
将来のストーリーイベント・会話分岐・サブエピソード拡張（Ver.3.x / Ver.4.0）が、シミュレーション内部状態へ直接依存・破壊することなく、「個体性格」「仲間関係」「思い出」「地域生態」「発生中の魔法現象」「直近の構造化イベント」を安全に参照できる**読み取り専用クエリ層**を提供します。

## 2. 公開API（`sim/simulation-save.mjs` → `SimulationManager.story`）
`SimulationManager` インスタンスの `.story` プロパティ経由で利用可能です。すべてのメソッドは**コピーまたはプリミティブ値**を返し、シミュレーション状態を書き換えません。

| メソッド | 引数 | 戻り値 / 用途 |
|---|---|---|
| `hasMetCompanion(uidA, uidB)` | `number, number` | `boolean` — 2体が過去に交流したことがあるか |
| `getRelationship(uidA, uidB)` | `number, number` | `{ ...edge, label } \| null` — 仲良し度・信頼度・日本語関係ラベル（例：`大切な親友`） |
| `hasMemoryKind(petUid, kind, filter?)` | `number, string, { areaId?, otherUid?, phenomenonId? }` | `boolean` — 特定の節目記憶（`evolve`, `area_restored`, `contest_win` 等）を保持しているか |
| `getPersonalityProfile(petUid)` | `number` | `{ raw, summary: { tags, blurb } } \| null` — 8軸数値と日本語の個性タグ・紹介文 |
| `getRegionEcology(areaId)` | `number (0..5)` | `{ state, description } \| null` — 6地域の夢エネルギー・固有指標・日本語雰囲気描写 |
| `getActivePhenomena()` | なし | `Array<{ id, defId, name, scope, areaId, participants }>` — 現在発生中の魔法現象一覧 |
| `getRecentStructuredEvents(limit=20)` | `number` | `Array<SimEvent>` — `SimulationEventBus` の直近イベント履歴（チェーンID・参加者UID含む） |

## 3. 将来の会話・イベント実装例
```js
// 例: 親友になった2体がいる場合にティティの特別な掛け合いを解放
const rel = simManager.story.getRelationship(petA.uid, petB.uid);
if (rel && rel.label === '大切な親友') {
  // 特別イベントのトリガー条件成立
}

// 例: こんぺいとうの森が修復開花し、かつ星屑の光輪が発生中か確認
const eco = simManager.story.getRegionEcology(0);
const active = simManager.story.getActivePhenomena();
```

---

## 4. Ver.3.0.1 改訂履歴（2026-12-04）— 読み取り専用イミュータブル基盤完成（YTL-002 / YTL-004）
### 4.1 厳格な不変性保証（YTL-002 解消）
- `SimulationEventBus.emit()` は発行時点で `snapshotEventPayload()` + `deepFreeze()` によりライブ参照（`g.pets` 等）を完全に遮断します。
- ストーリー連携API の**全メソッド**が `deepFreeze(deepClone(...))` 済みの DTO を返却するため、外部ストーリー処理が戻り値を改変しようとしても `TypeError` で防御され、`g` / `g.sim` / 過去イベント履歴へ一切影響しません。

### 4.2 Ver.3.0.1 拡張クエリ API 一覧
| メソッド | 引数 | 戻り値 / 役割 |
|---|---|---|
| `getPetSnapshot(petUid)` | `number` | 正式状態（`formal`）とシミュレーション状態（`simulation`・`labStatus`含む）を分離した凍結スナップショット |
| `queryRelationships(petUid?, filter?)` | `number \| null, filter` | 指定個体または全ペアの関係一覧（`minAffinity`, `minTrust`, `minComfort`, `minSharedTrips`, `label` で絞込可） |
| `queryMemories(petUid, filter?)` | `number, filter` | `scope` (`'all'`/`'important'`/`'recent'`), `kind`, `areaId`, `otherUid`, `eventId` 等で構造化記憶を検索 |
| `queryPersistentEvents(filter?)` | `filter` | Tier 3 永続重要イベント台帳（`g.sim.events`）を検索（`type`, `participantUid`, `areaId`, `scope`, `chainId`, `sinceSimTime`, `limit`） |
| `getRegionSnapshot(areaId)` | `number (0..5)` | 正式解放・修復状態と生態系スナップショットを分離返却。**未解放地域は `simulation.locked: true, ecology: null` でネタバレ情報をマスク** |
| `evaluateStoryCondition(spec, context?)` | `spec, { consumedEventIds }` | 合成条件（`allOf` / `anyOf` / `not`）、個体・関係・記憶・地域修復・スキル反応観察・永続イベントおよび消費済みイベント重複発火防止（`storyEventId` / `requireUnconsumedEvent`）を評価 |

### 4.3 永続イベント・条件評価の使用例
```js
const canFire = simManager.story.evaluateStoryCondition({
  storyEventId: 'ep_forest_resonance_01',
  allOf: [
    { areaRestored: 0 },
    { regionSkillObserved: { areaId: 0 } },
    { relationship: { uidA: petA.uid, uidB: petB.uid, minAffinity: 60 } },
    { persistentEvent: { type: 'region:skill_reaction', areaId: 0 } },
  ],
}, { consumedEventIds: playerStoryLog.consumed });
```

