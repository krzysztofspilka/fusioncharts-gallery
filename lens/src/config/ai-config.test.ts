// @vitest-environment jsdom
/**
 * `ai` in the "host" mode and `ui.chat`: the hand-written validators return the schema's
 * verdict (ajv on FusionLens-Config.schema.json), case by case, and the three rules that
 * JSON cannot state are asserted on their own.
 */
import Ajv2020 from 'ajv/dist/2020.js';
import { describe, expect, it } from 'vitest';
import schema from '../../FusionLens-Config.schema.json';
import { DEFAULT_APP_CONFIG, validateAppConfig } from './index';

const ajv = new Ajv2020({ allErrors: true, strict: false });
ajv.addSchema(schema, 'lens-ai');
const schemaAccepts = ajv.getSchema('lens-ai')!;

type Case = readonly [label: string, input: unknown];

const ACCEPTED: Case[] = [
  ['host with an endpoint', { ai: { mode: 'host', endpoint: '/api/lens/chat' } }],
  ['host with share lexicon', { ai: { mode: 'host', endpoint: '/api/lens/chat', share: 'lexicon' } }],
  ['host with share rows', { ai: { mode: 'host', endpoint: '/api/lens/chat', share: 'rows' } }],
  ['host with headers', { ai: { mode: 'host', endpoint: '/a', headers: { 'X-CSRF-Token': 'abc123', Accept: 'application/json' } } }],
  ['host with empty headers', { ai: { mode: 'host', endpoint: '/a', headers: {} } }],
  ['host with context', { ai: { mode: 'host', endpoint: '/a', context: { text: ['Figures are for the EMEA team.'] } } }],
  ['host with empty context', { ai: { mode: 'host', endpoint: '/a', context: {} } }],
  ['host with every option', { schemaVersion: 2, ui: { chat: { position: 'left', width: 400, open: true, target: '#inspector' } }, ai: { mode: 'host', endpoint: '/a/b-c', headers: { 'x-a': 'b' }, share: 'rows', context: { text: ['a', 'b'] } } }],
  ['host under schemaVersion 1', { schemaVersion: 1, ai: { mode: 'host', endpoint: '/a' } }],
  ['eight context lines', { ai: { mode: 'host', endpoint: '/a', context: { text: Array.from({ length: 8 }, (_, i) => `line ${i}`) } } }],
  ['sixteen headers', { ai: { mode: 'host', endpoint: '/a', headers: Object.fromEntries(Array.from({ length: 16 }, (_, i) => [`x-h${i}`, 'v'])) } }],
  ['a 1024-character header value', { ai: { mode: 'host', endpoint: '/a', headers: { 'x-a': 'v'.repeat(1024) } } }],
  ['ui.chat empty', { ui: { chat: {} } }],
  ['ui.chat right', { ui: { chat: { position: 'right' } } }],
  ['ui.chat narrowest', { ui: { chat: { width: 280 } } }],
  ['ui.chat widest', { ui: { chat: { width: 640 } } }],
  ['ui.chat open false', { ui: { chat: { open: false } } }],
  ['ui.chat with the other ui options', { ui: { entry: 'api', surface: 'modal', locale: 'en-US', chat: { open: true } } }],
  ['ui.chat target selector', { ui: { chat: { target: '.inspector > [data-pane="ai"]' } } }],
  ['ui.chat with ai off', { ui: { chat: { position: 'left' } }, ai: { mode: 'off' } }],
];

