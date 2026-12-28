---
title: "コンテンツ管理"
status: active
created: 2026-03-13
updated: 2026-12-26
depends_on: [architecture/overview]
feature_code: CT
---

# コンテンツ管理

## Content Collections

Astro の Content Collections（Zod バリデーション付き）で MDX コンテンツを型安全に管理する。

### Blog スキーマ

```typescript
const blogSchema = ({ image }) => z.object({
  title: z.string(),
  description: z.string(),
  pubDate: z.coerce.date(),
  updatedDate: optionalDate, // 空欄(null)は未指定として扱う
  tags: z.array(z.string()),
  category: z.enum(CATEGORY_IDS).default("tech"),
  draft: z.boolean().default(false),
  noindex: z.boolean().default(false),
  heroImage: image().optional(),
});
```

### Project スキーマ

```typescript
const projectSchema = z.object({
  title: z.string(),
  description: z.string(),
  pubDate: z.coerce.date(),
  updatedDate: optionalDate, // 空欄(null)は未指定として扱う
  tags: z.array(z.string()),
  stack: z.array(z.string()).optional(),
  status: z.enum(["live", "wip", "archived", "concept"]).optional(),
  featured: z.boolean().default(false),
  draft: z.boolean().default(false),
  noindex: z.boolean().default(false),
  layout: z.enum(["article", "landing"]).default("article"),
  tagline: z.string().optional(),
  links: z.array(z.object({ label: z.string(), url: httpsUrl })).default([]),
  install: z.string().optional(),
  facts: z.array(z.object({ label: z.string(), value: z.string() })).default([]),
  heroAlt: z.string().optional(),
  heroImage: image().optional(),
  galleries: z.array(z.object({ label, title, lead?, kind: "stack" | "tabs" | "small" | "medium", items: 図[] })).default([]),
  screens: z.array(z.object({ image: image(), alt: z.string(), caption: z.string() })).default([]),
});
```

| フィールド | 用途 |
|------------|------|
| `layout` 以下の LP 用の項目 | 制作物の LP。詳しくは [project-landing.md](project-landing.md) |
| `stack` | カード下部に表示する技術スタック。未設定時は `tags` を流用 |
| `status` | カード上部のステータスバッジ。`live`/`wip`/`archived`/`concept` |
| `featured` | 一覧で最上段に並べる |

### ファイル配置

| パス | 内容 |
|------|------|
| `apps/web/src/content/blog/` | ブログ記事（.md/.mdx） |
| `apps/web/src/content/projects/` | プロジェクト（.md/.mdx） |
| `apps/web/src/content/attachments/` | 画像（Obsidian Vault 互換） |

### ファイル名規約

- ASCII のみ（日本語ファイル名は使用しない）
- `draft: false` の記事のみ本番表示（`DEV` モードでは全記事表示）

## サムネイル画像

| 項目 | ブログ | プロジェクト |
|------|--------|--------------|
| フィールド | `heroImage`（frontmatter） | `heroImage`（frontmatter） |
| 型 | `image()` — `src/content/attachments/` 内の画像を自動最適化 | 同左 |
| カード表示比率 | `aspect-ratio: 1200/630` | `aspect-ratio: 3/2` |
| フォールバック | `/og/blog/{id}.png` — OG 画像をそのまま流用 | `/og/projects/{id}/card.png` — 回路装飾 + `PRJ-NNN` + タイトル（1200x800） |
| 記事詳細表示 | heroImage 設定時のみヘッダー下に表示 | 同左 |
| 遅延読み込み | カード内の画像は `loading="lazy"` | 同左 |

プロジェクト用カード画像生成は `apps/web/src/lib/card-image.ts`。

## Obsidian 連携フロー

```
Obsidian (下書き)
  → MDX として整形（フロントマター追加・Wikilink 除去）
  → 記事リポジトリ shingolab-content の blog/ にファイルを配置
  → git push → 記事リポジトリの Actions が build-deploy.yml を呼ぶ → 自動デプロイ
```

- Vault は非公開のリポジトリ `shingolab-content`。手元では `apps/web/src/content/` に clone する（[ADR-0005](../decisions/0005-split-content-repository.md)）
- カスタムアイコンは `_icons/shingo/` に格納
- Templater & カスタムソートプラグインを使用

## カテゴリ定義

`apps/web/src/lib/categories.ts` で管理。

| ID | 表示名 |
|----|--------|
| `tech` | Tech |
| `note` | Note |

## Acceptance Criteria

| AC-ID    | 形式            | 受け入れ条件                                                                | テスト ID            |
|----------|----------------|---------------------------------------------------------------------------|---------------------|
| CT-AC01  | Ubiquitous      | blog コレクションは `title` `description` `pubDate` `tags` を必須フィールドとして要求する         | CT-U01              |
| CT-AC02  | Ubiquitous      | blog の `category` は `CATEGORY_IDS` のみを受け付け、未指定時は `tech` がデフォルト          | CT-U02              |
| CT-AC03  | Ubiquitous      | blog / projects の `draft` と `noindex` は boolean で、未指定時は `false` がデフォルト       | CT-U03              |
| CT-AC04  | Unwanted        | 本番ビルドでは `draft: true` の記事を出力しない                                       | CT-B01              |
| CT-AC05  | Unwanted        | sitemap.xml と RSS には `noindex: true` の記事を含めない                              | CT-B02, CT-B03      |
| CT-AC06  | Unwanted        | blog / projects の `updatedDate` が空欄のとき、1970 年と読まず未指定として扱う             | CT-U04              |

> CT-AC01〜AC03・AC06 はユニットテストで、CT-AC04/AC05 はビルド出力検査でそれぞれ担保済み。CT-B02/B03 の noindex 検出は現状 fixture 不在のため vacuous true で通るが、indexable 記事の存在検査で no-op を防いでいる（Open Questions 参照）。

## Test Plan

- スキーマ unit テスト: [`docs/testing/test-spec.md`](../testing/test-spec.md) §3.14
- ビルド出力検査: [`docs/testing/test-spec.md`](../testing/test-spec.md) §3.15

## Open Questions

- 現状 `noindex: true` の記事が存在しないため CT-B02/B03 の noindex 排除アサーションは vacuous true。`src/pages/rss.xml.ts` は `listPublishedPosts` を使うのみで noindex フィルタを持たないため、noindex 記事が追加された時点で CT-B03 が失敗する可能性がある（fixture 追加 or RSS 側フィルタ修正は次の課題）

## 参照

- [制作物の LP](project-landing.md)
- [関連記事レコメンド](related-posts.md)
- [SEO・OGP](seo.md)
- [アーキテクチャ概要](../architecture/overview.md)
