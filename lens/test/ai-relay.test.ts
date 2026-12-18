/**
 * scripts/ai-relay.mjs against a mock of the Messages API: the translation both ways, the
 * HTTP surface, and that nothing from upstream (the key above all) reaches the browser.
 * No real API is called.
 */
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterEach, describe, expect, it, vi } from 'vitest';

// A plain .mjs script, loaded the way Node would load it.
const RELAY = '../scripts/ai-relay.mjs';
type Relay = {
  PROTOCOL: string;
  DEFAULT_MODEL: string;
  toProviderRequest(payload: unknown, options?: unknown): Record<string, any>;
  fromProviderResponse(message: unknown): Record<string, any>;
  createRelay(options: Record<string, unknown>): (req: unknown, res: unknown) => Promise<void>;
};
const load = async (): Promise<Relay> => (await import(/* @vite-ignore */ RELAY)) as Relay;

const PAYLOAD = {
  protocol: 'fusionlens.ai/1',
  system: 'You word the replies of Lens.',
  view: { title: 'Revenue', revision: 1, rowCount: 4, metrics: [], dimensions: [], axes: [], declarations: [], checks: [] },
  context: [],
  tools: [{ name: 'compare', description: 'The change between two observations.', parameters: { type: 'object', properties: { measure: { type: 'string' } }, required: ['measure'] } }],
  toolChoice: 'auto',
  share: 'lexicon',
  messages: [
    { role: 'user', text: 'How did revenue change?' },
    { role: 'assistant', text: '', toolCalls: [{ id: 'toolu_1', name: 'compare', input: { measure: 'revenue' } }], opaque: { provider: 'anthropic', content: [{ type: 'thinking', thinking: '', signature: 'sig' }, { type: 'tool_use', id: 'toolu_1', name: 'compare', input: { measure: 'revenue' } }] } },
    { role: 'tool', results: [{ callId: 'toolu_1', status: 'ok', tool: 'compare', claims: [{ id: 'net', value: '-15000', formatted: '−$15,000' }] }, { callId: 'toolu_2', status: 'refused', tool: 'contribution', reason: 'No partition.' }] },
  ],
};

let server: ReturnType<typeof createServer> | null = null;
afterEach(() => {
  server?.close();
  server = null;
});

describe('translation', () => {
  it('turns Lens’s payload into a Messages API request with tools', async () => {
    const relay = await load();
    const request = relay.toProviderRequest(PAYLOAD);
    expect(relay.DEFAULT_MODEL).toBe('claude-opus-5-5');
    expect(request).toMatchObject({
      model: 'claude-opus-5-5',
      max_tokens: 16000,
      system: 'You word the replies of Lens.',
      output_config: { effort: 'medium' },
      tool_choice: { type: 'auto' },
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
    });
    expect(request.tools).toEqual([{ name: 'compare', description: 'The change between two observations.', input_schema: PAYLOAD.tools[0]!.parameters }]);
    expect(request.messages[0]).toEqual({ role: 'user', content: 'How did revenue change?' });
    // The assistant turn goes back exactly as the API returned it, thinking block included.
    expect(request.messages[1]).toEqual({ role: 'assistant', content: PAYLOAD.messages[1]!.opaque!.content });
    // Every result of the round in one user turn, refusals marked as errors.
    expect(request.messages[2].role).toBe('user');
    expect(request.messages[2].content).toHaveLength(2);
    expect(request.messages[2].content[0]).toMatchObject({ type: 'tool_result', tool_use_id: 'toolu_1' });
    expect(JSON.parse(request.messages[2].content[0].content)).toMatchObject({ status: 'ok', claims: [{ id: 'net' }] });
    expect(request.messages[2].content[1]).toMatchObject({ tool_use_id: 'toolu_2', is_error: true });
    expect(relay.toProviderRequest({ ...PAYLOAD, toolChoice: 'none' }).tool_choice).toEqual({ type: 'none' });
  });

  it('rebuilds an assistant turn without provider state from its text and calls', async () => {
    const relay = await load();
    const request = relay.toProviderRequest({ ...PAYLOAD, messages: [PAYLOAD.messages[0], { role: 'assistant', text: 'Checking.', toolCalls: [{ id: 'a', name: 'compare', input: {} }] }] });
    expect(request.messages[1]).toEqual({ role: 'assistant', content: [{ type: 'text', text: 'Checking.' }, { type: 'tool_use', id: 'a', name: 'compare', input: {} }] });
  });

  it('turns the reply into Lens’s response: tool calls, final text, refusals, cut-offs', async () => {
    const relay = await load();
    const tools = relay.fromProviderResponse({
      model: 'claude-opus-5-5',
      stop_reason: 'tool_use',
      content: [{ type: 'thinking', thinking: '', signature: 's' }, { type: 'text', text: 'Let me check.' }, { type: 'tool_use', id: 'toolu_9', name: 'rank', input: { measure: 'revenue', by: 'region' } }],
    });
    expect(tools).toMatchObject({ text: 'Let me check.', stop: 'tools', toolCalls: [{ id: 'toolu_9', name: 'rank', input: { measure: 'revenue', by: 'region' } }], model: 'claude-opus-5-5' });
    expect(tools.opaque.content).toHaveLength(3);
    expect(relay.fromProviderResponse({ stop_reason: 'end_turn', content: [{ type: 'text', text: 'Revenue fell by $15,000.' }] })).toMatchObject({ text: 'Revenue fell by $15,000.', stop: 'end' });
    expect(relay.fromProviderResponse({ stop_reason: 'refusal', content: [], stop_details: { category: 'cyber' } })).toEqual({ text: '', stop: 'refused' });
    expect(relay.fromProviderResponse({ stop_reason: 'max_tokens', content: [{ type: 'text', text: 'Rev' }] }).stop).toBe('length');
  });
});

