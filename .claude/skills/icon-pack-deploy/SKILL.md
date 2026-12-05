---
name: icon-pack-deploy
description: >
  _icons/shingo/ のアイコンをzipにして .obsidian/icons/shingo.zip に配置し、
  必要に応じて .obsidian/icons/shingo/ の展開済み実体も確認・補完するスキル。
  「アイコンを配置して」「アイコンをデプロイして」「zipにして配置して」「アイコンパックを更新して」などの発言でトリガーする。
  新規アイコンを追加・更新した後の仕上げ作業として使うこと。
---

# icon-pack-deploy

`_icons/shingo/` の変更を Obsidian に反映するためのデプロイスキル。

## ファイル構成

| パス | 役割 |
|------|------|
| `_icons/shingo/` | アイコンのソース（SVG + JSON、ハイフンなし + "sh" サフィックス、例: `travelsh.svg`） |
| `.obsidian/icons/shingo.zip` | Obsidian が参照するアイコンパック |
| `.obsidian/icons/shingo/` | Iconize が参照する展開済み実体 |

## 実行手順

以下を**この順序で**実行する。vault ルートは `apps/web/src/content/`。

### Step 1: 差分確認（任意）

新しく追加・変更されたアイコンをユーザーに報告する場合は、既存 zip との差分を確認する:

```bash
unzip -l "apps/web/src/content/.obsidian/icons/shingo.zip" | grep -v __MACOSX | grep "\.svg$" | awk '{print $NF}' | sort
```

### Step 2: zip 作成・配置

**既存のzipを削除してから完全再作成する**（`zip -r` は追記モードのため、削除したアイコンが古いzipに残り続けるのを防ぐ）。

vault ルートの親から実行する:

```bash
cd apps/web/src/content && rm -f ".obsidian/icons/shingo.zip" && cd "_icons" && COPYFILE_DISABLE=1 zip -r "../.obsidian/icons/shingo.zip" shingo/ -x "*.DS_Store" -x "*__MACOSX*"
```

- `rm -f` で既存zip削除（削除済みアイコンが古いzipに残るのを防ぐ）
- `COPYFILE_DISABLE=1`: macOS 拡張属性（`__MACOSX/`）を除外
- `-x "*.DS_Store"`: DS_Store ファイルを除外
- カレントディレクトリを `_icons` にすることで zip 内パスが `shingo/xxx.svg` になる

### Step 3: zip 検証

```bash
unzip -l "apps/web/src/content/.obsidian/icons/shingo.zip" | grep -v __MACOSX | grep "\.svg$"
```

追加したアイコンが zip に含まれていることを確認する。

### Step 4: 展開済みディレクトリのクリーンアップ

**必ずデプロイ時に実行する。** 旧命名規則のファイルやiCloud重複ファイルが混在すると表示が壊れる。

```bash
# PascalCaseの旧ファイルを削除
find "apps/web/src/content/.obsidian/icons/shingo" -maxdepth 1 -name "[A-Z]*.svg" -delete

# iCloud重複ファイルを削除
find "apps/web/src/content/.obsidian/icons/shingo" -maxdepth 1 -name "* 2.*" -delete
```

### Step 5: 展開済みディレクトリをzipと同期

```bash
unzip -o "apps/web/src/content/.obsidian/icons/shingo.zip" -d "apps/web/src/content/.obsidian/icons/"
```

同期後の確認:

```bash
echo "zip: $(unzip -l "apps/web/src/content/.obsidian/icons/shingo.zip" | grep -c '\.svg$') / dir: $(ls "apps/web/src/content/.obsidian/icons/shingo/" | grep -c '\.svg$')"
```

### Step 6: 整合性チェック

```bash
grep -o '"Sh[^"]*"' "apps/web/src/content/.obsidian/plugins/obsidian-icon-folder/data.json" | tr -d '"' | sort -u | while read key; do
  name=$(echo "${key#Sh}" | sed 's/\([A-Z]\)/-\1/g' | sed 's/^-//' | tr '[:upper:]' '[:lower:]')
  [ ! -f "apps/web/src/content/.obsidian/icons/shingo/${name}.svg" ] && echo "MISSING: $key -> ${name}.svg"
done
echo "チェック完了"
```

## 完了後の案内

Obsidian でアイコンを反映するには **Obsidian を再起動**（またはアイコンプラグインの再読み込み）が必要。

## パス早見表

リポジトリルート: このリポの根(コマンドはリポの根で打つ)
vault ルート: `apps/web/src/content/`

| 用途 | パス（リポジトリルートから） |
|------|---------|
| ソースディレクトリ | `apps/web/src/content/_icons/shingo/` |
| zip 出力先 | `apps/web/src/content/.obsidian/icons/shingo.zip` |
| 展開済みディレクトリ | `apps/web/src/content/.obsidian/icons/shingo/` |
