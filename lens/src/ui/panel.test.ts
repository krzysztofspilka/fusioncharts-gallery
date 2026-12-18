// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { EVIDENCE_PAGE_SIZE } from '../core/limits';
import type { CheckView, Panel, PanelState, Surface } from '../types';
import { createPanel } from './index';
import { SHEET_QUERY } from './panel';
import {
  all,
  byText,
  choose,
  createMockController,
  hover,
  makeAnswer,
  makeDeveloper,
  makeEvidence,
  makeField,
  makeState,
  maybeByText,
  press,
  rowRef,
  settle,
  unhover,
  visible,
} from './__fixtures__/harness';

let trigger: HTMLButtonElement;
let panels: Panel[] = [];

function mount(state: PanelState = makeState()) {
  const controller = createMockController(state);
  const onClose = vi.fn();
  const panel = createPanel({ document, controller, onClose });
  panels.push(panel);
  const root = panel.element.shadowRoot as ShadowRoot;
  const dialog = root.querySelector('[role="dialog"]') as HTMLElement;
  const liveText = (): string => (root.querySelector('.fl-investigation > [role="status"]') as HTMLElement).textContent ?? '';
  return { controller, panel, onClose, root, dialog, liveText };
}

function mountOpen(state: PanelState = makeState()) {
  const mounted = mount(state);
  mounted.panel.open(trigger);
  return mounted;
}

function stubClipboard(writeText: (text: string) => Promise<void>) {
  const write = vi.fn(writeText);
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: write } });
  return write;
}

/** The source values are one step away: open them, as a viewer would. */
function openSources(root: ShadowRoot): void {
  const toggle = root.querySelector('.fl-evidence .fl-section-toggle') as HTMLButtonElement;
  if (toggle.getAttribute('aria-expanded') !== 'true') toggle.click();
}

function evidenceRows(root: ShadowRoot): HTMLTableRowElement[] {
  openSources(root);
  return all<HTMLTableRowElement>(root, '.fl-evidence tbody tr');
}

beforeEach(() => {
  document.body.replaceChildren();
  trigger = document.createElement('button');
  trigger.textContent = 'Check the numbers';
  document.body.append(trigger);
});

afterEach(() => {
  for (const panel of panels) panel.destroy();
  panels = [];
  vi.restoreAllMocks();
  vi.useRealTimers();
  Reflect.deleteProperty(navigator, 'clipboard');
  Reflect.deleteProperty(document, 'execCommand');
  Reflect.deleteProperty(document.defaultView as Window, 'matchMedia');
  document.documentElement.removeAttribute('style');
});

describe('panel: rendering from state', () => {
  it('mounts a hidden dialog in a shadow root on a host appended to body', () => {
    const { panel, root, dialog } = mount();
    expect(panel.element.parentNode).toBe(document.body);
    expect(panel.element.getAttribute('data-fusionlens-ui')).toBe('panel');
    expect(root.mode).toBe('open');
    expect(dialog.hidden).toBe(true);
    expect(panel.isOpen()).toBe(false);
    // Nothing leaks into the page: the host has no children, classes or inline style.
    expect(panel.element.childNodes.length).toBe(0);
    expect(panel.element.hasAttribute('style')).toBe(false);
    expect(document.head.querySelector('style')).toBeNull();
  });

  it('draws the header, scope and close button', () => {
    const { root, dialog, panel } = mountOpen();
    expect(panel.isOpen()).toBe(true);
    expect(dialog.hidden).toBe(false);
    expect(dialog.getAttribute('aria-modal')).toBe('false');
    expect(root.querySelector('h2')?.textContent).toBe('Revenue by month');
    expect(root.querySelector('#fl-scope')?.textContent).toBe('Visible series, 2 complete months');
    const labelled = (dialog.getAttribute('aria-labelledby') ?? '').split(' ');
    expect(labelled.map((id) => root.getElementById(id)?.textContent)).toEqual(['Lens', 'Revenue by month']);
    expect(root.getElementById(dialog.getAttribute('aria-describedby') ?? '')).not.toBeNull();
    expect(byText(root, 'button', 'Close')).toBeTruthy();
  });

  it('shows at most three suggested questions as buttons', () => {
    const { root } = mountOpen(
      makeState({
        suggestions: [
          { id: 's1', text: 'One?' },
          { id: 's2', text: 'Two?' },
          { id: 's3', text: 'Three?' },
          { id: 's4', text: 'Four?' },
        ],
      }),
    );
    expect(visible(root, 'button.fl-suggestion').map((node) => node.textContent)).toEqual(['One?', 'Two?', 'Three?']);
  });

  it('draws the question field with its label, placeholder and Ask button', () => {
    const { root } = mountOpen();
    const input = root.querySelector('#fl-question') as HTMLInputElement;
    expect(input.placeholder).toBe('Ask about a change, a ranking or a breakdown');
    expect((root.querySelector('label[for="fl-question"]') as HTMLElement).textContent).toBe('Ask in your own words');
    expect(input.getAttribute('aria-disabled')).toBeNull();
    expect(byText<HTMLButtonElement>(root, 'button', 'Ask').type).toBe('submit');
  });

  it('marks the question controls unavailable when questions are disabled', () => {
    const { root, controller } = mountOpen(makeState({ question: { enabled: false, placeholder: 'Nothing to ask' } }));
    const input = root.querySelector('#fl-question') as HTMLInputElement;
    const ask = byText<HTMLButtonElement>(root, 'button', 'Ask');
    expect(input.getAttribute('aria-disabled')).toBe('true');
    expect(input.readOnly).toBe(true);
    expect(ask.getAttribute('aria-disabled')).toBe('true');
    input.value = 'How much?';
    ask.click();
    expect(controller.ask).not.toHaveBeenCalled();
  });

  it('draws a notice with its message, hint and actions', () => {
    const { root } = mountOpen(
      makeState({
        notice: {
          tone: 'warning',
          message: 'Forecasts are not supported.',
          hint: 'Try a comparison instead.',
          actions: [
            { id: 'suggest:s1', label: 'Compare the last two months' },
            { id: 'suggest:s2', label: 'Show the total' },
          ],
        },
      }),
    );
    const notice = root.querySelector('.fl-notice') as HTMLElement;
    expect(notice.hidden).toBe(false);
    expect(notice.getAttribute('data-tone')).toBe('warning');
    expect(notice.textContent).toContain('Forecasts are not supported.');
    expect(notice.textContent).toContain('Try a comparison instead.');
    // The tone is in words, not only in color.
    expect(maybeByText(notice, 'p', 'Warning')).not.toBeNull();
    expect(visible(notice, 'button').map((node) => node.textContent)).toEqual([
      'Compare the last two months',
      'Show the total',
    ]);
  });

  it('hides the notice when there is none', () => {
    const { root } = mountOpen();
    expect((root.querySelector('.fl-notice') as HTMLElement).hidden).toBe(true);
  });

  it('draws the answer: question, headline, scope lines, notes and the three actions', () => {
    const { root } = mountOpen(makeState({ answer: makeAnswer() }));
    const answer = root.querySelector('.fl-answer') as HTMLElement;
    expect(answer.hidden).toBe(false);
    expect(answer.getAttribute('data-status')).toBe('ok');
    expect(answer.querySelector('h3')?.textContent).toBe('Answer');
    expect(answer.querySelector('.fl-question')?.textContent).toBe('How much did revenue change?');
    expect(answer.querySelector('.fl-headline')?.textContent).toBe(
      'Revenue fell by $15,000 (12.5%) from February to March.',
    );
    expect(all(answer, 'dl dt').map((node) => node.textContent)).toEqual(['Metric', 'Compared']);
    expect(all(answer, 'dl dd').map((node) => node.textContent)).toEqual(['Revenue', 'March 2026 with February 2026']);
    expect(all(answer, '.fl-notes li').map((node) => node.textContent)).toEqual(['Both months are complete.']);
    // Copy brief is the primary action; the two that open something follow it.
    expect(visible(answer, '.fl-actions button').map((node) => node.textContent)).toEqual([
      'Copy brief',
      'Show work',
      'Change selection',
    ]);
  });

  it.each([
    ['needs-input', 'More input needed'],
    ['blocked', 'Cannot answer from this data'],
    ['ineligible', 'Not available for this view'],
  ] as const)('presents a %s answer as an explanation', (status, heading) => {
    const { root } = mountOpen(
      makeState({ answer: makeAnswer({ status, headline: 'March has no value for East.', work: [], brief: '' }) }),
    );
    const answer = root.querySelector('.fl-answer') as HTMLElement;
    expect(answer.getAttribute('data-status')).toBe(status);
    expect(answer.querySelector('h3')?.textContent).toBe(heading);
    expect(answer.querySelector('.fl-headline')?.textContent).toBe('March has no value for East.');
    // An answer Lens declines is not a checked figure and rests on no source values.
    expect((answer.querySelector('.fl-answer-kind') as HTMLElement).hidden).toBe(true);
    expect((answer.querySelector('.fl-rests') as HTMLElement).hidden).toBe(true);
  });

  it('tags a worked-out answer Checked and says what it rests on', () => {
    const { root } = mountOpen();
    const answer = root.querySelector('.fl-answer') as HTMLElement;
    expect((answer.querySelector('.fl-answer-kind') as HTMLElement).hidden).toBe(false);
    expect(answer.querySelector('.fl-kind-tag')?.textContent).toBe('Checked');
    expect((answer.querySelector('.fl-rests') as HTMLElement).hidden).toBe(false);
  });

  it('opens the selection for an answer that asks for input', () => {
    const { root } = mountOpen(makeState({ answer: makeAnswer({ status: 'needs-input' }) }));
    const toggle = byText(root, 'button', 'Change selection');
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    expect(visible(root, '#fl-selection select').length).toBe(1);
  });

  it('keeps source values one step away: closed, with their summary, until asked for', () => {
    const { root } = mountOpen();
    const toggle = root.querySelector('.fl-evidence .fl-section-toggle') as HTMLButtonElement;
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect(toggle.textContent).toContain('Source values');
    expect(toggle.textContent).toContain('4 values, 0 missing');
    const body = root.getElementById(toggle.getAttribute('aria-controls') ?? '') as HTMLElement;
    expect(body.hidden).toBe(true);
    // A closed table is not drawn at all.
    expect(all(root, '.fl-evidence tbody tr').length).toBe(0);
    toggle.click();
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    expect(body.hidden).toBe(false);
    expect(all(root, '.fl-evidence tbody tr').length).toBe(4);
  });

  it('draws source values as a semantic table with caption, summary and header cells', () => {
    const { root } = mountOpen();
    openSources(root);
    const table = root.querySelector('.fl-evidence table') as HTMLTableElement;
    expect(table.caption?.textContent).toContain('Revenue by month');
    expect(table.caption?.textContent).toContain('4 values, 0 missing');
    const headers = all(table, 'thead th');
    expect(headers.map((node) => node.textContent)).toEqual(['Month', 'Revenue', 'Source']);
    expect(headers.every((node) => node.getAttribute('scope') === 'col')).toBe(true);
    const rows = all<HTMLTableRowElement>(table, 'tbody tr');
    expect(rows.length).toBe(4);
    const first = rows[0] as HTMLTableRowElement;
    expect(first.querySelector('th[scope="row"]')?.textContent).toBe('Period 1');
    expect(all(first, 'td').map((node) => node.textContent)).toEqual(['$1000', 'Row 1']);
    // No pager for a single page.
    expect(visible(root, '.fl-evidence .fl-pager').length).toBe(0);
  });

  it('keeps developer details collapsed until asked, then draws fields, tools, diagnostics and mapping', () => {
    const { root } = mountOpen();
    const toggle = byText(root, 'button', 'Developer details');
    const body = root.getElementById(toggle.getAttribute('aria-controls') ?? '') as HTMLElement;
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect(body.hidden).toBe(true);

    toggle.click();
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    expect(body.hidden).toBe(false);

    const tables = all<HTMLTableElement>(body, 'table');
    const [fields, tools] = tables as [HTMLTableElement, HTMLTableElement];
    expect(fields.caption?.textContent).toBe('Fields');
    expect(all(fields, 'thead th').map((node) => node.textContent)).toEqual([
      'Field',
      'Type',
      'Role',
      'Status',
      'Source',
      'Evidence',
    ]);
    const fieldRows = all<HTMLTableRowElement>(fields, 'tbody tr');
    expect(fieldRows.length).toBe(2);
    const [month, revenue] = fieldRows as [HTMLTableRowElement, HTMLTableRowElement];
    // A host-declared field shows its role as text; an editable one gets a select.
    expect(visible(month, 'select').length).toBe(0);
    expect(month.textContent).toContain('month');
    expect(month.textContent).toContain('date');
    expect(month.textContent).toContain('Time');
    expect(month.textContent).toContain('confirmed');
    expect(month.textContent).toContain('host');
    expect(month.textContent).toContain('Declared by the host.');
    const select = revenue.querySelector('select') as HTMLSelectElement;
    expect(select.hidden).toBe(false);
    expect(select.value).toBe('measure');
    expect(Array.from(select.options).map((option) => option.value)).toEqual(['measure', 'dimension', 'ignore']);
    expect(select.getAttribute('aria-label')).toBe('Role for Revenue');

    expect(tools.caption?.textContent).toBe('Tools');
    const toolRows = all(tools, 'tbody tr').map((row) => all(row, 'th, td').map((cell) => cell.textContent));
    expect(toolRows).toEqual([
      ['Summary', 'Eligible', '', ''],
      ['Rank', 'Not eligible', 'Select comparable categories.', 'Add a category field.'],
      ['Compare', 'Eligible', '', ''],
      [
        'Contribution',
        'Not eligible',
        'Add a complete partition of an additive measure.',
        'Declare partition in the dataset options.',
      ],
    ]);

    const diagnostic = body.querySelector('.fl-diag') as HTMLElement;
    expect(diagnostic.getAttribute('data-severity')).toBe('warning');
    expect(diagnostic.textContent).toContain('Warning');
    expect(diagnostic.textContent).toContain('unknown-option');
    expect(diagnostic.textContent).toContain('Option "colour" is not known.');
    expect(diagnostic.textContent).toContain('/fields/revenue/colour');

    expect(body.querySelector('pre')?.textContent).toBe(makeDeveloper().mappingJson);
    expect(byText(body, 'button', 'Copy mapping')).toBeTruthy();
    expect(byText(body, 'button', 'Reset corrections')).toBeTruthy();
  });

  it('offers Reset corrections only when the session has corrections', () => {
    const { root } = mountOpen(makeState({ developer: makeDeveloper({ hasSessionMapping: false, diagnostics: [] }) }));
    byText(root, 'button', 'Developer details').click();
    expect(maybeByText(root, 'button', 'Reset corrections')).toBeNull();
    expect(maybeByText(root, 'p', 'No diagnostics.')).not.toBeNull();
  });
});

