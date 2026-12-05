---
title: "ランブック: dev サーバで OG 画像 / RSS が 404 になる"
updated: 2026-05-17
---

# ランブック: dev サーバで OG 画像 / RSS が 404 になる

## 症状

- `docker compose up` で起動した dev サーバ上で `http://localhost:4321/og/<...>.png` が 404 を返す
- 結果としてトップやカード一覧で `og:image` や `<img>` のサムネイルが壊れる
- 同様に `/rss.xml` が 500 を返すことがある (`Cannot find module 'markdown-it'` など)

## 影響範囲

- dev 環境のみ。本番ビルド (`pnpm build`) の出力は `dist/og/<...>.png` をファイルとして正しく生成するため影響しない
- e2e (`preview` プロファイル) では production-like なビルドを使うので、こちらも影響なし

## 原因

主に 2 系統ある。

### A. `trailingSlash: "always"` と拡張子付き endpoint の競合

`apps/web/astro.config.mjs` の `trailingSlash: "always"` 設定により、dev サーバはトレイリングスラッシュなしの URL を 404 にする。
`/og/[...slug].png.ts` のような拡張子付き endpoint も例外なく対象になり、HTML から `/og/blog/foo.png` を参照すると 404。

本番ビルドでは `dist/og/blog/foo.png` をファイルとして出力するため、Apache/nginx が直接配信し問題は起きない。

→ 現状は `trailingSlash` を **`process.env.NODE_ENV === "production" ? "always" : "ignore"`** にして dev のみ緩和する形で解決済み。

### B. Docker コンテナの `node_modules` が古い

`apps/web/Dockerfile` の dev ターゲットはビルド時に `pnpm install --frozen-lockfile` を実行する。
`apps/web/package.json` に新しい依存（例: `markdown-it`, `sanitize-html`, `@astrojs/rss`）が追加されてもイメージを再ビルドしていないと、
コンテナ内 `node_modules` に該当パッケージが入っておらず RSS や OG 生成が落ちる。

## 対処

### A 由来の場合

`apps/web/astro.config.mjs` の `trailingSlash` が dev で `"ignore"` になっているか確認する。
無効化されていたら以下に戻す:

```js
trailingSlash: process.env.NODE_ENV === "production" ? "always" : "ignore",
```

### B 由来の場合

```bash
docker compose down
docker compose build web        # 依存変更を取り込む（必要なら --no-cache）
docker compose up -d
```

切り分けに迷ったら `docker compose logs web` で `Cannot find module` 系のエラーが出ていないか先に見る。

## 恒久対応 / 再発防止

- `apps/web/package.json` を変更したら lefthook の pre-commit / pre-push に `docker compose build web` の差分検出を加えるか、CHANGELOG にイメージ再ビルドの注意を残す
- A 系の根本対策（trailingSlash と endpoint の両立）が Astro 側に入ったら、`astro.config.mjs` の分岐を撤去する

## References

- ADR-0001: フォント preload 戦略（同じ調査で発見した別件）
- Astro Fonts/Routing ドキュメント
