import type { CodeFile } from "@/lib/chart-export";
import { aboutSections, fence, inline, itemLine, link, section, table, twin, twinLink, type MarkdownSite } from "@/lib/markdown/format";
import { getIntegration, INTEGRATION_GROUPS, INTEGRATIONS, INTEGRATIONS_DESCRIPTION, INTEGRATIONS_TAGLINE, INTEGRATIONS_TITLE, integrationData, integrationDescription, integrationHref, integrationTitle } from "@/lib/integrations";
import { integrationAbout } from "@/lib/integrations/about";
import { integrationCode, loadedData, sharedCode } from "@/lib/integrations/code";
import { PLAYGROUNDS, PLAYGROUNDS_TAGLINE, PLAYGROUNDS_TITLE } from "@/lib/integrations/playgrounds";
import { ROUTES } from "@/lib/routes";

/** The Markdown twins of the Integrations section: the catalog, and each integration with its code. */

export function integrationsTwin(site: MarkdownSite): string {
  return twin(
    { title: INTEGRATIONS_TITLE, description: INTEGRATIONS_DESCRIPTION, path: ROUTES.integrations, type: "landing" },
    site,
    [`${INTEGRATIONS_TAGLINE}.`, "", `- Live page: ${link(INTEGRATIONS_TITLE, site.url(ROUTES.integrations))}`],
    [
      section(
        PLAYGROUNDS_TITLE,
        `${PLAYGROUNDS_TAGLINE}. Every one opens the same example, and the buttons are on the live page.`,
        "",
        ...PLAYGROUNDS.map(({ name }) => `- ${name}`),
      ),
      ...INTEGRATION_GROUPS.map((group) =>
        section(
          group.title,
          table(
            ["Integration", "What it shows"],
            group.items.map((integration) => [twinLink(integration.name, integrationHref(integration.slug), site), inline(integration.line)]),
          ),
        ),
      ),
    ],
  );
}

const LANGUAGES: Record<string, string> = { ts: "ts", tsx: "tsx", gts: "ts", js: "js", json: "json", vue: "vue", svelte: "svelte", astro: "astro", css: "css", html: "html", py: "python", prisma: "prisma", php: "php", java: "java", rb: "ruby", erb: "erb", cs: "csharp", cshtml: "razor", razor: "razor" };

const codeBlocks = (files: CodeFile[]) => files.flatMap(({ name, code }) => ["", `\`${name}\`:`, "", fence(LANGUAGES[name.split(".").pop() ?? ""] ?? "text", code)]);

export function integrationTwin(slug: string, site: MarkdownSite): string {
  const integration = getIntegration(slug);
  if (!integration) throw new Error(`No integration for "${slug}"`);
  const title = integrationTitle(integration);
  const path = integrationHref(slug);
  const shared = sharedCode(integration);
  const data = loadedData(integration);
  return twin(
    { title, description: integrationDescription(integration), path, type: "landing" },
    site,
    [`${integration.line}.`, ...(integration.note ? ["", integration.note] : []), "", `- Live page: ${link(title, site.url(path))}`, `- ${link("Read docs", integration.docs)}`, ...(integration.data ? [`- ${link("Data file", site.url(integrationData(integration.data)))}`] : [])],
    [
      ...aboutSections(integrationAbout(slug), integration.steps),
      section(
        "Code",
        fence("bash", integration.install),
        ...codeBlocks(integrationCode(integration)),
      ),
      ...(shared.length > 0 ? [section("Shared files", integration.kind === "live" ? "The code above uses these files. Put it in a folder of its own, beside them." : "The project also holds these files.", ...codeBlocks(shared))] : []),
      ...(data.length > 0 ? [section("Data files", integration.kind === "live" ? "The page loads these from `data/integrations` on this site." : "The project loads this file.", ...codeBlocks(data))] : []),
      section("More integrations", ...INTEGRATIONS.filter((other) => other.slug !== slug).map((other) => itemLine(other.name, other.line, integrationHref(other.slug), site))),
    ],
  );
}

/** Every twin of the section by its page's path, for the registry in `lib/markdown`. */
export const INTEGRATION_TWINS: Record<string, (site: MarkdownSite) => string> = Object.fromEntries([
  [ROUTES.integrations, integrationsTwin],
  ...INTEGRATIONS.map((integration) => [integrationHref(integration.slug), (site: MarkdownSite) => integrationTwin(integration.slug, site)]),
]);
