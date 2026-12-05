import { describe, expect, it } from "vitest";
import { buildTfidfIndex } from "../tfidf";

describe("buildTfidfIndex", () => {
  describe("RP-AC07 TF-IDF 類似度の基本性質", () => {
    it("RP-U07: 空配列でも安全に動き、類似度 0 を返す", () => {
      const idx = buildTfidfIndex([]);
      expect(idx.getSimilarity("any", "other")).toBe(0);
    });

    it("RP-U08: 単一ドキュメントでは他IDとの類似度は 0", () => {
      const idx = buildTfidfIndex([{ id: "a", text: "hello world from typescript" }]);
      expect(idx.getSimilarity("a", "b")).toBe(0);
    });

    it("RP-U09: 同一テキストの異なるIDは類似度 1 を返す", () => {
      const idx = buildTfidfIndex([
        { id: "a", text: "astro tailwind biome" },
        { id: "b", text: "astro tailwind biome" },
        // IDF の関係で「他に区別語のあるドキュメント」が必要
        { id: "c", text: "totally different content x y z" },
      ]);
      expect(idx.getSimilarity("a", "b")).toBeCloseTo(1, 5);
    });

    it("RP-U10: 同じIDの比較は 1 を返す", () => {
      const idx = buildTfidfIndex([{ id: "x", text: "lorem ipsum" }]);
      expect(idx.getSimilarity("x", "x")).toBe(1);
    });

    it("RP-U11: 無関係なテキストは類似度 0 に近い", () => {
      const idx = buildTfidfIndex([
        { id: "a", text: "astro tailwind biome typescript" },
        { id: "b", text: "完全に別の内容 文字列 トークン" },
      ]);
      expect(idx.getSimilarity("a", "b")).toBeLessThan(0.1);
    });

    it("RP-U12: 対称性 getSimilarity(a, b) === getSimilarity(b, a)", () => {
      const idx = buildTfidfIndex([
        { id: "a", text: "astro is a static site generator" },
        { id: "b", text: "astro builds static html with mdx support" },
        { id: "c", text: "vue is a reactive framework" },
      ]);
      expect(idx.getSimilarity("a", "b")).toBe(idx.getSimilarity("b", "a"));
    });
  });

  describe("RP-AC08 CJK バイグラムによる日本語類似性", () => {
    it("RP-U13: CJK 2文字 bigram で日本語の類似性を検出する", () => {
      const idx = buildTfidfIndex([
        { id: "a", text: "アクセシビリティとパフォーマンスの両立" },
        { id: "b", text: "アクセシビリティとパフォーマンスの設計" },
        { id: "c", text: "全く異なる内容 ABCD EFGH" },
      ]);
      expect(idx.getSimilarity("a", "b")).toBeGreaterThan(idx.getSimilarity("a", "c"));
    });
  });
});
