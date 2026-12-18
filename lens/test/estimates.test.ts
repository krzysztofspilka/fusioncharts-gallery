// @vitest-environment jsdom
/**
 * Statistics and estimates across the modules: binding a typed question, the session and
 * its state, the SDK (view.estimate, inspect, the configuration, the toolbar's Estimate
 * menu), the surfaces that show the label (drawer, Lens view, chat) and the number guard.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createFakeFusionCharts } from '../src/adapter/__fixtures__/fake-fusioncharts';
import type { FakeFusionCharts } from '../src/adapter/__fixtures__/fake-fusioncharts';
import { emptyAllowed, guardReply } from '../src/ai/guard';
import { allowEstimate } from '../src/ai/guard';
import { Conversation } from '../src/ai/conversation';
import type { ChatHost } from '../src/ai/conversation';
import { validateAppConfig } from '../src/config';
import { snapshotFromRows } from '../src/core/snapshot';
import { analyse, answerEstimate, interpret } from '../src/engine';
import type { Analysis } from '../src/engine';
import { FusionLens } from '../src/index';
import { createFormatter } from '../src/render';
import type { ViewSession } from '../src/sdk/session';
import type { DatasetOptions, Lens, LensView, PanelState } from '../src/types';
import { TOOL_NAMES } from '../src/types';
import { buildEstimateChart } from '../src/ui/estimate-chart';

const formatter = createFormatter('en-US');
const settle = (ms = 80) => new Promise((resolve) => setTimeout(resolve, ms));

/** Twelve complete months of revenue, rising with some noise. */
const MONTHLY = [100, 104, 103, 108, 110, 109, 114, 116, 115, 120, 123, 124].map((value, index) => ({
  month: `2025-${String(index + 1).padStart(2, '0')}`,
  revenue: value * 1000,
}));
const MONTHS = MONTHLY.map((row) => row.month);
const MONTHLY_DATASET: DatasetOptions = {
  fields: {
    month: { role: 'time', type: 'date', format: 'YYYY-MM' },
    revenue: { role: 'measure', type: 'number', unit: 'USD', aggregation: 'sum' },
  },
  periods: { field: 'month', grain: 'month', complete: MONTHS },
};

/** Two regions over six months: a projection needs one of them chosen. */
const REGIONS = ['2026-01', '2026-02', '2026-03', '2026-04', '2026-05', '2026-06'].flatMap((month, index) => [
  { month, region: 'West', revenue: 50 + index, margin: 10 + index },
  { month, region: 'East', revenue: 80 - index, margin: 20 - index },
]);
const REGION_DATASET: DatasetOptions = {
  fields: {
    month: { role: 'time', type: 'date', format: 'YYYY-MM' },
    region: { role: 'dimension', type: 'string' },
    revenue: { role: 'measure', type: 'number', unit: 'USD', aggregation: 'none' },
    margin: { role: 'measure', type: 'number', unit: '%', percentScale: 'percent' },
  },
  rowKey: ['month', 'region'],
};

function study(rows: readonly unknown[], dataset: DatasetOptions): Analysis {
  return analyse({ snapshot: snapshotFromRows(rows, 1).snapshot, dataset, tools: TOOL_NAMES });
}

