---
title: "デザイントークン"
status: active
created: 2026-05-14
updated: 2026-05-14
depends_on: [design/brand]
---

# デザイントークン

CSS カスタムプロパティとして定義し、全コンポーネントで共有する設計値。
実装ファイル: `apps/web/src/styles/global.css`

## カラートークン

### ライトモード（デフォルト）

| トークン | 値 | 用途 |
|---------|-----|------|
| `--color-accent` | `#6929FF` | リンク・ボタン・ハイライト |
| `--color-accent-hover` | `#5720CC` | アクセントのホバー状態 |
| `--color-accent-2` | `#D6006C` | 背景演出（BackgroundCanvas）の 2 色目 |
| `--color-gold` | `#C9772F` | ロゴの下線・トップの主ボタン |
| `--color-gold-hover` | `#A85F22` | gold のホバー状態 |
| `--color-bg` | `#FAFAFA` | 背景 |
| `--color-text` | `#1A1A1A` | 本文テキスト |
| `--color-border` | `#E5E5E5` | ボーダー・セパレータ |
| `--color-category-tech` | `#2563EB` | Tech カテゴリテキスト |
| `--color-category-tech-bg` | `#DBEAFE` | Tech カテゴリ背景 |
| `--color-category-note` | `#059669` | Note カテゴリテキスト |
| `--color-category-note-bg` | `#D1FAE5` | Note カテゴリ背景 |

### ダークモード（`.dark`）

| トークン | 値 | 備考 |
|---------|-----|------|
| `--color-accent` | `#8B5CF6` | ライトモードより明るい紫 |
| `--color-accent-hover` | `#A78BFA` | |
| `--color-accent-2` | `#F472B6` | 背景演出の 2 色目（ライトより明るい） |
| `--color-gold` | `#D99852` | |
| `--color-gold-hover` | `#E8AD6E` | |
| `--color-bg` | `#0A0A0A` | |
| `--color-text` | `#E5E5E5` | |
| `--color-border` | `#2A2A2A` | |
| `--color-category-tech` | `#60A5FA` | |
| `--color-category-tech-bg` | `#1E3A5F` | |
| `--color-category-note` | `#34D399` | |
| `--color-category-note-bg` | `#064E3B` | |

### テキスト不透明度

Tailwind の opacity modifier で階層的にテキストの重要度を表現する。

| 用途 | 記法 | 不透明度 |
|------|------|---------|
| 主要テキスト | `text-text` | 100% |
| 本文 | `text-text/80` | 80% |
| 補足テキスト | `text-text/60` | 60% |
| 日付・ヒント | `text-text/50` | 50% |
| ラベル・キャプション | `text-text/40` | 40% |

## タイポグラフィトークン

### フォントファミリー

| トークン | フォント | 用途 |
|---------|---------|------|
| `--font-heading` | Inter | 見出し |
| `--font-sans` | Noto Sans JP | 本文 |
| `--font-mono` | JetBrains Mono | コードブロック |

### 見出しフォント検討

現行は Inter だが、モードコンセプトに合わせて **Sora** への変更を検討中。

| 候補 | 特徴 | ステータス |
|------|------|----------|
| **Sora** | 幾何学的で洗練。OG 画像で既に使用しブランド統一が取れる | 検討中（推奨） |
| Manrope | 幾何学的サンセリフ。可読性が高い | 候補 |
| Outfit | モダンで軽やか | 候補 |
| Inter（現行） | 汎用的。モード感はやや薄い | 現行 |

### フォントサイズスケール（Tailwind）

| クラス | サイズ | 用途 |
|--------|-------|------|
| `text-xs` | 0.75rem (12px) | ラベル・バッジ・キャプション |
| `text-sm` | 0.875rem (14px) | 日付・補足テキスト |
| `text-base` | 1rem (16px) | デフォルト |
| `text-lg` | 1.125rem (18px) | 大きめの本文 |
| `text-xl` | 1.25rem (20px) | カードタイトル・セクション見出し |
| `text-2xl` | 1.5rem (24px) | ページセクション見出し |
| `text-3xl` | 1.875rem (30px) | 記事タイトル・ページ見出し |
| `text-4xl` | 2.25rem (36px) | サブページ見出し |
| `text-5xl` | 3rem (48px) | ホーム・About のメイン見出し |
| `text-6xl` | 3.75rem (60px) | ヒーローセクション見出し |

