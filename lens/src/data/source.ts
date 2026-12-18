/**
 * What a source is, and how its rows are obtained.
 *
 *   rows      an array of row objects: handed to the view exactly as explore() always has
 *   ready     everything else that is already in memory (columns, a SQL result, a header
 *             row with values, text): read now, synchronously
 *   load      a URL, a File or Blob, a Response, bytes, a function or a promise: read later
 *   invalid   not a source at all: the call is refused, as a non-array always was
 *
 * Nothing here throws: a source that cannot even be inspected is invalid.
 */
import type { DataFormat, DataParseOptions, Diagnostic } from '../types';
import { MAX_SOURCE_BYTES, MIN_REFRESH_SECONDS } from './limits';
import { DataFailure, errorOutcome, fail } from './outcome';
import type { Outcome } from './outcome';
import { DATA_FORMATS, parseBytes, parseText } from './parse';
import { isMatrix, normalizeData } from './shapes';
import { isRecord } from './values';

export type LoadFn = (signal: AbortSignal) => Promise<Outcome>;

export type SourcePlan =
  | { kind: 'rows'; rows: readonly unknown[] }
  | { kind: 'ready'; outcome: Outcome }
  | {
      kind: 'load';
      load: LoadFn;
      /** True for URLs and functions: reload() reads them again. */
      reloadable: boolean;
      /** Seconds between refreshes, for a URL that asks for them. */
      refresh: number | null;
      diagnostics: Diagnostic[];
    }
  | { kind: 'invalid'; message: string };

const DELIMITERS = new Set([',', ';', '\t', '|']);
const CREDENTIALS = new Set(['omit', 'same-origin', 'include']);
const MAX_NESTING = 4;

const hasBlob = (): boolean => typeof Blob === 'function';
const hasResponse = (): boolean => typeof Response === 'function';
const isBlob = (value: unknown): value is Blob => hasBlob() && value instanceof Blob;
const isResponse = (value: unknown): value is Response => hasResponse() && value instanceof Response;
const isBytes = (value: unknown): value is ArrayBuffer | ArrayBufferView =>
  value instanceof ArrayBuffer || ArrayBuffer.isView(value);
const isThenable = (value: unknown): value is PromiseLike<unknown> =>
  (typeof value === 'object' || typeof value === 'function') && value !== null && typeof (value as { then?: unknown }).then === 'function';

class Invalid extends Error {}
const invalid = (message: string): never => {
  throw new Invalid(message);
};

/** The parse options of a source object, checked. */
function parseOptions(source: Record<string, unknown>): DataParseOptions {
  const options: DataParseOptions = {};
  const { format, sheet, delimiter, locale } = source;
  if (format !== undefined) {
    if (typeof format !== 'string' || !DATA_FORMATS.includes(format as DataFormat)) {
      invalid(`format must be one of ${DATA_FORMATS.map((name) => `"${name}"`).join(', ')}.`);
    }
    options.format = format as DataFormat;
  }
  if (sheet !== undefined) {
    if (!(typeof sheet === 'string' || (typeof sheet === 'number' && Number.isInteger(sheet) && sheet >= 0))) {
      invalid('sheet must be a sheet name or a position counted from 0.');
    }
    options.sheet = sheet as string | number;
  }
  if (delimiter !== undefined) {
    if (typeof delimiter !== 'string' || !DELIMITERS.has(delimiter)) invalid('delimiter must be ",", ";", "\\t" or "|".');
    options.delimiter = delimiter as DataParseOptions['delimiter'];
  }
  if (locale !== undefined) {
    let canonical: string[] = [];
    try {
      canonical = typeof locale === 'string' ? Intl.getCanonicalLocales(locale) : [];
    } catch {
      canonical = [];
    }
    if (canonical.length !== 1) invalid('locale must be one BCP 47 language tag, such as "de-DE".');
    options.locale = canonical[0] as string;
  }
  return options;
}

function baseUrl(): string | undefined {
  try {
    if (typeof document !== 'undefined' && document.baseURI) return document.baseURI;
    if (typeof location !== 'undefined') return location.href;
  } catch {
    /* no document: absolute URLs only */
  }
  return undefined;
}

const STATUS_TEXT: Readonly<Record<number, string>> = {
  400: 'Bad Request', 401: 'Unauthorized', 403: 'Forbidden', 404: 'Not Found', 405: 'Method Not Allowed', 406: 'Not Acceptable',
  408: 'Request Timeout', 410: 'Gone', 413: 'Content Too Large', 429: 'Too Many Requests', 500: 'Internal Server Error',
  501: 'Not Implemented', 502: 'Bad Gateway', 503: 'Service Unavailable', 504: 'Gateway Timeout',
};

function statusHint(status: number): string {
  if (status === 401 || status === 403) {
    return 'The server refused the request. Check that the viewer is signed in, and that credentials are sent (credentials: "include" for another origin).';
  }
  if (status === 404 || status === 410) return 'Check the address of the data.';
  if (status === 429) return 'The server is limiting requests. A longer refresh interval may help.';
  if (status >= 500) return 'The server failed to produce the data. Try again later.';
  return 'Check the address of the data and what the server expects.';
}

