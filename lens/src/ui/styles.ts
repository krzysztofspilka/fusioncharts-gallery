/**
 * Lens UI styles, kept as a string so the bundle stays a single file.
 *
 * Everything is rendered inside shadow roots, so nothing here reaches the host page and
 * host rules do not reach Lens. Hosts theme Lens through the public `--fusionlens-*`
 * custom properties, which inherit into the shadow roots from any ancestor (`:root`,
 * `body`, or a `[data-fusionlens-ui]` host element). The values come from tokens.ts.
 *
 * The system in one paragraph: paper, ink and hairlines. The verified sentence is set in
 * the display serif and is the largest thing on any surface. Labels are small, uppercase
 * and tracked. Controls are quiet: ink for the one primary action, hairline outlines for
 * the rest, plain text for what merely opens something. The single warm accent marks
 * where the viewer is (the Lens mark, the current check, the focus ring) and nothing else.
 */
import { FONTS, MOTION, PALETTES, TYPE_SCALE } from './tokens';
import type { Palette, ThemeName } from './tokens';

export { PALETTES } from './tokens';
export type { Palette, ThemeName } from './tokens';

/** Public custom property for each palette entry. */
export const COLOR_PROPERTIES: Readonly<Record<keyof Palette, string>> = {
  surface: '--fusionlens-color-surface',
  surfaceSubtle: '--fusionlens-color-surface-subtle',
  text: '--fusionlens-color-text',
  textMuted: '--fusionlens-color-text-muted',
  border: '--fusionlens-color-border',
  controlBorder: '--fusionlens-color-control-border',
  accent: '--fusionlens-color-accent',
  accentText: '--fusionlens-color-accent-text',
  focus: '--fusionlens-color-focus',
  warning: '--fusionlens-color-warning',
  warningSurface: '--fusionlens-color-warning-surface',
  highlight: '--fusionlens-color-highlight',
  shadow: '--fusionlens-shadow',
};

/** Private aliases used by the rules below: the host's value when set, else the theme default. */
const ALIASES: Readonly<Record<keyof Palette, string>> = {
  surface: '--fl-bg',
  surfaceSubtle: '--fl-subtle',
  text: '--fl-text',
  textMuted: '--fl-muted',
  border: '--fl-border',
  controlBorder: '--fl-control',
  accent: '--fl-accent',
  accentText: '--fl-accent-text',
  focus: '--fl-focus',
  warning: '--fl-warning',
  warningSurface: '--fl-warning-bg',
  highlight: '--fl-highlight',
  shadow: '--fl-shadow',
};

function paletteDeclarations(theme: ThemeName): string {
  const palette = PALETTES[theme];
  return (Object.keys(palette) as (keyof Palette)[])
    .map((key) => `${ALIASES[key]}: var(${COLOR_PROPERTIES[key]}, ${palette[key]});`)
    .join('\n  ');
}

