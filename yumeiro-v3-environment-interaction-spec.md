# ゆめいろトイラボ Ver.3.0 — 環境相互作用・移動・空間設計仕様書

## 1. 論理座標空間とHUD安全領域（`sim/simulation-config.mjs`）
星屑工房ステージは Ver.2.1 と同一の論理座標 **`960×540`（16:9）** を基準とします。背景イラスト（`art/final/scene-lab.webp`）の家具・床面および固定 HUD（上部バー・左レール・右メモカード・下部ドック）と重ならない安全な歩行可能領域を定義しています。

- **地上歩行境界 (`walkBounds`)**: `x: 162..786`, `y: 326..422`
- **飛行・浮遊ホバー境界**: `y` 上限をやや高めまで許容しつつ、HUD（`top-hud`, `right-note`）への侵入を回避
- **Y深度スケーリング (`computeDepthMetrics`)**: 画面奥 (`y ≈ 326`) から手前 (`y ≈ 422`) へ自然なサイズ変化と `z-index` 重なり順を計算

## 2. 工房環境オブジェクト（10箇所、`LAB_OBJECT_DEFS`）
背景に描かれた家具・設備の位置へ直接アラインしたアフォーダンス・オブジェクトを配置しています。

| ID | 名称 | 主なアフォーダンス / 充足欲求 | 定員 |
|---|---|---|---|
| `belljar` | 星屑ベルジャー | 主役展示・鑑賞・やすらぎ (`comfort`) | 1（主役専用） |
| `workbench` | 修復作業台 | 観察・お手伝い真似 (`explore`, `focus`) | 2 |
| `cushion` | ふわふわクッション | 昼寝・くつろぎ・寄り添い (`rest`, `comfort`) | 2 |
| `toyshelf` | アンティーク玩具棚 | おもちゃ遊び・棚の観察 (`play`, `explore`) | 2 |
| `musicbox` | 星のオルゴール | 鑑賞・歌唱共鳴・うっとり (`comfort`, `magic`) | 2 |
| `window_light` | ステンドグラス窓辺 | 日向ぼっこ・夜景鑑賞・好奇心 (`explore`, `comfort`) | 2 |
| `magic_apparatus` | 魔法調合器具 | 魔力練習・発光共鳴 (`magic`, `explore`) | 2 |
| `crystal_dish` | 星屑クリスタル皿 | きらめき遊び・香り観察 (`magic`, `play`) | 2 |
| `lantern` | 暖色アンティークランタン | 夜の安らぎ・ぬくもり (`comfort`, `rest`) | 2 |
| `titi_spot` | ティティのそば | 挨拶・甘え・見上げ (`affection`, `social`) | 2 |

## 3. 予約管理・経路探索・Steering（`sim/environment-objects.mjs`）
- **予約マネージャ (`EnvironmentObjectManager`)**:
  - `reserve(objectId, uid, simTime)`: スロット空き確認・占有登録・スロット座標返却。
  - `releaseAllFor(uid, simTime)`: 完了・割り込み・画面離脱時の確実な解放。
  - `expireStale(simTime)`: 16秒以上更新されない滞留予約を自動失効させ、デッドロックを根絶。
- **Waypoint グラフ + A* 経路探索 (`LAB_WAYPOINTS`, `findWaypointPath`)**:
  - 14ノードの連結グラフ上で最短経路を計算し、中央ベルジャーを自然に迂回しながら移動。
- **Steering Behavior (`stepSteering`)**:
  - 目標への到着減速 (`arrive`) ＋ 近隣エージェント同士の自然な距離維持 (`separation`) ＋ 歩行可能境界クランプ (`clampToWalkable`)。
- **知覚 (`updateAgentPerception`)**:
  - 300ms 周期で近隣の仲間・空き環境オブジェクト・発生中の魔法現象を検出し、AI 評価へ供給します。
