import { fn } from "@ember/helper";
import { on } from "@ember/modifier";
import Component from "@glimmer/component";
import { tracked } from "@glimmer/tracking";
import type { ChartTheme } from "./chart/chart-theme.ts";
import FusionChart from "./chart/fusion-chart.gts";
import { LAST_YEAR, SOLAR, YEARS } from "./solar.ts";
import "./app.css";

const STARTS = [2018, 2019, 2020, 2021, 2022];

export default class App extends Component {
  @tracked start = STARTS[0];

  /** How many times more each country makes now. It reads `start`, so a new year draws the chart again. */
  source = ({ paletteColors }: ChartTheme) => {
    const colors = paletteColors.split(",");
    const [from, to] = [YEARS.indexOf(this.start), YEARS.indexOf(LAST_YEAR)];
    const rows = SOLAR.map(({ name, twh }, i) => ({ label: name, value: twh[to] / twh[from], color: colors[i] }));
    return {
      chart: { numberSuffix: " times", decimals: "1", showValues: "1", showYAxisValues: "0", numDivLines: "0" },
      data: rows.sort((a, b) => b.value - a.value),
    };
  };

  get label() {
    return `Growth in solar electricity from ${this.start} to ${LAST_YEAR}, by country`;
  }

  pick = (year: number) => {
    this.start = year;
  };

  pressed = (year: number) => (year === this.start ? "true" : "false");

  <template>
    <main>
      <h1>Growth in solar electricity since {{this.start}}</h1>
      <div class="card">
        <p class="years">
          {{#each STARTS as |year|}}
            <button type="button" aria-pressed={{this.pressed year}} {{on "click" (fn this.pick year)}}>{{year}}</button>
          {{/each}}
        </p>
        <FusionChart @type="bar2d" @source={{this.source}} @label={{this.label}} />
      </div>
    </main>
  </template>
}
