/**
 * Text and bytes in a known format, or one recognized from the MIME type, the file name
 * or the content itself.
 *
 *   csv, tsv   delimited text (delimiter sniffed among comma, semicolon, tab and pipe)
 *   json       a JSON document in any shape normalizeData reads
 *   ndjson     one JSON object per line (also .jsonl)
 *   xlsx       an Excel workbook
 *
 * Binary formats are recognized by their first bytes whatever the name says, so a
 * workbook named .csv is still read as a workbook and a legacy .xls is refused plainly.
 */
import { MAX_ROWS } from '../core/limits';
import type { DataFormat, DataParseOptions } from '../types';
import { parseDelimited } from './delimited';
import { tableFromGrid, tableFromRecords } from './grid';
import { parseJson, parseNdjson } from './json';
import { MAX_SOURCE_BYTES } from './limits';
import { fail } from './outcome';
import type { Outcome } from './outcome';
import { normalizeData } from './shapes';
import { readXlsx } from './xlsx';
import { isZip } from './zip';

export const DATA_FORMATS: readonly DataFormat[] = ['csv', 'tsv', 'json', 'ndjson', 'xlsx'];

const tooLarge = (): never =>
  fail('too-large', `The data is larger than the ${MAX_SOURCE_BYTES / (1024 * 1024)} MB Lens reads.`, {
    hint: 'Pass a smaller authorized slice, such as one period or one segment.',
  });

/** The format a MIME type names, if it names one. */
export function formatFromType(type: string | null | undefined): DataFormat | undefined {
  if (!type) return undefined;
  const mime = type.split(';')[0]?.trim().toLowerCase() ?? '';
  if (mime === 'text/csv' || mime === 'application/csv' || mime === 'text/comma-separated-values') return 'csv';
  if (mime === 'text/tab-separated-values' || mime === 'text/tsv') return 'tsv';
  if (['application/x-ndjson', 'application/ndjson', 'application/jsonl', 'application/x-jsonlines', 'application/jsonlines'].includes(mime)) return 'ndjson';
  if (mime === 'application/json' || mime === 'text/json' || mime.endsWith('+json')) return 'json';
  if (mime === 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet') return 'xlsx';
  return undefined;
}

/** The format a file name or URL path names by its extension, if it names one. */
export function formatFromName(name: string | null | undefined): DataFormat | undefined {
  if (!name) return undefined;
  const last = name.split(/[?#]/)[0]?.split('/').pop() ?? '';
  const extension = /\.([a-z0-9]+)$/i.exec(last)?.[1]?.toLowerCase();
  switch (extension) {
    case 'csv':
      return 'csv';
    case 'tsv':
    case 'tab':
      return 'tsv';
    case 'json':
      return 'json';
    case 'ndjson':
    case 'jsonl':
      return 'ndjson';
    case 'xlsx':
    case 'xlsm':
      return 'xlsx';
    default:
      return undefined;
  }
}

/** JSON when the text opens a JSON value; NDJSON when its first lines are each one object; otherwise delimited. */
export function sniffTextFormat(text: string): DataFormat {
  const start = text.search(/\S/);
  const first = start < 0 ? '' : text[start];
  if (first === '[') return 'json';
  if (first === '{') {
    const lines = text.split(/\r?\n|\r/).map((line) => line.trim()).filter((line) => line !== '').slice(0, 5);
    const objects = lines.length >= 2 && lines.every((line) => line.startsWith('{') && line.endsWith('}'));
    return objects ? 'ndjson' : 'json';
  }
  return 'csv';
}

/** Text in a known or recognized format, read synchronously. */
export function parseText(text: string, options: DataParseOptions = {}): Outcome {
  if (text.length > MAX_SOURCE_BYTES) tooLarge();
  const format = options.format ?? sniffTextFormat(text);
  switch (format) {
    case 'xlsx':
      return fail('unsupported', 'An XLSX workbook is a file, not text: pass the File, Blob or its bytes.');
    case 'json':
      return normalizeData(parseJson(text));
    case 'ndjson': {
      const { records, count } = parseNdjson(text, MAX_ROWS);
      return tableFromRecords(records, { count });
    }
    default: {
      const grid = parseDelimited(text, { format: format === 'tsv' ? 'tsv' : 'csv', ...(options.delimiter ? { delimiter: options.delimiter } : {}) }, MAX_ROWS);
      return tableFromGrid(grid.header, grid.rows, grid.count, {
        text: true,
        diagnostics: grid.diagnostics,
        ...(options.locale !== undefined ? { locale: options.locale } : {}),
      });
    }
  }
}

function startsWith(bytes: Uint8Array, signature: readonly number[]): boolean {
  return signature.every((byte, index) => bytes[index] === byte);
}

/** Text from bytes: UTF-8 (with or without a byte order mark), UTF-16 with one, or Windows-1252 when it is not UTF-8. */
function decode(bytes: Uint8Array, charset: string | undefined): string {
  if (startsWith(bytes, [0xff, 0xfe])) return new TextDecoder('utf-16le').decode(bytes);
  if (startsWith(bytes, [0xfe, 0xff])) return new TextDecoder('utf-16be').decode(bytes);
  if (charset && !/^utf-?8$/i.test(charset)) {
    try {
      return new TextDecoder(charset).decode(bytes);
    } catch {
      /* an unknown label: read as UTF-8 below */
    }
  }
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    // Spreadsheet applications on Windows still write "CSV" in the ANSI code page.
    try {
      return new TextDecoder('windows-1252').decode(bytes);
    } catch {
      return new TextDecoder('utf-8').decode(bytes);
    }
  }
}

/** Bytes in a stated, named or recognized format. */
export async function parseBytes(
  bytes: Uint8Array,
  options: DataParseOptions & { type?: string | null; name?: string | null } = {},
): Promise<Outcome> {
  if (bytes.byteLength > MAX_SOURCE_BYTES) tooLarge();
  if (isZip(bytes)) return readXlsx(bytes, options.sheet !== undefined ? { sheet: options.sheet } : {});
  if (startsWith(bytes, [0xd0, 0xcf, 0x11, 0xe0])) {
    fail('unsupported', 'This is a legacy Excel (.xls) workbook, which Lens does not read.', { hint: 'Save it as .xlsx or CSV.' });
  }
  if (startsWith(bytes, [0x50, 0x41, 0x52, 0x31])) {
    fail('unsupported', 'This is a Parquet file, which Lens does not read.', { hint: 'Pass the rows as CSV, JSON or a query result.' });
  }
  if (startsWith(bytes, [0x41, 0x52, 0x52, 0x4f, 0x57, 0x31])) {
    fail('unsupported', 'This is an Apache Arrow file, which Lens does not read.', { hint: 'Pass the rows as CSV, JSON or a query result.' });
  }
  if (startsWith(bytes, [0x25, 0x50, 0x44, 0x46])) {
    fail('unsupported', 'This is a PDF, which Lens does not read.', { hint: 'Pass the rows as CSV, JSON, XLSX or a query result.' });
  }
  const format = options.format ?? formatFromType(options.type) ?? formatFromName(options.name);
  if (format === 'xlsx') {
    fail('parse', 'The file is not a valid XLSX workbook: it is not a ZIP archive.', { hint: 'Save it again as .xlsx, or pass it as CSV.' });
  }
  const charset = /charset=([^;]+)/i.exec(options.type ?? '')?.[1]?.trim().replace(/^"|"$/g, '');
  const { type: _type, name: _name, ...rest } = options;
  return parseText(decode(bytes, charset), { ...rest, ...(format ? { format } : {}) });
}
