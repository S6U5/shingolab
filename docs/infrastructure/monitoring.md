---
title: "監視・アクセス解析・保守運用"
status: active
created: 2026-03-13
updated: 2026-05-14
depends_on: [infrastructure/deployment, infrastructure/hosting]
---

# 監視・アクセス解析・保守運用

## アクセス解析

### Google Analytics 4

- `PUBLIC_GA_ID` を環境変数で管理（ビルド時に埋め込み）
- `Analytics.astro` コンポーネントで `<head>` 内に出力
- 環境変数が未設定なら何も出力しない（開発時は無効）

### Google Search Console

- 所有権の確認は HTML タグ方式。`PUBLIC_GSC_VERIFICATION` にトークン(`content` の値)を入れると `BaseHead.astro` が `<meta name="google-site-verification">` を出す。未設定なら何も出ない
- 登録後にサイトマップ `https://shingolab.com/sitemap-index.xml` を送る

### 設定の置き場

| 変数 | 置き場 | 流れ |
|------|--------|------|
| `PUBLIC_GA_ID`(GA4 の測定 ID、`G-` で始まる) | 記事リポジトリ（shingolab-content）の Secrets | `build-deploy.yml` の build-args → `apps/web/Dockerfile` の `ARG`/`ENV` → `astro build` で埋め込み |
| `PUBLIC_GSC_VERIFICATION` | 同上 | 同上 |

Secret を足したり変えたりしたら、main に push し直すかワークフローを手で再実行して、ビルドし直す。

| 確認項目 | 頻度 |
|---------|------|
| インデックスカバレッジ | 週1 |
| 検索パフォーマンス（クエリ・CTR・掲載順位） | 週1 |
| Core Web Vitals レポート | 月1 |
| モバイルユーザビリティ | 月1 |
| サイトマップのステータス | デプロイ後 |

## 死活監視

| ツール | 設定 | コスト |
|--------|------|--------|
| UptimeRobot | HTTP(s) 監視、5分間隔、メール通知 | 無料 |

## パフォーマンス目標

| 指標 | 目標値 |
|------|--------|
| Lighthouse Performance | 95+ |
| LCP（Largest Contentful Paint） | < 2.5s |
| CLS（Cumulative Layout Shift） | < 0.1 |
| INP（Interaction to Next Paint） | < 200ms |
| 総転送量（初回訪問） | < 500KB |

## 依存パッケージ管理

| 作業 | 頻度 | 方法 |
|------|------|------|
| セキュリティアップデート | 即時 | `pnpm audit` → `pnpm audit --fix` |
| パッチ・マイナーアップデート | 月1 | `pnpm outdated` → 動作確認後に更新 |
| メジャーアップデート | リリース時に判断 | CHANGELOG 確認 → ブランチで検証 |
| Docker イメージ更新 | Dependabot PR | 自動 |
| GitHub Actions 更新 | Dependabot PR | 自動 |

## 運用カレンダー

| 頻度 | 作業 |
|------|------|
| デプロイ時 | Lighthouse スコア確認 |
| 週1 | Search Console 検索パフォーマンス、GA4 アクセス傾向 |
| 月1 | `pnpm outdated`、Core Web Vitals レポート、UptimeRobot レポート |
| 四半期 | Lighthouse 全ページスキャン、セキュリティヘッダー検証、構造化データ再検証 |
| 年1 | ドメイン更新、Xserver 契約更新、技術スタックメジャーバージョン検討 |

## 参照

- [デプロイ](deployment.md)
- [ホスティング](hosting.md)
