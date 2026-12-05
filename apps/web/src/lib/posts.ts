import { type CollectionEntry, getCollection } from "astro:content";

const isDev = import.meta.env.DEV;

function byPubDateDesc<T extends { data: { pubDate: Date } }>(a: T, b: T): number {
  return b.data.pubDate.valueOf() - a.data.pubDate.valueOf();
}

export async function listPublishedPosts(): Promise<CollectionEntry<"blog">[]> {
  const posts = await getCollection("blog");
  return posts.filter((p) => isDev || !p.data.draft).sort(byPubDateDesc);
}

export async function listIndexablePosts(): Promise<CollectionEntry<"blog">[]> {
  const posts = await getCollection("blog");
  return posts.filter((p) => (isDev || !p.data.draft) && !p.data.noindex).sort(byPubDateDesc);
}

export async function listPublishedProjects(): Promise<CollectionEntry<"projects">[]> {
  const projects = await getCollection("projects");
  return projects.filter((p) => isDev || !p.data.draft).sort(byPubDateDesc);
}

export async function collectNoindexPaths(): Promise<Set<string>> {
  const paths = new Set<string>();
  for (const post of await getCollection("blog")) {
    if (post.data.noindex) paths.add(`/blog/${post.id}/`);
  }
  for (const project of await getCollection("projects")) {
    if (project.data.noindex) paths.add(`/projects/${project.id}/`);
  }
  return paths;
}
