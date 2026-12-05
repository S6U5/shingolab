import type { Locator, Page } from "@playwright/test";
import { BasePage, withTrailingSlash } from "./BasePage";

/** 制作物ごとの LP (`layout: landing`)。仕様は docs/features/project-landing.md */
export class ProjectLandingPage extends BasePage {
  readonly landing: Locator;
  readonly article: Locator;
  readonly name: Locator;
  readonly tagline: Locator;
  readonly heroLinks: Locator;
  readonly outroLinks: Locator;
  readonly externalLinks: Locator;
  readonly screens: Locator;
  readonly installCommand: Locator;
  readonly installCopyButton: Locator;
  readonly story: Locator;
  readonly stackCards: Locator;
  readonly stackPicks: Locator;
  readonly stackNext: Locator;
  readonly firstTabs: Locator;
  readonly firstTabPanels: Locator;
  readonly storyHeadings: Locator;
  readonly storyTocLinks: Locator;

  constructor(page: Page) {
    super(page);
    this.landing = page.locator('article[data-layout="landing"]');
    this.article = page.locator('article[data-layout="article"]');
    this.name = this.landing.locator("h1");
    this.tagline = this.landing.getByTestId("lp-tagline");
    this.heroLinks = this.landing.getByTestId("lp-hero-links").locator("a");
    this.outroLinks = this.landing.getByTestId("lp-outro-links").locator("a");
    this.externalLinks = this.landing.locator('a[href^="https://"]');
    this.screens = this.landing.getByTestId("lp-figure");
    this.installCommand = this.landing.getByTestId("lp-install").locator("pre code");
    this.installCopyButton = this.landing
      .getByTestId("lp-install")
      .getByRole("button", { name: "コードをコピー" });
    this.story = this.landing.getByTestId("lp-story");
    this.stackCards = this.landing.locator("[data-stack-card]");
    this.stackPicks = this.landing.locator("[data-stack-pick]");
    this.stackNext = this.landing.locator('[data-stack-step="1"]');
    this.firstTabs = this.landing.locator("[data-tabs]").first().getByRole("tab");
    this.firstTabPanels = this.landing.locator("[data-tabs]").first().getByRole("tabpanel", {
      includeHidden: true,
    });
    this.storyHeadings = this.story.locator("h2");
    this.storyTocLinks = this.landing.getByTestId("lp-story-toc").locator("a");
  }

  /**
   * 制作物のページを開く。ページが出ていれば true。
   * `draft: true` の制作物は本番ビルドに出ない (CT-AC04) ので、そのときは false を返す。
   */
  async goto(slug: string): Promise<boolean> {
    const response = await this.page.goto(withTrailingSlash(`/projects/${slug}`));
    return response !== null && response.status() !== 404;
  }

  /**
   * 記事の型 (layout を書いていない) の制作物を一覧から探して、そのページを開く。
   * 見つかれば true。制作物がどれも LP の型なら false (開いたページは当てにしない)
   */
  async gotoAnyArticleProject(): Promise<boolean> {
    await this.page.goto(withTrailingSlash("/projects"));
    const hrefs = await this.page
      .locator('[data-testid="project-card"]')
      .evaluateAll((cards) => cards.map((card) => card.getAttribute("href") ?? ""));
    for (const href of hrefs.filter(Boolean)) {
      await this.page.goto(href);
      if ((await this.article.count()) > 0) return true;
    }
    return false;
  }

  /** 横にはみ出した幅 (px)。0 なら横スクロールは出ない */
  async horizontalOverflow(): Promise<number> {
    return this.page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
  }
}
