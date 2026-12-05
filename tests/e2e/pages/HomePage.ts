import type { Locator, Page } from "@playwright/test";
import { BasePage } from "./BasePage";

export class HomePage extends BasePage {
  readonly heading: Locator;
  readonly subtitle: Locator;
  /** 制作物の画面を奥へ並べた 3D の空間 (docs/features/project-corridor.md) */
  readonly corridor: Locator;
  readonly productsLink: Locator;
  readonly blogLink: Locator;
  readonly aboutLink: Locator;
  /** 回廊の突き当たりに立てる、着く先のページの写し */
  readonly arrivalPane: Locator;

  constructor(page: Page) {
    super(page);
    this.heading = page.locator("h1");
    this.subtitle = page.locator("main p");
    this.corridor = page.locator("#corridor");
    this.productsLink = page.locator('a[data-corridor-go="projects"]');
    this.blogLink = page.locator('a[data-corridor-go="blog"]');
    this.aboutLink = page.locator('a[data-corridor-go="about"]');
    this.arrivalPane = page.locator("#corridor-arrival");
  }

  async goto() {
    await this.navigateTo("/");
  }

  /** 回廊の読み込みが落ち着く (画像も出そろう) まで待ち、落ち着いた状態 (ready / off / unavailable) を返す */
  async corridorSettled(): Promise<string> {
    await this.page.waitForFunction(
      () => {
        const canvas = document.getElementById("corridor");
        const state = canvas?.dataset.state;
        // 画像は段階的に読み込むので、ready のときは残りの画像も出そろうまで待つ
        if (state === "ready") return canvas?.dataset.loaded === "all";
        return state === "off" || state === "unavailable";
      },
      undefined,
      { timeout: 20_000 },
    );
    return (await this.corridor.getAttribute("data-state")) ?? "";
  }

  /**
   * いま見えている文字と画像の位置を集める。写し (#corridor-arrival) があればその中、無ければページ全体。
   * 回廊の最後の姿と、切り替わったあとのページが同じ並びかを比べるのに使う
   */
  async visibleBoxes(): Promise<string[]> {
    return this.page.evaluate(() => {
      const root = document.getElementById("corridor-arrival") ?? document.body;
      const boxes: string[] = [];
      for (const el of root.querySelectorAll("h1,h2,h3,p,a,img,svg,time,li,input,button,footer")) {
        const box = el.getBoundingClientRect();
        if (box.width < 2 || box.height < 2 || box.bottom < 0 || box.top > window.innerHeight) {
          continue;
        }
        const label = (el.textContent ?? "").trim().slice(0, 12);
        const at = [box.x, box.y, box.width, box.height].map((n) => Math.round(n)).join(",");
        boxes.push(`${el.tagName}|${label}|${at}`);
      }
      return boxes;
    });
  }

  /** そのリンクの着く先のページの写しが用意できるまで待つ */
  async arrivalPaneReady(link: Locator) {
    await link.and(this.page.locator('[data-corridor-arrival="ready"]')).waitFor({
      state: "attached",
      timeout: 20_000,
    });
  }
}
