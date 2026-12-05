import { expect, test } from "@playwright/test";
import { HomePage } from "../pages/HomePage";

// 仕様: docs/features/project-corridor.md
// 3D が使えない環境 (WebGL の無いブラウザ) では回廊が出ないので、動きを見るテストは skip する

test.describe("PC-AC04 回廊を進んでから一覧へ移る", () => {
  test("PC-E01: 準備ができた状態で押すと、動きを再生してから /projects/ へ移る", async ({
    page,
  }) => {
    const home = new HomePage(page);
    await home.goto();
    const state = await home.corridorSettled();
    test.skip(state !== "ready", `回廊が出ない環境 (state=${state})`);

    await home.productsLink.click();
    await expect(home.corridor).toHaveAttribute("data-state", "flying");
    await expect(page.locator("html")).toHaveClass(/corridor-flying/);
    await expect(page).toHaveURL("/projects/");
  });
});

test.describe("PC-AC04 ブログの列は左手にあり、同じように進んで移る", () => {
  test("PC-E08: 「ブログを読む」を押すと、動きを再生してから /blog/ へ移る", async ({ page }) => {
    const home = new HomePage(page);
    await home.goto();
    const state = await home.corridorSettled();
    test.skip(state !== "ready", `回廊が出ない環境 (state=${state})`);

    await home.blogLink.click();
    await expect(home.corridor).toHaveAttribute("data-state", "flying");
    await expect(home.arrivalPane.locator("h1")).toHaveText("Blog");
    await expect(page).toHaveURL("/blog/");
    await expect(page.locator("html")).not.toHaveAttribute("data-corridor-arrived", "true");
  });
});

test.describe("PC-AC04 About の列は右手にあり、年の門をくぐって移る", () => {
  test("PC-E10: 「About」を押すと、動きを再生してから /about/ へ移る", async ({ page }) => {
    const home = new HomePage(page);
    await home.goto();
    const state = await home.corridorSettled();
    test.skip(state !== "ready", `回廊が出ない環境 (state=${state})`);

    await home.aboutLink.click();
    await expect(home.corridor).toHaveAttribute("data-state", "flying");
    await expect(home.arrivalPane.locator("h1")).toHaveText("shingo");
    await expect(page).toHaveURL("/about/");
    await expect(page.locator("html")).not.toHaveAttribute("data-corridor-arrived", "true");
  });
});

test.describe("PC-AC05 3D が使えなければ普通のリンクとして働く", () => {
  test("PC-E02: 3D の本体が読み込めないとき、押すとそのまま /projects/ へ移る", async ({
    page,
  }) => {
    await page.route("**/corridor-world*", (route) => route.abort());
    const home = new HomePage(page);
    await home.goto();
    expect(await home.corridorSettled()).toBe("unavailable");

    await home.productsLink.click();
    await expect(page).toHaveURL("/projects/");
    await expect(page.locator("html")).not.toHaveClass(/corridor-flying/);
  });
});

test.describe("PC-AC05 動きを減らす設定では読み込まない", () => {
  test.use({ reducedMotion: "reduce" });

  test("PC-E03: 3D の本体を取りに行かず、押すとそのまま /projects/ へ移る", async ({ page }) => {
    const requested: string[] = [];
    page.on("request", (request) => {
      if (request.url().includes("corridor-world")) requested.push(request.url());
    });
    const home = new HomePage(page);
    await home.goto();
    expect(await home.corridorSettled()).toBe("off");

    await home.productsLink.click();
    await expect(page).toHaveURL("/projects/");
    expect(requested).toEqual([]);
  });
});

test.describe("PC-AC07 動きの途中で打ち切れる", () => {
  test("PC-E04: 始まった直後の入力は無視し、そのあとキーを押すと終わりを待たずに /projects/ へ移る", async ({
    page,
  }) => {
    await page.clock.install();
    const home = new HomePage(page);
    await home.goto();
    const state = await home.corridorSettled();
    test.skip(state !== "ready", `回廊が出ない環境 (state=${state})`);

    // 時計を止めて動きが終わらないようにし、打ち切りでしか着けない状態にする
    await page.clock.pauseAt(Date.now() + 60_000);
    await home.productsLink.click();
    await expect(home.corridor).toHaveAttribute("data-state", "flying");

    // 始まった直後 (0.5 秒まで) の入力は、連打で意図せず飛ばさないよう無視する
    await page.clock.runFor(100);
    await page.keyboard.press("Escape");
    await home.corridor.click({ force: true, position: { x: 5, y: 5 } });
    await expect(home.corridor).toHaveAttribute("data-state", "flying");
    await expect(page).toHaveURL("/");

    // 0.5 秒を過ぎたら、キーで打ち切れる
    await page.clock.runFor(500);
    await expect(page).toHaveURL("/");
    await page.keyboard.press("Escape");
    await expect(page).toHaveURL("/projects/");
    // 写しが画面いっぱいになる前に移ったので、着いた一覧が近づくように出る
    await expect(page.locator("html")).toHaveAttribute("data-corridor-arrived", "true");
  });
});

