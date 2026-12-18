// @vitest-environment jsdom
/**
 * Every form of data a host can hand to explore(), analyze() and replace(), end to end:
 * the same answers from rows, columns, SQL results, CSV, TSV, JSON, NDJSON, files, XLSX,
 * responses, URLs and functions; the loading state, error notices, refreshes, reloads and
 * revisions of an asynchronous view; the limits; and that rows still work exactly as before.
 */
import { deflateRawSync } from 'node:zlib';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createFakeFusionCharts } from '../src/adapter/__fixtures__/fake-fusioncharts';
import type { FakeFusionCharts } from '../src/adapter/__fixtures__/fake-fusioncharts';
import { FusionLens } from '../src/index';
import type { ViewSession } from '../src/sdk/session';
import type { DataSource, DatasetOptions, Lens, LensRowsView, LensView, Row } from '../src/types';
import { buildXlsx } from './fixtures/xlsx';

const REGION_ROWS = [
  { month: '2026-02', region: 'West', revenue: 70000 },
  { month: '2026-02', region: 'East', revenue: 50000 },
  { month: '2026-03', region: 'West', revenue: 50000 },
  { month: '2026-03', region: 'East', revenue: 55000 },
];

const REGION_DATASET: DatasetOptions = {
  fields: {
    month: { role: 'time', type: 'date', format: 'YYYY-MM' },
    region: { role: 'dimension', type: 'string' },
    revenue: { role: 'measure', type: 'number', unit: 'USD', aggregation: 'sum' },
  },
  rowKey: ['month', 'region'],
  periods: { field: 'month', grain: 'month', timeZone: 'UTC', complete: ['2026-02', '2026-03'] },
  partition: { field: 'region', measure: 'revenue', exclusive: true, exhaustive: true },
};

const CSV = 'month,region,revenue\r\n2026-02,West,70000\r\n2026-02,East,50000\r\n2026-03,West,50000\r\n2026-03,East,55000\r\n';
const QUESTION = 'Which region contributed most to the decline?';
const ANSWER = 'Revenue across the supplied regions fell $15,000 (12.5%) from February to March.';

const sessionOf = (view: LensView) => (view as unknown as { session: ViewSession }).session;
const settle = (ms = 30) => new Promise((resolve) => setTimeout(resolve, ms));
const ownedViews = () => document.querySelectorAll('[data-fusionlens-view]');

/** Text in an element and every shadow root inside it. */
function deepText(node: Node): string {
  let text = '';
  const walk = (current: Node): void => {
    if (current.nodeType === 3) text += current.textContent ?? '';
    if (current instanceof Element && current.shadowRoot) walk(current.shadowRoot);
    if (current instanceof HTMLElement && current.hidden) return;
    current.childNodes.forEach(walk);
  };
  walk(node);
  return text;
}

function mount(id: string): HTMLElement {
  const element = document.createElement('div');
  element.id = id;
  document.body.append(element);
  return element;
}

async function until(check: () => boolean, label = 'condition'): Promise<void> {
  for (let attempt = 0; attempt < 200; attempt += 1) {
    if (check()) return;
    await settle(5);
  }
  throw new Error(`timed out waiting for ${label}`);
}

const ready = (view: LensView) => until(() => sessionOf(view).getState().phase !== 'working', 'the view to settle');

function answerOf(view: LensView): string | undefined {
  const session = sessionOf(view);
  session.ask(QUESTION);
  return session.getState().answer?.headline;
}

const xlsx = () =>
  buildXlsx({
    sheets: [{ name: 'Revenue', rows: [['month', 'region', 'revenue'], ...REGION_ROWS.map((row) => [row.month, row.region, row.revenue])] }],
  }, (bytes) => new Uint8Array(deflateRawSync(bytes)));

let FusionCharts: FakeFusionCharts;
let lens: Lens;

beforeEach(() => {
  FusionCharts = createFakeFusionCharts();
  vi.spyOn(console, 'info').mockImplementation(() => {});
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  lens = FusionLens.init(FusionCharts, { attach: 'manual' });
});

