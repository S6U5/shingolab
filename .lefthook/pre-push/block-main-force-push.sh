#!/usr/bin/env bash
ZERO="0000000000000000000000000000000000000000"
while read local_ref local_sha remote_ref remote_sha; do
  [ "$remote_ref" = "refs/heads/main" ] || continue
  if [ "$local_sha" = "$ZERO" ]; then
    printf '\n\033[31mERROR\033[0m: main の削除 push をブロックしました\n\n'
    exit 1
  fi
  if [ "$remote_sha" != "$ZERO" ] && ! git merge-base --is-ancestor "$remote_sha" "$local_sha"; then
    printf '\n\033[31mERROR\033[0m: main への non-fast-forward push (force push / history rewrite) をブロックしました\n'
    printf '\n対応:\n  - 履歴を main に合わせ直す:  git pull --rebase origin main\n  - どうしてもバイパス:    git push --no-verify\n\n'
    exit 1
  fi
done
