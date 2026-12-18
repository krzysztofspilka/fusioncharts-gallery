/**
 * The parts of an investigation. Each section is built once and patched in place on every
 * state change, so the controls a viewer is using are never recreated under them.
 * Sections hold presentation state only (which disclosure is open, which page is shown).
 */
import type {
  AnswerView,
  CheckView,
  DeveloperField,
  Diagnostic,
  FieldRole,
  NoticeView,
  PanelController,
  PanelState,
  PhysicalType,
  ScopeLine,
  SelectionControl,
  ToolName,
  WorkStep,
} from '../types';
import { MAX_SUGGESTIONS } from '../core/limits';
import { button, el, isUnavailable, reconcile, setAttr, setHidden, setText, setUnavailable } from './dom';
import { createFigureTiles } from './figures';
import { createKindTag } from './kind';
import { createDataTable } from './table';
import type { DataTable } from './table';

/** The last settled phase: what the investigation is laid out for while a computation runs. */
export type Layout = Exclude<PanelState['phase'], 'working'>;

export interface DrawFlags {
  layout: Layout;
  /** False while the controller is working. */
  settled: boolean;
}

export interface PanelContext {
  doc: Document;
  controller: PanelController;
  /** Copy text to the clipboard. Must be called synchronously from a click handler. */
  copy(text: string): Promise<boolean>;
  /** Show a short confirmation in `target` and announce it. */
  flash(target: HTMLElement, text: string): void;
  /** False once the surface is destroyed. */
  alive(): boolean;
  /** The hovered or focused table row changed. */
  activeRowChanged(): void;
}

export interface Section {
  readonly element: HTMLElement;
  update(state: PanelState, flags: DrawFlags): void;
}

export const COPY_FAILED = 'Copy failed. The browser blocked access to the clipboard.';
export const EXPIRED_TEXT = 'The data changed, so this answer no longer applies.';
/**
 * What Lens does not do, said once where the checks are listed. Lens makes forecasts (as
 * labelled estimates) unless the app turned them off, so only then does it say it does not
 * forecast.
 */
export const BOUNDARY_TEXT = 'Lens reports what these values establish. It does not explain causes.';
/** The same, where the view also offers statistics and estimates (the Estimate menu). */
export const BOUNDARY_WITH_ESTIMATES = 'Lens reports what these values establish. Forecasts and averages are under Estimate, labelled as estimates. Lens does not explain causes.';
/** The same, where the app turned forecasts off (config `estimates: false`, or a list without `forecast`). */
export const BOUNDARY_NO_FORECAST = 'Lens reports what these values establish. It does not forecast or explain causes.';

/**
 * Which boundary applies: forecasts turned off by the app, or on (and, beside an Estimate
 * menu, where they are). `estimateIds` are the statistics and estimates the app allows
 * here; absent or empty when it turned them all off.
 */
export function boundaryOf(estimateIds: readonly string[] | undefined, besideMenu: boolean): 'checkBoundary' | 'checkBoundaryEstimates' | 'checkBoundaryNoForecast' {
  if (!estimateIds || !estimateIds.includes('forecast')) return 'checkBoundaryNoForecast';
  return besideMenu ? 'checkBoundaryEstimates' : 'checkBoundary';
}

const BOUNDARY_WORDS = {
  checkBoundary: BOUNDARY_TEXT,
  checkBoundaryEstimates: BOUNDARY_WITH_ESTIMATES,
  checkBoundaryNoForecast: BOUNDARY_NO_FORECAST,
} as const;

/**
 * What an answer rests on, said under every answer: how many source values, which
 * revision of the data, and where the arithmetic ran.
 */
export function restsOn(answer: Pick<AnswerView, 'scope'>, state: Pick<PanelState, 'evidenceSummary' | 'revision'>): string {
  const line = answer.scope.find((item) => item.label.trim().toLowerCase() === 'source values')?.value.trim();
  const basis = line && line !== '' ? `${line.charAt(0).toLowerCase()}${line.slice(1)}` : [state.evidenceSummary, `revision ${state.revision}`].filter((part) => part !== '').join(', ');
  return `Rests on ${basis}. Computed in this browser; nothing was sent.`;
}

/** Developer details use the vocabulary of the configuration. */
const ROLE_LABELS: Readonly<Record<FieldRole, string>> = {
  time: 'Time',
  measure: 'Measure',
  dimension: 'Dimension',
  id: 'Identifier',
  ignore: 'Ignore',
};

/** The viewer's field choice uses plain words for the same roles. */
const VIEWER_ROLE_LABELS: Readonly<Record<FieldRole, string>> = {
  time: 'Time',
  measure: 'Metric',
  dimension: 'Category',
  id: 'Identifier',
  ignore: 'Not used',
};

const TYPE_LABELS: Readonly<Record<PhysicalType, string>> = {
  date: 'Date',
  datetime: 'Date and time',
  number: 'Number',
  string: 'Text',
  boolean: 'Yes or no',
  mixed: 'Mixed',
  empty: 'Empty',
};

