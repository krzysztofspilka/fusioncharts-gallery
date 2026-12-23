/** FusionCharts data sources and the icons for the Icon Map example. Pure functions. */
import { hoverFill, mapHover, rangeColor } from "@/lib/map-hover";
import { chartSkin, type ChartMode } from "@/lib/skins";
import { altitude, COUNTRIES, project, type Point, type Sun } from "./FollowTheSun.geo";
import { KIND_SHORT, OBSERVATORIES, type Kind, type Observatory } from "./IconMap.data";

type Pair = Record<ChartMode, string>;

export const KIND_COLOR: Record<Kind, Pair> = {
  optical: { dark: "#f5b83d", light: "#b7791f" },
  radio: { dark: "#2fd3c0", light: "#0b8f82" },
  waves: { dark: "#a58bff", light: "#6d4bff" },
};
export const INK: Pair = { dark: "#eef0f6", light: "#14161d" };
const SURFACE: Pair = { dark: "#14161d", light: "#ffffff" };
export const SEA: Pair = { dark: "#171a22", light: "#f4f6fa" };
const LAND: Pair = { dark: "#262b37", light: "#e3e7ee" };
const MUTED: Pair = { dark: "#7d8597", light: "#8a91a3" };
/** Countries by how many of the shown observatories they hold: one, two or three, four and more. */
export const HOST: Pair[] = [
  { dark: "#2c3550", light: "#dbe2f3" },
  { dark: "#36446b", light: "#c3cfee" },
  { dark: "#43578c", light: "#a8bbe8" },
];

const COUNTRY_ID = new Map(COUNTRIES.map(([id, name]) => [name, id]));

/** True when the sun is more than 12° below an observatory's horizon: dark enough for optical work. */
export function isDark(o: Observatory, sun: Sun): boolean {
  return altitude(sun, o.lat, o.lon) < -12;
}

/** Local solar time at a longitude, "HH:MM", for an instant in UTC ms. */
export function solarTime(lon: number, t: number): string {
  const minutes = (((t / 60000 + lon * 4) % 1440) + 1440) % 1440;
  return `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(Math.floor(minutes % 60)).padStart(2, "0")}`;
}

/* Icons: a round badge in the kind's colour with a glyph, drawn as SVG so the example needs no image files. */

const GLYPH: Record<Kind, (ink: string) => string> = {
  // An observatory dome with its slit open.
  optical: (ink) => `<path d="M6.5 15.5a5.5 5.5 0 0 1 11 0z" fill="${ink}"/><rect x="5.5" y="15.5" width="13" height="2.6" rx="0.8" fill="${ink}"/><path d="M12 10v3.2" stroke="${ink}" stroke-width="1.5" stroke-linecap="round" opacity="0.45"/>`,
  // A radio dish on its mount.
  radio: (ink) => `<path d="M6.2 8.2a7.6 7.6 0 0 0 9.6 9.6z" fill="${ink}"/><path d="M11 13l4.6-4.6" stroke="${ink}" stroke-width="1.5" stroke-linecap="round"/><circle cx="16" cy="8" r="1.4" fill="${ink}"/><path d="M10.5 17.6l-1.2 2.2h5" stroke="${ink}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`,
  // Two long arms at a right angle, the shape of an interferometer.
  waves: (ink) => `<path d="M7.5 6.5v10.5H18" stroke="${ink}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none"/><circle cx="7.5" cy="17" r="2.1" fill="${ink}"/><circle cx="7.5" cy="6.5" r="1.2" fill="${ink}"/><circle cx="18" cy="17" r="1.2" fill="${ink}"/>`,
};

export function iconSvg(kind: Kind, mode: ChartMode, ring: string, ringWidth = 1.6): string {
  const fill = KIND_COLOR[kind][mode];
  const ink = mode === "dark" ? "#10131b" : "#ffffff";
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10.8" fill="${fill}" stroke="${ring}" stroke-width="${ringWidth}"/>${GLYPH[kind](ink)}</svg>`;
}

