# ゆめいろトイラボ Ver.3.1「夢をつなぐ、ちいさな魔法鍵」実装報告書

## 01. 実装ステータス一覧

| 領域 | 状態 | 概要 |
|---|---|---|
| Ver.3.0.2 復元バックアップ | **完了** | `backups/yumeiro-v3.0.2-backup.tar.gz`（284KB）を作成・保全済み |
| Stage 20 汎用シナリオエンジン | **実装済み** | `story/` 配下に10モジュール実装（データ駆動・純粋ステップ・配役解決・条件評価・途中再開・副作用ゼロ回想・静的検証） |
| Stage 21 メインストーリー全8章 | **実装済み** | 序章〜終章の全8章・**56イベント・192表示ステップ・4選択肢・計12,167文字**の完全日本語台本を仮テキストゼロで実装 |
| ストーリーUI＆研究日誌・回想画面 | **実装済み** | 960×540 16:9 ステージ準拠オーバーレイ（会話/手紙/研究記録/観察/選択肢/動的思い出モンタージュ/バックログ）＋研究日誌・回想画面・研究所現在目標チップ |
| 既存コア・132公式素材の無改変保護 | **検証済み** | `game.mjs` / `data.mjs` / `formal-data.mjs` / `research.mjs` / `assets.mjs` / `asset-files.mjs` / `audio.mjs` / `/sim/*.mjs` / `art/final/*.webp`（132枚）すべて **0バイト変更・SHA-256完全一致** |
| 自動検証＆回帰テスト | **合格（47/47）** | Ver.3.1（12/12）・Ver.3.0（16/16）・Ver.3.0.1（9/9）・Ver.3.0.2（10/10）全件合格 |
| 新規ストーリー専用画像（9点） | **仮素材待ち** | 必須4点・推奨4点・任意1点。現在は既存公式立ち絵／絵本調SVGフォールバックで破綻なく稼働。プロンプト集・配置手順書納品済み |
| 任意新規ストーリーBGM/SE | **既存再利用稼働中（新規任意）** | 既存 `audio.mjs` のプロシージャル6BGM・SEで稼働中。将来差し替え仕様書納品済み |
| 実ブラウザ／実機モバイル目視確認 | **未実施（環境制約）** | 実機での操作感・文字サイズ・タッチ領域の最終確認が必要 |
| GitHub Pages 公開反映 | **未実施** | 確認完了後、下記手順にて反映可能 |

---

## 02. 変更・追加ファイル集計（Ver.3.0.2 比）

- **変更した既存ソースファイル（3件のみ）**:
  - `ui.mjs`（ストーリーオーバーレイ制御・安全な進行フック・研究日誌画面導線・セーブ名更新）
  - `style.css`（ストーリーオーバーレイ・手紙/記録/観察/選択肢/モンタージュ/バックログ・研究日誌画面スタイル追記）
  - `package.json`（`build` / `lint` 対象へ `story/**/*.mjs` を追加）
- **新規追加したソースファイル（14件）**:
  - エンジン＆UI：`story/story-engine.mjs`, `story/story-conditions.mjs`, `story/story-cast.mjs`, `story/story-save.mjs`, `story/story-chapters.mjs`, `story/story-assets.mjs`, `story/story-validator.mjs`, `story/story-ui.mjs`, `story/story-registry.mjs`
  - メインストーリーデータ：`story/data/act1-prologue-ch2.mjs`（19件）, `story/data/act2-ch3-ch5.mjs`（22件）, `story/data/act3-final-epilogue.mjs`（15件）
  - Ver.3.2開発者サンプル（本番未登録）：`story/samples/v3.2-extensibility-samples.mjs`（6件）
  - 自動検証テスト：`tests/v3.1-story-verification.test.mjs`
- **削除ファイル**: 0件

---

## 03. 新規ストーリーアセット一覧（仮素材待ち・全9点）

| 優先度 | 点数 | アセットID |
|---|---:|---|
| 必須（`required`） | 4 | `celestia-portrait`, `celestia-echo`, `item-celestia-letter`, `event-great-seal` |
| 推奨（`recommended`） | 4 | `item-celestia-journal`, `event-dream-spring`, `titi-thoughtful`, `titi-determined` |
| 任意（`optional`） | 1 | `titi-surprised` |

- 正式 `.webp` を `./art/final/<id>.webp` へ配置し `asset-files.mjs` にID追記するだけで、シナリオ・エンジン改変なしに即時切替される。

---

## 04. 残課題・今後の確認事項

1. **実ブラウザ・実機モバイル確認**: PC（1280×720以上）およびスマートフォン横画面・縦画面での文字可読性、選択肢ボタン押しやすさ、バックログスクロール、キーボード操作（Enter/Space）を目視確認すること。
2. **新規ストーリー画像9点の制作・配置**: まず必須4点（`celestia-portrait`, `celestia-echo`, `item-celestia-letter`, `event-great-seal`）を `yumeiro-v3.1-story-image-prompts.md` に従って制作・配置することで演出完成度が飛躍的に向上する。
3. **文芸レビュー**: `yumeiro-v3.1-main-story-full-script.md` を通読し、口調・テンポ・語彙の最終調整があれば `story/data/*.mjs` を編集し `node scripts/generate-v3.1-deliverables.mjs` と `node tests/v3.1-story-verification.test.mjs` を再実行すること。
4. **GitHub Pages 反映手順**:
   - 実機レビュー＆必要に応じ正式WebP差し替え後、`npm run build && npm run lint && node tests/v3.1-story-verification.test.mjs` の全通過を確認。
   - 本番公開ブランチへコミット＆プッシュし、公開URL上で新規開始・旧セーブ読込・回想再生を確認する。
