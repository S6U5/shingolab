---
title: "コンポーネント設計"
status: active
created: 2026-05-14
updated: 2026-05-14
depends_on: [design/tokens, design/layout]
---

# コンポーネント設計

## ボタンバリエーション

| バリエーション | スタイル |
|--------------|---------|
| 罫線ラベル（トップの主導線） | `.hero-cta` — 面を持たず、字間 `0.14em` ＋ 下 1px の罫線。主は `--color-gold`、従は地の色 |
| Primary（塗り） | `bg-accent text-white rounded-lg hover:bg-accent-hover` |
| Secondary（枠線） | `border border-border bg-bg rounded-lg hover:bg-border/50` |
| テキストリンク | `text-accent hover:underline` |
| アイコンボタン | `p-2 rounded-lg border border-border bg-bg hover:bg-border/50` |

トップのヒーローだけ罫線ラベルを使う。面を持たないぶん背景の演出を遮らず、About ページの章立て（字間を開けた見出し＋罫線）と組みが揃う。塗りのボタンは背景演出の上に置くと面が目立つため、ヒーローでは使わない。

## バッジバリエーション

| バリエーション | スタイル |
|--------------|---------|
| ブログタグ | `text-xs px-2 py-0.5 rounded-full bg-border text-text/70` |
| テックバッジ | `text-xs px-2 py-0.5 rounded-full bg-accent/10 text-accent` |
| カテゴリ（Tech） | `text-xs font-semibold px-2 py-0.5 rounded-full bg-category-tech-bg text-category-tech` |
| カテゴリ（Note） | `text-xs font-semibold px-2 py-0.5 rounded-full bg-category-note-bg text-category-note` |

## BlogPostCard

記事一覧で使用するカードコンポーネント。

```
┌──────────────────────┐
│ ┌──────────────────┐ │  画像: aspect-ratio 1200/630
│ │    Hero Image     │ │  hover: scale-105 (0.3s)
│ └──────────────────┘ │
│ 日付 · カテゴリバッジ    │  text-xs text-text/50
│ タイトル              │  text-xl font-semibold font-heading
│ 説明文（2行で切り詰め）  │  text-sm text-text/60 line-clamp-2
│ [tag] [tag]           │  text-xs rounded-full bg-border
└──────────────────────┘
```

| 要素 | スタイル |
|------|---------|
| 外枠 | `rounded-2xl border border-border overflow-hidden` |
| ホバー | `hover:border-accent transition-colors` |
| 画像 | `aspect-[1200/630] object-cover` |
| 画像ホバー | `transition-transform duration-300 group-hover:scale-105` |
| コンテンツ | `p-6` |

## ProjectCard

プロジェクト一覧で使用するマガジン風カード。ブログとは形状・装飾・メタ情報の見せ方が異なる。

```
┌─────────────────────────────────┐
│                                 │
│   ヒーロー画像 / 自動カバー 3:2     │
│                                 │
├─────────────────────────────────┤
│ PRJ-NNN · YYYY · ● status       │  tracking-[0.18em] uppercase
│ プロジェクト名                    │  text-2xl/3xl font-bold font-heading
│ 説明（2行で切り詰め）              │  text-muted line-clamp-2
│ ────                            │  ゴールドルール w-14 h-px bg-gold
│ stack · stack · stack            │  text-xs font-mono text-muted
└─────────────────────────────────┘
```

| 要素 | スタイル |
|------|---------|
| 外枠 | `rounded-2xl border border-border bg-bg overflow-hidden` |
| ホバー | `hover:border-accent` + 下辺に紫アクセント線が左から右へ伸びる演出（`.project-card__rule`） |
| 画像 | `aspect-[3/2] object-cover` |
| フォールバック画像 | `/og/projects/{id}/card.png` — 暗背景 + 回路風グリッド + `PRJ-NNN` + タイトル（1200x800） |
| プロジェクトコード `PRJ-NNN` | `lib/projects.ts#assignProjectCodes` で pubDate 昇順に決定論的算出 |
| status バッジ | `live`=emerald, `wip`=amber, `archived`=zinc, `concept`=sky（任意フィールド） |
| stack 表示 | `stack` 未設定時は `tags` を流用 |
| 装飾線 | ゴールド `bg-gold` w-14 h-px — ブログとの差別化シグナル |

## DraftBadge

下書き記事に表示するバッジ。ライト/ダークで色が切り替わる。

| モード | ボーダー | 背景 | テキスト |
|-------|---------|------|---------|
| ライト | `border-amber-200/80` | `bg-amber-100` | `text-amber-800` |
| ダーク | `border-amber-700/60` | `bg-amber-900/40` | `text-amber-200` |

