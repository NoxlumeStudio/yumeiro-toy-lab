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
| 1 | `ch0_01_grandmothers_letter` | 祖母からの手紙と魔法鍵 | `opening` / `opening` | `stage: 'opening'` → `chainNext: ch0_02` |
| 2 | `ch0_02_workshop_door` | 星屑工房の扉 | `opening,story` / `chain` | `requires: ch0_01` → `chainNext: ch0_03` |
| 3 | `ch0_03_three_sleeping_toys` | 眠る三つの玩具と研究記録 | `opening,story` / `chain` | `requires: ch0_02`（終了後 `choose` 画面へ） |
| 4 | `ch0_04_before_first_repair` | 最初の玩具と研究台 | `tutorial` / `chooseConfirm` | `stage: 'tutorial'`（3種スターター分岐） |
| 5 | `ch0_05_first_awakening` | はじめての目覚め | `lab` / `awaken` | `stage: 'lab'`, `triggerIsStarter: true`（3種個別演出）→ `chainNext: ch0_06` |
| 6 | `ch0_06_workshop_new_life` | 工房に灯る小さな暮らし | `lab,story` / `chain` | `requires: ch0_05` → `chainNext: ch0_07` |
| 7 | `ch0_07_forest_investigation_lead` | こんぺいとうの森の異変 | `lab,story` / `chain` | `requires: ch0_06` |

### 第1章「砂糖花に灯る夢」（6イベント / こんぺいとうの森・`areaId=0`）
| 順序 | eventId | タイトル | 画面 / トリガー | 主条件 / 連鎖 |
|---:|---|---|---|---|
| 1 | `ch1_01_forest_arrival` | こんぺいとうの森へ | `map` / `depart` | `tripArea: 0`, `areaNotDone: 0` |
| 2 | `ch1_02_fading_sugar_light` | しおれた砂糖花と薄暗い小径 | `map` / `move,explore` | `tripArea: 0`, `tripNode` が `gather`/`dark`/`bridge` |
| 3 | `ch1_03_wild_toimel_encounter` | 木陰の野生トイメル | `map` / `explore` | `tripArea: 0`, `tripNode: 'wild'` |
| 4 | `ch1_04_sugar_spring_research` | 砂糖花の泉の手がかり | `map` / `explore` | `tripArea: 0`, 森の地域研究記録取得 |
| 5 | `ch1_05_spring_repair_reserved` | 砂糖花の泉・仮修復の手応え | `map` / `explore` | `tripArea: 0`, `triggerIsGoalRepair: true`（仮予約のみ） |
| 6 | `ch1_06_forest_restored` | 砂糖花に灯る夢 | `lab` / `returnLab` | `justRestoredArea: 0`（通常帰還確定で章完結） |

### 第2章「虹の向こうへ」（6イベント / マシュマロ雲海・`areaId=1`）
| 順序 | eventId | タイトル | 画面 / トリガー | 主条件 / 連鎖 |
|---:|---|---|---|---|
| 1 | `ch2_01_cloud_arrival` | マシュマロ雲海の桟橋 | `map` / `depart` | `tripArea: 1`, `areaNotDone: 1` |
| 2 | `ch2_02_broken_rainbow` | 途切れた虹の下で | `map` / `move,explore` | `tripArea: 1`, `gather`/`bridge`/`wild` |
| 3 | `ch2_03_flight_discovery` | 雲の向こうの羽ばたき | `map` / `explore` | `tripArea: 1`, `bridge`/`wild` 探索 |
| 4 | `ch2_04_tuning_similarity` | 鍵と紡ぎ台の共通点 | `map` / `explore` | `tripArea: 1`, 雲海の地域研究記録 |
| 5 | `ch2_05_loom_repair_reserved` | 虹の紡ぎ台・仮修復の手応え | `map` / `explore` | `tripArea: 1`, `triggerIsGoalRepair: true` |
| 6 | `ch2_06_cloud_restored` | 虹の向こうへ届く風 | `lab` / `returnLab` | `justRestoredArea: 1` |

