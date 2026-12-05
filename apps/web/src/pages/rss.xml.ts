import rss from "@astrojs/rss";
import type { APIContext } from "astro";
import MarkdownIt from "markdown-it";
import sanitizeHtml from "sanitize-html";
import { CATEGORIES } from "../lib/categories";
import { listIndexablePosts } from "../lib/posts";

const parser = new MarkdownIt({ html: true, linkify: true });

export async function GET(context: APIContext) {
  const posts = await listIndexablePosts();

  if (!context.site) {
    throw new Error("Astro.site is not configured (required for RSS).");
  }

  return rss({
    title: "ShingoLab",
    description: "shingo のポートフォリオ & ブログ",
    site: context.site,
    xmlns: {
      content: "http://purl.org/rss/1.0/modules/content/",
      atom: "http://www.w3.org/2005/Atom",
    },
    customData: [
      "<language>ja</language>",
      `<atom:link href="${new URL("/rss.xml", context.site).href}" rel="self" type="application/rss+xml" />`,
      `<lastBuildDate>${new Date().toUTCString()}</lastBuildDate>`,
      "<copyright>© ShingoLab</copyright>",
    ].join(""),
    items: posts.map((post) => {
      const body = post.body ?? "";
      const html = sanitizeHtml(parser.render(body), {
        allowedTags: sanitizeHtml.defaults.allowedTags.concat(["img", "picture", "source"]),
        allowedAttributes: {
          ...sanitizeHtml.defaults.allowedAttributes,
          img: ["src", "alt", "width", "height", "loading"],
          source: ["srcset", "media", "type"],
        },
      });
      return {
        title: post.data.title,
        pubDate: post.data.pubDate,
        description: post.data.description,
        link: `/blog/${post.id}/`,
        categories: [CATEGORIES[post.data.category].label, ...post.data.tags],
        content: html,
      };
    }),
  });
}