## ThemeToggle

3状態（light / dark / system）を `data-theme` 属性で切替。

| 要素 | スタイル |
|------|---------|
| ボタン | `p-2 rounded-lg border border-border hover:bg-border/50 transition-colors` |
| アイコン | `w-5 h-5`（Sun / Moon / Monitor を切替表示） |

## TableOfContents

記事詳細の右サイドバーに表示する目次。`xl:` 以上で表示。

| 要素 | スタイル |
|------|---------|
| コンテナ | `sticky top-24 max-w-xs` |
| タイトル | `text-xs font-semibold text-text/40 uppercase tracking-wider mb-3` |
| リスト | `space-y-1.5 text-sm border-l border-border` |
| リンク（通常） | `border-l-2 border-transparent text-text/50 pl-3` |
| リンク（h3） | `pl-6`（インデント深め） |
| リンク（アクティブ） | `border-accent text-accent` |
| トランジション | `transition-colors duration-150` |

## CopyCodeButton

コードブロックの右上に表示するコピーボタン。ホバーで表示される。

| 要素 | スタイル |
|------|---------|
| 位置 | `absolute top-0.5rem right-0.5rem` |
| 通常時 | `opacity: 0`（非表示） |
| `pre:hover` 時 | `opacity: 1` |
| `@media (hover: none)` | 常時 `opacity: 1` |
| ボタン | `padding: 0.375rem; border-radius: 0.375rem; border: 1px solid rgba(255,255,255,0.15); background: rgba(255,255,255,0.08)` |

## MobileMenu

`md:hidden` で表示。React Island（`client:load`）。

| 要素 | スタイル |
|------|---------|
| トリガーボタン | `p-2 rounded-lg border border-border hover:bg-border/50 md:hidden` |
| ドロップダウン | `absolute top-full left-0 right-0 bg-bg border-b border-border px-6 py-4` |
| メニュー項目 | `space-y-3 hover:text-accent transition-colors` |

## MermaidZoom

Mermaid ダイアグラムのズーム・パン操作を提供する。

| 要素 | スタイル |
|------|---------|
| コンテナ | `border border-border rounded-xl p-4 bg-bg overflow-hidden cursor-zoom-in` |
| ツールバー | `absolute top-2 right-2 flex gap-1`（ホバーで表示） |
| ヒント | `absolute bottom-6 left-50% bg-black/60 text-white text-xs rounded`（ホバーで表示） |
| ズーム範囲 | 1x 〜 5x |
| ダブルクリック | 1.8x ズーム |
| ホイール | 1.2x ずつ拡大/縮小 |
| アニメーション | `transform 0.25s ease` |

## ProjectCorridor

ホームの背面に敷く、制作物の画面を奥へ並べた 3D の空間。`index.astro` が 1 つだけ置く。
仕様は [`features/project-corridor.md`](../features/project-corridor.md)。

- 並べる画面はビルド時に制作物の設定から選び、`data-shots` で渡す
- 3D の本体は表示が落ち着いてから読み込む。ホームの背景は回廊が受け持ち、`BackgroundCanvas` は回廊を出せないとき（動きを減らす設定・3D が使えない）だけ描く
- 暗い配色では、`BackgroundCanvas` と同じ星空（同じデータと計算）を回廊の外側の天球に置く。明るい配色では、`BackgroundCanvas` が降らせていた語を回廊の中に浮かべる
- `a[data-corridor-go]` を押すと、回廊の中を進んでからリンク先へ移る
- 状態は canvas の `data-state`（`idle` / `ready` / `flying` / `off` / `unavailable`）で読める

## CorridorArrival

回廊を抜けて着くページ（制作物の一覧・ブログの一覧の 1 ページ目・About）の `<head>` に置く。
回廊から着いたとき（途中で打ち切った・一覧の写しが間に合わなかった）だけ、一覧を奥から近づくように出す。
写しが画面いっぱいになってから着いたとき（印の値が `seamless`）は何も動かさず、背景をゆっくり出す演出も止める。
最初の描画より前に印を付けるため、`<CorridorArrival slot="head" />` として `Layout` の head の slot に入れる。

## BackgroundCanvas

全ページの背面に敷く Canvas 2D の背景演出。`Layout.astro` が `<body>` 直下に 1 つだけ置く。
描画ライブラリの実体は `apps/web/src/scripts/shingolab-bg.js`（外部依存なし、`window.ShingolabBg` を生やす）。
受け取った成果物をそのまま置いているため、差し替えを容易にする目的で biome の整形対象から外している（`biome.json` の `files.ignore`）。型は隣の `shingolab-bg.d.ts` で宣言する。

