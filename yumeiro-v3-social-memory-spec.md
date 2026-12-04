# ゆめいろトイラボ Ver.3.0 — 社会関係・記憶・経験仕様書

## 1. 疎グラフ社会関係（`sim/agent-social.mjs`）
個体間関係は全ペア生成ではなく、実際に交流・同行したペアのみを正規化キー `min(uidA, uidB):max(uidA, uidB)` で遅延生成する **Sparse SocialGraph** で保持します。

### エッジデータ構造
- `affinity` (`0..100`): 仲良し度
- `trust` (`0..100`): 安心・信頼度
- `compatibility` (`0..1`): 属性相性・性格調和度から算出される基礎相性
- `interactions`, `sharedPlay`, `sharedRest`, `sharedTrips`, `sharedPhenomena`: 交流実績カウンタ
- `biasAtoB`, `biasBtoA` (`0..15`): わずかな方向性の親しみ差

### 日本語関係ラベル（`deriveRelationLabel`）
`affinity`・`trust`・交流実績から動的に導出:
- `大切な親友` / `頼れる相棒` / `遊び仲間` / `安心できる相手` / `よく一緒にいる仲間` / `仲良くなりかけ` / `顔なじみ`

### マルチエージェント同期セッション
- `startSession({ kind, initiatorUid, partnerUids, anchorX, anchorY, durationSec, simTime })`: 同時セッション上限 (`maxConcurrentSocial=2`)・参加人数上限 (`maxGroupSize=4`)・重複参加抑止 (`isBusy`) を厳格管理。
- `leaveSession(uid)`: 途中割り込み（プレイヤー挨拶・画面遷移等）で残存メンバーが2名未満になった場合、自動的にセッションを終了し相手側も安全に解放します。
- `prune(validUids)`: 存在しない UID を参照するオーファンエッジを自動除去し、総エッジ上限 (`maxTotalSocialEdges=120`) を維持します。

## 2. 構造化エピソード記憶（`sim/agent-memory.mjs`）
各トイメルの記憶は2層構造で保持し、日常の細かな出来事が人生の節目記憶を押し出さない設計です。

- **`important`（保護される大切な思い出、最大16件）**: `awaken`, `first_area`, `area_restored`, `evolve`, `fusion_birth`, `first_friend`, `contest_win`, `rare_phenomenon`, `toy_found`
  - 上限到達時も `awaken`・`fusion_birth` はピン留め保護されます。
- **`recent`（最近の出来事、最大20件）**: 工房での遊び、ティティとの挨拶、お手入れ、探索、現象体験など。
- **重複抑止**: 唯一マイルストーンの重複記録や、連続する同一内容の `recent` 記録を自動スキップ。
- **自然日本語生成 (`formatMemoryText`)**: セーブにはコンパクトな構造化IDのみを保存し、表示時にお世話サロンの「思い出ノート」へ自然な日本語文を生成します。

## 3. 経験集計と Utility 学習バイアス
`experience` に `objects`, `actions`, `areas`, `friends`, `phenomena`, `titiCount` を集計します。
- `experienceBias(expStore, category, key)` は対数飽和曲線で `0..0.14` の範囲に厳密制限し、「よく遊んだオルゴールをまた好んで選ぶ」といった愛着傾向を生み出しつつ、単調ループを防ぎます。
- お世話サロンでは `deriveFavorites` により「好きな行動」「お気に入りの場所」を表示します。

## 4. 進化・夢融合時の記憶継承ルール（`sim/simulation-save.mjs`）
- **進化 (`recordEvolutionInSim`)**: 個体 UID を維持したまま性格・記憶・経験・社会関係を**完全保持**し、`evolve` の大切記憶を追加。
- **夢融合 (`recordFusionBirthInSim`)**: Ver.2.1 の非消費ルールを厳守し、素材元の2体は工房に残留。新個体 UID には独立した性格・記憶（親の名を記す `fusion_birth`）を新規生成し、親個体側にも誕生を見守った記憶を記録します。

---

## 5. Ver.3.0.1 改訂履歴（2026-12-04）— YTL-003 / YTL-004 / YTL-005 対応
- **多軸関係モデル・逓減成長・ペア別ソフト上限（YTL-003）**:
  - エッジに `comfort`（安心感）、`playSynergy`（遊び相性）、`sharedObserve`（共同観察回数）、`recentKinds`（直近交流種別履歴）を追加。
  - ペアの性格調和度・属性相性・共通経験から緩やかなペア別ソフト上限（`computePairSoftCaps`）を算出し、スムーズな逓減成長と直近同種交流のノベルティ減衰（`SOCIAL_CONFIG`）を導入。これにより 10時間〜100時間稼働後も全ペアが `100/100` へ均一化せず、**時間経過による自然減少（Decay）を一切導入せずに**多様な関係プロファイルを維持します。
  - **既存セーブ保護**: Ver.3.0 セーブで既に `100/100` に達していたエッジは移行時に減算せずそのまま保持します。
  - 関係ラベルはヒステリシス付き8段階（`大切な親友`, `信頼できる探索仲間`, `遊び仲間`, `安心できる仲間`, `気の合う仲間`, `よく一緒にいる仲間`, `仲良くなりかけ`, `顔なじみ`）へ拡張。
- **因果チェーン重複加算防止（YTL-003）**:
  - `SocialGraph` に `hasCreditedChain` / `chainId` 重複抑止を導入し、`social:completed` から連鎖した魔法現象で同一ペアへ二重加算される問題および `group[0]`/`group[1]` 配列順バイアスを完全解消しました。
- **永続重要イベント台帳との相互リンク（YTL-004）**:
  - 記憶エントリに `eventId`, `role`, `skill`, `tags` を追加し、`g.sim.events`（Tier 3 永続台帳）と一意ID（`pe_<seed>_<seq>`）で結合。`important` 記憶に `region_skill`・`social_milestone` を追加しました。
- **個別エピソード記憶想起（YTL-005）**:
  - 集計経験バイアス（`experienceBias`）とは独立した `recallContextualMemory(memStore, cand, opts)` を追加し、特定の大切な記憶・直近エピソードが Utility AI 候補評価へ有界ブースト（`<= 0.12`・クールダウン55秒）を与えるようになりました。

