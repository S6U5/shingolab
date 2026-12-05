---
title: "ページ設計 インデックス"
status: active
created: 2026-05-14
updated: 2026-11-13
depends_on: [product/requirements, design/brand]
---

# ページ設計

## ルーティング

```
shingolab.com
├── /                                ← メインホーム
├── /about/                          ← プロフィール・スキル・連絡先
├── /projects/                       ← ポートフォリオ一覧
│   ├── /projects/[slug]/            ← プロジェクト詳細
│   └── /projects/shingolab/components/ ← コンポーネントライブラリ
├── /blog/                           ← ブログホーム（記事一覧）
│   ├── /blog/[slug]/                ← 記事詳細
│   └── /blog/tag/[tag]/             ← タグ別記事一覧
├── /privacy/                        ← プライバシーポリシー
├── /licenses/                       ← ライセンス情報
├── /business-card/                  ← デジタル名刺（noindex）
├── /dev/                            ← 開発ページ（noindex）
├── /og/[...slug].png                ← OGP 画像（動的生成）
├── /rss.xml                         ← RSS フィード
└── /sitemap-index.xml               ← サイトマップ（自動生成）
```

## ページ一覧

| ページ | パス | 設計ファイル | ステータス |
|--------|------|------------|-----------|
| メインホーム | `/` | [home.md](home.md) | ✅ 実装済み |
| About | `/about/` | [about.md](about.md) | ✅ 実装済み |
| Portfolio 一覧 | `/projects/` | [projects.md](projects.md) | ✅ 実装済み |
| Portfolio 詳細 | `/projects/[slug]/` | [projects.md](projects.md) | ✅ 実装済み |
| 制作物の LP | `/projects/[slug]/`(`layout: landing`) | [project-landing.md](project-landing.md) | ✅ 実装済み(mdgrid は下書き) |
| コンポーネントライブラリ | `/projects/shingolab/components/` | [components-library.md](components-library.md) | ✅ 実装済み |
| ブログホーム | `/blog/` | [blog.md](blog.md) | ✅ 実装済み |
| 記事詳細 | `/blog/[slug]/` | [blog-post.md](blog-post.md) | ✅ 実装済み |
| タグ別記事一覧 | `/blog/tag/[tag]/` | [blog.md](blog.md) | ✅ 実装済み |
| プライバシーポリシー | `/privacy/` | [privacy.md](privacy.md) | ✅ 実装済み |
| ライセンス | `/licenses/` | [licenses.md](licenses.md) | ✅ 実装済み |
| デジタル名刺 | `/business-card/` | [business-card.md](business-card.md) | ✅ 実装済み |
| 404 | `/404.html` | [404.md](404.md) | ✅ 実装済み |

## 2層ホーム構造

| ページ | デザイン | 役割 |
|--------|---------|------|
| **`/` メインホーム** | デザイン重視。アニメーション、余白多め | サイトの顔。Portfolio と Blog への導線 |
| **`/blog/` ブログホーム** | 明るめ・軽め。読みやすさ重視 | ブログ単体のランディング |

メインホームは「見せる」、ブログホームは「読ませる」。

## ナビゲーション

```
ヘッダー: [ShingoLab]  Portfolio  Blog  About

メインホーム (/)
  ├── "Portfolio を見る" → /projects/
  └── "Blog を読む"     → /blog/

ブログホーム (/blog/)
  ├── 記事カード        → /blog/[slug]/
  ├── タグ             → /blog/tag/[tag]/
  └── ヘッダーから       → /, /projects/, /about/
```

## 共通コンポーネント

| コンポーネント | 種別 | 用途 |
|--------------|------|------|
| Layout.astro | Astro | マスターレイアウト |
| BaseHead.astro | Astro | メタタグ・OGP・canonical URL |
| ThemeToggle.astro | Astro | ダークモード切替 |
| Footer.astro | Astro | フッター |
| MobileMenu.tsx | React Island | モバイルナビゲーション |
| Analytics.astro | Astro | Google Analytics 統合 |

## 参照

- [ブランドガイドライン](../brand.md)
- [プロダクト要件](../../product/requirements.md)