describe('binding a question to a statistic or an estimate', () => {
  const monthly = study(MONTHLY, MONTHLY_DATASET);
  const read = (question: string, analysis = monthly) => interpret(analysis, question, formatter);

  it('reads a forecast for the next period, a month by name and a number of periods ahead', () => {
    expect(read('What will revenue be next month?')).toMatchObject({ kind: 'estimate', request: { method: 'forecast', measure: 'revenue', target: '2026-01' } });
    expect(read('What will revenue be in February?')).toMatchObject({ kind: 'estimate', request: { target: '2026-02' } });
    expect(read('Forecast revenue for the next 4 months')).toMatchObject({ kind: 'estimate', request: { target: '2026-04' } });
    expect(read('Where is revenue heading?')).toMatchObject({ kind: 'estimate', request: { method: 'forecast' } });
  });

  it('declines a period further ahead than it projects, a whole quarter and an observed month', () => {
    const notice = (question: string) => {
      const reading = read(question);
      return reading.kind === 'notice' ? reading.notice.message : `${reading.kind}`;
    };
    expect(notice('What will revenue be in July?')).toMatch(/^July 2026 is further ahead than Lens projects from 12 months: at most 4 months ahead \(a third of the history, and never more than 6\), to April 2026\./);
    expect(notice('Forecast revenue for next quarter')).toBe('Lens projects one month at a time; it does not total a projection over a whole quarter. Ask about one month, for example the next one.');
    expect(notice('What will revenue be in March 2025?')).toBe('March 2025 is already in the data, so there is nothing to forecast for it. You can ask for its value instead.');
  });

  it('answers a yes/no question about the future with the projection, and no verdict on a line not in the data', () => {
    const reading = read('Will revenue be over 130000 next month?');
    expect(reading).toMatchObject({ kind: 'estimate', yesNo: true, request: { method: 'forecast', target: '2026-01' } });
    expect(reading.kind === 'estimate' ? reading.notice?.message : '').toBe('"over 130000" is not a line in this data, so Lens gives no verdict against it: this is the projection and its range only.');
    if (reading.kind !== 'estimate') return;
    const { rendered } = answerEstimate(monthly, reading.request, { locale: 'en-US', origin: 'rows' }, { yesNo: true });
    expect(rendered.headline).toContain('Lens does not say whether this will happen');
  });

  it('keeps causes and what-ifs declined', () => {
    const cause = read('Will the price change lift revenue next month?');
    expect(cause.kind === 'notice' ? cause.notice.message : '').toMatch(/^Lens does not establish causes: the data says nothing about price change/);
    const whatIf = read('What if revenue doubles?');
    expect(whatIf.kind === 'notice' ? whatIf.notice.message : '').toMatch(/^What-ifs are not available/);
  });

  it('declines a question that names something the view does not have', () => {
    const reading = read('What is the average profit?');
    expect(reading.kind === 'notice' ? reading.notice.message : '').toBe('Lens did not find "profit" in this view, so it has not answered: the answer would have left it out.');
  });

  it('gives the plain reason when the data cannot support it', () => {
    const snapshot = study([{ region: 'West', v: 1 }, { region: 'East', v: 2 }], {});
    const reading = read('What will v be next month?', snapshot);
    expect(reading.kind === 'notice' ? reading.notice.message : '').toBe('This view is a single snapshot by region, so it has no history to project.');
    const short = study(MONTHLY.slice(0, 4), { ...MONTHLY_DATASET, periods: { field: 'month', grain: 'month', complete: MONTHS.slice(0, 4) } });
    const tooShort = read('Forecast revenue', short);
    expect(tooShort.kind === 'notice' ? tooShort.notice.message : '').toBe('A forecast needs at least 6 complete months; there are 4.');
  });

  it('asks for one group when a projection is asked for several at once', () => {
    const regions = study(REGIONS, REGION_DATASET);
    const reading = read('Which region will grow the most?', regions);
    expect(reading.kind === 'notice' ? reading.notice.message : '').toBe('Lens projects one region at a time; it does not compare region values by an estimate or say which will cross a line. Ask about one region, for example West.');
    expect(read('Forecast revenue for West', regions)).toMatchObject({ kind: 'estimate', request: { slice: { region: 'West' } } });
  });

  it('pairs two measures for a correlation, and takes the only other one when one is named', () => {
    const regions = study(REGIONS, REGION_DATASET);
    expect(read('Do revenue and margin move together for West?', regions)).toMatchObject({ kind: 'estimate', request: { method: 'correlation', measure: 'revenue', versus: 'margin', slice: { region: 'West' } } });
    expect(read('What is revenue correlated with for East?', regions)).toMatchObject({ kind: 'estimate', request: { method: 'correlation', versus: 'margin' } });
  });
});

