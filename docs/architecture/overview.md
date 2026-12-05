---
title: "ShingoLab アーキテクチャ概要"
status: active
created: 2026-03-13
updated: 2026-05-14
depends_on: [product/requirements]
---

# アーキテクチャ概要

## 技術スタック

| カテゴリ | 技術 | バージョン | 役割 |
|---------|------|-----------|------|
| フレームワーク | Astro | 7.x | SSG・ルーティング・ビルド・Content Collections |
| スタイリング | Tailwind CSS | v4 | ユーティリティファースト CSS（CSS-first 構成） |
| Markdown | MDX | 5.x | Markdown + JSX サポート |
| Markdown プラグイン | rehype-mermaid, shiki | — | ダイアグラム描画、シンタックスハイライト |
| 画像処理 | Sharp | 0.34.x | 画像最適化（WebP/AVIF 変換） |
| OG 画像生成 | Satori | 0.26.x | JSX 風 vDOM → PNG 変換（React は使わず素の object 形式） |
| RSS 本文レンダリング | markdown-it + sanitize-html | — | RSS `<content:encoded>` の安全な HTML 生成 |
| テスト (unit) | Vitest | 4.x | TS ロジックのユニットテスト |
| テスト (e2e) | Playwright | 1.60.x | POM ベースの End-to-End テスト |
| コード品質 | Biome | 2.5.x | リンティング & フォーマット |
| コード品質 | ESLint + eslint-plugin-playwright | 10.x / 2.x | e2e テスト（`tests/e2e/`）だけのリンティング（[ADR-0003](../decisions/0003-lint-biome-and-eslint-for-playwright.md)） |
| ワークスペース | pnpm workspace | — | サイト本体 + e2e テストの依存共有 |
| コンテナ | Docker Compose | — | 開発・ビルド・デプロイ環境統一 |
| CI/CD | GitHub Actions | — | 自動ビルド & デプロイ |
| ホスティング | Xserver | — | 本番サーバー（rsync デプロイ） |
| Node.js | 22+ | — | ランタイム |

> **注**: React (`@astrojs/react`) は当初導入したが、現在は採用していない。UI のインタラクティブ部分は Astro コンポーネント + 軽量な vanilla `<script>` で実装している（MobileMenu / ThemeToggle / MermaidZoom など）。これにより JS バンドルゼロを維持。
> `shadcn/ui` `Motion` も検討したが未採用。a11y は素の semantic HTML + 自作 focus trap / ARIA で担保している。

## プロジェクト構成（モノレポ）

```
project-root/
├── apps/web/                 # Astro アプリ本体
│   ├── src/
│   │   ├── components/       # Astro & React コンポーネント
│   │   ├── content/          # MDX ブログ記事・プロジェクト
│   │   │   ├── blog/         # ブログ記事 (.md/.mdx)
│   │   │   ├── projects/     # プロジェクト (.md/.mdx)
│   │   │   └── attachments/  # 画像（Obsidian Vault 互換）
│   │   ├── layouts/          # レイアウトコンポーネント
│   │   ├── lib/              # ユーティリティ（TF-IDF, カテゴリ等）
│   │   ├── pages/            # ルーティング
│   │   ├── assets/           # フォント
│   │   └── styles/           # グローバル CSS
│   ├── public/               # 静的アセット
│   ├── Dockerfile            # マルチステージビルド
│   └── package.json
├── tests/e2e/                # Playwright E2E テスト
│   ├── tests/                # テストスペック（8ファイル）
│   ├── pages/                # Page Object Model（4ファイル）
│   └── package.json
├── docs/                     # 設計書ドキュメント群
├── .claude/                  # Claude Code 設定・スキル
├── .github/workflows/        # CI/CD ワークフロー
├── pnpm-workspace.yaml       # ワークスペース定義
├── biome.json                # Biome 設定
├── docker-compose.yml        # 開発・プレビューサービス
└── CLAUDE.md                 # プロジェクトコンテキスト
```

## 設計判断（ADR）

### Astro vs Next.js

| 観点 | Next.js SSG | Astro 6 |
|------|------------|---------|
| JS バンドル | React ランタイム必須（~80KB min） | デフォルト 0KB、Island 単位で追加 |
| SSG の位置づけ | App Router では制約多い | SSG がファーストクラス |
| 画像最適化 | SSG 時に外部ローダー必要 | `astro:assets` が組み込みで SSG 対応 |
| コンテンツ管理 | 自前で MDX 設定が必要 | Content Collections + Zod が組み込み |

**決定**: 静的サイト用途では Astro のほうが制約が少なく、パフォーマンスも優れる。

### Zero JS by default

Astro はデフォルトで全コンポーネントをサーバーサイドレンダリングし、HTML のみ出力する。インタラクティブな機能 (MobileMenu のトグル、ThemeToggle、MermaidZoom など) は Astro コンポーネント直書きの軽量 `<script is:inline>` で実装し、フレームワーク (React 等) のハイドレーションを行わない。これにより記事ページの JS バンドルを最小化している（Analytics / Astro 内部のごく小さな bootstrap のみ）。

将来 framework component が必要になった場合は `@astrojs/react` 等を再導入する想定。

### ワークスペース構成

- **pnpm workspace** でサイト本体（`apps/web`）と E2E テスト（`tests/e2e`）を分離して依存を整理

### Docker 優先

ローカルと CI で同じ Dockerfile を使い、ビルド環境の差異をゼロにする。

```
ローカル: docker compose up（開発）/ docker build --target dist（ビルド）
CI/CD:   docker/build-push-action (target: dist)
         ↓ 同じ Dockerfile
       Node.js 26 + pnpm install + astro build
         ↓ 同じ成果物
       dist/ → rsync → Xserver
```

### TF-IDF による関連記事推薦

外部 API 不要、ランタイムコストゼロ。詳細は [features/related-posts.md](../features/related-posts.md) を参照。

## リスクと対策

| リスク | ステータス | 対策 |
|-------|-----------|------|
| Astro 未経験 | ✅ 解決済み | Next.js の経験で基本概念は共通 |
| Obsidian Wikilink と MDX の互換性 | ✅ 解決済み | remark プラグインで自動変換 |
| Xserver の rsync 制約 | ✅ 解決済み | SSH 接続テスト済み |
| Astro 6 の Node.js 22+ 要件 | ✅ 解決済み | Docker で固定 |

## 参照

- [プロダクト要件](../product/requirements.md)
- [デプロイ](../infrastructure/deployment.md)
- [ホスティング](../infrastructure/hosting.md)
