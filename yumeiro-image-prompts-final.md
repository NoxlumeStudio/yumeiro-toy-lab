# ゆめいろトイラボ — 正式画像生成プロンプト集（第二段階 確定版）

本書は、未制作の正式コア画像 **14件** および 第二段階で追加提案した **11件**（計 **25件**）について、そのまま ChatGPT 等の画像生成へ投入できる確定プロンプトをまとめた仕様書です。  
※ 既存配置済みの74件（トイメル32・原型玩具11・素材31）はそのまま再利用するため本書の生成対象外です。

---

## 0. 全画像共通のスタイルアンカー（必ず維持するルール）

- **世界観**：アンティーク玩具 × 魔法工房 × 幻想絵本（非戦闘・穏やかで温かみのあるファンタジー）
- **画風**：繊細な水彩・ガッシュ風の柔らかい塗り、繊細な茶〜濃紫の主線、温かいランタンの黄金光と薄紫・桃色の魔法光、真鍮・ガラス・ベルベット・レース・羊皮紙の豊かな質感
- **キャラクター統一（ティティ・メルレット）**：薄桃〜淡紫がかったふんわりセミロングの巻き髪、紫〜桃色の澄んだ瞳、歯車とリボンが付いたワインレッド／濃紫のベレー帽、クリーム色のフリル袖ブラウスにアンティーク調ベスト・茶金のリボン、ハートの魔法鍵モチーフ
- **厳禁事項（全画像共通）**：**UIボタン、HPバー、コイン、ジェムアイコン、メニュー枠、文字・ロゴ・数字・透かし（watermark）を一切描かないこと**

```text
[Common Style Suffix — append to prompts as needed]
storybook watercolor and gouache fantasy illustration, antique toy workshop aesthetic, warm golden lantern light mixed with soft pastel lavender and rose magic glow, delicate brass filigree, velvet, crystal, lace textures, cohesive gentle palette, NO text, NO UI elements, NO buttons, NO HUD frames, NO numbers, NO watermarks
```

---

## 1. 既存未制作コア画像（14件・すべて必須）

### 1.1 `titi.webp` — ティティ・メルレット（基準立ち絵）
- **仕様**：制作 `1024x1280` → 納品 `768x960`（4:5）／ **背景完全透過** ／ 使用：研究所ホーム立ち絵・フォールバック兼用
- **構図ポイント**：腰上〜太もも上の立ち絵。やや右（画面中央のガラスドーム側）を向いて優しく微笑む。

```text
Solo character portrait (thigh-up / three-quarter standing pose) of Titi Mellette, a gentle teenage apprentice magical toy researcher in an antique fairytale world. Soft wavy pale lavender-pink hair, large sparkling amethyst-violet eyes, wearing a plum-burgundy velvet beret decorated with a tiny brass gear and cream lace ribbon, a puff-sleeve cream blouse, an antique brown-and-gold embroidered corset vest with a rose ribbon bow, holding a small ornate brass heart-shaped magic key gently near her chest. Turning slightly three-quarters to the right with a warm, curious smile. Isolated character on a completely transparent background (alpha channel, no background props, no floor shadow box). Storybook anime-watercolor illustration style with soft painterly shading and crisp clean silhouette. NO text, NO UI, NO frame.
```

---

### 1.2 `scene-title.webp` — タイトル画面背景
- **仕様**：制作 `1920x1080` → 納品 `1280x720`（16:9）／ 透過なし ／ 使用：タイトル画面
- **構図ポイント**：左40%はタイトルロゴ枠用に落ち着いた暗めのベルベット紫空間、右奥に光る大きなステンドグラス窓、右手前に初期トイメル3体が並ぶベルベット掛けテーブル。**キャラやトイメルは描かない**。

