// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { EvidenceTable, InlineViewState, PanelFocus, PanelState } from '../types';
import { createInlineView } from './index';
import { all, byText, createMockController, makeAnswer, makeState, maybeByText, settle, visible } from './__fixtures__/harness';

let container: HTMLElement;

const regions: EvidenceTable = {
  caption: 'Bookings by region',
  columns: [
    { key: 'region', label: 'Region', numeric: false },
    { key: 'bookings', label: 'Bookings', numeric: true },
    { key: 'updated', label: 'Updated', numeric: false },
  ],
  rows: [
    { id: 'west', cells: { region: 'West', bookings: '$9,500', updated: 'March 2026' }, source: 'Row 1', ref: null },
    { id: 'east', cells: { region: 'East', bookings: '$120,000', updated: 'January 2026' }, source: 'Row 2', ref: null },
    { id: 'north', cells: { region: 'North', bookings: '—', updated: 'February 2026' }, source: 'Row 3', ref: null },
    { id: 'south', cells: { region: 'South', bookings: '-$1,200', updated: 'December 2025' }, source: 'Row 4', ref: null },
  ],
};

function tableState(overrides: Partial<InlineViewState> = {}): InlineViewState {
  return { kind: 'table', title: 'Bookings by region', table: regions, ...overrides };
}

function mount(state: InlineViewState, onRequestMapping?: () => void) {
  const view = createInlineView({ container, state, onRequestMapping });
  const root = view.element.shadowRoot as ShadowRoot;
  const column = (index: number): string[] =>
    all(root, 'tbody tr').map((row) => all(row, 'th, td')[index]?.textContent ?? '');
  const header = (label: string): HTMLTableCellElement =>
    byText<HTMLButtonElement>(root, 'thead th button', label).closest('th') as HTMLTableCellElement;
  const sortBy = (label: string): void => byText(root, 'thead th button', label).click();
  return { view, root, column, header, sortBy };
}

beforeEach(() => {
  document.body.replaceChildren();
  container = document.createElement('div');
  container.setAttribute('style', 'min-height: 200px;');
  document.body.append(container);
});

afterEach(() => {
  vi.restoreAllMocks();
  Reflect.deleteProperty(document.defaultView as Window, 'matchMedia');
});

