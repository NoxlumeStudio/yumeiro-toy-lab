# ゆめいろトイラボ Ver.3.2 思い出アルバム・セーブ構造仕様書（Stage 28）

## 01. 設計理念

思い出アルバムは「コレクション達成率の圧迫」ではなく、**プレイヤーとその仲間たちが星屑工房とユメリア各地で重ねた暮らしのページを、後から静かに見返せるアルバム**として設計されている。

- **完全読み取り専用ビュー**: `story/memory-album.mjs` の `buildMemoryAlbumView()` は `g` / `g.story` / `g.sim` を一切変更しない。
- **未回収圧迫の排除**: 達成率ゲージ・空の未解放グリッド・未取得シルエットを表示しない。
- **当時の記憶の凍結（Frozen Cast）**: Ver.3.2 の物語をライブ完了した瞬間に、`story-engine.mjs` が `buildCompactAlbumCast()` を生成して `g.story.album` へ保存する。後からトイメルを改名・進化・パーティー入替しても、過去のページは当時の名前・種族・姿のまま回想再生できる。
- **夢融合個体の完全独立**: 夢融合で生まれた新規 `uid` は、融合元ドナーの `uid` とは厳密に分離される。仲間別年表フィルタは参加者配列の `uid` 完全一致のみを参照するため、融合後の新規個体が融合元の過去ページを継承することはない。
- **旧セーブ／Ver.3.1セーブの誠実な復元**: `g.story.eventHistory` や検証済みの `g.story.completed` / `unlockedReplays` / Ver.3.0.2 永続イベントから確かな節目だけを復元し、欠損している過去の詳細を捏造しない。

## 02. カテゴリ構成（9分類）

| ID | 表示名 | 対象 |
| --- | --- | --- |
| `all` | すべて | 全カテゴリの統合表示 |
| `milestone` | 節目 | メインストーリーの主要節目・進化・夢融合 |
| `species` | 種族 | Stage 22：32種トイメルの種族物語 |
| `individual` | 個体 | Stage 23：個体（`uid`）ごとの性格・好み・成長段階物語 |
| `friendship` | 友情 | Stage 24A：実シミュレーション親密度に基づく仲間同士の友情物語 |
| `bond` | きずな | Stage 24B：正式 `pet.bond` に基づくティティとのきずな物語 |
| `daily` | 日常 | Stage 25：星屑工房の日常エピソード |
| `ecology` | 生態系 | Stage 26：6地域の生態系・環境修復・魔法現象物語 |
| `emergent` | 現象・創発 | Stage 27：実永続イベント・因果連鎖から生成された創発物語および魔法現象記録 |

## 03. セーブデータ拡張（`g.story`）

Ver.3.2 では `story/story-save.mjs` の `ensureStoryState(g)` を後方互換拡張し、旧セーブ（Ver.2.x / Ver.3.0.x / Ver.3.1.x）を開いても例外やデータ破壊なしに自動初期化される。

- `pendingQueue`: YTL-018 対応。会話非アクティブ時に保留された待機イベントキューを独立永続化。
- `petStories`: `{ [uid]: { completed: string[], stages: { [trackId]: number } } }` — 個体別物語と多段階トラック進行度（`0 -> 1 -> 2 -> 3`）。
- `pairStories`: `{ [canonicalPairKey]: string[] }` — ペア単位の友情物語完了履歴（`minUid:maxUid` 正規化キー）。
- `dailyCooldowns`: `{ lastGlobalStep, byEvent, byPet, byCategory }` — 日常イベントの連発防止クールダウン台帳。
- `emergentSeen`: `string[]` — 既読済み創発シグネチャ（最大 240 件に上限管理）。
- `album`: `AlbumEntry[]` — 凍結キャスト付き思い出アルバム配列（最大 `MAX_ALBUM_ENTRIES = 240` 件、古い通常日常から優先整理して重要記憶を保全）。
- `albumSeq`: アルバムID採番用単調増加カウンタ。

## 04. 回想再生（`startAlbumReplay`）

1. アルバムカードの「当時の姿で回想する」ボタンを押すと、`ui.mjs` の `storyAlbumReplay` が `storyEngine.startAlbumReplay(entry)` を呼び出す。
2. `storyEngine` は `entry.replayCast`（凍結済みキャスト）をそのまま使用し、`mode: 'replay'` で再生するため、正式ゲーム進行・セーブ状態・クールダウン・アルバム配列を一切変更しない。
3. 再生終了後は元の研究日誌（思い出アルバムタブ）へ安全に復帰する。
