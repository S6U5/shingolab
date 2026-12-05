import { type BrowserContext, expect, test } from "@playwright/test";
import { BlogPostPage } from "../pages/BlogPostPage";
import { HomePage } from "../pages/HomePage";

/**
 * clipboard 系のパーミッションを付与する。
 * WebKit は clipboard-read / clipboard-write を解さず grantPermissions が例外になるため、
 * chromium 系にのみ付与する。WebKit ではクリック由来のユーザージェスチャーで書き込みが通る。
 */
async function grantClipboard(context: BrowserContext, browserName: string) {
  if (browserName !== "chromium") return;
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
}

test.describe("SB-AC01 シェアボタン 3 種の表示", () => {
  test("SB-E12: 記事詳細にシェアボタン 3 種すべてが表示される", async ({ page }) => {
    const post = new BlogPostPage(page);
    await post.goto("hello-world");

    await expect(post.shareX).toBeVisible();
    await expect(post.shareHatena).toBeVisible();
    await expect(post.shareCopy).toBeVisible();
  });
});

test.describe("SB-AC02 X シェアボタン", () => {
  test("SB-E01: X ボタンに正しい href と target=_blank がある", async ({ page }) => {
    const post = new BlogPostPage(page);
    await post.goto("hello-world");

    await expect(post.shareX).toHaveAttribute("href", /https:\/\/x\.com\/intent\/tweet/);
    await expect(post.shareX).toHaveAttribute("target", "_blank");
    await expect(post.shareX).toHaveAttribute("rel", /noopener/);
  });

  test("SB-E02: X ボタンの rel に noopener noreferrer が揃っている", async ({ page }) => {
    const post = new BlogPostPage(page);
    await post.goto("hello-world");

    await expect(post.shareX).toHaveAttribute("target", "_blank");
    await expect(post.shareX).toHaveAttribute("rel", /noopener/);
    await expect(post.shareX).toHaveAttribute("rel", /noreferrer/);
  });
});

test.describe("SB-AC03 はてブシェアボタン", () => {
  test("SB-E03: はてブボタンに正しい href と target=_blank がある", async ({ page }) => {
    const post = new BlogPostPage(page);
    await post.goto("hello-world");

    await expect(post.shareHatena).toHaveAttribute("href", /https:\/\/b\.hatena\.ne\.jp\/entry/);
    await expect(post.shareHatena).toHaveAttribute("target", "_blank");
    await expect(post.shareHatena).toHaveAttribute("rel", /noopener/);
  });

  test("SB-E04: はてブボタンの rel に noopener noreferrer が揃っている", async ({ page }) => {
    const post = new BlogPostPage(page);
    await post.goto("hello-world");

    await expect(post.shareHatena).toHaveAttribute("target", "_blank");
    await expect(post.shareHatena).toHaveAttribute("rel", /noopener/);
    await expect(post.shareHatena).toHaveAttribute("rel", /noreferrer/);
  });
});

test.describe("SB-AC04 URL コピーボタン", () => {
  test("SB-E05: コピーボタンが存在し aria-label が正しい", async ({ page }) => {
    const post = new BlogPostPage(page);
    await post.goto("hello-world");

    await expect(post.shareCopy).toBeVisible();
    await expect(post.shareCopy).toHaveAttribute("aria-label", "URLをコピー");
  });
});

test.describe("SB-AC05 コピーボタンクリック時の表示", () => {
  test("SB-E06: コピーボタンクリック後「コピーしました」が表示される", async ({
    page,
    context,
    browserName,
  }) => {
    await grantClipboard(context, browserName);

    const post = new BlogPostPage(page);
    await post.goto("hello-world");

    await post.shareCopy.click();
    await expect(post.shareCopyLabel).toHaveText("コピーしました");
  });
});