const REJECTED: Case[] = [
  ['host with nothing to call', { ai: { mode: 'host' } }],
  ['host with both endpoint and request', { ai: { mode: 'host', endpoint: '/a', request: () => undefined } }],
  ['host endpoint absolute', { ai: { mode: 'host', endpoint: 'https://api.anthropic.com/v1/messages' } }],
  ['host endpoint protocol-relative', { ai: { mode: 'host', endpoint: '//evil.example/chat' } }],
  ['host endpoint with a query', { ai: { mode: 'host', endpoint: '/chat?key=1' } }],
  ['host endpoint empty', { ai: { mode: 'host', endpoint: '' } }],
  ['host endpoint number', { ai: { mode: 'host', endpoint: 5 } }],
  ['host with tokenEndpoint', { ai: { mode: 'host', tokenEndpoint: '/a' } }],
  ['host with endpoint and tokenEndpoint', { ai: { mode: 'host', endpoint: '/a', tokenEndpoint: '/b' } }],
  ['host with an unknown option', { ai: { mode: 'host', endpoint: '/a', model: 'claude' } }],
  ['host with an api key option', { ai: { mode: 'host', endpoint: '/a', apiKey: 'sk-ant-secret' } }],
  ['host request as a string', { ai: { mode: 'host', request: 'fetch' } }],
  ['host request null', { ai: { mode: 'host', request: null } }],
  ['host request object', { ai: { mode: 'host', request: {} } }],
  ['host share unknown', { ai: { mode: 'host', endpoint: '/a', share: 'all' } }],
  ['host share number', { ai: { mode: 'host', endpoint: '/a', share: 1 } }],
  ['host headers array', { ai: { mode: 'host', endpoint: '/a', headers: ['x'] } }],
  ['host header value number', { ai: { mode: 'host', endpoint: '/a', headers: { 'x-a': 1 } } }],
  ['host header name with a space', { ai: { mode: 'host', endpoint: '/a', headers: { 'x a': 'b' } } }],
  ['host header value with a newline', { ai: { mode: 'host', endpoint: '/a', headers: { 'x-a': 'b\r\nc' } } }],
  ['host header value non-ASCII', { ai: { mode: 'host', endpoint: '/a', headers: { 'x-a': 'café' } } }],
  ['host header value too long', { ai: { mode: 'host', endpoint: '/a', headers: { 'x-a': 'v'.repeat(1025) } } }],
  ['seventeen headers', { ai: { mode: 'host', endpoint: '/a', headers: Object.fromEntries(Array.from({ length: 17 }, (_, i) => [`x-h${i}`, 'v'])) } }],
  ['headers with request', { ai: { mode: 'host', request: () => undefined, headers: { 'x-a': 'b' } } }],
  ['headers with nothing to call', { ai: { mode: 'host', headers: { 'x-a': 'b' } } }],
  ['context not an object', { ai: { mode: 'host', endpoint: '/a', context: 'EMEA' } }],
  ['context with an unknown option', { ai: { mode: 'host', endpoint: '/a', context: { html: '#x' } } }],
  ['context text not an array', { ai: { mode: 'host', endpoint: '/a', context: { text: 'EMEA' } } }],
  ['context text with an empty line', { ai: { mode: 'host', endpoint: '/a', context: { text: [''] } } }],
  ['context text with a number', { ai: { mode: 'host', endpoint: '/a', context: { text: [5] } } }],
  ['context text too long', { ai: { mode: 'host', endpoint: '/a', context: { text: ['x'.repeat(501)] } } }],
  ['nine context lines', { ai: { mode: 'host', endpoint: '/a', context: { text: Array.from({ length: 9 }, () => 'x') } } }],
  ['off with an endpoint', { ai: { mode: 'off', endpoint: '/a' } }],
  ['off with share', { ai: { mode: 'off', share: 'lexicon' } }],
  ['intent with share', { ai: { mode: 'intent', tokenEndpoint: '/a', share: 'rows' } }],
  ['customer with an endpoint', { schemaVersion: 2, ai: { mode: 'customer', tokenEndpoint: '/a', endpoint: '/b' } }],
  ['mode Host', { ai: { mode: 'Host', endpoint: '/a' } }],
  ['ui.chat not an object', { ui: { chat: true } }],
  ['ui.chat unknown option', { ui: { chat: { side: 'left' } } }],
  ['ui.chat position top', { ui: { chat: { position: 'top' } } }],
  ['ui.chat position number', { ui: { chat: { position: 1 } } }],
  ['ui.chat width too narrow', { ui: { chat: { width: 279 } } }],
  ['ui.chat width too wide', { ui: { chat: { width: 641 } } }],
  ['ui.chat width fractional', { ui: { chat: { width: 360.5 } } }],
  ['ui.chat width string', { ui: { chat: { width: '360px' } } }],
  ['ui.chat open string', { ui: { chat: { open: 'yes' } } }],
  ['ui.chat target empty', { ui: { chat: { target: '' } } }],
  ['ui.chat target too long', { ui: { chat: { target: `#${'a'.repeat(256)}` } } }],
  ['ui.chat target number', { ui: { chat: { target: 5 } } }],
  ['ui.chat target null', { ui: { chat: { target: null } } }],
];

