/**
 * The shape of a table: which row is the header and which rows are data.
 *
 * Two shapes are read: a native <table>, and an element with role "table" or "grid"
 * whose rows and cells carry the matching ARIA roles. Anything that would need a layout
 * to be guessed (spanning cells, several header rows, nested tables, no header) is
 * refused with a reason that names the feature.
 *
 * Nothing here reads a body cell. The row limit is checked from a count alone, so an
 * oversized table is refused before any of its cells is touched. (The column limit is
 * checked by the reader, from the header row, also before any body cell.)
 */
import { MAX_ROWS } from '../core/limits';
import { integerAttribute, isHiddenWithin, isNotDisplayed, roleOf, tagOf } from './dom';

export interface TableLayout {
  kind: 'native' | 'aria';
  /** Every cell of the one header row, displayed or not, in column order. */
  headerCells: Element[];
  /** Data rows in document order: not the header row, not footer rows. Hidden rows included. */
  bodyRows: Element[];
  cellsOf(row: Element): Element[];
  /** The attribute that makes the cell span more than one column or row, or null. */
  spans(cell: Element): string | null;
}

export type LayoutResult = { ok: true; layout: TableLayout } | { ok: false; code: string; reason: string };

function refuse(code: string, reason: string): LayoutResult {
  return { ok: false, code, reason };
}

const NESTED = 'table, [role="table"], [role="grid"], [role="treegrid"]';
const ARIA_CELLS = '[role="cell"], [role="gridcell"], [role="rowheader"], [role="columnheader"]';

function childrenWithTag(parent: Element, ...tags: string[]): Element[] {
  const found: Element[] = [];
  for (let child = parent.firstElementChild; child; child = child.nextElementSibling) {
    if (tags.includes(tagOf(child))) found.push(child);
  }
  return found;
}

function nativeCells(row: Element): Element[] {
  return childrenWithTag(row, 'TD', 'TH');
}

function nativeSpans(cell: Element): string | null {
  const columns = integerAttribute(cell, 'colspan');
  if (columns !== null && columns !== 1) return 'colspan';
  const rows = integerAttribute(cell, 'rowspan');
  if (rows !== null && rows !== 1) return 'rowspan';
  return null;
}

function ariaCells(row: Element): Element[] {
  return Array.from(row.querySelectorAll(ARIA_CELLS));
}

function ariaSpans(cell: Element): string | null {
  const columns = integerAttribute(cell, 'aria-colspan');
  if (columns !== null && columns !== 1) return 'aria-colspan';
  const rows = integerAttribute(cell, 'aria-rowspan');
  if (rows !== null && rows !== 1) return 'aria-rowspan';
  // A native cell inside an ARIA grid can still span.
  return nativeSpans(cell);
}

function tooManyRows(count: number): LayoutResult {
  return refuse(
    'table-too-many-rows',
    `The table has ${count} rows, more than the ${MAX_ROWS.toLocaleString('en-US')} FusionLens reads from a page. Filter the table, or pass a smaller set of rows.`,
  );
}