afterEach(() => {
  lens.destroy();
  document.body.replaceChildren();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('rows, exactly as before', () => {
  it('keeps explore(element, rows, dataset) synchronous and unchanged', () => {
    const rows: Row[] = REGION_ROWS;
    const view: LensRowsView = lens.explore(mount('rows'), rows, REGION_DATASET);
    expect(sessionOf(view).getState().phase).not.toBe('working');
    expect(view.inspect().eligible).toContain('contribution');
    expect(answerOf(view)).toContain(ANSWER);
  });

  it('still refuses what is not data, making no view', () => {
    const view = lens.explore(mount('rows'), 'month,revenue' as never);
    expect(ownedViews().length).toBe(0);
    expect(view.inspect().diagnostics[0]).toMatchObject({ code: 'invalid-source', message: expect.stringMatching(/pass \{ text \}/) });
    expect(lens.analyze?.(42 as never).inspect().eligible).toEqual([]);
  });

  it('reloads nothing for rows', async () => {
    const view = lens.explore(mount('rows'), REGION_ROWS, REGION_DATASET);
    const revision = sessionOf(view).currentRevision;
    await view.reload();
    expect(sessionOf(view).currentRevision).toBe(revision);
  });
});

describe('the same answer from every form of the data', () => {
  const synchronous: [string, DataSource][] = [
    ['columns', { month: REGION_ROWS.map((row) => row.month), region: REGION_ROWS.map((row) => row.region), revenue: REGION_ROWS.map((row) => row.revenue) }],
    ['a header row with values', [['month', 'region', 'revenue'], ...REGION_ROWS.map((row) => [row.month, row.region, row.revenue])]],
    ['a generic SQL result', { columns: [{ name: 'month' }, { name: 'region' }, { name: 'revenue', type: 'numeric' }], rows: REGION_ROWS.map((row) => [row.month, row.region, String(row.revenue)]) }],
    ['a node-postgres result', { fields: [{ name: 'month' }, { name: 'region' }, { name: 'revenue' }], rows: REGION_ROWS.map((row) => ({ ...row, revenue: `${row.revenue}.00` })) }],
    ['a BigQuery response', {
      schema: { fields: [{ name: 'month', type: 'STRING' }, { name: 'region', type: 'STRING' }, { name: 'revenue', type: 'NUMERIC' }] },
      rows: REGION_ROWS.map((row) => ({ f: [{ v: row.month }, { v: row.region }, { v: String(row.revenue) }] })),
      totalRows: '4',
    }],
    ['a Snowflake response', {
      resultSetMetaData: { numRows: 4, rowType: [{ name: 'month', type: 'text' }, { name: 'region', type: 'text' }, { name: 'revenue', type: 'fixed', scale: 0 }] },
      data: REGION_ROWS.map((row) => [row.month, row.region, String(row.revenue)]),
    }],
    ['CSV text', { text: CSV }],
    ['TSV text', { text: CSV.replace(/,/g, '\t') }],
    ['semicolon CSV text', { text: CSV.replace(/,/g, ';') }],
    ['JSON text', { text: JSON.stringify(REGION_ROWS) }],
    ['NDJSON text', { text: REGION_ROWS.map((row) => JSON.stringify(row)).join('\n') }],
  ];

  for (const [label, source] of synchronous) {
    it(`reads ${label} at once`, () => {
      const view = lens.explore(mount('rows'), source, REGION_DATASET);
      expect(sessionOf(view).getState().phase).not.toBe('working');
      expect(view.inspect().eligible).toContain('contribution');
      expect(answerOf(view)).toContain(ANSWER);
    });
  }

  const asynchronous: [string, () => DataSource | Promise<DataSource>][] = [
    ['a CSV File', () => new File([CSV], 'revenue.csv', { type: 'text/csv' })],
    ['a JSON Blob', () => new Blob([JSON.stringify(REGION_ROWS)], { type: 'application/json' })],
    ['an XLSX File', async () => new File([(await xlsx()) as BlobPart], 'revenue.xlsx')],
    ['XLSX bytes with a sheet option', async () => ({ file: await xlsx(), sheet: 'Revenue' })],
    ['a fetch Response', () => new Response(CSV, { headers: { 'content-type': 'text/csv' } })],
    ['a function', () => async () => ({ text: CSV })],
    // Wrapped, so that awaiting `make()` does not unwrap the promise itself.
    ['a promise', () => [Promise.resolve(REGION_ROWS)] as unknown as DataSource],
  ];

  for (const [label, make] of asynchronous) {
    it(`loads ${label}, showing a calm loading state first`, async () => {
      const element = mount('rows');
      const made = await make();
      const source = label === 'a promise' ? (made as unknown as DataSource[])[0] as DataSource : made;
      const view = lens.explore(element, source, REGION_DATASET);
      const state = sessionOf(view).getState();
      expect(state.phase).toBe('working');
      expect(state.notice).toEqual({ tone: 'info', message: 'Loading the data…' });
      expect(view.inspect().disabled.summary).toBe('Loading the data…');
      expect(deepText(element)).toContain('Loading the data…');
      await ready(view);
      expect(view.inspect().eligible).toContain('contribution');
      expect(answerOf(view)).toContain(ANSWER);
      expect(deepText(element)).not.toContain('Loading the data…');
    });
  }

  it('fetches a URL the host gives, relative to the page, and reads it', async () => {
    const fetchSpy = vi.fn(async (_url: string, _init?: RequestInit) => new Response(CSV, { headers: { 'content-type': 'text/csv' } }));
    vi.stubGlobal('fetch', fetchSpy);
    const view = lens.explore(mount('rows'), { url: '/api/revenue.csv', headers: { 'X-Tenant': 'acme' } }, REGION_DATASET);
    await ready(view);
    expect(fetchSpy).toHaveBeenCalledTimes(1);
    expect(fetchSpy.mock.calls[0]?.[0]).toBe(new URL('/api/revenue.csv', document.baseURI).href);
    expect(answerOf(view)).toContain(ANSWER);
  });

  it('analyze() opens at once and answers once the data arrives', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify(REGION_ROWS), { headers: { 'content-type': 'application/json' } })));
    const view = lens.analyze?.({ url: 'https://data.example.test/revenue' }, { dataset: REGION_DATASET, title: 'Revenue' }) as LensRowsView;
    expect(sessionOf(view).getState().phase).toBe('working');
    await ready(view);
    await until(() => sessionOf(view).getState().answer !== null, 'the first answer');
    expect(sessionOf(view).getState().answer?.expired).toBe(false);
  });
});

