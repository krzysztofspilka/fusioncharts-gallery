import { chartHref, getChart } from "@/lib/catalog";
import { fence, link, section, table, twin, twinLink, type MarkdownSite } from "@/lib/markdown/format";
import { markdownPathFor } from "@/lib/markdown/paths";
import { BILLINGS, PLANS, PLATINUM, priceOf, SUITE } from "@/lib/plans";
import { CART_URL } from "@/lib/site";
import { WEBSITE } from "@/lib/website";
import { BUILDER } from "@/lib/website/builder";
import { PRICING } from "@/lib/website/pricing";
import { RESELLER_REGIONS, RESELLERS } from "@/lib/website/resellers";
import { FACTS, factLine } from "@/lib/website/proof";
import type { Action, Heading, Part, WebsitePage } from "@/lib/website/types";

/** The Markdown twins of the website pages, from the words the pages show. */

const words = ({ first, second }: Heading) => `${first} ${second}`;
/** A heading as a sentence of its own. One that already ends as a sentence stays as it is. */
const sentence = (text: string) => (/[.?!]$/.test(text) ? text : `${text}.`);
/** Lines with a blank one between them. Those that are missing drop out. */
const spaced = (...lines: (string | undefined)[]) => lines.filter((line) => line !== undefined).flatMap((line, i) => (i ? ["", line] : [line]));

/** A link from a page: another page's twin, a place on this page, or an address elsewhere. */
function linkTo({ label, href }: Action, page: { path: string }, site: MarkdownSite): string {
  if (href.startsWith("#")) return link(label, site.url(page.path + href));
  if (!href.startsWith("/")) return link(label, href);
  return markdownPathFor(href) ? twinLink(label, href, site) : link(label, site.url(href));
}

const questionLines = (items: readonly { q: string; a: string }[]) => items.flatMap(({ q, a }) => [`### ${q}`, "", a, ""]).slice(0, -1);

function partLines(part: Part, page: WebsitePage, site: MarkdownSite): string[] {
  const more = (action?: Action) => action && linkTo(action, page, site);
  switch (part.kind) {
    case "feature":
      return section(part.heading, ...spaced(part.text, more(part.link)));
    case "mosaic":
      return section(part.heading, ...spaced(part.text, part.charts.map((slug) => `- ${twinLink(getChart(slug)!.title, chartHref({ slug }), site)}`).join("\n"), more(part.link)));
    case "logos":
      return section(part.heading, ...spaced(part.text, part.items.map((item) => `- ${linkTo(item, page, site)}`).join("\n"), more(part.link)));
    case "cards":
      return section(part.heading, ...spaced(part.text, part.items.map(({ title, text, href }) => `- ${linkTo({ label: title, href }, page, site)}: ${text}`).join("\n"), more(part.link)));
    case "live":
      return section(part.heading, ...spaced(part.text, twinLink("The chart, its data and its code", chartHref({ slug: part.slug }), site)));
    case "grid":
    case "keyboard":
      return section(part.heading, ...spaced(part.text, `The page draws it live. ${part.data}.`));
    case "picture":
      return section(part.heading, ...spaced(part.text, part.image.alt, more(part.link)));
    case "answer":
      return section(part.heading, ...spaced(part.text, fence("json", part.json)));
    case "points": {
      const items = part.items.map(({ title, note, text, link: action, href }) => `- ${href ? linkTo({ label: title, href }, page, site) : `**${title}**`}${note ? ` (${note})` : ""}: ${text}${action ? ` ${more(action)}` : ""}`);
      return section(part.heading, ...spaced(part.text, items.join("\n"), more(part.link)));
    }
    case "text":
      return section(part.heading, ...spaced(...part.paragraphs, more(part.link)));
    case "table":
      return section(part.heading, ...spaced(part.text, table([...part.head], part.rows.map((row) => [...row])), more(part.link)));
    case "code":
      return section(part.heading, ...spaced(part.text, ...part.samples.flatMap(({ label, lead, code, lang }) => [...(part.samples.length > 1 ? [`### ${label}`] : []), lead, fence(lang, code)]), more(part.link)));
    case "papers":
      return section(part.heading, ...spaced(part.text, part.items.map(({ title, text, href }) => `- ${href ? link(title, href) : title}: ${text}`).join("\n"), more(part.link)));
    case "names":
    case "brands":
      return section(part.heading, ...spaced(part.kind === "names" ? part.text : undefined, part.names.map((name) => `- ${name}`).join("\n"), part.kind === "names" ? more(part.link) : undefined));
    case "quote":
      return spaced([`> ${part.text}`, ">", `> ${part.name}, ${part.from}`].join("\n"), more(part.link));
    case "questions":
      return section("Questions", ...questionLines(part.items));
  }
}

