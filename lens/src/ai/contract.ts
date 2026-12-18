/**
 * The provider-neutral wire contract between Lens and the host's AI endpoint, and the
 * limits Lens holds it to. The types are in src/types.ts ("AI chat"); README "AI" documents
 * them for hosts, and scripts/ai-relay.mjs shows one relay to one provider.
 *
 * Lens never trusts what comes back: `readResponse` accepts a reply only in the exact shape
 * below, within the stated sizes, and everything else counts as a failed call (the chat then
 * answers locally and says so).
 */
import type { AiResponse, AiToolCall } from '../types';

export const AI_PROTOCOL = 'fusionlens.ai/1' as const;
/** With share "rows", at most this many source rows leave the page. */
export const AI_SHARED_ROWS = 200;
/** Category values and axis keys described per field. The rest are counted, not listed. */
export const AI_MAX_VALUES = 100;
export const AI_MAX_KEYS = 200;
/** Model rounds per question: each round may ask for checks; the last must reply. */
export const AI_MAX_ROUNDS = 4;
/** One round trip to the host's endpoint. */
export const AI_ROUND_TIMEOUT_MS = 20_000;
/** Earlier turns sent with a question, when they are on the same data. */
export const AI_HISTORY_TURNS = 6;
export const AI_MAX_TEXT = 4_000;
export const AI_MAX_TOOL_CALLS = 8;
/** Provider state carried with an assistant turn, measured as JSON. */
export const AI_MAX_OPAQUE = 65_536;

const STOPS: readonly AiResponse['stop'][] = ['end', 'tools', 'refused', 'length'];
const RESPONSE_KEYS = ['text', 'toolCalls', 'stop', 'opaque', 'model'];
const CALL_KEYS = ['id', 'name', 'input'];

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/** The JSON size of a value, or Infinity when it cannot be serialized. */
export function jsonSize(value: unknown): number {
  try {
    const text = JSON.stringify(value);
    return typeof text === 'string' ? text.length : Infinity;
  } catch {
    return Infinity;
  }
}

/** A plain JSON copy, so nothing the host's function returns stays shared with it. */
function plain<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

function readCall(value: unknown): AiToolCall | null {
  if (!isRecord(value)) return null;
  if (Object.keys(value).some((key) => !CALL_KEYS.includes(key))) return null;
  const { id, name, input } = value;
  if (typeof id !== 'string' || id.length === 0 || id.length > 128) return null;
  if (typeof name !== 'string' || name.length === 0 || name.length > 64) return null;
  if (input !== undefined && !isRecord(input)) return null;
  return { id, name, input: input === undefined ? {} : plain(input) };
}

/** The endpoint's reply in the contract's shape, or null when it is not one. */
export function readResponse(value: unknown): AiResponse | null {
  try {
    if (!isRecord(value)) return null;
    if (Object.keys(value).some((key) => !RESPONSE_KEYS.includes(key))) return null;
    const { text, toolCalls, stop, opaque, model } = value;
    if (typeof text !== 'string' || text.length > AI_MAX_TEXT) return null;
    if (typeof stop !== 'string' || !(STOPS as readonly string[]).includes(stop)) return null;
    if (model !== undefined && (typeof model !== 'string' || model.length > 128)) return null;
    const response: AiResponse = { text, stop: stop as AiResponse['stop'] };
    if (toolCalls !== undefined) {
      if (!Array.isArray(toolCalls) || toolCalls.length > AI_MAX_TOOL_CALLS) return null;
      const calls = toolCalls.map(readCall);
      if (calls.some((call) => call === null)) return null;
      const ids = new Set(calls.map((call) => (call as AiToolCall).id));
      if (ids.size !== calls.length) return null;
      if (calls.length > 0) response.toolCalls = calls as AiToolCall[];
    }
    if (response.stop === 'tools' && !response.toolCalls) return null;
    if (opaque !== undefined && opaque !== null) {
      if (jsonSize(opaque) > AI_MAX_OPAQUE) return null;
      response.opaque = plain(opaque);
    }
    if (typeof model === 'string') response.model = model;
    return response;
  } catch {
    return null;
  }
}

/** Why a round trip failed, in words a viewer can read. Never the response body. */
export class AiTransportError extends Error {
  constructor(
    readonly kind: 'timeout' | 'network' | 'status' | 'invalid' | 'refused' | 'length' | 'cancelled',
    readonly status?: number,
  ) {
    super(kind);
    this.name = 'AiTransportError';
  }

  /** The note shown with the local answer that replaces the AI's. */
  get note(): string {
    switch (this.kind) {
      case 'timeout':
        return "The AI service did not answer in time, so this is Lens's local answer.";
      case 'status':
        return `The AI service answered with an error${this.status ? ` (HTTP ${this.status})` : ''}, so this is Lens's local answer.`;
      case 'invalid':
        return "The AI service's reply was not in the form Lens accepts, so this is Lens's local answer.";
      case 'refused':
        return "The AI service declined this question, so this is Lens's local answer.";
      case 'length':
        return "The AI service's reply was cut short, so this is Lens's local answer.";
      case 'cancelled':
        return 'The question was cancelled.';
      default:
        return "The AI service could not be reached, so this is Lens's local answer.";
    }
  }
}
