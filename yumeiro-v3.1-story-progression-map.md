# ゆめいろトイラボ Ver.3.1 ストーリー進行・トリガー対応マップ

## 01. 進行設計の原則

1. **正式ゲーム進行との完全同期**: 各章の解放・進行中・完結ステータスは `story/story-chapters.mjs` の `getChapterStatus(g, chapterId)` により `g.stage`・`g.done`・`game.openArea(g, areaId)` から算出する。
2. **仮修復と正式修復の厳格な分離**:
   - 探索中の修復ノード実行（`game.exploreAction` → `result.goal === true` / `g.trip.goal === true`）では「仮修復予約イベント」のみを再生する。
   - **通常帰還確定**（`game.returnLab(g, false)` → `result.newGoal === true`）の時点でのみ、地域再生の章完結イベントおよび次章導入イベントを発火させる。
   - 行動力切れや強制帰還（`forced === true`）で仮修復が取り消された場合は章完結イベントを発火させず、次回通常帰還時に正しく再生する。
3. **オープニング・エンディング二重表示防止**:
   - 新規開始時は `ch0_01` → `ch0_02` → `ch0_03` を連続再生し、完了時に `ui.mjs` の `onComplete` で `g.stage` を正式に `choose` へ進めるため、従来の簡易テキストオープニングと二重再生されない。
   - 遊園地修復の通常帰還時（`result.ending === true`）は `ch6_10` → `ch7_01` → `ch7_02` → `ch7_03` → `ch7_04` → `ch7_05` を連続再生し、従来の簡易エンディングモーダルとは重複させない。

---

## 02. 全8章・全56イベント トリガーマッピング

### 序章「ちいさな鍵と眠る玩具」（7イベント / 星屑工房）
| 順序 | eventId | タイトル | 画面 / トリガー | 主条件 / 連鎖 |
|---:|---|---|---|---|
| 1 | `ch0_01_grandmothers_letter` | 祖母の手紙とハートの鍵 | `opening` / `opening` | `stage: 'opening'`（選択肢 `ch0_visit_motive`）→ `chainNext: ch0_02` |
| 2 | `ch0_02_workshop_door` | 星屑工房の扉 | `opening,story` / `chain` | `requires: ch0_01` → `chainNext: ch0_03` |
| 3 | `ch0_03_three_sleeping_toys` | 眠る三つの玩具と研究記録 | `opening,story` / `chain` | `requires: ch0_02`（終了後 `choose` 画面へ） |
| 4 | `ch0_04_before_first_repair` | 最初の玩具と研究台 | `tutorial` / `chooseConfirm` | `stage: 'tutorial'`（3種スターター分岐） |
| 5 | `ch0_05_first_awakening` | はじめての目覚め | `lab,awaken` / `awaken` | `justAwakenedStarter: true`（3種個別演出）→ `chainNext: ch0_06` |
| 6 | `ch0_06_workshop_new_life` | 星屑工房のあたらしい暮らし | `lab,story` / `chain` | `requires: ch0_05` → `chainNext: ch0_07` |
| 7 | `ch0_07_forest_investigation_lead` | こんぺいとうの森への手掛かり | `lab,story` / `chain` | `requires: ch0_06` |

### 第1章「砂糖花に灯る夢」（6イベント / こんぺいとうの森・`areaId=0`）
| 順序 | eventId | タイトル | 画面 / トリガー | 主条件 / 連鎖 |
|---:|---|---|---|---|
| 1 | `ch1_01_forest_arrival` | 砂糖花の森へ | `map` / `depart` | `tripArea: 0`, `areaNotDone: 0` |
| 2 | `ch1_02_fading_sugar_light` | 弱まった夢の光 | `map` / `explore` | `tripArea: 0`, `tripAt` が `gather`/`dark`/`bridge` または森研究（暫定含む）（選択肢 `ch1_wilt_hypothesis`） |
| 3 | `ch1_03_wild_toimel_encounter` | 森で暮らす野生の仲間 | `map` / `explore` | `tripArea: 0`, `tripAt: 'wild'` / 野生観察 / 森生態研究（暫定含む） |
| 4 | `ch1_04_sugar_spring_research` | 砂糖花の泉の異常 | `map` / `explore,move` | `tripArea: 0`, `tripAt: 'goal'` または森全研究（暫定含む） |
| 5 | `ch1_05_spring_repair_reserved` | 泉に灯るちいさな兆し | `map` / `explore` | `tripArea: 0`, `justRepairedProvisional: true`（仮予約・実修復担当個体参照） |
| 6 | `ch1_06_forest_restored` | 砂糖花に灯る夢 | `lab` / `returnLab` | `justRestoredArea: 0`（通常帰還確定で章完結） |

