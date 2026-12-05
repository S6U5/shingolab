---
title: "ブログ記事詳細"
path: /blog/[slug]/
source: apps/web/src/pages/blog/[...slug].astro
status: active
updated: 2026-05-14
---

# ブログ記事詳細 (`/blog/[slug]/`)

## 役割

個別ブログ記事を読みやすく表示する。

## セクション構成

1. **ヒーロー画像**（heroImage 設定時のみ表示）
2. **記事ヘッダー** — タイトル、公開日、更新日、カテゴリ、タグ
3. **目次** — TableOfContents コンポーネント
4. **記事本文** — `prose` スタイルで MDX をレンダリング
5. **関連記事** — TF-IDF スコアリングで最大3件表示（スコア > 0 のみ）

## デザイン方針

- ブログホーム寄りの prose スタイル
- 読みやすさ最優先（`max-w-3xl`、適切な行間）
- コードブロックにはコピーボタン・タイトル表示

## 使用コンポーネント

- TableOfContents.astro
- CategoryBadge.astro
- DraftBadge.astro（draft 記事の場合）
- BlogPostCard.astro（関連記事セクション）
- CopyCodeButton.astro
- MermaidZoom.astro（Mermaid ダイアグラム使用時）

## JSON-LD

`BlogPosting` 構造化データを出力（headline, datePublished, dateModified, author, image）。

## 参照

- [関連記事レコメンド](../../features/related-posts.md)
- [SEO・OGP](../../features/seo.md)
