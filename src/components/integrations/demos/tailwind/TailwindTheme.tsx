import { useState } from "react";
import { Chart } from "../chart/Chart";
import { compareCountries } from "../data/sources";
import { LAST_YEAR } from "../data/solar";
import { Choice } from "../ui/controls";

/** Each look is a list of Tailwind classes. The chart picks up the colors and the font from them. */
const LOOKS = {
  Ocean:
    "font-sans [--chart-1:var(--color-blue-600)] [--chart-2:var(--color-cyan-500)] [--chart-3:var(--color-teal-500)] [--chart-4:var(--color-sky-400)] [--chart-5:var(--color-indigo-500)] [--chart-6:var(--color-emerald-500)] [--chart-7:var(--color-blue-400)] [--chart-8:var(--color-violet-500)]",
  Sunset:
    "font-serif [--chart-1:var(--color-rose-600)] [--chart-2:var(--color-orange-500)] [--chart-3:var(--color-amber-400)] [--chart-4:var(--color-pink-500)] [--chart-5:var(--color-fuchsia-600)] [--chart-6:var(--color-red-500)] [--chart-7:var(--color-yellow-500)] [--chart-8:var(--color-purple-500)]",
  Forest:
    "font-mono [--chart-1:var(--color-green-600)] [--chart-2:var(--color-lime-500)] [--chart-3:var(--color-emerald-400)] [--chart-4:var(--color-yellow-500)] [--chart-5:var(--color-teal-600)] [--chart-6:var(--color-amber-600)] [--chart-7:var(--color-green-400)] [--chart-8:var(--color-stone-500)]",
};
type Look = keyof typeof LOOKS;
const OPTIONS = (Object.keys(LOOKS) as Look[]).map((look) => ({ value: look, label: look }));

export function TailwindTheme() {
  const [look, setLook] = useState<Look>("Ocean");
  return (
    <div className={`rounded-xl border border-border bg-card p-5 text-foreground ${LOOKS[look]}`}>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h3 className="font-semibold">Solar electricity in {LAST_YEAR}</h3>
        <Choice label="Look" options={OPTIONS} value={look} onChange={setLook} />
      </div>
      <Chart type="column2d" source={compareCountries(LAST_YEAR)} height={340} label={`Solar electricity by country in ${LAST_YEAR}`} />
    </div>
  );
}
