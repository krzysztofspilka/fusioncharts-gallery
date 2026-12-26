/** The <fusion-chart> element that FusionChart.razor writes. It draws its chart, and draws again when Blazor changes it. */
class FusionChartElement extends HTMLElement {
  static observedAttributes = ["type", "source"];
  #theme = new MutationObserver(() => this.#draw());
  #waiting = false;

  /** The chart's settings, with each "var(--name)" as the color that name has on the page. */
  get #source() {
    const style = getComputedStyle(this);
    return JSON.parse(this.getAttribute("source"), (key, value) => (typeof value === "string" ? value.replace(/^var\((--[\w-]+)\)$/, (text, name) => style.getPropertyValue(name).trim()) : value));
  }

  connectedCallback() {
    this.chart = new FusionCharts({ type: this.getAttribute("type"), renderAt: this.firstElementChild, width: "100%", height: "100%", dataFormat: "json", dataSource: this.#source });
    this.chart.render();
    // Color it again when the page switches between light and dark.
    this.#theme.observe(document.documentElement, { attributeFilter: ["class"] });
  }

  /** Blazor can change both attributes at once. The chart waits for the second one, and is drawn once. */
  attributeChangedCallback() {
    if (!this.chart || this.#waiting) return;
    this.#waiting = true;
    queueMicrotask(() => {
      this.#waiting = false;
      if (this.chart) this.#draw();
    });
  }

  disconnectedCallback() {
    this.#theme.disconnect();
    this.chart.dispose();
    this.chart = undefined;
  }

  #draw() {
    const type = this.getAttribute("type");
    if (this.chart.chartType() !== type) this.chart.chartType(type);
    this.chart.setChartData(this.#source, "json");
  }
}

customElements.define("fusion-chart", FusionChartElement);
