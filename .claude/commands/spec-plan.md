---
description: 既存の feature spec.md を読み、技術実装計画を提案する（実装はしない）
argument-hint: <feature-slug>
allowed-tools: Read, Grep, Glob, Bash(rg:*), Bash(ls:*)
---

# /spec-plan

引数で渡された feature の Acceptance Criteria を読み、それを満たすための技術設計（実装計画）を提案する。**実装は行わない**。提案を承認したら次の `/spec-tasks` に進む。

## 引数

- `$1` (必須): feature-slug

## 手順

1. `docs/features/{$1}.md` を Read。frontmatter の `feature_code` と AC 表を抽出
2. `docs/architecture/overview.md` を Read（既存技術選択・制約の把握）
3. 関連既存実装を Grep / Glob で探索:
   - `apps/web/src/lib/` 配下で類似の純粋関数があれば再利用候補として記録
   - `apps/web/src/components/` 配下で類似 UI コンポーネントがあれば記録
   - `apps/web/src/pages/` 配下のページから差し込み箇所を特定
4. depends_on で参照されている他 feature の spec も Read して整合性確認
5. 以下の構造で提案を出力（ファイルには書き戻さない、対話で提示する）:
   - **AC ごとの実装マッピング**: 各 AC を「どのファイル・関数の変更で満たすか」を表で
   - **新規作成が必要なファイル**: 一覧
   - **修正が必要な既存ファイル**: パスと該当行
   - **再利用すべき既存関数・コンポーネント**: file_path:line_number 形式で
   - **ADR 化を検討すべき設計判断**: 該当があれば
   - **既存仕様との衝突懸念**: 該当があれば
6. ユーザーが内容を承認したら `/spec-tasks {$1}` に進むよう案内

## 参照

- 機能仕様: `docs/features/{$1}.md`
- 技術基盤: [`docs/architecture/overview.md`](../../docs/architecture/overview.md)
- 既存 ADR: [`docs/decisions/`](../../docs/decisions/)

## やらないこと

- 実装コードの生成・書き換え
- spec.md への書き戻し
- テストコードの生成（それは `/spec-tasks` の責務）