const STATUS_LABELS: Readonly<Record<DeveloperField['status'], string>> = {
  confirmed: 'Confirmed',
  inferred: 'Inferred',
  'needs-mapping': 'Needs a choice',
};

const TOOL_LABELS: Readonly<Record<ToolName, string>> = {
  summary: 'Summary',
  rank: 'Rank',
  compare: 'Compare',
  contribution: 'Contribution',
};

export const ANSWER_HEADINGS: Readonly<Record<AnswerView['status'], string>> = {
  ok: 'Answer',
  'needs-input': 'More input needed',
  blocked: 'Cannot answer from this data',
  ineligible: 'Not available for this view',
};

const SEVERITY_LABELS: Readonly<Record<Diagnostic['severity'], string>> = {
  error: 'Error',
  warning: 'Warning',
  info: 'Info',
};

/**
 * A named group that can take focus when the control that had it goes away.
 * `label` names a group without a heading; otherwise the heading is the name.
 */
function sectionElement(
  doc: Document,
  className: string,
  options: { heading?: string; label?: string } = {},
): { section: HTMLElement; heading: HTMLElement | null } {
  const section = el(doc, 'section', `fl-section ${className}`);
  section.tabIndex = -1;
  section.setAttribute('role', 'group');
  section.setAttribute('data-fl-scope', '');
  let heading: HTMLElement | null = null;
  if (options.label !== undefined) {
    section.setAttribute('aria-label', options.label);
  } else {
    heading = el(doc, 'h3', 'fl-h', options.heading ?? '');
    heading.id = `${className}-heading`;
    section.setAttribute('aria-labelledby', heading.id);
    section.append(heading);
  }
  return { section, heading };
}

function disclosure(doc: Document, label: string, controls: HTMLElement, className = 'fl-btn fl-disclosure'): HTMLButtonElement {
  const toggle = button(doc, label, className);
  toggle.setAttribute('aria-expanded', 'false');
  toggle.setAttribute('aria-controls', controls.id);
  return toggle;
}

function setExpanded(toggle: HTMLElement, region: HTMLElement, expanded: boolean): void {
  setAttr(toggle, 'aria-expanded', expanded ? 'true' : 'false');
  setHidden(region, !expanded);
}

function indexKey(_: unknown, index: number): string {
  return String(index);
}

/**
 * The sentences as the lead and the rest. A verified answer opens with the sentence that
 * carries the figure; what follows supports it. The text is the headline, word for word.
 */
export function splitHeadline(answer: Pick<AnswerView, 'headline' | 'sentences'>): { lead: string; rest: string } {
  const texts = answer.sentences.map((sentence) => sentence.text);
  if (texts.length > 1 && texts.join(' ') === answer.headline) {
    return { lead: texts[0] as string, rest: texts.slice(1).join(' ') };
  }
  return { lead: answer.headline, rest: '' };
}

/** A paragraph holding the lead sentence and the rest, patched in place. */
export function createHeadline(doc: Document): { element: HTMLElement; update(answer: Pick<AnswerView, 'headline' | 'sentences'>): void } {
  const element = el(doc, 'p', 'fl-headline');
  const lead = el(doc, 'span', 'fl-lead');
  const gap = doc.createTextNode(' ');
  const rest = el(doc, 'span', 'fl-rest');
  element.append(lead, gap, rest);
  return {
    element,
    update(answer) {
      const parts = splitHeadline(answer);
      setText(lead, parts.lead);
      setText(rest, parts.rest);
      setHidden(rest, parts.rest === '');
      const between = parts.rest === '' ? '' : ' ';
      if (gap.data !== between) gap.data = between;
    },
  };
}

// ── Selects ─────────────────────────────────────────────────────────────────

/** Selects the viewer has changed and the controller has not yet answered. */
const pendingSelects = new WeakSet<HTMLSelectElement>();

/**
 * Make a select show the state's options and value. A choice the viewer has just made is
 * left alone while the controller is still working, so it does not flick back and forth.
 */
function syncSelect(
  doc: Document,
  select: HTMLSelectElement,
  options: readonly { value: string; label: string }[],
  value: string,
  settled: boolean,
): void {
  reconcile(
    select,
    options,
    (option) => option.value,
    () => doc.createElement('option'),
    (node, option) => {
      // Always as an attribute: without one, an option's value is its text.
      setAttr(node, 'value', option.value);
      setText(node, option.label);
    },
  );
  if (pendingSelects.has(select) && !settled) return;
  pendingSelects.delete(select);
  if (select.value !== value) select.value = value;
}

// ── Plain tables ────────────────────────────────────────────────────────────

interface PlainTable {
  readonly element: HTMLElement;
  readonly body: HTMLTableSectionElement;
}

function plainTable(doc: Document, id: string, caption: string, headers: readonly string[]): PlainTable {
  const wrap = el(doc, 'div', 'fl-table-wrap');
  const table = el(doc, 'table', 'fl-table');
  const captionEl = el(doc, 'caption', undefined, caption);
  captionEl.id = `${id}-caption`;
  const headRow = el(doc, 'tr');
  for (const header of headers) {
    const cell = el(doc, 'th', undefined, header);
    cell.setAttribute('scope', 'col');
    headRow.append(cell);
  }
  const head = el(doc, 'thead');
  head.append(headRow);
  const body = el(doc, 'tbody');
  table.append(captionEl, head, body);
  wrap.append(table);
  wrap.tabIndex = 0;
  wrap.setAttribute('role', 'region');
  wrap.setAttribute('aria-labelledby', captionEl.id);
  return { element: wrap, body };
}

