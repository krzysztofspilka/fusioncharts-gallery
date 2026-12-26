import { registerDestructor } from "@ember/destroyable";
import type { TOC } from "@ember/component/template-only";
import { tracked } from "@glimmer/tracking";
import Modifier from "ember-modifier";
import { chartTheme, watchTheme, type ChartTheme } from "./chart-theme.ts";
import { chartSettings, drawChart, type Source } from "./draw-chart.ts";

interface Named {
  /** A FusionCharts type, such as "column2d". */
  type: string;
  /** The chart's data source, or a function that builds it from the theme's colors. */
  source: Source | ((theme: ChartTheme) => Source);
}

/** Keeps one chart in an element. Ember runs `modify` again when an argument or the theme changes. */
class Draw extends Modifier<{ Element: HTMLElement; Args: { Named: Named } }> {
  @tracked theme?: ChartTheme;
  chart?: ReturnType<typeof drawChart>;

  modify(box: HTMLElement, _: [], { type, source }: Named) {
    if (!this.chart) {
      this.chart = drawChart(box, type, () => {});
      this.theme = chartTheme(box);
      const unwatch = watchTheme(box, () => (this.theme = chartTheme(box)));
      registerDestructor(this, ({ chart }) => {
        unwatch();
        chart?.dispose();
      });
    }
    const theme = this.theme!;
    this.chart.update(chartSettings(type, theme, typeof source === "function" ? source(theme) : source));
  }
}

/** One component for every chart type. `label` says what the chart shows, for screen readers. */
const FusionChart: TOC<{ Args: Named & { label: string } }> = <template>
  <div class="chart" role="img" aria-label={{@label}} {{Draw type=@type source=@source}}></div>
</template>;

export default FusionChart;
