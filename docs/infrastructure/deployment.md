---
title: "CI/CD・デプロイパイプライン"
status: active
created: 2026-03-14
updated: 2026-10-15
depends_on: [architecture/overview]
---

# CI/CD・デプロイパイプライン

## Docker マルチステージビルド

`apps/web/Dockerfile` で開発・ビルド・成果物取得・本番配信を分離。

```
base (Node 26-slim + pnpm)
  ├── dev     → 開発サーバー（HMR）
  ├── deps    → 依存インストール
  ├── build   → Astro ビルド
  ├── dist    → 成果物取得（scratch ベース）
  └── runtime → Nginx 本番配信
```

ローカルと CI で同じ Dockerfile を使い、ビルド環境の差異をゼロにする。

## GitHub Actions ワークフロー

### ci.yml（検査とビルド）

| 項目 | 設定 |
|------|------|
| トリガー | `main` への push、または PR |
| 手順 | テスト用の記事に差し替え → lint・型・単体 → Docker ビルド（target: dist） |
| キャッシュ | `type=gha`（GitHub Actions Cache） |
| secret | 使わない。デプロイもしない |

本番のビルドとデプロイは、非公開の記事リポジトリ `shingolab-content` の `site.yml` が、下の `build-deploy.yml` を呼んで行う。GA・Search Console・Xserver の secret と `production` 環境は記事リポジトリ側にある（[ADR-0005](../decisions/0005-split-content-repository.md)）。

### e2e.yml（E2E テスト）

| 項目 | 設定 |
|------|------|
| トリガー | `main` への push/PR |
| 手順 | pnpm install → テスト用の記事に差し替え → Playwright install → テスト実行 |
| レポート | HTML テストレポートをアーティファクトとして保存 |

### テスト用の記事

`ci.yml` と `e2e.yml` は、`scripts/use-fixture-content.sh` で `apps/web/src/content/` の記事を `tests/fixtures/content/`（公開済みの記事の写しと、テスト用の下書き 1 本）に差し替えてからテストする。本物の記事は、このリポジトリには置かない。

### build-deploy.yml（記事リポジトリから呼ぶビルドとデプロイ）

`on: workflow_call` の再利用ワークフロー。記事リポジトリ（非公開）から呼ばれ、このリポジトリのコードと呼んだ側の記事を合わせてビルドし、Xserver へ出す。ログ・キャッシュ・成果物は呼んだ側に残る。記事リポジトリの `site.yml` から、main への push・毎日 1 回・手動で呼ばれる。

### zizmor.yml（セキュリティスキャン）

GitHub Actions ワークフロー自体のセキュリティ監査。

### Actions の SHA 固定

- ワークフローの `uses:` は完全なコミット SHA で固定し、行末に版をコメントで残す（例: `actions/checkout@<SHA> # v6.0.2`）。Dependabot がこのコメントごと更新 PR を出す。
- 固定していないアクションは、リポジトリ設定（Settings → Actions → General の「Require actions to be pinned to a full-length commit SHA」）で動かないようにする。中でタグ指定のアクションを呼ぶ composite アクションも止まるので、新しく使う前に確かめる。
- 将来、GitHub の workflow dependency locking（ワークフローの依存をロックファイル相当で SHA 固定する機能。[2026 security roadmap](https://github.blog/security/supply-chain-security/whats-coming-to-our-github-actions-2026-security-roadmap/)）が使えるようになったら、`uses:` の SHA 固定からそちらへ移る可能性がある。

## GitHub Secrets

| Secret 名 | 用途 |
|-----------|------|
| `XSERVER_HOST` | Xserver ホスト名 |
| `XSERVER_USER` | サーバー ID |
| `XSERVER_SSH_KEY` | SSH 秘密鍵 |
| `XSERVER_PORT` | SSH ポート番号（10022） |
| `XSERVER_REMOTE_PATH` | リモートパス |
| `PUBLIC_GA_ID` | Google Analytics 4 測定 ID |

## Dependabot

```yaml
# .github/dependabot.yml
version: 2
updates:
  - package-ecosystem: "npm"         # npm パッケージ（weekly）
  - package-ecosystem: "docker"      # Docker イメージ（weekly）
  - package-ecosystem: "github-actions"  # Actions バージョン（weekly）
```

## デプロイフロー

```
git push main
  → GitHub Actions checkout
  → Docker build (target: dist, build-args: PUBLIC_GA_ID)
  → Docker cache (GHA)
  → rsync dist/ → Xserver public_html/
  → .htaccess は除外（サーバー側で管理）
```

## 開発コマンド

```bash
docker compose up                        # 開発サーバー（HMR、draft 表示あり）
docker compose up --build                # 依存変更後のリビルド
docker compose --profile preview up --build  # 本番ビルドのプレビュー
```

## 参照

- [ホスティング](hosting.md)
- [監視・保守](monitoring.md)
- [アーキテクチャ概要](../architecture/overview.md)
