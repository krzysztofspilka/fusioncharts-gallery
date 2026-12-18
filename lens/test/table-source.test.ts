// @vitest-environment jsdom
/** A host table as a Lens source: what is read, which rows, and how the population is stated. */
import { afterEach, describe, expect, it } from 'vitest';
import { ViewSession } from '../src/sdk/session';
import { TableSource } from '../src/sdk/table-source';

function table(rows: [string, string, string, boolean?][], attributes: Record<string, string> = {}): HTMLTableElement {
  const element = document.createElement('table');
  for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, value);
  const caption = element.createCaption();
  caption.textContent = 'Open orders';
  const head = element.createTHead().insertRow();
  for (const title of ['Order', 'Region', 'Amount']) {
    const cell = document.createElement('th');
    cell.textContent = title;
    head.append(cell);
  }
  const body = element.createTBody();
  for (const [order, region, amount, selected] of rows) {
    const row = body.insertRow();
    if (selected) row.setAttribute('aria-selected', 'true');
    for (const text of [order, region, amount]) row.insertCell().textContent = text;
  }
  document.documentElement.lang = 'en-US';
  document.body.append(element);
  return element;
}

const ROWS: [string, string, string, boolean?][] = [
  ['A-1001', 'West', '$1,200.00'],
  ['A-1002', 'East', '$800.00'],
  ['A-1003', 'West', '$2,500.00'],
  ['A-1004', 'North', '$400.00'],
];

const sessionFor = (source: TableSource) => new ViewSession({ source, tools: ['summary', 'rank', 'compare', 'contribution'], locale: 'en-US' });

afterEach(() => document.body.replaceChildren());

describe('a table as a source', () => {
  it('reads the rendered rows and says the total is unknown', () => {
    const element = table(ROWS);
    const html = element.outerHTML;
    const source = new TableSource(element, {}, () => {});
    const session = sessionFor(source);
    const inspection = session.inspect();
    const state = session.getState();
    expect(state.title).toBe('Open orders');
    expect(state.scopeLabel).toContain('4 loaded rows, total unknown');
    expect(inspection.fields.Amount).toMatchObject({ role: 'measure', type: 'number' });
    expect(inspection.eligible).toContain('summary');
    expect(state.evidence?.rows.length).toBe(4);
    // The host table is untouched.
    expect(element.outerHTML).toBe(html);
    expect(source.scopes().options).toEqual([]);
    session.destroy();
  });

  it('states the whole result when the table or the host gives a total', () => {
    const element = table(ROWS, { 'aria-rowcount': '1848' });
    const source = new TableSource(element, {}, () => {});
    const session = sessionFor(source);
    session.inspect();
    expect(session.getState().scopeLabel).toContain('4 loaded rows of 1,847');
    source.setTotal(4);
    session.invalidate();
    session.inspect();
    expect(session.getState().scopeLabel).toContain('All 4 rows');
    session.destroy();
  });

  it('analyses the selection when there is one, and lets the viewer switch to all loaded rows', () => {
    const element = table([ROWS[0]!, [...ROWS[1]!.slice(0, 3), true] as never, ROWS[2]!, [...ROWS[3]!.slice(0, 3), true] as never]);
    const source = new TableSource(element, {}, () => {});
    const session = sessionFor(source);
    session.inspect();
    let state = session.getState();
    expect(state.scopeLabel).toContain('2 selected rows of 4 loaded');
    expect(state.evidence?.rows.length).toBe(2);
    // Locators keep the row numbers the viewer sees in the table.
    expect(state.evidence?.rows.map((row) => row.ref && 'position' in row.ref ? row.ref.position : undefined)).toEqual([2, 4]);
    expect(source.scopes()).toEqual({
      value: 'selection',
      options: [
        { value: 'selection', label: 'Selected rows (2)' },
        { value: 'loaded', label: 'All loaded rows (4)' },
      ],
    });

    source.choose('loaded');
    session.invalidate();
    session.inspect();
    state = session.getState();
    expect(state.scopeLabel).toContain('4 loaded rows, total unknown');
    expect(state.evidence?.rows.length).toBe(4);
    expect(source.scopes().value).toBe('loaded');
    session.destroy();
  });

  it('answers a question about the table with the working behind it', () => {
    const source = new TableSource(table(ROWS), {}, () => {});
    const session = sessionFor(source);
    session.ask('Which orders have the highest amount?');
    const answer = session.getState().answer;
    expect(answer?.status).toBe('ok');
    expect(answer?.headline).toContain('A-1003');
    expect(answer?.headline).toContain('$2,500');
    session.destroy();
  });

  it('declines a table it cannot read, with the reason', () => {
    const element = document.createElement('table');
    element.insertRow().insertCell().textContent = 'no header';
    document.body.append(element);
    const session = sessionFor(new TableSource(element, {}, () => {}));
    expect(session.inspect().eligible).toEqual([]);
    expect(session.getState().phase).toBe('unavailable');
    expect(session.getState().notice?.message.length).toBeGreaterThan(0);
    session.destroy();
  });
});
