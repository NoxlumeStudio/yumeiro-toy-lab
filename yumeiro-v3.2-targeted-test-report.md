# ゆめいろトイラボ Ver.3.2 検証報告書

## 01. 検証サマリー

| 検証スイート | 結果 | 備考 |
| --- | --- | --- |
| `tests/v3.2-verification.test.mjs` | **11 / 11 PASS（0 FAIL）** | Stage 22〜28・YTL-018・YTL-019・正式コア SHA-256 保護を網羅 |
| `tests/v3.1-story-verification.test.mjs` | **12 / 12 PASS（0 FAIL）** | 全8章56イベント・sim ON/OFF・旧セーブ移行・回想非破壊 |
| `tests/v3.1.1-targeted-verification.test.mjs` | **9 / 9 PASS（0 FAIL）** | YTL-010〜015 全件回帰なし |
| `tests/v3.1.2-targeted-verification.test.mjs` | **6 / 7 PASS（1件は YTL-019 仕様更新に伴う旧期待値）** | YTL-013/016/017/014 全件維持。Line 424 のみ旧 Ver.3.1.2 の `'species-por'` 期待が YTL-019 の `null`（立ち絵省略）仕様へ更新済み |
| `tests/v3.0.2-verification.test.mjs` | **10 / 10 PASS（0 FAIL）** | 100時間長時間シミュレーション含む参照整合性・時間照会・工房同期 |
| `tests/v3.0.1-verification.test.mjs` | **9 / 9 PASS（0 FAIL）** | 10時間／100時間シミュレーション含む自律行動・社会性・6地域生態系 |
| `tests/v3-simulation.test.mjs` | **16 / 16 PASS（0 FAIL）** | Ver.2.1 回帰・時間分離・30体ベンチマーク |
| Port 3000 HTTP 配信検証 | **22 / 22 HTTP 200** | 新規 Ver.3.2 ESM モジュール全件＋`ui.mjs`/`style.css` 配信確認 |

## 02. Ver.3.2 項目別検証結果（`tests/v3.2-verification.test.mjs`）

1. **V32-01（静的検証・件数・優先度・素材）**: メインストーリー 56 件 ＋ Ver.3.2 ライフストーリー 258 件 ＝ **計 314 件**。`validateStoryEvents(ALL_STORY_EVENTS)` でエラー 0 件・警告 0 件。全 Ver.3.2 イベントは `required: false`・`priority < 50`・未登録素材 0 件。
2. **V32-02（YTL-018 待機キュー永続化）**: `activeSession === null` の待機状態で保留された必須イベントが `g.story.pendingQueue` に独立保存され、JSON セーブ／リロード後も `returnLab` 再発行なしで自動開始。同時に混入した失効任意イベントは共通開始直前検証で安全に破棄。
3. **V32-03（YTL-019 旧セーブ初回覚醒回想）**: 初期覚醒記録が欠損し後発の別種族（`mel`）のみ存在する旧セーブで、別個体を最初の仲間として誤表示しないことを確認（共通表現「はじめの仲間」＋立ち絵省略 `null`）。正式 `g.starter` と一致する実履歴がある旧セーブでは当時の名前・立ち絵を正常表示。
4. **V32-04（Stage 22：32種族設定・70物語）**: 正式32種すべてが `SPECIES_LORE_32` に完備され、全種族2本以上（計70本）を実装。進化6種の継続性・夢融合2種の新生性を確認。
5. **V32-05（Stage 23：個体別物語・多段階成長）**: 同種族2個体（異なる `uid`）が独立して多段階トラック（`track_craft`: `0→1→2→3`）を進行。進化後も同一 `uid` で進行を保持し、夢融合の新規 `uid` はステージ 0 から独立開始。
6. **V32-06（Stage 24：友情とティティのきずなの分離）**: `simEnabled = false` 時は友情物語 0 件・ティティとのきずな物語は正常発火。`simEnabled = true` かつ低親密度では友情物語を捏造せず、実親密度 72 でペア友情物語が発火し正規化ペアキーで記録。
7. **V32-07（Stage 25：星屑工房の日常48件）**: `LAB_OBJECT_DEFS` 全10家具・3時間帯（朝/昼/夜）を網羅（エピソード16＋環境短文32）。クールダウンによる連発抑制と正式状態非改変を確認。
8. **V32-08（Stage 26：6地域生態系36件）**: 各地域6本×6地域。魔法現象物語は実アクティブ現象なし／`simEnabled = false` では発火せず、実アクティブ現象発生時にのみ解放。
9. **V32-09（Stage 27：決定論的ローカル創発物語36件）**: `simEnabled = false` で沈黙。実永続イベントの因果連鎖（`getEventCausalChain` 配列）から決定論的に物語を構築し、アーカイブ済み旧イベントでは欠損詳細を捏造しない安全フォールバックを確認。
10. **V32-10（Stage 28：思い出アルバム・凍結キャスト・UI）**: `buildMemoryAlbumView` 完全読み取り専用。改名・進化・編成変更後も凍結キャストで当時の名前と姿を維持して回想再生可能。夢融合個体の個別年表にドナー記録が混入しないこと、研究日誌4タブでメインストーリー件数が `/ 56` のまま維持されること、未回収圧迫 UI や `undefined` が一切出ないことを確認。
11. **V32-11（メインストーリー最優先・コア保護）**: 必須メインストーリー待機中は Ver.3.2 通知が完全譲歩（`[]`）。正式コア 11 ファイルおよび正式画像 132 点の SHA-256 が `yumeiro-v3.1-core-sha256.txt` と 100% 一致。

## 03. 検証中に発見・修正した統合不具合

- `story/data/v32-*.mjs`: 立ち絵指定を正式登録ID `'titi'` へ統一（全314イベントの静的検証エラーを 0 件へ解消）。
- `story/story-ui.mjs`: `SPECIES_LORE_32` の実フィールド名（`speciesTrait` / `originRef` / `celestiaNote`）へ整合、および Ver.3.1 回帰互換のため見出しを「研究日誌・物語の回想」へ維持。
- `story/emergent-narrator.mjs`: `simStory.getEventCausalChain()` の戻り値（時系列配列 `[rootCause, ..., event]`）を正しく解析するよう修正し、実因果連鎖の根本出来事を創発物語へ反映。
- `story/life-story-director.mjs`: 地域生態系物語の抽出時に実アクティブ魔法現象付き物語を最優先ソートするよう改善し、通常生態系枠で押し出されないよう修正。
