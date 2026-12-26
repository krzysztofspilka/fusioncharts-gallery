import { endsOf, placeOf, veilOf, type Side } from "@/components/website/places";
import { startRibbon } from "@/components/website/ribbon";
import { startStrips, type Strips, type View } from "@/components/website/strips";
import type { Shape } from "@/components/website/strips.shaders";

/**
 * Runs a website page: the shape in its opening, and the pause button. The shape stays in the opening and scrolls away
 * with it. A link with `data-show` turns it into a shape of its own while it is pointed at. The pause button and the
 * system's reduced motion stop everything that moves by itself.
 */

const ease = (n: number) => n * n * (3 - 2 * n);
const blend = (a: number, b: number, t: number) => a + (b - a) * t;

export function startWebsite(page: HTMLElement, landUrl: string): void {
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  const pause = document.querySelector<HTMLButtonElement>("[data-web-pause]");
  const canvas = page.querySelector<HTMLCanvasElement>("canvas[data-strips]");
  const ribbon = page.querySelector<HTMLCanvasElement>("canvas[data-ribbon]");
  let paused = false;
  const moving = () => !paused && !reduced.matches;

  const strips = canvas && runShapes(page, canvas, landUrl, moving);
  // Without a graphics chip the opening keeps its still picture.
  if (canvas && !strips) page.dataset.still = "";
  const setRibbon = ribbon && startRibbon(ribbon, moving());

  const settle = () => {
    page.dataset.motion = moving() ? "on" : "off";
    strips?.setMotion(moving());
    setRibbon?.(moving());
  };
  settle();
  reduced.addEventListener("change", settle);
  pause?.addEventListener("click", () => {
    paused = !paused;
    pause.setAttribute("aria-pressed", String(paused));
    settle();
  });
}

function runShapes(page: HTMLElement, canvas: HTMLCanvasElement, landUrl: string, moving: () => boolean): Strips | null {
  const opening = page.querySelector<HTMLElement>("[data-shape]");
  if (!opening) return null;
  const own = opening.dataset.shape as Shape;
  const side = (opening.dataset.side as Side) || "left";
  /** The shape it was, the one it is turning into and how far that is. */
  let from = own;
  let to = own;
  let mix = 1;
  let wanted = own;

  const view = (): View => {
    const aspect = canvas.clientWidth / (canvas.clientHeight || window.innerHeight);
    const a = placeOf(from, side, aspect);
    const b = placeOf(to, side, aspect);
    // Without motion one shape simply takes the other's place.
    const t = moving() ? ease(mix) : 1;
    return { from, to, mix: t, x: blend(a[0], b[0], t), y: blend(a[1], b[1], t), scale: blend(a[2], b[2], t), fade: 1, veil: blend(veilOf(from, side, aspect), veilOf(to, side, aspect), t), ends: blend(endsOf(from), endsOf(to), t) };
  };

  let still = false;
  const strips = startStrips(canvas, view(), landUrl, moving(), () => {
    still = true;
    page.dataset.still = "";
  });
  if (!strips) return null;
  new ResizeObserver(() => !still && strips.look(view())).observe(canvas);

  let request = 0;
  let last = 0;
  const step = (now: number) => {
    request = 0;
    if (still) return;
    const gap = Math.min(last ? now - last : 16, 50);
    last = now;
    if (to !== wanted && mix >= 1) [from, to, mix] = [to, wanted, 0];
    // A change another one waits for hurries up.
    mix = moving() ? Math.min(1, mix + gap / (to === wanted ? 1100 : 350)) : 1;
    strips.look(view());
    if (mix < 1 || to !== wanted) request = requestAnimationFrame(step);
    else last = 0;
  };
  const show = (shape: Shape) => {
    wanted = shape;
    if (!request && !still) request = requestAnimationFrame(step);
  };

  // A link shows its shape while it is pointed at.
  page.querySelectorAll<HTMLElement>("a[data-show]").forEach((row) => {
    const on = () => show(row.dataset.show as Shape);
    const off = () => show(own);
    row.addEventListener("pointerenter", (e) => e.pointerType !== "touch" && on());
    row.addEventListener("pointerleave", off);
    row.addEventListener("focus", () => row.matches(":focus-visible") && on());
    row.addEventListener("blur", off);
  });
  return strips;
}
