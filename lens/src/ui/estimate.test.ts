// @vitest-environment jsdom
/**
 * The estimate in Lens's own surfaces: its label on every one (drawer section, Lens view,
 * chat card), the evidence, the choices, expiry, and the same strict-CSP rules as the rest
 * of the UI for the new files.
 */
import { describe, expect, it, vi } from 'vitest';
import type { EstimateView, PanelController, PanelState } from '../types';
import { Conversation } from '../ai/conversation';
import { snapshotFromRows } from '../core/snapshot';
import { analyse } from '../engine';
import { createFormatter } from '../render';
import { TOOL_NAMES } from '../types';
import { createChatPanel } from './chat';
import { createEstimateSection, createInlineEstimate } from './estimate';
import { buildEstimateChart, estimateChartsFor, registerEstimateCharts } from './estimate-chart';
import estimateSource from './estimate.ts?raw';
import estimateChartSource from './estimate-chart.ts?raw';
import estimateStylesSource from './estimate-styles.ts?raw';
import type { PanelContext } from './sections';

const ESTIMATE: EstimateView = {
  id: 'estimate-1',
  method: 'forecast',
  status: 'ok',
  kind: 'estimate',
  label: 'Estimate',
  question: 'Where is revenue heading over the next 2 months?',
  expired: false,
  actions: [],
  headline: 'If the straight-line trend of the last 6 months continued, revenue in July 2026 would be about $22. Lens does not say whether this will happen: the range shows how far it could reasonably go if the pattern held.',
  sentences: [
    { text: 'If the straight-line trend of the last 6 months continued, revenue in July 2026 would be about $22.', figures: ['forecast:2026-07'] },
    { text: 'Lens does not say whether this will happen: the range shows how far it could reasonably go if the pattern held.', figures: [] },
  ],
  evidence: [
    { label: 'Label', value: 'Estimate: a model-based figure, not a checked one' },
    { label: 'Method', value: 'Linear regression on the month index over the last 6 months (R² 1.00 ≥ 0.3)' },
    { label: 'Range', value: '95% range: about $22 to $22.' },
    { label: 'Source values', value: '6 values from the supplied rows, revision 3' },
  ],
  work: [{ label: 'Model', expression: 'Linear regression', result: 'straight line' }],
  table: { caption: 'Values used: Revenue', columns: [{ key: 'key', label: 'Month', numeric: false }, { key: 'value', label: 'Revenue', numeric: true }], rows: [{ id: 'e0', cells: { key: 'Jan 2026', value: '$10' }, source: 'Row 1', ref: null }] },
  brief: 'Estimate: If the straight-line trend …',
  notes: ['No Month period is declared complete, so the values are taken as supplied.'],
};

function state(estimate: EstimateView | null, answer: PanelState['answer'] = null): PanelState {
  return {
    revision: 3,
    phase: 'ready',
    title: 'Revenue',
    scopeLabel: '',
    suggestions: [],
    question: { enabled: true, placeholder: '' },
    notice: null,
    answer,
    estimate,
    evidence: null,
    evidenceSummary: '6 values · 0 missing',
    developer: { fields: [], tools: [], diagnostics: [], mappingJson: '{}', hasSessionMapping: false },
  };
}

function controller(current: PanelState) {
  return {
    getState: () => current,
    subscribe: () => () => {},
    ask: vi.fn(),
    chooseSuggestion: vi.fn(),
    changeSelection: vi.fn(),
    runNoticeAction: vi.fn<(id: string) => void>(),
    rerun: vi.fn<() => void>(),
    setFieldRole: vi.fn(),
    resetMapping: vi.fn(),
    highlight: vi.fn(),
    didCopy: vi.fn(),
  } satisfies PanelController;
}

function context(control: PanelController): PanelContext {
  return { doc: document, controller: control, copy: async () => true, flash: () => {}, alive: () => true, activeRowChanged: () => {} };
}

