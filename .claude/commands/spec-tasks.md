---
description: feature spec と plan から実装タスクを PR レベルに分解する
argument-hint: <feature-slug>
allowed-tools: Read, Grep, Glob
---

# /spec-tasks

`/spec-plan` で得た技術設計を元に、実装タスクを「1 PR で完結する粒度」に分解する。

## 引数

- `$1` (必須): feature-slug

## 手順

1. `docs/features/{$1}.md` の AC 表を Read
2. `docs/testing/test-spec.md` の既存テスト ID を Grep して採番済み ID を把握
3. 直近の `/spec-plan {$1}` 出力（または対話履歴）を参照
4. 各 AC を以下のいずれかに分類:
   - ユニットテスト追加が必要 → タスク
   - E2E テスト追加が必要 → タスク
   - 既存テスト改修のみ → タスク
   - コード変更のみ（ドキュメント等） → タスク
5. タスクを PR レベル（目安: 1 PR = AC 2〜4 個 or テストファイル 1〜2 本）にまとめる
6. 出力フォーマット:

```
PR 1: AC01-AC03 を満たすユニットテスト追加 + 実装
  新規:
    - apps/web/src/lib/{name}.ts
    - apps/web/src/lib/__tests__/{name}.test.ts (XX-U01〜XX-U05)
  修正:
    - apps/web/src/pages/{path}.astro

PR 2: AC04-AC06 を満たす UI 反映 + E2E
  新規:
    - apps/web/src/components/{Name}.astro
    - tests/e2e/tests/{name}.spec.ts (XX-E01〜XX-E03)
  修正:
    - apps/web/src/layouts/{name}.astro

依存関係: PR 1 → PR 2
```

7. 採番予定の新規テスト ID を提示し、`test-spec.md` への追加が必要であることをユーザーに案内
8. `test.describe` / `it` / `test` 名に必ず AC-ID / テスト ID prefix を付ける（`{ID}: 説明` 形式）ことを再確認

## 参照

- 機能仕様: `docs/features/{$1}.md`
- テスト仕様: [`docs/testing/test-spec.md`](../../docs/testing/test-spec.md)
- prefix 規約: [`AGENTS.md`](../../AGENTS.md)

## やらないこと

- 実装の自動生成
- テストコードの自動生成
- test-spec.md の自動書き戻し（テスト ID の正式採番は人間 or PR で確定）
