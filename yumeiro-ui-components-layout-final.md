# ゆめいろトイラボ — UIグラフィック部品 配置・伸縮・9スライス・状態管理仕様書（確定版）

基準座標系：**960 × 540（16:9 横持ち固定・`--game-scale` 均一スケーリング）**  
対象コード：`assets.mjs` / `asset-files.mjs` / `ui.mjs` / `style.css` / `ui-ornaments.mjs`  
※ 既存ゲームロジック（Ver.2.1）・正式マスターデータ・セーブ互換性・配置済み正式画像74件は一切非改変。

---

## 01. 設計基本方針：背景一体化要素 vs 独立UI部品 vs CSS/SVG維持

参考画像群（魔法のおもちゃ研究室・覚醒儀式台・キャンディクリスタル冒険マップ・見開き図鑑）の密度と工芸感を再現するため、全画面を以下の **3層役割分担** で明確に分離します。  
**単色や幾何SVGの背景で完成扱いにせず、精密な全面背景イラスト（`scene-*.webp` / `area-*.webp` / `event-*.webp`）を主役とし、その上に独立した彫刻UIグラフィック部品・透過キャラクター・動的エフェクトを重ねる構成** を正式仕様とします。

| 区分 | 担当範囲 | 具体例 | 理由 |
| :--- | :--- | :--- | :--- |
| **A. 背景画へ一体化して描く要素** | 空間奥行き・建築・大型什器・環境風景 | ステンドグラス窓、本棚、木馬、大型真鍮錬金蒸留装置、試験管ラック、テーブルクロス本体、書斎机の木目、探索エリアの地形・橋・観覧車・大時計 | 空間のライティングと透視図法を統一し、一枚絵としての圧倒的な世界観密度を出すため。 |
| **B. 独立したUIグラフィック部品（透過WebP・本仕様対象37件）** | 反復利用する立体金細工枠・ボタン・リボン・メダリオン・宝石スロット・見開き本・ノード・前景小物・絵画アイコン・光FX | `ui-panel-ornate`、`ui-btn-jewel-cta`、`ui-ribbon-banner`、`ui-medallion-disc`、`ui-grimoire-book`、`fg-lab-belljar`、`fg-lab-lantern`、`ui-magic-circle`、`ui-icon-*` 等 | 動的伸縮・状態変化・ホバー演出・画面横断再利用・キャラ手前の3層奥行き分離を実現するため。 |
| **C. CSS / SVG 維持（画像化対象外）** | 動的数値・テキスト・細ゲージ中身・経路SVG線・入力フォーム・補助記号 | ボタン文字、数値、所持数、探索ノード間の点線/光線SVG、ゲージ内部の伸縮バー、通知数字バッジ、`<select>` 本体、音量スライダー、補助アイコン4種（研究課題・コンテスト・持ち物・休息・設定等） | 解像度非依存で文字潰れを防ぎ、多言語・動的幅・アクセシビリティ（フォーカス枠・コントラスト）を保つため。 |

---

## 02. プロジェクト全アセット分類総覧（重複・漏れ防止マップ）

| 資産グループ | 件数 | 状態 | 管理ファイル |
| :--- | :---: | :--- | :--- |
| **1. 既存コア88件のうち配置済み**（トイメル32＋原型玩具5＋素材31） | 68 | **配置済み** | `art/final/` + `asset-files.mjs` |
| **2. 受領・配置済みの原型玩具6件**（`toy-rabbit/pup/bear/cat/bird/wand`） | 6 | **配置済み**（合計74件稼働中） | `art/final/` + `asset-files.mjs` + `yumeiro-asset-spec-visual-final.csv` |
| **3. 既存コア88件のうち未制作14件**（`titi`, `scene-*`×4, `area-0..5`, `event-*`×3） | 14 | **未制作（必須）** | `yumeiro-asset-spec-visual-final.csv` / `yumeiro-image-prompts-final.md` |
| **4. 第二段階 空間・キャラ追加画像7件**（`titi-icon/smile/explore`, `scene-expedition-atlas/contest/care/workbench`） | 7 | **未制作**（必須2・推奨2・任意3） | `yumeiro-asset-spec-visual-final.csv` / `yumeiro-image-prompts-final.md` |
| **5. UIグラフィック部品 37件**（うち第二段階統合4件 `fg-lab-belljar`, `fg-lab-lantern`, `fg-book-props`, `ui-magic-circle` ＋ 新規UI部品33件） | 37 | **未制作・実装フック整備済み**（必須14・推奨17・任意6） | **`yumeiro-ui-components-final.csv`** / **`yumeiro-ui-components-prompts-final.md`** |