const dataUri = (svg: string) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;

/** An icon sized `px` on screen; FusionMaps sizes image markers in map units, so `s` is pixels per map unit. */
function iconUri(kind: Kind, mode: ChartMode, px: number, s: number, selected: boolean): string {
  const svg = iconSvg(kind, mode, selected ? INK[mode] : SURFACE[mode], selected ? 2.4 : 1.6);
  const size = (px / s).toFixed(2);
  return dataUri(svg.replace('viewBox="0 0 24 24"', `width="${size}" height="${size}" viewBox="0 0 24 24"`));
}

export interface Placed {
  o: Observatory;
  /** Where it is, in map units. */
  site: Point;
  /** Where its icon is drawn: nudged aside when icons would overlap. */
  icon: Point;
}

/**
 * Icon positions: each starts on its site and neighbours push apart until they no longer overlap, so the three
 * Chilean observatories, say, stay readable. A thin line then joins a moved icon to its site.
 */
export function placeIcons(list: Observatory[], px: number, s: number): Placed[] {
  const placed = list.map((o) => {
    const site = project(o.lat, o.lon);
    return { o, site, icon: { ...site } };
  });
  const gap = (px * 1.15) / s;
  for (let round = 0; round < 60; round++) {
    let moved = false;
    for (let i = 0; i < placed.length; i++) {
      for (let j = i + 1; j < placed.length; j++) {
        const a = placed[i].icon;
        const b = placed[j].icon;
        let dx = b.x - a.x;
        let dy = b.y - a.y;
        const d = Math.hypot(dx, dy);
        if (d >= gap) continue;
        if (d < 1e-6) {
          dx = 1;
          dy = 0;
        }
        const push = (gap - d) / 2 / Math.max(d, 1e-6);
        a.x -= dx * push;
        a.y -= dy * push;
        b.x += dx * push;
        b.y += dy * push;
        moved = true;
      }
    }
    if (!moved) break;
  }
  return placed;
}

export interface MapInput {
  kinds: Set<Kind>;
  selected: string | null;
  mode: ChartMode;
  narrow: boolean;
  /** Pixels per map unit. */
  s: number;
}

export const iconPx = (narrow: boolean) => (narrow ? 16 : 24);

function tipOf(o: Observatory): string {
  return [`<b>${o.name}</b>`, `${o.site}, ${o.country}`, `${KIND_SHORT[o.kind]}, ${o.size.charAt(0).toLowerCase()}${o.size.slice(1)}`, `First light ${o.firstLight}`, "Click for more"].join("{br}");
}

function hostRange(mode: ChartMode) {
  return { gradient: "0", color: HOST.map((c, i) => ({ minvalue: String(i === 2 ? 2.5 : i + 0.5), maxvalue: String(i === 2 ? 99 : i + 1.5), code: c[mode] })) };
}

