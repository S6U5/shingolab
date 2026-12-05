import { expect, test } from "@playwright/test";
import { HomePage } from "../pages/HomePage";

test.describe("テーマ3モード切替", () => {
  test("3モードのサイクル切替（light → dark → system → light）", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "light" });
    const home = new HomePage(page);
    await home.goto();

    // 初期はシステムモード（localStorage未設定）
    expect(await home.getThemeMode()).toBe("system");
    expect(await home.isDarkMode()).toBe(false);

    // system → light
    await home.toggleTheme();
    expect(await home.getThemeMode()).toBe("light");
    expect(await home.isDarkMode()).toBe(false);

    // light → dark
    await home.toggleTheme();
    expect(await home.getThemeMode()).toBe("dark");
    expect(await home.isDarkMode()).toBe(true);

    // dark → system
    await home.toggleTheme();
    expect(await home.getThemeMode()).toBe("system");
    expect(await home.isDarkMode()).toBe(false); // colorScheme: light

    // system → light (cycle complete)
    await home.toggleTheme();
    expect(await home.getThemeMode()).toBe("light");
  });

  test("システムモードでOS設定に追従する", async ({ page }) => {
    const home = new HomePage(page);

    // ダークモードのシステム設定
    await page.emulateMedia({ colorScheme: "dark" });
    await home.goto();

    expect(await home.getThemeMode()).toBe("system");
    expect(await home.isDarkMode()).toBe(true);
  });

  test("リロード後にモードが維持される", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "light" });
    const home = new HomePage(page);
    await home.goto();

    // ダークモードに設定（system → light → dark）
    await home.toggleTheme(); // system → light
    await home.toggleTheme(); // light → dark
    expect(await home.getThemeMode()).toBe("dark");
    expect(await home.isDarkMode()).toBe(true);

    // リロード
    await page.reload();

    expect(await home.getThemeMode()).toBe("dark");
    expect(await home.isDarkMode()).toBe(true);
  });

  test("ページ遷移後もテーマモードが維持される", async ({ page, isMobile }) => {
    test.skip(isMobile, "mobile はヘッダーリンク非表示のためスキップ");
    await page.emulateMedia({ colorScheme: "light" });
    const home = new HomePage(page);
    await home.goto();

    // ダークモードに設定
    await home.toggleTheme(); // system → light
    await home.toggleTheme(); // light → dark
    expect(await home.isDarkMode()).toBe(true);

    // 別ページに遷移
    await page.locator('header a[href="/about/"]').first().click();
    await expect(page).toHaveURL("/about/");

    expect(await home.getThemeMode()).toBe("dark");
    expect(await home.isDarkMode()).toBe(true);
  });

  test("ページ遷移後もトグルボタンが動作する（View Transitions対応）", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "mobile はヘッダーリンク非表示のためスキップ");
    await page.emulateMedia({ colorScheme: "light" });
    const home = new HomePage(page);
    await home.goto();

    // About ページに遷移
    await page.locator('header a[href="/about/"]').first().click();
    await expect(page).toHaveURL("/about/");

    const modeBefore = await home.getThemeMode();

    // トグルボタンをクリックしてモードが変わることを確認
    await home.toggleTheme();
    const modeAfter = await home.getThemeMode();
    expect(modeBefore).not.toBe(modeAfter);
  });

  test("FOUC防止 — リロード直後にダークモードが適用されている", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "light" });
    const home = new HomePage(page);
    await home.goto();

    // ダークモードに設定
    await page.evaluate(() => localStorage.setItem("theme", "dark"));
    await page.reload();

    // リロード直後にダークモードが維持されているか
    const isDark = await home.isDarkMode();
    expect(isDark).toBe(true);
  });
});
