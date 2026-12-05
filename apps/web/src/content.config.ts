import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { blogSchemaBuilder, projectSchemaBuilder } from "./lib/content-schemas";

/** ASCII文字のみのファイル名にマッチ（日本語ファイル名を除外） */
const contentPattern = "**/+([a-zA-Z0-9_-]).{md,mdx}";

const blog = defineCollection({
  loader: glob({ pattern: contentPattern, base: "./src/content/blog" }),
  schema: blogSchemaBuilder,
});

const projects = defineCollection({
  loader: glob({ pattern: contentPattern, base: "./src/content/projects" }),
  schema: projectSchemaBuilder,
});

export const collections = { blog, projects };