| 項目 | 値 |
|------|-----|
| 配置 | `position: fixed; inset: 0; z-index: -10`（body の背景はルートに伝播するため、その上・本文の下に来る） |
| 不透明度 | `0.72` |
| ポインタ | `pointer-events: none`（クリックを妨げない） |
| 支援技術 | `aria-hidden="true"` |
| ライト（`paper`） | `day: "letters"` — 文字が降る |
| ダーク（`night`） | その日その時刻に実際に見える星空（下記） |
| 動きの抑制 | `prefers-reduced-motion: reduce` でライブラリ側が静止する |

### 色

ライブラリは `<html>` の CSS 変数 `--color-text` / `--color-accent` / `--color-accent-2` / `--color-bg` を読む。
`--color-accent-2` は背景演出のために追加したトークン（`tokens.md` 参照）。

### view

| 値 | 挙動 | 適用ページ |
|------|------|-----------|
| `home` | 文字が降り続ける | 記事詳細以外の全ページ |
| `article` | 文字の雨が止まり、記事の見出しが余白に静止する | `ogType="article"`（ブログ記事詳細） |

`article` の語は `article h1, article .prose h2` から先頭 8 件を拾う。配置は `slug`（`location.pathname`）で固定されるため、同じ記事では毎回同じ位置に出る。

### 背景演出の上に置く UI

背景を全ページに敷いたので、枠だけで中が透けている要素は星や文字が透けて読みにくくなる。カードと操作部には `bg-bg` を敷く（`ProjectCard` は元から敷いてあった）。

対象: `BlogPostCard` / ブログ一覧の検索結果カード / トップの「最近の記事」カード / `licenses.astro` のカード / `ThemeToggle` / `MobileMenu` / `ShareButtons` / トップの About ボタン。

### ロゴの下地

トップのヒーローロゴは線画なので、背景演出が透けると輪郭が読みにくい。`.hero-logo` の疑似要素に中心から外へ抜ける楕円（`radial-gradient`）を敷く。矩形だと箱に見えるため。`inline-block` にしてロゴの実寸に収め、周囲の星や文字は見えたままにする。

### 記事の紙

ブログ記事詳細では `article` に `.article-sheet` を付け、`--color-bg` で塗りつぶす。本文の裏に星や文字が透けると読みにくいため。`page-shell` の `padding-inline` 分まで負のマージンで広げるので、文字の位置は変わらない。

演出は本文の左右の余白にだけ残る（`view="article"` の静止語もそこに置かれる）。目次は `page-shell` の外側（`-right-64`）に絶対配置なので、紙には隠れない。

### keepOut

`data-bg-keepout` を付けた要素の矩形には文字を落とさない。トップページのヒーロー文言に付与している。

### 夜の星空

観測地と時刻から、**その瞬間に実際に空のどこに星があるか**を計算して描く。

| 項目 | 内容 |
|------|------|
| 星のデータ | 23 星座・全 130 星。座標は J2000 の赤経・赤緯、明るさは実視等級（`CONSTELLATIONS`） |
| 観測地 | 東京（北緯 35.681 / 東経 139.767）。`observer` オプションで変更できる |
| 時刻 | 夜（18〜翌 5 時）は今この瞬間、昼はその日の 21 時。星空は夜のものなので昼は宵の空を見せる |
| 座標変換 | ユリウス日 → グリニッジ平均恒星時 → 地方恒星時 → 時角 → 高度・方位 |
| 投影 | 真南・高度 78 度を画面中心に置いた立体投影（等角写像なので星座の形が保たれる）。1 ピクセルあたりの角度は固定（`k = 520`）で、画面が小さいときは窓が小さくなるように見える範囲が狭まる（画面に合わせて視野を変えると、狭い画面ほど星が詰まって見えるため）。`k` を上げると星座は大きくなるが視界に入る数が減る（580 以上で一日の最少が 8 から 7 に落ちる）。地平線は画面の外 |
| 名前のない星 | 天球上（赤経・赤緯）に 2400 個固定で持ち、そのつど投影する。画面座標で撒き直すと画面の大きさが変わるたびに空が別物になるため。画面の広さに見合う数まで間引くが、星ごとに固定の順位を持たせているので画面を変えても残る星は入れ替わらない |
| 描く条件 | 全星が地平線の上／平均高度 8 度以上（低空は霞む）／視界の中心付近にある。端にかかる星座は見切れて写る |
| 星の並び | 名前のない星は `hash()` から決める。`Math.random()` だとページを移るたびに空が別物になる（このサイトは MPA なので遷移のたびに JS が動き直す） |
| 星の色 | 肉眼で色が分かる明るい星は実際のスペクトル型に沿った色（ベテルギウス・アンタレスは赤、シリウス・スピカは青白、カペラ・プロキオンは黄）|
| 動き | 実際の空は日周運動しかしないので、演出のための横流しはしない。記事ページ（`view="article"`）ではまたたきも点も止め、1 フレーム描いて描画ループごと止める（読む場所で動かさない・CPU も使わない） |

