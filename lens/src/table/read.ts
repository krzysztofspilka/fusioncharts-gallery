/**
 * readTable: a table the host already renders, as flat rows.
 *
 * Read-only. The host table is never modified: no attributes, no classes, no listeners,
 * no reordering. Only what is rendered is read: hidden rows and hidden columns are left
 * out, and <tfoot> rows are not data. Markup inside cells is never interpreted.
 *
 * A column of formatted numbers is converted only as a whole and only when its format is
 * unambiguous (see numbers.ts). A column that is declined stays text and is marked as
 * text, so nothing downstream reads "1.234" as a number the adapter would not vouch for.
 */
import { isCanonicalNumericString } from '../core/decimal';
import { MAX_FIELDS } from '../core/limits';
import type { Diagnostic, FieldHint, ReadTableFn, Row, TableReading } from '../types';
import type { CellContent } from './dom';
import {
  attribute,
  collapse,
  contentOf,
  isAriaHidden,
  isChecked,
  isCheckbox,
  isElement,
  isSwitchedOff,
  plainText,
  tagOf,
} from './dom';
import type { TableLayout } from './layout';
import { readLayout, statedRowCount, statedRowIndex } from './layout';
import type { Declined, NumberConvention } from './numbers';
import { conventionFor, decideColumn, showsValue } from './numbers';

const FALLBACK_TITLE = 'Table';

function unsupported(title: string, code: string, reason: string, severity: Diagnostic['severity'] = 'info'): TableReading {
  return {
    supported: false,
    reason,
    title,
    fields: [],
    rows: [],
    positions: [],
    hints: {},
    selected: [],
    total: null,
    diagnostics: [{ code, severity, message: reason }],
  };
}

// ─── Title and language ──────────────────────────────────────────────────────

function titleOf(table: Element): string {
  try {
    for (let child = table.firstElementChild; child; child = child.nextElementSibling) {
      if (tagOf(child) === 'CAPTION') {
        const caption = plainText(child);
        if (caption !== '') return caption;
      }
    }
    const labelledBy = attribute(table, 'aria-labelledby');
    if (labelledBy) {
      const parts: string[] = [];
      for (const id of labelledBy.split(/\s+/)) {
        const element = id === '' ? null : table.ownerDocument.getElementById(id);
        if (element) parts.push(plainText(element));
      }
      const label = collapse(parts.join(' '));
      if (label !== '') return label;
    }
    const label = collapse(attribute(table, 'aria-label') ?? '');
    if (label !== '') return label;
  } catch {
    // An unreadable label is no label.
  }
  return FALLBACK_TITLE;
}

/** The language the table's content is written in: its own or an ancestor's `lang`, else the page's. */
function languageOf(table: Element): string | null {
  const holder = table.closest('[lang]');
  const own = collapse(holder ? (attribute(holder, 'lang') ?? '') : '');
  if (own !== '') return own;
  const page = collapse(attribute(table.ownerDocument.documentElement, 'lang') ?? '');
  return page === '' ? null : page;
}

// ─── Cells ───────────────────────────────────────────────────────────────────

interface CellData {
  /** The value as read: a machine-readable value when the page gives one, else the visible text. */
  value: string | null;
  machine: boolean;
  /** What the cell shows, outside buttons and form controls. */
  text: string;
  buttons: number;
  checkboxes: number;
  otherControls: number;
}

const UNREADABLE: CellData = { value: null, machine: false, text: '', buttons: 0, checkboxes: 0, otherControls: 0 };

function readCell(cell: Element): CellData {
  const content: CellContent = contentOf(cell);
  const base = { text: content.text, buttons: content.buttons, checkboxes: content.checkboxes, otherControls: content.otherControls };
  const stated = attribute(cell, 'data-value') ?? attribute(cell, 'data-sort-value');
  if (stated !== null) return { ...base, value: collapse(stated) || null, machine: true };
  // A single <data value> or <time datetime> that accounts for everything the cell shows.
  if (content.machine.length === 1 && content.machine[0].text === content.text) {
    return { ...base, value: collapse(content.machine[0].value) || null, machine: true };
  }
  return { ...base, value: content.text || null, machine: false };
}

// ─── Columns ─────────────────────────────────────────────────────────────────

