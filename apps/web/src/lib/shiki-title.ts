import type { ShikiTransformer } from "shiki";

/**
 * Shiki transformer: code block title / filename
 *
 * Usage in Markdown:
 *   ```ts title="app.ts"
 *   const x = 1;
 *   ```
 *
 * Adds `data-title` attribute to <pre>, rendered via CSS ::before.
 */
export function transformerTitle(): ShikiTransformer {
  return {
    name: "title",
    pre(node) {
      const meta = this.options.meta?.__raw;
      if (!meta) return;

      const match = meta.match(/title\s*=\s*"([^"]+)"/);
      if (match) {
        node.properties["data-title"] = match[1];
      }
    },
  };
}
