import { expect, test } from "@playwright/test";
import { BlogPage } from "../pages/BlogPage";
import { BlogPostPage } from "../pages/BlogPostPage";

test.describe("RT-AC06 記事詳細ヘッダーの読了時間表示", () => {
  test("RT-E02: 記事詳細に読了時間が表示される", async ({ page }) => {
    const post = new BlogPostPage(page);
    await post.goto("hello-world");

    await expect(post.readingTime).toBeVisible();
    await expect(post.readingTime).toHaveText(/約\d+分で読めます/);
  });

  test("RT-E06: 読了時間が1分以上の数値である", async ({ page }) => {
    const post = new BlogPostPage(page);
    await post.goto("hello-world");

    const text = await post.readingTime.textContent();
    const match = text?.match(/約(\d+)分で読めます/);
    expect(match).toBeTruthy();
    expect(Number(match?.[1])).toBeGreaterThanOrEqual(1);
  });
});

test.describe("RT-AC07 記事一覧カードの読了時間表示", () => {
  test("RT-E01: 記事一覧カードに読了時間が表示される", async ({ page }) => {
    const blog = new BlogPage(page);
    await blog.goto();

    const count = await blog.postCards.count();
    expect(count).toBeGreaterThan(0);

    for (let i = 0; i < count; i++) {
      const card = blog.postCards.nth(i);
      const readingTime = card.getByText(/約\d+分/);
      await expect(readingTime).toBeVisible();
    }
  });
});

test.describe("RT-AC08 BlogPosting JSON-LD の timeRequired", () => {
  test("RT-E03: JSON-LD に timeRequired が含まれる", async ({ page }) => {
    await page.goto("/blog/hello-world/");

    const scripts = await page.locator('script[type="application/ld+json"]').all();
    let blogPosting = null;
    for (const script of scripts) {
      const text = await script.textContent();
      const data = JSON.parse(text!);
      if (data["@type"] === "BlogPosting") {
        blogPosting = data;
        break;
      }
    }
    expect(blogPosting).not.toBeNull();
    expect(blogPosting.timeRequired).toMatch(/^PT\d+M$/);
  });
});
