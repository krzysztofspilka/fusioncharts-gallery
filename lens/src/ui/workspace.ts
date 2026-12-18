/**
 * The workspace: one review across several sources, on a full page.
 *
 *   Sources         every view of the installation: what it covers, its most useful
 *                   verified finding, and whether it is part of the review
 *   Investigation   the source that is open, drawn by the same component as the drawer
 *                   and the modal; or, with none open, what each reviewed source establishes
 *   Review          where the sources do not line up, and one brief to send
 *
 * Sources are shown side by side. Nothing here joins them or adds a figure from one to a
 * figure from another, and nothing suggests it could.
 *
 * `createWorkspace` fills the element a host gives it (its own route). When no workspace
 * is mounted, `createWorkspaceDialog` shows the same component in a full-window dialog.
 */
import type {
  CreateWorkspaceDialogFn,
  CreateWorkspaceFn,
  Investigation,
  PanelController,
  ScopeLine,
  WorkspaceController,
  WorkspaceSource,
  WorkspaceState,
} from '../types';
import { copyText } from './clipboard';
import { button, containKeys, createShell, el, reconcile, setAttr, setHidden, setText, setUnavailable, isUnavailable } from './dom';
import { createInvestigation } from './investigation';
import { deepActiveElement, focusTarget, trapTab } from './panel';
import { saveFile } from './save';
import { ANSWER_HEADINGS, COPY_FAILED } from './sections';
import { watchTheme } from './theme';

const FLASH_DURATION = 4000;
const KIND_LABELS: Readonly<Record<WorkspaceSource['kind'], string>> = { chart: 'Chart', rows: 'Rows', table: 'Table' };
const STATUS_NOTES: Readonly<Record<WorkspaceSource['status'], string>> = {
  working: 'Reading…',
  ready: '',
  'needs-mapping': 'Needs a choice of fields',
  oversize: 'Too large to analyse',
  unavailable: 'Cannot be analysed',
};
export const SIDE_BY_SIDE = 'Sources are shown side by side. Lens never joins them or adds one to another.';

interface Built {
  readonly element: HTMLElement;
  destroy(): void;
}