interface FieldsTable {
  readonly element: HTMLElement;
  update(fields: readonly DeveloperField[], settled: boolean): void;
}

/**
 * The fields of the view with a role select for each editable one.
 * `picker` is the viewer-facing field choice; `developer` adds source and evidence.
 */
function createFieldsTable(context: PanelContext, variant: 'picker' | 'developer'): FieldsTable {
  const { doc, controller } = context;
  const developer = variant === 'developer';
  const roleLabels = developer ? ROLE_LABELS : VIEWER_ROLE_LABELS;
  const table = plainTable(
    doc,
    `fl-${variant}-fields`,
    'Fields',
    developer ? ['Field', 'Type', 'Role', 'Status', 'Source', 'Evidence'] : ['Field', 'Type', 'Role', 'Status'],
  );

  interface RowParts {
    name: HTMLElement;
    detail: HTMLElement;
    type: HTMLElement;
    select: HTMLSelectElement;
    roleText: HTMLElement;
    status: HTMLElement;
    source: HTMLElement;
    evidence: HTMLElement;
  }
  const parts = new WeakMap<HTMLElement, RowParts>();

  function createRow(field: DeveloperField): HTMLTableRowElement {
    const row = el(doc, 'tr');
    const header = el(doc, 'th');
    header.setAttribute('scope', 'row');
    const name = el(doc, 'span', developer ? 'fl-code' : undefined);
    const detail = el(doc, 'span', 'fl-caption-note');
    header.append(name, detail);
    const type = el(doc, 'td', 'fl-nowrap');
    const roleCell = el(doc, 'td', 'fl-select-cell');
    const select = el(doc, 'select', 'fl-select');
    const roleText = el(doc, 'span');
    roleCell.append(select, roleText);
    const status = el(doc, 'td', 'fl-nowrap');
    const source = el(doc, 'td', 'fl-nowrap');
    const evidenceCell = el(doc, 'td', 'fl-prose');
    const evidence = el(doc, 'ul', 'fl-list');
    evidence.setAttribute('role', 'list');
    evidenceCell.append(evidence);
    row.append(header, type, roleCell, status);
    if (developer) row.append(source, evidenceCell);
    select.addEventListener('change', () => {
      if (select.value === '') return;
      pendingSelects.add(select);
      controller.setFieldRole(field.name, select.value as FieldRole);
    });
    parts.set(row, { name, detail, type, select, roleText, status, source, evidence });
    return row;
  }

  function updateRow(row: HTMLTableRowElement, field: DeveloperField, settled: boolean): void {
    const part = parts.get(row);
    if (!part) return;
    const details: string[] = [];
    if (developer) {
      setText(part.name, field.name);
      if (field.label !== field.name) details.push(field.label);
      if (field.hidden) details.push('Hidden from viewers');
    } else {
      setText(part.name, field.label);
      if (field.label !== field.name) details.push(field.name);
    }
    setText(part.detail, details.join(', '));
    setHidden(part.detail, details.length === 0);
    setText(part.type, developer ? field.type : TYPE_LABELS[field.type]);

    const editable = field.editable && field.roleOptions.length > 0;
    const roles =
      field.role === null || field.roleOptions.includes(field.role)
        ? field.roleOptions
        : [field.role, ...field.roleOptions];
    const choices = roles.map((role) => ({ value: role as string, label: roleLabels[role] }));
    if (field.role === null) choices.unshift({ value: '', label: 'Choose a role' });
    setHidden(part.select, !editable);
    setHidden(part.roleText, editable);
    if (editable) {
      setAttr(part.select, 'aria-label', `Role for ${field.label}`);
      syncSelect(doc, part.select, choices, field.role ?? '', settled);
    }
    setText(part.roleText, field.role === null ? 'None' : roleLabels[field.role]);
    setText(part.status, developer ? field.status : STATUS_LABELS[field.status]);
    if (developer) {
      setText(part.source, field.source);
      reconcile(
        part.evidence,
        field.evidence,
        indexKey,
        () => el(doc, 'li'),
        (item, text) => setText(item, text),
      );
    }
  }

  return {
    element: table.element,
    update(fields, settled) {
      reconcile(
        table.body,
        fields,
        (field) => field.name,
        createRow,
        (row, field) => updateRow(row, field, settled),
      );
    },
  };
}

// ── Notice ──────────────────────────────────────────────────────────────────

/**
 * What Lens did not answer and why, or a qualification of the answer below it. These are
 * ordinary responses, set like one: a label, the sentence, then what the viewer can do.
 */
export function noticeLabel(notice: NoticeView, state: Pick<PanelState, 'answer'> & { phase?: PanelState['phase'] }, layout: Layout): string {
  if (notice.tone === 'warning') return 'Warning';
  // While the data is still being read ("Loading the data…") nothing has been declined yet.
  if (state.phase === 'working') return '';
  if (layout !== 'ready') return '';
  return state.answer ? 'Note' : 'Not answered';
}