describe('the estimate section of an investigation', () => {
  it('shows the label, the method, the question, the sentence and what it rests on', () => {
    const control = controller(state(ESTIMATE));
    const section = createEstimateSection(context(control));
    section.update(state(ESTIMATE), { layout: 'ready', settled: true });
    const element = section.element;
    expect(element.hidden).toBe(false);
    expect(element.getAttribute('data-kind')).toBe('estimate');
    const tag = element.querySelector('.fl-kind-tag');
    expect(tag?.textContent).toBe('Estimate');
    expect(tag?.getAttribute('data-kind')).toBe('estimate');
    expect(tag?.getAttribute('part')).toBe('kind-tag');
    expect(element.querySelector('.fl-estimate-method')?.textContent).toBe('Forecast');
    expect(element.querySelector('.fl-question')?.textContent).toBe(ESTIMATE.question);
    expect(element.querySelector('.fl-lead')?.textContent).toBe(ESTIMATE.sentences[0]?.text);
    expect(element.querySelector('.fl-rests')?.textContent).toBe('Rests on 6 values from the supplied rows, revision 3. Computed in this browser; nothing was sent.');
    expect(element.querySelector('.fl-notes')?.textContent).toContain('taken as supplied');
    expect(element.querySelector(':scope > [role="status"]')?.textContent).toBe(`Estimate: ${ESTIMATE.headline}`);
  });

  it('opens the evidence: method, inputs, range, the working and the values used', () => {
    const control = controller(state(ESTIMATE));
    const section = createEstimateSection(context(control));
    section.update(state(ESTIMATE), { layout: 'ready', settled: true });
    const evidence = section.element.querySelector('.fl-estimate-evidence') as HTMLElement;
    expect(evidence.hidden).toBe(true);
    expect(section.reveal()?.textContent).toBe('Hide evidence');
    expect(evidence.hidden).toBe(false);
    expect(Array.from(evidence.querySelectorAll('dt')).map((item) => item.textContent)).toEqual(['Label', 'Method', 'Range', 'Source values']);
    expect(evidence.querySelector('.fl-step-result')?.textContent).toBe('straight line');
  });

  it('offers the values to choose from, and runs the one chosen', () => {
    const asking: EstimateView = {
      ...ESTIMATE, status: 'needs-input', headline: 'Revenue has 2 values at 2026-01 (one per Region).', sentences: [{ text: 'Revenue has 2 values at 2026-01 (one per Region).', figures: [] }],
      actions: [{ id: 'estimate-choice:region=West', label: 'West' }, { id: 'estimate-choice:region=East', label: 'East' }], hint: 'Choose one Region.',
    };
    const control = controller(state(asking));
    const section = createEstimateSection(context(control));
    section.update(state(asking), { layout: 'ready', settled: true });
    const buttons = Array.from(section.element.querySelectorAll<HTMLButtonElement>('.fl-estimate-choices button'));
    expect(buttons.map((item) => item.textContent)).toEqual(['West', 'East']);
    buttons[1]?.click();
    expect(control.runNoticeAction).toHaveBeenCalledWith('estimate-choice:region=East');
    expect(section.element.querySelector('.fl-h')?.textContent).toBe('Needs a choice');
  });

  it('shows at once that it expired, and offers to run it again', () => {
    const expired = { ...ESTIMATE, expired: true };
    const control = controller(state(expired));
    const section = createEstimateSection(context(control));
    section.update(state(expired), { layout: 'ready', settled: true });
    expect(section.element.getAttribute('data-expired')).toBe('true');
    expect((section.element.querySelector('.fl-expired') as HTMLElement).hidden).toBe(false);
    (section.element.querySelector('.fl-expired button') as HTMLButtonElement).click();
    expect(control.rerun).toHaveBeenCalled();
    expect((section.element.querySelector('.fl-rests') as HTMLElement).hidden).toBe(true);
  });

  it('is hidden when no estimate is on screen', () => {
    const control = controller(state(null));
    const section = createEstimateSection(context(control));
    section.update(state(null), { layout: 'ready', settled: true });
    expect(section.element.hidden).toBe(true);
  });

  it('draws no chart without the host constructor, and leaves the words to stand alone', () => {
    const control = controller(state(ESTIMATE));
    const section = createEstimateSection(context(control));
    const chartState = state({ ...ESTIMATE, chart: { kind: 'forecast', measureLabel: 'Revenue', labels: ['Jan'], actual: [1], line: [1], lineLabel: 'x' } });
    section.update(chartState, { layout: 'ready', settled: true });
    expect((section.element.querySelector('.fl-estimate-figure') as HTMLElement).hidden).toBe(true);
    registerEstimateCharts(control, function FakeCharts() {});
    expect(estimateChartsFor(control)).not.toBeNull();
  });
});

