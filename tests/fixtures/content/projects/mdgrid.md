---
title: mdgrid
description: Markdown のノートのフォルダを、ターミナルで表として開いて直す道具です。
tagline: Markdown のノートのフォルダを、コマンド1つで表として開けます。
pubDate: 2026-10-06
tags:
  - Rust
  - TUI
  - CLI
  - Markdown
status: live
layout: landing
heroImage: ./mdgrid-hero.png
heroAlt: フォルダを開いたところ
links:
  - label: GitHub
    url: https://github.com/S6U5/mdgrid
  - label: 製品のサイト
    url: https://s6u5.github.io/mdgrid/
  - label: 説明書
    url: https://s6u5.github.io/mdgrid/manual/ja/
  - label: crates.io
    url: https://crates.io/crates/mdgrid
  - label: Issue を立てる
    url: https://github.com/S6U5/mdgrid/issues
install: cargo install mdgrid --locked
facts:
  - label: つくり
    value: Rust 製の単体の実行ファイル
  - label: 動く場所
    value: Linux・macOS・Windows
  - label: 画面の言葉
    value: 英語・日本語
  - label: キー
    value: Vim のキーも矢印も
  - label: 色のテーマ
    value: "12"
  - label: ライセンス
    value: MIT か Apache-2.0
galleries:
  - label: Looks
    title: 見た目
    lead: "フォントやテーマの設定をしっかり入れれば、ターミナルの画面とは思えないきれいさで描けます。何も設定しなくても、端末の色のまま素直に使えます。色の組み合わせは 12 あり、色は自分でも決められます。"
    kind: stack
    items:
      - image: ./mdgrid-look-saas.svg
        name: saas
        alt: テーマ saas で開いた表
        caption: 明るい灰の地・藍のアクセント
      - image: ./mdgrid-look-pink-monster.svg
        name: pink-monster
        alt: テーマ pink-monster で開いた表
        caption: 濃い赤紫の地に蛍光の桃と黄緑
      - image: ./mdgrid-look-dozy-pink.svg
        name: dozy-pink
        alt: テーマ dozy-pink で開いた表
        caption: 淡い桃とクリーム
      - image: ./mdgrid-look-sumi.svg
        name: sumi
        alt: テーマ sumi で開いた表
        caption: 墨。暗い地・薄い灰・青緑のアクセント
      - image: ./mdgrid-look-gruvbox.svg
        name: gruvbox
        alt: テーマ gruvbox で開いた表
        caption: 暖かい茶と橙
      - image: ./mdgrid-look-nord.svg
        name: nord
        alt: テーマ nord で開いた表
        caption: 落ち着いた青
      - image: ./mdgrid-look-default.svg
        name: default
        alt: テーマ default で開いた表
        caption: 端末の色のまま、選択と帯は反転
      - image: ./mdgrid-look-slate.svg
        name: slate
        alt: テーマ slate で開いた表
        caption: 石板。紫寄りのアクセント
      - image: ./mdgrid-look-dracula.svg
        name: dracula
        alt: テーマ dracula で開いた表
        caption: 紫と桃のアクセント
      - image: ./mdgrid-look-saas-dark.svg
        name: saas-dark
        alt: テーマ saas-dark で開いた表
        caption: saas の暗い地の版
      - image: ./mdgrid-look-solarized-light.svg
        name: solarized-light
        alt: テーマ solarized-light で開いた表
        caption: 明るい地
      - image: ./mdgrid-look-paper.svg
        name: paper
        alt: テーマ paper で開いた表
        caption: 明るい地・青のアクセント
  - label: Views
    title: 見せ方
    lead: "表だけれど、表のほかの見せ方がたくさんあります。カンバンやガント、表どうしの関係の図まで、キー1つで切り替わります。"
    kind: tabs
    items:
      - image: ./mdgrid-view-gantt.svg
        name: ガント
        alt: ガントの画面
        caption: "今のビューの行を時間軸の横棒にします。+ - で日・週・月、t で今日へ。"
      - image: ./mdgrid-view-relmap.svg
        name: 関係マップ
        alt: タスク・案件・顧客・人・会議の関係マップ
        caption: "R で、ワークスペースの表を箱、リンクの列を矢印にした図になります。どの表がどの表を指しているかを確かめ、Enter でその表へ移れます。"
      - image: ./mdgrid-view-chart.svg
        name: グラフ
        alt: グラフの画面
        caption: "今のビューの行を数えてグラフにします。種類は棒・積み上げ棒・折れ線・散布図・ヒートマップの5つです。"
      - image: ./mdgrid-view-kanban.svg
        name: カンバン
        alt: カンバンの画面
        caption: "今のビューの行を状態ごとのレーンに札として並べます。H L で選んでいる札を隣のレーンへ動かすと、その行の状態が書き換わります。"
      - image: ./mdgrid-view-tree.svg
        name: 木
        alt: 木の画面
        caption: "列の階層がフォルダの木になります。左が木と件数、右が選んだフォルダのノートです。"
      - image: ./mdgrid-view-group.svg
        name: まとまり
        alt: status ごとのまとまり
        caption: "列の値でまとめて、見出しの行で区切った形。見出しで Enter を押せば畳めます。"
  - label: Uses
    title: 使い道
    lead: "表でやれることなら、何でもできます。タスクの管理にも、通知の管理にも、定期的にやることの管理にも。AI のエージェントには、同梱のスキルが使い方を教えます。スターター(テンプレート)は自分で作れて、ドットファイルのように配れます。表とビューの設定をリポジトリに入れておけば、みんなが同じ設定で使えます。"
    kind: tabs
    items:
      - image: ./mdgrid-use-edit-list.svg
        name: 値を選ぶ
        alt: 一覧から状態の値を選ぶ
        caption: "ほかのノートが使っている値から選ぶか、新しい値を打ちます。打つと候補が絞られます。"
      - image: ./mdgrid-use-save.svg
        name: 差分を見て保存
        alt: 1行の差分を見せる保存の確認
        caption: "保存するまで何も書かず、何が変わるかをそのまま見せます。"
      - image: ./mdgrid-use-routine.svg
        name: 定期の仕事
        alt: ルーチンの回を作る
        caption: "weekly mon や every 3d の決まりを書いたルーチンから、来ている回のノートを作ります。"
      - image: ./mdgrid-use-notify.svg
        name: 通知
        alt: 新しく当たった行を知らせる
        caption: "条件に当たった行を、OS の通知と端末に知らせます。画面は、遅れたタスクだけにしたところ。"
      - image: ./mdgrid-use-ai-human.svg
        name: 人と AI
        alt: 人と AI のタスク
        caption: "終わっていないタスクを式で分け、人の手が要るものを上、AI に任せられるものを下に並べます。"
      - image: ./mdgrid-use-starter.svg
        name: スターター
        alt: スターターから台帳を作る
        caption: "自分のスターターが先に、組み込み(tasks・tasks-ai・bookmarks・reading・people)が後に並びます。選んで、作る場所を答えると、新しい表が開きます。"
  - label: With AI
    title: AI と使う
    lead: "AI にも、人と同じ表を触らせられます。ノートはただの Markdown なので、AI がファイルを直に書き換えても、開いている表はそのまま追いかけます。端末で動く AI には、同梱のスキルが mdgrid の使い方を教えます。\n\n次の版では、AI に任せる列を台帳ごとに決められるようにする予定です。任せた列だけがすぐ書かれ、ほかの直しは案として届き、画面で差分を見てから受けます。手元だけで動き、ノートをネットに出しません。"
    kind: medium
    items:
      - image: ./mdgrid-ai-connect.svg
        name: つなぎ方は3つ
        alt: 端末で動く AI・チャットの AI・mdgrid の画面の3つの道が、同じ mdgrid につながる図
        caption: "次の版で対応予定。端末で動く AI(スキル)に加えて、チャットの AI は MCP でつなぎ、mdgrid の画面からは行を選んで頼めるようになります。どの道でも、検査と書き戻しは同じ1本です。"
      - image: ./mdgrid-ai-propose.svg
        name: 任せた列だけ書く
        alt: AI の直しのうち、任せた列はそのまま書かれ、ほかの列は案になって人が画面で見る流れの図
        caption: "次の版で対応予定。任せていない列の直しは、書かれずに案のファイルになります。案は1つずつ別のファイルなので、何人かで同じ台帳を使ってもぶつかりません。"
