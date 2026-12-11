# ゆめいろトイラボ（YUMEIRO TOY LAB）Ver.3.2

ティティと魔法玩具の育成・研究・探索RPGです。  
単一の静的Webコードベースで **通常ブラウザー版** と **PWA（Progressive Web App）版** の両方を提供し、GitHub Pages（サブディレクトリ構成を含む）でそのまま公開・継続更新できます。

---

## PWA対応・自動アップデート構成

| ファイル | 役割 |
|---|---|
| `manifest.webmanifest` | アプリ識別ID (`./`)・アプリ名・表示モード (`standalone`)・横向き推奨・PNGアイコン定義 |
| `icons/*.png` | PWA用PNGアイコン（192×192 / 512×512 / Maskable 512×512 / iOS 180×180 / Favicon 32×32） |
| `sw.js` | ゲーム専用プレフィックス `yumeiro-toy-lab-` でキャッシュ隔離するService Worker |
| `pwa.mjs` | インストール導線・自動アップデート検知・安全な反映・オフライン状態管理 |
| `pwa-version.json` | 自動生成されるビルドバージョン・ハッシュ情報（`no-cache` 配信） |
| `scripts/sync-pwa.mjs` | 全コード・全公式画像（`art/final/*.webp`）を自動走査し、`sw.js` と `pwa-version.json` を自動更新 |
| `display.mjs` | 960×540統一スケーリング、フルスクリーンAPI、スマホPWA時の横画面・ボタン制御 |

---

## 今後の継続開発・アップデート公開手順

機能追加・シナリオ修正・画像差し替え（`art/final/*.webp` の追加・更新・削除）を行ったあと、**手動でキャッシュリストやバージョンを書き換える必要はありません**。

1. コードや画像を通常どおり編集する。
2. 以下のいずれかを実行して、Service Worker のキャッシュ一覧とバージョンハッシュを自動更新する：
   ```bash
   npm run pwa:sync
   # または検証込みのビルド（内部で pwa:sync を自動実行します）
   npm run build
   ```
3. 変更されたファイル（更新された `sw.js` と `pwa-version.json` を含む）を GitHub へコミット・プッシュし、GitHub Pages を更新する。
4. すでにインストール済みのユーザー端末では、次回オンライン起動時・フォアグラウンド復帰時・オンライン復帰時に新しいバージョンを自動検知し、**プレイを中断せずに**「今すぐ更新」／「タイトルで更新」から安全に反映されます（再インストール不要）。

---

## セーブデータ保護と引き継ぎ

- セーブデータ（`localStorage` キー `yumeiro-toy-lab-v1`、`yumeiro-toy-lab-v1-settings`、および旧バージョンバックアップ）は Service Worker のキャッシュ領域とは完全に分離されています。
- アップデート時の旧キャッシュ削除でセーブデータが消えることはありません。また、アップデート適用直前・アプリがバックグラウンドへ移行する直前にも自動保存を実行します。
- **iPhone / iPad（iOS Safari）での注意点**：OS仕様により、Safari（通常ブラウザー）とホーム画面から起動したPWAアプリとで `localStorage` が別領域になる場合があります。ブラウザー版からアプリ版へデータを引き継ぐ場合は、設定画面の **「セーブを書き出す」→ アプリ版で「セーブを読み込む」** をご利用ください。

---

## ローカル起動・テスト

```bash
# ローカルサーバー起動 (http://localhost:3000)
npm run dev

# PWAマニフェスト・バージョン同期
npm run pwa:sync

# 構文チェック＆ビルド同期
npm run build
npm run lint

# PWA・アップデート・表示切替・セーブ保護の自動検証テスト
npm run test:pwa
```
