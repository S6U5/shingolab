---
title: Astro ブログで Mermaid 図を使う
description: Markdown のコードブロックから Mermaid ダイアグラムを描画する仕組みを Astro に組み込んだので、その実装と使い方を紹介します。
pubDate: 2026-03-22
tags:
  - dev
  - astro
  - markdown
category: tech
draft: false
---

技術ブログを書いていると、文章だけでは伝えにくい「構造」や「フロー」を図で示したくなる場面があります。この記事では、Markdown のコードブロックから Mermaid ダイアグラムを描画できるようにした仕組みと、実際の使い方を紹介します。

## Mermaid とは

**Mermaid** は、テキストベースの記法で図を描けるライブラリです。GitHub や Notion でもサポートされていて、馴染みのある方も多いのではないでしょうか。

コードブロックに `mermaid` と指定するだけで、SVG のダイアグラムに変換されます。

## フローチャート

処理の流れを示す最も基本的な図です。

```mermaid
graph TD
  A[記事を Markdown で書く] --> B{コードブロックに mermaid 指定?}
  B -- Yes --> C[Mermaid.js が SVG に変換]
  B -- No --> D[通常のコードブロック表示]
  C --> E[ブラウザに図が表示される]
  D --> E
```

## シーケンス図

API コールの流れなど、時系列のやり取りを表現するのに便利です。

```mermaid
sequenceDiagram
  participant B as Browser
  participant A as Astro (SSG)
  participant S as Xserver

  B->>S: GET /blog/article
  S->>B: HTML + JS
  Note over B: Mermaid.js を動的 import
  B->>B: コードブロックを SVG に変換
```

## クラス図

オブジェクトの関係を整理するときに使います。

```mermaid
classDiagram
  class BasePage {
    +Page page
    +Locator header
    +Locator footer
    +navigateTo(path)
    +toggleTheme()
  }
  class BlogPage {
    +Locator postCards
    +Locator searchInput
    +goto()
    +search(query)
  }
  class BlogPostPage {
    +Locator title
    +Locator content
    +goto(slug)
  }
  BasePage <|-- BlogPage
  BasePage <|-- BlogPostPage
```

## Git グラフ

ブランチ戦略を視覚的に説明できます。

```mermaid
gitGraph
  commit id: "init"
  commit id: "add astro"
  branch feature/blog
  commit id: "blog layout"
  commit id: "mdx support"
  checkout main
  merge feature/blog id: "merge blog"
  branch feature/mermaid
  commit id: "mermaid renderer"
  commit id: "sample article"
  checkout main
  merge feature/mermaid id: "merge mermaid"
```

## 状態遷移図

テーマ切り替えのような状態管理の説明にも使えます。

```mermaid
stateDiagram-v2
  [*] --> CheckStorage: ページ読み込み
  CheckStorage --> Dark: localStorage = "dark"
  CheckStorage --> Light: localStorage = "light"
  CheckStorage --> CheckSystem: 未設定
  CheckSystem --> Dark: prefers-color-scheme: dark
  CheckSystem --> Light: prefers-color-scheme: light
  Dark --> Light: トグル
  Light --> Dark: トグル
```

## 円グラフ

簡単な割合の表示にも対応しています。

```mermaid
pie title このサイトの技術構成
  "Astro" : 40
  "Tailwind CSS" : 25
  "React (Islands)" : 15
  "MDX" : 10
  "Mermaid" : 5
  "その他" : 5
```

## アーキテクチャ図

複数のサブグラフを使えば、システム全体の構成を一枚の図にまとめられます。このサイトの SSG ビルドからデプロイまでの流れを例に、大きめのダイアグラムを描いてみます。

```mermaid
graph TB
  subgraph Dev["開発環境"]
    direction TB
    Editor[Obsidian / VS Code] -->|Markdown 編集| Content["コンテンツ (MD/MDX)"]
    Editor -->|コード編集| Components["Astro コンポーネント"]
    Editor -->|スタイル編集| Styles["Tailwind CSS"]
    Content --> HMR[Dev Server - HMR]
    Components --> HMR
    Styles --> HMR
    HMR -->|localhost:4321| Preview[ブラウザプレビュー]
  end

  subgraph Build["Astro ビルドパイプライン"]
    direction TB
    MD[Markdown / MDX] -->|remark / rehype| AST[統合 AST]
    AST -->|Shiki| SyntaxHL[シンタックスハイライト]
    AST -->|rehype-mermaid| MermaidSVG[Mermaid → SVG 変換]
    AST -->|rehype-auto-alt| ImgAlt[画像 alt 自動付与]
    SyntaxHL --> HTML[HTML 生成]
    MermaidSVG --> HTML
    ImgAlt --> HTML
    Islands[React Islands] -->|Hydration 指示| HTML
    TW[Tailwind CSS] -->|PostCSS| CSS[最適化 CSS]
    HTML --> Bundle[静的ファイル一式]
    CSS --> Bundle
    OG[OG 画像生成] --> Bundle
    RSS[RSS フィード生成] --> Bundle
    Sitemap[サイトマップ生成] --> Bundle
  end

  subgraph Deploy["デプロイ"]
    direction TB
    Push[git push] -->|GitHub Actions| CI[CI: lint + build]
    CI -->|成功| Upload[成果物アップロード]
    Upload -->|rsync| Server[Xserver]
    Server --> CDN[ブラウザ配信]
  end

  subgraph Runtime["ブラウザ実行時"]
    direction TB
    Request[HTTP リクエスト] --> Static[静的 HTML 返却]
    Static --> Hydrate{Islands hydration?}
    Hydrate -->|Yes| ReactHydrate[React コンポーネント起動]
    Hydrate -->|No| Display[そのまま表示]
    ReactHydrate --> Display
    Display --> ThemeToggle[テーマ切り替え]
    Display --> Search[記事検索]
    Display --> MobileMenu[モバイルメニュー]
  end

  Dev -->|git push| Deploy
  Content --> Build
  Components --> Build
  Styles --> Build
  Build -->|dist/| Deploy
  Deploy -->|配信| Runtime
```