describe('panel: phases', () => {
  it('working shows a quiet status and keeps it out of the way of a fast answer', () => {
    vi.useFakeTimers();
    const { root, controller, liveText } = mountOpen(makeState({ phase: 'working', title: '', scopeLabel: '' }));
    const status = root.querySelector('.fl-working') as HTMLElement;
    expect(status.hidden).toBe(false);
    expect(status.textContent).toBe('Working…');
    expect(root.querySelector('.fl-body')?.getAttribute('aria-busy')).toBe('true');
    expect(liveText()).toBe('');

    // Still working after a moment: now it is announced, once.
    vi.advanceTimersByTime(1000);
    expect(liveText()).toBe('Working…');

    controller.set(makeState());
    expect(status.hidden).toBe(true);
    expect(root.querySelector('.fl-body')?.hasAttribute('aria-busy')).toBe(false);
  });

  it('does not announce working when the answer arrives quickly', () => {
    vi.useFakeTimers();
    const { controller, liveText } = mountOpen();
    controller.patch({ phase: 'working' });
    vi.advanceTimersByTime(100);
    controller.set(makeState({ answer: makeAnswer() }));
    vi.advanceTimersByTime(5000);
    expect(liveText()).toBe('Revenue fell by $15,000 (12.5%) from February to March.');
  });

  it('needs-mapping puts the notice and the field choice before the questions', () => {
    const { root, controller } = mountOpen(
      makeState({
        phase: 'needs-mapping',
        notice: { tone: 'info', message: 'Two fields could be the metric.', hint: 'Choose one to draw a chart.' },
        developer: makeDeveloper({
          fields: [
            makeField({ name: 'order_id', label: 'Order id', role: 'id', hidden: true, editable: false }),
            makeField({ name: 'bookings', label: 'Bookings', role: null, status: 'needs-mapping' }),
            makeField({ name: 'margin', label: 'Margin', role: null, status: 'needs-mapping' }),
          ],
        }),
      }),
    );
    const order = visible(root, '.fl-body > *').map((node) => node.className.replace('fl-section ', ''));
    expect(order.slice(0, 3)).toEqual(['fl-notice', 'fl-mapping', 'fl-suggest']);

    const mapping = root.querySelector('.fl-mapping') as HTMLElement;
    expect(mapping.querySelector('h3')?.textContent).toBe('Choose fields');
    const rows = all<HTMLTableRowElement>(mapping, 'tbody tr');
    // The hidden identifier is not offered to the viewer.
    expect(rows.map((row) => row.querySelector('th span')?.textContent)).toEqual(['Bookings', 'Margin']);
    const select = (rows[1] as HTMLTableRowElement).querySelector('select') as HTMLSelectElement;
    // No role yet: the select shows a prompt, which is not itself a choice.
    expect(select.selectedIndex).toBe(0);
    expect(select.selectedOptions[0]?.textContent).toBe('Choose a role');
    expect(Array.from(select.options).map((option) => option.textContent)).toEqual([
      'Choose a role',
      'Metric',
      'Category',
      'Not used',
    ]);
    expect(Array.from(select.options).map((option) => option.getAttribute('value'))).toEqual([
      '',
      'measure',
      'dimension',
      'ignore',
    ]);
    select.dispatchEvent(new Event('change', { bubbles: true }));
    expect(controller.setFieldRole).not.toHaveBeenCalled();
    choose(select, 'ignore');
    expect(controller.setFieldRole).toHaveBeenCalledWith('margin', 'ignore');
  });

  it('ready leads with the response: the notice, then the checks, the sources and the developer details', () => {
    const { root } = mountOpen(makeState({ notice: { tone: 'info', message: 'Nothing matched.' } }));
    const order = visible(root, '.fl-body > *').map((node) => node.className.replace('fl-section ', ''));
    expect(order).toEqual(['fl-notice', 'fl-suggest', 'fl-evidence', 'fl-dev']);
    // A question that was declined is labelled as that, in words.
    expect(root.querySelector('.fl-notice-label')?.textContent).toBe('Not answered');
  });

  it('puts a notice that qualifies an answer directly above it, labelled as a note', () => {
    const { root } = mountOpen(
      makeState({ answer: makeAnswer(), notice: { tone: 'info', message: 'The data says nothing about promotions.' } }),
    );
    const order = visible(root, '.fl-body > *').map((node) => node.className.replace('fl-section ', ''));
    expect(order).toEqual(['fl-notice', 'fl-answer', 'fl-suggest', 'fl-evidence', 'fl-dev']);
    expect(root.querySelector('.fl-notice-label')?.textContent).toBe('Note');
  });

  it.each(['oversize', 'unavailable'] as const)('%s shows the notice and no question controls', (phase) => {
    const { root } = mountOpen(
      makeState({
        phase,
        suggestions: [{ id: 's1', text: 'One?' }],
        notice: { tone: 'warning', message: 'This view is too large.', hint: 'Choose a smaller slice.' },
        evidence: null,
      }),
    );
    expect((root.querySelector('.fl-notice') as HTMLElement).hidden).toBe(false);
    expect(root.querySelector('.fl-notice')?.textContent).toContain('This view is too large.');
    expect((root.querySelector('.fl-ask') as HTMLElement).closest('[hidden]')).not.toBeNull();
    expect((root.querySelector('.fl-suggest') as HTMLElement).hidden).toBe(true);
    expect((root.querySelector('.fl-evidence') as HTMLElement).hidden).toBe(true);
    expect(visible(root, 'button.fl-suggestion').length).toBe(0);
  });

  it('keeps the settled view on screen while the controller is working', () => {
    const { root, controller } = mountOpen();
    controller.set(
      makeState({
        phase: 'working',
        title: '',
        scopeLabel: '',
        suggestions: [],
        question: { enabled: false, placeholder: '' },
        evidence: null,
        evidenceSummary: '',
        developer: makeDeveloper({ fields: [], tools: [], diagnostics: [], mappingJson: '' }),
      }),
    );
    expect(root.querySelector('h2')?.textContent).toBe('Revenue by month');
    expect(visible(root, 'button.fl-suggestion').length).toBe(3);
    expect(evidenceRows(root).length).toBe(4);
    expect((root.querySelector('#fl-question') as HTMLInputElement).readOnly).toBe(false);

    // The next settled state is drawn as it is.
    controller.set(makeState({ suggestions: [], evidence: makeEvidence(2) }));
    expect(visible(root, 'button.fl-suggestion').length).toBe(0);
    expect(evidenceRows(root).length).toBe(2);
  });
});