interface Column {
  /** Index among the header cells. */
  index: number;
  /** One-based position among the displayed columns, as the viewer counts them. */
  position: number;
  /** The header text as written, whitespace collapsed. May be empty. */
  header: string;
  /** A header that holds only a checkbox: a selection column, not data. */
  control: boolean;
}

function readColumns(layout: TableLayout, hiddenCell: (cell: Element) => boolean): Column[] {
  const columns: Column[] = [];
  let position = 0;
  layout.headerCells.forEach((cell, index) => {
    if (hiddenCell(cell)) return;
    position += 1;
    const content = contentOf(cell, { skipAriaHidden: true });
    const header = content.text || collapse(attribute(cell, 'aria-label') ?? '') || collapse(attribute(cell, 'abbr') ?? '');
    const control = content.text === '' && content.checkboxes > 0 && content.buttons === 0 && content.otherControls === 0;
    columns.push({ index, position, header, control });
  });
  return columns;
}

/** A column that holds controls, not data: nothing but buttons, or unlabeled and nothing but controls. */
function holdsOnlyControls(column: Column, cells: readonly CellData[]): boolean {
  if (cells.length === 0) return false;
  if (cells.some((cell) => cell.value !== null || cell.otherControls > 0)) return false;
  const buttons = cells.some((cell) => cell.buttons > 0);
  const checkboxes = cells.some((cell) => cell.checkboxes > 0);
  if (buttons && !checkboxes) return true;
  return column.header === '' && (buttons || checkboxes);
}

function fieldNames(columns: readonly Column[]): string[] {
  const used = new Set<string>();
  return columns.map((column) => {
    let base = column.header === '' ? `Column ${column.position}` : column.header;
    // A header must never be able to reach an object's prototype through a field name.
    if (base === '__proto__') base = `Column ${column.position}`;
    let name = base;
    for (let suffix = 2; used.has(name); suffix += 1) name = `${base} ${suffix}`;
    used.add(name);
    return name;
  });
}

interface ColumnOutcome {
  values: (string | null)[];
  hint: FieldHint;
  declined?: Declined;
}

function unitHint(currency: string | null, percent: boolean): FieldHint {
  if (percent) return { type: 'number', unit: '%', percentScale: 'percent' };
  if (currency !== null) return { type: 'number', unit: currency };
  return {};
}

function decideValues(cells: readonly CellData[], convention: NumberConvention | null): ColumnOutcome {
  const values = cells.map((cell) => cell.value);
  const textAt: number[] = [];
  const machineAt: number[] = [];
  cells.forEach((cell, index) => {
    if (cell.value === null) return;
    (cell.machine ? machineAt : textAt).push(index);
  });

  if (textAt.length === 0) {
    // The page states every value. The cells may still show the unit those values are in.
    if (machineAt.length === 0 || machineAt.some((index) => cells[index].text === '')) return { values, hint: {} };
    const shown = decideColumn(machineAt.map((index) => cells[index].text), convention);
    if (shown.kind !== 'number' || (shown.currency === null && !shown.percent)) return { values, hint: {} };
    const agrees = (scale: number): boolean =>
      machineAt.every((index, at) => showsValue(cells[index].value ?? '', shown.parsed[at], scale));
    if (agrees(1)) return { values, hint: unitHint(shown.currency, shown.percent) };
    if (shown.percent && agrees(100)) return { values, hint: { type: 'number', unit: '%', percentScale: 'fraction' } };
    return { values, hint: {} };
  }

  const decision = decideColumn(textAt.map((index) => cells[index].value ?? ''), convention);
  if (decision.kind === 'text') return { values, hint: {} };
  if (decision.kind === 'declined') return { values, hint: { type: 'string' }, declined: decision.why };
  // Values the page states must be plain numbers too, or the column is not one kind of thing.
  if (machineAt.some((index) => !isCanonicalNumericString(cells[index].value ?? ''))) {
    return { values, hint: { type: 'string' }, declined: 'mixed' };
  }
  textAt.forEach((index, at) => {
    values[index] = decision.canonical[at];
  });
  const hint = unitHint(decision.currency, decision.percent);
  if (decision.formatted) hint.type = 'number';
  return { values, hint };
}