function readNative(table: Element): LayoutResult {
  const role = roleOf(table);
  if (role === 'presentation' || role === 'none') {
    return refuse('table-layout-only', `The table has role="${role}", which marks it as layout rather than data.`);
  }
  if (role === 'treegrid') {
    return refuse('table-treegrid', 'The table has role="treegrid". Hierarchical rows cannot be read as flat rows.');
  }

  const headRows: Element[] = [];
  let bodyRows: Element[] = [];
  for (let child = table.firstElementChild; child; child = child.nextElementSibling) {
    const tag = tagOf(child);
    if (tag === 'THEAD') headRows.push(...childrenWithTag(child, 'TR'));
    else if (tag === 'TBODY') bodyRows.push(...childrenWithTag(child, 'TR'));
    else if (tag === 'TR') bodyRows.push(child);
    // <tfoot> holds totals and notes, not data rows.
  }
  if (bodyRows.length > MAX_ROWS + 1) return tooManyRows(bodyRows.length);

  let header: Element;
  if (headRows.length > 0) {
    const displayed = headRows.filter((row) => !isHiddenWithin(row, table));
    if (displayed.length === 0) return refuse('table-header-hidden', 'The header row of the table is hidden, so its columns cannot be named.');
    if (displayed.length > 1) {
      return refuse('table-header-rows', `The table has ${displayed.length} header rows. Only a table with one header row can be read.`);
    }
    header = displayed[0];
  } else {
    const first = bodyRows[0];
    const cells = first ? nativeCells(first) : [];
    if (!first || cells.length === 0 || cells.some((cell) => tagOf(cell) !== 'TH')) {
      return refuse('table-no-header', 'The table has no header row (a <thead> row, or a first row of <th> cells), so its columns cannot be named.');
    }
    header = first;
    bodyRows = bodyRows.slice(1);
  }
  if (bodyRows.length > MAX_ROWS) return tooManyRows(bodyRows.length);

  const headerCells = nativeCells(header);
  if (headerCells.length === 0) return refuse('table-no-header', 'The header row of the table has no cells.');

  if (table.querySelector(NESTED)) {
    return refuse('table-nested', 'The table contains another table. Nested tables cannot be read as flat rows.');
  }
  return { ok: true, layout: { kind: 'native', headerCells, bodyRows, cellsOf: nativeCells, spans: nativeSpans } };
}

function readAria(table: Element, role: string): LayoutResult {
  const rows = Array.from(table.querySelectorAll('[role="row"]'));
  if (rows.length > MAX_ROWS + 1) return tooManyRows(rows.length - 1);

  // The header is found from the roles of the first rows only: no data cell is read for it.
  const headerRows: Element[] = [];
  const bodyRows: Element[] = [];
  for (const row of rows) {
    if (row.querySelector('[role="columnheader"]')) headerRows.push(row);
    else bodyRows.push(row);
  }
  if (headerRows.length === 0) {
    return refuse('table-no-header', `The element with role="${role}" has no row of role="columnheader" cells, so its columns cannot be named.`);
  }
  const displayed = headerRows.filter((row) => !isHiddenWithin(row, table));
  if (displayed.length === 0) return refuse('table-header-hidden', 'The header row of the table is hidden, so its columns cannot be named.');
  if (displayed.length > 1) {
    return refuse('table-header-rows', `The table has ${displayed.length} header rows. Only a table with one header row can be read.`);
  }
  if (bodyRows.length > MAX_ROWS) return tooManyRows(bodyRows.length);

  const headerCells = ariaCells(displayed[0]);

  if (table.querySelector(NESTED)) {
    return refuse('table-nested', 'The table contains another table. Nested tables cannot be read as flat rows.');
  }
  return { ok: true, layout: { kind: 'aria', headerCells, bodyRows, cellsOf: ariaCells, spans: ariaSpans } };
}

export function readLayout(table: Element): LayoutResult {
  const role = roleOf(table);
  const native = tagOf(table) === 'TABLE';
  if (!native && role !== 'table' && role !== 'grid') {
    return refuse(
      'table-not-a-table',
      role === 'treegrid'
        ? 'The element has role="treegrid". Hierarchical rows cannot be read as flat rows.'
        : 'The element is not a <table> and does not have role="table" or role="grid".',
    );
  }
  if (isNotDisplayed(table)) {
    return refuse('table-not-displayed', 'The table is not displayed, so it has no rendered rows to read.');
  }
  return native ? readNative(table) : readAria(table, role);
}

/** `aria-rowindex` when the row states a usable one. */
export function statedRowIndex(row: Element): number | null {
  const index = integerAttribute(row, 'aria-rowindex');
  return index !== null && index >= 1 ? index : null;
}

/** `aria-rowcount` when the table states its full size; -1 and anything unusable is "unknown". */
export function statedRowCount(table: Element): number | null {
  const count = integerAttribute(table, 'aria-rowcount');
  return count !== null && count >= 0 ? count : null;
}
