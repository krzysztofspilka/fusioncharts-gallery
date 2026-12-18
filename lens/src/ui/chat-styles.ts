/**
 * Styles for the chat beside the chart (src/ui/chat.ts), in a sheet of their own next to the
 * shared Lens stylesheet. Same system: paper, ink and hairlines; the verified sentence in
 * the display serif; one quiet status line. No bubbles, no avatars, no sparkle.
 *
 * Three presentations, set on the host element:
 *   dock    beside the chart, inside the subject's own box (geometry from a lengths sheet)
 *   sheet   at the window's edge like the drawer; a bottom sheet on a narrow window
 *   target  inside a host element the app gave (ui.chat.target), filling it
 */
import { MOTION, TYPE_SCALE } from './tokens';

export const CHAT_CSS = `
:host([data-fusionlens-ui="chat"]) {
  display: block !important;
  margin: 0 !important;
  padding: 0 !important;
  border: 0 !important;
  float: none !important;
}
:host([data-fusionlens-ui="chat"][data-presentation="dock"]) {
  position: absolute !important;
  top: 0 !important;
  left: 0 !important;
  width: 0 !important;
  height: 0 !important;
  min-width: 0 !important;
  min-height: 0 !important;
  overflow: visible !important;
  z-index: var(--fusionlens-chat-z-index, 3);
}
:host([data-fusionlens-ui="chat"][data-presentation="sheet"]) {
  position: fixed !important;
  top: 0 !important;
  left: 0 !important;
  width: 0 !important;
  height: 0 !important;
  overflow: visible !important;
  z-index: var(--fusionlens-z-index, 2147483000);
}
:host([data-fusionlens-ui="chat"][data-presentation="target"]) {
  position: relative !important;
  height: 100%;
}
/* The chat's 100% height resolves against the root, so the root fills the host too; then the log scrolls. */
:host([data-presentation="target"]) .fl-root {
  height: 100%;
}

.fl-chat {
  display: flex;
  flex-direction: column;
  min-width: 0;
  background: var(--fl-bg);
  color: var(--fl-text);
  border: 1px solid var(--fl-border);
  border-radius: calc(var(--fl-radius) * 1.5);
  overflow: hidden;
}
.fl-chat:focus-visible {
  outline-offset: -2px;
}
:host([data-presentation="dock"]) .fl-chat {
  position: absolute;
  top: var(--fl-chat-top, 0px);
  left: var(--fl-chat-left, 0px);
  width: var(--fl-chat-width, 360px);
  height: var(--fl-chat-height, 420px);
}
:host([data-presentation="sheet"]) .fl-chat {
  position: fixed;
  top: 0;
  right: 0;
  bottom: 0;
  width: min(var(--fl-chat-width, 360px), 100vw);
  border-width: 0 0 0 1px;
  border-radius: 0;
  box-shadow: var(--fl-shadow);
}
:host([data-presentation="target"]) .fl-chat {
  position: relative;
  height: 100%;
  min-height: 360px;
}
@media (max-width: 640px) {
  :host([data-presentation="sheet"]) .fl-chat {
    top: auto;
    left: 0;
    width: 100vw;
    height: min(78vh, 640px);
    border-width: 1px 0 0;
    border-radius: calc(var(--fl-radius) * 2) calc(var(--fl-radius) * 2) 0 0;
  }
}

/* Header: the mark, what the chat is about, and two quiet actions. */
.fl-chat-head {
  flex: none;
  display: flex;
  align-items: center;
  gap: calc(var(--fl-space) * 2);
  padding: calc(var(--fl-space) * 2.5) calc(var(--fl-space) * 3) calc(var(--fl-space) * 2.5) calc(var(--fl-space) * 4);
  border-bottom: 1px solid var(--fl-border);
}
.fl-chat-heading {
  flex: 1 1 auto;
  min-width: 0;
  display: flex;
  align-items: baseline;
  gap: calc(var(--fl-space) * 2);
}
.fl-chat-heading .fl-mark {
  align-self: center;
}
.fl-chat-name {
  font-size: ${TYPE_SCALE.body}em;
  font-weight: 600;
  line-height: 1.3;
}
.fl-chat-subject {
  min-width: 0;
  overflow: hidden;
  color: var(--fl-muted);
  font-size: ${TYPE_SCALE.small}em;
  white-space: nowrap;
  text-overflow: ellipsis;
}
.fl-chat-head .fl-btn-quiet {
  flex: none;
}

/* The conversation */
.fl-chat-log {
  flex: 1 1 auto;
  min-height: 0;
  overflow: auto;
  overscroll-behavior: contain;
  padding: calc(var(--fl-space) * 4);
}
.fl-chat-log:focus-visible {
  outline-offset: -2px;
}
.fl-chat-turns {
  display: flex;
  flex-direction: column;
  gap: calc(var(--fl-space) * 6);
}
.fl-chat-intro {
  color: var(--fl-muted);
  font-size: ${TYPE_SCALE.small}em;
  line-height: 1.55;
}
.fl-chat-turn {
  display: flex;
  flex-direction: column;
  gap: calc(var(--fl-space) * 2);
}
.fl-chat-q {
  color: var(--fl-muted);
  font-size: ${TYPE_SCALE.small}em;
  font-weight: 500;
  line-height: 1.45;
  overflow-wrap: anywhere;
}
.fl-chat-a {
  display: flex;
  flex-direction: column;
  gap: calc(var(--fl-space) * 2);
  padding-left: calc(var(--fl-space) * 3);
  border-left: 2px solid var(--fl-border);
}
.fl-chat-turn[data-state="answered"] .fl-chat-a {
  border-left-color: var(--fl-text);
}
.fl-chat-by {
  font-size: ${TYPE_SCALE.label}em;
  font-weight: 600;
  line-height: 1.4;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--fl-muted);
}
.fl-chat-headline {
  font-family: var(--fl-font-display);
  font-size: ${TYPE_SCALE.lead}em;
  line-height: 1.45;
  font-variant-numeric: lining-nums tabular-nums;
  overflow-wrap: anywhere;
}
/* A sentence Lens put in place of the model's: marked by more than colour. */
.fl-chat-headline [data-source="lens"] {
  text-decoration: underline;
  text-decoration-style: dotted;
  text-decoration-color: var(--fl-muted);
  text-underline-offset: 4px;
}
.fl-chat-corrected,
.fl-chat-note {
  color: var(--fl-muted);
  font-size: ${TYPE_SCALE.small}em;
  line-height: 1.5;
}
.fl-chat-corrected {
  color: var(--fl-warning);
}
.fl-chat-refusal {
  display: flex;
  flex-direction: column;
  gap: var(--fl-space);
  line-height: 1.5;
}
.fl-chat-refusal-hint {
  color: var(--fl-muted);
  font-size: ${TYPE_SCALE.small}em;
}
.fl-chat-prov {
  color: var(--fl-muted);
  font-size: ${TYPE_SCALE.small}em;
  line-height: 1.45;
}
.fl-chat-acts {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--fl-space);
  margin-left: calc(var(--fl-space) * -1.5);
}
.fl-chat-offers {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--fl-space);
}
.fl-chat-offers .fl-btn-quiet,
.fl-chat-suggest .fl-btn-quiet {
  justify-content: flex-start;
  max-width: 100%;
  text-align: start;
  white-space: normal;
}
.fl-chat-expired {
  color: var(--fl-warning);
  font-size: ${TYPE_SCALE.small}em;
}
.fl-chat-turn[data-expired="true"] .fl-chat-headline,
.fl-chat-turn[data-expired="true"] .fl-chat-refusal {
  color: var(--fl-muted);
  text-decoration: line-through;
  text-decoration-color: var(--fl-border);
}
.fl-chat-pending {
  color: var(--fl-muted);
  font-size: ${TYPE_SCALE.small}em;
}

/* Questions Lens can answer here */
.fl-chat-suggest {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--fl-space);
  margin-top: calc(var(--fl-space) * 5);
}
.fl-chat-suggest .fl-h {
  margin-bottom: var(--fl-space);
}

/* The question field and the one status line */
.fl-chat-foot {
  flex: none;
  display: flex;
  flex-direction: column;
  gap: calc(var(--fl-space) * 2);
  padding: calc(var(--fl-space) * 3) calc(var(--fl-space) * 4);
  border-top: 1px solid var(--fl-border);
}
.fl-chat-form {
  display: flex;
  gap: calc(var(--fl-space) * 2);
}
.fl-chat-form .fl-input {
  flex: 1 1 auto;
  min-width: 0;
}
.fl-chat-form .fl-btn {
  flex: none;
}
.fl-chat-status {
  color: var(--fl-muted);
  font-size: ${TYPE_SCALE.label}em;
  line-height: 1.4;
  letter-spacing: 0.02em;
}

@media (prefers-reduced-motion: no-preference) {
  :host([data-presentation="sheet"]) .fl-chat {
    animation: fl-chat-in ${MOTION.enter} ${MOTION.ease};
  }
  .fl-chat-turn {
    animation: fl-chat-turn-in ${MOTION.quick} ${MOTION.ease};
  }
}
@keyframes fl-chat-in {
  from { opacity: 0; transform: translateX(16px); }
  to { opacity: 1; transform: none; }
}
.fl-chat-label {
  display: flex;
  flex-wrap: wrap;
  gap: var(--fl-space);
  margin-bottom: var(--fl-space);
}
@keyframes fl-chat-turn-in {
  from { opacity: 0; }
  to { opacity: 1; }
}
@media (forced-colors: active) {
  .fl-chat {
    border: 1px solid CanvasText;
  }
  .fl-chat-a {
    border-left-color: CanvasText;
  }
}
`;

const sheets = new WeakMap<Document, CSSStyleSheet>();

/** Put the chat sheet into a shadow root: one constructable sheet per document, or a nonce'd style element. */
export function adoptChatStyles(root: ShadowRoot, doc: Document): void {
  const view = doc.defaultView;
  try {
    if (view && 'adoptedStyleSheets' in root && typeof view.CSSStyleSheet === 'function') {
      let sheet = sheets.get(doc);
      if (!sheet) {
        sheet = new view.CSSStyleSheet();
        sheet.replaceSync(CHAT_CSS);
        sheets.set(doc, sheet);
      }
      root.adoptedStyleSheets = [...root.adoptedStyleSheets, sheet];
      return;
    }
  } catch {
    // Fall through to a style element.
  }
  const style = doc.createElement('style');
  const tagged = doc.querySelector<HTMLElement>('style[nonce], link[rel~="stylesheet"][nonce], script[nonce]');
  const nonce = tagged ? tagged.nonce || tagged.getAttribute('nonce') || '' : '';
  if (nonce) style.setAttribute('nonce', nonce);
  style.textContent = CHAT_CSS;
  root.append(style);
}
