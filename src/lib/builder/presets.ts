import type { Vision } from "@/lib/builder/a11y";

export type Mode = "light" | "dark";
export type Density = "compact" | "default" | "comfortable";
export type LegendPosition = "bottom" | "right" | "top" | "none";

interface Surface {
  background: string;
  text: string;
  muted: string;
  grid: string;
}

export interface Theme {
  palette: string[];
  darkPalette?: string[];
  surfaces: Record<Mode, Surface>;
  font: string;
  fontSize: number;
  fillAlpha: number;
  gradient: boolean;
  border: boolean;
  lineWidth: number;
  anchors: boolean;
  anchorRadius: number;
  gridH: boolean;
  gridV: boolean;
  gridDashed: boolean;
  gridAlpha: number;
  values: boolean;
  legend: LegendPosition;
  density: Density;
  animation: boolean;
}

export interface Preset {
  id: string;
  name: string;
  theme: Theme;
  note?: string;
  vision?: Vision;
  checks?: Vision[];
}

export const FONTS: { id: string; label: string; stack: string }[] = [
  { id: "sans", label: "Sans", stack: "Inter, system-ui, -apple-system, Segoe UI, Roboto, sans-serif" },
  { id: "serif", label: "Serif", stack: "Iowan Old Style, Palatino Linotype, Georgia, serif" },
  { id: "mono", label: "Mono", stack: "SF Mono, JetBrains Mono, Menlo, Consolas, monospace" },
  { id: "rounded", label: "Rounded", stack: "ui-rounded, SF Pro Rounded, Nunito, system-ui, sans-serif" },
  { id: "arial", label: "Arial", stack: "Arial, Helvetica, sans-serif" },
];

const base: Theme = {
  palette: ["#6d4bff", "#28d9c5", "#5b8def", "#f5a623", "#ff6b9d", "#9b6dff", "#3dd68c", "#ff7a59"],
  surfaces: {
    light: { background: "#ffffff", text: "#14161d", muted: "#5a6175", grid: "#0b0c10" },
    dark: { background: "#14161d", text: "#e8ebf2", muted: "#9098aa", grid: "#ffffff" },
  },
  font: "sans",
  fontSize: 12,
  fillAlpha: 92,
  gradient: false,
  border: false,
  lineWidth: 2.5,
  anchors: true,
  anchorRadius: 4,
  gridH: true,
  gridV: false,
  gridDashed: false,
  gridAlpha: 10,
  values: false,
  legend: "bottom",
  density: "default",
  animation: true,
};

const preset = (id: string, name: string, overrides: Partial<Theme>): Preset => ({ id, name, theme: { ...base, ...overrides } });

