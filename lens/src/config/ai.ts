/**
 * Validators for the AI chat options: `ai` in its "host" mode, and `ui.chat`.
 * Hand-written to the schema's rules (FusionLens-Config.schema.json); the differential test
 * in ai-config.test.ts proves they return the schema's verdict.
 *
 * Three rules are deliberately stricter than the schema, because JSON cannot state them:
 *   ai.request     must be a function. The schema admits only "not a JSON value" there.
 *   ui.chat.target must be a CSS selector or an Element. The schema admits any object.
 *   ai.endpoint    must not contain "." or ".." path segments (as ai.tokenEndpoint).
 */
import type { AiHostConfig, AiShare, ResolvedChatUi } from '../types';
import type { Sink } from './internal';
import { UNREADABLE, codePointLength, isArray, isObject, listOf, pointer, quote, readObject, show } from './internal';

/** Keys of `ai` that only the "host" mode takes. */
export const AI_HOST_KEYS = ['endpoint', 'headers', 'request', 'share', 'context'] as const;
const SHARES: readonly AiShare[] = ['lexicon', 'rows'];
const CHAT_KEYS = ['position', 'width', 'open', 'target'];
const CONTEXT_KEYS = ['text'];
const POSITIONS = ['right', 'left'] as const;

/** Widths of the docked chat, in CSS pixels. */
export const CHAT_WIDTH = { min: 280, max: 640, default: 360 } as const;
const RE_ENDPOINT = /^\/[A-Za-z0-9._~/-]+$/;
/** An HTTP header name: the RFC 9110 token characters. */
const RE_HEADER_NAME = /^[A-Za-z0-9!#$%&'*+.^_`|~-]{1,64}$/;
/** Visible ASCII and space: what every browser sends unchanged. */
const RE_HEADER_VALUE = /^[\x20-\x7E]*$/;
const HEADER_VALUE_MAX = 1024;
const HEADERS_MAX = 16;
const CONTEXT_ITEMS_MAX = 8;
const CONTEXT_TEXT_MAX = 500;
const TARGET_MAX = 256;

type Entries = Map<string, unknown>;

const given = (entries: Entries, key: string): unknown => {
  const value = entries.get(key);
  return value === UNREADABLE ? undefined : value;
};

function rejectUnknown(entries: Entries, allowed: readonly string[], path: string, name: string, sink: Sink): void {
  for (const key of entries.keys()) {
    if (allowed.includes(key)) continue;
    sink.add({ code: 'unknown-option', path: pointer(path, key), message: `Unknown option "${name}.${quote(key).slice(1, -1)}". Allowed here: ${allowed.join(', ')}.` });
    if (sink.full) return;
  }
}

/** A same-origin path, as ai.tokenEndpoint. */
function endpointPath(value: unknown, sink: Sink): string | undefined {
  const path = '/ai/endpoint';
  const allowed = 'the same-origin path of your own AI endpoint, such as "/api/lens/chat"';
  if (typeof value !== 'string') {
    sink.add({ code: 'invalid-type', path, message: `"ai.endpoint" must be ${allowed}; got ${show(value)}.` });
    return undefined;
  }
  if (value.startsWith('//')) {
    sink.add({ code: 'invalid-value', path, message: `"ai.endpoint" must be ${allowed}. A path starting with "//" points at another host; got ${show(value)}. To reach another host, pass "ai.request" in code.` });
    return undefined;
  }
  if (!RE_ENDPOINT.test(value)) {
    sink.add({ code: 'invalid-value', path, message: `"ai.endpoint" must be ${allowed}: it starts with "/" and uses only letters, digits and . _ ~ / - (no scheme, host, query or fragment); got ${show(value)}.` });
    return undefined;
  }
  const segments = value.split('/');
  if (segments.includes('.') || segments.includes('..')) {
    // Stricter than the schema: a dot segment makes the fetched path differ from the configured one.
    sink.add({ code: 'dot-segment', path, message: `"ai.endpoint" must not contain "." or ".." path segments; got ${show(value)}. Write the final path, such as "/api/lens/chat".` });
    return undefined;
  }
  return value;
}

function headerMap(value: unknown, sink: Sink): Record<string, string> | undefined {
  const path = '/ai/headers';
  if (!isObject(value)) {
    sink.add({ code: 'invalid-type', path, message: `"ai.headers" must be an object of header names and string values, such as { "X-CSRF-Token": "…" }; got ${show(value)}.` });
    return undefined;
  }
  const entries = readObject(value, path, sink);
  if (!entries) return undefined;
  if (entries.size > HEADERS_MAX) {
    sink.add({ code: 'invalid-value', path, message: `"ai.headers" lists ${entries.size} headers; at most ${HEADERS_MAX} are allowed.` });
  }
  const headers: Record<string, string> = Object.create(null) as Record<string, string>;
  let ok = true;
  for (const [name, raw] of entries) {
    if (sink.full) break;
    const at = pointer(path, name);
    if (!RE_HEADER_NAME.test(name)) {
      ok = false;
      sink.add({ code: 'invalid-value', path: at, message: `"ai.headers" has a header name that is not a valid HTTP token of 1 to 64 characters: ${quote(name)}.` });
    }
    if (raw === UNREADABLE) {
      ok = false;
      continue;
    }
    if (typeof raw !== 'string') {
      ok = false;
      sink.add({ code: 'invalid-type', path: at, message: `The "ai.headers" value for ${quote(name)} must be a string; got ${show(raw)}.` });
    } else if (codePointLength(raw) > HEADER_VALUE_MAX || !RE_HEADER_VALUE.test(raw)) {
      ok = false;
      sink.add({ code: 'invalid-value', path: at, message: `The "ai.headers" value for ${quote(name)} must be at most ${HEADER_VALUE_MAX} characters of visible ASCII and spaces.` });
    } else {
      headers[name] = raw;
    }
  }
  return ok ? { ...headers } : undefined;
}

function contextOptions(value: unknown, sink: Sink): { text?: string[] } | undefined {
  const path = '/ai/context';
  if (!isObject(value)) {
    sink.add({ code: 'invalid-type', path, message: `"ai.context" must be an object such as { "text": ["Figures are for the EMEA sales team."] }; got ${show(value)}.` });
    return undefined;
  }
  const entries = readObject(value, path, sink);
  if (!entries) return undefined;
  rejectUnknown(entries, CONTEXT_KEYS, path, 'ai.context', sink);
  const raw = given(entries, 'text');
  if (raw === undefined) return {};
  const at = '/ai/context/text';
  if (!isArray(raw)) {
    sink.add({ code: 'invalid-type', path: at, message: `"ai.context.text" must be an array of up to ${CONTEXT_ITEMS_MAX} short sentences; got ${show(raw)}.` });
    return undefined;
  }
  let length = -1;
  try {
    length = raw.length;
  } catch {
    length = -1;
  }
  if (length < 0) {
    sink.add({ code: 'unreadable-option', path: at, message: '"ai.context.text" could not be read. Pass a plain array of strings.' });
    return undefined;
  }
  if (length > CONTEXT_ITEMS_MAX) {
    sink.add({ code: 'invalid-value', path: at, message: `"ai.context.text" lists ${length} items; at most ${CONTEXT_ITEMS_MAX} are allowed.` });
    return undefined;
  }
  const text: string[] = [];
  let ok = true;
  for (let index = 0; index < length; index += 1) {
    let item: unknown;
    try {
      item = raw[index];
    } catch {
      item = UNREADABLE;
    }
    const itemAt = pointer(at, index);
    if (typeof item !== 'string') {
      ok = false;
      sink.add({ code: 'invalid-type', path: itemAt, message: `"ai.context.text[${index}]" must be a string; got ${item === UNREADABLE ? 'a value that could not be read' : show(item)}.` });
    } else if (item.length === 0 || codePointLength(item) > CONTEXT_TEXT_MAX) {
      ok = false;
      sink.add({ code: 'invalid-value', path: itemAt, message: `"ai.context.text[${index}]" must be 1 to ${CONTEXT_TEXT_MAX} characters long.` });
    } else {
      text.push(item);
    }
  }
  return ok ? { text } : undefined;
}

/**
 * The "host" mode of `ai`, after `mode` itself has been read. Returns the resolved options,
 * with `share` defaulted to "lexicon", or undefined when anything is wrong (reported).
 */
export function hostAiOptions(entries: Entries, sink: Sink): AiHostConfig | undefined {
  const before = sink.list.length;
  if (entries.get('tokenEndpoint') !== undefined) {
    sink.add({
      code: 'conflicting-options',
      path: '/ai/tokenEndpoint',
      message: '"ai.tokenEndpoint" belongs to the "intent" and "customer" modes. In the "host" mode give "ai.endpoint" (the same-origin path of your own AI endpoint) or "ai.request".',
    });
  }

  const rawEndpoint = entries.get('endpoint');
  const rawRequest = entries.get('request');
  let endpoint: string | undefined;
  let request: AiHostConfig['request'];
  if (rawEndpoint !== undefined && rawRequest !== undefined) {
    sink.add({
      code: 'conflicting-options',
      path: '/ai/request',
      message: '"ai.endpoint" and "ai.request" cannot both be set: Lens either posts to your endpoint or calls your function. Remove one.',
    });
  } else if (rawEndpoint === undefined && rawRequest === undefined) {
    sink.add({
      code: 'missing-required',
      path: '/ai/endpoint',
      message: '"ai.endpoint" is required when "ai.mode" is "host": give the same-origin path of your own AI endpoint, such as "/api/lens/chat", or pass "ai.request" in code.',
    });
  }
  if (rawEndpoint !== undefined && rawEndpoint !== UNREADABLE) endpoint = endpointPath(rawEndpoint, sink);
  if (rawRequest !== undefined && rawRequest !== UNREADABLE) {
    if (typeof rawRequest === 'function') {
      request = rawRequest as AiHostConfig['request'];
    } else {
      // Stricter than the schema, which can only say "not a JSON value".
      sink.add({ code: 'invalid-type', path: '/ai/request', message: `"ai.request" must be a function (payload, signal) => Promise<response>, set in code; got ${show(rawRequest)}.` });
    }
  }

  let headers: Record<string, string> | undefined;
  const rawHeaders = entries.get('headers');
  if (rawHeaders !== undefined) {
    if (rawEndpoint === undefined) {
      sink.add({
        code: 'conflicting-options',
        path: '/ai/headers',
        message: '"ai.headers" is only used with "ai.endpoint". With "ai.request" your function sets its own headers.',
      });
    } else if (rawHeaders !== UNREADABLE) {
      headers = headerMap(rawHeaders, sink);
    }
  }

  let share: AiShare = 'lexicon';
  const rawShare = given(entries, 'share');
  if (rawShare !== undefined) {
    if (typeof rawShare === 'string' && (SHARES as readonly string[]).includes(rawShare)) share = rawShare as AiShare;
    else sink.add({ code: typeof rawShare === 'string' ? 'invalid-value' : 'invalid-type', path: '/ai/share', message: `"ai.share" must be ${listOf(SHARES)}; got ${show(rawShare)}.` });
  }

  let context: { text?: string[] } | undefined;
  const rawContext = given(entries, 'context');
  if (rawContext !== undefined) context = contextOptions(rawContext, sink);

  if (sink.list.length !== before) return undefined;
  const config: AiHostConfig = { mode: 'host' };
  if (endpoint !== undefined) config.endpoint = endpoint;
  if (headers !== undefined) config.headers = headers;
  if (request !== undefined) config.request = request;
  config.share = share;
  if (context !== undefined) config.context = context;
  return config;
}

/** True for a DOM element from any window (the host may pass one from an iframe it controls). */
function isElement(value: unknown): value is Element {
  try {
    return typeof value === 'object' && value !== null && (value as Node).nodeType === 1 && typeof (value as Element).getBoundingClientRect === 'function';
  } catch {
    return false;
  }
}

/** `ui.chat`, with its defaults applied. undefined when anything is wrong (reported). */
export function chatOptions(value: unknown, sink: Sink): ResolvedChatUi | undefined {
  const path = '/ui/chat';
  if (!isObject(value)) {
    sink.add({ code: 'invalid-type', path, message: `"ui.chat" must be an object such as { "position": "right", "width": 360 }; got ${show(value)}.` });
    return undefined;
  }
  const before = sink.list.length;
  const entries = readObject(value, path, sink);
  if (!entries) return undefined;
  rejectUnknown(entries, CHAT_KEYS, path, 'ui.chat', sink);
  const chat: ResolvedChatUi = { position: 'right', width: CHAT_WIDTH.default, open: false };

  const position = given(entries, 'position');
  if (position !== undefined) {
    if (position === 'right' || position === 'left') chat.position = position;
    else sink.add({ code: typeof position === 'string' ? 'invalid-value' : 'invalid-type', path: '/ui/chat/position', message: `"ui.chat.position" must be ${listOf(POSITIONS)}; got ${show(position)}.` });
  }

  const width = given(entries, 'width');
  if (width !== undefined) {
    if (typeof width !== 'number' || !Number.isInteger(width)) {
      sink.add({ code: typeof width === 'number' ? 'invalid-value' : 'invalid-type', path: '/ui/chat/width', message: `"ui.chat.width" must be a whole number of CSS pixels from ${CHAT_WIDTH.min} to ${CHAT_WIDTH.max}; got ${show(width)}.` });
    } else if (width < CHAT_WIDTH.min || width > CHAT_WIDTH.max) {
      sink.add({ code: 'invalid-value', path: '/ui/chat/width', message: `"ui.chat.width" must be from ${CHAT_WIDTH.min} to ${CHAT_WIDTH.max} CSS pixels; got ${width}.` });
    } else {
      chat.width = width;
    }
  }

  const open = given(entries, 'open');
  if (open !== undefined) {
    if (typeof open === 'boolean') chat.open = open;
    else sink.add({ code: 'invalid-type', path: '/ui/chat/open', message: `"ui.chat.open" must be true or false; got ${show(open)}.` });
  }

  const target = given(entries, 'target');
  if (target !== undefined) {
    if (typeof target === 'string') {
      if (target.length === 0 || codePointLength(target) > TARGET_MAX) {
        sink.add({ code: 'invalid-value', path: '/ui/chat/target', message: `"ui.chat.target" must be a CSS selector of 1 to ${TARGET_MAX} characters, or an element.` });
      } else {
        chat.target = target;
      }
    } else if (isElement(target)) {
      chat.target = target;
    } else {
      // Stricter than the schema, which cannot tell an element from any other object.
      sink.add({ code: 'invalid-type', path: '/ui/chat/target', message: `"ui.chat.target" must be a CSS selector such as "#inspector", or an element; got ${show(target)}.` });
    }
  }
  return sink.list.length === before ? chat : undefined;
}