export const LENS_CSS = `
/* Host elements. The !important declarations keep page rules from giving these boxes a
   size or a place in the page's layout; everything visible is inside the shadow tree. */
:host([data-fusionlens-ui="panel"]) {
  display: block !important;
  position: fixed !important;
  top: 0 !important;
  right: 0 !important;
  bottom: auto !important;
  left: auto !important;
  width: 0 !important;
  height: 0 !important;
  min-width: 0 !important;
  min-height: 0 !important;
  margin: 0 !important;
  padding: 0 !important;
  border: 0 !important;
  overflow: visible !important;
  z-index: var(--fusionlens-z-index, 2147483000);
}
:host([data-fusionlens-ui="entry"]) {
  margin: 0 !important;
  padding: 0 !important;
  border: 0 !important;
  float: none !important;
  overflow: visible !important;
}
/* On a host chart the entry is a box without size: it adds nothing to the chart's layout. */
:host([data-fusionlens-ui="entry"]:not([data-mode="inline"]):not([data-entry="toolbar"])) {
  display: block !important;
  height: 0 !important;
  min-height: 0 !important;
  z-index: var(--fusionlens-entry-z-index, 1);
}
/* Container is not positioned: a zero-height block in the flow, as wide as the container. */
:host([data-fusionlens-ui="entry"][data-mode="flow"]) {
  position: relative !important;
}
/* Container is positioned: a zero-size box pinned to one of its corners, out of the flow. */
:host([data-fusionlens-ui="entry"][data-mode="corner"]) {
  position: absolute !important;
  top: 0 !important;
  right: 0 !important;
  bottom: auto !important;
  left: auto !important;
  width: 0 !important;
  min-width: 0 !important;
}
:host([data-fusionlens-ui="entry"][data-mode="corner"][data-corner$="left"]) {
  right: auto !important;
  left: 0 !important;
}
:host([data-fusionlens-ui="entry"][data-mode="corner"][data-corner^="bottom"]) {
  top: auto !important;
  bottom: 0 !important;
}
/* Inside a Lens view the entry is an ordinary inline control. */
:host([data-fusionlens-ui="entry"][data-mode="inline"]) {
  display: inline-block !important;
  position: static !important;
}
:host([data-fusionlens-ui="view"]) {
  display: block;
}
/* The toolbar is the one entry with a size: a row of its own before the chart or table,
   or a row inside a Lens view. It sits above what follows so its menus and its layer do. */
:host([data-fusionlens-ui="entry"][data-entry="toolbar"]),
:host([data-fusionlens-ui="entry"][data-entry="toolbar-body"]) {
  display: block !important;
  position: relative !important;
  z-index: var(--fusionlens-entry-z-index, 2);
}
/* As wide as the place it is in, never as wide as its own items: in a shrink-to-fit parent
   (a centred flex column) a width taken from its items would fold it, step by step, to the mark. */
:host([data-fusionlens-ui="entry"][data-entry="toolbar"][data-mode="row"]),
:host([data-fusionlens-ui="entry"][data-entry="toolbar"][data-mode="overlay"]),
:host([data-fusionlens-ui="entry"][data-entry="toolbar-body"]) {
  width: 100% !important;
  align-self: stretch !important;
  justify-self: stretch !important;
}
/* In a host element the strip follows the element's own layout. */
:host([data-fusionlens-ui="entry"][data-entry="toolbar"][data-mode="target"]) {
  z-index: auto;
}
:host([data-fusionlens-ui="menu"]) {
  display: block !important;
  position: fixed !important;
  top: 0 !important;
  left: 0 !important;
  width: 0 !important;
  height: 0 !important;
  margin: 0 !important;
  padding: 0 !important;
  border: 0 !important;
  overflow: visible !important;
  z-index: var(--fusionlens-z-index, 2147483000);
}
:host([data-fusionlens-ui="workspace"]) {
  display: block;
}

.fl-root {
  all: initial;
  display: block;
  color-scheme: light;
  --fl-font: var(--fusionlens-font, ${FONTS.sans});
  --fl-font-display: var(--fusionlens-font-display, ${FONTS.display});
  --fl-font-mono: var(--fusionlens-font-mono, ${FONTS.mono});
  --fl-font-size: var(--fusionlens-font-size, 14px);
  --fl-radius: var(--fusionlens-radius, 6px);
  --fl-space: var(--fusionlens-space, 4px);
  ${paletteDeclarations('light')}
  font-family: var(--fl-font);
  font-size: var(--fl-font-size);
  line-height: 1.5;
  color: var(--fl-text);
  text-align: start;
  -webkit-text-size-adjust: 100%;
  text-size-adjust: 100%;
  -webkit-font-smoothing: antialiased;
}
.fl-root[data-theme="dark"] {
  color-scheme: dark;
  ${paletteDeclarations('dark')}
}
.fl-root *,
.fl-root *::before,
.fl-root *::after {
  box-sizing: border-box;
}
.fl-root [hidden] {
  display: none !important;
}
h2, h3, h4, p, ul, ol, dl, dd, pre, table, caption {
  margin: 0;
  padding: 0;
}
ul, ol {
  list-style: none;
}
button, input, select, textarea {
  margin: 0;
  font: inherit;
  color: inherit;
  letter-spacing: inherit;
}
.fl-root :focus-visible {
  outline: 2px solid var(--fl-focus);
  outline-offset: 2px;
}
.fl-sr {
  position: absolute;
  width: 1px;
  height: 1px;
  margin: -1px;
  padding: 0;
  border: 0;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}
.fl-clip {
  position: fixed;
  top: 0;
  left: 0;
  width: 1px;
  height: 1px;
  padding: 0;
  border: 0;
  opacity: 0;
  pointer-events: none;
}

/* Type */
.fl-h {
  font-size: ${TYPE_SCALE.label}em;
  font-weight: 600;
  line-height: 1.4;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--fl-muted);
}
.fl-h4 {
  font-size: ${TYPE_SCALE.small}em;
  font-weight: 600;
}
.fl-muted {
  color: var(--fl-muted);
  font-size: ${TYPE_SCALE.small}em;
}
.fl-wrap {
  overflow-wrap: anywhere;
}
.fl-code {
  font-family: var(--fl-font-mono);
  font-size: ${TYPE_SCALE.small}em;
}

/* The Lens mark: a ring with the accent at its centre. */
.fl-mark {
  flex: none;
  position: relative;
  display: inline-block;
  width: 13px;
  height: 13px;
  border: 1.5px solid currentColor;
  border-radius: 50%;
}
.fl-mark::after {
  content: "";
  position: absolute;
  inset: 2.5px;
  border-radius: 50%;
  background: var(--fl-accent);
}

/* Controls */
.fl-btn {
  appearance: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: calc(var(--fl-space) * 1.5);
  min-height: 32px;
  padding: var(--fl-space) calc(var(--fl-space) * 3);
  border: 1px solid var(--fl-control);
  border-radius: var(--fl-radius);
  background: transparent;
  color: var(--fl-text);
  font-size: ${TYPE_SCALE.small}em;
  font-weight: 500;
  line-height: 1.3;
  text-align: center;
  cursor: pointer;
}
.fl-btn:hover {
  background: var(--fl-highlight);
}
.fl-btn-primary {
  background: var(--fl-text);
  border-color: var(--fl-text);
  color: var(--fl-bg);
}
.fl-btn-primary:hover {
  background: var(--fl-text);
  box-shadow: inset 0 0 0 99px rgba(128, 128, 128, 0.22);
}
/* Opens or reveals something: plain text, no box. */
.fl-btn-quiet {
  min-height: 28px;
  padding: var(--fl-space) calc(var(--fl-space) * 1.5);
  border-color: transparent;
  color: var(--fl-muted);
  text-decoration: underline;
  text-decoration-color: transparent;
  text-underline-offset: 3px;
}
.fl-btn-quiet:hover {
  background: transparent;
  color: var(--fl-text);
  text-decoration-color: currentColor;
}
.fl-btn[aria-disabled="true"],
.fl-btn[aria-disabled="true"]:hover {
  /* A control that stops being available shows it at once, not at the end of a transition. */
  transition: none;
  background: transparent;
  border-style: dashed;
  border-color: var(--fl-control);
  box-shadow: none;
  color: var(--fl-muted);
  text-decoration: none;
  cursor: not-allowed;
}
.fl-disclosure::after {
  content: "";
  flex: none;
  width: 6px;
  height: 6px;
  margin-top: -3px;
  border-right: 1.5px solid currentColor;
  border-bottom: 1.5px solid currentColor;
  transform: rotate(45deg);
}
.fl-disclosure[aria-expanded="true"]::after {
  margin-top: 3px;
  transform: rotate(225deg);
}
.fl-input,
.fl-select {
  width: 100%;
  min-height: 36px;
  padding: var(--fl-space) calc(var(--fl-space) * 3);
  border: 1px solid var(--fl-control);
  border-radius: var(--fl-radius);
  background: var(--fl-bg);
  color: var(--fl-text);
}
.fl-input::placeholder {
  color: var(--fl-muted);
  opacity: 1;
}
.fl-input[aria-disabled="true"] {
  background: var(--fl-subtle);
  border-style: dashed;
  color: var(--fl-muted);
  cursor: not-allowed;
}
.fl-label {
  font-size: ${TYPE_SCALE.small}em;
  font-weight: 500;
  color: var(--fl-muted);
}
.fl-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: calc(var(--fl-space) * 2);
}
.fl-status {
  color: var(--fl-muted);
  font-size: ${TYPE_SCALE.small}em;
}
.fl-status:empty {
  display: none;
}

/* Workspace */
.fl-panel {
  position: fixed;
  top: 0;
  right: 0;
  bottom: 0;
  width: min(var(--fusionlens-panel-width, 440px), 100vw);
  display: flex;
  flex-direction: column;
  background: var(--fl-bg);
  color: var(--fl-text);
  border-left: 1px solid var(--fl-border);
  box-shadow: var(--fl-shadow);
}
.fl-panel:focus-visible {
  outline-offset: -2px;
}
/* A modal is the same frame, centred over a dimmed page. */
.fl-backdrop {
  position: fixed;
  inset: 0;
  background: rgba(20, 19, 17, 0.44);
}
.fl-panel[data-surface="modal"] {
  inset: 0;
  width: min(var(--fusionlens-modal-width, 720px), calc(100vw - 32px));
  height: fit-content;
  max-height: min(88vh, 920px);
  margin: auto;
  border: 1px solid var(--fl-border);
  border-radius: calc(var(--fl-radius) * 2);
  overflow: hidden;
}
.fl-investigation {
  flex: 1 1 auto;
  min-height: 0;
  display: flex;
  flex-direction: column;
}
.fl-header {
  flex: none;
  display: flex;
  flex-direction: column;
  gap: calc(var(--fl-space) * 3);
  padding: calc(var(--fl-space) * 3) calc(var(--fl-space) * 6) calc(var(--fl-space) * 4);
  border-bottom: 1px solid var(--fl-border);
}
.fl-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: calc(var(--fl-space) * 3);
  margin-inline-end: calc(var(--fl-space) * -2);
}
.fl-brand {
  display: inline-flex;
  align-items: center;
  gap: calc(var(--fl-space) * 2);
  font-family: var(--fl-font-display);
  font-size: ${TYPE_SCALE.lead}em;
  line-height: 1;
}
.fl-header-text {
  min-width: 0;
}
.fl-title {
  font-size: ${TYPE_SCALE.lead}em;
  font-weight: 600;
  line-height: 1.3;
  overflow-wrap: anywhere;
}
.fl-meta {
  display: flex;
  flex-wrap: wrap;
  column-gap: calc(var(--fl-space) * 3);
  min-height: 1.5em;
  margin-top: 2px;
  color: var(--fl-muted);
  font-size: ${TYPE_SCALE.small}em;
  overflow-wrap: anywhere;
}
.fl-working {
  font-style: italic;
}
.fl-scopes {
  margin-top: calc(var(--fl-space) * 2);
  border-bottom: 1px solid var(--fl-border);
}
.fl-body {
  flex: 1 1 auto;
  min-height: 0;
  overflow-x: hidden;
  overflow-y: auto;
  overscroll-behavior: contain;
  display: flex;
  flex-direction: column;
  padding: 0 calc(var(--fl-space) * 6) calc(var(--fl-space) * 6);
}
.fl-section {
  display: flex;
  flex-direction: column;
  gap: calc(var(--fl-space) * 3);
  min-width: 0;
}
.fl-body > .fl-section,
.fl-body > .fl-ask {
  padding: calc(var(--fl-space) * 5) 0;
  border-top: 1px solid var(--fl-border);
}
.fl-body > :first-child,
.fl-body > [hidden] + .fl-section:not([hidden] ~ :not([hidden]) ~ *) {
  border-top: 0;
}
.fl-section:focus-visible {
  outline-offset: 4px;
}

/* Notice: what Lens did not answer, or a qualification of what it did */
.fl-notice {
  gap: calc(var(--fl-space) * 2);
  overflow-wrap: anywhere;
}
.fl-notice-label {
  font-size: ${TYPE_SCALE.label}em;
  font-weight: 600;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--fl-muted);
}
.fl-notice[data-tone="warning"] .fl-notice-label {
  color: var(--fl-warning);
}
.fl-notice-message {
  font-family: var(--fl-font-display);
  font-size: ${TYPE_SCALE.lead}em;
  line-height: 1.4;
}
.fl-notice[data-tone="warning"] {
  margin-top: calc(var(--fl-space) * 5);
  padding: calc(var(--fl-space) * 3) calc(var(--fl-space) * 4);
  border: 1px solid var(--fl-warning);
  border-radius: var(--fl-radius);
  background: var(--fl-warning-bg);
}
.fl-body > .fl-notice[data-tone="warning"] + .fl-section {
  border-top: 0;
}
.fl-notice .fl-actions {
  flex-direction: column;
  align-items: stretch;
  gap: 0;
  margin-top: var(--fl-space);
}

/* Answer */
.fl-question {
  color: var(--fl-muted);
  font-size: ${TYPE_SCALE.small}em;
  overflow-wrap: anywhere;
}
.fl-headline {
  display: flex;
  flex-direction: column;
  gap: calc(var(--fl-space) * 2);
  font-family: var(--fl-font-display);
  font-variant-numeric: lining-nums;
  overflow-wrap: anywhere;
}
.fl-lead {
  font-size: ${TYPE_SCALE.headline}em;
  line-height: 1.28;
  letter-spacing: -0.01em;
}
.fl-rest {
  font-size: ${TYPE_SCALE.lead}em;
  line-height: 1.45;
}
.fl-answer[data-status="needs-input"] .fl-lead,
.fl-answer[data-status="blocked"] .fl-lead,
.fl-answer[data-status="ineligible"] .fl-lead {
  font-size: ${TYPE_SCALE.lead}em;
  line-height: 1.4;
  letter-spacing: 0;
}
.fl-answer[data-expired="true"] .fl-answer-main {
  color: var(--fl-muted);
}
.fl-answer[data-expired="true"] .fl-lead {
  text-decoration: line-through;
  text-decoration-thickness: 1px;
}
.fl-answer-main {
  display: flex;
  flex-direction: column;
  gap: calc(var(--fl-space) * 2);
}
.fl-expired {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: calc(var(--fl-space) * 2) calc(var(--fl-space) * 3);
  padding: calc(var(--fl-space) * 2.5) calc(var(--fl-space) * 3);
  border: 1px solid var(--fl-warning);
  border-radius: var(--fl-radius);
  background: var(--fl-warning-bg);
  color: var(--fl-warning);
  font-size: ${TYPE_SCALE.small}em;
}
.fl-expired p {
  flex: 1 1 12em;
}
.fl-expired .fl-btn {
  font-size: 1em;
}
.fl-details {
  display: flex;
  flex-direction: column;
  gap: calc(var(--fl-space) * 3);
}
.fl-scope-lines {
  display: grid;
  grid-template-columns: max-content minmax(0, 1fr);
  gap: var(--fl-space) calc(var(--fl-space) * 4);
  font-size: ${TYPE_SCALE.small}em;
}
.fl-scope-line {
  display: contents;
}
.fl-scope-line dt {
  color: var(--fl-muted);
}
.fl-scope-line dd {
  overflow-wrap: anywhere;
}
.fl-notes {
  display: flex;
  flex-direction: column;
  gap: var(--fl-space);
  color: var(--fl-muted);
  font-size: ${TYPE_SCALE.small}em;
  overflow-wrap: anywhere;
}
.fl-notes li {
  padding-inline-start: calc(var(--fl-space) * 3);
  border-inline-start: 1px solid var(--fl-control);
}
.fl-selection,
.fl-work,
.fl-dev-body,
.fl-evidence-body {
  display: flex;
  flex-direction: column;
  gap: calc(var(--fl-space) * 3);
}
.fl-selection {
  padding: calc(var(--fl-space) * 3) calc(var(--fl-space) * 4);
  border-radius: var(--fl-radius);
  background: var(--fl-subtle);
}
.fl-field {
  display: flex;
  flex-direction: column;
  gap: var(--fl-space);
}
/* The working is a ledger: what was taken, how, and what came out. */
.fl-steps {
  display: flex;
  flex-direction: column;
  border-top: 1px solid var(--fl-border);
}
.fl-step {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: end;
  gap: 0 calc(var(--fl-space) * 4);
  padding: calc(var(--fl-space) * 2) 0;
  border-bottom: 1px solid var(--fl-border);
  overflow-wrap: anywhere;
}
.fl-step-label {
  grid-column: 1;
  color: var(--fl-muted);
  font-size: ${TYPE_SCALE.small}em;
}
.fl-step-expr {
  grid-column: 1;
  font-family: var(--fl-font-mono);
  font-size: ${TYPE_SCALE.small}em;
}
.fl-step-result {
  grid-column: 2;
  grid-row: 1 / span 2;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  text-align: end;
}

/* What Lens can check here: one row per check, with its state */
.fl-checks {
  display: flex;
  flex-direction: column;
}
.fl-check {
  appearance: none;
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: center;
  gap: 2px calc(var(--fl-space) * 3);
  width: 100%;
  min-height: 44px;
  padding: calc(var(--fl-space) * 2.5) 0;
  border: 0;
  border-bottom: 1px solid var(--fl-border);
  background: transparent;
  color: var(--fl-text);
  text-align: start;
  overflow-wrap: anywhere;
}
.fl-checks > li:first-child .fl-check {
  border-top: 1px solid var(--fl-border);
}
button.fl-check {
  cursor: pointer;
}
button.fl-check:hover {
  background: var(--fl-highlight);
}
button.fl-check:focus-visible {
  outline-offset: -2px;
}
.fl-check-name {
  grid-column: 1;
  font-size: ${TYPE_SCALE.label}em;
  font-weight: 600;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--fl-muted);
}
.fl-check-text {
  grid-column: 1;
}
/* An arrow for a check that can run; the accent dot for the one on screen. */
.fl-check-go {
  grid-column: 2;
  grid-row: 1 / span 2;
  width: 7px;
  height: 7px;
  margin-inline-end: calc(var(--fl-space) * 1.5);
  border-top: 1.5px solid var(--fl-muted);
  border-right: 1.5px solid var(--fl-muted);
  transform: rotate(45deg);
}
.fl-check[aria-current="true"] .fl-check-go {
  width: 8px;
  height: 8px;
  border: 0;
  border-radius: 50%;
  background: var(--fl-accent);
  transform: none;
}
.fl-check[data-available="false"] {
  color: var(--fl-muted);
}
.fl-check[data-available="false"] .fl-check-text {
  font-size: ${TYPE_SCALE.small}em;
}
.fl-boundary {
  color: var(--fl-muted);
  font-size: ${TYPE_SCALE.small}em;
}
.fl-ask {
  display: flex;
  flex-direction: column;
  gap: calc(var(--fl-space) * 1.5);
}
.fl-section > .fl-ask {
  margin-top: var(--fl-space);
}
.fl-ask-row {
  display: flex;
  gap: calc(var(--fl-space) * 2);
}
.fl-ask-row .fl-input {
  flex: 1 1 auto;
  min-width: 0;
}
.fl-ask-row .fl-btn {
  min-height: 36px;
}
/* Kept for hosts and tests that look for the suggested questions as a group. */
.fl-suggestions {
  display: flex;
  flex-direction: column;
}

/* Section headers that open their content */
.fl-section-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: calc(var(--fl-space) * 3);
}
.fl-section-toggle {
  appearance: none;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: calc(var(--fl-space) * 3);
  width: 100%;
  min-height: 32px;
  padding: 0;
  border: 0;
  background: transparent;
  color: var(--fl-text);
  font-weight: 600;
  text-align: start;
  cursor: pointer;
}
.fl-section-toggle.fl-disclosure::after {
  margin-inline: calc(var(--fl-space) * 1.5) 3px;
}
.fl-section-toggle .fl-section-note {
  margin-inline-start: auto;
  color: var(--fl-muted);
  font-size: ${TYPE_SCALE.small}em;
  font-weight: 400;
}

/* Tables */
.fl-table-block {
  display: flex;
  flex-direction: column;
  gap: calc(var(--fl-space) * 2);
  min-width: 0;
}
.fl-table-wrap {
  max-width: 100%;
  overflow-x: auto;
}
.fl-table {
  width: 100%;
  border-collapse: collapse;
  font-size: ${TYPE_SCALE.small}em;
  font-variant-numeric: tabular-nums lining-nums;
}
.fl-table caption {
  padding: 0 0 calc(var(--fl-space) * 2);
  caption-side: top;
  text-align: start;
  font-weight: 600;
}
.fl-caption-note {
  display: block;
  color: var(--fl-muted);
  font-weight: 400;
}
/* Cells wrap between words only. A table too wide for its place scrolls sideways
   inside its wrapper instead of breaking words apart. */
.fl-table th,
.fl-table td {
  padding: calc(var(--fl-space) * 2) calc(var(--fl-space) * 3) calc(var(--fl-space) * 2) 0;
  border-top: 1px solid var(--fl-border);
  text-align: start;
  vertical-align: top;
  font-weight: 400;
  overflow-wrap: break-word;
}
.fl-table tr > :last-child {
  padding-inline-end: 0;
}
.fl-table .fl-prose {
  min-width: 15em;
}
.fl-table .fl-nowrap {
  white-space: nowrap;
}
.fl-table thead th {
  border-top: 0;
  border-bottom: 1px solid var(--fl-control);
  color: var(--fl-muted);
  font-size: ${(TYPE_SCALE.label / TYPE_SCALE.small).toFixed(3)}em;
  font-weight: 600;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  white-space: nowrap;
  vertical-align: bottom;
}
.fl-table tbody tr:first-child > * {
  border-top: 0;
}
.fl-table tbody th {
  font-weight: 500;
}
.fl-table .fl-num {
  text-align: end;
  white-space: nowrap;
}
.fl-table th.fl-sortable {
  padding-top: 0;
  padding-bottom: 0;
}
.fl-sort {
  appearance: none;
  display: inline-flex;
  align-items: center;
  justify-content: flex-start;
  gap: calc(var(--fl-space) * 1.5);
  width: 100%;
  min-height: 32px;
  padding: 0;
  border: 0;
  background: transparent;
  font-weight: 600;
  text-align: start;
  text-transform: inherit;
  white-space: nowrap;
  cursor: pointer;
}
.fl-num .fl-sort {
  justify-content: flex-end;
}
.fl-sort:hover {
  color: var(--fl-text);
}
.fl-sort::after {
  content: "";
  flex: none;
  width: 0;
  height: 0;
  border: 4px solid transparent;
}
th[aria-sort="ascending"] .fl-sort::after {
  border-top-width: 0;
  border-bottom: 5px solid currentColor;
}
th[aria-sort="descending"] .fl-sort::after {
  border-bottom-width: 0;
  border-top: 5px solid currentColor;
}
.fl-rows-active tbody tr {
  cursor: default;
}
.fl-rows-active tbody tr:hover,
.fl-rows-active tbody tr:focus {
  background: var(--fl-highlight);
}
.fl-rows-active tbody tr:focus-visible {
  outline-offset: -2px;
}
/* Not every browser paints an outline on a table row: mark its cells as well. */
.fl-rows-active tbody tr:focus-visible > * {
  box-shadow: inset 0 2px 0 var(--fl-focus), inset 0 -2px 0 var(--fl-focus);
}
.fl-pager {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: calc(var(--fl-space) * 2);
}
.fl-pager-buttons {
  display: flex;
  gap: calc(var(--fl-space) * 2);
}

/* Developer details */
.fl-dev {
  margin-top: auto;
}
.fl-dev > .fl-btn-quiet {
  align-self: flex-start;
  margin-inline-start: calc(var(--fl-space) * -1.5);
}
.fl-dev-block {
  display: flex;
  flex-direction: column;
  gap: calc(var(--fl-space) * 2);
  min-width: 0;
}
.fl-select-cell {
  min-width: 9em;
}
.fl-list {
  display: flex;
  flex-direction: column;
  gap: var(--fl-space);
}
.fl-diag {
  padding: calc(var(--fl-space) * 2.5) 0;
  border-bottom: 1px solid var(--fl-border);
  overflow-wrap: anywhere;
}
.fl-diag-severity {
  font-weight: 600;
}
.fl-diag[data-severity="error"] .fl-diag-severity,
.fl-diag[data-severity="warning"] .fl-diag-severity {
  color: var(--fl-warning);
}
.fl-json {
  max-height: 260px;
  padding: calc(var(--fl-space) * 3);
  border-radius: var(--fl-radius);
  background: var(--fl-subtle);
  overflow: auto;
  font-family: var(--fl-font-mono);
  font-size: ${TYPE_SCALE.small}em;
  white-space: pre;
  tab-size: 2;
}

/* The entry on a chart: the Lens mark, what it does, and its state */
.fl-entry {
  position: absolute;
  top: var(--fusionlens-entry-top, 8px);
  right: var(--fusionlens-entry-right, 8px);
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: var(--fl-space);
}
:host([data-corner$="left"]) .fl-entry {
  right: auto;
  left: var(--fusionlens-entry-right, 8px);
  align-items: flex-start;
}
:host([data-corner^="bottom"]) .fl-entry {
  top: auto;
  bottom: var(--fusionlens-entry-top, 8px);
  flex-direction: column-reverse;
}
:host([data-mode="inline"]) .fl-entry {
  position: static;
}
/* One pill holds the main action and, in hover mode, the others beside it. */
.fl-entry-actions,
.fl-entry-toggle {
  border: 1px solid var(--fl-border);
  border-radius: 999px;
  background: var(--fl-bg);
  box-shadow: 0 1px 2px rgba(28, 27, 24, 0.08);
}
.fl-entry-actions {
  display: inline-flex;
  align-items: stretch;
  max-width: calc(100vw - 16px);
  overflow: hidden;
}
.fl-entry:hover .fl-entry-actions,
.fl-entry-toggle:hover {
  border-color: var(--fl-control);
}
.fl-entry-btn {
  appearance: none;
  display: inline-flex;
  align-items: center;
  gap: calc(var(--fl-space) * 1.5);
  min-height: 28px;
  padding: 3px calc(var(--fl-space) * 3) 3px calc(var(--fl-space) * 2.5);
  border: 0;
  background: transparent;
  color: var(--fl-text);
  font-size: ${TYPE_SCALE.small}em;
  font-weight: 500;
  line-height: 1.3;
  white-space: nowrap;
  cursor: pointer;
}
.fl-entry-btn:hover {
  background: var(--fl-highlight);
}
.fl-entry-btn:focus-visible {
  outline-offset: -2px;
  border-radius: 999px;
}
.fl-entry-action {
  padding-inline: calc(var(--fl-space) * 3);
  border-inline-start: 1px solid var(--fl-border);
  color: var(--fl-muted);
}
.fl-entry-action:hover {
  color: var(--fl-text);
}
.fl-entry-toggle {
  justify-content: center;
  min-width: 28px;
  padding: 3px 7px;
}
.fl-entry[data-status="open"] .fl-entry-actions {
  border-color: var(--fl-text);
}
.fl-entry[data-status="expired"] .fl-entry-actions {
  border-color: var(--fl-warning);
}
.fl-entry[data-status="expired"] .fl-entry-btn:not(.fl-entry-action) {
  color: var(--fl-warning);
}
/* Nothing asked here yet: the ring is empty. */
.fl-entry[data-status="idle"] .fl-mark::after {
  background: transparent;
}
.fl-entry[data-status="expired"] .fl-mark::after {
  background: var(--fl-warning);
}
/* A small chart: the mark alone, with the same accessible name. */
.fl-entry[data-compact="true"] .fl-entry-btn:not(.fl-entry-action) {
  padding: 3px 7px;
}
.fl-entry[data-compact="true"] .fl-entry-label {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
}
/* Hover mode, with a pointer that can hover: the actions are out of sight, and out of the
   chart's way, until the pointer is over the chart or focus is on them. */
@media (hover: hover) and (pointer: fine) {
  .fl-entry[data-entry-mode="hover"] .fl-entry-toggle {
    display: none;
  }
  .fl-entry[data-entry-mode="hover"] .fl-entry-actions {
    opacity: 0;
    pointer-events: none;
  }
  .fl-entry[data-entry-mode="hover"][data-revealed="true"] .fl-entry-actions,
  .fl-entry[data-entry-mode="hover"]:not([data-dismissed="true"]):focus-within .fl-entry-actions {
    opacity: 1;
    pointer-events: auto;
  }
}
/* Hover mode without hover: a compact button opens the same actions. */
@media (hover: none), (pointer: coarse) {
  .fl-entry[data-entry-mode="hover"] .fl-entry-actions {
    display: none;
  }
  .fl-entry[data-entry-mode="hover"][data-expanded="true"] .fl-entry-actions {
    display: flex;
    flex-direction: column;
    border-radius: calc(var(--fl-radius) * 2);
  }
  .fl-entry[data-entry-mode="hover"] .fl-entry-action {
    border-inline-start: 0;
    border-top: 1px solid var(--fl-border);
  }
}

/* A Lens view: the verified sentence, the figure, the next checks and the brief together */
.fl-view {
  container-type: inline-size;
  display: flex;
  flex-direction: column;
  gap: calc(var(--fl-space) * 4);
  padding: calc(var(--fl-space) * 5);
  border: 1px solid var(--fl-border);
  border-radius: calc(var(--fl-radius) * 1.5);
  background: var(--fl-bg);
  color: var(--fl-text);
}
.fl-view-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: calc(var(--fl-space) * 3);
}
.fl-view-context {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 2px calc(var(--fl-space) * 3);
  min-width: 0;
  padding-top: 5px;
}
.fl-view-title {
  font-size: ${TYPE_SCALE.label}em;
  font-weight: 600;
  line-height: 1.4;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  overflow-wrap: anywhere;
}
.fl-view-scope {
  color: var(--fl-muted);
  font-size: ${TYPE_SCALE.small}em;
  overflow-wrap: anywhere;
}
.fl-view-answer {
  display: flex;
  flex-direction: column;
  gap: calc(var(--fl-space) * 2);
  min-width: 0;
}
.fl-view-answer:focus-visible {
  outline-offset: 4px;
}
.fl-view-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: calc(var(--fl-space) * 2) calc(var(--fl-space) * 4);
  border-bottom: 1px solid var(--fl-border);
}
.fl-tabs {
  display: flex;
  flex-wrap: wrap;
  gap: 0 calc(var(--fl-space) * 5);
}
.fl-tab {
  appearance: none;
  min-height: 34px;
  margin-bottom: -1px;
  padding: calc(var(--fl-space) * 1.5) 0;
  border: 0;
  border-bottom: 2px solid transparent;
  background: transparent;
  color: var(--fl-muted);
  font-size: ${TYPE_SCALE.small}em;
  font-weight: 500;
  cursor: pointer;
}
.fl-tab:hover {
  color: var(--fl-text);
}
.fl-tab[aria-pressed="true"] {
  border-bottom-color: var(--fl-accent);
  color: var(--fl-text);
  font-weight: 600;
}
.fl-tab-more {
  font-weight: 400;
}
/* Chart or table is a choice of presentation, not a check: ink, not the accent. */
.fl-figure-toggle {
  gap: 0 calc(var(--fl-space) * 4);
}
.fl-figure-toggle .fl-tab[aria-pressed="true"] {
  border-bottom-color: transparent;
  text-decoration: underline;
  text-decoration-thickness: 1px;
  text-underline-offset: 5px;
}
.fl-figure {
  display: flex;
  flex-direction: column;
  gap: calc(var(--fl-space) * 3);
  min-width: 0;
}
.fl-view .fl-notice[data-tone="warning"] {
  margin-top: 0;
}
.fl-view[data-expired="true"] .fl-answer-main {
  color: var(--fl-muted);
}
.fl-view[data-expired="true"] .fl-lead {
  text-decoration: line-through;
  text-decoration-thickness: 1px;
}
.fl-view-foot {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: calc(var(--fl-space) * 2);
}
.fl-value {
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.fl-value dt {
  color: var(--fl-muted);
  font-size: ${TYPE_SCALE.small}em;
  overflow-wrap: anywhere;
}
.fl-value dd {
  font-size: 3.2em;
  font-weight: 600;
  line-height: 1.1;
  letter-spacing: -0.02em;
  overflow-wrap: anywhere;
}
.fl-view-actions {
  display: flex;
}
/* Icons: small fixed line drawings beside or behind a name */
.fl-icon {
  flex: none;
  width: 16px;
  height: 16px;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.4;
  stroke-linecap: round;
  stroke-linejoin: round;
}

/* The toolbar: everything reachable from one calm strip.
   Hosts theme it with these custom properties (all optional), and with ::part():
     --fusionlens-toolbar-background   the strip's surface
     --fusionlens-toolbar-border       its frame
     --fusionlens-toolbar-radius       its corners
     --fusionlens-toolbar-height       its height (a vertical strip: its width)
     --fusionlens-toolbar-gap          the space between the strip and the subject
     --fusionlens-tool-color           an item's ink
     --fusionlens-tool-hover-background an item under the pointer, or open
     --fusionlens-tool-active-color    the ink of an item under the pointer, open or on screen, and of the mark
     --fusionlens-tool-radius          an item's corners
     --fusionlens-tool-mark            the line under the view on screen
   Parts: toolbar-frame, toolbar, tool, tool-<id>, separator, population, menu, menu-<name>,
   menu-item, tooltip, confirmation, answer, layer. */
.fl-toolbar-wrap {
  --fl-toolbar-gap: var(--fusionlens-toolbar-gap, calc(var(--fl-space) * 1.5));
  --fl-tb-bg: var(--fusionlens-toolbar-background, var(--fl-bg));
  --fl-tb-border: var(--fusionlens-toolbar-border, var(--fl-border));
  --fl-tb-radius: var(--fusionlens-toolbar-radius, calc(var(--fl-radius) * 1.5));
  --fl-tb-height: var(--fusionlens-toolbar-height, 40px);
  --fl-tool-ink: var(--fusionlens-tool-color, var(--fl-muted));
  --fl-tool-hover: var(--fusionlens-tool-hover-background, var(--fl-highlight));
  --fl-tool-radius: var(--fusionlens-tool-radius, var(--fl-radius));
  --fl-tool-mark: var(--fusionlens-tool-mark, var(--fl-accent));
  --fl-tool-strong: var(--fusionlens-tool-active-color, var(--fl-text));
  --fl-tool-height: 30px;
  --fl-tool-pad: calc(var(--fl-space) * 1.75);
  position: relative;
  display: flex;
  flex-direction: column;
  color: var(--fl-text);
}
:host([data-density="compact"]) .fl-toolbar-wrap {
  --fl-tb-height: var(--fusionlens-toolbar-height, 34px);
  --fl-tool-height: 26px;
  --fl-tool-pad: calc(var(--fl-space) * 1.25);
}
/* A row of its own: the frame holds the strip and the answer under it. */
:host([data-mode="row"]) .fl-toolbar-wrap {
  margin-bottom: var(--fl-toolbar-gap);
  border: 1px solid var(--fl-tb-border);
  border-radius: var(--fl-tb-radius);
  background: var(--fl-tb-bg);
}
:host([data-mode="row"][data-position="bottom"]) .fl-toolbar-wrap {
  margin-top: var(--fl-toolbar-gap);
  margin-bottom: 0;
}
/* Nothing in the strip stretches (no population): the frame holds just its items, at the
   start or the end of the row, until an answer needs the row's width. */
:host([data-mode="row"]) .fl-toolbar-wrap[data-spring="false"]:not([data-answer="true"]) {
  width: max-content;
  max-width: 100%;
}
:host([data-mode="row"][data-align="end"]) .fl-toolbar-wrap[data-spring="false"]:not([data-answer="true"]) {
  margin-inline-start: auto;
}
/* In a host element (an app header, a side rail): the strip alone, in the host's frame. */
:host([data-mode="target"]) .fl-toolbar-wrap {
  border-radius: var(--fl-tb-radius);
}
/* Beside the subject, or with the strip elsewhere: the answer has a frame of its own after the subject. */
:host([data-mode="overlay"]) .fl-toolbar-answer,
:host([data-mode="body"]) .fl-toolbar-answer {
  margin-top: var(--fl-toolbar-gap);
  border: 1px solid var(--fl-tb-border);
  border-radius: var(--fl-tb-radius);
  background: var(--fl-tb-bg);
}
.fl-toolbar {
  display: flex;
  align-items: center;
  min-height: var(--fl-tb-height);
  padding: var(--fl-space);
}
:host([data-align="end"]) .fl-toolbar:not([aria-orientation="vertical"]) {
  justify-content: flex-end;
}
:host([data-mode="inline"]) .fl-toolbar {
  padding-inline: 0;
  border-bottom: 1px solid var(--fl-border);
}
/* A vertical strip: icons one under another, moved with the arrow keys up and down. */
.fl-toolbar[aria-orientation="vertical"] {
  flex-direction: column;
  align-items: stretch;
  gap: 2px;
  width: max-content;
  min-width: var(--fl-tb-height);
  min-height: 0;
}
/* Left or right: in the room made beside the chart (the chart is narrowed for it), level
   with the chart's top or bottom. It stands beside the plot and never over it. */
:host([data-mode="overlay"]) .fl-toolbar {
  position: absolute;
  top: var(--fl-strip-y, 0px);
  left: var(--fl-strip-x, 0px);
  z-index: 2;
  max-height: var(--fl-strip-max, none);
  overflow: hidden;
  border: 1px solid var(--fl-tb-border);
  border-radius: var(--fl-tb-radius);
  background: var(--fl-tb-bg);
}
:host([data-mode="target"]) .fl-toolbar[aria-orientation="vertical"] {
  border: 1px solid var(--fl-tb-border);
  border-radius: var(--fl-tb-radius);
  background: var(--fl-tb-bg);
}
.fl-tool {
  appearance: none;
  flex: none;
  display: inline-flex;
  align-items: center;
  gap: calc(var(--fl-space) * 1.25);
  min-height: var(--fl-tool-height);
  padding: var(--fl-space) var(--fl-tool-pad);
  border: 0;
  border-radius: var(--fl-tool-radius);
  background: transparent;
  color: var(--fl-tool-ink);
  font-size: ${TYPE_SCALE.small}em;
  font-weight: 500;
  line-height: 1.3;
  white-space: nowrap;
  cursor: pointer;
}
.fl-tool:hover,
.fl-tool[aria-expanded="true"] {
  background: var(--fl-tool-hover);
  color: var(--fl-tool-strong);
}
.fl-tool:focus-visible {
  outline-offset: -2px;
}
.fl-tool[data-shed="true"],
.fl-tool-sep[data-shed="true"] {
  display: none;
}
.fl-tool-brand {
  color: var(--fl-tool-strong);
  font-family: var(--fl-font-display);
  font-size: ${TYPE_SCALE.lead}em;
  font-weight: 400;
}
/* No answer on file yet: the ring is empty. */
.fl-toolbar-wrap:not([data-answered="true"]) .fl-tool-brand .fl-mark::after {
  background: transparent;
}
/* The data changed under the answer: the ring says so where the words cannot. */
.fl-toolbar-wrap[data-expired="true"] .fl-tool-brand .fl-mark {
  color: var(--fl-warning);
}
.fl-tool-sep {
  flex: none;
  width: 1px;
  height: 18px;
  margin-inline: calc(var(--fl-space) * 0.75);
  background: var(--fl-border);
}
.fl-toolbar[aria-orientation="vertical"] .fl-tool-sep {
  align-self: center;
  width: 18px;
  height: 1px;
  margin: calc(var(--fl-space) * 0.75) 0;
}
.fl-tool-group,
.fl-tool-item {
  flex: none;
  display: inline-flex;
}
.fl-toolbar[aria-orientation="vertical"] .fl-tool-group {
  flex-direction: column;
}
.fl-tool-item {
  position: relative;
}
/* The view on screen carries the accent, as the current check does. */
.fl-tool-view {
  border-radius: 0;
}
.fl-tool-view[aria-pressed="true"] {
  color: var(--fl-tool-strong);
  box-shadow: inset 0 -2px 0 var(--fl-tool-mark);
}
.fl-toolbar[aria-orientation="vertical"] .fl-tool-view[aria-pressed="true"] {
  box-shadow: inset 2px 0 0 var(--fl-tool-mark);
}
.fl-tool-fullscreen[aria-pressed="true"],
.fl-tool-ask[aria-expanded="true"]:not([aria-haspopup]) {
  color: var(--fl-tool-strong);
  background: var(--fl-tool-hover);
}
.fl-tool-review[data-included="true"] .fl-icon {
  fill: var(--fl-accent);
  stroke: var(--fl-accent);
}
.fl-tool-more .fl-icon {
  stroke-width: 2.4;
}
/* The population, always in the same place; "Data changed" takes it over when it applies.
   It is also the spring that holds the items after it at the end of the strip, and it
   shows only where it can be read (data-fit): otherwise its place stays empty. */
.fl-tool-state {
  flex: 1 1 auto;
  display: inline-flex;
  align-items: center;
  justify-content: flex-end;
  gap: var(--fl-space);
  min-width: 0;
  margin-inline: calc(var(--fl-space) * 2);
  overflow: hidden;
  color: var(--fl-muted);
  font-size: ${TYPE_SCALE.small}em;
  text-align: end;
  white-space: nowrap;
}
/* The warning sign shows with "Data changed" only. */
.fl-tool-state:not([data-tone="warning"]) .fl-icon {
  display: none;
}
.fl-tool-state-text {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
}
.fl-tool-state[data-fit="false"] {
  margin-inline: 0;
  visibility: hidden;
}
/* Not listed: a place only for the warning, which takes no room until it shows. */
.fl-tool-state[data-listed="false"]:not([data-tone="warning"]) {
  display: none;
}
:host([data-align="end"]) .fl-tool-state[data-listed="false"] {
  flex: none;
}
/* "Data changed" is never given up for room: the words of the items go first. */
.fl-tool-state[data-tone="warning"] {
  flex: none;
  color: var(--fl-warning);
  font-weight: 600;
  visibility: visible;
}
.fl-toolbar[aria-orientation="vertical"] .fl-tool-state {
  flex: none;
  justify-content: center;
  margin: var(--fl-space) 0;
}
.fl-toolbar[aria-orientation="vertical"] .fl-tool-state:not([data-tone="warning"]) {
  display: none;
}
.fl-toolbar[aria-orientation="vertical"] .fl-tool-state-text {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
}
/* An icon alone: a square, with its name in the tooltip Lens draws. Which items keep their
   words at which room is set by the toolbar (toolbarLadder), not here. */
.fl-tool[data-label="hidden"] {
  justify-content: center;
  min-width: var(--fl-tool-height);
}
.fl-tool[data-label="hidden"] .fl-tool-label {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
}
/* The mark alone, or folded: a compact labelled button at the start of the row, as wide
   as its words. The strip's frame goes (an empty frame reads as a field) and its height stays. */
.fl-toolbar-wrap[data-size="mark"] .fl-tool-state:not([data-tone="warning"]),
.fl-toolbar-wrap[data-size="mark"] .fl-tool-sep {
  display: none;
}
:host([data-mode]) .fl-toolbar-wrap[data-size="mark"] {
  border-color: transparent;
  background: transparent;
}
:host([data-mode="overlay"]) .fl-toolbar-wrap[data-size="mark"] .fl-toolbar {
  border-color: transparent;
  background: transparent;
  box-shadow: none;
}
.fl-toolbar-wrap[data-size="mark"] .fl-toolbar {
  padding-inline: 0;
}
.fl-toolbar-wrap[data-size="mark"] .fl-tool-state-text {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
}
.fl-toolbar-wrap[data-size="mark"] .fl-tool-brand {
  padding-inline: calc(var(--fl-space) * 2.5) calc(var(--fl-space) * 3);
  border: 1px solid var(--fl-border);
  border-radius: 999px;
  background: var(--fl-bg);
  box-shadow: 0 1px 2px rgba(28, 27, 24, 0.08);
}
.fl-toolbar-wrap[data-size="mark"] .fl-tool-brand:hover,
.fl-toolbar-wrap[data-size="mark"] .fl-tool-brand[aria-expanded="true"] {
  border-color: var(--fl-control);
}
/* Beside the chart the mark alone keeps the strip's width: an icon in the strip, not a pill. */
.fl-toolbar-wrap[data-size="mark"] .fl-toolbar[aria-orientation="vertical"] .fl-tool-brand {
  padding-inline: var(--fl-tool-pad);
  border: 0;
  border-radius: var(--fl-tool-radius);
  background: transparent;
  box-shadow: none;
}
.fl-toolbar-wrap[data-size="mark"] .fl-toolbar-answer {
  border: 1px solid var(--fl-border);
  border-radius: calc(var(--fl-radius) * 1.5);
  background: var(--fl-bg);
}
/* Opened from the mark (visibility "compact"): the mark keeps its pill shape, pressed. */
:host([data-visibility="compact"]) .fl-tool-brand[aria-expanded="true"] {
  background: var(--fl-tool-hover);
}

/* Variants. quiet (default): a hairline frame and plain items. outlined: no frame, each item
   outlined. filled: a tinted band. */
:host([data-variant="outlined"][data-mode="row"]) .fl-toolbar-wrap:not([data-answer="true"]),
:host([data-variant="outlined"][data-mode="target"]) .fl-toolbar-wrap {
  border-color: transparent;
  background: transparent;
}
:host([data-variant="outlined"]) .fl-toolbar {
  gap: calc(var(--fl-space) * 1.5);
}
:host([data-variant="outlined"]) .fl-toolbar:not([aria-orientation="vertical"]) {
  padding-inline: 0;
}
:host([data-variant="outlined"]) .fl-tool:not(.fl-tool-view) {
  border: 1px solid color-mix(in srgb, var(--fl-control) 45%, var(--fl-border));
  background: var(--fl-tb-bg);
}
:host([data-variant="outlined"]) .fl-tool-group {
  border: 1px solid color-mix(in srgb, var(--fl-control) 45%, var(--fl-border));
  border-radius: var(--fl-tool-radius);
  overflow: hidden;
  background: var(--fl-tb-bg);
}
:host([data-variant="outlined"]) .fl-tool-sep {
  display: none;
}
:host([data-variant="outlined"]) .fl-tool:hover,
:host([data-variant="outlined"]) .fl-tool[aria-expanded="true"] {
  border-color: var(--fl-control);
}
:host([data-variant="filled"]) .fl-toolbar-wrap {
  --fl-tb-bg: var(--fusionlens-toolbar-background, var(--fl-subtle));
  --fl-tool-hover: var(--fusionlens-tool-hover-background, var(--fl-bg));
  border-color: transparent;
}
:host([data-variant="filled"]) .fl-toolbar-answer {
  background: var(--fl-bg);
}
:host([data-variant="filled"][data-mode="row"]) .fl-toolbar-answer {
  margin: 0 var(--fl-space) var(--fl-space);
  border-radius: var(--fl-radius);
}
:host([data-variant="filled"]) .fl-tool:hover,
:host([data-variant="filled"]) .fl-tool[aria-expanded="true"] {
  box-shadow: 0 0 0 1px var(--fl-border);
}

/* Shown on hover: out of sight until the pointer is over the subject or the strip, or focus
   is in it. Where there is no hover it is always shown. The row keeps its height. */
@media (hover: hover) {
  :host([data-visibility="hover"]) .fl-toolbar-wrap:not([data-revealed="true"]):not([data-open="true"]):not(:focus-within) .fl-toolbar {
    opacity: 0;
  }
  :host([data-visibility="hover"][data-mode="row"]) .fl-toolbar-wrap:not([data-revealed="true"]):not([data-open="true"]):not([data-answer="true"]):not(:focus-within) {
    border-color: transparent;
    background: transparent;
  }
}

/* Menus and small forms that open from the strip: one flat level, never a menu in a menu */
/* The menu at the pointer catches a click elsewhere with a backdrop; the toolbar listens for it instead. */
.fl-popup-backdrop {
  position: fixed;
  inset: 0;
  z-index: 2;
}
.fl-popup,
.fl-context {
  z-index: 3;
  min-width: 240px;
  max-width: min(360px, calc(100vw - 16px));
  padding: calc(var(--fl-space) * 1.5);
  border: 1px solid var(--fl-border);
  border-radius: calc(var(--fl-radius) * 1.5);
  background: var(--fl-bg);
  color: var(--fl-text);
  box-shadow: var(--fl-shadow);
}
.fl-popup {
  position: absolute;
  top: calc(100% + var(--fl-space));
  left: 0;
}
.fl-popup[data-align="end"] {
  right: 0;
  left: auto;
}
/* In the browser's top layer (the Popover API): above every stacking context of the page and
   outside every clipping box, placed from its button's box through a stylesheet of its own. */
.fl-popup[data-layer="top"],
.fl-popup[data-layer="top"][data-align="end"] {
  position: fixed;
  inset: auto;
  top: var(--fl-pop-y, 0px);
  left: var(--fl-pop-x, 0px);
  margin: 0;
  max-height: var(--fl-pop-max, calc(100vh - 16px));
  overflow: auto;
  overscroll-behavior: contain;
}
/* A floating box never paints outside the top layer: when the browser takes it out (its
   host was moved or removed), it goes, whatever the toolbar thinks. */
.fl-popup[data-layer="top"]:not(:popover-open),
.fl-tip[data-layer="top"]:not(:popover-open),
.fl-note[data-layer="top"]:not(:popover-open) {
  display: none !important;
}
.fl-menu-sep {
  height: 1px;
  margin: var(--fl-space) calc(var(--fl-space) * 2.5);
  background: var(--fl-border);
}

/* The name of an icon, and a short confirmation: ink on paper turned over, small, brief. */
.fl-tip,
.fl-note {
  position: fixed;
  inset: auto;
  z-index: 4;
  max-width: min(280px, calc(100vw - 16px));
  margin: 0;
  padding: 3px calc(var(--fl-space) * 2);
  overflow: hidden;
  border: 0;
  border-radius: var(--fl-radius);
  background: var(--fl-text);
  color: var(--fl-bg);
  font-size: ${TYPE_SCALE.label}em;
  font-weight: 500;
  line-height: 1.45;
  letter-spacing: 0.01em;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.fl-tip {
  top: var(--fl-tip-y, 0px);
  left: var(--fl-tip-x, 0px);
}
.fl-note {
  top: var(--fl-note-y, 0px);
  left: var(--fl-note-x, 0px);
  pointer-events: none;
}
.fl-popup-dialog {
  display: flex;
  flex-direction: column;
  gap: calc(var(--fl-space) * 2.5);
  width: min(340px, calc(100vw - 16px));
  padding: calc(var(--fl-space) * 3.5);
}
.fl-popup-lead {
  overflow-wrap: anywhere;
}
.fl-popup-note {
  margin-top: var(--fl-space);
  padding: calc(var(--fl-space) * 2) calc(var(--fl-space) * 2.5) var(--fl-space);
  border-top: 1px solid var(--fl-border);
  color: var(--fl-muted);
  font-size: ${TYPE_SCALE.small}em;
}
.fl-popup-dialog .fl-popup-note {
  margin: 0;
  padding: calc(var(--fl-space) * 2.5) 0 0;
}
.fl-popup-fields {
  display: grid;
  gap: calc(var(--fl-space) * 2);
}
.fl-choice {
  display: flex;
  flex-wrap: wrap;
  gap: calc(var(--fl-space) * 1.5);
}
.fl-choice-item[aria-pressed="true"] {
  background: var(--fl-text);
  border-color: var(--fl-text);
  color: var(--fl-bg);
}
.fl-menu-list {
  display: flex;
  flex-direction: column;
}
.fl-menu-item {
  appearance: none;
  display: flex;
  align-items: flex-start;
  gap: calc(var(--fl-space) * 2.5);
  width: 100%;
  min-height: 36px;
  padding: calc(var(--fl-space) * 2) calc(var(--fl-space) * 2.5);
  border: 0;
  border-radius: var(--fl-radius);
  background: transparent;
  color: var(--fl-text);
  text-align: start;
  cursor: pointer;
}
.fl-menu-item:hover,
.fl-menu-item:focus-visible {
  background: var(--fl-highlight);
}
.fl-menu-item:focus-visible {
  outline-offset: -2px;
}
.fl-menu-item .fl-icon {
  margin-top: 1px;
  color: var(--fl-muted);
}
.fl-menu-text {
  display: flex;
  flex-direction: column;
  gap: 1px;
  min-width: 0;
}
.fl-menu-label {
  font-size: ${TYPE_SCALE.small}em;
  font-weight: 500;
  overflow-wrap: anywhere;
}
.fl-menu-detail {
  color: var(--fl-muted);
  font-size: ${TYPE_SCALE.small}em;
  overflow-wrap: anywhere;
}
.fl-menu-item[aria-disabled="true"] {
  cursor: not-allowed;
}
.fl-menu-item[aria-disabled="true"] .fl-menu-label {
  color: var(--fl-muted);
  font-weight: 400;
}
.fl-menu-item[aria-current="true"] {
  box-shadow: inset 2px 0 0 var(--fl-accent);
}
.fl-menu-item[aria-checked="true"] .fl-icon {
  fill: var(--fl-accent);
  stroke: var(--fl-accent);
}

/* What an answer is, in a word: Checked, Statistic or Estimate. The word carries it; the
   frame repeats it (solid for what Lens worked out exactly, dashed for an estimate). */
.fl-kind-tag {
  display: inline-flex;
  align-items: center;
  padding: 0 calc(var(--fl-space) * 1.5);
  border: 1px solid var(--fl-border);
  border-radius: 999px;
  color: var(--fl-muted);
  font-family: var(--fl-font);
  font-size: ${TYPE_SCALE.label}em;
  font-weight: 600;
  line-height: 1.6;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  white-space: nowrap;
  vertical-align: middle;
}
.fl-kind-tag[data-kind="checked"] {
  border-color: var(--fl-control);
  color: var(--fl-text);
}
.fl-kind-tag[data-kind="estimate"] {
  border-style: dashed;
  border-color: var(--fl-control);
}
.fl-answer-kind {
  display: flex;
  margin-bottom: var(--fl-space);
}
/* A group of items inside a menu (the estimates, in More): no frame of its own. */
.fl-menu-group {
  display: flex;
  flex-direction: column;
}

/* The answer under the strip, and what it rests on */
.fl-toolbar-answer {
  display: flex;
  flex-direction: column;
  gap: calc(var(--fl-space) * 2.5);
  padding: calc(var(--fl-space) * 3.5) calc(var(--fl-space) * 3) calc(var(--fl-space) * 3.5);
  border-top: 1px solid var(--fl-border);
}
.fl-toolbar-answer:focus-visible {
  outline-offset: -2px;
}
.fl-toolbar-answer .fl-lead {
  font-size: 1.29em;
  line-height: 1.3;
}
.fl-toolbar-answer[data-expired="true"] .fl-answer-main {
  color: var(--fl-muted);
}
.fl-toolbar-answer[data-expired="true"] .fl-lead {
  text-decoration: line-through;
  text-decoration-thickness: 1px;
}
.fl-toolbar-answer .fl-notice[data-tone="warning"] {
  margin-top: 0;
}
.fl-rests {
  color: var(--fl-muted);
  font-family: var(--fl-font);
  font-size: ${TYPE_SCALE.label}em;
  letter-spacing: 0.01em;
}

/* The source values or the key figures, in the chart's place: a layer the viewer can dismiss */
.fl-layer {
  position: absolute;
  top: var(--fl-layer-y, calc(100% + var(--fl-toolbar-gap)));
  left: var(--fl-layer-x, 0px);
  width: var(--fl-layer-width, 100%);
  z-index: 1;
  height: var(--fl-layer-height, 320px);
  padding: calc(var(--fl-space) * 3);
  /* Beside a strip over the subject's edge, the table starts clear of it. */
  padding-left: calc(var(--fl-space) * 3 + var(--fl-layer-pad-left, 0px));
  padding-right: calc(var(--fl-space) * 3 + var(--fl-layer-pad-right, 0px));
  overflow: auto;
  border: 1px solid var(--fl-border);
  border-radius: calc(var(--fl-radius) * 1.5);
  background: var(--fl-bg);
}
.fl-layer:focus-visible {
  outline-offset: -2px;
}

/* Key figures */
.fl-tile-list {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
  gap: calc(var(--fl-space) * 2.5);
}
.fl-tile {
  appearance: none;
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  align-content: start;
  gap: 2px calc(var(--fl-space) * 2);
  width: 100%;
  height: 100%;
  padding: calc(var(--fl-space) * 3) calc(var(--fl-space) * 3.5);
  border: 1px solid var(--fl-border);
  border-radius: calc(var(--fl-radius) * 1.5);
  background: transparent;
  color: var(--fl-text);
  text-align: start;
  cursor: pointer;
}
.fl-tile:hover {
  border-color: var(--fl-control);
  background: var(--fl-highlight);
}
.fl-tile-label {
  grid-column: 1 / -1;
  font-size: ${TYPE_SCALE.label}em;
  font-weight: 600;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--fl-muted);
  overflow-wrap: anywhere;
}
.fl-tile-value {
  font-size: 1.57em;
  font-weight: 600;
  line-height: 1.2;
  letter-spacing: -0.01em;
  overflow-wrap: anywhere;
}
.fl-tile-direction {
  align-self: center;
  color: var(--fl-muted);
}
.fl-tile-detail {
  grid-column: 1 / -1;
  color: var(--fl-muted);
  font-size: ${TYPE_SCALE.small}em;
  overflow-wrap: anywhere;
}
.fl-view-tools {
  min-width: 0;
}

/* The menu at the pointer */
.fl-context {
  position: fixed;
  top: var(--fl-menu-y, 8px);
  left: var(--fl-menu-x, 8px);
}
.fl-context-head {
  display: flex;
  align-items: center;
  gap: calc(var(--fl-space) * 2);
  padding: var(--fl-space) calc(var(--fl-space) * 2.5) calc(var(--fl-space) * 2);
  font-family: var(--fl-font-display);
  font-size: ${TYPE_SCALE.lead}em;
}

/* The workspace: sources, the open investigation, the review */
.fl-workspace {
  container-type: inline-size;
  display: flex;
  flex-direction: column;
  gap: calc(var(--fl-space) * 6);
  min-height: 100%;
  padding: calc(var(--fl-space) * 6);
  background: var(--fl-bg);
  color: var(--fl-text);
}
.fl-workspace:focus-visible {
  outline-offset: -2px;
}
.fl-ws-head {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  justify-content: space-between;
  gap: var(--fl-space) calc(var(--fl-space) * 6);
  padding-bottom: calc(var(--fl-space) * 4);
  border-bottom: 1px solid var(--fl-border);
}
.fl-ws-title {
  font-family: var(--fl-font-display);
  font-size: ${TYPE_SCALE.display}em;
  font-weight: 400;
  line-height: 1.1;
  letter-spacing: -0.015em;
}
.fl-ws-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  align-items: start;
  gap: calc(var(--fl-space) * 8);
}
.fl-ws-sources,
.fl-ws-main,
.fl-ws-review,
.fl-ws-overview,
.fl-ws-open {
  display: flex;
  flex-direction: column;
  gap: calc(var(--fl-space) * 3);
  min-width: 0;
}
.fl-ws-main:focus-visible {
  outline-offset: 4px;
}
.fl-ws-list {
  display: flex;
  flex-direction: column;
  gap: calc(var(--fl-space) * 2.5);
}
.fl-ws-source {
  display: flex;
  flex-direction: column;
  gap: calc(var(--fl-space) * 2.5);
  padding: calc(var(--fl-space) * 3.5);
  border: 1px solid var(--fl-border);
  border-radius: calc(var(--fl-radius) * 1.5);
}
.fl-ws-source[data-included="true"] {
  box-shadow: inset 3px 0 0 var(--fl-accent);
}
.fl-ws-source[data-active="true"] {
  border-color: var(--fl-text);
}
.fl-ws-source-open {
  appearance: none;
  display: flex;
  flex-direction: column;
  gap: 3px;
  padding: 0;
  border: 0;
  background: transparent;
  color: inherit;
  text-align: start;
  cursor: pointer;
}
.fl-ws-source-open:hover .fl-ws-source-title {
  text-decoration: underline;
  text-underline-offset: 3px;
}
.fl-ws-source-title {
  font-weight: 600;
  overflow-wrap: anywhere;
}
.fl-ws-source-meta {
  color: var(--fl-muted);
  font-size: ${TYPE_SCALE.small}em;
  overflow-wrap: anywhere;
}
.fl-ws-source-finding {
  margin-top: var(--fl-space);
  font-family: var(--fl-font-display);
  font-size: ${TYPE_SCALE.lead}em;
  line-height: 1.35;
  overflow-wrap: anywhere;
}
/* A card carries the opening of the finding; the whole sentence is in the review and the investigation. */
.fl-ws-source-finding[data-kind="finding"] {
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 4;
  line-clamp: 4;
  overflow: hidden;
}
.fl-ws-source-finding[data-kind="note"] {
  font-family: var(--fl-font);
  font-size: ${TYPE_SCALE.small}em;
  color: var(--fl-muted);
}
.fl-ws-include {
  display: inline-flex;
  align-items: center;
  gap: calc(var(--fl-space) * 2);
  min-height: 24px;
  color: var(--fl-muted);
  font-size: ${TYPE_SCALE.small}em;
  cursor: pointer;
}
.fl-ws-include input {
  width: 16px;
  height: 16px;
  accent-color: var(--fl-text);
}
.fl-ws-findings {
  display: flex;
  flex-direction: column;
}
.fl-ws-finding {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: calc(var(--fl-space) * 2);
  padding: calc(var(--fl-space) * 5) 0;
  border-top: 1px solid var(--fl-border);
}
.fl-ws-finding:first-child {
  padding-top: 0;
  border-top: 0;
}
.fl-ws-finding[data-kind="note"] .fl-lead {
  font-family: var(--fl-font);
  font-size: ${TYPE_SCALE.body}em;
  letter-spacing: 0;
  color: var(--fl-muted);
}
.fl-ws-open-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: calc(var(--fl-space) * 3);
  padding-bottom: calc(var(--fl-space) * 3);
  border-bottom: 1px solid var(--fl-border);
}
/* On a page the investigation runs with the page: it does not scroll inside itself. */
.fl-ws-open-body .fl-investigation {
  display: block;
}
.fl-ws-open-body .fl-body {
  padding: 0;
  overflow: visible;
}
.fl-ws-brief {
  max-height: 380px;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}
.fl-panel[data-surface="workspace"] {
  inset: calc(var(--fl-space) * 4);
  width: auto;
  height: auto;
  border: 1px solid var(--fl-border);
  border-radius: calc(var(--fl-radius) * 2);
  overflow: hidden;
}
.fl-panel[data-surface="workspace"] .fl-header {
  padding-bottom: calc(var(--fl-space) * 3);
}
.fl-ws-dialog-body {
  flex: 1 1 auto;
  min-height: 0;
  overflow: auto;
}
@container (min-width: 760px) {
  .fl-ws-grid {
    grid-template-columns: minmax(230px, 300px) minmax(0, 1fr);
  }
  .fl-ws-review {
    grid-column: 2;
  }
}
@container (min-width: 1120px) {
  .fl-ws-grid {
    grid-template-columns: minmax(230px, 290px) minmax(0, 1fr) minmax(260px, 330px);
  }
  .fl-ws-review {
    grid-column: 3;
  }
}

@container (min-width: 560px) {
  .fl-view {
    padding: calc(var(--fl-space) * 6);
  }
  .fl-view .fl-lead {
    font-size: ${TYPE_SCALE.display}em;
    line-height: 1.2;
    letter-spacing: -0.015em;
  }
  .fl-view-answer {
    max-width: 46em;
  }
}

@media (min-width: 641px) {
  .fl-panel[data-surface="modal"] .fl-header,
  .fl-panel[data-surface="modal"] .fl-body {
    padding-inline: calc(var(--fl-space) * 8);
  }
  .fl-panel[data-surface="modal"] .fl-lead {
    font-size: ${TYPE_SCALE.display}em;
    line-height: 1.2;
    letter-spacing: -0.015em;
  }
}

@media (max-width: 640px) {
  .fl-panel[data-surface="workspace"] {
    inset: 0;
    border: 0;
    border-radius: 0;
  }
  .fl-panel:not([data-surface="workspace"]),
  .fl-panel[data-surface="modal"] {
    inset: auto 0 0 0;
    width: auto;
    height: 86vh;
    height: 86dvh;
    max-height: none;
    margin: 0;
    border: 0;
    border-top: 1px solid var(--fl-border);
    border-radius: calc(var(--fl-radius) * 2.5) calc(var(--fl-radius) * 2.5) 0 0;
  }
  .fl-header,
  .fl-body {
    padding-inline: calc(var(--fl-space) * 5);
  }
}

@media (pointer: coarse) {
  .fl-btn,
  .fl-input,
  .fl-select,
  .fl-sort,
  .fl-tab,
  .fl-section-toggle,
  .fl-entry-btn,
  .fl-tool,
  .fl-menu-item,
  .fl-ws-include,
  .fl-ask-row .fl-btn {
    min-height: 44px;
  }
  .fl-btn,
  .fl-entry-btn,
  .fl-tool {
    min-width: 44px;
  }
  .fl-tool {
    justify-content: center;
  }
  .fl-input,
  .fl-select {
    font-size: max(16px, 1em);
  }
  .fl-rows-active tbody th,
  .fl-rows-active tbody td {
    height: 44px;
    vertical-align: middle;
  }
}

@media (prefers-reduced-motion: no-preference) {
  .fl-panel {
    animation: fl-panel-in ${MOTION.enter} ${MOTION.ease};
  }
  .fl-panel[data-surface="modal"] {
    animation-name: fl-sheet-in;
  }
  .fl-backdrop {
    animation: fl-fade-in ${MOTION.enter} ${MOTION.ease};
  }
  .fl-tip,
  .fl-note {
    animation: fl-fade-in ${MOTION.quick} ${MOTION.ease};
  }
  @keyframes fl-fade-in {
    from {
      opacity: 0;
    }
    to {
      opacity: 1;
    }
  }
  @keyframes fl-sheet-in {
    from {
      transform: translateY(24px);
    }
    to {
      transform: none;
    }
  }
  .fl-btn,
  .fl-tab,
  .fl-check,
  .fl-tool,
  .fl-menu-item,
  .fl-tile,
  .fl-entry-btn,
  .fl-entry-actions {
    transition: opacity ${MOTION.quick} ${MOTION.ease}, background-color ${MOTION.quick} ${MOTION.ease}, border-color ${MOTION.quick} ${MOTION.ease}, color ${MOTION.quick} ${MOTION.ease};
  }
  .fl-disclosure::after {
    transition: transform ${MOTION.quick} ${MOTION.ease};
  }
  /* The surface slides a short way and never fades: content is readable from the first
     frame, also where animation is paused (a background tab). */
  @keyframes fl-panel-in {
    from {
      transform: translateX(24px);
    }
    to {
      transform: none;
    }
  }
}
@media (prefers-reduced-motion: no-preference) and (max-width: 640px) {
  .fl-panel {
    animation-name: fl-sheet-in;
  }
}
@media (prefers-reduced-motion: reduce) {
  .fl-root *,
  .fl-root *::before,
  .fl-root *::after {
    animation: none !important;
    transition: none !important;
    scroll-behavior: auto !important;
  }
}

@media (forced-colors: active) {
  .fl-panel,
  .fl-view {
    border: 1px solid CanvasText;
  }
  .fl-btn[aria-disabled="true"],
  .fl-input[aria-disabled="true"] {
    border-color: GrayText;
    color: GrayText;
  }
  .fl-mark::after,
  .fl-check[aria-current="true"] .fl-check-go {
    background: Highlight;
  }
  .fl-tab[aria-pressed="true"] {
    border-bottom-color: Highlight;
  }
  .fl-tool-view[aria-pressed="true"],
  .fl-menu-item[aria-current="true"] {
    outline: 2px solid Highlight;
    outline-offset: -2px;
  }
  .fl-popup,
  .fl-context,
  .fl-layer,
  .fl-toolbar-wrap,
  .fl-tip,
  .fl-note {
    border: 1px solid CanvasText;
  }
  .fl-rows-active tbody tr:hover,
  .fl-rows-active tbody tr:focus {
    outline: 2px solid Highlight;
    outline-offset: -2px;
  }
}
`;

