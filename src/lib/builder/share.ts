import { DEFAULT_PRESET, FONTS, presetById, type Density, type LegendPosition, type Mode, type Theme } from "@/lib/builder/presets";
import { CHART_TYPES, SAMPLE_DATA, type BuilderData, type BuilderType } from "@/lib/builder/theme";
import { isHex } from "@/lib/builder/palette";

/**
 * The Theme Editor's share link: the editor's state, minus whatever matches its preset, as base64url JSON after
 * `#s=`. A link can come from anyone, so reading one accepts only known keys with sane values. Text loses `<`, `>`
 * and any `&` that could start a character reference such as `&lt;`, because FusionCharts shows labels in HTML
 * tooltips; anything else that is off falls back to the default.
 */
export interface EditorState {
  presetId: string;
  theme: Theme;
  type: BuilderType;
  data: BuilderData;
  title: string;
  mode: Mode;
}

export const DEFAULT_TITLE = "Quarterly sales";

/** The most a link carries: the editor's own fields and its data grid stop at the same limits, so a reload loses nothing. */
export const MAX_TEXT = 60;
export const MAX_CATEGORIES = 24;
export const MAX_SERIES = 8;
/** The largest value a chart takes, above or below zero. */
export const MAX_VALUE = 1e9;
const MAX_COLOURS = 12;
const LEGENDS: LegendPosition[] = ["bottom", "right", "top", "none"];
const DENSITIES: Density[] = ["compact", "default", "comfortable"];

interface Shared {
  p?: string;
  m?: Mode;
  y?: BuilderType;
  t?: string;
  d?: BuilderData;
  /** The theme settings that differ from the preset's. A setting the theme no longer has, such as a dark palette, is null. */
  h?: Record<string, unknown>;
}

/** A fresh editor: the default theme on the sample chart, in the given mode. */
export function defaultState(mode: Mode): EditorState {
  return { presetId: DEFAULT_PRESET.id, theme: DEFAULT_PRESET.theme, type: "column", data: SAMPLE_DATA, title: DEFAULT_TITLE, mode };
}

