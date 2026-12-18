// Demo data, shared by both developer pages. Every chart is plain chart JSON for the page's charting library.
window.LensDemo = (() => {
  const revenue = (march) => ({
    chart: { caption: 'Monthly revenue', xAxisName: 'Month', yAxisName: 'Revenue', numberPrefix: '$' },
    data: [
      { label: 'Jan', value: 112000 },
      { label: 'Feb', value: 120000 },
      { label: 'Mar', value: march },
    ],
  });

  const region = {
    chart: { caption: 'Revenue by region', xAxisName: 'Month', yAxisName: 'Revenue', numberPrefix: '$' },
    categories: [{ category: [{ label: '2026-02' }, { label: '2026-03' }] }],
    dataset: [
      { seriesname: 'West', data: [{ value: 70000 }, { value: 50000 }] },
      { seriesname: 'East', data: [{ value: 50000 }, { value: 55000 }] },
    ],
  };

  // The mapping from the specification, with the three field keys the chart adapter exposes,
  // and a label for the series field, so questions and answers say "region".
  const regionMapping = {
    fields: {
      category: { role: 'time', type: 'date', format: 'YYYY-MM' },
      series: { role: 'dimension', type: 'string', label: 'Region' },
      value: { role: 'measure', type: 'number', unit: 'USD', aggregation: 'sum' },
    },
    rowKey: ['category', 'series'],
    periods: { field: 'category', grain: 'month', timeZone: 'UTC', complete: ['2026-02', '2026-03'] },
    partition: { field: 'series', measure: 'value', exclusive: true, exhaustive: true },
  };

  const conversion = {
    chart: { caption: 'Trial conversion', xAxisName: 'Month', yAxisName: 'Conversion (fraction)' },
    data: [
      { label: '2026-01', value: 0.018 },
      { label: '2026-02', value: 0.02 },
      { label: '2026-03', value: 0.025 },
    ],
  };
  const conversionMapping = {
    fields: { value: { role: 'measure', type: 'number', unit: '%', percentScale: 'fraction' } },
  };

  const queues = {
    chart: { caption: 'Open tickets by queue', xAxisName: 'Queue', yAxisName: 'Open tickets' },
    data: [
      { label: 'Billing', value: 42 },
      { label: 'Onboarding', value: 35 },
      { label: 'Integrations', value: 35 },
      { label: 'Security', value: 12 },
    ],
  };

  const share = {
    chart: { caption: 'Revenue share by plan' },
    data: [{ label: 'Starter', value: 18 }, { label: 'Team', value: 47 }, { label: 'Enterprise', value: 35 }],
  };

  const privateChart = {
    chart: { caption: 'Internal margin (excluded)', numberSuffix: '%' },
    data: [{ label: 'Feb', value: 31 }, { label: 'Mar', value: 29 }],
  };

  const shipments = {
    chart: { caption: 'Shipments per week', xAxisName: 'Week starting', yAxisName: 'Shipments' },
    data: [
      { label: '2026-03-02', value: 1840 },
      { label: '2026-03-09', value: 1915 },
      { label: '2026-03-16', value: 1790 },
    ],
  };

  const rows = {
    tickets: [
      { date: '2026-03-02', tickets: 35 },
      { date: '2026-03-09', tickets: 42 },
    ],
    queues: [
      { queue: 'Billing', open_tickets: 42 },
      { queue: 'Onboarding', open_tickets: 35 },
      { queue: 'Integrations', open_tickets: 35 },
      { queue: 'Security', open_tickets: 12 },
    ],
    region: [
      { month: '2026-02', region: 'West', revenue: 70000 },
      { month: '2026-02', region: 'East', revenue: 50000 },
      { month: '2026-03', region: 'West', revenue: 50000 },
      { month: '2026-03', region: 'East', revenue: 55000 },
    ],
    ambiguous: [
      { order_id: 'A-10041', region: 'West', bookings: 18200, margin: 4100 },
      { order_id: 'A-10042', region: 'East', bookings: 9400, margin: 2300 },
      { order_id: 'A-10043', region: 'North', bookings: 12750, margin: 2950 },
    ],
  };

  // The dataset declaration from the specification, verbatim.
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

  // Order lines for the selection example: a host table whose selection is analysed.
  const orders = [
    { order: 'SO-4411', customer: 'Aldane Freight', region: 'West', amount: 18400 },
    { order: 'SO-4412', customer: 'Brightwater Co.', region: 'East', amount: 9250 },
    { order: 'SO-4413', customer: 'Corran Supply', region: 'West', amount: 12750 },
    { order: 'SO-4414', customer: 'Dunmore Retail', region: 'North', amount: 6100 },
    { order: 'SO-4415', customer: 'Estwick Foods', region: 'East', amount: 15300 },
    { order: 'SO-4416', customer: 'Farrow & Lund', region: 'North', amount: 7800 },
  ];

  // Twelve complete months of one series, for the statistics and estimates (section 07).
  const months = ['2025-11', '2025-12', '2026-01', '2026-02', '2026-03', '2026-04', '2026-05', '2026-06', '2026-07', '2026-08', '2026-09', '2026-10'];
  const subscriptions = {
    chart: { caption: 'Subscription revenue', xAxisName: 'Month', yAxisName: 'Revenue', numberPrefix: '$', showValues: '0', drawAnchors: '0' },
    data: [182400, 186900, 185300, 191200, 194800, 193100, 198600, 202300, 201100, 206900, 209400, 212800].map((value, index) => ({ label: months[index], value })),
  };
  const subscriptionsMapping = {
    fields: {
      category: { role: 'time', type: 'date', format: 'YYYY-MM' },
      value: { role: 'measure', type: 'number', unit: 'USD', aggregation: 'sum', label: 'Revenue' },
    },
    periods: { field: 'category', grain: 'month', complete: months },
  };

  // Data in other shapes, for section 08: columns, and CSV text written with German numbers.
  const columns = {
    month: ['2026-07', '2026-08', '2026-09', '2026-10'],
    resolved: [1184, 1240, 1197, 1312],
  };
  const germanCsv = {
    text: 'Region;Revenue\nNord;1.234,50\nSüd;980,25\nOst;1.102,75',
    format: 'csv',
    delimiter: ';',
    locale: 'de-DE',
  };

  // Charts are drawn with the demo's own attribute style (charts.js), never a theme file.
  // A chart in a box with a height of its own (.chart.tall) is drawn at '100%' of it.
  const draw = (type, renderAt, dataSource, height) => window.LensDemoCharts.draw(type, renderAt, dataSource, height);

  return {
    revenue, region, regionMapping, conversion, conversionMapping, queues, share, privateChart, shipments,
    rows, regionDataset, orders, subscriptions, subscriptionsMapping, columns, germanCsv, draw,
  };
})();