```text
Wide 16:9 fairytale illustration of an enchanting antique magical toy workshop at twilight, designed as a game title screen background. On the right half, a grand arched stained-glass window glowing with pastel lavender, rose, and starlight overlooks a distant dreamy castle silhouette, with an empty velvet-draped antique wooden display table in the right foreground bathed in warm golden lantern light (leaving clear space on the tabletop for toy sprites to be overlaid later). On the left third, cozy shadowed wooden shelves filled with softly blurred antique potion bottles, ribbon spools, and brass gears in deep velvety purple tones to provide clean visual space for a title emblem. Floating tiny golden dust motes and soft magical sparkles. NO characters, NO plush toys, NO text, NO logo, NO UI buttons, NO frames.
```

---

### 1.3 `scene-lab.webp` — 研究所ホーム背景
- **仕様**：制作 `1920x1080` → 納品 `1280x720`（16:9）／ 透過なし ／ 使用：研究所ホーム・初期選択
- **構図ポイント**：参考画像1の構図に準拠。中央手前に広いピンク〜ワイン色のクロスを掛けた研究机（中央にガラスドームが乗る空間を空ける）、左奥に木馬や玩具が並ぶ棚、右奥にステンドグラス窓と真鍮の錬金装置・試験管・紫水晶。**ティティ・中央ガラスドーム・手前のぬいぐるみ・UIは描かない**。

```text
Wide 16:9 richly detailed interior of a cozy fairytale antique magical toy workshop (laboratory), painterly storybook anime background art. Foreground: a wide antique wooden workbench draped with dusty-rose embroidered cloth, scattered delicately at the far edges with spools of thread, small brass gears, an open sketchbook, and a magnifying glass, leaving the center and left-center tabletop open and uncluttered for overlaid character and glass bell-jar sprites. Midground left: warm wooden toy shelves holding a vintage rocking horse, pastel hot-air balloon mobile, and glowing glass lanterns. Background right: tall arched pastel stained-glass windows letting in soft sunlit magic sky, beside intricate brass alchemical glassware, glowing lavender crystal clusters, and colorful glass test tubes. Warm golden ambient lighting mixed with dreamy violet highlights. NO human characters, NO central glass dome, NO foreground plush animals, NO UI, NO icons, NO bars, NO text.
```

---

### 1.4 `scene-awaken.webp` — 覚醒の魔法研究台背景
- **仕様**：制作 `1920x1080` → 納品 `1280x720`（16:9）／ 透過なし ／ 使用：覚醒画面・覚醒シネマティック
- **構図ポイント**：参考画像2の構図に準拠。中央やや左に円形のアンティーク真鍮縁・石板の儀式台（上面は暗く滑らかで、後から魔法陣と玩具を合成しやすい）。奥に夜空のステンドグラス窓・吊り下げられた金の三日月と星飾り・天球儀・魔法瓶棚。**魔法陣・宝石スロット・ぬいぐるみ・ティティ・UI枠は描かない**。

```text
Wide 16:9 atmospheric fairytale background of a magical awakening ritual desk inside an antique toy workshop at night. In the center-left foreground, a wide circular antique brass-rimmed ritual pedestal built into a polished wooden workbench, its flat dark-amethyst tabletop surface left clean and unobstructed for an overlaid glowing magic circle and floating toy sprite. Above and behind: hanging golden crescent moon and star ornaments, velvet curtains, tall arched windows glowing with starry twilight blue-violet light, a brass armillary sphere on the right shelf, and glowing potion bottles and leather-bound grimoires lining the left shelves. Deep magical violet and warm candlelight contrast. NO glowing magic circle drawn on the table, NO floating gems, NO characters, NO plush toys, NO UI panels, NO buttons, NO text.
```

---

### 1.5 `scene-book.webp` — 研究図鑑の机背景
- **仕様**：制作 `1920x1080` → 納品 `1280x720`（16:9）／ 透過なし ／ 使用：研究図鑑
- **構図ポイント**：参考画像4の書斎机の雰囲気。真上〜やや斜め俯瞰の深いアンティーク木製デスク。**中央85%には見開き図鑑UIが重なるため本を描かず、落ち着いた暗い木目と温かな光のグラデーションのみ**にし、四隅と左右端にランタン・インク瓶・羽根ペン・ドライフラワー・レースを配置。

