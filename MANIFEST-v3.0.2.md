# ゆめいろトイラボ Ver.3.0.2 レビューパッケージ目録 (`yumeiro-v3.0.2-review-package.zip`)

## パッケージ構成
- **コア実装ファイル（25ファイル）**:
  - `index.html`, `style.css`, `ui.mjs`, `game.mjs`, `data.mjs`, `formal-data.mjs`, `research.mjs`, `assets.mjs`, `asset-files.mjs`, `audio.mjs`, `ui-ornaments.mjs`
  - `sim/*.mjs`（全14モジュール）
- **ストーリー連携仕様書（Ver.3.0.2改訂済み）**:
  - `yumeiro-v3-story-integration-interface.md`
- **Ver.3.0.2 報告書・差分・ハッシュ一覧**:
  - `yumeiro-v3.0.2-improvement-report.md`
  - `yumeiro-v3.0.2-targeted-test-report.md`
  - `yumeiro-v3.0.2.diff`（Ver.3.0.1 バックアップとの unified diff）
  - `yumeiro-v3.0.2-changed-files.txt`（変更8ファイル一覧）
  - `yumeiro-v3.0.2-core-sha256.txt`（コア25ファイル SHA-256 一覧）
  - `art-assets-manifest.txt`（公式アート資産132点目録・無変更）
- **計測データ・実行ログ**:
  - `yumeiro-v3.0.2-event-capacity-metrics.csv`（YTL-004 容量・参照整合性計測）
  - `yumeiro-v3.0.2-time-query-results.csv`（YTL-008 時間条件照会結果）
  - `yumeiro-v3.0.2-lab-sync-results.csv`（YTL-009 工房表示同期結果）
  - `yumeiro-v3.0.2-test-run.log`（`tests/v3.0.2-verification.test.mjs` 実行ログ）
- **検証スクリプト・テスト用セーブデータ**:
  - `tests/v3.0.2-verification.test.mjs`
  - `tests/v3.0.1-verification.test.mjs`
  - `tests/v3-simulation.test.mjs`
  - `tests/fixtures/v3.0.2-legacy-broken-refs-save.json`
  - `tests/fixtures/v3.0.2-verified-story-save.json`
  - `tests/fixtures/v2.1-legacy-save.json`
  - `tests/fixtures/v3.0.1-story-ready-save.json`
  - `tests/fixtures/v3.0.1-bench-10pets-save.json`

## 備考
- 公式アート画像 132点（`art/final/*.webp`）は Ver.3.0.1 から無変更のため、ZIP肥大化を避けて目録（`art-assets-manifest.txt`）を同梱しています。
- 修正前の Ver.3.0.1 バックアップはワークスペース内 `backups/yumeiro-v3.0.1-backup.tar.gz` に保存済みです。
