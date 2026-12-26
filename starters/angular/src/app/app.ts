import { ChangeDetectionStrategy, Component, computed, DestroyRef, inject, signal } from "@angular/core";
import { FusionChartsModule } from "angular-fusioncharts";
import { chartTheme, watchTheme } from "../chart-theme";
import { LAST_YEAR, SOLAR, YEARS } from "../solar";

@Component({
  selector: "app-root",
  imports: [FusionChartsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: "./app.html",
})
export class App {
  protected readonly first = YEARS[0];
  protected readonly last = LAST_YEAR;
  protected readonly year = signal(LAST_YEAR);
  protected readonly picked = signal("");
  private readonly theme = signal(chartTheme(document.body));

  // Every value below follows the three signals above by itself.
  private readonly countries = computed(() => SOLAR.map(({ name, twh }) => ({ name, twh: twh[YEARS.indexOf(this.year())] })));
  private readonly total = computed(() => Math.round(this.countries().reduce((sum, { twh }) => sum + twh, 0)));
  private readonly center = computed(() => {
    const country = this.countries().find(({ name }) => name === this.picked());
    return country ? `${country.name}: ${country.twh} TWh` : `${this.total().toLocaleString("en-US")} TWh`;
  });
  protected readonly source = computed(() => ({
    chart: {
      ...this.theme(),
      numberSuffix: " TWh",
      showPercentValues: "1",
      decimals: "0",
      defaultCenterLabel: this.center(),
      centerLabel: "$label: $value",
      centerLabelFontSize: "15",
      showLabels: "0",
      showValues: "0",
      showLegend: "1",
      legendItemFontSize: "12",
      plotBorderColor: this.theme().bgColor,
      showPlotBorder: "1",
    },
    data: this.countries().map(({ name, twh }) => ({ label: name, value: twh, isSliced: name === this.picked() ? "1" : "0" })),
  }));

  constructor() {
    inject(DestroyRef).onDestroy(watchTheme(document.body, () => this.theme.set(chartTheme(document.body))));
  }

  protected setYear(event: Event) {
    this.year.set(Number((event.target as HTMLInputElement).value));
  }

  /** A click picks a slice, and a second click lets it go. */
  protected pick(plot: object) {
    const { categoryLabel } = plot as { categoryLabel: string };
    this.picked.update((now) => (now === categoryLabel ? "" : categoryLabel));
  }
}
