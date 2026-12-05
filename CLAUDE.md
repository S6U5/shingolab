@AGENTS.md

## 概要

私個人のポートフォリオとブログを兼ね備えた静的サイト。

## 技術スタック
- Astro v7（`apps/web/`）
- Node.js >= 22.12.0
- pnpm
- Docker Compose

## プロジェクト構成
```
apps/web/       # Astroアプリ本体
docs/           # 企画書・設計書・手順書などの仕様ドキュメント
tests/fixtures/content/  # CI 用のテスト用の記事（公開済みの記事の写し）
```

- 記事（`apps/web/src/content/`）は非公開のリポジトリ `S6U5/shingolab-content` にあり、このリポジトリには入れない。手元ではそこへ clone する。本番のビルドとデプロイも記事リポジトリ側で行う（`docs/decisions/0005-split-content-repository.md`）

## 開発コマンド
- Docker Composeを優先的に使用する。ローカル直接実行よりも `docker compose` 経由を選ぶこと。
```bash
docker compose up                        # 開発サーバー起動（HMR、draft表示あり）
docker compose --profile preview up      # 本番ビルドのプレビュー（draft非表示）
docker compose build --no-cache          # 依存関係変更時のキャッシュなしリビルド
docker compose exec web pnpm --filter @shingolab/web build  # Pagefind 検索インデックスを再生成
```

## ブログ検索（Pagefind）
- Blog 一覧の検索は `astro-pagefind` 統合経由の Pagefind を使用
- インデックスは `astro build` 時に `dist/pagefind/` に生成される。dev サーバは middleware 経由でこれを配信
- 新規記事追加・本文変更後に検索を反映するには `docker compose exec web pnpm --filter @shingolab/web build` を再実行

## Git運用
- 作業の区切りごとに定期的にコミットする
- コミットメッセージの規約は `AGENTS.md` §Commit Convention を Single Source of Truth とする

## e2eテスト
- POM（Page Object Model）で設計する

## ドキュメント
- `./docs/` に関心の分離に基づいた仕様ドキュメントを配置
- サイト構成を変える場合は仕様も一緒に編集する
- ドキュメントマップ: `docs/README.md`
- 仕様駆動開発のワークフローは `AGENTS.md`（AI 向け）/ `CONTRIBUTING.md`（人間向け）。`features/*.md` の AC-ID とテスト ID を双方向に紐付ける運用
- SDD 用 slash command: `/spec-new`, `/spec-plan`, `/spec-tasks`, `/spec-verify`（`.claude/commands/`）

| レイヤー | パス | 内容 |
|---------|------|------|
| プロダクト | `docs/product/requirements.md` | サイト企画・要件・ロードマップ |
| アーキテクチャ | `docs/architecture/overview.md` | 技術スタック・全体構成・設計判断 |
| デザイン | `docs/design/brand.md` | ブランド・カラー・タイポグラフィ |
| デザイン | `docs/design/tokens.md` | デザイントークン（CSS変数・色・書体） |
| デザイン | `docs/design/layout.md` | レイアウト・レスポンシブ設計 |
| デザイン | `docs/design/components.md` | コンポーネント設計 |
| デザイン | `docs/design/pages/` | ページ別画面設計（1ページ1ファイル） |
| 機能仕様 | `docs/features/content.md` | コンテンツ管理・スキーマ・Obsidian連携 |
| 機能仕様 | `docs/features/seo.md` | SEO・OGP・構造化データ |
| 機能仕様 | `docs/features/project-landing.md` | 制作物の LP（`layout: landing`） |
| 機能仕様 | `docs/features/project-corridor.md` | 制作物の回廊（ホームの 3D の空間と一覧への動き） |
| 機能仕様 | `docs/features/related-posts.md` | 関連記事レコメンド（TF-IDF） |
| 機能仕様 | `docs/features/reading-time.md` | 推定読了時間（planned） |
| 機能仕様 | `docs/features/share-buttons.md` | シェアボタン（planned） |
| 機能仕様 | `docs/features/view-transitions.md` | View Transitions 演出（planned） |
| 機能仕様 | `docs/features/callouts.md` | Callouts（GitHub / Obsidian 互換、planned） |
| インフラ | `docs/infrastructure/deployment.md` | CI/CD・デプロイパイプライン |
| インフラ | `docs/infrastructure/hosting.md` | Xserver・セキュリティ・キャッシュ |
| インフラ | `docs/infrastructure/monitoring.md` | 監視・アクセス解析・保守 |
| テスト | `docs/testing/test-spec.md` | テスト方針・POM 設計 |
| 決定記録 | `docs/decisions/` | ADR（なぜその設計にしたか） |
| 運用記録 | `docs/runbooks/` | 既知の症状 → 原因 → 対処 |
| 参考資料 | `docs/references/LICENSES.md` | サードパーティライセンス |
| アーカイブ | `docs/archive/` | 旧ドキュメント（参照用） |
