// @ts-check
import fs from "node:fs";
import path from "node:path";
import mdx from "@astrojs/mdx";
import sitemap from "@astrojs/sitemap";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig, fontProviders } from "astro/config";

import pagefind from "astro-pagefind";

import rehypeMermaid from "rehype-mermaid";

import { rehypeAutoAlt } from "./src/lib/rehype-auto-alt.ts";
import { remarkCallout } from "./src/lib/remark-callout.ts";
import { transformerTitle } from "./src/lib/shiki-title.ts";

/**
 * frontmatter に `noindex: true` を持つコンテンツの URL パス集合を構築する。
 * astro.config は Content Collections が初期化される前にロードされるため、
 * sitemap.filter で getCollection を呼べない。ここで直接 frontmatter を読む。
 *
 * NOTE: ファイル名のパターンは src/content.config.ts の glob と同期させること。
 */
const CONTENT_FILE_RE = /^[a-zA-Z0-9_-]+\.(md|mdx)$/;
const FRONTMATTER_RE = /^---\r?\n([\s\S]*?)\r?\n---/;
const NOINDEX_RE = /^noindex:\s*true\s*$/m;

/**
 * @param {string} dir
 * @param {string} relPrefix
 * @param {(slug: string) => void} onNoindex
 */
function walkContent(dir, relPrefix, onNoindex) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const abs = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walkContent(abs, `${relPrefix}${entry.name}/`, onNoindex);
      continue;
    }
    if (!entry.isFile() || !CONTENT_FILE_RE.test(entry.name)) continue;
    const text = fs.readFileSync(abs, "utf-8");
    const fm = text.match(FRONTMATTER_RE);
    if (fm?.[1] && NOINDEX_RE.test(fm[1])) {
      const slug = `${relPrefix}${entry.name}`.replace(/\.(md|mdx)$/, "/");
      onNoindex(slug);
    }
  }
}

function collectNoindexPaths() {
  /** @type {Set<string>} */
  const paths = new Set();
  const dirs = [
    { base: "./src/content/blog", prefix: "/blog/" },
    { base: "./src/content/projects", prefix: "/projects/" },
  ];
  for (const { base, prefix } of dirs) {
    if (!fs.existsSync(base)) continue;
    walkContent(base, "", (slug) => paths.add(prefix + slug));
  }
  return paths;
}

const noindexPaths = collectNoindexPaths();

// https://astro.build/config
export default defineConfig({
  output: "static",
  site: "https://shingolab.com",
  // dev では拡張子付き endpoint (`/og/[...slug].png`) が "always" だと 404 になるため
  // dev のみ "ignore" にする。build は HTML ページを `dir/index.html` 形式で出力するため
  // 本番のトレイリングスラッシュ統一は build.format: "directory" と canonical 側で担保される
  trailingSlash: process.env.NODE_ENV === "production" ? "always" : "ignore",
  build: {
    format: "directory",
  },
  fonts: [
    {
      provider: fontProviders.google(),
      name: "Inter",
      cssVariable: "--font-inter",
      weights: [400, 600, 700],
      fallbacks: ["sans-serif"],
    },
    {
      provider: fontProviders.google(),
      name: "Noto Sans JP",
      cssVariable: "--font-noto-sans-jp",
      weights: [400, 700],
      fallbacks: ["sans-serif"],
    },
    {
      provider: fontProviders.google(),
      name: "JetBrains Mono",
      cssVariable: "--font-jetbrains-mono",
      weights: [400],
      fallbacks: ["monospace"],
    },
    {
      provider: fontProviders.google(),
      name: "Fraunces",
      cssVariable: "--font-fraunces",
      weights: [400, 700],
      styles: ["normal", "italic"],
      fallbacks: ["serif"],
    },
  ],
  vite: {
    plugins: [tailwindcss()],
  },
  markdown: {
    syntaxHighlight: {
      type: "shiki",
      excludeLangs: ["mermaid"],
    },
    shikiConfig: {
      transformers: [transformerTitle()],
    },
    remarkPlugins: [remarkCallout],
    rehypePlugins: [
      rehypeAutoAlt,
      [
        rehypeMermaid,
        {
          strategy: "img-svg",
          mermaidConfig: {
            theme: "base",
            themeVariables: {
              background: "#FAFAFA",
              primaryColor: "#E8E0F0",
              primaryTextColor: "#1A1A1A",
              primaryBorderColor: "#6929FF",
              lineColor: "#555555",
              secondaryColor: "#DBEAFE",
              tertiaryColor: "#F0F0F0",
              textColor: "#1A1A1A",
              noteBkgColor: "#FFF8E1",
              noteTextColor: "#333333",
              noteBorderColor: "#E0C060",
            },
          },
          dark: {
            theme: "base",
            themeVariables: {
              darkMode: true,
              background: "#0A0A0A",
              primaryColor: "#2D2040",
              primaryTextColor: "#E5E5E5",
              primaryBorderColor: "#8B5CF6",
              lineColor: "#888888",
              secondaryColor: "#1E3A5F",
              tertiaryColor: "#1A1A2E",
              textColor: "#E5E5E5",
              noteBkgColor: "#3D3520",
              noteTextColor: "#E5E5E5",
              noteBorderColor: "#6B5B30",
            },
          },
        },
      ],
    ],
  },
  integrations: [
    mdx(),
    pagefind(),
    sitemap({
      filter: (page) => {
        if (page.includes("/dev/")) return false;
        const url = new URL(page);
        return !noindexPaths.has(url.pathname);
      },
      serialize: (item) => {
        const pathname = new URL(item.url).pathname;
        if (pathname === "/" || pathname === "/blog/") {
          item.priority = 0.9;
        } else if (pathname.startsWith("/blog/")) {
          item.priority = 0.7;
        } else if (pathname.startsWith("/projects/")) {
          item.priority = 0.6;
        } else {
          item.priority = 0.5;
        }
        return item;
      },
    }),
  ],
});
