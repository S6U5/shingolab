---
title: "Xserver ホスティング・セキュリティ・キャッシュ"
status: active
created: 2026-03-14
updated: 2026-05-14
depends_on: [infrastructure/deployment]
---

# ホスティング・セキュリティ・キャッシュ

## ホスティング環境

| 項目 | 設定 |
|------|------|
| サーバー | Xserver |
| ドメイン | shingolab.com |
| SSL | 無料独自 SSL（Let's Encrypt、自動更新） |
| SSH | ポート 10022、公開鍵認証 |
| デプロイ | rsync で `dist/` を `public_html/` へ差分同期 |

## セキュリティヘッダー（.htaccess）

`public/.htaccess` に配置。デプロイ時は `--exclude='.htaccess'` で上書きを防止。

| ヘッダー | 値 |
|---------|-----|
| X-Content-Type-Options | `nosniff` |
| X-Frame-Options | `DENY` |
| X-XSS-Protection | `1; mode=block` |
| Referrer-Policy | `strict-origin-when-cross-origin` |
| Permissions-Policy | `camera=(), microphone=(), geolocation=()` |
| Strict-Transport-Security | `max-age=31536000; includeSubDomains` |

CSP は Astro 6 Built-in CSP API で管理。

## リダイレクト

| ルール | 方式 |
|-------|------|
| HTTP → HTTPS | `.htaccess` RewriteRule（301） |
| www → non-www | `.htaccess` RewriteRule（301） |
| 末尾スラッシュ統一 | `astro.config.mjs` で本番のみ `trailingSlash: 'always'`（dev は `'ignore'`、理由は [`docs/runbooks/dev-og-image-404.md`](../runbooks/dev-og-image-404.md) 参照） |

## キャッシュ戦略

| 対象 | キャッシュ期間 | 理由 |
|------|-------------|------|
| CSS / JS | 1年 (`max-age=31536000, immutable`) | Astro がハッシュ付きファイル名を生成 |
| 画像（WebP/PNG/SVG） | 1年 (`max-age=31536000, immutable`) | 同上 |
| 画像（AVIF） | 1年 (`max-age=31536000, immutable`) | ハッシュ付きのため安全 |
| 画像（JPEG） | 1年 (`max-age=31536000, immutable`) | 同上 |
| フォント（woff2） | 1年 | 変更頻度が極めて低い。Astro Fonts API のセルフホスト配信物もハッシュ付き |
| HTML | `must-revalidate, max-age=0` | 毎回サーバに問い合わせて 304 を取得 |
| RSS (`application/rss+xml`) | 1時間 (`max-age=3600`) | 更新頻度は月2本程度 |
| sitemap.xml (`application/xml`) | 1時間 (`max-age=3600`) | 同上 |

### .htaccess 追加設定例

```apache
# AVIF/JPEG キャッシュ追加
AddType image/avif .avif
ExpiresByType image/avif "access plus 1 year"
ExpiresByType image/jpeg "access plus 1 year"

# RSS/XML キャッシュ追加
ExpiresByType application/rss+xml "access plus 1 hour"
ExpiresByType application/xml "access plus 1 hour"
```

gzip 圧縮: `mod_deflate` で text/html, text/css, application/javascript 等を圧縮。

## エラーページ

```apache
ErrorDocument 404 /404.html
```

Astro の `src/pages/404.astro` → ビルド時に `dist/404.html` を生成。

## バックアップ

| 対象 | 方法 | 頻度 |
|------|------|------|
| ソースコード | GitHub リポジトリ | push ごと |
| ビルド成果物 | GitHub Actions アーティファクト | デプロイごと |
| Xserver 上のファイル | Xserver 自動バックアップ（過去14日分） | 日次 |

ソースが GitHub にある限り `astro build` で何度でも再生成可能。

## 参照

- [デプロイ](deployment.md)
- [SEO](../features/seo.md)（robots.txt、canonical URL）
