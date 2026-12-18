/**
 * ui.toolbar and ui.lang: the hand-written validators against the schema compiled by ajv,
 * case by case, and the two places where the SDK deliberately differs (a custom item's
 * onClick must be a function; target may be an Element).
 */
import Ajv2020 from 'ajv/dist/2020.js';
import { describe, expect, it } from 'vitest';
import schema from '../../FusionLens-Config.schema.json';
import { validateAppConfig, validateToolbarConfig } from './index';

const ajv = new Ajv2020({ allErrors: true, strict: false });
ajv.addSchema(schema, 'lens-toolbar');
const schemaAccepts = ajv.getSchema('lens-toolbar')!;
const toolbarSchema = ajv.getSchema('lens-toolbar#/$defs/toolbar')!;

type Case = readonly [label: string, input: unknown];
const ui = (toolbar: unknown): unknown => ({ ui: { toolbar } });
const lang = (value: unknown): unknown => ({ ui: { lang: value } });
const chars = (count: number, char = 'a'): string => char.repeat(count);

const ACCEPTED: Case[] = [
  ['empty toolbar', ui({})],
  ['each preset', ui({ preset: 'viewer' })],
  ['full preset', ui({ preset: 'full' })],
  ['analyst preset', ui({ preset: 'analyst' })],
  ['compact preset', ui({ preset: 'compact' })],
  ['minimal preset', ui({ preset: 'minimal' })],
  ['items with separators', ui({ items: ['lens', '|', 'check', 'ask', '|', 'chart', 'table'] })],
  ['an item this build does not know (a warning, not an error)', ui({ items: ['check', 'annotate'] })],
  ['an empty item list', ui({ items: [] })],
  ['the same item twice (a warning)', ui({ items: ['check', 'check'] })],
  ['hide', ui({ hide: ['review', 'fullscreen'] })],
  ['hide an unknown id', ui({ hide: ['layers'] })],
  ['each position', ui({ position: 'left' })],
  ['bottom', ui({ position: 'bottom' })],
  ['right', ui({ position: 'right' })],
  ['top', ui({ position: 'top' })],
  ['a target id', ui({ target: 'app-header' })],
  ['a target id with colons and dots', ui({ target: 'a:b.c_d-e' })],
  ['align end', ui({ align: 'end' })],
  ['align start', ui({ align: 'start' })],
  ['visibility hover', ui({ visibility: 'hover' })],
  ['visibility compact', ui({ visibility: 'compact' })],
  ['visibility always', ui({ visibility: 'always' })],
  ['labels icons', ui({ labels: 'icons' })],
  ['labels text', ui({ labels: 'text' })],
  ['labels auto', ui({ labels: 'auto' })],
  ['density compact', ui({ density: 'compact' })],
  ['density comfortable', ui({ density: 'comfortable' })],
  ['appearance empty', ui({ appearance: {} })],
  ['appearance outlined', ui({ appearance: { variant: 'outlined' } })],
  ['appearance filled', ui({ appearance: { variant: 'filled' } })],
  ['appearance quiet', ui({ appearance: { variant: 'quiet' } })],
  ['initial figures', ui({ initial: 'figures' })],
  ['the Estimate menu in an order of its own', ui({ items: ['check', 'estimate', 'ask'], initial: 'estimate' })],
  ['initial an unknown id (a warning)', ui({ initial: 'annotate' })],
  ['exportMenu', ui({ exportMenu: ['png', '|', 'copy-brief', 'print'] })],
  ['everything at once', ui({ preset: 'analyst', items: ['check', '|', 'export'], hide: ['ask'], position: 'right', target: 'rail', align: 'end', visibility: 'hover', labels: 'icons', density: 'compact', appearance: { variant: 'filled' }, initial: 'export', exportMenu: ['svg'] })],
  ['with entry and the chat', { ui: { entry: 'button', toolbar: { preset: 'compact' } } }],
  ['lang empty', lang({})],
  ['lang one key', lang({ check: 'Prüfen' })],
  ['lang a key Lens does not use (a warning)', lang({ somethingElse: 'x' })],
  ['lang a template', lang({ reviewCount: 'Review, {count} von {limit}' })],
  ['lang 300 characters', lang({ check: chars(300) })],
  ['lang astral characters count once', lang({ check: '\u{1F600}'.repeat(300) })],
  ['toolbar and lang', { ui: { toolbar: { labels: 'text' }, lang: { more: 'Mehr' } } }],
];

