---
title: "ADR-0005: コードを公開し、記事は非公開のリポジトリに分ける"
status: accepted
date: 2026-12-04
---

# ADR-0005: コードを公開し、記事は非公開のリポジトリに分ける

## Context

- コードと記事（`apps/web/src/content/`）が 1 つの非公開リポジトリにある。記事を 1 本足すだけでも lint・型・単体・E2E が走る。
- 直近 30 日（〜2026-12-04）の Actions の使用は約 770 分。内訳は E2E 約 440 分、ビルドとデプロイ約 250 分、Dependabot の更新処理約 75 分（Dependabot の更新処理は無料枠に数えない）。非公開リポジトリの無料枠（Free プランで月 2,000 分）の中には収まっている。
- 望むこと: CI を軽く、かつ無料で回す。下書きは非公開のまま。鍵（トークン・デプロイキー）を増やしたくない。
- 公開リポジトリでは Actions の実行ログが誰でも読め、Actions のキャッシュは他人の PR の実行からも読めることがある。記事を入れたビルドを公開リポジトリで行うと、そこから下書きが漏れうる。

## Decision

**コードは公開リポジトリ、記事は非公開リポジトリに置き、記事が入るビルドとデプロイは非公開リポジトリの中だけで行う。** 非公開側は、公開側の再利用ワークフローを `uses:` で呼ぶ。

| リポジトリ | 公開 | 中身 | CI |
|---|---|---|---|
| コード（`S6U5/shingolab`） | 公開 | `apps/web/`・`docs/`・`tests/`。`apps/web/src/content/` は `.gitignore` | テスト用の記事で lint・型・単体・E2E。デプロイと secret は持たない |
| 記事（`S6U5/shingolab-content`） | 非公開 | 今の `apps/web/src/content/` の中身（Obsidian の Vault） | push・1 日 1 回・手動で、コード側のビルドを呼んでデプロイ |

- コード側に `on: workflow_call` のビルド用ワークフローを置く。中で、コード（公開なので鍵なし）を checkout し、呼んだ側の `GITHUB_TOKEN` で記事リポジトリを `apps/web/src/content/` に checkout して、今の Docker ビルドと rsync を行う。呼ばれたワークフローは呼んだ側の権限と文脈で動くので、ログもキャッシュも非公開の記事リポジトリに残る。
- 記事側のワークフローは `push`（main）・`schedule`（1 日 1 回）・`workflow_dispatch` で、上のワークフローを `secrets: inherit` で呼ぶ。コードの変更は、1 日 1 回の定期実行か手動で出る。
- Xserver の secret と、承認ゲート付きの `production` 環境は記事リポジトリへ移す。新しい鍵は作らない。
- コード側のテスト用の記事は、公開済みの記事（`hello-world`・`mermaid-in-astro`・mdgrid の LP など）の写しを `tests/fixtures/content/` に置き、CI で `apps/web/src/content/` へ写して使う。下書きは含めない。
- 手元では、記事リポジトリを `apps/web/src/content/` に clone する。Obsidian の Vault の場所は今と変わらない。

## 移行の手順

1. コード側の準備（今の非公開リポジトリで PR）
   - `tests/fixtures/content/` を作り、テストが読む記事をそこへ写す。CI でそれを使うようにする
   - `workflow_call` のビルド用ワークフローを足し、今の deploy.yml のビルドとデプロイをそこへ移す
2. 記事リポジトリを非公開で作り、`apps/web/src/content/` の中身を入れる（履歴は持ち込まない）。呼び出し用のワークフロー、Xserver の secret、`production` 環境を置く
3. 公開前の確認: 今の木に下書き・個人情報・secret が残っていないかを確かめる（`git grep`・gitleaks など）
4. コードを公開する。**今のリポジトリの履歴には下書きが入っているので、そのまま公開しない。** 今の非公開リポジトリを `shingolab-archive` に改名して非公開のまま残し、今の木から履歴なしの公開リポジトリ `shingolab` を作る（2026-12-05 決定）
5. 記事リポジトリから手動で 1 回デプロイして、本番の表示を確かめる。確かめてから、コード側の旧 deploy を消す
6. `docs/infrastructure/deployment.md`・`docs/features/content.md`・`CLAUDE.md` の記事の置き場と手順を書き直す

## Consequences

- 良い面: コード側の CI は公開リポジトリなので無料で回る。記事を書いても E2E は走らない。下書きは非公開のままで、外へ出る経路（ログ・成果物・キャッシュ）がない。新しい鍵が要らない。
- 悪い面: コードの変更は即時には出ない（1 日 1 回か手動）。記事の push で走るビルドは記事リポジトリの無料枠を使う（1 回 5 分前後）。
- 記事側は呼ぶ先を `@main` にするので、コード側の main に入ったワークフローは記事側の secret で動く。コード側の main に push できるのは本人だけにしておく。
- 記事の書き方の誤り（スキーマ違反）は、記事リポジトリのビルドで分かる。

## Alternatives Considered

- **1 つの非公開リポジトリのまま、記事だけの変更ではテストを飛ばす**: 鍵も移行もなく最も小さい。今の使用量は無料枠の中にある。公開して CI を無料にしたいという目的は満たさないので、今回は採らない。CI の重さだけが問題なら、これで足りる。
- **公開コード側が読み取り専用のデプロイキーで記事を取り込む（submodule など）**: 世の中で最も多い形で、コードの変更も即時に出る。ただし記事が入るビルドが公開リポジトリで走るので、ログ・成果物・Actions のキャッシュから下書きが漏れうる。鍵も 1 本増える。
- **GitHub App のトークン**: トークンは短命だが、App の秘密鍵の管理と設定が要る。
- **個人用トークン（PAT）**: 期限が切れるたびに更新が要る。
- **記事リポジトリを公開する**: 鍵は要らないが、下書きが公開される。

## References

- [Reusable workflows（GitHub Docs）](https://docs.github.com/en/actions/reference/workflows-and-actions/reusing-workflow-configurations)
- [Dependabot on GitHub Actions（GitHub Docs）](https://docs.github.com/en/code-security/concepts/supply-chain-security/dependabot-on-actions)
- [How use of GitHub Actions is measured（GitHub Docs）](https://docs.github.com/en/billing/concepts/product-billing/github-actions)
- [`../infrastructure/deployment.md`](../infrastructure/deployment.md)
