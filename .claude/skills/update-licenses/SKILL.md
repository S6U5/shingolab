---
name: update-licenses
description: ライブラリの追加・更新時にサイトのライセンスページと docs/references/LICENSES.md を同期する
user_invocable: true
---

# ライセンス情報の更新

依存パッケージの変更を検出し、サイトのライセンスページ (`apps/web/src/pages/licenses.astro`) と `docs/references/LICENSES.md` を最新の状態に同期するスキルです。

## 手順

### 1. 現在の依存パッケージを取得

```bash
pnpm licenses list --json 2>/dev/null || pnpm --filter @shingolab/web exec -- npx license-checker --json 2>/dev/null
```

上記が使えない場合は `apps/web/package.json` の `dependencies` / `devDependencies` を読み取り、各パッケージの `node_modules/<pkg>/package.json` から `license` と `author` フィールドを確認する。

### 2. licenses.astro と比較

`apps/web/src/pages/licenses.astro` に記載されている3つの配列を確認:
- `bundledLibraries` — ビルド出力 (dist/) の JS/HTML に含まれるパッケージ (React, Astro 等)
- `buildToolLibraries` — ビルド時に使用されるパッケージ (Tailwind, Shiki, Mermaid 等)
- `fontLicenses` — Google Fonts 経由のフォント

### 3. 分類基準

新しいパッケージが追加された場合、以下の基準で分類する:

| 分類 | 条件 | 例 |
|------|------|-----|
| `bundledLibraries` | `dependencies` で、ビルド後の HTML/JS にコードが含まれるもの | React, Astro, UI ライブラリ |
| `buildToolLibraries` | ビルド時に使用され出力の生成に関与するもの（`devDependencies` でもコード変換に関わるもの） | Tailwind, Shiki, rehype プラグイン |
| `fontLicenses` | フォント | Google Fonts, セルフホスト |
| 記載不要 | 純粋な開発ツール（テストランナー、リンター、型チェッカー等） | ESLint, Vitest, TypeScript |

**例外:** Playwright は rehype-mermaid の SVG レンダリングに使用されるため `buildToolLibraries` に含める。

### 4. 更新内容

各エントリに必要なフィールド:
```typescript
{
  name: string,        // パッケージ表示名
  version: string,     // 現在のバージョン
  license: string,     // SPDX 識別子 (MIT, Apache-2.0, MPL-2.0 等)
  copyright: string,   // 著作権表示
  url: string,         // リポジトリ URL
}
```

- `version` は `node_modules/<pkg>/package.json` の `version` フィールドから取得
- `copyright` は `node_modules/<pkg>/LICENSE` ファイルの Copyright 行から取得
- フォントの場合は `version` フィールド不要

### 5. MIT ライセンス全文セクション

MIT ライセンスの全文は既に記載済み。新しいパッケージが MIT の場合は、全文セクション上部の適用パッケージ一覧テキストに名前を追加する:
```
React, React DOM, Astro, @astrojs/react, Tailwind CSS, Shiki, rehype-mermaid, Mermaid に適用
```

MIT 以外のライセンス（Apache-2.0, MPL-2.0 等）のパッケージが追加された場合、全文の追加は不要（ビルドツールのコードはサイト出力に含まれないため）。ただし `bundledLibraries` に MIT 以外が入る場合は要検討。

### 6. docs/references/LICENSES.md も更新

`docs/references/LICENSES.md` にも該当パッケージを追記する。フォーマット:
```
| パッケージ名 | バージョン | ライセンス |
```

### 7. 最終更新日

`licenses.astro` の末尾にある最終更新日を今日の日付に更新する:
```
最終更新日: YYYY年M月D日
```

### 8. 検証

更新後、以下を確認:
```bash
docker compose build
```
ビルドが成功することを確認する。
