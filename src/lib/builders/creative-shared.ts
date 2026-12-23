import { rng } from "@/lib/data";
import type { BuildContext } from "@/lib/builders/shared";

/** A value as code. */
export const json = (value: unknown) => JSON.stringify(value);

/** A list of numbers or strings as one line of code. */
export const list = (items: readonly (number | string)[]) => JSON.stringify(items).replace(/,/g, ", ");

/** A long list of numbers as code, a fixed count on each line. */
export function longList(items: readonly number[], perLine = 15, indent = 2): string {
  const pad = " ".repeat(indent);
  const lines: string[] = [];
  for (let i = 0; i < items.length; i += perLine) lines.push(`${pad}${items.slice(i, i + perLine).join(", ")},`);
  return `[\n${lines.join("\n")}\n${" ".repeat(indent - 2)}]`;
}

/** Random numbers for a demo: the same canonical draw at seed 0, another one after each Shuffle. */
export const seeded = (ctx: BuildContext, salt: number) => rng(ctx.d.seed * 7919 + salt);

export const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** Axes, grid and axis lines off: an XY chart used as a plain drawing surface. */
export const blankAxes = {
  showYAxisValues: "0",
  showXAxisValues: "0",
  numDivLines: "0",
  divLineAlpha: "0",
  showVDivLines: "0",
  vDivLineAlpha: "0",
  showXAxisLine: "0",
  showYAxisLine: "0",
  showAlternateHGridColor: "0",
  showAlternateVGridColor: "0",
  drawCrossLine: "0",
};
