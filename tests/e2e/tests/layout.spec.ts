import { expect, test } from "@playwright/test";
import { HomePage } from "../pages/HomePage";

test.describe("レイアウト", () => {
  test("ヘッダーとフッターが表示される", async ({ page }) => {
    const home = new HomePage(page);
    await home.goto();

    await expect(home.header).toBeVisible();
    await expect(home.logo).toHaveText("ShingoLab");
    await expect(home.footer).toBeVisible();
    await expect(home.footer).toContainText("ShingoLab");
  });

  test("各ページにタイトルが設定されている", async ({ page }) => {
    await page.goto("/");
    await expect(page).toHaveTitle("ShingoLab");

    await page.goto("/blog/");
    await expect(page).toHaveTitle("Blog - ShingoLab");

    await page.goto("/projects/");
    await expect(page).toHaveTitle("Projects - ShingoLab");

    await page.goto("/about/");
    await expect(page).toHaveTitle("About - ShingoLab");
  });

  test("モバイル幅でハンバーガーメニューが表示される", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });
    const home = new HomePage(page);
    await home.goto();

    await expect(home.mobileMenuButton).toBeVisible();

    // デスクトップナビは非表示（hidden md:flex）— aria-label でモバイルナビと区別
    const desktopNav = home.header.locator('nav[aria-label="メインナビゲーション"]');
    await expect(desktopNav).toHaveCSS("display", "none");

    // React Island のハイドレーション完了を待つ
    // aria-expanded 属性が存在すればハイドレーション済み
    await expect(home.mobileMenuButton).toHaveAttribute("aria-expanded", /.*/);

    // メニューを開く — ハイドレーション前のクリックは無視されるのでリトライ
    await home.mobileMenuButton.click();
    await expect(home.mobileMenuButton)
      .toHaveAttribute("aria-expanded", "true", { timeout: 3000 })
      .catch(async () => {
        // ハイドレーション前にクリックされた場合のリトライ
        await home.mobileMenuButton.click();
        await expect(home.mobileMenuButton).toHaveAttribute("aria-expanded", "true");
      });

    const mobileLink = page.locator('nav.md\\:hidden a[href="/blog/"]');
    await expect(mobileLink).toBeVisible();
  });

  // ヘッダーとフッターは Layout と Footer の部品を全ページで共有している。
  // ページごとに書き分けて見た目がずれていないことを、主要なページを並べて確かめる
  test("RG-E07: ヘッダーとフッターは各ページで同じ見た目", async ({ page }) => {
    const look = () =>
      page.evaluate(() =>
        ["body > header", "body > footer"].map((selector) => {
          const el = document.querySelector(selector);
          if (!el) return `${selector}: なし`;
          const style = getComputedStyle(el);
          const box = el.getBoundingClientRect();
          // 中の要素の並び (何が・どこに・どの大きさで)。縦位置はページの長さで変わるので、部品の上端からの差で見る
          const parts = [...el.querySelectorAll("a, button, img, svg, p, span")].map((part) => {
            const b = part.getBoundingClientRect();
            const text = (part.textContent ?? "").trim().slice(0, 16);
            return [
              part.tagName,
              text,
              Math.round(b.x),
              Math.round(b.y - box.y),
              Math.round(b.width),
              Math.round(b.height),
            ].join(",");
          });
          return [
            selector,
            Math.round(box.width),
            Math.round(box.height),
            style.backgroundColor,
            style.color,
            style.borderTopColor,
            style.borderBottomColor,
            style.fontFamily,
            ...parts,
          ].join(" | ");
        }),
      );

    await page.goto("/");
    const home = await look();
    for (const path of ["/blog/", "/projects/", "/about/", "/blog/hello-world/", "/licenses/"]) {
      await page.goto(path);
      expect(await look(), `${path} のヘッダー・フッター`).toEqual(home);
    }
  });
});
