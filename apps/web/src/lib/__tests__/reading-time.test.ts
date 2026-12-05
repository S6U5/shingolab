import { describe, expect, it } from "vitest";
import { calculateReadingTime } from "../reading-time";

describe("calculateReadingTime", () => {
  describe("RT-AC02 計算基準（CJK 400文字/分・Latin 200語/分）", () => {
    it("RT-U01: 日本語テキスト400文字 → 1分", () => {
      const text = "あ".repeat(400);
      expect(calculateReadingTime(text)).toBe(1);
    });

    it("RT-U13: 日本語テキスト800文字 → 2分", () => {
      const text = "あ".repeat(800);
      expect(calculateReadingTime(text)).toBe(2);
    });

    it("RT-U02: 英語テキスト200語 → 1分", () => {
      const words = Array.from({ length: 200 }, () => "word").join(" ");
      expect(calculateReadingTime(words)).toBe(1);
    });

    it("RT-U14: 英語テキスト400語 → 2分", () => {
      const words = Array.from({ length: 400 }, () => "word").join(" ");
      expect(calculateReadingTime(words)).toBe(2);
    });

    it("RT-U03: CJK/Latin 混在テキスト → 合算計算が正しい", () => {
      const cjk = "あ".repeat(200);
      const latin = Array.from({ length: 100 }, () => "word").join(" ");
      const text = `${cjk} ${latin}`;
      expect(calculateReadingTime(text)).toBe(1);
    });
  });

  describe("RT-AC03 コードブロック・Mermaid・画像の重み付け", () => {
    it("RT-U04: コードブロックのみの記事 → 1/3重みで計算", () => {
      const code = Array.from({ length: 600 }, () => "word").join(" ");
      const text = `\`\`\`\n${code}\n\`\`\``;
      expect(calculateReadingTime(text)).toBe(1);
    });

    it("RT-U08: コードブロック + 日本語テキスト → 合算", () => {
      const prose = "あ".repeat(400);
      const code = Array.from({ length: 600 }, () => "token").join(" ");
      const text = `${prose}\n\n\`\`\`\n${code}\n\`\`\``;
      expect(calculateReadingTime(text)).toBe(2);
    });

    it("RT-U15: 言語指定付きコードブロック（```ts）→ 正常に抽出", () => {
      const code = Array.from({ length: 600 }, () => "word").join(" ");
      const text = `\`\`\`ts\n${code}\n\`\`\``;
      expect(calculateReadingTime(text)).toBe(1);
    });

    it("RT-U05: Mermaid ブロックは除外される", () => {
      const text = "```mermaid\ngraph TD\nA-->B\nB-->C\n```";
      expect(calculateReadingTime(text)).toBe(1);
    });

    it("RT-U09: Mermaid + テキスト → Mermaid 部分は読了時間に含まれない", () => {
      const prose = "あ".repeat(400);
      const text = `${prose}\n\n\`\`\`mermaid\ngraph TD\nA-->B\nB-->C\nC-->D\n\`\`\``;
      expect(calculateReadingTime(text)).toBe(1);
    });

    it("RT-U12: 画像記法（![alt](url)）が適切に処理される", () => {
      const image = "![screenshot](https://example.com/images/very-long-filename.png)";
      const prose = "あ".repeat(400);
      const text = `${prose}\n${image}`;
      expect(calculateReadingTime(text)).toBe(2);
    });
  });

  describe("RT-AC01 最小値1分 / RT-AC05 切り上げ", () => {
    it("RT-U06: 空文字列 → 1（最小値）", () => {
      expect(calculateReadingTime("")).toBe(1);
    });

    it("RT-U10: 1文字だけ → 1", () => {
      expect(calculateReadingTime("a")).toBe(1);
    });

    it("RT-U16: 非常に長いテキスト（4000文字）→ 10", () => {
      const text = "あ".repeat(4000);
      expect(calculateReadingTime(text)).toBe(10);
    });

    it("RT-U11: 端数は切り上げ（1.1分 → 2分）", () => {
      const text = "あ".repeat(440);
      expect(calculateReadingTime(text)).toBe(2);
    });
  });

  describe("RT-AC04 Markdown 記法の除去", () => {
    it("RT-U07: 見出し記法（# など）が除去される", () => {
      const headings = Array.from({ length: 6 }, (_, i) => `${"#".repeat(i + 1)} heading`).join(
        "\n",
      );
      const prose = "あ".repeat(388);
      const text = `${headings}\n${prose}`;
      expect(calculateReadingTime(text)).toBe(1);
    });

    it("RT-U17: リンク記法（[text](url)）のテキスト部分のみカウント", () => {
      const link = "[click](https://example.com/very/long/path/to/page)";
      const prose = "あ".repeat(398);
      const text = `${prose}${link}`;
      expect(calculateReadingTime(text)).toBe(1);
    });
  });
});