describe('when the data cannot be read', () => {
  async function noticeFor(source: DataSource) {
    const view = lens.explore(mount('rows'), source);
    await ready(view);
    const state = sessionOf(view).getState();
    return { view, state, notice: state.notice, diagnostics: view.inspect().diagnostics };
  }

  it('says the server answered with an error status', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response('', { status: 404 })));
    const { state, notice } = await noticeFor({ url: 'https://data.example.test/missing.csv' });
    expect(state.phase).toBe('unavailable');
    expect(notice).toEqual({ tone: 'warning', message: 'The data could not be loaded: the server answered 404 Not Found.', hint: 'Check the address of the data.' });
    expect(lens.diagnostics().map((item) => item.code)).toContain('data-http');
  });

  it('says the network request did not complete, and how to fix connect-src', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => {
      throw new TypeError('Failed to fetch');
    }));
    const { notice } = await noticeFor({ url: 'https://data.example.test/a.csv' });
    expect(notice?.message).toBe('The data could not be loaded: the request did not complete.');
    expect(notice?.hint).toMatch(/connect-src/);
  });

  it('gives the line and column of a parse error, for text read at once and for a file', async () => {
    const text = await noticeFor({ text: 'month,revenue\n2026-02,"1200\n' });
    expect(text.notice?.message).toBe('The CSV could not be read: line 2, column 9: a quoted field is never closed.');
    const file = await noticeFor(new File(['{"rows": [1, }'], 'bad.json'));
    expect(file.notice?.message).toBe('The JSON could not be read: line 1, column 14: expected a value.');
  });

  it('names a format it does not read', async () => {
    const { notice } = await noticeFor(new Blob([new Uint8Array([0x50, 0x41, 0x52, 0x31, 1, 2])]));
    expect(notice?.message).toBe('This is a Parquet file, which Lens does not read.');
  });

  it('refuses more than 10,000 rows or 20 fields with the usual prompt, not a sample', async () => {
    const tall = ['day,value', ...Array.from({ length: 10_001 }, (_, index) => `${index},${index}`)].join('\n');
    const view = lens.explore(mount('rows'), { text: tall });
    expect(sessionOf(view).getState().phase).toBe('oversize');
    expect(view.inspect().diagnostics.map((item) => item.code)).toContain('oversize');
    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ columns: Array.from({ length: 21 }, (_, index) => `f${index}`), rows: [] }))));
    const wide = await noticeFor({ url: 'https://data.example.test/wide.json' });
    expect(wide.state.phase).toBe('oversize');
    expect(wide.notice?.message).toBe('This view has 0 rows and 21 fields. Lens analyses up to 10,000 rows and 20 fields.');
  });
});

