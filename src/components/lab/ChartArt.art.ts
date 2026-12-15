export type Pattern = "rose" | "spiro" | "lissajous";
export type PaletteId = "neon" | "aurora" | "ember" | "lumen" | "ink";

export interface ArtSpec {
  pattern: Pattern;
  a: number;
  b: number;
  layers: number;
  density: number;
  palette: PaletteId;
}

export interface Palette {
  id: PaletteId;
  name: string;
  bg: string;
  glow: [string, string];
  glowAlpha: [number, number];
  ramp: string[];
  alpha: [number, number];
  toolbar: string;
}

export const PALETTES: Palette[] = [
  {
    id: "neon",
    name: "Neon",
    bg: "#05040b",
    glow: ["#6a2cff", "#ff2e97"],
    glowAlpha: [42, 26],
    ramp: ["#e8fdff", "#00e5ff", "#4d7cff", "#a24dff", "#ff2e97", "#ffcf3f"],
    alpha: [16, 100],
    toolbar: "#1a1726",
  },
  {
    id: "aurora",
    name: "Aurora",
    bg: "#02080b",
    glow: ["#00b39a", "#3a4dff"],
    glowAlpha: [40, 28],
    ramp: ["#f2fffb", "#7dffd2", "#1ff0b0", "#00bcd6", "#3a6bff", "#9b5cff"],
    alpha: [16, 100],
    toolbar: "#0f1d22",
  },
  {
    id: "ember",
    name: "Ember",
    bg: "#0b0405",
    glow: ["#ff5a1f", "#a3102a"],
    glowAlpha: [40, 30],
    ramp: ["#fff7d1", "#ffd36b", "#ff9a3c", "#ff5a36", "#e0244c", "#8f1540"],
    alpha: [16, 100],
    toolbar: "#221012",
  },
  {
    id: "lumen",
    name: "Lumen",
    bg: "#04050d",
    glow: ["#6d4bff", "#28d9c5"],
    glowAlpha: [44, 22],
    ramp: ["#ffffff", "#c9f7ff", "#28d9c5", "#5b8def", "#6d4bff", "#c04bff"],
    alpha: [16, 100],
    toolbar: "#141628",
  },
  {
    id: "ink",
    name: "Ink",
    bg: "#f3ede1",
    glow: ["#fffaf0", "#e3d6bc"],
    glowAlpha: [90, 40],
    ramp: ["#141433", "#1f2d7a", "#3a2a8c", "#7a1f52", "#a8321e", "#c2701c"],
    alpha: [14, 92],
    toolbar: "#e6dcc8",
  },
];

export const PATTERNS: { id: Pattern; name: string; a: [string, number, number]; b: [string, number, number] }[] = [
  { id: "rose", name: "Rose", a: ["Petals", 2, 12], b: ["Twist", 1, 9] },
  { id: "spiro", name: "Spirograph", a: ["Lobes", 3, 14], b: ["Loops", 1, 13] },
  { id: "lissajous", name: "Lissajous", a: ["Wave X", 1, 9], b: ["Wave Y", 1, 9] },
];

const CURATED: Record<Pattern, [number, number][]> = {
  rose: [[7, 3], [3, 7], [5, 3], [4, 3], [5, 2], [2, 5], [4, 1], [5, 1], [6, 1]],
  spiro: [[9, 4], [7, 3], [11, 4], [8, 3], [9, 2], [10, 3], [11, 3], [7, 2], [5, 2], [13, 5], [12, 5]],
  lissajous: [[3, 2], [3, 4], [5, 4], [4, 3], [5, 3], [2, 5], [5, 6]],
};

export const RANGE = 1.12;
const LUT_SIZE = 48;

function gcd(x: number, y: number): number {
  return y === 0 ? x : gcd(y, x % y);
}

function mix(from: string, to: string, t: number): string {
  const f = parseInt(from.slice(1), 16);
  const g = parseInt(to.slice(1), 16);
  const channel = (shift: number) => Math.round(((f >> shift) & 255) * (1 - t) + ((g >> shift) & 255) * t);
  return `#${((1 << 24) | (channel(16) << 16) | (channel(8) << 8) | channel(0)).toString(16).slice(1)}`;
}

const LUTS = new Map<PaletteId, string[]>(
  PALETTES.map((p) => [
    p.id,
    Array.from({ length: LUT_SIZE }, (_, i) => {
      const pos = (i / (LUT_SIZE - 1)) * (p.ramp.length - 1);
      const lo = Math.min(p.ramp.length - 2, Math.floor(pos));
      return mix(p.ramp[lo], p.ramp[lo + 1], pos - lo);
    }),
  ]),
);

export function paletteOf(id: PaletteId): Palette {
  return PALETTES.find((p) => p.id === id) ?? PALETTES[0];
}

