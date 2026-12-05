import type { Locator, Page } from "@playwright/test";

/**
 * パスやベース URL に末尾スラッシュを補う。クエリ・ハッシュ付きの場合も pathname のみに付与する。
 */
export function withTrailingSlash(url: string): string {
  // 拡張子付き (例: `/og/default.png`) はそのまま (ファイルは末尾スラッシュ無しで配信される)
  if (/\.[a-z0-9]+(?:[?#]|$)/i.test(url)) return url;
  const [pathAndAnything] = url.split("#");
  const [pathname, query] = (pathAndAnything ?? "").split("?");
  const normalized = pathname?.endsWith("/") ? pathname : `${pathname}/`;
  const hash = url.includes("#") ? `#${url.split("#")[1]}` : "";
  return query !== undefined ? `${normalized}?${query}${hash}` : `${normalized}${hash}`;
}

export class BasePage {
  readonly page: Page;
  readonly header: Locator;
  readonly logo: Locator;
  readonly navLinks: Locator;
  readonly themeToggle: Locator;
  readonly mobileMenuButton: Locator;
  readonly footer: Locator;

  constructor(page: Page) {
    this.page = page;
    this.header = page.getByRole("banner");
    this.logo = page.getByRole("banner").locator('a[href="/"]');
    this.navLinks = page.getByRole("banner").locator("nav a");
    this.themeToggle = page.locator("#theme-toggle");
    // メニューの開閉で aria-label が「開く」「閉じる」に変わるので prefix で堅牢に
    this.mobileMenuButton = page.locator("#mobile-menu-btn");
    this.footer = page.locator("footer");
  }

  /**
   * `astro preview` は `trailingSlash: "always"` 設定でも自動 redirect を行わないため、
   * 末尾スラッシュ無しの URL でアクセスすると 404 になる。Page Object 側で
   * 正規化して常に末尾スラッシュ付きでアクセスすることで、本番 (.htaccess) と
   * 同等の振る舞いをテスト環境でも担保する。
   */
  async navigateTo(path: string) {
    await this.page.goto(withTrailingSlash(path));
  }

  async toggleTheme() {
    await this.themeToggle.click();
  }

  async isDarkMode() {
    return this.page.locator("html").evaluate((el) => el.classList.contains("dark"));
  }

  async getThemeMode(): Promise<string> {
    return this.page.locator("html").evaluate((el) => el.getAttribute("data-theme") || "system");
  }
}
