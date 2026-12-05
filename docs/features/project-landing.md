---
title: "制作物の LP"
status: active
created: 2026-11-13
updated: 2026-11-29
depends_on: [features/content, design/pages/project-landing]
feature_code: PL
---

# 制作物の LP

## Goal

制作物ごとに、名前・一文・画面・裏側の話・行き先のリンクを 1 枚で見せるページ(LP)を持てるようにする。最初の 1 件は mdgrid。使い方は製品のサイトに任せ、ここでは作り手の話を主に置く([redesign-2026.md](../product/redesign-2026.md) §3.4)。

## Scope

- 制作物の frontmatter の `layout: landing` で、詳細ページを LP の型に切り替える
- LP 用の項目(`tagline`・`links`・`install`・`facts`・`galleries`・`screens`・`heroAlt`)をスキーマに足す
- LP の型: ヒーロー → 図の並び(見た目・見せ方・使い道など。触って切り替える) → 画面 → 裏側(本文) → リンク
- 公開される文に `[ ]` の空欄が残った制作物を、draft を外したときに止める検査

## Non-goals

- 既存の記事の型(`layout` 未指定)の見た目を変えること
- 製品の説明書や機能の一覧を写すこと(製品のサイトへ送る)
- 端末の録画(動画・GIF)の再生。画面は静止画だけ(並びの切り替えは静止画の入れ替え)
- 一覧のカード・ホーム・OG 画像の見た目を変えること(今の `ProjectCard` と OG のまま載る)

## Acceptance Criteria

| AC-ID    | 形式            | 受け入れ条件                                                                                  | テスト ID        |
|----------|----------------|---------------------------------------------------------------------------------------------|-----------------|
| PL-AC01  | Ubiquitous      | projects の `layout` は 常に `article` / `landing` だけを受け付け、未指定時は `article` にする         | PL-U01          |
| PL-AC02  | Unwanted        | `links` の URL が https でない場合に スキーマが その値を 受け付けない                                 | PL-U02          |
| PL-AC03  | Event-driven    | `layout: landing` の制作物のページを開いたとき、LP は 名前(h1)・一文・外部リンクをヒーローに出す          | PL-E01          |
| PL-AC04  | Ubiquitous      | LP の外部リンクは 常に 新しいタブで開き、`rel` に `noopener` を持つ                                   | PL-E02          |
| PL-AC05  | Event-driven    | `screens` や `galleries` があるとき、LP は 各画面を代替テキストつきの画像と説明の図で出し、重ねたウィンドウ(`stack`)と札(`tabs`)の並びでは 選んだ 1 枚を前に出す | PL-E03, PL-E08  |
| PL-AC06  | Event-driven    | `install` があるとき、LP は コマンドをコピーのボタンつきで出し、押すとそのコマンドを写す                   | PL-E04          |
| PL-AC07  | Unwanted        | `layout` が `article` の場合に 制作物のページが LP の型で 出ない                                    | PL-E05          |
| PL-AC08  | Unwanted        | 画面の幅が 360px の場合に LP が 横スクロールを 出さない                                            | PL-E06          |
| PL-AC09  | Unwanted        | `draft: true` でない制作物のファイルに `[ ]` の空欄が残っている場合に 静的検査が 通らない                | PL-U03, PL-S01  |
| PL-AC10  | Event-driven    | 本文に `##` の見出しが 2 つ以上あるとき、LP は 裏側の節に 各見出しへ飛ぶ目次を出す                       | PL-E07          |

## 設計詳細

### frontmatter

| 項目 | 型 | 用途 |
|------|----|------|
| `layout` | `article` \| `landing`(既定 `article`) | 詳細ページの型 |
| `tagline` | string(任意) | ヒーローの一文。無ければ `description` を出す |
| `links` | `{ label, url }[]`(既定 `[]`) | 外部リンク。先頭が主導線。`url` は https だけ |
| `install` | string(任意) | 入れ方のコマンド 1 行 |
| `facts` | `{ label, value }[]`(既定 `[]`) | ヒーローの右の小さな枠(つくり・動く場所など) |
| `heroAlt` | string(任意) | ヒーローの画像の代替テキスト |
| `galleries` | `{ label, title, lead?, kind, items }[]`(既定 `[]`) | 図の並びの段。`kind` は `stack`(ウィンドウにして片側へ重ね、選んだ 1 枚を手前に)・`tabs`(名前の札で 1 枚ずつ切り替える)・`small`(切り抜いた見本を 3 列)・`medium`(2 列。既定)。`lead` は空行(`\n\n`)で段落に分かれる。`items` は `{ image, name?, alt, caption }` を 1 つ以上。`name` は札や色の見本に出す短い名前(無ければ `alt`)。先頭の並びが `stack` のとき、`heroImage` は LP に出さない(一覧のカードと OG にだけ使う) |
| `screens` | `{ image, alt, caption }[]`(既定 `[]`) | 画面の図。`image` は制作物のファイルと同じフォルダの画像 |

本文(Markdown)は「背景 → 狙い → 結果 → これから」の順に `##` の見出しで書く。見出しには LP が順の番号を振る。

### 出し分け

`pages/projects/[...slug].astro` が `layout` を見て、`landing` なら `layouts/ProjectLanding.astro`、それ以外は今までの記事の型で出す。ルートの `article` に `data-layout` を付け、どちらの型で出たかを試験から見分ける。

### 空欄の検査

`[ ]` の空欄の形は「角かっこ・空白・書くことの手がかり・空白・角かっこ」(`[ 何に困っていたか ]`)か、中身の無い `[ ]`。`lib/blanks.ts` の `findBlanks` が行番号つきで見つける。Markdown のリンク、チェックボックス(`- [ ]`)、コードの中、frontmatter の YAML の並び(`tags: [ a, b ]`)は数えない。PL-S01 は `content/projects/` の、`draft: true` でないファイルを全部見る。

## Test Plan

- 単体・静的検査: [`docs/testing/test-spec.md`](../testing/test-spec.md) §3.17
- E2E: [`docs/testing/test-spec.md`](../testing/test-spec.md) §3.18

LP の制作物が `draft: true` の間、そのページは本番ビルドに出ない(CT-AC04)。この間、PL-E01〜E04・E06〜E08 は本番ビルド相手の CI では skip になり、`E2E_MODE=dev` でだけ走る。draft を外すと CI でも走る。

## Dependencies

- features/content — 制作物のスキーマと draft の扱い
- design/pages/project-landing — LP の画面設計
- AGENTS.md「公開される文章の決まり」— `[ ]` の空欄を残して公開しない

## Open Questions

- ホームの Selected Works に端末の録画(ループ)を出すか(redesign-2026.md §3.4)。出すなら `heroImage` と別の項目が要る
- ブログの記事にも `[ ]` の空欄の検査を掛けるか

## 参照

- [コンテンツ管理](content.md)
- [LP の画面設計](../design/pages/project-landing.md)
- [改造企画書(2026 秋)](../product/redesign-2026.md)
