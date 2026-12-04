# ゆめいろトイラボ Ver.3.2〜3.3 ストーリー拡張開発ハンドオフガイド

## 01. 本ガイドの目的

Ver.3.1 で構築した汎用シナリオエンジン（Stage 20）とメインストーリー全8章（Stage 21）を土台として、**Ver.3.2（Stages 22〜28：種族別・個体別・友情・日常・生態系・創発的ストーリー）**および**Ver.3.3（クリア後ストーリー）**を、エンジンコアを壊さずに安全かつ高速に追加開発するための手順をまとめる。

---

## 02. 開発者サンプル（`story/samples/v3.2-extensibility-samples.mjs`）

`story/samples/v3.2-extensibility-samples.mjs` には、Ver.3.2 で想定される6系統すべてのシナリオ形式を網羅した実装例を収録している（**`developerSampleOnly: true` により本番ゲームには未登録**）：

1. **種族別物語**（`dev_sample_species_por`）：`hasSpecies` 条件
2. **個体性格イベント**（`dev_sample_personality_curious`）：`simEnabled: true` + `simPersonality` 条件
3. **友情イベント**（`dev_sample_friendship_pair`）：`simRelationship` + `{{friendPair.*}}` + `$friendA`
4. **共有重要記憶イベント**（`dev_sample_shared_memory`）：`simMemory` 条件
5. **地域生態系・魔法現象イベント**（`dev_sample_ecology_phenomenon`）：`simRegionEcology` 条件
6. **創発的ストーリー**（`dev_sample_emergent_persistent`）：`simPersistentEvent`（`unconsumedFor` 付き）+ `consumeSimEventFilter` による重複発火防止

---

## 03. Ver.3.2 新規ストーリー追加の標準手順

1. **データファイル追加**: `story/data/` 配下にカテゴリ別モジュール（例：`species-stories.mjs`, `friendship-stories.mjs`, `emergent-stories.mjs`）を作成する。
2. **イベント定義ルール**:
   - `id` は接頭辞で衝突回避する（例：`sp_por_01`, `fr_pair_01`, `em_forest_01`, `pg_01`）。
   - `category` に `'species'` / `'individual'` / `'friendship'` / `'daily'` / `'ecology'` / `'emergent'` / `'postgame'` を明示する。
   - **優先度設計**: メインストーリー（`priority: 70〜100`）より低い値（`priority: 20〜45`）を設定し、メイン進行を絶対に阻害しないこと。
   - **生命シミュレーション依存の隔離**: `sim*` 条件を使うイベントは必ず `simEnabled: true` を併記し、OFF時は安全にスキップされるようにする。
   - **重複消費制御**: 創発イベントは `simPersistentEvent.unconsumedFor` とイベント直下の `consumeSimEventFilter` を対で指定する（`g.story.consumedSimEvents` に自動記録される）。
3. **登録**: `story/story-registry.mjs` の `createMainStoryEngine()` にて、追加イベント配列を `engine.registerEvents(...)` で登録する（開発サンプルは絶対に含めない）。
4. **静的検証の実行**:
   ```bash
   node tests/v3.1-story-verification.test.mjs
   ```
   `validateStoryEvents()` が全ID・条件キー・素材ID・マスター参照・ジャンプ先・仮テキスト禁止パターンを自動検査する。

---

## 04. 厳守すべきアーキテクチャ制約（壊してはいけない境界）

1. **`game.mjs` / `data.mjs` / `formal-data.mjs` / `research.mjs` への無断変更禁止**: ストーリー側から所持品・経験値・地域修復・進化・夢融合を直接書き換えないこと。
2. **`g.sim` への書き込み禁止**: ストーリーシステムは Ver.3.0.2 の `sim.story` 凍結DTO API のみを読むこと。記憶や永続イベントをストーリー側から捏造しないこと。
3. **回想モード副作用ゼロの維持**: 新ステップ種別を追加する場合は、必ず `this.mode === 'replay'` 分岐でセーブ状態への書き込みを遮断し、Test 07 のバイト一致テストを通過させること。
4. **132公式アセット保護**: 既存 `art/final/*.webp` は上書きせず、新規素材は新しいアセットIDで `story/story-assets.mjs` へ追加登録すること。
