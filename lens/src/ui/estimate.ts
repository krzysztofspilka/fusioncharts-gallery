/**
 * A statistic or an estimate in Lens's own surfaces: the investigation (drawer, modal,
 * workspace) and a Lens-owned view. It draws PanelState.estimate and nothing else.
 *
 *   label        "Statistic" or "Estimate" (the kind tag), with the method's name
 *   sentence     the answer in Lens's words; an estimate always says "about" or "would be"
 *   rests on     how many source values, which revision, computed in this browser
 *   mini chart   trend, forecast or control limits, drawn with the host's FusionCharts
 *   evidence     method, inputs, formula, fit, range, assumptions; the working; the values used
 *   choices      for an estimate that needs one value chosen (one Region): each value, as a button
 *
 * The host's charts are never altered: the chart here is Lens's own, beside the answer.
 * Strict CSP: text and attributes only, constructable sheets, no style attributes.
 */
import type { EstimateView, PanelController, PanelState, ScopeLine, WorkStep } from '../types';
import { COPY_FAILED, EXPIRED_TEXT, createHeadline, restsOn } from './sections';
import type { DrawFlags, PanelContext, Section } from './sections';
import { button, el, isUnavailable, reconcile, setAttr, setHidden, setText, setUnavailable } from './dom';
import { drawEstimateChart, estimateChartsFor } from './estimate-chart';
import { adoptEstimateStyles } from './estimate-styles';
import { createKindTag } from './kind';
import { createDataTable } from './table';
import { resolveTheme } from './theme';
import type { ThemeName } from './tokens';

const METHOD_NAMES: Readonly<Record<string, string>> = {
  statistics: 'Average and median',
  distribution: 'Distribution',
  trend: 'Trend line',
  forecast: 'Forecast',
  anomalies: 'Unusual values',
  'control-limits': 'Control limits',
  correlation: 'Correlation',
  spread: 'Standard deviation',
};

export const ESTIMATE_KEY_TEXT = 'Solid line: the values. Dashed line: the estimate. Dotted lines: its range.';
export const CONTROL_KEY_TEXT = 'Solid line: the values. Dashed line: the centre line. Dotted lines: the limits.';
const NEEDS_CHOICE = 'Choose one to see it:';

/** The sentences in the shape the headline takes. */
const spoken = (estimate: EstimateView): { headline: string; sentences: { text: string; claims: string[] }[] } => ({
  headline: estimate.headline,
  sentences: estimate.sentences.map((sentence) => ({ text: sentence.text, claims: [] })),
});

/** "Rests on 12 values from the supplied rows, revision 3. Computed in this browser; nothing was sent." */
function estimateRests(estimate: EstimateView, state: Pick<PanelState, 'evidenceSummary' | 'revision'>): string {
  return restsOn({ scope: estimate.evidence }, state);
}

/** A tag and the method: "ESTIMATE  Forecast". */
function createTagline(doc: Document): { element: HTMLElement; update(estimate: EstimateView): void } {
  const element = el(doc, 'p', 'fl-estimate-tagline');
  let tag: HTMLElement | null = null;
  let kind = '';
  const method = el(doc, 'span', 'fl-estimate-method');
  element.append(method);
  return {
    element,
    update(estimate) {
      if (kind !== estimate.kind) {
        kind = estimate.kind;
        const next = createKindTag(doc, estimate.kind, estimate.label);
        if (tag) tag.replaceWith(next);
        else element.prepend(next);
        tag = next;
      }
      setText(method, METHOD_NAMES[estimate.method] ?? estimate.method);
    },
  };
}

