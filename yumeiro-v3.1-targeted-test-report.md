# ゆめいろトイラボ Ver.3.1 検証・回帰テスト報告書

## 01. 検証スコープと実施区分（透明性宣言）

本報告書は、Node.js 環境上で実際に実行した自動検証・回帰テストの結果と、環境制約上未実施の項目を明確に区別して記録する。

| 検証区分 | 状態 | 詳細 |
|---|---|---|
| 自動検証・回帰テスト（Node.js 22.23.5） | **実施済み・全47件合格（0件失敗）** | Ver.3.1新規12件＋Ver.3.0回帰16件＋Ver.3.0.1回帰9件＋Ver.3.0.2回帰10件（詳細ログ：`yumeiro-v3.1-test-log.txt`） |
| 構文検証（`npm run build` / `npm run lint`） | **実施済み・エラー0件** | `story/*.mjs`・`story/data/*.mjs`・`story/samples/*.mjs`・既存全`.mjs` 検証 |
| ローカルHTTP配信確認（`localhost:3000`） | **実施済み** | `/` および `/story/*.mjs`・`/sim/*.mjs` の HTTP 200 応答確認 |
| 実ブラウザ目視・クリック通し確認（PC / 実機モバイル） | **未実施（環境制約）** | ヘッドレスNode環境のため実ブラウザ描画・タッチ実機での目視確認はユーザー側レビュー待ち |
| 人手による文芸・演出最終推敲 | **未実施（レビュー待ち）** | 自動台本（`yumeiro-v3.1-main-story-full-script.md`）による人間レビューを想定 |
| GitHub Pages への公開反映（`git push`） | **未実施（ローカル作業範囲外）** | 本リポジトリ外の本番リモートへは未プッシュ |

---

## 02. 自動テスト結果サマリ（計47/47件 PASS）

### 2.1 Ver.3.1 ストーリーエンジン＆メインストーリー検証（`tests/v3.1-story-verification.test.mjs`：12/12 PASS）
| # | テスト項目 | 結果 | 主な確認内容 |
|---:|---|---|---|
| 01 | 静的データ検証＆登録隔離 | PASS | 全56イベント＋Ver.3.2開発サンプル6件のID・章・地域・ノード・研究・種族・能力・素材・条件・ジャンプ先・仮テキスト禁止パターンを全検出しエラー0件。開発サンプルが `MAIN_STORY_EVENTS` に未混入であることを確認。 |
| 02 | エンジン単体検証 | PASS | 状態機械、選択肢記録と分岐、未選択選択肢でのスキップ自動停止、オート/早送りトグル、バックログ蓄積、二重起動防止、未知条件キーの安全 `false` 返却を確認。 |
| 03-por | スターター「ポルル」序章通し | PASS | 開幕3連→選択→修復前（`ch0_04`）→正式修復・覚醒→個別目覚め演出（`ch0_05`〜`ch0_07`）→研究所到着、ペット重複ゼロを確認。 |
| 03-pap | スターター「パピュロン」序章通し | PASS | 同上（パピュロン固有テキスト分岐を確認）。 |
| 03-mel | スターター「メロロ」序章通し | PASS | 同上（メロロ固有テキスト分岐を確認）。 |
| 04 | 全8章通しプレイ（`simEnabled = true`） | PASS | 全6地域を正式 `game.mjs` APIで攻略。第1章の強制帰還による仮修復取消で章完結が誤発火しないことを確認後、通常帰還で全56/56イベント・全8章・全7研究記録アーカイブ・エンディングモンタージュ・クリア後継続操作（育成/工作/出発）まで完走。`sim.story.getEventIntegrityReport().totalBrokenRefsCount === 0`。 |
| 05 | 全8章通しプレイ（`simEnabled = false`） | PASS | 生命シミュレーションOFFでも全56/56イベント・全8章・エンディングモンタージュ（正式進行アンカーによる安全フォールバック）まで完走。 |
| 06 | 配役解決エッジケース | PASS | 進化済みスターター（`por`→`pors`）の `history[0]` 追跡、スターター非パーティ時、パーティ2番手（非リーダー）の能力所持者優先、未設定変数の `undefined`/`null` 非漏洩を確認。 |
| 07 | 回想モード副作用ゼロ不変条件 | PASS | 選択肢付きイベントを含む6イベントの回想再生および途中終了（`exitReplay`）前後で `JSON.stringify(g)` が1バイトも変化しないことを確認。 |
| 08 | 会話途中セーブ＆安全再開 | PASS | `ch0_01` 途中で `game.decode(JSON.stringify(g))` 往復後、`resumeSavedSession()` が同一 `stepId` から欠損・重複なく再開し完走することを確認。 |
| 09 | 旧セーブ移行テスト | PASS | `v2.1-legacy-save.json` / `v3.0.1-story-ready-save.json` / `v3.0.2-verified-story-save.json` / `v3.0.2-legacy-broken-refs-save.json` / 新規作成 `save-v3.0.2-cleared-legacy.json` で、正式データ不変・未読を既読偽装しない・回想のみ解放・冪等性・研究所での誤発火抑止・研究日誌描画を確認。 |
| 10 | 素材フォールバック・132公式保護・Ver.3.2サンプル実行 | PASS | `art/final/` の132公式 `.webp` 枚数＆変更なし確認、新規9点（必須4/推奨4/任意1）の全フォールバック動作、Ver.3.2開発サンプルのエンジン非改変実行を確認。 |

### 2.2 既存バージョン回帰テスト（計35/35 PASS）
- `tests/v3-simulation.test.mjs`: **16/16 PASS**（Ver.2.1マスター＆132公式素材不変、決定論、30体ベンチマーク、HTTP 200配信確認含む）
- `tests/v3.0.1-verification.test.mjs`（`SKIP_LONG=1 WRITE_ARTIFACTS=0`）: **9/9 PASS**（YTL-001〜007回帰ゼロ）
- `tests/v3.0.2-verification.test.mjs`（`SKIP_LONG=1 WRITE_ARTIFACTS=0`）: **10/10 PASS**（YTL-004 100時間360,000秒シミュレーション参照切れ0件、YTL-008時間照会、YTL-009実UI自動交代DOM同期すべて回帰ゼロ）

---

## 03. 検証中に検出・修正した不具合

1. **`ui.mjs` タイプライタータイマーのDOM破棄後ガード不足**: `tests/v3.0.1-verification.test.mjs` のモックDOM終了直後に非同期タイマーが `document.hidden` を参照して `TypeError` を起こしたため、`scheduleAuto` および `storyTypeTimer` に `typeof document === 'undefined'` ガードを追加し、再実行で例外ゼロを確認済み。
2. **`ui.mjs` 初期 `fitStage()` での TDZ 予防**: `storyEngine` 宣言順序を整理し、初期化時参照エラーを未然防止済み。

---

## 04. 生成したテスト用セーブフィクスチャ（`tests/fixtures/v3.1-saves/`）

- `save-v3.0.2-cleared-legacy.json`: 全6地域修復済みの Ver.3.0.2 移行試験用セーブ（`g.story` なし）
- `save-v3.1-mid-dialogue.json`: 序章 `ch0_01` 会話途中で `activeSession` を保持した Ver.3.1 セーブ
- `save-v3.1-completed-ending.json`: 全8章・全56イベント・全7研究記録アーカイブ・思い出モンタージュ完了済みの Ver.3.1 クリア後セーブ