describe('inline view: table', () => {
  it('renders the table in a shadow root inside the container, as a real table', () => {
    const { view, root } = mount(tableState());
    expect(view.element.parentNode).toBe(container);
    expect(view.element.getAttribute('data-fusionlens-ui')).toBe('view');
    expect(container.getAttribute('style')).toBe('min-height: 200px;');
    expect(root.querySelector('h3')?.textContent).toBe('Bookings by region');
    const table = root.querySelector('table') as HTMLTableElement;
    expect(table.caption?.textContent).toBe('Bookings by region');
    const headers = all(table, 'thead th');
    expect(headers.map((node) => node.textContent)).toEqual(['Region', 'Bookings', 'Updated', 'Source']);
    expect(headers.every((node) => node.getAttribute('scope') === 'col')).toBe(true);
    expect(all(table, 'tbody tr').length).toBe(4);
    expect(all(table, 'tbody th[scope="row"]').map((node) => node.textContent)).toEqual([
      'West',
      'East',
      'North',
      'South',
    ]);
    // The scroll container is reachable by keyboard and named by the caption.
    const region = table.parentElement as HTMLElement;
    expect(region.tabIndex).toBe(0);
    expect(region.getAttribute('role')).toBe('region');
    expect(root.getElementById(region.getAttribute('aria-labelledby') ?? '')?.textContent).toBe('Bookings by region');
    view.destroy();
  });

  it('draws no chart of its own', () => {
    const { view, root } = mount(tableState());
    expect(root.querySelector('svg, canvas, img, object, embed')).toBeNull();
    view.destroy();
  });

  it('makes every column header a button that reports its sort state', () => {
    const { view, root } = mount(tableState());
    const headers = all(root, 'thead th');
    expect(headers.every((node) => node.getAttribute('aria-sort') === 'none')).toBe(true);
    for (const header of headers) {
      const control = header.querySelector('button') as HTMLButtonElement;
      expect(control).not.toBeNull();
      expect(control.type).toBe('button');
      // A native button: Enter and Space activate it, and it is in the tab order.
      expect(control.tabIndex).toBe(0);
    }
    view.destroy();
  });

  it('sorts a numeric column by value: ascending, descending, then the original order', () => {
    const { view, column, header, sortBy, root } = mount(tableState());
    sortBy('Bookings');
    expect(header('Bookings').getAttribute('aria-sort')).toBe('ascending');
    // By number, not by text; the missing value goes last.
    expect(column(0)).toEqual(['South', 'West', 'East', 'North']);
    expect(column(1)).toEqual(['-$1,200', '$9,500', '$120,000', '—']);
    expect(root.querySelector('[role="status"]')?.textContent).toBe('Sorted by Bookings, ascending.');

    sortBy('Bookings');
    expect(header('Bookings').getAttribute('aria-sort')).toBe('descending');
    expect(column(0)).toEqual(['East', 'West', 'South', 'North']);

    sortBy('Bookings');
    expect(header('Bookings').getAttribute('aria-sort')).toBe('none');
    expect(column(0)).toEqual(['West', 'East', 'North', 'South']);
    view.destroy();
  });

  it('sorts text alphabetically and dates chronologically, one column at a time', () => {
    const { view, column, header, sortBy } = mount(tableState());
    sortBy('Region');
    expect(column(0)).toEqual(['East', 'North', 'South', 'West']);
    expect(header('Region').getAttribute('aria-sort')).toBe('ascending');

    sortBy('Updated');
    expect(header('Region').getAttribute('aria-sort')).toBe('none');
    expect(header('Updated').getAttribute('aria-sort')).toBe('ascending');
    expect(column(2)).toEqual(['December 2025', 'January 2026', 'February 2026', 'March 2026']);

    sortBy('Source');
    sortBy('Source');
    expect(column(3)).toEqual(['Row 4', 'Row 3', 'Row 2', 'Row 1']);
    view.destroy();
  });

  it('sorts from the keyboard and keeps focus on the header', () => {
    const { view, root, column, header } = mount(tableState());
    const control = byText<HTMLButtonElement>(root, 'thead th button', 'Region');
    control.focus();
    // Enter on a focused button arrives as a click.
    control.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 0 }));
    expect(column(0)).toEqual(['East', 'North', 'South', 'West']);
    expect(header('Region').getAttribute('aria-sort')).toBe('ascending');
    expect(root.activeElement).toBe(control);
    view.destroy();
  });

  it('pages a long table and sorts across all of its rows', () => {
    const many: EvidenceTable = {
      caption: 'Tickets by queue',
      columns: [
        { key: 'queue', label: 'Queue', numeric: false },
        { key: 'open', label: 'Open tickets', numeric: true },
      ],
      rows: Array.from({ length: 120 }, (_, index) => ({
        id: `q${index}`,
        cells: { queue: `Queue ${index + 1}`, open: `${(index * 37) % 120} tickets` },
        source: '',
        ref: null,
      })),
    };
    const { view, root, column, sortBy } = mount(tableState({ table: many }));
    expect(all(root, 'tbody tr').length).toBe(50);
    expect(root.querySelector('.fl-pager-status')?.textContent).toBe('Rows 1–50 of 120');
    // No source text: no Source column.
    expect(all(root, 'thead th').map((node) => node.textContent)).toEqual(['Queue', 'Open tickets']);

    byText(root, 'button', 'Next').click();
    expect(root.querySelector('.fl-pager-status')?.textContent).toBe('Rows 51–100 of 120');
    sortBy('Open tickets');
    // Sorting returns to the first page of the newly ordered rows.
    expect(root.querySelector('.fl-pager-status')?.textContent).toBe('Rows 1–50 of 120');
    expect(column(1).slice(0, 3)).toEqual(['0 tickets', '1 tickets', '2 tickets']);
    byText(root, 'button', 'Next').click();
    byText(root, 'button', 'Next').click();
    expect(column(1).slice(-1)).toEqual(['119 tickets']);
    view.destroy();
  });

  it('renders a grouped table the same way', () => {
    const { view, root, sortBy, column } = mount(tableState({ kind: 'grouped-table' }));
    expect(all(root, 'tbody tr').length).toBe(4);
    sortBy('Region');
    expect(column(0)).toEqual(['East', 'North', 'South', 'West']);
    view.destroy();
  });
});

