/**
 * The look of a statistic or an estimate in Lens's own surfaces: the label beside the
 * sentence, the mini chart's room, the evidence. Everything else (type, colours, buttons,
 * tables, the kind tag itself) comes from the Lens stylesheet; this sheet only adds what an
 * estimate has and a checked answer does not. One constructable sheet per document, or a
 * nonce'd style element, as for every Lens sheet: no style attributes anywhere.
 */
export const ESTIMATE_CSS = `
.fl-estimate[hidden], .fl-view-estimate[hidden] {
  display: none;
}
.fl-estimate-tagline {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: calc(var(--fl-space) * 2);
  color: var(--fl-muted);
  font-size: 0.857em;
}
.fl-estimate-method {
  font-weight: 600;
  color: var(--fl-text);
}
.fl-estimate[data-kind="estimate"] .fl-lead {
  font-style: normal;
}
.fl-estimate[data-status="needs-input"] .fl-lead,
.fl-estimate[data-status="ineligible"] .fl-lead,
.fl-estimate[data-status="blocked"] .fl-lead,
.fl-view-estimate[data-status="needs-input"] .fl-lead,
.fl-view-estimate[data-status="ineligible"] .fl-lead,
.fl-view-estimate[data-status="blocked"] .fl-lead {
  font-size: 1.143em;
  line-height: 1.4;
  letter-spacing: 0;
}
.fl-estimate[data-expired="true"] .fl-answer-main,
.fl-view-estimate[data-expired="true"] .fl-answer-main {
  color: var(--fl-muted);
}
.fl-estimate[data-expired="true"] .fl-lead,
.fl-view-estimate[data-expired="true"] .fl-lead {
  text-decoration: line-through;
  text-decoration-thickness: 1px;
}
.fl-estimate-figure {
  display: flex;
  flex-direction: column;
  gap: var(--fl-space);
  margin: calc(var(--fl-space) * 2) 0;
}
.fl-estimate-chart {
  position: relative;
  width: 100%;
  height: 200px;
  border-top: 1px dashed var(--fl-border);
  padding-top: calc(var(--fl-space) * 2);
}
.fl-estimate-chart[hidden] {
  display: none;
}
.fl-estimate-key {
  color: var(--fl-muted);
  font-size: 0.786em;
  line-height: 1.5;
}
.fl-estimate-choices {
  display: flex;
  flex-wrap: wrap;
  gap: calc(var(--fl-space) * 1.5);
}
.fl-estimate-evidence {
  display: flex;
  flex-direction: column;
  gap: calc(var(--fl-space) * 3);
}
.fl-estimate-evidence[hidden] {
  display: none;
}
.fl-view-estimate {
  display: flex;
  flex-direction: column;
  gap: calc(var(--fl-space) * 2);
}
@media (forced-colors: active) {
  .fl-estimate-chart {
    border-top-color: CanvasText;
  }
}
`;

const sheets = new WeakMap<Document, CSSStyleSheet>();
const adopted = new WeakSet<ShadowRoot>();

/** Put the estimate sheet into the shadow root `node` lives in, once. Outside a shadow root it does nothing. */
export function adoptEstimateStyles(node: Node, doc: Document): void {
  const root = node.getRootNode();
  // A shadow root is the one document fragment with a host.
  if (root.nodeType !== 11 || !('host' in root)) return;
  const shadow = root as ShadowRoot;
  if (adopted.has(shadow)) return;
  adopted.add(shadow);
  const view = doc.defaultView;
  try {
    if (view && 'adoptedStyleSheets' in shadow && typeof view.CSSStyleSheet === 'function') {
      let sheet = sheets.get(doc);
      if (!sheet) {
        sheet = new view.CSSStyleSheet();
        sheet.replaceSync(ESTIMATE_CSS);
        sheets.set(doc, sheet);
      }
      shadow.adoptedStyleSheets = [...shadow.adoptedStyleSheets, sheet];
      return;
    }
  } catch {
    // Fall through to a style element.
  }
  const style = doc.createElement('style');
  const tagged = doc.querySelector<HTMLElement>('style[nonce], link[rel~="stylesheet"][nonce], script[nonce]');
  const nonce = tagged ? tagged.nonce || tagged.getAttribute('nonce') || '' : '';
  if (nonce) style.setAttribute('nonce', nonce);
  style.textContent = ESTIMATE_CSS;
  shadow.append(style);
}
