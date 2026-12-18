/**
 * The investigation: one PanelState drawn as the verified answer, its working and scope,
 * the checks, the question field, the source values and the developer details.
 *
 * It is the content of every surface. A drawer, a modal and the workspace each place this
 * component and add only their own frame, so an investigation looks and behaves the same
 * wherever the session is shown. It owns what belongs to the content: keeping the
 * viewer's place across redraws, announcing a completed answer once, and telling the
 * controller which source value the viewer is pointing at.
 */
import type { CreateInvestigationFn, PanelFocus, PanelState, SourceRef } from '../types';
import { copyText } from './clipboard';
import { el, setAttr, setText } from './dom';
import {
  EXPIRED_TEXT,
  createAnswerSection,
  createChecksSection,
  createDeveloperSection,
  createEvidenceSection,
  createFiguresSection,
  createMappingSection,
  createNoticeSection,
} from './sections';
import type { DrawFlags, Layout, PanelContext } from './sections';
import { createEstimateSection } from './estimate';

/** How long "Working…" must last before it is announced, so quick answers stay quiet. */
const WORKING_ANNOUNCE_DELAY = 700;
/** How long a copy confirmation stays on screen. */
const FLASH_DURATION = 4000;
export const WORKING_TEXT = 'Working…';

export const createInvestigation: CreateInvestigationFn = (options) => {
  const { document: doc, controller, scratch, isActive } = options;

  const body = el(doc, 'div', 'fl-body');
  const live = el(doc, 'div', 'fl-sr');
  live.setAttribute('role', 'status');
  live.setAttribute('aria-live', 'polite');
  live.setAttribute('aria-atomic', 'true');
  // The live region travels with the content, after everything a viewer tabs through.
  const element = el(doc, 'div', 'fl-investigation');
  element.append(body, live);

  let destroyed = false;
  let current: PanelState | null = null;
  let layout: Layout = 'ready';
  /** True once a settled state has been drawn since the surface opened. */
  let settledOnce = false;
  let drawing = false;
  let queued: PanelState | null = null;
  let announcedAnswer: string | null = null;
  let announcedExpiry: string | null = null;
  let announcedNotice = '';
  let sentHighlight: string | null = null;
  let workingTimer: ReturnType<typeof setTimeout> | null = null;
  let workingAnnounced = false;
  const flashTimers = new Map<HTMLElement, ReturnType<typeof setTimeout>>();

  function announce(messages: readonly string[]): void {
    const texts = messages.filter((message) => message !== '');
    if (texts.length === 0) return;
    // New nodes, not new text in old nodes, so a repeated message is announced again.
    live.replaceChildren(...texts.map((text) => el(doc, 'p', undefined, text)));
  }

  function clearFlashes(): void {
    for (const [target, timer] of flashTimers) {
      clearTimeout(timer);
      setText(target, '');
    }
    flashTimers.clear();
  }

  function clearWorkingTimer(): void {
    if (workingTimer !== null) clearTimeout(workingTimer);
    workingTimer = null;
  }

  /** Tell the controller which source value the viewer is pointing at, when that changes. */
  function syncHighlight(): void {
    let ref: SourceRef | null = null;
    // Nothing is highlighted while the data is being read again, or from an expired answer
    // until it has been run again.
    if (isActive() && current && current.phase !== 'working' && !current.answer?.expired) {
      const row =
        answer.operands.hoverRow() ??
        evidence.table.hoverRow() ??
        answer.operands.focusRow() ??
        evidence.table.focusRow();
      ref = row?.ref ?? null;
    }
    const key = ref ? JSON.stringify(ref) : null;
    if (key === sentHighlight) return;
    sentHighlight = key;
    controller.highlight(ref);
  }

  const context: PanelContext = {
    doc,
    controller,
    copy: (text) => copyText(doc, text, scratch),
    flash(target, text) {
      if (!isActive()) return;
      setText(target, text);
      announce([text]);
      const pending = flashTimers.get(target);
      if (pending !== undefined) clearTimeout(pending);
      flashTimers.set(
        target,
        setTimeout(() => {
          flashTimers.delete(target);
          setText(target, '');
        }, FLASH_DURATION),
      );
    },
    alive: () => !destroyed,
    activeRowChanged: () => {
      if (!drawing) syncHighlight();
    },
  };

  const notice = createNoticeSection(context);
  const mapping = createMappingSection(context);
  const answer = createAnswerSection(context);
  // A statistic or an estimate takes the answer's place, with its label (src/ui/estimate.ts).
  const estimate = createEstimateSection(context);
  const figures = createFiguresSection(context);
  const checks = createChecksSection(context);
  const evidence = createEvidenceSection(context);
  const developer = createDeveloperSection(context);
  /** Always follows the state: an answer must show that it expired at once. */
  const followSections = [answer, estimate];
  /** Keep their last settled content while the controller is working. */
  const heldSections = [notice, mapping, figures, checks, evidence, developer];
  // The answer leads. What to ask next, the evidence and the setup follow, in that order.
  body.append(mapping.element, notice.element, answer.element, estimate.element);
  body.append(figures.element, checks.element, evidence.element, developer.element);

  function trackWorking(state: PanelState): void {
    const busy = state.phase === 'working';
    setAttr(body, 'aria-busy', busy ? 'true' : null);
    if (!busy) {
      clearWorkingTimer();
      workingAnnounced = false;
      return;
    }
    if (workingAnnounced || workingTimer !== null) return;
    workingTimer = setTimeout(() => {
      workingTimer = null;
      if (!isActive() || current?.phase !== 'working') return;
      workingAnnounced = true;
      announce([WORKING_TEXT]);
    }, WORKING_ANNOUNCE_DELAY);
  }

  /** Completed answers, expiry and notices are status messages: say each one once. */
  function announceChanges(state: PanelState, silent: boolean): void {
    const messages: string[] = [];
    const shown = state.answer;
    if (shown && shown.expired) {
      if (announcedExpiry !== shown.id) {
        announcedExpiry = shown.id;
        messages.push(EXPIRED_TEXT);
      }
      // Running it again produces a new result, even if the id is reused.
      announcedAnswer = null;
    } else if (shown && state.phase !== 'working' && announcedAnswer !== shown.id) {
      announcedAnswer = shown.id;
      announcedExpiry = null;
      messages.push(shown.headline);
    }
    if (state.phase !== 'working') {
      const noticeText = state.notice ? [state.notice.message, state.notice.hint ?? ''].join(' ').trim() : '';
      if (noticeText !== announcedNotice) {
        announcedNotice = noticeText;
        messages.push(noticeText);
      }
    }
    if (!silent) announce(messages);
  }

  const root = (): Document | ShadowRoot => element.getRootNode() as Document | ShadowRoot;

  /**
   * Keep focus where it was. If that control is gone, focus goes to its section, else to
   * the answer (what an action usually leads to), else to the surface: never out of it.
   */
  function restoreFocus(before: HTMLElement | null, scope: HTMLElement | null): void {
    if (!before || !element.contains(before)) return;
    const usable = (node: HTMLElement): boolean => element.contains(node) && node.closest('[hidden]') === null;
    if (usable(before)) {
      if (root().activeElement !== before) before.focus({ preventScroll: true });
      return;
    }
    const surface = element.closest<HTMLElement>('[role="dialog"], [data-fl-surface]');
    const candidates = [scope, answer.element, surface];
    const fallback = candidates.find((node) => node !== null && node !== before && (node === surface || usable(node)));
    fallback?.focus({ preventScroll: true });
  }

  function draw(state: PanelState, silent: boolean): void {
    const active = root().activeElement as HTMLElement | null;
    const before = active && element.contains(active) ? active : null;
    const scope = before ? before.closest<HTMLElement>('[data-fl-scope]') : null;
    current = state;
    const settled = state.phase !== 'working';
    if (state.phase !== 'working') layout = state.phase;
    const flags: DrawFlags = { layout, settled };

    // While the controller is working it reports an empty view. What was last settled
    // stays on screen until the new state arrives, so nothing flickers and nothing the
    // viewer is using disappears; only the answer and the status follow along.
    const hold = !settled && settledOnce;
    trackWorking(state);
    for (const section of followSections) section.update(state, flags);
    if (!hold) for (const section of heldSections) section.update(state, flags);
    if (settled) settledOnce = true;

    // The notice answers a question when questions can be asked, and leads otherwise.
    const noticeBefore = layout === 'ready' ? answer.element : mapping.element;
    if (notice.element.nextElementSibling !== noticeBefore) body.insertBefore(notice.element, noticeBefore);

    restoreFocus(before, scope);
    announceChanges(state, silent);
  }

  return {
    element,
    render(state, silent = false) {
      if (destroyed) return;
      if (drawing) {
        // The controller changed state from inside a redraw: draw once more afterwards.
        queued = state;
        return;
      }
      drawing = true;
      try {
        let next: PanelState | null = state;
        let quiet = silent;
        while (next) {
          queued = null;
          draw(next, quiet);
          syncHighlight();
          next = queued;
          quiet = false;
        }
      } finally {
        drawing = false;
      }
    },
    focus(target: PanelFocus) {
      let control: HTMLElement | null = null;
      if (target === 'question') control = checks.input.closest('[hidden]') === null ? checks.input : null;
      else if (target === 'work' || target === 'selection') control = answer.reveal(target) ?? (target === 'work' ? estimate.reveal() : null);
      else if (target === 'sources') control = evidence.reveal();
      else if (target === 'developer') control = developer.reveal();
      else if (target === 'checks') control = checks.element.hasAttribute('hidden') ? null : checks.element;
      else control = answer.element.hasAttribute('hidden') ? null : answer.element;
      if (!control) return;
      control.focus({ preventScroll: true });
      if (typeof control.scrollIntoView === 'function') control.scrollIntoView({ block: 'nearest' });
      syncHighlight();
    },
    suspend() {
      clearWorkingTimer();
      workingAnnounced = false;
      clearFlashes();
      settledOnce = false;
      answer.operands.clearActive();
      evidence.table.clearActive();
      syncHighlight();
    },
    destroy() {
      if (destroyed) return;
      destroyed = true;
      estimate.destroy();
      clearWorkingTimer();
      clearFlashes();
    },
  };
};
