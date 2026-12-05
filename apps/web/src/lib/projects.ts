import type { CollectionEntry } from "astro:content";

/**
 * プロジェクトに「PRJ-NNN」の連番を割り当てる。
 * pubDate 昇順で並べて、最古を PRJ-001 とする決定論的な計算。
 */
export function assignProjectCodes<T extends CollectionEntry<"projects">>(
  projects: T[],
): Map<string, string> {
  const sorted = [...projects].sort((a, b) => a.data.pubDate.valueOf() - b.data.pubDate.valueOf());
  const map = new Map<string, string>();
  sorted.forEach((p, i) => {
    map.set(p.id, `PRJ-${String(i + 1).padStart(3, "0")}`);
  });
  return map;
}
