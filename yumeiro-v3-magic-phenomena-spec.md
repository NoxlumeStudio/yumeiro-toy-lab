# ゆめいろトイラボ Ver.3.0 — 魔法現象・創発連鎖仕様書

## 1. 魔法現象マネージャ（`sim/magic-phenomena.mjs`）
工房と夢世界6地域に、合計**12種の魔法現象**（工房4種・地域8種）を実装しています。既存の公式エフェクト素材（`art/final/ui-fx-sparkle.webp`, `art/final/ui-fx-burst.webp`）と 960×540 Canvas 動的ライティングを組み合わせて美しく描画されます。

### 1.1 工房の創発魔法現象（4種、`scope: 'lab'`）
| ID | 名称 | 主な発火契機 | 視覚・音響効果 |
|---|---|---|---|
| `lab_starlight` | 星屑の光輪 | 発光スキル・魔法練習・星系交流 | 金色の星粒が輪を描いて上昇 |
| `lab_melody` | オルゴールの共鳴音 | オルゴール鑑賞・歌唱スキル・仲間遊び | 音符パーティクルと暖かな和音光 |
| `lab_prism` | ステンドグラスの虹光 | 窓辺観察・クリスタル皿・昼/夕の交流 | 柔らかなプリズム光柱と虹色きらめき |
| `lab_dream_mist` | ゆめいろのまどろみ霧 | 寄り添い休息・夜の魔法操作・夢占い | 淡いラベンダーの星霧が工房を包む |

### 1.2 地域の魔法現象（8種、`scope: 'region'`）
- 地域固有6種: `pollen_glimmer`（こんぺいとうの花粉光）、`cloud_rainbow`（雲海の虹アーチ）、`crystal_resonance`（結晶の共鳴波）、`singing_bubbles`（歌うソーダ泡）、`moonlight_bloom`（月光花の光吹雪）、`dream_carousel`（夢のメリーゴーランド灯）
- 共通夢現象2種: `starfall`（小さな流れ星）、`dream_aurora`（ゆめいろオーロラ）

## 2. 創発チェーンと無限連鎖防止ガード
- **創発連鎖**: 工房でエージェントが共鳴行動（`skill_sing`, `skill_glow`, `skill_magic`, `social_play` 等）を行うと、`SimulationEventBus` 経由で `maybeTriggerFromLabEvent` が周囲の仲間人数・スキル相乗効果を判定し、確率的に工房魔法現象を発生させます。
- **共有記憶と絆の深化**: 現象発生時、近傍参加者（最大 `maxGroupSize`）へ「 excited（わくわく）」感情、`phenomenon` 記憶、およびペア間の穏やかな `affinity`/`trust` 加算を1回だけ適用します。
- **暴走防止制約**:
  - 同時発生上限: `SIM_LIMITS.maxActivePhenomena = 2`（スコープ別）
  - 同一現象クールダウン: 各現象 `cooldownSec` で再発間隔を制限
  - 連鎖深度上限: `SIM_LIMITS.maxChainDepth = 3`（`SimulationEventBus` および `MagicPhenomenonManager` の双方で検証し、イベント無限再帰を確実に遮断）

---

## 3. Ver.3.0.1 改訂履歴（2026-12-04）— YTL-003 / YTL-004 / YTL-006 / 現象飽和是正
- **役割ベース帰属と配列順バイアス完全撤廃（YTL-003）**:
  - `maybeTriggerFromLabEvent` における参加者の役割（`initiator` / `partner` / `co_participant` / `observer`）を発火元イベントの `uid`/`partnerUid`/`uidA`/`uidB` から厳密に決定し、近傍エージェントは距離と UID で決定論的にソートする設計へ刷新。`agents` 配列の並び順に依存するバイアスを排除しました。
  - 社会エッジ更新は役割重み付け（`SOCIAL_CONFIG.phenomenonRoleWeights`）かつ `chainId` 重複加算防止（`hasCreditedChain`）付きで適用されます。
- **現象飽和の是正（`PHENOMENON_CONFIG`）**:
  - 工房全体のグローバルクールダウン（`globalLabCooldownSec = 130s`）、記念現象クールダウン（`memorableEventCooldownSec = 260s`）、および基礎確率引き下げ（`labBaseProbGroup = 0.12`, `labBaseProbSolo = 0.05`, `labSynergyBonus = 0.07`）を `sim/simulation-config.mjs` に一元化。100時間実測で工房現象発生数を Ver.3.0 の 22,342回 → 2,504回（約88.8%削減）へ適正化しました。
- **永続重要イベント台帳への記録（YTL-004）**:
  - 記念性の高い工房現象（`phenomenon:lab`）を `g.sim.events` へ安定 `eventId`・参加者役割・`causeEventId`・`chainId` 付きで記録し、参加個体の記憶へ `eventId` を相互リンクします。
- **探索パーティ全員スキル連動（YTL-006）**:
  - `maybeTriggerForRegion` が同行パーティ全員のスキルと地域反応（`reaction.phenomenonId`）を評価し、対応する地域魔法現象を自然に誘発するよう拡張しました。

