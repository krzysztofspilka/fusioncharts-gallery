/** A point in tile units. */
export type Pt = readonly [number, number];

const r = (n: number) => Math.round(n * 10) / 10;

/**
 * Catmull-Rom through `pts`, written as cubic Béziers. `tension` 1 is the classic curve;
 * lower values pull the handles in for tighter corners.
 */
function segments(pts: readonly Pt[], closed: boolean, tension: number): string {
  const n = pts.length;
  const at = (i: number): Pt => (closed ? pts[(i + n) % n] : pts[Math.max(0, Math.min(n - 1, i))]);
  const k = tension / 6;
  let d = "";
  const last = closed ? n : n - 1;
  for (let i = 0; i < last; i++) {
    const p0 = at(i - 1);
    const p1 = at(i);
    const p2 = at(i + 1);
    const p3 = at(i + 2);
    const c1x = p1[0] + (p2[0] - p0[0]) * k;
    const c1y = p1[1] + (p2[1] - p0[1]) * k;
    const c2x = p2[0] - (p3[0] - p1[0]) * k;
    const c2y = p2[1] - (p3[1] - p1[1]) * k;
    d += `C${r(c1x)} ${r(c1y)} ${r(c2x)} ${r(c2y)} ${r(p2[0])} ${r(p2[1])}`;
  }
  return d;
}

/** A smooth closed shape through the points, for land and zones. */
export function smoothClosed(pts: readonly Pt[], tension = 1): string {
  if (pts.length < 3) return "";
  return `M${r(pts[0][0])} ${r(pts[0][1])}${segments(pts, true, tension)}Z`;
}

/** A smooth open line through the points, for tracks, routes and coasts. */
export function smoothOpen(pts: readonly Pt[], tension = 1): string {
  if (pts.length < 2) return "";
  return `M${r(pts[0][0])} ${r(pts[0][1])}${segments(pts, false, tension)}`;
}
