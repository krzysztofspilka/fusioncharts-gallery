/**
 * What reading a data source produces: rows ready for a snapshot, an input too large to
 * analyse, or a plain-language reason it could not be read.
 *
 * Nothing here holds a cell value in a message. Reasons name a line and a column, a
 * field, a status code or a format, never what a cell contains or the URL it came from
 * (a URL can carry a token).
 */
import type { Diagnostic, FieldHint } from '../types';

/** Rows normalized from a source: one plain object per row, every field present (null when missing). */
export interface DataTable {
  /** Field names in source order (header, column list or first-seen key order). */
  fields: string[];
  rows: Record<string, unknown>[];
  /** What the source itself says about a field: a unit read from a cell format, say. */
  hints?: Record<string, FieldHint>;
  /** The size of the full result, when the source says it holds only part of it (one page of a query). */
  total?: number;
  /** Notes for the integrating developer: skipped empty rows, a partial result, a dropped nested field. */
  diagnostics: Diagnostic[];
}

/**
 * network      the request did not complete (offline, blocked by CORS or connect-src, aborted)
 * http         the server answered with an error status
 * timeout      the data did not arrive in time
 * parse        the text or file is not valid in its format; `line` and `column` say where
 * unsupported  a format or shape Lens does not read
 * too-large    more bytes than Lens reads
 * loader       the host's function or promise failed
 */
export type DataErrorReason = 'network' | 'http' | 'timeout' | 'parse' | 'unsupported' | 'too-large' | 'loader';

export interface DataError {
  reason: DataErrorReason;
  /** Complete on its own, shown to the viewer. */
  message: string;
  /** What the host or the viewer can do about it. */
  hint?: string;
  /** One-based, for parse errors. */
  line?: number;
  column?: number;
  /** For http errors. */
  status?: number;
}

export type Outcome =
  /** An array the host handed over (directly or from a function): copied exactly as explore() always has. */
  | { kind: 'rows'; rows: readonly unknown[] }
  | { kind: 'table'; table: DataTable }
  /** Counted, not copied. */
  | { kind: 'oversize'; rows: number; fields: number }
  | { kind: 'error'; error: DataError };

/** Thrown inside the data module and turned into an error outcome at its edge. */
export class DataFailure extends Error {
  constructor(readonly detail: DataError) {
    super(detail.message);
    this.name = 'DataFailure';
  }
}

export function fail(reason: DataErrorReason, message: string, extra: Partial<DataError> = {}): never {
  throw new DataFailure({ reason, message, ...extra });
}

/** "line 4, column 12" */
export function position(line: number, column: number): string {
  return `line ${line}, column ${column}`;
}

/** A parse error that says where: "The CSV could not be read: line 4, column 12: a quoted field is never closed." */
export function parseFailure(format: string, line: number, column: number, problem: string): never {
  return fail('parse', `The ${format} could not be read: ${position(line, column)}: ${problem}.`, {
    line,
    column,
    hint: 'Fix the source at that position, or export it again from the application that produced it.',
  });
}

/** Any error into an outcome. Unexpected errors carry no detail: their text could hold data. */
export function errorOutcome(error: unknown): Outcome {
  if (error instanceof DataFailure) return { kind: 'error', error: error.detail };
  return { kind: 'error', error: { reason: 'unsupported', message: 'The data could not be read.' } };
}

/** The developer's copy of a failure. */
export function errorDiagnostic(error: DataError): Diagnostic {
  return { code: `data-${error.reason}`, severity: 'error', message: error.message };
}
