/**
 * The ribbon's surface, as a small sheet of thick water. A push at one place sways there for a moment and dies away, before
 * it can reach the rest of the ribbon. The heights go to the graphics chip as a texture, and the ribbon's points move with them.
 */
export const LONG = 160;
export const BROAD = 12;

/** The size of a cell along the ribbon and across it, in the ribbon's own measure. */
const CELL_LONG = 9.2 / LONG;
const CELL_BROAD = 1.9 / BROAD;
/** How fast waves run, how fast they lose strength, and how hard the surface pulls back to rest. */
const SPEED = 0.95;
const LOSS = 3.4;
const PULL = 7;
/** Smooths the smallest ripples, which would look like creases. */
const THICK = 0.02;
const STEP = 1 / 120;
const HIGHEST = 0.42;

export interface Water {
  heights: Float32Array;
  /** Pushes the surface at `s` along the ribbon, 0 to 1, and `w` across it, -1 to 1. `reach` is in the ribbon's measure. */
  push(s: number, w: number, force: number, reach: number): void;
  /** Moves time on. Returns whether anything still moves. */
  flow(seconds: number): boolean;
}

export function water(): Water {
  const heights = new Float32Array(LONG * BROAD);
  const speeds = new Float32Array(LONG * BROAD);
  const bend = new Float32Array(LONG * BROAD);
  let owed = 0;
  let calm = true;

  /** How much a cell of `field` differs from its neighbors. The long edges are free, so waves come back from them. */
  const curve = (field: Float32Array, x: number, y: number) => {
    const at = y * LONG + x;
    const here = field[at];
    const left = field[x ? at - 1 : at];
    const right = field[x < LONG - 1 ? at + 1 : at];
    const under = field[y ? at - LONG : at];
    const over = field[y < BROAD - 1 ? at + LONG : at];
    return (left + right - 2 * here) / (CELL_LONG * CELL_LONG) + (under + over - 2 * here) / (CELL_BROAD * CELL_BROAD);
  };

  const step = () => {
    let most = 0;
    for (let y = 0; y < BROAD; y++) for (let x = 0; x < LONG; x++) bend[y * LONG + x] = SPEED * SPEED * curve(heights, x, y) + THICK * curve(speeds, x, y);
    for (let x = 0; x < LONG; x++) {
      // The short ends swallow waves, as the ribbon goes on past the screen.
      const end = Math.min(x, LONG - 1 - x) / 14;
      const keep = Math.exp(-STEP * (LOSS + (end < 1 ? 9 * (1 - end) : 0)));
      for (let y = 0; y < BROAD; y++) {
        const at = y * LONG + x;
        speeds[at] = (speeds[at] + STEP * (bend[at] - PULL * heights[at])) * keep;
        heights[at] = Math.max(-HIGHEST, Math.min(HIGHEST, heights[at] + STEP * speeds[at]));
        most = Math.max(most, Math.abs(heights[at]), Math.abs(speeds[at]));
      }
    }
    calm = most < 0.0008;
  };

  return {
    heights,
    push(s, w, force, reach) {
      const x0 = s * LONG - 0.5;
      const y0 = (w * 0.5 + 0.5) * BROAD - 0.5;
      const far = Math.ceil((reach * 2.4) / CELL_LONG);
      for (let x = Math.max(0, Math.floor(x0 - far)); x <= Math.min(LONG - 1, x0 + far); x++) {
        for (let y = 0; y < BROAD; y++) {
          const dx = ((x - x0) * CELL_LONG) / reach;
          const dy = ((y - y0) * CELL_BROAD) / (reach * 1.5);
          speeds[y * LONG + x] += force * Math.exp(-(dx * dx + dy * dy));
        }
      }
      calm = false;
    },
    flow(seconds) {
      if (calm) return false;
      owed = Math.min(owed + seconds, STEP * 6);
      for (; owed >= STEP; owed -= STEP) step();
      if (calm) {
        heights.fill(0);
        speeds.fill(0);
      }
      return true;
    },
  };
}