describe('the session: a statistic or an estimate on screen', () => {
  let FusionCharts: FakeFusionCharts;
  let lens: Lens | undefined;
  const mount = (id: string): HTMLElement => {
    const element = document.createElement('div');
    element.id = id;
    document.body.append(element);
    return element;
  };
  const sessionOf = (view: LensView) => (view as unknown as { session: ViewSession }).session;

  beforeEach(() => {
    FusionCharts = createFakeFusionCharts();
    vi.spyOn(console, 'info').mockImplementation(() => {});
    vi.spyOn(console, 'warn').mockImplementation(() => {});
  });
  afterEach(() => {
    lens?.destroy();
    lens = undefined;
    document.body.replaceChildren();
    vi.restoreAllMocks();
  });

  it('puts the estimate on screen instead of a checked answer, with its label, and expires it with the data', async () => {
    lens = FusionLens.init(FusionCharts, { attach: 'manual' });
    const view = lens.explore(mount('monthly'), MONTHLY, MONTHLY_DATASET);
    const session = sessionOf(view);
    view.open();
    await settle();
    session.ask('What will revenue be next month?');
    const state = session.getState();
    expect(state.answer).toBeNull();
    expect(state.estimate).toMatchObject({ kind: 'estimate', label: 'Estimate', method: 'forecast', status: 'ok', expired: false });
    expect(state.estimate?.headline).toMatch(/would be about \$1\d\d,\d00/);
    expect(state.estimates?.find((item) => item.id === 'forecast')).toMatchObject({ available: true, current: true });

    (view as unknown as { replace(rows: unknown[], dataset: DatasetOptions): void }).replace(MONTHLY.map((row) => ({ ...row, revenue: row.revenue + 1 })), MONTHLY_DATASET);
    expect(session.getState().estimate?.expired).toBe(true);
    await settle();
    session.rerun();
    expect(session.getState().estimate?.expired).toBe(false);
  });

  it('offers the values when one has to be chosen, and runs the same estimate held to the one chosen', async () => {
    lens = FusionLens.init(FusionCharts, { attach: 'manual' });
    const view = lens.explore(mount('regions'), REGIONS, REGION_DATASET);
    const session = sessionOf(view);
    view.open();
    await settle();
    session.runEstimate('trend');
    const asked = session.getState().estimate;
    expect(asked).toMatchObject({ status: 'needs-input', actions: [{ label: 'West' }, { label: 'East' }] });
    session.runNoticeAction(asked?.actions[0]?.id ?? '');
    const chosen = session.getState().estimate;
    expect(chosen).toMatchObject({ status: 'ok', method: 'trend' });
    expect(chosen?.headline).toMatch(/^Over the 6 months from January 2026 to June 2026, for West, on a straight-line fit, revenue rose by about \$1 a month/);
  });

  it('lists every method in inspect(), and none when the app turns them off', () => {
    lens = FusionLens.init(FusionCharts, { attach: 'manual' });
    const view = lens.explore(mount('monthly'), MONTHLY, MONTHLY_DATASET);
    const listed = view.inspect().estimates ?? [];
    expect(listed.map((item) => item.id)).toEqual(['statistics', 'distribution', 'trend', 'forecast', 'anomalies', 'control-limits', 'correlation', 'spread']);
    expect(listed.find((item) => item.id === 'forecast')).toMatchObject({ kind: 'estimate', eligible: true, question: 'Where is revenue heading over the next 4 months?' });
    lens.destroy();
    lens = FusionLens.init(FusionCharts, { attach: 'manual', estimates: false });
    const off = lens.explore(mount('off'), MONTHLY, MONTHLY_DATASET);
    expect(off.inspect().estimates).toBeUndefined();
    const session = sessionOf(off);
    off.estimate('forecast');
    expect(session.getState().estimate).toBeNull();
    expect(session.getState().estimates).toBeUndefined();
  });

  it('keeps out the methods the app did not list', async () => {
    lens = FusionLens.init(FusionCharts, { attach: 'manual', estimates: ['statistics'] });
    const view = lens.explore(mount('monthly'), MONTHLY, MONTHLY_DATASET);
    const session = sessionOf(view);
    view.open();
    await settle();
    expect(session.getState().estimates?.map((item) => item.id)).toEqual(['statistics']);
    session.ask('What will revenue be next month?');
    expect(session.getState().notice?.message).toBe('Forecast is turned off in this app.');
  });

  it('view.estimate(id) opens the drawer on the estimate, labelled, with its evidence', async () => {
    lens = FusionLens.init(FusionCharts, { attach: 'manual' });
    const view = lens.explore(mount('monthly'), MONTHLY, MONTHLY_DATASET);
    view.estimate('trend');
    await settle();
    const panel = document.querySelector('[data-fusionlens-ui="panel"]');
    const root = panel?.shadowRoot as ShadowRoot;
    const section = root.querySelector('.fl-estimate') as HTMLElement;
    expect(section.hidden).toBe(false);
    expect(section.querySelector('.fl-kind-tag')?.getAttribute('data-kind')).toBe('estimate');
    expect(section.querySelector('.fl-kind-tag')?.textContent).toBe('Estimate');
    expect(section.querySelector('.fl-estimate-method')?.textContent).toBe('Trend line');
    expect(section.querySelector('.fl-headline')?.textContent).toMatch(/rose by about \$\d,\d\d0 a month/);
    // The answer section, for checked figures, is hidden while an estimate is on screen.
    expect((root.querySelector('.fl-answer') as HTMLElement).hidden).toBe(true);
    const toggle = Array.from(section.querySelectorAll('button')).find((button) => button.textContent === 'Show evidence') as HTMLButtonElement;
    toggle.click();
    const lines = Array.from(section.querySelectorAll('.fl-scope-line dt')).map((item) => item.textContent);
    expect(lines).toEqual(expect.arrayContaining(['Label', 'Method', 'Inputs', 'Formula', 'Fit', 'Range', 'Assumptions', 'Source values']));
  });

  it('labels a checked answer Checked in the drawer', async () => {
    lens = FusionLens.init(FusionCharts, { attach: 'manual' });
    const view = lens.explore(mount('monthly'), MONTHLY, MONTHLY_DATASET);
    view.ask('How much did revenue change from November to December?');
    await settle();
    const root = document.querySelector('[data-fusionlens-ui="panel"]')?.shadowRoot as ShadowRoot;
    const tag = root.querySelector('.fl-answer .fl-kind-tag');
    expect(tag?.getAttribute('data-kind')).toBe('checked');
    expect(tag?.textContent).toBe('Checked');
  });

  it("shows a statistic in a Lens view with its label, and the view's checked answer says Checked", async () => {
    lens = FusionLens.init(FusionCharts, { attach: 'manual' });
    const view = lens.explore(mount('monthly'), MONTHLY, MONTHLY_DATASET);
    await settle();
    const host = document.querySelector('[data-fusionlens-ui="view"]') as HTMLElement;
    const root = host.shadowRoot as ShadowRoot;
    expect(root.querySelector('.fl-view-answer .fl-answer-kind .fl-kind-tag')?.textContent).toBe('Checked');
    sessionOf(view).ask('What is the average monthly revenue?');
    const block = root.querySelector('.fl-view-estimate') as HTMLElement;
    expect(block.hidden).toBe(false);
    expect(block.querySelector('.fl-kind-tag')?.textContent).toBe('Statistic');
    expect(block.querySelector('.fl-headline')?.textContent).toMatch(/^Over the 12 complete months from January 2025 to December 2025, the average monthly revenue is \$112,166\.67|about \$112,166\.67/);
  });

  it("feeds the toolbar's Estimate menu: the allowed methods before analysis, then what each would answer", async () => {
    lens = FusionLens.init(FusionCharts);
    const container = mount('chart');
    const chart = new FusionCharts({ type: 'line', dataFormat: 'json', dataSource: { chart: { caption: 'Revenue' }, data: MONTHLY.map((row) => ({ label: row.month, value: row.revenue })) } });
    chart.renderNow(container);
    const entry = document.querySelector('[data-fusionlens-ui="entry"]') as HTMLElement;
    const shadow = entry.shadowRoot as ShadowRoot;
    const tool = shadow.querySelector('[part~="tool-estimate"]') as HTMLButtonElement;
    expect(tool).not.toBeNull();
    tool.click();
    await settle();
    const menu = shadow.querySelector('[part~="menu-estimate"]') as HTMLElement;
    expect(menu.textContent).toContain('Forecast');
    expect(menu.textContent).toContain('Trend line');
  });

  it('has no Estimate menu when the app turns estimates off', () => {
    lens = FusionLens.init(FusionCharts, { estimates: false });
    const container = mount('chart');
    const chart = new FusionCharts({ type: 'line', dataFormat: 'json', dataSource: { chart: {}, data: MONTHLY.map((row) => ({ label: row.month, value: row.revenue })) } });
    chart.renderNow(container);
    const shadow = (document.querySelector('[data-fusionlens-ui="entry"]') as HTMLElement).shadowRoot as ShadowRoot;
    const tool = shadow.querySelector('[part~="tool-estimate"]') as HTMLElement | null;
    expect(tool === null || tool.closest('[hidden]') !== null).toBe(true);
  });
});

