# ShingoLab

portfolio & blog — [shingolab.com](https://shingolab.com/)

[ このサイトが何のための場所か、一文から数文で書く ]

## 技術

| 役割 | 使っているもの |
|---|---|
| サイト | Astro 7（静的書き出し）・Tailwind CSS 4・MDX |
| ホームの回廊 | three.js（押されるまで読み込まない） |
| 検索 | Pagefind（ビルド時に索引を作る） |
| OGP 画像 | satori でビルド時に生成 |
| 検査 | Biome・ESLint（E2E 用）・astro check・Vitest・Playwright |
| 開発環境 | Docker Compose・pnpm（Node.js 26） |
| 配信 | Xserver（rsync）・GitHub Actions |

## リポジトリの分け方

コードはこの公開リポジトリ、記事と下書きは非公開のリポジトリ `shingolab-content`（Obsidian の Vault）に分けている。

```mermaid
flowchart LR
  A[shingolab-content<br/>非公開・記事] -- push / 毎日 / 手動 --> B[site.yml]
  B -- 呼ぶ --> C[shingolab の build-deploy.yml]
  C --> D[コード + 記事でビルド]
  D --> E[Xserver]
  F[shingolab<br/>公開・コード] -- push / PR --> G[ci.yml・e2e.yml<br/>テスト用の記事で検査]
```

- 記事が入るビルドは、非公開の記事リポジトリの中だけで走る。下書きがログやキャッシュから外へ出ない
- このリポジトリの CI は、公開済みの記事の写し（`tests/fixtures/content/`）で検査する。secret は持たない
- 理由と経緯は [ADR-0005](docs/decisions/0005-split-content-repository.md)

## 動かす

```bash
git clone https://github.com/S6U5/shingolab.git
cd shingolab

# 記事を置く（どちらか）
git clone https://github.com/S6U5/shingolab-content.git apps/web/src/content  # 記事リポジトリに入れる人
CI=true scripts/use-fixture-content.sh                                         # それ以外: テスト用の記事を置く

docker compose up                      # 開発サーバー (localhost:4321)。draft の記事も出る
docker compose --profile preview up    # 本番と同じビルドのプレビュー。draft は出ない
```

Docker を使わない場合は `pnpm install` のあと `pnpm dev`・`pnpm build`・`pnpm preview`。

## 検査

```bash
pnpm lint    # Biome と E2E 用の ESLint
pnpm check   # astro check（型）
pnpm test    # Vitest（単体とビルド出力の検査。ビルド出力の検査は dist があるときだけ走る）
pnpm e2e     # Playwright（本番ビルドをプレビューして検査。POM で書いている）
```

## 仕様とドキュメント

仕様駆動で進めている。機能ごとの受け入れ基準（AC）とテスト ID を `docs/features/` で対応させ、テスト名の先頭に ID を付ける。

- ドキュメントの地図: [docs/README.md](docs/README.md)
- 進め方: [CONTRIBUTING.md](CONTRIBUTING.md)（人向け）・[AGENTS.md](AGENTS.md)（AI エージェント向け）
- 設計判断: [docs/decisions/](docs/decisions/)

## ライセンス

[ ライセンスを決めて書く。決めるまでは、コードも文章も無断での再利用は不可 ]
