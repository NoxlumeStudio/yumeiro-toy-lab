# ゆめいろトイラボ Ver.3.1 ストーリー条件式・テンプレート変数リファレンス

## 01. 条件評価器（`story/story-conditions.mjs`）仕様

- **副作用ゼロ**: すべての条件評価は純粋読み取り専用であり、`g` / `g.sim` / `g.story` を変更しない。
- **安全性**: 未登録キーは例外を投げず安全に `false` を返す。`story/story-validator.mjs` の静的検証により、タイポや未知キーはテスト段階で即時検出される。
- **論理合成**:
  - `allOf: [...]`（AND）
  - `anyOf: [...]`（OR）
  - `not: {...}`（NOT）
  - 単一オブジェクト内に複数キーを並記した場合はすべて AND 評価。

---

## 02. 登録済み条件キー一覧（全37種）

### A. 正式ゲーム進行条件
| キー | 値型 | 説明 |
|---|---|---|
| `stage` | `string \| string[]` | `g.stage` 一致（`'opening'`, `'choose'`, `'tutorial'`, `'lab'`） |
| `starterIs` | `string \| string[]` | `g.starter` 一致（`'por'`, `'pap'`, `'mel'`） |
| `rankMin` | `number` | `game.rank(g) >= v` |
| `petCountMin` | `number` | `g.pets.length >= v` |
| `doneCountMin` | `number` | `g.done.length >= v` |
| `areaOpen` | `number (0..5)` | `game.openArea(g, v)` が真 |
| `areaDone` | `number (0..5)` | `g.done.includes(v)` が真 |
| `areaNotDone` | `number (0..5)` | `!g.done.includes(v)` が真 |
| `visitedArea` | `number (0..5)` | `(g.visits[v] ?? 0) > 0` |
| `phase` | `number (0\|1\|2)` | 現在時間帯（0:昼, 1:夕, 2:夜。探索中は `g.trip.phase`） |
| `inTrip` | `boolean` | 探索中かどうか |
| `tripArea` | `number (0..5)` | `g.trip?.index === v` |
| `tripNode` | `string \| string[]` | `g.trip?.at` 一致 |
| `tripGoalReserved` | `boolean` | `Boolean(g.trip?.goal) === v` |
| `researchHas` | `{areaId, id}` | 確定済みまたは探索中取得済みの地域研究記録を所持 |
| `researchCountMin` | `{areaId, min}` | 当該地域の取得済み研究記録数が `min` 以上 |
| `hasSpecies` | `string` | `g.pets` または `g.catalog.species` に指定種族を所持 |
| `hasSkill` | `string` | 手持ちまたは所持トイメルに指定能力持ちがいる |
| `partyHasSkill` | `string` | 同行パーティ（`g.party`）に指定能力持ちがいる |

### B. トリガーペイロード条件
| キー | 値型 | 説明 |
|---|---|---|
| `triggerIsStarter` | `boolean` | 最初のトイメル覚醒トリガー（`triggerPayload.isStarter`） |
| `triggerIsGoalRepair` | `boolean` | 探索アクションが仮修復（`result.goal === true`） |
| `triggerHasObserved` | `boolean` | 探索アクションで野生観察が成立（`Boolean(result.observed)`） |
| `triggerHasResearch` | `boolean` | 探索アクションで地域研究記録を取得（`result.records.length > 0`） |
| `justReturnedArea` | `number (0..5)` | `returnLab` 直後の対象地域ID |
| `justRestoredArea` | `number (0..5)` | **通常帰還により当該地域の正式修復が確定**（`!forced && newGoal && index === v`） |
| `justTriggeredEnding` | `boolean` | 遊園地修復確定でエンディング到達（`!forced && ending === true`） |

### C. ストーリー状態条件
| キー | 値型 | 説明 |
|---|---|---|
| `storyCompleted` | `string` | 指定 `eventId` が既読完了済み |
| `storyNotCompleted` | `string` | 指定 `eventId` が未完了 |
| `flagEquals` | `{key, value}` | `g.story.flags[key] === value` |
| `flagTruthy` | `string` | `Boolean(g.story.flags[v])` |
| `choiceEquals` | `{key, value}` | `g.story.choices[key] === value` |

### D. Ver.3.0.2 生命シミュレーション連携条件（読み取り専用）
> `simEnabled === false` または `simStory == null` の場合、下記の sim 条件は例外なく安全に `false` を返す。メインストーリー必須進行条件にはこれらを使用しない。

| キー | 値型 | 説明 |
|---|---|---|
| `simEnabled` | `boolean` | 生命シミュレーション ON/OFF |
| `simRelationship` | `{minAffinity, label?}` | `simStory.queryRelationships` による友情ペア存在判定 |
| `simMemory` | `{kind, areaId?, minImportance?}` | `simStory.getPetMemories` による実記憶存在判定 |
| `simPersistentEvent` | `{type?, areaId?, sinceSimTime?, minCount?, includeArchived?, unconsumedFor?}` | Ver.3.0.2 `queryPersistentEvents` 参照（`unconsumedFor` 指定時は消費済みIDを除外） |
| `simRegionEcology` | `{areaId, minDreamEnergy?, hasPhenomenon?}` | `simStory.getRegionEcology` / `getActivePhenomena` 参照 |
| `simPersonality` | `{trait, minValue?, maxValue?}` | `simStory.getPetProfile` による個体性格特性判定 |
| `simCondition` | `object` | Ver.3.0.2 `simStory.evaluateStoryCondition` への直接委譲 |

---

## 03. テンプレート補間変数と配役トークン（`story/story-cast.mjs`）

### テキストテンプレート変数（`{{...}}`）
- `{{starter.name}}` / `{{starter.speciesName}}` / `{{starter.originalSpeciesName}}` / `{{starter.skill}}`（進化後も元UID・`history[0]` で追跡）
- `{{starterToy.name}}`（最初に選んだ原型玩具名）
- `{{leader.name}}` / `{{leader.speciesName}}` / `{{leader.skill}}`（同行パーティ先頭個体）
- `{{helper.name}}` / `{{helper.skill}}`（実際の探索行動担当個体 → 必要能力所持の非リーダーパーティメンバー → リーダーの優先順で解決）
- `{{companion.name}}`（リーダー/ヘルパーと重複しない2体目の同行個体）
- `{{partyNames}}`（同行メンバー連結名）
- `{{friendPair.petA.name}}` / `{{friendPair.petB.name}}` / `{{friendPair.label}}`（Ver.3.0.2実データ存在時のみ）
- `{{wild.name}}`（観察・当該地域の野生トイメル名）
- `{{activePhenomenon.name}}`（発生中の地域魔法現象名）
- `{{area.name}}` / `{{day}}` / `{{phaseName}}` / `{{petCount}}` / `{{doneCount}}`

### アクター／ペット画像参照トークン（`$...`）
- `$starter` / `$starterToy` / `$leader` / `$helper` / `$companion` / `$wild` / `$friendA` / `$friendB`
- 万一未解決の場合も `undefined`/`null` 文字列を一切出力せず、安全な日本語フォールバックと既存公式アイコンで描画する。
