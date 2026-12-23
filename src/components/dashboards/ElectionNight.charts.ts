import { hoverFill, mapHover } from "@/lib/map-hover";
import { chartSkin, type ChartMode } from "@/lib/skins";
import { fmtInt } from "@/components/dashboards/kit";
import { CANDIDATES, clock, CONTESTS, MAJORITY, STATES, TOTAL_EV, type Contest, type Party, type Pick, type Tally, type Tier } from "@/components/dashboards/ElectionNight.model";

/** The parties' customary colours, at the same strength for both. */
export const PARTIES = [
  { ...CANDIDATES[0], color: { dark: "#4c8dff", light: "#1d5fd1" } },
  { ...CANDIDATES[1], color: { dark: "#ff5a5f", light: "#d7263d" } },
] as const;

const BASE: Record<ChartMode, string> = { dark: "#14161d", light: "#ffffff" };
const INK: Record<ChartMode, string> = { dark: "#e8ebf2", light: "#14161d" };
const OUTSIDE_LABELS = new Set(["DE", "MD", "DC", "RI"]);
const STRENGTH: Record<Tier, number> = { Wide: 1, Clear: 0.68, Narrow: 0.42 };
export const TIER_LABEL: Record<Tier, string> = { Wide: "10+ pts", Clear: "4 to 10", Narrow: "Under 4" };

export const NEUTRAL = {
  open: { dark: "#232733", light: "#eceff5" },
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

const pct = (v: number, of: number) => `${((v / of) * 100).toFixed(1)}%`;

function fillOf(c: Contest, pick: Pick, flipped: boolean, mode: ChartMode): string {
  if (pick === null) return NEUTRAL.open[mode];
  if (flipped) return shade(pick, pick === c.winner ? c.tier : "Clear", mode);
  return shade(pick, c.tier, mode);
}

/** Each candidate's certified votes, with their share of the two-candidate vote. */
function resultLines(c: Contest): string {
  const sum = c.votes[0] + c.votes[1];
  return ([0, 1] as const).map((p) => `${PARTIES[p].short} ${fmtInt(c.votes[p])} (${pct(c.votes[p], sum)})`).join("{br}");
}

const SPLIT = Object.fromEntries(CONTESTS.filter((c) => c.district).map((c) => [c.state, c]));

function tip(c: Contest, pick: Pick, flipped: boolean): string {
  const district = SPLIT[c.id];
  const evs = district ? `${c.ev + district.ev} electoral votes, ${district.ev} of them in the ${district.short}` : `${c.ev} electoral votes`;
  const head = `<b>${c.name}</b>{br}${evs}{br}`;
  if (flipped) return `${head}Your pick: ${pick === null ? "no result" : PARTIES[pick].short}`;
  if (pick === null) return `${head}Polls close ${clock(c.close)} ET`;
  const split = district ? `{br}${district.short}: ${PARTIES[district.winner].short} +${district.margin.toFixed(1)}` : "";
  return `${head}${resultLines(c)}${split}`;
}

export function mapSource(picks: Record<string, Pick>, flips: Set<string>, mode: ChartMode, labels: boolean) {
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
    data: STATES.map((c) => {
      const pick = picks[c.id];
      const flipped = flips.has(c.id);
      const color = fillOf(c, pick, flipped, mode);
      const contrast = readableOn(color);
      return {
        id: c.id,
        value: String(c.ev),
        color,
        // States with no result are grey: a lifted grey reads as another state, so they keep their fill and show the outline only.
        ...(pick === null ? { fillHoverColor: color } : hoverFill(color, mode)),
        fontColor: OUTSIDE_LABELS.has(c.id) ? INK[mode] : contrast,
        fontSize: "10",
        ...(flipped ? { borderColor: INK[mode], borderThickness: "2" } : {}),
        toolText: tip(c, pick, flipped),
      };
    }),
  };
}

export function raceSource(tally: Tally, mode: ChartMode) {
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
      { seriesname: "No result yet", color: NEUTRAL.bar[mode], data: [{ value: String(tally.ev[2]) }] },
      { seriesname: PARTIES[1].name, color: partyColor(1, mode), data: [{ value: String(tally.ev[1]) }] },
    ],
    trendlines: [
      {
        line: [{ startValue: String(MAJORITY), color: INK[mode], thickness: "2", alpha: "90", displayValue: " ", showOnTop: "1" }],
      },
    ],
  };
}

/** The needle shows Trump's share of the two-candidate vote from 40% to 60%, so Harris's side is on the left. */
export function needleSource(share: number, mode: ChartMode) {
  const ink = INK[mode];
  const bands: [number, number, Party, Tier][] = [
    [40, 44, 0, "Wide"],
    [44, 47, 0, "Clear"],
    [47, 50, 0, "Narrow"],
    [50, 53, 1, "Narrow"],
    [53, 56, 1, "Clear"],
    [56, 60, 1, "Wide"],
  ];
  return {
    chart: {
      ...chartSkin(mode),
      lowerLimit: "40",
      upperLimit: "60",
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
      plotToolText: `${PARTIES[1].short} <b>$value%</b> of the two-candidate vote`,
    },
    colorRange: {
      color: bands.map(([min, max, party, tier]) => ({ minValue: String(min), maxValue: String(max), code: shade(party, tier, mode) })),
    },
    dials: { dial: [{ value: share.toFixed(2), bgColor: ink, borderAlpha: "0", baseWidth: "8", topWidth: "1", rearExtension: "10" }] },
  };
}
