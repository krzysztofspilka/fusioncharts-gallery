/**
 * A Lens-owned view: the verified sentence, the figure that supports it, the next checks
 * and the brief, composed as one thing.
 *
 * The figure is a chart drawn by the caller with FusionCharts in `chartElement` (a
 * light-DOM element slotted into the view), or a sortable table, one labelled value, a
 * prompt to choose fields, or a message. A chart that comes with its rows can be switched
 * to the table and back.
 *
 * The view draws the same session state as the drawer and the modal. Choosing a check
 * here answers it here; the working, the selection and the full source table open in the
 * drawer or modal, at that part. Without a controller the view is the figure alone.
 */
import type { CreateInlineViewFn, InlineViewState, PanelFocus, PanelState, ToolbarView } from '../types';
import { copyText } from './clipboard';
import { button, containKeys, createShell, el, isUnavailable, reconcile, setAttr, setHidden, setText, setUnavailable } from './dom';
import { createFigureTiles } from './figures';
import { COPY_FAILED, EXPIRED_TEXT, checkRows, createHeadline, noticeLabel, noticeQuestion, restsOn } from './sections';
import { createInlineEstimate } from './estimate';
import { createKindTag } from './kind';
import type { CheckRow } from './sections';
import { createDataTable } from './table';
import { watchTheme } from './theme';

const isHidden = (node: Element): boolean => node.hasAttribute('hidden');
const PICKER_PROMPT = 'Choose the fields to show in this view.';
const FLASH_DURATION = 4000;