/** The body, refusing anything larger than Lens reads before all of it is held. */
async function bodyOf(response: Response): Promise<Uint8Array> {
  const declared = Number(response.headers.get('content-length'));
  const tooLarge = (): never => fail('too-large', `The data is larger than the ${MAX_SOURCE_BYTES / (1024 * 1024)} MB Lens reads.`, {
    hint: 'Pass a smaller authorized slice, such as one period or one segment.',
  });
  if (Number.isFinite(declared) && declared > MAX_SOURCE_BYTES) tooLarge();
  const reader = response.body?.getReader();
  if (!reader) {
    const bytes = new Uint8Array(await response.arrayBuffer());
    if (bytes.byteLength > MAX_SOURCE_BYTES) tooLarge();
    return bytes;
  }
  const chunks: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > MAX_SOURCE_BYTES) {
      void reader.cancel().catch(() => undefined);
      tooLarge();
    }
    chunks.push(value);
  }
  const out = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    out.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return out;
}

async function readResponse(response: Response, options: DataParseOptions, name: string | null): Promise<Outcome> {
  if (response.bodyUsed) fail('unsupported', 'The Response has already been read, so Lens cannot read it again. Pass a fresh Response, or a URL.');
  if (!response.ok && response.status !== 0) {
    fail('http', `The data could not be loaded: the server answered ${response.status}${STATUS_TEXT[response.status] ? ` ${STATUS_TEXT[response.status]}` : ''}.`, {
      status: response.status,
      hint: statusHint(response.status),
    });
  }
  const bytes = await bodyOf(response);
  let path: string | null = name;
  if (path === null && response.url) {
    try {
      path = new URL(response.url).pathname;
    } catch {
      path = null;
    }
  }
  return parseBytes(bytes, { ...options, type: response.headers.get('content-type'), name: path });
}

async function readBlob(blob: Blob, options: DataParseOptions): Promise<Outcome> {
  if (blob.size > MAX_SOURCE_BYTES) {
    fail('too-large', `The file is larger than the ${MAX_SOURCE_BYTES / (1024 * 1024)} MB Lens reads.`, {
      hint: 'Pass a smaller authorized slice, such as one period or one segment.',
    });
  }
  const buffer = typeof blob.arrayBuffer === 'function' ? await blob.arrayBuffer() : await new Response(blob).arrayBuffer();
  const named = (blob as unknown as { name?: unknown }).name;
  const name = typeof named === 'string' ? named : null;
  return parseBytes(new Uint8Array(buffer), { ...options, type: blob.type || null, name });
}

function bytesOf(value: ArrayBuffer | ArrayBufferView): Uint8Array {
  return value instanceof ArrayBuffer ? new Uint8Array(value) : new Uint8Array(value.buffer, value.byteOffset, value.byteLength);
}

/** A URL source: checked now, fetched on every load. */
function urlPlan(source: Record<string, unknown>): SourcePlan {
  const options = parseOptions(source);
  const raw = source.url;
  let url: URL;
  try {
    url = new URL(raw instanceof URL ? raw.href : String(raw), baseUrl());
  } catch {
    return invalid('url is not a valid address.');
  }
  if (!['http:', 'https:', 'blob:', 'data:'].includes(url.protocol)) invalid('url must be an http, https, blob or data address.');
  const headers: Record<string, string> = {};
  if (source.headers !== undefined) {
    if (!isRecord(source.headers)) invalid('headers must be an object of header names and string values.');
    for (const [key, value] of Object.entries(source.headers as Record<string, unknown>)) {
      if (typeof value !== 'string') invalid('headers must be an object of header names and string values.');
      headers[key] = value as string;
    }
  }
  const credentials = source.credentials ?? 'same-origin';
  if (typeof credentials !== 'string' || !CREDENTIALS.has(credentials)) invalid('credentials must be "omit", "same-origin" or "include".');
  const diagnostics: Diagnostic[] = [];
  let refresh: number | null = null;
  if (source.refresh !== undefined && source.refresh !== null && source.refresh !== 0) {
    const seconds = source.refresh;
    if (typeof seconds !== 'number' || !Number.isFinite(seconds) || seconds < 0) invalid('refresh must be a number of seconds.');
    refresh = Math.max(seconds as number, MIN_REFRESH_SECONDS);
    if ((seconds as number) < MIN_REFRESH_SECONDS) {
      diagnostics.push({
        code: 'data-refresh-raised',
        severity: 'info',
        message: `A refresh every ${seconds as number} seconds was raised to ${MIN_REFRESH_SECONDS}, the shortest interval Lens uses.`,
      });
    }
  }
  const href = url.href;
  const name = url.protocol === 'data:' ? null : url.pathname;
  const load: LoadFn = async (signal) => {
    if (typeof fetch !== 'function') fail('unsupported', 'This page has no fetch(), so Lens cannot load data from a URL.');
    let response: Response;
    try {
      response = await fetch(href, { method: 'GET', headers, credentials: credentials as RequestCredentials, signal, cache: 'no-cache' });
    } catch (error) {
      if (signal.aborted) throw error;
      return fail('network', 'The data could not be loaded: the request did not complete.', {
        hint: 'Check the address, that the server lets this page read it (CORS), and that the page\'s Content-Security-Policy connect-src allows it.',
      });
    }
    return readResponse(response, options, name);
  };
  return { kind: 'load', load, reloadable: true, refresh, diagnostics };
}

