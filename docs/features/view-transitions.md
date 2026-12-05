---
title: "View Transitions 演出"
status: planned
created: 2026-05-14
updated: 2026-05-17
depends_on: [architecture/overview]
feature_code: VT
---

# View Transitions 演出

## 概要

ページ遷移時に猫がてくてく歩くアニメーションを表示する。
Astro の ClientRouter（導入済み）をベースにカスタム演出を追加。

## 演出イメージ

- ページ遷移時に画面下部を猫が横切るアニメーション
- さりげなく個性を出す演出（過度でなく）

## 技術方式

**Lottie（JSON アニメーション）を採用。**

| 項目 | 内容 |
|------|------|
| 方式 | Lottie（JSON） |
| ライブラリ | `@lottiefiles/dotlottie-web`（~45KB、gzip後~12KB） |
| 素材形式 | `.lottie`（圧縮 JSON。.json より軽量） |
| 素材作成 | デザイン未定。LottieFiles で探す or After Effects/Figma で自作 |
| 配置先 | `apps/web/public/animations/` |

`lottie-web`（~50KB）ではなく `dotlottie-web` を採用。`.lottie` 形式は ZIP 圧縮された JSON で、ファイルサイズが小さい。

## 実装方針

1. Lottie 素材（猫の歩行アニメーション）はデザイン決定後に用意する
2. `dotlottie-web` で再生制御をコーディングエージェントが実装
3. **動的 import** で遅延読み込みし、初回ページ読み込み時のバンドルに含めない
4. `requestIdleCallback` で初期化を遅延し、INP/TBT への影響をゼロにする
5. Astro の `astro:before-preparation` / `astro:after-swap` イベントでトリガー

## パフォーマンス要件

- Lighthouse Performance に影響しないこと（遷移アニメーションはクライアント側のみ）
- `prefers-reduced-motion` メディアクエリでアニメーション無効化に対応

## Acceptance Criteria

> 本機能は `status: planned`。実装着手時に AC を再点検し、対応テスト ID を採番する。
> 現時点では実装目標としての AC のみ記載しており、対応テストは存在しない。

| AC-ID    | 形式            | 受け入れ条件                                                                  | テスト ID            |
|----------|----------------|----------------------------------------------------------------------------|---------------------|
| VT-AC01  | Event-driven    | ページ遷移が発生したとき、画面下部に猫が横切る Lottie アニメーションが再生される                 | VT-E01 (planned)    |
| VT-AC02  | Ubiquitous      | Lottie ランタイムは初回ページロードに同梱されず、動的 import で遅延読み込みされる                | VT-B01 (planned)    |
| VT-AC03  | Unwanted        | `prefers-reduced-motion: reduce` が設定されている場合に、Lottie アニメーションを再生しない          | VT-E02 (planned)    |

## Test Plan

未実装。実装着手 PR で `docs/testing/test-spec.md` に §3.x として VT-E01/B01/E02 を追加する。

## Open Questions

- Lottie 素材（猫の歩行アニメーション）が未確定。デザイン決定が前提
- AC を満たしたうえで Lighthouse Performance を維持できるかの検証手順を別途検討
- 実装着手時に `status: active` に昇格し、対応テスト ID を正式採番する

## 参照

- [アーキテクチャ概要](../architecture/overview.md)
