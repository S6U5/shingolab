---
title: "シェアボタン"
status: planned
created: 2026-05-14
updated: 2026-05-17
depends_on: [features/seo]
feature_code: SB
---

# シェアボタン

## 概要

記事詳細ページの下部にシェアボタンを配置する。外部 JavaScript は使用しない。

## ボタン構成

| サービス | 方式 | URL テンプレート |
|---------|------|----------------|
| X（旧 Twitter） | Intent URL | `https://twitter.com/intent/tweet?url={url}&text={title}` |
| はてなブックマーク | エントリーURL | `https://b.hatena.ne.jp/entry/s/{url_without_scheme}` |
| リンクコピー | Clipboard API | `navigator.clipboard.writeText(url)` |

## 配置

- 記事本文の下、関連記事セクションの上
- 横並び（`flex gap-3`）

## デザイン

- アイコンボタン形式（テキストなし or アイコン + 短いラベル）
- スタイル: `p-2 rounded-lg border border-border hover:bg-border/50 transition-colors`
- コピー完了時: ボタン内テキストで「コピーしました」を2秒間表示

## アクセシビリティ

| 要素 | 対応 |
|------|------|
| コピー完了通知 | `aria-live="polite"` を付与し、スクリーンリーダーにも通知 |
| 表示時間 | 2秒後に元のテキストに戻す |
| ボタンラベル | `aria-label` で「X でシェア」「はてなブックマークに追加」「URLをコピー」を設定 |

## 実装方針

- Astro コンポーネント（SSG、外部 JS 不要）
- X / はてブは `<a>` タグの URL 組み立てのみ
- コピーボタンは `<script>` で Clipboard API を使用（Island 不要）
- `isSecureContext` チェックを行い、非対応環境ではコピーボタンを非表示にする
- OGP 画像が設定済みなので、シェア時のプレビューは自動で表示される

## Acceptance Criteria

| AC-ID    | 形式            | 受け入れ条件                                                       | テスト ID            |
|----------|----------------|------------------------------------------------------------------|---------------------|
| SB-AC01  | Event-driven    | 記事詳細ページにアクセスしたとき、X / はてブ / URL コピーの 3 種シェアボタンが、本文 (`.prose`) の直後・関連記事セクションの前に表示される | SB-E10, SB-E12 |
| SB-AC02  | Ubiquitous      | X シェアボタンは Intent URL を `href` に持ち、`target="_blank"` `rel="noopener noreferrer"` が設定される | SB-E01, SB-E02 |
| SB-AC03  | Ubiquitous      | はてブシェアボタンは entry URL を `href` に持ち、`target="_blank"` `rel="noopener noreferrer"` が設定される | SB-E03, SB-E04 |
| SB-AC04  | Ubiquitous      | 3 種のボタンそれぞれに `aria-label`（X:「Xでシェア」、はてブ:「はてなブックマークに追加」、コピー:「URLをコピー」）が設定される | SB-E05, SB-E09 |
| SB-AC05  | Event-driven    | URL コピーボタンをクリックしたとき、ボタン内に「コピーしました」が表示され、グローバル aria-live region に通知される | SB-E06, SB-E08 |
| SB-AC06  | Event-driven    | コピー完了の表示と aria-label は一定時間（2 秒）経過後に元の状態に戻る            | SB-E07, SB-E11 |
| SB-AC07  | Unwanted        | トップページにシェアボタンを出力しない                                       | SB-E13              |

## Test Plan

シェアボタン E2E テスト: [`docs/testing/test-spec.md`](../testing/test-spec.md) §3.3

## Open Questions

- SB-AC06 のタイマー時間 (2 秒) は実装と一致しているが、Open Questions として「タイマー値を AC に明記すべきか」を残す

## 参照

- [SEO・OGP](seo.md)
