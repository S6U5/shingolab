---
title: "SEO・OGP・構造化データ"
status: active
created: 2026-03-13
updated: 2026-10-16
depends_on: [architecture/overview, features/content]
feature_code: SEO
---

本機能は AC を 2 系統（SEO/OGP メタタグ系の `SEO-AC*` と BreadcrumbList 構造化データ系の `BC-AC*`）で管理する。テスト ID も同様に `SEO-E*` / `BC-E*` を共存させる。

# SEO・OGP・構造化データ

## メタタグ・OGP

`BaseHead.astro` で全ページ共通のメタタグを管理する。

| メタタグ | 内容 |
|---------|------|
| `<title>` | ページごとにユニーク（例: `記事タイトル - ShingoLab`）。ページ名がサイト名と同じときは `ShingoLab - Projects` のように区分名を付け、サイト名を重ねない |
| `<meta name="description">` | 各ページに個別設定（同じ文を使い回さない） |
| `<h1>` | 1ページに1つ。記事・プロジェクトはレイアウトがタイトルを `<h1>` で出すので、本文 Markdown の先頭に `# タイトル` を書かない |
| `<link rel="canonical">` | 全ページで出力（BaseHead で自動設定） |
| `article:published_time` | 記事ページのみ、公開日を出力 |
| OGP (`og:*`) | type, title, description, url, image, site_name, locale |
| Twitter Card | `summary_large_image` 形式 |

## OGP 画像自動生成

`satori` で記事ごとの OGP 画像をビルド時に生成する。SNS シェア用の **OG 画像** と、一覧画面のフォールバック用 **カード画像** を別エンドポイントで生成する。

### SNS 用 OG 画像（1200x630）

| 項目 | 仕様 |
|------|------|
| エンドポイント | `src/pages/og/[...slug].png.ts` → `/og/blog/{id}.png` / `/og/projects/{id}.png` |
| 方式 | JSX → SVG → PNG 変換（satori + sharp、`lib/og-image.ts`） |
| 内容 | フルロゴ + 記事タイトル + ゴールドアクセント |
| コスト | ビルド時に全記事分を静的生成。ランタイムコストゼロ |
| デフォルト | `/og/default.png` を動的生成 |

### 一覧カード用画像（プロジェクトのみ）

プロジェクト一覧のサムネイルは SNS 用とは別の比率・装飾で生成。

| 項目 | 仕様 |
|------|------|
| エンドポイント | `/og/projects/{id}/card.png` |
| サイズ | 1200x800（3:2） |
| 構図 | 暗背景 + 回路風グリッド + `PRJ-NNN`/年 + 大タイトル |
| 実装 | `lib/card-image.ts#generateProjectCardImage` |

ブログのカードは SNS 用 OG 画像（`/og/blog/{id}.png`）をそのままフォールバックとして使う。

## 構造化データ（JSON-LD）

| ページ | スキーマ | 目的 |
|-------|---------|------|
| 全ページ共通 | `WebSite` + `Person` | サイト情報・著者情報 |
| 全ページ共通 | `BreadcrumbList` | パンくずリスト（SERPに階層表示） |
| Blog 個別記事 | `BlogPosting` | リッチリザルト（公開日・著者・画像） |

### BreadcrumbList（追加予定）

全ページにパンくずリストの構造化データを出力する。

```
ホーム > Blog > 記事タイトル
ホーム > Projects > プロジェクト名
ホーム > About
```

SERP にサイト階層が表示され、CTR 向上が見込める。

### BlogPosting 拡張（追加予定）

| プロパティ | 値 | 備考 |
|-----------|-----|------|
| `timeRequired` | `"PT5M"` 等 | 推定読了時間（ISO 8601 duration） |

## サイトマップ

`@astrojs/sitemap` で自動生成。`/dev/` と `noindex: true` のページはフィルタで除外。

## RSS フィード

`@astrojs/rss` で `/rss.xml` に配信。`draft: false` の記事のみ含む。

## Canonical URL

- 全ページで `<link rel="canonical">` を出力
- `www` と non-www の統一は `.htaccess` で 301 リダイレクト
- 末尾スラッシュの統一: 本番ビルドのみ `trailingSlash: 'always'`（`astro.config.mjs` で `process.env.NODE_ENV === "production"` で切替）。dev サーバは `'ignore'` にして `/og/[...slug].png` 等の拡張子付き endpoint が 404 にならないようにする。本番出力 (`dist/`) のファイル構造とリンクは「常にスラッシュ付き」で統一。詳細は [`docs/runbooks/dev-og-image-404.md`](../runbooks/dev-og-image-404.md) 参照

## robots.txt

```
User-agent: *
Allow: /
Disallow: /dev/

Sitemap: https://shingolab.com/sitemap-index.xml
```

## 画像の alt テキスト運用

SEO とアクセシビリティの両面で重要。

| ルール | 説明 |
|--------|------|
| 全画像に alt 必須 | 装飾画像は `alt=""` で明示的に空にする |
| ファイル名 = alt | `rehype-auto-alt` プラグインがファイル名を alt に変換。画像リネームで対応 |
| スクリーンショット | 内容を端的に説明する名前に（例: `terminal-output-aws-cli.png`） |
| 記事のヒーロー画像 | 記事の内容を反映した名前に |