### 第3章「結晶に眠る記憶」（7イベント / ジュエルクリスタル洞窟・`areaId=2`）
| 順序 | eventId | タイトル | 画面 / トリガー | 主条件 / 連鎖 |
|---:|---|---|---|---|
| 1 | `ch3_01_cavern_arrival` | 青晶の坑口にて | `map` / `depart` | `tripArea: 2`, `areaNotDone: 2` |
| 2 | `ch3_02_silent_crystals` | 沈黙した結晶柱の謎 | `map` / `move,explore` | `tripArea: 2`, `gather`/`wild`/`gate` |
| 3 | `ch3_03_crystal_flow_research` | 光の脈をたどる研究 | `map` / `explore` | `tripArea: 2`, 洞窟の地域研究記録 |
| 4 | `ch3_04_celestia_storage_notes` | セレスティアの保存研究記録 | `map` / `move,explore` | `tripArea: 2`, `gate`/`toy`/`rest` 到達 → `chainNext: ch3_05` |
| 5 | `ch3_05_storage_vs_circulation` | 保存することと、巡ること | `map,story` / `chain` | `requires: ch3_04`（選択肢 `ch3_storage_view`） |
| 6 | `ch3_06_pillar_repair_reserved` | 沈黙の結晶柱・仮修復の手応え | `map` / `explore` | `tripArea: 2`, `triggerIsGoalRepair: true` |
| 7 | `ch3_07_cavern_restored` | 結晶の記憶がめぐるとき | `lab` / `returnLab` | `justRestoredArea: 2` |

### 第4章「ふたつの夢が響く湖」（7イベント / 人魚のソーダ湖・`areaId=3`）
| 順序 | eventId | タイトル | 画面 / トリガー | 主条件 / 連鎖 |
|---:|---|---|---|---|
| 1 | `ch4_01_lake_arrival` | 泡の浜辺の静けさ | `map` / `depart` | `tripArea: 3`, `areaNotDone: 3` |
| 2 | `ch4_02_quiet_waters` | 沈んだ玩具と途切れた歌 | `map` / `move,explore` | `tripArea: 3`, `gather`/`dive`/`wild` |
| 3 | `ch4_03_shell_resonance_study` | 貝殻共鳴の調査 | `map` / `explore` | `tripArea: 3`, 湖の地域研究記録 |
| 4 | `ch4_04_symbiosis_research` | 生命共生研究の芽生え | `map` / `explore` | `tripArea: 3`（Ver.3.0.2友情あり時追加差分あり） |
| 5 | `ch4_05_tuning_trace` | 大規模調律の痕跡 | `map` / `move,explore` | `tripArea: 3`, `toy`/`rest`/`goal` |
| 6 | `ch4_06_stage_repair_reserved` | 貝殻の舞台・仮修復の手応え | `map` / `explore` | `tripArea: 3`, `triggerIsGoalRepair: true` |
| 7 | `ch4_07_lake_restored` | ふたつの夢が響き合う湖 | `lab` / `returnLab` | `justRestoredArea: 3` |

### 第5章「月時計と祖母の手紙」（8イベント / 月うさぎの花園・`areaId=4`）
| 順序 | eventId | タイトル | 画面 / トリガー | 主条件 / 連鎖 |
|---:|---|---|---|---|
| 1 | `ch5_01_garden_arrival` | 月桂樹の門をくぐって | `map` / `depart` | `tripArea: 4`, `areaNotDone: 4` |
| 2 | `ch5_02_moonflowers_and_night` | 月光花と夜の記憶 | `map` / `move,explore` | `tripArea: 4`, `gather`/`gate`/`toy` |
| 3 | `ch5_03_moonclock_structure` | 止まった月時計の構造 | `map` / `explore` | `tripArea: 4`, 花園の地域研究記録 |
| 4 | `ch5_04_celestia_dream_echo` | セレスティアの夢の残響 | `map` / `move,explore` | `tripArea: 4`, `wild`/`goal` 到達 → `chainNext: ch5_05` |
| 5 | `ch5_05_truth_of_great_seal` | 大封夢の真相 | `map,story` / `chain` | `requires: ch5_04`（`event-great-seal` 使用）→ `chainNext: ch5_06` |
| 6 | `ch5_06_titi_conflict` | 守ることと、ほどくことのあいだで | `map,story` / `chain` | `requires: ch5_05`（選択肢 `ch5_conflict`） |
| 7 | `ch5_07_moonclock_repair_reserved` | 月時計・仮修復の手応え | `map` / `explore` | `tripArea: 4`, `triggerIsGoalRepair: true` |
| 8 | `ch5_08_garden_restored` | 月明かりの継承と遊園地への道 | `lab` / `returnLab` | `justRestoredArea: 4` |

