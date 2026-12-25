import { surface } from "@/lib/builders/shared";
import { gallerySkin, NOVA_THEME, novaTokens, type ChartMode } from "@/lib/skins";

/**
 * The look of the charts on the live connector pages: the site's chart skin in the page's own theme, added to whatever
 * data the reader passes in. The data on these pages is the reader's to change, so its own settings always win.
 */

type Attrs = Record<string, string>;

/**
 * Settings of the gallery skin that a demo leaves alone. The caption belongs to the sample data. `exportEnabled` must
 * not be named at all: FusionCharts fetches Excel export for any chart that names it, and the site drops the setting
 * only from JSON objects (`leaveOutExportOff` in `lib/fusion`), which an XML string or a fetched file never is.
 */
const LEFT_OUT = new Set(["caption", "captionFontSize", "subCaption", "exportEnabled"]);

/** Room under a chart, in pixels, for the trial notice: the same margin the gallery's builders give a long legend. */
const NOTICE_ROOM = "26";

/**
 * The chart settings a demo adds: the site's skin, and the whole palette, so one series draws a color per point. The
 * bottom margin lifts a chart's last row, such as a legend, an axis name or slanted labels, clear of the corner where
 * FusionCharts prints its trial notice. The reader's own data decides what that row holds, so every demo keeps the room.
 */
export function demoLook(mode: ChartMode): Attrs {
  const skin = Object.fromEntries(Object.entries(gallerySkin(mode)).filter(([key]) => !LEFT_OUT.has(key)));
  return { ...skin, chartBottomMargin: NOTICE_ROOM, paletteColors: novaTokens(mode).palette.join(",") };
}

/** A FusionTime chart's settings: the theme, and the card's own background without a border. */
export function timeLook(mode: ChartMode) {
  return { theme: NOVA_THEME[mode], style: { background: { fill: surface(mode), "stroke-width": "0" } } };
}

/** The look's settings that `own` doesn't set itself. FusionCharts reads setting names in any case. */
function missingFrom(own: Iterable<string>, look: Attrs): Attrs {
  const named = new Set([...own].map((key) => key.toLowerCase()));
  return Object.fromEntries(Object.entries(look).filter(([key]) => !named.has(key.toLowerCase())));
}

/** A JSON data source with the look added under its own `chart` settings. Anything but an object passes through. */
export function jsonWithLook(source: unknown, look: Attrs): unknown {
  if (!source || typeof source !== "object" || Array.isArray(source)) return source;
  const root = source as Record<string, unknown>;
  const chart = root.chart && typeof root.chart === "object" && !Array.isArray(root.chart) ? (root.chart as Record<string, unknown>) : {};
  return { ...root, chart: { ...missingFrom(Object.keys(chart), look), ...chart } };
}

/** The opening tag of an XML data source's root element, which holds the chart's settings as attributes. */
const ROOT_TAG = /<(chart|graph|map)\b([^>]*?)(\/?)>/i;

const escapeAttr = (value: string): string => value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");

/**
 * An XML data source with the look added as attributes of its root element, after its own. XML without a root the
 * chart knows passes through, and the chart says what is wrong with it.
 */
export function xmlWithLook(xml: string, look: Attrs): string {
  const root = ROOT_TAG.exec(xml);
  if (!root) return xml;
  const [tag, name, attrs, selfClosing] = root;
  const own = [...attrs.matchAll(/([\w:.-]+)\s*=/g)].map((m) => m[1]);
  const added = Object.entries(missingFrom(own, look))
    .map(([key, value]) => ` ${key}="${escapeAttr(value)}"`)
    .join("");
  return `${xml.slice(0, root.index)}<${name}${attrs.replace(/\s+$/, "")}${added}${selfClosing ? " /" : ""}>${xml.slice(root.index + tag.length)}`;
}
