import { getCollection } from "astro:content";
import type { APIRoute, GetStaticPaths } from "astro";
import { generateProjectCardImage } from "../../../../lib/card-image";
import { assignProjectCodes } from "../../../../lib/projects";

export const getStaticPaths: GetStaticPaths = async () => {
  const projects = (await getCollection("projects")).filter(
    (p) => import.meta.env.DEV || !p.data.draft,
  );
  const codeMap = assignProjectCodes(projects);

  return projects.map((project) => ({
    params: { slug: project.id },
    props: {
      title: project.data.title,
      code: codeMap.get(project.id) ?? "PRJ-000",
      year: project.data.pubDate.getFullYear(),
    },
  }));
};

export const GET: APIRoute = async ({ props }) => {
  const png = await generateProjectCardImage(
    props.title as string,
    props.code as string,
    props.year as number,
  );
  return new Response(new Uint8Array(png), {
    headers: { "Content-Type": "image/png" },
  });
};