> **優先度統合メモ**：`fg-lab-belljar` は背景＋中景代表トイメル＋前景ガラスドームの3層演出における研究所ホームの象徴であるため、UIグラフィック部品仕様では **必須** として位置づけています（未配置時は現行CSSガラスドームが自動維持されるため段階導入も可能）。

---

## 03. 表示寸法の計測区分（重要）

本書および `yumeiro-ui-components-final.csv` に記載された表示座標・表示幅・高さ・伸縮範囲は、**すべて実装コード（`style.css` および `ui.mjs` の 960×540 固定ステージ計算）から算出した設計値（コード算出設計値）**です。  
本開発コンテナには実ブラウザー（Chromium/Playwright）が未導入のため、**実ブラウザーによる実測値は未取得（未検証）**であることを明記します。

---

## 04. 伸縮可能なUI素材（9スライス / 3スライス / 固定比率）詳細仕様

すべての 9スライス／3スライス規則は、すでに `/style.css` 末尾の **DROP-IN OFFICIAL UI GRAPHIC COMPONENT SKIN LAYER** にそのまま実装済みです。画像サイズとスライスピクセルを厳守して納品すれば、コード修正なしで即座に美しく伸縮します。

### 4.1 9スライス方式（縦横両方向に伸縮する枠・パネル）

| アセットID | 最終納品サイズ | スライス位置（納品px：上/右/下/左） | 保護する角装飾領域 | 辺・中央の伸縮方式 | CSS `border-width` | 内側文字・コンテンツ安全余白 |
| :--- | :---: | :---: | :---: | :---: | :---: | :--- |
| `ui-panel-ornate` | `256×256` | `64 / 64 / 64 / 64` (`fill`) | 四隅 `64×64px`（真鍮スクロール＆星粒） | `stretch` | `16px` | 内側 `12〜16px` 以降の中央ベルベット全面 |
| `ui-panel-parchment` | `256×256` | `56 / 56 / 56 / 56` (`fill`) | 四隅 `56×56px`（真鍮コーナー金具＆巻角） | `stretch` | `14px` | 内側 `10〜14px` 以降の明るい羊皮紙全面 |
| `ui-dialog-frame` | `320×320` | `72 / 72 / 72 / 72` (`fill`) | 四隅 `72×72px`（立体金彫刻＆楕円宝石鋲） | `stretch` | `18px` | 内側 `14〜18px` 以降（見出し・本文・ボタン行） |
| `ui-rail-frame` | `160×320` | `48 / 40 / 48 / 40` (`fill`) | 上下角 `40×48px`（真鍮アーチ冠） | `stretch` | `12px 10px` | 内側 `8px 6px` 内に58pxボタン縦4連 |

### 4.2 3スライス方式（主に横方向に伸縮するボタン・リボン・ゲージ・タブ）

