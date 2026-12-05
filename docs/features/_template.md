---
title: "機能名"
status: planned
created: YYYY-MM-DD
updated: YYYY-MM-DD
depends_on: [features/xxx]
feature_code: XX
---

# 機能名

`feature_code` は 2 文字で、本機能に紐づく AC-ID とテスト ID の共通 prefix。
既存テスト ID が `docs/testing/test-spec.md` に存在する場合は、その prefix と必ず一致させる。

## Goal

この機能が達成したい価値を 1〜3 行。

## Scope

含む範囲を箇条書きで明示する。

## Non-goals

意図的にやらない範囲。将来の温度差を残すために明文化する。

## Acceptance Criteria

EARS 記法で記述する。AC-ID は `{feature_code}-AC{NN}` 形式。
対応するテスト ID（`docs/testing/test-spec.md` の `{feature_code}-U{NN}` / `-E{NN}` 等）を必ず併記する。
AC は 3〜10 個を上限とする（過剰仕様化防止）。AC ごとに最低 1 つのテスト ID を持たせる。

採用する EARS 形式は以下の 3 種のみ:

| 形式         | 文型                                            |
|--------------|---------------------------------------------|
| Ubiquitous   | 「{機能} は 常に {振る舞い} する」                  |
| Event-driven | 「{トリガー} のとき、{機能} は {振る舞い} する」       |
| Unwanted     | 「{条件} の場合に {機能} が {禁止振る舞い} を しない」  |

| AC-ID    | 形式            | 受け入れ条件                          | テスト ID         |
|----------|----------------|-------------------------------------|------------------|
| XX-AC01  | Ubiquitous      |                                     |                  |

## 設計詳細

仕様の詳細。表・図・URL テンプレート等。
実装方針もここに記述する。

## Test Plan

`docs/testing/test-spec.md` の該当セクションへの逆引きリンクを置く。
新規テスト ID を導入する場合はここに一覧する。

## Dependencies

- features/xxx — 理由
- architecture/overview の §xx — 理由

## Open Questions

未確定事項。決まったら ADR に昇格 or ここから削除。