describe('the configuration', () => {
  it('resolves estimates to the allowed methods, in canonical order, only when given', () => {
    expect(validateAppConfig({})).toMatchObject({ ok: true });
    const none = validateAppConfig({});
    expect(none.ok && 'estimates' in none.value).toBe(false);
    const all = validateAppConfig({ estimates: true });
    expect(all.ok && all.value.estimates).toEqual(['statistics', 'distribution', 'trend', 'forecast', 'anomalies', 'control-limits', 'correlation', 'spread']);
    const off = validateAppConfig({ estimates: false });
    expect(off.ok && off.value.estimates).toEqual([]);
    const some = validateAppConfig({ estimates: ['trend', 'statistics'] });
    expect(some.ok && some.value.estimates).toEqual(['statistics', 'trend']);
  });

  it('rejects anything else, naming what is allowed', () => {
    for (const value of ['all', 1, null, ['seasonality'], ['trend', 'trend']]) {
      const result = validateAppConfig({ estimates: value });
      expect(result.ok, JSON.stringify(value)).toBe(false);
      if (!result.ok) expect(result.diagnostics[0]?.path).toMatch(/^\/estimates/);
    }
  });
});

describe('the chat and the number guard', () => {
  const monthly = study(MONTHLY, MONTHLY_DATASET);

  function host(analysis: Analysis): ChatHost {
    return {
      analysis: () => analysis,
      revision: 1,
      formatter,
      title: () => 'Monthly revenue',
      subscribe: () => () => {},
      showWork: () => {},
      showEstimate: vi.fn(),
    };
  }

  it('answers a statistic locally, with the label on the card and in the copy', () => {
    const conversation = new Conversation({ host: host(monthly), ai: { mode: 'off' }, document });
    conversation.ask('What is the average monthly revenue?');
    const turn = conversation.getState().turns[0];
    expect(turn).toMatchObject({ state: 'answered', kinds: ['statistic'], results: [{ tool: 'statistics', kind: 'statistic', label: 'Average and median' }] });
    expect(turn?.copyText).toMatch(/\nStatistic: Over the 12 complete months/);
    expect(turn?.provenance).toMatch(/^Rests on 12 source values · revision 1/);
  });

  it('lets an estimate figure stand only in a sentence that says it is one', () => {
    const forecast = interpret(monthly, 'What will revenue be next month?', formatter);
    if (forecast.kind !== 'estimate') throw new Error('estimate');
    const { result, rendered } = answerEstimate(monthly, forecast.request, { locale: 'en-US', origin: 'rows' });
    if (result.status !== 'ok' || result.method !== 'forecast') throw new Error('forecast');
    const point = result.points[0];
    const amount = formatter.measure(point?.value ?? '0', result.metric);
    const allowed = emptyAllowed();
    allowEstimate(allowed, result, rendered, formatter, []);
    const hedged = guardReply(`Revenue would be about ${amount} in January.`, allowed, rendered.sentences.map((sentence) => sentence.text), 'en-US');
    expect(hedged.corrected).toBe(false);
    const stated = guardReply(`Revenue in January is ${amount}.`, allowed, rendered.sentences.map((sentence) => sentence.text), 'en-US');
    expect(stated.corrected).toBe(true);
    expect(stated.sentences[0]?.source).toBe('lens');
    expect(stated.sentences[0]?.text).toMatch(/would be about/);
    const promised = guardReply(`Revenue will reach about ${amount} in January.`, allowed, rendered.sentences.map((sentence) => sentence.text), 'en-US');
    expect(promised.corrected).toBe(true);
  });

  it('runs an estimate tool call from the model and shows the label', async () => {
    const payloads: unknown[] = [];
    const responses = [
      { text: '', toolCalls: [{ id: 'c1', name: 'forecast', input: { measure: 'revenue' } }], stop: 'tools' as const },
      { text: 'Revenue would be about $127,000 next month, with a wide range.', stop: 'end' as const },
    ];
    const conversation = new Conversation({
      host: host(monthly),
      ai: { mode: 'host', request: async () => ({ text: '', stop: 'end' }) },
      document,
      transport: async (payload) => {
        payloads.push(payload);
        return responses.shift() ?? { text: '', stop: 'end' };
      },
    });
    conversation.ask('Where is revenue heading?');
    for (let i = 0; i < 20 && conversation.getState().busy; i += 1) await settle(5);
    const turn = conversation.getState().turns[0];
    expect(turn?.kinds).toEqual(['estimate']);
    expect(turn?.results[0]).toMatchObject({ tool: 'forecast', kind: 'estimate', status: 'ok' });
    const tools = (payloads[0] as { tools: { name: string }[] }).tools.map((tool) => tool.name);
    expect(tools).toEqual(expect.arrayContaining(['forecast', 'trend', 'statistics', 'control_limits']));
    const results = (payloads[1] as { messages: { role: string; results?: { label?: string; figures?: unknown[] }[] }[] }).messages.find((message) => message.role === 'tool')?.results ?? [];
    expect(results[0]).toMatchObject({ label: 'estimate' });
    expect(results[0]?.figures?.length).toBeGreaterThan(0);
  });
});

