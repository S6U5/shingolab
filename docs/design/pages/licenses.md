---
title: "ライセンスページ"
path: /licenses/
source: apps/web/src/pages/licenses.astro
status: active
updated: 2026-05-14
---

# ライセンス (`/licenses/`)

## 役割

サイトで使用しているオープンソースソフトウェアのライセンス表示。

## セクション構成

1. **導入文** — OSSへの謝辞
2. **サイト出力に含まれるライブラリ** — React, Astro 等（カード一覧）
3. **ビルドツール・プラグイン** — Tailwind CSS, Shiki, rehype-mermaid 等
4. **フォント** — Noto Sans JP, Inter, JetBrains Mono
5. **ライセンス全文** — MIT, MPL-2.0, Apache-2.0, OFL-1.1
6. **最終更新日**

## データ構造

ライブラリ情報はページ内にハードコードされた配列で管理。

```typescript
{ name, version, license, copyright, url }
```

## デザイン方針

- `page-shell` コンテナ
- ライブラリカード: `rounded-xl border border-border p-4`
- ライセンスバッジ: `text-xs font-mono px-2 py-0.5 rounded-full bg-border text-text/60`
- ライセンス全文: `font-mono whitespace-pre-wrap` で等幅表示
