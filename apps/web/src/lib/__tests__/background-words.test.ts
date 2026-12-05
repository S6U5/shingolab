import { describe, expect, it } from "vitest";
import { type BackgroundWordSource, extractBackgroundWords } from "../background-words";

const post = (body: string): BackgroundWordSource => ({ body });

describe("extractBackgroundWords", () => {
  it("ラテン語・カタカナ語・漢語をそれぞれ語として拾う", () => {
    const words = extractBackgroundWords([
      post("Astro でビルドする。ダークモードにも対応した静的サイト。"),
    ]);

    expect(words).toContain("Astro");
    expect(words).toContain("ダークモード");
    expect(words).toContain("静的");
  });

  it("出現回数の多い語ほど前に並ぶ", () => {
    const words = extractBackgroundWords([post("Mermaid Mermaid Mermaid rehype")]);

    expect(words.indexOf("Mermaid")).toBeLessThan(words.indexOf("rehype"));
  });

  it("大小の違う同じ語はまとめ、大文字を含む表記で返す", () => {
    const words = extractBackgroundWords([post("astro は速い。Astro を使う。")]);

    expect(words.filter((w) => w.toLowerCase() === "astro")).toEqual(["Astro"]);
  });

  it("バージョン片は語として返さない", () => {
    const words = extractBackgroundWords([post("Tailwind v4 の h2 を使う")]);

    expect(words).toContain("Tailwind");
    expect(words).not.toContain("v4");
    expect(words).not.toContain("h2");
  });

  it("コードブロックと URL は語の供給源にしない", () => {
    const words = extractBackgroundWords([
      post("```js\nconst zzzcode = 1;\n```\n\nhttps://example.com/zzzpath"),
    ]);

    expect(words).not.toContain("zzzcode");
    expect(words).not.toContain("zzzpath");
    expect(words).not.toContain("example");
  });

  it("中身を表さない語は落とす", () => {
    const words = extractBackgroundWords([post("この場合は以下の方法で対応する。")]);

    expect(words).not.toContain("場合");
    expect(words).not.toContain("以下");
    expect(words).not.toContain("方法");
  });

  it("縦組みに載らない長い語は返さない", () => {
    const words = extractBackgroundWords([post("ABCDEFGHIJKLMNOPQRSTU を書く")]);

    expect(words).not.toContain("ABCDEFGHIJKLMNOPQRSTU");
  });

  it("limit を超えて返さない", () => {
    const body = Array.from({ length: 50 }, (_, i) => `Word${i}`).join(" ");
    expect(extractBackgroundWords([post(body)], 5)).toHaveLength(5);
  });

  it("frontmatter は見ない（タグやタイトルは語の供給源にしない）", () => {
    const words = extractBackgroundWords([
      {
        body: "地の文に Mermaid と書く",
        data: { title: "Playwright の記事", tags: ["astro"] },
      } as BackgroundWordSource,
    ]);

    expect(words).toContain("Mermaid");
    expect(words).not.toContain("Playwright");
    expect(words).not.toContain("astro");
  });

  it("記事が無くても落ちない", () => {
    expect(extractBackgroundWords([])).toEqual([]);
  });
});