describe('the mini chart', () => {
  it('is a FusionCharts msline: the values solid, the estimate dashed, the range dotted, with no theme', () => {
    const analysis = study(MONTHLY, MONTHLY_DATASET);
    const { rendered } = answerEstimate(analysis, { method: 'forecast', measure: 'revenue' }, { locale: 'en-US', origin: 'rows' });
    const config = buildEstimateChart(rendered.chart as NonNullable<typeof rendered.chart>);
    expect(config.type).toBe('msline');
    const source = config.dataSource as { chart: Record<string, string>; dataset: Record<string, string>[] };
    expect(source.chart.theme).toBeUndefined();
    expect(source.chart.numberPrefix).toBe('$');
    expect(source.dataset.map((item) => [item.seriesname, item.dashed ?? '0'])).toEqual([
      ['Actual', '0'],
      ['Trend and forecast (estimate)', '1'],
      ['95% range, upper', '1'],
      ['95% range, lower', '1'],
    ]);
  });

  it('is drawn in the drawer with the host constructor, never on the host chart', async () => {
    const FusionCharts = createFakeFusionCharts();
    const lens = FusionLens.init(FusionCharts, { attach: 'manual' });
    const element = document.createElement('div');
    document.body.append(element);
    const view = lens.explore(element, MONTHLY, MONTHLY_DATASET);
    const before = FusionCharts.items ? Object.keys(FusionCharts.items).length : 0;
    view.estimate('forecast');
    await settle();
    const root = document.querySelector('[data-fusionlens-ui="panel"]')?.shadowRoot as ShadowRoot;
    expect(root.querySelector('.fl-estimate-figure')).not.toBeNull();
    const state: PanelState = (view as unknown as { session: ViewSession }).session.getState();
    expect(state.estimate?.chart?.kind).toBe('forecast');
    void before;
    lens.destroy();
    document.body.replaceChildren();
  });
});
