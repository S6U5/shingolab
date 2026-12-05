import rehypeStringify from "rehype-stringify";
import remarkParse from "remark-parse";
import remarkRehype from "remark-rehype";
import { unified } from "unified";
import { describe, expect, it } from "vitest";
import { remarkCallout } from "../remark-callout";

async function md2html(input: string): Promise<string> {
  const file = await unified()
    .use(remarkParse)
    .use(remarkCallout)
    .use(remarkRehype)
    .use(rehypeStringify)
    .process(input);
  return String(file);
}

describe("remarkCallout", () => {
  describe("CO-U01: GitHub 5 種", () => {
    it.each([
      ["NOTE", "note"],
      ["TIP", "tip"],
      ["IMPORTANT", "important"],
      ["WARNING", "warning"],
      ["CAUTION", "caution"],
    ])("[!%s] が callout-%s に変換される", async (key, slug) => {
      const html = await md2html(`> [!${key}]\n> body`);
      expect(html).toContain(`<aside class="callout callout-${slug}"`);
      expect(html).toContain(`data-callout-type="${slug}"`);
      expect(html).toContain('<div class="callout-content">');
    });
  });

  describe("CO-U02: Obsidian 拡張とエイリアス", () => {
    it.each([
      ["info", "info"],
      ["success", "success"],
      ["question", "question"],
      ["failure", "failure"],
      ["danger", "danger"],
      ["example", "example"],
      ["quote", "quote"],
      ["summary", "summary"],
    ])("[!%s] が callout-%s", async (key, slug) => {
      const html = await md2html(`> [!${key}]\n> body`);
      expect(html).toContain(`callout-${slug}`);
    });

    it.each([
      ["tldr", "summary"],
      ["abstract", "summary"],
      ["check", "success"],
      ["done", "success"],
      ["help", "question"],
      ["faq", "question"],
      ["fail", "failure"],
      ["missing", "failure"],
      ["error", "danger"],
      ["bug", "danger"],
      ["cite", "quote"],
      ["attention", "warning"],
    ])("エイリアス [!%s] → callout-%s", async (alias, slug) => {
      const html = await md2html(`> [!${alias}]\n> body`);
      expect(html).toContain(`callout-${slug}`);
    });
  });

  describe("CO-U03: 折りたたみ", () => {
    it("[!NOTE]- は閉じた details", async () => {
      const html = await md2html("> [!NOTE]-\n> body");
      expect(html).toContain('<details class="callout callout-note"');
      expect(html).not.toContain(" open>");
      expect(html).not.toContain(" open=");
    });

    it("[!NOTE]+ は開いた details", async () => {
      const html = await md2html("> [!NOTE]+\n> body");
      expect(html).toContain("<details");
      expect(html).toContain(" open");
      expect(html).toContain("callout-note");
    });

    it("折りたたみは summary 要素を使う", async () => {
      const html = await md2html("> [!TIP]-\n> body");
      expect(html).toContain('<summary class="callout-title">');
      expect(html).toContain("callout-chevron");
    });

    it("通常 callout は aside と div を使う", async () => {
      const html = await md2html("> [!NOTE]\n> body");
      expect(html).toContain('<aside class="callout');
      expect(html).toContain('<div class="callout-title">');
      expect(html).not.toContain("callout-chevron");
    });
  });

  describe("CO-U04: タイトル", () => {
    it("省略時に英語デフォルトラベル", async () => {
      const html = await md2html("> [!TIP]\n> body");
      expect(html).toContain('<span class="callout-title-text">Tip</span>');
    });

    it.each([
      ["NOTE", "Note"],
      ["IMPORTANT", "Important"],
      ["WARNING", "Warning"],
      ["info", "Info"],
      ["summary", "Summary"],
    ])("[!%s] のデフォルトラベルは %s", async (key, label) => {
      const html = await md2html(`> [!${key}]\n> body`);
      expect(html).toContain(`>${label}</span>`);
    });

    it("カスタムタイトルが反映される", async () => {
      const html = await md2html("> [!TIP] 重要なヒント\n> body");
      expect(html).toContain('<span class="callout-title-text">重要なヒント</span>');
    });

    it("カスタムタイトル付き折りたたみ", async () => {
      const html = await md2html("> [!WARNING]+ 本番デプロイ前チェック\n> body");
      expect(html).toContain("<details");
      expect(html).toContain(" open");
      expect(html).toContain("本番デプロイ前チェック");
    });
  });

  describe("CO-U05: 変換しないケース", () => {
    it("通常 blockquote は変換しない", async () => {
      const html = await md2html("> 普通の引用\n> 続き");
      expect(html).toContain("<blockquote>");
      expect(html).not.toContain("callout");
    });

    it("未知タイプは変換しない", async () => {
      const html = await md2html("> [!FOOBAR]\n> body");
      expect(html).toContain("<blockquote>");
      expect(html).not.toContain("callout");
      expect(html).toContain("[!FOOBAR]");
    });

    it("[! の前に空白があれば変換しない", async () => {
      const html = await md2html("> hello [!NOTE]\n> body");
      expect(html).toContain("<blockquote>");
      expect(html).not.toContain("callout");
    });
  });

  describe("CO-U06: SVG アイコン埋め込み", () => {
    it("出力に Lucide SVG が含まれる", async () => {
      const html = await md2html("> [!NOTE]\n> body");
      expect(html).toContain("<svg");
      expect(html).toContain('stroke="currentColor"');
      expect(html).toContain('viewBox="0 0 24 24"');
    });

    it("折りたたみ時は chevron も埋め込まれる", async () => {
      const html = await md2html("> [!TIP]-\n> body");
      const svgCount = (html.match(/<svg/g) ?? []).length;
      expect(svgCount).toBe(2);
    });
  });

  describe("その他のエッジケース", () => {
    it("大文字小文字混在も正規化される", async () => {
      const html1 = await md2html("> [!Tip]\n> body");
      const html2 = await md2html("> [!tip]\n> body");
      const html3 = await md2html("> [!TIP]\n> body");
      expect(html1).toContain("callout-tip");
      expect(html2).toContain("callout-tip");
      expect(html3).toContain("callout-tip");
    });

    it("複数段落の本文を保持する", async () => {
      const html = await md2html("> [!NOTE]\n> 段落1\n>\n> 段落2");
      expect(html).toContain("段落1");
      expect(html).toContain("段落2");
      const pCount = (html.match(/<p>/g) ?? []).length;
      expect(pCount).toBeGreaterThanOrEqual(2);
    });

    it("inline 装飾とリンクを保持する", async () => {
      const html = await md2html("> [!NOTE]\n> **太字** と [リンク](https://example.com)");
      expect(html).toContain("<strong>太字</strong>");
      expect(html).toContain('href="https://example.com"');
    });

    it("リストを保持する", async () => {
      const html = await md2html("> [!TIP]\n> - 項目1\n> - 項目2");
      expect(html).toContain("<ul>");
      expect(html).toContain("項目1");
      expect(html).toContain("項目2");
    });

    it("本文なしでもクラッシュしない", async () => {
      const html = await md2html("> [!NOTE]");
      expect(html).toContain("callout-note");
    });

    it("ネストした callout が両方変換される", async () => {
      const html = await md2html("> [!NOTE]\n> 外側\n>\n> > [!TIP]\n> > 内側");
      expect(html).toContain("callout-note");
      expect(html).toContain("callout-tip");
    });
  });
});
