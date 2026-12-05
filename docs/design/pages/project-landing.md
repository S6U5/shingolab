---
title: "制作物の LP"
path: /projects/[slug]/
source: [apps/web/src/layouts/ProjectLanding.astro, apps/web/src/pages/projects/[...slug].astro]
status: active
created: 2026-11-13
updated: 2026-11-29
related: [docs/features/project-landing.md, docs/product/redesign-2026.md]
---

# 制作物の LP (`/projects/[slug]/`、`layout: landing`)

## 役割

制作物 1 件の顔。初見の人が、名前と一文と画面で「何を作ったか」を掴み、そのまま裏側の話(背景 → 狙い → 結果 → これから)を読める。使い方・機能の一覧は製品のサイトに任せ、このページには写さない。最初の 1 件は mdgrid(`/projects/mdgrid/`)。

記事の型(`layout` 未指定。[projects.md](projects.md))との違いは、画面と行き先のリンクを段として持つこと。受け入れ条件は [features/project-landing.md](../../features/project-landing.md)。

## セクション構成(上から)

1. **ヒーロー** — 左に、ラベル「Project」と `PRJ-NNN · 年`、大きな名前(h1)、一文(`tagline`)、金の短い罫、説明(`description`)、外部リンク(先頭だけ金の主導線。ホームのヒーローと同じ罫線ラベル)。右の小さな枠に `facts`(ラベルと値。行ごとに細い罫で区切る)と、入れ方のコマンド(コピーのボタンつき)
2. **ヒーローの画像** — `heroImage` を幅いっぱいに 1 枚。細い罫で囲み、影で紙から浮かせる。一覧のカード用に足した上下の地の帯は、ここでは切って出す(5:3)。幅 1240px 以上では組みの幅より左右に 3rem ずつ外へ出す
3. **図の並び(`galleries`)** — 画像を並べて見せるのでなく、触って切り替えて確かめる段。形(`kind`)は 4 つ
   - `stack`(重ねたウィンドウ): 図を、角丸の枠とタイトルバー(3 つの丸と名前)の付いたウィンドウにして、片側(右)へ少しずつずらして小さく重ねる。両側には開かない(屏風のように見えるため)。手前の 1 枚だけ丸に色が付く。送り方は 4 つ: 左右に払う、送りの矢印、色の見本(その画面を丸く切り抜いたもの)、後ろのウィンドウを押す。送った 1 枚は左へ抜けて消え、最後の 1 枚の次は最初に戻る。見せるのは手前から 6 枚まで。見本の下に、選んだものの名前と説明、続けて導入の文。先頭の並びがこれのときは、これがヒーローの絵になり、`heroImage` は LP に出さない
   - `tabs`(札): 名前の札を横に並べ、選んだ 1 枚を大きく出す。図は同じ枠に重ねて置くので、切り替えても下の段が動かない。札の上では左右の矢印でも移れる
   - `small`・`medium`: 切り替えの無い格子(3 列の小さな見本・2 列)
   - `tabs`・`small`・`medium` の導入の文(`lead`)は、右の中身の先頭(図の上)に置く。左のラベルの列には入れない(幅が狭く、1 行が短すぎて詰まるため)。字の大きさと行の長さは裏側の本文と揃える
   - mdgrid では 4 段。はじめの 3 段: Looks(見た目。12 のテーマを重ねたウィンドウで)、Views(見せ方。ガント・関係マップ・グラフ・カンバン・木・まとまりを札で。図として描く見せ方を先に置く。色の違うテーマで撮ってある)、Uses(使い道。値を選ぶ・差分を見て保存・定期の仕事・通知・人と AI・スターターを札で)。4 段目に With AI(AI と使う。つなぎ方と、任せた列だけ書く流れの図 2 枚を `medium` で。図は手で描いた SVG `mdgrid-ai-*.svg`、1000×400。端末の画面と同じ暗い地にしてある。まだ出していない機能は説明に「次の版で対応予定」と書き、版が出たら外す)
4. **Screens(画面)** — `screens` を縦に並べる。図ごとに番号、題(`alt` をそのまま太字で出す)、1〜2 文の説明
5. **Story(裏側)** — 本文。`##` の見出しに 01・02… の番号が付く。左のラベルの下に公開日(と更新日)。パソコン幅では、その下に本文の見出しの目次(見出しが 2 つ以上のとき)
6. **Links(リンク)** — ヒーローと同じ行き先を、名前と行き先のホストの表で。最後に Projects への戻り

`facts`・`install`・`heroImage`・`galleries`・`screens`・`links` は、書いていなければその段ごと出ない。

