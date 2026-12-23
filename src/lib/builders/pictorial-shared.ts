/*
 * Helpers the pictorial drawings share: shapes as lists of points, cut along a horizontal or vertical line, and
 * printed as SVG paths. Annotations have no clip path, so a band or a level is the shape cut to its part
 * (Sutherland-Hodgman against one edge at a time). Each helper has a twin as printed code.
 */

export type Point = number[];

/** The part of a closed shape on one side of a line: `axis` 0 cuts at x = `at`, 1 at y = `at`; `side` 1 keeps the larger values. */
export function cut(points: Point[], axis: number, at: number, side: number): Point[] {
  return points.flatMap((p, i) => {
    const q = points[(i + 1) % points.length];
    const pIn = (p[axis] - at) * side >= 0;
    const qIn = (q[axis] - at) * side >= 0;
    const t = (at - p[axis]) / (q[axis] - p[axis]);
    const cross = [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
    return [...(pIn ? [p] : []), ...(pIn !== qIn ? [cross] : [])];
  });
}

/** Shapes as one SVG path, with one decimal; shapes cut away to nothing are left out. */
export const pathOf = (shapes: Point[][]) =>
  shapes
    .filter((shape) => shape.length > 2)
    .map((shape) => `M${shape.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join("L")}Z`)
    .join(" ");

export const CUT_CODE = [
  "const cut = (points = [[0, 0]], axis = 0, at = 0, side = 1) =>",
  "  points.flatMap((p, i) => {",
  "    const q = points[(i + 1) % points.length];",
  "    const pIn = (p[axis] - at) * side >= 0;",
  "    const qIn = (q[axis] - at) * side >= 0;",
  "    const t = (at - p[axis]) / (q[axis] - p[axis]);",
  "    const cross = [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];",
  "    return [...(pIn ? [p] : []), ...(pIn !== qIn ? [cross] : [])];",
  "  });",
  "const pathOf = (shapes = [[[0, 0]]]) =>",
  "  shapes",
  "    .filter((shape) => shape.length > 2)",
  '    .map((shape) => `M${shape.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join("L")}Z`)',
  '    .join(" ");',
].join("\n");

/** A shape and its mirror image across x = 0, from the right half drawn top to bottom on the axis. */
export const mirrored = (half: Point[]): Point[] => [...half, ...half.slice(1, -1).reverse().map((p) => [-p[0], p[1]])];

export const MIRRORED_CODE = "const mirrored = (half = [[0, 0]]) => [...half, ...half.slice(1, -1).reverse().map((p) => [-p[0], p[1]])];";

/** Points as code, a fixed count on each line. */
export function pointList(points: Point[], perLine = 10): string {
  const lines: string[] = [];
  for (let i = 0; i < points.length; i += perLine) lines.push(`  ${points.slice(i, i + perLine).map((p) => `[${p.join(", ")}]`).join(", ")},`);
  return `[\n${lines.join("\n")}\n]`;
}
