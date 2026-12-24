import { describe, expect, it } from "vitest";
import { outlineText } from "@/pages/og/_text-outlines";

/** The x range of every point in an SVG's path data. */
function xRange(svg: string): [number, number] {
  const xs = [...svg.matchAll(/ d="([^"]*)"/g)].flatMap((m) => [...m[1].matchAll(/(-?[\d.]+) (-?[\d.]+)/g)].map((p) => Number(p[1])));
  return [Math.min(...xs), Math.max(...xs)];
}

const wrap = (body: string) => `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="100">${body}</svg>`;
const width = (text: string) => {
  const [a, b] = xRange(outlineText(wrap(`<text x="0" y="50" font-size="40" font-weight="700">${text}</text>`)));
  return b - a;
};

describe("share picture text", () => {
  it("turns text into paths that keep its paint and transform", () => {
    const svg = outlineText(wrap(`<text x="10" y="50" font-family="Inter" font-size="28" font-weight="600" fill="#fff" transform="rotate(-90)" style="stroke:#000">FusionCharts</text>`));
    expect(svg).not.toContain("<text");
    expect(svg).toMatch(/^<svg [^>]*><path fill="#fff" transform="rotate\(-90\)" style="stroke:#000" d="M[^"]+Z"\/><\/svg>$/);
  });

  it("draws each tspan as its own line, and leaves everything else alone", () => {
    const head = `<defs><radialGradient id="glow"><stop offset="0"/></radialGradient></defs><rect width="400" height="100" fill="url(#glow)"/>`;
    const svg = outlineText(wrap(`${head}<text font-size="66" font-weight="700" fill="#fff">\n<tspan x="72" y="40">Column</tspan>\n<tspan x="72" y="90">Chart</tspan>\n</text>`));
    expect(svg).toContain(head);
    expect(svg.match(/<path /g)).toHaveLength(1);
    expect(xRange(svg)[0]).toBeGreaterThan(72);
  });

  it("anchors text by its start, middle or end, as set on an ancestor", () => {
    const line = (anchor: string) => xRange(outlineText(wrap(`<g font-size='3.6' text-anchor='${anchor}'><text x='23.4' y='79.3'>10,000 m</text></g>`)));
    const [startLeft] = line("start");
    const [, endRight] = line("end");
    const [midLeft, midRight] = line("middle");
    expect(startLeft).toBeGreaterThanOrEqual(23.4);
    expect(startLeft).toBeLessThan(23.8);
    expect(endRight).toBeLessThanOrEqual(23.4);
    expect(endRight).toBeGreaterThan(23);
    expect((midLeft + midRight) / 2).toBeCloseTo(23.4, 0);
  });

  it("takes the font size from a style, and draws bold wider than regular", () => {
    const regular = xRange(outlineText(wrap(`<svg style="font-size:4px"><text x="0" y="10">Asia</text></svg>`)));
    const big = xRange(outlineText(wrap(`<text x="0" y="10" style="font-size:8px">Asia</text>`)));
    expect(big[1] - big[0]).toBeCloseTo(2 * (regular[1] - regular[0]), 1);
    const [left, right] = xRange(outlineText(wrap(`<text x="0" y="50" font-size="40">Average</text>`)));
    expect(width("Average")).toBeGreaterThan(right - left);
  });

  it("kerns pairs such as AV", () => {
    expect(width("AV")).toBeLessThan(width("A") + width("V"));
  });

  it("reads entities and draws characters outside the Latin set", () => {
    expect(outlineText(wrap(`<text x="0" y="50">A &amp; B</text>`))).toBe(outlineText(wrap(`<text x="0" y="50">A &#38; B</text>`)));
    expect(width("π")).toBeGreaterThan(0);
    expect(width("¥160 −2.5%")).toBeGreaterThan(width("¥160"));
  });

  it("draws nothing for empty text and the same picture every time", () => {
    expect(outlineText(wrap(`<text x="0" y="50"> </text>`))).toBe(wrap(""));
    const svg = wrap(`<text x="5" y="50" font-size="30">Candlestick with Moving Average</text>`);
    expect(outlineText(svg)).toBe(outlineText(svg));
  });
});