describe('inline view: other kinds', () => {
  it('shows one labelled figure', () => {
    const { view, root } = mount({ kind: 'value', title: 'Open tickets', value: { label: 'Open tickets', value: '42 tickets' } });
    const figure = root.querySelector('dl') as HTMLElement;
    expect(figure.hidden).toBe(false);
    expect(figure.querySelector('dt')?.textContent).toBe('Open tickets');
    expect(figure.querySelector('dd')?.textContent).toBe('42 tickets');
    expect(visible(root, 'table').length).toBe(0);
    expect(visible(root, 'button').length).toBe(0);
    view.destroy();
  });

  it('shows the evidence row under a figure when one is supplied', () => {
    const { view, root } = mount({
      kind: 'value',
      title: 'Open tickets',
      value: { label: 'Open tickets', value: '42 tickets' },
      table: { ...regions, rows: regions.rows.slice(0, 1) },
    });
    expect(visible(root, 'tbody tr').length).toBe(1);
    view.destroy();
  });

  it('shows a prompt to choose fields, with what it would unlock', () => {
    const onRequestMapping = vi.fn();
    const { view, root } = mount(
      {
        kind: 'picker',
        title: 'Orders',
        message: 'Bookings and Margin could both be the metric.',
        unlock: 'Choose Bookings to draw a bar chart by region.',
      },
      onRequestMapping,
    );
    expect(maybeByText(root, 'p', 'Bookings and Margin could both be the metric.')).not.toBeNull();
    expect(maybeByText(root, 'p', 'Choose Bookings to draw a bar chart by region.')).not.toBeNull();
    byText(root, 'button', 'Choose fields').click();
    expect(onRequestMapping).toHaveBeenCalledTimes(1);
    view.destroy();
  });

  it('shows the rows with the prompt when a table comes with it', () => {
    const { view, root } = mount({ kind: 'picker', title: 'Orders', table: regions }, vi.fn());
    expect(maybeByText(root, 'button', 'Choose fields')).not.toBeNull();
    expect(maybeByText(root, 'p', 'Choose the fields to show in this view.')).not.toBeNull();
    expect(visible(root, 'tbody tr').length).toBe(4);
    view.destroy();
  });

  it('shows a message', () => {
    const { view, root } = mount({ kind: 'message', title: 'Data', message: 'This view cannot be analysed.', table: regions });
    expect(maybeByText(root, 'p', 'This view cannot be analysed.')).not.toBeNull();
    expect(visible(root, 'table').length).toBe(0);
    expect(visible(root, 'button').length).toBe(0);
    view.destroy();
  });
});

