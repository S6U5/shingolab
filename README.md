# ShingoLab

portfolio & blog

## 開発

```bash
# 開発サーバー起動 (localhost:4321)
# HMR有効、draft記事も表示される
docker compose up

# Dockerfile や依存関係を変更した場合はリビルド
docker compose up --build

# 依存関係の更新がキャッシュで反映されない場合
docker compose build --no-cache
```

## プレビュー（本番ビルドの確認）

本番と同じ条件でビルドされるため、draft記事は表示されない。

```bash
# Docker 経由 (localhost:4321)
docker compose --profile preview up --build

# ローカル
pnpm --filter @shingolab/web build && pnpm --filter @shingolab/web preview
```
