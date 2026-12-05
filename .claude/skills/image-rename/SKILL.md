---
name: image-rename
description: >
  attachments/内の画像ファイル名を意味のあるalt テキストとして機能する名前にリネームし、
  参照元の記事内リンクも同時に更新するスキル。
  rehype-auto-alt プラグインがファイル名をaltに変換するため、ファイル名＝altテキストとなる。
  ペースト直後の連番やスクショのデフォルト名を記事の文脈に沿った名前に変換する。
  以下のいずれかに該当する発言では積極的にトリガーする:
  「画像リネーム」「画像ファイル名直して」「alt整備」「画像名整理」「image-rename」
  「Pasted imageをリネーム」「スクショの名前変えて」「添付ファイル名整理」
  「画像名わかりやすくして」「ファイル名がおかしい」。
  新しい記事を書いた後や画像を貼った後に積極的に提案すること。
---

# image-rename

画像ファイルを記事の文脈に沿った名前にリネームする。

## 仕組み

リネーム時にファイル名から alt テキストを生成し、Markdown ソースに明示的に書き込む:

```
リネーム前: ![[Pasted image 20260325143022.png]]
リネーム後: ![lighthouse score result](attachments/lighthouse-score-result.png)
```

- ファイル名のハイフン・アンダースコアをスペースに変換して alt にする
- alt をソースに書くことで Obsidian 上でも確認でき、ビルドツールに依存しない
- `rehype-auto-alt`（`apps/web/src/lib/rehype-auto-alt.ts`）は alt 未記入時のフォールバックとして機能する

## なぜリネームが必要か

Obsidianでペーストした画像は `Pasted image 20260325143022.png` のような無意味な名前になる。ファイル名がそのまま alt テキストになるため、リネームしないとアクセシビリティと SEO に悪影響がある。

## リネーム対象パターン

| パターン | 例 |
|---|---|
| Obsidianペースト | `Pasted image 20260325143022.png` |
| スクリーンショット | `Screenshot 2026-03-25 at 14.30.png`, `スクリーンショット *.png` |
| カメラデフォルト | `IMG_1234.jpg`, `DSC_0001.jpg`, `DCIM_*.jpg` |
| 連番・ハッシュ | `image.png`, `image-1.png`, `a1b2c3d4.png`, `download.png` |
| UUID | `550e8400-e29b-41d4-a716-446655440000.png` |
| 日本語の一般名 | `画像.png`, `名称未設定.png` |

## 実行手順

### Step 1: 対象ファイルの検出

```bash
ls attachments/ | grep -iE '(pasted image|screenshot|スクリーンショット|^IMG_|^DSC_|^DCIM|^image[-.]|^download\.|^[a-f0-9]{8,}\.)'
```

### Step 2: 参照元の特定

各画像ファイルがどの記事から参照されているか確認:

```bash
grep -rl "ファイル名" blog/ projects/
```

### Step 3: 文脈の把握

参照元の記事を Read で読み、画像が使われている前後の文脈から適切な名前を判断する:

- 画像の直前の見出しやパラグラフの内容
- 画像が示しているもの（UIのスクショ、コードの出力、図表、写真など）
- 記事のテーマ

画像ファイル自体も Read で表示し、内容を目視確認する。

### Step 4: 新しいファイル名の提案

命名ルール:
- **英小文字のケバブケース**（例: `lighthouse-score-result.png`）
- **内容を端的に表す**（3-5語程度）
- **拡張子は元のまま維持**
- スペース・日本語・大文字は使わない
- rehype-auto-alt がハイフンをスペースに変換するため、ケバブケースがそのまま自然な alt になる
  - `lighthouse-score-result.png` → alt: `lighthouse score result`

提案例:
```
Pasted image 20260325143022.png → lighthouse-score-result.png
Screenshot 2026-03-25 at 14.30.png → vscode-terminal-output.png
IMG_1234.jpg → cafe-latte-art.jpg
```

**ユーザーに提案リストを提示し、承認を得てからリネームする。**

### Step 5: リネーム実行

承認後、以下を**1ファイルずつ順番に**実行:

```bash
# 1. ファイルのリネーム
mv "attachments/旧名" "attachments/新名"
```

```
# 2. 参照元の記事内リンクを更新（Edit ツールで）
# ファイル名から alt テキストを生成して ![alt]() に書き込む
#
# 旧: ![[Pasted image 20260325143022.png]]
# 新: ![lighthouse score result](attachments/lighthouse-score-result.png)
#
# 旧: ![](attachments/Pasted%20image%2020260325143022.png)
# 新: ![lighthouse score result](attachments/lighthouse-score-result.png)
#
# alt テキスト = ファイル名（拡張子除去、ハイフン→スペース変換）
```

### Step 6: 検証

リネーム後、参照元の記事で旧ファイル名が残っていないか確認:

```bash
grep -r "旧ファイル名" blog/ projects/
```

## 注意事項

- **heroImage のYAMLフロントマター内のパスも更新する**（忘れやすい）
- 複数記事から参照されている画像は、最も主要な記事の文脈で命名する
- どの記事からも参照されていない画像は、画像内容から命名して報告する（削除候補としてマーク）
- git管理下の場合、`mv` でリネームすればgitが自動でリネーム検出する
