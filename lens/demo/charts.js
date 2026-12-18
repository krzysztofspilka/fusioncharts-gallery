// How the demo's own charts are dressed. This is host code: plain FusionCharts attributes,
// no theme file (the "fusion" theme adds a <style> element and requests a web font, which
// a strict Content-Security-Policy refuses). The values mirror the Lens chart tokens, so a
// host chart and a Lens-owned chart sit together on one page.
window.LensDemoCharts = (() => {
  const PALETTES = {
    light: {
      surface: 'fcfbf8', text: '1c1b18', muted: '5c584f', grid: 'e9e5db', baseline: 'bdb7a9',
      series: ['2f6fb0', 'c9662b', '1f8f7a', 'b98a1a', '8a5a9e', '6b8a3a'], tipSurface: '1c1b18', tipText: 'fcfbf8',
    },
    dark: {
      surface: '171614', text: 'eeebe4', muted: 'aba69b', grid: '2c2a26', baseline: '57534b',
      series: ['5b9bd8', 'dd7d45', '3fae98', 'c2932a', 'a97bbd', '84a650'], tipSurface: 'eeebe4', tipText: '171614',
    },
  };
  const FONT = 'system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';

  const theme = () => {
    const stated = document.documentElement.getAttribute('data-theme');
    if (stated === 'light' || stated === 'dark') return stated;
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  };

  // One series is one colour for every mark; several series take the palette in its fixed order.
  const style = (type = '', name = theme()) => {
    const p = PALETTES[name];
    const several = /^ms|^stacked|^pie|^doughnut/.test(type);
    return {
      bgColor: p.surface, bgAlpha: '0', canvasBgAlpha: '0', showBorder: '0', showCanvasBorder: '0',
      baseFont: FONT, baseFontSize: '12', baseFontColor: p.muted, labelFontColor: p.text,
      captionFontSize: '14', captionFontBold: '1', captionFontColor: p.text, captionAlignment: 'left', alignCaptionWithCanvas: '0',
      xAxisNameFontColor: p.muted, yAxisNameFontColor: p.muted, xAxisNameFontBold: '0', yAxisNameFontBold: '0',
      paletteColors: several ? p.series.join(',') : p.series[0], usePlotGradientColor: '0', showPlotBorder: '0', plotFillAlpha: '100', showShadow: '0', use3DLighting: '0',
      numDivLines: '3', divLineColor: p.grid, divLineAlpha: '100', divLineThickness: '1', divLineDashed: '0',
      showAlternateHGridColor: '0', showAlternateVGridColor: '0',
      showXAxisLine: '1', xAxisLineColor: p.baseline, xAxisLineThickness: '1', showYAxisLine: '0',
      zeroPlaneColor: p.baseline, zeroPlaneAlpha: '100', zeroPlaneThickness: '1',
      valueFontColor: p.text, valueFontSize: '12', valueFontBold: '0', rotateValues: '0', placeValuesInside: '0',
      maxColWidth: '24', maxBarHeight: '18', lineThickness: '2', anchorRadius: '4', anchorBgAlpha: '100',
      anchorBorderColor: p.surface, anchorBorderThickness: '2',
      legendBgAlpha: '0', legendBorderAlpha: '0', legendShadow: '0', legendItemFontColor: p.muted, drawCustomLegendIcon: '1', legendIconBorderThickness: '0',
      showToolTip: '1', toolTipBgColor: p.tipSurface, toolTipBgAlpha: '100', toolTipColor: p.tipText, toolTipBorderColor: p.tipSurface,
      toolTipBorderRadius: '4', toolTipPadding: '8', showToolTipShadow: '0',
      // The bottom margin keeps a clear strip along the bottom edge, where the development
      // build of FusionCharts draws its "Trial" mark: axis labels and the legend stay above it.
      // The canvas top padding leaves room for a value label over the tallest column.
      chartLeftMargin: '4', chartRightMargin: '12', chartTopMargin: '8', chartBottomMargin: '24', canvasTopPadding: '20',
      animation: '0',
      // A horizontal bar prints its value past its end: leave room for the longest one.
      ...(/bar/.test(type) ? { canvasRightPadding: '44' } : {}),
      // A line's first point sits on the y axis: its label drops clear of the axis's lowest value.
      ...(/line|area/.test(type) ? { labelPadding: '10' } : {}),
    };
  };

  const charts = new Set();
  const restyle = () => {
    for (const chart of charts) {
      try {
        if (!chart.disposed) chart.setChartAttribute(style(chart.chartType()));
      } catch {
        /* a chart that is going away */
      }
    }
  };

  /**
   * How the category labels fit the box the chart is drawn in, in FusionCharts' own
   * attributes. Left to itself FusionCharts wraps a long label inside a narrow column and
   * breaks it mid-word ("Secur / e messa / ge"): dates step instead (every n-th one on one
   * line) and names are slanted. Horizontal bars and pies keep their labels as they are.
   * null: nothing to decide (no labels, no width yet, or the page set its own).
   */
  const labelFit = (type, renderAt, dataSource) => {
    if (/bar|pie|doughnut/.test(type) || dataSource.chart?.labelDisplay || dataSource.chart?.labelStep) return null;
    const labels = Array.isArray(dataSource.data)
      ? dataSource.data.map((point) => String(point.label ?? ''))
      : (dataSource.categories?.[0]?.category ?? []).map((category) => String(category.label ?? ''));
    const box = document.getElementById(renderAt);
    const width = box ? box.clientWidth : 0;
    if (!labels.length || !width) return null;
    const longest = Math.max(...labels.map((label) => label.length)) * 7 + 10;
    const slot = (width - 70) / labels.length;
    if (slot >= longest) return { labelDisplay: 'auto', labelStep: '1', slantLabel: '0' };
    const dates = labels.every((label) => /^\d{4}-\d{2}(-\d{2})?$/.test(label) || /\d{4}$/.test(label));
    if (dates) return { labelDisplay: 'none', labelStep: String(Math.ceil(longest / slot)), slantLabel: '0' };
    return { labelDisplay: 'rotate', labelStep: '1', slantLabel: '1' };
  };

  /** Draw a chart with the demo style under its own attributes. */
  const draw = (type, renderAt, dataSource, height = '300') => {
    const first = labelFit(type, renderAt, dataSource);
    // Side-by-side columns are narrower than their value labels ("$50K" beside "$55K"):
    // the values stay in the tooltips unless the page asks for them.
    const sideBySide = /^mscolumn|^stackedcolumn/.test(type) && dataSource.chart?.showValues === undefined ? { showValues: '0' } : {};
    const source = { ...dataSource, chart: { ...style(type), ...sideBySide, ...(first ?? {}), ...dataSource.chart } };
    // The chart paints nothing behind itself, so it sits on the card in either theme.
    const chart = new window.FusionCharts({
      type, renderAt, width: '100%', height, dataFormat: 'json', dataSource: source, containerBackgroundOpacity: '0',
    });
    chart.render();
    charts.add(chart);
    chart.addEventListener('disposed', () => charts.delete(chart));
    // A chart drawn while its box was hidden (a closed tab) or resized later is fitted again.
    let fitted = JSON.stringify(first);
    chart.addEventListener('renderComplete', () => {
      const fit = labelFit(type, renderAt, dataSource);
      const key = JSON.stringify(fit);
      if (!fit || key === fitted) return;
      fitted = key;
      chart.setChartAttribute(fit);
    });
    return chart;
  };

  /** Data with the style applied, for setJSONData. */
  const styled = (dataSource, type = '') => ({ ...dataSource, chart: { ...style(type), ...dataSource.chart } });

  // Light, dark or the system's: a button cycles, and Lens follows the page.
  const wireThemeToggle = (button) => {
    if (!button) return;
    const label = () => {
      const stated = document.documentElement.getAttribute('data-theme');
      button.textContent = `Theme: ${stated === 'light' ? 'Light' : stated === 'dark' ? 'Dark' : 'System'}`;
    };
    button.addEventListener('click', () => {
      const stated = document.documentElement.getAttribute('data-theme');
      const next = stated === null ? 'light' : stated === 'light' ? 'dark' : null;
      if (next) document.documentElement.setAttribute('data-theme', next);
      else document.documentElement.removeAttribute('data-theme');
      label();
      restyle();
    });
    window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', restyle);
    label();
  };

  return { style, styled, draw, theme, restyle, wireThemeToggle };
})();
