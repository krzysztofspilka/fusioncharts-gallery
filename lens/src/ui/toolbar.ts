/**
 * The Lens toolbar: one strip on a chart, a table or a Lens view, from which everything
 * Lens can do is reachable.
 *
 *   Lens        the full investigation
 *   Check       every check with its question, or why it cannot run here
 *   Estimate    labelled estimates (forecasts, trend lines, anomalies, averages…), kept
 *               apart from the checked figures; each with its question, or why not here
 *   Ask         the question field, or the view's chat when it has one
 *   Chart, Table, Figures   what the body shows
 *   Evidence    the population, the selection, the working, the source values
 *   Export      the brief, the source values, the mapping, and a host chart's picture
 *   Review      add this view to the review; open the workspace
 *   Fullscreen  the subject with its strip and its answer, on the whole screen
 *   More        what the strip has no room for, and the developer details
 *
 * Which items, in what order, where and how they look is ui.toolbar (toolbar-config.ts):
 * named presets, an ordered list with separators and the host's own items, above, below,
 * left or right of the subject or in a host element, always shown, on hover or folded
 * behind the mark, words or icons, two densities and three variants. Every word the strip
 * shows is in ui.lang (strings.ts).
 *
 * Breadth without depth: each item opens at most one flat list or one small form, never a
 * menu inside a menu. As the strip narrows it gives up words before items, and items before
 * the mark: it tries its arrangements in order and keeps the first whose items fit. Every
 * control shown as an icon alone has its name as a tooltip, drawn by Lens on hover and on
 * keyboard focus.
 *
 * On a host chart or table the toolbar takes a row of its own before (or after) the subject
 * and never touches the subject. Left and right float the strip over that edge of the
 * subject. The answer appears under the strip (after the subject when the strip is beside
 * it or elsewhere); the table and the key figures appear in a layer over the subject's box.
 * Nothing is computed until the viewer reaches for the toolbar.
 *
 * Menus, the Ask form, the Evidence panel, tooltips and confirmations open in the browser's
 * top layer (the Popover API, in its manual mode: Lens keeps the keyboard and dismissal
 * rules), so no later toolbar paints over them and no clipping card cuts them. They are
 * placed from the control's box through a stylesheet of their own, follow it while the page
 * scrolls or its layout moves, and close when it is scrolled out of sight or taken out of
 * the page. One Lens popup is open in a document at a time. Where the API is missing a
 * menu opens in the page's flow.
 *
 * WAI-ARIA toolbar and menu button patterns: one tab stop, arrow keys inside (up and down in
 * a vertical strip), Escape closes a menu and hands focus back, Tab out of a menu or a form
 * closes it. No shortcut outside the toolbar.
 */
import type {
  CreateToolbarFn, Diagnostic, EntryStatus, NoticeView, PanelFocus, PanelState, SelectionControl, ToolbarCustomItem, ToolbarExportItemId,
  ToolbarImageExport, ToolbarLabels, ToolbarView,
} from '../types';
import { copyText } from './clipboard';
import { button, containKeys, createLengths, createShell, el, isUnavailable, reconcile, setAttr, setHidden, setText, setUnavailable } from './dom';
import type { Shell } from './dom';
import { createFigureTiles } from './figures';
import { placeBeside } from './float';
import type { Box, Placement } from './float';
import { icon } from './icons';
import type { IconName } from './icons';
import { createKindTag } from './kind';
import { briefFilename, imageFilename, saveFile } from './save';
import { boundaryOf, checkRows, createHeadline, noticeLabel, noticeQuestion, restsOn } from './sections';
import type { CheckRow } from './sections';
import { createStrings, fill, unknownStringKeys } from './strings';
import type { StringKey } from './strings';
import { createDataTable } from './table';
import { watchTheme } from './theme';
import { resolveToolbar } from './toolbar-config';

const FLASH_DURATION = 4000;
/** A tooltip waits this long under a resting pointer; on keyboard focus it shows at once. */
export const TIP_DELAY = 500;
/** Time to move the pointer from a control onto its tooltip before the tooltip goes. */
const TIP_GRACE = 150;
/** Moving straight on to the next icon shows its name without waiting again. */
const TIP_WARM = 600;
/** The population shows only where at least this much of it can be read. */
export const POPULATION_MIN = 120;
/** Its margins, which go with it. */
export const POPULATION_GAP = 16;
/** Sorting reads every row, so it is offered only for tables small enough to format at once. */
export const SORT_LIMIT = 1000;
/** A strip beside the subject keeps this far inside its edges. */
const INSET = 8;

type Size = 'wide' | 'medium' | 'compact' | 'narrow' | 'mark';
type ImageFormat = ToolbarImageExport['formats'][number];
type PopupName = 'check' | 'estimate' | 'ask' | 'evidence' | 'export' | 'review' | 'more';

/** The key of the Chart, Table and Figures switch among the strip's items. */
const VIEWS = ':views';
/** The key of a host's own item. */
const customKey = (id: string): string => `custom:${id}`;

export interface Arrangement {
  readonly size: Size;
  /** Items that show their words; the others show their icon, and their name as a tooltip. */
  readonly words: ReadonlySet<string>;
  /** Items moved into More. */
  readonly shed: ReadonlySet<string>;
  /**
   * The population shows in this arrangement, so it is taken only where the population can
   * be read beside the items. Once an arrangement gives it up, every narrower one does too:
   * it never comes back as the strip narrows.
   */
  readonly population: boolean;
}

/** In a narrow strip these stay; the rest move into More. */
const KEEP_NARROW = ['lens', 'check', VIEWS, 'more'];

/**
 * How the strip fits its room, widest first. With words (labels "auto"): the words of the
 * Chart, Table and Figures switch go first, which read as well as icons; then the word beside
 * the mark, then the host's own items, then Ask, Review, Export, Evidence and, last, Check.
 * Only then do the items move into More, and at the very end the mark stands alone, as a
 * labelled button. The widest arrangement is taken only where the population has room too,
 * so the population never comes back as the strip narrows.
 */
export function toolbarLadder(present: readonly string[], labels: ToolbarLabels, vertical: boolean, population: boolean): Arrangement[] {
  const none = new Set<string>();
  const has = (id: string): boolean => present.includes(id);
  const shedNarrow = new Set(present.filter((id) => !KEEP_NARROW.includes(id)));
  // A vertical strip keeps one width at every step, so the room made beside the chart fits it:
  // its mark is an icon too.
  const mark: Arrangement = { size: 'mark', words: vertical ? none : new Set(['lens']), shed: new Set(present.filter((id) => id !== 'lens')), population: false };
  const out: Arrangement[] = [];
  const shown = population && !vertical;
  if (vertical || labels === 'icons') {
    if (shown) out.push({ size: 'compact', words: none, shed: none, population: true });
    out.push({ size: 'compact', words: none, shed: none, population: false });
    if (shedNarrow.size > 0) out.push({ size: 'narrow', words: none, shed: shedNarrow, population: false });
  } else if (labels === 'text') {
    if (shown) out.push({ size: 'wide', words: new Set(present), shed: none, population: true });
    out.push({ size: 'wide', words: new Set(present), shed: none, population: false });
    if (shedNarrow.size > 0) out.push({ size: 'narrow', words: new Set(present), shed: shedNarrow, population: false });
  } else {
    const worded = present.filter((id) => id !== 'fullscreen' && id !== 'more');
    const custom = present.filter((id) => id.startsWith('custom:'));
    const order = [VIEWS, 'lens', ...custom, 'ask', 'estimate', 'review', 'export', 'evidence', 'check'].filter(has);
    let words = new Set(worded);
    // The words of the views only ever show with the population; the population goes next.
    out.push({ size: 'wide', words, shed: none, population: shown });
    order.forEach((id, index) => {
      words = new Set(words);
      words.delete(id);
      if (index === 0 && shown) out.push({ size: 'medium', words, shed: none, population: true });
      out.push({ size: index < 2 ? 'medium' : 'compact', words, shed: none, population: false });
    });
    if (shedNarrow.size > 0) {
      out.push({ size: 'narrow', words: new Set(['lens', 'check'].filter(has)), shed: shedNarrow, population: false });
      out.push({ size: 'narrow', words: new Set(['check'].filter(has)), shed: shedNarrow, population: false });
    }
  }
  out.push(mark);
  // Steps that change nothing are left out.
  return out.filter((step, index) => {
    const previous = out[index - 1];
    if (!previous) return true;
    const same = (a: ReadonlySet<string>, b: ReadonlySet<string>) => a.size === b.size && [...a].every((id) => b.has(id));
    return !(previous.size === step.size && previous.population === step.population && same(previous.words, step.words) && same(previous.shed, step.shed));
  });
}

/**
 * True when a row of its own can be put before the subject: its parent lays children out
 * one under another. In a row of flex items or a grid the toolbar would become a column
 * beside the chart, so the caller falls back to the compact entry there.
 */
export function canHoldToolbar(subject: HTMLElement): boolean {
  const parent = subject.parentElement;
  const view = subject.ownerDocument.defaultView;
  if (!parent || !view) return false;
  try {
    const style = view.getComputedStyle(parent);
    const display = style.display;
    if (display.includes('grid')) return false;
    if (display.includes('flex')) return style.flexDirection.startsWith('column');
    return true;
  } catch {
    return true;
  }
}

/** The one Lens popup open in each document: opening another closes it. */
const openInDocument = new WeakMap<Document, () => void>();

/**
 * Laid out while the subject's frame is full screen: the frame becomes a column and the
 * subject takes the room the strip leaves. Only elements in fullscreen match, and the sheet
 * is on the page only while one of Lens's frames is.
 */
const FULLSCREEN_CSS = `
:where(:fullscreen:has(> [data-fusionlens-ui="entry"][data-fullscreen="true"])) {
  background-color: Canvas;
  color: CanvasText;
}
:fullscreen:has(> [data-fusionlens-ui="entry"][data-fullscreen="true"]) {
  display: flex !important;
  flex-direction: column !important;
  box-sizing: border-box !important;
  padding: 16px !important;
  overflow: auto !important;
}
:fullscreen > [data-fusionlens-ui="entry"][data-fullscreen="true"] {
  flex: none !important;
}
:fullscreen > [data-fusionlens-ui="entry"][data-fullscreen="true"][data-position="top"] + *,
:fullscreen > :has(+ [data-fusionlens-ui="entry"][data-fullscreen="true"]:not([data-position="top"])) {
  flex: 1 1 auto !important;
  height: auto !important;
  min-height: 240px !important;
  max-height: none !important;
}
`;

