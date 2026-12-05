import { getCollection } from "astro:content";
import type { APIRoute, GetStaticPaths } from "astro";
import { generateOgImage } from "../../lib/og-image";

export const getStaticPaths: GetStaticPaths = async () => {
  const blogPosts = (await getCollection("blog")).filter(
    (post) => import.meta.env.DEV || !post.data.draft,
  );
  const projects = (await getCollection("projects")).filter(
    (p) => import.meta.env.DEV || !p.data.draft,
  );

  const paths = [
    { params: { slug: "default" }, props: { title: "ShingoLab" } },
    ...blogPosts.map((post) => ({
      params: { slug: `blog/${post.id}` },
      props: { title: post.data.title },
    })),
    ...projects.map((project) => ({
      params: { slug: `projects/${project.id}` },
      props: { title: project.data.title },
    })),
  ];

  return paths;
};

export const GET: APIRoute = async ({ props }) => {
  const png = await generateOgImage(props.title as string);
  return new Response(new Uint8Array(png), {
    headers: { "Content-Type": "image/png" },
  });
};
