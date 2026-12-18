/**
 * XLSX workbooks, with no dependency: the ZIP entries are inflated by the browser's
 * DecompressionStream and the XML is read with DOMParser.
 *
 *   sheet     the first visible sheet, or the one named (or numbered from 0) by `sheet`
 *   header    the first row that holds a value names the fields
 *   values    shared strings, inline strings, formula results, booleans and numbers; a
 *             number is kept as the exact decimal Excel stored
 *   dates     a number whose cell format is a date format becomes an ISO date
 *             ("2026-03-01"), or a local date and time ("2026-03-01T09:30:00") when the
 *             format shows a time. Excel's 1900 date system (with its fictitious
 *             29 February 1900) and the 1904 system are both read.
 *   units     a column whose every number is formatted as a percentage, or in one currency
 *             symbol, carries that as a hint; the values themselves are never rescaled
 */
import { MAX_ROWS } from '../core/limits';
import type { Diagnostic, FieldHint } from '../types';
import { tableFromGrid } from './grid';
import { MAX_INFLATED_BYTES } from './limits';
import { fail } from './outcome';
import type { Outcome } from './outcome';
import { canonicalNumber, clockFromSeconds, dateFromEpochDays, scaledInteger, uniqueNames } from './values';
import { readZipDirectory, readZipEntry } from './zip';

/** Larger sheet XML is first counted with a plain scan, so an oversize sheet is refused without building its DOM. */
const SCAN_FIRST_BYTES = 16 * 1024 * 1024;

type FormatKind = 'date' | 'datetime' | 'time' | 'percent' | 'currency' | 'number';
interface CellFormat {
  kind: FormatKind;
  /** For currency: the symbol as written. */
  symbol?: string;
}

const BUILTIN_DATE = new Set([14, 15, 16, 17, 27, 28, 29, 30, 31, 34, 35, 36, 50, 51, 52, 53, 54, 55, 56, 57, 58]);
const BUILTIN_TIME = new Set([18, 19, 20, 21, 32, 33, 45, 46, 47]);
const BUILTIN_PERCENT = new Set([9, 10]);