## 内部リンク戦略

| 手法 | 説明 | 実装状況 |
|------|------|---------|
| TF-IDF 関連記事 | 記事下部に内容が近い記事を自動表示 | ✅ 実装済み |
| カテゴリ/タグページ | ハブページとして機能。記事 → タグ → 記事の回遊 | ✅ 実装済み |
| 記事内の自然なリンク | 関連する自分の記事へ本文中からリンク | 手動運用 |
| パンくずリスト | BreadcrumbList で階層構造を明示 | 追加予定 |

## SEO チェックリスト

- [x] `<title>` がページごとにユニーク
- [x] `<meta name="description">` が各ページに設定済み
- [x] OGP 画像が全ページで生成される
- [x] JSON-LD 構造化データが出力される
- [x] サイトマップが自動生成される
- [x] robots.txt が配置されている
- [x] canonical URL が全ページに設定されている
- [ ] BreadcrumbList 構造化データの追加
- [ ] BlogPosting に `timeRequired` の追加
- [ ] Lighthouse SEO スコア 95+ の定期検証

## Acceptance Criteria

### SEO / OGP メタタグ（feature_code: SEO）

| AC-ID    | 形式            | 受け入れ条件                                                                                  | テスト ID  |
|----------|----------------|--------------------------------------------------------------------------------------------|-----------|
| SEO-AC01 | Ubiquitous      | 全ページに description / OGP (`og:title` `og:type` `og:url` `og:image`) / canonical / sitemap / RSS の参照リンクが出力される | SEO-E01   |
| SEO-AC02 | Event-driven    | ブログ記事ページにアクセスしたとき、`og:type=article` と `article:published_time` メタタグが出力される       | SEO-E02   |
| SEO-AC03 | Ubiquitous      | トップページの JSON-LD は `WebSite` 型として出力される                                            | SEO-E03   |
| SEO-AC04 | Event-driven    | ブログ記事ページにアクセスしたとき、JSON-LD として `BlogPosting` 型が出力される                          | SEO-E04   |
| SEO-AC05 | Ubiquitous      | トップ・Blog・About・Projects・各プロジェクトのページは、それぞれ異なる description を持つ                  | SEO-B01   |
| SEO-AC06 | Unwanted        | `<title>` にサイト名 `ShingoLab` を2回含めない                                                    | SEO-U01, SEO-U02, SEO-B02 |
| SEO-AC07 | Ubiquitous      | 全ページで `<h1>` は1つだけ出力される                                                            | SEO-B03   |

### BreadcrumbList 構造化データ（feature_code: BC）

| AC-ID    | 形式            | 受け入れ条件                                                                | テスト ID                           |
|----------|----------------|---------------------------------------------------------------------------|------------------------------------|
| BC-AC01  | Event-driven    | ブログ記事ページにアクセスしたとき、3 階層 (`ホーム > Blog > 記事タイトル`) の BreadcrumbList JSON-LD が出力される | BC-E01                  |
| BC-AC02  | Event-driven    | ブログ一覧・About・Projects・タグページにアクセスしたとき、対応する階層の BreadcrumbList が出力される          | BC-E02, BC-E03, BC-E04, BC-E06 |
| BC-AC03  | Ubiquitous      | BreadcrumbList の全アイテムは schema.org 推奨に従い `item` (URL) を持つ              | BC-E08                              |
| BC-AC04  | Ubiquitous      | BreadcrumbList の `position` は 1 から連番で設定される                            | BC-E09                              |
| BC-AC05  | Unwanted        | トップページ (`/`) には BreadcrumbList JSON-LD を出力しない                       | BC-E10                              |

## Test Plan

- SEO / OGP メタタグ E2E テスト: [`docs/testing/test-spec.md`](../testing/test-spec.md) §3.11
- BreadcrumbList 構造化データ E2E テスト: [`docs/testing/test-spec.md`](../testing/test-spec.md) §3.4

## パフォーマンス監視（Lighthouse CI 代替）

Lighthouse CI は見送り。代替として以下の運用で監視する。

| 手法 | 頻度 | コスト |
|------|------|--------|
| デプロイ後の手動 Lighthouse 確認 | 毎デプロイ | 無料 |
| Unlighthouse でローカル一括チェック | 月次 or 大きな変更時 | 無料 |

## Open Questions

- プライバシーポリシーページの BreadcrumbList テスト (BC-E05) は未実装。次の機会に追加する
- `docs/testing/test-spec.md` §3.10 の RG-E01/RG-E02/RG-E03 は `seo.spec.ts` のテストと内容が重複している。回帰テスト側に統合するか SEO 側を消すかの整理は別 PR で

## 参照

- [コンテンツ管理](content.md)
- [推定読了時間](reading-time.md)（`timeRequired` 連携）
- [ホスティング](../infrastructure/hosting.md)（`.htaccess` でのリダイレクト設定）