const REJECTED: Case[] = [
  ['toolbar null', ui(null)],
  ['toolbar an array', ui([])],
  ['toolbar a string', ui('full')],
  ['unknown toolbar option', ui({ theme: 'dark' })],
  ['preset unknown', ui({ preset: 'power' })],
  ['preset in capitals', ui({ preset: 'Full' })],
  ['preset a number', ui({ preset: 1 })],
  ['items not an array', ui({ items: 'check' })],
  ['items with a number', ui({ items: ['check', 5] })],
  ['items with an id in capitals', ui({ items: ['Check'] })],
  ['items with an id starting with a digit', ui({ items: ['1check'] })],
  ['items with an empty id', ui({ items: [''] })],
  ['items with a long id', ui({ items: [chars(33)] })],
  ['items with null', ui({ items: [null] })],
  ['items with two pipes as one', ui({ items: ['||'] })],
  ['items too many', ui({ items: Array.from({ length: 41 }, () => '|') })],
  ['a custom item without onClick', ui({ items: [{ id: 'share', label: 'Share' }] })],
  ['a custom item without a label', ui({ items: [{ id: 'share', onClick: 'x' }] })],
  ['a custom item without an id', ui({ items: [{ label: 'Share', onClick: 'x' }] })],
  ['a custom item with a built-in id', ui({ items: [{ id: 'export', label: 'Export', onClick: 'x' }] })],
  ['a custom item with the id of the Estimate menu', ui({ items: [{ id: 'estimate', label: 'Estimate', onClick: 'x' }] })],
  ['a custom item with an unknown key', ui({ items: [{ id: 'share', label: 'Share', onClick: 'x', html: '<b>' }] })],
  ['a custom item with an icon Lens does not draw', ui({ items: [{ id: 'share', label: 'Share', icon: 'rocket', onClick: 'x' }] })],
  ['a custom item with an empty label', ui({ items: [{ id: 'share', label: '', onClick: 'x' }] })],
  ['a custom item with a 65-character label', ui({ items: [{ id: 'share', label: chars(65), onClick: 'x' }] })],
  ['a custom item with an empty title', ui({ items: [{ id: 'share', label: 'Share', title: '', onClick: 'x' }] })],
  ['hide not an array', ui({ hide: 'review' })],
  ['hide with a separator', ui({ hide: ['|'] })],
  ['hide with a custom item', ui({ hide: [{ id: 'share' }] })],
  ['position middle', ui({ position: 'middle' })],
  ['position null', ui({ position: null })],
  ['target with a hash', ui({ target: '#app-header' })],
  ['target a selector', ui({ target: '.header' })],
  ['target empty', ui({ target: '' })],
  ['target a number', ui({ target: 5 })],
  ['target a plain object', ui({ target: { nodeType: 1 } })],
  ['align center', ui({ align: 'center' })],
  ['visibility never', ui({ visibility: 'never' })],
  ['labels both', ui({ labels: 'both' })],
  ['density cosy', ui({ density: 'cosy' })],
  ['appearance a string', ui({ appearance: 'outlined' })],
  ['appearance unknown key', ui({ appearance: { color: 'red' } })],
  ['variant unknown', ui({ appearance: { variant: 'glass' } })],
  ['initial a number', ui({ initial: 1 })],
  ['initial a separator', ui({ initial: '|' })],
  ['exportMenu with a custom item', ui({ exportMenu: [{ id: 'x', label: 'X', onClick: 'x' }] })],
  ['exportMenu too long', ui({ exportMenu: Array.from({ length: 21 }, () => 'png') })],
  ['lang null', lang(null)],
  ['lang an array', lang([])],
  ['lang a number value', lang({ check: 5 })],
  ['lang an empty value', lang({ check: '' })],
  ['lang a 301-character value', lang({ check: chars(301) })],
  ['lang a key with a dot', lang({ 'toolbar.check': 'x' })],
  ['lang a key with a capital first', lang({ Check: 'x' })],
  ['lang a key with a hyphen', lang({ 'copy-brief': 'x' })],
];

describe('ui.toolbar and ui.lang: the validators agree with the schema', () => {
  it.each(ACCEPTED)('accepts %s', (_label, input) => {
    expect(schemaAccepts(input)).toBe(true);
    const result = validateAppConfig(input);
    expect(result.ok, JSON.stringify(result.diagnostics)).toBe(true);
    expect(result.diagnostics).toEqual([]);
  });

  it.each(REJECTED)('rejects %s', (_label, input) => {
    expect(schemaAccepts(input)).toBe(false);
    const result = validateAppConfig(input);
    expect(result.ok).toBe(false);
    for (const diagnostic of result.diagnostics) {
      expect(diagnostic.severity).toBe('error');
      expect(diagnostic.path?.startsWith('/ui/')).toBe(true);
      expect(diagnostic.message.length).toBeGreaterThan(10);
    }
  });

  it('accepts 200 lang keys and rejects 201', () => {
    const keys = (count: number) => Object.fromEntries(Array.from({ length: count }, (_, index) => [`key${index}`, 'x']));
    expect(schemaAccepts(lang(keys(200)))).toBe(true);
    expect(validateAppConfig(lang(keys(200))).ok).toBe(true);
    expect(schemaAccepts(lang(keys(201)))).toBe(false);
    expect(validateAppConfig(lang(keys(201))).ok).toBe(false);
  });
});

