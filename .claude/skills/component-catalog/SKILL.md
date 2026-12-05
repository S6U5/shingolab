---
name: component-catalog
description: >
  コンポーネント作成時にコンポーネント一覧ページへの追加を促すルール。
  apps/web/src/components/ に新しい .astro/.tsx コンポーネントを作成した場合、
  必ず components.astro の一覧ページにもセクションを追加する。
  このスキルは自動トリガー型: コンポーネント新規作成時に能動的に適用すること。
---

# component-catalog

`apps/web/src/components/` にコンポーネントを新規作成したら、コンポーネント一覧ページにも必ず追加する。

## 対象ファイル

- コンポーネント置き場: `apps/web/src/components/`
- 一覧ページ: `apps/web/src/pages/projects/shingolab/components.astro`

## ルール

1. `apps/web/src/components/` に `.astro` または `.tsx` ファイルを **新規作成** したとき、このルールを適用する
2. 既存コンポーネントの編集時は対象外

## 追加手順

### 1. import を追加

```astro
---
import NewComponent from "../../../components/NewComponent.astro";
---
```

### 2. セクションを追加

一覧ページの適切なカテゴリ内（Buttons, Navigation など）に、または新しいセクションとして追加する。

既存セクションの書式に合わせる:

```astro
<!-- Section Name -->
<section class="mb-16">
  <h2 class="text-2xl font-bold font-heading mb-6 pb-2 border-b border-border">Section Name</h2>

  <div class="space-y-6">
    <div>
      <p class="text-xs font-mono text-text/40 mb-3">コンポーネント名</p>
      <!-- コンポーネントの実際の表示 or デモ -->
    </div>
  </div>
</section>
```

### 3. セクション配置の判断基準

| コンポーネントの種類 | 追加先 |
|---|---|
| ボタン系 | Buttons セクション |
| ナビゲーション系 | Navigation セクション |
| カード・一覧系 | Cards セクション |
| タグ・バッジ系 | Tags / Badges セクション |
| 記事の機能拡張（CopyCodeButton, MermaidZoom 等） | Code Block セクション付近、または新セクション |
| レイアウト系（Footer 等） | Footer セクション付近 |
| 上記に当てはまらない | 新しいセクションを作成 |

## 注意

- 一覧ページでは実際にコンポーネントを動作させてデモとして見せる
- サーバーサイドのみのコンポーネント（Analytics 等）は一覧ページへの追加不要
- React コンポーネント（`.tsx`）は `client:load` ディレクティブを付けて配置する
