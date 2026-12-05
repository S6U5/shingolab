---
title: "トピックページ"
path: /topics/[slug]/
source: apps/web/src/pages/topics/[slug].astro
status: planned
updated: 2026-05-18
---

# トピックページ (`/topics/{slug}/`)

## 役割

About ページの Off-duty チップから遷移する、特定の関心領域（コーヒー / グルメ / ガジェット / 個人開発 / ゲーム / 筋トレ など）の世界観を表現する**ランディングページ**。雑誌の特集記事のような体験を提供しつつ、関連するブログ記事への入口になる。

About ページ全体の雑誌風トーン（SHINGOLAB DISPATCH）と統一感を保ちつつ、各トピックは独自のビジュアル・モチーフを持つ。

## ワイヤーフレーム

```
┌─────────────────────────────────────┐
│  ShingoLab     Portfolio Blog About │
├─────────────────────────────────────┤
│  Topics / Coffee                    │ ← パンくず
├─────────────────────────────────────┤
│                                     │
│      ☕                  N° 01      │
│   COFFEE       ●●●                  │ ← Hero（雑誌の表紙風）
│              ╱       SVG: 豆 / カップ│   トピック固有モチーフが
│                       が parallax で │   スクロールで飛び出す
│                       配置される     │
│                                     │
├─────────────────────────────────────┤
│  Lede                               │ ← トピックへの個人的な関わり方
│  「最近は浅煎りに寄っている。豆は… │   2-3 段落の散文
│   …」                              │
├─────────────────────────────────────┤
│  Articles · 5 件                    │
│  ┌──────────┐ ┌──────────┐         │
│  │ BlogPost  │ │ BlogPost  │         │ ← 該当タグの記事を新しい順
│  │ Card      │ │ Card      │         │
│  └──────────┘ └──────────┘         │
├─────────────────────────────────────┤
│  Other Topics                       │
│  ◇ Gadgets  ◇ Gaming  ◇ Fitness    │ ← 他トピックへの導線
└─────────────────────────────────────┘
```

## セクション構成

1. **Breadcrumb** — `ホーム / Topics / {title}`
2. **Hero** — トピック固有のビジュアルモチーフを大胆に配置した雑誌表紙風セクション
3. **Lede** — トピックへの個人的な関わり方・温度感を 2-3 段落で語る散文
4. **Articles** — このトピックに紐づく blog タグの記事を新しい順に表示（BlogPostCard を 2 列グリッド）
5. **Other Topics** — 他の関心トピックへの導線（チップ形式）

## ビジュアル設計

### テンプレ共通の骨格

すべてのトピックページで共通の構造:

- グリッド: About ページと同じ `--shell` 幅
- タイポグラフィ: 雑誌風のスケール（`hero__title`、`chapter__title` と同系統）
- Hero に N° 番号 + マストヘッド
- 区切りに `--rule` / `--rule-soft` の細い罫線
- スクロール連動の reveal アニメーション

### トピック固有の装飾

各トピックは以下を独自に持つ:

- **モチーフ SVG/イラスト**: コーヒーなら豆・カップ・湯気、ガジェットならパーツ展開図、ゲームならコントローラー / 8bit スプライト 等
- **配色アクセント**: ベースは `--color-accent` を維持しつつ、トピック固有のサブカラーを CSS 変数で上書き
- **タイポグラフィのアクセント**: トピック名のレタリングだけ別ウェイト / 別フォントを当てるなど

### モーション（"ダイナミックに飛び出す"）

- Hero のモチーフ要素を `animation-timeline: scroll()` または `IntersectionObserver` ベースの parallax で**奥行き方向に動かす**
- スクロール量に応じて手前/奥のレイヤーが速度差をつけて移動 → "飛び出す" 感を演出
- ホバーで微妙な追加モーション（カップが傾く、豆が散る、等のトピック固有の遊び）
- **`prefers-reduced-motion: reduce` 時は静止画として表示**（必須）

## データモデル

トピック定義は `apps/web/src/data/topics.ts` で TS 型付き管理する（`now.ts` と同じパターン）。