/**
 * The question a notice declines, to show above its reason. Only when nothing answers it:
 * an answer, a statistic or an estimate on screen already shows its own question.
 */
export function noticeQuestion(notice: NoticeView, state: Pick<PanelState, 'answer'> & { estimate?: PanelState['estimate'] }): string {
  if (state.answer || state.estimate) return '';
  return typeof notice.question === 'string' ? notice.question.trim() : '';
}

export function createNoticeSection(context: PanelContext): Section {
  const { doc, controller } = context;
  const { section } = sectionElement(doc, 'fl-notice', { label: 'Notice' });
  const label = el(doc, 'p', 'fl-notice-label');
  const question = el(doc, 'p', 'fl-question');
  const message = el(doc, 'p', 'fl-notice-message');
  const hint = el(doc, 'p', 'fl-muted');
  const actions = el(doc, 'div', 'fl-actions');
  section.append(label, question, message, hint, actions);

  function draw(notice: NoticeView, state: PanelState, layout: Layout): void {
    setAttr(section, 'data-tone', notice.tone);
    // The kind of notice is stated in words as well as color.
    const text = noticeLabel(notice, state, layout);
    setText(label, text);
    setHidden(label, text === '');
    // What was asked, set as an answer sets its question: a refusal says what it declines.
    const asked = noticeQuestion(notice, state);
    setText(question, asked);
    setHidden(question, asked === '');
    setText(message, notice.message);
    setText(hint, notice.hint ?? '');
    setHidden(hint, !notice.hint);
    const items = notice.actions ?? [];
    reconcile(
      actions,
      items,
      (action) => action.id,
      (action) => {
        const control = button(doc, '', 'fl-check');
        control.append(el(doc, 'span', 'fl-check-text'), el(doc, 'span', 'fl-check-go'));
        control.addEventListener('click', () => controller.runNoticeAction(action.id));
        return control;
      },
      (control, action) => setText(control.firstElementChild as Element, action.label),
    );
    setHidden(actions, items.length === 0);
  }

  return {
    element: section,
    update(state, flags) {
      setHidden(section, state.notice === null);
      if (state.notice) draw(state.notice, state, flags.layout);
    },
  };
}

// ── Field choice (needs-mapping) ────────────────────────────────────────────

export function createMappingSection(context: PanelContext): Section {
  const { doc } = context;
  const { section } = sectionElement(doc, 'fl-mapping', { heading: 'Choose fields' });
  const intro = el(
    doc,
    'p',
    undefined,
    'This view can be read in more than one way. Choose a role for each field to continue.',
  );
  const fields = createFieldsTable(context, 'picker');
  section.append(intro, fields.element);
  return {
    element: section,
    update(state, flags) {
      const shown = flags.layout === 'needs-mapping';
      setHidden(section, !shown);
      if (!shown) return;
      // Identifiers and sensitive fields stay out of the viewer's choice.
      fields.update(
        state.developer.fields.filter((field) => !field.hidden),
        flags.settled,
      );
    },
  };
}

// ── Checks and the question field ───────────────────────────────────────────

/** One row of the list of checks, whatever it was built from. */
export interface CheckRow {
  key: string;
  name: string;
  text: string;
  available: boolean;
  current: boolean;
  run(): void;
}

/**
 * The rows to list: every check when the controller says which exist, otherwise the
 * suggested questions. Available checks keep the controller's order (most useful first).
 */
export function checkRows(state: PanelState, controller: PanelController): CheckRow[] {
  const checks = state.checks;
  if (!checks) {
    return state.suggestions.slice(0, MAX_SUGGESTIONS).map((suggestion) => ({
      key: `s:${suggestion.id}`,
      name: '',
      text: suggestion.text,
      available: true,
      current: state.answer !== null && !state.answer.expired && state.answer.question === suggestion.text,
      run: () => controller.chooseSuggestion(suggestion.id),
    }));
  }
  return checks.map((check: CheckView) => ({
    key: `c:${check.tool}`,
    name: check.label,
    text: check.available ? (check.question ?? '') : (check.reason ?? ''),
    available: check.available,
    current: check.current,
    run: () => {
      if (!check.available) return;
      if (typeof controller.runCheck === 'function') controller.runCheck(check.tool);
      else controller.chooseSuggestion(check.tool);
    },
  }));
}

export interface ChecksSection extends Section {
  readonly input: HTMLInputElement;
}

