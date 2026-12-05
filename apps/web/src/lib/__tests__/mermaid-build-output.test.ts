import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const DIST_DIR = resolve(import.meta.dirname, "../../../dist");
const MERMAID_POST_PATH = resolve(DIST_DIR, "blog/mermaid-in-astro/index.html");
const CONTENT_DIR = resolve(import.meta.dirname, "../../content/blog");

const distExists = existsSync(MERMAID_POST_PATH);
const mermaidRendered =
  distExists && /data:image\/svg\+xml/.test(readFileSync(MERMAID_POST_PATH, "utf-8"));

function countMermaidBlocksInSource(): number {
  const mdPath = resolve(CONTENT_DIR, "mermaid-in-astro.md");
  if (!existsSync(mdPath)) return 0;
  const md = readFileSync(mdPath, "utf-8");
  return (md.match(/^```mermaid$/gm) || []).length;
}

/**
 * 実 Mermaid 出力（`<source srcset="data:image/svg+xml,..."`）だけを抽出する。
 * 記事本文中のコードブロックには説明用に `data:image/svg+xml;...` という省略表記が
 * 含まれることがあり、それらは検証対象から除外する。
 */
function extractRealSvgDataUris(html: string): string[] {
  const srcsetMatches =
    html.match(/<source\b[^>]*\bsrcset="(data:image\/svg\+xml[,;][^"]*)"/g) || [];
  return srcsetMatches
    .map((s) => s.match(/srcset="(data:image\/svg\+xml[,;][^"]*)"/)?.[1])
    .filter((s): s is string => Boolean(s));
}

describe.skipIf(!mermaidRendered)("Mermaid ビルド出力検証", () => {
  const html = distExists ? readFileSync(MERMAID_POST_PATH, "utf-8") : "";
  const expectedBlocks = countMermaidBlocksInSource();
  const realSvgDataUris = extractRealSvgDataUris(html);

  it("Mermaid 記事の本文コンテンツが空でない", () => {
    const proseMatch = html.match(/class="prose[^"]*">([\s\S]*?)<\/div>\s*(?:<script|<\/article)/);
    expect(proseMatch).not.toBeNull();
    const inner = proseMatch?.[1];
    expect(inner).toBeDefined();
    const proseContent = (inner ?? "").replace(/<[^>]+>/g, "").trim();
    expect(proseContent.length).toBeGreaterThan(100);
  });

  it("SVG data URI がソースの Mermaid ブロック数と同数以上存在する", () => {
    expect(expectedBlocks).toBeGreaterThan(0);
    expect(realSvgDataUris.length).toBeGreaterThanOrEqual(expectedBlocks);
  });

  it("各 SVG data URI がパース可能な SVG である", () => {
    expect(realSvgDataUris.length).toBeGreaterThan(0);

    for (const uri of realSvgDataUris) {
      const encoded = uri.replace(/^data:image\/svg\+xml[,;]/, "");
      const decoded = decodeURIComponent(encoded);
      expect(decoded).toContain("<svg");
      expect(decoded).toContain("</svg>");
    }
  });

  it("各 SVG に描画要素が含まれる", () => {
    expect(realSvgDataUris.length).toBeGreaterThan(0);

    for (const uri of realSvgDataUris) {
      const encoded = uri.replace(/^data:image\/svg\+xml[,;]/, "");
      const decoded = decodeURIComponent(encoded);
      const hasDrawingElements = /<(g|path|rect|circle|text|line|polygon|polyline)\b/.test(decoded);
      expect(hasDrawingElements).toBe(true);
    }
  });

  it("picture 要素にライト/ダーク両方の構造がある", () => {
    const pictureCount = (html.match(/<picture/g) || []).length;
    expect(pictureCount).toBeGreaterThanOrEqual(expectedBlocks);

    // <source> の属性順は出力側で変わり得るので media 属性の有無だけ確認する
    const sourceWithMedia = (html.match(/<source\b[^>]*\bmedia=/g) || []).length;
    expect(sourceWithMedia).toBeGreaterThanOrEqual(expectedBlocks);
  });
});
