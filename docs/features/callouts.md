---
title: "Callouts (GitHub / Obsidian 互換)"
status: planned
created: 2026-05-18
updated: 2026-05-18
depends_on: [features/content]
feature_code: CO
---

# Callouts

## Goal

ブログ記事中で警告・補足・折りたたみ可能な情報ブロックを統一構文で表現できるようにする。
GitHub Alerts と Obsidian Callouts のいずれの記法でも書け、Obsidian vault からそのままコピペできる執筆体験を実現する。

## Scope

- `> [!TYPE]` `> [!TYPE]-` `> [!TYPE]+` `> [!TYPE] カスタムタイトル` の 4 形式
- GitHub 5 種: `NOTE` / `TIP` / `IMPORTANT` / `WARNING` / `CAUTION`
- Obsidian 主要 8 種: `info` / `success` / `question` / `failure` / `danger` / `example` / `quote` / `summary`
- 主要エイリアス: `tldr`→summary, `abstract`→summary, `check`→success, `done`→success, `help`→question, `faq`→question, `fail`→failure, `missing`→failure, `error`→danger, `bug`→danger, `cite`→quote, `attention`→warning
- Lucide SVG をインライン埋め込みで各タイプに表示
- Light / Dark mode 両対応の CSS

## Non-goals

- カスタムアイコンのユーザ指定（v1 は型固定）
- callout 入れ子のビジュアル差別化（CSS 同一スタイルで再帰）
- `remark-directive` 互換構文 (`:::note`) のサポート
- タイトル行に inline 装飾（太字・リンク等）を入れる構文サポート
- `<details>` 開閉状態の永続化（localStorage 等）

## Acceptance Criteria

| AC-ID    | 形式            | 受け入れ条件                                                                                                  | テスト ID  |
|----------|----------------|----------------------------------------------------------------------------------------------------------|----------|
| CO-AC01  | Ubiquitous      | GitHub 5 種 (`NOTE` / `TIP` / `IMPORTANT` / `WARNING` / `CAUTION`) は `<aside class="callout callout-<slug>" data-callout-type="<slug>">` に変換される | CO-U01   |
| CO-AC02  | Ubiquitous      | Obsidian 主要 8 種およびエイリアスは正準形 slug に解決されて同一クラスを出力する                                              | CO-U02   |
| CO-AC03  | Event-driven    | `> [!TYPE]-` のとき閉じた `<details>`、`> [!TYPE]+` のとき `<details ... open>` を出力する                              | CO-U03   |
| CO-AC04  | Event-driven    | タイトル省略時、タイプ別の英語デフォルトラベル (`Note` / `Tip` ...) を表示する                                          | CO-U04   |
| CO-AC05  | Unwanted        | callout パターンに一致しない blockquote、および未知タイプ (`> [!FOOBAR]`) は変換せず通常の `<blockquote>` のままにする  | CO-U05   |
| CO-AC06  | Ubiquitous      | 出力 HTML には Lucide SVG が `stroke="currentColor"` でインライン埋め込まれている                                       | CO-U06   |

## 設計詳細

### 構文

```markdown
> [!NOTE]
> 通常の callout

> [!TIP]-
> 折りたたみ・初期閉

> [!WARNING]+ カスタムタイトル
> 折りたたみ・初期開
```

正規表現:

```
^\[!(?<type>[A-Za-z]+)\](?<fold>[-+]?)(?:[ \t]+(?<title>.+))?[ \t]*$
```

`<type>` は ASCII 英字のみ。小文字化 → エイリアス解決 → 正準 slug に該当しない場合は変換せずスキップ。

### 出力 HTML

通常 callout:

```html
<aside class="callout callout-tip" data-callout-type="tip">
  <div class="callout-title">
    <span class="callout-icon" aria-hidden="true"><svg ...>...</svg></span>
    <span class="callout-title-text">Tip</span>
  </div>
  <div class="callout-content">
    <p>...</p>
  </div>
</aside>
```

折りたたみ callout:

```html
<details class="callout callout-tip" data-callout-type="tip" open>
  <summary class="callout-title">
    <span class="callout-icon" aria-hidden="true"><svg ...>...</svg></span>
    <span class="callout-title-text">Tip</span>
    <span class="callout-chevron" aria-hidden="true"><svg ...>...</svg></span>
  </summary>
  <div class="callout-content">
    <p>...</p>
  </div>
</details>
```

### タイプ → Lucide アイコン

| Slug | Lucide |
|------|--------|
| note | info |
| tip | lightbulb |
| important | message-square-warning |
| warning | triangle-alert |
| caution | octagon-alert |
| info | info |
| success | circle-check |
| question | circle-help |
| failure | circle-x |
| danger | zap |
| example | list |
| quote | quote |
| summary | clipboard-list |
| (chevron) | chevron-right |

### カラー設計

`--callout-accent` をタイプ別に上書きする 1 変数方式。背景は `color-mix(in srgb, var(--callout-accent) 5%, var(--color-bg))`。
Dark mode は既存 `.dark` クラス variant で `--callout-accent` を再上書き。

### 実装方針

- 自前 remark プラグイン `apps/web/src/lib/remark-callout.ts`
- Lucide SVG は `apps/web/src/lib/remark-callout-icons.ts` に hast element の const マップとして分離
- 変換は `unist-util-visit` で `blockquote` ノードを走査し、`data.hName` / `data.hProperties` / `data.hChildren` で hast 化を制御
- OSS 依存追加なし（unified / remark-* / unist-util-visit は Astro v6 + @astrojs/mdx の transitive deps を利用）

## Test Plan

`apps/web/src/lib/__tests__/remark-callout.test.ts` にユニットテストを配置。`docs/testing/test-spec.md` §3.16 に CO-U01〜U06 として一覧化済み（テストは unified パイプラインで HTML 出力を部分検証）。

## Dependencies

- `features/content` — ブログ記事の Markdown / MDX パイプラインに組み込むため

## Open Questions

- デフォルトタイトルを日本語化（`Note` → 「メモ」等）するかは v2 検討
- `> [!BUG]` を独立タイプ（虫アイコン）に分離するかは v2 検討
- 入れ子 callout のスタイル差別化（背景色を段階的に薄くする等）は v2 検討
