import type { CollectionEntry } from "astro:content";
import { describe, expect, it } from "vitest";
import { getRelatedPosts } from "../related-posts";

function post(
  id: string,
  opts: { tags?: string[]; category?: "tech" | "note"; pub?: string },
): CollectionEntry<"blog"> {
  return {
    id,
    body: "",
    collection: "blog",
    data: {
      title: id,
      description: id,
      pubDate: new Date(opts.pub ?? "2025-01-01"),
      tags: opts.tags ?? [],
      category: opts.category ?? "tech",
      draft: false,
      noindex: false,
    },
  } as unknown as CollectionEntry<"blog">;
}

describe("getRelatedPosts", () => {
  describe("RP-AC01 空入力", () => {
    it("RP-U01: 空 allPosts なら空配列", () => {
      const current = post("a", { tags: ["x"] });
      expect(getRelatedPosts({ currentPost: current, allPosts: [] })).toEqual([]);
    });
  });

  describe("RP-AC02 自己除外", () => {
    it("RP-U02: 自分自身は除外する", () => {
      const current = post("a", { tags: ["foo"] });
      const result = getRelatedPosts({ currentPost: current, allPosts: [current] });
      expect(result).toEqual([]);
    });
  });

  describe("RP-AC03 共通タグ数でのスコアリング", () => {
    it("RP-U03: 共通タグが多い記事ほど上位", () => {
      const current = post("current", { tags: ["a", "b", "c"] });
      const all = [
        current,
        post("p1", { tags: ["a"] }), // 1 共通
        post("p2", { tags: ["a", "b"] }), // 2 共通
        post("p3", { tags: ["x"] }), // 0 共通
        post("p4", { tags: ["a", "b", "c"] }), // 3 共通
      ];
      const result = getRelatedPosts({ currentPost: current, allPosts: all });
      expect(result.map((p) => p.id)).toEqual(["p4", "p2", "p1"]);
    });
  });

  describe("RP-AC04 maxCount 制限", () => {
    it("RP-U04: maxCount を尊重する", () => {
      const current = post("c", { tags: ["x"] });
      const all = Array.from({ length: 5 }, (_, i) => post(`p${i}`, { tags: ["x"] }));
      const result = getRelatedPosts({
        currentPost: current,
        allPosts: [current, ...all],
        maxCount: 2,
      });
      expect(result).toHaveLength(2);
    });
  });

  describe("RP-AC05 スコア 0 のフィルタ", () => {
    it("RP-U05: スコア 0 の記事はフィルタされる (タグ無し・カテゴリ違い)", () => {
      const current = post("c", { tags: ["a"], category: "tech" });
      const all = [
        current,
        post("p1", { tags: [], category: "note" }), // 共通要素ゼロ
      ];
      expect(getRelatedPosts({ currentPost: current, allPosts: all })).toEqual([]);
    });
  });

  describe("RP-AC06 同点時の公開日タイブレーク", () => {
    it("RP-U06: 同点なら新しい記事が上位", () => {
      const current = post("c", { tags: ["a"] });
      const older = post("older", { tags: ["a"], pub: "2024-01-01" });
      const newer = post("newer", { tags: ["a"], pub: "2025-06-01" });
      const result = getRelatedPosts({ currentPost: current, allPosts: [current, older, newer] });
      expect(result[0]?.id).toBe("newer");
    });
  });
});
