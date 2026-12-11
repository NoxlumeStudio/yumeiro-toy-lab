# AI・継続開発者向け PWA 開発運用ガイド（ゆめいろトイラボ）

このドキュメントは、今後 AI や開発者が機能追加・バグ修正・シナリオ追加・画像差し替えを行う際に、**PWA機能・自動アップデート・スマホ最適化・セーブデータ保護を壊さずに継続開発するためのルール**をまとめたものです。

---

## 1. 絶対に変更・破壊してはならない設計原則

1. **GitHub Pages サブディレクトリ互換（相対パス厳守）**
   - `manifest.webmanifest`、`index.html`、`sw.js`、`pwa.mjs` 内のURLはすべて `./` 基準の相対パスを使用してください。
   - `/art/...` や `/sw.js` のようなルート絶対パスを書くと、`https://<user>.github.io/<repo>/` 公開時に壊れます。
2. **他ゲームとのキャッシュ・スコープ分離**
   - Service Worker の登録スコープは必ず `{ scope: './' }` を維持してください。
   - キャッシュ名プレフィックスは必ず `yumeiro-toy-lab-` を維持し、`activate` 時の削除対象も `key.startsWith('yumeiro-toy-lab-')` のみに限定してください（同一ドメイン上の他ゲームのキャッシュを絶対に削除しないこと）。
3. **セーブデータの完全分離**
   - ゲームセーブキー（`yumeiro-toy-lab-v1`、`yumeiro-toy-lab-v1-settings`、`yumeiro-toy-lab-v1-v1-backup`、`yumeiro-toy-lab-v1-v2-backup`）は `localStorage` に保存されています。
   - Service Worker や更新処理から `localStorage` / `IndexedDB` を消去・初期化しないでください。
4. **プレイ中の強制リロード禁止**
   - `sw.js` の `install` イベントで無条件に `self.skipWaiting()` を呼ばないでください。
   - 新しい Service Worker はコアファイルの事前キャッシュ完了後 `waiting` で待機し、クライアント（`pwa.mjs`）がセーブを確定したうえで `SKIP_WAITING` を送信した時だけ切り替えます。
5. **スマホPWAとPC/ブラウザーのフルスクリーン表示ルール**
   - `display.mjs` の `shouldShowFullscreenButton()` により、**スマホPWA起動時のみ**フルスクリーン切替ボタンを非表示にし（余白を残さない）、PCブラウザー・PC PWA・スマホブラウザーでは既存のフルスクリーンボタンを維持してください。
   - 画面向き固定 `screen.orientation.lock('landscape')` は必ず `try / catch` で保護し、非対応環境（iOS Safari・PC等）で例外を出さないでください。

---

## 2. 変更時の標準ワークフロー

### コード・UI・シナリオ・シミュレーションを編集した場合
1. 対象ファイル（`*.mjs`, `sim/*.mjs`, `story/**/*.mjs`, `style.css`, `index.html`）を編集する。
2. `npm run build`（内部で `node scripts/sync-pwa.mjs` を自動実行）を実行する。
   - 新しく追加した `.mjs` ファイルも `scripts/sync-pwa.mjs` が自動検出して `sw.js` の `CORE_ASSETS` と `SHELL_HASH` に反映します。
   - `sw.js` の自動生成ブロック（`// <PWA-MANIFEST:START>` 〜 `// <PWA-MANIFEST:END>`）は手動編集しないでください。
3. `npm run lint` および `npm run test:pwa` がすべて成功することを確認してコミットする。

### 画像素材（`art/final/*.webp`）を追加・差し替え・削除した場合
1. `art/final/` に正式WebP画像を配置・更新する（必要に応じて `asset-files.mjs` / `assets.mjs` を更新）。
2. `npm run pwa:sync`（または `npm run build`）を実行する。
   - `ART_MANIFEST` 内のファイル別ハッシュが自動更新され、更新された画像のみ次回起動時にキャッシュから自動差し替えされます（未変更画像は再ダウンロードされません）。

### アプリアイコンを更新する場合
- `icons/pwa-192x192.png`（192×192, `any`）
- `icons/pwa-512x512.png`（512×512, `any`）
- `icons/pwa-maskable-512x512.png`（512×512, `maskable`・周囲10〜15%のセーフゾーン余白あり）
- `icons/apple-touch-icon.png`（180×180, 不透明背景PNG）
- `icons/favicon-32x32.png`（32×32 PNG）
を更新後、`npm run pwa:sync` を実行してください。
