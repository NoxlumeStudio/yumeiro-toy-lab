# ゆめいろトイラボ — UIグラフィック部品 画像生成プロンプト集（確定版）

本書は、`yumeiro-ui-components-final.csv` および `yumeiro-ui-components-layout-final.md` と **アセットID・ファイル名・解像度・スライス構造を完全一致** させた、全 **37件** のUIグラフィック部品専用プロンプト集です。

---

## 0. UIグラフィック部品 共通制作ルール（生成前に必ず確認）

1. **共通質感アンカー**：立体的なアンティークゴールドの真鍮彫金（平面的な黄色単線は不可）、繊細な草花と星のスクロール装飾、透明感あるファセット宝石、手漉き羊皮紙、深紫ベルベット、柔らかな魔法の光。
2. **9スライス／3スライス対称性の厳守**：伸縮対象（パネル枠・ボタン・リボン・カプセル・ゲージ・タブ）は、**必ず完全左右対称（パネル枠は上下左右対称）**とし、曲線装飾は四隅または左右両端の保護スライス領域内だけに収めること。中央伸縮帯は真っ直ぐ均一に描くこと。
3. **完全透過＆文字厳禁**：全37件とも背景は完全透明（WebPアルファ透過）。`ui-title-logo` を除く全36件で**文字・数字・矢印・アイコン・メニュー中身を一切描かない**こと。

---

## 1. 必須 UIグラフィック部品（14件 — 最優先制作）

### 1.1 `ui-panel-ornate.webp` — 共通オーナメント装飾パネル枠【必須・9スライス】
- **制作 / 納品**：`1024×1024` → `256×256`（1:1・透過）｜**スライス**：四辺 `64px` (`fill`)
- **用途**：全画面の主要オーナメントパネル・日誌・台詞枠・カード枠

```text
Symmetrical 1:1 9-slice fantasy game UI panel frame isolated on a completely transparent background. Ornate sculpted antique brass-gold filigree corners with tiny stars and delicate scroll carvings confined strictly to the outer 25% corners, straight uniform golden bevel rails along the middle of all four edges so they stretch seamlessly, and a smooth deep royal plum-violet velvet interior (#28183b to #3e2752) with subtle soft inner vignette. Painterly storybook jewelry craftsmanship, NO text, NO icons, NO asymmetric ornaments, centered perfectly.
```

---

### 1.2 `ui-panel-parchment.webp` — 羊皮紙ノート・メモ装飾枠【必須・9スライス】
- **制作 / 納品**：`1024×1024` → `256×256`（1:1・透過）｜**スライス**：四辺 `56px` (`fill`)
- **用途**：研究所メモカード・研究課題ノートカード

```text
Symmetrical 1:1 9-slice antique parchment note panel for a fairytale RPG UI on a transparent background. Warm creamy aged parchment paper interior (#fff5e2 to #efd6ae) kept clean and bright for dark ink text legibility, framed by subtle stitched sepia borders and delicate antique brass book-corner clasps strictly within the outer 22% corners. Straight uniform edges for clean 9-slice stretching. Soft storybook watercolor craft, NO text, NO writing, NO stains in the center.
```

---

### 1.3 `ui-dialog-frame.webp` — モーダルダイアログ重厚金細工枠【必須・9スライス】
- **制作 / 納品**：`1024×1024` → `320×320`（1:1・透過）｜**スライス**：四辺 `72px` (`fill`)
- **用途**：出発準備・発見イベント・覚醒結果・設定等の全モーダル

```text
Symmetrical 1:1 9-slice ornate modal dialog frame for an antique fairytale game UI on a transparent background. Richly sculpted dimensional antique-gold filigree corners accented with tiny pastel amethyst and rose cabochon gems within the outer 22% corners, clean double-bevel straight gold borders along edge centers for seamless stretching, and a dark velvety plum interior (#29183c to #402854). High-craft jewelry texture, NO text, NO close button, NO icons.
```

---

### 1.4 `ui-grimoire-book.webp` — 見開きアンティーク魔導書ベース【必須・固定16:9】
- **制作 / 納品**：`1920×1080` → `1280×720`（16:9・透過）｜**表示**：`888×439px`
- **用途**：研究図鑑フルステージ見開き本体

