import { apiUrl, docsUrl, getChart, mapAlias, type ChartMeta } from "@/lib/catalog";
import { buildDemo } from "@/lib/builders";
import { DOCS_URL } from "@/lib/site";
import type { ChartMode } from "@/lib/skins";
import { body, htmlFile, model, promptFile, snippetFiles, sourceInstallSteps, type CodeFile, type Framework, type InstallStep, type PkgManager, type SnippetSource } from "@/lib/snippet-files";

export { openInCodePen, openInStackBlitz, snippetFiles, sourceInstallSteps, sourcePrompt } from "@/lib/snippet-files";
export type { CodeFile, Framework, InstallStep, PkgManager, SnippetSource } from "@/lib/snippet-files";

/** The demos of the catalog as code, by their slug. `snippet-files` does the writing. */
function sourceFor(meta: ChartMeta, mode: ChartMode, seed: number): SnippetSource | null {
  const demo = buildDemo(meta.slug, mode, seed);
  if (!demo) return null;
  const { config, source } = demo;
  const links = { api: apiUrl(meta), docs: docsUrl(meta, DOCS_URL) };
  return { title: meta.title, type: meta.type, packs: meta.packs, map: mapAlias(meta), config, source, links, drawn: Boolean(meta.custom && !meta.builtFrom) };
}

/**
 * The AI prompt for a demo, in Markdown: what the "AI prompt" tab shows. Pure, so it also runs at build time in Node.
 * `sourcePrompt` does the same for a chart source built elsewhere, such as a live map example.
 */
export function aiPromptFor(slug: string, mode: ChartMode, seed = 0): string {
  const meta = getChart(slug);
  const src = meta && sourceFor(meta, mode, seed);
  return src ? promptFile(model(src)) : "";
}

export function codeFiles(slug: string, mode: ChartMode, framework: Framework, seed = 0): CodeFile[] {
  const meta = getChart(slug);
  const src = meta && sourceFor(meta, mode, seed);
  return src ? snippetFiles(src, framework) : [];
}

/** The code that builds a demo's dataSource, before any fetching or rendering: for tests that run it with the packages. */
export function snippetBody(slug: string, mode: ChartMode, seed = 0): string {
  const meta = getChart(slug);
  const src = meta && sourceFor(meta, mode, seed);
  return src ? body(model(src), false) : "";
}

export function standaloneHtml(slug: string, mode: ChartMode, seed = 0): string {
  const meta = getChart(slug);
  const src = meta && sourceFor(meta, mode, seed);
  return src ? htmlFile(model(src)) : "";
}

export function installSteps(slug: string, pm: PkgManager, mode: ChartMode = "light"): InstallStep[] {
  const meta = getChart(slug);
  const src = meta && sourceFor(meta, mode, 0);
  return src ? sourceInstallSteps(src, pm) : [];
}

export function chartSource(slug: string, mode: ChartMode, seed = 0): SnippetSource | null {
  const meta = getChart(slug);
  return meta ? sourceFor(meta, mode, seed) : null;
}