### 第2章「虹の向こうへ」（6イベント / マシュマロ雲海・`areaId=1`）
| 順序 | eventId | タイトル | 画面 / トリガー | 主条件 / 連鎖 |
|---:|---|---|---|---|
| 1 | `ch2_01_cloud_arrival` | 雲の桟橋にて | `map` / `depart` | `tripArea: 1`, `areaNotDone: 1` |
| 2 | `ch2_02_broken_rainbow` | 途切れた風の道 | `map` / `explore` | `tripArea: 1`, `gather`/`bridge`/`wild` または雲海風研究（暫定含む） |
| 3 | `ch2_03_flight_discovery` | 翼がひらく景色 | `map` / `explore` | `tripArea: 1`, 雲海風研究（暫定含む）または `partyHasSkill: '飛行'`（選択肢 `ch2_freedom_thought`） |
| 4 | `ch2_04_tuning_similarity` | 虹の紡ぎ台と工房の技術 | `map` / `explore,move` | `tripArea: 1`, `tripAt: 'goal'` または雲海虹研究（暫定含む） |
| 5 | `ch2_05_loom_repair_reserved` | 紡がれ始めた光の糸 | `map` / `explore` | `tripArea: 1`, `justRepairedProvisional: true`（仮予約・実修復担当個体参照） |
| 6 | `ch2_06_cloud_restored` | 虹の向こうへ届く風 | `lab` / `returnLab` | `justRestoredArea: 1` |

### 第3章「結晶に眠る記憶」（7イベント / ジュエルクリスタル洞窟・`areaId=2`）
| 順序 | eventId | タイトル | 画面 / トリガー | 主条件 / 連鎖 |
|---:|---|---|---|---|
| 1 | `ch3_01_cavern_arrival` | 青晶の坑口にて | `map` / `depart` | `tripArea: 2`, `areaNotDone: 2` |
| 2 | `ch3_02_silent_crystals` | 光を閉ざした結晶 | `map` / `explore` | `tripArea: 2`, `gather`/`wild`/`gate` または結晶構造研究（暫定含む） |
| 3 | `ch3_03_crystal_flow_research` | 結晶構造と魔力経路 | `map` / `explore` | `tripArea: 2`, 魔力経路研究または洞窟全研究（暫定含む） |
| 4 | `ch3_04_celestia_storage_notes` | セレスティアの保存研究記録 | `map` / `explore,move` | `tripArea: 2`, `toy`/`goal` または結晶構造研究（暫定含む） |
| 5 | `ch3_05_storage_vs_circulation` | 保存することと、めぐること | `map` / `explore,move` | `tripArea: 2`, `tripAt: 'goal'` または洞窟全研究（暫定含む）（選択肢 `ch3_storage_view`） |
| 6 | `ch3_06_pillar_repair_reserved` | 結晶柱に返る脈動 | `map` / `explore` | `tripArea: 2`, `justRepairedProvisional: true`（仮予約・実修復担当個体参照） |
| 7 | `ch3_07_cavern_restored` | ガラス玉みたいな輝き | `lab` / `returnLab` | `justRestoredArea: 2` |