## 実装方法

このサイトでの Mermaid 対応は、**ビルド時に SVG へプリレンダリング**する方式を採用しています。クライアント側で Mermaid ライブラリを読み込む必要がないため、バンドルサイズに影響しません。

### 全体の流れ

1. Markdown に ` ```mermaid ` ブロックを書く
2. `rehype-mermaid` プラグインがビルド時に検出
3. Playwright（ヘッドレス Chromium）で Mermaid を実行し SVG を生成
4. ライト / ダーク 2 種類の SVG を `<picture>` 要素として HTML に埋め込む
5. `MermaidZoom` コンポーネントがブラウザ上でズーム・パン操作を付与

### 使用パッケージ

| パッケージ | 役割 |
|---|---|
| `rehype-mermaid` | rehype プラグイン。Mermaid コードブロックを SVG 画像に変換 |
| `playwright` | rehype-mermaid が内部で使うヘッドレスブラウザ |

### Astro の設定

`astro.config.mjs` で rehype-mermaid を登録し、`img-svg` ストラテジーを指定しています。`img-svg` はレスポンシブな `<picture>` 要素を出力し、ダークモード用の SVG も同時に生成してくれます。

```javascript
// astro.config.mjs（抜粋）
export default defineConfig({
  markdown: {
    rehypePlugins: [
      [rehypeMermaid, {
        strategy: 'img-svg',
        mermaidConfig: {
          theme: 'base',
          themeVariables: { /* ライトモード用の配色 */ },
        },
        dark: {
          mermaidConfig: {
            theme: 'base',
            darkMode: true,
            themeVariables: { /* ダークモード用の配色 */ },
          },
        },
      }],
    ],
  },
});
```

`strategy: 'img-svg'` を使うと、rehype-mermaid は次のような `<picture>` 要素を生成します。

```html
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="data:image/svg+xml;...">
  <img src="data:image/svg+xml;..." alt="...">
</picture>
```

`<source>` の `media` 属性でダーク版とライト版を切り替える仕組みです。このサイトでは CSS クラスでテーマを制御しているため、テーマ切り替え時に JavaScript で `media` 属性を書き換えて同期させています。

### Docker でのビルド環境

rehype-mermaid はビルド時にヘッドレス Chromium を起動するため、Docker 環境では Playwright のセットアップが必要です。

```dockerfile
# ワークスペース設定をコピー（pnpm が playwright を解決するために必要）
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/web/package.json apps/web/

# 依存をインストールした後に Playwright を実行
COPY --from=deps /app/node_modules ./node_modules
COPY --from=deps /app/apps/web/node_modules ./apps/web/node_modules
RUN pnpm --filter @shingolab/web exec playwright install --with-deps chromium
```

ポイントは、**`pnpm install` の後に `playwright install` を実行する**ことです。npm レジストリ上の最新 Playwright と `pnpm-lock.yaml` で固定されたバージョンではブラウザのリビジョンが異なるため、必ずプロジェクトの `node_modules` にある Playwright を使う必要があります。

### MermaidZoom コンポーネント

ビルド時に生成された SVG 画像はそのままでは静的な画像です。大きなアーキテクチャ図などは細部が見づらくなるため、`MermaidZoom` コンポーネントでインタラクティブなズーム・パン機能を追加しています。

- ダブルクリックで 1.8 倍にズーム
- ドラッグで図をパン移動
- マウスホイールやピンチ操作でスケール調整（1〜5 倍）
- ツールバーで拡大・縮小・リセット
- テーマ切り替え時にライト / ダーク版 SVG を即座に切り替え

SVG のデータ URI をデコードしてインラインで描画し、`viewBox` を操作することで拡大してもシャープな表示を維持しています。

## まとめ

Mermaid を使えば、図をわざわざ画像ツールで作る必要がなくなります。テキストで管理できるので Git との相性も良く、記事の更新時に図だけ古いまま……という問題も起きません。

ビルド時レンダリングのおかげで、ページを開いた瞬間から図が表示され、クライアント側に Mermaid ライブラリを読み込む必要もありません。

対応している図の種類は他にもあるので、詳しくは [Mermaid 公式ドキュメント](https://mermaid.js.org/) を参照してください。