export function clampSpec(spec: ArtSpec): ArtSpec {
  const meta = PATTERNS.find((p) => p.id === spec.pattern) ?? PATTERNS[0];
  const a = Math.min(meta.a[2], Math.max(meta.a[1], Math.round(spec.a)));
  let b = Math.min(meta.b[2], Math.max(meta.b[1], Math.round(spec.b)));
  if (spec.pattern === "spiro") b = Math.min(b, a - 1);
  return { ...spec, a, b };
}

export function surprise(current: ArtSpec, random: () => number): ArtSpec {
  const pick = <T,>(list: T[]) => list[Math.floor(random() * list.length) % list.length];
  const pattern = pick(PATTERNS.map((p) => p.id).filter((p) => p !== current.pattern));
  const [a, b] = pick(CURATED[pattern]);
  const palette = pick(PALETTES.map((p) => p.id).filter((p) => p !== current.palette && p !== "ink"));
  return withLayers(clampSpec({ ...current, pattern, a, b, palette }));
}

export function withLayers(spec: ArtSpec): ArtSpec {
  const { curve, span } = curveFor(spec);
  let length = 0;
  let [px, py] = curve(0, 0, spec.layers);
  for (let i = 1; i <= 1200; i += 1) {
    const [x, y] = curve((i / 1200) * span, 0, spec.layers);
    length += Math.hypot(x - px, y - py);
    px = x;
    py = y;
  }
  const layers = Math.min(LAYER_LIMIT, Math.max(3, Math.floor(spec.density / (length / 0.06))));
  return { ...spec, layers };
}

export function title(spec: ArtSpec): string {
  if (spec.pattern === "rose") return `Rose ${spec.a}/${spec.b}`;
  if (spec.pattern === "spiro") return `Spirograph ${spec.a}:${spec.b}`;
  return `Lissajous ${spec.a}:${spec.b}`;
}

type Curve = (u: number, layer: number, layers: number) => [number, number];

function curveFor(spec: ArtSpec): { curve: Curve; span: number } {
  if (spec.pattern === "rose") {
    const g = gcd(spec.a, spec.b);
    const n = spec.a / g;
    const d = spec.b / g;
    const k = n / d;
    const span = (n * d) % 2 === 1 ? Math.PI * d : 2 * Math.PI * d;
    return {
      span,
      curve: (u, l, layers) => {
        const phase = (l * Math.PI) / (layers * n);
        const r = Math.cos(k * (u + phase)) * (1 - 0.055 * l);
        return [r * Math.cos(u), r * Math.sin(u)];
      },
    };
  }
  if (spec.pattern === "spiro") {
    const R = spec.a;
    const r = spec.b;
    const g = gcd(R, r);
    const span = 2 * Math.PI * (r / g);
    const ratio = (R - r) / r;
    const norm = R - r + 1.05 * r;
    return {
      span,
      curve: (u, l, layers) => {
        const pen = 1.05 * (1 - (0.46 * l) / Math.max(1, layers)) * r;
        const twist = (l * Math.PI) / (layers * R);
        const x = (R - r) * Math.cos(u + twist) + pen * Math.cos(ratio * u - twist);
        const y = (R - r) * Math.sin(u + twist) - pen * Math.sin(ratio * u - twist);
        return [x / norm, y / norm];
      },
    };
  }
  return {
    span: 2 * Math.PI,
    curve: (u, l) => {
      const delta = Math.PI / 4 + l * 0.075;
      const s = 0.74 - 0.03 * l;
      return [s * Math.sin(spec.a * u + delta), s * Math.sin(spec.b * u)];
    },
  };
}

export interface Pose {
  turns: number[];
  scales: number[];
}

export const LAYER_LIMIT = 8;

export function poseAt(t: number): Pose {
  const spin = 0.07 * t;
  const breathe = 1 + 0.035 * Math.sin(0.62 * t);
  const turns: number[] = [];
  const scales: number[] = [];
  for (let l = 0; l < LAYER_LIMIT; l += 1) {
    turns.push(spin + 0.16 * Math.sin(0.21 * t + l * 0.9) * (l % 2 === 0 ? 1 : -1));
    scales.push(breathe * (1 + 0.028 * Math.sin(0.8 * t - l * 0.7)));
  }
  return { turns, scales };
}

export interface FrameInput {
  pose: Pose;
  budget: number;
  size: number;
}

export interface Frame {
  source: Record<string, unknown>;
  points: number;
}

const round = (v: number) => Math.round(v * 10000) / 10000;

