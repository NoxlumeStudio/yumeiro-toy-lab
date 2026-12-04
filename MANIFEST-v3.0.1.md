# ゆめいろトイラボ Ver.3.0.1 レビューパッケージ目録（MANIFEST）

- **パッケージ名**: `yumeiro-v3.0.1-review-package.zip`
- **作成日**: 2026-12-04
- **バージョン**: Ver.3.0.1（`SIM_VERSION = 2`）
- **備考**: 正式アート資産132点（`art/final/*.webp`）は Ver.2.1 から完全無改変のため、アーカイブ軽量化のためバイナリ本体は同梱せず、全132点のファイル一覧を `art-assets-manifest.txt` に収録しています。

## 収録ファイル構成

### 1. アプリケーション本体・シミュレーション層
- `index.html`, `ui.mjs`, `style.css`, `game.mjs`, `data.mjs`, `formal-data.mjs`, `research.mjs`, `assets.mjs`, `asset-files.mjs`, `audio.mjs`, `ui-ornaments.mjs`, `package.json`, `server.js`, `.nojekyll`
- `sim/simulation-config.mjs`
- `sim/simulation-clock.mjs`
- `sim/simulation-events.mjs`
- `sim/agent-memory.mjs`
- `sim/agent-social.mjs`
- `sim/environment-objects.mjs`
- `sim/agent-ai.mjs`
- `sim/magic-phenomena.mjs`
- `sim/region-ecology.mjs`
- `sim/procedural-animation.mjs`
- `sim/simulation-save.mjs`
- `sim/simulation-manager.mjs`

### 2. Ver.3.0.1 改善・検証レポート＆実測データ
- `yumeiro-v3.0.1-improvement-report.md`
- `yumeiro-v3.0.1-targeted-test-report.md`
- `yumeiro-v3.0.1-issues-status.csv`
- `yumeiro-v3.0.1-social-comparison.csv`
- `yumeiro-v3.0.1-behavior-comparison.csv`
- `yumeiro-v3.0.1-ecology-interaction-results.csv`
- `yumeiro-v3.0.1-persistent-event-samples.json`

### 3. Ver.3.0.1 改訂済み仕様書・引き継ぎ書（7本）
- `yumeiro-v3-social-memory-spec.md`
- `yumeiro-v3-agent-ai-spec.md`
- `yumeiro-v3-region-ecology-spec.md`
- `yumeiro-v3-magic-phenomena-spec.md`
- `yumeiro-v3-save-migration-spec.md`
- `yumeiro-v3-story-integration-interface.md`
- `yumeiro-v3-development-handoff.md`

### 4. 自動検証テスト＆セーブフィクスチャ
- `tests/v3-simulation.test.mjs`（16項目回帰スイート）
- `tests/v3.0.1-verification.test.mjs`（9項目課題別・10h/100h実測スイート）
- `tests/fixtures/v2.1-legacy-save.json`
- `tests/fixtures/v3.0-max-social-save.json`
- `tests/fixtures/v3.0.1-bench-10pets-save.json`
- `tests/fixtures/v3.0.1-story-ready-save.json`

### 5. 目録ファイル
- `MANIFEST-v3.0.1.md`
- `art-assets-manifest.txt`（`art/final/` 配下132点の一覧）
