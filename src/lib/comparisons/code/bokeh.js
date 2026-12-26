import { Plotting } from "@bokeh/bokehjs/build/js/lib/api";

const countries = ["Japan", "Germany", "Brazil", "Spain", "Italy"];
const twh = [96.8, 74.1, 70.7, 58.3, 36];
const colors = ["#1f77b4", "#ff7f0e", "#2ca02c", "#d62728", "#9467bd"];

export function draw(box, dark) {
  const plot = Plotting.figure({
    x_range: countries,
    y_axis_label: "TWh",
    sizing_mode: "stretch_both",
    toolbar_location: null,
    tools: "hover",
    background_fill_color: null,
    border_fill_color: null,
    outline_line_color: null,
  });
  plot.vbar({ x: countries, top: twh, width: 0.75, color: colors });

  const ink = dark ? "#c7cad9" : "#3a3f55";
  for (const axis of [plot.xaxis, plot.yaxis]) {
    axis.axis_line_color = ink;
    axis.major_tick_line_color = ink;
    axis.minor_tick_line_color = null;
    axis.major_label_text_color = ink;
    axis.axis_label_text_color = ink;
  }
  plot.xgrid.grid_line_color = null;
  plot.ygrid.grid_line_color = dark ? "#2b2f3d" : "#e4e6ee";

  return Plotting.show(plot, box);
}
