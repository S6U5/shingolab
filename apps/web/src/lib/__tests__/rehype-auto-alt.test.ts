import type { Root } from "hast";
import { describe, expect, it } from "vitest";
import { rehypeAutoAlt } from "../rehype-auto-alt";

function img(src: string, alt?: string): Root {
  return {
    type: "root",
    children: [
      {
        type: "element",
        tagName: "img",
        properties: { src, ...(alt !== undefined ? { alt } : {}) },
        children: [],
      },
    ],
  };
}

describe("rehypeAutoAlt", () => {
  const transform = rehypeAutoAlt();

  it("alt が無ければファイル名から生成", () => {
    const tree = img("/attachments/dashboard-overview.png");
    transform(tree);
    const el = tree.children[0];
    expect(el?.type).toBe("element");
    if (el?.type === "element") {
      expect(el.properties?.alt).toBe("dashboard overview");
    }
  });

  it("alt が空文字なら上書き", () => {
    const tree = img("/x/component-catalog.webp", "");
    transform(tree);
    const el = tree.children[0];
    if (el?.type === "element") {
      expect(el.properties?.alt).toBe("component catalog");
    }
  });

  it("alt が既にあれば上書きしない", () => {
    const tree = img("/x/whatever.png", "意味のある説明");
    transform(tree);
    const el = tree.children[0];
    if (el?.type === "element") {
      expect(el.properties?.alt).toBe("意味のある説明");
    }
  });

  it("拡張子と _ - のセパレータを除いて単語化", () => {
    const tree = img("/some/path/my_complex_name.jpg");
    transform(tree);
    const el = tree.children[0];
    if (el?.type === "element") {
      expect(el.properties?.alt).toBe("my complex name");
    }
  });

  it("ネストした要素も再帰的に処理する", () => {
    const tree: Root = {
      type: "root",
      children: [
        {
          type: "element",
          tagName: "figure",
          properties: {},
          children: [
            {
              type: "element",
              tagName: "img",
              properties: { src: "/x/nested-image.png" },
              children: [],
            },
          ],
        },
      ],
    };
    transform(tree);
    const figure = tree.children[0];
    if (figure?.type === "element" && figure.children[0]?.type === "element") {
      expect(figure.children[0].properties?.alt).toBe("nested image");
    }
  });
});
