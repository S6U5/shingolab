import { expect, test } from "@playwright/test";
import { BlogPage } from "../pages/BlogPage";
import { HomePage } from "../pages/HomePage";

test.describe("ナビゲーション", () => {
  // モバイル幅ではヘッダーナビが隠れてハンバーガーメニュー経由になるため
  // この test はデスクトップ系プロジェクト (chromium / webkit) のみで実行する。
  // モバイルのメニュー挙動は layout.spec.ts:29 でカバー済み。
  test("ヘッダーのリンクで各ページに遷移できる", async ({ page, isMobile }, _testInfo) => {
    test.skip(
      isMobile,
      "mobile はヘッダーリンク非表示のためスキップ (layout.spec.ts でモバイルメニューを別途検証)",
    );
    const home = new HomePage(page);
    await home.goto();

    await home.header.locator('a[href="/blog/"]').first().click();
    await expect(page).toHaveURL("/blog/");

    await home.header.locator('a[href="/projects/"]').first().click();
    await expect(page).toHaveURL("/projects/");

    await home.header.locator('a[href="/about/"]').first().click();
    await expect(page).toHaveURL("/about/");

    await home.header.locator('a[href="/"]').first().click();
    await expect(page).toHaveURL("/");
  });

  test("ブログ一覧から記事詳細に遷移できる", async ({ page }) => {
    const blog = new BlogPage(page);
    await blog.goto();

    await blog.postCards.first().click();
    await expect(page).toHaveURL(/\/blog\/.+/);
    await expect(page.locator("article header h1")).toBeVisible();
  });
});
