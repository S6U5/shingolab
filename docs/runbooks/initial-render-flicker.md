---
title: "ランブック: 初回描画で文字が大きく崩れて表示される"
updated: 2026-05-17
---

# ランブック: 初回描画で文字が大きく崩れて表示される

## 症状

- ページを開いた一瞬、文字が通常より大きい状態で描画されてから縮む
- DevTools の Network タブを開くと `_astro/fonts/font-noto-sans-jp-*.woff2` が 200+ 件 preload で並んでいる
- 結果として LCP が劣化し、Lighthouse でも CLS が悪化する

## 影響範囲

- すべてのページ（`BaseHead.astro` 共通）
- 本番ビルド・dev ともに発生し得る（preload 設定が boolean になっている場合）

## 原因

`apps/web/src/components/BaseHead.astro` の `<Font cssVariable="--font-noto-sans-jp" preload />` が boolean true で preload を有効化していると、Astro Fonts は Noto Sans JP の **全 Unicode サブセット (~250)** に対して `<link rel="preload">` を吐く。
ブラウザはこれらを並列ダウンロードしようとして HTML/CSS のクリティカルパスを圧迫し、初回描画が崩れる。

詳細は ADR-0001 参照。

## 対処

`BaseHead.astro` の `<Font>` 出力を選択的 preload に直す:

```astro
<Font cssVariable="--font-inter" preload />
<Font
  cssVariable="--font-noto-sans-jp"
  preload={[
    { weight: 400, subset: "latin" },
    { weight: 700, subset: "latin" },
  ]}
/>
<Font cssVariable="--font-jetbrains-mono" />
```

確認:

```bash
# preload タグ数が 1 桁台に収まっているはず
curl -s http://localhost:4321/ | grep -oE 'rel="preload"' | wc -l
```

## 恒久対応 / 再発防止

- 「`<Font preload />` を boolean で書かない」ことを `BaseHead.astro` 内のコメントに明記済み
- Lighthouse / CWV モニタリング (`docs/infrastructure/monitoring.md`) で LCP 退行を検知する

## References

- ADR-0001: Astro Fonts API における Noto Sans JP の preload 戦略
- Astro Fonts API ドキュメント (Font 컴포넌트の preload プロパティ)