/** The mini chart: redrawn when the estimate on screen changes, gone when it is not a chart. */
function createChartSlot(doc: Document, controller: PanelController): {
  element: HTMLElement;
  update(estimate: EstimateView | null, settled: boolean): void;
  destroy(): void;
} {
  const element = el(doc, 'div', 'fl-estimate-figure');
  const canvas = el(doc, 'div', 'fl-estimate-chart');
  canvas.setAttribute('role', 'img');
  const key = el(doc, 'p', 'fl-estimate-key');
  element.append(canvas, key);
  let drawnFor: string | null = null;
  let handle: { dispose(): void } | null = null;
  let sequence = 0;
  const clear = (): void => {
    handle?.dispose();
    handle = null;
    canvas.replaceChildren();
    drawnFor = null;
  };
  return {
    element,
    update(estimate, settled) {
      const chart = estimate && !estimate.expired && estimate.status === 'ok' ? estimate.chart : undefined;
      const FusionCharts = estimateChartsFor(controller);
      const show = chart !== undefined && FusionCharts !== null;
      setHidden(element, !show);
      if (!show || !estimate || !chart) {
        if (drawnFor !== null) clear();
        return;
      }
      if (!settled || drawnFor === estimate.id) return;
      clear();
      drawnFor = estimate.id;
      setAttr(canvas, 'aria-label', `${chart.measureLabel}: the values and the ${chart.kind === 'control' ? 'control limits' : chart.kind === 'forecast' ? 'forecast with its range' : 'straight-line fit'}, an estimate. The figures are in the evidence below.`);
      setText(key, chart.kind === 'control' ? CONTROL_KEY_TEXT : chart.kind === 'trend' ? 'Solid line: the values. Dashed line: the straight-line fit, an estimate.' : ESTIMATE_KEY_TEXT);
      const mine = (sequence += 1);
      let theme: ThemeName = 'light';
      try {
        theme = resolveTheme(doc, (element.getRootNode() as ShadowRoot).host ?? element);
      } catch {
        theme = 'light';
      }
      void drawEstimateChart(FusionCharts, canvas, chart, theme).then((drawn) => {
        if (mine !== sequence || drawnFor !== estimate.id) {
          drawn?.dispose();
          return;
        }
        handle = drawn;
        if (!drawn) setHidden(element, true);
      });
    },
    destroy() {
      sequence += 1;
      clear();
    },
  };
}

function drawLines(doc: Document, list: HTMLElement, lines: readonly ScopeLine[]): void {
  reconcile(
    list,
    lines,
    (_line, index) => String(index),
    () => {
      const line = el(doc, 'div', 'fl-scope-line');
      line.append(el(doc, 'dt'), el(doc, 'dd'));
      return line;
    },
    (line, item) => {
      setText(line.firstElementChild as Element, item.label);
      setText(line.lastElementChild as Element, item.value);
    },
  );
}

function drawSteps(doc: Document, list: HTMLElement, steps: readonly WorkStep[]): void {
  reconcile(
    list,
    steps,
    (_step, index) => String(index),
    () => {
      const item = el(doc, 'li', 'fl-step');
      item.append(el(doc, 'span', 'fl-step-label'), el(doc, 'span', 'fl-step-expr'), el(doc, 'span', 'fl-step-result'));
      return item;
    },
    (item, step) => {
      const [label, expression, result] = Array.from(item.children);
      setText(label as Element, step.label);
      setText(expression as Element, step.expression);
      setHidden(expression as HTMLElement, step.expression.trim() === '');
      setText(result as Element, step.result);
    },
  );
}

export interface EstimateSection extends Section {
  /** Open the evidence and return the control to focus, when an estimate is on screen. */
  reveal(): HTMLElement | null;
  destroy(): void;
}

