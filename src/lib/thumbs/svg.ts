/**
 * Tiny SVG writer for the gallery thumbnails. Thumbnails are built at build time as markup strings in a 160 x 90
 * viewBox and written to /thumbs as SVG files, so the browser only receives finished pictures.
 */

/** Thumbnail width in viewBox units; the height is 90. */
export const W = 160;

/** Colours of the nova light theme (FusionCharts 4.3), which the gallery charts use: series first, then status. */
export const BRAND = "#1A9D70";
export const ACCENT = "#8A6EFF";
const ORANGE = "#E95F10";
export const BLUE = "#348CEF";
const CYAN = "#0E98B0";
const PINK = "#F0507A";
export const GREEN = "#1B9F4C";
export const CORAL = "#EF4444";
export const AMBER = "#AD851A";

/** Series colours in the order the nova theme hands them out: all twelve, so a seventh series gets the seventh. */
export const SERIES = [BRAND, ACCENT, ORANGE, BLUE, CYAN, PINK, "#D6469E", AMBER, "#9B6BE0", "#588CD5", "#389B7B", "#7C8896"];

/** Theme colours. Written as CSS (style) so they follow `[data-theme]` in every browser. */
export const GRID = "var(--border)";
export const AXIS = "var(--border-strong)";
export const DIM = "var(--text-dim)";
export const MUTED = "var(--text-muted)";
export const INK = "var(--text)";
export const SURFACE = "var(--surface)";

let dark = false;

/**
 * Draws a tile from the demo as the given theme builds it. In a dark build a near-black or dark grey is a colour of the
 * data (a dark tint, a night side), not the light theme's text colour, so `isTextColour` admits only the text twins.
 */
export function inBuild<T>(mode: "light" | "dark", draw: () => T): T {
  dark = mode === "dark";
  try {
    return draw();
  } finally {
    dark = false;
  }
}

/** The light theme's text colours, which a dark build hands over in place of its own (values, labels, axis names). */
const TEXT_TWINS = new Set(["#1f2333", "#3a3f55", "#666b80"]);

/** Whether a dark colour stands for the theme's text: any near-black grey in a light build, only `TEXT_TWINS` in a dark one. */
export const isTextColour = (hex: string): boolean => !dark || TEXT_TWINS.has(hex.toLowerCase());

export type Pt = [number, number];
type Attrs = Record<string, string | number | undefined | false>;

/** A number with at most one decimal. */
export const n = (v: number): string => {
  const r = Math.round(v * 10) / 10;
  return Object.is(r, -0) ? "0" : String(r);
};

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export function el(tag: string, attrs: Attrs, inner?: string): string {
  let out = `<${tag}`;
  let style = "";
  for (const [k, v] of Object.entries(attrs)) {
    if (v === undefined || v === false) continue;
    const value = typeof v === "number" ? n(v) : v;
    if (value.startsWith("var(")) style += `${k}:${value};`;
    else out += ` ${k}='${value}'`;
  }
  if (style) out += ` style='${style.slice(0, -1)}'`;
  return inner === undefined ? `${out}/>` : `${out}>${inner}</${tag}>`;
}

export const g = (attrs: Attrs, inner: string): string => (inner ? el("g", attrs, inner) : "");

/** A filled shape. */
export const fill = (d: string, color: string, opacity?: number, extra: Attrs = {}): string =>
  d ? el("path", { d, fill: color, opacity: opacity !== undefined && opacity < 1 ? opacity : undefined, ...extra }) : "";

/** A stroked line. */
export const stroke = (d: string, color: string, width: number, extra: Attrs = {}): string =>
  d ? el("path", { d, fill: "none", stroke: color, "stroke-width": width, ...extra }) : "";

interface TextOpts {
  anchor?: "start" | "middle" | "end";
  size?: number;
  color?: string;
  weight?: number;
  rotate?: number;
}

export function text(x: number, y: number, s: string, o: TextOpts = {}): string {
  return el(
    "text",
    {
      x,
      y,
      "text-anchor": o.anchor && o.anchor !== "start" ? o.anchor : undefined,
      "font-size": o.size,
      "font-weight": o.weight,
      fill: o.color,
      transform: o.rotate ? `rotate(${n(o.rotate)} ${n(x)} ${n(y)})` : undefined,
    },
    esc(s),
  );
}

/** Rough width of a label in viewBox units (Inter averages a little over half its size per character). */
export const textWidth = (s: string, size = 4): number => s.length * size * 0.56;

export const clip = (s: string, max: number): string => (s.length > max ? `${s.slice(0, max - 1)}…` : s);

/* Path pieces */

export const rect = (x: number, y: number, w: number, h: number): string =>
  w <= 0 || h <= 0 ? "" : `M${n(x)} ${n(y)}h${n(w)}v${n(h)}h${n(-w)}z`;

export const poly = (pts: Pt[], close = false): string =>
  pts.length ? `M${pts.map(([x, y]) => `${n(x)} ${n(y)}`).join("L")}${close ? "z" : ""}` : "";

export const hline = (x0: number, x1: number, y: number): string => `M${n(x0)} ${n(y)}H${n(x1)}`;

export const vline = (x: number, y0: number, y1: number): string => `M${n(x)} ${n(y0)}V${n(y1)}`;

/** Circles as one path, so a whole series of dots is a single node. */
export const dots = (pts: Pt[], r: number): string =>
  pts.map(([x, y]) => `M${n(x - r)} ${n(y)}a${n(r)} ${n(r)} 0 1 0 ${n(2 * r)} 0a${n(r)} ${n(r)} 0 1 0 ${n(-2 * r)} 0`).join("");

