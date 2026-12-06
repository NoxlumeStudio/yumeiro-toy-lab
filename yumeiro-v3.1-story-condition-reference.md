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

## 02. 登録済み条件キー一覧（全42種・`KNOWN_CONDITION_KEYS` 完全一致）

### A. 正式ゲーム進行条件
| キー | 値型 | 説明 |
|---|---|---|
| `stage` | `string \| string[]` | `g.stage` 一致（`'opening'`, `'choose'`, `'tutorial'`, `'lab'`） |
| `screen` | `string \| string[]` | 現在の画面ID一致 |
| `trigger` | `string \| string[]` | 発火トリガー名一致 |
| `starterIs` | `string \| string[]` | `g.starter` 一致（`'por'`, `'pap'`, `'mel'`） |
| `rankMin` | `number` | `game.rank(g) >= v` |
| `petCountMin` | `number` | `g.pets.length >= v` |
| `doneCountMin` | `number` | `g.done.length >= v` |
| `areaOpen` | `number (0..5)` | `game.openArea(g, v)` が真 |
| `areaDone` | `number (0..5)` | `g.done.includes(v)` が真 |
| `areaNotDone` | `number (0..5)` | `!g.done.includes(v)` が真 |
| `visitedArea` | `number (0..5)` | `done`/`trip`/`visits`/`regions[].records|toys|materials|wild` いずれかが記録済み（未知 `areaId` は `false`） |
| `phaseIs` | `number \| number[]` | 現在時間帯（0:昼, 1:夕, 2:夜。探索中は `g.trip.phase`） |
| `inTrip` | `boolean` | 探索中かどうか |
| `tripArea` | `number (0..5)` | `g.trip?.index === v` |
| `tripAt` | `string \| string[]` | `g.trip?.at` 一致 |
| `tripCleared` | `string` | `g.trip?.cleared?.includes(v)` |
| `tripGoalReserved` | `boolean` | `Boolean(g.trip?.goal) === v` |
| `tripStageDone` | `string` | `g.trip?.cleared` または `g.trip?.stageDone` に含まれる |
| `researchHas` | `{areaId, id, includePending?}` | **既定は正式研究のみ（`g.regions[areaId].records`）**。`includePending: true` 明示時のみ探索中暫定研究（`g.trip.research`）も含む。未知 `areaId`/`id` は常に `false` |
| `researchAllDone` | `number \| {areaId, includePending?}` | 対象地域の必須研究をすべて達成済みか。**既定は正式研究のみ（`regions[].records`）**。`includePending: true` 明示時のみ暫定研究も含む（`areaId: 0` 含む全地域対応・未知IDは `false`） |
| `hasSpecies` | `string` | `g.pets`（進化履歴 `history` 含む）に指定種族を所持 |
| `hasSkill` | `string` | 所持トイメルに指定能力持ちがいる |
| `partyHasSkill` | `string` | 同行パーティ（`g.party`）に指定能力持ちがいる |

### B. トリガーペイロード条件
| キー | 値型 | 説明 |
|---|---|---|
| `justAwakenedStarter` | `boolean` | 最初のトイメル覚醒トリガー（`trigger === 'awaken' && triggerPayload.isStarter`） |
| `justRepairedProvisional` | `boolean` | 探索アクションが仮修復（`trigger === 'explore' && result.goal === true`） |
| `justObservedWild` | `boolean` | 探索アクションで野生観察が成立（`trigger === 'explore' && Boolean(result.observed)`） |
| `justLearnedResearch` | `boolean \| {areaId?, id?}` | 探索アクションで新規地域研究記録を取得（`result.records`） |
| `justReturnedArea` | `number (0..5)` | `returnLab` 直後の対象地域ID |
| `justRestoredArea` | `number (0..5)` | **通常帰還により当該地域の正式修復が確定**（`!forced && newGoal && result.a.id === v`） |
| `justClearedEnding` | `boolean` | 遊園地修復確定でエンディング到達（`!forced && result.ending === true`） |

