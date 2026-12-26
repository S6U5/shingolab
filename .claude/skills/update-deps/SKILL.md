---
name: update-deps
description: >
  pnpm monorepo の依存パッケージ・Docker ベースイメージ・GitHub Actions・pnpm 本体の
  更新チェック（pnpm audit / pnpm outdated）と適用を行うスキル。
  以下のいずれかに該当する発言では積極的にトリガーする:
  「依存関係の更新」「パッケージ更新」「アプデして」「outdated」「audit」「脆弱性チェック」
  「月次メンテ」「メンテナンス」「パッケージ古くなってない？」「最新にしたい」
  「Dockerfile のイメージ更新」「node:26-slim」「nginx:alpine」
  「GitHub Actions バージョン確認」「ワークフローのアクション」
  「pnpm バージョン上げたい」「packageManager」「corepack」
  「Dependabot 導入」「dependabot.yml」「セキュリティアラート」「脆弱性」「パッチ当てて」
  「astro 更新」「メジャーアップデート」「CHANGELOG」。
  パッケージの追加（install）やライセンス更新（update-licenses の領域）、
  Docker Compose のトラブルシュート、CI/CD パイプラインへの機能追加には使わない。
user_invocable: true
---

# 依存パッケージの更新

pnpm monorepo 全体（root, apps/web, tests/e2e）の依存関係を監査・棚卸しし、更新を適用するスキルです。

## 対象スコープ

| カテゴリ | 対象 | 確認方法 |
|----------|------|----------|
| npm パッケージ | 全ワークスペースの dependencies / devDependencies | `pnpm audit`, `pnpm outdated -r` |
| Docker ベースイメージ | `node:26-slim`, `nginx:alpine` | Docker Hub API |
| GitHub Actions | `.github/workflows/*.yml` 内のアクションバージョン | GitHub API |
| pnpm 本体 | `package.json` の `packageManager` フィールド | npm registry |

## 手順

### Step 1: セキュリティ監査

```bash
pnpm audit
```

脆弱性が検出された場合はその深刻度（critical/high/moderate/low）と影響パッケージを報告する。

### Step 2: パッケージ棚卸し

```bash
pnpm outdated -r
```

結果を以下の4カテゴリに分類して報告する:

| 分類 | 条件 | 対応方針 |
|------|------|----------|
| セキュリティ | Step 1 で脆弱性が報告されたパッケージ | 即時更新 |
| パッチ | semver patch 更新（x.y.Z） | 一括更新可 |
| マイナー | semver minor 更新（x.Y.0） | 一括更新可 |
| メジャー | semver major 更新（X.0.0） | 個別対応、CHANGELOG 確認必須 |

### Step 3: Docker ベースイメージの確認

`apps/web/Dockerfile` で使用しているベースイメージの最新バージョンを確認する。

**node イメージ:**
Docker Hub API で `node` の `22-slim` タグの最新ダイジェストを確認:
```
https://hub.docker.com/v2/repositories/library/node/tags/22-slim
```

**nginx イメージ:**
Docker Hub API で `nginx` の `alpine` タグの最新ダイジェストを確認:
```
https://hub.docker.com/v2/repositories/library/nginx/tags/alpine
```

現在の Dockerfile のイメージタグと比較し、メジャーバージョン変更がないか確認する。

### Step 4: GitHub Actions バージョン確認

`.github/workflows/*.yml`(ci・e2e・build-deploy・zizmor)を読み取り、使用中のアクションを一覧化する。

各アクションの最新バージョンを GitHub API で確認:
```
https://api.github.com/repos/{owner}/{repo}/releases/latest
```

確認対象:
- `actions/checkout`
- `docker/setup-buildx-action`
- `docker/build-push-action`
- `actions/upload-artifact`
- `actions/download-artifact`
- `burnett01/rsync-deployments`

現在のバージョンと最新バージョンを比較して報告する。

### Step 5: pnpm 本体のバージョン確認

`package.json` の `packageManager` フィールドから現在の pnpm バージョンを取得し、npm registry で最新バージョンを確認:
```
https://registry.npmjs.org/pnpm/latest
```

### Step 6: レポート提示とユーザー承認

Step 1〜5 の結果をまとめて以下の形式で報告する:

```
## 更新レポート

### セキュリティ（即時対応推奨）
- （該当パッケージ一覧）

### npm パッケージ
| パッケージ | 現在 | 最新 | 種別 | ワークスペース |
|-----------|------|------|------|--------------|

### Docker ベースイメージ
| イメージ | 現在のタグ | 最新情報 |
|----------|-----------|---------|

### GitHub Actions
| アクション | 現在 | 最新 |
|-----------|------|------|

### pnpm 本体
| 現在 | 最新 |
|------|------|
```

**ユーザーにどの更新を適用するか確認してから次に進む。**

### Step 7: 更新の適用

ユーザーが承認した更新を適用する。

**npm パッケージ（パッチ・マイナー）:**
```bash
pnpm update -r
```

特定パッケージのみ更新する場合:
```bash
pnpm update <package-name> --filter <workspace>
```

**npm パッケージ（メジャー）:**
- 各パッケージの CHANGELOG / リリースノートを確認してから更新
- Astro のメジャー更新は専用ツールを使用:
  ```bash
  cd apps/web && npx @astrojs/upgrade
  ```
- それ以外のメジャー更新:
  ```bash
  pnpm update <package-name>@latest --filter <workspace>
  ```

**pnpm 本体:**
```bash
corepack use pnpm@<latest-version>
```

**Docker ベースイメージ:**
`apps/web/Dockerfile` のベースイメージタグを手動で更新する。

**GitHub Actions:**
`.github/workflows/*.yml` のアクションバージョンを更新する。

### Step 8: ロックファイル同期

```bash
pnpm install
```

**重要:** pnpm コマンドはローカル実行すること。Dockerfile が `--frozen-lockfile` を使用しているため、Docker 内ではロックファイルの更新ができない。

### Step 9: ビルド検証

```bash
docker compose --profile preview up --build
```

ビルドが成功し、プレビューが正常に表示されることを確認する。失敗した場合は原因を調査し、必要に応じてパッケージバージョンを調整する。

### Step 10: 後続タスク

更新が完了したら、以下を案内する:

1. **ライセンス同期**: パッケージの追加・更新があった場合、`/update-licenses` スキルの実行を提案する
2. **Dependabot 未導入の案内**: `.github/dependabot.yml` が存在しない場合、自動更新チェックの導入を提案する（詳細は後述）

## Dependabot 設定の提案

`.github/dependabot.yml` が存在しない場合、以下の設定での導入を提案する:

```yaml
version: 2
updates:
  # npm パッケージ（weekly）
  - package-ecosystem: npm
    directory: /
    schedule:
      interval: weekly
    groups:
      minor-and-patch:
        update-types:
          - minor
          - patch
    open-pull-requests-limit: 10

  # Docker ベースイメージ（monthly）
  - package-ecosystem: docker
    directory: /apps/web
    schedule:
      interval: monthly

  # GitHub Actions（monthly）
  - package-ecosystem: github-actions
    directory: /
    schedule:
      interval: monthly
```

**ユーザーが同意した場合のみ作成する。**

## 注意事項

- メジャー更新は破壊的変更を含む可能性があるため、必ず CHANGELOG を確認してから適用する
- Astro のメジャー更新は `npx @astrojs/upgrade` を使い、マイグレーションガイドに従う
- セキュリティ脆弱性（critical/high）は優先的に対応する
- ビルド検証が失敗した場合は、`pnpm install` と `docker compose build --no-cache` を試す
