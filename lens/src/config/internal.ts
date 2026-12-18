/**
 * Shared helpers for the config module: a bounded diagnostic sink, safe readers for
 * untrusted host objects, and small text utilities. Nothing here throws.
 */
import type { Diagnostic, ToolName } from '../types';

/** A pathological input cannot make the validator build an unbounded diagnostic list. */
export const MAX_DIAGNOSTICS = 100;

/** Stands in for a property whose getter threw. It was reported; it is not validated further. */
export const UNREADABLE: unique symbol = Symbol('fusionlens.unreadable');

export interface Problem {
  code: string;
  message: string;
  path: string;
  severity?: Diagnostic['severity'];
  field?: string;
  tool?: ToolName;
}

export interface Sink {
  readonly list: Diagnostic[];
  /** True once the cap is reached. Loops over host arrays stop when they see this. */
  readonly full: boolean;
  add(problem: Problem): void;
}

export function createSink(): Sink {
  const list: Diagnostic[] = [];
  let full = false;
  return {
    list,
    get full() {
      return full;
    },
    add(problem) {
      if (full) return;
      if (list.length >= MAX_DIAGNOSTICS) {
        full = true;
        list.push({
          code: 'too-many-problems',
          severity: 'error',
          message: `More than ${MAX_DIAGNOSTICS} problems were found; the rest are not listed. Fix the ones above and validate again.`,
          path: '',
        });
        return;
      }
      // Optional members are read as own properties: a polluted prototype adds nothing.
      const severity = prop(problem, 'severity');
      const field = prop(problem, 'field');
      const tool = prop(problem, 'tool');
      const diagnostic: Diagnostic = {
        code: problem.code,
        severity: severity === undefined ? 'error' : severity,
        message: problem.message,
        path: problem.path,
      };
      if (typeof field === 'string') diagnostic.field = field;
      if (typeof tool === 'string') diagnostic.tool = tool;
      list.push(diagnostic);
    },
  };
}

/** `Array.isArray` throws on a revoked proxy. */
export function isArray(value: unknown): value is unknown[] {
  try {
    return Array.isArray(value);
  } catch {
    return false;
  }
}

/** The JSON Schema meaning of "object": not null, not an array. */
export function isObject(value: unknown): value is object {
  return typeof value === 'object' && value !== null && !isArray(value);
}

const hasOwn = Object.prototype.hasOwnProperty;

/** An entry of a host-keyed record, never a member of Object.prototype such as "constructor". */
export function own<T>(record: Readonly<Record<string, T>>, key: string): T | undefined {
  return hasOwn.call(record, key) ? record[key] : undefined;
}

/** An own property of a typed object, or undefined. Inherited values are never returned. */
export function prop<T extends object, K extends keyof T>(object: T, key: K): T[K] | undefined {
  return hasOwn.call(object, key) ? object[key] : undefined;
}

/**
 * Defines an own data property. Plain assignment of a key named "__proto__" would change
 * the prototype instead of storing the entry.
 */
export function setOwn<T>(record: Record<string, T>, key: string, value: T): void {
  Object.defineProperty(record, key, { value, enumerable: true, writable: true, configurable: true });
}

/** JSON Schema string length counts Unicode code points, not UTF-16 code units. */
export function codePointLength(text: string): number {
  let count = 0;
  for (let i = 0; i < text.length; i++) {
    const unit = text.charCodeAt(i);
    if (unit >= 0xd800 && unit <= 0xdbff && i + 1 < text.length) {
      const next = text.charCodeAt(i + 1);
      if (next >= 0xdc00 && next <= 0xdfff) i++;
    }
    count++;
  }
  return count;
}

/** A string in double quotes, shortened so a message stays readable. */
export function quote(text: string, max = 60): string {
  return JSON.stringify(text.length > max ? `${text.slice(0, max)}…` : text);
}

/** Describes a received value for a message without walking into it. */
export function show(value: unknown): string {
  switch (typeof value) {
    case 'string':
      return quote(value);
    case 'number':
    case 'boolean':
      return String(value);
    case 'bigint':
      return `${String(value)}n`;
    case 'undefined':
      return 'undefined';
    case 'function':
      return 'a function';
    case 'symbol':
      return 'a symbol';
    default:
      return value === null ? 'null' : isArray(value) ? 'an array' : 'an object';
  }
}

/** `"a", "b" or "c"` */
export function listOf(values: readonly string[]): string {
  const quoted = values.map((value) => `"${value}"`);
  if (quoted.length <= 1) return quoted.join('');
  return `${quoted.slice(0, -1).join(', ')} or ${quoted[quoted.length - 1]}`;
}

/** Appends one RFC 6901 reference token. Over-long keys (never valid names) are shortened. */
export function pointer(base: string, key: string | number): string {
  const text = String(key);
  const token = text.length > 256 ? `${text.slice(0, 256)}…` : text;
  return `${base}/${token.replace(/~/g, '~0').replace(/\//g, '~1')}`;
}

/**
 * Reads the own enumerable string-keyed properties of a host object exactly once.
 * Inherited properties are never read, so a polluted prototype cannot supply options.
 * A getter that throws is reported and replaced by UNREADABLE.
 */
export function readObject(value: object, path: string, sink: Sink): Map<string, unknown> | undefined {
  let keys: string[];
  try {
    keys = Object.keys(value);
  } catch {
    sink.add({
      code: 'unreadable-option',
      path,
      message: `${path === '' ? 'The options object' : `The value at ${path}`} could not be read: listing its properties threw an error.`,
    });
    return undefined;
  }
  const entries = new Map<string, unknown>();
  for (const key of keys) {
    let entry: unknown;
    try {
      entry = (value as Record<string, unknown>)[key];
    } catch {
      entry = UNREADABLE;
      sink.add({
        code: 'unreadable-option',
        path: pointer(path, key),
        message: `Option ${quote(key)} could not be read: reading it threw an error. Pass plain data.`,
      });
    }
    entries.set(key, entry);
  }
  return entries;
}

/**
 * Visits each item of a host array once, by index. Stops early when the sink is full, so
 * a huge sparse array cannot stall the page. Returns the array length, or -1 when the
 * array itself could not be read.
 */
export function forEachItem(
  value: readonly unknown[],
  path: string,
  sink: Sink,
  visit: (item: unknown, index: number) => void,
): number {
  let length: number;
  try {
    length = value.length;
  } catch {
    length = Number.NaN;
  }
  if (typeof length !== 'number' || !Number.isInteger(length) || length < 0) {
    sink.add({
      code: 'unreadable-option',
      path,
      message: `The array at ${path} could not be read. Pass a plain array.`,
    });
    return -1;
  }
  for (let index = 0; index < length && !sink.full; index++) {
    let item: unknown;
    try {
      item = value[index];
    } catch {
      sink.add({
        code: 'unreadable-option',
        path: pointer(path, index),
        message: `Item ${index} of the array at ${path} could not be read: reading it threw an error.`,
      });
      continue;
    }
    visit(item, index);
  }
  return length;
}

/** The canonical form of a BCP 47 tag, or null when it is not a well-formed tag. */
export function canonicalLocale(tag: unknown): string | null {
  if (typeof tag !== 'string' || tag.length === 0) return null;
  try {
    const canonical = Intl.getCanonicalLocales(tag)[0];
    return typeof canonical === 'string' && canonical.length > 0 ? canonical : null;
  } catch {
    return null;
  }
}