describe('inline view: updates and teardown', () => {
  it('updates in place between kinds', () => {
    const { view, root } = mount(tableState(), vi.fn());
    const host = view.element;
    view.update({ kind: 'value', title: 'Total bookings', value: { label: 'Bookings', value: '$128,300' } });
    expect(view.element).toBe(host);
    expect(root.querySelector('h3')?.textContent).toBe('Total bookings');
    expect(root.querySelector('dd')?.textContent).toBe('$128,300');
    expect(visible(root, 'table').length).toBe(0);

    view.update({ kind: 'picker', title: 'Orders', message: 'Pick a metric.' });
    expect(visible(root, 'dl').length).toBe(0);
    expect(maybeByText(root, 'button', 'Choose fields')).not.toBeNull();

    view.update({ kind: 'message', title: 'Orders', message: 'Nothing to show.' });
    expect(maybeByText(root, 'button', 'Choose fields')).toBeNull();
    expect(maybeByText(root, 'p', 'Nothing to show.')).not.toBeNull();

    view.update(tableState());
    expect(visible(root, 'tbody tr').length).toBe(4);
    expect(container.querySelectorAll('[data-fusionlens-ui]').length).toBe(1);
    view.destroy();
  });

  it('keeps the sort, the header controls and focus when the rows are replaced', () => {
    const { view, root, column, header, sortBy } = mount(tableState());
    sortBy('Bookings');
    const control = byText<HTMLButtonElement>(root, 'thead th button', 'Bookings');
    control.focus();

    const next: EvidenceTable = {
      ...regions,
      rows: [
        ...regions.rows.slice(0, 2),
        { id: 'central', cells: { region: 'Central', bookings: '$50', updated: 'April 2026' }, source: 'Row 5', ref: null },
      ],
    };
    view.update(tableState({ table: next }));
    expect(byText(root, 'thead th button', 'Bookings')).toBe(control);
    expect(root.activeElement).toBe(control);
    expect(header('Bookings').getAttribute('aria-sort')).toBe('ascending');
    expect(column(0)).toEqual(['Central', 'West', 'East']);

    // A table without the sorted column goes back to its own order.
    view.update(
      tableState({
        table: { caption: 'Regions', columns: [regions.columns[0] as EvidenceTable['columns'][number]], rows: regions.rows },
      }),
    );
    expect(column(0)).toEqual(['West', 'East', 'North', 'South']);
    view.destroy();
  });

  it('shows HTML in customer strings as text', () => {
    const payload = '<img src=x onerror="window.__lensXss = 1"><b>bold</b>';
    const { view, root } = mount(
      {
        kind: 'picker',
        title: payload,
        message: payload,
        unlock: payload,
        table: {
          caption: payload,
          columns: [{ key: payload, label: payload, numeric: false }],
          rows: [{ id: payload, cells: { [payload]: payload }, source: payload, ref: null }],
        },
      },
      vi.fn(),
    );
    expect(root.querySelector('img, b, script')).toBeNull();
    expect(root.querySelector('h3')?.textContent).toBe(payload);
    expect(root.querySelector('caption')?.textContent).toBe(payload);
    expect(root.querySelector('thead th')?.textContent).toBe(payload);
    expect(root.querySelector('tbody th')?.textContent).toBe(payload);
    expect(all(root, '[style]').length).toBe(0);
    expect((globalThis as Record<string, unknown>).__lensXss).toBeUndefined();
    view.destroy();
  });

  it('destroy removes the element and every listener it added', () => {
    const query = { matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn() };
    Object.defineProperty(document.defaultView, 'matchMedia', { configurable: true, value: vi.fn(() => query) });
    const view = document.defaultView as Window;
    const spies = [
      [vi.spyOn(document, 'addEventListener'), vi.spyOn(document, 'removeEventListener')],
      [vi.spyOn(view, 'addEventListener'), vi.spyOn(view, 'removeEventListener')],
      [vi.spyOn(container, 'addEventListener'), vi.spyOn(container, 'removeEventListener')],
    ] as const;
    const disconnect = vi.spyOn(MutationObserver.prototype, 'disconnect');

    // The container is a dark card: the view follows it.
    container.setAttribute('style', 'min-height: 200px; background-color: rgb(24, 26, 32);');
    const mounted = mount(tableState());
    expect(mounted.root.querySelector('.fl-root')?.getAttribute('data-theme')).toBe('dark');
    container.setAttribute('style', 'min-height: 200px;');
    expect(query.addEventListener).toHaveBeenCalledTimes(1);
    mounted.view.destroy();

    expect(container.childNodes.length).toBe(0);
    expect(document.querySelector('[data-fusionlens-ui]')).toBeNull();
    expect(container.getAttribute('style')).toBe('min-height: 200px;');
    expect(query.removeEventListener).toHaveBeenCalledTimes(1);
    expect(query.removeEventListener.mock.calls[0]).toEqual(query.addEventListener.mock.calls[0]);
    expect(disconnect).toHaveBeenCalledTimes(1);
    for (const [added, removed] of spies) {
      expect(removed.mock.calls.map((call) => [call[0], call[1]])).toEqual(
        added.mock.calls.map((call) => [call[0], call[1]]),
      );
    }
  });
});