function declinedDiagnostic(field: string, why: Declined, language: string | null): Diagnostic {
  const column = `Column "${field}"`;
  const fix = 'Put the plain number in a data-value attribute on each cell to have it read as a number.';
  switch (why) {
    case 'ambiguous':
      return {
        code: 'table-column-ambiguous',
        severity: 'warning',
        field,
        message: `${column} holds numbers that can be read two ways (a separator followed by three digits is either a decimal or a thousands separator), so the whole column was left as text. ${fix}`,
      };
    case 'other-format':
      return {
        code: 'table-column-other-format',
        severity: 'warning',
        field,
        message: `${column} holds numbers that do not follow the number format of the page language${language ? ` (${language})` : ''}, so the whole column was left as text. ${fix}`,
      };
    case 'inconsistent-unit':
      return {
        code: 'table-column-unit-inconsistent',
        severity: 'info',
        field,
        message: `${column} mixes values with and without a currency or percent sign, or uses more than one currency, so the whole column was left as text.`,
      };
    default:
      return {
        code: 'table-column-mixed',
        severity: 'info',
        field,
        message: `${column} holds some values that read as numbers and some that do not, so the whole column was left as text.`,
      };
  }
}

// ─── Selection ───────────────────────────────────────────────────────────────

function isAriaSelected(element: Element): boolean {
  return (attribute(element, 'aria-selected') ?? '').trim().toLowerCase() === 'true';
}

function firstCheckbox(cell: Element): Element | null {
  for (const candidate of Array.from(cell.querySelectorAll('input, [role="checkbox"], [role="switch"]'))) {
    if (isCheckbox(candidate)) return candidate;
  }
  return null;
}

function markedSelected(row: Element, cells: readonly Element[]): boolean {
  if (isAriaSelected(row) || cells.some(isAriaSelected)) return true;
  const first = cells[0];
  const checkbox = first ? firstCheckbox(first) : null;
  return checkbox !== null && isChecked(checkbox);
}

/** Rows that the document's text selection touches. */
function textSelected(table: Element, rows: readonly Element[]): Set<number> {
  const selected = new Set<number>();
  try {
    const selection = table.ownerDocument.getSelection?.();
    if (!selection || selection.isCollapsed) return selected;
    for (let at = 0; at < selection.rangeCount; at += 1) {
      const range = selection.getRangeAt(at);
      if (range.collapsed || !range.intersectsNode(table)) continue;
      rows.forEach((row, index) => {
        if (!selected.has(index) && range.intersectsNode(row)) selected.add(index);
      });
    }
  } catch {
    // No readable selection is no selection.
  }
  return selected;
}

// ─── readTable ───────────────────────────────────────────────────────────────

