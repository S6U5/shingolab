import { existsSync, readdirSync, readFileSync } from "node:fs";
import { relative, resolve } from "node:path";
import { describe, expect, it } from "vitest";

const DIST_DIR = resolve(import.meta.dirname, "../../../dist");
const distExists = existsSync(DIST_DIR);

// 検索インデックスなどの生成物は除き、ページの index.html だけを集める
function collectPages(dir: string): string[] {
  const pages: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === "pagefind" || entry.name === "_astro") continue;
    const abs = resolve(dir, entry.name);
    if (entry.isDirectory()) pages.push(...collectPages(abs));
    else if (entry.name === "index.html") pages.push(abs);
  }
  return pages;
}

const pages = distExists ? collectPages(DIST_DIR) : [];
const read = (path: string) => readFileSync(path, "utf-8");
const label = (path: string) => `/${relative(DIST_DIR, path).replace(/index\.html$/, "")}`;

function description(html: string): string | undefined {
  return html.match(/<meta name="description" content="([^"]*)"/)?.[1];
}

describe.skipIf(!distExists)("SEO-AC05 主要ページの description を書き分ける", () => {
  it("SEO-B01: トップ・Blog・About・Projects・各プロジェクトの description が重ならない", () => {
    const projectDir = resolve(DIST_DIR, "projects");
    const projectPages = readdirSync(projectDir, { withFileTypes: true })
      .filter((e) => e.isDirectory() && existsSync(resolve(projectDir, e.name, "index.html")))
      .map((e) => resolve(projectDir, e.name, "index.html"));
    const targets = [
      resolve(DIST_DIR, "index.html"),
      resolve(DIST_DIR, "blog", "index.html"),
      resolve(DIST_DIR, "about", "index.html"),
      resolve(DIST_DIR, "projects", "index.html"),
      ...projectPages,
    ];

    const seen = new Map<string, string>();
    for (const path of targets) {
      const desc = description(read(path));
      expect(desc, `${label(path)} に description が無い`).toBeTruthy();
      const dup = seen.get(desc as string);
      expect(dup, `${label(path)} の description が ${dup} と同じ`).toBeUndefined();
      seen.set(desc as string, label(path));
    }
  });
});

describe.skipIf(!distExists)("SEO-AC06 タイトルにサイト名を重ねない", () => {
  it("SEO-B02: どのページの title にも ShingoLab が2回出ない", () => {
    expect(pages.length).toBeGreaterThan(0);
    for (const path of pages) {
      const title = read(path).match(/<title>([^<]*)<\/title>/)?.[1] ?? "";
      expect(title.split("ShingoLab").length - 1, `${label(path)}: ${title}`).toBeLessThan(2);
    }
  });
});

describe.skipIf(!distExists)("SEO-AC07 h1 は1ページに1つ", () => {
  it("SEO-B03: 全ページで h1 がちょうど1つ", () => {
    expect(pages.length).toBeGreaterThan(0);
    for (const path of pages) {
      const count = (read(path).match(/<h1[\s>]/g) ?? []).length;
      expect(count, `${label(path)} の h1 が ${count} 個`).toBe(1);
    }
  });
});