test.describe("PC-AC09 着く先の一覧が奥から近づいて、そのまま切り替わる", () => {
  test("PC-E05: 動きのあいだ一覧の写しが見え、着いた先では演出をやり直さない", async ({ page }) => {
    await page.goto("/projects/");
    await expect(page.locator("html")).not.toHaveAttribute("data-corridor-arrived", "true");

    const home = new HomePage(page);
    await home.goto();
    const state = await home.corridorSettled();
    test.skip(state !== "ready", `回廊が出ない環境 (state=${state})`);
    // 行き先のページには、押されるまで触らない (マウスを載せただけでは通信しない)
    const early: string[] = [];
    page.on("request", (request) => {
      if (new URL(request.url()).pathname === "/projects/") early.push(request.resourceType());
    });
    await home.productsLink.hover();
    await expect(home.productsLink).not.toHaveAttribute("data-corridor-arrival", "ready");
    await expect(home.arrivalPane).toBeHidden();
    expect(early).toEqual([]);

    await home.productsLink.click();
    await expect(home.arrivalPane).toBeVisible();
    // 写しは読み上げの対象から外してあるので、role ではなく要素で探す
    await expect(home.arrivalPane.locator("h1")).toHaveText("Projects");
    await expect(page).toHaveURL("/projects/");
    // 写しが画面いっぱいになってから移ったので、着いた先は何も動かさない
    await expect(page.locator("html")).not.toHaveAttribute("data-corridor-arrived", "true");
  });
});

test.describe("PC-AC09 回廊の最後の姿と、切り替わったあとのページが一致する", () => {
  for (const lane of ["projects", "blog", "about"] as const) {
    test(`PC-E09: ${lane} の写しが画面いっぱいになった姿は、本物のページと同じ並び`, async ({
      page,
    }) => {
      // 遅い回線を真似て、スタイルシートを遅らせる。写しはスタイルが届いてから出るはず
      await page.route("**/*.css", async (route) => {
        await new Promise((resolve) => setTimeout(resolve, 500));
        await route.continue();
      });
      // この検査は移動を止めて写しの最後の姿を測る。行き先を裏で先に組み立てる仕組み (prerender) が
      // 働くと、止めたはずの移動が組み立て済みのページへの差し替えで起きてしまうので、ここでは使わせない
      await page.addInitScript(() => {
        HTMLScriptElement.supports = () => false;
      });
      await page.clock.install();
      const home = new HomePage(page);
      await home.goto();
      const state = await home.corridorSettled();
      test.skip(state !== "ready", `回廊が出ない環境 (state=${state})`);

      const link = { projects: home.productsLink, blog: home.blogLink, about: home.aboutLink }[
        lane
      ];
      // 着く先への移動を「中身なし」の応答で止め、写しが画面いっぱいになった姿のまま測る
      const destination = (url: URL) => url.pathname === `/${lane}/`;
      // 止めるのはページの移動だけ。写しを作るための取得はそのまま通す
      await page.route(destination, (route) =>
        route.request().isNavigationRequest() ? route.fulfill({ status: 204 }) : route.continue(),
      );
      await page.clock.pauseAt(Date.now() + 60_000);
      // 先にマウスを載せて準備させることはせず、いきなり押す。写しは動きの途中で作られる
      await link.click();
      await home.arrivalPaneReady(link);
      await page.clock.runFor(3000);
      await expect(home.arrivalPane).toHaveCSS("opacity", "1");
      const last = await home.visibleBoxes();

      await page.unroute(destination);
      await page.clock.resume();
      await page.goto(`/${lane}/`);
      await expect(page.locator("h1")).toBeVisible();
      const real = await home.visibleBoxes();

      // 一致率: 写しに見えていた要素のうち、本物のページでも同じ位置・大きさにあるものの割合
      const matched = last.filter((box) => real.includes(box)).length;
      expect(last.length).toBeGreaterThan(5);
      expect(real.length).toBe(last.length);
      expect(matched / last.length).toBe(1);
    });
  }
});

test.describe("PC-AC10 準備の途中で押されたら、少しだけ待って動きを再生する", () => {
  test("PC-E06: 3D の本体が届く前に押すと、読み込み中の印を出し、届いたら動きを再生する", async ({
    page,
  }) => {
    await page.route("**/corridor-world*", async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 700));
      await route.continue();
    });
    const home = new HomePage(page);
    await home.goto();
    await home.productsLink.click();
    const state = await home.corridor.getAttribute("data-state");
    test.skip(state === "unavailable" || state === "off", `回廊が出ない環境 (state=${state})`);

    await expect(home.productsLink).toHaveAttribute("data-corridor-waiting", "true");
    await expect(page).toHaveURL("/");
    await expect(home.corridor).toHaveAttribute("data-state", /flying|unavailable/);
    await expect(page).toHaveURL("/projects/");
  });

  test("PC-E07: 待つ上限 (2 秒) を過ぎたら、動きを再生せずに移る", async ({ page }) => {
    await page.route("**/corridor-world*", async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 6000));
      await route.abort();
    });
    const home = new HomePage(page);
    await home.goto();
    await home.productsLink.click();
    await expect(home.productsLink).toHaveAttribute("data-corridor-waiting", "true");

    await expect(page).toHaveURL("/projects/", { timeout: 5000 });
    await expect(page.locator("html")).toHaveAttribute("data-corridor-arrived", "true");
  });
});