```text
Top-down symmetrical open antique leather-bound fairytale grimoire book isolated on a completely transparent background (16:9 canvas, book filling 96% width and height). Deep burgundy-brown leather cover edges peeking out with ornate antique brass corner brackets, thick stacked gilt-edged pages, natural soft crease shadow down the exact vertical center spine (48%-52%), and two wide clean bright cream parchment pages (#fff6e5 to #ebd1a8) with only delicate faint gold hairline corner flourishes so game UI portraits and sticker grids can be overlaid crisply. NO text, NO letters, NO illustrations on pages, NO tabs, NO desk background.
```

---

### 1.5 `ui-portrait-frame.webp` — 円形プロフィール真鍮額縁【必須・固定1:1】
- **制作 / 納品**：`512×512` → `256×256`（1:1・透過・中央径76%完全透明）
- **用途**：研究所・探索・プロローグ・覚醒のティティ丸アイコン前景リング

```text
1:1 standalone circular antique-gold fairytale portrait ring frame on a completely transparent background, with the inner circular 76% completely empty and transparent (alpha 0) so a character avatar sits cleanly underneath. Sculpted dimensional brass filigree border with tiny star studs and a delicate pearl-and-amethyst clasp accent at the bottom edge. Painterly jewelry metal shading, NO face inside, NO background fill, NO text.
```

---

### 1.6 `ui-btn-jewel-cta.webp` — 宝石ジュエル大型CTAボタン【必須・横3スライス】
- **制作 / 納品**：`1024×256` → `512×128`（4:1・透過）｜**スライス**：左右 `96px` (`fill`)
- **用途**：覚醒実行・タイトル主CTA・進化・夢融合・探索移動

```text
Wide 4:1 horizontal 3-slice fairytale jewel CTA button frame isolated on a transparent background. Ornate sculpted antique-gold filigree endcaps with tiny pointed star clasps strictly within the left 19% and right 19%, framing a luminous faceted pastel gold-and-rose-violet crystal pill bar across the middle 62% with uniform horizontal sheen so it stretches cleanly without distortion. Rich painterly gem translucency and brass bevels, NO text, NO icons, NO center emblem.
```

---

### 1.7 `ui-btn-gold.webp` — 横長アンティークゴールド標準ボタン【必須・3スライス】
- **制作 / 納品**：`1024×256` → `384×96`（4:1・透過）｜**スライス**：上下 `28px`・左右 `72px` (`fill`)
- **用途**：全画面の主要決定ボタン（`.btn.primary`）

```text
Wide 4:1 horizontal 3-slice antique gold fantasy UI button isolated on a transparent background. Warm luminous honey-gold enameled center surface (#fde5b4 to #df9f64) with clean bright bevel for crisp dark-plum text legibility, framed by sculpted antique brass scroll endcaps confined within the outer 18% left and right edges so the center stretches smoothly. Painterly game UI finish, NO text, NO symbols.
```

---

### 1.8 `ui-ribbon-banner.webp` — 羊皮紙＆真鍮リボンラベル帯【必須・横3スライス】
- **制作 / 納品**：`1024×308` → `320×96`（10:3・透過）｜**スライス**：上下 `16px`・左右 `64px` (`fill`)
- **用途**：下部メダリオン施設名・プロローグ話者名リボン

```text
Wide 10:3 horizontal 3-slice fairytale parchment ribbon banner isolated on a transparent background. Swallowtail folded ribbon ends confined cleanly to the left 20% and right 20%, with a straight flat creamy parchment center strip (#fff4df to #e8c696) edged with delicate antique gold trim so it stretches horizontally without bending text. Soft watercolor shading, NO text, NO letters.
```

---

### 1.9 `ui-medallion-disc.webp` — 下部ドック施設メダリオン台座（通常）【必須・固定1:1】
- **制作 / 納品**：`512×512` → `256×256`（1:1・透過）｜**表示**：`60×60px`

```text
1:1 standalone circular antique-gold fantasy medallion button socket isolated on a transparent background. Ornate sculpted golden brass ring with a tiny five-pointed star crest at the top 12-o'clock position and delicate filigree curls along the rim, surrounding a smooth glowing twilight-violet enamel center disc (#8d60a8 to #3a2250) left completely blank so a facility icon can be placed cleanly on top. Storybook craft shading, NO icon inside, NO ribbon, NO text.
```

