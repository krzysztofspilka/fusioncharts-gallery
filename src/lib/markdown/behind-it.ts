import { chartHref, getChart } from "@/lib/catalog";
import { inline, section, twinLink, type MarkdownSite } from "@/lib/markdown/format";

/** The charts behind a dashboard or a map example: why the library fits, then each part with a link to its chart. */
export function behindIt({ fit, elements }: { fit?: string; elements: readonly { name: string; text: string; chart?: string }[] }, site: MarkdownSite): string[] {
  const lines = elements.map(({ name, text, chart }) => {
    const meta = chart ? getChart(chart) : undefined;
    return `- **${inline(name)}**${meta ? ` (${twinLink(meta.title, chartHref(meta), site)})` : ""}: ${text}`;
  });
  return section("The charts behind it", ...(fit ? [fit, ""] : []), ...lines);
}
