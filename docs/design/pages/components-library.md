---
title: "コンポーネントライブラリ"
path: /projects/shingolab/components/
source: apps/web/src/pages/projects/shingolab/components.astro
status: active
updated: 2026-05-14
---

# コンポーネントライブラリ (`/projects/shingolab/components/`)

## 役割

サイトで使用しているデザインシステムのショーケース。全コンポーネントの実例を一覧表示する。

## セクション構成

1. **Typography** — 3フォントファミリーの表示例（heading / sans / mono）
2. **Colors** — デザイントークン5色のスウォッチ + Hex値 + ダーク/ライト比較
3. **Buttons** — Primary / Secondary / Icon / Text link の4バリエーション
4. **Tags & Badges** — Blog tag / Tech badge / CategoryBadge / DraftBadge
5. **Cards** — BlogPostCard（実データ）+ モックカード
6. **Navigation** — ヘッダー + MobileMenu の実例
7. **Code Block** — CopyCodeButton 付きコードブロック
8. **Footer** — Footer コンポーネント
9. **Table of Contents** — TableOfContents コンポーネント
10. **Mermaid Zoom** — MermaidZoom コンポーネント
11. **Spacing Reference** — スペーシングクラス一覧

## 使用コンポーネント（全種）

ThemeToggle, MobileMenu (`client:load`), CopyCodeButton, CategoryBadge, DraftBadge, BlogPostCard, Footer, TableOfContents, MermaidZoom

## デザイン方針

- `page-shell` コンテナ
- セクション見出し: `text-2xl font-bold font-heading mb-6 pb-2 border-b border-border`
- カラーグリッド: `grid grid-cols-2 sm:grid-cols-3 gap-4`
