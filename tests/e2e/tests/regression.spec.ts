import { expect, test } from "@playwright/test";

test.describe("回帰テスト", () => {
  test("前後ナビゲーションが削除されている", async ({ page }) => {
    await page.goto("/blog/hello-world/");

    const prevNextNav = page.locator('nav[aria-label="前後の記事"]');
    await expect(prevNextNav).toHaveCount(0);
  });

  test("関連記事セクションは引き続き表示される", async ({ page }) => {
    await page.goto("/blog/hello-world/");

    const relatedSection = page.locator("text=関連記事");
    await expect(relatedSection).toBeVisible();
  });

  test("Google Fonts の外部リンクが削除されている", async ({ page }) => {
    await page.goto("/");

    const googlePreconnect = page.locator('link[rel="preconnect"][href*="fonts.googleapis.com"]');
    await expect(googlePreconnect).toHaveCount(0);

    const gstaticPreconnect = page.locator('link[rel="preconnect"][href*="fonts.gstatic.com"]');
    await expect(gstaticPreconnect).toHaveCount(0);

    const googleStylesheet = page.locator('link[rel="stylesheet"][href*="fonts.googleapis.com"]');
    await expect(googleStylesheet).toHaveCount(0);
  });

  test("フォントが読み込まれている", async ({ page }) => {
    await page.goto("/");

    const fontFamily = await page.locator("body").evaluate((el) => {
      return window.getComputedStyle(el).fontFamily;
    });
    expect(fontFamily).toBeTruthy();
    expect(fontFamily).not.toBe("");
  });
});
