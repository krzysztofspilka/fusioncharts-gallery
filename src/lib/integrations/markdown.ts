import type { CodeFile } from "@/lib/chart-export";
import { getIntegration, integrationData } from "@/lib/integrations";
import { integrationCode, loadedData, sharedCode } from "@/lib/integrations/code";
import { fence, link, type MarkdownSite } from "@/lib/markdown/format";

const LANGUAGES: Record<string, string> = { ts: "ts", tsx: "tsx", gts: "ts", js: "js", json: "json", vue: "vue", svelte: "svelte", astro: "astro", css: "css", html: "html", py: "python", prisma: "prisma", php: "php", java: "java", rb: "ruby", erb: "erb", cs: "csharp", cshtml: "razor", razor: "razor" };

const codeBlocks = (files: CodeFile[]) => files.flatMap(({ name, code }) => ["", `\`${name}\`:`, "", fence(LANGUAGES[name.split(".").pop() ?? ""] ?? "text", code)]);

/** An integration's card in plain Markdown: what to install, its files, and the files they build on. */
export function integrationMarkdown(slug: string, site: MarkdownSite): string {
  const integration = getIntegration(slug);
  if (!integration) throw new Error(`No integration for "${slug}"`);
  const live = integration.kind === "live";
  const shared = sharedCode(integration);
  const data = loadedData(integration);
  return [
    "Install:",
    "",
    fence("bash", integration.install),
    ...codeBlocks(integrationCode(integration)),
    ...(shared.length > 0 ? ["", live ? "The code uses these files. Put it in a folder of its own, beside them." : "The project also holds these files.", ...codeBlocks(shared)] : []),
    ...(data.length > 0 ? ["", live ? "The page loads these from `data/integrations` on this site." : "The project loads this file.", ...codeBlocks(data)] : []),
    ...(integration.data ? ["", link("Data file", site.url(integrationData(integration.data)))] : []),
  ].join("\n");
}
