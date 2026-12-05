---
description: feature の AC ↔ テスト ID ↔ コード prefix の整合性を監査する
argument-hint: <feature-slug>
allowed-tools: Read, Grep, Glob, Bash(rg:*), Bash(grep:*)
---

# /spec-verify

指定された feature の Acceptance Criteria が全てテストで紐付き、テストコードに spec ID prefix が付与されているかを点検する。**自動修正はせず、レポートのみ**。

## 引数

- `$1` (必須): feature-slug

## 手順

1. `docs/features/{$1}.md` を Read:
   - frontmatter の `feature_code` を抽出
   - Acceptance Criteria 表から AC-ID と紐付くテスト ID を抽出
2. `docs/testing/test-spec.md` を Read:
   - `{feature_code}-U*` / `-E*` / `-B*` / `-S*` テスト ID を抽出
3. 対応テストコードを Grep:
   - `apps/web/src/lib/__tests__/` で `describe`/`it`/`test` 名に `{feature_code}-` prefix を持つものを抽出
   - `tests/e2e/tests/` で同様に抽出
4. 以下のレポートを生成:

```
## /spec-verify レポート: {feature-slug}

### Orphan AC（テスト未割当）
- {AC-ID}: 紐付くテスト ID がありません or 紐付くテスト ID が test-spec.md に存在しません

### Orphan Test（AC 未紐付）
- {テスト ID}: AC-ID と紐付いていません

### Prefix 欠落
- {ファイル:行}: describe/test 名に spec ID prefix がありません

### test-spec.md とコードの差分
- test-spec.md に存在するが実コードにないテスト ID:
- 実コードに存在するが test-spec.md にないテスト ID:

### 過剰仕様化警告
- AC が 11 個以上あります（現状 N 個）→ 整理を推奨

### 推奨事項
- ADR 化すべき設計判断:
- Open Questions 残課題:
```

5. orphan が 0 件のときは「整合性 OK」と返す

## 参照

- 機能仕様: `docs/features/{$1}.md`
- テスト仕様: [`docs/testing/test-spec.md`](../../docs/testing/test-spec.md)
- prefix 規約: [`AGENTS.md`](../../AGENTS.md)

## やらないこと

- ファイルの自動修正（指摘のみ。修正は人間 or `spec-reviewer` subagent への依頼）
- assertion の妥当性レビュー（仕様 ↔ テスト ID の対応関係のみ点検）