export const createToolbar: CreateToolbarFn = (options) => {
  const { subject, controller, kind, onOpen, onOpenWorkspace } = options;
  const doc = subject.ownerDocument;
  const view = doc.defaultView;
  const report = (diagnostic: Diagnostic): void => {
    try {
      options.report?.(diagnostic);
    } catch {
      // Reporting never stops the toolbar.
    }
  };
  const strings = createStrings(options.strings);
  for (const key of unknownStringKeys(options.strings)) {
    report({ code: 'toolbar-ignored', severity: 'warning', path: `/ui/lang/${key}`, message: `"ui.lang" has the key "${key}", which the toolbar does not use, so it is ignored.` });
  }
  const say = (key: StringKey, values?: Readonly<Record<string, string | number>>): string => (values ? fill(strings[key], values) : strings[key]);

  const showsAnswer = options.answer !== false;
  const ownsViews = typeof options.onView !== 'function';
  const subjectViews: ToolbarView[] = options.views ?? (kind === 'table' ? ['chart', 'figures'] : ['chart', 'table', 'figures']);
  const title = (options.title ?? '').trim();
  const chat = options.chat ?? null;
  const image = options.image ?? null;
  const inline = options.container !== undefined;
  const canFullscreen = (() => {
    try {
      return doc.fullscreenEnabled === true && typeof doc.documentElement.requestFullscreen === 'function';
    } catch {
      return false;
    }
  })();
  const estimates = options.estimates ?? null;
  const settings = resolveToolbar(options.config, {
    views: subjectViews,
    review: typeof controller.review === 'function',
    estimate: estimates !== null,
    fullscreen: canFullscreen,
    image: image ? { formats: image.formats, print: image.print } : null,
  });
  settings.diagnostics.forEach(report);

  // ── Where the strip goes ──
  let target: Element | null = null;
  if (settings.target !== null && !inline) {
    try {
      target = typeof settings.target === 'string' ? doc.getElementById(settings.target) : settings.target;
    } catch {
      target = null;
    }
    if (!target || target.ownerDocument !== doc) {
      report({ code: 'toolbar-ignored', severity: 'warning', path: '/ui/toolbar/target', message: 'The toolbar\'s "target" is not an element in this page, so the strip stays beside the subject.' });
      target = null;
    }
  }
  const beside = options.beside ?? null;
  let position = inline ? 'top' : settings.position;
  if ((position === 'left' || position === 'right') && !target && !beside) {
    // A strip never covers its subject: without room made beside it, it goes above.
    report({
      code: 'toolbar-ignored',
      severity: 'warning',
      path: '/ui/toolbar/position',
      message: `The toolbar's "position" is "${position}", but there is no room beside this subject for the strip (it needs a FusionCharts chart that can be narrowed, and room to narrow it), so the strip is above it.`,
    });
    position = 'top';
  }
  const vertical = position === 'left' || position === 'right';
  // inline: a Lens view's slot. target: a host element. overlay: in room made beside the subject. row: a row of its own.
  const mode = inline ? 'inline' : target ? 'target' : vertical ? 'overlay' : 'row';

  // delegatesFocus: focusing the host focuses the toolbar's tab stop.
  const shell = createShell(doc, 'entry', { delegatesFocus: true });
  const { host, root } = shell;
  host.setAttribute('data-entry', 'toolbar');
  host.setAttribute('data-mode', mode);
  host.setAttribute('data-position', position);
  host.setAttribute('data-variant', settings.variant);
  host.setAttribute('data-density', settings.density);
  host.setAttribute('data-visibility', settings.visibility);
  host.setAttribute('data-align', settings.align);
  // The answer and the layer go after the subject when the strip is elsewhere.
  const bodyShell: Shell | null = target ? createShell(doc, 'entry') : null;
  if (bodyShell) {
    bodyShell.host.setAttribute('data-entry', 'toolbar-body');
    bodyShell.host.setAttribute('data-mode', 'body');
    bodyShell.host.setAttribute('data-position', 'body');
    bodyShell.host.setAttribute('data-variant', settings.variant);
  }
  const lengths = createLengths(bodyShell ?? shell, doc);
  // Where the floating boxes and a strip beside the subject are: a stylesheet of their own.
  const places = createLengths(shell, doc);
  const placed: Record<string, number> = {};
  const place = (next: Readonly<Record<string, number>>): void => {
    Object.assign(placed, next);
    places.set(placed);
  };

  const wrap = el(doc, 'div', 'fl-toolbar-wrap');
  wrap.setAttribute('data-size', 'wide');
  wrap.setAttribute('data-kind', kind);
  wrap.setAttribute('part', 'toolbar-frame');
  const bar = el(doc, 'div', 'fl-toolbar');
  bar.setAttribute('role', 'toolbar');
  bar.setAttribute('part', 'toolbar');
  bar.setAttribute('aria-label', title === '' ? say('toolbarName') : say('toolbarNameWithTitle', { title }));
  bar.setAttribute('aria-orientation', vertical ? 'vertical' : 'horizontal');
  const bodyWrap = bodyShell ? el(doc, 'div', 'fl-toolbar-wrap fl-toolbar-body') : wrap;

  let destroyed = false;
  /** The last settled state: what the strip shows while the data is read again. */
  let settled: PanelState | null = null;
  let shownView: ToolbarView = subjectViews[0] ?? 'chart';
  let openPopup: PopupName | null = null;
  let dismissedAnswer: string | null = null;
  /** The viewer just asked for something here: the answer that follows is theirs to hear. */
  let expecting = false;
  /** The viewer has asked for something here at least once: responses, including refusals, show under the strip. */
  let acted = false;
  /**
   * An answer has been shown under the strip: from then on it follows the session's answer.
   * An answer already on file when the toolbar is made (it was made again: the chart moved,
   * its settings changed) is shown as before.
   */
  let answering = controller.getState().answer !== null;
  let announced: string | null = null;
  const act = (): void => {
    expecting = true;
    acted = true;
    dismissedAnswer = null;
  };
  let flashTimer: ReturnType<typeof setTimeout> | null = null;
  /** Folded behind the mark (visibility "compact") until the viewer opens the strip. */
  let folded = settings.visibility === 'compact';
  /** Focus Lens hands back itself shows no tooltip. */
  let quiet = false;
  const focusQuietly = (node: HTMLElement): void => {
    quiet = true;
    try {
      node.focus();
    } finally {
      quiet = false;
    }
  };

  // ── The top layer ──
  /** Boxes this toolbar has put in the top layer, for engines that cannot say (:popover-open). */
  const raised = new Set<HTMLElement>();
  /**
   * Mark a floating box for the top layer where the browser has one. 'manual': the browser
   * neither closes it nor moves focus; the toolbar's own keyboard and dismissal rules hold.
   */
  function float(node: HTMLElement): void {
    if (typeof node.showPopover !== 'function') return;
    node.setAttribute('popover', 'manual');
    node.setAttribute('data-layer', 'top');
  }
  const isRaised = (node: HTMLElement): boolean => {
    try {
      return node.matches(':popover-open');
    } catch {
      return raised.has(node);
    }
  };
  function raise(node: HTMLElement): void {
    if (node.getAttribute('data-layer') !== 'top' || isRaised(node)) return;
    try {
      node.showPopover();
      raised.add(node);
    } catch {
      // Not in a document: it stays where it is in the flow.
    }
  }
  function lower(node: HTMLElement): void {
    const was = isRaised(node);
    raised.delete(node);
    if (!was) return;
    try {
      node.hidePopover();
    } catch {
      // Already gone with its document.
    }
  }
  /** True when the browser took a box out of the top layer by itself: the host was moved or removed. */
  const dropped = (node: HTMLElement): boolean => !node.hidden && node.getAttribute('data-layer') === 'top' && !isRaised(node);
  function viewport(): { width: number; height: number } {
    const width = view?.innerWidth ?? 0;
    const height = view?.innerHeight ?? 0;
    const page = doc.documentElement;
    // The window less its scroll bars.
    return { width: Math.min(width, page.clientWidth || width), height: Math.min(height, page.clientHeight || height) };
  }

  // ── Building blocks ──
  /** Every control of the strip, by item key. */
  const controls = new Map<string, HTMLButtonElement>();
  function tool(name: string, label: string, glyph: IconName | null, popup?: 'menu' | 'dialog'): HTMLButtonElement {
    const control = button(doc, '', `fl-tool fl-tool-${name}`);
    if (glyph) control.append(icon(doc, glyph));
    control.append(el(doc, 'span', 'fl-tool-label', label));
    // The words are always the name; where they are not on screen Lens shows them as a tooltip.
    control.setAttribute('aria-label', label);
    control.setAttribute('part', `tool tool-${name}`);
    control.tabIndex = -1;
    if (popup) {
      control.setAttribute('aria-haspopup', popup);
      control.setAttribute('aria-expanded', 'false');
    }
    return control;
  }

  interface Popup {
    name: PopupName;
    trigger: HTMLButtonElement;
    panel: HTMLElement;
    kind: 'menu' | 'dialog';
  }
  const popups = new Map<PopupName, Popup>();

  /** A menu is a list with role "menu" inside the floating panel; a dialog is the panel itself. */
  function popup(name: PopupName, trigger: HTMLButtonElement, popupKind: 'menu' | 'dialog', label: string): { item: HTMLElement; panel: HTMLElement; list: HTMLElement | null } {
    const item = el(doc, 'div', 'fl-tool-item');
    const panel = el(doc, 'div', `fl-popup fl-popup-${popupKind}`);
    panel.id = `fl-popup-${name}`;
    panel.setAttribute('part', `menu menu-${name}`);
    panel.hidden = true;
    float(panel);
    let list: HTMLElement | null = null;
    if (popupKind === 'menu') {
      list = el(doc, 'div', 'fl-menu-list');
      list.id = `fl-menu-${name}`;
      list.setAttribute('role', 'menu');
      list.setAttribute('aria-label', label);
      panel.append(list);
      trigger.setAttribute('aria-controls', list.id);
    } else {
      panel.setAttribute('role', 'dialog');
      panel.setAttribute('aria-label', label);
      trigger.setAttribute('aria-controls', panel.id);
    }
    item.append(trigger, panel);
    popups.set(name, { name, trigger, panel, kind: popupKind });
    trigger.addEventListener('click', () => {
      if (isUnavailable(trigger)) return;
      togglePopup(name, true);
    });
    return { item, panel, list };
  }

  function menuItem(label: string, glyph: IconName | null, run: (item: HTMLButtonElement) => void, role = 'menuitem'): HTMLButtonElement {
    const item = button(doc, '', 'fl-menu-item');
    item.setAttribute('role', role);
    item.setAttribute('part', 'menu-item');
    item.tabIndex = -1;
    if (glyph) item.append(icon(doc, glyph));
    const text = el(doc, 'span', 'fl-menu-text');
    const detail = el(doc, 'span', 'fl-menu-detail');
    detail.hidden = true;
    text.append(el(doc, 'span', 'fl-menu-label', label), detail);
    item.append(text);
    item.addEventListener('click', () => {
      if (isUnavailable(item)) return;
      run(item);
    });
    return item;
  }
  const menuSeparator = (): HTMLElement => {
    const node = el(doc, 'div', 'fl-menu-sep');
    node.setAttribute('role', 'separator');
    return node;
  };
  const setDetail = (item: HTMLElement, detail: string): void => {
    const node = item.querySelector('.fl-menu-detail') as HTMLElement;
    setText(node, detail);
    setHidden(node, detail === '');
  };
  const setLabel = (item: HTMLElement, label: string): void => setText(item.querySelector('.fl-menu-label') as HTMLElement, label);
  const sep = (): HTMLElement => {
    const node = el(doc, 'span', 'fl-tool-sep');
    node.setAttribute('aria-hidden', 'true');
    node.setAttribute('part', 'separator');
    return node;
  };

  // ── The strip ──
  const brand = button(doc, '', 'fl-tool fl-tool-brand');
  const brandMark = el(doc, 'span', 'fl-mark');
  brandMark.setAttribute('aria-hidden', 'true');
  brand.append(brandMark, el(doc, 'span', 'fl-tool-label', say('lens')));
  brand.setAttribute('part', 'tool tool-lens');
  brand.tabIndex = 0;
  function nameBrand(): void {
    if (settings.visibility === 'compact') {
      brand.setAttribute('aria-label', title === '' ? say('lensTools') : say('lensToolsWithTitle', { title }));
      brand.setAttribute('aria-expanded', folded ? 'false' : 'true');
      setAttr(brand, 'aria-haspopup', null);
    } else {
      brand.setAttribute('aria-label', title === '' ? say('lensOpen') : say('lensOpenWithTitle', { title }));
      brand.setAttribute('aria-haspopup', 'dialog');
    }
  }
  nameBrand();
  controls.set('lens', brand);

  const check = popup('check', tool('check', say('check'), 'check', 'menu'), 'menu', say('checkMenu'));
  const checkTool = popups.get('check')?.trigger as HTMLButtonElement;
  controls.set('check', checkTool);
  const estimate = popup('estimate', tool('estimate', say('estimate'), 'estimate', 'menu'), 'menu', say('estimateMenu'));
  const estimateTool = popups.get('estimate')?.trigger as HTMLButtonElement;
  controls.set('estimate', estimateTool);

  // Ask: the small form, or the view's chat when it has one.
  const askTool = tool('ask', say('ask'), 'ask', chat ? undefined : 'dialog');
  let askItem: HTMLElement;
  let askPanel: HTMLElement | null = null;
  if (chat) {
    askItem = el(doc, 'div', 'fl-tool-item');
    askItem.append(askTool);
    askTool.setAttribute('aria-expanded', chat.open ? 'true' : 'false');
    askTool.addEventListener('click', () => {
      closePopup(false);
      chat.toggle();
      syncChat();
    });
  } else {
    const ask = popup('ask', askTool, 'dialog', say('askLabel'));
    askItem = ask.item;
    askPanel = ask.panel;
  }
  controls.set('ask', askTool);
  function syncChat(): void {
    if (!chat || destroyed) return;
    let open = false;
    try {
      open = chat.open === true;
    } catch {
      open = false;
    }
    askTool.setAttribute('aria-expanded', open ? 'true' : 'false');
    // The chat docked on the strip's side moves the strip over, beside it.
    if (mode === 'overlay') {
      placeStrip();
      measureLayer();
    }
  }

  const viewGroup = el(doc, 'div', 'fl-tool-group');
  viewGroup.setAttribute('role', 'group');
  viewGroup.setAttribute('aria-label', say('showAs'));
  const viewTools = new Map<ToolbarView, HTMLButtonElement>();
  for (const name of settings.views) {
    // A table's own rows are its "chart": the host's presentation, untouched.
    const ownRows = name === 'chart' && kind === 'table';
    const control = tool(`view-${name}`, ownRows ? say('table') : say(name), ownRows ? 'table' : name);
    control.classList.add('fl-tool-view');
    control.setAttribute('aria-pressed', 'false');
    control.addEventListener('click', () => chooseView(name, true));
    viewTools.set(name, control);
    viewGroup.append(control);
  }

  // The population: also the spring that holds the items after it at the end of the strip.
  // "Data changed" takes it over when it applies, and is shown even where the population is not.
  const status = el(doc, 'p', 'fl-tool-state');
  status.id = 'fl-tool-state';
  status.setAttribute('part', 'population');
  const statusIcon = icon(doc, 'warning');
  const statusText = el(doc, 'span', 'fl-tool-state-text');
  status.append(statusIcon, statusText);
  const evidence = popup('evidence', tool('evidence', say('evidence'), 'evidence', 'dialog'), 'dialog', say('evidence'));
  const evidenceTool = popups.get('evidence')?.trigger as HTMLButtonElement;
  controls.set('evidence', evidenceTool);
  const exporting = popup('export', tool('export', say('export'), 'export', 'menu'), 'menu', say('export'));
  const exportTool = popups.get('export')?.trigger as HTMLButtonElement;
  controls.set('export', exportTool);
  const review = popup('review', tool('review', say('review'), 'review', 'menu'), 'menu', say('review'));
  const reviewTool = popups.get('review')?.trigger as HTMLButtonElement;
  controls.set('review', reviewTool);
  const fullscreenTool = tool('fullscreen', say('fullscreen'), 'fullscreen');
  fullscreenTool.setAttribute('aria-pressed', 'false');
  controls.set('fullscreen', fullscreenTool);
  const more = popup('more', tool('more', say('more'), 'more', 'menu'), 'menu', say('more'));
  const moreTool = popups.get('more')?.trigger as HTMLButtonElement;
  controls.set('more', moreTool);

  // The host's own items.
  const customs = new Map<string, ToolbarCustomItem>();
  function runCustom(item: ToolbarCustomItem, trigger: HTMLElement): void {
    const answer = controller.getState().answer;
    try {
      item.onClick({
        id: item.id,
        trigger,
        subject,
        title,
        brief: answer && !answer.expired && answer.brief !== '' ? answer.brief : null,
        ...(options.view ? { view: options.view } : {}),
      });
    } catch {
      report({ code: 'toolbar-item-failed', severity: 'warning', message: `The toolbar item "${item.id}" stopped with an error when it was pressed.` });
    }
  }

  // In the order the configuration gives.
  const present: string[] = [];
  let populationListed = false;
  for (const slot of settings.slots) {
    if (slot.kind === 'separator') bar.append(sep());
    else if (slot.kind === 'views') {
      bar.append(viewGroup);
      present.push(VIEWS);
    } else if (slot.kind === 'custom') {
      const { item } = slot;
      const control = tool(`custom-${item.id}`, item.label, item.icon ?? null);
      control.classList.add('fl-tool-custom');
      control.setAttribute('part', `tool tool-${item.id}`);
      control.setAttribute('data-item', item.id);
      if (!item.icon) control.setAttribute('data-text-only', 'true');
      if (item.title && item.title !== item.label) control.setAttribute('data-tip', item.title);
      control.addEventListener('click', () => runCustom(item, control));
      customs.set(item.id, item);
      controls.set(customKey(item.id), control);
      bar.append(control);
      present.push(customKey(item.id));
    } else {
      const id = slot.id;
      if (id === 'population') {
        bar.append(status);
        populationListed = true;
        continue;
      }
      const node =
        id === 'lens' ? brand
        : id === 'check' ? check.item
        : id === 'estimate' ? estimate.item
        : id === 'ask' ? askItem
        : id === 'evidence' ? evidence.item
        : id === 'export' ? exporting.item
        : id === 'review' ? review.item
        : id === 'fullscreen' ? fullscreenTool
        : more.item;
      bar.append(node);
      present.push(id);
    }
  }
  // The mark is always there for the narrowest strip and for a folded one; More for what is shed.
  if (!present.includes('lens')) bar.prepend(brand);
  if (!present.includes('more')) bar.append(more.item);
  if (!populationListed) bar.insertBefore(status, more.item);
  setAttr(status, 'data-listed', populationListed ? null : 'false');
  // Without the population nothing stretches: the frame holds just its items.
  setAttr(wrap, 'data-spring', populationListed ? null : 'false');
  const ladder = toolbarLadder(present, settings.labels, vertical, populationListed);
  const markStep = ladder.length - 1;

  // ── Check ──
  const checkList = check.list as HTMLElement;
  const checkNote = el(doc, 'p', 'fl-popup-note', say('checkBoundary'));
  checkNote.id = 'fl-check-note';
  checkList.setAttribute('aria-describedby', checkNote.id);
  check.panel.append(checkNote);
  const checkParts = new WeakMap<HTMLElement, CheckRow>();
  function drawChecks(state: PanelState): void {
    const rows = state.phase === 'ready' || state.phase === 'needs-mapping' ? checkRows(state, controller) : [];
    const items = reconcile(
      checkList,
      rows,
      (row) => row.key,
      () =>
        menuItem('', null, (item) => {
          const row = checkParts.get(item);
          if (!row || !row.available) return;
          closePopup(true);
          act();
          row.run();
        }),
      () => undefined,
    );
    rows.forEach((row, index) => {
      const item = items[index] as HTMLButtonElement;
      checkParts.set(item, row);
      setLabel(item, row.available || row.name === '' ? row.name || row.text : say('checkUnavailable', { name: row.name }));
      setDetail(item, row.name === '' ? '' : row.text);
      setUnavailable(item, !row.available);
      setAttr(item, 'aria-current', row.current ? 'true' : null);
    });
    // Lens forecasts (labelled) unless the app turned forecasts off; beside an Estimate menu
    // the note says where forecasts and averages are.
    const allowed = estimateItems().map((item) => item.id);
    setText(checkNote, rows.length === 0 ? say('checkNone') : say(boundaryOf(allowed, allowed.length > 0 && present.includes('estimate'))));
  }

  // ── Estimate: labelled estimates, kept apart from the checked figures ──
  const estimateList = estimate.list as HTMLElement;
  const estimateNote = el(doc, 'p', 'fl-popup-note', say('estimateNote'));
  estimateNote.id = 'fl-estimate-note';
  estimateList.setAttribute('aria-describedby', estimateNote.id);
  estimate.panel.append(estimateNote);
  const estimateParts = new WeakMap<HTMLElement, { id: string; available: boolean }>();
  /** What the view can estimate now; read on every draw, and never trusted to be well formed. */
  function estimateItems(): { id: string; label: string; question: string; available: boolean; reason: string }[] {
    if (!estimates) return [];
    let items: unknown;
    try {
      items = estimates.items;
    } catch {
      return [];
    }
    if (!Array.isArray(items)) return [];
    return items
      .filter((item): item is { id: string; label: string; question: string; available: boolean; reason?: string } =>
        typeof item === 'object' && item !== null && typeof (item as { id?: unknown }).id === 'string' && typeof (item as { label?: unknown }).label === 'string')
      .map((item) => ({
        id: item.id,
        label: item.label,
        question: typeof item.question === 'string' ? item.question : '',
        available: item.available === true,
        reason: typeof item.reason === 'string' ? item.reason : '',
      }));
  }
  function runEstimate(id: string, available: boolean): void {
    if (!available || !estimates) return;
    closePopup(true);
    act();
    try {
      estimates.run(id);
    } catch {
      report({ code: 'toolbar-item-failed', severity: 'warning', message: `The estimate "${id}" stopped with an error when it was asked for.` });
    }
  }
  /** Draws the estimates into a list: one row each, with its question, or why it cannot be made here. */
  function drawEstimateList(list: HTMLElement, items: ReturnType<typeof estimateItems>): void {
    const rows = reconcile(
      list,
      items,
      (item) => item.id,
      () =>
        menuItem('', null, (node) => {
          const part = estimateParts.get(node);
          if (part) runEstimate(part.id, part.available);
        }),
      () => undefined,
    );
    items.forEach((item, index) => {
      const row = rows[index] as HTMLButtonElement;
      estimateParts.set(row, { id: item.id, available: item.available });
      setLabel(row, item.available ? item.label : say('estimateUnavailable', { name: item.label }));
      setDetail(row, item.available ? item.question : item.reason || item.question);
      setUnavailable(row, !item.available);
    });
  }
  function drawEstimates(): void {
    const items = estimateItems();
    // Nothing to estimate: no menu at all.
    setHidden(estimate.item, items.length === 0);
    drawEstimateList(estimateList, items);
  }

  // ── Ask ──
  const askForm = el(doc, 'form', 'fl-ask');
  askForm.noValidate = true;
  const askLabel = el(doc, 'label', 'fl-label', say('askLabel'));
  askLabel.htmlFor = 'fl-tool-question';
  const askInput = el(doc, 'input', 'fl-input');
  askInput.id = 'fl-tool-question';
  askInput.type = 'text';
  askInput.autocomplete = 'off';
  askInput.spellcheck = false;
  askInput.maxLength = 500;
  askInput.setAttribute('enterkeyhint', 'send');
  const askSubmit = el(doc, 'button', 'fl-btn fl-btn-primary', say('askSubmit'));
  askSubmit.type = 'submit';
  const askRow = el(doc, 'div', 'fl-ask-row');
  askRow.append(askInput, askSubmit);
  askForm.append(askLabel, askRow);
  askPanel?.append(askForm);
  askForm.addEventListener('submit', (event) => {
    event.preventDefault();
    if (isUnavailable(askInput)) return;
    const text = askInput.value.trim();
    if (text === '') {
      askInput.focus();
      return;
    }
    closePopup(true);
    act();
    controller.ask(text);
  });

  // ── Evidence: the population, the selection, the working, the source values ──
  const evidencePanel = evidence.panel;
  const populationHead = el(doc, 'p', 'fl-h', say('evidencePopulation'));
  const population = el(doc, 'p', 'fl-popup-lead');
  const scopeChoices = el(doc, 'div', 'fl-choice');
  scopeChoices.setAttribute('role', 'group');
  scopeChoices.setAttribute('aria-label', say('evidencePopulation'));
  const selectionHead = el(doc, 'p', 'fl-h', say('evidenceSelection'));
  const selectionFields = el(doc, 'div', 'fl-popup-fields');
  const basis = el(doc, 'p', 'fl-popup-note');
  const workAction = button(doc, say('showWork'), 'fl-btn');
  const workWhy = el(doc, 'span', 'fl-sr', say('showWorkUnavailable'));
  workWhy.id = 'fl-tool-work-why';
  const sourcesAction = button(doc, say('sourceValues'), 'fl-btn');
  const evidenceActions = el(doc, 'div', 'fl-actions');
  evidenceActions.append(workAction, sourcesAction, workWhy);
  evidencePanel.append(populationHead, population, scopeChoices, selectionHead, selectionFields, evidenceActions, basis);
  workAction.addEventListener('click', () => {
    if (isUnavailable(workAction)) return;
    closePopup(false);
    onOpen(evidenceTool, 'work');
  });
  sourcesAction.addEventListener('click', () => {
    closePopup(true);
    if (settings.views.includes('table')) chooseView('table', true);
    else onOpen(evidenceTool, 'sources');
  });
  let selectCount = 0;
  function createSelection(control: SelectionControl): HTMLElement {
    const field = el(doc, 'div', 'fl-field');
    const select = el(doc, 'select', 'fl-select');
    selectCount += 1;
    select.id = `fl-tool-selection-${selectCount}`;
    const label = el(doc, 'label', 'fl-label');
    label.htmlFor = select.id;
    select.addEventListener('change', () => {
      act();
      controller.changeSelection(field.getAttribute('data-control') ?? control.id, select.value);
    });
    field.append(label, select);
    return field;
  }
  function drawEvidence(state: PanelState): void {
    setText(population, state.scopeLabel === '' ? say('notReadYet') : state.scopeLabel);
    const choices = state.scopes && state.scopes.length > 1 && typeof controller.chooseScope === 'function' ? state.scopes : [];
    const choiceControls = reconcile(
      scopeChoices,
      choices,
      (choice) => choice.id,
      (choice) => {
        const control = button(doc, '', 'fl-btn fl-choice-item');
        control.addEventListener('click', () => controller.chooseScope?.(control.getAttribute('data-choice') ?? choice.id));
        return control;
      },
      () => undefined,
    );
    choices.forEach((choice, index) => {
      const control = choiceControls[index] as HTMLElement;
      setAttr(control, 'data-choice', choice.id);
      setText(control, choice.label);
      setAttr(control, 'aria-pressed', choice.current ? 'true' : 'false');
    });
    setHidden(scopeChoices, choices.length === 0);

    const answer = state.answer;
    const selection = answer && !answer.expired ? answer.selection : [];
    const fields = reconcile(selectionFields, selection, (control) => control.id, createSelection, () => undefined);
    selection.forEach((control, index) => {
      const field = fields[index] as HTMLElement;
      setAttr(field, 'data-control', control.id);
      setText(field.firstElementChild as Element, control.label);
      const select = field.lastElementChild as HTMLSelectElement;
      reconcile(
        select,
        control.options,
        (option) => option.value,
        () => doc.createElement('option'),
        (node, option) => {
          setAttr(node, 'value', option.value);
          setText(node, option.label);
        },
      );
      if (select.value !== control.value) select.value = control.value;
    });
    setHidden(selectionHead, selection.length === 0);
    setHidden(selectionFields, selection.length === 0);
    const hasWork = answer !== null && (answer.work.length > 0 || answer.operands.rows.length > 0);
    const workable = hasWork && !answer.expired;
    setUnavailable(workAction, !workable);
    // An unavailable control says why.
    setText(workWhy, answer?.expired ? say('needRerun') : say('showWorkUnavailable'));
    setAttr(workAction, 'aria-describedby', workable ? null : workWhy.id);
    // The reason is read only while it applies: beside a working Show work it would be stray text.
    setHidden(workWhy, workable);
    setHidden(sourcesAction, state.evidence === null);
    setText(basis, answer && !answer.expired && answer.status === 'ok' ? restsOn(answer, state) : say('computedHere'));
  }

  // ── Export ──
  const exportList = exporting.list as HTMLElement;
  const exportItems = new Map<ToolbarExportItemId, HTMLButtonElement>();
  /** The picture of a chart, by file format: its menu words, its detail and its name in a confirmation. */
  const IMAGES: Readonly<Record<ImageFormat, { label: StringKey; detail: StringKey; name: string }>> = {
    png: { label: 'downloadPng', detail: 'downloadPngDetail', name: 'PNG' },
    jpeg: { label: 'downloadJpeg', detail: 'downloadJpegDetail', name: 'JPEG' },
    svg: { label: 'downloadSvg', detail: 'downloadSvgDetail', name: 'SVG' },
    pdf: { label: 'downloadPdf', detail: 'downloadPdfDetail', name: 'PDF' },
  };
  const imageOf = (id: string): ImageFormat | null => (Object.prototype.hasOwnProperty.call(IMAGES, id) ? (id as ImageFormat) : null);
  for (const id of settings.exportMenu) {
    if (id === '|') {
      exportList.append(menuSeparator());
      continue;
    }
    const picture = imageOf(id);
    const item =
      id === 'copy-brief' ? menuItem(say('copyBrief'), 'copy', () => runExport('copy-brief'))
      : id === 'download-brief' ? menuItem(say('downloadBrief'), 'export', () => runExport('download-brief'))
      : id === 'csv' ? menuItem(say('exportCsv'), 'table', () => runExport('csv'))
      : id === 'mapping' ? menuItem(say('copyMapping'), 'code', () => runExport('copy-mapping'))
      : picture ? menuItem(say(IMAGES[picture].label), 'image', () => runImage(picture))
      : menuItem(say('print'), 'print', () => runPrint());
    if (id === 'download-brief') setDetail(item, say('downloadBriefDetail'));
    if (id === 'csv') setDetail(item, say('exportCsvDetail'));
    if (id === 'mapping') setDetail(item, say('copyMappingDetail'));
    if (picture) setDetail(item, say(IMAGES[picture].detail));
    if (id === 'print') setDetail(item, say('printDetail'));
    item.setAttribute('data-export', id);
    exportItems.set(id, item);
    exportList.append(item);
  }
  const exportShown = exportItems.size > 0;

  function runExport(what: 'copy-brief' | 'download-brief' | 'csv' | 'copy-mapping'): void {
    // Read the state now: an answer that has just expired must not be copied or saved.
    const state = controller.getState();
    const answer = state.answer;
    const anchor = anchorNow();
    closePopup(true);
    if (what === 'copy-mapping') {
      const text = state.developer.mappingJson;
      if (text === '') return;
      void copyText(doc, text, root).then((copied) => {
        if (destroyed) return;
        if (copied) controller.didCopy('mapping');
        flash(copied ? say('mappingCopied') : say('copyFailed'), anchor);
      });
      return;
    }
    if (what === 'csv') {
      const file = controller.exportCsv?.() ?? null;
      if (!file) {
        flash(say('noCsv'), anchor);
        return;
      }
      const saved = saveFile(doc, root, file.filename, file.content, 'text/csv;charset=utf-8');
      if (saved) controller.didExport?.('csv');
      flash(saved ? say('csvSaved') : say('saveFailed'), anchor);
      return;
    }
    if (!answer || answer.expired || answer.brief === '') return;
    if (what === 'copy-brief') {
      void copyText(doc, answer.brief, root).then((copied) => {
        if (destroyed) return;
        if (copied) controller.didCopy('brief');
        flash(copied ? say('briefCopied') : say('copyFailed'), anchor);
      });
      return;
    }
    const saved = saveFile(doc, root, briefFilename(state.title), `${answer.brief}\n`, 'text/plain;charset=utf-8');
    if (saved) controller.didExport?.('brief');
    flash(saved ? say('briefSaved') : say('saveFailed'), anchor);
  }

  function runImage(format: ImageFormat): void {
    const anchor = anchorNow();
    closePopup(true);
    if (!image) return;
    const { name } = IMAGES[format];
    const filename = imageFilename(title || controller.getState().title, format === 'jpeg' ? 'jpg' : format);
    void image.save(format, filename).then(
      (ok) => {
        if (!destroyed) flash(ok ? say('imageSaved', { format: name }) : say('imageFailed', { format: name }), anchor);
      },
      () => {
        if (!destroyed) flash(say('imageFailed', { format: name }), anchor);
      },
    );
  }

  function runPrint(): void {
    closePopup(true);
    announce(say('printing'));
    image?.printChart();
  }

  function drawExport(state: PanelState): void {
    const answer = state.answer;
    const usable = answer !== null && !answer.expired && answer.brief !== '';
    const why = answer === null ? say('needAnswer') : answer.expired ? say('needRerun') : '';
    for (const id of ['copy-brief', 'download-brief'] as const) {
      const item = exportItems.get(id);
      if (!item) continue;
      setUnavailable(item, !usable);
      setDetail(item, usable ? say(id === 'copy-brief' ? 'copyBriefDetail' : 'downloadBriefDetail') : why);
    }
    const csv = exportItems.get('csv');
    if (csv) {
      const has = state.evidence !== null && typeof controller.exportCsv === 'function';
      setUnavailable(csv, !has);
      setDetail(csv, has ? say('exportCsvDetail') : say('noSourceValues'));
    }
    const mapping = exportItems.get('mapping');
    if (mapping) {
      const has = state.developer.mappingJson !== '' && state.developer.mappingJson !== '{}';
      setUnavailable(mapping, !has);
      setDetail(mapping, has ? say('copyMappingDetail') : say('noMapping'));
    }
  }

  // ── Review ──
  const reviewList = review.list as HTMLElement;
  const reviewToggle = menuItem(say('addToReview'), 'review', () => toggleReview(), 'menuitemcheckbox');
  const reviewOpen = menuItem(say('openWorkspace'), 'workspace', (item) => {
    closePopup(false);
    onOpenWorkspace?.(reviewTool.closest('[hidden]') || reviewTool.getAttribute('data-shed') === 'true' ? item : reviewTool);
  });
  setDetail(reviewOpen, say('openWorkspaceDetail'));
  reviewList.append(reviewToggle, reviewOpen);
  function toggleReview(): void {
    const now = controller.review?.();
    if (!now) return;
    const anchor = anchorNow();
    controller.setReview?.(!now.included);
    closePopup(true);
    flash(now.included ? say('removedFromReview') : say('addedToReview'), anchor);
  }
  function drawReview(): void {
    const now = typeof controller.review === 'function' ? controller.review() : null;
    setHidden(review.item, now === null);
    if (!now) return;
    setLabel(reviewToggle, now.included ? say('inReview') : say('addToReview'));
    setAttr(reviewToggle, 'aria-checked', now.included ? 'true' : 'false');
    setUnavailable(reviewToggle, !now.included && !now.canInclude);
    setDetail(reviewToggle, !now.included && !now.canInclude ? say('reviewFull', { limit: now.limit }) : say('reviewCountDetail', { count: now.count, limit: now.limit }));
    setHidden(reviewOpen, typeof onOpenWorkspace !== 'function');
    setAttr(reviewTool, 'data-included', now.included ? 'true' : null);
    reviewTool.setAttribute('aria-label', say('reviewCount', { count: now.count, limit: now.limit }));
  }

  // ── More: what the strip has no room for, and what belongs to developers ──
  const moreList = more.list as HTMLElement;
  const openTo = (focus: PanelFocus) => (): void => {
    closePopup(false);
    onOpen(moreTool, focus);
  };
  const moreAsk = menuItem(say('moreAsk'), 'ask', () => {
    if (chat) {
      closePopup(false);
      chat.toggle();
      syncChat();
    } else openTo('question')();
  });
  const moreChecks = menuItem(say('checkMenu'), 'check', openTo('checks'));
  const moreEstimates = el(doc, 'div', 'fl-menu-group');
  moreEstimates.setAttribute('role', 'group');
  moreEstimates.setAttribute('aria-label', say('estimate'));
  const moreWork = menuItem(say('showWork'), 'evidence', openTo('work'));
  const moreSources = menuItem(say('sourceValues'), 'table', openTo('sources'));
  const moreSelection = menuItem(say('changeSelection'), 'filter', openTo('selection'));
  const moreCopy = menuItem(say('copyBrief'), 'copy', () => runExport('copy-brief'));
  const moreDownload = menuItem(say('downloadBrief'), 'export', () => runExport('download-brief'));
  const moreCsv = menuItem(say('exportCsv'), 'table', () => runExport('csv'));
  const moreImages = (Object.keys(IMAGES) as ImageFormat[])
    .filter((id) => exportItems.has(id))
    .map((id) => [id, menuItem(say(IMAGES[id].label), 'image', () => runImage(id))] as const);
  const morePrint = menuItem(say('print'), 'print', () => runPrint());
  const moreReview = menuItem(say('addToReview'), 'review', () => toggleReview());
  const moreWorkspace = menuItem(say('openWorkspace'), 'workspace', () => {
    closePopup(false);
    onOpenWorkspace?.(moreTool);
  });
  const moreFullscreen = menuItem(say('fullscreen'), 'fullscreen', () => {
    closePopup(false);
    toggleFullscreen();
  });
  const moreCustom = [...customs.values()].map((item) => {
    const entry = menuItem(item.label, (item.icon as IconName | undefined) ?? null, () => {
      closePopup(false);
      runCustom(item, moreTool);
    });
    if (item.title && item.title !== item.label) setDetail(entry, item.title);
    return [item.id, entry] as const;
  });
  const moreOpen = menuItem(say('openInvestigation'), 'open', openTo('answer'));
  const moreDeveloper = menuItem(say('developer'), 'code', openTo('developer'));
  setDetail(moreDeveloper, say('developerDetail'));
  moreList.append(
    moreAsk, moreChecks, moreEstimates, moreWork, moreSources, moreSelection, moreCopy, moreDownload, moreCsv,
    ...moreImages.map(([, item]) => item), morePrint, moreReview, moreWorkspace, moreFullscreen,
    ...moreCustom.map(([, item]) => item), moreOpen, moreDeveloper,
  );
  /** Something is in More because the strip had no room for it. */
  let shedNow: ReadonlySet<string> = new Set();
  function drawMore(state: PanelState): void {
    // When the strip has given items up, More lists everything again as one flat list.
    const collapsed = shedNow.size > 0;
    const listed = (id: string): boolean => present.includes(id);
    setHidden(moreAsk, !collapsed || !listed('ask'));
    setHidden(moreChecks, !collapsed || !listed('check'));
    const estimatesHere = collapsed && listed('estimate') ? estimateItems() : [];
    setHidden(moreEstimates, estimatesHere.length === 0);
    drawEstimateList(moreEstimates, estimatesHere);
    for (const item of [moreWork, moreSources, moreSelection]) setHidden(item, !collapsed || !listed('evidence'));
    setHidden(moreCopy, !collapsed || !listed('export') || !exportItems.has('copy-brief'));
    setHidden(moreDownload, !collapsed || !listed('export') || !exportItems.has('download-brief'));
    setHidden(moreCsv, !collapsed || !listed('export') || !exportItems.has('csv'));
    for (const [, item] of moreImages) setHidden(item, !collapsed || !listed('export'));
    setHidden(morePrint, !collapsed || !listed('export') || !exportItems.has('print'));
    setHidden(moreFullscreen, !collapsed || !listed('fullscreen'));
    for (const [id, item] of moreCustom) setHidden(item, !shedNow.has(customKey(id)));
    const membership = typeof controller.review === 'function' ? controller.review() : null;
    setHidden(moreReview, !collapsed || !listed('review') || membership === null);
    setHidden(moreWorkspace, !collapsed || !listed('review') || membership === null || typeof onOpenWorkspace !== 'function');
    if (membership) {
      setLabel(moreReview, membership.included ? say('removeFromReview') : say('addToReview'));
      const full = !membership.included && !membership.canInclude;
      setDetail(moreReview, full ? say('reviewFull', { limit: membership.limit }) : say('reviewCountDetail', { count: membership.count, limit: membership.limit }));
      setUnavailable(moreReview, full);
    }
    const answer = state.answer;
    const usable = answer !== null && !answer.expired;
    const why = answer === null ? say('needAnswer') : answer.expired ? say('needRerun') : '';
    // Every unavailable item says why.
    setUnavailable(moreWork, !usable);
    setDetail(moreWork, usable ? '' : why);
    const selectable = usable && answer.selection.length > 0;
    setUnavailable(moreSelection, !selectable);
    setDetail(moreSelection, selectable || !usable ? (usable ? '' : why) : say('needAnswer'));
    const briefable = usable && answer.brief !== '';
    for (const item of [moreCopy, moreDownload]) {
      setUnavailable(item, !briefable);
      setDetail(item, briefable ? '' : why || say('needAnswer'));
    }
    const csv = state.evidence !== null && typeof controller.exportCsv === 'function';
    setUnavailable(moreCsv, !csv);
    setDetail(moreCsv, csv ? '' : say('noSourceValues'));
    setLabel(moreFullscreen, fullscreenOn() ? say('exitFullscreen') : say('fullscreen'));
  }

  // ── The answer, under the strip ──
  const answerBlock = el(doc, 'div', 'fl-toolbar-answer');
  answerBlock.setAttribute('role', 'group');
  answerBlock.setAttribute('aria-label', say('answer'));
  answerBlock.setAttribute('part', 'answer');
  answerBlock.tabIndex = -1;
  answerBlock.hidden = true;
  const expired = el(doc, 'div', 'fl-expired');
  const expiredText = el(doc, 'p', undefined, say('expired'));
  expiredText.id = 'fl-tool-expired';
  const rerun = button(doc, say('runAgain'), 'fl-btn fl-btn-primary');
  expired.append(expiredText, rerun);
  const notice = el(doc, 'div', 'fl-section fl-notice');
  const noticeKind = el(doc, 'p', 'fl-notice-label');
  const noticeQuestionText = el(doc, 'p', 'fl-question');
  const noticeMessage = el(doc, 'p', 'fl-notice-message');
  const noticeHint = el(doc, 'p', 'fl-muted');
  const noticeActions = el(doc, 'div', 'fl-actions');
  notice.append(noticeKind, noticeQuestionText, noticeMessage, noticeHint, noticeActions);
  const main = el(doc, 'div', 'fl-answer-main');
  // Every answer under the strip is a checked figure: said in a word, apart from estimates.
  const answerKind = el(doc, 'p', 'fl-answer-kind');
  answerKind.append(createKindTag(doc, 'checked', say('kindChecked')));
  const question = el(doc, 'p', 'fl-question');
  const headline = createHeadline(doc);
  main.append(answerKind, question, headline.element);
  const answerActions = el(doc, 'div', 'fl-actions');
  const answerCopy = button(doc, say('copyBrief'), 'fl-btn fl-btn-primary');
  const answerWork = button(doc, say('showWork'), 'fl-btn');
  const answerSelection = button(doc, say('changeSelection'), 'fl-btn');
  const answerOpen = button(doc, say('open'), 'fl-btn fl-btn-quiet');
  const answerDismiss = button(doc, say('dismiss'), 'fl-btn fl-btn-quiet');
  answerActions.append(answerCopy, answerWork, answerSelection, answerOpen, answerDismiss);
  const rests = el(doc, 'p', 'fl-rests');
  answerBlock.append(expired, notice, main, answerActions, rests);
  rerun.addEventListener('click', () => {
    act();
    controller.rerun();
  });
  answerCopy.addEventListener('click', () => {
    if (!isUnavailable(answerCopy)) runExport('copy-brief');
  });
  answerWork.addEventListener('click', () => {
    if (!isUnavailable(answerWork)) onOpen(answerWork, 'work');
  });
  answerSelection.addEventListener('click', () => onOpen(answerSelection, 'selection'));
  answerOpen.addEventListener('click', () => onOpen(answerOpen, 'answer'));
  answerDismiss.addEventListener('click', () => {
    const state = controller.getState();
    dismissedAnswer = state.answer?.id ?? (state.notice ? noticeKey(state.notice) : null);
    draw(state);
    const back = [checkTool, brand].find((node) => node.isConnected && node.closest('[hidden]') === null && node.getAttribute('data-shed') !== 'true');
    if (back) focusQuietly(back);
  });

  /** One notice from another: two questions declined for the same reason are two notices. */
  function noticeKey(notice: NoticeView): string {
    return `notice:${notice.question ?? ''}:${notice.message}`;
  }

  function drawAnswer(state: PanelState, isSettled: boolean): void {
    const answer = state.answer;
    const text = isSettled ? state.notice : (settled?.notice ?? null);
    const key = answer?.id ?? (text ? noticeKey(text) : null);
    // Under the strip appears what the viewer asked for here, and from then on the answer
    // on file, until it is dismissed. An answer worked out in the drawer, a refusal or a
    // note about the view does not appear by itself, so nothing in the page moves merely
    // because the drawer was opened or the pointer passed over the strip.
    const shown = showsAnswer && key !== null && key !== dismissedAnswer && (answering || acted);
    if (shown && answer !== null) answering = true;
    setHidden(answerBlock, !shown);
    setAttr(bodyWrap, 'data-answer', shown ? 'true' : null);
    if (!shown) return;
    setAttr(answerBlock, 'data-expired', answer?.expired ? 'true' : null);
    // An expired answer says so at once, before anything is read again.
    setHidden(expired, !answer?.expired);
    setHidden(main, answer === null);
    if (answer) {
      setAttr(answerBlock, 'data-status', answer.status);
      setText(question, answer.question);
      setHidden(question, answer.question === '');
      headline.update(answer);
      // Only a worked-out answer is "Checked"; one Lens declines (a missing value, say) is not.
      setHidden(answerKind, answer.status !== 'ok');
    }
    setHidden(notice, text === null);
    if (text) {
      setAttr(notice, 'data-tone', text.tone);
      const label = noticeLabel(text, state, 'ready');
      setText(noticeKind, label);
      setHidden(noticeKind, label === '');
      // A refusal says what it declines: the question, above the reason.
      const asked = noticeQuestion(text, state);
      setText(noticeQuestionText, asked);
      setHidden(noticeQuestionText, asked === '');
      setText(noticeMessage, text.message);
      setText(noticeHint, text.hint ?? '');
      setHidden(noticeHint, !text.hint);
      const actions = text.actions ?? [];
      const nodes = reconcile(
        noticeActions,
        actions,
        (action) => action.id,
        (action) => {
          const control = button(doc, '', 'fl-check');
          control.append(el(doc, 'span', 'fl-check-text'), el(doc, 'span', 'fl-check-go'));
          control.addEventListener('click', () => {
            act();
            controller.runNoticeAction(control.getAttribute('data-action') ?? action.id);
          });
          return control;
        },
        () => undefined,
      );
      actions.forEach((action, index) => {
        setAttr(nodes[index] as HTMLElement, 'data-action', action.id);
        setText((nodes[index] as HTMLElement).firstElementChild as Element, action.label);
      });
      setHidden(noticeActions, actions.length === 0);
    }
    const usable = answer !== null && !answer.expired;
    setHidden(answerActions, answer === null && text === null);
    setHidden(answerCopy, answer === null || answer.brief === '');
    setHidden(answerWork, answer === null || (answer.work.length === 0 && answer.operands.rows.length === 0));
    setHidden(answerSelection, !usable || answer.selection.length === 0);
    setHidden(answerOpen, answer === null);
    setUnavailable(answerCopy, !usable);
    setUnavailable(answerWork, !usable);
    setAttr(answerCopy, 'aria-describedby', answer?.expired ? expiredText.id : null);
    setAttr(answerWork, 'aria-describedby', answer?.expired ? expiredText.id : null);
    const worked = usable && answer.status === 'ok';
    setText(rests, worked ? restsOn(answer, state) : '');
    setHidden(rests, !worked);
  }

  // ── Table and key figures: in the subject's place, when the toolbar draws them ──
  const layer = el(doc, 'div', 'fl-layer');
  layer.setAttribute('role', 'region');
  layer.setAttribute('part', 'layer');
  layer.tabIndex = -1;
  layer.hidden = true;
  const layerTable = createDataTable({ doc, id: 'fl-layer-table', sortable: true, sortLimit: SORT_LIMIT });
  const figureTiles = createFigureTiles(doc, (id) => {
    act();
    controller.runFigure?.(id);
  });
  const layerEmpty = el(doc, 'p', 'fl-muted');
  layer.append(layerTable.element, figureTiles.element, layerEmpty);

  /** The subject's box relative to the frame the layer (and a strip beside the subject) is placed in. */
  function subjectBox(): { top: number; left: number; width: number; height: number } | null {
    try {
      const of = subject.getBoundingClientRect();
      const from = bodyWrap.getBoundingClientRect();
      if (of.width === 0 && of.height === 0) return null;
      return { top: of.top - from.top, left: of.left - from.left, width: of.width, height: of.height };
    } catch {
      return null;
    }
  }

  function measureLayer(): void {
    if (!ownsViews || shownView === 'chart') return;
    const box = subjectBox();
    const height = box?.height ?? 0;
    // A subject without a height (a test page, a collapsed chart) still gets a readable layer.
    const next: Record<string, number> = { 'layer-height': height > 120 ? height : 320 };
    // Over the subject's own box, wherever the strip and its frame are; beside a strip over
    // the subject's edge, so the strip does not cover the table.
    if (box && mode !== 'inline') {
      Object.assign(next, { 'layer-y': box.top, 'layer-x': box.left, 'layer-width': box.width });
      const strip = mode === 'overlay' ? (beside?.offset() ?? 0) + bar.getBoundingClientRect().width + INSET : 0;
      Object.assign(next, { 'layer-pad-left': position === 'left' ? strip : 0, 'layer-pad-right': position === 'right' ? strip : 0 });
    }
    lengths.set(next);
  }

  function drawLayer(state: PanelState): void {
    const active = ownsViews && shownView !== 'chart';
    setHidden(layer, !active);
    if (!active) return;
    layer.setAttribute('aria-label', shownView === 'table' ? say('layerTable') : say('layerFigures'));
    const table = shownView === 'table' ? state.evidence : null;
    setHidden(layerTable.element, table === null);
    if (table) layerTable.update(table, state.evidenceSummary);
    setHidden(figureTiles.element, shownView !== 'figures');
    if (shownView === 'figures') figureTiles.update(state.figures ?? []);
    const nothing = shownView === 'table' && state.evidence === null;
    setHidden(layerEmpty, !nothing);
    setText(layerEmpty, nothing ? (state.notice?.message ?? say('layerEmpty')) : '');
    measureLayer();
  }

  function chooseView(next: ToolbarView, byViewer: boolean): void {
    if (!subjectViews.includes(next)) return;
    shownView = next;
    // Looking at the values or the figures is the viewer acting: the view may be read now.
    if (byViewer && next !== 'chart') controller.prepare?.();
    options.onView?.(next);
    draw(controller.getState());
    if (byViewer && ownsViews && next !== 'chart') announce(next === 'table' ? say('showingTable') : say('showingFigures'));
  }

  // ── Announcements and confirmations ──
  const live = el(doc, 'div', 'fl-sr');
  live.setAttribute('role', 'status');
  live.setAttribute('aria-live', 'polite');
  live.setAttribute('aria-atomic', 'true');
  function announce(text: string): void {
    if (text !== '') live.replaceChildren(el(doc, 'p', undefined, text));
  }
  // ── Floating boxes: the tooltip and the confirmation ──
  // The tooltip repeats a control's name, which assistive technology already has.
  const tip = el(doc, 'div', 'fl-tip');
  tip.setAttribute('aria-hidden', 'true');
  tip.setAttribute('part', 'tooltip');
  tip.hidden = true;
  float(tip);
  // A confirmation ("Brief copied.") beside the control that did it, so nothing in the
  // page moves; the live region says it.
  const note = el(doc, 'div', 'fl-note');
  note.setAttribute('aria-hidden', 'true');
  note.setAttribute('part', 'confirmation');
  note.hidden = true;
  float(note);
  wrap.append(bar);
  if (bodyShell) {
    bodyWrap.append(answerBlock, layer);
    bodyShell.root.append(bodyWrap);
  } else wrap.append(answerBlock, layer);
  wrap.append(tip, note, live);
  root.append(wrap);

  /** The control the viewer used, for a confirmation to stand beside: a menu's button for what it did. */
  function anchorNow(): HTMLElement {
    if (openPopup !== null) {
      const trigger = (popups.get(openPopup) as Popup).trigger;
      if (trigger.getAttribute('data-shed') !== 'true' && trigger.closest('[hidden]') === null) return trigger;
      if (moreTool.getAttribute('data-shed') !== 'true') return moreTool;
    }
    for (const scope of [shell.shadow, bodyShell?.shadow]) {
      const active = scope?.activeElement as HTMLElement | null | undefined;
      if (active && active.matches('.fl-tool, .fl-btn') && active.closest('[hidden]') === null) return active;
    }
    return bar;
  }
  let noteFor: HTMLElement | null = null;
  function flash(text: string, anchor: HTMLElement = anchorNow()): void {
    announce(text);
    if (destroyed) return;
    const at = anchor.isConnected && anchor.closest('[hidden]') === null && anchor.getAttribute('data-shed') !== 'true' ? anchor : bar;
    hideTip();
    setText(note, text);
    noteFor = at;
    setAttr(note, 'data-anchor', at === bar ? 'strip' : 'control');
    if (note.hidden) {
      note.hidden = false;
      raise(note);
    }
    placeNote();
    follow.sync();
    if (flashTimer !== null) clearTimeout(flashTimer);
    flashTimer = setTimeout(() => {
      flashTimer = null;
      hideNote();
    }, FLASH_DURATION);
  }
  function hideNote(): void {
    noteFor = null;
    if (!note.hidden) {
      lower(note);
      note.hidden = true;
    }
    follow.sync();
  }
  /** Above its control where there is room, so it never covers the line under it. */
  function placeNote(): void {
    if (noteFor === null || note.hidden) return;
    place({ 'note-x': 0, 'note-y': 0 });
    const strip = noteFor === bar;
    const spot = vertical && !strip
      ? placeBeside(noteFor.getBoundingClientRect(), note.getBoundingClientRect(), viewport(), { align: 'center', gap: 6, minHeight: 0, axis: 'horizontal', prefer: position === 'right' ? 'left' : 'right' })
      : placeBeside(noteFor.getBoundingClientRect(), note.getBoundingClientRect(), viewport(), { align: strip ? 'end' : 'center', gap: 6, minHeight: 0, prefer: 'above' });
    place({ 'note-x': spot.x, 'note-y': spot.y });
  }

  // ── Tooltips: the name of a control shown as an icon alone ──
  let tipFor: HTMLElement | null = null;
  let tipPending: HTMLElement | null = null;
  let tipShow: ReturnType<typeof setTimeout> | null = null;
  let tipHide: ReturnType<typeof setTimeout> | null = null;
  let tipLast = Number.NEGATIVE_INFINITY;
  const tipText = (control: HTMLElement): string =>
    control.getAttribute('data-label') === 'hidden' ? (control.getAttribute('data-tip') ?? control.getAttribute('aria-label') ?? '') : (control.getAttribute('data-tip') ?? '');
  const tipWanted = (control: HTMLElement | null): control is HTMLElement =>
    control !== null &&
    !destroyed &&
    openPopup === null &&
    control.getAttribute('data-shed') !== 'true' &&
    control.closest('[hidden]') === null &&
    tipText(control) !== '';
  function clearTipTimers(): void {
    if (tipShow !== null) clearTimeout(tipShow);
    if (tipHide !== null) clearTimeout(tipHide);
    tipShow = null;
    tipHide = null;
    tipPending = null;
  }
  function showTip(control: HTMLElement): void {
    clearTipTimers();
    if (!tipWanted(control)) {
      hideTip();
      return;
    }
    // The newer thing wins: a name asked for replaces a confirmation still on screen.
    if (noteFor !== null) hideNote();
    tipFor = control;
    setText(tip, tipText(control));
    if (tip.hidden) {
      tip.hidden = false;
      raise(tip);
    }
    placeTip();
    follow.sync();
  }
  function hideTip(): void {
    clearTipTimers();
    if (tipFor !== null) tipLast = Date.now();
    tipFor = null;
    if (!tip.hidden) {
      lower(tip);
      tip.hidden = true;
    }
    follow.sync();
  }
  function placeTip(): void {
    if (tipFor === null || tip.hidden) return;
    place({ 'tip-x': 0, 'tip-y': 0 });
    const spot = vertical
      ? placeBeside(tipFor.getBoundingClientRect(), tip.getBoundingClientRect(), viewport(), { align: 'center', gap: 6, minHeight: 0, axis: 'horizontal', prefer: position === 'right' ? 'left' : 'right' })
      : placeBeside(tipFor.getBoundingClientRect(), tip.getBoundingClientRect(), viewport(), { align: 'center', gap: 6, minHeight: 0 });
    place({ 'tip-x': spot.x, 'tip-y': spot.y });
  }
  const toolOf = (target: EventTarget | null): HTMLElement | null => {
    const node = target as Element | null;
    return node && typeof node.closest === 'function' ? node.closest<HTMLElement>('.fl-tool') : null;
  };
  const focusVisible = (node: HTMLElement): boolean => {
    try {
      return node.matches(':focus-visible');
    } catch {
      return true;
    }
  };
  /** Escape takes the tooltip away wherever focus is (WCAG 1.4.13). It takes nothing from the page. */
  const onTipEscape = (event: KeyboardEvent): void => {
    if (event.key === 'Escape') hideTip();
  };

  /** True when a control can no longer be seen: out of the page, or scrolled out of a card that clips it. */
  function outOfSight(node: HTMLElement): boolean {
    if (!node.isConnected || node.closest('[hidden]') !== null) return true;
    if (!view) return false;
    let box: DOMRect;
    try {
      box = node.getBoundingClientRect();
    } catch {
      return false;
    }
    if (box.width === 0 && box.height === 0) return false;
    let top = box.top;
    let bottom = box.bottom;
    let left = box.left;
    let right = box.right;
    let at: Node | null = node;
    for (let depth = 0; at && depth < 64; depth += 1) {
      const parent: Node | null = (at as Element).parentElement ?? ((at.getRootNode() as ShadowRoot).host ?? null);
      if (!parent || parent === doc.documentElement || parent === doc.body) break;
      at = parent;
      let style: CSSStyleDeclaration;
      try {
        style = view.getComputedStyle(parent as Element);
      } catch {
        continue;
      }
      if (style.overflowX === 'visible' && style.overflowY === 'visible') continue;
      const clip = (parent as Element).getBoundingClientRect();
      top = Math.max(top, clip.top);
      bottom = Math.min(bottom, clip.bottom);
      left = Math.max(left, clip.left);
      right = Math.min(right, clip.right);
      if (bottom - top < 1 || right - left < 1) return true;
    }
    return false;
  }

  /** What the browser took out of the top layer by itself (the host was moved or removed) is closed here too. */
  function syncLayer(): void {
    if (destroyed) return;
    if (openPopup !== null) {
      const entry = popups.get(openPopup) as Popup;
      if (dropped(entry.panel) || outOfSight(entry.trigger)) closePopup(false);
    }
    if (tipFor !== null && (dropped(tip) || outOfSight(tipFor))) hideTip();
    if (noteFor !== null && (dropped(note) || (noteFor !== bar && outOfSight(noteFor)))) hideNote();
  }

  // ── Following the page: what floats stays on its control while the page scrolls, resizes or moves ──
  const FOLLOW: AddEventListenerOptions = { capture: true, passive: true };
  let frame: number | null = null;
  let lastAnchor = '';
  const anchorOf = (): HTMLElement | null => (openPopup !== null ? (popups.get(openPopup) as Popup).trigger : (tipFor ?? noteFor));
  /** Each frame while something floats: a layout that moved the control moves what floats with it. */
  function tick(): void {
    frame = null;
    if (!follow.on || destroyed) return;
    syncLayer();
    const anchor = anchorOf();
    if (anchor) {
      const box = anchor.getBoundingClientRect();
      const now = `${Math.round(box.left)},${Math.round(box.top)},${Math.round(box.width)},${Math.round(box.height)}`;
      if (now !== lastAnchor) {
        lastAnchor = now;
        follow.run();
      }
    }
    if (follow.on) frame = schedule(tick);
  }
  const schedule = (run: () => void): number =>
    view && typeof view.requestAnimationFrame === 'function' ? view.requestAnimationFrame(run) : (setTimeout(run, 16) as unknown as number);
  const unschedule = (id: number): void => {
    if (view && typeof view.cancelAnimationFrame === 'function') view.cancelAnimationFrame(id);
    else clearTimeout(id as unknown as ReturnType<typeof setTimeout>);
  };
  const follow = {
    on: false,
    escape: false,
    run(): void {
      syncLayer();
      placePopup();
      placeTip();
      placeNote();
    },
    /** Listen while something floats, and not a moment longer. */
    sync(): void {
      const floating = openPopup !== null && isRaised((popups.get(openPopup) as Popup).panel);
      const need = !destroyed && view !== null && (floating || tipFor !== null || noteFor !== null);
      if (view && need !== follow.on) {
        follow.on = need;
        if (need) {
          view.addEventListener('scroll', follow.run, FOLLOW);
          view.addEventListener('resize', follow.run);
          lastAnchor = '';
          frame = schedule(tick);
        } else {
          view.removeEventListener('scroll', follow.run, FOLLOW);
          view.removeEventListener('resize', follow.run);
          if (frame !== null) unschedule(frame);
          frame = null;
        }
      }
      const escape = !destroyed && tipFor !== null;
      if (escape !== follow.escape) {
        follow.escape = escape;
        if (escape) doc.addEventListener('keydown', onTipEscape);
        else doc.removeEventListener('keydown', onTipEscape);
      }
    },
  };

  // ── Popups ──
  const popupItems = (panel: HTMLElement): HTMLElement[] =>
    Array.from(panel.querySelectorAll<HTMLElement>('.fl-menu-item')).filter((item) => item.closest('[hidden]') === null);

  /** A press outside the open popup and its button closes it, and still reaches what was pressed. */
  const onOutside = (event: Event): void => {
    if (openPopup === null) return;
    const entry = popups.get(openPopup) as Popup;
    const path = typeof event.composedPath === 'function' ? event.composedPath() : [];
    if (path.includes(entry.panel) || path.includes(entry.trigger)) return;
    closePopup(false);
  };
  const closeFromElsewhere = (): void => closePopup(false);

  function closePopup(returnFocus: boolean): void {
    const name = openPopup;
    if (name === null) return;
    openPopup = null;
    const entry = popups.get(name) as Popup;
    lower(entry.panel);
    entry.panel.hidden = true;
    entry.trigger.setAttribute('aria-expanded', 'false');
    doc.removeEventListener('pointerdown', onOutside, true);
    if (openInDocument.get(doc) === closeFromElsewhere) openInDocument.delete(doc);
    setAttr(wrap, 'data-open', null);
    follow.sync();
    if (returnFocus && entry.trigger.getAttribute('data-shed') !== 'true') focusQuietly(entry.trigger);
    else if (returnFocus) focusQuietly(moreTool.getAttribute('data-shed') === 'true' ? brand : moreTool);
  }

  /** Under its button, or above it where there is more room; beside a vertical strip; inside the window. */
  function placePopup(): void {
    if (openPopup === null) return;
    const entry = popups.get(openPopup) as Popup;
    if (!isRaised(entry.panel)) return;
    // Measured where nothing limits it, then put in its place.
    place({ 'pop-x': 0, 'pop-y': 0, 'pop-max': 100000 });
    const anchor: Box = entry.trigger.getBoundingClientRect();
    const size = entry.panel.getBoundingClientRect();
    const spot: Placement = vertical
      ? placeBeside(anchor, size, viewport(), { align: 'start', gap: 6, axis: 'horizontal', prefer: position === 'right' ? 'left' : 'right' })
      : placeBeside(anchor, size, viewport(), { align: entry.panel.getAttribute('data-align') === 'end' ? 'end' : 'start', gap: 4 });
    place({ 'pop-x': spot.x, 'pop-y': spot.y, 'pop-max': spot.maxHeight });
    setAttr(entry.panel, 'data-side', spot.side);
  }

  function togglePopup(name: PopupName, focusInside: boolean): void {
    syncLayer();
    if (openPopup === name) {
      closePopup(true);
      return;
    }
    closePopup(false);
    hideTip();
    // One Lens popup in the document at a time.
    openInDocument.get(doc)?.();
    // Opening a menu is the viewer acting: what it lists may be worked out now.
    controller.prepare?.();
    draw(controller.getState());
    const entry = popups.get(name) as Popup;
    openPopup = name;
    entry.panel.hidden = false;
    entry.trigger.setAttribute('aria-expanded', 'true');
    setAttr(wrap, 'data-open', 'true');
    // A popup past the middle of the strip opens leftwards, so it stays inside the view.
    const box = entry.trigger.getBoundingClientRect();
    const whole = bar.getBoundingClientRect();
    setAttr(entry.panel, 'data-align', !vertical && whole.width > 0 && box.left - whole.left > whole.width / 2 ? 'end' : 'start');
    // Above every stacking context and outside every clipping box of the page.
    raise(entry.panel);
    placePopup();
    openInDocument.set(doc, closeFromElsewhere);
    doc.addEventListener('pointerdown', onOutside, true);
    follow.sync();
    if (!focusInside) return;
    const first = entry.kind === 'menu' ? (popupItems(entry.panel).find((item) => !isUnavailable(item)) ?? popupItems(entry.panel)[0]) : entry.panel.querySelector<HTMLElement>('input, select, button');
    (first ?? entry.panel).focus();
  }

  function onPopupKeydown(event: KeyboardEvent): void {
    if (openPopup === null) return;
    const entry = popups.get(openPopup) as Popup;
    if (!entry.panel.contains(event.target as Node)) return;
    if (event.key === 'Escape' && !event.isComposing) {
      event.preventDefault();
      event.stopPropagation();
      closePopup(true);
      return;
    }
    if (entry.kind !== 'menu' || event.altKey || event.ctrlKey || event.metaKey) return;
    const items = popupItems(entry.panel);
    const index = items.indexOf(shell.shadow.activeElement as HTMLElement);
    let next = -1;
    if (event.key === 'ArrowDown') next = index < items.length - 1 ? index + 1 : 0;
    else if (event.key === 'ArrowUp') next = index > 0 ? index - 1 : items.length - 1;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = items.length - 1;
    else if (event.key === 'Tab') {
      // Tab leaves the menu: it closes behind the viewer.
      closePopup(false);
      return;
    }
    if (next < 0) return;
    event.preventDefault();
    event.stopPropagation();
    items[next]?.focus();
  }

  // ── The strip as one tab stop ──
  const tools = (): HTMLButtonElement[] =>
    Array.from(bar.querySelectorAll<HTMLButtonElement>('.fl-tool')).filter((control) => control.closest('[hidden]') === null && control.getAttribute('data-shed') !== 'true');

  function setTabStop(target: HTMLElement): void {
    for (const control of bar.querySelectorAll<HTMLElement>('.fl-tool')) control.tabIndex = control === target ? 0 : -1;
  }

  function onBarKeydown(event: KeyboardEvent): void {
    syncLayer();
    if (openPopup !== null || event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === 'Escape' && tipFor !== null && !event.isComposing) {
      // Escape first takes the tooltip away; the next one is the page's.
      event.preventDefault();
      event.stopPropagation();
      hideTip();
      return;
    }
    const target = event.target as HTMLElement | null;
    if (!target || !target.classList.contains('fl-tool')) return;
    if (event.key === 'Escape' && settings.visibility === 'compact' && !folded) {
      // Escape folds the strip back behind the mark.
      event.preventDefault();
      event.stopPropagation();
      fold(true);
      focusQuietly(brand);
      return;
    }
    const all = tools();
    const index = all.indexOf(target as HTMLButtonElement);
    const forward = vertical ? 'ArrowDown' : 'ArrowRight';
    const backward = vertical ? 'ArrowUp' : 'ArrowLeft';
    // Towards the menu: down from a row, across from a strip beside the subject.
    const opener = vertical ? (position === 'right' ? 'ArrowLeft' : 'ArrowRight') : 'ArrowDown';
    let next = -1;
    if (event.key === forward) next = index < all.length - 1 ? index + 1 : 0;
    else if (event.key === backward) next = index > 0 ? index - 1 : all.length - 1;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = all.length - 1;
    else if (event.key === opener && target.getAttribute('aria-haspopup') === 'menu' || (event.key === opener && target.getAttribute('aria-haspopup') === 'dialog' && target !== brand)) {
      event.preventDefault();
      event.stopPropagation();
      target.click();
      return;
    }
    if (next < 0) return;
    // The key was used here: it neither scrolls the page nor reaches one of its shortcuts.
    event.preventDefault();
    event.stopPropagation();
    const control = all[next] as HTMLButtonElement;
    setTabStop(control);
    control.focus();
  }

  // ── Fullscreen: the subject with its strip and its answer ──
  /** The element that holds the strip (or, with a target, the answer) and the subject. */
  const fullscreenFrame = (): HTMLElement | null => (inline ? subject : target ? subject.parentElement : host.parentElement);
  let fullscreenSheet: CSSStyleSheet | null = null;
  let fullscreenFor: HTMLElement | null = null;
  const fullscreenOn = (): boolean => fullscreenFor !== null && doc.fullscreenElement === fullscreenFor;
  function fullscreenStyles(on: boolean): void {
    try {
      if (on && !fullscreenSheet && view && 'adoptedStyleSheets' in doc && typeof view.CSSStyleSheet === 'function') {
        fullscreenSheet = new view.CSSStyleSheet();
        fullscreenSheet.replaceSync(FULLSCREEN_CSS);
        doc.adoptedStyleSheets = [...doc.adoptedStyleSheets, fullscreenSheet];
      } else if (!on && fullscreenSheet) {
        const sheet = fullscreenSheet;
        doc.adoptedStyleSheets = doc.adoptedStyleSheets.filter((item) => item !== sheet);
        fullscreenSheet = null;
      }
    } catch {
      fullscreenSheet = null;
    }
  }
  function syncFullscreen(): void {
    const on = fullscreenOn();
    fullscreenTool.setAttribute('aria-pressed', on ? 'true' : 'false');
    const label = on ? say('exitFullscreen') : say('fullscreen');
    fullscreenTool.setAttribute('aria-label', label);
    setText(fullscreenTool.querySelector('.fl-tool-label') as HTMLElement, label);
    fullscreenTool.replaceChild(icon(doc, on ? 'exit-fullscreen' : 'fullscreen'), fullscreenTool.firstElementChild as Element);
    setAttr(host, 'data-fullscreen', on ? 'true' : null);
    if (bodyShell) setAttr(bodyShell.host, 'data-fullscreen', on ? 'true' : null);
  }
  const onFullscreenChange = (): void => {
    if (destroyed) return;
    if (!fullscreenOn()) {
      // Escape, or the browser's own control: everything goes back as it was.
      fullscreenFor = null;
      doc.removeEventListener('fullscreenchange', onFullscreenChange);
      fullscreenStyles(false);
    }
    syncFullscreen();
    measure();
  };
  function toggleFullscreen(): void {
    if (fullscreenOn()) {
      void doc.exitFullscreen().catch(() => undefined);
      return;
    }
    const frameElement = fullscreenFrame();
    if (!frameElement || typeof frameElement.requestFullscreen !== 'function') return;
    closePopup(false);
    hideTip();
    fullscreenFor = frameElement;
    setAttr(host, 'data-fullscreen', 'true');
    if (bodyShell) setAttr(bodyShell.host, 'data-fullscreen', 'true');
    fullscreenStyles(true);
    doc.addEventListener('fullscreenchange', onFullscreenChange);
    let request: Promise<void> | undefined;
    try {
      request = frameElement.requestFullscreen({ navigationUI: 'hide' });
    } catch {
      request = Promise.reject(new Error('refused'));
    }
    void Promise.resolve(request).catch(() => {
      // The browser said no (no user gesture, a policy): nothing changed.
      if (fullscreenOn()) return;
      fullscreenFor = null;
      doc.removeEventListener('fullscreenchange', onFullscreenChange);
      fullscreenStyles(false);
      syncFullscreen();
    });
  }
  fullscreenTool.addEventListener('click', () => toggleFullscreen());

  // ── Folded behind the mark (visibility "compact") ──
  function fold(next: boolean): void {
    if (folded === next) return;
    folded = next;
    if (folded) closePopup(false);
    nameBrand();
    setAttr(wrap, 'data-folded', folded ? 'true' : null);
    fitIndex = -1;
    measure();
  }

  // ── Size ──
  let fitIndex = -1;
  let current: Arrangement = ladder[0] as Arrangement;
  function applyFit(arrangement: Arrangement): void {
    current = arrangement;
    shedNow = arrangement.size === 'mark' ? new Set() : arrangement.shed;
    wrap.setAttribute('data-size', arrangement.size);
    for (const [key, control] of controls) {
      if (key === 'more') continue;
      const words = arrangement.words.has(key) && !(key.startsWith('custom:') && false);
      setAttr(control, 'data-label', words || control.getAttribute('data-text-only') === 'true' ? null : 'hidden');
      setAttr(control, 'data-shed', arrangement.shed.has(key) ? 'true' : null);
    }
    for (const control of viewTools.values()) {
      setAttr(control, 'data-label', arrangement.words.has(VIEWS) ? null : 'hidden');
      setAttr(control, 'data-shed', arrangement.shed.has(VIEWS) ? 'true' : null);
    }
    // The mark is in the strip where it is listed, and alone at the narrowest.
    setAttr(brand, 'data-shed', present.includes('lens') || arrangement.size === 'mark' ? null : 'true');
    setAttr(brand, 'data-label', arrangement.words.has('lens') ? null : 'hidden');
    // More shows where it is listed, and wherever something was moved into it.
    const moreNeeded = arrangement.size !== 'mark' && (present.includes('more') || arrangement.shed.size > 0);
    setAttr(moreTool, 'data-shed', moreNeeded ? null : 'true');
    setAttr(moreTool, 'data-label', settings.labels === 'text' && !vertical ? null : 'hidden');
    tidySeparators();
  }
  /** A separator shows only between two items that show. */
  function tidySeparators(): void {
    let seen = false;
    let pending: HTMLElement | null = null;
    for (const child of Array.from(bar.children) as HTMLElement[]) {
      if (child.classList.contains('fl-tool-sep')) {
        setAttr(child, 'data-shed', 'true');
        if (seen) pending = child;
        continue;
      }
      if (child === status) continue;
      const shown = child.getAttribute('data-shed') !== 'true' && !child.hidden && Array.from(child.querySelectorAll('.fl-tool')).concat(child.classList.contains('fl-tool') ? [child] : []).some((node) => node.getAttribute('data-shed') !== 'true' && node.closest('[hidden]') === null);
      if (!shown) continue;
      if (pending) {
        setAttr(pending, 'data-shed', null);
        pending = null;
      }
      seen = true;
    }
  }
  /** The strip's padding at its end, read once a measure: it does not change between arrangements. */
  let endPadding = 0;
  function readPadding(): void {
    try {
      const style = view ? view.getComputedStyle(bar) : null;
      endPadding = style ? Number.parseFloat(vertical ? style.paddingBottom : style.paddingRight) || 0 : 0;
    } catch {
      endPadding = 0;
    }
  }
  /** True when the items run past the strip's end (an open popup in the flow does not count). */
  function overflows(): boolean {
    const box = bar.getBoundingClientRect();
    if (vertical) {
      // The items' own extent, whatever way the strip packs them.
      let start = Number.POSITIVE_INFINITY;
      let end = Number.NEGATIVE_INFINITY;
      for (const child of Array.from(bar.children)) {
        const node = child as HTMLElement;
        if (node.hidden) continue;
        const rect = node.getBoundingClientRect();
        if (rect.height === 0) continue;
        start = Math.min(start, rect.top);
        end = Math.max(end, rect.bottom);
      }
      if (end < start) return false;
      const room = placed['strip-max'] ?? Number.POSITIVE_INFINITY;
      return end - start + 2 * endPadding > Math.min(room, box.height) + 0.5;
    }
    let end = box.left;
    for (const child of Array.from(bar.children)) end = Math.max(end, child.getBoundingClientRect().right);
    return end > box.right - endPadding + 0.5;
  }
  /** The population has room beside the items: at least POPULATION_MIN pixels of it, whatever it says now. */
  function populationRoom(): boolean {
    return status.getBoundingClientRect().width - POPULATION_GAP >= POPULATION_MIN;
  }
  const fits = (arrangement: Arrangement): boolean => {
    applyFit(arrangement);
    if (overflows()) return false;
    return !arrangement.population || populationRoom();
  };
  const laidOut = (): boolean => {
    try {
      const box = (vertical ? bar : host).getBoundingClientRect();
      return box.width > 0 || box.height > 0;
    } catch {
      return false;
    }
  };

  /** A strip beside the subject: over its left or right edge, from its top or its bottom. */
  /**
   * A strip on the left or right stands in the room made beside the chart: at the subject's
   * edge, or next to the chat docked on that side; level with the chart's top, or its bottom.
   */
  function placeStrip(): void {
    if (mode !== 'overlay') return;
    const box = subjectBox();
    if (!box) return;
    place({ 'strip-max': Math.max(0, box.height), 'strip-x': 0, 'strip-y': 0 });
    const size = bar.getBoundingClientRect();
    const offset = beside ? beside.offset() : 0;
    const x = position === 'left' ? box.left + offset : box.left + box.width - offset - size.width;
    const y = settings.align === 'end' ? box.top + box.height - size.height : box.top;
    place({ 'strip-x': x, 'strip-y': y });
    // The room is made for the strip as it is drawn (a host's own height, a larger font).
    if (size.width > 0) beside?.fit(size.width);
  }

  function measure(): void {
    if (destroyed) return;
    syncLayer();
    let index: number;
    if (folded) {
      index = markStep;
      applyFit(ladder[index] as Arrangement);
    } else if (!laidOut()) {
      // Nothing is laid out (a test without layout, a hidden card): the full strip.
      index = 0;
      applyFit(ladder[0] as Arrangement);
    } else {
      if (mode === 'overlay') place({ 'strip-max': Math.max(0, subjectBox()?.height ?? 0) });
      readPadding();
      // From where it is: narrower until it fits, or wider while the wider one fits.
      index = Math.max(0, Math.min(fitIndex < 0 ? 0 : fitIndex, markStep));
      if (fits(ladder[index] as Arrangement)) {
        while (index > 0 && fits(ladder[index - 1] as Arrangement)) index -= 1;
      } else {
        while (index < markStep && !fits(ladder[index] as Arrangement)) index += 1;
      }
      applyFit(ladder[index] as Arrangement);
    }
    if (index !== fitIndex) {
      fitIndex = index;
      const stop = bar.querySelector<HTMLElement>('.fl-tool[tabindex="0"]');
      if (!stop || stop.getAttribute('data-shed') === 'true') setTabStop(tools()[0] ?? brand);
      // An open popup stays with its button; if its button was moved into More, it closes
      // and focus goes to More, never to the page.
      if (openPopup !== null) {
        const entry = popups.get(openPopup) as Popup;
        if (entry.trigger.getAttribute('data-shed') === 'true' || entry.trigger.closest('[hidden]') !== null) {
          const inside = entry.panel.contains(shell.shadow.activeElement);
          closePopup(false);
          if (inside) focusQuietly(moreTool.getAttribute('data-shed') === 'true' ? brand : moreTool);
        }
      }
      if (tipFor !== null && !tipWanted(tipFor)) hideTip();
      draw(controller.getState());
    } else {
      fitPopulation();
    }
    placeStrip();
    measureLayer();
    placePopup();
    placeTip();
    placeNote();
  }

  /**
   * The population shows in the arrangements that make room for it: at least POPULATION_MIN
   * pixels, the rest ellipsised. Otherwise its place stays empty, and the strip neither moves
   * nor changes height. "Data changed" always shows.
   */
  function fitPopulation(): void {
    if (destroyed) return;
    if (status.getAttribute('data-tone') === 'warning') {
      setAttr(status, 'data-fit', null);
      return;
    }
    if (!populationListed || vertical) {
      setAttr(status, 'data-fit', 'false');
      return;
    }
    // Nothing is laid out (a test without layout): it stays.
    if (!laidOut()) {
      setAttr(status, 'data-fit', null);
      return;
    }
    setAttr(status, 'data-fit', current.population && statusText.textContent !== '' ? null : 'false');
  }

  // ── Drawing ──
  function draw(state: PanelState): void {
    if (destroyed) return;
    const isSettled = state.phase !== 'working';
    if (isSettled) settled = state;
    const shown = isSettled ? state : (settled ?? state);
    for (const [name, control] of viewTools) setAttr(control, 'aria-pressed', name === shownView ? 'true' : 'false');
    const expiredNow = state.answer?.expired === true;
    // The mark fills once an answer is on file and still matches the data.
    setAttr(wrap, 'data-answered', state.answer && !expiredNow ? 'true' : null);
    setAttr(wrap, 'data-expired', expiredNow ? 'true' : null);
    const before = status.getAttribute('data-tone');
    setText(statusText, expiredNow ? say('dataChanged') : shown.scopeLabel);
    setAttr(status, 'data-tone', expiredNow ? 'warning' : null);
    setAttr(status, 'title', shown.scopeLabel === '' || expiredNow ? null : say('populationTitle', { population: shown.scopeLabel }));
    // Where the warning cannot be read, the mark carries it.
    setAttr(brand, 'aria-describedby', expiredNow ? status.id : null);
    const askable = shown.phase === 'working' ? true : shown.question.enabled;
    if (askInput.readOnly === askable) askInput.readOnly = !askable;
    setUnavailable(askInput, !askable);
    setUnavailable(askSubmit, !askable);
    setAttr(askInput, 'placeholder', shown.question.placeholder);
    drawChecks(shown);
    drawEstimates();
    drawEvidence(isSettled ? state : { ...shown, answer: state.answer });
    drawExport(isSettled ? state : { ...shown, answer: state.answer });
    setHidden(exporting.item, !exportShown);
    drawMore(isSettled ? state : { ...shown, answer: state.answer });
    drawReview();
    syncChat();
    drawAnswer(isSettled ? state : { ...shown, answer: state.answer, notice: shown.notice }, isSettled);
    drawLayer(shown);
    // The warning changes what the strip needs: fit it again.
    if (before !== status.getAttribute('data-tone') && fitIndex >= 0 && laidOut()) {
      const previous = fitIndex;
      fitIndex = previous;
      queueMeasure();
    }
    fitPopulation();
    // What floats follows what changed under it: a longer list, a new count in a name, a moved button.
    placePopup();
    placeNote();
    if (tipFor !== null) {
      if (tipWanted(tipFor)) {
        setText(tip, tipText(tipFor));
        placeTip();
      } else hideTip();
    }

    const answer = state.answer;
    if (isSettled && answer && !answer.expired && announced !== answer.id) {
      announced = answer.id;
      // Only what the viewer asked for here is announced here; a drawer announces its own.
      if (expecting && showsAnswer) announce(answer.headline);
      expecting = false;
    } else if (isSettled && !answer && state.notice && expecting) {
      if (showsAnswer) announce([state.notice.message, state.notice.hint ?? ''].join(' ').trim());
      expecting = false;
      announced = noticeKey(state.notice);
    }
  }
  let measureQueued = false;
  function queueMeasure(): void {
    if (measureQueued || destroyed) return;
    measureQueued = true;
    schedule(() => {
      measureQueued = false;
      measure();
    });
  }

  // ── Wiring ──
  const engage = (): void => {
    if (controller.getState().phase === 'working') controller.prepare?.();
  };
  brand.addEventListener('click', () => {
    if (settings.visibility === 'compact') {
      fold(!folded);
      return;
    }
    onOpen(brand, 'answer');
  });
  bar.addEventListener('keydown', onBarKeydown);
  bar.addEventListener('focusin', (event) => {
    const target = event.target as HTMLElement | null;
    if (target && target.classList.contains('fl-tool') && target.getAttribute('data-shed') !== 'true') setTabStop(target);
    // Keyboard focus on an icon shows its name at once; focus Lens handed back does not.
    if (!quiet && target && target === toolOf(target) && tipWanted(target) && focusVisible(target)) showTip(target);
    else if (tipFor !== null && tipFor !== target) hideTip();
  });
  bar.addEventListener('focusout', (event) => {
    if (event.target === tipFor) hideTip();
  });
  bar.addEventListener('pointerover', (event) => {
    if (event.pointerType === 'touch') return;
    syncLayer();
    const control = toolOf(event.target);
    if (control === null) return;
    if (control === tipFor) {
      clearTipTimers();
      return;
    }
    // Moving within one control (its icon, its words) does not start the wait again.
    if (control === tipPending) return;
    if (!tipWanted(control)) return;
    clearTipTimers();
    // A name is already up, or just went: the next one shows without waiting again.
    if (tipFor !== null || Date.now() - tipLast < TIP_WARM) showTip(control);
    else {
      tipPending = control;
      tipShow = setTimeout(() => showTip(control), TIP_DELAY);
    }
  });
  bar.addEventListener('pointerout', (event) => {
    const control = toolOf(event.target);
    if (control === null) return;
    const to = event.relatedTarget as Node | null;
    if (to && (control.contains(to) || tip.contains(to))) return;
    if (tipShow !== null) clearTimeout(tipShow);
    tipShow = null;
    tipPending = null;
    // A moment to move onto the tooltip itself (WCAG 1.4.13).
    if (control === tipFor && tipHide === null) tipHide = setTimeout(hideTip, TIP_GRACE);
  });
  bar.addEventListener('pointerdown', () => hideTip());
  tip.addEventListener('pointerenter', () => {
    if (tipHide !== null) clearTimeout(tipHide);
    tipHide = null;
  });
  tip.addEventListener('pointerleave', () => hideTip());
  wrap.addEventListener('keydown', onPopupKeydown);
  // Focus that leaves a menu or a form for anywhere else closes it: nothing stays open behind the viewer.
  wrap.addEventListener('focusout', (event) => {
    if (openPopup === null) return;
    const entry = popups.get(openPopup) as Popup;
    const to = event.relatedTarget as Node | null;
    // No new focus: the window lost it. The popup waits for the viewer to come back.
    if (to === null) return;
    if (entry.panel.contains(to) || entry.trigger.contains(to)) return;
    closePopup(false);
  });
  wrap.addEventListener('pointerenter', engage);
  wrap.addEventListener('focusin', engage);
  layer.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || openPopup !== null) return;
    // Escape in the layer puts the chart back.
    event.preventDefault();
    event.stopPropagation();
    chooseView('chart', true);
    const back = viewTools.get('chart');
    if (back) focusQuietly(back);
  });

  // ── Shown on hover ──
  let pointerIn = false;
  function reveal(): void {
    setAttr(wrap, 'data-revealed', pointerIn || openPopup !== null ? 'true' : null);
  }
  const onEnter = (): void => {
    pointerIn = true;
    reveal();
  };
  const onLeave = (): void => {
    pointerIn = false;
    reveal();
  };
  const hoverTargets: Element[] = settings.visibility === 'hover' ? [subject, host, ...(bodyShell ? [bodyShell.host] : [])] : [];
  for (const node of hoverTargets) {
    node.addEventListener('pointerenter', onEnter);
    node.addEventListener('pointerleave', onLeave);
  }

  const releaseKeys = containKeys(root);
  const releaseBodyKeys = bodyShell ? containKeys(bodyShell.root) : () => undefined;

  if (options.container) options.container.append(host);
  else if (target) target.append(host);
  else if (position === 'top') subject.parentNode?.insertBefore(host, subject);
  else subject.parentNode?.insertBefore(host, subject.nextSibling);
  if (bodyShell) subject.parentNode?.insertBefore(bodyShell.host, subject.nextSibling);
  const stopTheme = watchTheme(doc, host, shell.setTheme);
  const stopBodyTheme = bodyShell ? watchTheme(doc, bodyShell.host, bodyShell.setTheme) : () => undefined;
  let observer: ResizeObserver | null = null;
  let toolsObserver: ResizeObserver | null = null;
  if (view && typeof view.ResizeObserver === 'function') {
    observer = new view.ResizeObserver(() => {
      syncLayer();
      measure();
    });
    observer.observe(host);
    observer.observe(subject);
    if (bodyShell) observer.observe(bodyShell.host);
    // Words that change size without the strip changing size (a larger font, a font that
    // arrives late) fit the strip again on the next frame.
    toolsObserver = new view.ResizeObserver(() => queueMeasure());
    for (const control of bar.querySelectorAll('.fl-tool-label')) toolsObserver.observe(control);
  }
  setAttr(wrap, 'data-folded', folded ? 'true' : null);
  const unsubscribe = controller.subscribe(draw);
  const unsubscribeChat = chat && typeof chat.subscribe === 'function' ? chat.subscribe(() => syncChat()) : () => undefined;
  if (canFullscreen && present.includes('fullscreen')) syncFullscreen();
  // The first measure draws: the strip is fitted to its room before its first paint.
  measure();
  draw(controller.getState());

  // What the host asked to have open when the toolbar first appears. Focus does not move.
  if (settings.initial !== null) {
    const initial = settings.initial;
    if (initial === 'chart' || initial === 'table' || initial === 'figures') chooseView(initial, true);
    else if (initial === 'ask' && chat) {
      if (!chat.open) chat.toggle();
      syncChat();
    } else {
      schedule(() => {
        if (!destroyed && host.isConnected) togglePopup(initial as PopupName, false);
      });
    }
  }

  return {
    element: host,
    update(next: { status: EntryStatus }) {
      if (destroyed) return;
      if (settings.visibility !== 'compact') setAttr(brand, 'aria-expanded', next.status === 'open' ? 'true' : 'false');
      setAttr(wrap, 'data-status', next.status);
    },
    setView(next) {
      chooseView(next, false);
    },
    destroy() {
      if (destroyed) return;
      closePopup(false);
      hideTip();
      hideNote();
      if (fullscreenOn()) void doc.exitFullscreen().catch(() => undefined);
      doc.removeEventListener('fullscreenchange', onFullscreenChange);
      fullscreenStyles(false);
      destroyed = true;
      follow.sync();
      unsubscribe();
      unsubscribeChat();
      if (flashTimer !== null) clearTimeout(flashTimer);
      flashTimer = null;
      observer?.disconnect();
      observer = null;
      toolsObserver?.disconnect();
      toolsObserver = null;
      for (const node of hoverTargets) {
        node.removeEventListener('pointerenter', onEnter);
        node.removeEventListener('pointerleave', onLeave);
      }
      releaseKeys();
      releaseBodyKeys();
      stopTheme();
      stopBodyTheme();
      lengths.destroy();
      places.destroy();
      host.remove();
      bodyShell?.host.remove();
    },
  };
};
