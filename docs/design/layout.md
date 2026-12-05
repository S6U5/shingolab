---
title: "レイアウト・レスポンシブ設計"
status: active
created: 2026-05-14
updated: 2026-05-14
depends_on: [design/tokens]
---

# レイアウト・レスポンシブ設計

## コンテナ

| クラス | max-width | padding-inline | padding-block | 用途 |
|--------|----------|---------------|---------------|------|
| `.site-shell` | 56rem (896px) | 1.5rem (24px) | — | ヘッダー・フッター等の横幅制御 |
| `.page-shell` | 56rem (896px) | 1.5rem (24px) | 3rem (48px) | ページ本文エリア |

すべて `margin-inline: auto` で中央寄せ。

## レスポンシブブレークポイント

Tailwind CSS v4 のデフォルトブレークポイントを使用。

| プレフィックス | 幅 | 用途 |
|--------------|-----|------|
| (なし) | 0px〜 | モバイルファースト |
| `sm:` | 640px〜 | 小型タブレット |
| `md:` | 768px〜 | タブレット / デスクトップ切替 |
| `lg:` | 1024px〜 | デスクトップ |
| `xl:` | 1280px〜 | ワイドデスクトップ |

## レスポンシブパターン

### ナビゲーション

| 要素 | モバイル (< md) | デスクトップ (md〜) |
|------|----------------|-------------------|
| ヘッダーナビ | 非表示 | `flex items-center gap-6` |
| ハンバーガーボタン | 表示 | `md:hidden` |
| MobileMenu ドロップダウン | 絶対位置で展開 | `md:hidden` |

### グリッドレイアウト

| コンテンツ | モバイル | sm (640px〜) | lg (1024px〜) |
|----------|--------|-------------|--------------|
| ブログ記事一覧 | 1列 | `sm:grid-cols-2` | — |
| ホーム 最新記事 | 1列 | `sm:grid-cols-3` | — |
| ホーム プロジェクト | 1列 | `sm:grid-cols-2` | — |
| 関連記事 | 1列 | `sm:grid-cols-2` | `lg:grid-cols-3` |

### サイドバー（目次）

| 要素 | モバイル〜lg | xl (1280px〜) |
|------|------------|--------------|
| TableOfContents | 非表示 | `xl:block` |
| 位置 | — | `sticky top-24` |
| 幅 | — | `max-w-xs (320px)` |

## ヘッダーレイアウト

```
┌──────────────────────────────────────────────┐
│ [ShingoLab]  Blog  Projects  About  [☀/🌙] [≡] │
│ ← logo+nav (left) →        ← controls (right) → │
└──────────────────────────────────────────────┘
```

- `flex items-center justify-between py-4`
- ロゴ + ナビ: `flex items-center gap-6`
- コントロール: `flex items-center gap-2`
- 下線: `border-b border-border`

## フッターレイアウト

- `border-t border-border`
- `py-6 text-center text-sm text-text/50`
- ナビリンク: `flex justify-center gap-4 mb-2`
- コピーライト: `© {year} ShingoLab`

## 参照

- [デザイントークン](tokens.md)
- [ページ設計](pages/_index.md)
