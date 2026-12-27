import type { BuildContext, Live } from "@/lib/builders/shared";

/**
 * A crosshair for FusionTime stock charts, as trading screens draw one: a dotted horizontal line that follows the
 * pointer across the panel under it, with the price (or indicator value) at that height tagged on the panel's axis.
 * FusionTime's own crossline adds the vertical line, which snaps to each day's bar, and its date tag.
 *
 * FusionTime has no option for a free horizontal line, so this reads each panel from the drawn chart: its background
 * rectangle, and the tick labels of its left axis, which give the scale (linear or logarithmic) to turn a height into a value.
 */
export function crosshair(ctx: BuildContext): Live {
  const tagFill = ctx.mode === "dark" ? "#2A2F42" : "#3A3F55";
  return {
    attach: (_chart, box) => {
      const line = document.createElement("div");
      const tag = document.createElement("div");
      line.setAttribute("aria-hidden", "true");
      tag.setAttribute("aria-hidden", "true");
      Object.assign(line.style, {
        position: "absolute",
        left: "0",
        top: "0",
        height: "0",
        borderTop: `1px dashed ${ctx.ink.subtext}`,
        pointerEvents: "none",
        display: "none",
        zIndex: "5",
      });
      Object.assign(tag.style, {
        position: "absolute",
        left: "0",
        top: "0",
        padding: "1px 5px",
        borderRadius: "3px",
        color: "#FFFFFF",
        font: "500 10px/14px Inter, system-ui, sans-serif",
        whiteSpace: "nowrap",
        pointerEvents: "none",
        display: "none",
        zIndex: "6",
      });
      // The site's stylesheet clears the background of every box directly inside a chart, so the tag sets its own firmly.
      tag.style.setProperty("background-color", tagFill, "important");
      box.append(line, tag);

      let frame = 0;
      let at: { x: number; y: number } | null = null;

      const hide = () => {
        line.style.display = "none";
        tag.style.display = "none";
      };

      const draw = () => {
        frame = 0;
        if (!at) return hide();
        const panel = panels(box).find((p) => at!.x >= p.left && at!.x <= p.right && at!.y >= p.top && at!.y <= p.bottom);
        if (!panel) return hide();
        const value = panel.valueAt(at.y);
        // A card may show the whole chart scaled down. What is measured on the screen is then smaller than what is drawn.
        const scale = box.getBoundingClientRect().width / box.offsetWidth || 1;
        const y = at.y / scale;
        line.style.display = "block";
        line.style.width = `${(panel.right - panel.left) / scale}px`;
        line.style.transform = `translate(${panel.left / scale}px, ${Math.round(y)}px)`;
        tag.textContent = panel.format(value);
        tag.style.display = "block";
        // Right-aligned against the panel's left edge, over the axis labels, like the date tag under the time axis.
        tag.style.transform = `translate(${Math.max(0, panel.left / scale - tag.offsetWidth - 2)}px, ${Math.round(y - tag.offsetHeight / 2)}px)`;
      };

      const move = (e: PointerEvent) => {
        const b = box.getBoundingClientRect();
        at = { x: e.clientX - b.left, y: e.clientY - b.top };
        if (!frame) frame = requestAnimationFrame(draw);
      };
      const leave = () => {
        at = null;
        if (!frame) frame = requestAnimationFrame(draw);
      };

      box.addEventListener("pointermove", move);
      box.addEventListener("pointerleave", leave);
      return {
        stop: () => {
          cancelAnimationFrame(frame);
          box.removeEventListener("pointermove", move);
          box.removeEventListener("pointerleave", leave);
          line.remove();
          tag.remove();
        },
      };
    },
  };
}

interface Panel {
  left: number;
  right: number;
  top: number;
  bottom: number;
  valueAt: (y: number) => number;
  format: (value: number) => string;
}

const SCALE: Record<string, number> = { k: 1e3, K: 1e3, M: 1e6, B: 1e9 };

/** A tick label such as "$120", "-5", "1.5M" or "12%", as its number and the text around it. */
function parseTick(text: string): { value: number; prefix: string; suffix: string; decimals: number } | null {
  const m = text.trim().match(/^([^\d-]*)(-?[\d,]*\.?\d+)([kKMB]?)(.*)$/);
  if (!m) return null;
  const digits = m[2].replace(/,/g, "");
  return { value: Number(digits) * (SCALE[m[3]] ?? 1), prefix: m[1], suffix: m[4], decimals: (digits.split(".")[1] ?? "").length };
}

/** The panels of a FusionTime chart, top to bottom: each canvas with the left axis whose ticks fall inside it. */
function panels(box: HTMLElement): Panel[] {
  const origin = box.getBoundingClientRect();
  const rel = (r: DOMRect) => ({ left: r.left - origin.left, right: r.right - origin.left, top: r.top - origin.top, bottom: r.bottom - origin.top });
  const canvases = [...box.querySelectorAll<SVGRectElement>('svg g[class*="canvas-tropo"] > rect')].map((r) => rel(r.getBoundingClientRect())).filter((r) => r.right - r.left > 20 && r.bottom - r.top > 20);
  const axes = [...box.querySelectorAll<SVGGElement>('svg g[class$="axis-left"]')].map((axis) =>
    [...axis.querySelectorAll<SVGTextElement>('g[class$="-tick"] text')]
      .map((t) => {
        const parsed = parseTick(t.textContent ?? "");
        const r = t.getBoundingClientRect();
        return parsed && r.height ? { ...parsed, y: r.top + r.height / 2 - origin.top } : null;
      })
      .filter((t): t is NonNullable<typeof t> => t !== null)
      .sort((a, b) => a.y - b.y),
  );
  const out: Panel[] = [];
  for (const c of canvases) {
    const ticks = axes.find((list) => list.length >= 2 && list.every((t) => t.y >= c.top - 2 && t.y <= c.bottom + 2));
    if (!ticks) continue;
    const first = ticks[0];
    const last = ticks[ticks.length - 1];
    // Evenly spaced labels with values that grow by a factor rather than a step mean a logarithmic axis.
    const mid = ticks[Math.floor(ticks.length / 2)];
    const log =
      ticks.length >= 3 &&
      ticks.every((t) => t.value > 0) &&
      Math.abs((mid.value - last.value) / (first.value - last.value) - (mid.y - last.y) / (first.y - last.y)) > 0.08;
    const f = (v: number) => (log ? Math.log(v) : v);
    const slope = (f(first.value) - f(last.value)) / (first.y - last.y);
    const valueAt = (y: number) => {
      const v = f(last.value) + (y - last.y) * slope;
      return log ? Math.exp(v) : v;
    };
    const decimals = Math.max(2, ...ticks.map((t) => t.decimals));
    const big = Math.max(...ticks.map((t) => Math.abs(t.value)));
    const format = (v: number) => {
      const scaled = big >= 1e6 ? `${(v / 1e6).toFixed(2)}M` : big >= 1e4 ? `${(v / 1e3).toFixed(1)}k` : v.toFixed(decimals);
      return `${v < 0 && first.prefix ? "-" : ""}${first.prefix}${v < 0 && first.prefix ? scaled.slice(1) : scaled}${first.suffix}`;
    };
    out.push({ ...c, valueAt, format });
  }
  return out;
}
