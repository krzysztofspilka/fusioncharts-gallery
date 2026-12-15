export type Harmony = "monochrome" | "analogous" | "complementary" | "triadic" | "vibrant";

export const HARMONIES: { id: Harmony; label: string }[] = [
  { id: "vibrant", label: "Vibrant" },
  { id: "analogous", label: "Analogous" },
  { id: "complementary", label: "Complementary" },
  { id: "triadic", label: "Triadic" },
  { id: "monochrome", label: "Monochrome" },
];

interface Hsl {
  h: number;
  s: number;
  l: number;
}

export function isHex(value: string): boolean {
  return /^#[0-9a-f]{6}$/i.test(value);
}

export function hexToHsl(hex: string): Hsl {
  const n = parseInt(hex.slice(1), 16);
  const r = ((n >> 16) & 255) / 255;
  const g = ((n >> 8) & 255) / 255;
  const b = (n & 255) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return { h: 0, s: 0, l: l * 100 };
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  const h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return { h: h * 60, s: s * 100, l: l * 100 };
}

export function hslToHex({ h, s, l }: Hsl): string {
  const hh = ((h % 360) + 360) % 360;
  const ss = Math.max(0, Math.min(100, s)) / 100;
  const ll = Math.max(0, Math.min(100, l)) / 100;
  const k = (n: number) => (n + hh / 30) % 12;
  const a = ss * Math.min(ll, 1 - ll);
  const f = (n: number) => ll - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return `#${[f(0), f(8), f(4)].map((x) => Math.round(x * 255).toString(16).padStart(2, "0")).join("")}`;
}

export function generatePalette(base: string, harmony: Harmony, size = 8): string[] {
  const { h, s, l } = hexToHsl(isHex(base) ? base : "#6d4bff");
  const sat = Math.max(s, 45);
  const mid = Math.min(Math.max(l, 42), 62);
  switch (harmony) {
    case "monochrome":
      return Array.from({ length: size }, (_, i) => hslToHex({ h, s: sat - i * 3, l: 28 + (i * 50) / (size - 1) }));
    case "analogous":
      return Array.from({ length: size }, (_, i) => hslToHex({ h: h + (i - 2) * 22, s: sat, l: mid + (i % 2 ? 10 : 0) }));
    case "complementary":
      return Array.from({ length: size }, (_, i) => hslToHex({ h: h + (i % 2 ? 180 : 0) + Math.floor(i / 2) * 14, s: sat, l: mid + Math.floor(i / 2) * 7 - 7 }));
    case "triadic":
      return Array.from({ length: size }, (_, i) => hslToHex({ h: h + (i % 3) * 120 + Math.floor(i / 3) * 18, s: sat, l: mid + Math.floor(i / 3) * 9 - 4 }));
    case "vibrant":
      return Array.from({ length: size }, (_, i) => hslToHex({ h: h + (i * 360) / size, s: Math.max(sat, 70), l: i % 2 ? mid + 6 : mid }));
  }
}

export function readableOn(hex: string): string {
  const n = parseInt(hex.slice(1), 16);
  const lum = 0.2126 * ((n >> 16) & 255) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255);
  return lum > 150 ? "#14161d" : "#ffffff";
}