export const PRESETS: Preset[] = [
  // The nova themes of FusionCharts 4.3 ("Modern Light" and "Modern Dark"), as a starting point to adjust.
  preset("nova", "Nova", {
    palette: ["#1A9D70", "#8A6EFF", "#E95F10", "#348CEF", "#0E98B0", "#F0507A", "#D6469E", "#AD851A"],
    darkPalette: ["#1FBD87", "#8A6EFF", "#F0722A", "#3E92F0", "#12C0DE", "#F0507A", "#D6469E", "#C99A1E"],
    surfaces: {
      light: { background: "#ffffff", text: "#1F2333", muted: "#666B80", grid: "#7182B4" },
      dark: { background: "#0D0D10", text: "#F4F5F9", muted: "#8A90A8", grid: "#82ABFF" },
    },
    font: "arial",
    fontSize: 13,
    fillAlpha: 100,
    lineWidth: 2,
    anchors: false,
    // At 12% these grid colours give nova's own grid lines, #EEF0F6 on white and #1B2036 on #0D0D10.
    gridAlpha: 12,
  }),
  preset("fusion", "Fusion", {}),
  preset("midnight", "Midnight", {
    palette: ["#4cc9f0", "#4361ee", "#7209b7", "#f72585", "#4895ef", "#b5179e", "#3a0ca3", "#560bad"],
    surfaces: {
      light: { background: "#f4f7ff", text: "#0b1437", muted: "#4a5578", grid: "#0b1437" },
      dark: { background: "#0b1437", text: "#e6ecff", muted: "#8f9bc7", grid: "#c7d2ff" },
    },
    gridDashed: true,
    gridAlpha: 16,
    lineWidth: 2,
    anchors: false,
  }),
  preset("paper", "Paper", {
    palette: ["#c8553d", "#588b8b", "#f2a541", "#4b3f72", "#8d6a9f", "#7a9e7e", "#2e4057", "#d4a373"],
    surfaces: {
      light: { background: "#faf6ee", text: "#2b2620", muted: "#6f665a", grid: "#2b2620" },
      dark: { background: "#231f1a", text: "#f1e9dc", muted: "#b3a796", grid: "#f1e9dc" },
    },
    font: "serif",
    fontSize: 13,
    fillAlpha: 85,
    gridAlpha: 14,
    anchorRadius: 3,
    density: "comfortable",
  }),
  preset("neon", "Neon", {
    palette: ["#ff2bd6", "#00f0ff", "#c6ff00", "#ff9100", "#7c4dff", "#00e676", "#ff1744", "#ffea00"],
    surfaces: {
      light: { background: "#ffffff", text: "#120024", muted: "#5b4a73", grid: "#120024" },
      dark: { background: "#07000f", text: "#f5e9ff", muted: "#a08cc2", grid: "#ff2bd6" },
    },
    gradient: true,
    lineWidth: 3.5,
    anchorRadius: 5,
    gridAlpha: 12,
  }),
  preset("pastel", "Pastel", {
    palette: ["#a0c4ff", "#ffadad", "#caffbf", "#ffd6a5", "#bdb2ff", "#9bf6ff", "#fdffb6", "#ffc6ff"],
    surfaces: {
      light: { background: "#fdfcff", text: "#3d3a4b", muted: "#7c7891", grid: "#3d3a4b" },
      dark: { background: "#25232f", text: "#f2efff", muted: "#a9a4c0", grid: "#f2efff" },
    },
    font: "rounded",
    fillAlpha: 100,
    border: true,
    anchorRadius: 5,
    density: "comfortable",
  }),
  preset("mono", "Mono", {
    palette: ["#14161d", "#4a4f5c", "#7d8391", "#b0b5c0", "#2f6bff", "#5f6470", "#959aa6", "#cfd3da"],
    surfaces: {
      light: { background: "#ffffff", text: "#14161d", muted: "#5f6470", grid: "#14161d" },
      dark: { background: "#0d0e11", text: "#f2f3f5", muted: "#9ba0ab", grid: "#ffffff" },
    },
    font: "mono",
    fontSize: 11,
    lineWidth: 1.5,
    anchors: false,
    gridAlpha: 8,
    density: "compact",
  }),
  preset("terminal", "Terminal", {
    palette: ["#33ff66", "#00c853", "#b2ff59", "#69f0ae", "#ffd740", "#18ffff", "#76ff03", "#64dd17"],
    surfaces: {
      light: { background: "#f3fff5", text: "#0b3d17", muted: "#2e6b3c", grid: "#0b3d17" },
      dark: { background: "#020a04", text: "#33ff66", muted: "#1fa346", grid: "#33ff66" },
    },
    font: "mono",
    gridDashed: true,
    gridV: true,
    gridAlpha: 14,
    lineWidth: 2,
    anchorRadius: 3,
  }),
  preset("sunset", "Sunset", {
    palette: ["#ff5e5b", "#ff9a3c", "#ffce45", "#d84797", "#7b2cbf", "#ff7aa2", "#f25c05", "#9d4edd"],
    surfaces: {
      light: { background: "#fff8f3", text: "#3a1e1b", muted: "#8a5a50", grid: "#3a1e1b" },
      dark: { background: "#1d0f1f", text: "#ffe9e1", muted: "#c59a9a", grid: "#ffe9e1" },
    },
    gradient: true,
    fillAlpha: 95,
  }),
  preset("ocean", "Ocean", {
    palette: ["#006d77", "#83c5be", "#118ab2", "#06d6a0", "#073b4c", "#48cae4", "#90e0ef", "#0096c7"],
    surfaces: {
      light: { background: "#f2fbfc", text: "#06303a", muted: "#3f6b74", grid: "#06303a" },
      dark: { background: "#031a20", text: "#e0f7fa", muted: "#86b5bd", grid: "#e0f7fa" },
    },
    lineWidth: 2,
  }),
  preset("forest", "Forest", {
    palette: ["#2d6a4f", "#bc6c25", "#4a7fa7", "#a8763e", "#6a994e", "#8c5e83", "#386641", "#dda15e"],
    darkPalette: ["#74c69d", "#f4a261", "#8ecae6", "#e9c46a", "#a7c957", "#d4a5c9", "#52b788", "#ffd6a5"],
    surfaces: {
      light: { background: "#f6f8f2", text: "#1f2a1c", muted: "#5b6b55", grid: "#1f2a1c" },
      dark: { background: "#0f1a14", text: "#e6efe4", muted: "#94a894", grid: "#e6efe4" },
    },
    font: "rounded",
    fillAlpha: 90,
    lineWidth: 2,
    gridDashed: true,
    gridAlpha: 12,
  }),
  preset("colorblind", "Colorblind safe", {
    palette: ["#0072b2", "#e69f00", "#009e73", "#cc79a7", "#56b4e9", "#d55e00", "#f0e442", "#999999"],
    border: true,
  }),
];

export function paletteFor(theme: Theme, mode: Mode): string[] {
  return mode === "dark" && theme.darkPalette ? theme.darkPalette : theme.palette;
}

interface AccessibleDefinition {
  id: string;
  name: string;
  note: string;
  vision: Vision;
  checks?: Vision[];
  light: string[];
  dark: string[];
  overrides?: Partial<Theme>;
}

