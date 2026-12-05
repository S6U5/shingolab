import { existsSync, readdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const DIST_DIR = resolve(import.meta.dirname, "../../../dist");
const CONTENT_BLOG_DIR = resolve(import.meta.dirname, "../../content/blog");
const SITEMAP_PATH = resolve(DIST_DIR, "sitemap-0.xml");
const RSS_PATH = resolve(DIST_DIR, "rss.xml");

const distExists = existsSync(DIST_DIR);
const sitemapExists = distExists && existsSync(SITEMAP_PATH);
const rssExists = distExists && existsSync(RSS_PATH);

interface PostMeta {
  slug: string;
  draft: boolean;
  noindex: boolean;
}

function readBlogPosts(): PostMeta[] {
  if (!existsSync(CONTENT_BLOG_DIR)) return [];
  return readdirSync(CONTENT_BLOG_DIR)
    .filter((f) => f.endsWith(".md") || f.endsWith(".mdx"))
    .map((f) => {
      const raw = readFileSync(resolve(CONTENT_BLOG_DIR, f), "utf-8");
      const frontmatter = raw.match(/^---\n([\s\S]*?)\n---/)?.[1] ?? "";
      return {
        slug: f.replace(/\.(md|mdx)$/, ""),
        draft: /^draft:\s*true\s*$/m.test(frontmatter),
        noindex: /^noindex:\s*true\s*$/m.test(frontmatter),
      };
    });
}

const posts = readBlogPosts();
const draftPosts = posts.filter((p) => p.draft);
const indexablePosts = posts.filter((p) => !p.draft && !p.noindex);
const noindexPosts = posts.filter((p) => p.noindex && !p.draft);

describe.skipIf(!distExists)("CT-AC04 draft 記事は本番ビルドから除外される", () => {
  it("CT-B01: draft:true の記事は dist/blog/{slug}/ に出力されず、公開記事は出力される", () => {
    expect(posts.length, "blog コンテンツが 1 件以上必要").toBeGreaterThan(0);
    expect(indexablePosts.length, "indexable な記事が 1 件以上必要").toBeGreaterThan(0);

    for (const p of draftPosts) {
      const htmlPath = resolve(DIST_DIR, "blog", p.slug, "index.html");
      expect(existsSync(htmlPath), `${p.slug} は draft なのに dist に出力されている`).toBe(false);
    }
    for (const p of indexablePosts) {
      const htmlPath = resolve(DIST_DIR, "blog", p.slug, "index.html");
      expect(existsSync(htmlPath), `${p.slug} は公開記事なのに dist に存在しない`).toBe(true);
    }
  });
});

describe.skipIf(!sitemapExists)("CT-AC05 sitemap は draft / noindex の記事を除外する", () => {
  const sitemap = sitemapExists ? readFileSync(SITEMAP_PATH, "utf-8") : "";

  it("CT-B02: draft / noindex の URL は sitemap に含まれず、indexable の URL は含まれる", () => {
    expect(indexablePosts.length, "indexable な記事が 1 件以上必要").toBeGreaterThan(0);

    for (const p of [...draftPosts, ...noindexPosts]) {
      expect(sitemap, `${p.slug} (draft/noindex) が sitemap に含まれている`).not.toContain(
        `/blog/${p.slug}/`,
      );
    }
    for (const p of indexablePosts) {
      expect(sitemap, `${p.slug} が sitemap に含まれていない`).toContain(`/blog/${p.slug}/`);
    }
  });
});

describe.skipIf(!rssExists)("CT-AC05 RSS は draft / noindex の記事を除外する", () => {
  const rss = rssExists ? readFileSync(RSS_PATH, "utf-8") : "";

  it("CT-B03: draft / noindex の URL は RSS に含まれず、indexable の URL は含まれる", () => {
    expect(indexablePosts.length, "indexable な記事が 1 件以上必要").toBeGreaterThan(0);

    for (const p of [...draftPosts, ...noindexPosts]) {
      expect(rss, `${p.slug} (draft/noindex) が RSS に含まれている`).not.toContain(
        `/blog/${p.slug}/`,
      );
    }
    for (const p of indexablePosts) {
      expect(rss, `${p.slug} が RSS に含まれていない`).toContain(`/blog/${p.slug}/`);
    }
  });
});
