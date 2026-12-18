/**
 * The chat beside the chart: a renderer of ChatState (see "AI chat" in types.ts).
 *
 *   header        the Lens mark, "Ask", what the chat is about; Clear and Close
 *   conversation  each question, then its answer as a card: who worded it, the sentence,
 *                 the line it rests on (source values, revision, computed in this browser),
 *                 Show work into the investigation, and Copy. A refusal is Lens's own words.
 *   suggestions   questions Lens can answer here
 *   footer        the question field, and one quiet line saying which mode answers
 *
 * Where it sits (beside the chart, at the window's edge, or in a host element) is decided by
 * the dock (src/ai/dock.ts); this module only draws. Keyboard: Tab moves through it, Enter
 * asks, Escape closes and hands focus back. New answers are announced politely. Under a
 * strict Content-Security-Policy: constructable sheets, text only, no style attributes.
 */
import type { ChatController, ChatState, ChatTurn } from '../types';
import { adoptChatStyles } from './chat-styles';
import { copyText } from './clipboard';
import { createLengths, el, reconcile, setAttr, setHidden, setText, setUnavailable, isUnavailable, containKeys } from './dom';
import type { Shell } from './dom';
import { createKindTag } from './kind';
import { SHEET_QUERY, trapTab } from './panel';
import { adoptStyles } from './styles';
import type { ThemeName } from './tokens';

export type ChatPresentation = 'dock' | 'sheet' | 'target';

export interface ChatPanel {
  /** The host element: placed by the dock in the page body or in the host's target. */
  readonly element: HTMLElement;
  readonly id: string;
  setPresentation(kind: ChatPresentation): void;
  /** Geometry of the docked panel relative to its host element, in CSS pixels. */
  setGeometry(box: { top: number; left: number; width: number; height: number }): void;
  setWidth(width: number): void;
  setTheme(theme: ThemeName): void;
  /** Show it. `focus` puts the caret in the question field. */
  show(focus: boolean): void;
  hide(): void;
  /** Put text in the question field and ask it, as if the viewer had typed it. */
  ask(question: string): void;
  /** True when focus is inside the panel. */
  hasFocus(): boolean;
  destroy(): void;
}

export interface CreateChatPanelOptions {
  document: Document;
  controller: ChatController;
  id: string;
  /** The viewer asked to close the panel (Close, or Escape inside it). */
  onRequestClose: () => void;
  /** The viewer copied an answer. */
  onCopy?: () => void;
}

const WORDING = { lens: 'Lens', ai: 'AI wording · Lens figures' } as const;
const CORRECTED = 'Corrected: a figure in the AI wording did not match what Lens computed, so Lens’s own sentence is shown (dotted underline).';
const EXPIRED = 'The data changed after this answer. Ask again to check it against the current data.';
const INTRO = 'Ask about the data in this view. Lens answers from the values on screen and computes every figure in this browser.';
const COPIED_FOR = 2000;