export function createChecksSection(context: PanelContext): ChecksSection {
  const { doc, controller } = context;
  const { section, heading } = sectionElement(doc, 'fl-suggest', { heading: 'What Lens can check here' });
  const list = el(doc, 'ul', 'fl-checks fl-suggestions');
  list.setAttribute('role', 'list');

  const form = el(doc, 'form', 'fl-ask');
  form.noValidate = true;
  const label = el(doc, 'label', 'fl-label', 'Ask in your own words');
  label.htmlFor = 'fl-question';
  const input = el(doc, 'input', 'fl-input');
  input.id = 'fl-question';
  input.type = 'text';
  input.autocomplete = 'off';
  input.spellcheck = false;
  input.maxLength = 500;
  input.setAttribute('enterkeyhint', 'send');
  const submit = el(doc, 'button', 'fl-btn', 'Ask');
  submit.type = 'submit';
  const row = el(doc, 'div', 'fl-ask-row');
  row.append(input, submit);
  form.append(label, row);
  const boundary = el(doc, 'p', 'fl-boundary', BOUNDARY_TEXT);
  section.append(list, form, boundary);

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    if (isUnavailable(input)) return;
    const text = input.value.trim();
    if (text === '') {
      input.focus();
      return;
    }
    controller.ask(text);
  });

  interface RowParts {
    control: HTMLElement;
    name: HTMLElement;
    text: HTMLElement;
    row: CheckRow;
  }
  const parts = new WeakMap<HTMLElement, RowParts>();

  function createRow(row: CheckRow): HTMLLIElement {
    const item = el(doc, 'li');
    // A check that can run is a button; one that cannot is text. Which it is never changes
    // for a key, because the key carries it.
    const control = row.available ? button(doc, '', 'fl-check fl-suggestion') : el(doc, 'div', 'fl-check');
    const name = el(doc, 'span', 'fl-check-name');
    const text = el(doc, 'span', 'fl-check-text');
    control.append(name, text);
    if (row.available) {
      control.append(el(doc, 'span', 'fl-check-go'));
      control.addEventListener('click', () => parts.get(item)?.row.run());
    }
    item.append(control);
    parts.set(item, { control, name, text, row });
    return item;
  }

  function updateRow(item: HTMLLIElement, row: CheckRow): void {
    const part = parts.get(item);
    if (!part) return;
    part.row = row;
    setAttr(part.control, 'data-available', row.available ? 'true' : 'false');
    setText(part.name, row.available || row.name === '' ? row.name : `${row.name}, not available here`);
    setHidden(part.name, row.name === '');
    setText(part.text, row.text);
    setAttr(part.control, 'aria-current', row.current ? 'true' : null);
  }

  return {
    element: section,
    input,
    update(state, flags) {
      const interactive = flags.layout === 'ready' || flags.layout === 'needs-mapping';
      setHidden(section, !interactive);
      if (!interactive) return;
      const rows = checkRows(state, controller);
      reconcile(list, rows, (row) => `${row.key}:${row.available ? 'a' : 'u'}`, createRow, updateRow);
      setHidden(list, rows.length === 0);
      // Without a list of checks the heading would promise more than is shown.
      if (heading) setText(heading, state.checks ? 'What Lens can check here' : 'Suggested questions');
      setHidden(boundary, !state.checks);
      // The drawer has no Estimate menu: forecasts are asked for here like any question.
      setText(boundary, BOUNDARY_WORDS[boundaryOf(state.estimates?.map((item) => item.id), false)]);

      const enabled = state.question.enabled;
      setAttr(input, 'placeholder', state.question.placeholder);
      // readOnly + aria-disabled rather than disabled: a field that is switched off while
      // the viewer is typing keeps its focus, text and caret.
      if (input.readOnly === enabled) input.readOnly = !enabled;
      setUnavailable(input, !enabled);
      setUnavailable(submit, !enabled);
    },
  };
}

// ── Answer ──────────────────────────────────────────────────────────────────

export interface AnswerSection extends Section {
  readonly operands: DataTable;
  /** Open the working or the selection and return the control to focus, if the answer has it. */
  reveal(part: 'work' | 'selection'): HTMLElement | null;
}

