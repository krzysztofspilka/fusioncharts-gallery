// @vitest-environment jsdom
/**
 * The chat's flow with a mock transport: tool calls validated and run through the engine,
 * the number guard, refusals that stand, local fallback, expiry, and what leaves the page.
 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { AiConfig, AiPayload, AiResponse, ChatState } from '../types';
import { DATASET, ROWS, makeHost, scripted } from './__fixtures__/chat';
import { Conversation } from './conversation';
import type { ChatActivity } from './conversation';
import { createTransport } from './transport';
import type { Transport } from './transport';

const HOST_AI: AiConfig = { mode: 'host', endpoint: '/api/lens/chat', share: 'lexicon' };
const COMPARE = { tool: 'compare', id: 'call-1', input: { measure: 'revenue', axis: 'month', prior: '2026-02', current: '2026-03' } };
const callCompare: AiResponse = { text: '', stop: 'tools', toolCalls: [{ id: COMPARE.id, name: COMPARE.tool, input: COMPARE.input }] };

function chat(ai: AiConfig = HOST_AI, transport?: Transport, hostParts = makeHost()) {
  const activity: ChatActivity[] = [];
  const conversation = new Conversation({ host: hostParts.host, ai, document, transport, onActivity: (item) => activity.push(item) });
  const states: ChatState[] = [];
  conversation.subscribe((state) => states.push(state));
  return { conversation, activity, states, ...hostParts };
}

const settled = async (conversation: Conversation): Promise<ChatState> => {
  for (let i = 0; i < 50 && conversation.getState().busy; i += 1) await new Promise((resolve) => setTimeout(resolve, 0));
  return conversation.getState();
};
const lastTurn = (state: ChatState) => state.turns[state.turns.length - 1]!;
const replyOf = (state: ChatState) => lastTurn(state).sentences.map((sentence) => sentence.text).join(' ');

afterEach(() => {
  vi.restoreAllMocks();
});

describe('local answers (ai.mode "off")', () => {
  it('answers with the parser and the engine, in Lens words, and sends nothing', async () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal('fetch', fetchSpy);
    const { conversation, activity } = chat({ mode: 'off' });
    conversation.ask('How did revenue change from February to March?');
    const state = await settled(conversation);
    expect(state.mode).toBe('local');
    expect(state.status).toMatch(/Local answers/);
    const turn = lastTurn(state);
    expect(turn.state).toBe('answered');
    expect(turn.wording).toBe('lens');
    expect(replyOf(state)).toContain('$15,000');
    expect(turn.provenance).toMatch(/^Rests on \d+ source values · revision 1 · computed in this browser$/);
    expect(turn.results).toHaveLength(1);
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(activity).toEqual([{ type: 'chat', event: 'answer', mode: 'local', outcome: 'answer', corrected: false }]);
    vi.unstubAllGlobals();
  });

  it('declines in the parser’s words and offers what it can answer', async () => {
    const { conversation } = chat({ mode: 'off' });
    conversation.ask('What will revenue be next month?');
    const turn = lastTurn(await settled(conversation));
    expect(turn.state).toBe('declined');
    expect(turn.refusals[0]?.message).toMatch(/forecast|predict|future|cannot/i);
    expect(turn.actions.length).toBeGreaterThan(0);
  });

  it('answers the intent and customer modes locally: this build does not run them', () => {
    for (const ai of [{ mode: 'intent', tokenEndpoint: '/a' }, { mode: 'customer', tokenEndpoint: '/a' }] as AiConfig[]) {
      const { conversation } = chat(ai);
      expect(conversation.mode).toBe('local');
    }
  });

  it('runs a suggestion exactly, in Lens words, even in AI mode', async () => {
    const { transport, payloads } = scripted({ text: 'unused', stop: 'end' });
    const { conversation } = chat(HOST_AI, transport);
    const suggestion = conversation.getState().suggestions[0]!;
    conversation.chooseSuggestion(suggestion.id);
    const turn = lastTurn(await settled(conversation));
    expect(turn.wording).toBe('lens');
    expect(turn.state).toBe('answered');
    expect(payloads).toHaveLength(0);
  });
});

describe('AI wording, Lens figures (ai.mode "host")', () => {
  it('sends the question, the lexicon and the eligible checks; runs the call in the engine; shows the reply', async () => {
    const { transport, payloads } = scripted(callCompare, { text: 'Revenue fell by $15,000 (−12.5%) from February 2026 to March 2026.', stop: 'end' });
    const { conversation, activity } = chat(HOST_AI, transport);
    conversation.ask('How are we doing?');
    const state = await settled(conversation);
    const turn = lastTurn(state);
    expect(state.status).toMatch(/AI wording · every figure computed by Lens/);
    expect(turn.state).toBe('answered');
    expect(turn.wording).toBe('ai');
    expect(turn.corrected).toBe(false);
    expect(replyOf(state)).toBe('Revenue fell by $15,000 (−12.5%) from February 2026 to March 2026.');

    const [first, second] = payloads;
    expect(first?.protocol).toBe('fusionlens.ai/1');
    expect(first?.messages).toEqual([{ role: 'user', text: 'How are we doing?' }]);
    // The eligible checks, then the statistics and estimates this view supports (three months: statistics only).
    expect(first?.tools.map((tool) => tool.name)).toEqual(['summary', 'rank', 'compare', 'contribution', 'statistics']);
    expect(first?.view.estimates?.find((item) => item.id === 'forecast')).toMatchObject({ available: false });
    expect(first?.view.metrics[0]).toMatchObject({ field: 'revenue', label: 'Revenue', unit: 'USD', aggregation: 'sum', rate: false });
    expect(first?.view.dimensions[0]).toMatchObject({ field: 'region', values: ['West', 'East'] });
    expect(first?.view.axes.find((axis) => axis.field === 'month')?.keys).toEqual(['2026-01', '2026-02', '2026-03']);
    expect(first?.system).toContain('Lens computes every figure');
    // The tool result goes back as typed claims and Lens's own sentences.
    const toolMessage = second?.messages.find((message) => message.role === 'tool');
    expect(toolMessage).toBeDefined();
    const result = toolMessage?.role === 'tool' ? toolMessage.results[0] : undefined;
    expect(result).toMatchObject({ callId: 'call-1', status: 'ok', tool: 'compare' });
    expect(result?.claims?.find((claim) => claim.id === 'net')).toMatchObject({ kind: 'change', value: '-15000', formatted: '−$15,000' });
    expect(result?.claims?.find((claim) => claim.id === 'relative')).toMatchObject({ value: '-12.5', formatted: '−12.5%' });
    expect(activity.at(-1)).toEqual({ type: 'chat', event: 'answer', mode: 'ai', outcome: 'answer', corrected: false });
  });

  it('replaces a sentence with an invented figure by the engine’s own sentence and marks the reply corrected', async () => {
    const { transport } = scripted(callCompare, { text: 'Revenue fell by $16,000 from February to March. That is a notable dip.', stop: 'end' });
    const { conversation } = chat(HOST_AI, transport);
    conversation.ask('how did revenue move between Feb and Mar');
    const turn = lastTurn(await settled(conversation));
    expect(turn.corrected).toBe(true);
    expect(turn.sentences[0]?.source).toBe('lens');
    expect(turn.sentences[0]?.text).toContain('$15,000');
    expect(turn.sentences.map((sentence) => sentence.text).join(' ')).not.toContain('16,000');
    expect(turn.sentences[1]).toEqual({ text: 'That is a notable dip.', source: 'ai' });
  });

  it('rejects a wrong percentage', async () => {
    const { transport } = scripted(callCompare, { text: 'Revenue fell by $15,000, or 15%, from February to March.', stop: 'end' });
    const { conversation } = chat(HOST_AI, transport);
    conversation.ask('how did revenue move between Feb and Mar');
    const turn = lastTurn(await settled(conversation));
    expect(turn.corrected).toBe(true);
    expect(turn.sentences.every((sentence) => !/\b15%/.test(sentence.text))).toBe(true);
    expect(turn.sentences[0]?.source).toBe('lens');
  });

  it('rejects a change stated in the wrong direction, and a date no check covers', async () => {
    const { transport } = scripted(callCompare, { text: 'Revenue rose by $15,000 from February to March. It was flat in April 2026.', stop: 'end' });
    const { conversation } = chat(HOST_AI, transport);
    conversation.ask('how did revenue move between Feb and Mar');
    const turn = lastTurn(await settled(conversation));
    expect(turn.corrected).toBe(true);
    expect(turn.sentences.map((sentence) => sentence.text).join(' ')).not.toMatch(/rose|April/);
  });

  it('accepts figures in any form Lens writes them: unsigned, plain, signed percentage', async () => {
    const { transport } = scripted(callCompare, { text: 'March came in 15,000 lower than February, a change of -12.5 percent. That is $105,000 against $120,000.', stop: 'end' });
    const { conversation } = chat(HOST_AI, transport);
    conversation.ask('how did revenue move between Feb and Mar');
    const turn = lastTurn(await settled(conversation));
    expect(turn.corrected).toBe(false);
    expect(turn.sentences.every((sentence) => sentence.source === 'ai')).toBe(true);
  });

  it('passes an engine refusal through in Lens words: the model cannot soften it', async () => {
    const { transport, payloads } = scripted(
      { text: '', stop: 'tools', toolCalls: [{ id: 'c1', name: 'contribution', input: { prior: '2026-01', current: '2026-03' } }] },
      { text: 'Lens cannot break that down.', stop: 'end' },
    );
    const { conversation } = chat(HOST_AI, transport);
    conversation.ask('what drove the change from January to March');
    const turn = lastTurn(await settled(conversation));
    const toolMessage = payloads[1]?.messages.find((message) => message.role === 'tool');
    const output = toolMessage?.role === 'tool' ? toolMessage.results[0] : undefined;
    expect(output?.status).toBe('refused');
    expect(output?.reason).toBeTruthy();
    expect(turn.refusals[0]?.message).toBe(output?.reason);
    expect(turn.state).toBe('declined');
  });

  it('refuses a check this view cannot run, with the eligibility reason', async () => {
    const { transport, payloads } = scripted(
      { text: '', stop: 'tools', toolCalls: [{ id: 'c1', name: 'contribution', input: { prior: '2026-02', current: '2026-03' } }] },
      { text: 'That breakdown is not available here.', stop: 'end' },
    );
    const parts = makeHost(ROWS, { fields: DATASET.fields });
    const { conversation } = chat(HOST_AI, transport, parts);
    conversation.ask('what drove the change');
    const turn = lastTurn(await settled(conversation));
    const toolMessage = payloads[1]?.messages.find((message) => message.role === 'tool');
    expect(toolMessage?.role === 'tool' && toolMessage.results[0]?.status).toBe('refused');
    expect(payloads[0]?.tools.map((tool) => tool.name)).not.toContain('contribution');
    expect(turn.refusals.length).toBe(1);
  });

  it('does not let the model choose a category the viewer did not name', async () => {
    const { transport, payloads } = scripted(
      { text: '', stop: 'tools', toolCalls: [{ id: 'c1', name: 'summary', input: { measure: 'revenue', slice: { region: 'West', month: '2026-03' } } }] },
      { text: 'Which region do you mean?', stop: 'end' },
    );
    const { conversation } = chat(HOST_AI, transport);
    conversation.ask('total revenue for the biggest region in March');
    const turn = lastTurn(await settled(conversation));
    const toolMessage = payloads[1]?.messages.find((message) => message.role === 'tool');
    const output = toolMessage?.role === 'tool' ? toolMessage.results[0] : undefined;
    expect(output?.status).toBe('invalid');
    expect(output?.reason).toMatch(/did not name "West"/);
    expect(turn.results).toHaveLength(0);
    expect(replyOf({ turns: [turn] } as ChatState)).toBe('Which region do you mean?');
  });

  it('runs a category the viewer named', async () => {
    const { transport, payloads } = scripted(
      { text: '', stop: 'tools', toolCalls: [{ id: 'c1', name: 'summary', input: { measure: 'revenue', slice: { region: 'West' } } }] },
      { text: 'Done.', stop: 'end' },
    );
    const { conversation } = chat(HOST_AI, transport);
    conversation.ask('give me the overview for west please');
    await settled(conversation);
    const toolMessage = payloads[1]?.messages.find((message) => message.role === 'tool');
    expect(toolMessage?.role === 'tool' && toolMessage.results[0]?.status).toBe('ok');
  });

  it('rejects malformed calls: unknown options, wrong types, unknown checks', async () => {
    const { transport, payloads } = scripted(
      {
        text: '',
        stop: 'tools',
        toolCalls: [
          { id: 'a', name: 'compare', input: { measure: 'revenue', axis: 'month', prior: '2026-02', current: '2026-03', average: true } },
          { id: 'b', name: 'rank', input: { measure: 'revenue', by: 'region', limit: 'all' } },
          { id: 'c', name: 'forecast', input: {} },
        ],
      },
      { text: 'Sorry.', stop: 'end' },
    );
    const { conversation } = chat(HOST_AI, transport);
    conversation.ask('anything');
    await settled(conversation);
    const toolMessage = payloads[1]?.messages.find((message) => message.role === 'tool');
    const results = toolMessage?.role === 'tool' ? toolMessage.results : [];
    expect(results.map((result) => result.status)).toEqual(['invalid', 'invalid', 'invalid']);
  });

  it('declines causes, what-ifs, seasonal patterns and forecasts the data cannot support itself, without calling the model', async () => {
    const { transport, payloads } = scripted({ text: 'Revenue will grow 10% next month.', stop: 'end' });
    const { conversation } = chat(HOST_AI, transport);
    for (const question of ['What will revenue be next month?', 'What if revenue doubles?', 'Is there seasonality in revenue?', 'Did the outage cause the decline in revenue?']) {
      conversation.ask(question);
      await settled(conversation);
    }
    expect(payloads).toHaveLength(0);
    const turns = conversation.getState().turns;
    expect(turns.every((turn) => turn.wording === 'lens')).toBe(true);
    expect(turns.slice(0, 3).every((turn) => turn.state === 'declined')).toBe(true);
    // A cause: the measured change, with Lens's own statement that the data cannot show why.
    expect(turns[3]?.refusals.length).toBeGreaterThan(0);
  });

  it('falls back to the local answer, with a note, when the endpoint fails', async () => {
    const fetchSpy = vi.fn(async () => new Response('boom', { status: 502 }));
    vi.stubGlobal('fetch', fetchSpy);
    const { conversation, activity } = chat(HOST_AI);
    conversation.ask('How did revenue change from February to March?');
    const turn = lastTurn(await settled(conversation));
    expect(fetchSpy).toHaveBeenCalledTimes(1);
    expect(turn.wording).toBe('lens');
    expect(turn.state).toBe('answered');
    expect(turn.note).toMatch(/HTTP 502.*local answer/);
    expect(turn.sentences[0]?.text).toContain('$15,000');
    expect(activity.at(-1)).toMatchObject({ event: 'answer', outcome: 'fallback' });
    vi.unstubAllGlobals();
  });

  it('falls back when the endpoint times out, and when its reply is not in the contract', async () => {
    const hang: Transport = createTransport({ mode: 'host', request: () => new Promise(() => undefined) }, document, 20);
    const first = chat(HOST_AI, hang);
    first.conversation.ask('How did revenue change from February to March?');
    await new Promise((resolve) => setTimeout(resolve, 60));
    const timedOut = lastTurn(await settled(first.conversation));
    expect(timedOut.note).toMatch(/did not answer in time/);
    expect(timedOut.sentences[0]?.text).toContain('$15,000');

    const odd: Transport = createTransport({ mode: 'host', request: async () => ({ answer: 'hi' }) as unknown as AiResponse }, document);
    const second = chat(HOST_AI, odd);
    second.conversation.ask('How did revenue change from February to March?');
    const invalid = lastTurn(await settled(second.conversation));
    expect(invalid.note).toMatch(/not in the form Lens accepts/);
  });

  it('posts to the same-origin endpoint with the host headers, no redirects, same-origin credentials', async () => {
    const fetchSpy = vi.fn(async () => new Response(JSON.stringify({ text: 'Hello.', stop: 'end' }), { status: 200, headers: { 'Content-Type': 'application/json' } }));
    vi.stubGlobal('fetch', fetchSpy);
    const transport = createTransport({ mode: 'host', endpoint: '/api/lens/chat', headers: { 'X-CSRF-Token': 'abc' } }, document);
    const response = await transport({ protocol: 'fusionlens.ai/1' } as AiPayload, new AbortController().signal);
    expect(response).toEqual({ text: 'Hello.', stop: 'end' });
    const [url, init] = fetchSpy.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe(`${location.origin}/api/lens/chat`);
    expect(init).toMatchObject({ method: 'POST', credentials: 'same-origin', redirect: 'error', cache: 'no-store' });
    expect(init.headers).toMatchObject({ 'X-CSRF-Token': 'abc', 'Content-Type': 'application/json' });
    vi.unstubAllGlobals();
  });
});

describe('what leaves the page', () => {
  it('sends no source row by default: labels, values, keys and computed claims only', async () => {
    // 48,123 is a source value that no check below computes.
    const { transport, payloads } = scripted(callCompare, { text: 'Done.', stop: 'end' });
    const { conversation } = chat(HOST_AI, transport);
    conversation.ask('how did revenue move between Feb and Mar');
    await settled(conversation);
    const sent = JSON.stringify(payloads);
    expect(payloads).toHaveLength(2);
    expect(sent).not.toContain('48123');
    expect(sent).not.toContain('48,123');
    for (const payload of payloads) {
      expect(payload.share).toBe('lexicon');
      expect(payload.view.rows).toBeUndefined();
    }
    // Source values the compare check did compute are claims, and may go back to the model.
    expect(sent).toContain('105000');
  });

  it('with share "rows", sends up to 200 normalized rows of the visible fields', async () => {
    const { transport, payloads } = scripted({ text: 'Hello.', stop: 'end' });
    const { conversation } = chat({ ...HOST_AI, share: 'rows' } as AiConfig, transport);
    conversation.ask('how did revenue move between Feb and Mar');
    await settled(conversation);
    const rows = payloads[0]?.view.rows;
    expect(rows?.fields).toEqual(['month', 'region', 'revenue']);
    expect(rows?.values).toHaveLength(6);
    expect(rows?.values[1]).toEqual(['2026-01', 'East', '48123']);
    expect(rows?.total).toBe(6);

    const many = Array.from({ length: 450 }, (_, index) => ({ id: index, value: index }));
    const big = scripted({ text: 'Hello.', stop: 'end' });
    const bigChat = chat({ ...HOST_AI, share: 'rows' } as AiConfig, big.transport, makeHost(many, {}));
    bigChat.conversation.ask('summarize value');
    await settled(bigChat.conversation);
    expect(big.payloads[0]?.view.rows?.values).toHaveLength(200);
    expect(big.payloads[0]?.view.rows?.total).toBe(450);
  });

  it('carries the host context and the earlier turns on the same data', async () => {
    const { transport, payloads } = scripted(callCompare, { text: 'Revenue fell by $15,000.', stop: 'end' }, { text: 'Anything else?', stop: 'end' });
    const { conversation } = chat({ ...HOST_AI, context: { text: ['Figures are for the EMEA team.'] } } as AiConfig, transport);
    conversation.ask('how did revenue move between Feb and Mar');
    await settled(conversation);
    conversation.ask('thanks');
    await settled(conversation);
    const third = payloads[2]!;
    expect(third.context).toEqual(['Figures are for the EMEA team.']);
    expect(third.system).toContain('EMEA');
    expect(third.messages.slice(0, 2)).toEqual([
      { role: 'user', text: 'how did revenue move between Feb and Mar' },
      { role: 'assistant', text: 'Revenue fell by $15,000.' },
    ]);
  });
});

describe('expiry', () => {
  it('expires every answer the moment the data changes; Show work then does nothing', async () => {
    const { conversation, change, showWork, host } = chat({ mode: 'off' });
    conversation.ask('How did revenue change from February to March?');
    const before = lastTurn(await settled(conversation));
    expect(before.expired).toBe(false);
    conversation.showWork(before.id, before.results[0]!.id, document.body);
    expect(showWork).toHaveBeenCalledTimes(1);
    change(ROWS.map((row) => ({ ...row, revenue: row.revenue + 1 })));
    const after = lastTurn(conversation.getState());
    expect(host.revision).toBe(2);
    expect(after.expired).toBe(true);
    conversation.showWork(after.id, after.results[0]!.id, document.body);
    expect(showWork).toHaveBeenCalledTimes(1);
    // Asked again, it is computed against the new data.
    conversation.rerun(after.id);
    const fresh = lastTurn(await settled(conversation));
    expect(fresh.expired).toBe(false);
    expect(fresh.provenance).toContain('revision 2');
  });

  it('abandons a question in flight when the data changes under it', async () => {
    let release: (value: AiResponse) => void = () => undefined;
    const { transport } = scripted(() => new Promise<AiResponse>((resolve) => {
      release = resolve;
    }));
    const { conversation, change } = chat(HOST_AI, transport);
    conversation.ask('how did revenue move between Feb and Mar');
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(conversation.getState().busy).toBe(true);
    change(ROWS);
    release({ text: 'Revenue fell by $15,000.', stop: 'end' });
    await new Promise((resolve) => setTimeout(resolve, 0));
    const turn = lastTurn(conversation.getState());
    expect(turn.expired).toBe(true);
    expect(turn.state).toBe('declined');
    expect(turn.sentences).toEqual([]);
    expect(turn.note).toMatch(/data changed/);
  });

  it('clears the conversation, abandoning what is in flight', async () => {
    const { transport } = scripted(() => new Promise<AiResponse>(() => undefined));
    const { conversation } = chat(HOST_AI, transport);
    conversation.ask('how did revenue move between Feb and Mar');
    conversation.clear();
    expect(conversation.getState().turns).toEqual([]);
    expect(conversation.getState().busy).toBe(false);
  });
});