/** The estimate in an investigation: the drawer, the modal and the workspace all place this one. */
export function createEstimateSection(context: PanelContext): EstimateSection {
  const { doc, controller } = context;
  const section = el(doc, 'section', 'fl-section fl-estimate');
  section.tabIndex = -1;
  section.setAttribute('role', 'group');
  section.setAttribute('data-fl-scope', '');
  // "Answer", as over a checked answer (the session never shows both at once): the tag
  // under it says "Estimate", so the word is not printed twice.
  const heading = el(doc, 'h3', 'fl-h', 'Answer');
  heading.id = 'fl-estimate-heading';
  section.setAttribute('aria-labelledby', heading.id);

  const expired = el(doc, 'div', 'fl-expired');
  const expiredText = el(doc, 'p', undefined, EXPIRED_TEXT);
  expiredText.id = 'fl-estimate-expired-text';
  const rerun = button(doc, 'Run again', 'fl-btn fl-btn-primary');
  expired.append(expiredText, rerun);

  const main = el(doc, 'div', 'fl-answer-main');
  const tagline = createTagline(doc);
  const question = el(doc, 'p', 'fl-question');
  const headline = createHeadline(doc);
  const rests = el(doc, 'p', 'fl-rests');
  main.append(tagline.element, question, headline.element, rests);

  const choices = el(doc, 'div', 'fl-estimate-choices');
  choices.setAttribute('role', 'group');
  choices.setAttribute('aria-label', NEEDS_CHOICE);
  const hint = el(doc, 'p', 'fl-muted');

  const chart = createChartSlot(doc, controller);

  const evidence = el(doc, 'div', 'fl-estimate-evidence');
  evidence.id = 'fl-estimate-evidence';
  const lines = el(doc, 'dl', 'fl-scope-lines');
  const steps = el(doc, 'ol', 'fl-steps');
  steps.setAttribute('role', 'list');
  const values = createDataTable({ doc, id: 'fl-estimate-values' });
  evidence.append(el(doc, 'h4', 'fl-h', 'Evidence'), lines, steps, values.element);

  const toggle = button(doc, 'Show evidence', 'fl-btn fl-disclosure');
  toggle.setAttribute('aria-expanded', 'false');
  toggle.setAttribute('aria-controls', evidence.id);
  const copy = button(doc, 'Copy brief', 'fl-btn fl-btn-primary');
  const status = el(doc, 'p', 'fl-status');
  const actions = el(doc, 'div', 'fl-actions');
  actions.append(copy, toggle, status);

  const notes = el(doc, 'ul', 'fl-notes');
  notes.setAttribute('role', 'list');
  const live = el(doc, 'div', 'fl-sr');
  live.setAttribute('role', 'status');
  live.setAttribute('aria-live', 'polite');

  section.append(heading, expired, main, hint, choices, chart.element, actions, evidence, notes, live);
  section.hidden = true;

  let open = false;
  let shownId: string | null = null;
  let announced: string | null = null;
  let last: { state: PanelState; flags: DrawFlags } | null = null;

  toggle.addEventListener('click', () => {
    if (isUnavailable(toggle)) return;
    open = !open;
    if (last) update(last.state, last.flags);
  });
  rerun.addEventListener('click', () => controller.rerun());
  copy.addEventListener('click', () => {
    if (isUnavailable(copy)) return;
    const estimate = controller.getState().estimate;
    if (!estimate || estimate.expired || estimate.brief === '') return;
    void context.copy(estimate.brief).then((copied) => {
      if (!context.alive()) return;
      if (copied) controller.didCopy('brief');
      context.flash(status, copied ? 'Brief copied.' : COPY_FAILED);
    });
  });

  function update(state: PanelState, flags: DrawFlags): void {
    last = { state, flags };
    adoptEstimateStyles(section, doc);
    const estimate = state.estimate ?? null;
    setHidden(section, estimate === null);
    chart.update(estimate, flags.settled);
    if (!estimate) {
      shownId = null;
      return;
    }
    if (estimate.id !== shownId) {
      shownId = estimate.id;
      open = false;
    }
    setAttr(section, 'data-kind', estimate.kind);
    setAttr(section, 'data-status', estimate.status);
    setAttr(section, 'data-expired', estimate.expired ? 'true' : null);
    setText(heading, estimate.status === 'ok' ? estimate.label : estimate.status === 'needs-input' ? 'Needs a choice' : `${estimate.label} not made`);
    setHidden(expired, !(estimate.expired && flags.settled));
    tagline.update(estimate);
    setText(question, estimate.question);
    setHidden(question, estimate.question === '');
    headline.update(spoken(estimate));
    const ok = estimate.status === 'ok';
    setText(rests, ok && !estimate.expired ? estimateRests(estimate, state) : '');
    setHidden(rests, !ok || estimate.expired);
    setText(hint, estimate.hint ?? '');
    setHidden(hint, !estimate.hint || ok);

    const offered = estimate.expired ? [] : estimate.actions;
    reconcile(
      choices,
      offered,
      (item) => item.id,
      (item) => {
        const choice = button(doc, item.label, 'fl-btn fl-btn-quiet');
        choice.addEventListener('click', () => controller.runNoticeAction(item.id));
        return choice;
      },
      (choice, item) => setText(choice, item.label),
    );
    setHidden(choices, offered.length === 0);

    const hasEvidence = ok && (estimate.evidence.length > 0 || estimate.work.length > 0);
    setHidden(actions, !ok);
    setHidden(toggle, !hasEvidence);
    setUnavailable(toggle, estimate.expired);
    setUnavailable(copy, estimate.expired);
    setAttr(copy, 'aria-describedby', estimate.expired ? expiredText.id : null);
    const showEvidence = open && hasEvidence && !estimate.expired;
    setAttr(toggle, 'aria-expanded', showEvidence ? 'true' : 'false');
    setText(toggle, showEvidence ? 'Hide evidence' : 'Show evidence');
    setHidden(evidence, !showEvidence);
    if (showEvidence) {
      drawLines(doc, lines, estimate.evidence);
      drawSteps(doc, steps, estimate.work);
      setHidden(steps, estimate.work.length === 0);
      values.update(estimate.table);
      setHidden(values.element, estimate.table.rows.length === 0);
    }
    reconcile(notes, estimate.notes, (_note, index) => String(index), () => el(doc, 'li'), (item, note) => setText(item, note));
    setHidden(notes, estimate.notes.length === 0 || !ok);

    if (flags.settled && !estimate.expired && announced !== estimate.id) {
      announced = estimate.id;
      live.replaceChildren(el(doc, 'p', undefined, `${estimate.label}: ${estimate.headline}`));
    }
  }

  return {
    element: section,
    update,
    reveal() {
      if (section.hidden || toggle.hidden || isUnavailable(toggle)) return null;
      open = true;
      if (last) update(last.state, last.flags);
      return toggle;
    },
    destroy() {
      chart.destroy();
    },
  };
}

