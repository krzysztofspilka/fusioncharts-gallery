/**
 * An EvidenceTable as a real `<table>`: caption, column and row headers, paging in groups
 * of EVIDENCE_PAGE_SIZE, optional column sorting, and optional "active" rows that take
 * focus and report which row the viewer is pointing at.
 */
import type { EvidenceRow, EvidenceTable } from '../types';
import { EVIDENCE_PAGE_SIZE } from '../core/limits';
import { button, el, isUnavailable, reconcile, setAttr, setHidden, setText, setUnavailable } from './dom';
import { SOURCE_COLUMN, sortRows } from './sort';
import type { SortDirection } from './sort';

export interface DataTableOptions {
  doc: Document;
  /** Prefix for element ids. Must be unique inside the shadow root. */
  id: string;
  /** Column headers become buttons that sort the rows. */
  sortable?: boolean;
  /**
   * Rows take keyboard focus (one tab stop, arrow keys move between rows and across
   * pages) and `onActiveChange` fires when the hovered or focused row changes.
   */
  activeRows?: boolean;
  onActiveChange?: () => void;
  pageSize?: number;
  /** The caption names the table for assistive technology only: something beside it already says it on screen. */
  captionHidden?: boolean;
  /**
   * Sorting reads every row. A table with more rows than this keeps its order and shows
   * plain headers, so a large table whose rows are formatted on demand stays fast.
   */
  sortLimit?: number;
}

export interface DataTable {
  readonly element: HTMLElement;
  /** `note` is shown under the caption, inside it. */
  update(table: EvidenceTable, note?: string): void;
  /** Zero-based index of the page on screen. */
  page(): number;
  /** The row under the pointer, if it is still on screen. */
  hoverRow(): EvidenceRow | null;
  /** The row that has keyboard focus. */
  focusRow(): EvidenceRow | null;
  /** Forget the hovered and focused rows, for when the table is hidden. */
  clearActive(): void;
}

interface ColumnView {
  key: string;
  label: string;
  numeric: boolean;
  source: boolean;
}

const EMPTY: EvidenceTable = { caption: '', columns: [], rows: [] };