describe('revisions, refreshes and reloads', () => {
  function serve(bodies: string[]) {
    let call = 0;
    const fetchSpy = vi.fn(async () => {
      const body = bodies[Math.min(call, bodies.length - 1)] as string;
      call += 1;
      return new Response(body, { headers: { 'content-type': 'text/csv' } });
    });
    vi.stubGlobal('fetch', fetchSpy);
    return fetchSpy;
  }
  const LATER = CSV.replace('2026-03,East,55000', '2026-03,East,60000');

  it('makes each load a new revision, refreshes on its interval, and expires the answer on screen', async () => {
    vi.useFakeTimers();
    const fetchSpy = serve([CSV, LATER]);
    const view = lens.explore(mount('rows'), { url: 'https://data.example.test/revenue.csv', refresh: 60 }, REGION_DATASET);
    const session = sessionOf(view);
    const loading = session.currentRevision;
    await vi.advanceTimersByTimeAsync(10);
    expect(session.currentRevision).toBe(loading + 1);
    session.ask(QUESTION);
    expect(session.getState().answer?.headline).toContain(ANSWER);

    await vi.advanceTimersByTimeAsync(60_000);
    expect(fetchSpy).toHaveBeenCalledTimes(2);
    expect(session.currentRevision).toBe(loading + 2);
    expect(session.getState().answer?.expired).toBe(true);
    session.rerun();
    expect(session.getState().answer?.headline).toContain('fell $10,000');

    view.destroy();
    await vi.advanceTimersByTimeAsync(300_000);
    expect(fetchSpy).toHaveBeenCalledTimes(2);
  });

  it('reload() fetches again, keeping the data on screen until the new data arrives', async () => {
    const fetchSpy = serve([CSV, LATER]);
    const view = lens.explore(mount('rows'), { url: 'https://data.example.test/revenue.csv' }, REGION_DATASET);
    await ready(view);
    const session = sessionOf(view);
    const before = session.currentRevision;
    const reloading = view.reload();
    expect(session.getState().phase).toBe('ready');
    await reloading;
    expect(fetchSpy).toHaveBeenCalledTimes(2);
    expect(session.currentRevision).toBe(before + 1);
    expect(answerOf(view)).toContain('fell $10,000');
  });

  it('keeps the data and its answers when a reload fails, and reports it', async () => {
    let fail = false;
    vi.stubGlobal('fetch', vi.fn(async () => (fail ? new Response('', { status: 503 }) : new Response(CSV, { headers: { 'content-type': 'text/csv' } }))));
    const view = lens.explore(mount('rows'), { url: 'https://data.example.test/revenue.csv' }, REGION_DATASET);
    await ready(view);
    const session = sessionOf(view);
    session.ask(QUESTION);
    const revision = session.currentRevision;
    fail = true;
    await view.reload();
    expect(session.currentRevision).toBe(revision);
    expect(session.getState().answer?.expired).toBe(false);
    expect(lens.diagnostics().find((item) => item.code === 'data-reload-failed')?.message).toBe(
      'Loading the data again failed, so the data loaded before stays in use. The data could not be loaded: the server answered 503 Service Unavailable.',
    );
  });

  it('recovers from a failed first load on reload', async () => {
    let fail = true;
    vi.stubGlobal('fetch', vi.fn(async () => (fail ? new Response('', { status: 500 }) : new Response(CSV, { headers: { 'content-type': 'text/csv' } }))));
    const view = lens.explore(mount('rows'), { url: 'https://data.example.test/revenue.csv' }, REGION_DATASET);
    await ready(view);
    expect(sessionOf(view).getState().phase).toBe('unavailable');
    fail = false;
    const reloading = view.reload();
    // The error gives way to the loading state at once.
    expect(sessionOf(view).getState().phase).toBe('working');
    expect(sessionOf(view).getState().notice).toBeNull();
    await reloading;
    await ready(view);
    expect(answerOf(view)).toContain(ANSWER);
  });

  it('calls a function source again on reload, with a signal that aborts when superseded', async () => {
    const signals: AbortSignal[] = [];
    let n = 0;
    const view = lens.explore(mount('rows'), ({ signal }: { signal: AbortSignal }) => {
      signals.push(signal);
      n += 1;
      return n === 1 ? new Promise<DataSource>(() => undefined) : { text: CSV };
    }, REGION_DATASET);
    await view.reload();
    expect(signals[0]?.aborted).toBe(true);
    await ready(view);
    expect(answerOf(view)).toContain(ANSWER);
  });

  it('replace() takes any source: a load in flight for the old one is dropped', async () => {
    let release: (response: Response) => void = () => undefined;
    vi.stubGlobal('fetch', vi.fn(() => new Promise<Response>((resolve) => { release = resolve; })));
    const view = lens.explore(mount('rows'), { url: 'https://data.example.test/slow.csv' }, REGION_DATASET);
    view.replace({ text: CSV });
    release(new Response(LATER, { headers: { 'content-type': 'text/csv' } }));
    await settle();
    expect(answerOf(view)).toContain(ANSWER);
  });

  it('replace() with a URL shows the loading state, then the new data, as a new revision', async () => {
    serve([LATER]);
    const view = lens.explore(mount('rows'), REGION_ROWS, REGION_DATASET);
    const session = sessionOf(view);
    session.ask(QUESTION);
    const revision = session.currentRevision;
    view.replace({ url: 'https://data.example.test/revenue.csv' });
    expect(session.getState().answer?.expired).toBe(true);
    expect(session.getState().phase).toBe('working');
    await ready(view);
    expect(session.currentRevision).toBeGreaterThan(revision);
    session.rerun();
    expect(session.getState().answer?.headline).toContain('fell $10,000');
  });

  it('asks a question asked while loading once the data arrives', async () => {
    serve([CSV]);
    const view = lens.explore(mount('rows'), { url: 'https://data.example.test/revenue.csv' }, REGION_DATASET);
    view.ask(QUESTION);
    await ready(view);
    await until(() => sessionOf(view).getState().answer?.question === QUESTION, 'the waiting question');
    expect(sessionOf(view).getState().answer?.headline).toContain(ANSWER);
    view.close();
  });

  it('aborts the request when the view is destroyed, and throws nothing', async () => {
    let signal: AbortSignal | undefined;
    vi.stubGlobal('fetch', vi.fn((_url: string, init: RequestInit) => {
      signal = init.signal ?? undefined;
      return new Promise<Response>(() => undefined);
    }));
    const view = lens.explore(mount('rows'), { url: 'https://data.example.test/revenue.csv', refresh: 30 });
    expect(() => view.destroy()).not.toThrow();
    expect(signal?.aborted).toBe(true);
    expect(ownedViews().length).toBe(0);
  });
});
