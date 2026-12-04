# ゆめいろトイラボ Ver.3.1 汎用シナリオエンジン設計仕様書（Stage 20）

## 01. 設計目標とアーキテクチャ方針

Ver.3.1で実装した汎用シナリオエンジン（`/story/` 配下）は、メインストーリー全8章（Ver.3.1）だけでなく、将来の Ver.3.2（種族別・個体別・友情・日常・生態系・創発的ストーリー）および Ver.3.3（クリア後ストーリー）を**エンジン本体を改変せずにデータ追加のみで拡張できる**ことを目的として設計した。

- **純粋データ駆動**: `eval` や文字列コード実行を一切使用せず、宣言的JSONオブジェクト（条件・ステップ・演出指示・分岐）としてシナリオを定義・検証・実行する。
- **正式ゲームロジックとの完全疎結合**: `game.mjs` / `data.mjs` / `formal-data.mjs` / `research.mjs` / `assets.mjs` / `asset-files.mjs` / `audio.mjs` を無改変のまま維持し、`ui.mjs` の安全なフックから `storyEngine.evaluateTriggers()` を呼び出す構成とした。
- **生命シミュレーションとの読み取り専用連携**: `sim.story`（Ver.3.0.2凍結DTO API）のみを参照し、`g.sim` や永続イベント台帳へ一切書き込まない。

---

## 02. モジュール構成

| ファイル | 責務 |
|---|---|
| `story/story-engine.mjs` | 状態機械（`idle`/`playing`/`awaiting_choice`/`paused`/`completed`/`replay`）、優先度付きスケジューラ、キュー管理、純粋ステップインタプリタ、スキップ/早送り/オート/バックログ、途中セーブ復帰、読み取り専用回想モード |
| `story/story-conditions.mjs` | 合成論理演算（`allOf`/`anyOf`/`not`）、正式ゲーム状態・ストーリー状態・Ver.3.0.2 `simStory` 読み取り専用条件評価器（未知キーは例外を投げず `false` を返す） |
| `story/story-cast.mjs` | 個体UIDベース配役解決（進化後スターター追跡・非リーダー能力所持者優先・実データのみに基づく友情ペア・野生種）、HTML安全なテンプレート補間（`undefined`/`null` 漏洩ゼロ）、動的エンディング思い出モンタージュ生成 |
| `story/story-save.mjs` | `g.story` スキーマ管理（`STORY_SAVE_VERSION = 1`）、Ver.2.1/3.0/3.0.1/3.0.2 旧セーブの冪等移行（未読イベントを既読偽装しない・回想解放のみ付与） |
| `story/story-chapters.mjs` | 全8章定義（`ch0`〜`ch7`）、正式進行同期の章状態判定・現在目標算出、セレスティア研究記録アーカイブ7件 |
| `story/story-assets.mjs` | 新規ストーリー素材9点カタログ、既存132公式素材との統合解決、安全なSVG/既存絵フォールバック、正式WebP配置時の自動切替 |
| `story/story-validator.mjs` | 静的シナリオデータ検証器（ID一意性、章・地域・ノード・研究・種族・能力・素材ID照合、条件キー、ジャンプ先、無限ループ検出、仮テキスト禁止パターン検査） |
| `story/story-ui.mjs` | 960×540 16:9 ステージ準拠のストーリーオーバーレイ描画（会話/地の文/手紙/研究記録/観察メモ/選択肢/思い出モンタージュ/バックログ）および研究日誌・物語回想画面描画 |
| `story/story-registry.mjs` | メインストーリー56件の正式登録口（`MAIN_STORY_EVENTS`）。開発用サンプルは意図的に登録しない |
| `story/data/act1-prologue-ch2.mjs` | 第一幕（序章〜第2章：19件） |
| `story/data/act2-ch3-ch5.mjs` | 第二幕（第3章〜第5章：22件） |
| `story/data/act3-final-epilogue.mjs` | 第三幕（最終章・終章：15件） |
| `story/samples/v3.2-extensibility-samples.mjs` | Ver.3.2向け開発者サンプル6件（`developerSampleOnly: true`、本番未登録） |

