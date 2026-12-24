/**
 * The last minute's entrance on the Earth-as-one-day chart. FusionCharts draws the minute's coloured band, its marker
 * and their label at once, so once it has drawn, the band grows from midnight out to its moment, the marker rides its
 * edge, and the label fades in with its time counting up from zero. Only the drawing moves: the chart's data and the
 * final picture are FusionCharts' own.
 */

const DURATION = 1600;
/** Fast at first, then settling, as a scale zooming in would. */
const ease = (t: number) => 1 - (1 - t) ** 3;

/** The parts FusionCharts drew for the band: the band, the marker's line and head, and the label. */
function partsOf(svg: SVGSVGElement, label: string) {
  const group = [...svg.querySelectorAll("g")].find((g) => /colorrange/.test(g.getAttribute("class") ?? ""));
  if (!group) return null;
  const rects = [...group.querySelectorAll<SVGRectElement>(":scope > rect")];
  // The scale's own range comes first, then the minute's band on top of it.
  const band = rects.length > 1 ? rects[rects.length - 1] : null;
  if (!band) return null;
  const marker = [...group.querySelectorAll<SVGPathElement>(":scope > path")];
  const text = [...svg.querySelectorAll<SVGTextElement>("text")].find((t) => t.textContent === label) ?? null;
  return { band, marker, text, width: band.getBBox().width };
}

/** Grows the band in. `label` is the label as drawn, such as "Our species, 5.7 s"; its number counts up. */
export function growDayBand(svg: SVGSVGElement, label: string): void {
  const parts = partsOf(svg, label);
  if (!parts || parts.width <= 0) return;
  const { band, marker, text, width } = parts;
  const counted = /^(.*?)(\d+(?:\.\d+)?)(\D*)$/.exec(label);
  const decimals = counted?.[2].split(".")[1]?.length ?? 0;
  const target = counted ? Number(counted[2]) : 0;
  const riders: (SVGElement | null)[] = [...marker, text];

  band.style.transformBox = "fill-box";
  band.style.transformOrigin = "right center";

  const frame = (p: number) => {
    band.style.transform = `scaleX(${p})`;
    for (const el of riders) if (el) el.style.transform = `translateX(${(1 - p) * width}px)`;
    if (text) {
      text.style.opacity = String(Math.min(1, p * 2.5));
      if (counted) text.textContent = `${counted[1]}${(target * p).toFixed(decimals)}${counted[3]}`;
    }
  };

  // The first frame goes in before the browser paints the fresh drawing, so the band never flashes at full width.
  frame(0);
  const start = performance.now();
  const tick = (now: number) => {
    const t = Math.min(1, (now - start) / DURATION);
    if (!band.isConnected) return;
    frame(ease(t));
    if (t < 1) requestAnimationFrame(tick);
    else {
      // Hand the drawing back exactly as FusionCharts made it.
      for (const el of [band, ...riders]) if (el) el.style.transform = "";
      if (text) {
        text.style.opacity = "";
        text.textContent = label;
      }
    }
  };
  requestAnimationFrame(tick);
}
