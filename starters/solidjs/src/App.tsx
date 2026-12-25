import { createEffect, createMemo, createSignal } from "solid-js";
import { FusionChart } from "./chart/FusionChart";
import { LAST_YEAR, SOLAR, YEARS } from "./solar";

export function App() {
  const [year, setYear] = createSignal(YEARS[0]);
  const [playing, setPlaying] = createSignal(false);

  // The bars of one year, longest first. Each country keeps its color as it moves.
  const bars = createMemo(() => {
    const at = YEARS.indexOf(year());
    return SOLAR.map(({ name, twh }, i) => ({ name, twh: twh[at], i })).sort((a, b) => b.twh - a.twh);
  });

  createEffect(playing, (on) => {
    if (!on) return;
    const timer = setInterval(() => (year() < LAST_YEAR ? setYear(year() + 1) : setPlaying(false)), 900);
    return () => clearInterval(timer);
  });

  const play = () => {
    if (year() === LAST_YEAR) setYear(YEARS[0]);
    setPlaying((on) => !on);
  };

  return (
    <main>
      <h1>A race in solar electricity</h1>
      <div class="card">
        <p>
          <button type="button" onClick={play}>
            {playing() ? "Pause" : "Play"}
          </button>{" "}
          <label>
            Year <input type="range" min={YEARS[0]} max={LAST_YEAR} value={year()} onInput={(event) => setYear(Number(event.currentTarget.value))} /> {year()}
          </label>
        </p>
        <FusionChart
          type="bar2d"
          height={400}
          label={`Solar electricity by country in ${year()}, longest bar first`}
          source={({ paletteColors }) => {
            const colors = paletteColors.split(",");
            return { chart: { numberSuffix: " TWh", showValues: "1" }, data: bars().map(({ name, twh, i }) => ({ label: name, value: twh, color: colors[i] })) };
          }}
        />
      </div>
    </main>
  );
}
