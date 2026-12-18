/**
 * The two overlay surfaces for an investigation.
 *
 *   drawer  a non-modal dialog docked to the right edge. The page stays usable beside
 *           it. On a narrow screen it is a bottom sheet over most of the page, and there
 *           focus stays inside it as in a modal: Tab would otherwise move to controls the
 *           sheet covers.
 *   modal   a dialog centred over the page. Focus stays inside it while it is open.
 *
 * Both are frames around the same investigation component: a bar with the Lens mark, what
 * is being examined and the population in view, then the content. Both close on Escape
 * and hand focus back to what opened them.
 */
import type { CreatePanelFn, PanelFocus, PanelState, Surface } from '../types';
import { button, containKeys, createShell, el, reconcile, setAttr, setHidden, setText } from './dom';
import { WORKING_TEXT, createInvestigation } from './investigation';
import { watchTheme } from './theme';

const FOCUSABLE = 'button, [href], input, select, textarea, [tabindex]';

/** The focused element, looking through shadow roots. */
export function deepActiveElement(doc: Document): HTMLElement | null {
  let active: Element | null = doc.activeElement;
  while (active && active.shadowRoot && active.shadowRoot.activeElement) {
    active = active.shadowRoot.activeElement;
  }
  return active && active !== doc.body && active !== doc.documentElement ? (active as HTMLElement) : null;
}

/** Focus `target`, or the first control inside it when it is a shadow host that cannot take focus. */
export function focusTarget(doc: Document, target: HTMLElement): void {
  target.focus();
  const root = target.getRootNode() as Document | ShadowRoot;
  if (root.activeElement === target || doc.activeElement === target || !target.shadowRoot) return;
  if (target.shadowRoot.activeElement) return;
  target.shadowRoot.querySelector<HTMLElement>(FOCUSABLE)?.focus();
}

/** The controls a Tab press can reach inside `panel`, in order. */
export function tabStops(panel: HTMLElement): HTMLElement[] {
  return Array.from(panel.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
    (node) => node.tabIndex >= 0 && node.closest('[hidden]') === null && node.getAttribute('aria-hidden') !== 'true',
  );
}

/** Keep Tab inside a modal surface: past the last control comes the first. */
export function trapTab(panel: HTMLElement, shadow: ShadowRoot, event: KeyboardEvent): void {
  const stops = tabStops(panel);
  const first = stops[0];
  const last = stops[stops.length - 1];
  if (!first || !last) {
    event.preventDefault();
    panel.focus({ preventScroll: true });
    return;
  }
  const active = shadow.activeElement;
  if (event.shiftKey && (active === first || active === panel)) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && active === last) {
    event.preventDefault();
    first.focus();
  }
}

/** Where the drawer becomes a bottom sheet over the page (the stylesheet's own breakpoint). */
export const SHEET_QUERY = '(max-width: 640px)';