---

### 1.10 `ui-medallion-primary.webp` — 下部ドック主役メダリオン台座（探索強調）【必須・固定1:1】
- **制作 / 納品**：`512×512` → `256×256`（1:1・透過）｜**表示**：`66×66px`

```text
1:1 standalone circular hero antique-gold fantasy medallion button socket isolated on a transparent background. Matching the craft style of ui-medallion-disc but upgraded for the primary action: double-bevel sunlit champagne-gold filigree rim with a radiant star crest at the top, surrounding a warm luminous peach-rose and golden-amber enamel disc (#ffefc0 to #cc7386) left completely blank inside for an overlaid icon. NO icon inside, NO ribbon, NO text.
```

---

### 1.11 `ui-jewel-slot.webp` — 覚醒・六角宝石素材スロット（通常）【必須・固定1:1】
- **制作 / 納品**：`512×512` → `256×256`（1:1・透過）｜**表示**：`66×66px`

```text
1:1 standalone faceted hexagonal magic crystal material slot isolated on a completely transparent background. Intricate antique brass-gold hexagonal bezel frame holding a translucent faceted twilight-amethyst crystal plate (#7d599e to #37204d) with crisp gem edge highlights and a clean calm center so an overlaid material icon remains clearly visible. Inspired by fairytale alchemy jewel sockets, NO material inside, NO numbers, NO text.
```

---

### 1.12 `ui-map-node.webp` — 探索マップ地点ノード台座（通常）【必須・固定1:1】
- **制作 / 納品**：`512×512` → `192×192`（1:1・透過）｜**表示**：`38×38px`

```text
1:1 small circular fairytale map node medallion socket isolated on a transparent background, designed to stay crisp at 38x38px. Sculpted antique brass rim with four tiny compass-point studs at top, bottom, left, and right, framing a clean smooth deep-plum enamel center (#684682 to #2c1a40) with subtle gem sheen. NO inner icon, NO pin tail, NO text.
```

---

### 1.13 `ui-map-node-current.webp` — 探索マップ現在地ノード台座（黄金発光）【必須・固定1:1】
- **制作 / 納品**：`512×512` → `192×192`（1:1・透過）｜**表示**：`42×42px`

```text
1:1 luminous active map node medallion isolated on a transparent background, designed for 42x42px current-location emphasis. Radiant golden brass compass-star filigree rim with soft golden magic halo, framing a bright warm champagne-gold and rose pearl center (#fff2c2 to #e89f7b) left clean for a dark icon overlay. NO inner icon, NO text.
```

---

### 1.14 `fg-lab-belljar.webp` — 研究所中央・ガラスドーム＆真鍮宝石台座前景【必須・固定1:1】
- **制作 / 納品**：`1024×1024` → `640×640`（1:1・透過・ドーム内部クリア透過）｜**表示**：`212×226px`
- ※ `yumeiro-asset-spec-visual-final.csv` と同一アセットID。

```text
1:1 standalone ornate fairytale glass bell-jar cloche on a richly sculpted antique brass pedestal base, isolated on a completely transparent background. The glass dome interior MUST remain crystal-clear transparent (near 0% alpha) with only delicate white and pastel-lavender specular rim reflections, a rounded glass finial knob at the top, and an intricate golden brass circular base embedded with small amethyst and sky-blue gems at the bottom. Designed to overlay directly in front of a plush toy sprite. NO toy inside, NO background, NO text.
```

---

## 2. 推奨 UIグラフィック部品（17件 — 参考画像水準の工芸密度へ到達）

### 2.1 `ui-title-logo.webp` — タイトルロゴ装飾プレート【推奨・16:9】
- **制作 / 納品**：`1280×720` → `640×360`（16:9・透過）｜**表示**：`288×126px`

