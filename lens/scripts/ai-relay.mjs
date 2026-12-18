// A server-side relay between Lens's chat and the Anthropic Messages API, with tool use.
//
// Lens (in the browser) POSTs a provider-neutral payload to the host's own endpoint:
//   { protocol: "fusionlens.ai/1", system, view, context, tools, toolChoice, messages, share }
// This relay turns it into one Messages API request, and the model's reply into Lens's
// response:
//   { text, toolCalls?: [{ id, name, input }], stop: "end" | "tools" | "refused" | "length", opaque?, model? }
// Lens runs every tool call itself, in the browser, through its exact engine, and sends the
// results back on the next request. The relay never computes, stores or logs data.
//
// The API key is read on the server from ANTHROPIC_API_KEY and never leaves it: it is not in
// any response, error or header the browser sees. Mount this behind the host's own session
// check (see `authorize` below); Lens posts with same-origin credentials, so the host's
// cookies arrive here as on any other route.
//
//   npm install @anthropic-ai/sdk          (on the server; Lens itself has no dependencies)
//   ANTHROPIC_API_KEY=... node scripts/ai-relay.mjs
//
//   PORT                 default 8787
//   LENS_RELAY_PATH      default /api/lens/chat
//   LENS_AI_MODEL        default claude-opus-5-5
//   LENS_AI_EFFORT       low | medium | high | xhigh | max, default medium (the model's own default, stated)
//   LENS_ALLOWED_ORIGIN  when set, a request whose Origin header differs is refused
//
// Then point Lens at it:  FusionLens.init(FusionCharts, { ai: { mode: 'host', endpoint: '/api/lens/chat' } })
// The endpoint must be same-origin with the page: proxy this path from the app's own server.
//
// ── Adapting it to another provider ───────────────────────────────────────────────────────
// Only toProviderRequest() and fromProviderResponse() know about Anthropic. For another
// provider, rewrite those two functions and keep everything else:
//   - OpenAI (Responses or Chat Completions): tools become { type: "function", name,
//     description, parameters }; assistant tool calls are function_call items (or
//     tool_calls with JSON-string arguments: JSON.parse them); results go back as
//     function_call_output / role "tool" messages keyed by call id; toolChoice "none" maps
//     to tool_choice "none". Map finish reasons to Lens's stop values.
//   - Google Gemini: tools become functionDeclarations; results are functionResponse parts;
//     toolConfig.functionCallingConfig.mode "NONE" for the last round.
//   - Amazon Bedrock, Google Vertex AI, Microsoft Foundry (Claude): use that platform's
//     client from the Anthropic SDK (AnthropicBedrockMantle, AnthropicVertex,
//     AnthropicFoundry); the request body is the same. Server-side `fallbacks` is not
//     offered there: drop it, or use the SDK's client-side refusal middleware.
// Keep the opaque round-trip if the provider has state that must come back with an
// assistant turn (reasoning items, thinking signatures), and cap it at 64 KB.
// ──────────────────────────────────────────────────────────────────────────────────────────
import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';

export const PROTOCOL = 'fusionlens.ai/1';
export const DEFAULT_MODEL = 'claude-opus-5-5';
const MAX_BODY = 512 * 1024;
const MAX_MESSAGES = 64;
const MAX_OPAQUE = 64 * 1024;
const EFFORTS = new Set(['low', 'medium', 'high', 'xhigh', 'max']);

export class RelayError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

const isRecord = (value) => typeof value === 'object' && value !== null && !Array.isArray(value);

/** A tool result as the model reads it: everything Lens sent except the id it answers. */
function resultContent(result) {
  const { callId: _callId, ...rest } = result;
  return JSON.stringify(rest);
}

/** Lens's messages as Messages API turns. */
function toMessages(messages) {
  const out = [];
  for (const message of messages) {
    if (message.role === 'user') {
      out.push({ role: 'user', content: String(message.text ?? '') });
    } else if (message.role === 'assistant') {
      // Content this relay returned earlier goes back unchanged, thinking blocks included.
      const opaque = isRecord(message.opaque) && message.opaque.provider === 'anthropic' && Array.isArray(message.opaque.content) ? message.opaque.content : null;
      if (opaque) {
        out.push({ role: 'assistant', content: opaque });
        continue;
      }
      const content = [];
      if (typeof message.text === 'string' && message.text.trim() !== '') content.push({ type: 'text', text: message.text });
      for (const call of message.toolCalls ?? []) content.push({ type: 'tool_use', id: call.id, name: call.name, input: isRecord(call.input) ? call.input : {} });
      if (content.length > 0) out.push({ role: 'assistant', content });
    } else if (message.role === 'tool') {
      // Every result of one round in one user turn.
      out.push({
        role: 'user',
        content: (message.results ?? []).map((result) => ({
          type: 'tool_result',
          tool_use_id: result.callId,
          content: resultContent(result),
          ...(result.status === 'ok' ? {} : { is_error: true }),
        })),
      });
    }
  }
  return out;
}

/** Check the shape of what the browser sent. Throws RelayError(400) when it is not Lens's payload. */
export function readPayload(body) {
  if (!isRecord(body) || body.protocol !== PROTOCOL) throw new RelayError(400, 'Not a Lens chat payload.');
  if (typeof body.system !== 'string' || !Array.isArray(body.messages) || !Array.isArray(body.tools)) throw new RelayError(400, 'Incomplete payload.');
  if (body.messages.length === 0 || body.messages.length > MAX_MESSAGES) throw new RelayError(400, 'Too many or too few messages.');
  for (const message of body.messages) {
    if (!isRecord(message) || !['user', 'assistant', 'tool'].includes(message.role)) throw new RelayError(400, 'Unknown message.');
  }
  for (const tool of body.tools) {
    if (!isRecord(tool) || typeof tool.name !== 'string' || !isRecord(tool.parameters)) throw new RelayError(400, 'Unknown tool.');
  }
  return body;
}