const sheets = new WeakMap<Document, CSSStyleSheet>();

function pageNonce(doc: Document): string {
  const tagged = doc.querySelector<HTMLElement>('style[nonce], link[rel~="stylesheet"][nonce], script[nonce]');
  return tagged ? tagged.nonce || tagged.getAttribute('nonce') || '' : '';
}

/**
 * Put the Lens stylesheet into a shadow root. One constructable sheet is shared by every
 * root in a document; where constructable sheets are missing, each root gets a `<style>`
 * element, carrying the page's CSP nonce when one is in use.
 */
export function adoptStyles(root: ShadowRoot, doc: Document): void {
  const view = doc.defaultView;
  try {
    if (view && 'adoptedStyleSheets' in root && typeof view.CSSStyleSheet === 'function') {
      let sheet = sheets.get(doc);
      if (!sheet) {
        sheet = new view.CSSStyleSheet();
        sheet.replaceSync(LENS_CSS);
        sheets.set(doc, sheet);
      }
      root.adoptedStyleSheets = [...root.adoptedStyleSheets, sheet];
      return;
    }
  } catch {
    // Fall through to a style element.
  }
  const style = doc.createElement('style');
  const nonce = pageNonce(doc);
  if (nonce) style.setAttribute('nonce', nonce);
  style.textContent = LENS_CSS;
  root.append(style);
}