```text
16:9 storybook fantasy game title emblem logo ornament isolated on a completely transparent background. Delicate antique gold filigree ribbon flourishes, tiny crescent moon, brass clockwork gear, and a small heart-shaped magic key framing an elegant gold-and-cream fairytale title centerpiece reading ゆめいろトイラボ in refined classic Japanese serif calligraphy with warm pearl-gold bevel and deep plum drop-shadow outline. Clean alpha edges, NO background box, NO buttons.
```

### 2.2 `ui-rail-frame.webp` — 研究所左縦レール真鍮ベルベット枠【推奨・9スライス】
- **制作 / 納品**：`512×1024` → `160×320`（1:2・透過）｜**スライス**：上下 `48px`・左右 `40px`

```text
Vertical 1:2 9-slice ornate antique-gold and plum-velvet sidebar rail frame isolated on a transparent background. Delicate sculpted brass scroll crowns strictly within the top 15% and bottom 15%, straight slender golden double-bevel vertical rails along the left and right sides for clean vertical stretching, and a calm dark plum velvet center (#241536 to #3b2450). Inspired by luxury fairytale HUD rails, NO icons, NO buttons, NO text.
```

### 2.3 `ui-title-arch.webp` — タイトル画面アーチ型装飾額縁【推奨・固定4:5】
- **制作 / 納品**：`1024×1280` → `512×640`（4:5・透過）｜**表示**：`356×404px`

```text
Vertical 4:5 arched gothic-fairytale antique gold UI frame isolated on a transparent background. Graceful pointed-dome arch top crowned with delicate brass filigree scrollwork and tiny stars, double-molded golden border framing a translucent deep twilight-plum velvet panel (#231336 at 90% opacity) left smooth and clean inside for title logo and menu buttons. NO text, NO logo, NO buttons.
```

### 2.4 `ui-btn-violet.webp` — 横長ベルベット紫・魔法ボタン【推奨・3スライス】
- **制作 / 納品**：`1024×256` → `384×96`（4:1・透過）｜**スライス**：上下 `28px`・左右 `72px`

```text
Wide 4:1 horizontal 3-slice amethyst-violet and antique-brass fantasy UI button isolated on a transparent background. Smooth satin royal-violet center (#75468b to #3b2252) with soft magical inner sheen for crisp cream-white text legibility, framed by delicate sculpted brass endcaps strictly within the left 18% and right 18% edges for seamless stretching. NO text, NO icons.
```

### 2.5 `ui-btn-circle.webp` — 円形真鍮ユーティリティボタン台座【推奨・固定1:1】
- **制作 / 納品**：`512×512` → `128×128`（1:1・透過）｜**表示**：`36×36px`

```text
1:1 small circular antique-brass utility button socket isolated on a transparent background, optimized for 36x36px display. Sculpted dimensional golden brass ring with subtle top-left specular gleam framing a smooth dark-amethyst enamel center (#6a467d to #341f48) left completely blank for an overlaid white-gold icon. NO gear, NO arrow, NO text.
```

### 2.6 `ui-hud-capsule.webp` — 上部HUDステータスカプセル枠【推奨・横3スライス】
- **制作 / 納品**：`1024×256` → `384×96`（4:1・透過）｜**スライス**：上下 `16px`・左右 `64px`

```text
Wide 4:1 horizontal 3-slice slim antique-brass HUD status capsule bar isolated on a transparent background. Rounded brass-filigree endcaps confined to the outer 16% left and right edges, framing a dark translucent plum-glass center strip (#3a234e to #20132e) for crisp golden-white numbers and labels. NO gems, NO plus icons, NO numbers, NO text.
```

### 2.7 `ui-gauge-frame.webp` — ランク・行動力オーナメントゲージ枠【推奨・横3スライス】
- **制作 / 納品**：`1024×192` → `512×96`（16:3・透過）｜**スライス**：上下 `18px`・左右 `68px`

```text
Wide 16:3 horizontal 3-slice fairytale HUD gauge plate frame isolated on a transparent background. Ornate antique-gold beveled frame with subtle decorative brass flourishes confined strictly to the left 13% and right 13% ends (with a gentle ornamental pointed-crest tip on the right), framing a smooth dark plum-violet velvet interior (#3a244c to #1f122d) where dynamic rank labels and progress bars are overlaid. NO progress fill, NO numbers, NO text.
```