describe('ui.toolbar: where the SDK differs from the schema, deliberately', () => {
  const share = { id: 'share', label: 'Share', icon: 'share', title: 'Share the brief', onClick: () => undefined };

  it('requires a function for onClick, which the schema cannot describe', () => {
    const input = ui({ items: [{ ...share, onClick: 'share()' }] });
    expect(schemaAccepts(input)).toBe(true);
    const result = validateAppConfig(input);
    expect(result.ok).toBe(false);
    expect(result.diagnostics).toEqual([expect.objectContaining({ code: 'invalid-handler', path: '/ui/toolbar/items/0/onClick' })]);
  });

  it('accepts a custom item with a function, and keeps that very function', () => {
    const result = validateAppConfig(ui({ items: ['check', share, 'more'] }));
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const item = result.value.ui.toolbar?.items?.[1] as typeof share;
    expect(item).not.toBe(share);
    expect(item.onClick).toBe(share.onClick);
    expect(item).toEqual(share);
  });

  it('accepts an Element as the target, which JSON cannot hold', () => {
    const element = { nodeType: 1, getAttribute: () => null, [Symbol.toStringTag]: 'HTMLElement' };
    const result = validateAppConfig(ui({ target: element }));
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.value.ui.toolbar?.target).toBe(element);
  });

  it('copies what it accepts and leaves the host\'s object alone', () => {
    const toolbar = { preset: 'viewer', appearance: { variant: 'filled' } };
    const frozen = Object.freeze({ ui: Object.freeze({ toolbar: Object.freeze(toolbar), lang: Object.freeze({ check: 'Prüfen' }) }) });
    const result = validateAppConfig(frozen);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.value.ui.toolbar).toEqual(toolbar);
    expect(result.value.ui.toolbar).not.toBe(toolbar);
    expect(result.value.ui.lang).toEqual({ check: 'Prüfen' });
  });

  it('leaves ui.toolbar and ui.lang out of the result when they are not given', () => {
    const result = validateAppConfig({});
    expect(result.ok && 'toolbar' in result.value.ui).toBe(false);
    expect(result.ok && 'lang' in result.value.ui).toBe(false);
  });

  it('says what is wrong in plain words, at the right place', () => {
    const message = (input: unknown) => {
      const result = validateAppConfig(input);
      return result.ok ? '' : result.diagnostics.map((diagnostic) => diagnostic.message).join(' | ');
    };
    expect(message(ui({ position: 'middle' }))).toBe('"ui.toolbar.position" must be "top", "bottom", "left" or "right"; got "middle".');
    expect(message(ui({ theme: 'dark' }))).toBe('Unknown option "ui.toolbar.theme". Allowed here: preset, items, hide, position, target, align, visibility, labels, density, appearance, initial, exportMenu.');
    expect(message(ui({ items: [{ id: 'export', label: 'Export', onClick: () => undefined }] }))).toBe(
      '"ui.toolbar.items[0]": "id" is "export", which is a built-in item. Give your own item another id, or list "export" as a plain string.',
    );
    expect(message(ui({ target: '#app-header' }))).toBe('"ui.toolbar.target" must be an element id (a letter, then letters, digits, "-", "_", ":" or "."), without "#"; got "#app-header".');
  });
});

describe('view.configure({ toolbar }): the same rules, on its own path', () => {
  it('accepts what ui.toolbar accepts', () => {
    expect(validateToolbarConfig({ preset: 'viewer', position: 'left' })).toEqual({ ok: true, value: { preset: 'viewer', position: 'left' }, diagnostics: [] });
    for (const [, input] of ACCEPTED) {
      const toolbar = (input as { ui: { toolbar?: unknown } }).ui.toolbar;
      if (toolbar === undefined) continue;
      expect(validateToolbarConfig(toolbar).ok).toBe(Boolean(toolbarSchema(toolbar)));
    }
  });

  it('rejects what it rejects, at "/toolbar"', () => {
    const result = validateToolbarConfig({ position: 'middle' });
    expect(result.ok).toBe(false);
    expect(result.diagnostics).toEqual([expect.objectContaining({ path: '/toolbar/position', message: '"toolbar.position" must be "top", "bottom", "left" or "right"; got "middle".' })]);
    for (const [, input] of REJECTED) {
      const toolbar = (input as { ui: { toolbar?: unknown } }).ui.toolbar;
      if (toolbar === undefined) continue;
      expect(validateToolbarConfig(toolbar).ok).toBe(false);
    }
  });
});
