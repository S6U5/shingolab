import { expect, test } from "@playwright/test";
import { ProjectLandingPage } from "../pages/ProjectLandingPage";

const LANDING_SLUG = "mdgrid";
const NO_ARTICLE_REASON =
  "記事の型 (layout を書いていない) の制作物が 1 件も無い。公開中の制作物がどれも LP の型";
const DRAFT_REASON =
  "LP の制作物が draft の間は本番ビルドに出ない (CT-AC04)。E2E_MODE=dev で確かめる";

test.describe("PL-AC03 LP のヒーロー", () => {
  test("PL-E01: 名前 (h1)・一文・外部リンクがヒーローに出る", async ({ page }) => {
    const lp = new ProjectLandingPage(page);
    test.skip(!(await lp.goto(LANDING_SLUG)), DRAFT_REASON);

    await expect(lp.name).toHaveText("mdgrid");
    await expect(lp.tagline).toBeVisible();
    await expect(lp.tagline).not.toBeEmpty();
    await expect(lp.heroLinks.first()).toBeVisible();
    await expect(lp.heroLinks.first()).toHaveAttribute("href", /^https:\/\/github\.com\//);
  });
});

test.describe("PL-AC04 外部リンクの開き方", () => {
  test("PL-E02: LP の外部リンクはどれも新しいタブで開き、rel に noopener を持つ", async ({
    page,
  }) => {
    const lp = new ProjectLandingPage(page);
    test.skip(!(await lp.goto(LANDING_SLUG)), DRAFT_REASON);

    const links = await lp.externalLinks.all();
    expect(links.length).toBeGreaterThan(0);
    for (const link of links) {
      await expect(link).toHaveAttribute("target", "_blank");
      await expect(link).toHaveAttribute("rel", /noopener/);
    }
    // ヒーローと末尾で同じ行き先を並べる
    await expect(lp.outroLinks).toHaveCount(await lp.heroLinks.count());
  });
});

test.describe("PL-AC05 画面の図", () => {
  test("PL-E03: 画面はどれも代替テキストつきの画像と説明を持つ", async ({ page }) => {
    const lp = new ProjectLandingPage(page);
    test.skip(!(await lp.goto(LANDING_SLUG)), DRAFT_REASON);

    const screens = await lp.screens.all();
    expect(screens.length).toBeGreaterThan(0);
    for (const screen of screens) {
      await expect(screen.locator("img")).toHaveAttribute("alt", /\S/);
      await expect(screen.locator("figcaption")).toHaveText(/\S/);
    }
  });
});

test.describe("PL-AC05 重ねたウィンドウと札の並びの切り替え", () => {
  test("PL-E08: 色の見本・送りの矢印・札を押すと、選んだ図が手前に出る", async ({ page }) => {
    const lp = new ProjectLandingPage(page);
    test.skip(!(await lp.goto(LANDING_SLUG)), DRAFT_REASON);
    const front = lp.landing.locator('[data-stack-card][data-active="true"]');

    await expect(lp.stackCards.first()).toHaveAttribute("data-active", "true");
    await lp.stackPicks.nth(1).click();
    await expect(lp.stackPicks.nth(1)).toHaveAttribute("aria-pressed", "true");
    await expect(lp.stackCards.nth(1)).toHaveAttribute("data-active", "true");
    await expect(front).toHaveCount(1);

    await lp.stackNext.click();
    await expect(lp.stackCards.nth(2)).toHaveAttribute("data-active", "true");
    await expect(lp.stackPicks.nth(2)).toHaveAttribute("aria-pressed", "true");
    await expect(front).toHaveCount(1);

    await expect(lp.firstTabPanels.first()).toBeVisible();
    await lp.firstTabs.nth(1).click();
    await expect(lp.firstTabs.nth(1)).toHaveAttribute("aria-selected", "true");
    await expect(lp.firstTabPanels.nth(1)).toBeVisible();
    await expect(lp.firstTabPanels.first()).toBeHidden();
  });
});

test.describe("PL-AC06 入れ方のコマンド", () => {
  test("PL-E04: コマンドがコピーのボタンつきで出て、押すとコマンドが写る", async ({
    page,
    context,
    browserName,
  }) => {
    // WebKit は clipboard の権限を解さず、読み戻しもできないので、写った中身は chromium 系で確かめる
    test.skip(browserName !== "chromium", "クリップボードの読み戻しは chromium 系だけ");
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    const lp = new ProjectLandingPage(page);
    test.skip(!(await lp.goto(LANDING_SLUG)), DRAFT_REASON);

    await expect(lp.installCommand).toHaveText(/\S/);
    const command = await lp.installCommand.innerText();
    await lp.installCommand.hover();
    await lp.installCopyButton.click();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(command);
  });
});

test.describe("PL-AC07 記事の型の制作物は LP にならない", () => {
  test("PL-E05: layout を書いていない制作物は記事の型のまま出る", async ({ page }) => {
    const lp = new ProjectLandingPage(page);
    // 記事の型の制作物を一覧から探す。どれも LP の型になっているあいだは確かめる相手がいない
    test.skip(!(await lp.gotoAnyArticleProject()), NO_ARTICLE_REASON);

    await expect(lp.article).toBeVisible();
    await expect(lp.landing).toHaveCount(0);
  });
});

test.describe("PL-AC08 狭い画面で横にはみ出さない", () => {
  test("PL-E06: 幅 360px で LP に横スクロールが出ない", async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 780 });
    const lp = new ProjectLandingPage(page);
    test.skip(!(await lp.goto(LANDING_SLUG)), DRAFT_REASON);

    await expect(lp.story).toBeVisible();
    expect(await lp.horizontalOverflow()).toBe(0);
  });
});

test.describe("PL-AC10 裏側の目次", () => {
  test("PL-E07: 目次の項目が本文の見出しと同じ並びで、見出しの id を指す", async ({ page }) => {
    // 目次はパソコンの幅でだけ出す
    await page.setViewportSize({ width: 1280, height: 900 });
    const lp = new ProjectLandingPage(page);
    test.skip(!(await lp.goto(LANDING_SLUG)), DRAFT_REASON);

    const headings = await lp.storyHeadings.all();
    expect(headings.length).toBeGreaterThan(1);
    await expect(lp.storyTocLinks).toHaveCount(headings.length);
    for (const [i, heading] of headings.entries()) {
      const link = lp.storyTocLinks.nth(i);
      await expect(link).toBeVisible();
      await expect(link).toHaveText((await heading.innerText()).trim());
      await expect(link).toHaveAttribute("href", `#${await heading.getAttribute("id")}`);
    }
  });
});
