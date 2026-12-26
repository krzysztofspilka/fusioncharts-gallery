import { AI } from "@/lib/integrations/groups/ai";
import { DATABASES } from "@/lib/integrations/groups/databases";
import { FRAMEWORKS } from "@/lib/integrations/groups/frameworks";
import { LAYOUT } from "@/lib/integrations/groups/layout";
import { POPULAR } from "@/lib/integrations/groups/popular";
import { QUALITY } from "@/lib/integrations/groups/quality";
import { STATE } from "@/lib/integrations/groups/state";
import { STYLING } from "@/lib/integrations/groups/styling";
import { TECHNOLOGIES } from "@/lib/integrations/groups/technologies";
import type { Integration, IntegrationGroup } from "@/lib/integrations/types";
import { neighboursIn, type Neighbour } from "@/lib/neighbours";
import { ROUTES } from "@/lib/routes";

/** The page's words, shared by the page, its Markdown twin and the files for AI. */
export const INTEGRATIONS_TITLE = "Integrations";
export const INTEGRATIONS_TAGLINE = "FusionCharts with the tools you already use";
export const INTEGRATIONS_DESCRIPTION = `${INTEGRATIONS_TAGLINE}.`;

/** Every group in page order. */
export const INTEGRATION_GROUPS: readonly IntegrationGroup[] = [POPULAR, FRAMEWORKS, TECHNOLOGIES, DATABASES, STYLING, STATE, LAYOUT, AI, QUALITY];

export const INTEGRATIONS: readonly Integration[] = INTEGRATION_GROUPS.flatMap((group) => group.items);

export const getIntegration = (slug: string | undefined): Integration | undefined => INTEGRATIONS.find((integration) => integration.slug === slug);

export const integrationHref = (slug: string): string => `${ROUTES.integrations}/${slug}`;

/** The address of an integration's data file. */
export const integrationData = (file: string): string => `/data/integrations/${file}`;

/** The address of every page of the section after the first. */
export const INTEGRATION_PATHS: readonly string[] = INTEGRATIONS.map((integration) => integrationHref(integration.slug));

/** A tool's page is titled by the pair. */
export const integrationTitle = (integration: Integration): string => `FusionCharts with ${integration.name}`;

export const integrationDescription = (integration: Integration): string => `${integration.line}. A live demo with its code.`;

export function integrationNeighbours(slug: string): { prev?: Neighbour; next?: Neighbour } {
  return neighboursIn([...INTEGRATIONS], INTEGRATIONS.findIndex((integration) => integration.slug === slug), (integration) => ({ href: integrationHref(integration.slug), title: integration.name }));
}
