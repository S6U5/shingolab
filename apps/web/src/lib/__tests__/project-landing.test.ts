import { existsSync, readdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { findBlanks } from "../blanks";
import { projectBaseSchema } from "../content-schemas";

const validProjectFrontmatter = {
  title: "Sample",
  description: "Project description",
  pubDate: "2026-01-01",
  tags: [],
};

describe("PL-AC01 制作物ページの型 (layout)", () => {
  it("PL-U01: 未指定は 'article'、'landing' は通り、それ以外は parse に失敗する", () => {
    expect(projectBaseSchema.parse(validProjectFrontmatter).layout).toBe("article");
    expect(projectBaseSchema.parse({ ...validProjectFrontmatter, layout: "landing" }).layout).toBe(
      "landing",
    );
    expect(() => projectBaseSchema.parse({ ...validProjectFrontmatter, layout: "lp" })).toThrow();
    expect(() => projectBaseSchema.parse({ ...validProjectFrontmatter, layout: true })).toThrow();
  });
});

describe("PL-AC02 外部リンクは https だけ", () => {
  const withLink = (url: unknown, label: unknown = "GitHub") => ({
    ...validProjectFrontmatter,
    links: [{ label, url }],
  });

  it("PL-U02: https の URL は通り、http・相対パス・javascript:・空のラベルは parse に失敗する", () => {
    expect(projectBaseSchema.parse(validProjectFrontmatter).links).toEqual([]);
    expect(projectBaseSchema.parse(withLink("https://example.com/repo")).links).toEqual([
      { label: "GitHub", url: "https://example.com/repo" },
    ]);

    const rejected = [
      "http://example.com/",
      "/projects/",
      "example.com",
      "javascript:alert(1)",
      "mailto:someone@example.com",
      "",
    ];
    for (const url of rejected) {
      expect(() => projectBaseSchema.parse(withLink(url)), url).toThrow();
    }
    expect(() => projectBaseSchema.parse(withLink("https://example.com/", ""))).toThrow();
  });
});

describe("PL-AC09 空欄の残った制作物を公開しない", () => {
  it("PL-U03: `[ ]` の空欄を行番号つきで見つけ、リンク・チェックボックス・コードは数えない", () => {
    const source = [
      "---",
      "title: Sample",
      'description: "[ 一文を書く ]"',
      "tags: [ a, b ]",
      "---",
      "",
      "## 背景",
      "",
      "[ 何に困っていたか ]",
      "",
      "[ ]",
      "",
      "[説明書](https://example.com/) と [ 行き先 ](https://example.com/) はリンク。",
      "- [ ] やること",
      "1. [ ] やること",
      "`[ コードの中 ]` は数えない。",
      "```sh",
      "test [ -d dir ] && echo ok",
      "```",
      "配列の `a[0]` と [参照][ref] も数えない。",
    ].join("\n");

    expect(findBlanks(source)).toEqual([
      { line: 3, text: "[ 一文を書く ]" },
      { line: 9, text: "[ 何に困っていたか ]" },
      { line: 11, text: "[ ]" },
    ]);
    expect(findBlanks("本文だけ。空欄は無い。")).toEqual([]);
  });

  it("PL-S01: draft でない制作物のファイルに `[ ]` の空欄が残っていない", () => {
    const dir = resolve(import.meta.dirname, "../../content/projects");
    expect(existsSync(dir)).toBe(true);
    const files = readdirSync(dir).filter((f) => /^[a-zA-Z0-9_-]+\.(md|mdx)$/.test(f));
    expect(files.length).toBeGreaterThan(0);

    for (const file of files) {
      const raw = readFileSync(resolve(dir, file), "utf-8");
      const frontmatter = raw.match(/^---\r?\n([\s\S]*?)\r?\n---/)?.[1] ?? "";
      if (/^draft:\s*true\s*$/m.test(frontmatter)) continue;
      const blanks = findBlanks(raw).map((b) => `${file}:${b.line} ${b.text}`);
      expect(blanks, "空欄を埋めてから draft を外す").toEqual([]);
    }
  });
});
