---
title: "デジタル名刺"
path: /business-card/
source: apps/web/src/pages/business-card.astro
status: active
updated: 2026-05-14
---

# デジタル名刺 (`/business-card/`)

`noindex` — 検索エンジンには登録しない。

## 役割

s6u5 のデジタル名刺。プロフィールとSNSリンクをカード形式で表示する。

## セクション構成

1. **プロフィール** — 名前（s6u5）、肩書き、自己紹介文
2. **リンク一覧** — GitHub / X / Blog / About（アイコン付きカード）

## デザイン方針

- 中央寄せの縦レイアウト: `flex items-center justify-center min-h-[70vh]`
- カード幅: `max-w-sm`
- リンクカード: `flex items-center gap-3 px-4 py-3 rounded-xl hover:bg-border/30 transition-colors`
- SVG アイコン: `w-5 h-5 text-text/70`