/** The Messages API request for one Lens payload. */
export function toProviderRequest(payload, options = {}) {
  const model = options.model ?? DEFAULT_MODEL;
  const effort = EFFORTS.has(options.effort) ? options.effort : 'medium';
  const request = {
    model,
    max_tokens: 16000,
    system: payload.system,
    messages: toMessages(payload.messages),
    output_config: { effort },
    // Claude Opus 5.5 declines some requests by policy; a server-side fallback answers them instead.
    betas: ['server-side-fallback-2026-07-01'],
    fallbacks: 'default',
  };
  if (payload.tools.length > 0) {
    request.tools = payload.tools.map((tool) => ({ name: tool.name, description: String(tool.description ?? ''), input_schema: tool.parameters }));
    // Forced tool use is not available on this model; "none" on the last round is.
    request.tool_choice = { type: payload.toolChoice === 'none' ? 'none' : 'auto' };
  }
  return request;
}

/** Lens's response for one Messages API reply. */
export function fromProviderResponse(message) {
  const blocks = Array.isArray(message?.content) ? message.content : [];
  // A refusal is checked before anything is read from the content.
  if (message?.stop_reason === 'refusal') return { text: '', stop: 'refused', ...(message.model ? { model: message.model } : {}) };
  const text = blocks.filter((block) => block?.type === 'text').map((block) => block.text).join('').trim().slice(0, 4000);
  const toolCalls = blocks
    .filter((block) => block?.type === 'tool_use')
    .slice(0, 8)
    .map((block) => ({ id: String(block.id), name: String(block.name), input: isRecord(block.input) ? block.input : {} }));
  const stop =
    message?.stop_reason === 'tool_use' && toolCalls.length > 0 ? 'tools'
      : message?.stop_reason === 'max_tokens' ? 'length'
        : 'end';
  const response = { text, stop };
  if (stop === 'tools') response.toolCalls = toolCalls;
  // The full content goes back with the next request, so thinking blocks stay with their turn.
  const opaque = { provider: 'anthropic', content: blocks };
  if (JSON.stringify(opaque).length <= MAX_OPAQUE) response.opaque = opaque;
  if (typeof message?.model === 'string') response.model = message.model;
  return response;
}

/** Calls the Messages API with the official SDK, loaded on first use. */
export function anthropicCaller() {
  let client = null;
  return async (request) => {
    if (!client) {
      const { default: Anthropic } = await import('@anthropic-ai/sdk');
      // Reads ANTHROPIC_API_KEY from the server's environment.
      client = new Anthropic();
    }
    return client.beta.messages.create(request);
  };
}

async function readBody(req) {
  let size = 0;
  const chunks = [];
  for await (const chunk of req) {
    size += chunk.length;
    if (size > MAX_BODY) throw new RelayError(413, 'Payload too large.');
    chunks.push(chunk);
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8'));
  } catch {
    throw new RelayError(400, 'Not JSON.');
  }
}

function send(res, status, body) {
  const text = JSON.stringify(body);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    'Content-Length': Buffer.byteLength(text),
  });
  res.end(text);
}

/**
 * The request handler. `call` sends one Messages API request (the SDK by default; tests pass
 * a mock). `authorize(req)` is the host's session check; by default it only compares the
 * Origin header with LENS_ALLOWED_ORIGIN when that is set.
 */
export function createRelay(options = {}) {
  const path = options.path ?? '/api/lens/chat';
  const call = options.call ?? anthropicCaller();
  const allowedOrigin = options.allowedOrigin ?? process.env.LENS_ALLOWED_ORIGIN;
  const authorize = options.authorize ?? ((req) => !allowedOrigin || req.headers.origin === undefined || req.headers.origin === allowedOrigin);
  const model = options.model ?? process.env.LENS_AI_MODEL ?? DEFAULT_MODEL;
  const effort = options.effort ?? process.env.LENS_AI_EFFORT ?? 'medium';
  return async (req, res) => {
    const url = new URL(req.url ?? '/', 'http://relay.local');
    if (url.pathname !== path) return send(res, 404, { error: 'Not found.' });
    if (req.method !== 'POST') return send(res, 405, { error: 'POST only.' });
    if (!authorize(req)) return send(res, 403, { error: 'Not allowed.' });
    if (!String(req.headers['content-type'] ?? '').startsWith('application/json')) return send(res, 415, { error: 'JSON only.' });
    try {
      const payload = readPayload(await readBody(req));
      const message = await call(toProviderRequest(payload, { model, effort }));
      return send(res, 200, fromProviderResponse(message));
    } catch (error) {
      // Nothing from upstream reaches the browser: no body, no headers, no key.
      if (error instanceof RelayError) return send(res, error.status, { error: error.message });
      const status = typeof error?.status === 'number' && error.status === 429 ? 429 : 502;
      return send(res, status, { error: status === 429 ? 'The model is busy. Try again shortly.' : 'The model could not be reached.' });
    }
  };
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;
if (isMain) {
  if (!process.env.ANTHROPIC_API_KEY) {
    console.error('Set ANTHROPIC_API_KEY in the server environment. It is read here and never sent to the browser.');
    process.exit(1);
  }
  const port = Number(process.env.PORT ?? 8787);
  const path = process.env.LENS_RELAY_PATH ?? '/api/lens/chat';
  createServer(createRelay({ path })).listen(port, '127.0.0.1', () => {
    console.log(`Lens AI relay on http://127.0.0.1:${port}${path} (model ${process.env.LENS_AI_MODEL ?? DEFAULT_MODEL})`);
  });
}