/** The workspace's content, built into `scratch`'s shadow tree. */
function buildWorkspace(doc: Document, controller: WorkspaceController, scratch: Node & ParentNode, onDownload?: () => void): Built {
  const element = el(doc, 'div', 'fl-workspace');
  element.setAttribute('data-fl-surface', '');
  element.tabIndex = -1;

  // ── Head ──
  const head = el(doc, 'header', 'fl-ws-head');
  const heading = el(doc, 'h2', 'fl-ws-title', 'Review');
  heading.id = 'fl-ws-title';
  const summary = el(doc, 'p', 'fl-muted');
  head.append(heading, summary);
  element.setAttribute('role', 'region');
  element.setAttribute('aria-labelledby', heading.id);

  // ── Sources ──
  const sources = el(doc, 'section', 'fl-ws-sources');
  const sourcesHeading = el(doc, 'h3', 'fl-h', 'Sources');
  sourcesHeading.id = 'fl-ws-sources-heading';
  sources.setAttribute('aria-labelledby', sourcesHeading.id);
  const sourceList = el(doc, 'ul', 'fl-ws-list');
  sourceList.setAttribute('role', 'list');
  const noSources = el(doc, 'p', 'fl-muted', 'There are no sources on this page yet. A chart, a table or a Lens view becomes a source as soon as it exists.');
  sources.append(sourcesHeading, sourceList, noSources);

  // ── Main: the open source, or what each reviewed source establishes ──
  const main = el(doc, 'section', 'fl-ws-main');
  main.tabIndex = -1;
  const overview = el(doc, 'div', 'fl-ws-overview');
  const overviewHeading = el(doc, 'h3', 'fl-h', 'What each source establishes');
  const findings = el(doc, 'ol', 'fl-ws-findings');
  findings.setAttribute('role', 'list');
  const noFindings = el(doc, 'p', 'fl-muted', 'Add a source to the review to see its finding here.');
  overview.append(overviewHeading, findings, noFindings);
  const open = el(doc, 'div', 'fl-ws-open');
  const openHead = el(doc, 'div', 'fl-ws-open-head');
  const openText = el(doc, 'div', 'fl-header-text');
  const openTitle = el(doc, 'h3', 'fl-title');
  openTitle.id = 'fl-ws-open-title';
  const openScope = el(doc, 'p', 'fl-meta');
  openText.append(openTitle, openScope);
  const back = button(doc, 'Back to the review', 'fl-btn fl-btn-quiet');
  openHead.append(openText, back);
  const openBody = el(doc, 'div', 'fl-ws-open-body');
  open.append(openHead, openBody);
  main.setAttribute('aria-labelledby', openTitle.id);
  main.append(overview, open);

  // ── Review: how the sources line up, and the brief ──
  const review = el(doc, 'section', 'fl-ws-review');
  const coverageHeading = el(doc, 'h3', 'fl-h', 'How the sources line up');
  coverageHeading.id = 'fl-ws-coverage-heading';
  review.setAttribute('aria-labelledby', coverageHeading.id);
  const coverage = el(doc, 'ul', 'fl-notes');
  coverage.setAttribute('role', 'list');
  const noCoverage = el(doc, 'p', 'fl-muted');
  const sideBySide = el(doc, 'p', 'fl-boundary', SIDE_BY_SIDE);
  const briefHeading = el(doc, 'h3', 'fl-h', 'Review brief');
  briefHeading.id = 'fl-ws-brief-heading';
  const brief = el(doc, 'pre', 'fl-json fl-ws-brief');
  brief.tabIndex = 0;
  brief.setAttribute('role', 'region');
  brief.setAttribute('aria-labelledby', briefHeading.id);
  const copy = button(doc, 'Copy brief', 'fl-btn fl-btn-primary');
  const download = button(doc, 'Download brief', 'fl-btn');
  const status = el(doc, 'p', 'fl-status');
  const briefActions = el(doc, 'div', 'fl-actions');
  briefActions.append(copy, download, status);
  review.append(coverageHeading, coverage, noCoverage, sideBySide, briefHeading, brief, briefActions);

  const live = el(doc, 'div', 'fl-sr');
  live.setAttribute('role', 'status');
  live.setAttribute('aria-live', 'polite');
  live.setAttribute('aria-atomic', 'true');

  const grid = el(doc, 'div', 'fl-ws-grid');
  grid.append(sources, main, review);
  element.append(head, grid, live);

  let destroyed = false;
  let current: WorkspaceState = controller.getState();
  let investigation: Investigation | null = null;
  let investigated: PanelController | null = null;
  let stopInvestigation: (() => void) | null = null;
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

  // ── Source cards ──
  interface Card {
    open: HTMLButtonElement;
    title: HTMLElement;
    meta: HTMLElement;
    finding: HTMLElement;
    facts: HTMLElement;
    include: HTMLInputElement;
    includeText: HTMLElement;
    id: string;
  }
  const cards = new WeakMap<HTMLElement, Card>();
  let cardCount = 0;

  function createCard(source: WorkspaceSource): HTMLLIElement {
    const item = el(doc, 'li', 'fl-ws-source');
    const openButton = button(doc, '', 'fl-ws-source-open');
    const title = el(doc, 'span', 'fl-ws-source-title');
    const meta = el(doc, 'span', 'fl-ws-source-meta');
    const finding = el(doc, 'span', 'fl-ws-source-finding');
    openButton.append(title, meta, finding);
    const facts = el(doc, 'dl', 'fl-scope-lines');
    cardCount += 1;
    const include = el(doc, 'input');
    include.type = 'checkbox';
    include.id = `fl-ws-include-${cardCount}`;
    const includeLabel = el(doc, 'label', 'fl-ws-include');
    includeLabel.htmlFor = include.id;
    const includeText = el(doc, 'span');
    includeLabel.append(include, includeText);
    item.append(openButton, facts, includeLabel);
    const card: Card = { open: openButton, title, meta, finding, facts, include, includeText, id: source.id };
    cards.set(item, card);
    openButton.addEventListener('click', () => controller.activate(card.id));
    include.addEventListener('change', () => {
      // A review that is full keeps the box as it was; the label says why.
      if (include.getAttribute('aria-disabled') === 'true') {
        include.checked = false;
        return;
      }
      controller.include(card.id, include.checked);
    });
    return item;
  }

  function drawFacts(list: HTMLElement, facts: readonly ScopeLine[]): void {
    reconcile(
      list,
      facts,
      (_, index) => String(index),
      () => {
        const line = el(doc, 'div', 'fl-scope-line');
        line.append(el(doc, 'dt'), el(doc, 'dd'));
        return line;
      },
      (line, fact) => {
        setText(line.firstElementChild as Element, fact.label);
        setText(line.lastElementChild as Element, fact.value);
      },
    );
    setHidden(list, facts.length === 0);
  }

  function updateCard(item: HTMLLIElement, source: WorkspaceSource, state: WorkspaceState): void {
    const card = cards.get(item);
    if (!card) return;
    card.id = source.id;
    setAttr(item, 'data-active', source.id === state.activeId ? 'true' : null);
    setAttr(item, 'data-included', source.included ? 'true' : null);
    setText(card.title, source.title);
    setText(card.meta, [KIND_LABELS[source.kind], source.scopeLabel, STATUS_NOTES[source.status]].filter((part) => part !== '').join(' · '));
    // The finding is the source's own sentence; when there is none, the reason takes its place.
    setText(card.finding, source.finding ? source.finding.headline : (source.note ?? ''));
    setAttr(card.finding, 'data-kind', source.finding ? 'finding' : 'note');
    setAttr(card.open, 'aria-current', source.id === state.activeId ? 'true' : null);
    setAttr(card.open, 'aria-label', `Investigate ${source.title}`);
    drawFacts(card.facts, source.facts);
    if (card.include.checked !== source.included) card.include.checked = source.included;
    const full = !source.included && !source.canInclude;
    setAttr(card.include, 'aria-disabled', full ? 'true' : null);
    setText(card.includeText, full ? `In the review (full: ${state.limit} of ${state.limit})` : 'In the review');
  }

  // ── What each source establishes ──
  function drawFindings(state: WorkspaceState): void {
    const included = state.sources.filter((source) => source.included);
    reconcile(
      findings,
      included,
      (source) => source.id,
      (source) => {
        const item = el(doc, 'li', 'fl-ws-finding');
        const name = el(doc, 'p', 'fl-h');
        const question = el(doc, 'p', 'fl-question');
        const sentence = el(doc, 'p', 'fl-headline');
        const lead = el(doc, 'span', 'fl-lead');
        sentence.append(lead);
        const scope = el(doc, 'p', 'fl-muted');
        const investigate = button(doc, 'Investigate', 'fl-btn');
        investigate.addEventListener('click', () => controller.activate(item.getAttribute('data-source') ?? source.id));
        item.append(name, question, sentence, scope, investigate);
        return item;
      },
      (item, source) => {
        const [name, question, sentence, scope, investigate] = Array.from(item.children) as HTMLElement[];
        setAttr(item, 'data-source', source.id);
        setText(name as HTMLElement, source.title);
        const finding = source.finding;
        setText(question as HTMLElement, finding ? (finding.status === 'ok' ? finding.question : ANSWER_HEADINGS[finding.status]) : '');
        setHidden(question as HTMLElement, !finding || finding.question === '');
        setText((sentence as HTMLElement).firstElementChild as Element, finding ? finding.headline : (source.note ?? ''));
        setAttr(item, 'data-kind', finding && finding.status === 'ok' ? 'finding' : 'note');
        setText(scope as HTMLElement, source.scopeLabel);
        setHidden(scope as HTMLElement, source.scopeLabel === '');
        setAttr(investigate as HTMLElement, 'aria-label', `Investigate ${source.title}`);
      },
    );
    setHidden(findings, included.length === 0);
    setHidden(noFindings, included.length > 0);
  }

  // ── The open source ──
  function setInvestigation(panel: PanelController | null): void {
    if (panel === investigated) return;
    stopInvestigation?.();
    stopInvestigation = null;
    investigation?.destroy();
    investigation?.element.remove();
    investigation = null;
    investigated = panel;
    if (!panel) return;
    const next = createInvestigation({ document: doc, controller: panel, scratch, isActive: () => !destroyed && investigated === panel });
    investigation = next;
    openBody.append(next.element);
    // What is already there when the source opens is not news.
    next.render(panel.getState(), true);
    stopInvestigation = panel.subscribe((state) => next.render(state, false));
  }

  function draw(state: WorkspaceState): void {
    if (destroyed) return;
    const previousActive = current.activeId;
    current = state;
    const included = state.sources.filter((source) => source.included).length;
    setText(
      summary,
      state.sources.length === 0
        ? 'No sources yet.'
        : `${included} of ${state.sources.length} ${state.sources.length === 1 ? 'source' : 'sources'} in the review. A review takes up to ${state.limit}.`,
    );
    reconcile(sourceList, state.sources, (source) => source.id, createCard, (item, source) => updateCard(item, source, state));
    setHidden(sourceList, state.sources.length === 0);
    setHidden(noSources, state.sources.length > 0);

    const active = state.activeId !== null ? state.sources.find((source) => source.id === state.activeId) : undefined;
    setHidden(overview, active !== undefined);
    setHidden(open, active === undefined);
    setInvestigation(active ? controller.panel() : null);
    if (active) {
      setText(openTitle, active.title);
      setText(openScope, state.active?.scopeLabel || active.scopeLabel);
    } else {
      drawFindings(state);
    }
    if (state.activeId !== previousActive) {
      // Opening or closing a source moves the viewer to what changed.
      if (active) main.focus({ preventScroll: true });
      announce(active ? `${active.title} is open.` : 'Back to the review.');
    }

    reconcile(
      coverage,
      state.coverage,
      (_, index) => String(index),
      () => el(doc, 'li'),
      (item, note) => setText(item, note),
    );
    setHidden(coverage, state.coverage.length === 0);
    setHidden(noCoverage, state.coverage.length > 0);
    setText(noCoverage, included < 2 ? 'Add a second source to see how they line up.' : 'Nothing to note: the reviewed sources cover the same period at the same grain.');
    setText(brief, state.brief);
    const empty = state.brief.trim() === '';
    setUnavailable(copy, empty);
    setUnavailable(download, empty);
  }

  back.addEventListener('click', () => controller.activate(null));
  copy.addEventListener('click', () => {
    if (isUnavailable(copy)) return;
    // The brief as it stands now, not as it was last drawn.
    const text = controller.getState().brief;
    if (text.trim() === '') return;
    void copyText(doc, text, scratch).then((copied) => {
      if (destroyed) return;
      if (copied) controller.didCopy('review');
      flash(copied ? 'Review brief copied.' : COPY_FAILED);
    });
  });
  download.addEventListener('click', () => {
    if (isUnavailable(download)) return;
    const text = controller.getState().brief;
    if (text.trim() === '') return;
    const saved = saveFile(doc, scratch, 'lens-review-brief.txt', `${text}\n`, 'text/plain;charset=utf-8');
    if (saved) onDownload?.();
    flash(saved ? 'Review brief saved as a text file.' : 'The browser did not allow the file to be saved.');
  });

  const unsubscribe = controller.subscribe(draw);
  draw(current);

  return {
    element,
    destroy() {
      if (destroyed) return;
      destroyed = true;
      unsubscribe();
      setInvestigation(null);
      if (flashTimer !== null) clearTimeout(flashTimer);
      flashTimer = null;
      element.remove();
    },
  };
}