export function createAnswerSection(context: PanelContext): AnswerSection {
  const { doc, controller } = context;
  const { section, heading } = sectionElement(doc, 'fl-answer', { heading: ANSWER_HEADINGS.ok });

  const expired = el(doc, 'div', 'fl-expired');
  const expiredText = el(doc, 'p', undefined, EXPIRED_TEXT);
  expiredText.id = 'fl-expired-text';
  const rerun = button(doc, 'Run again', 'fl-btn fl-btn-primary');
  expired.append(expiredText, rerun);

  const main = el(doc, 'div', 'fl-answer-main');
  const question = el(doc, 'p', 'fl-question');
  const headline = createHeadline(doc);
  // Under every answer: what it rests on.
  const rests = el(doc, 'p', 'fl-rests');
  // A checked answer says so, in a word: statistics and estimates carry their own label.
  const kind = el(doc, 'p', 'fl-answer-kind');
  kind.append(createKindTag(doc, 'checked'));
  main.append(kind, question, headline.element, rests);

  const selection = el(doc, 'div', 'fl-selection');
  selection.id = 'fl-selection';
  const work = el(doc, 'div', 'fl-work');
  work.id = 'fl-work';
  const steps = el(doc, 'ol', 'fl-steps');
  steps.setAttribute('role', 'list');
  const operands = createDataTable({
    doc,
    id: 'fl-operands',
    activeRows: true,
    onActiveChange: context.activeRowChanged,
  });
  work.append(el(doc, 'h4', 'fl-h', 'Work'), steps, operands.element);

  const workToggle = disclosure(doc, 'Show work', work);
  const copy = button(doc, 'Copy brief', 'fl-btn fl-btn-primary');
  const selectionToggle = disclosure(doc, 'Change selection', selection);
  // The copy confirmation sits at the end of the row, so it takes no room until it is shown.
  const status = el(doc, 'p', 'fl-status');
  const actions = el(doc, 'div', 'fl-actions');
  actions.append(copy, workToggle, selectionToggle, status);

  // The fine print: what the answer is about, and what it leaves out.
  const details = el(doc, 'div', 'fl-details');
  const scope = el(doc, 'dl', 'fl-scope-lines');
  const notes = el(doc, 'ul', 'fl-notes');
  notes.setAttribute('role', 'list');
  details.append(scope, notes);

  section.append(expired, main, actions, selection, work, details);

  let workOpen = false;
  let selectionOpen = false;
  let answerId: string | null = null;
  let last: { state: PanelState; flags: DrawFlags } | null = null;
  let controlCount = 0;
  const redraw = (): void => {
    if (last) update(last.state, last.flags);
  };

  workToggle.addEventListener('click', () => {
    if (isUnavailable(workToggle)) return;
    workOpen = !workOpen;
    redraw();
    context.activeRowChanged();
  });
  selectionToggle.addEventListener('click', () => {
    selectionOpen = !selectionOpen;
    redraw();
  });
  rerun.addEventListener('click', () => controller.rerun());
  copy.addEventListener('click', () => {
    if (isUnavailable(copy)) return;
    // Read the state now: an answer that has just expired must not be copied.
    const answer = controller.getState().answer;
    if (!answer || answer.expired || answer.brief === '') return;
    void context.copy(answer.brief).then((copied) => {
      if (!context.alive()) return;
      if (copied) controller.didCopy('brief');
      context.flash(status, copied ? 'Brief copied.' : COPY_FAILED);
    });
  });

  function drawScopeLine(line: HTMLElement, item: ScopeLine): void {
    setText(line.firstElementChild as Element, item.label);
    setText(line.lastElementChild as Element, item.value);
  }

  function drawStep(item: HTMLElement, step: WorkStep): void {
    const [label, expression, result] = Array.from(item.children);
    setText(label as Element, step.label);
    setText(expression as Element, step.expression);
    // A step whose expression only repeats its label ("Feb" / "Feb") is said once.
    const repeated = step.expression.trim() === '' || step.expression.trim() === step.label.trim();
    setHidden(expression as HTMLElement, repeated);
    setText(result as Element, step.result);
  }

  function createControl(control: SelectionControl): HTMLElement {
    const field = el(doc, 'div', 'fl-field');
    const select = el(doc, 'select', 'fl-select');
    controlCount += 1;
    select.id = `fl-selection-${controlCount}`;
    const label = el(doc, 'label', 'fl-label');
    label.htmlFor = select.id;
    select.addEventListener('change', () => {
      pendingSelects.add(select);
      controller.changeSelection(control.id, select.value);
    });
    field.append(label, select);
    return field;
  }

  function update(state: PanelState, flags: DrawFlags): void {
    last = { state, flags };
    const answer = state.answer;
    setHidden(section, answer === null);
    if (!answer) {
      answerId = null;
      operands.clearActive();
      return;
    }
    const hasWork = answer.work.length > 0 || answer.operands.rows.length > 0;
    const hasBrief = answer.brief !== '';
    const hasSelection = answer.selection.length > 0;
    if (answer.id !== answerId) {
      answerId = answer.id;
      // An answer that asks for a choice shows the choice.
      if (answer.status === 'needs-input' && hasSelection) selectionOpen = true;
    }
    // The viewer's choice to see the work or the selection is kept; an expired answer
    // shows no work until it has been run again.
    const showWork = workOpen && hasWork && !answer.expired;
    const showSelection = selectionOpen && hasSelection;

    setAttr(section, 'data-status', answer.status);
    setAttr(section, 'data-expired', answer.expired ? 'true' : null);
    if (heading) setText(heading, ANSWER_HEADINGS[answer.status]);
    setHidden(expired, !answer.expired);
    setText(question, answer.question);
    setHidden(question, answer.question === '');
    headline.update(answer);
    // Only a worked-out answer is "Checked" and rests on source values; one Lens declines is neither.
    const worked = answer.status === 'ok' && !answer.expired;
    setHidden(kind, answer.status !== 'ok');
    setText(rests, worked ? restsOn(answer, state) : '');
    setHidden(rests, !worked);
    reconcile(
      scope,
      answer.scope,
      indexKey,
      () => {
        const line = el(doc, 'div', 'fl-scope-line');
        line.append(el(doc, 'dt'), el(doc, 'dd'));
        return line;
      },
      drawScopeLine,
    );
    setHidden(scope, answer.scope.length === 0);
    reconcile(
      notes,
      answer.notes,
      indexKey,
      () => el(doc, 'li'),
      (item, note) => setText(item, note),
    );
    setHidden(notes, answer.notes.length === 0);
    setHidden(details, answer.scope.length === 0 && answer.notes.length === 0);

    setHidden(actions, !hasWork && !hasBrief && !hasSelection);
    setHidden(workToggle, !hasWork);
    setHidden(copy, !hasBrief);
    setHidden(selectionToggle, !hasSelection);
    setUnavailable(workToggle, answer.expired);
    setUnavailable(copy, answer.expired);
    setAttr(workToggle, 'aria-describedby', answer.expired ? expiredText.id : null);
    setAttr(copy, 'aria-describedby', answer.expired ? expiredText.id : null);

    setExpanded(selectionToggle, selection, showSelection);
    if (showSelection) {
      reconcile(
        selection,
        answer.selection,
        (control) => control.id,
        createControl,
        (field, control) => {
          setText(field.firstElementChild as Element, control.label);
          syncSelect(doc, field.lastElementChild as HTMLSelectElement, control.options, control.value, flags.settled);
        },
      );
    }

    setExpanded(workToggle, work, showWork);
    if (showWork) {
      reconcile(
        steps,
        answer.work,
        indexKey,
        () => {
          const item = el(doc, 'li', 'fl-step');
          item.append(
            el(doc, 'span', 'fl-step-label'),
            el(doc, 'span', 'fl-step-expr'),
            el(doc, 'span', 'fl-step-result'),
          );
          return item;
        },
        drawStep,
      );
      setHidden(steps, answer.work.length === 0);
      operands.update(answer.operands);
      setHidden(operands.element, answer.operands.rows.length === 0);
    } else {
      operands.clearActive();
    }
  }

  return {
    element: section,
    operands,
    update,
    reveal(part) {
      const toggle = part === 'work' ? workToggle : selectionToggle;
      if (toggle.closest('[hidden]') !== null || isUnavailable(toggle)) return null;
      if (part === 'work') workOpen = true;
      else selectionOpen = true;
      redraw();
      context.activeRowChanged();
      return toggle;
    },
  };
}