| アセットID | 最終納品サイズ | スライス位置（納品px：上/右/下/左） | 保護する両端装飾領域 | 中央部の伸縮方式 | CSS `border-width` | 文字配置安全領域 |
| :--- | :---: | :---: | :---: | :---: | :---: | :--- |
| `ui-btn-jewel-cta` | `512×128` | `0 / 96 / 0 / 96` (`fill`) | 左右各 `96×128px`（真鍮爪留め・星冠端） | 横 `stretch` | `0 28px` | 幅 `18%〜82%`・高 `18%〜82%`（左右28px内側） |
| `ui-btn-gold` | `384×96` | `28 / 72 / 28 / 72` (`fill`) | 左右各 `72×96px`（真鍮スクロール端） | 横縦 `stretch` | `8px 20px` | 左右20px・上下8px内側（濃茶文字用） |
| `ui-btn-violet` | `384×96` | `28 / 72 / 28 / 72` (`fill`) | 左右各 `72×96px`（真鍮スクロール端） | 横縦 `stretch` | `8px 20px` | 左右20px・上下8px内側（白金文字用） |
| `ui-ribbon-banner` | `320×96` | `16 / 64 / 16 / 64` (`fill`) | 左右各 `64×96px`（折り返し燕尾リボン端） | 横 `stretch` | `4px 16px` | 幅 `20%〜80%`・高 `20%〜80%`（左右16px内側） |
| `ui-hud-capsule` | `384×96` | `16 / 64 / 16 / 64` (`fill`) | 左右各 `64×96px`（丸型真鍮キャップ端） | 横 `stretch` | `5px 18px` | 左右18px内側（左アイコン＋右数値） |
| `ui-gauge-frame` | `512×96` | `18 / 68 / 18 / 68` (`fill`) | 左右各 `68×96px`（左丸接続・右矢尻飾り） | 横 `stretch` | `6px 20px` | 左右20px・上下6px内側（ラベル＋進捗バー） |
| `ui-bookmark-tab` | `192×96` | `20 / 36 / 0 / 36` (`fill`) | 上左右角 `36×20px`（角丸金糸縁） | 横 `stretch` | `6px 12px 0` | 左右12px・上6px内側（下辺は本に密着） |

### 4.3 固定サイズ・固定比率アセット（非スライス）
- **1:1 正円／正方形パーツ**：`ui-portrait-frame` (256px), `ui-btn-circle` (128px), `ui-medallion-disc` (256px), `ui-medallion-primary` (256px), `ui-jewel-slot` (256px), `ui-jewel-slot-active` (256px), `ui-map-node` (192px), `ui-map-node-current` (192px), `ui-wax-seal` (192px), `ui-magic-circle` (768px), `fg-lab-belljar` (640px), `fg-lab-lantern` (640px), `ui-fx-burst` (512px), `ui-fx-sparkle` (128px), `ui-icon-map` / `ui-icon-pets` / `ui-icon-repair` / `ui-icon-awaken` / `ui-icon-craft` / `ui-icon-book` / `ui-icon-evolve` / `ui-icon-fusion` (各192px)
- **固定比率フレーム**：`ui-title-arch` (512×640, 4:5), `ui-title-logo` (640×360, 16:9), `ui-grimoire-book` (1280×720, 16:9), `fg-book-props` (1280×720, 16:9)

---

## 05. UIの状態差分設計（専用画像 vs CSS/SVG 表現の線引き）

不要な差分画像の量産を防ぎファイル容量と制作コストを最適化するため、専用画像を作る状態は**「形状や内部材質・発光色そのものが大きく変わる3箇所のみ」**に厳選しています。

