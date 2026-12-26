import type { APIRoute } from "astro";
import { docTwin } from "@/lib/docs/markdown";
import { DOCS_ROOT } from "@/lib/docs/outline";
import { DOC_PATHS } from "@/lib/docs/paths";
import { markdownResponse } from "@/lib/markdown/format";
import { markdownSite } from "@/lib/markdown/site";

/** The Markdown twin of every docs page, such as /docs/getting-started/quick-start.md. */
export const getStaticPaths = () => DOC_PATHS.filter((path) => path !== DOCS_ROOT).map((path) => ({ params: { page: path.slice(DOCS_ROOT.length + 1) } }));

export const GET: APIRoute = ({ params, site }) => {
  const text = docTwin(`${DOCS_ROOT}/${params.page}`, markdownSite(site));
  if (text === null) throw new Error(`No docs page for "${params.page}"`);
  return markdownResponse(text);
};