describe('over HTTP', () => {
  async function start(call: (request: unknown) => Promise<unknown>, extra: Record<string, unknown> = {}) {
    const relay = await load();
    server = createServer(relay.createRelay({ call, ...extra }) as never);
    await new Promise<void>((resolve) => server!.listen(0, '127.0.0.1', resolve));
    const { port } = server.address() as AddressInfo;
    return `http://127.0.0.1:${port}/api/lens/chat`;
  }

  it('relays one round and returns Lens’s response, with no key and nothing from upstream', async () => {
    process.env.ANTHROPIC_API_KEY = 'sk-ant-test-key-never-sent';
    const call = vi.fn(async () => ({ model: 'claude-opus-5-5', stop_reason: 'end_turn', content: [{ type: 'text', text: 'Revenue fell by $15,000.' }] }));
    const url = await start(call);
    const response = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json', Cookie: 'session=abc' }, body: JSON.stringify(PAYLOAD) });
    const text = await response.text();
    expect(response.status).toBe(200);
    expect(JSON.parse(text)).toMatchObject({ text: 'Revenue fell by $15,000.', stop: 'end' });
    expect(text).not.toContain('sk-ant');
    expect(JSON.stringify([...response.headers])).not.toContain('sk-ant');
    // The browser's cookies and headers are not forwarded to the model.
    expect(JSON.stringify(call.mock.calls)).not.toContain('session=abc');
    delete process.env.ANTHROPIC_API_KEY;
  });

  it('maps an upstream failure to a plain 502 without its body', async () => {
    const url = await start(async () => {
      throw Object.assign(new Error('401 invalid x-api-key sk-ant-leak'), { status: 401 });
    });
    const response = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(PAYLOAD) });
    expect(response.status).toBe(502);
    expect(await response.text()).not.toContain('sk-ant');
  });

  it('refuses what is not Lens’s payload, other methods and paths, and a foreign origin', async () => {
    const call = vi.fn();
    const url = await start(call, { allowedOrigin: 'https://app.example' });
    const post = (body: unknown, headers: Record<string, string> = {}) =>
      fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(body) });
    expect((await post({ hello: 'world' })).status).toBe(400);
    expect((await post(PAYLOAD, { Origin: 'https://evil.example' })).status).toBe(403);
    expect((await fetch(url)).status).toBe(405);
    expect((await fetch(url.replace('/api/lens/chat', '/other'), { method: 'POST' })).status).toBe(404);
    expect(call).not.toHaveBeenCalled();
  });
});