| 状態 | 表現方式 | 実装仕様（`style.css`） | 専用画像が必要な例外 |
| :--- | :---: | :--- | :--- |
| **通常（Default）** | **基準画像 1枚** | 各 `ui-*.webp` を適用 | — |
| **ホバー（Hover）** | **CSS のみ** | `filter: brightness(1.1)` ＋ メダリオンは `translateY(-4px)` ＋ 金色 `box-shadow` | なし |
| **押下（Active）** | **CSS のみ** | `transform: translateY(1px) scale(0.985)` | なし |
| **無効（Disabled）** | **CSS のみ** | `opacity: 0.48; filter: saturate(0.6)` | なし |
| **ロック（Locked）** | **CSS ＋ バッジ** | `.is-locked` で `opacity: 0.72` ＋ 右上に `R2/R3/R4` ランクバッジ | なし |
| **選択中（Selected）** | **CSS のみ** | 金縁グロー・`outline: 2.5px solid var(--mint)`・背景明度上昇 | **探索現在地のみ** `ui-map-node-current` を専用化 |
| **充填完了／主役強調** | **専用差分 3件のみ** | クラス `.is-full` / `.is-primary` / `.current` で自動切替 | `ui-jewel-slot-active`、`ui-medallion-primary`、`ui-map-node-current` |
| **達成済み（Done）** | **専用印章 1件＋CSS** | ミント縁＋受取済み赤蝋封スタンプ表示 | `ui-wax-seal`（任意） |

---

## 06. UIと文字の完全分離ルール

- **文字焼き込み厳禁**：`ui-title-logo`（タイトルロゴ装飾）を除く **全36部品において、日本語・英数字・記号・アイコン・数値を画像内に一切描かない** こと。
- **可読性コントラスト保証**：
  - 暗紫ベルベット地（`ui-panel-ornate`、`ui-dialog-frame`、`ui-btn-violet`、`ui-hud-capsule`、`ui-gauge-frame`）：文字色 `#fff6ea` / `#fff4d2` に対し WCAG AA（4.5:1以上）を満たすよう、中央文字領域の明度を `#1f122d〜#442958` 範囲に抑え、過度な白飛びハイライトを置かない。
  - 明羊皮紙・蜂蜜ゴールド地（`ui-panel-parchment`、`ui-grimoire-book`、`ui-btn-gold`、`ui-ribbon-banner`）：濃紫茶文字 `#432438` が鮮明に読めるよう、中央文字領域を `#f2d8b0〜#fff6e5` の明るく穏やかな面にする。

---

## 07. 段階導入・差し替え手順（コード改修不要）

`assets.mjs` の `uiComponentIds`、`ui.mjs` の `applyUiComponentSkins()` / `facilityIcon()`、`style.css` の `html.has-ui-*` スキンレイヤーにより、**1部品単位で段階導入**できます。

1. 制作した画像を所定の最終納品解像度・透過 WebP で `/art/final/<アセットID>.webp` に配置する。
2. `/asset-files.mjs` の `installed` 配列に該当の `'<アセットID>'` を追加する。
3. リロードするだけで自動的に `html.has-<アセットID>` が付与され、CSS仮装飾から正式UIグラフィック部品へ切り替わる（未配置部品は現行CSS/SVG装飾がそのまま美しく維持される）。

### 推奨制作ロードマップ（費用対効果順）
1. **第1波（必須・世界観の中核 14件）**：`fg-lab-belljar`, `ui-grimoire-book`, `ui-panel-ornate`, `ui-panel-parchment`, `ui-dialog-frame`, `ui-portrait-frame`, `ui-btn-jewel-cta`, `ui-btn-gold`, `ui-ribbon-banner`, `ui-medallion-disc`, `ui-medallion-primary`, `ui-jewel-slot`, `ui-map-node`, `ui-map-node-current`
2. **第2波（推奨・参考画像密度へ到達 17件）**：`ui-title-logo`, `ui-title-arch`, `ui-rail-frame`, `ui-btn-violet`, `ui-btn-circle`, `ui-hud-capsule`, `ui-gauge-frame`, `ui-jewel-slot-active`, `ui-magic-circle`, `fg-lab-lantern`, `ui-fx-burst`, `ui-icon-map`, `ui-icon-pets`, `ui-icon-repair`, `ui-icon-awaken`, `ui-icon-craft`, `ui-icon-book`
3. **第3波（任意・細部磨き込み 6件）**：`ui-bookmark-tab`, `ui-wax-seal`, `fg-book-props`, `ui-fx-sparkle`, `ui-icon-evolve`, `ui-icon-fusion`
