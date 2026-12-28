import type { SchemaContext } from "astro:content";
import { z } from "astro/zod";
import { CATEGORY_IDS } from "./categories";

export const PROJECT_STATUS_IDS = ["live", "wip", "archived", "concept"] as const;
export type ProjectStatus = (typeof PROJECT_STATUS_IDS)[number];

/** 制作物ページの型。`article` は読み物、`landing` は制作物ごとの LP */
export const PROJECT_LAYOUT_IDS = ["article", "landing"] as const;
export type ProjectLayout = (typeof PROJECT_LAYOUT_IDS)[number];

/** 外部リンクは https だけを受け付ける(http・相対パス・`javascript:` などを通さない) */
const httpsUrl = z.string().refine(
  (value) => {
    try {
      return new URL(value).protocol === "https:";
    } catch {
      return false;
    }
  },
  { message: "https:// で始まる URL を書く" },
);

/** 空欄(`updatedDate:` だけの行)は null になる。そのまま日付にすると 1970 年になるので、未指定として扱う */
const optionalDate = z.preprocess((value) => value ?? undefined, z.coerce.date().optional());

export const projectLinkSchema = z.object({
  label: z.string().min(1),
  url: httpsUrl,
});

export const projectFactSchema = z.object({
  label: z.string().min(1),
  value: z.string().min(1),
});

export const blogBaseSchema = z.object({
  title: z.string(),
  description: z.string(),
  pubDate: z.coerce.date(),
  updatedDate: optionalDate,
  tags: z.array(z.string()),
  category: z.enum(CATEGORY_IDS).default("tech"),
  draft: z.boolean().default(false),
  noindex: z.boolean().default(false),
});

export const projectBaseSchema = z.object({
  title: z.string(),
  description: z.string(),
  pubDate: z.coerce.date(),
  updatedDate: optionalDate,
  tags: z.array(z.string()),
  stack: z.array(z.string()).optional(),
  status: z.enum(PROJECT_STATUS_IDS).optional(),
  featured: z.boolean().default(false),
  draft: z.boolean().default(false),
  noindex: z.boolean().default(false),
  layout: z.enum(PROJECT_LAYOUT_IDS).default("article"),
  tagline: z.string().min(1).optional(),
  links: z.array(projectLinkSchema).default([]),
  install: z.string().min(1).optional(),
  facts: z.array(projectFactSchema).default([]),
  heroAlt: z.string().optional(),
});

export const blogSchemaBuilder = ({ image }: SchemaContext) =>
  blogBaseSchema.extend({ heroImage: image().optional() });

/**
 * 図の並びの形。`stack` はウィンドウにして片側へ重ね、選んだ 1 枚を手前に出す、`tabs` は名前の札で 1 枚ずつ切り替える、
 * `small` は切り抜いた小さな見本の格子、`medium` は画面をそのまま 2 列で
 */
export const PROJECT_GALLERY_KIND_IDS = ["stack", "tabs", "small", "medium"] as const;
export type ProjectGalleryKind = (typeof PROJECT_GALLERY_KIND_IDS)[number];

export const projectSchemaBuilder = ({ image }: SchemaContext) => {
  const figure = z.object({
    image: image(),
    /** 札や色の見本に出す短い名前。無ければ `alt` を使う */
    name: z.string().min(1).optional(),
    alt: z.string().min(1),
    caption: z.string().min(1),
  });
  return projectBaseSchema.extend({
    heroImage: image().optional(),
    galleries: z
      .array(
        z.object({
          label: z.string().min(1),
          title: z.string().min(1),
          lead: z.string().min(1).optional(),
          kind: z.enum(PROJECT_GALLERY_KIND_IDS).default("medium"),
          items: z.array(figure).min(1),
        }),
      )
      .default([]),
    screens: z.array(figure).default([]),
  });
};
