#!/usr/bin/env bash
# CI で、記事の置き場 (apps/web/src/content/) の記事をテスト用の記事 (tests/fixtures/content/) に差し替える。
# 記事を非公開のリポジトリに分けたあと、公開のコードのリポジトリはテスト用の記事だけでテストする (ADR-0005)。
# 手元で走らせると Obsidian の Vault の記事を消すので、CI でしか動かない。
set -euo pipefail

if [ "${CI:-}" != "true" ]; then
  echo "CI=true のときだけ動く (手元の記事を消さないため)" >&2
  exit 1
fi

root="$(cd "$(dirname "$0")/.." && pwd)"
src="$root/tests/fixtures/content"
dest="$root/apps/web/src/content"

for dir in blog projects attachments; do
  rm -rf "${dest:?}/$dir"
  mkdir -p "$dest"
  cp -R "$src/$dir" "$dest/$dir"
done
echo "テスト用の記事に差し替えた: $(find "$dest/blog" "$dest/projects" -name '*.md' | wc -l) 本"
