import type { APIRoute, GetStaticPaths } from "astro";
import { corridorPostShots, corridorShots, renderShot } from "../../lib/corridor-shots";

// 回廊の板に貼る画像 (webp)。形式と品質の決め方は lib/corridor-shots の SHOT_FORMATS を参照。
// 仕様: docs/features/project-corridor.md
export const getStaticPaths: GetStaticPaths = async () => [
  ...(await corridorShots()).map((shot) => ({
    params: { shot: shot.name },
    props: { file: shot.file, tier: shot.tier },
  })),
  ...(await corridorPostShots()).map((shot) => ({
    params: { shot: shot.name },
    props: { title: shot.title, tier: shot.tier },
  })),
];

export const GET: APIRoute = async ({ props }) => {
  const image = await renderShot(props as Parameters<typeof renderShot>[0], "webp");
  return new Response(new Uint8Array(image), { headers: { "Content-Type": "image/webp" } });
};
