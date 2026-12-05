---
title: "Portfolio ページ"
path: [/projects/, /projects/[slug]/]
source: [apps/web/src/pages/projects/index.astro, apps/web/src/pages/projects/[...slug].astro]
status: active
updated: 2026-11-13
---

# Portfolio (`/projects/`)

## 役割

制作実績・個人開発のプロジェクトの一覧と詳細を表示する。画面に出す呼び方は、日本語は「プロジェクト」、英語は「Projects」に揃える（メニュー・見出し・タイトル・パンくず・ホームの入口）。「プロダクト」は使わない。製品でないもの（こういうことをやっています、という取り組み）も同じ名前で載せられるようにするため。

## 一覧ページ (`/projects/`)

### セクション構成

- **プロジェクトのカード一覧** — タイトル・説明・技術スタック・リンク付き

## 詳細ページ (`/projects/[slug]/`)

### セクション構成

1. **タイトル + 説明**
2. **技術スタックバッジ**
3. **外部リンク** — Live Site / GitHub
4. **本文** — MDX コンテンツ

### LP の型

frontmatter に `layout: landing` を書いた制作物は、記事の型でなく LP の型で出る(ヒーロー → 画面 → 裏側 → リンク)。画面設計は [project-landing.md](project-landing.md)。

## デザイン方針

- メインホーム寄りのデザイン
- `featured: true` のプロジェクトはメインホームにも表示
- 背景の Canvas(文字の雨)は出さない(`Layout` の `background={false}`)。読むページでは動かさない
