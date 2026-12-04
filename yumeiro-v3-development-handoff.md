# ゆめいろトイラボ Ver.3.0 — 開発引き継ぎ・運用ガイド

## 1. バックアップとロールバック手順
Ver.3.0 実装前の安定版 Ver.2.1 一式（ソースコード・マスターデータ・`art/final/` 公式132素材・`index.html`・`style.css`・`package.json`・`server.js`）は以下のアーカイブに保存済みです:
- `backups/yumeiro-v2.1-stable-backup.tar.gz`

また、実行時にユーザーが「設定」モーダルから **「夢世界生命シミュレーション」を OFF** にすると、即座にシミュレーション時計・Canvas 演出・自律移動を停止し、Ver.2.1 相当の静的表示へフォールバックできます。

## 2. 日常の開発・検証コマンド
- **構文・ビルド検証**: `npm run build` / `npm run lint`（`sim/*.mjs` 全14ファイルを含む全 JS/MJS をチェック）
- **Ver.3.0 自動テスト実行**: `node tests/v3-simulation.test.mjs`（ローカルサーバ起動中に実行すると HTTP 配信検証 `T15` まで一括検証）
- **開発サーバ起動**: `npm run dev`（Port 3000）

## 3. 開発者向けデバッグ機能
通常プレイでは非表示です。以下のいずれかで開発者用オーバーレイ（`#sim-debug`）を開閉できます:
- キーボードショートカット: **`Ctrl + Shift + D`**
- 設定モーダル内: **「開発者デバッグパネル」** チェックボックス

デバッグパネルからは以下を操作可能です:
- 一時停止 / 再開
- 固定ステップ送り（`+1秒`）
- 決定論シード固定（`Seed=42`）
- 魔法現象の即時発生テスト（工房／探索地域に応じて切替）
- エージェント状態（FSM・行動・感情・座標・目標・予約）・粒子数・更新時間 (`ms`) のリアルタイム閲覧

## 4. 今後の追加素材候補（Section 73）
Ver.3.0 は既存の公式132素材のみで完結していますが、今後のバージョンで表現をさらに豊かにするためのオプション追加素材候補を整理します（現行コードには一切未依存）:
1. **工房インタラクション小物アニメーション差分**: オルゴール回転盤、ティーカップ湯気、ランタン揺らぎ灯（軽量 WebP スプライト）
2. **感情・リアクション専用ミニアイコン**: `sleepy (zZ)`, `music (♪)`, `sparkle (✦)`, `heart (♡)` のアンティーク金細工ミニアイコン群（現在はテキスト記号＋宝石バッジCSSで代替）
3. **地域固有パーティクル専用テクスチャ**: こんぺいとう粒・雪月花びら・ソーダ泡・虹光レンズフレア（現在は `ui-fx-sparkle.webp` / `ui-fx-burst.webp` と Canvas プリミティブで描画）
4. **季節／時間帯差分ライティングオーバーレイ**: 工房ステンドグラスの朝・夕・夜差し込み光オーバーレイ

## 5. 次期バージョンへの拡張ポイント
- **ストーリー連動（Ver.3.1+）**: `simManager.story` の読み取り専用API（`yumeiro-v3-story-integration-interface.md` 参照）を使い、親友成立イベントや地域修復後の特別な掛け合いを追加可能。
- **新規種族・新規地域追加**: `sim/agent-personality.mjs` と `sim/region-ecology.mjs` は未定義IDでも安全なフォールバック基準値を返す設計のため、将来データ追加時にもクラッシュしません。

---

## 6. Ver.3.0.1 引き継ぎ・検証・公開手順（2026-12-04）
### 6.1 バックアップと復元ポイント
- Ver.2.1 安定版アーカイブ: `backups/yumeiro-v2.1-stable-backup.tar.gz`
- Ver.3.0 改修前アーカイブ: `backups/yumeiro-v3.0-backup.tar.gz`

### 6.2 Ver.3.0.1 変更対象ファイル一覧
- **UI・最小スタイル**: `ui.mjs`（YTL-001 修正、安全ガード、`reloadIfChanged` 再バインド、YTL-007 工房交代・観察枠固定、YTL-006 地域反応表示）, `style.css`（最小追加クラスのみ）
- **シミュレーション層**: `sim/simulation-config.mjs`, `sim/simulation-events.mjs`, `sim/agent-memory.mjs`, `sim/agent-social.mjs`, `sim/environment-objects.mjs`, `sim/agent-ai.mjs`, `sim/magic-phenomena.mjs`, `sim/region-ecology.mjs`, `sim/simulation-save.mjs`, `sim/simulation-manager.mjs`
- **非変更（Ver.2.1 正式仕様・公式素材完全維持）**: `game.mjs`, `data.mjs`, `formal-data.mjs`, `research.mjs`, `assets.mjs`, `asset-files.mjs`, `art/final/` 公式132素材
- **検証・成果物**: `tests/v3.0.1-verification.test.mjs`, `tests/fixtures/*.json`, `yumeiro-v3.0.1-*.md`, `yumeiro-v3.0.1-*.csv`, `yumeiro-v3.0.1-persistent-event-samples.json`, `yumeiro-v3.0.1-review-package.zip`

### 6.3 再現テストコマンド
```bash
npm run build
npm run lint
node tests/v3-simulation.test.mjs
node tests/v3.0.1-verification.test.mjs
```

### 6.4 公開反映（GitHub Pages 等）時の手順
本ワークスペース環境にはリモート Git リポジトリが接続されていないため、本番公開先（GitHub Pages 等）へ反映する場合は以下の手順でデプロイしてください:
1. 変更済みファイル（`ui.mjs`, `style.css`, `sim/*.mjs`, `tests/`, 更新済み `yumeiro-v3-*.md`）を公開リポジトリへ配置する（`.nojekyll` と `art/final/` は既存を維持）。
2. ローカルで `npm run build && npm run lint && node tests/v3-simulation.test.mjs && node tests/v3.0.1-verification.test.mjs` を実行し全件 PASS を確認する。
3. 公開ブランチ（例: `main` / `gh-pages`）へ commit & push 後、実ブラウザ（PC・モバイル横画面）で「はじめから → 初回覚醒 → 工房」「つづきから」「控え交代」「セーブ書き出し/読み込み」を目視・操作確認する。

