import { describe, expect, it } from "vitest";
import { blogBaseSchema, projectBaseSchema } from "../content-schemas";

const validBlogFrontmatter = {
  title: "Hello",
  description: "Greeting post",
  pubDate: "2026-01-01",
  tags: ["astro"],
};

const validProjectFrontmatter = {
  title: "Sample",
  description: "Project description",
  pubDate: "2026-01-01",
  tags: [],
};

describe("CT-AC01 blog 必須フィールド (title/description/pubDate/tags)", () => {
  it("CT-U01: 必須フィールドが欠けると parse が失敗し、揃っていれば成功する", () => {
    expect(() => blogBaseSchema.parse({})).toThrow();

    const partials = [
      { description: "d", pubDate: "2026-01-01", tags: [] },
      { title: "t", pubDate: "2026-01-01", tags: [] },
      { title: "t", description: "d", tags: [] },
      { title: "t", description: "d", pubDate: "2026-01-01" },
    ];
    for (const data of partials) {
      expect(() => blogBaseSchema.parse(data)).toThrow();
    }

    expect(() => blogBaseSchema.parse(validBlogFrontmatter)).not.toThrow();
  });
});

describe("CT-AC02 blog category のデフォルトと enum 制約", () => {
  it("CT-U02: 未指定は 'tech'、CATEGORY_IDS 外の値は parse に失敗する", () => {
    const parsed = blogBaseSchema.parse(validBlogFrontmatter);
    expect(parsed.category).toBe("tech");

    const note = blogBaseSchema.parse({ ...validBlogFrontmatter, category: "note" });
    expect(note.category).toBe("note");

    expect(() => blogBaseSchema.parse({ ...validBlogFrontmatter, category: "invalid" })).toThrow();
  });
});

describe("CT-AC03 draft/noindex のデフォルトと boolean 型制約", () => {
  it("CT-U03: blog と projects ともに未指定で false、boolean 以外は parse に失敗する", () => {
    const blog = blogBaseSchema.parse(validBlogFrontmatter);
    expect(blog.draft).toBe(false);
    expect(blog.noindex).toBe(false);

    const project = projectBaseSchema.parse(validProjectFrontmatter);
    expect(project.draft).toBe(false);
    expect(project.noindex).toBe(false);

    expect(() => blogBaseSchema.parse({ ...validBlogFrontmatter, draft: "yes" })).toThrow();
    expect(() => blogBaseSchema.parse({ ...validBlogFrontmatter, noindex: 1 })).toThrow();
    expect(() => projectBaseSchema.parse({ ...validProjectFrontmatter, draft: "no" })).toThrow();
    expect(() => projectBaseSchema.parse({ ...validProjectFrontmatter, noindex: null })).toThrow();
  });
});

describe("CT-AC06 updatedDate の空欄は未指定として扱う", () => {
  it("CT-U04: blog と projects ともに null は undefined になり、日付を書けばその日付になる", () => {
    for (const [schema, valid] of [
      [blogBaseSchema, validBlogFrontmatter],
      [projectBaseSchema, validProjectFrontmatter],
    ] as const) {
      expect(schema.parse(valid).updatedDate).toBeUndefined();
      expect(schema.parse({ ...valid, updatedDate: null }).updatedDate).toBeUndefined();
      expect(schema.parse({ ...valid, updatedDate: "2026-02-03" }).updatedDate).toEqual(
        new Date("2026-02-03"),
      );
      expect(() => schema.parse({ ...valid, updatedDate: "未定" })).toThrow();
    }
  });
});
