# Contributing

shingolab に変更を加えるときの開発フロー。AI エージェント向けの SDD ワークフローは [`AGENTS.md`](./AGENTS.md) を参照。

## 開発サーバー

```bash
docker compose up                        # HMR、draft 表示あり
docker compose --profile preview up      # 本番ビルドのプレビュー（draft 非表示）
docker compose build --no-cache          # 依存変更時のキャッシュなしリビルド
```

ローカル直接実行よりも `docker compose` 経由を選ぶこと。

## テスト

```bash
# ユニットテスト（Docker 経由）
docker compose run --rm web pnpm test

# 特定ファイルのみ
docker compose run --rm web pnpm --filter @shingolab/web exec vitest run src/lib/__tests__/reading-time.test.ts

# e2e（開発サーバを起動済みの状態で、ホスト側から実行）
pnpm e2e
```

詳細は [`docs/testing/test-spec.md`](./docs/testing/test-spec.md) を参照。

## 機能追加・挙動変更時の手順

1. `docs/features/<feature>.md` の Acceptance Criteria（AC 表）を先に編集する
2. AC-ID を採番し、対応するテスト ID を併記する
3. 不足するテストを追加・更新する
4. テストファイル内に対応 spec ID prefix を `describe` / `test` 名に明記する
5. 実装を行い、ローカルでユニット + E2E を確認してから PR

新規 feature を起こす場合は `docs/features/_template.md` から複製する。

## ドキュメント

- 仕様の置き場所は [`docs/README.md`](./docs/README.md) のマップを参照
- ADR / Runbook の使い分けは `docs/README.md` の §決定記録と運用記録
- サイト構成を変える場合は仕様も一緒に編集する

## コミット

作業の区切りごとに細かくコミットする。コミットメッセージの規約（type / scope / 日本語 subject / ファイル拡張子禁止 / 任意の AC-ID footer）は [`AGENTS.md` §Commit Convention](./AGENTS.md#commit-convention) を参照。
