const slider = document.querySelector("#year");
const COUNTRIES = ["China", "United States", "Japan", "Germany", "Brazil", "Spain", "Italy", "France"];

/** Reads a color from tokens.css, so the chart and the page always match. */
const color = (name) => getComputedStyle(document.body).getPropertyValue(name).trim();
const isDark = () => document.documentElement.classList.contains("dark");
/** A phone gets smaller names, so they fit their slices. */
const phone = matchMedia("(max-width: 40rem)");

/** The server's slices have the shape the chart reads. They only need a color: one for each country, and a light one inside. */
const paint = ({ label, value, category }) => ({
  label: label.replace(" ", "{br}"),
  value,
  color: COUNTRIES.includes(label) ? color(`--chart-${COUNTRIES.indexOf(label) + 1}`) : "#e6e9f0",
  // A slice on the outside has no ring of its own, not an empty one.
  ...(category.length > 0 && { category: category.map(paint) }),
});

function dataSource(world) {
  return {
    chart: {
      theme: "fusion",
      bgColor: color("--card"),
      baseFont: "system-ui, sans-serif",
      valueFont: "system-ui, sans-serif",
      valueFontColor: "#14161d",
      valueFontSize: phone.matches ? "10" : "13",
      chartLeftMargin: "0",
      chartRightMargin: "0",
      toolTipBgColor: color("--popover"),
      toolTipColor: color("--popover-foreground"),
      toolTipBorderColor: color("--border"),
      plotBorderColor: color("--card"),
      plotBorderThickness: "2",
      showPlotBorder: "1",
      // On a light page, softer slices keep the dark names easy to read.
      pieFillAlpha: isDark() ? "100" : "75",
      useHoverColor: "0",
      plotToolText: "<b>$label</b><br>$value TWh",
    },
    category: [paint(world)],
  };
}

/** Asks the server for the year on the slider. The answer is the whole chart, from the inside out. */
async function ask() {
  const { value } = slider;
  document.querySelector("output").value = value;
  const response = await fetch(`/api/solar?year=${value}`);
  return { year: value, world: await response.json() };
}

let { world } = await ask();
const chart = new FusionCharts({ type: "multilevelpie", renderAt: "chart", width: "100%", height: 460, dataFormat: "json", dataSource: dataSource(world) });
chart.render();

const draw = () => chart.setChartData(dataSource(world), "json");

slider.addEventListener("input", async () => {
  const answer = await ask();
  // A quick drag asks for many years. Only the one the slider stopped on is drawn.
  if (answer.year !== slider.value) return;
  world = answer.world;
  draw();
});
// Draw again when the page switches between light and dark.
new MutationObserver(draw).observe(document.documentElement, { attributeFilter: ["class"] });
