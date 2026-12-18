/**
 * What a source is and how it is loaded: the plan for every kind of source, the fetch a
 * URL source makes (mocked), files, responses, functions, and the feed that runs loads,
 * reloads and refreshes.
 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { DataFeed } from './feed';
import { errorOutcome } from './outcome';
import type { Outcome } from './outcome';
import { planSource } from './source';
import type { SourcePlan } from './source';

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

const CSV = 'month,revenue\n2026-02,120000\n2026-03,105000\n';

/** A load as the feed runs it: a failure becomes an error outcome. */
async function loaded(plan: SourcePlan): Promise<Outcome> {
  if (plan.kind !== 'load') throw new Error(`expected a load, got ${plan.kind}`);
  try {
    return await plan.load(new AbortController().signal);
  } catch (error) {
    return errorOutcome(error);
  }
}

function rowsOf(outcome: Outcome): unknown[] {
  if (outcome.kind === 'table') return outcome.table.rows;
  if (outcome.kind === 'rows') return [...outcome.rows];
  throw new Error(`expected rows, got ${JSON.stringify(outcome)}`);
}

const ROWS = [{ month: '2026-02', revenue: '120000' }, { month: '2026-03', revenue: '105000' }];

describe('the plan for a source', () => {
  it('hands an array of rows over exactly as explore() always has', () => {
    const rows = [{ a: 1 }];
    expect(planSource(rows)).toEqual({ kind: 'rows', rows });
    expect(planSource([])).toEqual({ kind: 'rows', rows: [] });
  });

  it('reads columns, query results, header-row arrays and text at once', () => {
    for (const source of [
      { month: ['2026-02', '2026-03'], revenue: ['120000', '105000'] },
      { columns: ['month', 'revenue'], rows: [['2026-02', '120000'], ['2026-03', '105000']] },
      [['month', 'revenue'], ['2026-02', '120000'], ['2026-03', '105000']],
      { text: CSV },
      { text: JSON.stringify(ROWS), format: 'json' },
    ]) {
      const plan = planSource(source);
      expect(plan.kind, JSON.stringify(source)).toBe('ready');
      if (plan.kind === 'ready') expect(rowsOf(plan.outcome)).toEqual(ROWS);
    }
  });

  it('keeps a parse error in text as the outcome, to be shown as a notice', () => {
    const plan = planSource({ text: 'a,b\n"open' });
    expect(plan).toMatchObject({ kind: 'ready', outcome: { kind: 'error', error: { reason: 'parse', line: 2, column: 1 } } });
  });

  it('loads URLs, files, responses, bytes, functions and promises later', () => {
    const kinds = [
      { url: 'https://example.test/sales.csv' },
      new URL('https://example.test/sales.csv'),
      new Blob([CSV], { type: 'text/csv' }),
      { file: new Blob([CSV]), format: 'csv' },
      new Response(CSV),
      new TextEncoder().encode(CSV),
      () => ROWS,
      Promise.resolve(ROWS),
    ].map((source) => {
      const plan = planSource(source);
      return plan.kind === 'load' ? `load${plan.reloadable ? ':reloadable' : ''}` : plan.kind;
    });
    expect(kinds).toEqual(['load:reloadable', 'load:reloadable', 'load', 'load', 'load', 'load', 'load:reloadable', 'load']);
  });

  it('refuses what is not a source, saying what to pass instead', () => {
    expect(planSource('month,revenue\n2026-02,1')).toEqual({
      kind: 'invalid',
      message: 'A string is not a data source: pass { text } for CSV, TSV, JSON or NDJSON text, or { url } to fetch one.',
    });
    expect(planSource(42)).toMatchObject({ kind: 'invalid' });
    expect(planSource(null)).toMatchObject({ kind: 'invalid' });
    expect(planSource({ name: 'x' })).toMatchObject({ kind: 'invalid', message: expect.stringMatching(/rows \(an array of objects\)/) });
    expect(planSource({ url: 'javascript:alert(1)' })).toMatchObject({ kind: 'invalid', message: 'url must be an http, https, blob or data address.' });
    expect(planSource({ url: 'https://x.test', refresh: -1 })).toMatchObject({ kind: 'invalid' });
    expect(planSource({ text: CSV, format: 'xls' })).toMatchObject({ kind: 'invalid', message: expect.stringMatching(/^format must be one of/) });
    expect(planSource({ text: CSV, locale: 'not a locale!' })).toMatchObject({ kind: 'invalid' });
  });

  it('never throws on a source that cannot even be inspected', () => {
    const revoked = Proxy.revocable({}, {});
    revoked.revoke();
    expect(planSource(revoked.proxy)).toMatchObject({ kind: 'invalid' });
    expect(planSource(new Proxy({}, { has() { throw new Error('boom'); }, ownKeys() { throw new Error('boom'); } }))).toMatchObject({ kind: 'invalid' });
  });

  it('raises a refresh below five seconds to five, and says so', () => {
    const plan = planSource({ url: 'https://example.test/a.csv', refresh: 1 });
    expect(plan).toMatchObject({ kind: 'load', refresh: 5, diagnostics: [{ code: 'data-refresh-raised' }] });
  });
});

