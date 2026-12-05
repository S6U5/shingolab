---
name: content-maintenance
description: >
  shingolab Vault（blog/projects）のコンテンツ整備スキル。
  YAMLフロントマターのバリデーション、公開前チェック、タグ整合性、
  下書き状況の一覧表示、孤立添付ファイルの検出を行う。
  以下のいずれかに該当する発言では積極的にトリガーする:
  「メンテナンスして」「チェックして」「公開前チェック」「下書き一覧」「ドラフト確認」
  「YAML確認」「フロントマター修正」「タグ整理」「orphan check」「添付ファイル確認」
  「content-maintenance」「ブログ整備」「記事整備」。
  記事の公開準備や品質チェックに関するあらゆる依頼に積極的にトリガーすること。
---

# content-maintenance

shingolab Vault のブログ記事・プロジェクトページのコンテンツ品質を維持する。

## Vault ルート

```
apps/web/src/content/
```

## コレクション定義

### blog/

| フィールド | 型 | 必須 | デフォルト | バリデーション |
|---|---|---|---|---|
| `title` | string | YES | — | 空文字不可 |
| `description` | string | YES | — | 空文字不可。20-160文字推奨（SEO） |
| `pubDate` | date | YES | — | `YYYY-MM-DD` 形式 |
| `updatedDate` | date | no | — | `YYYY-MM-DD` 形式。pubDate以降であること |
| `tags` | string[] | YES | — | 1つ以上。小文字kebab-case推奨 |
| `category` | enum | no | `"tech"` | `"tech"` \| `"note"` のみ |
| `draft` | boolean | no | `false` | — |
| `noindex` | boolean | no | `false` | — |
| `heroImage` | string | no | — | attachments/ 配下の画像パスまたは外部URL |

### projects/

| フィールド | 型 | 必須 | デフォルト | バリデーション |
|---|---|---|---|---|
| `title` | string | YES | — | 空文字不可 |
| `description` | string | YES | — | 空文字不可。20-160文字推奨（SEO） |
| `pubDate` | date | YES | — | `YYYY-MM-DD` 形式 |
| `updatedDate` | date | no | — | `YYYY-MM-DD` 形式 |
| `tags` | string[] | YES | — | 1つ以上 |
| `heroImage` | string | no | — | — |
| `featured` | boolean | no | `false` | — |
| `draft` | boolean | no | `false` | — |
| `noindex` | boolean | no | `false` | — |

## チェック項目

ユーザーの指示に応じて以下を実行する。「メンテナンスして」等の包括的指示なら全項目を実行。

### 1. YAML バリデーション

全ファイルを Read で読み、以下を検証:

- **必須フィールド**: title, description, pubDate, tags が存在し非空か
- **型チェック**: pubDate/updatedDate が YYYY-MM-DD 形式か
- **enum チェック**: blog の category が "tech" または "note" か
- **日付整合**: updatedDate が存在する場合、pubDate 以降か
- **tags 配列**: tags が空配列 `[]` でないか

問題を一覧で報告し、ユーザー確認後に修正する。

### 2. 公開前チェック（Publish Readiness）

`draft: true` のファイルを対象に、公開に必要な条件を確認:

- [ ] title が具体的か（テンプレートのままでないか）
- [ ] description が 20文字以上あるか（SEO最低ライン）
- [ ] tags が 1つ以上あるか
- [ ] 本文が十分な量あるか（目安: 3行以上）
- [ ] heroImage が設定されているか（推奨、必須ではない）

チェックリスト形式で報告する。

### 3. 下書き一覧

```bash
grep -rl "draft: true" blog/ projects/ 2>/dev/null
```

下書き記事の一覧を title + pubDate と共に表示する。

### 4. タグ整合性

全ファイルからタグを収集し:

- 使用頻度の一覧を表示
- 表記ゆれの検出（大文字/小文字、ハイフン有無、単数/複数）
- 1回しか使われていないタグをリストアップ

### 5. 孤立添付ファイル

`attachments/` 内のファイルが、いずれの記事からも参照されていないか確認:

```bash
# attachments/ のファイル一覧を取得
ls attachments/

# 各ファイル名が blog/ や projects/ の .md 内で参照されているか grep
```

参照されていないファイルを報告する。

### 6. ファイル名チェック

- blog: ケバブケースの英数字（例: `hello-world.md`, `mermaid-in-astro.md`）
- projects: 同上
- 日本語ファイル名・スペース含みファイル名を検出（URLスラグに影響するため）

## 出力フォーマット

問題をカテゴリ別にまとめて報告する:

```
## YAML バリデーション
- [ERROR] blog/draft-post.md: description が空
- [WARN]  blog/hello-world.md: heroImage 未設定

## タグ整合性
- "astro" (2回) / "Astro" (1回) → 表記ゆれ

## 孤立添付ファイル
- attachments/unused-image.png → どの記事からも参照なし
```

`[ERROR]` = 公開時に問題になる、`[WARN]` = 推奨事項。

## 修正の実行

報告後、ユーザーが修正を指示した場合のみ Edit ツールで修正する。
自動修正は行わない（特に title や description はユーザーの意図が必要なため）。
