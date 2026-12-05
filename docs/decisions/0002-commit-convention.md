---
title: "ADR-0002: コミット命名規約の SoT を AGENTS.md に置く"
status: accepted
date: 2026-05-18
---

# ADR-0002: コミット命名規約の SoT を AGENTS.md に置く

## Context

shingolab のコミット規約は長らく `CONTRIBUTING.md` の「ファイル拡張子は書かない」1 行のみが明文化され、
`feat(blog):` のような Conventional Commits 風の運用は git log の慣性で維持されてきた。

SDD ワークフロー（`AGENTS.md` / `docs/features/*.md` / `.claude/commands/spec-*`）は整っているが、
コミット履歴と spec のトレーサビリティは弱く、直近のコミットでは subject に AC-ID を埋め込むケース
（`test: share-buttons の SB-E02/E04/...`）と埋め込まないケースが混在し、書き方がブレ始めている。

加えて 2026 年時点で AI コーディングエージェントが複数（Claude Code / Codex CLI / Cursor / Gemini CLI 等）
日常的に走る前提となり、規約が `CLAUDE.md` だけ・`CONTRIBUTING.md` だけに書かれていると、
読まないエージェントが出て規約が破られる。

人間 1 人 + 複数 AI で運用する以上、規約の Single Source of Truth (SoT) を明確に決める必要がある。

## Decision

コミット命名規約の本文は **`AGENTS.md` の `## Commit Convention` セクションに集約**する。
`CONTRIBUTING.md` と `CLAUDE.md` の Git 関連節は、`AGENTS.md` への参照リンクのみに短縮する。

採用する規約の骨子:

- 形式は Conventional Commits 準拠 `<type>(<scope>): <subject>`
- `type` は `feat` / `fix` / `chore` / `docs` / `test` / `refactor` / `style` / `perf` / `brand` の 9 種
- `scope` は任意、小文字英語（`blog` / `projects` / `ci` / `web` / `design` / `seo` 等）
- `subject` は日本語、命令形、句点なし、ファイル拡張子（`.md` / `.ts` / `.astro` 等）を書かない
- AC に紐づく変更は footer に `Refs: <FEATURE-CODE>-AC<NN>` を任意で追記（強制しない）
- lefthook / commitlint による強制は導入しない

## Consequences

**良い面:**

- AI / 人間で SoT が一致し、規約検索のたらい回しが起きない
- `AGENTS.md` は Claude Code / Codex CLI / Cursor / Gemini CLI 等が標準で読むため、
  どのエージェントが走っても同じ規約に従う
- AC-ID footer により `git log --grep="CO-AC01"` で AC 単位の変更履歴を逆引きでき、
  spec ↔ コード ↔ 履歴の三方向トレーサビリティが（任意ながら）可能になる
- 規約が小さいうちは ADR + 1 セクションで完結し、ドキュメント増殖を抑えられる

**受け入れる悪い面:**

- GitHub 標準の `CONTRIBUTING.md` から直接規約を読む人にはワンクリック余計
- `AGENTS.md` が肥大化したら `docs/conventions/commits.md` への昇格を検討する必要が出る
- AC-ID footer を任意にしたため、トレーサビリティの網羅率は本人の意識に依存する
- commitlint を入れないので、規約違反コミットは事後修正でしか防げない（個人開発ゆえ許容）

## Alternatives Considered

| 案 | 却下理由 |
| --- | --- |
| `CONTRIBUTING.md` に集約 | Codex / Aider など `AGENTS.md` 優先のエージェントが規約を読み逃す可能性。GitHub 標準だが AI-first の運用と相性が悪い |
| `docs/conventions/commits.md` 専用ファイル | AI が深いパスを能動的に読む保証がなく、規約量が現状少ないので過剰。将来肥大化したら昇格する |
| `CLAUDE.md` に集約 | Claude Code 以外のエージェントが読まない。SoT として偏る |
| lefthook の `commit-msg` フックで commitlint 強制 | 1 人運用かつ AC-ID 任意方針と相反。緊急 hotfix で詰む。AI が自動生成するコミットが弾かれる事故も増える |
| AC-ID を subject に含める（現状の慣習を追認） | 行頭が長くなりサマリの可読性が落ちる。Conventional Commits の footer 規約（git trailer）の方が `--grep` / `--format` で機械処理しやすい |
| 規約を作らず慣習維持 | 書き方のブレが既に発生しており、AI に再現性のある指示を出せない |

## References

- AGENTS.md オープン標準: https://agents.md/
- Conventional Commits v1.0.0: https://www.conventionalcommits.org/en/v1.0.0/
- GitHub Spec Kit Discussion #2476（constitution vs AGENTS.md の役割分担）
- 関連ファイル: `../../AGENTS.md` §Commit Convention / `../../CONTRIBUTING.md` / `../../CLAUDE.md`