describe('loading', () => {
  it('fetches a URL with the given headers and credentials and reads the format from the response', async () => {
    const fetchSpy = vi.fn(async () => new Response(CSV, { headers: { 'content-type': 'text/csv; charset=utf-8' } }));
    vi.stubGlobal('fetch', fetchSpy);
    const outcome = await loaded(planSource({ url: 'https://example.test/api/revenue', headers: { Authorization: 'Bearer t' }, credentials: 'include' }));
    expect(rowsOf(outcome)).toEqual(ROWS);
    expect(fetchSpy).toHaveBeenCalledWith('https://example.test/api/revenue', expect.objectContaining({
      method: 'GET', headers: { Authorization: 'Bearer t' }, credentials: 'include', cache: 'no-cache',
    }));
  });

  it('reads the format from the address when the response does not say (a Google Sheets CSV link, .xlsx, .ndjson)', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response('{"month":"2026-02","revenue":120000}\n{"month":"2026-03","revenue":105000}\n')));
    expect(rowsOf(await loaded(planSource({ url: 'https://example.test/export.ndjson' })))).toEqual(ROWS);
  });

  it('says plainly when the network fails, when the server answers with an error, and never names the URL', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => {
      throw new TypeError('Failed to fetch https://example.test/secret?token=abc');
    }));
    const network = await loaded(planSource({ url: 'https://example.test/secret?token=abc' }));
    expect(network).toMatchObject({ kind: 'error', error: { reason: 'network', message: 'The data could not be loaded: the request did not complete.' } });
    expect(JSON.stringify(network)).not.toContain('token');

    vi.stubGlobal('fetch', vi.fn(async () => new Response('nope', { status: 404, statusText: 'Not Found <b>x</b>' })));
    expect(await loaded(planSource({ url: 'https://example.test/missing.csv' }))).toMatchObject({
      kind: 'error',
      error: { reason: 'http', status: 404, message: 'The data could not be loaded: the server answered 404 Not Found.', hint: 'Check the address of the data.' },
    });
    vi.stubGlobal('fetch', vi.fn(async () => new Response('', { status: 403 })));
    expect(await loaded(planSource({ url: 'https://example.test/a.csv' }))).toMatchObject({ error: { hint: expect.stringMatching(/signed in/) } });
  });

  it('reports a parse error in fetched JSON with its line and column', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response('[\n {"a": 1},\n {"a": }\n]', { headers: { 'content-type': 'application/json' } })));
    expect(await loaded(planSource({ url: 'https://example.test/a' }))).toMatchObject({
      kind: 'error', error: { reason: 'parse', line: 3, column: 8, message: 'The JSON could not be read: line 3, column 8: expected a value.' },
    });
  });

  it('refuses a response larger than Lens reads before holding all of it', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response('x', { headers: { 'content-length': String(80 * 1024 * 1024) } })));
    expect(await loaded(planSource({ url: 'https://example.test/huge.csv' }))).toMatchObject({ kind: 'error', error: { reason: 'too-large' } });
  });

  it('reads a File by its name, a Response once, and bytes', async () => {
    const file = new File([CSV.replace(/,/g, ';')], 'revenue.csv', { type: '' });
    expect(rowsOf(await loaded(planSource(file)))).toEqual(ROWS);
    const response = new Response(JSON.stringify(ROWS), { headers: { 'content-type': 'application/json' } });
    expect(rowsOf(await loaded(planSource(response)))).toEqual(ROWS);
    expect(await loaded(planSource(response))).toMatchObject({ kind: 'error', error: { message: expect.stringMatching(/already been read/) } });
    expect(rowsOf(await loaded(planSource({ file: new TextEncoder().encode(CSV).buffer, format: 'csv' })))).toEqual(ROWS);
  });

  it('calls a function with an abort signal and reads whatever it returns, in turn', async () => {
    const seen: AbortSignal[] = [];
    const loader = vi.fn(({ signal }: { signal: AbortSignal }) => {
      seen.push(signal);
      return Promise.resolve({ text: CSV });
    });
    expect(rowsOf(await loaded(planSource(loader)))).toEqual(ROWS);
    expect(seen[0]).toBeInstanceOf(AbortSignal);
    vi.stubGlobal('fetch', vi.fn(async () => new Response(CSV, { headers: { 'content-type': 'text/csv' } })));
    expect(rowsOf(await loaded(planSource(async () => ({ url: 'https://example.test/a' }))))).toEqual(ROWS);
    expect(rowsOf(await loaded(planSource(() => () => Promise.resolve(ROWS))))).toEqual(ROWS);
  });

  it('says a function failed without repeating its error, which could hold data', async () => {
    const outcome = await loaded(planSource(async () => {
      throw new Error('customer 4411 owes 9,000');
    }));
    expect(outcome).toMatchObject({ kind: 'error', error: { reason: 'loader' } });
    expect(JSON.stringify(outcome)).not.toContain('4411');
  });

  it('stops a function that keeps returning functions', async () => {
    const forever = (): unknown => forever;
    expect(await loaded(planSource(forever))).toMatchObject({ kind: 'error', error: { message: expect.stringMatching(/too many times/) } });
  });
});

