import { getCollection } from "astro:content";
import { createHash } from "node:crypto";
import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { basename, dirname, resolve } from "node:path";
import sharp from "sharp";
import { NEAR_SHOTS, pickCorridorPosts, pickCorridorShots } from "./corridor";
import { generateOgImage } from "./og-image";

/**
 * 板に貼る画像の大きさ。手前の 2 列に貼られる画面 (先頭から NEAR_SHOTS 枚) は、2 倍の画面で
 * 幅 860 画素ほどに映るので大きく作る。小さいと引き伸ばされて文字が荒れる。
 * それより後ろの画面は遠くに小さく映るだけなので、半分の大きさで足りる
 */
export const SHOT_SIZE = { near: [840, 560], far: [420, 280] } as const;
/** 記事の画像 (OGP と同じ絵。元は 1200×630) */
export const POST_SHOT_SIZE = { near: [840, 441], far: [480, 252] } as const;
export type ShotTier = keyof typeof SHOT_SIZE;
const tierOf = (index: number): ShotTier => (index < NEAR_SHOTS ? "near" : "far");

/**
 * 板に貼る画像の形式と品質。実際の画像で、元の絵との近さ (SSIM) と大きさを測って決めた。
 *
 * | 形式 (5 枚の合計)          | 大きさ | 輝度の近さ | 色の近さ |
 * |----------------------------|--------|------------|----------|
 * | WebP 品質 58 (以前の設定)  | 61KB   | 0.9865     | 0.945    |
 * | WebP 品質 82               | 85KB   | 0.9952     | 0.955    |
 * | AVIF 品質 64・色を間引かない | 59KB   | 0.9971     | 0.990    |
 *
 * 画面の切り抜きは文字と細い線が多い。WebP は色を必ず半分に間引くので色つきの文字がにじむが、
 * AVIF は間引かずに持てる (4:4:4)。同じ大きさなら AVIF のほうがはっきり元に近い。
 * AVIF を主にし、読めないブラウザには WebP の高い品質のものを出す
 */
export const SHOT_FORMATS = ["avif", "webp"] as const;
export type ShotFormat = (typeof SHOT_FORMATS)[number];

/** 縮めて、指定の形式にする */
export async function encodeShot(
  input: string | Buffer,
  width: number,
  height: number,
  format: ShotFormat,
): Promise<Buffer> {
  const resized = sharp(input).resize(width, height, { fit: "cover", position: "top" });
  return format === "avif"
    ? resized.avif({ quality: 64, effort: 9, chromaSubsampling: "4:4:4" }).toBuffer()
    : resized.webp({ quality: 82, effort: 6 }).toBuffer();
}

/** 板に貼る画像を、形式ごとに作る。制作物は元の画像から、記事は OGP と同じ絵から */
export async function renderShot(
  shot: { file?: string; title?: string; tier?: ShotTier },
  format: ShotFormat,
): Promise<Buffer> {
  const tier = shot.tier ?? "far";
  if (shot.title !== undefined) {
    const [width, height] = POST_SHOT_SIZE[tier];
    return encodeShot(await generateOgImage(shot.title), width, height, format);
  }
  const [width, height] = SHOT_SIZE[tier];
  return encodeShot(shot.file ?? "", width, height, format);
}

/** ブラウザが AVIF を読めるか確かめるための、ごく小さな AVIF (data URL) */
export async function avifProbe(): Promise<string> {
  const tiny = await sharp({
    create: { width: 2, height: 2, channels: 3, background: "#808080" },
  })
    .avif({ quality: 50, effort: 0 })
    .toBuffer();
  return `data:image/avif;base64,${tiny.toString("base64")}`;
}

export interface CorridorPostShot {
  /** 記事の題。画像はここから作る (OGP の画像と同じ作り方) */
  title: string;
  name: string;
  tier: ShotTier;
}

/** ブログの列に並べる記事の画像を選んで返す (ビルド時だけ使う) */
export async function corridorPostShots(): Promise<CorridorPostShot[]> {
  const posts = await getCollection("blog");
  return pickCorridorPosts(
    posts.map((post) => ({
      draft: post.data.draft && !import.meta.env.DEV,
      pubDate: post.data.pubDate,
      title: post.data.title,
    })),
  ).map((post, index) => ({
    title: post.title,
    // 大きさが変われば別の画像なので、名前にも入れる
    name: `p${createHash("sha1").update(post.title).digest("hex").slice(0, 10)}${tierOf(index) === "near" ? "l" : ""}`,
    tier: tierOf(index),
  }));
}

export interface CorridorShot {
  /** 元の画像の場所 */
  file: string;
  /** 中身から作った短い名前。画像が変われば URL も変わるので、長く残るキャッシュと両立する */
  name: string;
  tier: ShotTier;
}

/**
 * 取り込んだ画像の、元のファイルの場所を求める。
 * Astro は写真には場所 (fsPath) を持たせるが、SVG には持たせないので、URL から割り出す
 */
function sourceFile(image: { src: string; fsPath?: string }, dir: string): string | undefined {
  if (image.fsPath) return image.fsPath;
  // dev: /@fs/<絶対パス>?...
  if (image.src.startsWith("/@fs/")) {
    return decodeURIComponent(image.src.slice("/@fs".length).split("?")[0] ?? "");
  }
  // build: /_astro/<名前>.<ハッシュ>.<拡張子> → 制作物のファイルと同じ場所の <名前>.<拡張子>
  const original = basename(image.src).replace(/\.[^.]+(\.[a-z0-9]+)$/i, "$1");
  const file = resolve(dir, original);
  return existsSync(file) ? file : undefined;
}

/**
 * 回廊に並べる画像を、制作物の設定から選んで返す (ビルド時だけ使う)。
 * 選び方は pickCorridorShots。元の画像は大きいので、/corridor/<name>.webp が縮めて配る
 */
export async function corridorShots(): Promise<CorridorShot[]> {
  const projects = await getCollection("projects");
  const picked = pickCorridorShots(
    projects.map((p) => ({
      id: p.id,
      // dev ではホームのほかの一覧と同じく下書きも並べる
      draft: p.data.draft && !import.meta.env.DEV,
      featured: p.data.featured,
      status: p.data.status,
      pubDate: p.data.pubDate,
      images: [
        p.data.heroImage,
        ...p.data.galleries.flatMap((g) => g.items.map((item) => item.image)),
        ...p.data.screens.map((s) => s.image),
      ]
        .filter((image) => image !== undefined)
        .map((image) => ({ image, dir: dirname(resolve(p.filePath ?? "")) })),
    })),
  );

  const shots: CorridorShot[] = [];
  for (const { image, dir } of picked) {
    const file = sourceFile(image, dir);
    if (!file) continue;
    const name = createHash("sha1")
      .update(await readFile(file))
      .digest("hex")
      .slice(0, 10);
    const tier = tierOf(shots.length);
    shots.push({ file, name: tier === "near" ? `${name}l` : name, tier });
  }
  return shots;
}
