import { ChangeDetectionStrategy, Component, computed, signal } from "@angular/core";
import type { ChartTheme } from "../chart/chart-theme";
import type { Selected } from "../chart/draw-chart";
import { FusionChart } from "../chart/fusion-chart";
import { LAST_YEAR, SOLAR, YEARS } from "../solar";

@Component({
  selector: "app-root",
  imports: [FusionChart],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: "./app.html",
})
export class App {
  protected readonly first = YEARS[0];
  protected readonly last = LAST_YEAR;
  protected readonly year = signal(LAST_YEAR);
  protected readonly picked = signal("");

  // Every value below follows the two signals above by itself.
  protected readonly countries = computed(() => SOLAR.map(({ name, twh }) => ({ name, twh: twh[YEARS.indexOf(this.year())] })));
  protected readonly total = computed(() => Math.round(this.countries().reduce((sum, { twh }) => sum + twh, 0)));
  protected readonly center = computed(() => {
    const country = this.countries().find(({ name }) => name === this.picked());
    return country ? `${country.name}: ${country.twh} TWh` : `${this.total().toLocaleString("en-US")} TWh`;
  });
  protected readonly source = computed(() => (theme: ChartTheme) => ({
    chart: { numberSuffix: " TWh", showPercentValues: "1", decimals: "0", defaultCenterLabel: this.center(), centerLabel: "$label: $value", centerLabelFontSize: "15", doughnutRadius: "105", pieRadius: "165", showLegend: "0", plotBorderColor: theme.bgColor, showPlotBorder: "1" },
    data: this.countries().map(({ name, twh }) => ({ label: name, value: twh, isSliced: name === this.picked() ? "1" : "0" })),
  }));

  protected setYear(event: Event) {
    this.year.set(Number((event.target as HTMLInputElement).value));
  }

  /** A click picks a slice, and a second click lets it go. */
  protected pick({ label }: Selected) {
    this.picked.update((now) => (now === label ? "" : label));
  }
}