/** The map: host countries shaded by how many observatories they hold, and an icon for each observatory. */
export function mapSource({ kinds, selected, mode, narrow, s }: MapInput) {
  const shown = OBSERVATORIES.filter((o) => kinds.has(o.kind));
  const range = hostRange(mode);
  const byCountry = new Map<string, Observatory[]>();
  for (const o of shown) byCountry.set(o.country, [...(byCountry.get(o.country) ?? []), o]);
  const data = [...byCountry.entries()].flatMap(([country, list]) => {
    const id = COUNTRY_ID.get(country);
    if (!id) return [];
    const value = String(list.length);
    return [{ id, value, showLabel: "0", toolText: [`<b>${country}</b>`, ...list.map((o) => o.short)].join("{br}"), ...hoverFill(rangeColor(value, range), mode) }];
  });
  const px = iconPx(narrow);
  const placed = placeIcons(shown, px, s);
  const shapes: object[] = [];
  const items: object[] = [];
  const connectors: object[] = [];
  for (const p of placed) {
    const on = selected === p.o.id;
    const shapeId = `${p.o.kind}${on ? "-on" : ""}`;
    if (!shapes.some((x) => (x as { id: string }).id === shapeId)) shapes.push({ id: shapeId, type: "image", url: iconUri(p.o.kind, mode, on ? px * 1.3 : px, s, on), labelPadding: "4" });
    const movedBy = Math.hypot(p.icon.x - p.site.x, p.icon.y - p.site.y) * s;
    if (movedBy > 3) {
      // The true site as a dot, joined to its icon.
      items.push({ id: `${p.o.id}-site`, shapeid: "circle", x: p.site.x.toFixed(2), y: p.site.y.toFixed(2), radius: "2", fillcolor: INK[mode], fillalpha: "80", borderalpha: "0", tooltext: tipOf(p.o) });
      connectors.push({ from: `${p.o.id}-site`, to: p.o.id, color: INK[mode], alpha: "45", thickness: "1", tooltext: tipOf(p.o), showhovereffect: "0" });
    }
    items.push({
      id: p.o.id,
      shapeid: shapeId,
      x: p.icon.x.toFixed(2),
      y: p.icon.y.toFixed(2),
      label: on && !narrow ? p.o.short : "",
      labelpos: p.o.lat > 0 ? "top" : "bottom",
      tooltext: tipOf(p.o),
    });
  }
  return {
    chart: {
      ...chartSkin(mode),
      animation: "0",
      showLegend: "0",
      showLabels: "0",
      showToolTip: "1",
      showMarkerLabels: "1",
      markerFontColor: INK[mode],
      markerFontSize: "12",
      markerFontBold: "1",
      showMarkerToolTip: "1",
      showConnectorToolTip: "1",
      adjustViewPortForMarkers: "0",
      nullEntityColor: LAND[mode],
      nullEntityAlpha: "100",
      entityBorderColor: SEA[mode],
      entityBorderThickness: "0.6",
      entityBorderAlpha: "100",
      ...mapHover(mode),
      chartTopMargin: "0",
      chartBottomMargin: "0",
      chartLeftMargin: "0",
      chartRightMargin: "0",
      bgColor: SEA[mode],
      bgAlpha: "100",
      canvasBgAlpha: "0",
      showCanvasBorder: "0",
      showBorder: "0",
    },
    colorrange: range,
    data,
    markers: { shapes, items, connectors },
  };
}

/** The observatories shown, longest at work first: the order of the years chart's bars. */
export const yearRows = (kinds: Set<Kind>) => OBSERVATORIES.filter((o) => kinds.has(o.kind)).sort((a, b) => a.firstLight - b.firstLight || a.short.localeCompare(b.short));

/** Years at work, one bar an observatory, longest first, coloured by kind and labelled with the year of first light. */
export function yearsSource(kinds: Set<Kind>, selected: string | null, year: number, mode: ChartMode, narrow: boolean) {
  const rows = yearRows(kinds);
  return {
    chart: {
      ...chartSkin(mode),
      animation: "0",
      showValues: "1",
      valueFontColor: MUTED[mode],
      valueFontSize: "10",
      numDivLines: "3",
      numberSuffix: "",
      plotSpacePercent: "30",
      labelFontSize: narrow ? "10" : "11",
      chartTopMargin: "4",
      // Room under the axis for the trial notice.
      chartBottomMargin: "34",
      chartLeftMargin: "2",
      chartRightMargin: "12",
      showToolTip: "1",
      xAxisName: "",
      yAxisName: "",
    },
    data: rows.map((o) => {
      const on = selected === o.id;
      return {
        label: o.short,
        value: String(Math.max(1, year - o.firstLight)),
        displayValue: String(o.firstLight),
        color: KIND_COLOR[o.kind][mode],
        alpha: selected && !on ? "45" : "92",
        toolText: `<b>${o.name}</b>{br}First light ${o.firstLight}{br}${year - o.firstLight} years at work`,
      };
    }),
  };
}
