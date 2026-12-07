# ゆめいろトイラボ Ver.3.2「夢と生命の物語」実装報告書

## 01. 概要と基準版

- **開発基準版**: Ver.3.1.2（コミット `e8334635c813`）
- **バックアップ**: `backups/` に基準版スナップショットを保全
- **正式コア保全**: `game.mjs` / `data.mjs` / `formal-data.mjs` / `research.mjs` / `sim/*` および正式画像 132 点は一切変更せず、SHA-256 完全一致を維持。
- **総イベント数**: **314件**（Ver.3.1 メインストーリー 56件 ＋ Ver.3.2 ライフストーリー 258件）— `validateStoryEvents(ALL_STORY_EVENTS)` でエラー 0 件・警告 0 件を確認。

## 02. 先行修正（YTL-018・YTL-019）の統合完了

### YTL-018：共通イベントキューの独立永続化
- `story/story-save.mjs` に `pendingQueue` フィールドと `sanitizeQueueList()` を追加し、`activeSession` が存在しない待機状態でも保留中イベントを保存・復元できるようにした。
- `story/story-engine.mjs` の `bindContext()` / `_syncPendingQueue()` / `resumeSavedSession()` / `flushQueue()` を統合し、復元後は必ず既存の共通開始直前検証を通して失効イベントの誤開始・重複開始・必須イベントの消失を防止した。

### YTL-019：旧セーブ初回覚醒回想の厳格照合
- `story/story-cast.mjs` の初回覚醒回想キャスト解決を厳格化し、時系列最古かつ正式 `g.starter` と一致する歴史的 `pet:awakened` 記録のみを採用する仕様へ修正。
- 記録欠損や種族不一致の旧セーブでは後発の別個体を絶対に代用せず、共通表現「はじめの仲間」＋立ち絵省略（`assetId: null`）へフォールバックする。

## 03. Stage 22〜28 実装内訳（計 258 件）

| Stage | 内容 | モジュール | 本数 |
| --- | --- | --- | ---: |
| Stage 22 | 32種トイメル種族設定＋種族別物語（通常24種・進化6種・夢融合2種） | `story/data/v32-species-lore.mjs`, `v32-species-part1.mjs`, `v32-species-part2.mjs` | **70** |
| Stage 23 | 個体別物語（8性格×2＝16、気分/好み/経験＝8、多段階4系統×3段階＝12） | `story/data/v32-individual-stories.mjs` | **36** |
| Stage 24 | 友情物語（実sim親密度18）＋ティティとのきずな物語（正式bond 14） | `story/data/v32-friendship-bond.mjs` | **32** |
| Stage 25 | 星屑工房の日常イベント（任意エピソード16＋環境短文32、全10家具・3時間帯） | `story/data/v32-daily-events.mjs` | **48** |
| Stage 26 | 6地域生態系物語（各地域6本×6地域：修復前・野生・能力反応・修復後・調和・実魔法現象） | `story/data/v32-ecology-events.mjs` | **36** |
| Stage 27 | 決定論的創発ストーリー（ローカル生成エンジン＋36テンプレート、外部APIゼロ） | `story/data/v32-emergent-stories.mjs`, `story/emergent-narrator.mjs` | **36** |
| Stage 28 | 思い出アルバム＋非侵襲UI統合（工房・探索地図・交流サロン・研究日誌） | `story/memory-album.mjs`, `story/life-story-director.mjs`, `story/story-ui.mjs`, `ui.mjs`, `style.css` | UI/基盤 |
| **合計** | Ver.3.2 追加分（＋ Ver.3.1 メインストーリー 56件 ＝ 全314件） | `story/story-registry.mjs` | **258** |

## 04. 世界観・システム不変条件の遵守

1. **トイメル非発話原則**: 全258件において、トイメルは人間の長い台詞を話さず、鳴き声・仕草・光・音色で表現しティティが観察・解釈する構成を徹底。
2. **進化と夢融合の厳格区別**: 進化6種は同一 `uid` の記憶・成長トラックを継続し、夢融合2種（`fusea`/`fuseb`）は新規 `uid` として独立誕生し融合元の記憶やアルバム年表を継承しない。
3. **友情とティティのきずなの厳格分離**: 仲間同士の友情物語（18本）は `simEnabled: true` かつ実測親密度条件でのみ発火し、独立心・慎重さの高い個体へのペナルティは一切ない。ティティとのきずな物語（14本）は正式 `pet.bond` を参照し、シミュレーション ON / OFF 双方で同一に機能する。
4. **メインストーリー最優先**: Ver.3.2 の優先度は `15〜26`（メインストーリーは `50〜100`）に制限し、`life-story-director.mjs` は必須メインストーリーが進行中または待機中の間は一切の任意通知を出さない。
5. **外部AI・通信ゼロ**: Stage 27 の創発ナレーター（`emergent-narrator.mjs`）は純粋ローカル決定論アルゴリズムのみで動作し、外部通信を行わない。アーカイブ済み旧イベントに対しては欠損情報を捏造せずアーカイブ安全フォールバック表現を用いる。