```text
Wide 16:9 top-down slightly angled tabletop background of an antique wooden researcher's desk in a magical toy workshop. The large central 80% area of the rich dark mahogany wood desk is completely empty and softly lit so an interactive open grimoire UI can be placed cleanly on top. Only along the far left, far right, and four corners are cozy storybook props: a glowing brass lantern on the far left edge, antique glass inkwells, a cream feather quill, pressed pastel flowers, silk ribbons, tiny brass gears, and sparkling crystal shards along the outer border. Warm candlelight vignette with soft lavender dust sparkles. NO open book in the center, NO paper pages, NO text, NO UI, NO buttons.
```

---

### 1.6 `area-0.webp` — こんぺいとうの森 背景
- **仕様**：制作 `1920x1080` → 納品 `1280x720`（16:9）／ 透過なし ／ 使用：探索・アトラス・図鑑
- **構図ポイント**：参考画像3の雰囲気。左〜中央のマップ経路にノードを重ねるため、柔らかい空気遠近で道筋が自然に見えるパステル幻想森。

```text
Wide 16:9 whimsical storybook fantasy landscape illustration of "Konpeito Forest" (Sugar Candy Crystal Forest), viewed from a gentle elevated scenic map perspective. Pastel lavender, rose, and mint crystal trees shaped like delicate star-candies glowing softly, a sparkling pastel brook winding across mossy clearings, glowing sugar-crystal clusters, tiny lantern posts along a gentle winding path from lower-left toward a luminous ancient dream tree in the upper-right distance. Soft dreamy morning-twilight sky with pastel clouds and floating starlight dust. Balanced medium brightness and soft contrast so map nodes can be overlaid clearly. NO characters, NO map pins, NO dotted lines, NO UI, NO text.
```

---

### 1.7 `area-1.webp` — ふわふわ雲の庭園 背景
- **仕様**：制作 `1920x1080` → 納品 `1280x720`（16:9）／ 透過なし

```text
Wide 16:9 whimsical storybook fantasy landscape of "Fluffy Cloud Garden", viewed from a gentle elevated scenic perspective. Floating islands of soft cotton-candy clouds draped in pastel blooms, delicate white-and-gold wrought-iron garden arches, gentle rainbow-mist bridges connecting terraced cloud meadows, a charming antique windmill on a distant cloud cliff, and a luminous floating cloud fountain in the upper-right sky. Warm peach, sky-blue, and soft lavender sunlit clouds with sparkling pollen. Soft atmospheric depth suitable for overlaying map nodes. NO characters, NO map markers, NO UI, NO text.
```

---

### 1.8 `area-2.webp` — オルゴール時計塔 背景
- **仕様**：制作 `1920x1080` → 納品 `1280x720`（16:9）／ 透過なし

```text
Wide 16:9 enchanting storybook fantasy interior vista of "Music Box Clock Tower", viewed from a gentle elevated wide angle. Graceful winding brass-and-wood spiral walkways weaving around giant ornate golden clockwork gears, glowing glass pendulums, tiny musical cylinder chimes, and tall gothic stained-glass windows letting in twilight indigo and warm amber light. A grand paused antique clock face glimmers gently in the upper-right distance. Warm lantern glow against velvety twilight purple shadows, uncluttered central area for map nodes. NO characters, NO UI, NO map pins, NO text.
```

---

### 1.9 `area-3.webp` — しゃぼん玉の海辺 背景
- **仕様**：制作 `1920x1080` → 納品 `1280x720`（16:9）／ 透過なし

```text
Wide 16:9 dreamy storybook fantasy coastal vista of "Soap Bubble Seaside", viewed from a gentle elevated scenic perspective. Pearlescent pastel-pink sandy coves, crystal-clear turquoise and lavender tide pools reflecting twilight stars, giant iridescent soap bubbles floating lazily over gentle waves, an antique shell-and-coral archway on the shoreline, and a luminous crystal mermaid colonnade glowing softly in the upper-right distance. Soft watercolor harmony and calm contrast suitable for map overlay. NO characters, NO UI, NO map pins, NO text.
```