### 第4章「ふたつの夢が響く湖」（7イベント / 人魚のソーダ湖・`areaId=3`）
| 順序 | eventId | タイトル | 画面 / トリガー | 主条件 / 連鎖 |
|---:|---|---|---|---|
| 1 | `ch4_01_lake_arrival` | 泡の浜辺の静けさ | `map` / `depart` | `tripArea: 3`, `areaNotDone: 3` |
| 2 | `ch4_02_quiet_waters` | 水中の機構と途切れた旋律 | `map` / `explore` | `tripArea: 3`, `gather`/`dive`/`wild` または湖水深研究（暫定含む） |
| 3 | `ch4_03_shell_resonance_study` | 貝殻が伝える共鳴 | `map` / `explore` | `tripArea: 3`, 貝殻共鳴研究（暫定含む）または `tripAt: 'wild'` |
| 4 | `ch4_04_symbiosis_research` | 生命共生研究のはじまり | `map` / `explore,move` | `tripArea: 3`, 湖全研究（暫定含む）または `tripAt: 'goal'`（Ver.3.0.2実友情あり時、実個体名・関係名を表示） |
| 5 | `ch4_05_tuning_trace` | 大規模調律の痕跡 | `map` / `explore,move` | `tripArea: 3`, `requires: ch4_04_symbiosis_research` |
| 6 | `ch4_06_stage_repair_reserved` | よみがえる水辺の和音 | `map` / `explore` | `tripArea: 3`, `justRepairedProvisional: true`（仮予約・実修復担当個体参照） |
| 7 | `ch4_07_lake_restored` | 湖ぜんぶの合唱 | `lab` / `returnLab` | `justRestoredArea: 3` |

### 第5章「月時計と祖母の手紙」（8イベント / 月うさぎの花園・`areaId=4`）
| 順序 | eventId | タイトル | 画面 / トリガー | 主条件 / 連鎖 |
|---:|---|---|---|---|
| 1 | `ch5_01_garden_arrival` | 月桂樹の門をくぐって | `map` / `depart` | `tripArea: 4`, `areaNotDone: 4` |
| 2 | `ch5_02_moonflowers_and_night` | 月光花と夜の記憶 | `map` / `explore` | `tripArea: 4`, `gather`/`gate`/`wild` または `phaseIs: 2` |
| 3 | `ch5_03_moonclock_structure` | 止まった月時計の構造 | `map` / `explore,move` | `tripArea: 4`, 月時計研究（暫定含む）または `tripAt: 'goal'` |
| 4 | `ch5_04_celestia_dream_echo` | 月光に浮かぶ夢の残響 | `map` / `explore` | `tripArea: 4`, 夜の夢研究または花園全研究（暫定含む）→ `chainNext: ch5_05` |
| 5 | `ch5_05_truth_of_great_seal` | 大封夢の真相 | `map,story` / `chain` | `requires: ch5_04`（`event-great-seal` 使用）→ `chainNext: ch5_06` |
| 6 | `ch5_06_titi_conflict` | 守りたい気持ちと、ひらく勇気 | `map,story` / `chain` | `requires: ch5_05`（選択肢 `ch5_titi_reflection`） |
| 7 | `ch5_07_moonclock_repair_reserved` | 動き出した月の針 | `map` / `explore` | `tripArea: 4`, `justRepairedProvisional: true`（仮予約・実修復担当個体参照） |
| 8 | `ch5_08_garden_restored` | 鍵と同じ光、最後の目的地 | `lab` / `returnLab` | `justRestoredArea: 4` |

