# ゆめいろトイラボ Ver.3.0 — エージェントAI仕様書（Utility AI & FSM）

## 1. 意思決定パイプライン（`sim/agent-ai.mjs`）
各工房エージェントは **12要素 Utility AI** により候補行動をスコアリングし、選択された行動を **10状態 FSM（有限状態機械）** で安全に実行・中断・解放します。

### 1.1 Utility スコアリング 12要素（`evaluateCandidates`）
1. **欲求緊急度 (`needWeight: 0.34`)**: 対象行動が満たす欲求（`rest`, `play`, `social`, `affection`, `explore`, `magic`, `comfort`）の低下度合いに比例。
2. **個体性格適合 (`personalityWeight: 0.24`)**: 8軸性格パラメータとの適合度。
3. **種族スキル適合 (`skillWeight: 0.14`)**: `発光`/`飛行`/`水泳`/`嗅覚`/`魔法操作`/`歌唱`/`怪力`/`夢占い` 固有行動への親和性。
4. **距離コスト (`distanceWeight: 0.10`)**: 目標環境オブジェクト・仲間までの移動距離ペナルティ。
5. **時間帯フェーズ適合 (`phaseWeight: 0.08`)**: 昼・夕方・夜（`g.tick % 3`）による活動・休息傾向。
6. **経験バイアス (`experienceWeight: 0.14` 上限)**: 過去の行動・お気に入りオブジェクト経験に基づく学習的選好（`experienceBias`、`<= 0.14` 厳格上限で単調化を防止）。
7. **現在感情補正 (`emotionWeight: 0.08`)**: 眠い時は休息、わくわく時は遊び/スキル行動を後押し。
8. **環境・現象誘引 (`phenomenonWeight: 0.12`)**: 発生中の工房魔法現象への観察誘引。
9. **社会性・相性ボーナス (`socialWeight: 0.16`)**: 近傍の仲間との親密度・相性に基づく共同行動加点。
10. **継続ヒステリシス (`continuityBonus: 0.09`)**: 直前行動の自然な継続性を保ちつつチャタリングを防止。
11. **反復抑止ペナルティ (`repetitionPenalty: -0.22`)**: 同じ行動の連続選択を段階的に減点し生活の多様性を維持。
12. **微小確率揺らぎ（Top-K Softmax）**: 上位候補から `SeededRandom` を用いた温度付き確率選択を行い、固定シード下では100%決定論的、シード変更時は自然な個性差を生み出します。

## 2. 10状態 FSM（`FSM`）
| 状態 | 役割 |
|---|---|
| `IDLE` | 待機中。AI周期到達で次の行動候補を評価 |
| `PREPARE_MOVE` | 目標予約・A* Waypoint 経路生成 |
| `MOVING` | 経路追従 + Steering（到着減速 + 近傍分離 + 歩行境界クランプ） |
| `INSPECT_TARGET` | 目標前での短い確認モーション |
| `INTERACT_START` | 行動開始イベント発火・必要ならマルチエージェントセッション開始 |
| `INTERACTING` | 行動実行中（環境オブジェクト利用・種族スキル演出・仲間との交流） |
| `FINISH` | 欲求充足・経験加算・記憶記録・社会エッジ更新・予約解放 |
| `RESTING` | クッション等でのくつろぎ休息状態 |
| `SLEEPING` | 居眠り状態（呼吸スロー化・低光彩） |
| `INTERRUPTED` | プレイヤー挨拶や画面遷移・セッション離脱時の安全割り込み状態 |

## 3. 中断とリソース解放の安全性
- `releaseAgentBindings(agent, envManager, socialGraph, simTime)` を `FINISH`・`INTERRUPTED`・画面切替時・再同期時のすべてで必ず呼び出します。
- 環境オブジェクト予約（`envManager.releaseAllFor`）と社会セッション（`socialGraph.leaveSession`）を確実に解除するため、オブジェクトの永久占有や相手不在の会話固着（オーファン状態）が発生しません。
- ベルジャー主役（パーティ先頭個体）はベルジャー定位置を維持しつつ、種族固有行動・挨拶・感情・現象への呼応に参加します。

---

## 4. Ver.3.0.1 改訂履歴（2026-12-04）— YTL-005 / 行動多様性 / YTL-007 対応
- **13要素目：個別エピソード記憶想起項 `mem`（YTL-005）**:
  - 従来の集計経験バイアス（`breakdown.exp`, 上限 `0.12`）とは完全に分離された形で、`recallContextualMemory` による個別エピソード記憶想起項（`breakdown.mem`, 上限 `UTILITY_WEIGHTS.memoryRecallCap = 0.12`）を Utility スコアへ統合。
  - 想起された記憶は `agent.lastRecalledMemory` に記録され、同一記憶には `memoryRecallCooldownSec = 55` 秒のクールダウンを適用して強迫的ループを防止。ティティ（プレイヤー）からの呼びかけ時にも想起ヒント（`recallCue`）が自然に反映されます。
- **`social_play` 偏重・単調化および `workbench` 極低利用の是正**:
  - `social_play` の欲求重み・発生条件・ペア別クールダウン（`play: 34s`, `greet: 22s`, `co_rest: 24s`, `obs: 20s`）を再調整し、昼間の `co_rest` も穏やかに許可。
  - 直近6行動履歴に基づく多様性ペナルティ（`recentActionWindow = 6`, `recentActionDecay = 0.075`）を導入し、特定行動の占有を抑制（100h実測で `social_play` 比率を Ver.3.0 の 40.4% → 約17.7% へ改善）。
  - `workbench`（研究机）および `lantern` の欲求充足値・スキル親和性・立ち位置座標を再調整（100h実測で `workbench` 利用回数が Ver.3.0 の 1回 → 5,986回へ改善）。
- **控えトイメル交代時の安全解放（YTL-007）**:
  - 工房交代（手動ボタン・観察枠固定・自動アイドル境界ローテーション）時は、`FSM.IDLE` / `FSM.FINISH` かつ社会セッション非参加・挨拶リアクション中でない個体のみを対象とし、`releaseAgentBindings` で環境オブジェクト予約と社会セッションを確実に解放します。

