/**
 * Schema.org structured data for each kind of page, as one JSON-LD `@graph`. Every builder here is pure: the layout
 * passes in the page's address, its breadcrumbs and, for chart demos, the data's sources, so the shapes can be tested
 * without a page. Types and properties are schema.org's own, checked against schema.org in tests/unit/discovery.test.ts.
 */

type Node = Record<string, unknown>;

/** A breadcrumb as the page shows it: a label, and the absolute address it links to. The page itself comes last. */
export interface SchemaCrumb {
  name: string;
  url: string;
}

interface SiteInfo {
  name: string;
  description: string;
  /** The site's home page, absolute. */
  url: string;
}

/** The company behind the library, for the home page's publisher. */
interface Publisher {
  name: string;
  url: string;
  logo: string;
  sameAs: readonly string[];
}

interface PageBase {
  site: SiteInfo;
  /** The page's canonical address. */
  url: string;
  /** The page's own title, without the site's name. */
  name: string;
  description: string;
  /** The share image, absolute. */
  image: string;
}

/** A source a real dataset is confirmed by. */
interface SchemaSource {
  name: string;
  url: string;
}

/** What a chart demo shows: its code, and its data when that data is real. */
export interface DemoSchema {
  /** The FusionCharts type, such as column2d. */
  chartType: string;
  /** The languages the Code tab offers, and the frameworks it has snippets for. */
  languages: readonly string[];
  frameworks: readonly string[];
  /** The Markdown twin, which holds the data table: the dataset's download. */
  markdownUrl?: string;
  /** Present only for real data with sources. */
  dataset?: {
    name: string;
    description: string;
    columns: readonly string[];
    sources: readonly SchemaSource[];
    /** The data's licence, as a URL, where the sources state one. */
    license?: string;
  };
}

export type PageSchema =
  | ({ kind: "home"; publisher: Publisher } & PageBase)
  | ({ kind: "collection" } & PageBase)
  | ({ kind: "tool" } & PageBase)
  | ({ kind: "page"; crumbs: readonly SchemaCrumb[] } & PageBase)
  | ({ kind: "demo"; crumbs: readonly SchemaCrumb[]; demo: DemoSchema } & PageBase);

const websiteId = (site: SiteInfo) => `${site.url.replace(/\/?$/, "/")}#website`;

/** The site, as the node every page is part of. The home page describes it in full. */
const website = (site: SiteInfo): Node => ({ "@type": "WebSite", "@id": websiteId(site), name: site.name, url: site.url });

const breadcrumbs = (url: string, crumbs: readonly SchemaCrumb[]): Node => ({
  "@type": "BreadcrumbList",
  "@id": `${url}#breadcrumb`,
  itemListElement: crumbs.map((crumb, i) => ({ "@type": "ListItem", position: i + 1, name: crumb.name, item: crumb.url })),
});

const webPage = (page: PageBase, type: "WebPage" | "CollectionPage", extra: Node = {}): Node => ({
  "@type": type,
  "@id": `${page.url}#webpage`,
  url: page.url,
  name: page.name,
  description: page.description,
  inLanguage: "en",
  isPartOf: { "@id": websiteId(page.site) },
  primaryImageOfPage: { "@type": "ImageObject", url: page.image },
  ...extra,
});

const FUSIONCHARTS: Node = {
  "@type": "SoftwareApplication",
  name: "FusionCharts",
  applicationCategory: "DeveloperApplication",
  operatingSystem: "Any",
  url: "https://www.fusioncharts.com",
};

function demoNodes(page: Extract<PageSchema, { kind: "demo" }>): Node[] {
  const { demo } = page;
  const code: Node = {
    "@type": "SoftwareSourceCode",
    "@id": `${page.url}#code`,
    name: `${page.name}: FusionCharts example code`,
    description: page.description,
    url: page.url,
    programmingLanguage: [...demo.languages],
    codeSampleType: "full solution",
    keywords: [demo.chartType, ...demo.frameworks],
    targetProduct: FUSIONCHARTS,
    isPartOf: { "@id": websiteId(page.site) },
  };
  const data = demo.dataset;
  const dataset: Node | undefined = data && {
    "@type": "Dataset",
    "@id": `${page.url}#dataset`,
    name: data.name,
    description: data.description,
    url: page.url,
    isAccessibleForFree: true,
    variableMeasured: [...data.columns],
    isBasedOn: data.sources.map((source) => ({ "@type": "CreativeWork", name: source.name, url: source.url })),
    ...(data.license ? { license: data.license } : {}),
    ...(demo.markdownUrl
      ? { distribution: [{ "@type": "DataDownload", contentUrl: demo.markdownUrl, encodingFormat: "text/markdown" }] }
      : {}),
  };
  return [code, ...(dataset ? [dataset] : [])];
}

/** The page's structured data as one JSON-LD document. */
export function structuredData(page: PageSchema): Node {
  const graph: Node[] = [];
  switch (page.kind) {
    case "home":
      graph.push({
        ...website(page.site),
        description: page.site.description,
        inLanguage: "en",
        publisher: {
          "@type": "Organization",
          name: page.publisher.name,
          url: page.publisher.url,
          logo: page.publisher.logo,
          sameAs: [...page.publisher.sameAs],
        },
      });
      graph.push(webPage(page, "WebPage"));
      break;
    case "collection":
      graph.push(website(page.site), webPage(page, "CollectionPage"));
      break;
    case "tool":
      graph.push(website(page.site), webPage(page, "WebPage", { mainEntity: { "@id": `${page.url}#app` } }), {
        "@type": "WebApplication",
        "@id": `${page.url}#app`,
        name: page.name,
        description: page.description,
        url: page.url,
        applicationCategory: "DeveloperApplication",
        operatingSystem: "Any",
        browserRequirements: "Requires JavaScript",
        isAccessibleForFree: true,
      });
      break;
    case "page":
      // A trail of one step says nothing: a page at the top level has no trail.
      if (page.crumbs.length < 2) graph.push(website(page.site), webPage(page, "WebPage"));
      else graph.push(website(page.site), webPage(page, "WebPage", { breadcrumb: { "@id": `${page.url}#breadcrumb` } }), breadcrumbs(page.url, page.crumbs));
      break;
    case "demo":
      graph.push(
        website(page.site),
        webPage(page, "WebPage", { breadcrumb: { "@id": `${page.url}#breadcrumb` }, mainEntity: { "@id": `${page.url}#code` } }),
        breadcrumbs(page.url, page.crumbs),
        ...demoNodes(page),
      );
      break;
  }
  return { "@context": "https://schema.org", "@graph": graph };
}

/**
 * JSON-LD as it can sit inside a `<script>` element: `<` is escaped, so text such as "</script>" in a description
 * can't end the element early. JSON parsers read `\u003c` back as `<`.
 */
export const jsonLdScript = (data: unknown): string => JSON.stringify(data).replace(/</g, "\\u003c");