```ts
export type TopicTheme = {
  /** アクセントサブカラー（CSS color） */
  accent?: string;
  /** Hero のモチーフ SVG パス */
  heroAsset: string;
};

export type Topic = {
  /** URL slug。/topics/{slug}/ になる */
  slug: string;
  /** 表示名 */
  title: string;
  /** Off-duty チップなどで使う短い英字ラベル（任意） */
  shortLabel?: string;
  /** トピックへの個人的な関わり方を語る散文（Markdown 可） */
  lede: string;
  /** このトピックに紐づく blog タグ。複数指定で OR フィルタ */
  tags: string[];
  /** ビジュアル設定 */
  theme: TopicTheme;
};

export const topics: Topic[] = [
  {
    slug: "coffee",
    title: "Coffee",
    shortLabel: "コーヒー",
    lede: "...",
    tags: ["coffee", "コーヒー"],
    theme: { heroAsset: "/topics/coffee-hero.svg" },
  },
  // ...
];
```

About の Off-duty チップは `topics.ts` を参照してリンク生成する（重複定義を避ける）。

## ルーティング

- ルート: `/topics/{slug}/`
- 実装: `apps/web/src/pages/topics/[slug].astro` で `getStaticPaths` から `topics` 配列を展開
- 該当 slug の topic と、`topic.tags` に含まれるタグを持つ blog 記事を抽出して props に渡す

```ts
export async function getStaticPaths() {
  const posts = (await getCollection("blog")).filter(
    (post) => import.meta.env.DEV || !post.data.draft,
  );
  return topics.map((topic) => ({
    params: { slug: topic.slug },
    props: {
      topic,
      posts: posts
        .filter((post) => post.data.tags.some((t) => topic.tags.includes(t)))
        .sort((a, b) => b.data.pubDate.valueOf() - a.data.pubDate.valueOf()),
      otherTopics: topics.filter((t) => t.slug !== topic.slug),
    },
  }));
}
```

## 記事 0 本のトピックの扱い

- ページは生成される（Hero と lede は見せる価値があるため）
- Articles セクションは「このトピックの記事はまだありません」のプレースホルダーを表示
- About のチップは記事数に関わらず常にリンクとして機能

## SEO / OGP

- `<title>`: `{topic.title} - Topics - ShingoLab`
- `<meta description>`: topic.lede の先頭 120 字
- OGP 画像: トピック固有の hero ビジュアルから書き出し（`/og/topics/{slug}.png`、Satori 等で動的生成 or 手動配置）
- 構造化データ: `CollectionPage` schema を使い、includes に該当記事の `BlogPosting` をリスト

## アクセシビリティ

- Hero の装飾モチーフは `aria-hidden="true"`
- 動きは `prefers-reduced-motion: reduce` で静止
- パンくずは `<nav aria-label="breadcrumb">`
- Other Topics は `<nav aria-label="他のトピック">`
- 記事 0 本時のプレースホルダーは `role="status"` で読み上げ対象

## パフォーマンス

- Hero SVG は `loading="eager"` で初期描画優先
- 装飾用の補助 SVG は `loading="lazy"`
- parallax の transform は `will-change` を使いすぎない（必要箇所のみ）
- View Transitions と組み合わせる場合、Hero モチーフを named transition の対象にして About → Topic 遷移で連続性を持たせる（将来）

## 使用コンポーネント

- BlogPostCard.astro（既存）
- Layout.astro（既存、`breadcrumbs` prop を活用）
- 新規: TopicHero.astro（テンプレ共通の Hero 骨格、theme prop で装飾差し替え）
- 新規: TopicChips.astro（Other Topics 用、About の Off-duty チップとも共有可）

## 段階的な実装方針

1. **MVP**: テンプレ + 1 トピック（coffee）を完成させ、デザインの当たりを取る
2. ビジュアルが固まったら他トピックを横展開
3. About の Off-duty チップを `topics.ts` 参照に切り替えてリンク化
4. View Transitions による About → Topic 連続遷移は別 issue（feature: view-transitions に追記）

## Open Questions

- トピックの並び順は About のチップ順と一致させる？それともトピックページ内で独立に決める？
- 1 つの blog 記事が複数 topic に出るのは許容する前提だが、記事側で「主トピック」を 1 つだけ指定する設計にすべきか？
- Hero モチーフのアセットは自前で用意するか、Lucide 系などのライブラリ + カスタムで賄うか
- 雑誌風モーションは CSS scroll-driven animation で行く？JS の IntersectionObserver で互換性を優先する？（Safari 対応状況確認）