describe('the estimate in a Lens view', () => {
  it('shows its label and sentence, and hides while a checked answer is on screen', () => {
    const control = controller(state(ESTIMATE));
    const open = vi.fn();
    const block = createInlineEstimate({ doc: document, controller: control, onOpen: open });
    block.update(state(ESTIMATE));
    expect(block.element.hidden).toBe(false);
    expect(block.element.querySelector('.fl-kind-tag')?.textContent).toBe('Estimate');
    (Array.from(block.element.querySelectorAll('button')).find((item) => item.textContent === 'Show evidence') as HTMLButtonElement).click();
    expect(open).toHaveBeenCalled();
    block.update(state(null));
    expect(block.element.hidden).toBe(true);
  });
});

describe('the chat card', () => {
  it('carries the label of what was computed', async () => {
    const months = ['2026-01', '2026-02', '2026-03', '2026-04', '2026-05', '2026-06'];
    const analysis = analyse({
      snapshot: snapshotFromRows(months.map((month, index) => ({ month, revenue: 10 + index * 2 })), 1).snapshot,
      dataset: { fields: { month: { role: 'time', format: 'YYYY-MM' }, revenue: { role: 'measure', unit: 'USD', aggregation: 'sum' } }, periods: { field: 'month', grain: 'month', complete: months } },
      tools: TOOL_NAMES,
    });
    const conversation = new Conversation({
      host: { analysis: () => analysis, revision: 1, formatter: createFormatter('en-US'), title: () => 'Revenue', subscribe: () => () => {}, showWork: () => {} },
      ai: { mode: 'off' },
      document,
    });
    const panel = createChatPanel({ document, controller: conversation, id: 'chat-test', onRequestClose: () => {} });
    document.body.append(panel.element);
    panel.show(false);
    conversation.ask('Where is revenue heading?');
    conversation.ask('How much did revenue change from May to June?');
    const root = panel.element.shadowRoot as ShadowRoot;
    const labels = Array.from(root.querySelectorAll('.fl-chat-label')).map((item) => item.textContent);
    expect(labels).toEqual(['Estimate', 'Checked']);
    expect(root.querySelector('.fl-chat-turn .fl-chat-acts button')?.textContent).toBe('Show evidence');
    panel.destroy();
  });
});

describe('the new UI files keep to a strict Content-Security-Policy', () => {
  const sources: Record<string, string> = { estimate: estimateSource, estimateChart: estimateChartSource, estimateStyles: estimateStylesSource };
  const code = (source: string): string => source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
  it.each(Object.keys(sources))('%s.ts', (name) => {
    const text = code(sources[name] as string);
    expect(text).not.toMatch(/innerHTML|outerHTML|insertAdjacentHTML|document\.write|DOMParser|createContextualFragment|srcdoc/);
    expect(text).not.toMatch(/\beval\s*\(|new Function\b|setTimeout\(\s*['"`]|setInterval\(\s*['"`]/);
    expect(text).not.toMatch(/\.style\b|cssText|setAttribute\(\s*['"]style['"]|setAttribute\(\s*['"]on/);
    expect(text).not.toMatch(/\bfetch\s*\(|XMLHttpRequest|sendBeacon|WebSocket|EventSource|localStorage|sessionStorage|indexedDB|document\.cookie/);
    // No drawing of its own: the chart is FusionCharts'.
    expect(text).not.toMatch(/createElementNS|['"]svg['"]|['"]canvas['"]|getContext\(/);
  });

  it('names no FusionCharts theme, which would add a style element and a font from another origin', () => {
    const config = buildEstimateChart({ kind: 'trend', measureLabel: 'Revenue', labels: ['Jan', 'Feb'], actual: [1, 2], line: [1, 2], lineLabel: 'Fit' });
    expect(JSON.stringify(config)).not.toMatch(/"theme"/);
  });
});