## データ

| 内容 | 置き場 |
|------|--------|
| 名前・一文・リンク・コマンド・facts・画面 | `content/projects/<slug>.md` の frontmatter |
| 裏側の話 | 同じファイルの本文 |
| 画像 | 同じフォルダの `<slug>-hero.*`・`<slug>-screen-*.*`・`<slug>-look-*.*`・`<slug>-view-*.*`・`<slug>-use-*.*` |

mdgrid の画像は、mdgrid のリポで説明書の画面を撮る道具を回して作る(`cargo build --release` のあと `python3 scripts/tui_shot.py <台本> --out <出力先> --lang ja --env LANG=ja_JP.UTF-8 --only <id>`)。mdgrid の画面が変わったら撮り直す。

- 見た目(`mdgrid-look-*.svg`): `docs/manual-scenarios.toml` の `theme-<名前>` と `table`(default)
- 見せ方(`mdgrid-view-*.svg`)と使い道の一部(`mdgrid-use-routine`・`-notify`・`-starter`): 同じ台本の `kanban-cards`・`gantt`・`chart`・`demo-relmap`・`tree`・`demo-group`・`routine`・`notify`・`starter-pick` の場面を、`--config examples/themes/<テーマ>.toml` を足して色を変えて撮ったもの(カンバンは pink-monster、ガントは saas、グラフは gruvbox、関係マップは dracula、木は solarized-light、まとまりは dozy-pink、定期の仕事は nord、通知は paper、スターターは saas-dark)
- 使い道の残り(`mdgrid-use-edit-list`・`-save`・`-ai-human`): `docs/assets/ja/` の `demo-edit-list.svg`・`demo-save.svg`・`demo-ai-human.svg` を写したもの
- ヒーローの画像(`mdgrid-hero.png`、2000×1334): LP の重ねたウィンドウの段を、そのまま 3:2 に撮ったもの。一覧のカードと OG に使う

図の説明は、mdgrid の説明書(テーマの表・見せ方の一覧・場面の台本)の文から取る。

## 書き方の決まり

- 文は本人の言葉で書く。エージェントが書くときは `[ 書くことの手がかり ]` の空欄にとどめ、`draft: true` のままにする。空欄が残ったまま draft を外すと PL-S01 が落ちる
- 一文(`tagline`)は「何が困っていて、これで何が速くなったか」が伝わる 1 文に
- 本文の見出しは「背景・狙い・結果・これから」の順。最後の「これから」には、直す予定の一覧でなく、どう育てていくかを書く(2026-11-30 に「次に直す点」から改めた)。型は固めず、見出しの順だけ揃える
- 図の並びは「いろいろできる」を触って確かめてもらうためのもので、画像を増やすほど良いわけではない。1 段に出すのは 1 枚、説明は 1〜2 文まで。説明書の代わりにしない
- 公開範囲は [about.md](about.md) の「書き方の決まり」と同じ(本名・大学名・会社名・未公開のサービス名は書かない)

## デザイン方針

- 組みは About と揃える: 幅 68rem、節は左に小さな英語のラベル(字間広め、アクセント色)、右に中身、節の間は細い罫。パソコン幅では左のラベルが読んでいる間ついてくる
- 色はトークンだけ。アクセントの紫はラベルと戻りのリンク、ゴールドはヒーローの短い罫と主導線の 2 か所
- 端末の画面は地の白と喧嘩するので、細い罫と角丸で囲む。コードの枠は記事と同じく常に暗い
- 動きは、ホバーと、ウィンドウ・札を送ったときの入れ替え(0.3〜0.55 秒)だけ。勝手には動かさない。`prefers-reduced-motion` では入れ替えの動きも止める。背景の Canvas(文字の雨)は出さない(`Layout` の `background={false}`)
- スマホでは手前のウィンドウを段の幅の 8 割弱にして後ろを覗かせ、色の見本は折り返し、送りの矢印はその下に置く。札の並びの札も折り返す。右の枠が下に積まれ、節のラベルは中身の上に来る。ヒーローのリンクは 2 列に揃え、裏側の目次は出さない。幅 360px で横スクロールを出さない

## 検証

- タイトル `<名前> - Projects - ShingoLab`、パンくず「ホーム > Projects > 名前」
- h1 は 1 つ(SEO-B03)。見出しの並びは h1 → 図の並び(段ごとに h2)→ 画面(h2)→ 本文の見出し(h2)→ リンク(h2)
- E2E: `tests/e2e/tests/project-landing.spec.ts`(POM は `pages/ProjectLandingPage.ts`)
