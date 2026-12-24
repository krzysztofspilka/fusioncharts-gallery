import { FUSIONCHARTS, LIBRARIES, RIVALS, getLibrary } from "@/lib/comparisons";
import { COMPARISON_DEMOS } from "@/lib/comparisons/demos";
import {
  COMPARISONS_TAGLINE,
  COMPARISONS_TITLE,
  checkedPhrase,
  comparisonDescription,
  comparisonsDescription,
  comparisonTitle,
  firstSource,
  siteOf,
  sourcesOf,
} from "@/lib/comparisons/pages";
import { comparisonHref } from "@/lib/comparisons/paths";
import { OVERVIEW_ROWS, ROWS } from "@/lib/comparisons/rows";
import type { Fact, Library } from "@/lib/comparisons/types";
import { inline, itemLine, link, section, sentence, table, twin, twinLink, type MarkdownSite } from "@/lib/markdown/format";
import { ROUTES } from "@/lib/routes";

/** The Markdown twins of the Comparisons section: the overview and each library's comparison, laid out as their pages. */

const TRADEMARKS = "Product names are trademarks of their owners.";

const rowLabel = (key: string): string => ROWS.find((r) => r.key === key)?.label ?? key;

/** A table cell: the short answer, its note, and a link to the first page that confirms it. */
function factCell(fact: Fact | undefined): string {
  if (!fact) return "Not checked yet";
  const source = firstSource(fact);
  return [sentence(inline(fact.value)), fact.note ? inline(sentence(fact.note)) : "", source ? link(siteOf(source.url), source.url) : ""].filter(Boolean).join(" ");
}

/** The overview: every library against the overview rows, then a link to each comparison. */
export function comparisonsTwin(site: MarkdownSite): string {
  const checked = checkedPhrase(LIBRARIES);
  return twin(
    { title: COMPARISONS_TITLE, description: comparisonsDescription(), path: ROUTES.comparisons, type: "landing" },
    site,
    [
      `${COMPARISONS_TAGLINE}.`,
      "",
      `- Live page: ${link(COMPARISONS_TITLE, site.url(ROUTES.comparisons))}`,
      ...(checked ? [`- Facts checked ${checked}, each against the pages listed on its comparison.`] : []),
      `- ${TRADEMARKS}`,
    ],
    [
      section(
        "Overview",
        table(
          ["Library", ...OVERVIEW_ROWS.map(rowLabel)],
          LIBRARIES.map((library) => [
            library.slug === FUSIONCHARTS?.slug ? `**${inline(library.name)}**` : twinLink(library.name, comparisonHref(library.slug), site),
            ...OVERVIEW_ROWS.map((key) => inline(library.facts[key]?.value ?? "")),
          ]),
        ),
      ),
      section("Comparisons", ...RIVALS.map((library) => itemLine(comparisonTitle(library), library.tagline, comparisonHref(library.slug), site))),
    ],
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
      library.summary,
      "",
      `- Live page: ${link(title, site.url(path))}`,
      `- ${inline(library.name)}: ${link(siteOf(library.website), library.website)}${library.repo ? `, source code at ${link(siteOf(library.repo), library.repo)}` : ""}`,
      `- Facts checked ${checkedPhrase([fc, library])}. ${TRADEMARKS}`,
    ],
    [
      section(
        "Side by side",
        table(
          ["", inline(fc.name), inline(library.name)],
          ROWS.map((row) => [`**${inline(row.label)}**`, factCell(fc.facts[row.key]), factCell(library.facts[row.key])]),
        ),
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
  ...RIVALS.map((library) => [comparisonHref(library.slug), (site: MarkdownSite) => comparisonTwin(library.slug, site)]),
]);