### C. ストーリー状態条件
| キー | 値型 | 説明 |
|---|---|---|
| `storyCompleted` | `string` | 指定 `eventId` が既読完了済み |
| `storyNotCompleted` | `string` | 指定 `eventId` が未完了 |
| `flagEq` | `{key, value}` | `g.story.flags[key] === value` |
| `flagSet` | `string` | `Boolean(g.story.flags[v])` |
| `flagNotSet` | `string` | `!g.story.flags[v]` |
| `choiceEq` | `{key, value}` | `g.story.choices[key] === value` |

### D. Ver.3.0.2 生命シミュレーション連携条件（読み取り専用）
> `simEnabled === false` または `simStory == null` の場合、下記の sim 条件は例外なく安全に `false` を返す。メインストーリー必須進行条件にはこれらを使用しない。正式親密度（`pet.bond`）と個体間友情（`edge.affinity`）は混同しない。

| キー | 値型 | 説明 |
|---|---|---|
| `simEnabled` | `boolean` | 生命シミュレーション ON/OFF |
| `simRelationship` | `{petUid?, minAffinity?, minCount?}` | `simStory.queryRelationships` の実DTO（`aUid`/`bUid`/`edge.affinity`）を検証し、実在2個体間の友情成立を判定 |
| `simMemory` | `{petUid?, kind?, areaId?, minImportance?, minCount?}` | `simStory.queryMemories` による実記憶存在判定 |
| `simPersistentEvent` | `{type?, areaId?, sinceSimTime?, minCount?, includeArchived?, unconsumedFor?}` | Ver.3.0.2 `queryPersistentEvents` 参照（アクティブ台帳＋軽量アーカイブ対応、`unconsumedFor` 指定時は消費済みIDを除外） |
| `simRegionEcology` | `{areaId, minDreamEnergy?, minMagicActivity?, activePhenomenon?}` | `simStory.getRegionSnapshot` / `getActivePhenomena` 参照 |
| `simPersonality` | `{petUid?, trait, minValue?}` | `simStory.getPersonalityProfile` による個体性格特性判定 |
| `simCondition` | `object` | Ver.3.0.2 `simStory.evaluateStoryCondition` への直接委譲 |

---

## 03. テンプレート補間変数と配役トークン（`story/story-cast.mjs`）

### テキストテンプレート変数（`{{...}}`）
- `{{starter.name}}` / `{{starter.speciesName}}` / `{{starter.originalSpeciesName}}` / `{{starter.skill}}`（進化後も元UID・`history[0]` で追跡）
- `{{starterToy.name}}`（最初に選んだ原型玩具名）
- `{{leader.name}}` / `{{leader.speciesName}}` / `{{leader.skill}}`（ライブ時は同行パーティ先頭個体、回想時は履歴または共通表現）
- `{{helper.name}}` / `{{helper.skill}}`（**Ver.3.1.1 / YTL-010**: 修復・研究イベントでは `triggerPayload.repairUserUid` / `choice.pet`（Petオブジェクト・UID両対応）/ `choice.pets[0]` / `g.trip.repairUser` / `g.story.areaHistory[areaId].repairUser` の実担当個体を最優先し、特定不能時はスターター／リーダーで代替せず共通表現「仲間たち」へフォールバック）
- `{{companion.name}}`（リーダー/ヘルパーと重複しない2体目の同行個体）
- `{{partyNames}}`（ライブ時は同行メンバー連結名、履歴なし回想時は「仲間たち」）
- `{{friendPair.petA.name}}` / `{{friendPair.petB.name}}` / `{{friendPair.label}}`（Ver.3.0.2実関係DTOの `aUid`/`bUid`/`edge.affinity`/`label` 存在時のみ）
- `{{wild.name}}`（観察・当該地域の野生トイメル名）
- `{{activePhenomenon.name}}`（発生中の地域魔法現象名）
- `{{area.name}}` / `{{day}}` / `{{phaseName}}` / `{{petCount}}` / `{{doneCount}}`

### アクター／ペット画像参照トークン（`$...`）
- `$starter` / `$starterToy` / `$leader` / `$helper` / `$companion` / `$wild` / `$friendA` / `$friendB`
- `$helper`・`$leader` が共通フォールバック（`isCommonFallback: true`）の場合は `null` を返し、無関係なスターター立ち絵を誤表示しない。テキスト補間も `undefined`/`null` 文字列を一切出力しない。
