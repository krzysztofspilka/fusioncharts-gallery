import type { APIRoute, GetStaticPaths } from "astro";
import { markdownResponse } from "@/lib/markdown/format";
import { markdownSite } from "@/lib/markdown/site";
import { INTEGRATIONS } from "@/lib/integrations";
import { integrationTwin } from "@/lib/integrations/markdown";

/** The Markdown twin of each integration: /integrations/zustand.md. */
export const getStaticPaths = (() => INTEGRATIONS.map((integration) => ({ params: { slug: integration.slug } }))) satisfies GetStaticPaths;

export const GET: APIRoute = ({ params, site }) => markdownResponse(integrationTwin(params.slug ?? "", markdownSite(site)));
