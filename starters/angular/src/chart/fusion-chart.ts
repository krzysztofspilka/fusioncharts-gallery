import { ChangeDetectionStrategy, Component, computed, effect, ElementRef, inject, input, output, signal, untracked } from "@angular/core";
import { chartTheme, watchTheme, type ChartTheme } from "./chart-theme";
import { chartSettings, drawChart, type Selected, type Source } from "./draw-chart";

@Component({
  selector: "fusion-chart",
  template: "",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { role: "img", "[attr.aria-label]": "label()", "[style.display]": "'block'", "[style.height.px]": "height()" },
})
export class FusionChart {
  /** A FusionCharts type, such as "column2d" or "maps/europe". */
  readonly type = input.required<string>();
  /** The chart's data source, or a function that builds it from the theme's colors. */
  readonly source = input.required<Source | ((theme: ChartTheme) => Source)>();
  /** What the chart shows, for screen readers. */
  readonly label = input.required<string>();
  readonly height = input(300);
  /** The column, slice, point or map area a reader clicks. */
  readonly selected = output<Selected>();

  private readonly box: HTMLElement = inject(ElementRef).nativeElement;
  private readonly theme = signal<ChartTheme | undefined>(undefined);
  private readonly chart = signal<ReturnType<typeof drawChart> | undefined>(undefined);
  private readonly settings = computed(() => {
    const [theme, source] = [this.theme(), this.source()];
    return theme && chartSettings(this.type(), theme, typeof source === "function" ? source(theme) : source);
  });

  constructor() {
    // The theme's colors, read again whenever the page switches between light and dark.
    effect((onCleanup) => {
      const read = () => this.theme.set(chartTheme(this.box));
      untracked(read);
      onCleanup(watchTheme(this.box, read));
    });
    // One chart for the life of the component, or until it needs another type.
    effect((onCleanup) => {
      const drawn = drawChart(this.box, this.type(), (item) => this.selected.emit(item));
      this.chart.set(drawn);
      onCleanup(() => drawn.dispose());
    });
    // Only this part runs again when the data changes.
    effect(() => {
      const settings = this.settings();
      if (settings) this.chart()?.update(settings);
    });
  }
}
