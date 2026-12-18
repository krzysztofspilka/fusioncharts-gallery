// @vitest-environment jsdom
/**
 * Review fix T1: a chart change that leaves the data alone (a theme, a palette, a font, a
 * caption) must not start a new revision. A switch of the page theme used to mark every
 * answer "Data changed". The chart is read on every change event, and a new revision
 * starts only when the rows, the series visibility or the field hints differ.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createFakeFusionCharts } from '../src/adapter/__fixtures__/fake-fusioncharts';
import type { FakeChart, FakeFusionCharts } from '../src/adapter/__fixtures__/fake-fusioncharts';
import { FusionLens } from '../src/index';
import type { ViewSession } from '../src/sdk/session';
import type { Lens, LensView } from '../src/types';

const settle = (ms = 80) => new Promise((resolve) => setTimeout(resolve, ms));
const sessionOf = (view: LensView) => (view as unknown as { session: ViewSession }).session;

const REVENUE = (march = 105000, chart: Record<string, unknown> = {}) => ({
  chart: { caption: 'Monthly revenue', xAxisName: 'Month', yAxisName: 'Revenue', numberPrefix: '$', theme: 'fusion', ...chart },
  data: [{ label: 'Jan', value: 112000 }, { label: 'Feb', value: 120000 }, { label: 'Mar', value: march }],
});

const REGIONS = (chart: Record<string, unknown> = {}) => ({
  chart: { caption: 'Revenue by region', numberPrefix: '$', ...chart },
  categories: [{ category: [{ label: 'Feb' }, { label: 'Mar' }] }],
  dataset: [
    { seriesname: 'West', data: [{ value: 70000 }, { value: 50000 }] },
    { seriesname: 'East', data: [{ value: 50000 }, { value: 55000 }] },
  ],
});

let FusionCharts: FakeFusionCharts;
let lens: Lens;

function draw(type: string, dataSource: unknown): FakeChart {
  const element = document.createElement('div');
  document.body.append(element);
  const chart = new FusionCharts({ type, dataFormat: 'json', dataSource });
  chart.renderNow(element);
  return chart;
}

async function answered(chart: FakeChart): Promise<ViewSession> {
  const view = lens.attach(chart);
  view.open();
  await settle();
  const session = sessionOf(view);
  expect(session.getState().answer?.expired).toBe(false);
  return session;
}

beforeEach(() => {
  FusionCharts = createFakeFusionCharts();
  vi.spyOn(console, 'info').mockImplementation(() => {});
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  lens = FusionLens.init(FusionCharts);
});

afterEach(() => {
  lens.destroy();
  document.body.replaceChildren();
  vi.restoreAllMocks();
});

describe('a chart change that is not a data change', () => {
  it('keeps the revision and the answer through a theme switch', async () => {
    const chart = draw('column2d', REVENUE());
    const session = await answered(chart);
    const revision = session.currentRevision;
    const answer = session.getState().answer;

    // What setChartAttribute('theme', …) does: the chart JSON is set again, and dataUpdated fires.
    chart.setJSONData(REVENUE(105000, { theme: 'candy' }));
    chart.renderNow();
    await settle();
    expect(session.currentRevision).toBe(revision);
    expect(session.getState().answer).toMatchObject({ id: answer?.id, expired: false });
  });

  it('keeps them through a palette, a font and a new caption', async () => {
    const chart = draw('column2d', REVENUE());
    const session = await answered(chart);
    const revision = session.currentRevision;
    chart.setJSONData(REVENUE(105000, { paletteColors: '#5d62b5,#29c3be', baseFont: 'Inter', caption: 'Revenue, monthly' }));
    await settle();
    expect(session.currentRevision).toBe(revision);
    expect(session.getState().answer?.expired).toBe(false);
  });

  it('keeps them on a multi-series chart when the theme changes', async () => {
    const chart = draw('mscolumn2d', REGIONS());
    const session = await answered(chart);
    const revision = session.currentRevision;
    chart.setJSONData(REGIONS({ theme: 'umber' }));
    chart.renderNow();
    await settle();
    expect(session.currentRevision).toBe(revision);
    expect(session.getState().answer?.expired).toBe(false);
  });
});

describe('a real change still starts a new revision at once', () => {
  it('new data', async () => {
    const chart = draw('column2d', REVENUE());
    const session = await answered(chart);
    chart.setJSONData(REVENUE(109500, { theme: 'candy' }));
    // Synchronously, before any redraw or timer.
    expect(session.getState().answer?.expired).toBe(true);
  });

  it('a new unit: the answer would state the wrong currency', async () => {
    const chart = draw('column2d', REVENUE());
    const session = await answered(chart);
    chart.setJSONData(REVENUE(105000, { numberPrefix: '€' }));
    expect(session.getState().answer?.expired).toBe(true);
  });

  it('a series hidden from the legend', async () => {
    const chart = draw('mscolumn2d', REGIONS());
    const session = await answered(chart);
    chart.clickLegend(1);
    await settle();
    expect(session.getState().answer?.expired).toBe(true);
  });

  it('a chart type Lens does not read', async () => {
    const chart = draw('column2d', REVENUE());
    const session = await answered(chart);
    const revision = session.currentRevision;
    chart.chartType('pie2d');
    expect(session.currentRevision).toBeGreaterThan(revision);
    // Nothing from the old revision is left on screen as current.
    expect(session.getState().answer?.expired ?? true).toBe(true);
  });
});
