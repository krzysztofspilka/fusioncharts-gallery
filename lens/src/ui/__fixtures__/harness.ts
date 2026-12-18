/** Test support for the panel UI: state builders, a mock controller and DOM queries. */
import { vi } from 'vitest';
import type {
  AnswerView,
  DeveloperField,
  DeveloperView,
  EvidenceTable,
  PanelController,
  PanelState,
  SourceRef,
} from '../../types';

export function rowRef(row: number, revision = 1): SourceRef {
  return { kind: 'row', revision, row };
}

/** `count` rows of month and revenue, ids "r0"…, each with a row ref. */
export function makeEvidence(count: number, revision = 1): EvidenceTable {
  return {
    caption: 'Revenue by month',
    columns: [
      { key: 'month', label: 'Month', numeric: false },
      { key: 'revenue', label: 'Revenue', numeric: true },
    ],
    rows: Array.from({ length: count }, (_, index) => ({
      id: `r${index}`,
      cells: { month: `Period ${index + 1}`, revenue: `$${(index + 1) * 1000}` },
      source: `Row ${index + 1}`,
      ref: rowRef(index, revision),
    })),
  };
}

export function makeAnswer(overrides: Partial<AnswerView> = {}): AnswerView {
  return {
    id: 'answer-1',
    tool: 'compare',
    status: 'ok',
    question: 'How much did revenue change?',
    expired: false,
    headline: 'Revenue fell by $15,000 (12.5%) from February to March.',
    sentences: [{ text: 'Revenue fell by $15,000 (12.5%) from February to March.', claims: ['c1'] }],
    scope: [
      { label: 'Metric', value: 'Revenue' },
      { label: 'Compared', value: 'March 2026 with February 2026' },
    ],
    work: [
      { label: 'Change', expression: '105,000 - 120,000 = -15,000', result: '-$15,000' },
      { label: 'Relative change', expression: '-15,000 / 120,000 = -0.125', result: '-12.5%' },
    ],
    operands: {
      caption: 'Values used',
      columns: [
        { key: 'month', label: 'Month', numeric: false },
        { key: 'revenue', label: 'Revenue', numeric: true },
      ],
      rows: [
        { id: 'feb', cells: { month: 'February 2026', revenue: '$120,000' }, source: 'Row 2', ref: rowRef(1) },
        { id: 'mar', cells: { month: 'March 2026', revenue: '$105,000' }, source: 'Row 3', ref: rowRef(2) },
      ],
    },
    brief: 'Revenue fell by $15,000 (12.5%) from February 2026 to March 2026. Visible series, USD.',
    notes: ['Both months are complete.'],
    selection: [
      {
        id: 'current',
        label: 'Current period',
        value: '2026-03',
        options: [
          { value: '2026-02', label: 'February 2026' },
          { value: '2026-03', label: 'March 2026' },
        ],
      },
    ],
    ...overrides,
  };
}

export function makeField(overrides: Partial<DeveloperField> = {}): DeveloperField {
  return {
    name: 'revenue',
    label: 'Revenue',
    type: 'number',
    role: 'measure',
    status: 'inferred',
    source: 'inferred',
    evidence: ['Every value is a number.'],
    hidden: false,
    editable: true,
    roleOptions: ['measure', 'dimension', 'ignore'],
    ...overrides,
  };
}

export function makeDeveloper(overrides: Partial<DeveloperView> = {}): DeveloperView {
  return {
    fields: [
      makeField({
        name: 'month',
        label: 'Month',
        type: 'date',
        role: 'time',
        status: 'confirmed',
        source: 'host',
        evidence: ['Declared by the host.'],
        editable: false,
        roleOptions: [],
      }),
      makeField(),
    ],
    tools: [
      { tool: 'summary', eligible: true },
      { tool: 'rank', eligible: false, reason: 'Select comparable categories.', hint: 'Add a category field.' },
      { tool: 'compare', eligible: true },
      {
        tool: 'contribution',
        eligible: false,
        reason: 'Add a complete partition of an additive measure.',
        hint: 'Declare partition in the dataset options.',
      },
    ],
    diagnostics: [
      { code: 'unknown-option', severity: 'warning', message: 'Option "colour" is not known.', path: '/fields/revenue/colour' },
    ],
    mappingJson: '{\n  "fields": { "revenue": { "role": "measure" } }\n}',
    hasSessionMapping: true,
    ...overrides,
  };
}

export function makeState(overrides: Partial<PanelState> = {}): PanelState {
  return {
    revision: 1,
    phase: 'ready',
    title: 'Revenue by month',
    scopeLabel: 'Visible series · 2 complete months',
    suggestions: [
      { id: 's1', text: 'How much did revenue change?' },
      { id: 's2', text: 'What is the total revenue?' },
      { id: 's3', text: 'Which month was highest?' },
    ],
    question: { enabled: true, placeholder: 'Ask about a change, a ranking or a breakdown' },
    notice: null,
    answer: null,
    evidence: makeEvidence(4),
    evidenceSummary: '4 values · 0 missing',
    developer: makeDeveloper(),
    ...overrides,
  };
}

