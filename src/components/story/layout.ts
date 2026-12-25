
/*
 * Where things sit on the full-screen stage, as fractions of the viewport. The WebGL scene and the charts both read
 * these, so a doughnut or a ring of radial bars sits exactly round the globe, and a gauge stands on the planet's
 * horizon. Narrow means narrower than 1024 px: text then sits low and the picture high.
 */

/** Below this width the story stacks: picture on top, text below. Keep in step with story.css. */
export const NARROW_BELOW = 1024;

/** The picture area beside the text on wide screens, and above it on narrow ones. */
const AREA = {
  wide: { x0: 0.37, x1: 0.97, y0: 0.17, y1: 0.86 },
  narrow: { x0: 0.03, x1: 0.97, y0: 0.19, y1: 0.6 },
} as const;


/** How far down the screen the top of a horizon planet sits. */
export const HORIZON_TOP = { wide: 0.86, narrow: 0.9 } as const;

export interface Box {
  left: number;
  top: number;
  width: number;
  height: number;
}

/** The picture area in pixels, for a stage `w` by `h`. */
export function areaBox(w: number, h: number): Box {
  const a = w < NARROW_BELOW ? AREA.narrow : AREA.wide;
  return { left: a.x0 * w, top: a.y0 * h, width: (a.x1 - a.x0) * w, height: (a.y1 - a.y0) * h };
}


type Point = readonly [number, number];

/**
 * The Moon at its true distance and size, in Earth radii: 384,400 km away, with a radius of 1,737.4 km against the
 * Earth's 6,371 (NASA). A unit test checks these against the story's data.
 */
export const MOON = { distance: 384_400 / 6_371, radius: 1_737.4 / 6_371 };

/**
 * Where the Earth sits when the Moon is drawn at its true distance, which way the Moon lies, and what share of the
 * screen the gap spans. On wide screens the Earth stays on the right, where the chapter's globe was, and the Moon lies
 * to its left; on narrow ones the Earth stays low and the Moon lies above. The camera barely has to travel. The narrow
 * Earth sits clear of the line of words at the foot of the screen, which is three rows deep on a short phone.
 */
export const LUNAR: Record<"wide" | "narrow", { earth: Point; towards: Point; span: number }> = {
  wide: { earth: [0.925, 0.72], towards: [-1, 0], span: 0.84 },
  narrow: { earth: [0.5, 0.78], towards: [0, -1], span: 0.58 },
};
