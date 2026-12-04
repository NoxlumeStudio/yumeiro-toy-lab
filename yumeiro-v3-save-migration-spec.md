# ゆめいろトイラボ Ver.3.0 — セーブスキーマ・移行・サイズ予算仕様書

## 1. Ver.2.1 互換設計（`sim/simulation-save.mjs`）
Ver.2.1 の `game.mjs`（`VERSION = 3`, `game.decode`）は一切変更していません。Ver.3.0 の永続状態はセーブオブジェクトのトップレベル追加プロパティ **`g.sim`** に完全格納され、`game.decode()` を無傷で通過します。バックアップのエクスポート/インポートは `backupVersion: 4` を発行しつつ、旧 `backupVersion` (`1`, `2`, `3`) のインポートも引き続き受け入れます。

### `g.sim` データスキーマ
```json
{
  "simVersion": 1,
  "seed": 123456789,
  "migratedFromV2": false,
  "pets": {
    "<uid>": {
      "personality": { "curiosity": 0.62, "...": "..." },
      "needs": { "rest": 80, "...": "..." },
      "memory": { "important": [], "recent": [] },
      "experience": { "objects": {}, "actions": {}, "areas": {}, "friends": {}, "phenomena": {}, "titiCount": 0 }
    }
  },
  "social": {
    "<minUid>:<maxUid>": {
      "a": 1, "b": 2, "affinity": 18.5, "trust": 16.0, "compatibility": 0.72,
      "interactions": 4, "sharedPlay": 2, "sharedRest": 0, "sharedTrips": 1, "sharedPhenomena": 1,
      "biasAtoB": 2.4, "biasBtoA": 1.6, "lastTick": 5, "lastKind": "play"
    }
  },
  "ecology": [ /* 6地域分の生態スナップショット */ ]
}
```

## 2. Ver.2.1 → Ver.3.0 冪等移行ルール（`ensureSimState`）
- 既存 Ver.2.1 セーブ（`g.sim` 未存在）を読み込んだ場合、`migratedFromV2: true` を設定し、所持中全トイメルへ決定論的な性格・初期欲求・空の記憶ストアを生成します。
- **過去記憶の捏造禁止**: 移行済み個体には未記録の過去の思い出を一切捏造しません（`important: []`, `recent: []` で開始し、移行後の実際の体験のみを記録）。
- **生態系の現在状態整合**: 既に修復済みの地域 (`g.done`) は最初から修復後バランス（`restored: true`）で初期化されます。
- **冪等性**: `ensureSimState(g)` を何度呼び出しても既存データは破壊・重複されず、完全に同一の正規化状態を保ちます。
- **孤立データ整理**: 存在しない `uid` を参照する `g.sim.pets` エントリや `g.sim.social` エッジは自動クリーンアップされます。

## 3. セーブサイズ予算制御（`enforceSaveSizeBudget`）
- 目標上限: `SIM_LIMITS.maxSimSaveBytes = 180_000` バイト（約 180 KB）
- 個別上限: `maxImportantMemories = 16`, `maxRecentMemories = 20`, `maxExperienceEntries = 16`, `maxTotalSocialEdges = 120`
- 万一上限を超えた場合は、`important` 記憶や個体性格を保護したまま、古い `recent` 記憶および低スコアの社会エッジから段階的にトリムします。
- 実測ベンチマーク（30体・各20件記憶・経験蓄積あり）: `sim` 部 **`117,028 B`**、セーブ全体 **`122,062 B`**（予算比 65% 未満で十分な余裕を確認済み）。

---

## 4. Ver.3.0.1 改訂履歴（2026-12-04）— `simVersion: 2` スキーマ拡張・互換移行
- **スキーマバージョン更新 (`SIM_VERSION = 2`)**:
  - `g.sim.events`: Tier 3 永続重要イベント台帳 `{ seq, items: PersistentEvent[] }`（最大 `120` 件、重要度 `5` のマイルストーンを保護）。
  - `g.sim.rotation`: 控えトイメル工房参加状態 `{ pinnedUids, showCounts, lastShownAt, turnSeq }`（最大固定枠 `4`、`g.party` とは完全分離）。
  - `g.sim.social[key]`: `comfort`, `playSynergy`, `sharedObserve`, `recentKinds` フィールドを追加。
  - `g.sim.ecology[i]`: `observedSkillInteractions` 配列を追加。
- **Ver.2.1 → Ver.3.0.1 移行保証**:
  - `g.sim` 未存在の旧セーブは `simVersion: 2` へ冪等移行し、記憶・永続イベントは一切捏造せず空配列から開始します。
- **Ver.3.0 (`simVersion: 1`) → Ver.3.0.1 (`simVersion: 2`) 移行保証**:
  - 既存の `affinity` / `trust`（`100/100` を含む）を減算・破壊せずそのまま保持しつつ、欠落した新フィールド（`events`, `rotation`, `comfort`, `playSynergy`, `observedSkillInteractions`）のみ安全に補完します。
  - エクスポートファイル名を `yumeiro-toy-lab-save-v3.0.1.json` へ更新（旧バージョンのインポート互換は完全維持）。
  - 30体規模セーブベンチマーク（`T13`）: `sim` 部 **`148,082 B`**、セーブ全体 **`153,116 B`**（180 KB 予算内・平均ステップ **`0.165 ms`**）。

