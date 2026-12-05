---
title: "ADR-0003: lint は Biome を主にし、Playwright のテストだけ ESLint で見る"
status: accepted
date: 2026-10-15
---

# ADR-0003: lint は Biome を主にし、Playwright のテストだけ ESLint で見る

## Context

lint と整形は Biome 1.9.4 だけで回していた。依存を少なく保つため（Biome は本体と OS 用のバイナリ1つ）、ESLint は入れていなかった。

Playwright のテストでいちばん困る書き間違いは `await` 忘れで、`expect(locator).toBeVisible()` を await しないとテストは失敗せずに通ってしまう。Biome 1.9.4 は `test.only` の消し忘れ（`noFocusedTests`）は拾うが、`await` 忘れ・`waitForTimeout` の固定待ち・アサーションの無いテストは拾わない。

Biome 2.5.15 の `nursery/noFloatingPromises` も試した。同じファイル内の async 関数の呼び捨ては拾うが、`expect(...).toBeVisible()` や `locator.click()` の呼び捨ては拾わなかった。node_modules の型定義（`@playwright/test`）を追えないため。

## Decision

Biome を 2.5.15 に上げてリポ全体の lint と整形を任せ、`tests/e2e/` にだけ ESLint と `eslint-plugin-playwright` を足す。

- `biome.json`: `biome migrate` で 2 系の形にした。Tailwind の `@custom-variant` などを読めるように `css.parser.tailwindDirectives` を有効にした。2 系では `.astro` のテンプレートで使う import が未使用と誤判定されるため、`**/*.astro` で `noUnusedVariables` と `noUnusedImports` を切った。
- `tests/e2e/eslint.config.mjs`: `eslint-plugin-playwright` の `flat/recommended` だけを使い、TypeScript は `@typescript-eslint/parser` で読む。一般のルールと整形は Biome に任せ、ESLint では足さない。
- ルートの `pnpm lint` は Biome のあとに `@shingolab/e2e` の `eslint .` を回す。CI（`deploy.yml` の quality）と lefthook の pre-commit（`eslint-e2e`）でも回す。
- 版は `@biomejs/biome`・`eslint`・`eslint-plugin-playwright`・`@typescript-eslint/parser`・`typescript`（e2e）を完全指定にした。

## Consequences

- `expect` の await 忘れ（`missing-playwright-await`）、`test.only`、`waitForTimeout`、アサーションの無いテストなどを pre-commit と CI で止められる。
- 依存が増える。ESLint 一式で lockfile に 81 パッケージ足された（`tests/e2e` の devDependencies に閉じている）。
- `locator.click()` などアクションの await 忘れは、ESLint のこのプラグインでも拾えない（型情報が要る）。型付きの `@typescript-eslint/no-floating-promises` まで入れると依存と設定がさらに増えるため、今は入れない。
- lint の道具が2つになる。設定の置き場は `biome.json` と `tests/e2e/eslint.config.mjs`。

## Alternatives Considered

- **Biome だけにする**: 依存は最少だが、上のとおり `await` 忘れを拾えない。Biome が外部の型を追えるようになったら、ESLint を外せるか見直す。
- **ESLint に寄せる**: Astro のプラグインなども使えるが、依存の木が大きくなり、Biome で足りている整形と一般のルールまで置き換えることになる。
- **型付きの typescript-eslint を足す**: アクションの await 忘れも拾えるが、`typescript-eslint` 一式と tsconfig の設定が要る。今回は見送った。

## References

- `biome.json`, `tests/e2e/eslint.config.mjs`, `lefthook.yml`, `.github/workflows/deploy.yml`