function toBase64Url(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let binary = "";
  bytes.forEach((b) => (binary += String.fromCharCode(b)));
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(value: string): string {
  const binary = atob(value.replace(/-/g, "+").replace(/_/g, "/"));
  return new TextDecoder().decode(Uint8Array.from(binary, (c) => c.charCodeAt(0)));
}

/** The part of a share link after `#s=`. */
export function encodeState(state: EditorState): string {
  const preset = presetById(state.presetId).theme;
  // JSON leaves out a setting that is undefined, which would hand it back to the preset: null says it was taken away.
  const diff = Object.fromEntries(
    Object.entries(state.theme)
      .filter(([k, v]) => JSON.stringify(v) !== JSON.stringify(preset[k as keyof Theme]))
      .map(([k, v]) => [k, v ?? null]),
  );
  const shared: Shared = {
    p: state.presetId,
    m: state.mode,
    ...(state.type !== "column" ? { y: state.type } : {}),
    ...(state.title !== DEFAULT_TITLE ? { t: state.title } : {}),
    ...(JSON.stringify(state.data) !== JSON.stringify(SAMPLE_DATA) ? { d: state.data } : {}),
    ...(Object.keys(diff).length ? { h: diff } : {}),
  };
  return toBase64Url(JSON.stringify(shared));
}

/**
 * Plain text: no tags, no control characters, a sensible length. Anything that isn't a string is dropped. An `&`
 * before a letter, digit or `#` goes too, so `&lt;img&gt;` can't turn back into a tag, while "Sales & marketing" stays.
 */
export function cleanText(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  const text = value
    .replace(/[<>]/g, "")
    .replace(/&+(?=[#a-z0-9])/gi, "")
    .replace(/[\u0000-\u001f\u007f]/g, " ")
    .trim()
    .slice(0, MAX_TEXT);
  return text || undefined;
}

const number = (value: unknown, min: number, max: number) =>
  typeof value === "number" && Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : undefined;

const colours = (value: unknown) =>
  Array.isArray(value) && value.length > 0 && value.length <= MAX_COLOURS && value.every((c) => typeof c === "string" && isHex(c)) ? (value as string[]) : undefined;

function cleanData(value: unknown): BuilderData | undefined {
  if (!value || typeof value !== "object") return undefined;
  const raw = value as { categories?: unknown; series?: unknown };
  if (!Array.isArray(raw.categories) || !Array.isArray(raw.series)) return undefined;
  const categories = raw.categories.slice(0, MAX_CATEGORIES).map((c, i) => cleanText(c) ?? `Item ${i + 1}`);
  const series = raw.series.slice(0, MAX_SERIES).flatMap((s, i) => {
    if (!s || typeof s !== "object") return [];
    const { name, values } = s as { name?: unknown; values?: unknown };
    if (!Array.isArray(values)) return [];
    return [{ name: cleanText(name) ?? `Series ${i + 1}`, values: categories.map((_, j) => number(values[j], -MAX_VALUE, MAX_VALUE) ?? 0) }];
  });
  return categories.length > 0 && series.length > 0 ? { categories, series } : undefined;
}

/** Only the theme settings the editor knows, each checked against its type and range. */
export function cleanTheme(value: unknown): Partial<Theme> {
  if (!value || typeof value !== "object") return {};
  const raw = value as Record<string, unknown>;
  const out: Partial<Theme> = {};
  const palette = colours(raw.palette);
  if (palette) out.palette = palette;
  const darkPalette = colours(raw.darkPalette);
  if (darkPalette) out.darkPalette = darkPalette;
  // A palette generated from a colour serves both modes, so the preset's dark palette is taken away.
  else if (raw.darkPalette === null) out.darkPalette = undefined;
  if (raw.surfaces && typeof raw.surfaces === "object") {
    const surfaces = raw.surfaces as Record<string, unknown>;
    const surface = (mode: Mode) => {
      const s = surfaces[mode] as Record<string, unknown> | undefined;
      const ok = s && ["background", "text", "muted", "grid"].every((k) => typeof s[k] === "string" && isHex(s[k] as string));
      return ok ? { background: s.background as string, text: s.text as string, muted: s.muted as string, grid: s.grid as string } : undefined;
    };
    const light = surface("light");
    const dark = surface("dark");
    if (light && dark) out.surfaces = { light, dark };
  }
  if (typeof raw.font === "string" && FONTS.some((f) => f.id === raw.font)) out.font = raw.font;
  if (typeof raw.legend === "string" && (LEGENDS as string[]).includes(raw.legend)) out.legend = raw.legend as LegendPosition;
  if (typeof raw.density === "string" && (DENSITIES as string[]).includes(raw.density)) out.density = raw.density as Density;
  const ranges: [keyof Theme, number, number][] = [
    ["fontSize", 8, 24],
    ["fillAlpha", 0, 100],
    ["lineWidth", 0.5, 8],
    ["anchorRadius", 1, 12],
    ["gridAlpha", 0, 100],
  ];
  for (const [key, min, max] of ranges) {
    const n = number(raw[key], min, max);
    if (n !== undefined) Object.assign(out, { [key]: n });
  }
  for (const key of ["gradient", "border", "anchors", "gridH", "gridV", "gridDashed", "values", "animation"] as const) {
    if (typeof raw[key] === "boolean") out[key] = raw[key];
  }
  return out;
}

const SAVED_KEY = "fc-theme-editor";

/** The theme this browser saved last time, or null. It passes the same checks as a share link, since storage can be edited. */
export function loadSavedState(siteMode: Mode): EditorState | null {
  try {
    const saved = localStorage.getItem(SAVED_KEY);
    return saved ? decodeState(`#s=${saved}`, siteMode) : null;
  } catch {
    return null;
  }
}

/** Remembers the editor's state in this browser, so the next visit opens where this one left off. */
export function saveState(state: EditorState): void {
  try {
    localStorage.setItem(SAVED_KEY, encodeState(state));
  } catch {
    // Without storage the editor starts fresh next time.
  }
}

/** The editor state in a share link, or null when the link is missing or unreadable. */
export function decodeState(hash: string, siteMode: Mode): EditorState | null {
  if (!hash.startsWith("#s=")) return null;
  let shared: Shared;
  try {
    shared = JSON.parse(fromBase64Url(hash.slice(3))) as Shared;
  } catch {
    return null;
  }
  if (!shared || typeof shared !== "object") return null;
  const preset = presetById(typeof shared.p === "string" ? shared.p : DEFAULT_PRESET.id);
  return {
    presetId: preset.id,
    theme: { ...preset.theme, ...cleanTheme(shared.h) },
    type: CHART_TYPES.some((t) => t.id === shared.y) ? (shared.y as BuilderType) : "column",
    data: cleanData(shared.d) ?? SAMPLE_DATA,
    // A title the reader emptied stays empty; only a link without one gets the default.
    title: typeof shared.t === "string" ? (cleanText(shared.t) ?? "") : DEFAULT_TITLE,
    mode: shared.m === "light" || shared.m === "dark" ? shared.m : siteMode,
  };
}
