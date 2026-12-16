---
title: "About ページ"
path: /about/
source: apps/web/src/pages/about.astro
status: active
created: 2026-05-18
updated: 2026-12-11
related: [docs/product/redesign-2026.md]
---

# About (`/about/`)

## 役割

「どういう経歴の人か」が 30 秒で掴める 1 枚。採用担当・同業者・初見の人が、名前・自己紹介・経歴・資格・試験・取り組み・作ったものを上から順に読める。雑誌の体裁(マストヘッド・ティッカー・章番号・読み込み時の演出)は持たない。経緯は [redesign-2026.md](../../product/redesign-2026.md) §3.3。

## セクション構成(上から)

1. **自己紹介の帯** — 大きな名前(shingo)、「s6u5 · System Engineer · 神奈川」、金の短い罫、自己紹介 3〜4 文(ブログの主の声で)。右に小さな枠: Links(GitHub・X・LinkedIn・Wantedly をアイコン + 名前で。メールアドレスは載せない)、Now(更新日つき)、Off-duty(チップ。リンクなし)
2. **Career(経歴)** — 新しい順。左に軸線とドット(現在だけアクセント色)。各行は `details` / `summary` で開き、閉じた状態で期間・役職・所属・1 行の説明が読める。開くと規模・役割・判断・成果。「現在」の行だけ最初から開く。印刷時は全部開く
3. **Credentials(資格・試験)** — 取得済み(日付つき)と挑戦中の 2 列。資格と試験は別のものなので見出しは「資格・試験」
4. **Pursuits(取り組み)** — 3 つを番号つきの 3 列。「できること」ではなく、力を入れていることを自分の言葉で。道具や製品の名前は書かない
5. **Works(作ったもの)** — `featured: true` の制作物をサムネイル + 名前 + 1 行で。Works 一覧への導線

英語の要約は置かない(i18n は requirements のとおり見送り)。

Colophon(このサイトについて)は持たない。`/projects/shingolab/` に任せる。

## データ

| 内容 | 置き場 |
|------|--------|
| 経歴 | `src/data/career.ts`(`CareerEntry`。`title` は英語表記。`detail` に規模・役割・判断・成果) |
| Now | `src/data/now.ts`(`items` は 1 行の文で 3 つまで。`updatedAt` を同時に更新する) |
| Off-duty | `apps/web/src/data/profile.ts` の `offDuty`(リンクなし) |
| 取り組み・自己紹介 | `apps/web/src/data/profile.ts` の `pursuits`・`intro`。ホームの回廊が About へ進むあいだに浮かべる語も、ここと経歴から拾う |
| 資格 | `about.astro` 内の定数 |
| 作ったもの | `content/projects` の `featured: true` |

## 書き方の決まり

- 公開範囲: 本名・大学名・会社名は書かない(LinkedIn と Wantedly はリンク先の URL とプロフィールに本名が出る。本人が載せると決めたので、リンクだけ例外とする)。メールアドレスも載せない(フィッシングや収集の的になる。連絡は GitHub の Issue か X)(shingo・SIer・Engineering まで。学部名は書かない)。履歴書と職務経歴書に正式に書く
- 道具や製品の名前(Docker・CI/CD など)は書かない。何を決めて何が出たかを書く
- 経歴の `detail` は本人が埋める。空欄は `[ ]` のまま公開しない
- 動きはホバーと「現在」のドット、`details` の開閉だけ。背景の Canvas(文字の雨)は出さない(`Layout` の `background={false}`)

## デザイン方針

- 地はクリーム(ロゴの `#FEFAF3`)に寄せ、文字はネイビー寄り。アクセントの紫は節のラベルと「現在」のドット、リンクだけ。ゴールドは自己紹介の下の短い罫と取り組みの番号(1 ページに 2 か所まで)
- 各節は左に小さなラベル(英語、字間広め)、右に中身。読む順は上から一本
- 表の罫線は細く、閉じた行でも情報量を落とさない
- スマホでは自己紹介の右の枠が下に積まれ、取り組みの 3 列は 1 列に

## 検証

- タイトル `About - ShingoLab`、パンくず「ホーム > About」(既存の E2E: `layout.spec.ts`、`breadcrumb.spec.ts`)
- 経歴の `details` がキーボードで開閉でき、`summary` にフォーカスが見える
- 印刷プレビューで経歴が全部開く
