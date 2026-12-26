import * as d3 from "d3";

const data = [
  { country: "Japan", twh: 96.8 },
  { country: "Germany", twh: 74.1 },
  { country: "Brazil", twh: 70.7 },
  { country: "Spain", twh: 58.3 },
  { country: "Italy", twh: 36 },
];

export function draw(box, dark) {
  const width = box.clientWidth;
  const height = box.clientHeight;
  const margin = { top: 28, right: 12, bottom: 28, left: 40 };

  const x = d3
    .scaleBand()
    .domain(data.map((d) => d.country))
    .range([margin.left, width - margin.right])
    .padding(0.25);
  const y = d3
    .scaleLinear()
    .domain([0, d3.max(data, (d) => d.twh)])
    .nice()
    .range([height - margin.bottom, margin.top]);
  const color = d3.scaleOrdinal(d3.schemeTableau10);

  const svg = d3
    .select(box)
    .append("svg")
    .attr("width", width)
    .attr("height", height)
    .style("color", dark ? "#c7cad9" : "#3a3f55");

  svg
    .selectAll("rect")
    .data(data)
    .join("rect")
    .attr("x", (d) => x(d.country))
    .attr("y", (d) => y(d.twh))
    .attr("width", x.bandwidth())
    .attr("height", (d) => y(0) - y(d.twh))
    .attr("fill", (d) => color(d.country))
    .append("title")
    .text((d) => `${d.country}: ${d.twh} TWh`);

  svg
    .append("g")
    .attr("transform", `translate(0,${height - margin.bottom})`)
    .call(d3.axisBottom(x).tickSizeOuter(0));
  svg
    .append("g")
    .attr("transform", `translate(${margin.left},0)`)
    .call(d3.axisLeft(y).ticks(6));
  svg
    .append("text")
    .attr("x", 8)
    .attr("y", 14)
    .attr("fill", "currentColor")
    .attr("font-size", 12)
    .text("TWh");
}