export function createDataTable(options: DataTableOptions): DataTable {
  const { doc, id } = options;
  const pageSize = Math.max(1, options.pageSize ?? EVIDENCE_PAGE_SIZE);
  const canSort = options.sortable === true;
  const sortLimit = options.sortLimit ?? Number.POSITIVE_INFINITY;
  /** Whether the table on screen is being offered for sorting. */
  let sortable = canSort;
  const activeRows = options.activeRows === true;
  const notify = (): void => options.onActiveChange?.();

  const element = el(doc, 'div', 'fl-table-block');
  const wrap = el(doc, 'div', 'fl-table-wrap');
  const tableEl = el(doc, 'table', activeRows ? 'fl-table fl-rows-active' : 'fl-table');
  const caption = el(doc, 'caption', options.captionHidden === true ? 'fl-sr' : undefined);
  const captionText = el(doc, 'span');
  captionText.id = `${id}-caption`;
  const captionNote = el(doc, 'span', 'fl-caption-note');
  caption.append(captionText, captionNote);
  const headRow = el(doc, 'tr');
  const thead = el(doc, 'thead');
  thead.append(headRow);
  const tbody = el(doc, 'tbody');
  tableEl.append(caption, thead, tbody);
  wrap.append(tableEl);
  if (!activeRows) {
    // No focusable rows: the scroll container itself must be reachable to scroll by keyboard.
    wrap.tabIndex = 0;
    wrap.setAttribute('role', 'region');
    wrap.setAttribute('aria-labelledby', captionText.id);
  }
  const empty = el(doc, 'p', 'fl-muted', 'No rows to show.');
  const hint = el(doc, 'p', 'fl-muted', 'Use the arrow keys to move between rows.');
  const pager = el(doc, 'div', 'fl-pager');
  pager.setAttribute('role', 'group');
  pager.setAttribute('aria-label', 'Table pages');
  const status = el(doc, 'p', 'fl-muted fl-pager-status');
  const previous = button(doc, 'Previous');
  const next = button(doc, 'Next');
  const pagerButtons = el(doc, 'div', 'fl-pager-buttons');
  pagerButtons.append(previous, next);
  pager.append(status, pagerButtons);
  // Page and sort changes the viewer asked for are announced; redraws are not.
  const live = el(doc, 'div', 'fl-sr');
  live.setAttribute('role', 'status');
  live.setAttribute('aria-live', 'polite');
  element.append(wrap, empty, hint, pager, live);

  let model: EvidenceTable = EMPTY;
  let note = '';
  let pageIndex = 0;
  let pageCount = 1;
  let columns: ColumnView[] = [];
  let pageRows: readonly EvidenceRow[] = [];
  let rowHeaderKey: string | null = null;
  let sortKey: string | null = null;
  let sortDirection: SortDirection = 'ascending';
  let hoverId: string | null = null;
  let focusId: string | null = null;
  let rovingId: string | null = null;
  const rowData = new WeakMap<Element, EvidenceRow>();
  /** The last sort result, so turning a page does not sort the whole table again. */
  let sorted: { model: EvidenceTable; key: string; direction: SortDirection; rows: EvidenceRow[] } | null = null;

  const announce = (text: string): void => {
    live.replaceChildren(el(doc, 'span', undefined, text));
  };

  const rowElements = (): HTMLTableRowElement[] => Array.from(tbody.children) as HTMLTableRowElement[];

  const rowOf = (target: EventTarget | null): HTMLTableRowElement | null => {
    const node = target as Element | null;
    if (!node || typeof node.closest !== 'function') return null;
    const row = node.closest('tr');
    return row && row.parentNode === tbody ? row : null;
  };

  const idOf = (row: HTMLTableRowElement | null): string | null => (row ? (rowData.get(row)?.id ?? null) : null);

  const statusText = (): string => {
    const total = model.rows.length;
    const first = pageIndex * pageSize + 1;
    const last = Math.min(total, (pageIndex + 1) * pageSize);
    return `Rows ${first}–${last} of ${total}`;
  };

  function toggleSort(key: string, label: string): void {
    if (sortKey !== key) {
      sortKey = key;
      sortDirection = 'ascending';
    } else if (sortDirection === 'ascending') {
      sortDirection = 'descending';
    } else {
      sortKey = null;
    }
    pageIndex = 0;
    draw();
    announce(sortKey === null ? 'Original order restored.' : `Sorted by ${label}, ${sortDirection}.`);
  }

  function createHeader(column: ColumnView): HTMLTableCellElement {
    const cell = el(doc, 'th');
    cell.setAttribute('scope', 'col');
    if (sortable) {
      cell.classList.add('fl-sortable');
      const control = button(doc, '', 'fl-sort');
      control.addEventListener('click', () => toggleSort(column.key, control.textContent ?? ''));
      cell.append(control);
    }
    return cell;
  }

  function updateHeader(cell: HTMLTableCellElement, column: ColumnView): void {
    cell.classList.toggle('fl-num', column.numeric);
    if (sortable) {
      setText(cell.firstElementChild as Element, column.label);
      setAttr(cell, 'aria-sort', sortKey === column.key ? sortDirection : 'none');
    } else {
      setText(cell, column.label);
      setAttr(cell, 'aria-sort', null);
    }
  }

  function createRow(): HTMLTableRowElement {
    return el(doc, 'tr');
  }

  function updateRow(rowEl: HTMLTableRowElement, row: EvidenceRow): void {
    rowData.set(rowEl, row);
    reconcile(
      rowEl,
      columns,
      (column) => (column.key === rowHeaderKey ? `h:${column.key}` : `d:${column.key}`),
      (column) => {
        if (column.key !== rowHeaderKey) return el(doc, 'td');
        const header = el(doc, 'th');
        header.setAttribute('scope', 'row');
        return header;
      },
      (cell, column) => {
        cell.classList.toggle('fl-num', column.numeric);
        setText(cell, column.source ? row.source : (row.cells[column.key] ?? ''));
      },
    );
  }

  function draw(): void {
    sortable = canSort && model.rows.length <= sortLimit;
    if (!sortable) sortKey = null;
    // Rows of a large table are formatted only when read, so the first page decides.
    const showSource = model.rows.slice(0, pageSize).some((row) => row.source !== '');
    columns = model.columns.map((column) => ({
      key: column.key,
      label: column.label,
      numeric: column.numeric,
      source: false,
    }));
    if (showSource) columns.push({ key: SOURCE_COLUMN, label: 'Source', numeric: false, source: true });
    const firstColumn = columns[0];
    rowHeaderKey = firstColumn && !firstColumn.numeric && !firstColumn.source ? firstColumn.key : null;

    if (sortKey !== null && !columns.some((column) => column.key === sortKey)) sortKey = null;
    let rows: readonly EvidenceRow[] = model.rows;
    if (sortKey !== null) {
      if (!sorted || sorted.model !== model || sorted.key !== sortKey || sorted.direction !== sortDirection) {
        sorted = { model, key: sortKey, direction: sortDirection, rows: sortRows(model, sortKey, sortDirection) };
      }
      rows = sorted.rows;
    } else {
      sorted = null;
    }
    pageCount = Math.max(1, Math.ceil(rows.length / pageSize));
    pageIndex = Math.min(Math.max(0, pageIndex), pageCount - 1);
    pageRows = rows.slice(pageIndex * pageSize, (pageIndex + 1) * pageSize);

    setText(captionText, model.caption);
    setText(captionNote, note);
    setHidden(captionNote, note === '');
    // A header is a sort button or plain text; which it is belongs to its key, so it is rebuilt when that changes.
    reconcile(headRow, columns, (column) => `${sortable ? 's' : 'p'}:${column.key}`, createHeader, updateHeader);
    const rowEls = reconcile(tbody, pageRows, (row) => row.id, createRow, updateRow);

    if (activeRows) {
      if (rovingId === null || !pageRows.some((row) => row.id === rovingId)) rovingId = pageRows[0]?.id ?? null;
      // Set as an attribute: a row is only focusable at all once it has a tabindex.
      rowEls.forEach((rowEl, index) => {
        setAttr(rowEl, 'tabindex', pageRows[index]?.id === rovingId ? '0' : '-1');
      });
    }

    setHidden(empty, rows.length > 0);
    setHidden(hint, !activeRows || rows.length < 2);
    setHidden(pager, pageCount < 2);
    setText(status, statusText());
    setUnavailable(previous, pageIndex === 0);
    setUnavailable(next, pageIndex >= pageCount - 1);
  }

  function goToPage(target: number, focus?: 'first' | 'last'): void {
    const clamped = Math.min(Math.max(0, target), pageCount - 1);
    if (clamped === pageIndex) return;
    pageIndex = clamped;
    draw();
    announce(statusText());
    if (focus) {
      const rows = rowElements();
      const row = focus === 'first' ? rows[0] : rows[rows.length - 1];
      row?.focus();
    } else {
      notify();
    }
  }

  previous.addEventListener('click', () => {
    if (!isUnavailable(previous)) goToPage(pageIndex - 1);
  });
  next.addEventListener('click', () => {
    if (!isUnavailable(next)) goToPage(pageIndex + 1);
  });

  if (activeRows) {
    tbody.addEventListener('mouseover', (event) => {
      const id = idOf(rowOf(event.target));
      if (id === hoverId) return;
      hoverId = id;
      notify();
    });
    tbody.addEventListener('mouseout', (event) => {
      const to = event.relatedTarget as Node | null;
      if (to && tbody.contains(to)) return;
      if (hoverId === null) return;
      hoverId = null;
      notify();
    });
    tbody.addEventListener('focusin', (event) => {
      const id = idOf(rowOf(event.target));
      focusId = id;
      if (id !== null && id !== rovingId) {
        rovingId = id;
        for (const rowEl of rowElements()) setAttr(rowEl, 'tabindex', rowData.get(rowEl)?.id === id ? '0' : '-1');
      }
      notify();
    });
    tbody.addEventListener('focusout', (event) => {
      const to = event.relatedTarget as Node | null;
      if (to && tbody.contains(to)) return;
      focusId = null;
      notify();
    });
    tbody.addEventListener('keydown', (event) => {
      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      const rows = rowElements();
      const index = rows.indexOf(event.target as HTMLTableRowElement);
      if (index < 0) return;
      switch (event.key) {
        case 'ArrowDown':
          if (index < rows.length - 1) rows[index + 1]?.focus();
          else goToPage(pageIndex + 1, 'first');
          break;
        case 'ArrowUp':
          if (index > 0) rows[index - 1]?.focus();
          else goToPage(pageIndex - 1, 'last');
          break;
        case 'Home':
          rows[0]?.focus();
          break;
        case 'End':
          rows[rows.length - 1]?.focus();
          break;
        default:
          return;
      }
      // The key was used here: it neither scrolls nor reaches a shortcut of the page.
      event.preventDefault();
      event.stopPropagation();
    });
  }

  draw();

  return {
    element,
    update(table, tableNote = '') {
      model = table;
      note = tableNote;
      sorted = null;
      draw();
    },
    page: () => pageIndex,
    hoverRow() {
      if (hoverId === null) return null;
      return pageRows.find((row) => row.id === hoverId) ?? null;
    },
    focusRow() {
      if (focusId === null) return null;
      const root = tbody.getRootNode() as Document | ShadowRoot;
      const active = root.activeElement;
      if (!active || active.parentNode !== tbody) return null;
      const row = rowData.get(active);
      return row && row.id === focusId ? row : null;
    },
    clearActive() {
      hoverId = null;
      focusId = null;
    },
  };
}