/** Solid dots drawn as zero-length round-capped strokes: a few bytes per dot. */
export const points = (pts: Pt[], r: number, color: string, opacity?: number): string =>
  pts.length
    ? el("path", { d: pts.map(([x, y]) => `M${n(x)} ${n(y)}h0`).join(""), stroke: color, "stroke-width": 2 * r, "stroke-linecap": "round", opacity })
    : "";


/**
 * A smooth curve through the points. Left to right, it is monotone (Fritsch-Carlson), as FusionCharts draws splines
 * with `minimizeTendency`: it never overshoots a run of equal values or a peak. Other paths ease through Catmull-Rom.
 */
export function smooth(pts: Pt[]): string {
  if (pts.length < 3) return poly(pts);
  const rising = pts.every((p, i) => i === 0 || p[0] > pts[i - 1][0]);
  let d = `M${n(pts[0][0])} ${n(pts[0][1])}`;
  if (rising) {
    const m = monotoneSlopes(pts);
    for (let i = 0; i < pts.length - 1; i++) {
      const [x0, y0] = pts[i];
      const [x1, y1] = pts[i + 1];
      const h = (x1 - x0) / 3;
      d += `C${n(x0 + h)} ${n(y0 + m[i] * h)} ${n(x1 - h)} ${n(y1 - m[i + 1] * h)} ${n(x1)} ${n(y1)}`;
    }
    return d;
  }
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[Math.min(pts.length - 1, i + 2)];
    const k = 1 / 6;
    d += `C${n(p1[0] + (p2[0] - p0[0]) * k)} ${n(p1[1] + (p2[1] - p0[1]) * k)} ${n(p2[0] - (p3[0] - p1[0]) * k)} ${n(p2[1] - (p3[1] - p1[1]) * k)} ${n(p2[0])} ${n(p2[1])}`;
  }
  return d;
}

/** Tangents for a monotone cubic through points with rising x: flat at turns, never steeper than allows. */
function monotoneSlopes(pts: Pt[]): number[] {
  const secant = pts.slice(1).map(([x, y], i) => (y - pts[i][1]) / (x - pts[i][0]));
  const m = pts.map((_, i) => (i === 0 ? secant[0] : i === pts.length - 1 ? secant[i - 1] : secant[i - 1] * secant[i] <= 0 ? 0 : (secant[i - 1] + secant[i]) / 2));
  secant.forEach((s, i) => {
    if (s === 0) {
      m[i] = 0;
      m[i + 1] = 0;
      return;
    }
    const a = m[i] / s;
    const b = m[i + 1] / s;
    const r = a * a + b * b;
    if (r > 9) {
      const t = 3 / Math.sqrt(r);
      m[i] = t * a * s;
      m[i + 1] = t * b * s;
    }
  });
  return m;
}

/** Point on a circle; angles in radians, 0 at three o'clock, clockwise (SVG y points down). */
export const polar = (cx: number, cy: number, r: number, a: number): Pt => [cx + r * Math.cos(a), cy + r * Math.sin(a)];

/** Annular sector (or a pie slice when r0 is 0) from a0 to a1, clockwise. */
export function sector(cx: number, cy: number, r0: number, r1: number, a0: number, a1: number, ry = 1): string {
  const sweep = a1 - a0;
  if (sweep <= 0) return "";
  if (sweep >= Math.PI * 2 - 1e-6) {
    const ring = (r: number) => `M${n(cx - r)} ${n(cy)}a${n(r)} ${n(r * ry)} 0 1 0 ${n(2 * r)} 0a${n(r)} ${n(r * ry)} 0 1 0 ${n(-2 * r)} 0`;
    return r0 > 0 ? `${ring(r1)}${ring(r0)}` : ring(r1);
  }
  const large = sweep > Math.PI ? 1 : 0;
  const at = (r: number, a: number): string => `${n(cx + r * Math.cos(a))} ${n(cy + r * ry * Math.sin(a))}`;
  const outer = `A${n(r1)} ${n(r1 * ry)} 0 ${large} 1 ${at(r1, a1)}`;
  if (r0 <= 0) return `M${n(cx)} ${n(cy)}L${at(r1, a0)}${outer}z`;
  return `M${at(r1, a0)}${outer}L${at(r0, a1)}A${n(r0)} ${n(r0 * ry)} 0 ${large} 0 ${at(r0, a0)}z`;
}

/* Colour helpers */

const hex = (c: string): [number, number, number] => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)) as [number, number, number];

const toHex = (rgb: number[]): string => `#${rgb.map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, "0")).join("")}`;

/** Mixes two hex colours; t = 0 gives a, 1 gives b. */
export const mix = (a: string, b: string, t: number): string => {
  const x = hex(a);
  const y = hex(b);
  return toHex(x.map((v, i) => v + (y[i] - v) * t));
};

/** Darker (k < 0) or lighter (k > 0) shade of a hex colour. */
export const shade = (c: string, k: number): string => mix(c, k < 0 ? "#000000" : "#ffffff", Math.abs(k));

/** Relative luminance of a hex colour, 0 for black to 1 for white. */
export const luminance = (c: string): number => {
  const [r, gg, b] = hex(c).map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * gg + 0.0722 * b;
};

/** White or near-black, whichever reads better on a solid fill. */
export const inkOn = (c: string): string => {
  const l = luminance(c);
  return (1.05 / (l + 0.05) >= (l + 0.05) / 0.06 ? "#ffffff" : "#14161d");
};