---

### 1.10 `area-4.webp` — ガラスの花園と人形館 背景
- **仕様**：制作 `1920x1080` → 納品 `1280x720`（16:9）／ 透過なし

```text
Wide 16:9 enchanting storybook fantasy vista of "Glass Flower Garden and Dollhouse Pavilion", viewed from a gentle elevated scenic perspective. A luminous Victorian crystal-glass conservatory filled with delicate translucent glass roses and glowing prism blooms, winding lace-bordered stone paths leading past antique mirrors and rose trellises toward a miniature fairytale porcelain-and-gold dollhouse mansion glowing softly in the upper-right distance. Pastel rose, crystal blue, and warm antique gold lighting. Calm depth for map overlay. NO characters, NO UI, NO map pins, NO text.
```

---

### 1.11 `area-5.webp` — 星くずの遊園地 背景
- **仕様**：制作 `1920x1080` → 納品 `1280x720`（16:9）／ 透過なし

```text
Wide 16:9 magical storybook fantasy nightscape of "Stardust Amusement Park", viewed from a gentle elevated scenic perspective. Under a vast dreamy indigo-violet Milky Way sky, an antique golden Ferris wheel, a pastel-and-brass fairytale carousel, striped velvet pavilions, glowing starlight garland paths, and a luminous central fountain plaza awakening with gentle golden stardust in the upper-right distance. Nostalgic warm lantern glow blended with pastel starlight, clean readability for overlaid map nodes. NO characters, NO UI, NO map pins, NO text.
```

---

### 1.12 `event-opening.webp` — プロローグ挿絵（ひみつの研究所）
- **仕様**：制作 `1920x1080` → 納品 `1280x720`（16:9）／ 透過なし ／ 使用：プロローグ全画面
- **構図ポイント**：下部30%に台詞枠が重なるため、ティティと机の上の3つの玩具を上〜中段に美しく収める。

```text
Wide 16:9 emotional fairytale storybook event CG illustration. Under a starry twilight sky, teenage apprentice researcher Titi Mellette (pale lavender-pink wavy hair, plum velvet beret with small brass gear, antique cream-and-brown outfit) gently opens the ornate wooden door of an inherited magical toy workshop, holding a warmly glowing brass heart-shaped magic key. Soft amber lantern light spills out from the cozy room onto her amazed, gentle face. In the midground on a velvet workbench rest three sleeping antique plush toys (a white rabbit, a wind-up puppy, and a lavender music-box bear) bathed in faint stardust. Keep the bottom 28% darker and calm (wooden floor/foreground shadow) for dialogue box readability. NO text, NO speech bubbles, NO UI.
```

---

### 1.13 `event-discovery.webp` — 探索発見イベント挿絵
- **仕様**：制作 `1600x900` → 納品 `1024x576`（16:9）／ 透過なし ／ 使用：発見ダイアログ横長枠（中央縦55%安全帯）

```text
Wide 16:9 magical storybook event illustration centered horizontally in the middle band. An ornate antique velvet-and-brass treasure chest resting on mossy starlight stones gently opens, releasing a warm swirling ribbon of golden sparkles, pastel lavender stardust, tiny floating crystal shards, and soft rose petals into a dreamy twilight glade. High visual clarity in the center 55% vertical strip so it crops gracefully into a wide modal banner. NO characters, NO text, NO UI.
```

---

### 1.14 `event-ending.webp` — エンディング挿絵（夢の循環が戻った遊園地）
- **仕様**：制作 `1920x1080` → 納品 `1280x720`（16:9）／ 透過なし ／ 使用：エンディング祝福ダイアログ