export function chartAttributes(spec: ArtSpec, size: number) {
  const palette = paletteOf(spec.palette);
  return {
    chart: {
      theme: "fusion",
      baseFont: "Inter, system-ui, sans-serif",
      bgColor: palette.bg,
      bgAlpha: "100",
      canvasBgAlpha: "0",
      showBorder: "0",
      showCanvasBorder: "0",
      showAlternateHGridColor: "0",
      showAlternateVGridColor: "0",
      numDivLines: "0",
      numVDivLines: "0",
      divLineAlpha: "0",
      vDivLineAlpha: "0",
      showXAxisValues: "0",
      showYAxisValues: "0",
      showXAxisLine: "0",
      showYAxisLine: "0",
      showZeroPlane: "0",
      showVZeroPlane: "0",
      xAxisMinValue: String(-RANGE),
      xAxisMaxValue: String(RANGE),
      yAxisMinValue: String(-RANGE),
      yAxisMaxValue: String(RANGE),
      adjustDiv: "0",
      showLegend: "0",
      showToolTip: "0",
      showHoverEffect: "0",
      enableMouseTracking: "0",
      animation: "0",
      chartLeftMargin: "0",
      chartRightMargin: "0",
      chartTopMargin: "0",
      chartBottomMargin: "0",
      canvasPadding: "0",
      drawAnchors: "1",
      anchorBorderThickness: "0",
      exportEnabled: "1",
      exportFormats: "PNG=Save as PNG|JPG=Save as JPEG|SVG=Save as SVG",
      exportFileName: `chart-art-${title(spec).toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${palette.id}`,
      toolbarButtonColor: palette.toolbar,
      toolbarButtonScale: "1.15",
      toolbarHAlign: "right",
      toolbarVAlign: "top",
    },
    annotations: {
      autoScale: "0",
      groups: [
        {
          id: "glow",
          showBelow: "1",
          items: [
            {
              id: "halo",
              type: "circle",
              x: "$chartCenterX",
              y: "$chartCenterY",
              radius: String(Math.round(size * 0.74)),
              fillColor: `${palette.glow[0]},${palette.bg}`,
              fillAlpha: `${palette.glowAlpha[0]},0`,
              fillRatio: "0,100",
              fillPattern: "radial",
              showBorder: "0",
            },
            {
              id: "core",
              type: "circle",
              x: "$chartCenterX",
              y: "$chartCenterY",
              radius: String(Math.round(size * 0.36)),
              fillColor: `${palette.glow[1]},${palette.bg}`,
              fillAlpha: `${palette.glowAlpha[1]},0`,
              fillRatio: "0,100",
              fillPattern: "radial",
              showBorder: "0",
            },
          ],
        },
      ],
    },
  };
}

const ANCHOR = { seriesName: "anchor", anchorAlpha: "0", anchorBgAlpha: "0", anchorRadius: "1", data: [{ x: 0, y: 0 }] };

export function emptyFrame(spec: ArtSpec, size: number): Record<string, unknown> {
  return { ...chartAttributes(spec, size), dataset: [ANCHOR] };
}

export function buildFrame(spec: ArtSpec, input: FrameInput): Frame {
  const palette = paletteOf(spec.palette);
  const lut = LUTS.get(palette.id) ?? [];
  const { curve, span } = curveFor(spec);
  const layers = spec.layers;
  const perLayer = Math.max(24, Math.floor(input.budget / layers));
  const scale = input.size / 680;
  const dotScale = Math.min(1.3, Math.max(0.8, Math.sqrt(1400 / input.budget)));
  const dataset: Record<string, unknown>[] = [ANCHOR];
  let points = 0;

  for (let l = 0; l < layers; l += 1) {
    const depth = layers > 1 ? l / (layers - 1) : 1;
    const turn = input.pose.turns[l];
    const grow = input.pose.scales[l];
    const cos = Math.cos(turn) * grow;
    const sin = Math.sin(turn) * grow;
    const data = new Array(perLayer);
    for (let i = 0; i < perLayer; i += 1) {
      const [px, py] = curve((i / perLayer) * span, l, layers);
      const tone = Math.max(0, Math.min(1, Math.sqrt(px * px + py * py) * 0.95 + (depth - 0.5) * 0.16));
      data[i] = { x: round(px * cos - py * sin), y: round(px * sin + py * cos), anchorBgColor: lut[Math.round(tone * (LUT_SIZE - 1))] };
    }
    points += perLayer;
    const alpha = String(Math.round(palette.alpha[0] + (palette.alpha[1] - palette.alpha[0]) * depth));
    dataset.push({
      seriesName: `Layer ${l + 1}`,
      anchorRadius: Math.max(1.2, (6.4 - 4.3 * depth) * scale * dotScale).toFixed(2),
      anchorBgAlpha: alpha,
      anchorAlpha: alpha,
      anchorBorderThickness: "0",
      anchorSides: "0",
      data,
    });
  }

  return { source: { ...chartAttributes(spec, input.size), dataset }, points };
}