### レタースペーシング（ホーム・ポートフォリオ用）

モード感のある見出しには、レタースペーシングを活用する。

| クラス | 値 | 用途 |
|--------|-----|------|
| `tracking-tight` | -0.025em | 大きな見出し（text-5xl 以上） |
| `tracking-wide` | 0.025em | セクションラベル・キャプション |
| `tracking-widest` | 0.1em | ヒーローのサブテキスト・ブランド表記 |

### フォントウェイト

| クラス | ウェイト | 用途 |
|--------|--------|------|
| `font-medium` | 500 | 強調テキスト |
| `font-semibold` | 600 | 小見出し・ラベル |
| `font-bold` | 700 | 見出し・ロゴ |

### Prose（記事本文）の書体設定

| 要素 | サイズ | 行間 | ウェイト | フォント |
|------|-------|------|--------|---------|
| 本文 | 1.0625rem (17px) | 1.9 | 400 | Noto Sans JP |
| h2 | 1.5rem (24px) | — | 700 | Inter |
| h3 | 1.25rem (20px) | — | 600 | Inter |
| h4 | 1.1rem (17.6px) | — | 600 | Inter |
| コードブロック | 0.875rem (14px) | 1.75 | 400 | JetBrains Mono |
| インラインコード | 0.875em | — | 500 | JetBrains Mono |
| テーブル | 0.9375rem (15px) | — | 400 | Noto Sans JP |

## スペーシングスケール

「Less is more」を実現するため、余白は大きめの値を積極的に使う。

| 用途 | Tailwind クラス | 値 | 備考 |
|------|---------------|-----|------|
| セクション間（ホーム） | `py-24` / `py-32` | 96px / 128px | ラグジュアリー感を演出 |
| セクション間（記事） | `py-12` / `py-16` | 48px / 64px | 読みやすさ優先 |
| コンポーネント間 | `gap-8` / `gap-12` | 32px / 48px | |
| カード内部 | `p-6` | 24px | |
| テキスト間 | `space-y-4` / `space-y-6` | 16px / 24px | |

## フォント読み込み

Astro Fonts API (v6) でセルフホスト配信。`astro.config.mjs` の `fonts` に Google プロバイダで宣言し、`BaseHead.astro` の `<Font>` で `<style>` と `<link rel="preload">` を出力する。

| フォント | ウェイト | プロバイダ | 用途 |
|---------|--------|---------|------|
| Inter | 400, 600, 700 | Google | 見出し |
| Noto Sans JP | 400, 700 | Google | 本文 |
| JetBrains Mono | 400 | Google | コード |

ローカルフォント（OG 画像生成用、`satori` から参照）:
- `apps/web/src/assets/fonts/NotoSansJP-Bold.ttf`

### preload 戦略

| フォント | preload | 理由 |
|---------|--------|------|
| Inter | 全 Latin サブセット | 6 ファイルと少なく、見出しは LCP に直結 |
| Noto Sans JP | weight 400 / 700 の `subset: "latin"` のみ | 日本語サブセットは 200+ に分割されており、全 preload すると 240+ の `<link rel="preload">` で初回描画を阻害する。日本語グリフは `unicode-range` でオンデマンド取得に任せる |
| JetBrains Mono | preload しない | 折り返し記事内のみで使用、LCP に寄与しない |

詳細は [`docs/decisions/0001-font-preload-strategy.md`](../decisions/0001-font-preload-strategy.md) と運用ランブック [`docs/runbooks/initial-render-flicker.md`](../runbooks/initial-render-flicker.md) を参照。

## ダークモード切替

| ステップ | 処理 |
|---------|------|
| 1. 初期化 | `localStorage.getItem("theme")` を確認 |
| 2. フォールバック | `window.matchMedia("(prefers-color-scheme: dark)")` で OS 設定を参照 |
| 3. 適用 | `<html>` に `.dark` クラスと `data-theme` 属性を設定 |
| 4. CSS | `@custom-variant dark (&:where(.dark, .dark *))` で切替 |

3つのモード: `light` / `dark` / `system`

## 参照

- [ブランドガイドライン](brand.md)
- [コンポーネント設計](components.md)
- [レイアウト・レスポンシブ](layout.md)
