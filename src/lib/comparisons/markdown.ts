import { DESCRIPTIONS } from "@/lib/discovery/descriptions";
import { FUSIONCHARTS, KINDS, LIBRARIES, RIVALS, getLibrary, rivalsOf } from "@/lib/comparisons";
import { COMPARISON_DEMOS } from "@/lib/comparisons/demos";
import {
  COMPARISONS_TAGLINE,
  COMPARISONS_TITLE,
  comparisonDescription,
  comparisonsDescription,
  comparisonTitle,
  sourcesOf,
} from "@/lib/comparisons/pages";
import { siteOf } from "@/lib/comparisons/links";
import { DYNAMIC_PITCH, DYNAMIC_TAGLINE, DYNAMIC_TITLE } from "@/lib/comparisons/dynamic";
import { DYNAMIC_PATH, comparisonHref } from "@/lib/comparisons/paths";
import { ROW_GROUPS, rowsOf } from "@/lib/comparisons/rows";
import type { Fact, Library } from "@/lib/comparisons/types";
import { WIDGET_DATA, WIDGET_SOURCE, widgetOf } from "@/lib/comparisons/widgets";
import { fence, heading, inline, itemLine, link, section, sentence, table, twin, twinLink, type MarkdownSite } from "@/lib/markdown/format";
import { ROUTES } from "@/lib/routes";

/** The Markdown twins of the Comparisons section: the overview, Dynamic Comparison and each library's comparison. */

const TRADEMARKS = "Product names and logos are trademarks of their owners.";

/** A table cell: the short answer, its note, and a link to the first page that confirms it. */
function factCell(fact: Fact | undefined): string {
  if (!fact) return "Not checked yet";
  const [source] = fact.sources;
  return [sentence(inline(fact.value)), fact.note ? inline(sentence(fact.note)) : "", source ? link(siteOf(source.url), source.url) : ""].filter(Boolean).join(" ");
}

/** What a fence calls the language of a code file: `.ts.txt` is TypeScript that the site itself doesn't compile. */
const languageOf = (file: string): string => file.replace(/\.txt$/, "").split(".").pop() ?? "";

/** The overview: Dynamic Comparison, then a link to each comparison, commercial libraries first. */
export function comparisonsTwin(site: MarkdownSite): string {
  return twin(
    { title: COMPARISONS_TITLE, description: comparisonsDescription(), path: ROUTES.comparisons, type: "landing" },
    site,
    [`${COMPARISONS_TAGLINE}.`, "", `- Live page: ${link(COMPARISONS_TITLE, site.url(ROUTES.comparisons))}`, `- ${TRADEMARKS}`],
    [
      section(DYNAMIC_TITLE, `${DYNAMIC_PITCH} ${twinLink("Every library's facts in one place", DYNAMIC_PATH, site)}.`),
      ...KINDS.map(({ kind, label }) =>
        section(label, ...rivalsOf(kind).map((library) => itemLine(comparisonTitle(library), library.tagline, comparisonHref(library.slug), site))),
      ),
    ],
  );
}

/**
 * Dynamic Comparison's twin: every library's short answers, one table per group of rows, with the libraries down the side, as
 * an agent reading it would want them all at once rather than a few picked.
 */
export function dynamicTwin(site: MarkdownSite): string {
  return twin(
    { title: DYNAMIC_TITLE, description: DESCRIPTIONS[DYNAMIC_PATH], path: DYNAMIC_PATH, type: "landing" },
    site,
    [
      `${DYNAMIC_TAGLINE}.`,
      "",
      `On the live page you pick the libraries. Here every one is listed, with its short answers; each comparison page has the notes and sources.`,
      "",
      `- Live page: ${link(DYNAMIC_TITLE, site.url(DYNAMIC_PATH))}`,
      `- ${TRADEMARKS}`,
    ],
    ROW_GROUPS.map((group) =>
      section(
        group.label,
        table(
          ["Library", ...rowsOf(group.key).map((row) => inline(row.label))],
          LIBRARIES.map((library) => [
            library.slug === FUSIONCHARTS?.slug ? `**${inline(library.name)}**` : twinLink(library.name, comparisonHref(library.slug), site),
            ...rowsOf(group.key).map((row) => inline(library.facts[row.key]?.value ?? "")),
          ]),
        ),
      ),
    ),
  );
}

/** One comparison: FusionCharts and the library side by side, where each is strongest, and every source. */
export function comparisonTwin(slug: string, site: MarkdownSite): string {
  const library = getLibrary(slug);
  if (!library || !FUSIONCHARTS || slug === FUSIONCHARTS.slug) throw new Error(`No comparison for "${slug}"`);
  const fc: Library = FUSIONCHARTS;
  const path = comparisonHref(slug);
  const title = comparisonTitle(library);
  const sources = [...new Map([...sourcesOf(fc), ...sourcesOf(library)].map((s) => [s.url, s])).values()];
  const others = RIVALS.filter((l) => l.slug !== slug);
  return twin(
    { title, description: comparisonDescription(library), path, type: "landing" },
    site,
    [
      library.intro,
      "",
      `- Live page: ${link(title, site.url(path))}`,
      `- ${inline(library.name)}: ${link(siteOf(library.website), library.website)}${library.repo ? `, source code at ${link(siteOf(library.repo), library.repo)}` : ""}`,
      `- ${TRADEMARKS}`,
    ],
    [
      section(
        "The same chart in both",
        `${WIDGET_DATA}. ${WIDGET_SOURCE}.`,
        ...widgetOf(library).flatMap((half) => ["", heading(3, inline(half.name)), "", fence(languageOf(half.file), half.code)]),
      ),
      section(
        "Side by side comparison",
        ...ROW_GROUPS.flatMap((group) => [
          heading(3, group.label),
          "",
          table(
            ["", inline(fc.name), inline(library.name)],
            rowsOf(group.key).map((row) => [`**${inline(row.label)}**`, factCell(fc.facts[row.key]), factCell(library.facts[row.key])]),
          ),
          "",
        ]),
      ),
      section(`Where ${inline(library.name)} shines`, ...library.strengths.map((s) => `- ${inline(s)}`)),
      section("Where FusionCharts fits better", ...library.fusionFits.map((s) => `- ${inline(s)}`)),
      section("See FusionCharts at work", ...COMPARISON_DEMOS.map((demo) => itemLine(demo.title, demo.text, demo.href, site))),
      section("Sources", ...sources.map((s) => `- ${link(s.name, s.url)}`)),
      section(
        "More comparisons",
        ...others.map((l) => itemLine(comparisonTitle(l), l.tagline, comparisonHref(l.slug), site)),
        ...(others.length ? [""] : []),
        `Every library is in the overview, ${twinLink(COMPARISONS_TITLE, ROUTES.comparisons, site)}.`,
      ),
    ],
  );
}

/** Every twin of the section by its page's path, for the registry in `lib/markdown`. */
export const COMPARISON_TWINS: Record<string, (site: MarkdownSite) => string> = Object.fromEntries([
  [ROUTES.comparisons, comparisonsTwin],
  [DYNAMIC_PATH, dynamicTwin],
  ...RIVALS.map((library) => [comparisonHref(library.slug), (site: MarkdownSite) => comparisonTwin(library.slug, site)]),
]);
