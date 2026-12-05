import type { Element, Root } from "hast";

/**
 * Rehype plugin: alt が空の img 要素にファイル名から alt テキストを生成する。
 * 例: "dashboard-overview.png" → "dashboard overview"
 */
export function rehypeAutoAlt() {
  function walk(node: Root | Element) {
    if ("children" in node) {
      for (const child of node.children) {
        if (child.type === "element") {
          if (child.tagName === "img") {
            const props = child.properties;
            if (
              props &&
              (!props.alt || (typeof props.alt === "string" && props.alt.trim() === ""))
            ) {
              const src = typeof props.src === "string" ? props.src : "";
              if (src) {
                const filename = src.split("/").pop() ?? "";
                const basename = filename.replace(/\.[^.]+$/, "");
                props.alt = basename.replaceAll(/[-_]+/g, " ");
              }
            }
          }
          walk(child);
        }
      }
    }
  }

  return (tree: Root) => {
    walk(tree);
  };
}
