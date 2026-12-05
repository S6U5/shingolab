import { expect, test } from "@playwright/test";

async function getJsonLdByType(page: import("@playwright/test").Page, type: string) {
  const scripts = await page.locator('script[type="application/ld+json"]').all();
  for (const script of scripts) {
    const text = await script.textContent();
    const data = JSON.parse(text!);
    if (data["@type"] === type) return data;
  }
  return null;
}

test.describe("SEO-AC01 全ページ基本メタタグ", () => {
  test("SEO-E01: トップページに基本的なメタタグがある", async ({ page }) => {
    await page.goto("/");

    await expect(page.locator('meta[name="description"]')).toHaveAttribute("content", /.+/);
    await expect(page.locator('meta[property="og:title"]')).toHaveAttribute("content", "ShingoLab");
    await expect(page.locator('meta[property="og:type"]')).toHaveAttribute("content", "website");
    await expect(page.locator('meta[property="og:url"]')).toHaveAttribute("content", /.+/);
    await expect(page.locator('meta[property="og:image"]')).toHaveAttribute("content", /.+/);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /.+/);
    await expect(page.locator('link[rel="sitemap"]')).toHaveAttribute("href", "/sitemap-index.xml");
    await expect(page.locator('link[rel="alternate"][type="application/rss+xml"]')).toHaveAttribute(
      "href",
      "/rss.xml",
    );
  });
});

test.describe("SEO-AC02 article 用メタタグ", () => {
  test("SEO-E02: ブログ記事に article 用のメタタグがある", async ({ page }) => {
    await page.goto("/blog/hello-world/");

    await expect(page.locator('meta[property="og:type"]')).toHaveAttribute("content", "article");
    await expect(page.locator('meta[property="article:published_time"]')).toHaveAttribute(
      "content",
      /.+/,
    );
  });
});

test.describe("SEO-AC03 トップページ WebSite JSON-LD", () => {
  test("SEO-E03: トップページの JSON-LD が WebSite 型で出力される", async ({ page }) => {
    await page.goto("/");

    const data = await getJsonLdByType(page, "WebSite");
    expect(data).not.toBeNull();
    expect(data.name).toBe("ShingoLab");
  });
});

test.describe("SEO-AC04 ブログ記事 BlogPosting JSON-LD", () => {
  test("SEO-E04: ブログ記事の JSON-LD が BlogPosting 型で出力される", async ({ page }) => {
    await page.goto("/blog/hello-world/");

    const data = await getJsonLdByType(page, "BlogPosting");
    expect(data).not.toBeNull();
  });
});