// ── Key figures ─────────────────────────────────────────────────────────────

/** Up to four verified values at a glance. Each opens the answer it comes from. */
export function createFiguresSection(context: PanelContext): Section {
  const { doc, controller } = context;
  const { section } = sectionElement(doc, 'fl-key-figures', { heading: 'Key figures' });
  const tiles = createFigureTiles(doc, (id) => controller.runFigure?.(id));
  section.append(tiles.element);
  return {
    element: section,
    update(state, flags) {
      const figures = flags.layout === 'ready' && typeof controller.runFigure === 'function' ? (state.figures ?? []) : [];
      setHidden(section, figures.length === 0);
      if (figures.length > 0) tiles.update(figures);
    },
  };
}

// ── Source values ───────────────────────────────────────────────────────────

export interface EvidenceSection extends Section {
  readonly table: DataTable;
  /** Open the table and return the control to focus. */
  reveal(): HTMLElement | null;
}

/** Every source value the viewer may inspect, one step away: closed until asked for. */
export function createEvidenceSection(context: PanelContext): EvidenceSection {
  const { doc } = context;
  const { section } = sectionElement(doc, 'fl-evidence', { label: 'Source values' });
  const body = el(doc, 'div', 'fl-evidence-body');
  body.id = 'fl-evidence-body';
  const toggle = button(doc, '', 'fl-section-toggle fl-disclosure');
  toggle.setAttribute('aria-expanded', 'false');
  toggle.setAttribute('aria-controls', body.id);
  const name = el(doc, 'span', undefined, 'Source values');
  const note = el(doc, 'span', 'fl-section-note');
  toggle.append(name, note);
  const table = createDataTable({
    doc,
    id: 'fl-evidence',
    activeRows: true,
    onActiveChange: context.activeRowChanged,
    // The control that opens the table already names it and gives its summary.
    captionHidden: true,
  });
  body.append(table.element);
  section.append(toggle, body);

  let open = false;
  let last: PanelState | null = null;

  function draw(state: PanelState): void {
    last = state;
    setHidden(section, state.evidence === null);
    setText(note, state.evidenceSummary);
    setExpanded(toggle, body, open && state.evidence !== null);
    // Only an open table is drawn: a closed one costs nothing, however many rows it has.
    if (state.evidence && open) table.update(state.evidence, state.evidenceSummary);
    else table.clearActive();
  }

  toggle.addEventListener('click', () => {
    open = !open;
    if (last) draw(last);
    context.activeRowChanged();
  });

  return {
    element: section,
    table,
    update: draw,
    reveal() {
      if (section.hasAttribute('hidden')) return null;
      open = true;
      if (last) draw(last);
      return toggle;
    },
  };
}

// ── Developer details ───────────────────────────────────────────────────────

export interface DeveloperSection extends Section {
  /** Open the details and return the control to focus. */
  reveal(): HTMLElement;
}