季節ごとに顔ぶれが実際どおりに入れ替わる。

| 時期（21 時） | 視界に入る星座 |
|---|---|
| 冬 | オリオン・ふたご・おおいぬ・こいぬ・おうし・ぎょしゃ・ペルセウス・カシオペヤ・アンドロメダ |
| 春 | しし・おとめ・からす・おおぐま・うしかい・かんむり・ふたご・こいぬ・ぎょしゃ |
| 夏 | さそり・いて・こと・わし・はくちょう・うしかい・おとめ・かんむり・おおぐま・ケフェウス・いるか |
| 秋 | ペガスス・アンドロメダ・カシオペヤ・ケフェウス・ペルセウス・こと・はくちょう・わし・いるか |

`season` に季節名を明示したときだけ、従来の「配置図」（`SEASONS` の座席に並べる版）になる。

### 降らせる語

`apps/web/src/lib/background-words.ts` がブログ記事から語を拾い、ビルド時に `data-topics` へ載せる。ランタイムの計算はない。

拾うのは記事本文だけで、frontmatter のタグやタイトルは見ない。実際に書かれた地の文から採ることで、記事で使っている語がそのまま降る。

辞書は使わず、ラテン語・カタカナ語・漢語を字種のまとまりとして取り出し、出現回数の多い順に 24 語返す。同じ語が大小混在したときは大文字を含む表記を採る（`astro` より `Astro`）。`v4` `h2` のようなバージョン片と、内容を表さない語（`場合` `以下` など）は落とす。

TF-IDF（`tfidf.ts`）は CJK を文字バイグラムに割るため「静的サ」のような断片になり、読ませる語としては使えない。Markdown を落とす前処理だけ `stripMarkdown` として共用している。

### ライブラリへの変更点

受け取った配布物に対して加えた差分。差し替えの際は再適用が必要なので、`[shingolab]` コメントで印を付けている。

| 箇所 | 変更 |
|------|------|
| `ShingolabBg.sky` | 星座のデータ・観測地・時刻・高度と方位の計算・星の色・`hash` と、「その画面の大きさで、どの星をどこに描くか」を返す `snapshot` を外へ出した。見上げる向き（方位・高度と、そこから首を横へ向ける角度）を `skyView` で指定できるようにした（既定は真南・高度 78 度）。横を向いた視界では地平線の下の星も描く。ホームの回廊（`corridor-world`）が同じ星空を 3D の空間に置くのに使う |
| `RAIN_WORDS` | `opts.topics` があれば letters の語彙に使う。`TOPICS` 自体は graph / figures が `CLUSTERS`・`RELATIONS` と対で参照するため残す |
| `tickLetterRain` の湧き間隔 | 固定 90〜250ms では在庫がすぐ上限（`want`）に張り付き、先に落ちた分が下端を抜けるまで上端に何も出ない時間ができていた。落ち切るまでの時間を `want` で割った間隔で湧かせる |
| `resize` の測る対象 | 親要素（`canvas.parentElement` = `<body>`）を測っていた。canvas は fixed で全面に敷くため、親の高さはページ全体の高さ（例: 900px のビューポートに対し 10896px）になる。字が画面外にばら撒かれ、落ちる字も下端に届かないので在庫が抜けず湧きも止まっていた。ビューポート（`innerWidth` / `innerHeight`）を測り、`window.resize` も拾う |
| `resize` の DPR | `devicePixelRatio` をそのまま使うと DPR 3 の端末で描画するピクセルが 9 倍になり、背景の演出には重すぎる（mobile-chrome の e2e が teardown タイムアウトで落ちた）。2 で頭打ちにする |
| `onMove` の基準 | ポインタ座標を `<body>` の矩形基準で出していたためスクロール分ずれる。canvas 自身を基準にする |
| `tickStill` の配置 | 縦位置を乱数だけで決めていて同じ列で字が重なっていた。列ごとに使った区間を覚え、空いているところにだけ置く（どの列にも入らない語は捨てる） |
| `drawPulses` の座標変換 | 星座線の上を走る点が、生成時フレームの座標変換をクロージャで持っていた。夜空は時間とともに流れるため、点が線から少しずつ離れていく。毎フレームその時の変換で引き直す。あわせて、画面端の回り込みで両端が逆側に分かれた辺（線が描かれない）には点を流さず、流している途中でまたいだ点は消す |
| `tickNight` のポインタ演出 | 星からカーソルへ線を伸ばす処理を外した。実際の星空には無い動きなので |
| `resize` の呼び出し条件 | サイズが変わらなくても毎回 `canvas.width` に代入していた。canvas は同じ値の代入でも中身が消えるうえ `ResizeObserver` は監視開始時に必ず一度発火するため、静止画（記事の夜空）が描いた直後に消えていた。実際にサイズが変わったときだけ触る |
| 記事での静止 | `view="article"` かつ夜のときは点を流さず、1 フレーム描いた時点で `requestAnimationFrame` の再登録をやめる。画面幅が変わったときだけ `resize` から描き直す |
| リサイズ時の文字 | 幅が変わると降っている途中の文字が `l.x > W - 10` のクランプで右端に固まっていた。新しい幅の比率へ位置を移して並びを保つ |
| `drawPulses` の消え際 | 着いた瞬間に配列から削除していたため尾が一拍で消えていた。到達後 0.6 拍（約 1 秒）かけて薄れてから消す。尾も一様な濃さから、始点側を透明にして先端へ向かって濃くなるグラデーションに変えた |