export const createPanel: CreatePanelFn = (options) => {
  const { document: doc, controller } = options;
  const surface: Surface = options.surface === 'modal' ? 'modal' : 'drawer';
  const modal = surface === 'modal';
  const shell = createShell(doc, 'panel');
  const { host, shadow, root } = shell;
  host.setAttribute('data-surface', surface);

  // A modal dims the page behind it; a click there closes it.
  const backdrop = el(doc, 'div', 'fl-backdrop');
  backdrop.hidden = true;

  const panel = el(doc, 'div', 'fl-panel');
  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-modal', modal ? 'true' : 'false');
  panel.setAttribute('aria-labelledby', 'fl-kicker fl-title');
  panel.setAttribute('aria-describedby', 'fl-scope');
  panel.setAttribute('data-surface', surface);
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
  const barActions = el(doc, 'div', 'fl-actions');
  const promote = button(doc, 'Open in workspace', 'fl-btn fl-btn-quiet');
  promote.hidden = typeof options.onOpenWorkspace !== 'function';
  const closeButton = button(doc, 'Close', 'fl-btn fl-btn-quiet');
  barActions.append(promote, closeButton);
  bar.append(brand, barActions);

  // What is being examined, and the population the answer is about: always in view.
  const headerText = el(doc, 'div', 'fl-header-text');
  const title = el(doc, 'h2', 'fl-title');
  title.id = 'fl-title';
  // One line for the scope and the working status, always present so the header keeps its height.
  const meta = el(doc, 'p', 'fl-meta');
  const scopeLabel = el(doc, 'span');
  scopeLabel.id = 'fl-scope';
  const working = el(doc, 'span', 'fl-working', WORKING_TEXT);
  working.hidden = true;
  meta.append(scopeLabel, working);
  // When the viewer may choose what the answer is about, the choice sits where the population is stated.
  const scopes = el(doc, 'div', 'fl-tabs fl-scopes');
  scopes.setAttribute('role', 'group');
  scopes.setAttribute('aria-label', 'Population');
  scopes.hidden = true;
  headerText.append(title, meta, scopes);
  header.append(bar, headerText);

  let opened = false;
  let destroyed = false;
  /** True once a settled state has been drawn since the panel opened. */
  let settledOnce = false;
  let returnTarget: HTMLElement | null = null;
  let unsubscribe: (() => void) | null = null;
  let stopTheme: (() => void) | null = null;

  const investigation = createInvestigation({
    document: doc,
    controller,
    scratch: root,
    isActive: () => opened,
  });
  panel.append(header, investigation.element);
  root.append(backdrop, panel);

  function render(state: PanelState, silent: boolean): void {
    if (!opened) return;
    const settled = state.phase !== 'working';
    // While the controller is working it reports an empty view: the last settled title
    // and population stay on screen until the new ones arrive.
    const hold = !settled && settledOnce;
    if (!hold || state.title !== '') setText(title, state.title);
    if (!hold || state.scopeLabel !== '') setText(scopeLabel, state.scopeLabel);
    setHidden(title, title.textContent === '');
    setHidden(working, settled);
    if (settled) {
      const choices = state.scopes && state.scopes.length > 1 && typeof controller.chooseScope === 'function' ? state.scopes : [];
      const controls = reconcile(
        scopes,
        choices,
        (choice) => choice.id,
        (choice) => {
          const control = button(doc, '', 'fl-tab');
          control.addEventListener('click', () => controller.chooseScope?.(choice.id));
          return control;
        },
        () => undefined,
      );
      choices.forEach((choice, index) => {
        const control = controls[index] as HTMLElement;
        setText(control, choice.label);
        setAttr(control, 'aria-pressed', choice.current ? 'true' : 'false');
      });
      setHidden(scopes, choices.length === 0);
    }
    if (settled) settledOnce = true;
    investigation.render(state, silent);
  }

  /** @param notify false when the panel is being destroyed and reports the close itself. */
  function finishClose(restore: 'if-inside' | 'always', notify = true): void {
    if (!opened) return;
    const focused = shadow.activeElement as HTMLElement | null;
    opened = false;
    unsubscribe?.();
    unsubscribe = null;
    stopTheme?.();
    stopTheme = null;
    settledOnce = false;
    panel.hidden = true;
    backdrop.hidden = true;
    investigation.suspend();
    const target = returnTarget;
    returnTarget = null;
    // A close from inside the panel always hands focus back. A close from outside does so
    // only if focus was in the panel, so it never pulls focus away from the page.
    if ((restore === 'always' || focused) && target && target.isConnected) focusTarget(doc, target);
    else if (focused) focused.blur();
    if (notify) options.onClose?.();
  }

  /** True while the surface covers the page: a modal, or the drawer as a bottom sheet. */
  function covering(): boolean {
    if (modal) return true;
    try {
      return Boolean(doc.defaultView?.matchMedia?.(SHEET_QUERY).matches);
    } catch {
      return false;
    }
  }

  function onKeydown(event: KeyboardEvent): void {
    // Escape and (in a modal) Tab are the only keys the panel itself acts on, and only for
    // events that start inside it.
    if (event.key === 'Escape' && !event.defaultPrevented && !event.isComposing) {
      event.preventDefault();
      event.stopPropagation();
      finishClose('always');
      return;
    }
    if (event.key === 'Tab' && !event.defaultPrevented && covering()) trapTab(panel, shadow, event);
  }

  /** Focus that leaves a modal by any other route (a click on the page's own focus call) comes back. */
  function onFocusOut(event: FocusEvent): void {
    if (!modal || !opened) return;
    const to = event.relatedTarget as Node | null;
    if (to && (panel.contains(to) || to === host)) return;
    // Nothing else took focus (the window lost it): leave it be. Something outside did: come back.
    if (to) panel.focus({ preventScroll: true });
  }

  const releaseKeys = containKeys(root);
  panel.addEventListener('keydown', onKeydown);
  panel.addEventListener('focusout', onFocusOut);
  closeButton.addEventListener('click', () => finishClose('always'));
  backdrop.addEventListener('click', () => finishClose('always'));
  promote.addEventListener('click', () => options.onOpenWorkspace?.(promote));
  (doc.body ?? doc.documentElement).append(host);

  function moveFocus(focus: PanelFocus | undefined): void {
    if (focus && focus !== 'answer') {
      investigation.focus(focus);
      if (shadow.activeElement) return;
    }
    panel.focus({ preventScroll: true });
  }

  return {
    element: host,
    open(trigger, focus) {
      if (destroyed) return;
      if (opened) {
        if (trigger) returnTarget = trigger;
        if (focus) moveFocus(focus);
        else if (!shadow.activeElement) panel.focus({ preventScroll: true });
        return;
      }
      returnTarget = trigger ?? deepActiveElement(doc);
      if (!host.isConnected) (doc.body ?? doc.documentElement).append(host);
      opened = true;
      settledOnce = false;
      // A drawer that opens as a bottom sheet holds focus as a modal does, and says so.
      panel.setAttribute('aria-modal', covering() ? 'true' : 'false');
      panel.hidden = false;
      backdrop.hidden = !modal;
      // The panel takes the theme of the surface it was opened from.
      stopTheme = watchTheme(doc, () => (returnTarget && returnTarget.isConnected ? returnTarget : host), shell.setTheme);
      // What is already there when the panel opens is not news: draw it without announcing.
      render(controller.getState(), true);
      unsubscribe = controller.subscribe((state) => render(state, false));
      moveFocus(focus);
    },
    close() {
      finishClose('if-inside');
    },
    isOpen: () => opened,
    destroy() {
      if (destroyed) return;
      destroyed = true;
      const wasOpen = opened;
      finishClose('if-inside', false);
      investigation.destroy();
      releaseKeys();
      panel.removeEventListener('keydown', onKeydown);
      panel.removeEventListener('focusout', onFocusOut);
      host.remove();
      // Reported last, so teardown is complete before the caller hears of the close.
      if (wasOpen) options.onClose?.();
    },
  };
};