const ACCESSIBLE_DEFINITIONS: AccessibleDefinition[] = [
  { id: "a11y-universal", name: "Universal", note: "Safe for every common type", vision: "deuteranopia", checks: ["protanopia", "deuteranopia", "tritanopia"], light: ["#3b85ce", "#db6e00", "#007a5a", "#b0407f", "#8a6100", "#6a7eaf"], dark: ["#66c2ff", "#e69f00", "#2bbf8f", "#cc79a7", "#f0e442", "#f08a4b"] },
  { id: "a11y-protanopia", name: "Protanopia", note: "No red cones", vision: "protanopia", light: ["#004488", "#b8860b", "#11659c", "#7a5c00", "#5a86c8", "#222255"], dark: ["#66aaee", "#ddaa33", "#aaccff", "#ffdd88", "#4477aa", "#bbbbbb"] },
  { id: "a11y-protanomaly", name: "Protanomaly", note: "Weak red cones", vision: "protanomaly", light: ["#136daa", "#bd7100", "#33448a", "#805900", "#5b8fd6", "#4b4b4b"], dark: ["#19a5e1", "#e6a817", "#99bbee", "#ffd166", "#5b8def", "#cccccc"] },
  { id: "a11y-deuteranopia", name: "Deuteranopia", note: "No green cones", vision: "deuteranopia", light: ["#005a9c", "#c25a00", "#4f7cc4", "#704300", "#2a2a6e", "#9a6a2a"], dark: ["#6cb4f0", "#ff9933", "#a8c9fa", "#ffcc66", "#5577cc", "#e0e0e0"] },
  { id: "a11y-deuteranomaly", name: "Deuteranomaly", note: "Weak green cones, the most common type", vision: "deuteranomaly", light: ["#0957a5", "#d36317", "#6a5acd", "#8f6b00", "#2f8fbf", "#555555"], dark: ["#64a8ff", "#ff8c42", "#b39ddb", "#ffd54f", "#47c8ff", "#d0d0d0"] },
  { id: "a11y-tritanopia", name: "Tritanopia", note: "No blue cones", vision: "tritanopia", light: ["#ba3021", "#0a5748", "#8e2a57", "#2e7d32", "#b03b46", "#37474f"], dark: ["#ff6b6b", "#4dd0b4", "#f98bac", "#7fd47f", "#ffab91", "#cfd8dc"] },
  { id: "a11y-tritanomaly", name: "Tritanomaly", note: "Weak blue cones", vision: "tritanomaly", light: ["#c62828", "#00796b", "#6a1b9a", "#2e7d32", "#ad1457", "#424242"], dark: ["#ef5350", "#4db6ac", "#ce93d8", "#81c784", "#f48fb1", "#e0e0e0"] },
  { id: "a11y-achromatopsia", name: "Achromatopsia", note: "No colour vision, contrast by lightness", vision: "achromatopsia", light: ["#0b0e14", "#3b291c", "#38515e", "#876d48", "#9a8eb4"], dark: ["#516997", "#b38360", "#9bb6c3", "#e1d7c8", "#fefefe"] },
  { id: "a11y-low-vision", name: "Low vision", note: "High contrast with large text", vision: "normal", checks: ["normal", "deuteranopia"], light: ["#003d99", "#b30000", "#006600", "#5c2d91", "#a46337", "#000000"], dark: ["#66b3ff", "#ff6666", "#66ff66", "#d9b3ff", "#ffcc33", "#ffffff"], overrides: { fontSize: 15, lineWidth: 4, anchorRadius: 6, values: true, gridAlpha: 22 } },
  { id: "a11y-calm", name: "Calm focus", note: "Fewer colours and no motion for easier reading", vision: "normal", checks: ["normal", "deuteranopia"], light: ["#1f5fa8", "#b3541e", "#4d7a2a", "#7d57a2", "#2f7d7d"], dark: ["#56a9e1", "#d48754", "#9cc97a", "#b9a3e0", "#7ac7c7"], overrides: { animation: false, values: true, density: "comfortable", fillAlpha: 85 } },
];

const accessible = ({ id, name, note, vision, checks, light, dark, overrides = {} }: AccessibleDefinition): Preset => ({
  id,
  name,
  note,
  vision,
  checks: checks ?? [vision],
  theme: { ...base, palette: light, darkPalette: dark, border: true, anchors: true, anchorRadius: 5, lineWidth: 3, ...overrides },
});

export const ACCESSIBLE_PRESETS: Preset[] = ACCESSIBLE_DEFINITIONS.map(accessible);

const ALL_PRESETS: Preset[] = [...PRESETS, ...ACCESSIBLE_PRESETS];

export const DEFAULT_PRESET = PRESETS[0];

export function presetById(id: string): Preset {
  return ALL_PRESETS.find((p) => p.id === id) ?? DEFAULT_PRESET;
}