/** A source's plan. Throws Invalid for something that is not a source. */
function plan(source: unknown): SourcePlan {
  if (Array.isArray(source)) {
    let matrix = false;
    try {
      matrix = isMatrix(source);
    } catch {
      matrix = false;
    }
    return matrix ? { kind: 'ready', outcome: normalizeData(source) } : { kind: 'rows', rows: source };
  }
  if (typeof source === 'function') {
    return { kind: 'load', load: (signal) => resolve(source, signal, 0), reloadable: true, refresh: null, diagnostics: [] };
  }
  if (typeof source === 'string') {
    return invalid('A string is not a data source: pass { text } for CSV, TSV, JSON or NDJSON text, or { url } to fetch one.');
  }
  if (isBlob(source)) return { kind: 'load', load: () => readBlob(source, {}), reloadable: false, refresh: null, diagnostics: [] };
  if (isResponse(source)) return { kind: 'load', load: () => readResponse(source, {}, null), reloadable: false, refresh: null, diagnostics: [] };
  if (source instanceof URL) return urlPlan({ url: source });
  if (isBytes(source)) {
    const bytes = bytesOf(source);
    return { kind: 'load', load: () => parseBytes(bytes), reloadable: false, refresh: null, diagnostics: [] };
  }
  if (isThenable(source)) {
    return { kind: 'load', load: (signal) => resolve(source, signal, 0), reloadable: false, refresh: null, diagnostics: [] };
  }
  if (!isRecord(source)) return invalid('Lens needs rows, columns, a query result, text, a file, a URL or a function that returns one of those.');
  if ('url' in source) return urlPlan(source);
  if ('text' in source) {
    if (typeof source.text !== 'string') invalid('text must be a string.');
    const options = parseOptions(source);
    return { kind: 'ready', outcome: attempt(() => parseText(source.text as string, options)) };
  }
  if ('file' in source) {
    const options = parseOptions(source);
    const file = source.file;
    if (isBlob(file)) return { kind: 'load', load: () => readBlob(file, options), reloadable: false, refresh: null, diagnostics: [] };
    if (isResponse(file)) return { kind: 'load', load: () => readResponse(file, options, null), reloadable: false, refresh: null, diagnostics: [] };
    if (isBytes(file)) {
      const bytes = bytesOf(file);
      return { kind: 'load', load: () => parseBytes(bytes, options), reloadable: false, refresh: null, diagnostics: [] };
    }
    return invalid('file must be a File, a Blob, a Response or bytes.');
  }
  try {
    return { kind: 'ready', outcome: normalizeData(source) };
  } catch (error) {
    if (error instanceof DataFailure) return invalid(error.detail.message);
    throw error;
  }
}

function attempt(read: () => Outcome): Outcome {
  try {
    return read();
  } catch (error) {
    return errorOutcome(error);
  }
}

const loaderFailed = (): never =>
  fail('loader', 'The data could not be loaded: the function or promise that supplies it failed.', {
    hint: 'Check the function passed to Lens; its error is not shown here because it could hold data.',
  });

/** What a function or a promise produces, read in turn. */
async function resolve(value: unknown, signal: AbortSignal, depth: number): Promise<Outcome> {
  if (depth > MAX_NESTING) fail('unsupported', 'The data source returned another source too many times over.');
  if (typeof value === 'function' || isThenable(value)) {
    let result: unknown;
    try {
      result = typeof value === 'function' ? await (value as (context: { signal: AbortSignal }) => unknown)({ signal }) : await value;
    } catch (error) {
      if (signal.aborted) throw error;
      return loaderFailed();
    }
    return resolve(result, signal, depth + 1);
  }
  const inner = planSource(value);
  switch (inner.kind) {
    case 'rows':
      return { kind: 'rows', rows: inner.rows };
    case 'ready':
      return inner.outcome;
    case 'invalid':
      return fail('unsupported', `The data source returned something Lens cannot read. ${inner.message}`);
    default:
      return inner.load(signal);
  }
}

/** The plan for any value passed as a source. Never throws. */
export function planSource(source: unknown): SourcePlan {
  try {
    return plan(source);
  } catch (error) {
    if (error instanceof Invalid) return { kind: 'invalid', message: error.message };
    return { kind: 'invalid', message: 'The data passed to Lens could not be read.' };
  }
}

