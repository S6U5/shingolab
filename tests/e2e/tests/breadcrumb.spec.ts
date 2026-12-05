import { expect, test } from "@playwright/test";

async function getBreadcrumbData(page: import("@playwright/test").Page) {
  const scripts = await page.locator('script[type="application/ld+json"]').all();
  for (const script of scripts) {
    const text = await script.textContent();
    const data = JSON.parse(text!);
    if (data["@type"] === "BreadcrumbList") {
      return data;
    }
  }
  return null;
}

test.describe("BC-AC01 ブログ記事の 3 階層 BreadcrumbList", () => {
  test("BC-E01: ブログ記事ページに BreadcrumbList JSON-LD がある（ホーム > Blog > 記事タイトル）", async ({
    page,
  }) => {
    await page.goto("/blog/hello-world/");

    const data = await getBreadcrumbData(page);
    expect(data).not.toBeNull();
    expect(data.itemListElement).toHaveLength(3);
    expect(data.itemListElement[0].name).toBe("ホーム");
    expect(data.itemListElement[1].name).toBe("Blog");
    expect(data.itemListElement[2].name).toBe("Hello World");
  });
});

test.describe("BC-AC02 一覧・About・Projects・タグページの BreadcrumbList", () => {
  test("BC-E02: ブログ一覧ページに BreadcrumbList JSON-LD がある（ホーム > Blog）", async ({
    page,
  }) => {
    await page.goto("/blog/");

    const data = await getBreadcrumbData(page);
    expect(data).not.toBeNull();
    expect(data["@context"]).toBe("https://schema.org");
    expect(data.itemListElement).toHaveLength(2);
    expect(data.itemListElement[0].name).toBe("ホーム");
    expect(data.itemListElement[1].name).toBe("Blog");
  });

  test("BC-E03: About ページに BreadcrumbList JSON-LD がある（ホーム > About）", async ({
    page,
  }) => {
    await page.goto("/about/");

    const data = await getBreadcrumbData(page);
    expect(data).not.toBeNull();
    expect(data.itemListElement).toHaveLength(2);
    expect(data.itemListElement[0].name).toBe("ホーム");
    expect(data.itemListElement[1].name).toBe("About");
  });

  test("BC-E04: Projects ページに BreadcrumbList JSON-LD がある（ホーム > Projects）", async ({
    page,
  }) => {
    await page.goto("/projects/");

    const data = await getBreadcrumbData(page);
    expect(data).not.toBeNull();
    expect(data.itemListElement).toHaveLength(2);
    expect(data.itemListElement[0].name).toBe("ホーム");
    expect(data.itemListElement[1].name).toBe("Projects");
  });

  test("BC-E06: タグページに BreadcrumbList JSON-LD がある（ホーム > Blog > #タグ名）", async ({
    page,
  }) => {
    await page.goto("/blog/tag/astro/");

    const data = await getBreadcrumbData(page);
    expect(data).not.toBeNull();
    expect(data.itemListElement).toHaveLength(3);
    expect(data.itemListElement[0].name).toBe("ホーム");
    expect(data.itemListElement[1].name).toBe("Blog");
    expect(data.itemListElement[2].name).toBe("#astro");
  });
});

test.describe("BC-AC03 全アイテムに item URL", () => {
  test("BC-E08: 各アイテムに item URL が設定されている（schema.org 推奨）", async ({ page }) => {
    await page.goto("/blog/hello-world/");

    const data = await getBreadcrumbData(page);
    expect(data).not.toBeNull();

    // 末尾を含む全アイテムに item URL を埋めるのが schema.org 推奨。
    // ab07d03 以降、現在のページも canonical URL を item として持つようにした。
    for (const item of data.itemListElement) {
      expect(item.item).toBeDefined();
      expect(typeof item.item).toBe("string");
    }
  });
});

test.describe("BC-AC04 position 連番", () => {
  test("BC-E09: BreadcrumbList の各アイテムに position が正しく設定されている", async ({
    page,
  }) => {
    await page.goto("/blog/hello-world/");

    const data = await getBreadcrumbData(page);
    expect(data).not.toBeNull();

    for (let i = 0; i < data.itemListElement.length; i++) {
      const item = data.itemListElement[i];
      expect(item["@type"]).toBe("ListItem");
      expect(item.position).toBe(i + 1);
    }
  });
});

test.describe("BC-AC05 トップページに BreadcrumbList を出力しない", () => {
  test("BC-E10: トップページに BreadcrumbList JSON-LD がない", async ({ page }) => {
    await page.goto("/");

    const data = await getBreadcrumbData(page);
    expect(data).toBeNull();
  });
});
