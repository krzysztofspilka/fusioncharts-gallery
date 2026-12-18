/**
 * Data sources: every form of data explore(), analyze() and replace() accept, as rows.
 *
 *   planSource   what a source is: rows to copy, rows read now, a load to run, or not a source
 *   DataFeed     runs a view's loads: the first, reload(), and refreshes on a timer
 *   parseText    CSV, TSV, JSON or NDJSON text
 *   parseBytes   the same, or an XLSX workbook, from bytes
 *   normalizeData  rows, a header row with values, columns or a SQL result already in memory
 *
 * Numbers written as text become exact decimal strings; nothing passes through floating
 * point. The only network request in Lens is the one a URL source asks for.
 */
export { DataFeed } from './feed';
export type { FeedListener } from './feed';
export { errorDiagnostic } from './outcome';
export type { DataError, DataErrorReason, DataTable, Outcome } from './outcome';
export { parseBytes, parseText } from './parse';
export { normalizeData } from './shapes';
export { planSource } from './source';
export type { LoadFn, SourcePlan } from './source';