### テーマ追従

`ThemeToggle` と OS 設定はどちらも `<html>` の `.dark` を付け外しする。`MutationObserver` で `class` を監視し、ライト↔ダークが実際に切り替わったときだけ `restart()` する。

## フォーム要素

### 検索入力

```
w-full pl-10 pr-4 py-2.5 rounded-xl
border border-border bg-bg text-text
placeholder:text-text/40
focus:outline-none focus:border-accent
transition-colors
```

### カテゴリフィルターボタン

| 状態 | スタイル |
|------|---------|
| アクティブ | `bg-accent text-white` |
| 非アクティブ | `bg-border/50 text-text/70 hover:bg-accent/10 hover:text-accent` |
| 共通 | `text-sm px-3 py-1 rounded-full font-medium transition-colors` |

## Prose（記事本文）スタイル

### リンク

| 状態 | スタイル |
|------|---------|
| 通常 | `color: accent; text-decoration: underline (35% opacity); underline-offset: 3px; thickness: 1px` |
| ホバー | `text-decoration-color: 100% opacity` |
| トランジション | `text-decoration-color 0.2s` |

### 引用

- 左ボーダー: `3px solid accent`
- 背景: `4% accent mixed with bg`
- 角丸: `0 0.5rem 0.5rem 0`
- パディング: `0.75em 1.25em`

### テーブル

- 幅: 100%
- ヘッダー背景: `5% text color mixed with bg`
- 偶数行: `2% text color overlay`（ストライプ）
- ボーダー: `1px solid border`

### 水平線

- `height: 1px; background: border; margin: 3rem 0`

## トランジション一覧

| 要素 | プロパティ | 時間 |
|------|----------|------|
| リンク（prose） | `text-decoration-color` | 0.2s |
| ボタン・トグル | `colors` | Tailwind デフォルト |
| コピーボタン | `opacity` | 0.15s |
| カード画像 | `transform (scale)` | 0.3s |
| 目次リンク | `colors` | 0.15s |
| MermaidZoom | `transform` | 0.25s ease |
| ツールバー表示 | `opacity` | 0.15s |
| スクロールフェードイン | `opacity, transform` | 0.6s ease-out |

## フォーカスリング（共通）

全インタラクティブ要素に統一的なフォーカスリングを適用する。

| 状態 | スタイル |
|------|---------|
| `:focus-visible` | `ring-2 ring-accent/50 ring-offset-2 ring-offset-bg outline-none` |

> `ring-offset-bg` でライト/ダークモードの背景色に追従する。

## スクロール連動フェードイン（構想）

ホーム・About のセクションが viewport に入る際のフェードイン演出。

| 要素 | 初期状態 | 表示時 | 備考 |
|------|---------|--------|------|
| セクション | `opacity: 0; translateY(20px)` | `opacity: 1; translateY(0)` | Intersection Observer で検知 |
| duration | — | 0.6s | `ease-out` |
| threshold | — | 0.1 | 10% 見えたら発火 |

`prefers-reduced-motion: reduce` の場合は即座に表示（アニメーションなし）。

## 参照

- [デザイントークン](tokens.md)
- [レイアウト・レスポンシブ](layout.md)
- [ブランドガイドライン](brand.md)
