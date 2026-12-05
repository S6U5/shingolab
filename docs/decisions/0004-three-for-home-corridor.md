---
title: "ADR-0004: ホームの回廊に three を使い、後から読み込む"
status: accepted
date: 2026-12-01
---

# ADR-0004: ホームの回廊に three を使い、後から読み込む

## Context

ホームの「プロジェクトを見る」を押したとき、制作物の世界へ入っていく感じを出したかった。
試作を 4 通り作って比べた。平らなページを CSS の立体変形で拡大・回転させる案は、どれも前後の距離が感じられなかった。
手前のものは速く、奥のものはゆっくり近づき、奥が霞む、という見え方は、視点と奥行きを持つ本物の 3D でないと出なかった。

一方、サイトは静的で、最初の表示の速さを大事にしている。3D の描画ライブラリは圧縮後で約 120KB あり、そのまま入れると最初の読み込みが重くなる。

## Decision

`three` を依存に足し、ホームでだけ、表示が落ち着いてから動的に読み込む。

- `apps/web/src/scripts/corridor.ts`: 入口。軽く保ち、`load` と `requestIdleCallback` のあとで `import("./corridor-world")` する
- `apps/web/src/scripts/corridor-world.ts`: 3D の本体。`three` は名前つきの import だけにして、使わない部分をビルドで落とす
- `apps/web/src/lib/corridor.ts`: 並べる画面の選び方と、描き直すかどうかの判断。DOM に触らないので単体で試験できる
- 準備ができるまで、動きを減らす設定のとき、3D が使えないときは、リンクは普通のリンクとして働く
- 描き直すのは動きの再生中と、視点・大きさ・配色が変わったときだけ（`shouldRender`）

## Consequences

- 最初の読み込みに入るのは入口の約 2KB だけ。3D の本体と画像は表示のあとで届く
- ホームの背景は回廊が受け持つ。`BackgroundCanvas` は、回廊を出せないときに送られる `shingolab:bg-start` を受けてから描く
- 依存が 1 つ増え、ライセンス表の更新と、`three` の版上げの確認が要る
- ページをまたぐ動きは、動きを再生してから `location.assign` する形で、Astro の ClientRouter は入れていない。ホームへ戻るときの逆向きの動きは無い

## Alternatives Considered

- **CSS の立体変形だけで作る**: 読み込みは増えないが、平らな面の拡大と回転にとどまり、奥行きが出なかった
- **Canvas 2D で遠近を自前で計算する**: 霞・画像の傾き・前後の重なりを書き直すことになり、three の一部を作り直すのと変わらない
- **Astro の ClientRouter と View Transitions**: ページの切り替えはなめらかになるが、全ページの遷移の仕組みが変わる。今回の動きはホームの 1 つのリンクだけなので見送った

## References

- [`docs/features/project-corridor.md`](../features/project-corridor.md)
- 試作: https://claude.ai/artifact/MuYsaXSKwxLP6GPhqdpf7p
