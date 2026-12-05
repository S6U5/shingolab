import type { Locator, Page } from "@playwright/test";
import { BasePage } from "./BasePage";

export class BlogPage extends BasePage {
  readonly heading: Locator;
  readonly postCards: Locator;
  readonly searchInput: Locator;
  readonly noResults: Locator;
  readonly clearSearchButton: Locator;
  readonly tagLinks: Locator;
  readonly categoryFilters: Locator;
  readonly categoryBadges: Locator;
  readonly cardReadingTimes: Locator;

  constructor(page: Page) {
    super(page);
    this.heading = page.locator("h1");
    this.postCards = page.getByTestId("post-card");
    this.searchInput = page.getByTestId("blog-search");
    this.noResults = page.getByTestId("blog-no-results");
    this.clearSearchButton = page.getByTestId("blog-clear-search");
    this.tagLinks = page.getByTestId("tag-link");
    this.categoryFilters = page.getByTestId("category-filter");
    this.categoryBadges = page.getByTestId("category-badge");
    this.cardReadingTimes = this.postCards.locator("text=/約\\d+分/");
  }

  async goto() {
    await this.navigateTo("/blog");
  }

  async gotoWithQuery(q: string) {
    await this.navigateTo(`/blog?q=${encodeURIComponent(q)}`);
  }

  async gotoWithCategory(category: string) {
    await this.navigateTo(`/blog?category=${encodeURIComponent(category)}`);
  }

  async gotoTag(tag: string) {
    await this.navigateTo(`/blog/tag/${tag}`);
  }

  async search(query: string) {
    await this.searchInput.fill(query);
  }

  async clearSearch() {
    await this.clearSearchButton.click();
  }

  async clickTag(tag: string) {
    await this.tagLinks.filter({ hasText: tag }).first().click();
  }

  async filterByCategory(label: string) {
    await this.categoryFilters.filter({ hasText: label }).click();
  }

  async clearCategoryFilter() {
    await this.categoryFilters.filter({ hasText: "すべて" }).click();
  }

  async getVisiblePostCards() {
    return this.postCards.filter({ has: this.page.locator(":visible") });
  }
}