describe('ai host mode and ui.chat: parity with the schema', () => {
  it.each(ACCEPTED)('accepts %s', (_label, input) => {
    expect(schemaAccepts(input)).toBe(true);
    const result = validateAppConfig(input);
    expect(result.diagnostics).toEqual([]);
    expect(result.ok).toBe(true);
  });

  it.each(REJECTED)('rejects %s', (_label, input) => {
    expect(schemaAccepts(input)).toBe(false);
    const result = validateAppConfig(input);
    expect(result.ok).toBe(false);
    expect(result.diagnostics.length).toBeGreaterThan(0);
    for (const diagnostic of result.diagnostics) {
      expect(diagnostic.severity).toBe('error');
      expect(diagnostic.code).toMatch(/^[a-z]+(-[a-z]+)*$/);
      expect(diagnostic.path === '' || diagnostic.path?.startsWith('/')).toBe(true);
    }
  });
});

describe('ai host mode and ui.chat: rules JSON cannot state', () => {
  it('accepts a request function, which the schema admits only as "not a JSON value"', () => {
    const request = async () => ({ text: '', stop: 'end' as const });
    const input = { ai: { mode: 'host', request } };
    expect(schemaAccepts(input)).toBe(true);
    const result = validateAppConfig(input);
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.value.ai).toEqual({ mode: 'host', request, share: 'lexicon' });
  });

  it('accepts an element as ui.chat.target and rejects any other object, which the schema admits', () => {
    const target = document.createElement('aside');
    const accepted = validateAppConfig({ ui: { chat: { target } } });
    expect(accepted.ok && accepted.value.ui.chat?.target).toBe(target);
    const plain = { ui: { chat: { target: {} } } };
    expect(schemaAccepts(plain)).toBe(true);
    const rejected = validateAppConfig(plain);
    expect(rejected.ok).toBe(false);
    expect(rejected.diagnostics[0]).toMatchObject({ code: 'invalid-type', path: '/ui/chat/target' });
  });

  it('rejects a dot segment in ai.endpoint, as in ai.tokenEndpoint', () => {
    const input = { ai: { mode: 'host', endpoint: '/api/../chat' } };
    expect(schemaAccepts(input)).toBe(true);
    const result = validateAppConfig(input);
    expect(result.ok).toBe(false);
    expect(result.diagnostics).toEqual([expect.objectContaining({ code: 'dot-segment', path: '/ai/endpoint' })]);
  });
});

describe('resolved values', () => {
  it('defaults share to lexicon and leaves ui.chat out unless given', () => {
    const result = validateAppConfig({ ai: { mode: 'host', endpoint: '/api/lens/chat' } });
    expect(result.ok && result.value.ai).toEqual({ mode: 'host', endpoint: '/api/lens/chat', share: 'lexicon' });
    expect(result.ok && 'chat' in result.value.ui).toBe(false);
    expect(DEFAULT_APP_CONFIG.ai).toEqual({ mode: 'off' });
  });

  it('fills ui.chat with its defaults when given', () => {
    const result = validateAppConfig({ ui: { chat: { position: 'left' } } });
    expect(result.ok && result.value.ui.chat).toEqual({ position: 'left', width: 360, open: false });
  });

  it('says what is wrong in words a developer can act on', () => {
    const result = validateAppConfig({ ai: { mode: 'host' } });
    expect(result.diagnostics).toEqual([
      expect.objectContaining({ code: 'missing-required', path: '/ai/endpoint', message: expect.stringContaining('/api/lens/chat') }),
    ]);
    const stray = validateAppConfig({ ai: { mode: 'off', share: 'rows' } });
    expect(stray.diagnostics[0]?.message).toMatch(/only allowed when "ai.mode" is "host"/);
  });
});