describe('panel: actions', () => {
  it('chooses a suggestion', () => {
    const { root, controller } = mountOpen();
    byText(root, 'button', 'What is the total revenue?').click();
    expect(controller.chooseSuggestion).toHaveBeenCalledTimes(1);
    expect(controller.chooseSuggestion).toHaveBeenCalledWith('s2');
  });

  it('asks the typed question, trimmed, and ignores an empty one', () => {
    const { root, controller } = mountOpen();
    const input = root.querySelector('#fl-question') as HTMLInputElement;
    const ask = byText(root, 'button', 'Ask');
    ask.click();
    expect(controller.ask).not.toHaveBeenCalled();
    input.value = '  Which month was highest?  ';
    ask.click();
    expect(controller.ask).toHaveBeenCalledTimes(1);
    expect(controller.ask).toHaveBeenCalledWith('Which month was highest?');
    // The question stays in the field so it can be refined.
    expect(input.value).toBe('  Which month was highest?  ');
  });

  it('asks on Enter through the form', () => {
    const { root, controller } = mountOpen();
    const input = root.querySelector('#fl-question') as HTMLInputElement;
    input.value = 'Did revenue fall?';
    const submit = new Event('submit', { bubbles: true, cancelable: true });
    (root.querySelector('form') as HTMLFormElement).dispatchEvent(submit);
    expect(submit.defaultPrevented).toBe(true);
    expect(controller.ask).toHaveBeenCalledWith('Did revenue fall?');
  });

  it('runs a notice action', () => {
    const { root, controller } = mountOpen(
      makeState({ notice: { tone: 'info', message: 'Try this.', actions: [{ id: 'suggest:s1', label: 'Compare' }] } }),
    );
    byText(root, 'button', 'Compare').click();
    expect(controller.runNoticeAction).toHaveBeenCalledWith('suggest:s1');
  });

  it('Show work toggles the steps and the operands table', () => {
    const { root } = mountOpen(makeState({ answer: makeAnswer() }));
    const toggle = byText(root, 'button', 'Show work');
    const work = root.getElementById(toggle.getAttribute('aria-controls') ?? '') as HTMLElement;
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect(work.hidden).toBe(true);

    toggle.click();
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    expect(work.hidden).toBe(false);
    const steps = all(work, '.fl-step').map((step) => all(step, 'span').map((part) => part.textContent));
    expect(steps).toEqual([
      ['Change', '105,000 - 120,000 = -15,000', '-$15,000'],
      ['Relative change', '-15,000 / 120,000 = -0.125', '-12.5%'],
    ]);
    const operands = work.querySelector('table') as HTMLTableElement;
    expect(operands.caption?.textContent).toContain('Values used');
    expect(all(operands, 'tbody tr').length).toBe(2);
    expect(all(operands, 'thead th').map((node) => node.textContent)).toEqual(['Month', 'Revenue', 'Source']);

    toggle.click();
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect(work.hidden).toBe(true);
  });

  it('Copy brief writes the brief to the clipboard, reports it and confirms', async () => {
    const write = stubClipboard(() => Promise.resolve());
    const { root, controller, liveText } = mountOpen(makeState({ answer: makeAnswer() }));
    byText(root, 'button', 'Copy brief').click();
    // The write starts inside the click handler.
    expect(write).toHaveBeenCalledTimes(1);
    expect(write).toHaveBeenCalledWith(makeAnswer().brief);
    await settle();
    expect(controller.didCopy).toHaveBeenCalledTimes(1);
    expect(controller.didCopy).toHaveBeenCalledWith('brief');
    expect(root.querySelector('.fl-answer .fl-status')?.textContent).toBe('Brief copied.');
    expect(liveText()).toBe('Brief copied.');
  });

  it('clears the copy confirmation after a few seconds', async () => {
    vi.useFakeTimers();
    stubClipboard(() => Promise.resolve());
    const { root } = mountOpen(makeState({ answer: makeAnswer() }));
    byText(root, 'button', 'Copy brief').click();
    await settle();
    expect(root.querySelector('.fl-answer .fl-status')?.textContent).toBe('Brief copied.');
    vi.advanceTimersByTime(5000);
    expect(root.querySelector('.fl-answer .fl-status')?.textContent).toBe('');
  });

  it('falls back to execCommand when the clipboard API refuses', async () => {
    stubClipboard(() => Promise.reject(new Error('denied')));
    let copied = '';
    const exec = vi.fn((command: string) => {
      const active = (panels[0] as Panel).element.shadowRoot?.activeElement as HTMLTextAreaElement | null;
      copied = active?.value ?? '';
      return command === 'copy';
    });
    Object.defineProperty(document, 'execCommand', { configurable: true, value: exec });
    const { root, controller } = mountOpen(makeState({ answer: makeAnswer() }));
    const button = byText(root, 'button', 'Copy brief');
    button.focus();
    button.click();
    await settle();
    expect(exec).toHaveBeenCalledWith('copy');
    expect(copied).toBe(makeAnswer().brief);
    expect(controller.didCopy).toHaveBeenCalledWith('brief');
    // The temporary textarea is gone and focus is back on the button.
    expect(root.querySelector('textarea')).toBeNull();
    expect(root.activeElement).toBe(button);
  });

  it('falls back to execCommand when there is no clipboard API', async () => {
    const exec = vi.fn(() => true);
    Object.defineProperty(document, 'execCommand', { configurable: true, value: exec });
    const { root, controller } = mountOpen(makeState({ answer: makeAnswer() }));
    byText(root, 'button', 'Copy brief').click();
    await settle();
    expect(exec).toHaveBeenCalledWith('copy');
    expect(controller.didCopy).toHaveBeenCalledWith('brief');
  });

  it('says so when copying fails, and does not report a copy', async () => {
    stubClipboard(() => Promise.reject(new Error('denied')));
    const { root, controller, liveText } = mountOpen(makeState({ answer: makeAnswer() }));
    byText(root, 'button', 'Copy brief').click();
    await settle();
    expect(controller.didCopy).not.toHaveBeenCalled();
    expect(root.querySelector('.fl-answer .fl-status')?.textContent).toContain('Copy failed.');
    expect(liveText()).toContain('Copy failed.');
  });

  it('Change selection reveals labelled selects and forwards a change', () => {
    const { root, controller } = mountOpen(makeState({ answer: makeAnswer() }));
    const toggle = byText(root, 'button', 'Change selection');
    const region = root.getElementById(toggle.getAttribute('aria-controls') ?? '') as HTMLElement;
    expect(region.hidden).toBe(true);
    toggle.click();
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    expect(region.hidden).toBe(false);
    const select = region.querySelector('select') as HTMLSelectElement;
    expect((region.querySelector(`label[for="${select.id}"]`) as HTMLElement).textContent).toBe('Current period');
    expect(select.value).toBe('2026-03');
    expect(Array.from(select.options).map((option) => option.textContent)).toEqual(['February 2026', 'March 2026']);
    choose(select, '2026-02');
    expect(controller.changeSelection).toHaveBeenCalledTimes(1);
    expect(controller.changeSelection).toHaveBeenCalledWith('current', '2026-02');
  });

  it('hides Change selection when there is nothing to change', () => {
    const { root } = mountOpen(makeState({ answer: makeAnswer({ selection: [] }) }));
    expect(maybeByText(root, 'button', 'Change selection')).toBeNull();
    expect(maybeByText(root, 'button', 'Show work')).not.toBeNull();
  });

  it('sets a field role from developer details', () => {
    const { root, controller } = mountOpen();
    byText(root, 'button', 'Developer details').click();
    const select = root.querySelector('#fl-developer select:not([hidden])') as HTMLSelectElement;
    choose(select, 'dimension');
    expect(controller.setFieldRole).toHaveBeenCalledTimes(1);
    expect(controller.setFieldRole).toHaveBeenCalledWith('revenue', 'dimension');
  });

  it('Copy mapping copies the JSON and reports it', async () => {
    const write = stubClipboard(() => Promise.resolve());
    const { root, controller, liveText } = mountOpen();
    byText(root, 'button', 'Developer details').click();
    byText(root, 'button', 'Copy mapping').click();
    expect(write).toHaveBeenCalledWith(makeDeveloper().mappingJson);
    await settle();
    expect(controller.didCopy).toHaveBeenCalledWith('mapping');
    expect(liveText()).toBe('Mapping copied.');
  });

  it('Reset corrections resets the session mapping', () => {
    const { root, controller } = mountOpen();
    byText(root, 'button', 'Developer details').click();
    byText(root, 'button', 'Reset corrections').click();
    expect(controller.resetMapping).toHaveBeenCalledTimes(1);
  });

  it('highlights the source of a hovered evidence row and clears it on leaving', () => {
    const { root, controller } = mountOpen();
    const rows = evidenceRows(root);
    hover((rows[2] as HTMLElement).querySelector('td') as HTMLElement);
    expect(controller.highlight).toHaveBeenLastCalledWith(rowRef(2));
    hover(rows[3] as HTMLElement);
    expect(controller.highlight).toHaveBeenLastCalledWith(rowRef(3));
    unhover(rows[3] as HTMLElement);
    expect(controller.highlight).toHaveBeenLastCalledWith(null);
    expect(controller.highlight).toHaveBeenCalledTimes(3);
  });

  it('highlights the source of a focused evidence row and clears it on blur', () => {
    const { root, controller } = mountOpen();
    const rows = evidenceRows(root);
    (rows[1] as HTMLElement).focus();
    expect(controller.highlight).toHaveBeenLastCalledWith(rowRef(1));
    byText(root, 'button', 'Ask').focus();
    expect(controller.highlight).toHaveBeenLastCalledWith(null);
  });

  it('highlights operand rows while the work is shown', () => {
    const { root, controller } = mountOpen(makeState({ answer: makeAnswer() }));
    byText(root, 'button', 'Show work').click();
    const rows = all<HTMLTableRowElement>(root, '#fl-work tbody tr');
    hover(rows[1] as HTMLElement);
    expect(controller.highlight).toHaveBeenLastCalledWith(rowRef(2));
    unhover(rows[1] as HTMLElement);
    expect(controller.highlight).toHaveBeenLastCalledWith(null);
  });

  it('clears a highlight when the panel closes', () => {
    const { root, controller, panel } = mountOpen();
    hover(evidenceRows(root)[0] as HTMLElement);
    panel.close();
    expect(controller.highlight).toHaveBeenLastCalledWith(null);
  });

  it('does not highlight a row that has no source reference', () => {
    const evidence = makeEvidence(2);
    evidence.rows[0] = { ...(evidence.rows[0] as (typeof evidence.rows)[number]), ref: null };
    const { root, controller } = mountOpen(makeState({ evidence }));
    hover(evidenceRows(root)[0] as HTMLElement);
    expect(controller.highlight).not.toHaveBeenCalled();
  });
});