```text
Wide 16:9 heartwarming fairytale finale storybook illustration. In the restored Stardust Amusement Park glowing warmly beneath a radiant pastel Milky Way, Titi Mellette (pale lavender-pink wavy hair, plum beret with brass gear, smiling joyfully with tears of happiness) stands in the center surrounded by adorable glowing fairytale plush companions (a pastel star-rabbit, a winged wind-up cloud puppy, and a lavender music-box bear) as ribbons of golden dreamlight rise into the sky around a sparkling antique carousel and Ferris wheel. Keep Titi and her companions framed nicely in the central 60% vertical band. NO text, NO UI, NO credits.
```

---

## 2. 第二段階 追加提案画像（11件：必須2／推奨5／任意4）

### 2.1 `titi-icon.webp` — ティティ顔アイコン（HUD用）【必須】
- **仕様**：`512x512`（1:1）／ 透過あり（または柔らかな淡紫ボケ）／ 正円トリミング前提

```text
Square 1:1 close-up head-and-shoulders character icon portrait of Titi Mellette, centered with 15% safety margin for circular badge cropping. Pale lavender-pink wavy hair, sparkling violet eyes, wearing her plum velvet beret with brass gear and lace ribbon, resting her chin lightly on her hand with a bright, warm smile. Clear readable facial features and crisp warm lighting designed to stay legible even at 48x48px. Transparent background (or soft dreamy lavender bokeh). Storybook anime watercolor style. NO circular border, NO frame, NO UI, NO text.
```

---

### 2.2 `titi-smile.webp` — ティティ笑顔・喜び差分【必須】
- **仕様**：制作 `1024x1280` → 納品 `768x960`（4:5）／ **背景完全透過**

```text
Solo character portrait (thigh-up / three-quarter pose) of Titi Mellette in the exact same art style, proportions, and outfit as titi.webp (pale lavender-pink wavy hair, plum beret with brass gear and lace ribbon, cream puff-sleeve blouse, brown-and-gold embroidered corset vest with rose bow). Expression variant: eyes sparkling with excitement and wonder, cheeks softly blushing, cupping her cheeks joyfully with both hands as she watches a toy awaken with magic light illuminating her face from the right. Completely transparent background. NO background objects, NO text, NO UI.
```

---

### 2.3 `fg-lab-lantern.webp` — 研究所前景・真鍮ランタンと机縁【推奨】
- **仕様**：制作 `1024x1024` → 納品 `640x640`（1:1）／ **背景完全透過** ／ 左下隅専用

```text
Square 1:1 transparent foreground depth overlay prop anchored strictly to the bottom-left corner, leaving the upper and right 60% completely empty and transparent. Features an ornate glowing antique brass oil lantern with warm golden candlelight, the corner edge of stacked leather-bound antique books, and a tiny softly blurred rose crystal jar in the immediate bottom-left foreground. Slight painterly depth-of-field softness to frame a magical toy workshop scene. Completely transparent background. NO text, NO UI.
```

---

### 2.4 `fg-lab-belljar.webp` — 研究所中央・ガラスドーム＆真鍮台座【推奨】
- **仕様**：制作 `1024x1024` → 納品 `640x640`（1:1）／ **背景およびドーム内部クリア透過**

```text
Square 1:1 standalone ornate fairytale glass bell-jar display cloche on an intricate antique brass pedestal base, completely isolated on a transparent background. The dome interior MUST be crystal clear and transparent (alpha transparency) with only delicate white-and-pastel-lavender glass rim highlights, subtle glossy reflection streaks along the curved edges, a brass finial knob at the top, and an ornate gold-and-brass circular pedestal base embedded with small lavender and sky-blue gems at the bottom. Designed so a plush toy sprite can be placed visibly inside. NO toy inside the dome, NO background, NO text, NO UI.
```

---

### 2.5 `scene-expedition-atlas.webp` — 探索アトラス・夢の世界地図背景【推奨】
- **仕様**：制作 `1920x1080` → 納品 `1280x720`（16:9）／ 透過なし

```text
Wide 16:9 antique fairytale parchment world atlas background texture. Aged warm sepia-lavender parchment decorated with delicate golden celestial constellations, an ornate brass compass rose near the corner, subtle illustrated borders of clouds, gentle waves, and fairytale hills in muted low-contrast tones so regional cards can sit cleanly on top. NO place names, NO letters, NO numbers, NO UI buttons.
```

