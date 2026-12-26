import type { Shape } from "@/components/website/strips.shaders";

/**
 * Where a shape stands on the screen. `x` and `y` run from -1 to 1, from the left edge to the right and from the bottom
 * to the top. A `scale` of 1 makes a shape about two thirds of the screen's height.
 */
export type Place = readonly [x: number, y: number, scale: number];

/** Words on the left and the shape on the right. On Home the ribbon runs under the buttons. */
export type Side = "left" | "under";

const RIGHT: Record<Shape, Place> = {
  ribbon: [0.1, 0.3, 0.92],
  columns: [0.52, 0.02, 0.8],
  ring: [0.52, 0, 0.84],
  globe: [0.52, 0, 0.84],
  candles: [0.54, 0, 0.78],
  weave: [0.62, 0, 0.8],
  orbit: [0.52, 0, 0.88],
  sound: [0.55, 0, 1.15],
  stairs: [0.52, -0.03, 0.72],
  book: [0.52, 0, 0.78],
  rope: [0.72, 0.03, 0.8],
  knot: [0.52, 0, 0.8],
  bloom: [0.52, 0, 0.88],
};
/** On a phone the shape stands above the words. The wide ones are drawn larger, and run off both edges. */
const PHONE: Partial<Record<Shape, Place>> = {
  ribbon: [0, 0.42, 0.7],
  weave: [0, 0.44, 0.52],
  sound: [0, 0.44, 0.8],
  rope: [0, 0.44, 0.62],
  globe: [0, 0.42, 0.62],
  columns: [0, 0.42, 0.56],
  candles: [0, 0.44, 0.56],
  knot: [0, 0.48, 0.5],
  book: [0, 0.46, 0.5],
  stairs: [0, 0.42, 0.5],
};

/** The shapes as wide as the screen. Beside words on the left, they start where the words end. */
const WIDE: readonly Shape[] = ["weave", "sound", "rope"];

export const endsOf = (shape: Shape): number => (shape === "ribbon" || WIDE.includes(shape) ? 1 : 0);

export const veilOf = (shape: Shape, side: Side, aspect: number): number => (aspect >= 0.9 && side === "left" && WIDE.includes(shape) ? 1 : 0);

export function placeOf(shape: Shape, side: Side, aspect: number): Place {
  if (side === "under") return aspect < 0.9 ? [0, -0.36, 0.56] : [0, -0.4, 0.66];
  if (aspect < 0.9) return PHONE[shape] ?? [0, 0.44, 0.6];
  const [x, y, scale] = RIGHT[shape];
  // A window that is not much wider than it is tall has less room beside the words.
  return [x, y, endsOf(shape) ? scale : scale * Math.min(1, aspect / 1.6)];
}
