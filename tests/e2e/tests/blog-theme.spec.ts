import { expect, test } from "@playwright/test";
import { BlogPage } from "../pages/BlogPage";

test.describe("ブログページのテーマ統一", () => {
  test("ブログページにテーマスコープ属性がない", async ({ page }) => {
    const blog = new BlogPage(page);
    await blog.goto();

    const scope = await page.locator("html").getAttribute("data-theme-scope");
    expect(scope).toBeNull();

    const defaultTheme = await page.locator("html").getAttribute("data-default-theme");
    expect(defaultTheme).toBeNull();
  });

  test("ブログ↔トップで同じテーマが維持される", async ({ page, isMobile }) => {
    test.skip(isMobile, "mobile はヘッダーリンク非表示のためスキップ");
    await page.emulateMedia({ colorScheme: "light" });

    // トップページでダークモードに設定（system → light → dark）
    await page.goto("/");
    await page.locator("#theme-toggle").click(); // system → light
    await page.locator("#theme-toggle").click(); // light → dark
    expect(await page.locator("html").evaluate((el) => el.classList.contains("dark"))).toBe(true);

    // ブログページに遷移 → ダークモードが維持される
    await page.locator('header a[href="/blog/"]').first().click();
    await expect(page).toHaveURL("/blog/");
    expect(await page.locator("html").evaluate((el) => el.classList.contains("dark"))).toBe(true);

    // トップページに戻る → ダークモードが維持される
    await page.locator('header a[href="/"]').first().click();
    await expect(page).toHaveURL("/");
    expect(await page.locator("html").evaluate((el) => el.classList.contains("dark"))).toBe(true);
  });

  test("システムがダークの場合、ブログもダークモードで表示される", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "dark" });
    const blog = new BlogPage(page);
    await blog.goto();

    expect(await blog.isDarkMode()).toBe(true);
    expect(await blog.getThemeMode()).toBe("system");
  });
});