### 2.8 `ui-jewel-slot-active.webp` — 覚醒・六角宝石素材スロット（充填発光差分）【推奨・固定1:1】
- **制作 / 納品**：`512×512` → `256×256`（1:1・透過）｜**表示**：`66×66px`

```text
1:1 illuminated active state of a faceted hexagonal magic crystal material slot on a transparent background, matching the exact hexagonal silhouette and proportions of ui-jewel-slot. Glowing radiant white-gold brass filigree bezel with soft golden-rose outer aura and a luminous pastel pink-and-champagne crystal interior (#fff2cb to #f2a9cf) bursting gently with magic energy while keeping the center clean for an overlaid material icon. NO material inside, NO numbers, NO text.
```

### 2.9 `ui-magic-circle.webp` — 高精細アンティーク魔法陣（透過）【推奨・固定1:1】
- **制作 / 納品**：`1024×1024` → `768×768`（1:1・透過）｜**表示**：`162〜360px`（CSS回転）

```text
1:1 top-down perfectly symmetrical circular fairytale magic circle isolated on a completely transparent background (5% outer margin so rotation never clips). Intricate glowing golden-brass filigree concentric rings, delicate crescent moons, tiny clockwork gear motifs, eight-pointed stars, and soft pastel lavender-and-rose luminous energy trails. Pure symbolic geometry with NO readable letters, NO alphabets, NO numbers, NO dark background.
```

### 2.10 `fg-lab-lantern.webp` — 研究所前景・温かな真鍮ランタンと机縁【推奨・固定1:1】
- **制作 / 納品**：`1024×1024` → `640×640`（1:1・透過・右上60%完全透明）｜**表示**：`240×220px`

```text
1:1 transparent foreground depth overlay anchored strictly to the bottom-left corner, leaving the upper and right 60% completely empty and transparent. Ornate glowing antique brass oil lantern with warm golden candlelight, corner edge of stacked leather-bound antique books, and a tiny softly blurred rose crystal jar in the immediate bottom-left foreground for painterly 3-layer workshop depth. NO text, NO UI.
```

### 2.11 `ui-fx-burst.webp` — 魔法光バーストエフェクト【推奨・固定1:1】
- **制作 / 納品**：`1024×1024` → `512×512`（1:1・透過・外周完全フェード）｜**表示**：`440×440px`

```text
1:1 magical radial starburst light flare effect isolated on a completely transparent background, fading smoothly to 0% alpha well before the edges so no square boundary ever appears. Soft glowing warm cream-white core radiating delicate pastel rose, lavender, and golden stardust rays with tiny floating four-pointed diamond sparkles. Fairytale awakening magic VFX, NO text, NO frame.
```

### 2.12 施設メダリオン用 絵画調アイコン（推奨6件 — 各 `512×512` → `192×192`・透過）

- **`ui-icon-map.webp`（探索）**
```text
1:1 painted fairytale game UI icon of a charming rolled antique parchment adventure map with a tiny golden brass compass resting on it, isolated on a completely transparent background with 12% margin. Soft storybook watercolor-gouache shading, warm legible silhouette designed to read crisply at 42x42px inside a circular medallion. NO circular frame, NO background, NO text.
```

- **`ui-icon-pets.webp`（トイメル）**
```text
1:1 painted fairytale game UI icon of an adorable miniature antique cream-beige plush teddy bear wearing a soft pastel pink ribbon bow, isolated on a completely transparent background with 12% margin. Warm storybook watercolor-gouache style, clean silhouette legible at 38x38px. NO circular border, NO background, NO text.
```

- **`ui-icon-repair.webp`（玩具修復）**
```text
1:1 painted fairytale game UI icon of a miniature antique artisan craft hammer crossed with an ornate golden brass clockwork gear, isolated on a completely transparent background with 12% margin. Soft watercolor-gouache illustration style, clear bold silhouette legible at 38x38px. NO circular border, NO background, NO text.
```

- **`ui-icon-awaken.webp`（覚醒）**
```text
1:1 painted fairytale game UI icon of a glowing pastel lavender-and-gold celestial star magic crest paired with a tiny ornate golden heart key, isolated on a completely transparent background with 12% margin. Soft luminous storybook watercolor style, crisp silhouette at 38x38px. NO circular border, NO background, NO text.
```

