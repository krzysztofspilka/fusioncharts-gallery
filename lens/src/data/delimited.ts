/**
 * CSV and TSV text (RFC 4180): quoted fields, doubled quotes, line breaks inside quotes,
 * CRLF, LF or CR line ends, a byte order mark, and a delimiter sniffed among comma,
 * semicolon, tab and pipe when none is given. The first row names the fields.
 *
 * A row with more fields than the header is an error, because its values cannot be
 * placed. A row with fewer is padded with missing values and reported: spreadsheet
 * exports leave trailing empty cells out.
 */
import type { Diagnostic } from '../types';
import { parseFailure } from './outcome';

export type Delimiter = ',' | ';' | '\t' | '|';
export const DELIMITERS: readonly Delimiter[] = [',', '\t', ';', '|'];

export interface Grid {
  header: string[];
  /** Data rows, each as long as the header, up to `keep`. */
  rows: string[][];
  /** Every data row in the text, kept or not. */
  count: number;
  delimiter: Delimiter;
  diagnostics: Diagnostic[];
}

type Visit = (fields: string[], line: number, columns: number[]) => boolean | void;

/** Calls `visit` for each record. A blank line is not a record. Returns early when `visit` returns false. */
function scan(text: string, delimiter: Delimiter, format: string, visit: Visit): void {
  const n = text.length;
  const separator = delimiter.charCodeAt(0);
  let i = text.charCodeAt(0) === 0xfeff ? 1 : 0;
  let line = 1;
  let lineStart = i;
  while (i < n) {
    const recordLine = line;
    const fields: string[] = [];
    const columns: number[] = [];
    for (;;) {
      const column = i - lineStart + 1;
      let value: string;
      if (text.charCodeAt(i) === 34) {
        const openLine = line;
        i += 1;
        let out = '';
        let run = i;
        for (;;) {
          if (i >= n) parseFailure(format, openLine, column, 'a quoted field is never closed');
          const code = text.charCodeAt(i);
          if (code === 34) {
            if (text.charCodeAt(i + 1) === 34) {
              out += text.slice(run, i + 1);
              i += 2;
              run = i;
              continue;
            }
            out += text.slice(run, i);
            i += 1;
            break;
          }
          if (code === 10 || (code === 13 && text.charCodeAt(i + 1) !== 10)) {
            line += 1;
            lineStart = i + 1;
          }
          i += 1;
        }
        // Spaces after a closing quote are tolerated; anything else is not.
        while (i < n && (text.charCodeAt(i) === 32 || (text.charCodeAt(i) === 9 && separator !== 9))) i += 1;
        const next = text.charCodeAt(i);
        if (i < n && next !== separator && next !== 10 && next !== 13) {
          parseFailure(format, line, i - lineStart + 1, 'a closing quote is followed by other text (a quote inside a quoted field must be doubled)');
        }
        value = out;
      } else {
        const start = i;
        while (i < n) {
          const code = text.charCodeAt(i);
          if (code === separator || code === 10 || code === 13) break;
          i += 1;
        }
        value = text.slice(start, i);
      }
      fields.push(value);
      columns.push(column);
      if (i < n && text.charCodeAt(i) === separator) {
        i += 1;
        continue;
      }
      break;
    }
    if (i < n) {
      if (text.charCodeAt(i) === 13) i += 1;
      if (i < n && text.charCodeAt(i) === 10) i += 1;
      line += 1;
      lineStart = i;
    }
    if (fields.length === 1 && fields[0] === '') continue;
    if (visit(fields, recordLine, columns) === false) return;
  }
}

const SNIFF_RECORDS = 20;

/** The delimiter whose first records all have the same number of fields, the most of them; comma when nothing fits. */
export function sniffDelimiter(text: string): Delimiter {
  let best: { delimiter: Delimiter; fields: number; share: number } | null = null;
  for (const delimiter of DELIMITERS) {
    const counts: number[] = [];
    try {
      scan(text, delimiter, 'CSV', (fields) => {
        counts.push(fields.length);
        return counts.length < SNIFF_RECORDS;
      });
    } catch {
      continue;
    }
    const header = counts[0] ?? 0;
    if (header < 2) continue;
    const share = counts.filter((count) => count === header).length / counts.length;
    if (!best || share > best.share || (share === best.share && header > best.fields)) best = { delimiter, fields: header, share };
  }
  return best?.delimiter ?? ',';
}

/** Parse delimited text. Rows beyond `keep` are counted and checked, not kept. */
export function parseDelimited(text: string, options: { delimiter?: Delimiter; format?: 'csv' | 'tsv' } = {}, keep = Number.POSITIVE_INFINITY): Grid {
  const delimiter = options.delimiter ?? (options.format === 'tsv' ? '\t' : sniffDelimiter(text));
  const format = delimiter === '\t' ? 'TSV' : 'CSV';
  let header: string[] | null = null;
  const rows: string[][] = [];
  let count = 0;
  let short = 0;
  let blank = 0;
  scan(text, delimiter, format, (fields, line, columns) => {
    if (header === null) {
      header = fields;
      return;
    }
    const width = header.length;
    if (fields.length > width) {
      const extra = fields.slice(width);
      if (extra.some((value) => value.trim() !== '')) {
        parseFailure(format, line, columns[width] ?? 1, `this row has ${fields.length} fields but the header has ${width}`);
      }
      fields.length = width;
    } else if (fields.length < width) {
      short += 1;
      while (fields.length < width) fields.push('');
    }
    if (fields.every((value) => value.trim() === '')) {
      blank += 1;
      return;
    }
    count += 1;
    if (rows.length < keep) rows.push(fields);
  });
  const diagnostics: Diagnostic[] = [];
  if (short > 0) {
    diagnostics.push({
      code: 'data-short-rows',
      severity: 'warning',
      message: `${short} ${short === 1 ? 'row has' : 'rows have'} fewer fields than the header; the fields missing at the end are treated as empty.`,
    });
  }
  if (blank > 0) {
    diagnostics.push({
      code: 'data-empty-rows',
      severity: 'info',
      message: `${blank} ${blank === 1 ? 'row was' : 'rows were'} left out because every field is empty.`,
    });
  }
  return { header: header ?? [], rows, count, delimiter, diagnostics };
}