/** What a number format code shows. Only the first section (positive numbers) counts. */
export function classifyFormat(code: string): CellFormat {
  let section = '';
  let quoted = false;
  for (let index = 0; index < code.length; index += 1) {
    const char = code[index] as string;
    if (char === '"') {
      quoted = !quoted;
      continue;
    }
    if (quoted) continue;
    if (char === '\\' || char === '_' || char === '*') {
      index += 1;
      continue;
    }
    if (char === ';') break;
    section += char;
  }
  const brackets = [...section.matchAll(/\[([^\]]*)\]/g)].map((match) => match[1] ?? '');
  const bare = section.replace(/\[[^\]]*\]/g, '').toLowerCase().replace(/general/g, '');
  // [h]:mm and [mm]:ss are durations, not times of day or dates.
  if (brackets.some((inner) => /^(h+|m+|s+)$/i.test(inner))) return { kind: 'number' };
  const dayOrYear = /[dy]/.test(bare);
  const time = /[hs]/.test(bare) || /am\/pm|a\/p/.test(bare);
  if (dayOrYear || (/m/.test(bare) && !time && !/[0#?]/.test(bare))) return { kind: time ? 'datetime' : 'date' };
  if (time) return { kind: 'time' };
  if (bare.includes('%')) return { kind: 'percent' };
  const currency = brackets.find((inner) => inner.startsWith('$'));
  if (currency !== undefined) {
    const symbol = currency.slice(1).split('-')[0] ?? '';
    if (symbol !== '') return { kind: 'currency', symbol };
  }
  const literal = /[$€£¥₹]/u.exec(code);
  if (literal) return { kind: 'currency', symbol: literal[0] };
  return { kind: 'number' };
}

function builtinFormat(id: number): CellFormat {
  if (BUILTIN_DATE.has(id)) return { kind: 'date' };
  if (id === 22) return { kind: 'datetime' };
  if (BUILTIN_TIME.has(id)) return { kind: 'time' };
  if (BUILTIN_PERCENT.has(id)) return { kind: 'percent' };
  return { kind: 'number' };
}

// ───────── XML ─────────

function parseXml(bytes: Uint8Array, part: string): Document {
  if (typeof DOMParser !== 'function') {
    fail('unsupported', 'Lens reads XLSX files only in a browser: there is no DOMParser here.');
  }
  const text = new TextDecoder('utf-8').decode(bytes);
  const doc = new DOMParser().parseFromString(text, 'application/xml');
  if (doc.getElementsByTagName('parsererror').length > 0) {
    fail('parse', `The XLSX file is damaged: its ${part} is not valid XML.`, { hint: 'Open it in the spreadsheet application and save it again.' });
  }
  return doc;
}

const all = (node: Document | Element, name: string): Element[] => Array.from(node.getElementsByTagNameNS('*', name));

function childrenNamed(element: Element, name: string): Element[] {
  return Array.from(element.children).filter((child) => child.localName === name);
}

function attribute(element: Element, name: string): string | null {
  if (element.hasAttribute(name)) return element.getAttribute(name);
  // Relationship ids are namespaced (r:id); any prefix will do.
  for (const attr of Array.from(element.attributes)) if (attr.localName === name) return attr.value;
  return null;
}

/** Excel writes characters XML cannot hold as _xHHHH_. */
const unescapeExcel = (text: string): string => text.replace(/_x([0-9A-Fa-f]{4})_/g, (_, hex: string) => String.fromCharCode(Number.parseInt(hex, 16)));

/** The text of a shared or inline string: its <t>, or its runs' <t>, never phonetic guides. */
function stringText(element: Element): string {
  let out = '';
  for (const child of Array.from(element.children)) {
    if (child.localName === 't') out += child.textContent ?? '';
    else if (child.localName === 'r') for (const run of childrenNamed(child, 't')) out += run.textContent ?? '';
  }
  return unescapeExcel(out);
}

// ───────── Workbook parts ─────────

interface Workbook {
  bytes: Uint8Array;
  entries: ReturnType<typeof readZipDirectory>;
}

async function part(workbook: Workbook, name: string): Promise<Uint8Array | null> {
  const entry = workbook.entries.get(name);
  return entry ? readZipEntry(workbook.bytes, entry, MAX_INFLATED_BYTES) : null;
}

function resolveTarget(target: string): string {
  const path = target.startsWith('/') ? target.slice(1) : `xl/${target}`;
  const parts: string[] = [];
  for (const piece of path.split('/')) {
    if (piece === '..') parts.pop();
    else if (piece !== '.' && piece !== '') parts.push(piece);
  }
  return parts.join('/');
}

interface SheetRef {
  name: string;
  path: string;
  hidden: boolean;
}

async function sheets(workbook: Workbook): Promise<{ list: SheetRef[]; date1904: boolean }> {
  const xml = await part(workbook, 'xl/workbook.xml');
  if (!xml) fail('unsupported', 'This file is a ZIP archive but not an XLSX workbook.', { hint: 'Pass an .xlsx file saved by a spreadsheet application, or a CSV.' });
  const doc = parseXml(xml as Uint8Array, 'workbook');
  const targets = new Map<string, string>();
  const rels = await part(workbook, 'xl/_rels/workbook.xml.rels');
  if (rels) {
    for (const relationship of all(parseXml(rels, 'workbook relationships'), 'Relationship')) {
      const id = relationship.getAttribute('Id');
      const target = relationship.getAttribute('Target');
      if (id && target) targets.set(id, resolveTarget(target));
    }
  }
  const list = all(doc, 'sheet').map((sheet, index) => {
    const id = attribute(sheet, 'id');
    const state = sheet.getAttribute('state') ?? 'visible';
    return {
      name: sheet.getAttribute('name') ?? `Sheet${index + 1}`,
      path: (id && targets.get(id)) ?? `xl/worksheets/sheet${index + 1}.xml`,
      hidden: state === 'hidden' || state === 'veryHidden',
    };
  });
  const properties = all(doc, 'workbookPr')[0];
  const flag = properties?.getAttribute('date1904');
  return { list, date1904: flag === '1' || flag === 'true' };
}

function chooseSheet(list: readonly SheetRef[], wanted: string | number | undefined): SheetRef {
  if (list.length === 0) fail('unsupported', 'The workbook has no sheets.');
  const names = list.map((sheet) => `"${sheet.name}"`).join(', ');
  if (typeof wanted === 'number') {
    const sheet = Number.isInteger(wanted) ? list[wanted] : undefined;
    if (!sheet) fail('unsupported', `The workbook has no sheet number ${wanted} (sheets are numbered from 0). Its sheets are ${names}.`);
    return sheet as SheetRef;
  }
  if (typeof wanted === 'string') {
    const sheet = list.find((item) => item.name === wanted) ?? list.find((item) => item.name.toLowerCase() === wanted.toLowerCase());
    if (!sheet) fail('unsupported', `The workbook has no sheet named "${wanted}". Its sheets are ${names}.`);
    return sheet as SheetRef;
  }
  return list.find((sheet) => !sheet.hidden) ?? (list[0] as SheetRef);
}

async function sharedStrings(workbook: Workbook): Promise<string[]> {
  const xml = await part(workbook, 'xl/sharedStrings.xml');
  if (!xml) return [];
  return all(parseXml(xml, 'shared strings'), 'si').map(stringText);
}

async function cellFormats(workbook: Workbook): Promise<CellFormat[]> {
  const xml = await part(workbook, 'xl/styles.xml');
  if (!xml) return [];
  const doc = parseXml(xml, 'styles');
  const custom = new Map<number, string>();
  for (const format of all(doc, 'numFmt')) {
    const id = Number(format.getAttribute('numFmtId'));
    const code = format.getAttribute('formatCode');
    if (Number.isInteger(id) && code !== null) custom.set(id, code);
  }
  const xfs = all(doc, 'cellXfs')[0];
  if (!xfs) return [];
  return childrenNamed(xfs, 'xf').map((xf) => {
    const id = Number(xf.getAttribute('numFmtId') ?? '0');
    const code = custom.get(id);
    return code !== undefined ? classifyFormat(code) : builtinFormat(id);
  });
}

// ───────── Cells ─────────

/** "BC12" → column index 54 (zero-based). */
function columnOf(reference: string | null): number | null {
  if (!reference) return null;
  const match = /^([A-Za-z]{1,3})\d*$/.exec(reference);
  if (!match) return null;
  let index = 0;
  for (const char of (match[1] as string).toUpperCase()) index = index * 26 + (char.charCodeAt(0) - 64);
  return index - 1;
}

/** A serial date or time as ISO text, or null when it is not a date Excel could show. */
function serialToIso(serial: string, kind: 'date' | 'datetime' | 'time', date1904: boolean): string | null {
  const canonical = canonicalNumber(serial, { exponent: true });
  if (canonical === null || canonical.startsWith('-')) return null;
  // Days to milliseconds, exactly: serial × 86,400,000, rounded half up.
  const ms = (scaledInteger(canonical, 12) * 864n + 5_000_000n) / 10_000_000n;
  let days = ms / 86_400_000n;
  let rest = ms % 86_400_000n;
  // Rounding to the millisecond can carry into the next day.
  if (rest >= 86_400_000n) {
    days += 1n;
    rest -= 86_400_000n;
  }
  const clock = clockFromSeconds(rest / 1000n, rest % 1000n);
  // A time format shows the time of day whatever the date part holds.
  if (kind === 'time') return clock;
  let epochDays: number;
  if (date1904) {
    epochDays = Number(days) - 24107;
  } else {
    // Serial 60 is 29 February 1900, a day that never existed; serial 0 is "January 0".
    if (days === 60n || days === 0n) return null;
    epochDays = Number(days) - (days < 60n ? 25568 : 25569);
  }
  const date = dateFromEpochDays(epochDays);
  if (date === null) return null;
  return kind === 'date' ? date : `${date}T${clock}`;
}

interface SheetRows {
  header: unknown[];
  rows: unknown[][];
  count: number;
  hints: Record<string, FieldHint>;
  diagnostics: Diagnostic[];
}

/** Rows that hold at least one value, counted by a plain scan of the XML. */
function countRows(xml: string): number {
  let count = 0;
  for (const match of xml.matchAll(/<(?:\w+:)?row\b[^>]*?(?:\/>|>([\s\S]*?)<\/(?:\w+:)?row>)/g)) {
    if (match[1] && /<(?:\w+:)?(?:v|t)\b/.test(match[1])) count += 1;
  }
  return count;
}

function readSheet(xml: Uint8Array, strings: readonly string[], formats: readonly CellFormat[], date1904: boolean): SheetRows | { oversize: number; fields: number } {
  if (xml.byteLength > SCAN_FIRST_BYTES) {
    const text = new TextDecoder('utf-8').decode(xml);
    const counted = countRows(text) - 1;
    if (counted > MAX_ROWS) {
      const range = /<(?:\w+:)?dimension\b[^>]*\bref="([A-Za-z]{1,3})\d+:([A-Za-z]{1,3})\d+"/.exec(text);
      const from = columnOf(range?.[1] ?? null);
      const to = columnOf(range?.[2] ?? null);
      return { oversize: counted, fields: from !== null && to !== null ? to - from + 1 : 0 };
    }
  }
  const doc = parseXml(xml, 'sheet');
  const data = all(doc, 'sheetData')[0];
  if (!data) return { header: [], rows: [], count: 0, hints: {}, diagnostics: [] };

  type Cell = { value: unknown; format: CellFormat | undefined };
  const lines: Map<number, Cell>[] = [];
  let unevaluated = 0;
  let serialsKept = 0;
  for (const row of childrenNamed(data, 'row')) {
    const cells = new Map<number, Cell>();
    let position = 0;
    for (const cell of childrenNamed(row, 'c')) {
      const column = columnOf(cell.getAttribute('r')) ?? position;
      position = column + 1;
      const type = cell.getAttribute('t') ?? 'n';
      const style = Number(cell.getAttribute('s') ?? '0');
      const format = formats[style];
      const v = childrenNamed(cell, 'v')[0]?.textContent ?? null;
      let value: unknown = null;
      switch (type) {
        case 's': {
          const index = v === null ? NaN : Number(v);
          value = Number.isInteger(index) ? (strings[index] ?? null) : null;
          break;
        }
        case 'inlineStr': {
          const inline = childrenNamed(cell, 'is')[0];
          value = inline ? stringText(inline) : null;
          break;
        }
        case 'str':
        case 'e':
          value = v === null ? null : unescapeExcel(v);
          break;
        case 'b':
          value = v === null ? null : v.trim() === '1' || v.trim().toLowerCase() === 'true';
          break;
        case 'd':
          value = v === null ? null : /^\d{4}-\d{2}-\d{2}(T00:00(:00(\.0+)?)?)?$/.test(v) ? v.slice(0, 10) : v;
          break;
        default: {
          if (v === null) {
            if (childrenNamed(cell, 'f').length > 0) unevaluated += 1;
            break;
          }
          const kind = format?.kind;
          if (kind === 'date' || kind === 'datetime' || kind === 'time') {
            const iso = serialToIso(v, kind, date1904);
            if (iso !== null) {
              value = iso;
              break;
            }
            serialsKept += 1;
          }
          value = canonicalNumber(v, { exponent: true }) ?? v;
        }
      }
      if (value === '') value = null;
      if (value !== null) cells.set(column, { value, format });
    }
    if (cells.size > 0) lines.push(cells);
  }

  const diagnostics: Diagnostic[] = [];
  if (unevaluated > 0) {
    diagnostics.push({
      code: 'data-formula-not-calculated',
      severity: 'warning',
      message: `${unevaluated} formula ${unevaluated === 1 ? 'cell has' : 'cells have'} no saved result, so ${unevaluated === 1 ? 'it is' : 'they are'} read as empty. Open the workbook in the spreadsheet application and save it to store the results.`,
    });
  }
  if (serialsKept > 0) {
    diagnostics.push({
      code: 'data-date-out-of-range',
      severity: 'warning',
      message: `${serialsKept} date-formatted ${serialsKept === 1 ? 'cell holds' : 'cells hold'} a number that is not a real date (such as 29 February 1900), so ${serialsKept === 1 ? 'it was' : 'they were'} kept as a number.`,
    });
  }

  const [headerCells, ...body] = lines;
  if (!headerCells) return { header: [], rows: [], count: 0, hints: {}, diagnostics };
  const columns = [...headerCells.keys()].sort((a, b) => a - b);
  const first = columns[0] as number;
  const last = columns[columns.length - 1] as number;
  const span = Array.from({ length: last - first + 1 }, (_, index) => first + index);
  const header = span.map((column) => {
    const value = headerCells.get(column)?.value;
    return value === undefined || value === null ? '' : String(value);
  });
  let outside = 0;
  const rows = body.map((cells) => {
    for (const column of cells.keys()) if (column < first || column > last) outside += 1;
    return span.map((column) => cells.get(column)?.value ?? null);
  });
  if (outside > 0) {
    diagnostics.push({
      code: 'data-cells-outside-header',
      severity: 'warning',
      message: `${outside} ${outside === 1 ? 'cell lies' : 'cells lie'} outside the columns the header row names, so ${outside === 1 ? 'it was' : 'they were'} left out.`,
    });
  }

  // A column whose every number is shown as a percentage or in one currency says so.
  const names = uniqueNames(header);
  const hints: Record<string, FieldHint> = {};
  span.forEach((column, index) => {
    const numeric = body
      .map((cells) => cells.get(column))
      .filter((cell): cell is Cell => cell !== undefined && typeof cell.value === 'string' && canonicalNumber(cell.value) !== null);
    if (numeric.length === 0) return;
    const kinds = new Set(numeric.map((cell) => (cell.format?.kind === 'currency' ? `currency:${cell.format.symbol}` : (cell.format?.kind ?? 'number'))));
    if (kinds.size !== 1) return;
    const [only] = [...kinds];
    const name = names[index] as string;
    if (only === 'percent') hints[name] = { type: 'number', unit: '%', percentScale: 'fraction' };
    else if (only?.startsWith('currency:')) hints[name] = { type: 'number', unit: only.slice('currency:'.length) };
  });
  return { header, rows, count: rows.length, hints, diagnostics };
}

/** Read one sheet of an XLSX workbook as rows. */
export async function readXlsx(bytes: Uint8Array, options: { sheet?: string | number } = {}): Promise<Outcome> {
  const workbook: Workbook = { bytes, entries: readZipDirectory(bytes) };
  const { list, date1904 } = await sheets(workbook);
  const sheet = chooseSheet(list, options.sheet);
  const xml = await part(workbook, sheet.path);
  if (!xml) fail('parse', `The XLSX file is damaged: the sheet "${sheet.name}" is missing.`);
  const [strings, formats] = await Promise.all([sharedStrings(workbook), cellFormats(workbook)]);
  const read = readSheet(xml as Uint8Array, strings, formats, date1904);
  if ('oversize' in read) return { kind: 'oversize', rows: read.oversize, fields: read.fields };
  const diagnostics = [...read.diagnostics];
  if (options.sheet === undefined && list.length > 1) {
    diagnostics.push({
      code: 'data-sheet',
      severity: 'info',
      message: `The workbook has ${list.length} sheets; Lens read "${sheet.name}". Pass the sheet option to read another.`,
    });
  }
  return tableFromGrid(read.header, read.rows, read.count, { text: false, hints: read.hints, diagnostics });
}