/**
 * The estimate in a Lens-owned view: its label, its sentence and what it rests on, under
 * the view's title. The evidence and the chart open in the drawer ("Show evidence").
 */
export function createInlineEstimate(options: {
  doc: Document;
  controller: PanelController;
  onOpen?: (trigger: HTMLElement) => void;
}): { element: HTMLElement; update(state: PanelState): void } {
  const { doc, controller } = options;
  const element = el(doc, 'div', 'fl-view-estimate');
  element.hidden = true;
  const tagline = createTagline(doc);
  const question = el(doc, 'p', 'fl-question');
  const headline = createHeadline(doc);
  const rests = el(doc, 'p', 'fl-rests');
  const choices = el(doc, 'div', 'fl-estimate-choices');
  choices.setAttribute('role', 'group');
  choices.setAttribute('aria-label', NEEDS_CHOICE);
  const more = button(doc, 'Show evidence', 'fl-btn fl-btn-quiet');
  more.addEventListener('click', () => options.onOpen?.(more));
  const main = el(doc, 'div', 'fl-answer-main');
  main.append(tagline.element, question, headline.element, rests);
  element.append(main, choices, more);
  return {
    element,
    update(state) {
      adoptEstimateStyles(element, doc);
      const estimate = state.estimate ?? null;
      setHidden(element, estimate === null || state.answer !== null);
      if (!estimate) return;
      setAttr(element, 'data-kind', estimate.kind);
      setAttr(element, 'data-status', estimate.status);
      setAttr(element, 'data-expired', estimate.expired ? 'true' : null);
      tagline.update(estimate);
      setText(question, estimate.question);
      setHidden(question, estimate.question === '');
      headline.update(spoken(estimate));
      const ok = estimate.status === 'ok' && !estimate.expired;
      setText(rests, ok ? estimateRests(estimate, state) : estimate.expired ? EXPIRED_TEXT : '');
      setHidden(rests, rests.textContent === '');
      const offered = estimate.expired ? [] : estimate.actions;
      reconcile(
        choices,
        offered,
        (item) => item.id,
        (item) => {
          const choice = button(doc, item.label, 'fl-btn fl-btn-quiet');
          choice.addEventListener('click', () => controller.runNoticeAction(item.id));
          return choice;
        },
        (choice, item) => setText(choice, item.label),
      );
      setHidden(choices, offered.length === 0);
      setHidden(more, !ok || options.onOpen === undefined);
    },
  };
}
