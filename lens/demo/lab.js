// The interface lab: every Lens surface on one page, with deep links to a state.
//
//   ?theme=dark            light or dark, whatever the system says
//   ?entry=button|hover    the compact entries instead of the toolbar
//   ?menu=check            open a toolbar menu on the first chart: check, ask, evidence, export, review, more
//   ?run=compare           run a check from the first chart's toolbar: compare, rank, summary, contribution
//   ?view=table|figures    show the table or the key figures on the first chart
//   ?refresh=1             refresh March after the rest, so the answer expires
//   ?select=2              select the first N table rows
//   ?tablemenu=1           open the right-click menu on the table
//   ?workspace=1           mount the workspace on the page   (&source=2 opens that source)
//   ?dialog=1              open the workspace in its dialog instead
//   ?at=charts|views|table|edges|widths|workspace   bring a section to the top (&shot=1 without scrolling)
//   ?on=lab-clipped        act on another chart's toolbar: lab-clipped (overflow: hidden), lab-scrolled, lab-w-600, ...
//   ?tip=1                 hover the first icon-only control on that toolbar, so its tooltip shows
//
// The Configuration section (?at=config) sets the toolbar of its own chart with view.configure:
//   ?preset=full|analyst|viewer|compact|minimal   ?position=top|bottom|left|right   ?align=end
//   ?labels=icons|text   ?density=compact   ?variant=outlined|filled   ?visibility=hover|compact
//   ?initial=figures|export|...   ?custom=1 (a host item)   ?items=1 (an order of its own)   ?hide=1
//   ?target=1 (the app header) or ?target=rail (a side rail)   ?theming=1 (CSS custom properties and ::part)
//   ?lang=de               every toolbar word from ui.lang, for the whole lab
//   ?chat=left|right       where the chat docks (open it with Ask), for the whole lab
//   ?ask=1                 open the configured chart's chat on load
(() => {
  const { FusionCharts, FusionLens } = window;
  const $ = (id) => document.getElementById(id);
  const params = new URLSearchParams(window.location.search);

  // ── Chart style: plain attributes mirroring the Lens chart tokens, never a theme file ──
  const PALETTES = {
    light: { text: '1c1b18', muted: '5c584f', grid: 'e9e5db', baseline: 'bdb7a9', series: ['2f6fb0', 'c9662b', '1f8f7a'], tip: '1c1b18', tipText: 'fcfbf8', surface: 'fcfbf8' },
    dark: { text: 'eeebe4', muted: 'aba69b', grid: '2c2a26', baseline: '57534b', series: ['5b9bd8', 'dd7d45', '3fae98'], tip: 'eeebe4', tipText: '171614', surface: '171614' },
  };
  const themeNow = () => {
    const stated = document.documentElement.getAttribute('data-theme');
    if (stated === 'light' || stated === 'dark') return stated;
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  };
  const style = (type) => {
    const p = PALETTES[themeNow()];
    return {
      bgAlpha: '0', canvasBgAlpha: '0', showBorder: '0', showCanvasBorder: '0',
      baseFont: 'system-ui, -apple-system, "Segoe UI", sans-serif', baseFontSize: '12', baseFontColor: p.muted, labelFontColor: p.text,
      captionFontSize: '14', captionFontBold: '1', captionFontColor: p.text, captionAlignment: 'left', alignCaptionWithCanvas: '0',
      paletteColors: /^ms/.test(type) ? p.series.join(',') : p.series[0], usePlotGradientColor: '0', showPlotBorder: '0', showShadow: '0',
      numDivLines: '3', divLineColor: p.grid, divLineAlpha: '100', divLineDashed: '0', showAlternateHGridColor: '0', showAlternateVGridColor: '0',
      showXAxisLine: '1', xAxisLineColor: p.baseline, showYAxisLine: '0', valueFontColor: p.text, maxColWidth: '24', maxBarHeight: '18',
      lineThickness: '2', anchorRadius: '4', anchorBorderColor: p.surface, anchorBorderThickness: '2', anchorBgAlpha: '100',
      legendBgAlpha: '0', legendBorderAlpha: '0', legendShadow: '0', legendItemFontColor: p.muted,
      toolTipBgColor: p.tip, toolTipColor: p.tipText, toolTipBorderColor: p.tip, showToolTipShadow: '0', animation: '0',
    };
  };
  const drawn = [];
  const draw = (type, renderAt, dataSource) => {
    const chart = new FusionCharts({
      type, renderAt, width: '100%', height: '100%', dataFormat: 'json', containerBackgroundOpacity: '0',
      dataSource: { ...dataSource, chart: { ...style(type), ...dataSource.chart } },
    });
    chart.render();
    drawn.push(chart);
    return chart;
  };
  const restyle = () => drawn.forEach((chart) => { try { chart.setChartAttribute(style(chart.chartType())); } catch { /* going away */ } });

  const theme = params.get('theme');
  if (theme === 'light' || theme === 'dark') document.documentElement.setAttribute('data-theme', theme);
  const themeButton = $('lab-theme');
  const labelTheme = () => {
    const stated = document.documentElement.getAttribute('data-theme');
    themeButton.textContent = `Theme: ${stated === 'light' ? 'Light' : stated === 'dark' ? 'Dark' : 'System'}`;
  };
  themeButton.addEventListener('click', () => {
    const stated = document.documentElement.getAttribute('data-theme');
    const next = stated === null ? 'light' : stated === 'light' ? 'dark' : null;
    if (next) document.documentElement.setAttribute('data-theme', next);
    else document.documentElement.removeAttribute('data-theme');
    labelTheme();
    restyle();
  });
  labelTheme();

  // ── Data ──
  const revenue = (march) => ({
    chart: { caption: 'Monthly revenue', xAxisName: 'Month', yAxisName: 'Revenue', numberPrefix: '$' },
    data: [{ label: 'Jan', value: 112000 }, { label: 'Feb', value: 120000 }, { label: 'Mar', value: march }],
  });
  const region = {
    chart: { caption: 'Revenue by region', xAxisName: 'Month', yAxisName: 'Revenue', numberPrefix: '$' },
    categories: [{ category: [{ label: '2026-02' }, { label: '2026-03' }] }],
    dataset: [
      { seriesname: 'West', data: [{ value: 70000 }, { value: 50000 }] },
      { seriesname: 'East', data: [{ value: 50000 }, { value: 55000 }] },
    ],
  };
  const regionMapping = {
    fields: {
      category: { role: 'time', type: 'date', format: 'YYYY-MM' },
      series: { role: 'dimension', type: 'string' },
      value: { role: 'measure', type: 'number', unit: 'USD', aggregation: 'sum' },
    },
    rowKey: ['category', 'series'],
    periods: { field: 'category', grain: 'month', timeZone: 'UTC', complete: ['2026-02', '2026-03'] },
    partition: { field: 'series', measure: 'value', exclusive: true, exhaustive: true },
  };
  const queues = {
    chart: { caption: 'Open tickets by queue', xAxisName: 'Queue', yAxisName: 'Open tickets' },
    data: [{ label: 'Billing', value: 42 }, { label: 'Onboarding', value: 35 }, { label: 'Integrations', value: 35 }, { label: 'Security', value: 12 }],
  };
  const conversion = {
    chart: { caption: 'Trial conversion', xAxisName: 'Month', yAxisName: 'Conversion (fraction)' },
    data: [{ label: '2026-01', value: 0.018 }, { label: '2026-02', value: 0.02 }, { label: '2026-03', value: 0.025 }],
  };
  const shipments = {
    chart: { caption: 'Shipments', xAxisName: 'Week', yAxisName: 'Shipments' },
    data: [{ label: '2026-03-02', value: 1840 }, { label: '2026-03-09', value: 1915 }, { label: '2026-03-16', value: 1790 }],
  };
  const regionRows = [
    { month: '2026-02', region: 'West', revenue: 70000 }, { month: '2026-02', region: 'East', revenue: 50000 },
    { month: '2026-03', region: 'West', revenue: 50000 }, { month: '2026-03', region: 'East', revenue: 55000 },
  ];
  const regionDataset = {
    fields: {
      month: { role: 'time', type: 'date', format: 'YYYY-MM' },
      region: { role: 'dimension', type: 'string' },
      revenue: { role: 'measure', type: 'number', unit: 'USD', aggregation: 'sum' },
    },
    rowKey: ['month', 'region'],
    periods: { field: 'month', grain: 'month', timeZone: 'UTC', complete: ['2026-02', '2026-03'] },
    partition: { field: 'region', measure: 'revenue', exclusive: true, exhaustive: true },
  };
  const queueRows = [
    { queue: 'Billing', open_tickets: 42 }, { queue: 'Onboarding', open_tickets: 35 },
    { queue: 'Integrations', open_tickets: 35 }, { queue: 'Security', open_tickets: 12 },
  ];
  const orders = [
    ['SO-4411', 'Aldane Freight', 'West', 18400], ['SO-4412', 'Brightwater Co.', 'East', 9250],
    ['SO-4413', 'Corran Supply', 'West', 12750], ['SO-4414', 'Dunmore Retail', 'North', 6100],
    ['SO-4415', 'Estwick Foods', 'East', 15300], ['SO-4416', 'Farrow & Lund', 'North', 7800],
  ];

  // ── The host's own table, with a selection the host owns ──
  const body = $('lab-orders').tBodies[0];
  const preselected = Number(params.get('select') ?? 0);
  orders.forEach((order, index) => {
    const row = document.createElement('tr');
    row.setAttribute('aria-selected', index < preselected ? 'true' : 'false');
    row.tabIndex = 0;
    order.forEach((value, column) => {
      const cell = document.createElement(column === 0 ? 'th' : 'td');
      if (column === 0) cell.scope = 'row';
      if (column === 3) cell.className = 'num';
      cell.textContent = column === 3 ? value.toLocaleString('en-US') : value;
      row.append(cell);
    });
    const toggle = () => row.setAttribute('aria-selected', row.getAttribute('aria-selected') === 'true' ? 'false' : 'true');
    row.addEventListener('click', toggle);
    row.addEventListener('keydown', (event) => {
      if (event.key === ' ' || event.key === 'Enter') { event.preventDefault(); toggle(); }
    });
    body.append(row);
  });

  if (!FusionLens) return;
  const entry = params.get('entry');
  // ui.lang: a German toolbar, to show that every word can be replaced.
  const GERMAN = {
    toolbarName: 'Lens', toolbarNameWithTitle: 'Lens: {title}', lensOpen: 'Lens öffnen', lensOpenWithTitle: 'Lens öffnen: {title}',
    check: 'Prüfen', checkMenu: 'Was Lens hier prüfen kann', ask: 'Fragen', askLabel: 'In eigenen Worten fragen', askSubmit: 'Fragen',
    showAs: 'Anzeigen als', chart: 'Diagramm', table: 'Tabelle', figures: 'Kennzahlen', evidence: 'Belege', export: 'Export',
    review: 'Review', reviewCount: 'Review, {count} von {limit}', fullscreen: 'Vollbild', exitFullscreen: 'Vollbild beenden', more: 'Mehr',
    copyBrief: 'Kurzbericht kopieren', downloadBrief: 'Kurzbericht laden', exportCsv: 'Quellwerte exportieren', copyMapping: 'Zuordnung kopieren',
    downloadPng: 'PNG laden', downloadSvg: 'SVG laden', downloadJpeg: 'JPEG laden', downloadPdf: 'PDF laden', print: 'Diagramm drucken',
    dataChanged: 'Daten geändert', needAnswer: 'Zuerst eine Prüfung ausführen',
  };
  const ui = {};
  if (entry === 'button' || entry === 'hover' || entry === 'toolbar') ui.entry = entry;
  if (params.get('lang') === 'de') ui.lang = GERMAN;
  // ?chat=left|right: where the chat docks, to see it beside a strip on either side.
  if (params.get('chat') === 'left' || params.get('chat') === 'right') ui.chat = { position: params.get('chat') };
  const lens = FusionLens.init(FusionCharts, Object.keys(ui).length > 0 ? { ui } : {});

  // ── Host charts ──
  let march = 105000;
  const revenueChart = draw('column2d', 'lab-revenue', revenue(march));
  const regionChart = draw('mscolumn2d', 'lab-region', region);
  draw('bar2d', 'lab-queues', queues);
  const conversionChart = draw('line', 'lab-conversion', conversion);
  draw('line', 'lab-shipments', shipments);
  draw('column2d', 'lab-clipped', revenue(105000));
  draw('bar2d', 'lab-scrolled', queues);
  for (const width of [820, 700, 600, 560, 530, 500, 450, 400, 340, 300, 270, 240]) draw('column2d', `lab-w-${width}`, revenue(105000));
  const configChart = draw('column2d', 'lab-config-chart', revenue(105000));
  lens.attach(regionChart, regionMapping);
  lens.attach(conversionChart, { fields: { value: { role: 'measure', type: 'number', unit: '%', percentScale: 'fraction' } } });
  $('lab-refresh').addEventListener('click', () => {
    march = march === 105000 ? 109500 : 105000;
    revenueChart.setJSONData({ ...revenue(march), chart: { ...style('column2d'), ...revenue(march).chart } });
  });

  // ── Lens-owned views, and the table ──
  lens.explore($('lab-view-region'), regionRows, regionDataset);
  lens.explore($('lab-view-queues'), queueRows);
  const tableView = lens.table($('lab-orders'), {
    total: 1847,
    contextMenu: true,
    dataset: { fields: { Order: { role: 'id' }, Customer: { role: 'dimension' }, Region: { role: 'dimension' } } },
  });

  if (params.has('workspace')) {
    $('lab-workspace').hidden = false;
    window.labWorkspace = lens.workspace($('lab-workspace-mount'));
  }
  // ── Configuration: this chart's own toolbar, from the address ──
  const toolbar = {};
  for (const key of ['preset', 'position', 'align', 'labels', 'density', 'visibility', 'initial']) if (params.has(key)) toolbar[key] = params.get(key);
  if (params.has('variant')) toolbar.appearance = { variant: params.get('variant') };
  const log = (text) => { $('lab-config-log').textContent = text; };
  const share = {
    id: 'share', label: 'Share', icon: 'share', title: 'Share the brief with your team',
    onClick: ({ brief }) => log(brief ? `The host's Share item received the brief (${brief.length} characters).` : 'The host\'s Share item ran: there is no answer yet, so no brief.'),
  };
  if (params.has('custom')) toolbar.items = ['lens', '|', 'check', 'ask', '|', 'chart', 'table', 'figures', 'population', 'evidence', 'export', share, 'fullscreen', 'more'];
  if (params.has('items')) toolbar.items = ['check', 'export', '|', 'figures', 'table', 'population', 'ask', 'lens'];
  if (params.has('hide')) toolbar.hide = ['review', 'evidence', 'fullscreen'];
  if (params.get('target') === 'rail') {
    $('lab-config-rail').classList.add('lab-rail-on');
    toolbar.target = $('lab-config-rail');
  } else if (params.has('target')) toolbar.target = 'lab-config-header';
  if (params.has('theming')) $('lab-config').classList.add('lab-theming');
  const configView = lens.attach(configChart);
  if (Object.keys(toolbar).length > 0) configView.configure({ toolbar });
  if (params.has('ask')) window.setTimeout(() => configView.chat(), 600);

  window.lab = { lens, revenueChart, regionChart, tableView, configView, configChart };

  // ── Deep links ──
  // The strip is before the chart, after it (bottom, left, right), or in a host element (target).
  const toolbarOf = (id) => {
    const node = $(id);
    for (const near of [node.previousElementSibling, node.nextElementSibling]) if (near?.getAttribute('data-entry') === 'toolbar') return near.shadowRoot;
    const card = node.closest('section');
    return card?.querySelector('[data-fusionlens-ui="entry"][data-entry="toolbar"]')?.shadowRoot ?? null;
  };
  const press = (root, selector) => root?.querySelector(selector)?.click();
  const section = { charts: 'lab-charts', views: 'lab-views', table: 'lab-table', edges: 'lab-edges', config: 'lab-config', widths: 'lab-widths', workspace: 'lab-workspace' }[params.get('at')];
  const target = params.get('on') ?? 'lab-revenue';
  // The charts finish drawing in their own time: act once the toolbar asked about is there.
  let waited = 0;
  const whenReady = (act) => {
    const needsBar = ['run', 'view', 'menu', 'dialog', 'tip'].some((name) => params.has(name));
    if ((needsBar && !toolbarOf(target)) && waited < 60) {
      waited += 1;
      window.setTimeout(() => whenReady(act), 100);
      return;
    }
    window.setTimeout(act, 300);
  };
  whenReady(() => {
    if (section && params.has('shot')) {
      const top = $(section).getBoundingClientRect().top + window.scrollY;
      document.body.style.marginTop = `${-Math.round(top)}px`;
    } else if (section) {
      $(section).scrollIntoView({ block: 'start' });
    }
    const bar = toolbarOf(target);
    const run = params.get('run');
    if (run && bar) {
      press(bar, '.fl-tool-check');
      const index = { compare: 'Change', rank: 'Ranking', summary: 'Summary', contribution: 'Breakdown' }[run];
      [...bar.querySelectorAll('#fl-popup-check .fl-menu-item')].find((item) => item.textContent.startsWith(index))?.click();
    }
    const view = params.get('view');
    if (view && bar) press(bar, `.fl-tool-view-${view}`);
    if (params.has('refresh')) window.setTimeout(() => $('lab-refresh').click(), 150);
    const source = Number(params.get('source') ?? 0);
    if (params.has('dialog')) {
      press(bar, '.fl-tool-review');
      [...(bar?.querySelectorAll('#fl-popup-review .fl-menu-item') ?? [])].find((item) => item.textContent.startsWith('Open workspace'))?.click();
    }
    window.setTimeout(() => {
      const menu = params.get('menu');
      if (menu && bar) press(bar, `.fl-tool-${menu}`);
      if (params.has('tip') && bar) {
        // A pointer resting on the first icon-only control: its name shows after a short wait.
        const icon = bar.querySelector('.fl-tool[data-label="hidden"]:not([data-shed="true"])');
        icon?.dispatchEvent(new PointerEvent('pointerover', { bubbles: true, composed: true, pointerType: 'mouse' }));
      }
      if (params.has('tablemenu')) {
        const cell = $('lab-orders').tBodies[0].rows[1].cells[1];
        const box = cell.getBoundingClientRect();
        cell.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: box.left + 24, clientY: box.top + 12 }));
      }
      if (source > 0) {
        const host = params.has('workspace')
          ? $('lab-workspace-mount').querySelector('[data-fusionlens-ui="workspace"]')
          : [...document.querySelectorAll('[data-fusionlens-ui="panel"][data-surface="workspace"]')].pop();
        host?.shadowRoot?.querySelectorAll('.fl-ws-source-open')[source - 1]?.click();
      }
    }, 500);
  });
})();