describe('the feed', () => {
  function feedOf(load: (signal: AbortSignal) => Promise<Outcome>, refresh: number | null = null, doc: Document | null = null) {
    const events: string[] = [];
    const outcomes: Outcome[] = [];
    const feed = new DataFeed({ load, reloadable: true, refresh }, {
      started: (first) => events.push(first ? 'start:first' : 'start'),
      settled: (outcome, first) => {
        events.push(`${outcome.kind}${first ? ':first' : ''}`);
        outcomes.push(outcome);
      },
    }, doc);
    return { feed, events, outcomes };
  }
  const table = (n: number): Outcome => ({ kind: 'table', table: { fields: ['n'], rows: [{ n }], diagnostics: [] } });

  it('keeps only the latest load: an earlier one is aborted and its result dropped', async () => {
    const signals: AbortSignal[] = [];
    let resolveFirst: (outcome: Outcome) => void = () => undefined;
    let call = 0;
    const { feed, events, outcomes } = feedOf((signal) => {
      signals.push(signal);
      call += 1;
      return call === 1 ? new Promise((resolve) => { resolveFirst = resolve; }) : Promise.resolve(table(2));
    });
    const first = feed.start();
    await feed.reload();
    resolveFirst(table(1));
    await first;
    expect(signals[0]?.aborted).toBe(true);
    expect(outcomes).toEqual([table(2)]);
    expect(events).toEqual(['start:first', 'start:first', 'table:first']);
  });

  it('refreshes on a timer, and a failed refresh is reported as not the first', async () => {
    vi.useFakeTimers();
    let n = 0;
    const { feed, events } = feedOf(async () => {
      n += 1;
      return n === 2 ? { kind: 'error', error: { reason: 'network', message: 'down' } } : table(n);
    }, 30);
    await feed.start();
    await vi.advanceTimersByTimeAsync(30_000);
    await vi.advanceTimersByTimeAsync(30_000);
    expect(events).toEqual(['start:first', 'table:first', 'start', 'error', 'start', 'table']);
    feed.destroy();
    await vi.advanceTimersByTimeAsync(60_000);
    expect(n).toBe(3);
  });

  it('waits for a hidden page to become visible before refreshing', async () => {
    vi.useFakeTimers();
    let hidden = true;
    const listeners = new Set<() => void>();
    const doc = {
      get visibilityState() {
        return hidden ? 'hidden' : 'visible';
      },
      addEventListener: (_: string, listener: () => void) => listeners.add(listener),
      removeEventListener: (_: string, listener: () => void) => listeners.delete(listener),
    } as unknown as Document;
    let n = 0;
    const { feed } = feedOf(async () => table(++n), 10, doc);
    await feed.start();
    await vi.advanceTimersByTimeAsync(60_000);
    expect(n).toBe(1);
    hidden = false;
    for (const listener of [...listeners]) listener();
    await vi.advanceTimersByTimeAsync(0);
    expect(n).toBe(2);
    feed.destroy();
  });

  it('gives up on a load that never settles', async () => {
    vi.useFakeTimers();
    const { feed, outcomes } = feedOf(() => new Promise<Outcome>(() => undefined));
    const done = feed.start();
    await vi.advanceTimersByTimeAsync(60_000);
    await done;
    expect(outcomes).toEqual([{ kind: 'error', error: expect.objectContaining({ reason: 'timeout', message: 'The data did not arrive within 60 seconds.' }) }]);
  });
});