function read(table: unknown): TableReading {
  if (!isElement(table)) {
    return unsupported(FALLBACK_TITLE, 'table-not-a-table', 'This is not a table element.', 'warning');
  }
  const title = titleOf(table);
  const shape = readLayout(table);
  if (!shape.ok) return unsupported(title, shape.code, shape.reason);
  const layout = shape.layout;
  const columnCount = layout.headerCells.length;

  // Row groups are few and rows are many: remember what each group answered.
  const groupHidden = new Map<Element, boolean>();
  const hiddenInTable = (element: Element): boolean => {
    if (isSwitchedOff(element) || isAriaHidden(element)) return true;
    const parent = element.parentElement;
    if (!parent || parent === table) return false;
    let answer = groupHidden.get(parent);
    if (answer === undefined) {
      answer = hiddenInTable(parent);
      groupHidden.set(parent, answer);
    }
    return answer;
  };

  for (const cell of layout.headerCells) {
    const span = layout.spans(cell);
    if (span) {
      return unsupported(title, 'table-spanning-cells', `A header cell uses ${span}. A table with cells that span columns or rows cannot be read as flat rows.`);
    }
  }

  // Decided from the header row alone, before any body cell is read.
  let columns = readColumns(layout, hiddenInTable).filter((column) => !column.control);
  if (columns.length > MAX_FIELDS) {
    return unsupported(
      title,
      'table-too-many-columns',
      `The table has ${columns.length} columns, more than the ${MAX_FIELDS} FusionLens reads. Hide the columns that are not needed, or pass the rows with fewer fields.`,
    );
  }
  const diagnostics: Diagnostic[] = [];

  // Body rows: only the rendered ones, and only the columns that are displayed.
  const rowElements: Element[] = [];
  const domPositions: number[] = [];
  const rowCells: CellData[][] = [];
  const marked: boolean[] = [];
  let unreadable = 0;
  for (let at = 0; at < layout.bodyRows.length; at += 1) {
    const row = layout.bodyRows[at];
    if (hiddenInTable(row)) continue;
    const cells = layout.cellsOf(row);
    if (cells.length !== columnCount) {
      return unsupported(
        title,
        'table-ragged-row',
        `Row ${at + 1} has ${cells.length} cells but the header has ${columnCount}. Rows that do not line up with the header cannot be read without guessing.`,
      );
    }
    if (layout.kind === 'native' && columnCount > 1 && cells.every((cell) => tagOf(cell) === 'TH')) {
      return unsupported(title, 'table-header-rows', `Row ${at + 1} is a second header row. Only a table with one header row can be read.`);
    }
    for (const cell of cells) {
      const span = layout.spans(cell);
      if (span) {
        return unsupported(title, 'table-spanning-cells', `A cell in row ${at + 1} uses ${span}. A table with cells that span columns or rows cannot be read as flat rows.`);
      }
    }
    const data: CellData[] = columns.map((column) => {
      try {
        return readCell(cells[column.index]);
      } catch {
        unreadable += 1;
        return UNREADABLE;
      }
    });
    rowElements.push(row);
    domPositions.push(at + 1);
    rowCells.push(data);
    let isMarked = false;
    try {
      isMarked = markedSelected(row, cells);
    } catch {
      isMarked = false;
    }
    marked.push(isMarked);
  }

  // Columns of buttons and unlabeled checkboxes are controls, not data.
  const keep = columns.map((column, at) => !holdsOnlyControls(column, rowCells.map((cells) => cells[at])));
  columns = columns.filter((_, at) => keep[at]);
  if (columns.length === 0) {
    return unsupported(title, 'table-no-columns', 'The table has no displayed data columns to read.');
  }
  const kept = rowCells.map((cells) => cells.filter((_, at) => keep[at]));

  const fields = fieldNames(columns);
  const language = languageOf(table);
  const convention = language === null ? null : conventionFor(language);
  const hints: Record<string, FieldHint> = {};
  const columnValues: (string | null)[][] = [];
  columns.forEach((column, at) => {
    const field = fields[at];
    const outcome = decideValues(kept.map((cells) => cells[at]), convention);
    columnValues.push(outcome.values);
    hints[field] = column.header === '' ? outcome.hint : { label: column.header, ...outcome.hint };
    if (outcome.declined) diagnostics.push(declinedDiagnostic(field, outcome.declined, language));
  });

  const rows: Row[] = kept.map((_, rowAt) => {
    const row: Record<string, unknown> = {};
    fields.forEach((field, at) => {
      row[field] = columnValues[at][rowAt];
    });
    return row;
  });

  // Positions: the grid's own numbering when every rendered row states one, else the order on the page.
  const stated = rowElements.map(statedRowIndex);
  const usable = stated.length > 0 && stated.every((index, at) => index !== null && index >= 2 && (at === 0 || index > (stated[at - 1] ?? 0)));
  const positions = usable ? stated.map((index) => (index ?? 0) - 1) : domPositions;

  const selectedByText = textSelected(table, rowElements);
  const selected: number[] = [];
  marked.forEach((isMarked, index) => {
    if (isMarked || selectedByText.has(index)) selected.push(index);
  });

  let total: number | null = null;
  const count = statedRowCount(table);
  if (count !== null && count >= 1) {
    const dataRows = count - 1;
    if (dataRows >= rows.length) {
      total = dataRows;
    } else {
      diagnostics.push({
        code: 'table-rowcount-inconsistent',
        severity: 'warning',
        message: `The table states aria-rowcount="${count}" but ${rows.length} data rows are rendered, so its stated total was not used.`,
      });
    }
  }

  if (unreadable > 0) {
    diagnostics.push({
      code: 'table-cells-unreadable',
      severity: 'warning',
      message: `${unreadable} cells could not be read and were treated as empty.`,
    });
  }

  return { supported: true, title, fields, rows, positions, hints, selected, total, diagnostics };
}

export const readTable: ReadTableFn = (table) => {
  try {
    return read(table);
  } catch {
    return unsupported(FALLBACK_TITLE, 'table-unreadable', 'The table could not be read.', 'warning');
  }
};
