import { AI } from "@/lib/integrations/groups/ai";
import { DATABASES } from "@/lib/integrations/groups/databases";
import { FRAMEWORKS } from "@/lib/integrations/groups/frameworks";
import { LAYOUT } from "@/lib/integrations/groups/layout";
import { POPULAR } from "@/lib/integrations/groups/popular";
import { QUALITY } from "@/lib/integrations/groups/quality";
import { STATE } from "@/lib/integrations/groups/state";
import { STYLING } from "@/lib/integrations/groups/styling";
import { TECHNOLOGIES } from "@/lib/integrations/groups/technologies";
import type { Integration } from "@/lib/integrations/types";
import { docHref, OUTLINE } from "@/lib/docs/outline";

export const INTEGRATIONS: readonly Integration[] = [POPULAR, FRAMEWORKS, TECHNOLOGIES, DATABASES, STYLING, STATE, LAYOUT, AI, QUALITY].flat();

export const getIntegration = (slug: string | undefined): Integration | undefined => INTEGRATIONS.find((integration) => integration.slug === slug);

/** The address of an integration's data file. */
export const integrationData = (file: string): string => `/data/integrations/${file}`;

const OWN_PAGES = new Set(OUTLINE.find(({ slug }) => slug === "integrations")!.pages.map(({ slug }) => slug));

/** The page of the docs with an integration's demo: one of its own, or the framework's. */
export const integrationHref = (slug: string): string => (OWN_PAGES.has(slug) ? docHref("integrations", slug) : docHref("frameworks", slug === "rails" ? "ruby-on-rails" : slug));
