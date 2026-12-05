---
title: "推定読了時間"
status: planned
created: 2026-05-14
updated: 2026-05-17
depends_on: [features/content]
feature_code: RT
---

# 推定読了時間

## 概要

記事一覧カードと記事詳細ヘッダーに「○分で読める」と表示する。

## 表示箇所

表示テキストは日本語に統一する。

| 箇所 | 表示例 | コンポーネント |
|------|--------|--------------|
| 記事一覧カード | `約5分` | BlogPostCard.astro |
| 記事詳細ヘッダー | `約5分で読めます` | blog/[...slug].astro |

## 計算ルール

| コンテンツ種別 | 計算方法 |
|--------------|---------|
| 日本語テキスト | 400文字/分 |
| 英語テキスト | 200語/分 |
| コードブロック | テキストの 1/3 の重みで計算（読み飛ばし考慮） |
| Mermaid ダイアグラム | カウント対象外 |
| 画像 | カウント対象外 |

## 計算詳細

### CJK/Latin 混在記事の境界判定

- CJK 文字判定: `[　-鿿豈-﫿]` に該当する文字を CJK としてカウント
- 残りのテキストをスペース区切りで語数カウント（Latin）
- 合計読了時間 = (CJK文字数 / 400) + (Latin語数 / 200) → 切り上げ

## 構造化データ連携

`BlogPosting` スキーマに `timeRequired` プロパティを追加する。

```json
{
  "@type": "BlogPosting",
  "timeRequired": "PT5M"
}
```

ISO 8601 duration 形式（`PT{分}M`）で出力。Google がリッチリザルトに表示する可能性がある。

## 実装方針

- ビルド時に計算（ランタイムコストゼロ）
- Astro の Content Collections から本文を取得し、Markdown を前処理してから計算
- 前処理: コードブロック抽出 → Markdown 記法除去 → CJK/Latin 判定 → 文字数・語数カウント
- 結果は切り上げ（1分未満は「1分」と表示）

## Acceptance Criteria

| AC-ID    | 形式            | 受け入れ条件                                                              | テスト ID                                    |
|----------|----------------|-------------------------------------------------------------------------|---------------------------------------------|
| RT-AC01  | Ubiquitous      | 推定読了時間は常に 1 分以上を返す                                            | RT-U06, RT-U10                              |
| RT-AC02  | Ubiquitous      | 日本語 400 文字 = 1 分、英語 200 語 = 1 分の基準で計算する                       | RT-U01, RT-U02, RT-U03, RT-U13, RT-U14      |
| RT-AC03  | Ubiquitous      | コードブロックは 1/3 の重み、Mermaid と画像はカウント対象外                       | RT-U04, RT-U05, RT-U08, RT-U09, RT-U12, RT-U15 |
| RT-AC04  | Ubiquitous      | Markdown 記法（見出し・リンク等）は除去してからカウントする                       | RT-U07, RT-U17                              |
| RT-AC05  | Ubiquitous      | 端数は切り上げる                                                          | RT-U11, RT-U16                              |
| RT-AC06  | Event-driven    | 記事詳細ページを開いたとき、ヘッダーに `約N分で読めます` が表示される                 | RT-E02, RT-E06                              |
| RT-AC07  | Event-driven    | 記事一覧ページを開いたとき、各カードに `約N分` が表示される                         | RT-E01                                      |
| RT-AC08  | Event-driven    | 記事詳細ページに BlogPosting JSON-LD が含まれるとき、`timeRequired` が `PT{N}M` 形式で出力される | RT-E03                            |

## Test Plan

- 推定読了時間ユニットテスト: [`docs/testing/test-spec.md#31-推定読了時間---ユニットテスト`](../testing/test-spec.md)
- 推定読了時間 E2E テスト: [`docs/testing/test-spec.md#32-推定読了時間---e2e-テスト`](../testing/test-spec.md)

## Dependencies

- features/content — 記事本文を Content Collections から取得するため

## Open Questions

- タグページのカード表示 (RT-E05) と、トップページ JSON-LD への `timeRequired` 非混入 (RT-E04) のテストが未実装。次の機会に追加する
- `status: planned` のままだが、実装とテストは存在する。完全実装の判定基準を整理して `active` に昇格する判断は別途

## 参照

- [コンテンツ管理](content.md)
