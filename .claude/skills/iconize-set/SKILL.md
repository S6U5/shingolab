---
name: iconize-set
description: >
  Obsidian Iconize プラグインの data.json を編集し、フォルダ・ファイルにアイコンを割り当てるスキル。
  「アイコンを設定して」「Iconizeに登録して」「フォルダにアイコンつけて」「アイコンを割り当てて」などの発言でトリガーする。
  新しいディレクトリ追加後の仕上げ作業として使うこと。
---

# iconize-set

Iconize（obsidian-icon-folder）プラグインの設定ファイルを直接編集してアイコンを割り当てる。

## 設定ファイル

```
apps/web/src/content/.obsidian/plugins/obsidian-icon-folder/data.json
```

## アイコンキーの命名規則

### カスタムアイコン（shingo パック）

`Sh` + ファイル名（拡張子なし）の先頭を大文字にしたもの。

| ソースファイル名 | Iconizeキー |
|----------------|------------|
| `blogsh.svg` | `ShBlogsh` |
| `projectssh.svg` | `ShProjectssh` |

変換ルール: ファイル名（拡張子なし）の先頭を大文字 → 先頭に `Sh` を付ける

例: `blogsh` → `Blogsh` → **`ShBlogsh`**

**ファイル名にハイフンを含めてはいけない。** ハイフンがあると Iconize がハイフン区切りのPascalCaseでIDを生成し、表示が不安定になる。

### Lucide 組み込みアイコン

Iconize キーをそのまま使う（`Sh` プレフィックス不要）。

| アイコン | キー |
|---------|------|
| ボット | `lucide-bot` |
| 画像 | `lucide-image` |
| フラスコ | `lucide-flask-conical` |

## data.json の構造

`settings` オブジェクトの**外**に、フォルダパス→アイコンキーのフラットなマッピングを追加する。

```json
{
  "settings": { ... },
  "blog": "ShBlogsh",
  "projects": "ShProjectssh",
  "attachments": "ShAttachmentssh"
}
```

- キー: vault ルートからの相対パス（`/` で始めない、末尾の `/` も不要）
- 値: アイコンキー文字列

## 実行手順

### Step 1: data.json を読み込む

Read ツールで現在の状態を確認する。

### Step 2: 追加・変更するエントリを特定

ユーザーの指示から対象フォルダとアイコンを確認する。
アイコン名が不明な場合は `_icons/shingo/` のファイル一覧から選ぶ。
life Vault（`00_config/myIcons/shingo/`）に既存アイコンがある場合は流用可能。

### Step 3: data.json を編集

Edit ツールで `settings` ブロックの直後（または既存エントリの適切な位置）に追加する。

### Step 4: 検証

編集後の data.json を Read で再確認し、JSON 構造が壊れていないことを確認する。

## 完了後の案内

Iconize の設定変更を反映するには **Obsidian を再起動**（またはプラグインの再読み込み）が必要。

## パス早見表

リポジトリルート: このリポの根(コマンドはリポの根で打つ)
vault ルート: `apps/web/src/content/`

| 用途 | パス |
|------|------|
| アイコンソース | `apps/web/src/content/_icons/shingo/` |
| data.json | `apps/web/src/content/.obsidian/plugins/obsidian-icon-folder/data.json` |
| 展開済みアイコン | `apps/web/src/content/.obsidian/icons/shingo/` |
