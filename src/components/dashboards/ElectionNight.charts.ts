import { hoverFill, mapHover } from "@/lib/map-hover";
import { chartSkin, type ChartMode } from "@/lib/skins";
import { clock, MAJORITY, TOTAL_EV, type Election, type Party, type Pick, type StateRace, type Tally, type Tier } from "@/components/dashboards/ElectionNight.sim";

export const PARTIES = [
  { name: "Harbor Party", short: "Harbor", color: { dark: "#4c8dff", light: "#1d5fd1" } },
  { name: "Summit Party", short: "Summit", color: { dark: "#ff5a5f", light: "#d7263d" } },
] as const;

const BASE: Record<ChartMode, string> = { dark: "#14161d", light: "#ffffff" };
const INK: Record<ChartMode, string> = { dark: "#e8ebf2", light: "#14161d" };
const OUTSIDE_LABELS = new Set(["DE", "MD", "DC", "RI"]);
const STRENGTH: Record<Tier, number> = { Safe: 1, Likely: 0.68, Lean: 0.42 };

export const NEUTRAL = {
  open: { dark: "#232733", light: "#eceff5" },
  counting: { dark: "#3a4050", light: "#cfd5e0" },
  bar: { dark: "#2a2f3d", light: "#e3e7ef" },
};

function mix(a: string, b: string, t: number): string {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  return `#${pa.map((v, i) => Math.round(v * t + pb[i] * (1 - t)).toString(16).padStart(2, "0")).join("")}`;
}

function readableOn(fill: string): string {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(fill.slice(i, i + 2), 16) / 255);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.5 ? "#14161d" : "#f3f5f9";
}

export const partyColor = (party: Party, mode: ChartMode) => PARTIES[party].color[mode];

export const shade = (party: Party, tier: Tier, mode: ChartMode) => mix(partyColor(party, mode), BASE[mode], STRENGTH[tier]);

function fillOf(s: StateRace, pick: Pick, flipped: boolean, minute: number, mode: ChartMode): string {
  if (pick === null) return minute >= s.close ? NEUTRAL.counting[mode] : NEUTRAL.open[mode];
  if (flipped) return shade(pick, pick === s.winner ? s.tier : "Likely", mode);
  return shade(pick, s.tier, mode);
}

function tip(s: StateRace, pick: Pick, flipped: boolean, minute: number): string {
  const head = `<b>${s.name}</b>{br}${s.ev} electoral votes{br}`;
  const result = `${PARTIES[s.winner].short} +${s.margin.toFixed(1)}`;
  if (flipped) return `${head}Your pick: ${pick === null ? "uncalled" : PARTIES[pick].short}`;
  if (pick !== null) return `${head}${result}, called ${clock(s.at)}`;
  if (minute >= s.close) return `${head}Counting, too early to call`;
  return `${head}Polls close ${clock(s.close)}`;
}

export function mapSource(election: Election, picks: Record<string, Pick>, flips: Set<string>, minute: number, mode: ChartMode, labels: boolean) {
  return {
    chart: {
      ...chartSkin(mode),
      animation: "0",
      showLegend: "0",
      showLabels: labels ? "1" : "0",
      useSNameInLabels: "1",
      showMarkerLabels: "0",
      nullEntityColor: NEUTRAL.open[mode],
      entityBorderColor: BASE[mode],
      entityBorderThickness: "1",
      entityBorderAlpha: "100",
      ...mapHover(mode),
      showToolTip: "1",
      chartTopMargin: "0",
      chartBottomMargin: "0",
      chartLeftMargin: "0",
      chartRightMargin: "0",
    },
    data: election.states.map((s) => {
      const pick = picks[s.id];
      const flipped = flips.has(s.id);
      const color = fillOf(s, pick, flipped, minute, mode);
      const contrast = readableOn(color);
      return {
        id: s.id,
        value: String(s.ev),
        color,
        // Uncalled states are grey: a lifted grey reads as another state, so they keep their fill and show the outline only.
        ...(pick === null ? { fillHoverColor: color } : hoverFill(color, mode)),
        fontColor: OUTSIDE_LABELS.has(s.id) ? INK[mode] : contrast,
        fontSize: "10",
        ...(flipped ? { borderColor: INK[mode], borderThickness: "2" } : {}),
        toolText: tip(s, pick, flipped, minute),
      };
    }),
  };
}