describe('a composed view: the sentence, the figure, the checks and the brief', () => {
  const checks: PanelState['checks'] = [
    { tool: 'compare', label: 'Change', available: true, question: 'How much did revenue change?', current: true },
    { tool: 'summary', label: 'Summary', available: true, question: 'Summarize revenue', current: false },
    { tool: 'rank', label: 'Ranking', available: false, reason: 'Needs categories.', current: false },
    { tool: 'contribution', label: 'Breakdown', available: false, reason: 'Needs a breakdown.', current: false },
  ];
  const chartState = (overrides: Partial<InlineViewState> = {}): InlineViewState => ({ kind: 'chart', title: 'Revenue by month', table: regions, ...overrides });

  function compose(state: PanelState = makeState({ answer: makeAnswer(), checks }), figure: InlineViewState = chartState()) {
    const controller = { ...createMockController(state), runCheck: vi.fn() };
    const onOpen = vi.fn<(trigger: HTMLElement, focus: PanelFocus) => void>();
    const view = createInlineView({ container, state: figure, controller, onOpen });
    const root = view.element.shadowRoot as ShadowRoot;
    const liveText = (): string => (root.querySelector('.fl-view > [role="status"]') as HTMLElement).textContent ?? '';
    return { view, root, controller, onOpen, liveText };
  }

  it('leads with what is being looked at, the population, and the verified sentence', () => {
    const { root } = compose();
    expect(root.querySelector('.fl-view-title')?.textContent).toBe('Revenue by month');
    expect(root.querySelector('.fl-view-scope')?.textContent).toBe('Visible series · 2 complete months');
    expect(root.querySelector('.fl-answer-main .fl-question')?.textContent).toBe('How much did revenue change?');
    expect(root.querySelector('.fl-headline')?.textContent).toBe('Revenue fell by $15,000 (12.5%) from February to March.');
    // Nothing is announced for an answer that was there when the view was drawn.
    expect(root.querySelector('.fl-view > [role="status"]')?.textContent).toBe('');
  });

  it('sets the first sentence apart from the ones that support it, without changing the words', () => {
    const answer = makeAnswer({
      headline: 'Revenue fell $15,000. West fell $20,000 and East grew $5,000.',
      sentences: [
        { text: 'Revenue fell $15,000.', claims: ['net'] },
        { text: 'West fell $20,000 and East grew $5,000.', claims: ['west', 'east'] },
      ],
    });
    const { root } = compose(makeState({ answer, checks }));
    expect(root.querySelector('.fl-lead')?.textContent).toBe('Revenue fell $15,000.');
    expect(root.querySelector('.fl-rest')?.textContent).toBe('West fell $20,000 and East grew $5,000.');
    expect(root.querySelector('.fl-headline')?.textContent).toBe(answer.headline);
  });

  it('gives the chart and the entry places in the page itself, slotted into the frame', () => {
    const { view, root } = compose();
    expect(view.chartElement.parentElement).toBe(view.element);
    expect(view.chartElement.getAttribute('slot')).toBe('figure');
    expect(view.entryContainer.parentElement).toBe(view.element);
    expect(view.entryContainer.getAttribute('slot')).toBe('entry');
    expect(root.querySelector('slot[name="figure"]')).not.toBeNull();
    expect(root.querySelector('slot[name="entry"]')).not.toBeNull();
    // The view itself draws no chart.
    expect(root.querySelector('svg, canvas')).toBeNull();
  });

  it('lists the checks that can run as buttons, marks the one on screen, and runs another in place', () => {
    const { root, controller } = compose();
    const group = root.querySelector('.fl-tabs[aria-label="Checks"]') as HTMLElement;
    const tabs = visible<HTMLButtonElement>(group, 'button');
    expect(tabs.map((tab) => tab.textContent)).toEqual(['Change', 'Summary', '2 more need other data']);
    expect(tabs.map((tab) => tab.getAttribute('aria-pressed'))).toEqual(['true', 'false', null]);
    expect((tabs[1] as HTMLElement).getAttribute('title')).toBe('Summarize revenue');
    (tabs[1] as HTMLButtonElement).click();
    expect(controller.runCheck).toHaveBeenCalledWith('summary');
  });

  it('announces the answer to a check chosen here, once', () => {
    const { root, controller, liveText } = compose();
    byText(root, '.fl-tabs button', 'Summary').click();
    controller.patch({ answer: makeAnswer({ id: 'answer-2', headline: 'There are 4 values.', sentences: [] }) });
    expect(liveText()).toBe('There are 4 values.');
    const live = root.querySelector('.fl-view > [role="status"]') as HTMLElement;
    const said = live.firstChild;
    controller.patch({ revision: 2 });
    expect(live.firstChild).toBe(said);
    // An answer that arrives without being asked for here (from the drawer, say) is not announced twice.
    controller.patch({ answer: makeAnswer({ id: 'answer-3', headline: 'Another.', sentences: [] }) });
    expect(live.firstChild).toBe(said);
  });

  it('says how many checks need other data and opens them in the drawer', () => {
    const { root, onOpen } = compose();
    const more = byText(root, '.fl-tabs button', '2 more need other data');
    more.click();
    expect(onOpen).toHaveBeenCalledWith(more, 'checks');
  });

  it('copies the brief in place, and opens the working and the selection in the drawer at that part', async () => {
    const write = vi.fn(async () => undefined);
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: write } });
    const { root, controller, onOpen, liveText } = compose();
    const foot = root.querySelector('.fl-view-foot') as HTMLElement;
    expect(visible(foot, 'button').map((node) => node.textContent)).toEqual(['Copy brief', 'Show work', 'Change selection']);
    byText(foot, 'button', 'Copy brief').click();
    await settle();
    expect(write).toHaveBeenCalledWith(makeAnswer().brief);
    expect(controller.didCopy).toHaveBeenCalledWith('brief');
    expect(liveText()).toBe('Brief copied.');
    const work = byText(foot, 'button', 'Show work');
    work.click();
    expect(onOpen).toHaveBeenCalledWith(work, 'work');
    const selection = byText(foot, 'button', 'Change selection');
    selection.click();
    expect(onOpen).toHaveBeenCalledWith(selection, 'selection');
    Reflect.deleteProperty(navigator, 'clipboard');
  });

  it('switches between the chart and its rows as a table', () => {
    const { root } = compose();
    const toggle = root.querySelector('.fl-figure-toggle') as HTMLElement;
    const slot = root.querySelector('slot[name="figure"]') as HTMLElement;
    expect(toggle.hidden).toBe(false);
    expect(slot.hidden).toBe(false);
    expect(visible(root, '.fl-figure table').length).toBe(0);
    byText(toggle, 'button', 'Table').click();
    expect(slot.hidden).toBe(true);
    expect(visible(root, '.fl-figure tbody tr').length).toBe(4);
    expect(byText(toggle, 'button', 'Table').getAttribute('aria-pressed')).toBe('true');
    byText(toggle, 'button', 'Chart').click();
    expect(slot.hidden).toBe(false);
    expect(visible(root, '.fl-figure table').length).toBe(0);
  });

  it('offers no switch when the chart came without rows', () => {
    const { root } = compose(undefined, chartState({ table: undefined }));
    expect((root.querySelector('.fl-figure-toggle') as HTMLElement).hidden).toBe(true);
  });

  it('shows at once that an answer has expired, and offers Run again once the new data has been read', () => {
    const { root, controller } = compose();
    const copy = byText(root, '.fl-view-foot button', 'Copy brief');
    controller.patch({ phase: 'working', answer: makeAnswer({ expired: true, selection: [] }), checks: undefined, suggestions: [] });
    expect(root.querySelector('.fl-view')?.getAttribute('data-expired')).toBe('true');
    expect(copy.getAttribute('aria-disabled')).toBe('true');
    expect(byText(root, '.fl-view-foot button', 'Show work').getAttribute('aria-disabled')).toBe('true');
    expect(maybeByText(root, 'button', 'Run again')).toBeNull();
    // The checks and the head stay as they were while the data is read again.
    expect(visible(root, '.fl-tabs[aria-label="Checks"] button').length).toBe(3);

    controller.patch({ phase: 'ready', answer: makeAnswer({ expired: true, selection: [] }), checks });
    byText(root, 'button', 'Run again').click();
    expect(controller.rerun).toHaveBeenCalledTimes(1);
  });

  it('does not copy an answer that has just expired', async () => {
    const write = vi.fn(async () => undefined);
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: write } });
    const { root, controller } = compose();
    const copy = byText(root, '.fl-view-foot button', 'Copy brief');
    // The state changes without a redraw reaching the view yet.
    controller.getState = () => makeState({ answer: makeAnswer({ expired: true }) });
    copy.click();
    await settle();
    expect(write).not.toHaveBeenCalled();
    Reflect.deleteProperty(navigator, 'clipboard');
  });

  it('shows a question that was not answered, with its reason', () => {
    const { root } = compose(
      makeState({ answer: null, checks, notice: { tone: 'info', message: 'Forecasts are not available.', hint: 'Compare two observed periods instead.' } }),
    );
    const notice = root.querySelector('.fl-view-answer .fl-notice') as HTMLElement;
    expect(notice.hidden).toBe(false);
    expect(notice.querySelector('.fl-notice-label')?.textContent).toBe('Not answered');
    expect(notice.textContent).toContain('Forecasts are not available.');
    expect((root.querySelector('.fl-view-foot') as HTMLElement).hidden).toBe(true);
  });

  it('shows customer strings as text', () => {
    const payload = '<img src=x onerror="window.__lensXss = 1"><b>bold</b>';
    const { root } = compose(
      makeState({
        title: payload,
        scopeLabel: payload,
        answer: makeAnswer({ question: payload, headline: payload, sentences: [] }),
        checks: [{ tool: 'compare', label: 'Change', available: true, question: payload, current: true }],
      }),
    );
    expect(root.querySelector('img, b, script')).toBeNull();
    expect(root.querySelector('.fl-view-title')?.textContent).toBe(payload);
    expect(root.querySelector('.fl-headline')?.textContent).toBe(payload);
    expect(all(root, '[style]').length).toBe(0);
  });

  it('unsubscribes and removes itself on destroy', () => {
    const { view, controller } = compose();
    expect(controller.listenerCount()).toBe(1);
    view.destroy();
    expect(controller.listenerCount()).toBe(0);
    expect(view.element.isConnected).toBe(false);
    view.destroy();
  });
});
