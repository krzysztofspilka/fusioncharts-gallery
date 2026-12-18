/**
 * Test helpers: put a table on the jsdom page and take it off again.
 * Markup is parsed with DOMParser and adopted into the test document.
 */

/** Characters that are easy to lose in source code. */
export const NBSP = String.fromCharCode(0xa0);
export const NARROW_NBSP = String.fromCharCode(0x202f);
export const MINUS = String.fromCharCode(0x2212);
export const EURO = String.fromCharCode(0x20ac);
export const POUND = String.fromCharCode(0xa3);

const mounted: Element[] = [];

/** Parses the markup and appends its first element to the page. `lang` sets the page language. */
export function mount<T extends HTMLElement = HTMLElement>(html: string, lang?: string): T {
  const parsed = new DOMParser().parseFromString(`<!doctype html><html><body>${html}</body></html>`, 'text/html');
  const first = parsed.body.firstElementChild;
  if (!first) throw new Error('mount() needs markup with one root element');
  const element = document.adoptNode(first) as T;
  document.body.appendChild(element);
  mounted.push(element);
  if (lang === undefined) document.documentElement.removeAttribute('lang');
  else document.documentElement.setAttribute('lang', lang);
  return element;
}

/** The table inside a mounted wrapper, or the mounted element itself. */
export function mountTable(html: string, lang?: string): HTMLElement {
  const root = mount(html, lang);
  return root.matches('table, [role="table"], [role="grid"]') ? root : (root.querySelector('table, [role="table"], [role="grid"]') as HTMLElement);
}

export function unmountAll(): void {
  for (const element of mounted.splice(0)) element.remove();
  document.documentElement.removeAttribute('lang');
  document.getSelection()?.removeAllRanges();
}

/** A table from a header and rows of cell text; cells are created as text, never as markup. */
export function buildTable(headers: readonly string[], rows: readonly (readonly string[])[], lang?: string): HTMLTableElement {
  const table = document.createElement('table');
  const head = table.createTHead().insertRow();
  for (const header of headers) {
    const cell = document.createElement('th');
    cell.textContent = header;
    head.appendChild(cell);
  }
  const body = table.createTBody();
  for (const row of rows) {
    const line = body.insertRow();
    for (const text of row) line.insertCell().textContent = text;
  }
  document.body.appendChild(table);
  mounted.push(table);
  if (lang === undefined) document.documentElement.removeAttribute('lang');
  else document.documentElement.setAttribute('lang', lang);
  return table;
}

/** One column of values under a header, read back through readTable in tests. */
export function columnTable(header: string, values: readonly string[], lang?: string): HTMLTableElement {
  return buildTable(['Item', header], values.map((value, index) => [`row ${index + 1}`, value]), lang);
}