featured: true
draft: false
---

## 背景

Obsidian を愛用していて、なかでも Bases の表のビューをよく使います。ただ、このビューをもっと自分の形に変えたい、とずっと思っていました。表しか使わない時にも、アプリを丸ごと立ち上げることになります。

私はふだんコマンドラインで書いています。書いている最中にウィンドウを切り替えたくありません。切り替えるなら、ターミナルの中で済ませたい。

もう1つは重さです。2021年から使っているパソコンはメモリに余裕がなく、AI のエージェントを複数と開発用のコンテナを動かすと、それだけで一杯になります。そこへ Electron のアプリを1つ開くたびに、思ったよりメモリを取られます。

土台にあるのは、データは自分で持つ、という考えです。ノートのサービスをいくつも乗り換えてきましたが、移すのは毎回大変で、急な値上げや、求めていない機能にも振り回されました。

## 狙い

ターミナルの中で、Bases のような表を、自分の好きな形で使えること。メモリの限られた環境に入れても軽く動くこと。慣れたキー(Vim のキーも矢印も)のまま使えること。索引を作らず、開くたびにノートを読みます。巨大な索引を作り直す待ち時間がありません。よく使う表は登録しておけば、どの表からでも飛べます。

ノートは手元の Markdown のまま。mdgrid をやめても、ファイルは残ります。データを自分の手に置いたまま、AI と一緒に働くための道具です。

## 結果

表なのに、表のほかの使い方がたくさんできる道具になりました。カンバン・ガント・関係の図で眺める、定期の仕事を回として作る、条件に当たった行を通知する。スターターと設定をリポジトリに置けば、みんなが同じ形で使えます。これだけで、仕事のかなりの部分が進みます。

## これから

作って終わりにせず、手入れを続けます。使いながら直して、より使いやすく、より直感的な画面を追い求めていきます。

最近の AI エージェントはクラウドで開発することが増えて、コマンドラインやターミナルの画面の出番は、前より減っているのかもしれません。それでも、ちょっと開いてちょっと直す、という場面は残ります。コマンドラインにはまだたくさんの魅力があると思っています。その良さを探しながら、この OSS をもっと良くしていきます。

手入れを続けられるのは、私自身が毎日使っているからです。もっと便利にしたい。だから、あなたの声が必要です。

次のアイデアも、こうなってほしいという思いも、バグの報告も、GitHub の Issue に立ててもらえれば、この OSS に取り込めます。ぜひください。