- **`ui-icon-craft.webp`（素材加工）**
```text
1:1 painted fairytale game UI icon of a round antique glass alchemy flask sealed with a cork stopper and filled with glowing pastel rose-pink sparkling potion, isolated on a completely transparent background with 12% margin. Storybook watercolor-gouache craft, crisp silhouette at 38x38px. NO circular border, NO background, NO text.
```

- **`ui-icon-book.webp`（研究図鑑）**
```text
1:1 painted fairytale game UI icon of a thick antique plum-violet leather-bound encyclopedia grimoire embossed with a delicate golden butterfly emblem and brass corner clasps, isolated on a completely transparent background with 12% margin. Storybook watercolor style, crisp silhouette at 38x38px. NO circular border, NO background, NO text.
```

---

## 3. 任意 UIグラフィック部品（6件 — 細部磨き込み用）

### 3.1 `ui-bookmark-tab.webp` — 研究図鑑しおりタブ【任意・3スライス】
- **制作 / 納品**：`512×256` → `192×96`（2:1・透過）｜**スライス**：上 `20px`・左右 `36px`・下 `0px`

```text
Wide 2:1 3-slice fairytale fabric bookmark tab UI shape isolated on a transparent background. Softly rounded top corners with delicate antique gold thread edging, flat open bottom edge, smooth rich plum-lavender silk interior (#5a3870 to #3c2350) for overlaid tab labels. NO text, NO icons.
```

### 3.2 `ui-wax-seal.webp` — 研究課題達成済み赤蝋封スタンプ【任意・固定1:1】
- **制作 / 納品**：`512×512` → `192×192`（1:1・透過）｜**表示**：`38×38px`

```text
1:1 vintage fairytale rose-crimson wax seal stamp isolated on a completely transparent background. Organic melted circular wax rim with subtle gold-dusted rim highlights and a delicate embossed four-pointed star emblem in the recessed center. Painterly craft texture, NO letters, NO text.
```

### 3.3 `fg-book-props.webp` — 研究図鑑・机周りの前景小物【任意・固定16:9】
- **制作 / 納品**：`1920×1080` → `1280×720`（16:9・透過・中央88%完全透明）

```text
Wide 16:9 border-only transparent foreground desk prop overlay for an open grimoire screen. The entire central 88% rectangle MUST be completely empty and 100% transparent (alpha 0). Only the outermost corners show delicate cozy workshop accents: warm brass lantern rim at bottom-left, feather quill tip and tiny crystal snowglobe at bottom-right, and soft pressed pastel petals peeking from top corners. NO open book, NO paper, NO text, NO UI.
```

### 3.4 `ui-fx-sparkle.webp` — 星屑・光粒スプライト【任意・固定1:1】
- **制作 / 納品**：`256×256` → `128×128`（1:1・透過）｜**表示**：`18×18px`

```text
1:1 single delicate glowing four-pointed fairytale diamond sparkle star isolated on a completely transparent background, soft warm cream-white core with gentle pastel rose-gold radial glow fading completely to 0% alpha before the edges. NO box, NO dark background, NO text.
```

### 3.5 `ui-icon-evolve.webp` — 施設アイコン：進化【任意・固定1:1】
- **制作 / 納品**：`512×512` → `192×192`（1:1・透過）｜**表示**：`38×38px`

```text
1:1 painted fairytale game UI icon of a pair of delicate pearlescent angel wings cradling a tiny sparkling antique-gold star crown, isolated on a completely transparent background with 12% margin. Soft storybook watercolor-gouache style, clean silhouette legible at 38x38px. NO circular border, NO background, NO text.
```

### 3.6 `ui-icon-fusion.webp` — 施設アイコン：夢融合【任意・固定1:1】
- **制作 / 納品**：`512×512` → `192×192`（1:1・透過）｜**表示**：`38×38px`

```text
1:1 painted fairytale game UI icon of two intertwined faceted pastel rose and sky-blue dream crystals encircled by a delicate golden magic ribbon halo, isolated on a completely transparent background with 12% margin. Soft storybook watercolor style, crisp silhouette at 38x38px. NO circular border, NO background, NO text.
```
