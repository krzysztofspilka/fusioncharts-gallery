/**
 * The chart types that have an attributes page at https://www.fusioncharts.com/dev/chart-attributes/<name>, spelled as
 * the docs spell them, read from the list on that page on 25 December 2026. The API reference test checks the
 * catalog against it without a network: a chart type whose page is not here needs a row in `lib/api-reference`.
 */
export const DOCS_ATTRIBUTE_PAGES: ReadonlySet<string> = new Set(
  `
    angulargauge area2d bar2d bar3d boxandwhisker2d bubble bulb candlestick chord column2d column3d cylinder
    doughnut2d doughnut3d dragarea dragcolumn2d dragline dragnode errorbar2d errorline errorscatter funnel gantt
    hbullet heatmap hled HLinearGauge InverseMSArea InverseMSColumn2D InverseMSLine kagi line LogMSColumn2D
    LogMSLine marimekko MSArea msbar2d msbar3d mscolumn2d mscolumn3d mscolumn3dlinedy mscolumnline3d mscombi2d
    mscombi3d mscombidy2d mscombidy3d msline msspline mssplinearea msstackedbar2d msstackedcolumn2d
    msstackedcolumn2dlinedy msstepline MultiAxisLine multilevelpie overlappedbar2d overlappedcolumn2d pareto2d
    pareto3d pie2d pie3d pyramid radar radial realtimearea realtimecolumn realtimeline realtimelinedy
    realtimestackedarea realtimestackedcolumn sankey scatter scrollarea2d scrollbar2d scrollcolumn2d scrollcombi2d
    scrollcombidy2d scrollline2d scrollmsstackedcolumn2d scrollmsstackedcolumn2dlinedy scrollstackedbar2d
    scrollstackedcolumn2d selectscatter sparkcolumn sparkline sparkwinloss spline splinearea stackedarea2d
    stackedarea2dlinedy stackedbar2d stackedbar3d stackedcolumn2d stackedcolumn2dline stackedcolumn2dlinedy
    stackedcolumn3d stackedcolumn3dline stackedcolumn3dlinedy sunburst thermometer treemap vbullet vled waterfall2d
    zoomline zoomlinedy zoomscatter
  `
    .trim()
    .split(/\s+/),
);
