# ゆめいろトイラボ Ver.3.0 — 夢世界生命シミュレーション 全体アーキテクチャ設計書

## 1. 目的と設計原則
Ver.3.0「夢世界生命シミュレーション」は、Ver.2.1 の育成・研究・探索・図鑑・進化・夢融合・コンテスト・セーブ互換・132点の公式素材を**一切破壊せず**、トイメルたちが工房と夢世界で自律的に生きる「夢世界の生態系・生活シミュレーション層」を追加する拡張モジュール群です。

- **非破壊レイヤー分離**: 正式なゲーム進行・経済・マスターデータ（`game.mjs`, `data.mjs`, `formal-data.mjs`, `research.mjs`, `assets.mjs`, `asset-files.mjs`）は無改変。シミュレーション全機能を `/sim/` 配下の14モジュールへ分離。
- **二系統の時間分離**:
  - Ver.2.1 正式進行時計: `g.tick`（昼・夕方・夜フェーズ、探索・休むで進行）
  - Ver.3.0 連続生命時計: `SimulationClock`（`requestAnimationFrame` + 固定ステップ手動更新対応、タブ非表示時自動停止、オフライン放置加算なし）
- **完全非戦闘・無害設計**: 戦闘・捕食・病気・死亡・放置ペナルティ・無限放置稼ぎを排除。放置しても正式ステータス（`xp`, `bond`, `fatigue`, `bonus`, `rp`, `inv`）は一切変動しません。
- **完全オフライン / 静的配信**: 外部AI/LLM API・外部DB不要。GitHub Pages 相対パスおよびローカル Express（Port 3000）で完結。

## 2. モジュール構成（`/sim/` 配下14ファイル）
| ファイル | 責務 |
|---|---|
| `sim/simulation-config.mjs` | バージョン定数 (`SIM_VERSION=1`)、上限値 (`SIM_LIMITS`)、更新周期 (`SIM_CADENCE`)、Utility 重み、論理座標境界 (`960×540`) |
| `sim/simulation-clock.mjs` | 分離型擬似乱数 (`SeededRandom` / Mulberry32)、ハッシュ関数、`SimulationClock`（rAF + 手動決定論ステップ + 可視性一時停止） |
| `sim/simulation-events.mjs` | イベントバス (`SimulationEventBus`)、連鎖深度上限 (`maxChainDepth=3`)、短時間重複抑止、履歴リングバッファ |
| `sim/agent-personality.mjs` | 全32正式種の種族基準性格、8軸個体性格生成、種族別移動様式 (`walk`/`hop`/`float`/`fly`/`swim_edge`)、日本語要約 |
| `sim/agent-needs.mjs` | 7種の穏やかな欲求 (`rest`/`play`/`social`/`affection`/`explore`/`magic`/`comfort`, 0–100) と9種の一時感情 |
| `sim/agent-social.mjs` | 疎グラフ関係性 (`SocialGraph`)、相性計算、日本語関係ラベル、マルチエージェント同期セッション管理 |
| `sim/agent-memory.mjs` | 構造化エピソード記憶（保護される `important` + ローリング `recent`）、経験集計・Utilityバイアス、日本語文生成 |
| `sim/environment-objects.mjs` | 工房の背景家具に整合する10環境オブジェクト、14ノード Waypoint グラフ + A* 経路探索、Steering、予約管理、知覚 |
| `sim/agent-ai.mjs` | 12要素 Utility AI 評価器（Top-K Softmax・継続ヒステリシス・反復抑止）と10状態 FSM |
| `sim/region-ecology.mjs` | 正式6地域の動的生態系、修復開花ブースト、夢エネルギー循環、非戦闘野生トイメル制御 (`WildlifeController`) |
| `sim/magic-phenomena.mjs` | 工房4種・地域8種（計12種）の創発魔法現象、クールダウン・同時数上限・参加者共有記憶 |
| `sim/simulation-visuals.mjs` | プロシージャルアニメーション (`computeProceduralPose`)、Y深度スケール/z-index、960×540 Canvas 光源・粒子プール描画 |
| `sim/simulation-save.mjs` | `g.sim` スキーマ、Ver.2.1→3.0 冪等移行、セーブサイズ予算制御 (`180KB`)、育成サロン要約、ストーリー連携API |
| `sim/simulation-manager.mjs` | 統括オーケストレータ（階層更新周期、DOM/Canvas反映、SEレート制御、挨拶応答、ゲームイベント連携、デバッグスナップショット） |

## 3. 階層更新周期（パフォーマンス制御）
| 処理層 | 更新周期 | 目的 |
|---|---|---|
| 移動・Steering・プロシージャル姿勢・Canvas描画 | 毎フレーム（上限60fps, `dt <= 0.1s` クランプ） | 滑らかな移動と呼吸・光彩演出 |
| 知覚更新 (`updateAgentPerception`) | `300 ms` | 近傍エージェント・環境オブジェクト・進行中現象の把握 |
| AI 意思決定 (`evaluateCandidates`) | `550 ms`（アイドル/完了時） | Utility AI の CPU 負荷抑止 |
| 欲求・感情更新 (`tickNeeds` / `deriveEmotion`) | `1,000 ms` | 緩やかな生活リズムの生成 |
| 地域現象判定 | `2,500 ms` | 探索中の自然な現象発生 |
| セーブデバウンス (`flushSave`) | `4,000 ms` | `localStorage` 書込負荷の軽減 |

## 4. UI・画面統合境界
- **星屑工房 (`lab`)**: `.layer-env` 内に `.sim-fx-canvas` を配置。最大5体（ベルジャー主役1体＋自由行動4体）を同期描画。タップで温かい挨拶＋現在の行動表示（正式ステータス無変動）。
- **探索画面 (`expedition`)**: `.layer-env` の Canvas 演出＋`.exp-wildlife-layer`（`z-index: 2`、HUD・マップノードの背面）に最大3体の非戦闘野生トイメルを配置。折りたたみ式 `.sim-eco-box` で地域生態を表示。
- **お世話サロン (`pets`)**: `.salon-life-block` に性格タグ・紹介文・好きな行動/お気に入り場所・仲間のきずな・折りたたみ式思い出ノートを表示。
- **設定モーダル**: シミュレーション ON/OFF、環境演出強度、パーティクル量、環境SE ON/OFF、開発者デバッグパネル（`Ctrl+Shift+D` でも切替可能）。
