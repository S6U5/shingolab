import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const DIST_DIR = resolve(import.meta.dirname, "../../../dist");
const distExists = existsSync(DIST_DIR);
const read = (path: string) => readFileSync(resolve(DIST_DIR, path), "utf-8");

describe.skipIf(!distExists)("PC-AC03 3D の描画ライブラリは後から読み込む", () => {
  it("PC-B01: ホームの HTML は 3D の本体を直接読み込まず、入口のスクリプトだけが動的に読む", () => {
    const assets = readdirSync(resolve(DIST_DIR, "_astro"));
    const world = assets.find((name) => /^corridor-world\..+\.js$/.test(name));
    expect(world).toBeDefined();

    const home = read("index.html");
    expect(home).toContain('id="corridor"');
    expect(home).not.toContain("corridor-world");

    // 入口は軽く、本体を import() でだけ参照する
    const entry = assets.find((name) => /^ProjectCorridor\..+\.js$/.test(name));
    expect(entry).toBeDefined();
    const entrySource = read(`_astro/${entry}`);
    expect(entrySource).toMatch(/import\([`"'][^`"']*corridor-world/);
    expect(entrySource.length).toBeLessThan(10_000);
  });

  it("PC-B03: 板に貼る画像は縮めた AVIF と WebP の両方があり、AVIF は 1 枚 70KB 未満", () => {
    const shots: Record<string, string[]> = JSON.parse(
      (read("index.html").match(/data-shots="([^"]*)"/)?.[1] ?? "{}").replaceAll("&quot;", '"'),
    );
    expect(shots.projects?.length).toBeGreaterThan(0);
    expect(shots.blog?.length).toBeGreaterThan(0);
    let avifTotal = 0;
    let webpTotal = 0;
    for (const shot of Object.values(shots).flat()) {
      expect(shot).toMatch(/^\/corridor\/[0-9a-p]+\.webp$/);
      const webp = statSync(resolve(DIST_DIR, shot.slice(1))).size;
      // AVIF を読めるブラウザには、同じ名前で拡張子だけ違うものを渡す
      const avif = statSync(resolve(DIST_DIR, shot.slice(1).replace(/\.webp$/, ".avif"))).size;
      // 手前に大きく映る画面は幅 840、それ以外は幅 420 (名前の末尾の l が大きいほう)
      expect(avif).toBeLessThan(shot.endsWith("l.webp") ? 70_000 : 30_000);
      expect(webp).toBeLessThan(shot.endsWith("l.webp") ? 110_000 : 50_000);
      avifTotal += avif;
      webpTotal += webp;
    }
    // AVIF のほうが小さい (品質は AVIF のほうを高くしてある)
    expect(avifTotal).toBeLessThan(webpTotal);
    // ブラウザが AVIF を読めるか確かめるための小さな画像を持っている
    expect(read("index.html")).toMatch(/data-avif-probe="data:image\/avif;base64,[A-Za-z0-9+/=]+"/);
  });

  it("PC-B02: ホーム以外のページは回廊を持たない", () => {
    for (const page of ["blog/index.html", "projects/index.html", "about/index.html"]) {
      const html = read(page);
      expect(html).not.toContain('id="corridor"');
      expect(html).not.toContain("corridor-world");
    }
  });
});
