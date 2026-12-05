---
description: docs/features/_template.md から新規 feature の spec.md を生成する
argument-hint: <feature-slug> [feature-code]
allowed-tools: Read, Write, Edit, Bash(ls:*)
---

# /spec-new

引数で渡された feature について、`docs/features/_template.md` を雛形として spec.md を生成する。
SDD ワークフローの起点となるコマンド。

## 引数

- `$1` (必須): feature-slug — ケバブケース（例: `comment-system`）
- `$2` (任意): feature-code — 2〜4 文字の英大文字（例: `CM`）。省略時は slug から自動推定して提案する

## 手順

1. `docs/features/_template.md` を Read してテンプレート内容を取得
2. 引数 `$1` から `docs/features/{$1}.md` のパスを組み立てる
3. ファイルが既に存在する場合は処理を中断してユーザーに通知（上書きしない）
4. テンプレートの frontmatter を以下のように埋める:
   - `title`: 日本語タイトル（slug から自動推定 → ユーザーに確認）
   - `status`: `planned`
   - `created` / `updated`: 今日の日付（`date +%Y-%m-%d`）
   - `feature_code`: `$2` または slug から自動推定（例: `comment-system` → `CM`、`user-profile` → `UP`）。既存 features の `feature_code` と衝突しないことを `grep -l feature_code: docs/features/` で確認
5. 本文の Acceptance Criteria 表は空の状態（ヘッダー行のみ）で保存
6. 書き出し後、ユーザーに次のステップを案内:
   - AC を 3〜10 個、EARS 記法（Ubiquitous / Event-driven / Unwanted）で記述する
   - 対応するテスト ID を test-spec.md と並行して採番する
   - 完成したら `/spec-plan {$1}` で技術設計に進む

## 参照

- 雛形: [`docs/features/_template.md`](../../docs/features/_template.md)
- ID 体系・運用ルール: [`AGENTS.md`](../../AGENTS.md)
- 配置と命名: [`docs/README.md`](../../docs/README.md)

## やらないこと

- 既存 features の上書き
- AC 内容の自動生成（仕様判断は人間 or 後続コマンドの責務）
- 関連テストファイルの新規生成（それは `/spec-tasks` の責務）
