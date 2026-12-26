/**
 * The pictures a page shows when it is shared, as Open Graph and X cards read them. Every one is 1200 × 630, the size
 * both ask for. The home page and each section have a picture in `public/og/`, made from the site itself. Each Charts
 * and Stock demo has its own, drawn at build time from its gallery tile by `src/pages/og/demos/[slug].png.ts`.
 */
export interface ShareImage {
  /** The picture's address without the base path. */
  path: string;
  width: number;
  height: number;
  type: "image/jpeg" | "image/png";
  /** What the picture shows, for readers who can't see it. */
  alt: string;
}

const SIZE = { width: 1200, height: 630 } as const;

const still = (name: string, alt: string): ShareImage => ({ path: `/og/${name}.jpg`, ...SIZE, type: "image/jpeg", alt });

export const SHARE_IMAGES = {
  home: still("home", "The FusionCharts name above Hans Rosling's words on numbers, over a starry sky and the rising Earth"),
  website: still("website", "The words See the shape of your data, under a ribbon of purple silk"),
  charts: still("charts", "A wall of live FusionCharts chart demos"),
  stock: still("stock", "A wall of FusionCharts stock and trading charts"),
  maps: still("maps", "A wall of FusionCharts map examples"),
  dashboards: still("dashboards", "A wall of FusionCharts dashboards"),
} as const satisfies Record<string, ShareImage>;

/** Where a Charts or Stock demo's own picture lives. */
const DEMO_SHARE_IMAGE_ROOT = "/og/demos";

export const demoShareImage = (slug: string, title: string): ShareImage => ({
  path: `${DEMO_SHARE_IMAGE_ROOT}/${slug}.png`,
  ...SIZE,
  type: "image/png",
  alt: `The ${title} demo beside its name, as FusionCharts draws it`,
});
