---
title: "ADR-0001: Astro Fonts API における Noto Sans JP の preload 戦略"
status: accepted
date: 2026-05-17
---

# ADR-0001: Astro Fonts API における Noto Sans JP の preload 戦略

## Context

Astro v6 の Fonts API で Google Fonts 経由の `Noto Sans JP` を読み込んでいる。
Noto Sans JP は Google Fonts 側で Unicode range によって ~250 のサブセット (`.woff2`) に分割配信される。

`BaseHead.astro` で `<Font cssVariable="--font-noto-sans-jp" preload />` のように boolean で `preload` を有効にすると、
全サブセットに対して `<link rel="preload" as="font">` が出力され、HTML 1 ページあたり 240+ の preload タグが入る。

結果として:

- 初回描画前にブラウザが 240+ のフォント取得を並列で開始し、HTML/CSS のクリティカルレンダリングパスを圧迫する
- 初回表示時に「文字が大きい状態のまま少し描画されてから縮む」見た目の崩れが発生する
- フォントファイルの実体は最終的に Unicode range マッチでオンデマンドロードされるため、preload の大半は無駄

逆に preload を完全に外す (`<Font cssVariable="--font-noto-sans-jp" />`) と、
Latin グリフ用のサブセットも遅延ロードされて FOUT が悪化することを Playwright 検証で確認した
（システム日本語フォントで全文先行描画 → Noto Sans JP の Latin/JP が順次差し替わる二段階崩れ）。

## Decision

`apps/web/src/components/BaseHead.astro` の `<Font>` 出力を以下に固定する:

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

- `Inter` は Latin 数ファイルなので boolean preload を維持
- `Noto Sans JP` は **Latin サブセットの weight 400 / 700 のみ** を選択的に preload
- 日本語サブセットは @font-face の `unicode-range` に基づきブラウザのオンデマンド取得に任せる
- `JetBrains Mono` はコードブロック内のみで使用するため preload しない

## Consequences

**良い面:**

- ページあたりの font preload 数が 248 → 約 7 まで激減し、初回描画の崩れが解消
- ヘッダや LCP 要素に含まれる Latin テキスト (`ShingoLab` など) は preload で先回り取得され FOUT を最小化
- Noto Sans JP の日本語グリフ取得帯域は本当に必要な瞬間まで HTML/CSS と競合しない

**受け入れる悪い面:**

- 日本語本文には依然として軽度の FOUT が出る（システム日本語フォント → Noto Sans JP の差し替え）。
  完全消去には fallback font の metric override が必要だが、Astro Fonts は現状 Latin 用 Arial しか override を生成しないため、本対応の範囲外とする
- Astro Fonts の `subset` キーは公開仕様であり、将来のバージョンで意味が変わると挙動が崩れる可能性がある

## Alternatives Considered

| 案 | 却下理由 |
| --- | --- |
| `preload` を完全に外す | Latin サブセットの遅延ロードで FOUT が二段階に悪化 (Playwright で確認) |
| `preload` boolean = true | サブセット 240+ ファイル全部 preload で初回描画ブロック |
| `display: "optional"` を追加 | 100ms 以内にロード完了しないと Noto Sans JP が一度も適用されないため、低速回線で常にシステムフォント表示になる。日本語サイトとしてブランディング崩れ |
| `subsets: ["latin"]` を `astro.config` 側で指定 | 日本語グリフが含まれないため日本語サイトとして致命的 |
| Google Fonts 直リンクの `<link>` に戻す | Astro Fonts API のセルフホスト最適化 (CWV 改善) を放棄することになる |

## References

- 修正コミット: `apps/web/src/components/BaseHead.astro` の `<Font>` 周辺
- Astro Fonts API ドキュメント: https://docs.astro.build/en/reference/modules/astro-assets/#font-component
- 関連 runbook: `../runbooks/initial-render-flicker.md`