---

### 2.6 `scene-contest.webp` — コンテスト発表会ステージ背景【推奨】
- **仕様**：制作 `1920x1080` → 納品 `1280x720`（16:9）／ 透過なし

```text
Wide 16:9 fairytale antique recital theater stage background. Draped plum-and-rose velvet curtains trimmed with golden tassels on the sides, a warm chandelier glowing overhead, pastel rose garlands, and soft stardust spotlights illuminating a polished wooden stage. Gentle atmospheric softness and calm mid-dark tones suitable as a backdrop behind UI stage cards. NO characters, NO toys, NO text, NO UI.
```

---

### 2.7 `ui-magic-circle.webp` — 高精細アンティーク魔法陣【推奨】
- **仕様**：制作 `1024x1024` → 納品 `768x768`（1:1）／ **背景完全透過**

```text
Square 1:1 top-down flat perfectly symmetrical circular arcane magic circle isolated on a completely transparent background (leaving 5% margin around the outer edge). Intricate glowing golden brass filigree rings, delicate crescent moons, tiny clockwork gear motifs, eight-pointed stars, and soft pastel lavender-and-rose luminous energy trails. Pure symbolic fairytale geometry with NO readable letters, NO real alphabets, NO numbers, NO dark background rectangle.
```

---

### 2.8 `titi-explore.webp` — ティティ探索姿（ケープ＆ランタン）【任意】
- **仕様**：制作 `1024x1280` → 納品 `768x960`（4:5）／ **背景完全透過**

```text
Solo character portrait (thigh-up, slim vertical silhouette) of Titi Mellette dressed for gentle fairytale exploration, facing slightly right toward a map. Same pale lavender-pink wavy hair, sparkling violet eyes, and plum velvet beret with brass gear, now wearing a cozy lace-trimmed plum travel capelet over her cream antique blouse and holding up a small glowing brass explorer's lantern with a cheerful curious expression. Completely transparent background. NO background scenery, NO text, NO UI.
```

---

### 2.9 `fg-book-props.webp` — 研究図鑑・机周りの前景小物【任意】
- **仕様**：制作 `1920x1080` → 納品 `1280x720`（16:9）／ **中央88%を完全透過**

```text
Wide 16:9 transparent border-only foreground prop overlay for an open grimoire screen. The entire central 88% rectangle MUST be completely empty and 100% transparent (alpha = 0). Only the outer left, right, and bottom corners contain delicate storybook desk accents: the soft glowing rim of a brass lantern at bottom-left, a tiny pastel crystal snowglobe and feather quill tip at bottom-right, and gentle pressed petals peeking from the top corners. NO open book, NO paper, NO text, NO UI.
```

---

### 2.10 `scene-care.webp` — トイメル交流サロン背景【任意】
- **仕様**：制作 `1920x1080` → 納品 `1280x720`（16:9）／ 透過なし

```text
Wide 16:9 warm fairytale sunlit toy care salon interior inside an antique workshop. Soft pastel lace curtains, plush velvet cushions on a cozy window seat, an antique wooden tea tray with pastel teacups and ribbon baskets, soft warm morning sunlight and gentle lavender dust motes. Calm low-contrast atmospheric backdrop for care UI. NO characters, NO toys, NO text, NO UI.
```

---

### 2.11 `scene-workbench.webp` — アンティーク修復・調合作業台背景【任意】
- **仕様**：制作 `1920x1080` → 納品 `1280x720`（16:9）／ 透過なし

```text
Wide 16:9 cozy antique artisan's repair and alchemy workbench backdrop. Warm dark wood table surface, neatly arranged vintage brass repair tools, pastel thread spools, delicate glass vials of glowing stardust, pressed flowers, and soft golden lamp glow. Calm low-contrast atmospheric background for crafting and repair cards. NO characters, NO text, NO UI.
```
