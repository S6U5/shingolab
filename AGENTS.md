# AGENTS.md

AI エージェントが shingolab で機能追加・修正をする際の最小 Spec-Driven Development (SDD) ワークフロー。
人間向けの開発フローは [`CONTRIBUTING.md`](./CONTRIBUTING.md) を参照。

## 仕様ファースト原則

1. 新機能・既存機能の挙動変更は、まず `docs/features/<feature>.md` の Acceptance Criteria を編集する
2. AC-ID を採番し、対応するテスト ID を必ず併記する
3. 実装は対応テストが書かれた後、または同 PR 内で並行して行う
4. AC を満たすテストが特定できない仕様変更は受け入れない

## ID 体系

| 種類          | フォーマット            | 例              |
|---------------|-----------------------|-----------------|
| AC-ID         | `{FEATURE-CODE}-AC{NN}` | `RT-AC04`       |
| Unit テスト   | `{FEATURE-CODE}-U{NN}`  | `RT-U01`        |
| E2E テスト    | `{FEATURE-CODE}-E{NN}`  | `RT-E02`        |
| Build 検査    | `{FEATURE-CODE}-B{NN}`  | `MM-B01`        |
| 静的検証      | `{FEATURE-CODE}-S{NN}`  | `HT-S01`        |

FEATURE-CODE は `docs/features/<feature>.md` の frontmatter `feature_code` と一致させる。

## テストコード内 prefix

Vitest / Playwright どちらも `describe` / `it` / `test` 名の冒頭に ID prefix を付ける。grep 一発で逆引きできるようにする。

```ts
// Vitest
describe("RT-AC02 計算基準", () => {
  it("RT-U01: 日本語400文字 → 1分", () => { ... });
});

// Playwright
test.describe("RT-AC04 記事ヘッダー表示", () => {
  test("RT-E02: 読了時間が表示される", async ({ page }) => { ... });
});
```

## SDD 4 コマンド (`.claude/commands/`)

| コマンド          | 役割                                                    |
|-------------------|--------------------------------------------------------|
| `/spec-new`       | `docs/features/_template.md` から新規 spec.md を生成        |
| `/spec-plan`      | 既存 spec から技術設計を提案（実装は行わない）                  |
| `/spec-tasks`     | spec と plan から PR レベルにタスクを分解                    |
| `/spec-verify`    | AC ↔ テスト ID ↔ コード prefix の整合性を監査               |

詳細は各コマンドファイルを参照。

## 整合性レビュー (`.claude/agents/spec-reviewer.md`)

features 編集 / test-spec.md 編集 / テストファイル変更を含む PR では `spec-reviewer` subagent によるレビューを推奨する。orphan AC・orphan test・prefix 欠落・過剰仕様化（AC > 10）を読み取り専用で検出する。

## やらないこと

- AC を満たすテストが特定できない仕様変更
- 1 機能あたり 10 個を超える AC の追加（過剰仕様化防止）
- spec を更新せずにテストだけ書き換える PR
- AC を満たすかどうか曖昧な実装（書きながら AC を後付けする）

## 公開される文章の決まり

サイトに出る文(About の自己紹介・Now・経歴・取り組み、記事、制作物の説明、OGP の文言)は本人の言葉で公開する。エージェントは次を守る。

- 作業中のメモや、エージェントが本人の代わりに書いた仮の文を、そのまま公開される場所に置かない。置くときは `[ ]` で囲んだ空欄にして、返事で「仮」と明示する
- `[ ]` の空欄が残ったまま公開しない。公開前に `grep -rn "\[" apps/web/src/data apps/web/src/pages/about.astro` で残りを確かめる。制作物(`apps/web/src/content/projects/`)は、空欄が残ったまま `draft` を外すと単体試験の PL-S01 が落ちる
- 公開範囲は [`docs/design/pages/about.md`](./docs/design/pages/about.md) の「書き方の決まり」に従う。本名・大学名・会社名・未公開のサービス名は書かない
- 道具や製品の名前(Docker・CI/CD など)を自己紹介や取り組みに書かない。何を決めて何が出たかを書く
- 「作り直している」「内容はまだ書かない」のような、作業の状態や言い訳を書かない。読む人に向けた文にする

## 設計判断が必要になったら

仕様検討中に「なぜこの方針か」を将来逆引きしたい設計判断が出てきたら、`docs/decisions/_template.md` から ADR を起こす。spec 本文に長文の根拠を書かない。

## Commit Convention

shingolab のコミット規約はここを Single Source of Truth とする。`CONTRIBUTING.md` / `CLAUDE.md` からは本セクションへ参照。選定理由は [`docs/decisions/0002-commit-convention.md`](./docs/decisions/0002-commit-convention.md) を参照。

### 形式

Conventional Commits 準拠。

```
<type>(<scope>): <subject>

<body>

<footer>
```

`<scope>` と `<body>` / `<footer>` は省略可。`<subject>` は 1 行サマリ。

### type

| type | 用途 |
|---|---|
| `feat` | 機能追加 |
| `fix` | バグ修正 |
| `chore` | ビルド / CI / 依存更新 / 雑務 |
| `docs` | ドキュメントのみ |
| `test` | テストのみ |
| `refactor` | 挙動を変えない内部整理 |
| `style` | フォーマット / 空白 |
| `perf` | パフォーマンス改善 |
| `brand` | ロゴ / favicon / ブランド資産 |

### scope（任意）

小文字英語の短いキーワード。例: `blog` / `projects` / `ci` / `web` / `design` / `seo` / `deps` / `a11y`。
ファイル単位ではなく関心領域単位で付ける。

### subject

- 日本語、命令形（「〜する」「〜を追加」）、句点なし
- ファイル拡張子（`.md` / `.ts` / `.astro` 等）は subject に書かない
- 作業の区切りごとに細かくコミットする

### AC-ID footer（任意）

`docs/features/*.md` の AC に紐づく変更では、Conventional Commits の footer に git trailer 形式で AC-ID を残すと `git log --grep="<AC-ID>"` で AC 単位の変更履歴を逆引きできる。AC を持たない変更（`chore(ci):` / `chore(deps):` / `brand:` / フォーマットだけの `style:` 等）には不要。

```
feat(blog): callout 記法に対応

GitHub / Obsidian 互換の > [!note] 構文を remark プラグインで処理する。

Refs: CO-AC01, CO-AC02
```

AC-ID 形式は本ファイル §ID 体系を参照（`{FEATURE-CODE}-AC{NN}`）。複数の AC を 1 コミットで満たす場合はカンマ区切り。

### 強制ツール

lefthook の `commit-msg` フック / commitlint は導入しない。違反は事後修正で対応する。
