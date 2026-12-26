/** Every chart type with a settings page, in groups, with the name readers know it by. `tests/unit/docs.test.ts` checks none is missing. */
export const TYPE_GROUPS: { label: string; types: Record<string, string> }[] = [
  {
    label: "Column and bar",
    types: {
      column2d: "Column",
      column3d: "3D column",
      bar2d: "Bar",
      bar3d: "3D bar",
      mscolumn2d: "Multi-series column",
      mscolumn3d: "Multi-series 3D column",
      msbar2d: "Multi-series bar",
      msbar3d: "Multi-series 3D bar",
      overlappedcolumn2d: "Overlapped column",
      overlappedbar2d: "Overlapped bar",
      stackedcolumn2d: "Stacked column",
      stackedcolumn3d: "Stacked 3D column",
      stackedbar2d: "Stacked bar",
      stackedbar3d: "Stacked 3D bar",
      msstackedcolumn2d: "Multi-series stacked column",
      msstackedbar2d: "Multi-series stacked bar",
      marimekko: "Marimekko",
      waterfall2d: "Waterfall",
      pareto2d: "Pareto",
      pareto3d: "3D Pareto",
    },
  },
  {
    label: "Line and area",
    types: {
      line: "Line",
      area2d: "Area",
      spline: "Spline",
      splinearea: "Spline area",
      msline: "Multi-series line",
      msarea: "Multi-series area",
      msspline: "Multi-series spline",
      mssplinearea: "Multi-series spline area",
      msstepline: "Step line",
      stackedarea2d: "Stacked area",
      multiaxisline: "Multi-axis line",
      zoomline: "Zoom line",
      zoomlinedy: "Zoom line, two axes",
    },
  },
  {
    label: "Combination",
    types: {
      mscombi2d: "Combination",
      mscombi3d: "3D combination",
      mscombidy2d: "Combination, two axes",
      mscombidy3d: "3D combination, two axes",
      mscolumnline3d: "3D column and line",
      mscolumn3dlinedy: "3D column and line, two axes",
      stackedcolumn2dline: "Stacked column and line",
      stackedcolumn3dline: "Stacked 3D column and line",
      stackedcolumn2dlinedy: "Stacked column and line, two axes",
      stackedcolumn3dlinedy: "Stacked 3D column and line, two axes",
      stackedarea2dlinedy: "Stacked area and line, two axes",
      msstackedcolumn2dlinedy: "Multi-series stacked column and line, two axes",
    },
  },
  {
    label: "Pie, doughnut and hierarchy",
    types: {
      pie2d: "Pie",
      pie3d: "3D pie",
      doughnut2d: "Doughnut",
      doughnut3d: "3D doughnut",
      multilevelpie: "Multi-level pie",
      sunburst: "Sunburst",
      treemap: "Treemap",
      funnel: "Funnel",
      pyramid: "Pyramid",
    },
  },
  {
    label: "Scatter and relationships",
    types: {
      scatter: "Scatter",
      bubble: "Bubble",
      zoomscatter: "Zoom scatter",
      selectscatter: "Select scatter",
      heatmap: "Heat map",
      radar: "Radar",
      sankey: "Sankey",
      chord: "Chord",
      dragnode: "Drag node",
    },
  },
  {
    label: "Statistics and finance",
    types: {
      boxandwhisker2d: "Box and whisker",
      candlestick: "Candlestick",
      kagi: "Kagi",
      errorbar2d: "Error bar",
      errorline: "Error line",
      errorscatter: "Error scatter",
      logmscolumn2d: "Logarithmic column",
      logmsline: "Logarithmic line",
      inversemsarea: "Inverse area",
      inversemscolumn2d: "Inverse column",
      inversemsline: "Inverse line",
    },
  },
  {
    label: "Gauges",
    types: {
      angulargauge: "Angular gauge",
      hlineargauge: "Linear gauge",
      radialbar: "Radial bar",
      hbullet: "Horizontal bullet",
      vbullet: "Vertical bullet",
      hled: "Horizontal LED",
      vled: "Vertical LED",
      thermometer: "Thermometer",
      cylinder: "Cylinder",
      bulb: "Bulb",
    },
  },
  {
    label: "Scroll",
    types: {
      scrollcolumn2d: "Scroll column",
      scrollbar2d: "Scroll bar",
      scrollline2d: "Scroll line",
      scrollarea2d: "Scroll area",
      scrollstackedcolumn2d: "Scroll stacked column",
      scrollstackedbar2d: "Scroll stacked bar",
      scrollcombi2d: "Scroll combination",
      scrollcombidy2d: "Scroll combination, two axes",
      scrollmsstackedcolumn2d: "Scroll multi-series stacked column",
      scrollmsstackedcolumn2dlinedy: "Scroll multi-series stacked column and line, two axes",
    },
  },
  {
    label: "Real-time",
    types: {
      realtimeline: "Real-time line",
      realtimearea: "Real-time area",
      realtimecolumn: "Real-time column",
      realtimestackedarea: "Real-time stacked area",
      realtimestackedcolumn: "Real-time stacked column",
      realtimelinedy: "Real-time line, two axes",
    },
  },
  {
    label: "Draggable, sparklines and projects",
    types: {
      dragcolumn2d: "Draggable column",
      dragline: "Draggable line",
      dragarea: "Draggable area",
      sparkline: "Sparkline",
      sparkcolumn: "Spark column",
      sparkwinloss: "Spark win/loss",
      gantt: "Gantt",
    },
  },
];

const NAMES = new Map(TYPE_GROUPS.flatMap(({ types }) => Object.entries(types)));

/** The readable name of a chart type, such as "Multi-series column" for `mscolumn2d`. */
export const typeName = (type: string) => NAMES.get(type) ?? type;

/** "Column chart", "Angular gauge": the name with its kind, where the name doesn't say it. */
function chartName(type: string): string {
  if (type === "map") return "Maps";
  const name = typeName(type);
  return /gauge|sparkline|spark |thermometer|cylinder|bulb|LED|treemap|heat map|pyramid|funnel|error bar|scroll bar$/i.test(name) ? name : `${name} chart`;
}

export const settingsTitle = (type: string) => (type === "map" ? "Map settings" : `${chartName(type)} settings`);

export const settingsDescription = (type: string) => (type === "map" ? "Every setting of a map, by the part of it that it changes." : `Every setting of the ${type} chart type, by the part of the chart it changes.`);
