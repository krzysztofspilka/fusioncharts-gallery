import type { APIRoute, GetStaticPaths } from "astro";
import { connectorPageTwin } from "@/lib/connectors/markdown";
import { CONNECTOR_PAGES } from "@/lib/connectors/pages";
import { markdownResponse } from "@/lib/markdown/format";
import { markdownSite } from "@/lib/markdown/site";

/** The Markdown twin of each live connector page: /connectors/json.md. */
export const getStaticPaths = (() => CONNECTOR_PAGES.map((page) => ({ params: { slug: page.slug } }))) satisfies GetStaticPaths;

export const GET: APIRoute = ({ params, site }) => markdownResponse(connectorPageTwin(params.slug ?? "", markdownSite(site)));
