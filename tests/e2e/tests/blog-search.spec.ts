import { expect, test } from "@playwright/test";
import { BlogPage } from "../pages/BlogPage";

test.describe("ブログ検索", () => {
  test("検索バーが表示される", async ({ page }) => {
    const blog = new BlogPage(page);
    await blog.goto();

    await expect(blog.searchInput).toBeVisible();
    await expect(blog.searchInput).toHaveAttribute("placeholder", "記事を検索...");
  });

  test("タイトルで検索すると該当記事のみ表示される", async ({ page }) => {
    const blog = new BlogPage(page);
    await blog.goto();

    const firstCard = blog.postCards.first();
    const title = await firstCard.locator("h2").textContent();

    await blog.search(title!);
    await expect(blog.postCards.filter({ hasText: title! })).toBeVisible();
  });

  test("存在しないキーワードで検索すると結果なし表示", async ({ page }) => {
    const blog = new BlogPage(page);
    await blog.goto();

    // Pagefind は CJK を文字単位でトークナイズするため、漢字を含むキーワードは
    // 部分一致してしまう。完全に出現しないラテン文字列を使う。
    await blog.search("zzzzzzz_no_match_xyz");
    await expect(blog.noResults).toBeVisible();
    await expect(blog.clearSearchButton).toBeVisible();

    await blog.clearSearch();
    await expect(blog.noResults).toBeHidden();
    await expect(blog.searchInput).toHaveValue("");
  });

  test("URLパラメータから検索状態が復元される", async ({ page }) => {
    const blog = new BlogPage(page);
    await blog.goto();

    const firstCard = blog.postCards.first();
    const title = await firstCard.locator("h2").textContent();

    await blog.gotoWithQuery(title!);
    await expect(blog.searchInput).toHaveValue(title!);
    await expect(blog.postCards.filter({ hasText: title! })).toBeVisible();
  });

  test("検索するとURLパラメータが更新される", async ({ page }) => {
    const blog = new BlogPage(page);
    await blog.goto();

    await blog.search("test-query");
    await expect(page).toHaveURL(/[?&]q=test-query/);
  });
});

test.describe("カテゴリフィルター", () => {
  test("カテゴリフィルターボタンが表示される", async ({ page }) => {
    const blog = new BlogPage(page);
    await blog.goto();

    const count = await blog.categoryFilters.count();
    expect(count).toBeGreaterThanOrEqual(2);
    await expect(blog.categoryFilters.first()).toContainText("すべて");
  });

  test("カテゴリバッジが各記事カードに表示される", async ({ page }) => {
    const blog = new BlogPage(page);
    await blog.goto();

    const cards = blog.postCards;
    const count = await cards.count();
    for (let i = 0; i < count; i++) {
      await expect(cards.nth(i).getByTestId("category-badge")).toBeVisible();
    }
  });

  test("カテゴリでフィルタリングできる", async ({ page }) => {
    const blog = new BlogPage(page);
    await blog.goto();

    const allCount = await blog.postCards.count();
    const secondFilter = blog.categoryFilters.nth(1);
    const categoryLabel = await secondFilter.textContent();

    await secondFilter.click();
    const filteredCards = blog.postCards.filter({ has: page.locator(":visible") });
    const filteredCount = await filteredCards.count();
    expect(filteredCount).toBeGreaterThan(0);
    expect(filteredCount).toBeLessThanOrEqual(allCount);

    await blog.clearCategoryFilter();
    const resetCards = blog.postCards.filter({ has: page.locator(":visible") });
    await expect(resetCards).toHaveCount(allCount);
  });

  test("カテゴリフィルターのaria-pressed状態が切り替わる", async ({ page }) => {
    const blog = new BlogPage(page);
    await blog.goto();

    const allBtn = blog.categoryFilters.nth(0);
    const secondBtn = blog.categoryFilters.nth(1);

    await expect(allBtn).toHaveAttribute("aria-pressed", "true");
    await expect(secondBtn).toHaveAttribute("aria-pressed", "false");

    await secondBtn.click();
    await expect(allBtn).toHaveAttribute("aria-pressed", "false");
    await expect(secondBtn).toHaveAttribute("aria-pressed", "true");
  });

  test("カテゴリ選択でURLパラメータが更新される", async ({ page }) => {
    const blog = new BlogPage(page);
    await blog.goto();

    await blog.categoryFilters.nth(1).click();
    await expect(page).toHaveURL(/[?&]category=/);

    await blog.clearCategoryFilter();
    await expect(page).not.toHaveURL(/category=/);
  });
});

test.describe("カテゴリバッジ表示", () => {
  test("記事詳細ページにカテゴリバッジが表示される", async ({ page }) => {
    const blog = new BlogPage(page);
    await blog.goto();

    await blog.postCards.first().click();
    await page.waitForURL(/\/blog\/.+/);
    await expect(page.locator("article > header").getByTestId("category-badge")).toBeVisible();
  });

  test("タグページにカテゴリバッジが表示される", async ({ page }) => {
    const blog = new BlogPage(page);
    await blog.goto();

    const firstTagText = (await blog.tagLinks.first().textContent())?.trim();
    await blog.gotoTag(firstTagText);

    const cards = blog.postCards;
    const count = await cards.count();
    for (let i = 0; i < count; i++) {
      await expect(cards.nth(i).getByTestId("category-badge")).toBeVisible();
    }
  });
});

test.describe("サムネイル画像", () => {
  test("全カードにサムネイル画像が表示される", async ({ page }) => {
    const blog = new BlogPage(page);
    await blog.goto();

    const cards = blog.postCards;
    const count = await cards.count();
    expect(count).toBeGreaterThan(0);

    for (let i = 0; i < count; i++) {
      const img = cards.nth(i).locator("img").first();
      await expect(img).toBeVisible();
      await expect(img).toHaveAttribute("src", /.+/);
      // 先頭カードは LCP 候補として priority 指定で `loading="eager"`、
      // それ以降は lazy。どちらも有効値であることだけ確認する。
      await expect(img).toHaveAttribute("loading", /^(lazy|eager)$/);
    }
  });
});

test.describe("タグページ", () => {
  test("タグクリックでタグページに遷移する", async ({ page }) => {
    const blog = new BlogPage(page);
    await blog.goto();

    const firstTagLink = blog.tagLinks.first();
    const tagText = (await firstTagLink.textContent())?.trim();

    await firstTagLink.click();
    await expect(page).toHaveURL(`/blog/tag/${tagText}/`);
    await expect(blog.heading.first()).toContainText(tagText);
  });

  test("タグページに記事が表示される", async ({ page }) => {
    const blog = new BlogPage(page);
    await blog.goto();

    const tagText = (await blog.tagLinks.first().textContent())?.trim();
    await blog.gotoTag(tagText);
    const count = await blog.postCards.count();
    expect(count).toBeGreaterThan(0);
  });

  test("タグページからブログ一覧に戻れる", async ({ page }) => {
    const blog = new BlogPage(page);
    await blog.goto();

    const tagText = (await blog.tagLinks.first().textContent())?.trim();
    await blog.gotoTag(tagText);
    await page.getByTestId("back-to-blog").click();
    await expect(page).toHaveURL("/blog/");
  });

  test("現在のタグがハイライトされる", async ({ page }) => {
    const blog = new BlogPage(page);
    await blog.goto();

    const tagText = (await blog.tagLinks.first().textContent())?.trim();
    await blog.gotoTag(tagText);
    const currentTag = blog.tagLinks.filter({ hasText: tagText }).first();
    await expect(currentTag).toHaveAttribute("aria-current", "page");
  });
});
