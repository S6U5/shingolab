---
title: "テスト仕様書 - 2026年5月リリース機能"
status: active
created: 2026-05-14
updated: 2026-05-14
depends_on: [features/reading-time, features/share-buttons, features/seo]
---

# テスト仕様書

## 1. テスト方針

### 1.1 テスト戦略

本テスト仕様書は 2026 年 5 月リリースの以下 6 機能を対象とする。

| # | 機能 | テスト重点 |
|---|------|-----------|
| 1 | 推定読了時間 | 計算ロジックの正確性、表示箇所の網羅性、構造化データ連携 |
| 2 | シェアボタン | リンク生成の正確性、Clipboard API 動作、アクセシビリティ |
| 3 | BreadcrumbList 構造化データ | 全主要ページでの JSON-LD 出力、スキーマ準拠 |
| 4 | Astro Fonts API 移行 | フォント適用、旧タグ削除の確認 |
| 5 | htaccess キャッシュ補完 | AVIF/JPEG/RSS/XML のキャッシュディレクティブ |
| 6 | 前後ナビ削除 | 回帰テスト（nav 要素が存在しないこと） |

### 1.2 テストピラミッド

```
        E2E テスト（Playwright）
       ─────────────────────────
      統合テスト（ビルド検証）
     ───────────────────────────
    ユニットテスト（Vitest 推奨）
```

- ユニットテスト: 純粋関数（`calculateReadingTime`）に対して境界値・異常系を網羅する
- E2E テスト: ユーザー視点で表示・操作・構造化データを検証する。POM（Page Object Model）設計に従う
- 静的検証: htaccess の設定値は目視レビューまたは grep ベースの CI チェックで担保する

### 1.3 テスト設計原則

- 既存の POM 設計（`tests/e2e/pages/`）を拡張する形で新しいロケータ・メソッドを追加する
- テストデータとして既存の記事（`hello-world` 等）を使用する
- Flaky テストを避けるため、タイムアウトやリトライの設定は `playwright.config.ts` に従う
- URL は **末尾スラッシュ付き** で書く。`BasePage.navigateTo` が `withTrailingSlash` で正規化するが、`<a href="...">` セレクタや `toHaveURL("...")` も直接書くので末尾スラッシュ付きで揃える（理由は [`docs/runbooks/dev-og-image-404.md`](../runbooks/dev-og-image-404.md) 参照）
- モバイル幅でしか発生しない挙動を検証するテストは `test.skip(isMobile, ...)` / `test.skip(!isMobile, ...)` を明示し、プロジェクト (`chromium` / `webkit` / `mobile-chrome`) ごとの有効性を意図的に切り分ける

## 2. テスト区分

### 2.1 ユニットテスト対象

| 対象 | ファイル | 理由 |
|------|---------|------|
| `calculateReadingTime` | `src/lib/reading-time.ts` | 純粋関数であり、入出力が明確。境界値・異常系のテストが多数必要 |

### 2.2 E2E テスト対象

| 対象 | 理由 |
|------|------|
| 読了時間の表示 | DOM 上の表示テキストを確認する必要がある |
| JSON-LD（timeRequired, BreadcrumbList） | レンダリング後の `<script>` タグ内容を検証する |
| シェアボタン | リンク属性、クリック動作、Clipboard API をブラウザ上で検証する |
| フォント適用 | CSS 変数・`@font-face` の存在をブラウザで確認する |
| 前後ナビ削除 | DOM に nav 要素が存在しないことを確認する回帰テスト |

### 2.3 静的検証（手動 / CI）

| 対象 | 理由 |
|------|------|
| htaccess | Apache ディレクティブはブラウザテストで検証不可。ファイル内容の grep チェックで担保する |

## 3. テストケース一覧

### 3.1 推定読了時間 - ユニットテスト

