import type { APIRoute } from "astro";
import { markdownResponse } from "@/lib/markdown/format";
import { markdownSite } from "@/lib/markdown/site";
import { ROUTES } from "@/lib/routes";
import { WEBSITE_TWINS } from "@/lib/website/twin";

/** The Markdown twin of every website page, such as /enterprise/security.md. The home page has /index.md. */
export const getStaticPaths = () => Object.entries(WEBSITE_TWINS).filter(([path]) => path !== ROUTES.home).map(([path, twin]) => ({ params: { website: path.slice(1) }, props: { twin } }));

export const GET: APIRoute = ({ site, props }) => markdownResponse(props.twin(markdownSite(site)));