export const createWorkspace: CreateWorkspaceFn = ({ container, controller, onDownload }) => {
  const doc = container.ownerDocument;
  const shell = createShell(doc, 'workspace');
  const built = buildWorkspace(doc, controller, shell.root, onDownload);
  shell.root.append(built.element);
  container.append(shell.host);
  const releaseKeys = containKeys(shell.root);
  const stopTheme = watchTheme(doc, shell.host, shell.setTheme);
  let destroyed = false;
  return {
    element: shell.host,
    destroy() {
      if (destroyed) return;
      destroyed = true;
      built.destroy();
      releaseKeys();
      stopTheme();
      shell.host.remove();
    },
  };
};

export const createWorkspaceDialog: CreateWorkspaceDialogFn = ({ document: doc, controller, onDownload, onClose }) => {
  const shell = createShell(doc, 'panel');
  const { host, root, shadow } = shell;
  host.setAttribute('data-surface', 'workspace');
  const backdrop = el(doc, 'div', 'fl-backdrop');
  backdrop.hidden = true;
  const panel = el(doc, 'div', 'fl-panel');
  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-modal', 'true');
  panel.setAttribute('aria-labelledby', 'fl-kicker fl-ws-title');
  panel.setAttribute('data-surface', 'workspace');
  panel.tabIndex = -1;
  panel.hidden = true;
  const header = el(doc, 'header', 'fl-header');
  const bar = el(doc, 'div', 'fl-bar');
  const brand = el(doc, 'p', 'fl-brand');
  const mark = el(doc, 'span', 'fl-mark');
  mark.setAttribute('aria-hidden', 'true');
  const kicker = el(doc, 'span', undefined, 'Lens');
  kicker.id = 'fl-kicker';
  brand.append(mark, kicker);
  const closeButton = button(doc, 'Close', 'fl-btn fl-btn-quiet');
  bar.append(brand, closeButton);
  header.append(bar);
  const body = el(doc, 'div', 'fl-ws-dialog-body');
  panel.append(header, body);
  root.append(backdrop, panel);

  let built: Built | null = null;
  let opened = false;
  let destroyed = false;
  let returnTarget: HTMLElement | null = null;
  let stopTheme: (() => void) | null = null;

  function finishClose(notify = true): void {
    if (!opened) return;
    opened = false;
    panel.hidden = true;
    backdrop.hidden = true;
    stopTheme?.();
    stopTheme = null;
    built?.destroy();
    built = null;
    const target = returnTarget;
    returnTarget = null;
    if (target && target.isConnected) focusTarget(doc, target);
    if (notify) onClose?.();
  }

  const onKeydown = (event: KeyboardEvent): void => {
    if (event.key === 'Escape' && !event.defaultPrevented && !event.isComposing) {
      event.preventDefault();
      event.stopPropagation();
      finishClose();
      return;
    }
    if (event.key === 'Tab' && !event.defaultPrevented) trapTab(panel, shadow, event);
  };
  panel.addEventListener('keydown', onKeydown);
  closeButton.addEventListener('click', () => finishClose());
  backdrop.addEventListener('click', () => finishClose());
  const releaseKeys = containKeys(root);
  (doc.body ?? doc.documentElement).append(host);

  return {
    element: host,
    open(trigger) {
      if (destroyed) return;
      if (opened) {
        panel.focus({ preventScroll: true });
        return;
      }
      returnTarget = trigger ?? deepActiveElement(doc);
      if (!host.isConnected) (doc.body ?? doc.documentElement).append(host);
      opened = true;
      panel.hidden = false;
      backdrop.hidden = false;
      built = buildWorkspace(doc, controller, root, onDownload);
      body.append(built.element);
      stopTheme = watchTheme(doc, () => (returnTarget && returnTarget.isConnected ? returnTarget : host), shell.setTheme);
      panel.focus({ preventScroll: true });
    },
    close() {
      finishClose();
    },
    isOpen: () => opened,
    destroy() {
      if (destroyed) return;
      destroyed = true;
      const wasOpen = opened;
      finishClose(false);
      panel.removeEventListener('keydown', onKeydown);
      releaseKeys();
      host.remove();
      if (wasOpen) onClose?.();
    },
  };
};
