import { expect, test } from "@playwright/test";
import { BasePage } from "../pages/BasePage";

test.describe("プライバシーポリシーページ", () => {
  test("ページが表示され、主要セクションが存在する", async ({ page }) => {
    const basePage = new BasePage(page);
    await basePage.navigateTo("/privacy");

    await expect(page).toHaveTitle(/プライバシーポリシー/);
    await expect(page.locator("h1").first()).toHaveText("プライバシーポリシー");

    const headings = page.locator("article h2, main h2, .prose h2");
    const count = await headings.count();
    expect(count).toBeGreaterThan(0);
  });

  test("フッターからプライバシーポリシーに遷移できる", async ({ page }) => {
    const basePage = new BasePage(page);
    await basePage.navigateTo("/");

    await basePage.footer.locator('a[href="/privacy/"]').click();
    await expect(page).toHaveURL("/privacy/");
    await expect(page.locator("h1").first()).toHaveText("プライバシーポリシー");
  });
});