### 最終章「忘れられた夢の遊園地」（10イベント / 忘れられた夢の遊園地・`areaId=5`）
| 順序 | eventId | タイトル | 画面 / トリガー | 主条件 / 連鎖 |
|---:|---|---|---|---|
| 1 | `ch6_01_park_arrival` | 色褪せた正門の前で | `map` / `depart` | `tripArea: 5`, `areaNotDone: 5` |
| 2 | `ch6_02_sleeping_attractions` | 眠りについた遊具たち | `map` / `move,explore` | `tripArea: 5`, `gather`/`toy`/`wild` |
| 3 | `ch6_03_ferris_wheel_study` | 止まった観覧車の調査 | `map` / `move` | `tripArea: 5`, `tripNode: 'stage1'` |
| 4 | `ch6_04_ferris_wheel_restored` | 観覧車に灯る送風機 | `map` / `explore` | `tripArea: 5`, `tripNode: 'stage1'` 達成 |
| 5 | `ch6_05_clocktower_investigation` | 記憶の時計塔と鍵穴 | `map` / `move,explore` | `tripArea: 5`, `tripNode: 'stage2'` → `chainNext: ch6_06` |
| 6 | `ch6_06_celestia_final_log` | セレスティア最後の研究記録 | `map,story` / `chain` | `requires: ch6_05` → `chainNext: ch6_07` |
| 7 | `ch6_07_five_regions_synthesis` | 五つの地域が結ぶひとつの答え | `map,story` / `chain` | `requires: ch6_06` → `chainNext: ch6_08` |
| 8 | `ch6_08_titi_final_choice` | 夢をひらく、わたしの選択 | `map,story` / `chain` | `requires: ch6_07`（選択肢 `ch6_final_vow`） |
| 9 | `ch6_09_mainspring_reserved` | 夢の大ぜんまい・循環接続 | `map` / `explore` | `tripArea: 5`, `triggerIsGoalRepair: true` |
| 10 | `ch6_10_world_regeneration_climax` | 世界をつなぐ、ちいさな魔法鍵 | `lab` / `returnLab` | `justRestoredArea: 5` & `justTriggeredEnding: true` → `chainNext: ch7_01` |

### 終章「これから生まれる夢」（5イベント / 再生された遊園地・星屑工房）
| 順序 | eventId | タイトル | 画面 / トリガー | 主条件 / 連鎖 |
|---:|---|---|---|---|
| 1 | `ch7_01_world_regenerated` | めぐり始めた世界の夢 | `lab,story` / `chain` | `requires: ch6_10` → `chainNext: ch7_02` |
| 2 | `ch7_02_memory_montage` | 仲間たちと歩んだ記憶 | `lab,story` / `chain` | `requires: ch7_01`（動的 `memoryMontage`）→ `chainNext: ch7_03` |
| 3 | `ch7_03_restored_park_still` | 光を取り戻した夢の遊園地 | `lab,story` / `chain` | `requires: ch7_02`（公式 `event-ending.webp`）→ `chainNext: ch7_04` |
| 4 | `ch7_04_workshop_journal` | 星屑工房の研究日誌 | `lab,story` / `chain` | `requires: ch7_03` → `chainNext: ch7_05` |
| 5 | `ch7_05_new_dream_era` | 新夢時代の始まり | `lab,story` / `chain` | `requires: ch7_04`（結び「さあ、今日はどんな夢を見つけようか。」） |