export interface MockController extends PanelController {
  /** Replace the state and notify subscribers, as the real controller does. */
  set(next: PanelState): void;
  patch(partial: Partial<PanelState>): void;
  listenerCount(): number;
}

export function createMockController(initial: PanelState = makeState()): MockController {
  let state = initial;
  const listeners = new Set<(state: PanelState) => void>();
  const controller: MockController = {
    getState: () => state,
    subscribe: vi.fn((listener: (state: PanelState) => void) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    }),
    ask: vi.fn(),
    chooseSuggestion: vi.fn(),
    changeSelection: vi.fn(),
    runNoticeAction: vi.fn(),
    rerun: vi.fn(),
    setFieldRole: vi.fn(),
    resetMapping: vi.fn(),
    highlight: vi.fn(),
    didCopy: vi.fn(),
    set(next) {
      state = next;
      for (const listener of [...listeners]) listener(state);
    },
    patch(partial) {
      controller.set({ ...state, ...partial });
    },
    listenerCount: () => listeners.size,
  };
  return controller;
}

/** A controller with every optional capability, as the real session has. */
export function createFullController(initial: PanelState = makeState()) {
  let membership = { included: false, canInclude: true, count: 1, limit: 3 };
  const base = createMockController(initial);
  return {
    ...base,
    prepare: vi.fn(),
    runCheck: vi.fn(),
    runFigure: vi.fn(),
    chooseScope: vi.fn(),
    exportCsv: vi.fn((): { filename: string; content: string } | null => ({ filename: 'revenue-source-values.csv', content: 'Month,Revenue\nFeb,120000\n' })),
    didExport: vi.fn(),
    review: vi.fn(() => membership),
    setReview: vi.fn((included: boolean) => {
      membership = { ...membership, included, count: membership.count + (included ? 1 : -1) };
    }),
    setMembership(next: Partial<typeof membership>) {
      membership = { ...membership, ...next };
    },
  };
}

export const makeChecks = (): NonNullable<PanelState['checks']> => [
  { tool: 'compare', label: 'Change', available: true, question: 'How much did revenue change from Feb to Mar?', current: false },
  { tool: 'summary', label: 'Summary', available: true, question: 'Summarize revenue', current: false },
  { tool: 'rank', label: 'Ranking', available: false, reason: 'This view has one value per month, so there is nothing to rank.', current: false },
];

export const makeFigures = (): NonNullable<PanelState['figures']> => [
  { id: 'latest', label: 'Revenue', value: '$105,000', detail: 'March 2026', tool: 'compare' },
  { id: 'change', label: 'Change', value: '−$15,000 (−12.5%)', detail: 'since February', direction: 'down', tool: 'compare' },
];

type Root = ParentNode;

export function all<E extends Element = HTMLElement>(root: Root, selector: string): E[] {
  return Array.from(root.querySelectorAll<E>(selector));
}

/** Elements that are not inside a `[hidden]` subtree. */
export function visible<E extends Element = HTMLElement>(root: Root, selector: string): E[] {
  return all<E>(root, selector).filter((node) => node.closest('[hidden]') === null);
}

export function byText<E extends Element = HTMLElement>(root: Root, selector: string, text: string): E {
  const found = visible<E>(root, selector).find((node) => (node.textContent ?? '').trim() === text);
  if (!found) throw new Error(`No visible ${selector} with text "${text}"`);
  return found;
}

export function maybeByText<E extends Element = HTMLElement>(root: Root, selector: string, text: string): E | null {
  return visible<E>(root, selector).find((node) => (node.textContent ?? '').trim() === text) ?? null;
}

export function hover(node: Element): void {
  node.dispatchEvent(new MouseEvent('mouseover', { bubbles: true }));
}

export function unhover(node: Element): void {
  node.dispatchEvent(new MouseEvent('mouseout', { bubbles: true, relatedTarget: null }));
}

export function press(node: Element, key: string): KeyboardEvent {
  const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, composed: true });
  node.dispatchEvent(event);
  return event;
}

export function choose(select: HTMLSelectElement, value: string): void {
  select.value = value;
  select.dispatchEvent(new Event('change', { bubbles: true }));
}

/** Let promise callbacks (clipboard writes) run. */
export async function settle(): Promise<void> {
  await Promise.resolve();
  await Promise.resolve();
  await Promise.resolve();
}

/** WCAG 2 contrast ratio of two #rrggbb colors. */
export function contrast(a: string, b: string): number {
  const luminance = (hex: string): number => {
    const value = Number.parseInt(hex.slice(1), 16);
    const channels = [(value >> 16) & 255, (value >> 8) & 255, value & 255].map((channel) => {
      const unit = channel / 255;
      return unit <= 0.03928 ? unit / 12.92 : ((unit + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * (channels[0] as number) + 0.7152 * (channels[1] as number) + 0.0722 * (channels[2] as number);
  };
  const [lighter, darker] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (lighter + 0.05) / (darker + 0.05);
}
