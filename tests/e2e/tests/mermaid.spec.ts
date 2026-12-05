import { expect, test } from "@playwright/test";
import { BlogPostPage } from "../pages/BlogPostPage";

const EXPECTED_DIAGRAMS = 7;

test.describe("Mermaid 図", () => {
  test("Mermaid を含む記事のコンテンツが正常にレンダリングされている", async ({ page }) => {
    const post = new BlogPostPage(page);
    await post.goto("mermaid-in-astro");

    const textLength = (await post.content.textContent())?.length ?? 0;
    expect(textLength).toBeGreaterThan(100);

    const diagrams = post.content.locator(".mermaid-zoom");
    expect(await diagrams.count()).toBeGreaterThan(0);
  });

  test(`Mermaid 図が ${EXPECTED_DIAGRAMS} 個すべてレンダリングされている`, async ({ page }) => {
    const post = new BlogPostPage(page);
    await post.goto("mermaid-in-astro");

    const diagrams = post.content.locator(".mermaid-zoom");
    await expect(diagrams).toHaveCount(EXPECTED_DIAGRAMS, { timeout: 10000 });
  });

  test("各 Mermaid 図が視覚的なサイズを持つ", async ({ page }) => {
    const post = new BlogPostPage(page);
    await post.goto("mermaid-in-astro");

    const diagrams = post.content.locator(".mermaid-zoom");
    const count = await diagrams.count();

    for (let i = 0; i < count; i++) {
      const diagram = diagrams.nth(i);
      await diagram.scrollIntoViewIfNeeded();
      const box = await diagram.boundingBox();
      expect(box, `diagram ${i} should have a bounding box`).not.toBeNull();
      expect(box?.width, `diagram ${i} width`).toBeGreaterThan(0);
      expect(box?.height, `diagram ${i} height`).toBeGreaterThan(0);
    }
  });

  test("各 Mermaid 図の中に SVG 要素が存在する", async ({ page }) => {
    const post = new BlogPostPage(page);
    await post.goto("mermaid-in-astro");

    const diagrams = post.content.locator(".mermaid-zoom");
    const count = await diagrams.count();

    for (let i = 0; i < count; i++) {
      const svgs = diagrams.nth(i).locator("svg");
      expect(await svgs.count(), `diagram ${i} should contain at least one svg`).toBeGreaterThan(0);
    }
  });

  test("ライトモードとダークモードの SVG が両方存在する", async ({ page }) => {
    const post = new BlogPostPage(page);
    await post.goto("mermaid-in-astro");

    const diagrams = post.content.locator(".mermaid-zoom");
    const count = await diagrams.count();
    expect(count).toBeGreaterThan(0);

    for (let i = 0; i < count; i++) {
      const light = diagrams.nth(i).locator(".mermaid-zoom-svg--light");
      const dark = diagrams.nth(i).locator(".mermaid-zoom-svg--dark");
      expect(await light.count(), `diagram ${i} should have light variant`).toBe(1);
      expect(await dark.count(), `diagram ${i} should have dark variant`).toBe(1);
    }
  });
});
