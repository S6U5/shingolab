---
title: "ShingoLab 設計書ドキュメントマップ"
updated: 2026-11-13
---

# ShingoLab 設計書

AI エージェントと人間が共同で開発するための仕様ドキュメント群。
関心の分離に基づき、レイヤーごとにディレクトリを分割している。

## ディレクトリ構成

```
docs/
├── product/                # プロダクト層（WHY）
│   ├── requirements.md     #   サイト企画・要件・ロードマップ
│   └── redesign-2026.md    #   改造企画書(2026 秋): 何を・なぜ・どの順で変えるか
├── architecture/           # アーキテクチャ層（HOW - システム設計）
│   └── overview.md         #   技術スタック・全体構成・設計判断
├── design/                 # デザイン層（WHAT - ビジュアル）
│   ├── brand.md            #   ブランド・カラー・タイポグラフィ
│   ├── tokens.md           #   デザイントークン（CSS変数・色・書体）
│   ├── layout.md           #   レイアウト・レスポンシブ設計
│   ├── components.md       #   コンポーネント設計
│   └── pages/              #   ページ別画面設計（1ページ1ファイル）
│       ├── _index.md       #     ルーティング・ナビゲーション・共通コンポーネント
│       ├── home.md         #     メインホーム
│       ├── about.md        #     About
│       ├── projects.md     #     Portfolio（一覧・詳細）
│       ├── project-landing.md #  制作物の LP(layout: landing)
│       ├── blog.md         #     ブログホーム・タグページ
│       ├── blog-post.md    #     記事詳細
│       ├── privacy.md      #     プライバシーポリシー
│       └── 404.md          #     404 エラーページ
├── features/               # 機能仕様層（WHAT - 機能）
│   ├── _template.md        #   新規 feature 用テンプレ（AC 表を含む）
│   ├── content.md          #   コンテンツ管理・スキーマ・Obsidian連携
│   ├── seo.md              #   SEO・OGP・構造化データ・RSS
│   ├── project-landing.md  #   制作物の LP(型の出し分け・空欄の検査)
│   ├── project-corridor.md #   制作物の回廊(ホームの 3D の空間と一覧への動き)
│   ├── related-posts.md    #   関連記事レコメンド（TF-IDF）
│   ├── reading-time.md     #   推定読了時間（planned）
│   ├── share-buttons.md    #   シェアボタン（planned）
│   └── view-transitions.md #   View Transitions 演出（planned）
├── infrastructure/         # インフラ層（HOW - 運用）
│   ├── deployment.md       #   CI/CD・デプロイパイプライン
│   ├── hosting.md          #   Xserver・セキュリティ・キャッシュ
│   └── monitoring.md       #   監視・アクセス解析・保守
├── testing/                # テスト層（HOW - 品質保証）
│   └── test-spec.md        #   e2e/unit テスト方針・POM 設計
├── decisions/              # 決定記録（WHY - 設計判断の根拠）
│   ├── _template.md        #   ADR テンプレート
│   └── NNNN-*.md           #   個別 ADR（番号 + ケバブケース）
├── runbooks/               # 運用記録（HOW - 既知の症状と対処）
│   ├── _template.md        #   ランブックテンプレート
│   └── *.md                #   症状 → 原因 → 対処をまとめた個別ランブック
├── references/             # 参考資料
│   └── LICENSES.md         #   サードパーティライセンス
└── archive/                # 旧ドキュメント（参照用）
```

## レイヤー間の依存関係

```
product/requirements ──→ 全レイヤーの上位要件
       │
       ├──→ architecture/overview ──→ 技術的な意思決定の根拠
       │          │
       │          ├──→ features/*    ──→ 個別機能の詳細仕様
       │          └──→ infrastructure/* ──→ 運用基盤の設計
       │
       └──→ design/*              ──→ ビジュアル・UI の定義
```

## ドキュメント運用ルール

1. **1ファイル = 1関心事** — 複数の関心を混ぜない
2. **現状と目標の区別** — 実装済み（✅）と未実装（⬚）を明記する
3. **コードとの同期** — サイト構成を変える場合は仕様も一緒に編集する
4. **重複の排除** — 他ドキュメントの内容は参照リンクで記載する
5. **仕様駆動** — `features/*.md` は EARS 記法の Acceptance Criteria (AC-ID) を必須とし、対応テスト ID と双方向に紐付ける（詳細は [`../AGENTS.md`](../AGENTS.md)）

## 決定記録（ADR）と運用記録（Runbook）の使い分け

| 種類 | 置き場所 | 書く対象 | 書かない対象 |
| --- | --- | --- | --- |
| ADR | `docs/decisions/NNNN-xxx.md` | 「なぜそうしたか」が逆引きできないと将来困る設計判断・トレードオフ | コードを読めば自明な実装詳細、一過性のメモ |
| Runbook | `docs/runbooks/xxx.md` | 再発しがちな症状の「症状 → 原因 → 対処」 | 一度きりの障害対応、コミットメッセージで足りるもの |

- ADR は採番済み（`0001-`, `0002-`, ...）、status は `proposed` / `accepted` / `superseded`
- Runbook は採番せずケバブケースのファイル名のみで識別する
- 仕様変更 PR で ADR/Runbook を追加・更新したときは、関連する `architecture/` や `features/` から相互リンクする