> **該当テストファイル**: [`apps/web/src/lib/__tests__/reading-time.test.ts`](../../apps/web/src/lib/__tests__/reading-time.test.ts)
> **対応 AC**: RT-AC01, RT-AC02, RT-AC03, RT-AC04, RT-AC05 ([`docs/features/reading-time.md`](../features/reading-time.md#acceptance-criteria))

| テストID | テスト名 | テスト種別 | 前提条件 | テスト手順 | 期待結果 | 優先度 |
|---------|---------|-----------|---------|-----------|---------|-------|
| RT-U01 | 日本語のみの記事で正しい読了時間を返す | Unit | なし | 400 文字の日本語テキストを `calculateReadingTime` に渡す | 1（分）を返す | P1 |
| RT-U02 | 英語のみの記事で正しい読了時間を返す | Unit | なし | 200 語の英語テキストを `calculateReadingTime` に渡す | 1（分）を返す | P1 |
| RT-U03 | 日本語・英語混在記事で正しい読了時間を返す | Unit | なし | CJK 200 文字 + Latin 100 語のテキストを渡す | ceil(200/400 + 100/200) = 1（分）を返す | P1 |
| RT-U04 | コードブロックが 1/3 の重みで計算される | Unit | なし | 1200 文字の日本語コードブロックのみの記事を渡す | ceil(1200/400 * 1/3) = 1（分）を返す | P1 |
| RT-U05 | Mermaid ブロックが除外される | Unit | なし | Mermaid ブロック + 400 文字の日本語テキストを渡す | 1（分）を返す（Mermaid 部分は 0） | P1 |
| RT-U06 | 空文字列で最低 1 分を返す | Unit | なし | 空文字列 `""` を渡す | 1（分）を返す | P1 |
| RT-U07 | Markdown 記法が除去されてカウントされる | Unit | なし | 見出し・リンク・強調を含むテキストを渡す | Markdown 記法のトークンがカウントされない | P2 |
| RT-U08 | コードブロックとテキストが混在する記事 | Unit | なし | 日本語テキスト 400 文字 + 英語コードブロック 600 token の記事を渡す | ceil(400/400 + 600/200 * 1/3) = 2（分）を返す | P1 |
| RT-U09 | 複数の Mermaid ブロックがすべて除外される | Unit | なし | 2 つの Mermaid ブロックとテキストを渡す | Mermaid 部分がすべて除外されること | P2 |
| RT-U10 | 1 分未満は切り上げて 1 分になる | Unit | なし | CJK 1 文字のみのテキストを渡す | 1（分）を返す | P2 |
| RT-U11 | 切り上げが正しく動作する | Unit | なし | 440 文字の日本語テキスト（1.1 分）を渡す | 2（分）を返す | P2 |
| RT-U12 | 画像記法が除外される | Unit | なし | `![alt](url)` のみの記事を渡す | alt テキスト分の文字数のみカウントされる | P3 |
| RT-U13 | 日本語 800 文字で 2 分を返す | Unit | なし | 800 文字の日本語テキストを渡す | 2（分）を返す | P2 |
| RT-U14 | 英語 400 語で 2 分を返す | Unit | なし | 400 語の英語テキストを渡す | 2（分）を返す | P2 |
| RT-U15 | 言語指定付きコードブロックも正常に抽出される | Unit | なし | 言語タグ付き（` ```ts `）のコードブロックを渡す | 1/3 重みで計算される | P2 |
| RT-U16 | 4000 文字の日本語テキストで 10 分を返す | Unit | なし | 4000 文字の日本語テキストを渡す | 10（分）を返す | P3 |
| RT-U17 | リンク記法のテキスト部分のみカウントされる | Unit | なし | `[text](url)` を含むテキストを渡す | URL 部分は除外され、表示テキストのみカウントされる | P3 |

### 3.2 推定読了時間 - E2E テスト

> **該当テストファイル**: [`tests/e2e/tests/reading-time.spec.ts`](../../tests/e2e/tests/reading-time.spec.ts)
> **対応 AC**: RT-AC06, RT-AC07, RT-AC08 ([`docs/features/reading-time.md`](../features/reading-time.md#acceptance-criteria))

| テストID | テスト名 | テスト種別 | 前提条件 | テスト手順 | 期待結果 | 優先度 |
|---------|---------|-----------|---------|-----------|---------|-------|
| RT-E01 | 記事一覧カードに読了時間が表示される | E2E | ブログ記事が 1 件以上存在する | `/blog` に遷移し、記事カードの内容を確認する | カード内に `約N分` のテキストが表示される | P1 |
| RT-E02 | 記事詳細ヘッダーに読了時間が表示される | E2E | 記事 `/blog/hello-world` が存在する | `/blog/hello-world` に遷移し、ヘッダー部分を確認する | `約N分で読めます` のテキストが表示される | P1 |
| RT-E03 | JSON-LD に timeRequired が含まれる | E2E | 記事 `/blog/hello-world` が存在する | `/blog/hello-world` に遷移し、`application/ld+json` スクリプトを取得する | `BlogPosting` の JSON-LD に `"timeRequired": "PTnM"` が含まれる | P1 |
| RT-E04 | トップページの JSON-LD に timeRequired が含まれない | E2E | なし | `/` に遷移し、JSON-LD を取得する | `WebSite` の JSON-LD に `timeRequired` が含まれない | P2 |
| RT-E05 | タグ絞り込みページのカードにも読了時間が表示される | E2E | タグページが存在する | `/blog/tag/Astro` 等に遷移する | カード内に `約N分` のテキストが表示される | P2 |
| RT-E06 | 読了時間の数値部分が 1 以上の整数である | E2E | 記事 `/blog/hello-world` が存在する | ヘッダーの表示テキストを正規表現で抽出し、数値部分を整数化する | 1 以上の整数が返る | P2 |

### 3.3 シェアボタン - E2E テスト

> **該当テストファイル**: [`tests/e2e/tests/share-buttons.spec.ts`](../../tests/e2e/tests/share-buttons.spec.ts)
> **対応 AC**: SB-AC01〜AC07 ([`docs/features/share-buttons.md`](../features/share-buttons.md#acceptance-criteria))

| テストID | テスト名 | テスト種別 | 前提条件 | テスト手順 | 期待結果 | 優先度 |
|---------|---------|-----------|---------|-----------|---------|-------|
| SB-E01 | X シェアリンクが正しい Intent URL を持つ | E2E | 記事 `/blog/hello-world` が存在する | 記事ページに遷移し、X シェアボタンの `href` を取得する | `https://x.com/intent/tweet` で始まる Intent URL が設定されている | P1 |
| SB-E02 | X シェアリンクが新規タブで開く設定になっている | E2E | 記事ページが表示されている | X シェアボタンの `target` / `rel` を確認する | `target="_blank"` かつ `rel` に `noopener` と `noreferrer` の両方が含まれる | P1 |
| SB-E03 | はてなブックマークリンクが正しいエントリー URL を持つ | E2E | 記事 `/blog/hello-world` が存在する | 記事ページに遷移し、はてブボタンの `href` を取得する | `https://b.hatena.ne.jp/entry` で始まる URL が設定されている | P1 |
| SB-E04 | はてなブックマークリンクが新規タブで開く設定になっている | E2E | 記事ページが表示されている | はてブボタンの `target` / `rel` を確認する | `target="_blank"` かつ `rel` に `noopener` と `noreferrer` の両方が含まれる | P1 |
| SB-E05 | URL コピーボタンが表示される | E2E | Secure Context で記事ページを表示 | 記事ページに遷移し、コピーボタンの表示を確認する | `aria-label="URLをコピー"` のボタンが表示される | P1 |
| SB-E06 | URL コピーボタンをクリックすると「コピーしました」が表示される | E2E | Secure Context で記事ページを表示 | コピーボタンをクリックする | `.share-copy-label` に「コピーしました」テキストが表示される | P1 |
| SB-E07 | コピー完了表示が 2 秒後に元に戻る | E2E | コピーボタンクリック後 | コピーボタンをクリックし、2 秒以上待機する | `.share-copy-label` の「コピーしました」が消える | P2 |
| SB-E08 | コピー操作がグローバル aria-live region に通知される | E2E | Secure Context で記事ページを表示 | `#sr-announce` の属性と、クリック後のテキストを確認する | `aria-live="polite"` が設定され、クリック後に「URLをコピーしました」が含まれる | P1 |
| SB-E09 | 各ボタンに適切な aria-label が設定されている | E2E | 記事ページが表示されている | 各シェアボタンの `aria-label` を確認する | X: 「Xでシェア」、はてブ: 「はてなブックマークに追加」、コピー: 「URLをコピー」 | P1 |
| SB-E10 | シェアボタンが記事本文の下、関連記事の上に配置されている | E2E | 記事ページが表示されている | `.prose` / `.share-copy-btn` / 関連記事 `h2` の DOM 順を `compareDocumentPosition` で確認する | share は `.prose` の後にあり、関連記事 `h2` が存在する場合はその前に配置されている | P2 |
| SB-E11 | コピーボタンの aria-label がクリック後に更新される | E2E | コピーボタンクリック後 | クラス指定でロケータを固定し、クリック前後の `aria-label` を確認する | クリック前「URLをコピー」→ クリック後「コピーしました」→ 2 秒後に「URLをコピー」へ復帰 | P2 |
| SB-E12 | 記事詳細にシェアボタン 3 種すべてが表示される | E2E | 記事 `/blog/hello-world` が存在する | 記事ページに遷移し、X / はてブ / コピーの各ボタンを確認する | 3 種すべてが Visible である | P1 |
| SB-E13 | トップページにシェアボタンが表示されない | E2E | なし | `/` に遷移し各シェアボタンの存在を確認する | X / はてブ / コピーのいずれもカウント 0 | P2 |

### 3.4 BreadcrumbList 構造化データ - E2E テスト

> **該当テストファイル**: [`tests/e2e/tests/breadcrumb.spec.ts`](../../tests/e2e/tests/breadcrumb.spec.ts)
> **対応 AC**: BC-AC01, BC-AC02, BC-AC03, BC-AC04, BC-AC05 ([`docs/features/seo.md`](../features/seo.md#acceptance-criteria))

| テストID | テスト名 | テスト種別 | 前提条件 | テスト手順 | 期待結果 | 優先度 |
|---------|---------|-----------|---------|-----------|---------|-------|
| BC-E01 | ブログ記事ページに BreadcrumbList JSON-LD が出力される | E2E | 記事 `/blog/hello-world` が存在する | 記事ページに遷移し、`application/ld+json` スクリプトを取得する | `@type: "BreadcrumbList"` の JSON-LD が存在し、ホーム > Blog > 記事タイトルの 3 階層 | P1 |
| BC-E02 | ブログ一覧ページに BreadcrumbList が出力される | E2E | なし | `/blog` に遷移し JSON-LD を取得する | ホーム > Blog の 2 階層で出力される | P1 |
| BC-E03 | About ページに BreadcrumbList が出力される | E2E | なし | `/about` に遷移し JSON-LD を取得する | ホーム > About の 2 階層で出力される | P1 |
| BC-E04 | Projects 一覧ページに BreadcrumbList が出力される | E2E | なし | `/projects` に遷移し JSON-LD を取得する | ホーム > Projects の 2 階層で出力される | P1 |
| BC-E05 | プライバシーポリシーページに BreadcrumbList が出力される | E2E | なし | `/privacy` に遷移し JSON-LD を取得する | ホーム > プライバシーポリシーの 2 階層で出力される | P2 |
| BC-E06 | タグページに BreadcrumbList が出力される | E2E | タグページが存在する | `/blog/tag/astro` 等に遷移し JSON-LD を取得する | ホーム > Blog > #タグ名 の 3 階層で出力される | P2 |
| BC-E08 | 全アイテムに item URL が設定されている | E2E | 記事ページが表示されている | BreadcrumbList JSON-LD の各 `ListItem` を確認する | 末尾を含む全アイテムに `item` (URL) プロパティが設定されている（schema.org 推奨） | P1 |
| BC-E09 | position が 1 から連番で設定されている | E2E | 記事ページが表示されている | BreadcrumbList JSON-LD の各アイテムの `position` を確認する | 1, 2, 3 と連番になっている | P2 |
| BC-E10 | トップページに BreadcrumbList が出力されない | E2E | なし | `/` に遷移し JSON-LD を取得する | BreadcrumbList の JSON-LD が存在しない | P2 |

### 3.5 Astro Fonts API 移行 - E2E テスト

| テストID | テスト名 | テスト種別 | 前提条件 | テスト手順 | 期待結果 | 優先度 |
|---------|---------|-----------|---------|-----------|---------|-------|
| FT-E01 | Google Fonts の link タグが存在しない | E2E | なし | `/` に遷移し、`link[href*="fonts.googleapis.com"]` を検索する | 該当する `<link>` タグが存在しない | P1 |
| FT-E02 | preconnect タグが存在しない | E2E | なし | `/` に遷移し、`link[rel="preconnect"][href*="fonts"]` を検索する | Google Fonts 向けの `preconnect` タグが存在しない | P1 |
| FT-E03 | 本文フォントが Noto Sans JP で適用されている | E2E | なし | `/` に遷移し、`body` の `font-family` 計算値を取得する | `Noto Sans JP` が含まれる | P1 |
| FT-E04 | 見出しフォントが Inter で適用されている | E2E | なし | `/blog` に遷移し、`h1` の `font-family` 計算値を取得する | `Inter` が含まれる | P1 |
| FT-E05 | コードブロックフォントが JetBrains Mono で適用されている | E2E | コードブロックを含む記事が存在する | コードブロックを含む記事に遷移し、`pre code` の `font-family` 計算値を取得する | `JetBrains Mono` が含まれる | P2 |
| FT-E06 | フォントファイルがセルフホストされている | E2E | なし | ページ読み込み時のネットワークリクエストを確認する | `fonts.googleapis.com` や `fonts.gstatic.com` へのリクエストが発生しない | P1 |

### 3.6 htaccess キャッシュ補完 - 静的検証

| テストID | テスト名 | テスト種別 | 前提条件 | テスト手順 | 期待結果 | 優先度 |
|---------|---------|-----------|---------|-----------|---------|-------|
| HT-S01 | AVIF の MIME タイプが設定されている | 静的検証 | なし | `.htaccess` に `AddType image/avif .avif` が存在するか確認する | 設定が存在する | P1 |
| HT-S02 | AVIF のキャッシュが 1 年に設定されている | 静的検証 | なし | `.htaccess` に `ExpiresByType image/avif "access plus 1 year"` が存在するか確認する | 設定が存在する | P1 |
| HT-S03 | JPEG のキャッシュが 1 年に設定されている | 静的検証 | なし | `.htaccess` に `ExpiresByType image/jpeg "access plus 1 year"` が存在するか確認する | 設定が存在する | P1 |
| HT-S04 | RSS のキャッシュが 1 時間に設定されている | 静的検証 | なし | `.htaccess` に `ExpiresByType application/rss+xml "access plus 1 hour"` が存在するか確認する | 設定が存在する | P1 |
| HT-S05 | XML のキャッシュが 1 時間に設定されている | 静的検証 | なし | `.htaccess` に `ExpiresByType application/xml "access plus 1 hour"` が存在するか確認する | 設定が存在する | P1 |
| HT-S06 | HTML のキャッシュが 0 秒のままである | 静的検証 | なし | `.htaccess` の HTML キャッシュ設定を確認する | `ExpiresByType text/html "access plus 0 seconds"` が維持されている | P2 |

### 3.7 前後ナビ削除 - 回帰テスト

| テストID | テスト名 | テスト種別 | 前提条件 | テスト手順 | 期待結果 | 優先度 |
|---------|---------|-----------|---------|-----------|---------|-------|
| NV-E01 | 記事ページに前後ナビゲーションが存在しない | E2E | 記事 `/blog/hello-world` が存在する | 記事ページに遷移し、前後ナビの nav 要素を検索する | `prevPost` / `nextPost` に関連する nav 要素が存在しない | P1 |
| NV-E02 | 記事ページの article 要素の後に nav 要素がない | E2E | 記事 `/blog/hello-world` が存在する | `article` 要素内の nav 要素を確認する | article 内に前後記事へのナビゲーション用 nav が存在しない | P1 |

### 3.8 Mermaid レンダリング検証 — ビルド出力静的検査

rehype-mermaid は Playwright 経由で SVG 変換を行うが、環境差異によりサイレント失敗（ビルド成功だがコンテンツ空）が起きる。ビルド後の HTML を Node.js で読み、ブラウザ不要で検証する。

| テストID | テスト名 | テスト種別 | 前提条件 | テスト手順 | 期待結果 | 優先度 |
|---------|---------|-----------|---------|-----------|---------|-------|
| MM-B01 | Mermaid 記事の本文コンテンツが空でない | ビルド後検査 | `astro build` 完了 | dist のHTML を読み、prose セクション内のテキスト長を検査 | 100文字以上のテキストが存在する | P1 |
| MM-B02 | SVG data URI が Mermaid ブロック数と同数存在する | ビルド後検査 | 同上 | `data:image/svg+xml` の出現回数を検査 | 8個以上存在する | P1 |
| MM-B03 | 各 SVG data URI がパース可能な SVG である | ビルド後検査 | 同上 | data URI をデコードし `<svg>` の存在を確認 | `<svg>` と `</svg>` が含まれる | P1 |
| MM-B04 | 各 SVG に描画要素が含まれる | ビルド後検査 | 同上 | デコードした SVG 内の要素を検査 | `<g>`, `<path>`, `<text>` 等が存在する | P2 |
| MM-B05 | picture 要素にライト/ダーク両方の構造がある | ビルド後検査 | 同上 | `<picture>` と `<source media=>` の数を検査 | 各8個以上存在する | P2 |

### 3.9 Mermaid レンダリング検証 — E2E テスト強化

| テストID | テスト名 | テスト種別 | 前提条件 | テスト手順 | 期待結果 | 優先度 |
|---------|---------|-----------|---------|-----------|---------|-------|
| MM-E01 | Mermaid 図が8個すべてレンダリングされている | E2E | 記事が表示されている | `.mermaid-zoom` の count を検査 | 8個存在する | P1 |
| MM-E02 | 各 Mermaid 図が視覚的なサイズを持つ | E2E | 同上 | 各 `.mermaid-zoom` の boundingBox を取得 | width > 0 かつ height > 0 | P1 |
| MM-E03 | 各 Mermaid 図の中に SVG 要素が存在する | E2E | 同上 | `.mermaid-zoom` 内の `svg` 要素を検査 | 1つ以上の svg が存在する | P1 |
| MM-E04 | ライトモードとダークモードの SVG が両方存在する | E2E | 同上 | `.mermaid-zoom-svg--light/--dark` を検査 | 各図に light と dark が1つずつ | P2 |

### 3.11 SEO / OGP メタタグ - E2E テスト

> **該当テストファイル**: [`tests/e2e/tests/seo.spec.ts`](../../tests/e2e/tests/seo.spec.ts)
> **対応 AC**: SEO-AC01, SEO-AC02, SEO-AC03, SEO-AC04 ([`docs/features/seo.md`](../features/seo.md#acceptance-criteria))

| テストID | テスト名 | テスト種別 | 前提条件 | テスト手順 | 期待結果 | 優先度 |
|---------|---------|-----------|---------|-----------|---------|-------|
| SEO-E01 | トップページに基本的なメタタグがある | E2E | なし | `/` に遷移し各メタタグを確認する | description / og:title / og:type=website / og:url / og:image / canonical / sitemap / RSS link が出力される | P1 |
| SEO-E02 | ブログ記事に article 用のメタタグがある | E2E | 記事 `/blog/hello-world` が存在する | 記事ページに遷移し、`og:type` と `article:published_time` を確認する | `og:type=article` かつ `article:published_time` に公開日が出力される | P1 |
| SEO-E03 | トップページの JSON-LD が WebSite 型で出力される | E2E | なし | `/` に遷移し JSON-LD を取得する | `@type: "WebSite"` で `name=ShingoLab` が含まれる | P1 |
| SEO-E04 | ブログ記事の JSON-LD が BlogPosting 型で出力される | E2E | 記事 `/blog/hello-world` が存在する | 記事ページに遷移し JSON-LD を取得する | `@type: "BlogPosting"` が含まれる | P1 |

> **該当テストファイル**: [`apps/web/src/lib/__tests__/page-title.test.ts`](../../apps/web/src/lib/__tests__/page-title.test.ts)、[`apps/web/src/lib/__tests__/seo-build-output.test.ts`](../../apps/web/src/lib/__tests__/seo-build-output.test.ts)
> **対応 AC**: SEO-AC05, SEO-AC06, SEO-AC07。ビルド後検査は `apps/web/dist/` が無ければ skip される

| テストID | テスト名 | テスト種別 | 前提条件 | テスト手順 | 期待結果 | 優先度 |
|---------|---------|-----------|---------|-----------|---------|-------|
| SEO-U01 | ページ名の後ろにサイト名を付ける | ユニット | なし | `pageTitle("Hello World", "Blog")` を呼ぶ | `Hello World - ShingoLab` | P1 |
| SEO-U02 | ページ名がサイト名と同じときは区分名を付ける | ユニット | なし | `pageTitle("ShingoLab", "Projects")` を呼ぶ | `ShingoLab - Projects` | P1 |
| SEO-B01 | 主要ページの description がページごとに異なる | ビルド後検査 | dist 配下が存在 | トップ・Blog・About・Projects・各プロジェクトの `index.html` から description を読む | 重複が無い | P1 |
| SEO-B02 | title にサイト名が2回出ない | ビルド後検査 | dist 配下が存在 | 全 `index.html` の `<title>` を読む | `ShingoLab` を2回含む title が無い | P1 |
| SEO-B03 | 全ページで h1 が1つ | ビルド後検査 | dist 配下が存在 | 全 `index.html` の `<h1` を数える | どのページも1つ | P1 |

### 3.12 関連記事レコメンド - ユニットテスト

> **該当テストファイル**: [`apps/web/src/lib/__tests__/related-posts.test.ts`](../../apps/web/src/lib/__tests__/related-posts.test.ts)
> **対応 AC**: RP-AC01〜AC06 ([`docs/features/related-posts.md`](../features/related-posts.md#acceptance-criteria))

| テストID | テスト名 | テスト種別 | 前提条件 | テスト手順 | 期待結果 | 優先度 |
|---------|---------|-----------|---------|-----------|---------|-------|
| RP-U01 | allPosts が空のとき空配列を返す | Unit | なし | `getRelatedPosts({ currentPost, allPosts: [] })` を呼ぶ | `[]` を返す | P1 |
| RP-U02 | 自分自身は関連記事に含めない | Unit | なし | allPosts に currentPost と同 ID の記事だけを渡す | `[]` を返す | P1 |
| RP-U03 | 共通タグ数が多い記事ほど上位に並ぶ | Unit | なし | 共通タグ 0/1/2/3 個の 4 記事を allPosts に含めて呼ぶ | 3 共通の記事が先頭、次に 2 共通、次に 1 共通 | P1 |
| RP-U04 | maxCount を尊重する | Unit | なし | 5 記事 + maxCount: 2 で呼ぶ | 戻り値の length が 2 | P1 |
| RP-U05 | スコア 0 の記事はフィルタする | Unit | なし | タグもカテゴリも共通しない記事のみで呼ぶ | `[]` を返す | P1 |
| RP-U06 | 同点スコアは新しい記事が上位 | Unit | なし | 同じタグを持つ古い記事と新しい記事で呼ぶ | 新しい記事が先頭 | P1 |

### 3.13 TF-IDF インデックス - ユニットテスト

> **該当テストファイル**: [`apps/web/src/lib/__tests__/tfidf.test.ts`](../../apps/web/src/lib/__tests__/tfidf.test.ts)
> **対応 AC**: RP-AC07, RP-AC08 ([`docs/features/related-posts.md`](../features/related-posts.md#acceptance-criteria))

| テストID | テスト名 | テスト種別 | 前提条件 | テスト手順 | 期待結果 | 優先度 |
|---------|---------|-----------|---------|-----------|---------|-------|
| RP-U07 | 空配列でも安全に動き類似度 0 を返す | Unit | なし | `buildTfidfIndex([]).getSimilarity("a", "b")` を呼ぶ | 0 を返す | P1 |
| RP-U08 | 単一ドキュメントでは他IDとの類似度は 0 | Unit | なし | 1 件のみのインデックスで未登録 ID を比較する | 0 を返す | P1 |
| RP-U09 | 同一テキストの異なる ID は類似度 1 を返す | Unit | なし | 同じテキストの 2 ドキュメント + 別内容 1 ドキュメントで比較 | `≈1.0` | P1 |
| RP-U10 | 同一 ID 同士の比較は 1 を返す | Unit | なし | `getSimilarity("x", "x")` を呼ぶ | 1 を返す | P2 |
| RP-U11 | 無関係なテキストの類似度は 0.1 未満 | Unit | なし | 英語と日本語の無関係テキストで比較 | `< 0.1` | P2 |
| RP-U12 | 類似度関数は対称である | Unit | なし | `getSimilarity(a, b)` と `getSimilarity(b, a)` を比較 | 値が等しい | P2 |
| RP-U13 | CJK 2 文字バイグラムで日本語の類似性を検出できる | Unit | なし | 共通フレーズを含む日本語 2 件 + 無関係 1 件で比較 | 共通フレーズ側の類似度が無関係側より大きい | P1 |

### 3.14 コンテンツスキーマ - ユニットテスト

> **該当テストファイル**: [`apps/web/src/lib/__tests__/content-schema.test.ts`](../../apps/web/src/lib/__tests__/content-schema.test.ts)
> **対応 AC**: CT-AC01, CT-AC02, CT-AC03, CT-AC06 ([`docs/features/content.md`](../features/content.md#acceptance-criteria))

| テストID | テスト名 | テスト種別 | 前提条件 | テスト手順 | 期待結果 | 優先度 |
|---------|---------|-----------|---------|-----------|---------|-------|
| CT-U01 | blog の必須フィールドが欠けると parse が失敗する | Unit | なし | title/description/pubDate/tags を 1 つずつ欠いた値と空オブジェクトを渡す | いずれも parse がエラーを投げ、4 フィールドが揃っていれば成功する | P1 |
| CT-U02 | blog の category は未指定で 'tech'、enum 外は失敗 | Unit | なし | category 未指定、`note`、`invalid` を parse する | 未指定で `tech`、`note` は通る、`invalid` は parse 失敗 | P1 |
| CT-U03 | blog/projects ともに draft/noindex のデフォルトが false で boolean 以外は失敗 | Unit | なし | 未指定で parse、`"yes"` / `1` / `null` で parse | 未指定は false、boolean 以外は parse 失敗 | P1 |
| CT-U04 | blog/projects ともに updatedDate の空欄は未指定になる | Unit | なし | 未指定・`null`・`"2026-02-03"`・`"未定"` で parse | 未指定と `null` は undefined、日付はその日付、日付でない文字は parse 失敗 | P1 |

### 3.15 コンテンツ出力 - ビルド出力検査

> **該当テストファイル**: [`apps/web/src/lib/__tests__/content-build-output.test.ts`](../../apps/web/src/lib/__tests__/content-build-output.test.ts)
> **対応 AC**: CT-AC04, CT-AC05 ([`docs/features/content.md`](../features/content.md#acceptance-criteria))
> **前提**: `apps/web/dist/` 配下に `astro build` 済みの成果物が存在すること。dist が無い場合は全テストが skip される

| テストID | テスト名 | テスト種別 | 前提条件 | テスト手順 | 期待結果 | 優先度 |
|---------|---------|-----------|---------|-----------|---------|-------|
| CT-B01 | draft 記事は dist/blog/{slug}/ に出力されず、公開記事は出力される | ビルド後検査 | dist 配下が存在 | `src/content/blog/*.{md,mdx}` を frontmatter で分類し、各カテゴリに対し `dist/blog/{slug}/index.html` の有無を検査 | draft の HTML は存在せず、indexable の HTML は存在する | P1 |
| CT-B02 | draft / noindex 記事は sitemap-0.xml に含まれず、indexable は含まれる | ビルド後検査 | sitemap-0.xml が存在 | sitemap 本文を読み、各記事の `/blog/{slug}/` 文字列の有無を検査 | draft/noindex は不在、indexable は存在 | P1 |
| CT-B03 | draft / noindex 記事は rss.xml に含まれず、indexable は含まれる | ビルド後検査 | rss.xml が存在 | RSS 本文を読み、各記事の `/blog/{slug}/` 文字列の有無を検査 | draft / noindex は不在、indexable は存在 | P1 |

### 3.16 Callouts - ユニットテスト

> **該当テストファイル**: [`apps/web/src/lib/__tests__/remark-callout.test.ts`](../../apps/web/src/lib/__tests__/remark-callout.test.ts)
> **対応 AC**: CO-AC01, CO-AC02, CO-AC03, CO-AC04, CO-AC05, CO-AC06 ([`docs/features/callouts.md`](../features/callouts.md#acceptance-criteria))

| テストID | テスト名 | テスト種別 | 前提条件 | テスト手順 | 期待結果 | 優先度 |
|---------|---------|-----------|---------|-----------|---------|-------|
| CO-U01 | GitHub 5 種が `<aside class="callout callout-<slug>">` に変換される | Unit | なし | `> [!NOTE/TIP/IMPORTANT/WARNING/CAUTION]\n> body` を unified パイプラインで HTML 化 | 各タイプで `aside.callout.callout-<slug>` と `data-callout-type="<slug>"` を含む | P1 |
| CO-U02 | Obsidian 主要 8 種およびエイリアスが正準 slug に解決される | Unit | なし | `[!info/success/question/failure/danger/example/quote/summary]` および `tldr/abstract/check/done/help/faq/fail/missing/error/bug/cite/attention` の各エイリアスを処理 | 8 種は同名 slug、エイリアスは正準 slug の `callout-<slug>` クラスを出力 | P1 |
| CO-U03 | `> [!TYPE]-` は閉じた `<details>`、`> [!TYPE]+` は開いた `<details ... open>` | Unit | なし | 折りたたみ記号付き入力を変換し、`<details>` / `open` / `<summary>` の有無を検査 | `-` は閉じた details、`+` は open 属性付き details、通常 callout は `aside` を出力 | P1 |
| CO-U04 | タイトル省略時のデフォルトラベルとカスタムタイトル | Unit | なし | タイトル省略 / カスタム文字列付きで callout を生成 | 省略時はタイプ別英語デフォルト（Note/Tip 等）、カスタム時はその文字列が `callout-title-text` に入る | P1 |
| CO-U05 | callout パターンに一致しない blockquote と未知タイプは変換されない | Unit | なし | 通常 blockquote、`[!FOOBAR]`、行頭以外の `[!` を含む入力を処理 | いずれも `<blockquote>` のまま、`callout` クラスは付かない | P1 |
| CO-U06 | 出力 HTML に Lucide SVG が `stroke="currentColor"` でインライン埋め込まれる | Unit | なし | 通常 callout / 折りたたみ callout の HTML を検査 | `<svg viewBox="0 0 24 24" stroke="currentColor">` が含まれ、折りたたみ時は chevron 含めて 2 個になる | P1 |

### 3.17 制作物の LP - ユニットテスト・静的検査

> **該当テストファイル**: [`apps/web/src/lib/__tests__/project-landing.test.ts`](../../apps/web/src/lib/__tests__/project-landing.test.ts)
> **対応 AC**: PL-AC01, PL-AC02, PL-AC09 ([`docs/features/project-landing.md`](../features/project-landing.md#acceptance-criteria))

| テストID | テスト名 | テスト種別 | 前提条件 | テスト手順 | 期待結果 | 優先度 |
|---------|---------|-----------|---------|-----------|---------|-------|
| PL-U01 | projects の layout は未指定で 'article'、enum 外は失敗 | Unit | なし | layout 未指定、`landing`、`lp`、`true` を parse する | 未指定で `article`、`landing` は通る、ほかは parse 失敗 | P1 |
| PL-U02 | links の URL は https だけ通る | Unit | なし | https・http・相対パス・ホストだけ・`javascript:`・`mailto:`・空文字の URL と、空のラベルを parse する | https だけ通り、ほかは parse 失敗。links 未指定は空の配列 | P1 |
| PL-U03 | `[ ]` の空欄を行番号つきで見つける | Unit | なし | frontmatter と本文に空欄・リンク・チェックボックス・コード・YAML の並びを混ぜた文を `findBlanks` に渡す | 空欄だけが行番号つきで返る。空欄の無い文は空の配列 | P1 |
| PL-S01 | draft でない制作物に空欄が残っていない | 静的検証 | `src/content/projects/` にファイルがある | `draft: true` でない `.md`/`.mdx` を全部 `findBlanks` に掛ける | どのファイルも空欄が 0 件 | P1 |

### 3.18 制作物の LP - E2E テスト

> **該当テストファイル**: [`tests/e2e/tests/project-landing.spec.ts`](../../tests/e2e/tests/project-landing.spec.ts)
> **対応 AC**: PL-AC03〜PL-AC08, PL-AC10 ([`docs/features/project-landing.md`](../features/project-landing.md#acceptance-criteria))
> **前提**: LP の制作物(`mdgrid`)が `draft: true` の間は本番ビルドにページが出ないので、PL-E05 以外は skip になる。`E2E_MODE=dev` では走る。PL-E05 は、記事の型の制作物が 1 件も無いあいだは skip になる（`shingolab` を LP の型にしたので、今は該当なし。記事の型の制作物を足したら走る）

| テストID | テスト名 | テスト種別 | 前提条件 | テスト手順 | 期待結果 | 優先度 |
|---------|---------|-----------|---------|-----------|---------|-------|
| PL-E01 | 名前(h1)・一文・外部リンクがヒーローに出る | E2E | LP のページが出ている | `/projects/mdgrid/` に遷移する | h1 が `mdgrid`、一文が見え、先頭のリンクが GitHub を指す | P1 |
| PL-E02 | 外部リンクは新しいタブで開き、rel に noopener を持つ | E2E | LP のページが出ている | LP の中の `https://` のリンクを全部調べる | どれも `target="_blank"` と `rel` に `noopener`。末尾のリンクの数がヒーローと同じ | P1 |
| PL-E03 | 画面は代替テキストつきの画像と説明を持つ | E2E | LP のページが出ている | 図の並びと画面の図を全部調べる | 1 枚以上あり、どれも `alt` と `figcaption` が空でない | P1 |
| PL-E04 | コマンドがコピーのボタンつきで出て、押すと写る | E2E | LP のページが出ている。chromium 系 | コマンドの枠のコピーのボタンを押し、クリップボードを読む | 画面のコマンドと同じ文字が写っている | P1 |
| PL-E05 | layout を書いていない制作物は記事の型のまま出る | E2E | なし | 制作物の一覧から、記事の型の制作物を探して開く（どれも LP の型のあいだは skip） | `article[data-layout="article"]` が見え、LP の型は 0 件 | P1 |
| PL-E06 | 幅 360px で横スクロールが出ない | E2E | LP のページが出ている | 画面を 360×780 にして遷移する | ページの幅が画面の幅を超えない | P1 |
| PL-E07 | 裏側の目次が本文の見出しへ飛ぶ | E2E | LP のページが出ている。パソコンの幅 | 幅 1280px で遷移し、目次のリンクと本文の `h2` を比べる | 目次の項目の数と文が本文の `h2` と同じで、どの `href` も同じページの見出しの id を指す | P2 |
| PL-E08 | 重ねたウィンドウと札の並びで、選んだ図が手前に出る | E2E | LP のページが出ている。重ねたウィンドウと札の並びがある | 2 つ目の色の見本を押し、続けて送りの矢印(次)を押す。札の並びの 2 つ目の札を押す | 見本のあとは 2 枚目、矢印のあとは 3 枚目だけが手前(`data-active="true"`)で、その見本が `aria-pressed="true"`。札は 2 つ目が `aria-selected="true"` で、その図だけが見える | P1 |

### 3.19 制作物の回廊 - ユニットテスト・ビルド出力検査

> **該当テストファイル**: [`apps/web/src/lib/__tests__/corridor.test.ts`](../../apps/web/src/lib/__tests__/corridor.test.ts) / [`apps/web/src/lib/__tests__/corridor-build-output.test.ts`](../../apps/web/src/lib/__tests__/corridor-build-output.test.ts)
> **対応 AC**: PC-AC01, PC-AC02, PC-AC03, PC-AC04, PC-AC06, PC-AC08 ([`docs/features/project-corridor.md`](../features/project-corridor.md#acceptance-criteria))

| テストID | テスト名 | テスト種別 | 前提条件 | テスト手順 | 期待結果 | 優先度 |
|---------|---------|-----------|---------|-----------|---------|-------|
| PC-U01 | featured かつ live、featured、live、残りの順に並ぶ | Unit | なし | 順位と公開日の違う制作物 6 件を `pickCorridorShots` に渡す | 順位の順に並び、同じ順位は `pubDate` の新しい順 | P1 |
| PC-U02 | 下書きと画像の無い制作物は並べない | Unit | なし | 下書き・画像なし・通常の 3 件を渡す | 通常の 1 件の画像だけが返る | P1 |
| PC-U03 | 一巡ずつ取って、1 件 4 枚まで・全部で 16 種で打ち切る | Unit | なし | 画像を 5 枚ずつ持つ制作物 2 件と、4 枚ずつ持つ制作物 6 件を渡す | 2 件のときは 1 枚目を両方から取ってから 2 枚目へ進み、4 枚ずつの 8 種。6 件のときは 16 種で止まり、最後の制作物も 2 枚入る | P1 |
| PC-U04 | 画面が少なくても全部の枠が埋まる | Unit | なし | 画面の数 1・2・3・4・8・16 で `fillCorridorSlots` を呼ぶ。幅 390 と 1280 で `ringsForWidth` を呼ぶ | 枠は列 × 4 個すべて埋まり、2 種以上なら同じ画面が奥へ続けて並ばない。0 種は空。狭い幅は 5 列、広い幅は 9 列 | P1 |
| PC-U06 | ブログの列は下書きを除き、新しい順に 16 件まで | Unit | なし | 下書きを含む記事 3 件と、20 件の記事を `pickCorridorPosts` に渡す。`isCorridorLane` に `blog` と `about` を渡す | 下書きを除いて新しい順に返り、20 件は 16 件で止まる。`blog` は列、`about` は列でない | P1 |
| PC-U07 | 画面の位置から向きを決めると、同じ視野で映したとき元の位置に戻る | Unit | なし | 画面の中心・端・画面の外の位置を `screenRay` に渡し、その向きの先（距離 85 と 320）の点を同じ視野で映す | 中心は (0, 0, -1)。右は x が正、上は y が正。映した位置が元の画面の位置と一致する | P1 |
| PC-U13 | 向きを変えたぶんだけ首を横へ向け、向き終えると着く先のページの空になる | Unit | なし | `skyViewAt` を列ごとに 0 から 1 まで呼ぶ。`skyViewForPath` に各ページのパスを渡す | プロジェクトはずっとホームの空。ブログと About は 0 でホームの空、1 で行き先の空になり、途中は方位と高度を変えずに横へ向ける角度だけが増える（ブログは左、About は右）。`/blog/` 以下と `/about/` はそれぞれの空、ほかはホームの空 | P1 |
| PC-U12 | 今年の門の前で止まったとき語が視界に入る | Unit | なし | `gateStopWordSpots(16, 50, 6)` を 2 回呼ぶ | 16 個返り、どれも中央を空けて左右へ交互に、止まる位置の先から門までのあいだにある。2 回の結果が同じ | P1 |
| PC-U11 | 画面は手前の列から 3 段に分けて読み込む | Unit | なし | 画面の数 16・5・2・0 と、狭い画面の列数で `shotLoadStages` を呼ぶ | 16 種なら 1 段目 4 枚・2 段目 4 枚・3 段目 8 枚。少ないときは後ろの段が短いか空。どの画面も一度だけ読む | P1 |
| PC-U10 | About の進み方は戻らず、最初の門の前でほぼ止まり、最後の門の前で止まってから入る | Unit | なし | `gatePace` を 0 から 1 まで細かく呼ぶ | 0 で 0、1 で 1。値は戻らない。年を見せているあいだの進みは 2% 未満。今年の門の前では進みが止まる。駆け抜けるあいだは後半のほうが 2 倍以上速い | P1 |
| PC-U09 | 語は通り道を避けて、手前から奥まで決まった場所に並ぶ | Unit | なし | `corridorWordSpots(40, 65)` を 2 回呼ぶ | 40 個返り、どれも通り道の筒の外で、奥行きは -4 から -65 の間を手前から奥へ順に並ぶ。2 回の結果が同じ | P1 |
| PC-U08 | 門の年は生まれた年から今年まで 1 年ずつ | Unit | なし | `gateYears(2001, 2004)`・`(2001, 2026)`・`(2001, 1999)` を呼ぶ | 4 年分・26 年分が順に並び、終わりが始まりより前なら始まりの年だけ | P1 |
| PC-U05 | 止まっているときは描き直さない | Unit | なし | 止まった状態と、再生中・描き直す理由あり・視点が目標へ寄っている途中の状態を `shouldRender` に渡す | 止まった状態だけ `false`、ほかは `true` | P1 |
| PC-B01 | ホームの HTML は 3D の本体を直接読み込まない | Build | `dist/` がある | `dist/index.html` と `_astro/` の入口スクリプトを読む | HTML に `corridor-world` が出ず、入口（10KB 未満）が `import()` でだけ本体を参照する | P1 |
| PC-B03 | 板に貼る画像は縮めた AVIF と WebP の両方がある | Build | `dist/` がある | `dist/index.html` の `data-shots` を読み、指す WebP と、同じ名前の AVIF の大きさを見る | 制作物の列とブログの列のどちらにも 1 枚以上あり、手前に映る大きい画像（名前の末尾が `l`）は AVIF 70KB・WebP 110KB 未満、それ以外は AVIF 30KB・WebP 50KB 未満で、合計は AVIF のほうが小さい。AVIF を読めるか確かめるための小さな画像が `data-avif-probe` にある | P1 |
| PC-B02 | ホーム以外のページは回廊を持たない | Build | `dist/` がある | Blog・Projects・About の HTML を読む | どれにも `id="corridor"` と `corridor-world` が出ない | P1 |

### 3.20 制作物の回廊 - E2E テスト

> **該当テストファイル**: [`tests/e2e/tests/project-corridor.spec.ts`](../../tests/e2e/tests/project-corridor.spec.ts)
> **対応 AC**: PC-AC04, PC-AC05, PC-AC07, PC-AC09, PC-AC10 ([`docs/features/project-corridor.md`](../features/project-corridor.md#acceptance-criteria))
> **前提**: 3D（WebGL）が使えないブラウザでは回廊が出ないので、PC-E01 と PC-E04 は skip になる

| テストID | テスト名 | テスト種別 | 前提条件 | テスト手順 | 期待結果 | 優先度 |
|---------|---------|-----------|---------|-----------|---------|-------|
| PC-E01 | 準備ができた状態で押すと、動きを再生してから一覧へ移る | E2E | 回廊が `ready` | `/` で「プロジェクトを見る」を押す | canvas が `data-state="flying"`、`html` に `corridor-flying` が付き、そのあと URL が `/projects/` になる | P1 |
| PC-E02 | 3D の本体が読み込めないとき、押すとそのまま移る | E2E | 本体のスクリプトへの通信を止める | `/` で状態が落ち着くのを待ち、「プロジェクトを見る」を押す | 状態は `unavailable`、URL が `/projects/` になり、`corridor-flying` は付かない | P1 |
| PC-E03 | 動きを減らす設定では 3D の本体を取りに行かない | E2E | `prefers-reduced-motion: reduce` | `/` で状態が落ち着くのを待ち、「プロジェクトを見る」を押す | 状態は `off`、本体への通信は 0 件、URL が `/projects/` になる | P1 |
| PC-E04 | 始まった直後の入力は無視し、そのあとキーを押すと終わりを待たずに移る | E2E | 回廊が `ready`。時計を止めて動きが終わらないようにする | 「プロジェクトを見る」を押し、0.1 秒進めて Escape とクリックを入れる。さらに 0.5 秒進めてから Escape を押す | 0.1 秒の時点の入力では `flying` のまま URL は `/`。0.5 秒を過ぎてからの Escape で `/projects/` になり、`html` に `data-corridor-arrived="true"` が付く | P1 |
| PC-E05 | 動きのあいだ一覧の写しが見え、着いた先では演出をやり直さない | E2E | 回廊が `ready` | `/projects/` を直接開く。次に `/` で「プロジェクトを見る」にマウスを載せ、そのあと押す | 直接開いたときは `data-corridor-arrived` が付かない。マウスを載せただけでは行き先への通信が 0 件で、写しも作られない。押すと写し（見出しが `Projects`）が見え、`/projects/` に着いても `data-corridor-arrived` は付かない | P1 |
| PC-E06 | 3D の本体が届く前に押すと、読み込み中の印を出し、届いたら動きを再生する | E2E | 本体のスクリプトを 0.7 秒遅らせる | `/` を開いてすぐ「プロジェクトを見る」を押す | リンクに `data-corridor-waiting="true"` が付き、URL は `/` のまま。そのあと `flying` になり `/projects/` へ移る | P1 |
| PC-E07 | 待つ上限を過ぎたら、動きを再生せずに移る | E2E | 本体のスクリプトを 6 秒止める | `/` を開いてすぐ「プロジェクトを見る」を押す | 読み込み中の印が付き、5 秒以内に `/projects/` へ移って `data-corridor-arrived="true"` が付く | P1 |
| PC-E08 | 「ブログを読む」を押すと、動きを再生してから `/blog/` へ移る | E2E | 回廊が `ready` | `/` で「ブログを読む」を押す | `flying` になり、写し（見出しが `Blog`）が見え、`/blog/` に着いても `data-corridor-arrived` は付かない | P1 |
| PC-E09 | 写しが画面いっぱいになった姿は、本物のページと同じ並び | E2E | 回廊が `ready`。時計を止め、着く先への移動を中身なしの応答で止める | スタイルシートを 0.5 秒遅らせたうえで、制作物・ブログ・About のそれぞれで、入口をいきなり押して（先にマウスを載せて準備させない）動きを最後まで進め、見えている文字・画像・アイコンの位置と大きさを集める。そのあと本物のページを開いて同じものを集める | 要素の数が同じで、一致率（同じ位置・大きさにある要素の割合）が 100% | P1 |
| PC-E10 | 「About」を押すと、動きを再生してから `/about/` へ移る | E2E | 回廊が `ready` | `/` で「About」を押す | `flying` になり、写し（見出しが `shingo`）が見え、`/about/` に着いても `data-corridor-arrived` は付かない | P1 |

### 3.10 回帰テスト（既存機能）

| テストID | テスト名 | テスト種別 | 前提条件 | テスト手順 | 期待結果 | 優先度 |
|---------|---------|-----------|---------|-----------|---------|-------|
| RG-E01 | トップページの JSON-LD が WebSite のまま | E2E | なし | `/` に遷移し JSON-LD を確認する | `@type: "WebSite"` が維持されている | P1 |
| RG-E02 | ブログ記事の JSON-LD が BlogPosting のまま | E2E | なし | `/blog/hello-world` に遷移し JSON-LD を確認する | `@type: "BlogPosting"` が維持されている | P1 |
| RG-E03 | OGP メタタグが正常に出力される | E2E | なし | 記事ページの OGP メタタグを確認する | `og:type`, `og:title`, `og:image` 等が正常に出力される | P1 |
| RG-E04 | 関連記事セクションが表示される | E2E | 関連記事が存在する記事ページ | 記事ページに遷移し関連記事セクションを確認する | 「関連記事」見出しと記事カードが表示される | P1 |
| RG-E05 | ブログ検索が正常に動作する | E2E | なし | `/blog` に遷移し検索ボックスに文字を入力する | 記事がフィルタリングされる | P2 |
| RG-E06 | テーマ切り替えが正常に動作する | E2E | なし | テーマトグルをクリックする | ダークモード/ライトモードが切り替わる | P2 |
| RG-E07 | ヘッダーとフッターは各ページで同じ見た目 | E2E | なし | `/`・`/blog/`・`/projects/`・`/about/`・記事・`/licenses/` を順に開き、ヘッダーとフッターの大きさ・色・書体・中の要素の並びを集める | どのページもホームと同じ（部品を共有していて、ページごとの書き分けが無い） | P1 |

## 4. カバレッジ目標

### 4.1 ユニットテスト

| 対象 | 行カバレッジ目標 | 分岐カバレッジ目標 |
|------|----------------|------------------|
| `reading-time.ts` | 100% | 100% |

### 4.2 E2E テスト

| カテゴリ | テストケース数 | P1 ケース数 | 目標達成基準 |
|---------|-------------|-----------|------------|
| 推定読了時間 | 5 | 3 | 全 P1 パス |
| シェアボタン | 11 | 6 | 全 P1 パス |
| BreadcrumbList | 10 | 5 | 全 P1 パス |
| Astro Fonts API | 6 | 4 | 全 P1 パス |
| 前後ナビ削除 | 2 | 2 | 全 P1 パス |
| 回帰テスト | 6 | 4 | 全 P1 パス |

### 4.3 リリース判定基準

- 全 P1 テストケースがパスすること
- P2 テストケースの 90% 以上がパスすること
- ユニットテストの行カバレッジが 100% であること

## 5. テスト環境

### 5.1 ローカル開発環境

| 項目 | 値 |
|------|-----|
| ランタイム | Node.js >= 22.12.0 |
| パッケージマネージャ | pnpm |
| テストフレームワーク (E2E) | Playwright |
| テストフレームワーク (Unit) | Vitest（推奨） |
| 開発サーバー | `docker compose up`（`http://localhost:4321`） |
| ブラウザ | Chromium（Playwright デフォルト） |

### 5.2 Playwright 設定

| 項目 | 値 |
|------|-----|
| 設定ファイル | `tests/e2e/playwright.config.ts` |
| テストディレクトリ | `tests/e2e/tests/` |
| ベース URL | `http://localhost:4321` |
| 並列実行 | `fullyParallel: true` |
| CI リトライ | 2 回 |

### 5.3 POM ファイル構成

| ファイル | 役割 | 拡張予定 |
|---------|------|---------|
| `pages/BasePage.ts` | 全ページ共通ロケータ・操作 | JSON-LD 取得ヘルパーメソッドの追加 |
| `pages/BlogPage.ts` | ブログ一覧ページ | 読了時間ロケータの追加 |
| `pages/BlogPostPage.ts` | ブログ記事ページ | 読了時間・シェアボタン・BreadcrumbList ロケータの追加 |
| `pages/HomePage.ts` | トップページ | 変更なし |
| `pages/ProjectLandingPage.ts` | 制作物の LP(記事の型との見分けも持つ) | — |

### 5.4 テスト実行コマンド

```bash
# ユニットテスト
cd apps/web && pnpm vitest run src/lib/reading-time.test.ts

# E2E テスト（開発サーバー起動済み）
cd tests/e2e && pnpm playwright test

# 特定のテストファイルのみ実行
cd tests/e2e && pnpm playwright test tests/reading-time.spec.ts
cd tests/e2e && pnpm playwright test tests/share-buttons.spec.ts
cd tests/e2e && pnpm playwright test tests/breadcrumb.spec.ts
cd tests/e2e && pnpm playwright test tests/fonts.spec.ts
```