test.describe("SB-AC06 コピー完了表示の自動復帰", () => {
  test("SB-E07: コピー完了テキストが 2 秒後に元に戻る", async ({ page, context, browserName }) => {
    await grantClipboard(context, browserName);

    const post = new BlogPostPage(page);
    await post.goto("hello-world");

    await post.shareCopy.click();
    await expect(post.shareCopyLabel).toHaveText("コピーしました");

    await expect(post.shareCopyLabel).not.toHaveText("コピーしました", { timeout: 5000 });
  });

  test("SB-E11: コピーボタンの aria-label がクリック後に切り替わり、2 秒後に復帰する", async ({
    page,
    context,
    browserName,
  }) => {
    await grantClipboard(context, browserName);

    const post = new BlogPostPage(page);
    await post.goto("hello-world");

    // aria-label でロケータを取ると変化後に外れるため、クラスで固定したロケータを使う
    const copyBtn = page.locator("button.share-copy-btn");
    await expect(copyBtn).toHaveAttribute("aria-label", "URLをコピー");
    await post.shareCopy.click();
    await expect(copyBtn).toHaveAttribute("aria-label", "コピーしました");
    await expect(copyBtn).toHaveAttribute("aria-label", "URLをコピー", { timeout: 5000 });
  });
});

test.describe("SB-AC04 / SB-AC05 アクセシビリティ補強", () => {
  test("SB-E08: コピー操作はグローバル aria-live region (#sr-announce) に通知される", async ({
    page,
    context,
    browserName,
  }) => {
    await grantClipboard(context, browserName);

    const post = new BlogPostPage(page);
    await post.goto("hello-world");

    const liveRegion = page.locator("#sr-announce");
    await expect(liveRegion).toHaveAttribute("aria-live", "polite");

    await post.shareCopy.click();
    await expect(liveRegion).toHaveText(/URLをコピーしました/);
  });

  test("SB-E09: シェアボタン 3 種すべてに正しい aria-label が設定されている", async ({ page }) => {
    const post = new BlogPostPage(page);
    await post.goto("hello-world");

    await expect(post.shareX).toHaveAttribute("aria-label", "Xでシェア");
    await expect(post.shareHatena).toHaveAttribute("aria-label", "はてなブックマークに追加");
    await expect(post.shareCopy).toHaveAttribute("aria-label", "URLをコピー");
  });
});

test.describe("SB-AC01 配置順序", () => {
  test("SB-E10: シェアボタンが .prose の直後、関連記事の前に配置されている", async ({ page }) => {
    const post = new BlogPostPage(page);
    await post.goto("hello-world");

    const order = await page.evaluate(() => {
      const article = document.querySelector("article");
      if (!article) return null;
      const prose = article.querySelector(".prose");
      const share = article.querySelector(".share-copy-btn");
      const related = Array.from(article.querySelectorAll("h2")).find((h) =>
        h.textContent?.includes("関連記事"),
      );
      if (!prose || !share) return null;
      const shareAfterProse =
        (prose.compareDocumentPosition(share) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0;
      const shareBeforeRelated = related
        ? (related.compareDocumentPosition(share) & Node.DOCUMENT_POSITION_PRECEDING) !== 0
        : null;
      return { shareAfterProse, shareBeforeRelated, hasRelated: Boolean(related) };
    });

    expect(order).not.toBeNull();
    expect(order?.shareAfterProse).toBe(true);
    if (order?.hasRelated) {
      expect(order.shareBeforeRelated).toBe(true);
    }
  });
});

test.describe("SB-AC07 トップページに非表示", () => {
  test("SB-E13: シェアボタンはトップページには存在しない", async ({ page }) => {
    const home = new HomePage(page);
    await home.goto();

    await expect(page.locator('a[aria-label="Xでシェア"]')).toHaveCount(0);
    await expect(page.locator('a[aria-label="はてなブックマークに追加"]')).toHaveCount(0);
    await expect(page.locator('button[aria-label="URLをコピー"]')).toHaveCount(0);
  });
});