export function raceSource(tally: Tally, mode: ChartMode) {
  const ink = mode === "dark" ? "#e8ebf2" : "#14161d";
  return {
    chart: {
      ...chartSkin(mode),
      showLegend: "0",
      showValues: "0",
      showLabels: "0",
      showYAxisValues: "0",
      numDivLines: "0",
      divLineAlpha: "0",
      showSum: "0",
      yAxisMinValue: "0",
      yAxisMaxValue: String(TOTAL_EV),
      plotSpacePercent: "0",
      chartTopMargin: "6",
      chartBottomMargin: "6",
      chartLeftMargin: "0",
      chartRightMargin: "0",
      canvasPadding: "0",
      canvasTopPadding: "0",
      canvasBottomPadding: "0",
      drawCrossLine: "0",
      animation: "1",
      animationDuration: "0.5",
      plotToolText: "$seriesName{br}<b>$dataValue</b> electoral votes",
    },
    categories: [{ category: [{ label: "Electoral votes" }] }],
    dataset: [
      { seriesname: PARTIES[0].name, color: partyColor(0, mode), data: [{ value: String(tally.ev[0]) }] },
      { seriesname: "Uncalled", color: NEUTRAL.bar[mode], data: [{ value: String(tally.ev[2]) }] },
      { seriesname: PARTIES[1].name, color: partyColor(1, mode), data: [{ value: String(tally.ev[1]) }] },
    ],
    trendlines: [
      {
        line: [{ startValue: String(MAJORITY), color: ink, thickness: "2", alpha: "90", displayValue: " ", showOnTop: "1" }],
      },
    ],
  };
}

export function needleSource(summitChance: number, mode: ChartMode) {
  const ink = mode === "dark" ? "#e8ebf2" : "#14161d";
  const bands: [number, number, Party, Tier][] = [
    [0, 10, 0, "Safe"],
    [10, 30, 0, "Likely"],
    [30, 50, 0, "Lean"],
    [50, 70, 1, "Lean"],
    [70, 90, 1, "Likely"],
    [90, 100, 1, "Safe"],
  ];
  return {
    chart: {
      ...chartSkin(mode),
      lowerLimit: "0",
      upperLimit: "100",
      showValue: "0",
      showTickValues: "0",
      showTickMarks: "1",
      majorTMNumber: "11",
      minorTMNumber: "0",
      majorTMHeight: "6",
      majorTMColor: mode === "dark" ? "#6a7186" : "#8990a2",
      majorTMAlpha: "60",
      gaugeInnerRadius: "72%",
      showGaugeBorder: "0",
      gaugeFillMix: "{light-0}",
      gaugeFillRatio: "100",
      pivotRadius: "7",
      pivotFillColor: ink,
      pivotFillAlpha: "100",
      showPivotBorder: "0",
      chartTopMargin: "4",
      chartBottomMargin: "4",
      animation: "1",
      animationDuration: "0.8",
      refreshInterval: "0.5",
      updateInterval: "0.25",
      plotToolText: "Summit chance <b>$value%</b>",
    },
    colorRange: {
      color: bands.map(([min, max, party, tier]) => ({ minValue: String(min), maxValue: String(max), code: shade(party, tier, mode) })),
    },
    dials: { dial: [{ value: summitChance.toFixed(1), bgColor: ink, borderAlpha: "0", baseWidth: "8", topWidth: "1", rearExtension: "10" }] },
  };
}