---

## 03. 状態機械とライフサイクル

```
[idle] --evaluateTriggers / startEvent--> [playing] <---> [awaiting_choice]
   ^                                          |                    |
   |                                     (replay mode)         choose()
   |                                          v                    |
   +----------- _finishCurrentEvent / exitReplay <--- [replay] <---+
```

1. **二重起動防止**: `startEvent` は同一イベント・同一モードが再生中の場合 `false` を返し二重発火を防止する。
2. **優先度ソートとキュー**: `findMatchingEvents()` は `priority` 降順 → 章インデックス昇順 → `order` 昇順でソートし、複数同時合致時も順序を決定論的に処理する。
3. **連続再生（`chainNext`）**: イベント完了時、`chainNext` 指定先が未完了かつ条件を満たす場合のみキュー先頭へ積んで連続再生する。
4. **生命シミュレーションとの競合回避**: ストーリーオーバーレイ表示中（`#story-layer.is-active`）、`ui.mjs` 側で `sim.clock` を一時停止・終了時再開し、`#app` 内の DOM・イベントリスナーを破壊せずに960×540兄弟レイヤー（`z-index: 40`）として重畳表示する。

---

## 04. サポートするステップ種別（全19種）

| 種別 | 分類 | 役割 |
|---|---|---|
| `say` | 表示 | キャラクターの台詞（話者リボン・立ち絵・ペット・小道具・SE対応） |
| `narrate` | 表示 | 地の文・情景描写 |
| `letter` | 表示 | 羊皮紙・封蝋風の手紙演出（`title` 付き） |
| `journal` | 表示 | セレスティア／ティティの研究記録演出（`title` 付き） |
| `observe` | 表示 | フィールド観察・トイメル行動観察メモ演出 |
| `choice` | 対話 | 2択以上のプレイヤー選択肢（`choiceKey` 記録・`setFlag`・`goto` 分岐対応、オート/早送り自動停止） |
| `memoryMontage` | 動的表示 | 旅の思い出モンタージュ（`buildEndingMemoryMontage` による実データ3〜5枚カード） |
| `bg` / `portrait` / `pet` / `prop` / `fx` | 演出指令 | 背景・立ち絵・ペット・小道具・画面エフェクト切替（途中再開時も先頭から再構築） |
| `bgm` / `se` | 音響指令 | BGM切替・SE再生フック |
| `wait` | 演出待機 | ヘッドレス検証時は非ブロッキング進行 |
| `branch` / `goto` | 制御 | 条件分岐・ラベルジャンプ（`MAX_AUTO_STEP_HOPS = 64` で無限ループ防止） |
| `setFlag` | 状態更新 | `g.story.flags` へ記録（回想モード時は一時メモリ `_tempReplayFlags` のみへ隔離） |
| `end` | 終了 | 現在イベントの完了処理へ遷移 |

---

## 05. プレイヤー操作とアクセシビリティ

- **クリック／Enter／Space**: タイプライター表示中なら即時全文表示、全文表示済みなら次ステップへ進む。
- **オート／早送り**: トグル式。選択肢（`awaiting_choice`）に到達すると必ず自動解除される。
- **スキップ（`skip({stopAtChoice: true})`）**: 未選択の重要な選択肢では必ず停止してプレイヤーの判断を待つ。既選択済み・選択肢なしイベントは安全に末尾まで完了させる。
- **バックログ**: 直近最大120件（`MAX_BACKLOG_ENTRIES = 120`）の台詞・記録・選んだ選択肢を閲覧可能。
- **Reduced Motion 対応**: `style.css` の `@media (prefers-reduced-motion: reduce)` およびアプリ内設定 `settings.reduceMotion` 準拠。