export function createDeveloperSection(context: PanelContext): DeveloperSection {
  const { doc, controller } = context;
  const { section } = sectionElement(doc, 'fl-dev', { label: 'Developer details' });
  const body = el(doc, 'div', 'fl-dev-body');
  body.id = 'fl-developer';
  // Out of the viewer's way: a line of plain text at the foot of the investigation.
  const toggle = disclosure(doc, 'Developer details', body, 'fl-btn fl-btn-quiet fl-disclosure');

  const fields = createFieldsTable(context, 'developer');
  const tools = plainTable(doc, 'fl-tools', 'Tools', ['Tool', 'Status', 'Reason', 'Hint']);

  const diagnostics = el(doc, 'div', 'fl-dev-block');
  const diagnosticList = el(doc, 'ul', 'fl-list');
  diagnosticList.setAttribute('role', 'list');
  const noDiagnostics = el(doc, 'p', 'fl-muted', 'No diagnostics.');
  diagnostics.append(el(doc, 'h4', 'fl-h4', 'Diagnostics'), diagnosticList, noDiagnostics);

  const mapping = el(doc, 'div', 'fl-dev-block');
  const mappingHeading = el(doc, 'h4', 'fl-h4', 'Mapping');
  mappingHeading.id = 'fl-dev-mapping-heading';
  const json = el(doc, 'pre', 'fl-json');
  json.tabIndex = 0;
  json.setAttribute('role', 'region');
  json.setAttribute('aria-labelledby', mappingHeading.id);
  const copyMapping = button(doc, 'Copy mapping');
  const reset = button(doc, 'Reset corrections');
  const status = el(doc, 'p', 'fl-status');
  const mappingActions = el(doc, 'div', 'fl-actions');
  mappingActions.append(copyMapping, reset, status);
  mapping.append(mappingHeading, json, mappingActions);

  body.append(fields.element, tools.element, diagnostics, mapping);
  section.append(toggle, body);

  let open = false;
  let last: { state: PanelState; flags: DrawFlags } | null = null;

  toggle.addEventListener('click', () => {
    open = !open;
    if (last) update(last.state, last.flags);
  });
  copyMapping.addEventListener('click', () => {
    const text = controller.getState().developer.mappingJson;
    if (text === '') return;
    void context.copy(text).then((copied) => {
      if (!context.alive()) return;
      if (copied) controller.didCopy('mapping');
      context.flash(status, copied ? 'Mapping copied.' : COPY_FAILED);
    });
  });
  reset.addEventListener('click', () => controller.resetMapping());

  function drawDiagnostic(item: HTMLElement, diagnostic: Diagnostic): void {
    setAttr(item, 'data-severity', diagnostic.severity);
    const [severity, code, message, where] = Array.from(item.children);
    setText(severity as Element, SEVERITY_LABELS[diagnostic.severity]);
    setText(code as Element, diagnostic.code);
    setText(message as Element, diagnostic.message);
    const location: string[] = [];
    if (diagnostic.path) location.push(`Path ${diagnostic.path}`);
    if (diagnostic.field) location.push(`Field ${diagnostic.field}`);
    if (diagnostic.tool) location.push(`Tool ${diagnostic.tool}`);
    setText(where as Element, location.join(', '));
    setHidden(where as HTMLElement, location.length === 0);
  }

  function update(state: PanelState, flags: DrawFlags): void {
    last = { state, flags };
    setExpanded(toggle, body, open);
    if (!open) return;
    const developer = state.developer;
    fields.update(developer.fields, flags.settled);
    reconcile(
      tools.body,
      developer.tools,
      (entry) => entry.tool,
      () => {
        const row = el(doc, 'tr');
        const header = el(doc, 'th', 'fl-nowrap');
        header.setAttribute('scope', 'row');
        row.append(header, el(doc, 'td', 'fl-nowrap'), el(doc, 'td', 'fl-prose'), el(doc, 'td', 'fl-prose'));
        return row;
      },
      (row, entry) => {
        const [tool, eligible, reason, hint] = Array.from(row.children);
        setText(tool as Element, TOOL_LABELS[entry.tool] ?? entry.tool);
        setText(eligible as Element, entry.eligible ? 'Eligible' : 'Not eligible');
        setText(reason as Element, entry.reason ?? '');
        setText(hint as Element, entry.hint ?? '');
      },
    );
    reconcile(
      diagnosticList,
      developer.diagnostics,
      indexKey,
      () => {
        const item = el(doc, 'li', 'fl-diag');
        item.append(
          el(doc, 'span', 'fl-diag-severity'),
          doc.createTextNode(' '),
          el(doc, 'code', 'fl-code'),
          el(doc, 'p'),
          el(doc, 'p', 'fl-muted'),
        );
        return item;
      },
      drawDiagnostic,
    );
    setHidden(diagnosticList, developer.diagnostics.length === 0);
    setHidden(noDiagnostics, developer.diagnostics.length > 0);
    setText(json, developer.mappingJson);
    setHidden(json, developer.mappingJson === '');
    setHidden(copyMapping, developer.mappingJson === '');
    setHidden(reset, !developer.hasSessionMapping);
    setHidden(mappingActions, developer.mappingJson === '' && !developer.hasSessionMapping);
  }

  return {
    element: section,
    update,
    reveal() {
      open = true;
      if (last) update(last.state, last.flags);
      return toggle;
    },
  };
}
