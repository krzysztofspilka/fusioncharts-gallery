/** How many tiles go side by side on a wide screen, so the last row is as full as it can be. What is left over stretches. */
export function tileColumns(count: number): number {
  if (count <= 4) return Math.max(1, count);
  return [3, 4].find((columns) => count % columns === 0) ?? (count % 3 >= count % 4 ? 3 : 4);
}