describe('panel: keyboard and focus', () => {
  it('moves focus into the panel on open and back to the trigger on close', () => {
    const { panel, root, dialog, onClose } = mount();
    trigger.focus();
    expect(document.activeElement).toBe(trigger);
    panel.open(trigger);
    expect(document.activeElement).toBe(panel.element);
    expect(root.activeElement).toBe(dialog);
    panel.close();
    expect(panel.isOpen()).toBe(false);
    expect(dialog.hidden).toBe(true);
    expect(document.activeElement).toBe(trigger);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('returns focus to the trigger from the Close button', () => {
    const { panel, root, onClose } = mountOpen();
    byText(root, 'button', 'Close').click();
    expect(panel.isOpen()).toBe(false);
    expect(document.activeElement).toBe(trigger);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('without a trigger, returns focus to whatever had it', () => {
    const other = document.createElement('button');
    document.body.append(other);
    other.focus();
    const { panel } = mount();
    panel.open();
    expect(document.activeElement).toBe(panel.element);
    panel.close();
    expect(document.activeElement).toBe(other);
  });

  it('does not pull focus back when it is closed from outside while focus is elsewhere', () => {
    const other = document.createElement('input');
    document.body.append(other);
    const { panel } = mountOpen();
    other.focus();
    panel.close();
    expect(document.activeElement).toBe(other);
  });

  it('closes on Escape only while focus is inside the panel', () => {
    const { panel, root, onClose } = mountOpen();
    // From the page: the panel does not listen there.
    press(document.body, 'Escape');
    press(trigger, 'Escape');
    expect(panel.isOpen()).toBe(true);

    const input = root.querySelector('#fl-question') as HTMLInputElement;
    input.focus();
    const event = press(input, 'Escape');
    expect(panel.isOpen()).toBe(false);
    expect(event.defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(trigger);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('handles no key other than Escape, and adds no key listener outside the panel', () => {
    const documentKeys = vi.spyOn(document, 'addEventListener');
    const windowKeys = vi.spyOn(document.defaultView as Window, 'addEventListener');
    const { panel, root } = mountOpen();
    const input = root.querySelector('#fl-question') as HTMLInputElement;
    for (const key of ['a', '/', '?', 'Enter', ' ', 'ArrowDown', 'k']) {
      const event = press(input, key);
      expect(event.defaultPrevented).toBe(false);
    }
    expect(panel.isOpen()).toBe(true);
    const keyTypes = [...documentKeys.mock.calls, ...windowKeys.mock.calls].map((call) => call[0]);
    expect(keyTypes.filter((type) => String(type).startsWith('key'))).toEqual([]);
  });

  it('keeps typed keys in the question field from reaching page shortcuts', () => {
    const { root } = mountOpen();
    const seen: string[] = [];
    const onKey = (event: Event): void => {
      seen.push(`${event.type}:${(event as KeyboardEvent).key}`);
    };
    for (const type of ['keydown', 'keypress', 'keyup']) document.addEventListener(type, onKey);
    const input = root.querySelector('#fl-question') as HTMLInputElement;
    const key = (target: Element, type: string, init: KeyboardEventInit): void => {
      target.dispatchEvent(new KeyboardEvent(type, { bubbles: true, cancelable: true, composed: true, ...init }));
    };

    // Plain typing does not leave the panel.
    for (const type of ['keydown', 'keypress', 'keyup']) key(input, type, { key: '/' });
    key(input, 'keydown', { key: 's' });
    key(input, 'keydown', { key: 'Enter' });
    expect(seen).toEqual([]);

    // Chords, Tab and keys pressed on buttons still reach the page.
    key(input, 'keydown', { key: 'k', metaKey: true });
    key(input, 'keydown', { key: 'p', ctrlKey: true });
    key(input, 'keydown', { key: 'Tab' });
    key(byText(root, 'button', 'Ask'), 'keydown', { key: 's' });
    expect(seen).toEqual(['keydown:k', 'keydown:p', 'keydown:Tab', 'keydown:s']);
    for (const type of ['keydown', 'keypress', 'keyup']) document.removeEventListener(type, onKey);
  });

  it('leaves Escape alone during text composition', () => {
    const { panel, root } = mountOpen();
    const input = root.querySelector('#fl-question') as HTMLInputElement;
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true, isComposing: true }));
    expect(panel.isOpen()).toBe(true);
  });

  it('every action is a native control, and disclosures expose aria-expanded', () => {
    const { root } = mountOpen(makeState({ answer: makeAnswer() }));
    for (const label of ['Show work', 'Change selection', 'Developer details']) {
      const toggle = byText(root, 'button', label);
      expect(toggle.getAttribute('aria-expanded')).toBe('false');
      expect(root.getElementById(toggle.getAttribute('aria-controls') ?? '')).not.toBeNull();
    }
    // Nothing clickable is a div or span: every listener target is a button, input or select.
    expect(all(root, '[onclick], [role="button"]').length).toBe(0);
    expect(all(root, 'button').every((node) => node.hasAttribute('type'))).toBe(true);
  });

  it('gives evidence rows one tab stop and moves between rows with the arrow keys', () => {
    const { root, controller } = mountOpen();
    const rows = evidenceRows(root);
    expect(rows.map((row) => row.tabIndex)).toEqual([0, -1, -1, -1]);
    (rows[0] as HTMLElement).focus();
    const down = press(rows[0] as HTMLElement, 'ArrowDown');
    expect(down.defaultPrevented).toBe(true);
    expect(root.activeElement).toBe(rows[1]);
    expect(rows.map((row) => row.tabIndex)).toEqual([-1, 0, -1, -1]);
    expect(controller.highlight).toHaveBeenLastCalledWith(rowRef(1));
    press(rows[1] as HTMLElement, 'End');
    expect(root.activeElement).toBe(rows[3]);
    press(rows[3] as HTMLElement, 'Home');
    expect(root.activeElement).toBe(rows[0]);
    press(rows[0] as HTMLElement, 'ArrowUp');
    expect(root.activeElement).toBe(rows[0]);
  });
});

describe('panel: announcements', () => {
  it('announces a completed answer once per answer id', () => {
    const { controller, root, liveText } = mountOpen();
    const live = root.querySelector('.fl-investigation > [role="status"]') as HTMLElement;
    expect(live.getAttribute('aria-live')).toBe('polite');
    expect(liveText()).toBe('');

    controller.patch({ answer: makeAnswer() });
    expect(liveText()).toBe('Revenue fell by $15,000 (12.5%) from February to March.');
    const announced = live.firstChild;

    // Redraws of the same answer do not announce again.
    controller.patch({ revision: 2 });
    controller.patch({ evidenceSummary: '4 values, 1 missing' });
    controller.patch({ answer: makeAnswer() });
    expect(live.firstChild).toBe(announced);

    controller.patch({ answer: makeAnswer({ id: 'answer-2', headline: 'Revenue rose by $5,000.' }) });
    expect(liveText()).toBe('Revenue rose by $5,000.');
    expect(live.firstChild).not.toBe(announced);
  });

  it('announces a new answer even when its text repeats the last one', () => {
    const { controller, root } = mountOpen();
    const live = root.querySelector('.fl-investigation > [role="status"]') as HTMLElement;
    controller.patch({ answer: makeAnswer() });
    const first = live.firstChild;
    controller.patch({ answer: makeAnswer({ id: 'answer-2' }) });
    expect(live.firstChild).not.toBe(first);
    expect(live.textContent).toBe(makeAnswer().headline);
  });

  it('does not announce an answer that was already there when the panel opened', () => {
    const { controller, liveText } = mountOpen(makeState({ answer: makeAnswer() }));
    expect(liveText()).toBe('');
    controller.patch({ revision: 2 });
    expect(liveText()).toBe('');
  });

  it('waits for the controller to settle before announcing', () => {
    const { controller, liveText } = mountOpen();
    controller.patch({ phase: 'working', answer: makeAnswer() });
    expect(liveText()).toBe('');
    controller.patch({ phase: 'ready', answer: makeAnswer() });
    expect(liveText()).toBe(makeAnswer().headline);
  });

  it('announces a new notice', () => {
    const { controller, liveText } = mountOpen();
    controller.patch({ notice: { tone: 'info', message: 'Forecasts are not supported.', hint: 'Try a comparison.' } });
    expect(liveText()).toBe('Forecasts are not supported. Try a comparison.');
  });
});

describe('panel: an expired answer', () => {
  it('says the data changed, offers Run again, and makes work and copy unavailable', async () => {
    const write = stubClipboard(() => Promise.resolve());
    const { root, controller, liveText } = mountOpen(makeState({ answer: makeAnswer() }));
    byText(root, 'button', 'Show work').click();
    expect((root.querySelector('#fl-work') as HTMLElement).hidden).toBe(false);

    controller.patch({ answer: makeAnswer({ expired: true, selection: [] }) });

    const answer = root.querySelector('.fl-answer') as HTMLElement;
    expect(answer.getAttribute('data-expired')).toBe('true');
    expect(answer.textContent).toContain('The data changed, so this answer no longer applies.');
    expect(liveText()).toBe('The data changed, so this answer no longer applies.');

    const work = byText(root, 'button', 'Show work');
    const copy = byText(root, 'button', 'Copy brief');
    expect(work.getAttribute('aria-disabled')).toBe('true');
    expect(copy.getAttribute('aria-disabled')).toBe('true');
    expect(work.getAttribute('aria-describedby')).toBe('fl-expired-text');
    // The open work closes and cannot be opened.
    expect(work.getAttribute('aria-expanded')).toBe('false');
    expect((root.querySelector('#fl-work') as HTMLElement).hidden).toBe(true);
    work.click();
    expect((root.querySelector('#fl-work') as HTMLElement).hidden).toBe(true);
    // Nothing is copied.
    copy.click();
    await settle();
    expect(write).not.toHaveBeenCalled();
    expect(controller.didCopy).not.toHaveBeenCalled();

    byText(root, 'button', 'Run again').click();
    expect(controller.rerun).toHaveBeenCalledTimes(1);
  });

  it('checks the live state at the moment of copying, not the last drawing', async () => {
    const write = stubClipboard(() => Promise.resolve());
    const state = makeState({ answer: makeAnswer() });
    const { root, controller } = mountOpen(state);
    // The data changes and the controller has not notified yet.
    vi.spyOn(controller, 'getState').mockReturnValue({ ...state, answer: makeAnswer({ expired: true }) });
    byText(root, 'button', 'Copy brief').click();
    await settle();
    expect(write).not.toHaveBeenCalled();
  });

  it('highlights nothing until the answer has been run again', () => {
    const { root, controller } = mountOpen(makeState({ answer: makeAnswer() }));
    hover(evidenceRows(root)[0] as HTMLElement);
    expect(controller.highlight).toHaveBeenLastCalledWith(rowRef(0));

    // Expiry clears the highlight that was showing.
    controller.patch({ answer: makeAnswer({ expired: true }) });
    expect(controller.highlight).toHaveBeenLastCalledWith(null);
    const calls = vi.mocked(controller.highlight).mock.calls.length;
    hover(evidenceRows(root)[1] as HTMLElement);
    (evidenceRows(root)[2] as HTMLElement).focus();
    expect(vi.mocked(controller.highlight).mock.calls.length).toBe(calls);

    // Run again: a fresh answer, and highlighting works again.
    controller.patch({ answer: makeAnswer({ id: 'answer-2' }) });
    hover(evidenceRows(root)[3] as HTMLElement);
    expect(controller.highlight).toHaveBeenLastCalledWith(rowRef(3));
  });

  it('highlights nothing while the data is being read again', () => {
    const { root, controller } = mountOpen();
    controller.patch({ phase: 'working' });
    hover(evidenceRows(root)[0] as HTMLElement);
    expect(controller.highlight).not.toHaveBeenCalled();
  });

  it('hides Run again and restores the actions once the answer is current', () => {
    const { root, controller, liveText } = mountOpen(makeState({ answer: makeAnswer({ expired: true }) }));
    expect(maybeByText(root, 'button', 'Run again')).not.toBeNull();
    controller.patch({ answer: makeAnswer({ id: 'answer-2', headline: 'Revenue rose.' }) });
    expect(maybeByText(root, 'button', 'Run again')).toBeNull();
    expect(byText(root, 'button', 'Show work').hasAttribute('aria-disabled')).toBe(false);
    expect(byText(root, 'button', 'Copy brief').hasAttribute('aria-disabled')).toBe(false);
    expect(liveText()).toBe('Revenue rose.');
  });
});

describe('panel: evidence paging', () => {
  const total = EVIDENCE_PAGE_SIZE * 4 + 40;

  it('pages source values in groups of 50 with a status and Previous/Next', () => {
    const { root } = mountOpen(makeState({ evidence: makeEvidence(total), evidenceSummary: `${total} values` }));
    openSources(root);
    const pager = root.querySelector('.fl-evidence .fl-pager') as HTMLElement;
    const status = pager.querySelector('.fl-pager-status') as HTMLElement;
    const previous = byText(pager, 'button', 'Previous');
    const next = byText(pager, 'button', 'Next');
    expect(pager.hidden).toBe(false);
    expect(EVIDENCE_PAGE_SIZE).toBe(50);
    expect(evidenceRows(root).length).toBe(50);
    expect(status.textContent).toBe('Rows 1–50 of 240');
    expect(previous.getAttribute('aria-disabled')).toBe('true');
    expect(next.hasAttribute('aria-disabled')).toBe(false);

    next.click();
    expect(status.textContent).toBe('Rows 51–100 of 240');
    expect(evidenceRows(root)[0]?.querySelector('th')?.textContent).toBe('Period 51');
    expect(previous.hasAttribute('aria-disabled')).toBe(false);
    // The page change is announced.
    expect(root.querySelector('.fl-evidence [role="status"]')?.textContent).toBe('Rows 51–100 of 240');

    next.click();
    next.click();
    next.click();
    expect(status.textContent).toBe('Rows 201–240 of 240');
    expect(evidenceRows(root).length).toBe(40);
    expect(next.getAttribute('aria-disabled')).toBe('true');
    // Next at the end does nothing.
    next.click();
    expect(status.textContent).toBe('Rows 201–240 of 240');

    previous.click();
    expect(status.textContent).toBe('Rows 151–200 of 240');
  });

  it('keeps every row reachable by keyboard: the arrow keys cross page boundaries', () => {
    const { root } = mountOpen(makeState({ evidence: makeEvidence(total) }));
    const last = evidenceRows(root)[49] as HTMLElement;
    last.focus();
    press(last, 'ArrowDown');
    expect(root.querySelector('.fl-evidence .fl-pager-status')?.textContent).toBe('Rows 51–100 of 240');
    expect(root.activeElement).toBe(evidenceRows(root)[0]);
    expect((root.activeElement as HTMLElement).querySelector('th')?.textContent).toBe('Period 51');

    press(root.activeElement as HTMLElement, 'ArrowUp');
    expect(root.querySelector('.fl-evidence .fl-pager-status')?.textContent).toBe('Rows 1–50 of 240');
    expect((root.activeElement as HTMLElement).querySelector('th')?.textContent).toBe('Period 50');
  });

  it('clamps the page when the data shrinks', () => {
    const { root, controller } = mountOpen(makeState({ evidence: makeEvidence(total) }));
    openSources(root);
    const next = byText(root, '.fl-evidence button', 'Next');
    next.click();
    next.click();
    next.click();
    controller.patch({ evidence: makeEvidence(60) });
    expect(root.querySelector('.fl-evidence .fl-pager-status')?.textContent).toBe('Rows 51–60 of 60');
    controller.patch({ evidence: makeEvidence(10) });
    expect(evidenceRows(root).length).toBe(10);
    expect((root.querySelector('.fl-evidence .fl-pager') as HTMLElement).hidden).toBe(true);
  });
});

describe('panel: redraws keep the viewer in place', () => {
  it('keeps the typed question, its caret and its focus', () => {
    const { root, controller } = mountOpen();
    const input = root.querySelector('#fl-question') as HTMLInputElement;
    input.focus();
    input.value = 'How much did rev';
    input.setSelectionRange(4, 8);

    controller.patch({ revision: 2, suggestions: [{ id: 's9', text: 'Something else?' }] });
    controller.patch({ answer: makeAnswer(), notice: { tone: 'info', message: 'Note.' } });
    controller.patch({ phase: 'working', question: { enabled: false, placeholder: '' } });
    controller.patch({ phase: 'ready', question: { enabled: true, placeholder: 'Ask again' } });

    expect(root.querySelector('#fl-question')).toBe(input);
    expect(input.value).toBe('How much did rev');
    expect([input.selectionStart, input.selectionEnd]).toEqual([4, 8]);
    expect(root.activeElement).toBe(input);
    expect(input.placeholder).toBe('Ask again');
  });

  it('keeps the field, its text and its focus when questions are switched off under it', () => {
    const { root, controller } = mountOpen();
    const input = root.querySelector('#fl-question') as HTMLInputElement;
    input.focus();
    input.value = 'Half a quest';
    controller.patch({ question: { enabled: false, placeholder: 'Nothing to ask' } });
    expect(input.getAttribute('aria-disabled')).toBe('true');
    expect(root.activeElement).toBe(input);
    expect(input.value).toBe('Half a quest');
  });

  it('keeps open disclosures open', () => {
    const { root, controller } = mountOpen(makeState({ answer: makeAnswer() }));
    byText(root, 'button', 'Show work').click();
    byText(root, 'button', 'Change selection').click();
    byText(root, 'button', 'Developer details').click();

    controller.patch({ revision: 2 });
    controller.patch({ answer: makeAnswer({ id: 'answer-2', headline: 'Changed.' }) });
    controller.patch({ evidence: makeEvidence(7) });

    for (const label of ['Show work', 'Change selection', 'Developer details']) {
      const toggle = byText(root, 'button', label);
      expect(toggle.getAttribute('aria-expanded')).toBe('true');
      expect((root.getElementById(toggle.getAttribute('aria-controls') ?? '') as HTMLElement).hidden).toBe(false);
    }
    expect(all(root, '#fl-work .fl-step').length).toBe(2);
  });

  it('keeps the evidence page', () => {
    const { root, controller } = mountOpen(makeState({ evidence: makeEvidence(240) }));
    openSources(root);
    byText(root, '.fl-evidence button', 'Next').click();
    byText(root, '.fl-evidence button', 'Next').click();
    expect(root.querySelector('.fl-evidence .fl-pager-status')?.textContent).toBe('Rows 101–150 of 240');

    controller.patch({ answer: makeAnswer() });
    controller.patch({ phase: 'working', evidence: null });
    controller.patch({ phase: 'ready', evidence: makeEvidence(240, 2), revision: 2 });

    expect(root.querySelector('.fl-evidence .fl-pager-status')?.textContent).toBe('Rows 101–150 of 240');
    expect(evidenceRows(root)[0]?.querySelector('th')?.textContent).toBe('Period 101');
  });

  it('keeps focus on the control that had it, without recreating it', () => {
    const { root, controller } = mountOpen(makeState({ answer: makeAnswer() }));
    const suggestion = byText(root, 'button', 'What is the total revenue?');
    suggestion.focus();
    controller.patch({ answer: makeAnswer({ id: 'answer-2' }), revision: 2 });
    expect(root.activeElement).toBe(suggestion);
    expect(byText(root, 'button', 'What is the total revenue?')).toBe(suggestion);

    const next = byText(root, 'button', 'Show work');
    next.focus();
    controller.patch({ answer: makeAnswer({ id: 'answer-3', expired: true }) });
    // Unavailable, but still the focused control.
    expect(root.activeElement).toBe(next);
  });

  it('keeps focus on a selection control while the answer is recomputed', () => {
    const { root, controller } = mountOpen(makeState({ answer: makeAnswer() }));
    byText(root, 'button', 'Change selection').click();
    const select = root.querySelector('#fl-selection select') as HTMLSelectElement;
    select.focus();
    choose(select, '2026-02');

    // The controller is still working: the viewer's choice is not flicked back.
    controller.patch({ phase: 'working' });
    expect(select.value).toBe('2026-02');

    const selection = makeAnswer().selection.map((control) => ({ ...control, value: '2026-02' }));
    controller.patch({ phase: 'ready', answer: makeAnswer({ id: 'answer-2', selection }) });
    expect(root.querySelector('#fl-selection select')).toBe(select);
    expect(root.activeElement).toBe(select);
    expect(select.value).toBe('2026-02');
  });

  it('shows what the state says once the controller settles, even if it refused the choice', () => {
    const { root, controller } = mountOpen(makeState({ answer: makeAnswer() }));
    byText(root, 'button', 'Change selection').click();
    const select = root.querySelector('#fl-selection select') as HTMLSelectElement;
    choose(select, '2026-02');
    controller.patch({ revision: 2 });
    expect(select.value).toBe('2026-03');
  });

  it('keeps focus on a focused evidence row', () => {
    const { root, controller } = mountOpen();
    const row = evidenceRows(root)[2] as HTMLElement;
    row.focus();
    controller.patch({ answer: makeAnswer() });
    expect(root.activeElement).toBe(row);
    expect(evidenceRows(root)[2]).toBe(row);
  });

  it('moves focus to the enclosing section when the focused control goes away', () => {
    const { root, controller, dialog } = mountOpen(makeState({ answer: makeAnswer({ expired: true }) }));
    const rerun = byText(root, 'button', 'Run again');
    rerun.focus();
    controller.patch({ answer: makeAnswer({ id: 'answer-2' }) });
    expect(root.activeElement).toBe(root.querySelector('.fl-answer'));

    // An action that makes its own section go away lands on the answer it produced.
    controller.patch({ notice: { tone: 'info', message: 'Try this.', actions: [{ id: 'a', label: 'Compare' }] } });
    byText(root, 'button', 'Compare').focus();
    controller.patch({ notice: null, answer: makeAnswer({ id: 'answer-3' }) });
    expect(root.activeElement).toBe(root.querySelector('.fl-answer'));

    // And on the panel itself when there is nothing nearer. Focus never leaves the panel.
    const copy = byText(root, 'button', 'Copy brief');
    copy.focus();
    controller.patch({ answer: null });
    expect(root.activeElement).toBe(dialog);
  });

  it('survives a controller that changes state from inside a redraw', () => {
    const { root, controller } = mountOpen();
    hover(evidenceRows(root)[0] as HTMLElement);
    vi.mocked(controller.highlight).mockImplementation(() => {
      controller.patch({ scopeLabel: 'Changed from inside' });
    });
    controller.patch({ answer: makeAnswer({ expired: true }) });
    expect(root.querySelector('#fl-scope')?.textContent).toBe('Changed from inside');
    expect(root.querySelector('.fl-answer')?.getAttribute('data-expired')).toBe('true');
  });
});

describe('panel: customer strings are text, never markup', () => {
  const payload = '<img src=x onerror="window.__lensXss = 1"><script>window.__lensXss = 1</script><b>bold</b>';

  it('shows HTML in every customer-supplied string literally', () => {
    const evidence = makeEvidence(1);
    evidence.caption = payload;
    evidence.columns = [{ key: payload, label: payload, numeric: false }];
    evidence.rows = [{ id: payload, cells: { [payload]: payload }, source: payload, ref: null }];
    const { root } = mountOpen(
      makeState({
        title: payload,
        scopeLabel: payload,
        suggestions: [{ id: payload, text: payload }],
        question: { enabled: true, placeholder: payload },
        notice: { tone: 'info', message: payload, hint: payload, actions: [{ id: payload, label: payload }] },
        answer: makeAnswer({
          question: payload,
          headline: payload,
          scope: [{ label: payload, value: payload }],
          notes: [payload],
          work: [{ label: payload, expression: payload, result: payload }],
          operands: evidence,
          brief: payload,
          selection: [{ id: payload, label: payload, value: payload, options: [{ value: payload, label: payload }] }],
        }),
        evidence,
        evidenceSummary: payload,
        developer: makeDeveloper({
          fields: [makeField({ name: payload, label: `${payload} label`, evidence: [payload] })],
          tools: [{ tool: 'rank', eligible: false, reason: payload, hint: payload }],
          diagnostics: [{ code: payload, severity: 'error', message: payload, path: payload, field: payload }],
          mappingJson: payload,
        }),
      }),
    );
    byText(root, 'button', 'Show work').click();
    byText(root, 'button', 'Change selection').click();
    byText(root, 'button', 'Developer details').click();
    openSources(root);

    expect(root.querySelector('img, script, b, iframe, object, embed, link')).toBeNull();
    expect(all(root, '*').some((node) => Array.from(node.attributes).some((attr) => attr.name.startsWith('on')))).toBe(
      false,
    );
    expect((globalThis as Record<string, unknown>).__lensXss).toBeUndefined();

    expect(root.querySelector('h2')?.textContent).toBe(payload);
    expect(root.querySelector('#fl-scope')?.textContent).toBe(payload);
    expect(root.querySelector('button.fl-suggestion')?.textContent).toBe(payload);
    expect((root.querySelector('#fl-question') as HTMLInputElement).placeholder).toBe(payload);
    expect(root.querySelector('.fl-notice')?.textContent).toContain(payload);
    expect(root.querySelector('.fl-headline')?.textContent).toBe(payload);
    expect(root.querySelector('.fl-step-label')?.textContent).toBe(payload);
    expect(root.querySelector('.fl-evidence caption')?.textContent).toContain(payload);
    expect(root.querySelector('.fl-evidence tbody th')?.textContent).toBe(payload);
    expect(root.querySelector('#fl-selection option')?.textContent).toBe(payload);
    expect(root.querySelector('pre')?.textContent).toBe(payload);
    expect(root.querySelector('.fl-diag code')?.textContent).toBe(payload);
  });

  it('never uses innerHTML, inline handlers or style attributes', () => {
    const { root } = mountOpen(makeState({ answer: makeAnswer() }));
    byText(root, 'button', 'Show work').click();
    byText(root, 'button', 'Developer details').click();
    expect(all(root, '[style]').length).toBe(0);
  });
});

describe('panel: theme', () => {
  function themeOf(root: ShadowRoot): string | null {
    return (root.querySelector('.fl-root') as HTMLElement).getAttribute('data-theme');
  }

  function stubMatchMedia(dark: boolean) {
    const query = { matches: dark, addEventListener: vi.fn(), removeEventListener: vi.fn() };
    Object.defineProperty(document.defaultView, 'matchMedia', { configurable: true, value: vi.fn(() => query) });
    return query;
  }

  it('is light by default', () => {
    const { root } = mountOpen();
    expect(themeOf(root)).toBe('light');
  });

  it('follows prefers-color-scheme when the host allows both schemes, and a change of it while open', () => {
    const query = stubMatchMedia(true);
    document.documentElement.style.setProperty('color-scheme', 'light dark');
    const { root } = mountOpen();
    expect(themeOf(root)).toBe('dark');
    query.matches = false;
    const listener = query.addEventListener.mock.calls[0]?.[1] as () => void;
    listener();
    expect(themeOf(root)).toBe('light');
  });

  it('does not go dark on a page that stays light, whatever the system setting', () => {
    stubMatchMedia(true);
    const { root } = mountOpen();
    expect(themeOf(root)).toBe('light');
  });

  it('reads the surface the host actually paints', async () => {
    stubMatchMedia(false);
    const { root, panel } = mount();
    document.body.style.setProperty('background-color', 'rgb(17, 19, 24)');
    panel.open(trigger);
    expect(themeOf(root)).toBe('dark');
    document.body.style.setProperty('background-color', 'rgb(250, 250, 250)');
    await settle();
    expect(themeOf(root)).toBe('light');
    // A see-through layer does not count: the page behind it does.
    document.body.style.setProperty('background-color', 'rgba(0, 0, 0, 0.05)');
    await settle();
    expect(themeOf(root)).toBe('light');
    document.body.removeAttribute('style');
  });

  it('takes the theme of the surface it was opened from', () => {
    const card = document.createElement('div');
    card.style.setProperty('background-color', 'rgb(20, 22, 28)');
    card.append(trigger);
    document.body.append(card);
    const { root } = mountOpen();
    expect(themeOf(root)).toBe('dark');
  });

  it("prefers the host document's explicit color-scheme", () => {
    stubMatchMedia(true);
    document.documentElement.style.setProperty('color-scheme', 'light');
    const { root } = mountOpen();
    expect(themeOf(root)).toBe('light');
  });

  it('follows the host when it switches its color-scheme while the panel is open', async () => {
    stubMatchMedia(false);
    const { root } = mountOpen();
    expect(themeOf(root)).toBe('light');
    document.documentElement.style.setProperty('color-scheme', 'dark');
    await settle();
    expect(themeOf(root)).toBe('dark');
  });

  it("reads the page's color-scheme meta tag", () => {
    stubMatchMedia(false);
    const meta = document.createElement('meta');
    meta.setAttribute('name', 'color-scheme');
    meta.setAttribute('content', 'dark');
    document.head.append(meta);
    const { root } = mountOpen();
    expect(themeOf(root)).toBe('dark');
    meta.remove();
  });
});

describe('panel: lifecycle', () => {
  it('subscribes while open and unsubscribes on close', () => {
    const { panel, controller } = mount();
    expect(controller.listenerCount()).toBe(0);
    panel.open(trigger);
    expect(controller.listenerCount()).toBe(1);
    panel.close();
    expect(controller.listenerCount()).toBe(0);
    // State changes while closed are drawn on the next open.
    controller.patch({ title: 'Tickets by queue' });
    panel.open(trigger);
    expect(panel.element.shadowRoot?.querySelector('h2')?.textContent).toBe('Tickets by queue');
  });

  it('open is idempotent and close is safe to repeat', () => {
    const { panel, controller, onClose } = mount();
    panel.open(trigger);
    panel.open(trigger);
    expect(controller.listenerCount()).toBe(1);
    panel.close();
    panel.close();
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('destroy removes the element, the subscription and every listener', () => {
    const query = { matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() };
    Object.defineProperty(document.defaultView, 'matchMedia', { configurable: true, value: vi.fn(() => query) });
    const view = document.defaultView as Window;
    const spies = [
      [vi.spyOn(document, 'addEventListener'), vi.spyOn(document, 'removeEventListener')],
      [vi.spyOn(view, 'addEventListener'), vi.spyOn(view, 'removeEventListener')],
      [vi.spyOn(document.body, 'addEventListener'), vi.spyOn(document.body, 'removeEventListener')],
    ] as const;
    const observe = vi.spyOn(MutationObserver.prototype, 'observe');
    const disconnect = vi.spyOn(MutationObserver.prototype, 'disconnect');

    const { panel, controller, onClose, root } = mount(makeState({ answer: makeAnswer() }));
    panel.open(trigger);
    hover(evidenceRows(root)[0] as HTMLElement);
    expect(query.addEventListener).toHaveBeenCalledTimes(1);
    expect(observe).toHaveBeenCalled();

    panel.destroy();

    expect(document.querySelector('[data-fusionlens-ui]')).toBeNull();
    expect(Array.from(document.body.children)).toEqual([trigger]);
    expect(panel.element.isConnected).toBe(false);
    expect(panel.isOpen()).toBe(false);
    expect(controller.listenerCount()).toBe(0);
    expect(controller.highlight).toHaveBeenLastCalledWith(null);
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(document.activeElement).toBe(trigger);

    // Media query: the same listener that was added is removed.
    expect(query.removeEventListener).toHaveBeenCalledTimes(1);
    expect(query.removeEventListener.mock.calls[0]).toEqual(query.addEventListener.mock.calls[0]);
    expect(disconnect).toHaveBeenCalledTimes(1);
    // Document, window and body: every listener added has been removed again.
    for (const [added, removed] of spies) {
      expect(removed.mock.calls.map((call) => [call[0], call[1]])).toEqual(
        added.mock.calls.map((call) => [call[0], call[1]]),
      );
    }

    // Nothing reacts afterwards.
    controller.patch({ title: 'After destroy' });
    panel.open(trigger);
    expect(panel.isOpen()).toBe(false);
    panel.destroy();
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('destroy leaves none of its timers behind', async () => {
    vi.useFakeTimers();
    stubClipboard(() => Promise.resolve());
    const { panel, controller, root, liveText } = mountOpen(makeState({ answer: makeAnswer() }));
    const started = vi.spyOn(globalThis, 'setTimeout');
    const cleared = vi.spyOn(globalThis, 'clearTimeout');
    byText(root, 'button', 'Copy brief').click();
    await settle();
    controller.patch({ phase: 'working' });
    // The copy confirmation and the delayed "Working" announcement are both pending.
    const delays = started.mock.calls.map((call) => call[1]);
    expect(delays).toEqual([4000, 700]);
    const own = started.mock.results.map((result) => result.value as unknown);

    panel.destroy();
    for (const timer of own) expect(cleared).toHaveBeenCalledWith(timer);
    vi.advanceTimersByTime(10_000);
    expect(liveText()).toBe('Brief copied.');
  });

  it('a closed panel that is destroyed does not report a close', () => {
    const { panel, onClose } = mount();
    panel.destroy();
    expect(onClose).not.toHaveBeenCalled();
    expect(document.querySelector('[data-fusionlens-ui]')).toBeNull();
  });
});

describe('panel: what Lens can check here', () => {
  const checks: CheckView[] = [
    { tool: 'compare', label: 'Change', available: true, question: 'How much did revenue change from Feb to Mar?', current: true },
    { tool: 'summary', label: 'Summary', available: true, question: 'Summarize revenue', current: false },
    { tool: 'rank', label: 'Ranking', available: false, reason: 'Select comparable categories at one observation.', current: false },
    { tool: 'contribution', label: 'Breakdown', available: false, reason: 'Add a complete partition of an additive measure.', current: false },
  ];

  function mountChecks(state: Partial<PanelState> = {}) {
    const controller = { ...createMockController(makeState({ answer: makeAnswer(), checks, ...state })), runCheck: vi.fn() };
    const panel = createPanel({ document, controller });
    panels.push(panel);
    panel.open(trigger);
    return { controller, panel, root: panel.element.shadowRoot as ShadowRoot };
  }

  it('lists every check in one flat list: those that can run as buttons, the rest with the reason', () => {
    const { root } = mountChecks();
    const section = root.querySelector('.fl-suggest') as HTMLElement;
    expect(section.querySelector('h3')?.textContent).toBe('What Lens can check here');
    const rows = all(section, '.fl-checks > li > .fl-check');
    expect(rows.map((row) => row.tagName)).toEqual(['BUTTON', 'BUTTON', 'DIV', 'DIV']);
    expect(rows.map((row) => row.querySelector('.fl-check-name')?.textContent)).toEqual([
      'Change',
      'Summary',
      'Ranking, not available here',
      'Breakdown, not available here',
    ]);
    expect(rows.map((row) => row.querySelector('.fl-check-text')?.textContent)).toEqual([
      'How much did revenue change from Feb to Mar?',
      'Summarize revenue',
      'Select comparable categories at one observation.',
      'Add a complete partition of an additive measure.',
    ]);
    // The check behind the answer on screen is marked, in words for assistive technology.
    expect(rows.map((row) => row.getAttribute('aria-current'))).toEqual(['true', null, null, null]);
    // No menu, no disclosure: the list is simply there.
    expect(section.querySelector('[aria-expanded], [role="menu"]')).toBeNull();
  });

  it('says once what Lens does not do', () => {
    const { root } = mountChecks();
    // No statistics or estimates in this state: the app turned them off, forecasts with them.
    expect(root.querySelector('.fl-boundary')?.textContent).toBe(
      'Lens reports what these values establish. It does not forecast or explain causes.',
    );
  });

  it('does not say Lens does not forecast where forecasts are on', () => {
    const item = (id: string) => ({ id, kind: 'estimate', label: id, question: `${id}?`, available: true, current: false }) as never;
    const on = mountChecks({ estimates: [item('statistics'), item('forecast')] });
    expect(on.root.querySelector('.fl-boundary')?.textContent).toBe('Lens reports what these values establish. It does not explain causes.');
    // A list without forecast is the app turning forecasts off.
    const off = mountChecks({ estimates: [item('statistics'), item('trend')] });
    expect(off.root.querySelector('.fl-boundary')?.textContent).toBe('Lens reports what these values establish. It does not forecast or explain causes.');
  });

  it('runs a check with one click', () => {
    const { root, controller } = mountChecks();
    byText(root, 'button.fl-check .fl-check-text', 'Summarize revenue').closest('button')?.click();
    expect(controller.runCheck).toHaveBeenCalledWith('summary');
    expect(controller.chooseSuggestion).not.toHaveBeenCalled();
  });

  it('keeps focus on a check when its answer arrives and moves the mark to it', () => {
    const { root, controller } = mountChecks();
    const summary = byText(root, 'button.fl-check .fl-check-text', 'Summarize revenue').closest('button') as HTMLButtonElement;
    summary.focus();
    controller.patch({
      answer: makeAnswer({ id: 'answer-2', tool: 'summary' }),
      checks: checks.map((check) => ({ ...check, current: check.tool === 'summary' })),
    });
    expect(root.activeElement).toBe(summary);
    expect(summary.getAttribute('aria-current')).toBe('true');
    expect(all(root, '.fl-check[aria-current="true"]').length).toBe(1);
  });

  it('turns a row into text when its check stops being available, and says why', () => {
    const { root, controller } = mountChecks();
    controller.patch({
      checks: checks.map((check) => (check.tool === 'summary' ? { ...check, available: false, question: undefined, reason: 'No numeric measure.' } : check)),
    });
    const rows = all(root, '.fl-checks > li > .fl-check');
    expect(rows.map((row) => row.tagName)).toEqual(['BUTTON', 'DIV', 'DIV', 'DIV']);
    expect(rows[1]?.textContent).toContain('No numeric measure.');
  });

  it('lists the suggested questions alone when the controller names no checks', () => {
    const { root, controller } = mountOpen();
    const section = root.querySelector('.fl-suggest') as HTMLElement;
    expect(section.querySelector('h3')?.textContent).toBe('Suggested questions');
    expect((root.querySelector('.fl-boundary') as HTMLElement).hidden).toBe(true);
    byText(root, 'button', 'What is the total revenue?').click();
    expect(controller.chooseSuggestion).toHaveBeenCalledWith('s2');
  });
});

describe('panel: the answer', () => {
  it('sets the first sentence apart from the ones that support it, word for word', () => {
    const answer = makeAnswer({
      headline: 'Revenue fell $15,000. West fell $20,000 and East grew $5,000.',
      sentences: [
        { text: 'Revenue fell $15,000.', claims: ['net'] },
        { text: 'West fell $20,000 and East grew $5,000.', claims: ['west', 'east'] },
      ],
    });
    const { root } = mountOpen(makeState({ answer }));
    expect(root.querySelector('.fl-lead')?.textContent).toBe('Revenue fell $15,000.');
    expect(root.querySelector('.fl-rest')?.textContent).toBe('West fell $20,000 and East grew $5,000.');
    expect(root.querySelector('.fl-headline')?.textContent).toBe(answer.headline);
  });

  it('says a step once when its expression only repeats its label', () => {
    const { root } = mountOpen(
      makeState({
        answer: makeAnswer({
          work: [
            { label: 'Feb', expression: 'Feb', result: '$120,000' },
            { label: 'Mar', expression: ' Mar ', result: '$105,000' },
            { label: 'Change', expression: '$105,000 − $120,000', result: '−$15,000' },
          ],
        }),
      }),
    );
    byText(root, 'button', 'Show work').click();
    const steps = all(root, '#fl-work .fl-step');
    expect(steps.map((step) => visible(step, 'span').map((part) => part.textContent))).toEqual([
      ['Feb', '$120,000'],
      ['Mar', '$105,000'],
      ['Change', '$105,000 − $120,000', '−$15,000'],
    ]);
  });
});

describe('panel: opening at one part of the investigation', () => {
  it('opens on the question field', () => {
    const { panel, root } = mount(makeState({ answer: makeAnswer() }));
    panel.open(trigger, 'question');
    expect(root.activeElement).toBe(root.querySelector('#fl-question'));
  });

  it('opens with the working shown and focus on its control', () => {
    const { panel, root } = mount(makeState({ answer: makeAnswer() }));
    panel.open(trigger, 'work');
    const toggle = byText(root, 'button', 'Show work');
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    expect(root.activeElement).toBe(toggle);
    expect(all(root, '#fl-work .fl-step').length).toBe(2);
  });

  it('opens with the selection or the source values shown', () => {
    const first = mount(makeState({ answer: makeAnswer() }));
    first.panel.open(trigger, 'selection');
    expect(byText(first.root, 'button', 'Change selection').getAttribute('aria-expanded')).toBe('true');
    first.panel.close();

    const second = mount(makeState({ answer: makeAnswer() }));
    second.panel.open(trigger, 'sources');
    const toggle = second.root.querySelector('.fl-evidence .fl-section-toggle') as HTMLElement;
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    expect(second.root.activeElement).toBe(toggle);
  });

  it('falls back to the dialog when the part is not there', () => {
    const { panel, root, dialog } = mount(makeState({ answer: null }));
    panel.open(trigger, 'work');
    expect(root.activeElement).toBe(dialog);
  });

  it('moves to the part when asked again while already open, and still returns focus to the trigger', () => {
    const { panel, root } = mountOpen(makeState({ answer: makeAnswer() }));
    panel.open(trigger, 'question');
    expect(root.activeElement).toBe(root.querySelector('#fl-question'));
    panel.close();
    expect(document.activeElement).toBe(trigger);
  });
});

describe('panel: the modal surface', () => {
  function mountSurface(surface: Surface, state: PanelState = makeState({ answer: makeAnswer() })) {
    const controller = createMockController(state);
    const onClose = vi.fn();
    const panel = createPanel({ document, controller, surface, onClose });
    panels.push(panel);
    const root = panel.element.shadowRoot as ShadowRoot;
    const dialog = root.querySelector('[role="dialog"]') as HTMLElement;
    const backdrop = root.querySelector('.fl-backdrop') as HTMLElement;
    return { controller, panel, onClose, root, dialog, backdrop };
  }
  const tab = (target: Element, shiftKey = false): KeyboardEvent => {
    const event = new KeyboardEvent('keydown', { key: 'Tab', shiftKey, bubbles: true, cancelable: true, composed: true });
    target.dispatchEvent(event);
    return event;
  };
  const stops = (dialog: HTMLElement): HTMLElement[] =>
    visible<HTMLElement>(dialog, 'button, [href], input, select, textarea, [tabindex]').filter((node) => node.tabIndex >= 0);

  it('is a modal dialog over a dimmed page; the drawer is not', () => {
    const modal = mountSurface('modal');
    modal.panel.open(trigger);
    expect(modal.dialog.getAttribute('aria-modal')).toBe('true');
    expect(modal.dialog.getAttribute('data-surface')).toBe('modal');
    expect(modal.backdrop.hidden).toBe(false);
    expect(modal.root.activeElement).toBe(modal.dialog);
    modal.panel.close();
    expect(modal.backdrop.hidden).toBe(true);

    const drawer = mountSurface('drawer');
    drawer.panel.open(trigger);
    expect(drawer.dialog.getAttribute('aria-modal')).toBe('false');
    expect(drawer.backdrop.hidden).toBe(true);
  });

  it('draws the same investigation as the drawer', () => {
    const modal = mountSurface('modal');
    modal.panel.open(trigger);
    const drawer = mountSurface('drawer');
    drawer.panel.open(trigger);
    const outline = (root: ShadowRoot) => visible(root, '.fl-body > *').map((node) => node.className);
    expect(outline(modal.root)).toEqual(outline(drawer.root));
    expect(modal.root.querySelector('.fl-headline')?.textContent).toBe(drawer.root.querySelector('.fl-headline')?.textContent);
    expect(modal.root.querySelector('#fl-scope')?.textContent).toBe('Visible series, 2 complete months');
  });

  it('keeps Tab inside: past the last control comes the first, and back', () => {
    const { panel, root, dialog } = mountSurface('modal');
    panel.open(trigger);
    const all = stops(dialog);
    const first = all[0] as HTMLElement;
    const last = all[all.length - 1] as HTMLElement;
    expect(all.length).toBeGreaterThan(3);

    last.focus();
    expect(tab(last).defaultPrevented).toBe(true);
    expect(root.activeElement).toBe(first);

    expect(tab(first, true).defaultPrevented).toBe(true);
    expect(root.activeElement).toBe(last);

    // In between, Tab is the browser's own.
    const middle = all[1] as HTMLElement;
    middle.focus();
    expect(tab(middle).defaultPrevented).toBe(false);

    // From the dialog itself, Shift+Tab goes to the last control.
    dialog.focus();
    tab(dialog, true);
    expect(root.activeElement).toBe(last);
  });

  it('holds Tab in the drawer only where it is a bottom sheet over the page (a phone\'s width)', () => {
    // jsdom has no matchMedia: a phone's width is stood in for.
    Object.defineProperty(window, 'matchMedia', {
      configurable: true,
      value: (query: string) => ({
        matches: query === SHEET_QUERY, media: query, onchange: null,
        addListener: () => {}, removeListener: () => {}, addEventListener: () => {}, removeEventListener: () => {}, dispatchEvent: () => false,
      }),
    });
    const sheet = mountSurface('drawer');
    sheet.panel.open(trigger);
    expect(sheet.dialog.getAttribute('aria-modal')).toBe('true');
    const all = stops(sheet.dialog);
    const last = all[all.length - 1] as HTMLElement;
    last.focus();
    expect(tab(last).defaultPrevented).toBe(true);
    expect(sheet.root.activeElement).toBe(all[0]);
    sheet.panel.close();
    delete (window as { matchMedia?: unknown }).matchMedia;

    // Beside the page, the drawer leaves Tab to the browser: the page stays usable.
    const side = mountSurface('drawer');
    side.panel.open(trigger);
    expect(side.dialog.getAttribute('aria-modal')).toBe('false');
    const controls = stops(side.dialog);
    const end = controls[controls.length - 1] as HTMLElement;
    end.focus();
    expect(tab(end).defaultPrevented).toBe(false);
  });

  it('leaves Tab alone in a drawer, so the page stays reachable', () => {
    const { panel, dialog } = mountSurface('drawer');
    panel.open(trigger);
    const all = stops(dialog);
    const last = all[all.length - 1] as HTMLElement;
    last.focus();
    expect(tab(last).defaultPrevented).toBe(false);
  });

  it('closes on Escape and returns focus to its trigger', () => {
    const { panel, root, onClose } = mountSurface('modal');
    trigger.focus();
    panel.open(trigger);
    const input = root.querySelector('#fl-question') as HTMLInputElement;
    input.focus();
    press(input, 'Escape');
    expect(panel.isOpen()).toBe(false);
    expect(document.activeElement).toBe(trigger);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('closes when the dimmed page is clicked', () => {
    const { panel, backdrop, onClose } = mountSurface('modal');
    panel.open(trigger);
    backdrop.click();
    expect(panel.isOpen()).toBe(false);
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(document.activeElement).toBe(trigger);
  });

  it('pulls focus back if something on the page takes it', () => {
    const { panel, root, dialog } = mountSurface('modal');
    panel.open(trigger);
    const input = root.querySelector('#fl-question') as HTMLInputElement;
    input.focus();
    input.dispatchEvent(new FocusEvent('focusout', { bubbles: true, composed: true, relatedTarget: trigger }));
    expect(root.activeElement).toBe(dialog);
  });
});

describe('panel: open in workspace', () => {
  it('is offered only when the caller can take the investigation there', () => {
    const without = mountOpen();
    expect(maybeByText(without.root, 'button', 'Open in workspace')).toBeNull();

    const onOpenWorkspace = vi.fn();
    const controller = createMockController(makeState({ answer: makeAnswer() }));
    const panel = createPanel({ document, controller, onOpenWorkspace });
    panels.push(panel);
    panel.open(trigger);
    byText(panel.element.shadowRoot as ShadowRoot, 'button', 'Open in workspace').click();
    expect(onOpenWorkspace).toHaveBeenCalledTimes(1);
  });
});

describe('panel: keys Lens uses stay in Lens', () => {
  function reaches(target: Element, type: 'keydown' | 'keyup' | 'keypress', init: KeyboardEventInit): boolean {
    const seen = vi.fn();
    document.addEventListener(type, seen);
    target.dispatchEvent(new KeyboardEvent(type, { bubbles: true, cancelable: true, composed: true, ...init }));
    document.removeEventListener(type, seen);
    return seen.mock.calls.length > 0;
  }

  it('Space and Enter on a Lens button do not reach a page shortcut; other keys do', () => {
    const { root } = mountOpen(makeState({ answer: makeAnswer() }));
    const button = byText(root, 'button', 'Copy brief');
    for (const type of ['keydown', 'keyup', 'keypress'] as const) {
      expect(reaches(button, type, { key: ' ' }), `${type} Space`).toBe(false);
      expect(reaches(button, type, { key: 'Enter' }), `${type} Enter`).toBe(false);
    }
    expect(reaches(button, 'keydown', { key: 's' })).toBe(true);
    expect(reaches(button, 'keydown', { key: '/' })).toBe(true);
    expect(reaches(button, 'keydown', { key: ' ', ctrlKey: true })).toBe(true);
    expect(reaches(button, 'keydown', { key: 'Tab' })).toBe(true);
  });

  it('the arrow keys on a source row do not reach the page, on the way down or up', () => {
    const { root } = mountOpen();
    const row = evidenceRows(root)[0] as HTMLElement;
    for (const type of ['keydown', 'keyup'] as const) {
      expect(reaches(row, type, { key: 'ArrowDown' }), type).toBe(false);
      expect(reaches(row, type, { key: 'Home' }), type).toBe(false);
    }
    expect(reaches(row, 'keydown', { key: 'j' })).toBe(true);
  });

  it('typing in a select does not reach the page', () => {
    const { root } = mountOpen(makeState({ answer: makeAnswer() }));
    byText(root, 'button', 'Change selection').click();
    const select = root.querySelector('#fl-selection select') as HTMLSelectElement;
    expect(reaches(select, 'keydown', { key: 'm' })).toBe(false);
  });
});

describe('panel: the population the answer is about', () => {
  it('states it in the header, in every phase that has one', () => {
    const { root, controller } = mountOpen(makeState({ scopeLabel: '40 selected rows of 1,847' }));
    expect(root.querySelector('#fl-scope')?.textContent).toBe('40 selected rows of 1,847');
    expect((root.querySelector('.fl-scopes') as HTMLElement).hidden).toBe(true);
    // It stays while the data is read again.
    controller.patch({ phase: 'working', scopeLabel: '' });
    expect(root.querySelector('#fl-scope')?.textContent).toBe('40 selected rows of 1,847');
  });

  it('offers the choice between a selection and all loaded rows where the population is stated', () => {
    const chooseScope = vi.fn();
    const controller = {
      ...createMockController(
        makeState({
          scopeLabel: '3 selected rows of 40',
          scopes: [
            { id: 'selection', label: '3 selected rows', current: true },
            { id: 'all', label: 'All 40 loaded rows', current: false },
          ],
        }),
      ),
      chooseScope,
    };
    const panel = createPanel({ document, controller, surface: 'modal' });
    panels.push(panel);
    panel.open(trigger);
    const root = panel.element.shadowRoot as ShadowRoot;
    const group = root.querySelector('.fl-scopes') as HTMLElement;
    expect(group.hidden).toBe(false);
    expect(group.getAttribute('aria-label')).toBe('Population');
    const buttons = all<HTMLButtonElement>(group, 'button');
    expect(buttons.map((node) => [node.textContent, node.getAttribute('aria-pressed')])).toEqual([
      ['3 selected rows', 'true'],
      ['All 40 loaded rows', 'false'],
    ]);
    (buttons[1] as HTMLButtonElement).click();
    expect(chooseScope).toHaveBeenCalledWith('all');
  });
});
