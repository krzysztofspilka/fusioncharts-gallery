export type Vision = "normal" | "protanopia" | "protanomaly" | "deuteranopia" | "deuteranomaly" | "tritanopia" | "tritanomaly" | "achromatopsia";

export const VISIONS: { id: Vision; label: string }[] = [
  { id: "normal", label: "Typical vision" },
  { id: "protanopia", label: "Protanopia" },
  { id: "protanomaly", label: "Protanomaly" },
  { id: "deuteranopia", label: "Deuteranopia" },
  { id: "deuteranomaly", label: "Deuteranomaly" },
  { id: "tritanopia", label: "Tritanopia" },
  { id: "tritanomaly", label: "Tritanomaly" },
  { id: "achromatopsia", label: "Achromatopsia" },
];

type Matrix = [number, number, number, number, number, number, number, number, number];

export const CVD_MATRICES: Record<Exclude<Vision, "normal" | "achromatopsia">, Matrix> = {
  protanopia: [0.152286, 1.052583, -0.204868, 0.114503, 0.786281, 0.099216, -0.003882, -0.048116, 1.051998],
  protanomaly: [0.38545, 0.769005, -0.154455, 0.100526, 0.829802, 0.069673, -0.007442, -0.02219, 1.029632],
  deuteranopia: [0.367322, 0.860646, -0.227968, 0.280085, 0.672501, 0.047413, -0.01182, 0.04294, 0.968881],
  deuteranomaly: [0.498864, 0.674741, -0.173604, 0.205199, 0.754872, 0.039929, -0.011131, 0.030969, 0.980162],
  tritanopia: [1.255528, -0.076749, -0.178779, -0.078411, 0.930809, 0.147602, 0.004733, 0.691367, 0.3039],
  tritanomaly: [1.104996, -0.046633, -0.058363, -0.032137, 0.971635, 0.060503, 0.001336, 0.317922, 0.680742],
};

const toLinear = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const toGamma = (c: number) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);
const clamp = (c: number) => Math.min(1, Math.max(0, c));

function rgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

function hex([r, g, b]: [number, number, number]): string {
  return `#${[r, g, b].map((c) => Math.round(clamp(c) * 255).toString(16).padStart(2, "0")).join("")}`;
}

export function luminance(color: string): number {
  const [r, g, b] = rgb(color).map(toLinear);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

export function simulate(color: string, vision: Vision): string {
  if (vision === "normal") return color;
  const lin = rgb(color).map(toLinear) as [number, number, number];
  if (vision === "achromatopsia") {
    const y = toGamma(0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2]);
    return hex([y, y, y]);
  }
  const m = CVD_MATRICES[vision];
  const out = [0, 1, 2].map((i) => m[i * 3] * lin[0] + m[i * 3 + 1] * lin[1] + m[i * 3 + 2] * lin[2]);
  return hex(out.map((c) => toGamma(clamp(c))) as [number, number, number]);
}

function lab(color: string): [number, number, number] {
  const [r, g, b] = rgb(color).map(toLinear);
  const x = (0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047;
  const y = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  const z = (0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883;
  const f = (t: number) => (t > 216 / 24389 ? Math.cbrt(t) : (24389 / 27 * t + 16) / 116);
  return [116 * f(y) - 16, 500 * (f(x) - f(y)), 200 * (f(y) - f(z))];
}

export function deltaE(a: string, b: string): number {
  const [l1, a1, b1] = lab(a);
  const [l2, a2, b2] = lab(b);
  return Math.hypot(l1 - l2, a1 - a2, b1 - b2);
}

export interface Assessment {
  minContrast: number;
  minDistance: number;
  passesContrast: boolean;
  passesDistinct: boolean;
}

export const MIN_CONTRAST = 3;
export const MIN_DISTANCE = 12;

export function assess(palette: string[], background: string, vision: Vision, count = 6): Assessment {
  const colors = palette.slice(0, count).map((c) => simulate(c, vision));
  let minDistance = Infinity;
  for (let i = 0; i < colors.length; i += 1) for (let j = i + 1; j < colors.length; j += 1) minDistance = Math.min(minDistance, deltaE(colors[i], colors[j]));
  const minContrast = Math.min(...palette.slice(0, count).map((c) => contrast(c, background)));
  return { minContrast, minDistance, passesContrast: minContrast >= MIN_CONTRAST, passesDistinct: minDistance >= MIN_DISTANCE };
}

export function colorMatrixValues(vision: Vision): string | null {
  if (vision === "normal") return null;
  if (vision === "achromatopsia") return "0.2126 0.7152 0.0722 0 0 0.2126 0.7152 0.0722 0 0 0.2126 0.7152 0.0722 0 0 0 0 0 1 0";
  const m = CVD_MATRICES[vision];
  return `${m[0]} ${m[1]} ${m[2]} 0 0 ${m[3]} ${m[4]} ${m[5]} 0 0 ${m[6]} ${m[7]} ${m[8]} 0 0 0 0 0 1 0`;
}