export function createChatPanel(options: CreateChatPanelOptions): ChatPanel {
  const { document: doc, controller } = options;
  const host = doc.createElement('div');
  host.id = options.id;
  host.setAttribute('data-fusionlens-ui', 'chat');
  host.setAttribute('data-presentation', 'dock');
  const shadow = host.attachShadow({ mode: 'open' });
  adoptStyles(shadow, doc);
  adoptChatStyles(shadow, doc);
  const root = el(doc, 'div', 'fl-root');
  root.setAttribute('data-theme', 'light');
  shadow.append(root);
  const shell: Shell = { host, shadow, root, setTheme: (theme) => setAttr(root, 'data-theme', theme) };
  const lengths = createLengths(shell, doc);

  const panel = el(doc, 'section', 'fl-chat');
  panel.setAttribute('aria-labelledby', 'fl-chat-name fl-chat-subject');
  panel.tabIndex = -1;
  panel.hidden = true;

  // ── Header ──
  const head = el(doc, 'header', 'fl-chat-head');
  const heading = el(doc, 'div', 'fl-chat-heading');
  const mark = el(doc, 'span', 'fl-mark');
  mark.setAttribute('aria-hidden', 'true');
  const name = el(doc, 'h2', 'fl-chat-name', 'Ask');
  name.id = 'fl-chat-name';
  const subject = el(doc, 'span', 'fl-chat-subject');
  subject.id = 'fl-chat-subject';
  heading.append(mark, name, subject);
  const clearButton = el(doc, 'button', 'fl-btn fl-btn-quiet', 'Clear');
  clearButton.type = 'button';
  clearButton.setAttribute('aria-label', 'Clear the conversation');
  const closeButton = el(doc, 'button', 'fl-btn fl-btn-quiet', 'Close');
  closeButton.type = 'button';
  closeButton.setAttribute('aria-label', 'Close the chat');
  head.append(heading, clearButton, closeButton);

  // ── Conversation ──
  const log = el(doc, 'div', 'fl-chat-log');
  log.setAttribute('role', 'log');
  log.setAttribute('aria-live', 'off');
  log.setAttribute('aria-label', 'Conversation');
  log.tabIndex = 0;
  const intro = el(doc, 'p', 'fl-chat-intro', INTRO);
  const turnList = el(doc, 'ol', 'fl-chat-turns');
  const suggest = el(doc, 'div', 'fl-chat-suggest');
  const suggestLabel = el(doc, 'p', 'fl-h', 'Questions Lens can check here');
  suggestLabel.id = `${options.id}-suggest`;
  const suggestList = el(doc, 'div', 'fl-chat-offers');
  suggestList.setAttribute('role', 'group');
  suggestList.setAttribute('aria-labelledby', suggestLabel.id);
  suggest.append(suggestLabel, suggestList);
  log.append(intro, turnList, suggest);

  // ── Footer ──
  const foot = el(doc, 'footer', 'fl-chat-foot');
  const form = el(doc, 'form', 'fl-chat-form');
  form.noValidate = true;
  const inputLabel = el(doc, 'label', 'fl-sr', 'Your question');
  inputLabel.htmlFor = 'fl-chat-input';
  const input = el(doc, 'input', 'fl-input');
  input.id = 'fl-chat-input';
  input.type = 'text';
  input.autocomplete = 'off';
  input.spellcheck = false;
  input.maxLength = 500;
  input.setAttribute('enterkeyhint', 'send');
  const send = el(doc, 'button', 'fl-btn fl-btn-primary', 'Ask');
  send.type = 'submit';
  form.append(inputLabel, input, send);
  const status = el(doc, 'p', 'fl-chat-status');
  status.id = `${options.id}-status`;
  input.setAttribute('aria-describedby', status.id);
  foot.append(form, status);

  const live = el(doc, 'div', 'fl-sr');
  live.setAttribute('aria-live', 'polite');
  live.setAttribute('aria-atomic', 'true');

  panel.append(head, log, foot);
  root.append(panel, live);

  let shown = false;
  let destroyed = false;
  let last: ChatState | null = null;
  /** Turns already announced as settled, so a redraw does not announce them again. */
  const announced = new Set<string>();
  const copiedTimers = new Map<HTMLElement, ReturnType<typeof setTimeout>>();

  function announce(text: string): void {
    // Cleared first, so the same words twice are announced twice.
    live.textContent = '';
    if (text) live.textContent = text;
  }

  function turnElement(turn: ChatTurn): HTMLLIElement {
    const item = el(doc, 'li', 'fl-chat-turn');
    item.setAttribute('data-turn', turn.id);
    const question = el(doc, 'p', 'fl-chat-q');
    const answerBox = el(doc, 'div', 'fl-chat-a');
    item.append(question, answerBox);
    return item;
  }

  function drawTurn(item: HTMLLIElement, turn: ChatTurn): void {
    setAttr(item, 'data-state', turn.state);
    setAttr(item, 'data-expired', turn.expired ? 'true' : null);
    const question = item.querySelector('.fl-chat-q') as HTMLElement;
    setText(question, turn.question);
    const box = item.querySelector('.fl-chat-a') as HTMLElement;
    // A settled card is rebuilt only when what it says changes: its buttons keep focus otherwise.
    const signature = JSON.stringify([turn.state, turn.expired, turn.sentences, turn.refusals, turn.note, turn.provenance, turn.results, turn.actions, turn.corrected, turn.wording, turn.kinds]);
    if (box.getAttribute('data-signature') === signature) return;
    const focused = shadow.activeElement;
    const focusKey = focused instanceof HTMLElement && box.contains(focused) ? focused.getAttribute('data-key') : null;
    box.setAttribute('data-signature', signature);
    box.replaceChildren();
    if (turn.state === 'pending') {
      box.append(el(doc, 'p', 'fl-chat-pending', 'Checking the data…'));
      return;
    }
    // What the answer is (Checked, Statistic or Estimate), always in view, then who worded it.
    if ((turn.kinds ?? []).length > 0) {
      const label = el(doc, 'p', 'fl-chat-label');
      for (const kind of turn.kinds ?? []) label.append(createKindTag(doc, kind));
      box.append(label);
    }
    box.append(el(doc, 'p', 'fl-chat-by', WORDING[turn.wording]));
    if (turn.sentences.length > 0) {
      const headline = el(doc, 'p', 'fl-chat-headline');
      turn.sentences.forEach((sentence, index) => {
        if (index > 0) headline.append(' ');
        const span = el(doc, 'span', undefined, sentence.text);
        span.setAttribute('data-source', turn.wording === 'ai' ? sentence.source : 'lens-own');
        headline.append(span);
      });
      box.append(headline);
    }
    if (turn.corrected) box.append(el(doc, 'p', 'fl-chat-corrected', CORRECTED));
    for (const refusal of turn.refusals) {
      const block = el(doc, 'div', 'fl-chat-refusal');
      block.append(el(doc, 'p', undefined, refusal.message));
      if (refusal.hint) block.append(el(doc, 'p', 'fl-chat-refusal-hint', refusal.hint));
      box.append(block);
    }
    if (turn.note) box.append(el(doc, 'p', 'fl-chat-note', turn.note));
    if (turn.expired) box.append(el(doc, 'p', 'fl-chat-expired', EXPIRED));
    if (turn.provenance && !turn.expired) box.append(el(doc, 'p', 'fl-chat-prov', turn.provenance));
    if (turn.actions.length > 0 && !turn.expired) {
      const offers = el(doc, 'div', 'fl-chat-offers');
      offers.setAttribute('role', 'group');
      offers.setAttribute('aria-label', 'Questions Lens can answer instead');
      for (const action of turn.actions.slice(0, 3)) {
        const offer = el(doc, 'button', 'fl-btn fl-btn-quiet', action.label);
        offer.type = 'button';
        offer.setAttribute('data-key', `action:${action.id}`);
        offer.addEventListener('click', () => {
          if (!last?.busy) controller.runAction(action.id);
        });
        offers.append(offer);
      }
      box.append(offers);
    }
    const acts = el(doc, 'div', 'fl-chat-acts');
    if (turn.expired) {
      const again = el(doc, 'button', 'fl-btn fl-btn-quiet', 'Ask again');
      again.type = 'button';
      again.setAttribute('data-key', 'again');
      again.addEventListener('click', () => {
        if (!last?.busy) controller.rerun(turn.id);
      });
      acts.append(again);
    } else {
      const working = turn.results.filter((result) => result.status === 'ok' || turn.refusals.length > 0);
      for (const result of working) {
        const estimate = result.kind === 'statistic' || result.kind === 'estimate';
        const verb = estimate ? 'Show evidence' : 'Show work';
        const label = working.length === 1 ? verb : `${verb}: ${result.label}`;
        const show = el(doc, 'button', 'fl-btn fl-btn-quiet', label);
        show.type = 'button';
        show.setAttribute('data-key', `work:${result.id}`);
        show.addEventListener('click', () => controller.showWork(turn.id, result.id, show));
        acts.append(show);
      }
      if (turn.sentences.length > 0 || turn.refusals.length > 0) {
        const copy = el(doc, 'button', 'fl-btn fl-btn-quiet', 'Copy');
        copy.type = 'button';
        copy.setAttribute('data-key', 'copy');
        copy.setAttribute('aria-label', 'Copy this answer');
        copy.addEventListener('click', () => {
          if (isUnavailable(copy)) return;
          void copyText(doc, turn.copyText, root).then((ok) => {
            if (destroyed) return;
            setText(copy, ok ? 'Copied' : 'Copy failed');
            announce(ok ? 'Answer copied.' : 'The answer could not be copied.');
            if (ok) {
              controller.didCopy();
              options.onCopy?.();
            }
            const earlier = copiedTimers.get(copy);
            if (earlier) clearTimeout(earlier);
            copiedTimers.set(copy, setTimeout(() => {
              copiedTimers.delete(copy);
              setText(copy, 'Copy');
            }, COPIED_FOR));
          });
        });
        acts.append(copy);
      }
    }
    if (acts.childElementCount > 0) box.append(acts);
    if (focusKey) {
      const again = Array.from(box.querySelectorAll<HTMLElement>('[data-key]')).find((node) => node.getAttribute('data-key') === focusKey);
      again?.focus({ preventScroll: true });
    }
  }

  function render(state: ChatState): void {
    const previous = last;
    last = state;
    setText(subject, state.title);
    setHidden(subject, state.title === '');
    setText(status, state.status);
    setHidden(intro, state.turns.length > 0);
    setUnavailable(clearButton, state.turns.length === 0);
    reconcile(turnList, state.turns, (turn) => turn.id, (turn) => turnElement(turn), (item, turn) => drawTurn(item, turn));

    const suggestions = state.busy || !state.input.enabled ? [] : state.suggestions;
    const offers = reconcile(
      suggestList,
      suggestions,
      (item) => item.id,
      (item) => {
        const offer = el(doc, 'button', 'fl-btn fl-btn-quiet');
        offer.type = 'button';
        offer.addEventListener('click', () => {
          if (!last?.busy) controller.chooseSuggestion(item.id);
        });
        return offer;
      },
      (offer, item) => setText(offer, item.text),
    );
    void offers;
    setHidden(suggest, suggestions.length === 0);

    setAttr(input, 'placeholder', state.input.placeholder);
    setUnavailable(input, !state.input.enabled);
    setUnavailable(send, !state.input.enabled || state.busy);
    setAttr(log, 'aria-busy', state.busy ? 'true' : null);

    // Announce what changed: a settled answer, or the data changing under the answers.
    for (const turn of state.turns) {
      if (turn.state === 'pending' || announced.has(turn.id)) continue;
      announced.add(turn.id);
      if (previous && previous.turns.some((item) => item.id === turn.id && item.state === 'pending')) {
        const first = turn.sentences[0]?.text ?? turn.refusals[0]?.message ?? turn.note ?? '';
        announce(`${turn.wording === 'ai' ? 'Answer, AI wording with Lens figures' : 'Lens'}: ${first}`);
      }
    }
    const nowExpired = state.turns.filter((turn) => turn.expired).length;
    const wasExpired = previous ? previous.turns.filter((turn) => turn.expired).length : nowExpired;
    if (nowExpired > wasExpired) announce('The data changed. The answers in the chat have expired.');
    if (previous && previous.turns.length < state.turns.length) {
      // A new question: keep it in view.
      const newest = turnList.lastElementChild as HTMLElement | null;
      if (newest && typeof newest.scrollIntoView === 'function') newest.scrollIntoView({ block: 'nearest' });
    } else if (previous && state.turns.length > 0) {
      const newest = turnList.lastElementChild as HTMLElement | null;
      if (newest && typeof newest.scrollIntoView === 'function' && previous.turns[previous.turns.length - 1]?.state === 'pending') newest.scrollIntoView({ block: 'nearest' });
    }
  }

  /** Subscribed only while shown: reading the state is the viewer looking, and may analyse the view. */
  let unsubscribe: (() => void) | null = null;

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    if (isUnavailable(input) || isUnavailable(send)) return;
    const text = input.value.trim();
    if (text === '') {
      input.focus();
      return;
    }
    input.value = '';
    controller.ask(text);
  });
  clearButton.addEventListener('click', () => {
    if (isUnavailable(clearButton)) return;
    controller.clear();
    announce('Conversation cleared.');
    input.focus();
  });
  closeButton.addEventListener('click', () => options.onRequestClose());
  /** A sheet on a phone is a bottom sheet over most of the page: focus stays in it, as in the drawer there. */
  const covering = (): boolean => {
    if (host.getAttribute('data-presentation') !== 'sheet') return false;
    try {
      return Boolean(doc.defaultView?.matchMedia?.(SHEET_QUERY).matches);
    } catch {
      return false;
    }
  };
  panel.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !event.defaultPrevented && !event.isComposing) {
      event.preventDefault();
      event.stopPropagation();
      options.onRequestClose();
      return;
    }
    if (event.key === 'Tab' && !event.defaultPrevented && covering()) trapTab(panel, shadow, event);
  });
  const releaseKeys = containKeys(root);

  return {
    element: host,
    id: options.id,
    setPresentation(kind) {
      setAttr(host, 'data-presentation', kind);
      // Docked or in a target it is a region of the page; at the window's edge it is a non-modal dialog, like the drawer
      // (modal as a bottom sheet on a phone, where it covers the page).
      if (kind === 'sheet') {
        panel.setAttribute('role', 'dialog');
        panel.setAttribute('aria-modal', covering() ? 'true' : 'false');
      } else {
        panel.setAttribute('role', 'region');
        panel.removeAttribute('aria-modal');
      }
    },
    setGeometry(box) {
      lengths.set({ 'chat-top': box.top, 'chat-left': box.left, 'chat-width': box.width, 'chat-height': box.height });
    },
    setWidth(width) {
      lengths.set({ 'chat-width': width });
    },
    setTheme(theme) {
      shell.setTheme(theme);
    },
    show(focus) {
      if (destroyed) return;
      shown = true;
      panel.hidden = false;
      unsubscribe ??= controller.subscribe(render);
      render(controller.getState());
      if (focus) input.focus({ preventScroll: true });
    },
    hide() {
      shown = false;
      unsubscribe?.();
      unsubscribe = null;
      panel.hidden = true;
      // Out of the page while closed: a host target is left as it was.
      host.remove();
    },
    ask(question) {
      if (destroyed || !question.trim()) return;
      controller.ask(question);
    },
    hasFocus: () => shadow.activeElement !== null,
    destroy() {
      if (destroyed) return;
      destroyed = true;
      shown = false;
      unsubscribe?.();
      unsubscribe = null;
      releaseKeys();
      for (const timer of copiedTimers.values()) clearTimeout(timer);
      copiedTimers.clear();
      lengths.destroy();
      host.remove();
    },
  };
}
