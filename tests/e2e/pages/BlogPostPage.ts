import type { Locator, Page } from "@playwright/test";
import { BasePage } from "./BasePage";

export class BlogPostPage extends BasePage {
  readonly title: Locator;
  readonly date: Locator;
  readonly tags: Locator;
  readonly content: Locator;
  readonly readingTime: Locator;
  readonly shareButtons: Locator;
  readonly shareX: Locator;
  readonly shareHatena: Locator;
  readonly shareCopy: Locator;
  readonly shareCopyLabel: Locator;

  constructor(page: Page) {
    super(page);
    this.title = page.locator("article header h1");
    this.date = page.locator("article time");
    this.tags = page.locator("article header span");
    this.content = page.locator("article .prose");
    this.readingTime = page.locator("article header").getByText(/約\d+分で読めます/);
    this.shareButtons = page.locator(".share-copy-btn").locator("..");
    this.shareX = page.locator('a[aria-label="Xでシェア"]');
    this.shareHatena = page.locator('a[aria-label="はてなブックマークに追加"]');
    this.shareCopy = page.locator('button[aria-label="URLをコピー"]');
    this.shareCopyLabel = page.locator(".share-copy-label");
  }

  async goto(slug: string) {
    await this.navigateTo(`/blog/${slug}`);
  }
}