export const createInlineView: CreateInlineViewFn = ({ container, state, controller, onRequestMapping, onOpen, tools }) => {
  const doc = container.ownerDocument;
  const shell = createShell(doc, 'view');
  const composed = controller !== undefined;
  /** A Lens toolbar in the entry slot carries the checks, the views and the actions. */
  const hasToolbar = tools === 'toolbar';

  const section = el(doc, 'section', 'fl-view');
  section.setAttribute('aria-labelledby', 'fl-view-title');

  // ── Head: what this is, the population in view, and the way into the full analysis ──
  const head = el(doc, 'header', 'fl-view-head');
  const context = el(doc, 'div', 'fl-view-context');
  const title = el(doc, 'h3', 'fl-view-title');
  title.id = 'fl-view-title';
  const scope = el(doc, 'span', 'fl-view-scope');
  context.append(title, scope);
  const entrySlot = el(doc, 'slot');
  entrySlot.setAttribute('name', 'entry');
  // A toolbar is a row of its own under the head; a single entry sits beside the title.
  const toolbarRow = el(doc, 'div', 'fl-view-tools');
  if (hasToolbar) {
    head.append(context);
    toolbarRow.append(entrySlot);
  } else {
    head.append(context, entrySlot);
  }

  // ── Answer ──
  const answer = el(doc, 'div', 'fl-view-answer');
  answer.setAttribute('role', 'group');
  answer.setAttribute('aria-label', 'Answer');
  answer.tabIndex = -1;
  const expired = el(doc, 'div', 'fl-expired');
  const expiredText = el(doc, 'p', undefined, EXPIRED_TEXT);
  expiredText.id = 'fl-view-expired-text';
  const rerun = button(doc, 'Run again', 'fl-btn fl-btn-primary');
  expired.append(expiredText, rerun);
  const notice = el(doc, 'div', 'fl-section fl-notice');
  const noticeKind = el(doc, 'p', 'fl-notice-label');
  const noticeQuestionText = el(doc, 'p', 'fl-question');
  const noticeMessage = el(doc, 'p', 'fl-notice-message');
  const noticeHint = el(doc, 'p', 'fl-muted');
  notice.append(noticeKind, noticeQuestionText, noticeMessage, noticeHint);
  const main = el(doc, 'div', 'fl-answer-main');
  const question = el(doc, 'p', 'fl-question');
  const headline = createHeadline(doc);
  // Under every answer: what it rests on.
  const rests = el(doc, 'p', 'fl-rests');
  // A checked answer says so, in a word, as statistics and estimates do.
  const kind = el(doc, 'p', 'fl-answer-kind');
  kind.append(createKindTag(doc, 'checked'));
  main.append(kind, question, headline.element, rests);
  answer.append(expired, notice, main);
  // A statistic or an estimate asked here shows here, with its label; its evidence opens in the drawer.
  const estimate = controller
    ? createInlineEstimate({ doc, controller, ...(onOpen ? { onOpen: (trigger: HTMLElement) => onOpen(trigger, 'work') } : {}) })
    : null;
  if (estimate) answer.append(estimate.element);

  // ── The checks, and chart or table ──
  const bar = el(doc, 'div', 'fl-view-bar');
  const tabs = el(doc, 'div', 'fl-tabs');
  tabs.setAttribute('role', 'group');
  tabs.setAttribute('aria-label', 'Checks');
  const more = button(doc, '', 'fl-tab fl-tab-more');
  const toggle = el(doc, 'div', 'fl-tabs fl-figure-toggle');
  toggle.setAttribute('role', 'group');
  toggle.setAttribute('aria-label', 'Show as');
  const asChart = button(doc, 'Chart', 'fl-tab');
  const asTable = button(doc, 'Table', 'fl-tab');
  toggle.append(asChart, asTable);
  bar.append(tabs, toggle);

  // ── Figure ──
  const figure = el(doc, 'div', 'fl-figure');
  const figureSlot = el(doc, 'slot');
  figureSlot.setAttribute('name', 'figure');
  const value = el(doc, 'dl', 'fl-value');
  const valueLabel = el(doc, 'dt');
  const valueFigure = el(doc, 'dd');
  value.append(valueLabel, valueFigure);
  const message = el(doc, 'p', 'fl-wrap');
  const unlock = el(doc, 'p', 'fl-muted fl-wrap');
  const choose = button(doc, 'Choose fields');
  const actions = el(doc, 'div', 'fl-view-actions');
  actions.append(choose);
  const table = createDataTable({ doc, id: 'fl-view-table', sortable: true });
  const figureTiles = createFigureTiles(doc, (id) => {
    expecting = true;
    controller?.runFigure?.(id);
  });
  figure.append(figureSlot, value, message, unlock, actions, table.element, figureTiles.element);

  // ── Foot: take the answer with you, or look behind it ──
  const foot = el(doc, 'footer', 'fl-view-foot');
  const copy = button(doc, 'Copy brief');
  const showWork = button(doc, 'Show work', 'fl-btn fl-btn-quiet');
  const changeSelection = button(doc, 'Change selection', 'fl-btn fl-btn-quiet');
  const status = el(doc, 'p', 'fl-status');
  foot.append(copy, showWork, changeSelection, status);

  const live = el(doc, 'div', 'fl-sr');
  live.setAttribute('role', 'status');
  live.setAttribute('aria-live', 'polite');
  live.setAttribute('aria-atomic', 'true');

  if (hasToolbar) section.append(head, toolbarRow, answer, figure, live);
  else section.append(head, answer, bar, figure, foot, live);
  shell.root.append(section);

  // Light-DOM children, slotted into the frame: the chart is drawn by FusionCharts in
  // the page's own tree, and the entry stays visible to the page as an entry.
  const chartElement = el(doc, 'div');
  chartElement.setAttribute('slot', 'figure');
  const entryContainer = el(doc, 'div');
  entryContainer.setAttribute('slot', 'entry');
  shell.host.append(chartElement, entryContainer);

  let figureState: InlineViewState = state;
  let panelState: PanelState | null = null;
  let showTable = false;
  let showFigures = false;
  let destroyed = false;
  /** The viewer just asked for something here: the answer that follows is theirs to hear. */
  let expecting = false;
  let announced: string | null = null;
  let flashTimer: ReturnType<typeof setTimeout> | null = null;

  const announce = (text: string): void => {
    if (text !== '') live.replaceChildren(el(doc, 'p', undefined, text));
  };

  function flash(text: string): void {
    setText(status, text);
    announce(text);
    if (flashTimer !== null) clearTimeout(flashTimer);
    flashTimer = setTimeout(() => {
      flashTimer = null;
      setText(status, '');
    }, FLASH_DURATION);
  }

  const open = (trigger: HTMLElement, focus: PanelFocus): void => onOpen?.(trigger, focus);

  choose.addEventListener('click', () => {
    if (onRequestMapping) onRequestMapping();
    else open(choose, 'answer');
  });
  rerun.addEventListener('click', () => {
    expecting = true;
    controller?.rerun();
  });
  copy.addEventListener('click', () => {
    if (!controller || isUnavailable(copy)) return;
    // Read the state now: an answer that has just expired must not be copied.
    const current = controller.getState().answer;
    if (!current || current.expired || current.brief === '') return;
    void copyText(doc, current.brief, shell.root).then((copied) => {
      if (destroyed) return;
      if (copied) controller.didCopy('brief');
      flash(copied ? 'Brief copied.' : COPY_FAILED);
    });
  });
  showWork.addEventListener('click', () => {
    if (!isUnavailable(showWork)) open(showWork, 'work');
  });
  changeSelection.addEventListener('click', () => open(changeSelection, 'selection'));
  more.addEventListener('click', () => open(more, 'checks'));
  asChart.addEventListener('click', () => {
    showTable = false;
    drawFigure();
  });
  asTable.addEventListener('click', () => {
    showTable = true;
    drawFigure();
  });

  const tabRows = new WeakMap<HTMLElement, CheckRow>();
  function createTab(row: CheckRow): HTMLButtonElement {
    const control = button(doc, '', 'fl-tab');
    control.addEventListener('click', () => {
      expecting = true;
      tabRows.get(control)?.run();
    });
    tabRows.set(control, row);
    return control;
  }

  function drawFigure(): void {
    const next = figureState;
    const chart = next.kind === 'chart';
    const shown = next.kind === 'message' ? undefined : next.table;
    const tableOnly = !chart && shown !== undefined;
    const figuresVisible = showFigures && composed;
    const tableVisible = !figuresVisible && shown !== undefined && (tableOnly || showTable);

    // Chart or table: offered only when the chart came with its rows.
    setHidden(toggle, !(chart && shown !== undefined));
    setAttr(asChart, 'aria-pressed', tableVisible ? 'false' : 'true');
    setAttr(asTable, 'aria-pressed', tableVisible ? 'true' : 'false');
    setHidden(figureSlot, !chart || tableVisible || figuresVisible);
    setHidden(figureTiles.element, !figuresVisible);
    if (figuresVisible) figureTiles.update(panelState?.figures ?? []);

    const single = next.kind === 'value' && !figuresVisible ? next.value : undefined;
    setHidden(value, single === undefined);
    setText(valueLabel, single?.label ?? '');
    setText(valueFigure, single?.value ?? '');

    const text = next.message ?? (next.kind === 'picker' ? PICKER_PROMPT : '');
    setText(message, text);
    setHidden(message, text === '');
    setText(unlock, next.unlock ?? '');
    setHidden(unlock, !next.unlock);
    setHidden(actions, next.kind !== 'picker' || (onRequestMapping === undefined && onOpen === undefined));

    setHidden(table.element, !tableVisible);
    if (shown && tableVisible) table.update(shown);
    setHidden(bar, isHidden(tabs) && isHidden(toggle));
  }

  function drawHead(): void {
    const shownTitle = panelState && panelState.title !== '' ? panelState.title : figureState.title;
    setText(title, shownTitle);
    // A table whose caption repeats the title carries the name by itself.
    const shown = figureState.kind === 'message' || figureState.kind === 'chart' ? undefined : figureState.table;
    const repeated = !composed && shown !== undefined && shown.caption.trim().toLowerCase() === shownTitle.trim().toLowerCase();
    title.classList.toggle('fl-sr', repeated);
    setText(scope, panelState?.scopeLabel ?? '');
    setHidden(scope, scope.textContent === '');
  }

  function drawSession(next: PanelState): void {
    const settled = next.phase !== 'working';
    const shown = next.answer;

    // The answer follows the state at once: it must show that it expired straight away.
    // "Run again" waits until the new data has been read, so a view that re-answers by
    // itself does not flash a prompt.
    setAttr(answer, 'data-expired', shown?.expired ? 'true' : null);
    setAttr(section, 'data-expired', shown?.expired ? 'true' : null);
    setHidden(expired, !(shown?.expired && settled));
    setHidden(main, shown === null);
    if (shown) {
      setAttr(answer, 'data-status', shown.status);
      setText(question, shown.question);
      setHidden(question, shown.question === '');
      headline.update(shown);
      // Only a worked-out answer is "Checked" and rests on source values; one Lens declines (a missing value, say) is neither.
      const worked = shown.status === 'ok' && !shown.expired;
      setHidden(kind, shown.status !== 'ok');
      setText(rests, worked ? restsOn(shown, next) : '');
      setHidden(rests, !worked);
    }
    const hasBrief = shown !== null && shown.brief !== '';
    const hasWork = shown !== null && (shown.work.length > 0 || shown.operands.rows.length > 0);
    setHidden(foot, shown === null);
    setHidden(copy, !hasBrief);
    setHidden(showWork, !hasWork || onOpen === undefined);
    setHidden(changeSelection, shown === null || shown.selection.length === 0 || onOpen === undefined);
    setUnavailable(copy, shown?.expired === true);
    setUnavailable(showWork, shown?.expired === true);
    setAttr(copy, 'aria-describedby', shown?.expired ? expiredText.id : null);
    setAttr(showWork, 'aria-describedby', shown?.expired ? expiredText.id : null);

    // While the data is read again the last settled head, notice and checks stay put.
    if (settled) {
      panelState = next;
      drawHead();
      if (showFigures) figureTiles.update(next.figures ?? []);
      const text = next.notice;
      setHidden(notice, text === null);
      if (text) {
        setAttr(notice, 'data-tone', text.tone);
        const kind = noticeLabel(text, next, next.phase === 'working' ? 'ready' : next.phase);
        setText(noticeKind, kind);
        setHidden(noticeKind, kind === '');
        const asked = noticeQuestion(text, next);
        setText(noticeQuestionText, asked);
        setHidden(noticeQuestionText, asked === '');
        setText(noticeMessage, text.message);
        setText(noticeHint, text.hint ?? '');
        setHidden(noticeHint, !text.hint);
      }
      const rows = next.phase === 'ready' ? checkRows(next, controller as NonNullable<typeof controller>) : [];
      const available = rows.filter((row) => row.available);
      const unavailable = rows.length - available.length;
      const controls = reconcile(tabs, [...available, null], (row) => (row ? row.key : 'more'), (row) => (row ? createTab(row) : more), () => undefined);
      available.forEach((row, index) => {
        const control = controls[index] as HTMLButtonElement;
        tabRows.set(control, row);
        setText(control, row.name === '' ? row.text : row.name);
        setAttr(control, 'title', row.name === '' ? null : row.text);
        setAttr(control, 'aria-pressed', row.current ? 'true' : 'false');
      });
      setText(more, unavailable === 1 ? '1 more needs other data' : `${unavailable} more need other data`);
      setHidden(more, unavailable === 0 || onOpen === undefined);
      setHidden(tabs, available.length === 0 && isHidden(more));
      setHidden(bar, isHidden(tabs) && isHidden(toggle));
    }
    estimate?.update(next);
    setHidden(answer, shown === null && isHidden(notice) && !next.estimate);

    if (settled && shown && !shown.expired && announced !== shown.id) {
      announced = shown.id;
      // Only what the viewer asked for here is announced here: the first answer is
      // already on screen when they arrive, and a drawer announces its own.
      if (expecting) announce(shown.headline);
      expecting = false;
    }
  }

  function update(next: InlineViewState): void {
    figureState = next;
    if (next.kind !== 'chart') showTable = false;
    drawHead();
    drawFigure();
  }

  setHidden(answer, true);
  setHidden(foot, true);
  setHidden(tabs, true);
  setHidden(notice, true);
  update(state);
  container.append(shell.host);
  const releaseKeys = containKeys(shell.root);
  const stopTheme = watchTheme(doc, shell.host, shell.setTheme);
  let unsubscribe: (() => void) | null = null;
  if (controller) {
    drawSession(controller.getState());
    unsubscribe = controller.subscribe(drawSession);
  }

  return {
    element: shell.host,
    chartElement,
    entryContainer,
    update,
    setView(next: ToolbarView) {
      showTable = next === 'table';
      showFigures = next === 'figures';
      drawFigure();
    },
    destroy() {
      if (destroyed) return;
      destroyed = true;
      unsubscribe?.();
      unsubscribe = null;
      if (flashTimer !== null) clearTimeout(flashTimer);
      flashTimer = null;
      releaseKeys();
      stopTheme();
      shell.host.remove();
    },
  };
};