### 最終章「忘れられた夢の遊園地」（10イベント / 忘れられた夢の遊園地・`areaId=5`）
| 順序 | eventId | タイトル | 画面 / トリガー | 主条件 / 連鎖 |
|---:|---|---|---|---|
| 1 | `ch6_01_park_arrival` | 色褪せた正門の前で | `map` / `depart` | `tripArea: 5`, `areaNotDone: 5` |
| 2 | `ch6_02_sleeping_attractions` | 静かに眠る遊具たち | `map` / `explore` | `tripArea: 5`, `tripAt` が `gather`/`toy`/`wild` |
| 3 | `ch6_03_ferris_wheel_study` | 第一段階・止まった観覧車の調査 | `map` / `explore,move` | `tripArea: 5`, `tripAt: 'stage1'` または大型機構研究（暫定含む） |
| 4 | `ch6_04_ferris_wheel_restored` | 回り始めた観覧車と接続経路 | `map` / `explore` | `tripArea: 5`, `tripCleared: 'stage1'` |
| 5 | `ch6_05_clocktower_investigation` | 第二段階・記憶の時計塔 | `map` / `explore,move` | `tripArea: 5`, `tripAt: 'stage2'` または記憶記録研究（暫定含む） |
| 6 | `ch6_06_celestia_final_log` | セレスティア最後の研究記録 | `map` / `explore` | `tripArea: 5`, `tripCleared: 'stage2'` または記憶記録研究（暫定含む）→ `chainNext: ch6_07` |
| 7 | `ch6_07_five_regions_synthesis` | 五つの地域がつないだ答え | `map,story` / `chain` | `requires: ch6_06` |
| 8 | `ch6_08_titi_final_choice` | 第三段階・夢の大ぜんまいの前で | `map` / `explore,move` | `tripArea: 5`, `tripAt: 'goal'` または循環構造研究（暫定含む）（選択肢 `ch6_final_vow`） |
| 9 | `ch6_09_mainspring_reserved` | 回り始める夢の大ぜんまい | `map` / `explore` | `tripArea: 5`, `justRepairedProvisional: true`（仮予約・実修復担当個体参照） |
| 10 | `ch6_10_world_regeneration_climax` | 世界再生・六つの夢の循環 | `lab` / `returnLab` | `justClearedEnding: true` → `chainNext: ch7_01` |

### 終章「これから生まれる夢」（5イベント / 再生された遊園地・星屑工房）
| 順序 | eventId | タイトル | 画面 / トリガー | 主条件 / 連鎖 |
|---:|---|---|---|---|
| 1 | `ch7_01_world_regenerated` | めぐり始めた世界 | `lab,story` / `chain` | `requires: ch6_10` → `chainNext: ch7_02` |
| 2 | `ch7_02_memory_montage` | わたしたちの思い出の軌跡 | `lab,story` / `chain` | `requires: ch7_01`（動的 `memoryMontage`：実友情・アクティブ/アーカイブ魔法現象対応、回想時は履歴整合）→ `chainNext: ch7_03` |
| 3 | `ch7_03_restored_park_still` | 夢が帰る場所 | `lab,story` / `chain` | `requires: ch7_02`（公式 `event-ending.webp`）→ `chainNext: ch7_04` |
| 4 | `ch7_04_workshop_journal` | 星屑工房とあたらしい研究日誌 | `lab,story` / `chain` | `requires: ch7_03` → `chainNext: ch7_05` |
| 5 | `ch7_05_new_dream_era` | これから生まれる夢 | `lab,story` / `chain` | `requires: ch7_04`（結び「さあ、今日はどんな夢を見つけようか。」） |

---

## 03. メインストーリー全選択肢一覧（全6箇所・Ver.3.1.1 実装一致確認済み）

| 章 | eventId | choiceKey | 選択肢ID | 結果フラグ | 正式進行への影響 |
|---|---|---|---|---|---|
| 序章 | `ch0_01_grandmothers_letter` | `ch0_visit_motive` | `stories` / `repair` | `prologueMotive` | なし（演出差分のみ・合流） |
| 第1章 | `ch1_02_fading_sugar_light` | `ch1_wilt_hypothesis` | `flow` / `balance` | `ch1Hypothesis` | なし（演出差分のみ・合流） |
| 第2章 | `ch2_03_flight_discovery` | `ch2_freedom_thought` | `trust` / `together` | `ch2FreedomView` | なし（演出差分のみ・合流） |
| 第3章 | `ch3_05_storage_vs_circulation` | `ch3_storage_view` | `preserve` / `circulate` | `ch3StorageView` | なし（演出差分のみ・合流） |
| 第5章 | `ch5_06_titi_conflict` | `ch5_titi_reflection` | `empathy` / `forward` | `ch5Reflection` | なし（演出差分のみ・合流） |
| 最終章 | `ch6_08_titi_final_choice` | `ch6_final_vow` | `connect` / `entrust` | `ch6FinalVow` | なし（演出差分のみ・単一エンディング合流） |