function websiteTwin(page: WebsitePage, site: MarkdownSite): string {
  const { hero, closing } = page;
  const lead = spaced(
    `${sentence(hero.heading)} ${hero.line}`,
    `- Live page: ${link(page.title, site.url(page.path))}`,
    hero.brands && `${hero.brands.line}: ${hero.brands.names.join(", ")}.`,
    hero.rows?.map(({ title, text, href }) => `- ${linkTo({ label: title, href }, page, site)}: ${text}`).join("\n"),
    hero.center ? FACTS.map((fact) => `- ${linkTo({ label: factLine(fact), href: fact.href }, page, site)}`).join("\n") : undefined,
    hero.actions?.map((action) => `- ${linkTo(action, page, site)}`).join("\n"),
  );
  return twin({ title: page.title, description: page.description, path: page.path, type: "landing" }, site, lead, [
    ...page.parts.map((part) => partLines(part, page, site)),
    section(words(closing.heading), ...spaced(closing.line, closing.actions.map((action) => `- ${linkTo(action, page, site)}`).join("\n"))),
  ]);
}

const yes = (included?: boolean) => (included ? "Yes" : "No");

function pricingTwin(site: MarkdownSite): string {
  const row = (name: string, of: (plan: (typeof PLANS)[number]) => string) => [name, ...PLANS.map(of)];
  return twin(
    { title: PRICING.title, description: PRICING.description, path: PRICING.path, type: "landing" },
    site,
    [`${sentence(PRICING.heading)} ${PRICING.line}`, "", `- Live page: ${link(PRICING.title, site.url(PRICING.path))}`, `- Buy: ${link("cart.fusioncharts.com", CART_URL)}`],
    [
      section(
        "Plans",
        table(
          ["", ...PLANS.map((plan) => plan.name)],
          [
            row("For", (plan) => plan.line),
            ...BILLINGS.map(({ id, label }) => row(`${label} price`, (plan) => priceOf(plan, id))),
            row("Developers", (plan) => plan.developers ?? "–"),
            row("Applications", (plan) => plan.applications),
            row("Internal apps", (plan) => yes(plan.internal)),
            row("On-premises apps", (plan) => yes(plan.onPrem)),
            row("SaaS apps", (plan) => yes(plan.saas)),
            row("Apps you resell (OEM)", (plan) => yes(plan.oem)),
            row("Full source code", (plan) => yes(plan.source)),
            row("Support", (plan) => plan.support),
          ],
        ),
        "",
        "An annual plan always has the latest version. A perpetual one has 12 months of updates.",
        "",
        `${PLATINUM.name}, ${PLATINUM.price} a year: ${PLATINUM.line}`,
      ),
      section("In every plan", ...SUITE.map(({ name, line }) => `- ${name}: ${line}`)),
      section("Questions", ...questionLines(PRICING.questions.items)),
    ],
  );
}

function resellersTwin(site: MarkdownSite): string {
  const { path, title, description, hero, closing } = RESELLERS;
  return twin(
    { title, description, path, type: "landing" },
    site,
    spaced(`${sentence(hero.heading)} ${hero.line}`, `- Live page: ${link(title, site.url(path))}`, `- ${linkTo(hero.actions[1], RESELLERS, site)}`),
    [
      ...RESELLER_REGIONS.map((region) =>
        section(
          region.name,
          table(
            ["Country", "Reseller", "Level", "Address"],
            region.countries.flatMap((country) => country.resellers.map(({ name, level, address, website }) => [country.name, website ? link(name, website) : name, level || "–", address || "–"])),
          ),
        ),
      ),
      section(words(closing.heading), ...spaced(closing.line, closing.actions.map((action) => `- ${linkTo(action, RESELLERS, site)}`).join("\n"))),
    ],
  );
}

function builderTwin(site: MarkdownSite): string {
  const at = (ask: string) => link(ask, site.url(`${BUILDER.path}#ask=${encodeURIComponent(ask)}`));
  return twin({ title: BUILDER.title, description: BUILDER.description, path: BUILDER.path, type: "landing" }, site, [BUILDER.description, "", `- Live page: ${link(BUILDER.title, site.url(BUILDER.path))}`], [
    section("How it works", "Type a request in plain words, or paste rows from a spreadsheet, CSV or JSON. The chart appears with its code. Then ask for changes, such as \"make it horizontal\".", "", "A request without data gets sample numbers, and the page says so."),
    section("Requests to try", ...BUILDER.tries.map((ask) => `- ${at(ask)}`)),
    section("Your data", "Everything runs in the browser. A link can hold a request after `#ask=`, which browsers don't send to the server."),
  ]);
}

/** Every website page's twin, by path. */
export const WEBSITE_TWINS: Record<string, (site: MarkdownSite) => string> = {
  ...Object.fromEntries(WEBSITE.map((page) => [page.path, (site: MarkdownSite) => websiteTwin(page, site)])),
  [PRICING.path]: pricingTwin,
  [BUILDER.path]: builderTwin,
  [RESELLERS.path]: resellersTwin,
};
