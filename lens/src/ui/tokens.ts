/**
 * Lens design tokens: one small set, used by the SDK interface, by the charts Lens draws
 * with FusionCharts, and (through demo/tokens.css, kept in step by a test) by the pages
 * built around the SDK.
 *
 * The look is paper, ink and hairlines, with one warm accent that marks where the viewer
 * is: the Lens mark, the current check, the focus ring. Controls are ink on paper. Data
 * marks use a separate, cool-first series palette, so interface colour never reads as data.
 *
 * Plain data only: nothing here touches the DOM.
 */

export type ThemeName = 'light' | 'dark';

export interface Palette {
  surface: string;
  surfaceSubtle: string;
  text: string;
  textMuted: string;
  border: string;
  controlBorder: string;
  accent: string;
  accentText: string;
  focus: string;
  warning: string;
  warningSurface: string;
  highlight: string;
  shadow: string;
}

/**
 * Interface colours. Text pairs are at least 4.5:1 and control borders and focus rings at
 * least 3:1 against every surface they sit on (checked in styles.test.ts).
 */
export const PALETTES: Readonly<Record<ThemeName, Palette>> = {
  light: {
    surface: '#fcfbf8',
    surfaceSubtle: '#f3f1eb',
    text: '#1c1b18',
    textMuted: '#5c584f',
    border: '#e3dfd5',
    controlBorder: '#8a8478',
    accent: '#c2410c',
    accentText: '#ffffff',
    focus: '#c2410c',
    warning: '#7a4a00',
    warningSurface: '#faf0d7',
    highlight: '#efece4',
    shadow: '0 0 0 1px rgba(28, 27, 24, 0.06), 0 16px 48px rgba(28, 27, 24, 0.14)',
  },
  dark: {
    surface: '#171614',
    surfaceSubtle: '#211f1c',
    text: '#eeebe4',
    textMuted: '#aba69b',
    border: '#35322d',
    controlBorder: '#7f7a6f',
    accent: '#f08a5d',
    accentText: '#1a120c',
    focus: '#f08a5d',
    warning: '#f0c674',
    warningSurface: '#2e2613',
    highlight: '#2a2824',
    shadow: '0 0 0 1px rgba(255, 255, 255, 0.06), 0 16px 48px rgba(0, 0, 0, 0.6)',
  },
};

/** System font stacks only: nothing is ever requested from the network. */
export const FONTS = {
  /** Interface text. */
  sans: 'system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
  /**
   * The verified sentence and headings: an editorial serif that is already on the device.
   * Faces with lining figures come first, because the sentences are full of numbers.
   */
  display:
    'ui-serif, "Iowan Old Style", "Palatino Linotype", Palatino, "Sitka Text", Cambria, "Noto Serif", "DejaVu Serif", Georgia, serif',
  mono: 'ui-monospace, SFMono-Regular, Menlo, Consolas, "Liberation Mono", monospace',
} as const;

/** Type scale in em of the base size (14px by default). */
export const TYPE_SCALE = {
  /** Eyebrows and labels: uppercase, tracked. */
  label: 0.79,
  /** Meta lines, scope, tables. */
  small: 0.93,
  body: 1,
  /** Supporting sentences. */
  lead: 1.14,
  /** The verified sentence in a compact view. */
  headline: 1.5,
  /** The verified sentence where there is room. */
  display: 1.86,
} as const;

/** Spacing steps in units of the 4px base. */
export const SPACE_STEPS = [1, 2, 3, 4, 6, 8, 12] as const;

export const MOTION = {
  /** Small state changes: a disclosure, a hover. */
  quick: '120ms',
  /** The workspace arriving. */
  enter: '220ms',
  ease: 'cubic-bezier(0.2, 0, 0, 1)',
} as const;

// ── Charts ──────────────────────────────────────────────────────────────────

export interface ChartPalette {
  /** What the chart sits on. Marks are checked for contrast against it. */
  surface: string;
  /** Values and category labels. */
  text: string;
  /** Axis ticks. */
  textMuted: string;
  /** Hairline gridlines: one step off the surface. */
  grid: string;
  /** The axis line marks stand on. */
  baseline: string;
  /**
   * Series colours in fixed order, never cycled. Validated with the dataviz palette
   * checker against `surface` in each theme, adjacent pairs: lightness band, chroma floor,
   * colour-vision separation and 3:1 contrast all pass. Charts where any two marks can
   * touch (scatter, small multiples) may use the first two only.
   */
  series: readonly string[];
  tooltipSurface: string;
  tooltipText: string;
}

export const CHART_PALETTES: Readonly<Record<ThemeName, ChartPalette>> = {
  light: {
    surface: PALETTES.light.surface,
    text: PALETTES.light.text,
    textMuted: PALETTES.light.textMuted,
    grid: '#e9e5db',
    baseline: '#bdb7a9',
    series: ['#2f6fb0', '#c9662b', '#1f8f7a', '#b98a1a', '#8a5a9e', '#6b8a3a'],
    tooltipSurface: '#1c1b18',
    tooltipText: '#fcfbf8',
  },
  dark: {
    surface: PALETTES.dark.surface,
    text: PALETTES.dark.text,
    textMuted: PALETTES.dark.textMuted,
    grid: '#2c2a26',
    baseline: '#57534b',
    series: ['#5b9bd8', '#dd7d45', '#3fae98', '#c2932a', '#a97bbd', '#84a650'],
    tooltipSurface: '#eeebe4',
    tooltipText: '#171614',
  },
};

/** How a Lens-owned chart is dressed. Every value is a plain colour or font name. */
export interface ChartAppearance extends ChartPalette {
  theme: ThemeName;
  font: string;
}

export function chartAppearance(theme: ThemeName): ChartAppearance {
  return { theme, font: FONTS.sans, ...CHART_PALETTES[theme] };
}
