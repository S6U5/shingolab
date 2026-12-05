import type { CollectionEntry } from "astro:content";
import type { TfidfIndex } from "./tfidf";

interface ScoringWeights {
  tagMatch: number;
  categoryMatch: number;
  contentSimilarity: number;
}

interface Options {
  currentPost: CollectionEntry<"blog">;
  allPosts: CollectionEntry<"blog">[];
  maxCount?: number;
  weights?: Partial<ScoringWeights>;
  tfidfIndex?: TfidfIndex;
}

const DEFAULT_WEIGHTS: ScoringWeights = {
  tagMatch: 1,
  categoryMatch: 0.5,
  contentSimilarity: 2,
};

export function getRelatedPosts({
  currentPost,
  allPosts,
  maxCount = 3,
  weights: userWeights,
  tfidfIndex,
}: Options): CollectionEntry<"blog">[] {
  const weights = { ...DEFAULT_WEIGHTS, ...userWeights };
  const currentTags = new Set(currentPost.data.tags);

  return allPosts
    .filter((p) => p.id !== currentPost.id)
    .map((post) => {
      const commonTags = post.data.tags.filter((t) => currentTags.has(t)).length;
      const sameCategory = post.data.category === currentPost.data.category ? 1 : 0;
      const similarity = tfidfIndex?.getSimilarity(currentPost.id, post.id) ?? 0;
      const score =
        commonTags * weights.tagMatch +
        sameCategory * weights.categoryMatch +
        similarity * weights.contentSimilarity;
      return { post, score };
    })
    .filter((entry) => entry.score > 0)
    .sort(
      (a, b) => b.score - a.score || b.post.data.pubDate.getTime() - a.post.data.pubDate.getTime(),
    )
    .slice(0, maxCount)
    .map((entry) => entry.post);
}
