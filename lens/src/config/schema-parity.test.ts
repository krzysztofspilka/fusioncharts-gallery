/**
 * Differential test: the hand-written validators must return the same verdict as
 * FusionLens-Config.schema.json compiled by ajv. ajv is a dev dependency used here only.
 *
 * Three layers:
 *   1. a hand-written corpus, each case labelled with the verdict it is meant to produce
 *   2. every combination of field options (the if/then/else rules), enumerated exhaustively,
 *      crossed with the naming options (label, aliases) that no rule refers to
 *   3. seeded random mutations of valid documents, with a tally proving each schema
 *      feature was hit on both sides of the verdict
 *
 * The two rules where the SDK is deliberately stricter than the schema (ui.locale must be
 * a well-formed tag; ai.tokenEndpoint must not contain dot segments) are asserted
 * separately and kept out of layer 1.
 */
import Ajv2020 from 'ajv/dist/2020.js';
import { describe, expect, it } from 'vitest';
import schema from '../../FusionLens-Config.schema.json';
import type { Diagnostic, Validation } from '../types';
import { validateAppConfig, validateDataset } from './index';

const ajv = new Ajv2020({ allErrors: true, strict: false });
ajv.addSchema(schema, 'lens');
const schemaAcceptsConfig = ajv.getSchema('lens')!;
const schemaAcceptsDataset = ajv.getSchema('lens#/$defs/dataset')!;

type Case = readonly [label: string, input: unknown];

const json = (text: string): unknown => JSON.parse(text);
const chars = (count: number, char = 'a'): string => char.repeat(count);
const ASTRAL = '\u{1F600}'; // one code point, two UTF-16 code units

// ─── Spec examples ───────────────────────────────────────────────────────────

const EXACT_DEFAULT = {
  schemaVersion: 1, attach: 'page',
  tools: ['summary', 'rank', 'compare', 'contribution'],
  ui: { entry: 'button', locale: 'auto' }, ai: { mode: 'off' },
};

const APPLICATION_EXAMPLE = {
  schemaVersion: 1,
  attach: 'manual',
  scope: '#customer-dashboard',
  tools: ['summary', 'compare', 'contribution'],
  ui: { entry: 'button', locale: 'en-US' },
  ai: { mode: 'intent', tokenEndpoint: '/api/lens/session' },
};

/** Product plan, "Proposed configuration": the customer-model mode under schema version 2. */
const PLAN_EXAMPLE = {
  schemaVersion: 2,
  attach: 'manual',
  ai: { mode: 'customer', tokenEndpoint: '/api/lens/session' },
  ui: { entry: 'hover', surface: 'drawer' },
};

/** A stock measured at a date: receivables by customer, with the names viewers use for it. */
const RECEIVABLES = {
  fields: {
    as_of: { role: 'time', type: 'date', format: 'YYYY-MM-DD', aliases: ['date', 'as of'] },
    customer: { role: 'dimension', label: 'Customer', aliases: ['account', 'client'] },
    ar_over60_usd: {
      role: 'measure', label: 'Overdue receivables', aliases: ['overdue receivables', 'AR over 60'],
      type: 'number', unit: 'USD', aggregation: 'balance',
    },
  },
  rowKey: ['as_of', 'customer'],
  periods: { field: 'as_of', grain: 'day', complete: ['2026-02-28', '2026-03-31'] },
  partition: { field: 'customer', measure: 'ar_over60_usd', exclusive: true, exhaustive: true },
};

/** Budget and Actual side by side: the scenario values are versions of the same figures. */
const BUDGET_VS_ACTUAL = {
  fields: {
    month: { role: 'time', type: 'date', format: 'YYYY-MM' },
    scenario: { role: 'dimension', label: 'Scenario', aliases: ['version', 'plan'], additive: false },
    region: { role: 'dimension', label: 'Region', additive: true },
    amount: { role: 'measure', type: 'number', unit: 'USD', aggregation: 'sum' },
  },
  rowKey: ['month', 'scenario', 'region'],
  periods: { field: 'month', grain: 'month', complete: ['2026-02', '2026-03'] },
  partition: { field: 'region', measure: 'amount', exclusive: true, exhaustive: true },
};

const REVENUE_BY_REGION = {
  fields: {
    month: { role: 'time', type: 'date', format: 'YYYY-MM' },
    region: { role: 'dimension', type: 'string' },
    revenue: { role: 'measure', type: 'number', unit: 'USD', aggregation: 'sum' },
  },
  rowKey: ['month', 'region'],
  periods: { field: 'month', grain: 'month', timeZone: 'UTC', complete: ['2026-02', '2026-03'] },
  partition: { field: 'region', measure: 'revenue', exclusive: true, exhaustive: true },
};

const CHART_MAPPING = {
  fields: {
    category: { role: 'time', type: 'date', format: 'YYYY-MM' },
    series: { role: 'dimension', type: 'string' },
    value: { role: 'measure', type: 'number', unit: 'USD', aggregation: 'sum' },
  },
  rowKey: ['category', 'series'],
  periods: { field: 'category', grain: 'month', timeZone: 'UTC', complete: ['2026-02', '2026-03'] },
  partition: { field: 'series', measure: 'value', exclusive: true, exhaustive: true },
};

const CONVERSION = {
  fields: { value: { role: 'measure', type: 'number', unit: '%', percentScale: 'fraction' } },
};

const BACKLOG_SNAPSHOT = {
  fields: { backlog: { role: 'measure', unit: 'tickets', aggregation: 'none' } },
};

// ─── Builders for the dataset corpus ─────────────────────────────────────────

const field = (spec: unknown): unknown => ({ fields: { f: spec } });
const periods = (spec: unknown): unknown => ({ periods: spec });
const monthPeriods = { field: 'month', grain: 'month', complete: ['2026-02', '2026-03'] };
const dayPeriods = { field: 'date', grain: 'day', complete: ['2026-03-02', '2026-03-09'] };
const partitionBase = { field: 'region', measure: 'revenue', exclusive: true, exhaustive: true };
const withPartition = (partition: unknown, rest: Record<string, unknown> = { fields: {}, periods: monthPeriods }): unknown => ({
  ...rest, partition,
});
const totals = (controlTotals: unknown): unknown => withPartition({ ...partitionBase, controlTotals });

// ─── Corpus: app configuration (schema root) ─────────────────────────────────

const CONFIG_ACCEPTED: Case[] = [
  ['spec: empty object', {}],
  ['spec: exact default', EXACT_DEFAULT],
  ['spec: application configuration', APPLICATION_EXAMPLE],
  ['spec: rows example, manual attach', { attach: 'manual' }],
  ['spec: local deployment, page attach in one container', { attach: 'page', scope: '#operations' }],
  ['spec: confidential local-only preset', { attach: 'manual', ai: { mode: 'off' } }],
  ['plan: proposed customer-model configuration', PLAN_EXAMPLE],
  ['schemaVersion 1', { schemaVersion: 1 }],
  // schemaVersion enum: everything valid under 1 is valid under 2
  ['schemaVersion 2', { schemaVersion: 2 }],
  ['schemaVersion 2 with the exact default', { ...EXACT_DEFAULT, schemaVersion: 2 }],
  ['schemaVersion 2 with the application example', { ...APPLICATION_EXAMPLE, schemaVersion: 2 }],
  ['schemaVersion 2 with ai off', { schemaVersion: 2, ai: { mode: 'off' } }],
  ['schemaVersion 2 with ai intent', { schemaVersion: 2, ai: { mode: 'intent', tokenEndpoint: '/api/lens/session' } }],
  ['attach page', { attach: 'page' }],
  ['scope of one character', { scope: 'x' }],
  ['scope of 256 characters', { scope: chars(256) }],
  ['scope of 256 astral characters (512 code units)', { scope: chars(256, ASTRAL) }],
  ['scope that is not a valid selector (checked at runtime, not by the schema)', { scope: '###' }],
  ['tools empty', { tools: [] }],
  ['estimates true', { estimates: true }],
  ['estimates false', { estimates: false }],
  ['estimates empty', { estimates: [] }],
  ['estimates some', { estimates: ['statistics', 'trend', 'control-limits'] }],
  ['estimates every one', { estimates: ['statistics', 'distribution', 'trend', 'forecast', 'anomalies', 'control-limits', 'correlation', 'spread'] }],
  ['tools summary', { tools: ['summary'] }],
  ['tools rank', { tools: ['rank'] }],
  ['tools compare', { tools: ['compare'] }],
  ['tools contribution', { tools: ['contribution'] }],
  ['tools all four, reversed', { tools: ['contribution', 'compare', 'rank', 'summary'] }],
  ['ui empty', { ui: {} }],
  ['ui entry toolbar', { ui: { entry: 'toolbar' } }],
  ['ui entry toolbar in a modal', { ui: { entry: 'toolbar', surface: 'modal' } }],
  ['the resolved default written out', { ...EXACT_DEFAULT, ui: { entry: 'toolbar', locale: 'auto', surface: 'drawer' } }],
  ['ui entry toolbar with the customer mode', { schemaVersion: 2, ui: { entry: 'toolbar' }, ai: { mode: 'customer', tokenEndpoint: '/relay' } }],
  ['ui entry button', { ui: { entry: 'button' } }],
  ['ui entry api', { ui: { entry: 'api' } }],
  ['ui entry hover', { ui: { entry: 'hover' } }],
  ['ui surface drawer', { ui: { surface: 'drawer' } }],
  ['ui surface modal', { ui: { surface: 'modal' } }],
  ['ui with all three options', { ui: { entry: 'api', surface: 'modal', locale: 'en-GB' } }],
  ['ui hover and modal under schemaVersion 1', { schemaVersion: 1, ui: { entry: 'hover', surface: 'modal' } }],
  ['ui hover and modal with no schemaVersion', { ui: { entry: 'hover', surface: 'modal' } }],
  ['ui locale auto', { ui: { locale: 'auto' } }],
  ['ui locale en-US', { ui: { locale: 'en-US' } }],
  ['ui locale lower case', { ui: { locale: 'pt-br' } }],
  ['ui locale language only', { ui: { locale: 'de' } }],
  ['ai off', { ai: { mode: 'off' } }],
  ['ai intent', { ai: { mode: 'intent', tokenEndpoint: '/api/lens/session' } }],
  // ai oneOf, third branch: customer needs schemaVersion 2
  ['ai customer under schemaVersion 2', { schemaVersion: 2, ai: { mode: 'customer', tokenEndpoint: '/api/lens/session' } }],
  ['ai customer, shortest endpoint', { schemaVersion: 2, ai: { mode: 'customer', tokenEndpoint: '/a' } }],
  ['ai customer, endpoint with every allowed punctuation', { schemaVersion: 2, ai: { mode: 'customer', tokenEndpoint: '/a/b-c_d.e~f/G9' } }],
  ['ai customer, endpoint with an inner double slash', { schemaVersion: 2, ai: { mode: 'customer', tokenEndpoint: '/api//relay' } }],
  ['ai customer, endpoint with a dot-prefixed segment', { schemaVersion: 2, ai: { mode: 'customer', tokenEndpoint: '/.well-known/lens' } }],
  ['ai customer with every other option set', {
    schemaVersion: 2, attach: 'page', scope: '#customer-dashboard', tools: ['summary', 'compare'],
    ui: { entry: 'hover', surface: 'modal', locale: 'en-US' }, ai: { mode: 'customer', tokenEndpoint: '/relay' },
  }],
  ['tokenEndpoint shortest', { ai: { mode: 'intent', tokenEndpoint: '/a' } }],
  ['tokenEndpoint with every allowed punctuation', { ai: { mode: 'intent', tokenEndpoint: '/a/b-c_d.e~f/G9' } }],
  ['tokenEndpoint with an inner double slash', { ai: { mode: 'intent', tokenEndpoint: '/api//session' } }],
  ['tokenEndpoint with a trailing slash', { ai: { mode: 'intent', tokenEndpoint: '/api/session/' } }],
  ['tokenEndpoint with a dot-prefixed segment', { ai: { mode: 'intent', tokenEndpoint: '/.well-known/lens' } }],
  ['tokenEndpoint with a three-dot segment', { ai: { mode: 'intent', tokenEndpoint: '/a/.../b' } }],
];

const CONFIG_REJECTED: Case[] = [
  // estimates: boolean or a list of method ids
  ['estimates a string', { estimates: 'all' }],
  ['estimates null', { estimates: null }],
  ['estimates a number', { estimates: 1 }],
  ['estimates an object', { estimates: { trend: true } }],
  ['estimates with an unknown id', { estimates: ['trend', 'seasonality'] }],
  ['estimates with a check name', { estimates: ['summary'] }],
  ['estimates with a duplicate', { estimates: ['trend', 'trend'] }],
  ['estimates holding a boolean', { estimates: [true] }],
  ['estimates with control limits spelled with an underscore', { estimates: ['control_limits'] }],
  // type: object
  ['null', null],
  ['array', []],
  ['array holding an object', [{}]],
  ['string', 'manual'],
  ['number', 1],
  ['boolean', true],
  // additionalProperties
  ['unknown option', { theme: 'dark' }],
  ['option with the wrong case', { Attach: 'manual' }],
  ['dataset option at app level', { fields: {} }],
  ['empty-string key', { '': 1 }],
  ['own __proto__ key from JSON', json('{"__proto__":{"attach":"manual"}}')],
  ['unknown option next to valid ones', { ...EXACT_DEFAULT, telemetry: false }],
  // schemaVersion enum
  ['schemaVersion 3', { schemaVersion: 3 }],
  ['schemaVersion -1', { schemaVersion: -1 }],
  ['schemaVersion 2.5', { schemaVersion: 2.5 }],
  ['schemaVersion "2"', { schemaVersion: '2' }],
  ['schemaVersion [2]', { schemaVersion: [2] }],
  ['schemaVersion false', { schemaVersion: false }],
  ['schemaVersion 0', { schemaVersion: 0 }],
  ['schemaVersion 1.5', { schemaVersion: 1.5 }],
  ['schemaVersion "1"', { schemaVersion: '1' }],
  ['schemaVersion true', { schemaVersion: true }],
  ['schemaVersion null', { schemaVersion: null }],
  // attach enum
  ['attach auto', { attach: 'auto' }],
  ['attach Page', { attach: 'Page' }],
  ['attach empty', { attach: '' }],
  ['attach number', { attach: 1 }],
  ['attach null', { attach: null }],
  ['attach array', { attach: ['page'] }],
  // scope
  ['scope empty', { scope: '' }],
  ['scope of 257 characters', { scope: chars(257) }],
  ['scope of 257 astral characters', { scope: chars(257, ASTRAL) }],
  ['scope number', { scope: 5 }],
  ['scope null', { scope: null }],
  ['scope array', { scope: ['#a'] }],
  // tools: type, items enum, uniqueItems
  ['tools string', { tools: 'summary' }],
  ['tools object', { tools: {} }],
  ['tools null', { tools: null }],
  ['tools unknown name', { tools: ['forecast'] }],
  ['tools wrong case', { tools: ['Summary'] }],
  ['tools number item', { tools: [1] }],
  ['tools null item', { tools: [null] }],
  ['tools nested array', { tools: [['summary']] }],
  ['tools duplicate', { tools: ['summary', 'summary'] }],
  ['tools duplicate apart', { tools: ['summary', 'rank', 'summary'] }],
  ['tools five items', { tools: ['summary', 'rank', 'compare', 'contribution', 'rank'] }],
  // ui
  ['ui null', { ui: null }],
  ['ui array', { ui: [] }],
  ['ui string', { ui: 'button' }],
  ['ui unknown option', { ui: { theme: 'dark' } }],
  ['ui entry link', { ui: { entry: 'link' } }],
  ['ui entry number', { ui: { entry: 5 } }],
  ['ui entry null', { ui: { entry: null } }],
  ['ui entry Toolbar', { ui: { entry: 'Toolbar' } }],
  ['ui entry tool-bar', { ui: { entry: 'tool-bar' } }],
  ['ui entry menu', { ui: { entry: 'menu' } }],
  ['ui entry empty', { ui: { entry: '' } }],
  ['ui entry true', { ui: { entry: true } }],
  ['ui entry toolbar at the top level', { entry: 'toolbar' }],
  ['ui entry Hover', { ui: { entry: 'Hover' } }],
  ['ui entry focus', { ui: { entry: 'focus' } }],
  ['ui entry array', { ui: { entry: ['hover'] } }],
  // ui.surface enum
  ['ui surface panel', { ui: { surface: 'panel' } }],
  ['ui surface page', { ui: { surface: 'page' } }],
  ['ui surface workspace', { ui: { surface: 'workspace' } }],
  ['ui surface Drawer', { ui: { surface: 'Drawer' } }],
  ['ui surface empty', { ui: { surface: '' } }],
  ['ui surface number', { ui: { surface: 1 } }],
  ['ui surface null', { ui: { surface: null } }],
  ['ui surface true', { ui: { surface: true } }],
  ['ui surface array', { ui: { surface: ['drawer'] } }],
  ['ui surface at the top level', { surface: 'drawer' }],
  ['ui locale empty', { ui: { locale: '' } }],
  ['ui locale of 65 characters', { ui: { locale: chars(65) } }],
  ['ui locale number', { ui: { locale: 5 } }],
  ['ui locale null', { ui: { locale: null } }],
  ['ui locale array', { ui: { locale: ['en-US'] } }],
  // ai oneOf
  ['ai null', { ai: null }],
  ['ai string', { ai: 'off' }],
  ['ai array', { ai: [] }],
  ['ai empty (mode required)', { ai: {} }],
  ['ai mode on', { ai: { mode: 'on' } }],
  ['ai mode null', { ai: { mode: null } }],
  ['ai mode true', { ai: { mode: true } }],
  ['ai off with tokenEndpoint', { ai: { mode: 'off', tokenEndpoint: '/api/lens/session' } }],
  ['ai off with unknown option', { ai: { mode: 'off', model: 'x' } }],
  ['ai intent without tokenEndpoint', { ai: { mode: 'intent' } }],
  ['ai intent with unknown option', { ai: { mode: 'intent', tokenEndpoint: '/api', model: 'x' } }],
  ['ai tokenEndpoint without mode', { ai: { tokenEndpoint: '/api/lens/session' } }],
  // customer mode ↔ schemaVersion 2 (allOf if/then)
  ['ai customer with no schemaVersion', { ai: { mode: 'customer', tokenEndpoint: '/api/lens/session' } }],
  ['ai customer under schemaVersion 1', { schemaVersion: 1, ai: { mode: 'customer', tokenEndpoint: '/api/lens/session' } }],
  ['ai customer under schemaVersion 3', { schemaVersion: 3, ai: { mode: 'customer', tokenEndpoint: '/api/lens/session' } }],
  ['ai customer under schemaVersion "2"', { schemaVersion: '2', ai: { mode: 'customer', tokenEndpoint: '/api/lens/session' } }],
  ['ai customer under schemaVersion null', { schemaVersion: null, ai: { mode: 'customer', tokenEndpoint: '/api/lens/session' } }],
  ['plan example without schemaVersion', { attach: PLAN_EXAMPLE.attach, ai: PLAN_EXAMPLE.ai, ui: PLAN_EXAMPLE.ui }],
  ['plan example under schemaVersion 1', { ...PLAN_EXAMPLE, schemaVersion: 1 }],
  ['exact default switched to customer mode', { ...EXACT_DEFAULT, ai: { mode: 'customer', tokenEndpoint: '/relay' } }],
  // customer branch of the oneOf
  ['ai customer without tokenEndpoint', { schemaVersion: 2, ai: { mode: 'customer' } }],
  ['ai customer without tokenEndpoint or schemaVersion', { ai: { mode: 'customer' } }],
  ['ai customer with an unknown option', { schemaVersion: 2, ai: { mode: 'customer', tokenEndpoint: '/relay', model: 'x' } }],
  ['ai customer with a credential', { schemaVersion: 2, ai: { mode: 'customer', tokenEndpoint: '/relay', apiKey: 'secret' } }],
  ['ai Customer in the wrong case', { schemaVersion: 2, ai: { mode: 'Customer', tokenEndpoint: '/relay' } }],
  ['ai mode byok', { schemaVersion: 2, ai: { mode: 'byok', tokenEndpoint: '/relay' } }],
  ['ai as the string customer', { schemaVersion: 2, ai: 'customer' }],
  ['ai customer, endpoint empty', { schemaVersion: 2, ai: { mode: 'customer', tokenEndpoint: '' } }],
  ['ai customer, endpoint relative', { schemaVersion: 2, ai: { mode: 'customer', tokenEndpoint: 'relay' } }],
  ['ai customer, endpoint protocol-relative', { schemaVersion: 2, ai: { mode: 'customer', tokenEndpoint: '//evil.example/relay' } }],
  ['ai customer, endpoint absolute URL', { schemaVersion: 2, ai: { mode: 'customer', tokenEndpoint: 'https://api.openai.com/v1' } }],
  ['ai customer, endpoint with a query', { schemaVersion: 2, ai: { mode: 'customer', tokenEndpoint: '/relay?key=1' } }],
  ['ai customer, endpoint number', { schemaVersion: 2, ai: { mode: 'customer', tokenEndpoint: 5 } }],
  ['ai customer, endpoint null', { schemaVersion: 2, ai: { mode: 'customer', tokenEndpoint: null } }],
  ['tokenEndpoint empty', { ai: { mode: 'intent', tokenEndpoint: '' } }],
  ['tokenEndpoint slash only', { ai: { mode: 'intent', tokenEndpoint: '/' } }],
  ['tokenEndpoint relative', { ai: { mode: 'intent', tokenEndpoint: 'api/lens/session' } }],
  ['tokenEndpoint protocol-relative', { ai: { mode: 'intent', tokenEndpoint: '//evil.example/session' } }],
  ['tokenEndpoint absolute URL', { ai: { mode: 'intent', tokenEndpoint: 'https://evil.example/session' } }],
  ['tokenEndpoint with a query', { ai: { mode: 'intent', tokenEndpoint: '/api?x=1' } }],
  ['tokenEndpoint with a fragment', { ai: { mode: 'intent', tokenEndpoint: '/api#x' } }],
  ['tokenEndpoint with a space', { ai: { mode: 'intent', tokenEndpoint: '/a b' } }],
  ['tokenEndpoint with a percent escape', { ai: { mode: 'intent', tokenEndpoint: '/a%2e%2e/b' } }],
  ['tokenEndpoint with a backslash', { ai: { mode: 'intent', tokenEndpoint: '/a\\b' } }],
  ['tokenEndpoint with a trailing newline', { ai: { mode: 'intent', tokenEndpoint: '/api\n' } }],
  ['tokenEndpoint with a non-ASCII letter', { ai: { mode: 'intent', tokenEndpoint: '/café' } }],
  ['tokenEndpoint number', { ai: { mode: 'intent', tokenEndpoint: 5 } }],
  ['tokenEndpoint null', { ai: { mode: 'intent', tokenEndpoint: null } }],
];

// ─── Corpus: per-view options (#/$defs/dataset) ──────────────────────────────

const DATASET_ACCEPTED: Case[] = [
  ['spec: empty object', {}],
  ['spec: revenue by region', REVENUE_BY_REGION],
  ['spec: existing multi-series chart mapping', CHART_MAPPING],
  ['spec: conversion on a shipped line chart', CONVERSION],
  ['spec: backlog snapshot preset', BACKLOG_SNAPSHOT],
  ['fields empty', { fields: {} }],
  // role enum
  ['role time', field({ role: 'time' })],
  ['role measure', field({ role: 'measure' })],
  ['role dimension', field({ role: 'dimension' })],
  ['role id', field({ role: 'id' })],
  ['role ignore', field({ role: 'ignore' })],
  // label: a display name, allowed for every role and tied to no other option
  ['label on a time field', field({ role: 'time', label: 'Month' })],
  ['label on a measure', field({ role: 'measure', label: 'Net revenue' })],
  ['label on a dimension', field({ role: 'dimension', label: 'Region' })],
  ['label on an id', field({ role: 'id', label: 'Order' })],
  ['label on an ignored field', field({ role: 'ignore', label: 'Notes' })],
  ['label of one character', field({ role: 'dimension', label: 'R' })],
  ['label of 64 characters', field({ role: 'dimension', label: chars(64) })],
  ['label of 64 astral characters', field({ role: 'dimension', label: chars(64, ASTRAL) })],
  ['label with spaces, punctuation and non-ASCII letters', field({ role: 'dimension', label: 'R\u00e9gion (EMEA) / 2026' })],
  ['label that is only a space', field({ role: 'dimension', label: ' ' })],
  ['label equal to the field name', field({ role: 'dimension', label: 'f' })],
  ['label with a time format', field({ role: 'time', label: 'Month', type: 'date', format: 'YYYY-MM' })],
  ['label with every measure option', field({ role: 'measure', label: 'Revenue', type: 'number', unit: 'USD', currencyField: 'currency', aggregation: 'sum' })],
  ['label on a rate', field({ role: 'measure', label: 'Conversion', unit: '%', percentScale: 'fraction', aggregation: 'none' })],
  ['chart mapping with the series field labelled Region', {
    ...CHART_MAPPING,
    fields: { ...CHART_MAPPING.fields, series: { role: 'dimension', type: 'string', label: 'Region' } },
  }],
  ['every field of the revenue example labelled', {
    ...REVENUE_BY_REGION,
    fields: {
      month: { ...REVENUE_BY_REGION.fields.month, label: 'Month' },
      region: { ...REVENUE_BY_REGION.fields.region, label: 'Plant' },
      revenue: { ...REVENUE_BY_REGION.fields.revenue, label: 'Net revenue' },
    },
  }],
  // aliases: other names for a field, allowed for every role and tied to no other option
  ['spec-style receivables declaration with labels, aliases and a balance', RECEIVABLES],
  ['aliases on a time field', field({ role: 'time', aliases: ['date'] })],
  ['aliases on a measure', field({ role: 'measure', aliases: ['overdue receivables'] })],
  ['aliases on a dimension', field({ role: 'dimension', aliases: ['plant', 'site'] })],
  ['aliases on an id', field({ role: 'id', aliases: ['order number'] })],
  ['aliases on an ignored field', field({ role: 'ignore', aliases: ['notes'] })],
  ['aliases empty', field({ role: 'dimension', aliases: [] })],
  ['aliases with eight names', field({ role: 'dimension', aliases: ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'] })],
  ['alias of one character', field({ role: 'dimension', aliases: ['x'] })],
  ['alias of 64 characters', field({ role: 'dimension', aliases: [chars(64)] })],
  ['alias of 64 astral characters', field({ role: 'dimension', aliases: [chars(64, ASTRAL)] })],
  ['aliases that differ only by case', field({ role: 'dimension', aliases: ['AR', 'ar'] })],
  ['aliases that differ only by a space', field({ role: 'dimension', aliases: ['AR', 'AR '] })],
  ['alias equal to the label and the field name', field({ role: 'dimension', label: 'f', aliases: ['f'] })],
  ['aliases with a label and every measure option', field({ role: 'measure', label: 'Revenue', aliases: ['sales', 'turnover'], type: 'number', unit: 'USD', currencyField: 'currency', aggregation: 'sum' })],
  ['aliases on a rate', field({ role: 'measure', aliases: ['conversion'], unit: '%', percentScale: 'fraction' })],
  // additive: dimensions only (if role dimension / else not required)
  ['Budget and Actual: a scenario dimension that is never added across', BUDGET_VS_ACTUAL],
  ['additive false on a dimension', field({ role: 'dimension', additive: false })],
  ['additive true on a dimension', field({ role: 'dimension', additive: true })],
  ['additive false with a label, aliases and a type', field({ role: 'dimension', label: 'Scenario', aliases: ['version'], type: 'string', additive: false })],
  ['additive false on a dimension typed as number', field({ role: 'dimension', type: 'number', additive: false })],
  ['additive false on the partition field (a contradiction checked at runtime)', {
    ...BUDGET_VS_ACTUAL,
    partition: { field: 'scenario', measure: 'amount', exclusive: true, exhaustive: true },
  }],
  // aggregation enum: balance, a stock at a point in time
  ['measure with aggregation balance', field({ role: 'measure', aggregation: 'balance' })],
  ['balance with a unit', field({ role: 'measure', unit: 'USD', aggregation: 'balance' })],
  ['balance with a currency field', field({ role: 'measure', unit: 'USD', currencyField: 'currency', aggregation: 'balance' })],
  ['balance with type number', field({ role: 'measure', type: 'number', unit: 'units', aggregation: 'balance' })],
  ['partition over a balance (checked at runtime)', {
    ...REVENUE_BY_REGION,
    fields: { ...REVENUE_BY_REGION.fields, revenue: { role: 'measure', unit: 'USD', aggregation: 'balance' } },
  }],
  // if role time → then
  ['time with type date', field({ role: 'time', type: 'date' })],
  ['time with type datetime', field({ role: 'time', type: 'datetime' })],
  ['time with format and no type', field({ role: 'time', format: 'DD/MM/YYYY' })],
  // format ↔ type
  ['YYYY-MM with date', field({ role: 'time', type: 'date', format: 'YYYY-MM' })],
  ['YYYY-MM-DD with date', field({ role: 'time', type: 'date', format: 'YYYY-MM-DD' })],
  ['DD/MM/YYYY with date', field({ role: 'time', type: 'date', format: 'DD/MM/YYYY' })],
  ['MM/DD/YYYY with date', field({ role: 'time', type: 'date', format: 'MM/DD/YYYY' })],
  ['iso-instant with datetime', field({ role: 'time', type: 'datetime', format: 'iso-instant' })],
  ['iso-instant with no type', field({ role: 'time', format: 'iso-instant' })],
  // if role measure → then
  ['measure with type number', field({ role: 'measure', type: 'number' })],
  ['measure with unit', field({ role: 'measure', unit: 'USD' })],
  ['measure with a 32-character unit', field({ role: 'measure', unit: chars(32) })],
  ['measure with a unit of 32 astral characters', field({ role: 'measure', unit: chars(32, ASTRAL) })],
  ['measure with aggregation sum', field({ role: 'measure', aggregation: 'sum' })],
  ['measure with aggregation none', field({ role: 'measure', aggregation: 'none' })],
  ['measure with currencyField', field({ role: 'measure', unit: 'USD', currencyField: 'currency' })],
  ['measure with currencyField and no unit', field({ role: 'measure', currencyField: 'currency' })],
  // percent rules
  ['rate stored as fraction', field({ role: 'measure', unit: '%', percentScale: 'fraction' })],
  ['rate stored as percent', field({ role: 'measure', unit: '%', percentScale: 'percent' })],
  ['rate with aggregation none', field({ role: 'measure', unit: '%', percentScale: 'percent', aggregation: 'none' })],
  // other roles: type is unconstrained
  ['dimension with type string', field({ role: 'dimension', type: 'string' })],
  ['dimension with type number', field({ role: 'dimension', type: 'number' })],
  ['dimension with type boolean', field({ role: 'dimension', type: 'boolean' })],
  ['dimension with type date', field({ role: 'dimension', type: 'date' })],
  ['id with type string', field({ role: 'id', type: 'string' })],
  ['id with type number', field({ role: 'id', type: 'number' })],
  ['ignore with type datetime', field({ role: 'ignore', type: 'datetime' })],
  // propertyNames
  ['field name of 128 characters', { fields: { [chars(128)]: { role: 'id' } } }],
  ['field name of 128 astral characters', { fields: { [chars(128, ASTRAL)]: { role: 'id' } } }],
  ['field name with spaces and punctuation', { fields: { 'Net revenue (USD) / month': { role: 'measure' } } }],
  ['field named constructor', { fields: { constructor: { role: 'dimension' } } }],
  ['field named __proto__ (own key from JSON)', json('{"fields":{"__proto__":{"role":"dimension"}}}')],
  // rowKey
  ['rowKey with one field', { rowKey: ['id'] }],
  ['rowKey with three fields', { rowKey: ['month', 'region', 'product'] }],
  ['rowKey naming undeclared fields (checked at runtime)', { fields: {}, rowKey: ['nope'] }],
  // periods and the grain patterns
  ['periods month', periods(monthPeriods)],
  ['periods day', periods(dayPeriods)],
  ['periods with a time zone', periods({ ...monthPeriods, timeZone: 'Europe/Warsaw' })],
  ['periods with an unknown time zone (checked at runtime)', periods({ ...monthPeriods, timeZone: 'Mars/Phobos' })],
  ['periods with a 64-character time zone', periods({ ...monthPeriods, timeZone: chars(64) })],
  ['periods with a time zone of 64 astral characters', periods({ ...monthPeriods, timeZone: chars(64, ASTRAL) })],
  ['periods month, nothing complete', periods({ field: 'month', grain: 'month', complete: [] })],
  ['periods day, nothing complete', periods({ field: 'date', grain: 'day', complete: [] })],
  ['periods month boundaries', periods({ field: 'm', grain: 'month', complete: ['0000-01', '9999-12', '2026-10'] })],
  ['periods day boundaries', periods({ field: 'd', grain: 'day', complete: ['2026-01-01', '2026-12-31', '2026-10-10', '2026-06-29', '2026-06-30'] })],
  ['periods day that is not a calendar date (checked at runtime)', periods({ field: 'd', grain: 'day', complete: ['2026-02-31'] })],
  // partition and dependentRequired
  ['partition with fields and periods', withPartition(partitionBase)],
  ['partition with day periods', withPartition(partitionBase, { fields: {}, periods: dayPeriods })],
  // controlTotals patterns
  ['controlTotals by month', totals({ '2026-02': '120000', '2026-03': '105000' })],
  ['controlTotals by day', totals({ '2026-03-02': '35' })],
  ['controlTotals mixing month and day keys (grain checked at runtime)', totals({ '2026-02': '1', '2026-02-14': '2' })],
  ['controlTotals zero', totals({ '2026-02': '0' })],
  ['controlTotals negative', totals({ '2026-02': '-15000' })],
  ['controlTotals negative zero', totals({ '2026-02': '-0' })],
  ['controlTotals with a fraction', totals({ '2026-02': '120000.50' })],
  ['controlTotals small fraction', totals({ '2026-02': '0.025' })],
  ['controlTotals negative fraction', totals({ '2026-02': '-0.5' })],
  ['controlTotals long fraction', totals({ '2026-02': '1.000000000000000000001' })],
  ['controlTotals very large integer', totals({ '2026-02': '123456789012345678901234567890' })],
];

const DATASET_REJECTED: Case[] = [
  // type: object, additionalProperties
  ['null', null],
  ['array', []],
  ['string', 'fields'],
  ['number', 1],
  ['unknown option', { rows: [] }],
  ['app option at view level', { attach: 'manual' }],
  ['unknown option next to valid ones', { ...REVENUE_BY_REGION, title: 'Revenue' }],
  // fields
  ['fields null', { fields: null }],
  ['fields array', { fields: [] }],
  ['fields string', { fields: 'month' }],
  ['field name empty', { fields: { '': { role: 'id' } } }],
  ['field name of 129 characters', { fields: { [chars(129)]: { role: 'id' } } }],
  ['field name of 129 astral characters', { fields: { [chars(129, ASTRAL)]: { role: 'id' } } }],
  ['field declared as null', field(null)],
  ['field declared as a string', field('measure')],
  ['field declared as an array', field(['measure'])],
  ['field declared as true', field(true)],
  ['field without role', field({})],
  ['field without role but with a type', field({ type: 'number' })],
  ['field with an unknown option', field({ role: 'measure', title: 'Revenue' })],
  ['field with label in the wrong case', field({ role: 'measure', Label: 'Revenue' })],
  ['field with a misspelt option', field({ role: 'measure', units: 'USD' })],
  ['own __proto__ field with an invalid role', json('{"fields":{"__proto__":{"role":"bogus"}}}')],
  // enums
  ['role metric', field({ role: 'metric' })],
  ['role Time', field({ role: 'Time' })],
  ['role number', field({ role: 5 })],
  ['role null', field({ role: null })],
  ['type text', field({ role: 'dimension', type: 'text' })],
  ['type integer', field({ role: 'measure', type: 'integer' })],
  ['type null', field({ role: 'dimension', type: null })],
  ['format YYYY', field({ role: 'time', format: 'YYYY' })],
  ['format lower case', field({ role: 'time', format: 'yyyy-mm-dd' })],
  ['format number', field({ role: 'time', format: 1 })],
  // label: type, minLength, maxLength
  ['label empty', field({ role: 'dimension', label: '' })],
  ['label of 65 characters', field({ role: 'dimension', label: chars(65) })],
  ['label of 65 astral characters', field({ role: 'dimension', label: chars(65, ASTRAL) })],
  ['label number', field({ role: 'dimension', label: 5 })],
  ['label null', field({ role: 'dimension', label: null })],
  ['label true', field({ role: 'dimension', label: true })],
  ['label array', field({ role: 'dimension', label: ['Region'] })],
  ['label object', field({ role: 'dimension', label: { en: 'Region' } })],
  ['label empty on a measure', field({ role: 'measure', label: '', unit: 'USD' })],
  ['label empty on a time field', field({ role: 'time', label: '', format: 'YYYY-MM' })],
  ['label empty on an id', field({ role: 'id', label: '' })],
  ['label empty on an ignored field', field({ role: 'ignore', label: '' })],
  ['label without role', field({ label: 'Region' })],
  ['a valid label on an otherwise invalid field', field({ role: 'dimension', label: 'Region', unit: 'USD' })],
  ['an invalid label on an otherwise valid chart mapping', {
    ...CHART_MAPPING,
    fields: { ...CHART_MAPPING.fields, series: { role: 'dimension', type: 'string', label: '' } },
  }],
  // aliases: type, maxItems, uniqueItems, items
  ['aliases string', field({ role: 'dimension', aliases: 'plant' })],
  ['aliases object', field({ role: 'dimension', aliases: { 0: 'plant' } })],
  ['aliases null', field({ role: 'dimension', aliases: null })],
  ['aliases number', field({ role: 'dimension', aliases: 1 })],
  ['aliases true', field({ role: 'dimension', aliases: true })],
  ['aliases with nine names', field({ role: 'dimension', aliases: ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i'] })],
  ['aliases with twenty names', field({ role: 'dimension', aliases: Array.from({ length: 20 }, (_, i) => `name ${i}`) })],
  ['aliases duplicate', field({ role: 'dimension', aliases: ['plant', 'plant'] })],
  ['aliases duplicate apart', field({ role: 'dimension', aliases: ['plant', 'site', 'plant'] })],
  ['alias empty', field({ role: 'dimension', aliases: [''] })],
  ['alias empty among valid ones', field({ role: 'dimension', aliases: ['plant', '', 'site'] })],
  ['alias of 65 characters', field({ role: 'dimension', aliases: [chars(65)] })],
  ['alias of 65 astral characters', field({ role: 'dimension', aliases: [chars(65, ASTRAL)] })],
  ['alias number', field({ role: 'dimension', aliases: [5] })],
  ['alias null', field({ role: 'dimension', aliases: [null] })],
  ['alias nested array', field({ role: 'dimension', aliases: [['plant']] })],
  ['alias object', field({ role: 'dimension', aliases: [{ en: 'plant' }] })],
  ['aliases invalid on a time field', field({ role: 'time', aliases: ['date', 'date'] })],
  ['aliases invalid on a measure', field({ role: 'measure', aliases: [''], unit: 'USD' })],
  ['aliases invalid on an id', field({ role: 'id', aliases: 'order number' })],
  ['aliases invalid on an ignored field', field({ role: 'ignore', aliases: [5] })],
  ['aliases without role', field({ aliases: ['plant'] })],
  ['alias in the singular', field({ role: 'dimension', alias: 'plant' })],
  ['valid aliases on an otherwise invalid field', field({ role: 'dimension', aliases: ['plant'], unit: 'USD' })],
  ['receivables declaration with a duplicated alias', {
    ...RECEIVABLES,
    fields: { ...RECEIVABLES.fields, customer: { role: 'dimension', aliases: ['account', 'account'] } },
  }],
  // additive on any role but dimension
  ['additive false on a measure', field({ role: 'measure', additive: false })],
  ['additive true on a measure', field({ role: 'measure', additive: true })],
  ['additive false on a summed measure', field({ role: 'measure', unit: 'USD', aggregation: 'sum', additive: false })],
  ['additive false on a time field', field({ role: 'time', additive: false })],
  ['additive true on a time field', field({ role: 'time', additive: true })],
  ['additive false on an id', field({ role: 'id', additive: false })],
  ['additive true on an id', field({ role: 'id', additive: true })],
  ['additive false on an ignored field', field({ role: 'ignore', additive: false })],
  ['additive true on an ignored field', field({ role: 'ignore', additive: true })],
  ['additive without role', field({ additive: false })],
  ['additive with an unknown role', field({ role: 'category', additive: false })],
  // additive: type boolean
  ['additive "false"', field({ role: 'dimension', additive: 'false' })],
  ['additive "true"', field({ role: 'dimension', additive: 'true' })],
  ['additive "no"', field({ role: 'dimension', additive: 'no' })],
  ['additive 0', field({ role: 'dimension', additive: 0 })],
  ['additive 1', field({ role: 'dimension', additive: 1 })],
  ['additive null', field({ role: 'dimension', additive: null })],
  ['additive empty string', field({ role: 'dimension', additive: '' })],
  ['additive array', field({ role: 'dimension', additive: [false] })],
  ['additive object', field({ role: 'dimension', additive: {} })],
  ['additive "none" (confused with aggregation)', field({ role: 'dimension', additive: 'none' })],
  // the misspellings a developer would make
  ['additve', field({ role: 'dimension', additve: false })],
  ['Additive', field({ role: 'dimension', Additive: false })],
  ['isAdditive', field({ role: 'dimension', isAdditive: false })],
  ['nonAdditive', field({ role: 'dimension', nonAdditive: true })],
  ['non_additive', field({ role: 'dimension', non_additive: true })],
  ['summable', field({ role: 'dimension', summable: false })],
  ['aggregation none on a dimension, meant as additive false', field({ role: 'dimension', aggregation: 'none' })],
  ['additive at the top of the per-view options', { additive: false, fields: { scenario: { role: 'dimension' } } }],
  ['additive on the partition', { ...BUDGET_VS_ACTUAL, partition: { ...BUDGET_VS_ACTUAL.partition, additive: false } }],
  ['additive on periods', { periods: { field: 'month', grain: 'month', complete: [], additive: false } }],
  ['Budget and Actual with additive on the measure instead', {
    ...BUDGET_VS_ACTUAL,
    fields: { ...BUDGET_VS_ACTUAL.fields, scenario: { role: 'dimension' }, amount: { role: 'measure', unit: 'USD', aggregation: 'sum', additive: false } },
  }],
  // aggregation balance: a measure option, and never for a rate
  ['balance on a rate', field({ role: 'measure', unit: '%', percentScale: 'fraction', aggregation: 'balance' })],
  ['balance on a rate stored as percent', field({ role: 'measure', unit: '%', percentScale: 'percent', aggregation: 'balance' })],
  ['balance on a dimension', field({ role: 'dimension', aggregation: 'balance' })],
  ['balance on a time field', field({ role: 'time', aggregation: 'balance' })],
  ['balance on an id', field({ role: 'id', aggregation: 'balance' })],
  ['balance on an ignored field', field({ role: 'ignore', aggregation: 'balance' })],
  ['aggregation Balance', field({ role: 'measure', aggregation: 'Balance' })],
  ['aggregation stock', field({ role: 'measure', aggregation: 'stock' })],
  ['aggregation array', field({ role: 'measure', aggregation: ['balance'] })],
  ['unit empty', field({ role: 'measure', unit: '' })],
  ['unit of 33 characters', field({ role: 'measure', unit: chars(33) })],
  ['unit of 33 astral characters', field({ role: 'measure', unit: chars(33, ASTRAL) })],
  ['unit number', field({ role: 'measure', unit: 5 })],
  ['unit null', field({ role: 'measure', unit: null })],
  ['percentScale ratio', field({ role: 'measure', unit: '%', percentScale: 'ratio' })],
  ['percentScale number', field({ role: 'measure', unit: '%', percentScale: 100 })],
  ['currencyField empty', field({ role: 'measure', currencyField: '' })],
  ['currencyField of 129 characters', field({ role: 'measure', currencyField: chars(129) })],
  ['currencyField number', field({ role: 'measure', currencyField: 5 })],
  ['aggregation avg', field({ role: 'measure', aggregation: 'avg' })],
  ['aggregation true', field({ role: 'measure', aggregation: true })],
  // if role time → then: type date or datetime
  ['time with type number', field({ role: 'time', type: 'number' })],
  ['time with type string', field({ role: 'time', type: 'string' })],
  ['time with type boolean', field({ role: 'time', type: 'boolean' })],
  // if role time → else: no format
  ['measure with format', field({ role: 'measure', format: 'YYYY-MM' })],
  ['dimension with format', field({ role: 'dimension', format: 'YYYY-MM-DD' })],
  ['id with format', field({ role: 'id', format: 'iso-instant' })],
  ['ignore with format', field({ role: 'ignore', format: 'DD/MM/YYYY' })],
  // if role measure → then: type number
  ['measure with type string', field({ role: 'measure', type: 'string' })],
  ['measure with type date', field({ role: 'measure', type: 'date' })],
  ['measure with type boolean', field({ role: 'measure', type: 'boolean' })],
  // if role measure → else: no aggregation, unit, percentScale or currencyField
  ['time with aggregation', field({ role: 'time', aggregation: 'none' })],
  ['time with unit', field({ role: 'time', unit: 'days' })],
  ['dimension with unit', field({ role: 'dimension', unit: 'USD' })],
  ['dimension with aggregation', field({ role: 'dimension', aggregation: 'sum' })],
  ['dimension with percentScale', field({ role: 'dimension', percentScale: 'percent' })],
  ['dimension with currencyField', field({ role: 'dimension', currencyField: 'currency' })],
  ['id with unit', field({ role: 'id', unit: 'USD' })],
  ['id with aggregation', field({ role: 'id', aggregation: 'none' })],
  ['ignore with currencyField', field({ role: 'ignore', currencyField: 'currency' })],
  ['ignore with percentScale and unit', field({ role: 'ignore', unit: '%', percentScale: 'fraction' })],
  // if format iso-instant → type datetime
  ['iso-instant with date', field({ role: 'time', type: 'date', format: 'iso-instant' })],
  // if a date format → type date
  ['YYYY-MM with datetime', field({ role: 'time', type: 'datetime', format: 'YYYY-MM' })],
  ['YYYY-MM-DD with datetime', field({ role: 'time', type: 'datetime', format: 'YYYY-MM-DD' })],
  ['DD/MM/YYYY with datetime', field({ role: 'time', type: 'datetime', format: 'DD/MM/YYYY' })],
  ['MM/DD/YYYY with datetime', field({ role: 'time', type: 'datetime', format: 'MM/DD/YYYY' })],
  // if percentScale → unit "%"
  ['percentScale without unit', field({ role: 'measure', percentScale: 'fraction' })],
  ['percentScale with unit USD', field({ role: 'measure', unit: 'USD', percentScale: 'percent' })],
  // if unit "%" → percentScale, aggregation none, no currencyField
  ['unit % without percentScale', field({ role: 'measure', unit: '%' })],
  ['rate with aggregation sum', field({ role: 'measure', unit: '%', percentScale: 'fraction', aggregation: 'sum' })],
  ['rate with currencyField', field({ role: 'measure', unit: '%', percentScale: 'fraction', currencyField: 'currency' })],
  // rowKey: type, minItems, items, uniqueItems
  ['rowKey empty', { rowKey: [] }],
  ['rowKey string', { rowKey: 'month' }],
  ['rowKey object', { rowKey: {} }],
  ['rowKey null', { rowKey: null }],
  ['rowKey empty name', { rowKey: [''] }],
  ['rowKey number item', { rowKey: [5] }],
  ['rowKey null item', { rowKey: [null] }],
  ['rowKey name of 129 characters', { rowKey: [chars(129)] }],
  ['rowKey duplicate', { rowKey: ['month', 'month'] }],
  ['rowKey duplicate apart', { rowKey: ['month', 'region', 'month'] }],
  // periods: type, additionalProperties, required
  ['periods null', periods(null)],
  ['periods array', periods([])],
  ['periods string', periods('month')],
  ['periods empty', periods({})],
  ['periods unknown option', periods({ ...monthPeriods, fiscal: true })],
  ['periods without field', periods({ grain: 'month', complete: [] })],
  ['periods without grain', periods({ field: 'month', complete: [] })],
  ['periods without grain, with month items', periods({ field: 'month', complete: ['2026-02'] })],
  ['periods without complete', periods({ field: 'month', grain: 'month' })],
  ['periods field empty', periods({ ...monthPeriods, field: '' })],
  ['periods field number', periods({ ...monthPeriods, field: 5 })],
  // grain enum
  ['grain week', periods({ field: 'w', grain: 'week', complete: [] })],
  ['grain instant', periods({ field: 't', grain: 'instant', complete: [] })],
  ['grain Month', periods({ field: 'm', grain: 'Month', complete: [] })],
  ['grain number', periods({ field: 'm', grain: 1, complete: [] })],
  // timeZone
  ['timeZone empty', periods({ ...monthPeriods, timeZone: '' })],
  ['timeZone of 65 characters', periods({ ...monthPeriods, timeZone: chars(65) })],
  ['timeZone of 65 astral characters', periods({ ...monthPeriods, timeZone: chars(65, ASTRAL) })],
  ['timeZone number', periods({ ...monthPeriods, timeZone: 0 })],
  // complete: type, items, uniqueItems, grain patterns
  ['complete string', periods({ field: 'm', grain: 'month', complete: '2026-02' })],
  ['complete object', periods({ field: 'm', grain: 'month', complete: {} })],
  ['complete null', periods({ field: 'm', grain: 'month', complete: null })],
  ['complete number item', periods({ field: 'm', grain: 'month', complete: [202602] })],
  ['complete null item', periods({ field: 'm', grain: 'month', complete: [null] })],
  ['complete duplicate month', periods({ field: 'm', grain: 'month', complete: ['2026-02', '2026-02'] })],
  ['complete duplicate day', periods({ field: 'd', grain: 'day', complete: ['2026-03-02', '2026-03-09', '2026-03-02'] })],
  ['month grain with a day', periods({ field: 'm', grain: 'month', complete: ['2026-02-14'] })],
  ['day grain with a month', periods({ field: 'd', grain: 'day', complete: ['2026-02'] })],
  ['month 13', periods({ field: 'm', grain: 'month', complete: ['2026-13'] })],
  ['month 00', periods({ field: 'm', grain: 'month', complete: ['2026-00'] })],
  ['month without a leading zero', periods({ field: 'm', grain: 'month', complete: ['2026-2'] })],
  ['month with a two-digit year', periods({ field: 'm', grain: 'month', complete: ['26-02'] })],
  ['month with a slash', periods({ field: 'm', grain: 'month', complete: ['2026/02'] })],
  ['month with leading space', periods({ field: 'm', grain: 'month', complete: [' 2026-02'] })],
  ['month with trailing newline', periods({ field: 'm', grain: 'month', complete: ['2026-02\n'] })],
  ['month with non-ASCII digits', periods({ field: 'm', grain: 'month', complete: ['٢٠٢٦-02'] })],
  ['month empty string', periods({ field: 'm', grain: 'month', complete: [''] })],
  ['day 32', periods({ field: 'd', grain: 'day', complete: ['2026-01-32'] })],
  ['day 00', periods({ field: 'd', grain: 'day', complete: ['2026-01-00'] })],
  ['day with month 13', periods({ field: 'd', grain: 'day', complete: ['2026-13-01'] })],
  ['day without leading zeros', periods({ field: 'd', grain: 'day', complete: ['2026-3-2'] })],
  ['day as an instant', periods({ field: 'd', grain: 'day', complete: ['2026-03-02T00:00:00Z'] })],
  ['one valid and one invalid period', periods({ field: 'm', grain: 'month', complete: ['2026-02', '2026-3'] })],
  // dependentRequired
  ['partition alone', { partition: partitionBase }],
  ['partition without fields', { periods: monthPeriods, partition: partitionBase }],
  ['partition without periods', { fields: {}, partition: partitionBase }],
  // partition: type, additionalProperties, required, const
  ['partition null', withPartition(null)],
  ['partition array', withPartition([])],
  ['partition true', withPartition(true)],
  ['partition empty', withPartition({})],
  ['partition unknown option', withPartition({ ...partitionBase, weights: {} })],
  ['partition without field', withPartition({ measure: 'revenue', exclusive: true, exhaustive: true })],
  ['partition without measure', withPartition({ field: 'region', exclusive: true, exhaustive: true })],
  ['partition without exclusive', withPartition({ field: 'region', measure: 'revenue', exhaustive: true })],
  ['partition without exhaustive', withPartition({ field: 'region', measure: 'revenue', exclusive: true })],
  ['partition exclusive false', withPartition({ ...partitionBase, exclusive: false })],
  ['partition exhaustive false', withPartition({ ...partitionBase, exhaustive: false })],
  ['partition exclusive "true"', withPartition({ ...partitionBase, exclusive: 'true' })],
  ['partition exhaustive 1', withPartition({ ...partitionBase, exhaustive: 1 })],
  ['partition exclusive null', withPartition({ ...partitionBase, exclusive: null })],
  ['partition field empty', withPartition({ ...partitionBase, field: '' })],
  ['partition measure number', withPartition({ ...partitionBase, measure: 5 })],
  ['partition measure of 129 characters', withPartition({ ...partitionBase, measure: chars(129) })],
  // controlTotals: type, minProperties, propertyNames, additionalProperties
  ['controlTotals empty', totals({})],
  ['controlTotals null', totals(null)],
  ['controlTotals array', totals([])],
  ['controlTotals string', totals('120000')],
  ['controlTotals key without a leading zero', totals({ '2026-2': '1' })],
  ['controlTotals key month 13', totals({ '2026-13': '1' })],
  ['controlTotals key day 32', totals({ '2026-02-32': '1' })],
  ['controlTotals key day 00', totals({ '2026-02-00': '1' })],
  ['controlTotals key year only', totals({ '2026': '1' })],
  ['controlTotals key empty', totals({ '': '1' })],
  ['controlTotals key word', totals({ total: '1' })],
  ['controlTotals key with trailing hyphen', totals({ '2026-02-': '1' })],
  ['controlTotals value number', totals({ '2026-02': 120000 })],
  ['controlTotals value null', totals({ '2026-02': null })],
  ['controlTotals value object', totals({ '2026-02': {} })],
  ['controlTotals value empty', totals({ '2026-02': '' })],
  ['controlTotals value exponent', totals({ '2026-02': '1e5' })],
  ['controlTotals value thousands separator', totals({ '2026-02': '120,000' })],
  ['controlTotals value leading zero', totals({ '2026-02': '0120000' })],
  ['controlTotals value leading point', totals({ '2026-02': '.5' })],
  ['controlTotals value trailing point', totals({ '2026-02': '5.' })],
  ['controlTotals value plus sign', totals({ '2026-02': '+5' })],
  ['controlTotals value with space', totals({ '2026-02': ' 5' })],
  ['controlTotals value minus only', totals({ '2026-02': '-' })],
  ['controlTotals value double minus', totals({ '2026-02': '--5' })],
  ['controlTotals value currency symbol', totals({ '2026-02': '$5' })],
  ['controlTotals value percent', totals({ '2026-02': '5%' })],
  ['controlTotals value comma decimal', totals({ '2026-02': '5,5' })],
  ['controlTotals value NaN', totals({ '2026-02': 'NaN' })],
  ['controlTotals one good and one bad value', totals({ '2026-02': '1', '2026-03': 'x' })],
];

// ─── Where the SDK is deliberately stricter than the schema ──────────────────

const STRICTER_LOCALE: Case[] = [
  ['underscore separator', { ui: { locale: 'en_US' } }],
  ['not a tag', { ui: { locale: 'english!' } }],
  ['one letter', { ui: { locale: 'a' } }],
  ['digits', { ui: { locale: '123' } }],
  ['trailing hyphen', { ui: { locale: 'en-' } }],
  ['AUTO in capitals', { ui: { locale: 'AUTO' } }],
  ['leading space', { ui: { locale: ' en-US' } }],
  ['two tags', { ui: { locale: 'en-US, de-DE' } }],
];

const STRICTER_ENDPOINT: Case[] = [
  ['parent segment in the middle', { ai: { mode: 'intent', tokenEndpoint: '/api/../x' } }],
  ['parent segment first', { ai: { mode: 'intent', tokenEndpoint: '/../x' } }],
  ['parent segment last', { ai: { mode: 'intent', tokenEndpoint: '/api/..' } }],
  ['only a parent segment', { ai: { mode: 'intent', tokenEndpoint: '/..' } }],
  ['current segment in the middle', { ai: { mode: 'intent', tokenEndpoint: '/api/./x' } }],
  ['only a current segment', { ai: { mode: 'intent', tokenEndpoint: '/.' } }],
  ['current segment last, with a slash', { ai: { mode: 'intent', tokenEndpoint: '/api/./' } }],
  ['customer mode, parent segment in the middle', { schemaVersion: 2, ai: { mode: 'customer', tokenEndpoint: '/api/../relay' } }],
  ['customer mode, parent segment last', { schemaVersion: 2, ai: { mode: 'customer', tokenEndpoint: '/relay/..' } }],
  ['customer mode, current segment first', { schemaVersion: 2, ai: { mode: 'customer', tokenEndpoint: '/./relay' } }],
  ['customer mode, only a parent segment', { schemaVersion: 2, ai: { mode: 'customer', tokenEndpoint: '/..' } }],
];

/** The two stricter rules, written independently of the validator. Only meaningful for schema-valid configs. */
function stricterRuleApplies(config: unknown): boolean {
  const { ui, ai } = config as { ui?: { locale?: string }; ai?: { tokenEndpoint?: string } };
  const locale = ui?.locale;
  if (locale !== undefined && locale !== 'auto') {
    try {
      Intl.getCanonicalLocales(locale);
    } catch {
      return true;
    }
  }
  const endpoint = ai?.tokenEndpoint;
  return endpoint !== undefined && endpoint.split('/').some((segment) => segment === '.' || segment === '..');
}

// ─── Assertions ──────────────────────────────────────────────────────────────

const KEBAB = /^[a-z]+(-[a-z]+)*$/;

function wellFormed(diagnostics: Diagnostic[]): boolean {
  return diagnostics.length > 0 && diagnostics.every((diagnostic) =>
    KEBAB.test(diagnostic.code) && diagnostic.severity === 'error' &&
    typeof diagnostic.message === 'string' && diagnostic.message.length > 0 &&
    typeof diagnostic.path === 'string' && (diagnostic.path === '' || diagnostic.path.startsWith('/')));
}

/** Returns a description of every disagreement between the labelled verdict, the schema and the SDK. */
function disagreements(
  cases: readonly Case[],
  expected: boolean,
  schemaAccepts: (input: unknown) => unknown,
  validate: (input: unknown) => Validation<unknown>,
): string[] {
  const problems: string[] = [];
  for (const [label, input] of cases) {
    const bySchema = Boolean(schemaAccepts(input));
    const result = validate(input);
    if (bySchema !== expected) problems.push(`${label}: the corpus expects ${expected} but the schema says ${bySchema}`);
    if (result.ok !== bySchema) {
      problems.push(`${label}: schema ${bySchema}, SDK ${result.ok}${result.ok ? '' : ` (${result.diagnostics.map((d) => d.code).join(', ')})`}`);
    }
    if (!result.ok && !wellFormed(result.diagnostics)) problems.push(`${label}: malformed diagnostics ${JSON.stringify(result.diagnostics)}`);
    if (result.ok && result.diagnostics.length > 0) problems.push(`${label}: accepted with diagnostics`);
  }
  return problems;
}

describe('schema parity: hand-written corpus', () => {
  it('has the two compiled schemas', () => {
    expect(typeof schemaAcceptsConfig).toBe('function');
    expect(typeof schemaAcceptsDataset).toBe('function');
  });

  it('is large enough to mean something', () => {
    const total = CONFIG_ACCEPTED.length + CONFIG_REJECTED.length + DATASET_ACCEPTED.length + DATASET_REJECTED.length;
    expect(total).toBeGreaterThanOrEqual(80);
    expect(CONFIG_ACCEPTED.length).toBeGreaterThanOrEqual(20);
    expect(CONFIG_REJECTED.length).toBeGreaterThanOrEqual(40);
    expect(DATASET_ACCEPTED.length).toBeGreaterThanOrEqual(40);
    expect(DATASET_REJECTED.length).toBeGreaterThanOrEqual(100);
  });

  it('accepts every app configuration the schema accepts', () => {
    expect(disagreements(CONFIG_ACCEPTED, true, schemaAcceptsConfig, validateAppConfig)).toEqual([]);
  });

  it('rejects every app configuration the schema rejects', () => {
    expect(disagreements(CONFIG_REJECTED, false, schemaAcceptsConfig, validateAppConfig)).toEqual([]);
  });

  it('accepts every per-view options object the schema accepts', () => {
    expect(disagreements(DATASET_ACCEPTED, true, schemaAcceptsDataset, validateDataset)).toEqual([]);
  });

  it('rejects every per-view options object the schema rejects', () => {
    expect(disagreements(DATASET_REJECTED, false, schemaAcceptsDataset, validateDataset)).toEqual([]);
  });

  it('applies the app schema at the root and the dataset schema to per-view options, not the other way round', () => {
    expect(schemaAcceptsConfig(REVENUE_BY_REGION)).toBe(false);
    expect(validateAppConfig(REVENUE_BY_REGION).ok).toBe(false);
    expect(schemaAcceptsDataset(APPLICATION_EXAMPLE)).toBe(false);
    expect(validateDataset(APPLICATION_EXAMPLE).ok).toBe(false);
  });
});

describe('schema parity: deliberately stricter rules', () => {
  it.each(STRICTER_LOCALE)('rejects a ui.locale that is not a well-formed tag: %s', (_label, input) => {
    expect(schemaAcceptsConfig(input)).toBe(true);
    const result = validateAppConfig(input);
    expect(result.ok).toBe(false);
    expect(result.diagnostics).toHaveLength(1);
    expect(result.diagnostics[0]).toMatchObject({ code: 'invalid-locale', severity: 'error', path: '/ui/locale' });
  });

  it.each(STRICTER_ENDPOINT)('rejects a dot segment in ai.tokenEndpoint: %s', (_label, input) => {
    expect(schemaAcceptsConfig(input)).toBe(true);
    const result = validateAppConfig(input);
    expect(result.ok).toBe(false);
    expect(result.diagnostics).toHaveLength(1);
    expect(result.diagnostics[0]).toMatchObject({ code: 'dot-segment', severity: 'error', path: '/ai/tokenEndpoint' });
  });

  it('the independent statement of the stricter rules flags exactly those cases', () => {
    for (const [, input] of [...STRICTER_LOCALE, ...STRICTER_ENDPOINT]) expect(stricterRuleApplies(input)).toBe(true);
    for (const [, input] of CONFIG_ACCEPTED) expect(stricterRuleApplies(input)).toBe(false);
  });
});

describe('schema parity: every combination of field options', () => {
  const ABSENT = Symbol('absent');

  /** Calls `visit` with every way of choosing one value per key. Returns how many there were. */
  function forEachCombination(
    options: Record<string, readonly unknown[]>,
    visit: (spec: Record<string, unknown>) => void,
  ): number {
    const keys = Object.keys(options);
    const indexes = keys.map(() => 0);
    let count = 0;
    for (;;) {
      const spec: Record<string, unknown> = {};
      keys.forEach((key, i) => {
        const value = (options[key] as readonly unknown[])[indexes[i] as number];
        if (value !== ABSENT) spec[key] = value;
      });
      visit(spec);
      count++;
      // Odometer increment.
      let position = keys.length - 1;
      while (position >= 0) {
        indexes[position] = (indexes[position] as number) + 1;
        if ((indexes[position] as number) < (options[keys[position] as string] as readonly unknown[]).length) break;
        indexes[position] = 0;
        position--;
      }
      if (position < 0) return count;
    }
  }

  /** Records a disagreement between the schema and the SDK. Returns the schema's verdict. */
  function compare(spec: Record<string, unknown>, mismatches: string[]): boolean {
    const input = { fields: { f: spec } };
    const bySchema = Boolean(schemaAcceptsDataset(input));
    const result = validateDataset(input);
    if (result.ok !== bySchema && mismatches.length < 10) {
      mismatches.push(`${JSON.stringify(spec)}: schema ${bySchema}, SDK ${result.ok}`);
    }
    if (!result.ok && !wellFormed(result.diagnostics) && mismatches.length < 10) {
      mismatches.push(`${JSON.stringify(spec)}: malformed diagnostics`);
    }
    return bySchema;
  }

  /** The options the if/then/else rules refer to. */
  const RULE_OPTIONS: Record<string, readonly unknown[]> = {
    role: [ABSENT, 'time', 'measure', 'dimension', 'id', 'ignore', 'bogus'],
    type: [ABSENT, 'date', 'datetime', 'number', 'string', 'boolean', 'bogus'],
    format: [ABSENT, 'YYYY-MM', 'YYYY-MM-DD', 'DD/MM/YYYY', 'MM/DD/YYYY', 'iso-instant', 'bogus'],
    unit: [ABSENT, '%', 'USD', '', 5],
    percentScale: [ABSENT, 'fraction', 'percent', 'bogus'],
    currencyField: [ABSENT, 'currency', ''],
    aggregation: [ABSENT, 'none', 'sum', 'balance', 'bogus'],
    additive: [ABSENT, true, false, 'false'],
  };

  it('agrees with the schema on every rule combination', () => {
    const mismatches: string[] = [];
    const acceptedByAggregation = new Map<unknown, number>();
    /** Valid declarations, keyed by role and by the additive value they carry. */
    const acceptedByAdditive = new Map<string, number>();
    let accepted = 0;
    const total = forEachCombination(RULE_OPTIONS, (rules) => {
      if (!compare(rules, mismatches)) return;
      accepted++;
      const aggregation = 'aggregation' in rules ? rules.aggregation : ABSENT;
      acceptedByAggregation.set(aggregation, (acceptedByAggregation.get(aggregation) ?? 0) + 1);
      const key = `${String(rules.role)} ${'additive' in rules ? String(rules.additive) : 'absent'}`;
      acceptedByAdditive.set(key, (acceptedByAdditive.get(key) ?? 0) + 1);
    });
    expect(mismatches).toEqual([]);
    expect(total).toBe(7 * 7 * 7 * 5 * 4 * 3 * 5 * 4);

    // The valid declarations are a small, known set: make sure the loop saw them.
    expect(accepted).toBeGreaterThan(40);
    expect(accepted).toBeLessThan(total / 1000);

    // "balance" is valid exactly where "sum" is: on a measure that is not a rate.
    const sums = acceptedByAggregation.get('sum') ?? 0;
    expect(sums).toBeGreaterThan(5);
    expect(acceptedByAggregation.get('balance')).toBe(sums);
    expect(acceptedByAggregation.get('none')).toBeGreaterThan(sums);
    expect(acceptedByAggregation.get('bogus')).toBeUndefined();

    // "additive", true or false, is valid on a dimension and nowhere else, and it never
    // changes which dimension declarations are valid.
    const dimensions = acceptedByAdditive.get('dimension absent') ?? 0;
    expect(dimensions).toBeGreaterThan(5);
    expect(acceptedByAdditive.get('dimension true')).toBe(dimensions);
    expect(acceptedByAdditive.get('dimension false')).toBe(dimensions);
    expect([...acceptedByAdditive.keys()].sort()).toEqual([
      'dimension absent', 'dimension false', 'dimension true',
      'id absent', 'ignore absent', 'measure absent', 'time absent',
    ]);
  }, 60_000);

  /**
   * label and aliases: no rule refers to them. Each naming state is crossed with a compact
   * set of rule options that still reaches every role and both sides of every rule. A valid
   * pair must leave the set of valid declarations exactly as it was; an invalid one must
   * leave nothing valid.
   */
  const NAMING: readonly (readonly [name: string, options: Record<string, unknown>])[] = [
    ['unnamed', {}],
    ['label and aliases', { label: 'Overdue receivables', aliases: ['overdue receivables', 'AR over 60'] }],
    ['invalid label', { label: '', aliases: ['overdue receivables'] }],
    ['invalid aliases', { label: 'Overdue receivables', aliases: ['AR', 'AR'] }],
  ];
  const COMPACT_RULE_OPTIONS: Record<string, readonly unknown[]> = {
    role: [ABSENT, 'time', 'measure', 'dimension', 'id', 'ignore', 'bogus'],
    type: [ABSENT, 'date', 'datetime', 'number', 'string'],
    format: [ABSENT, 'YYYY-MM', 'iso-instant'],
    unit: [ABSENT, '%', 'USD'],
    percentScale: [ABSENT, 'fraction'],
    currencyField: [ABSENT, 'currency'],
    aggregation: [ABSENT, 'none', 'sum', 'balance'],
    additive: [ABSENT, true, false],
  };

  it('agrees with the schema whether or not a field is named, and names never change a verdict', () => {
    const mismatches: string[] = [];
    const accepted = new Map<string, number>();
    let total = 0;
    for (const [name, naming] of NAMING) {
      total += forEachCombination(COMPACT_RULE_OPTIONS, (rules) => {
        if (compare({ ...rules, ...naming }, mismatches)) accepted.set(name, (accepted.get(name) ?? 0) + 1);
      });
    }
    expect(mismatches).toEqual([]);
    expect(total).toBe(7 * 5 * 3 * 3 * 2 * 2 * 4 * 3 * NAMING.length);
    const unnamed = accepted.get('unnamed') ?? 0;
    expect(unnamed).toBeGreaterThan(40);
    expect(accepted.get('label and aliases')).toBe(unnamed);
    expect(accepted.get('invalid label')).toBeUndefined();
    expect(accepted.get('invalid aliases')).toBeUndefined();
  });

  it('agrees with the schema on every combination of label and aliases, for every role', () => {
    // Each candidate is paired with the verdict it is meant to produce.
    const labels: readonly (readonly [unknown, boolean])[] = [
      [ABSENT, true], ['Region', true], ['R', true], [chars(64), true], [chars(64, ASTRAL), true], [' ', true],
      ['', false], [chars(65), false], [chars(65, ASTRAL), false], [5, false], [null, false], [['Region'], false],
    ];
    const aliases: readonly (readonly [unknown, boolean])[] = [
      [ABSENT, true], [[], true], [['plant'], true], [['plant', 'site'], true],
      [['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'], true], [['AR', 'ar'], true],
      [[chars(64)], true], [[chars(64, ASTRAL)], true],
      [['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i'], false], [['plant', 'plant'], false],
      [['plant', 'site', 'plant'], false], [[''], false], [[chars(65)], false], [[chars(65, ASTRAL)], false],
      [[5], false], [[null], false], [[['plant']], false], ['plant', false], [{ 0: 'plant' }, false], [null, false],
    ];
    const roles: readonly (readonly [unknown, boolean])[] = [
      [ABSENT, false], ['time', true], ['measure', true], ['dimension', true], ['id', true], ['ignore', true], ['bogus', false],
    ];

    const mismatches: string[] = [];
    let accepted = 0;
    let total = 0;
    for (const [role, roleOk] of roles) {
      for (const [label, labelOk] of labels) {
        for (const [names, namesOk] of aliases) {
          const spec: Record<string, unknown> = {};
          if (role !== ABSENT) spec.role = role;
          if (label !== ABSENT) spec.label = label;
          if (names !== ABSENT) spec.aliases = names;
          const expected = roleOk && labelOk && namesOk;
          const bySchema = compare(spec, mismatches);
          if (bySchema !== expected && mismatches.length < 10) {
            mismatches.push(`${JSON.stringify(spec)}: meant to be ${expected}, schema says ${bySchema}`);
          }
          total++;
          if (bySchema) accepted++;
        }
      }
    }
    expect(mismatches).toEqual([]);
    expect(total).toBe(7 * 12 * 20);
    expect(accepted).toBe(5 * 6 * 8);
  });
});

describe('schema parity: seeded random mutations', () => {
  /** mulberry32: a small deterministic generator, so a failure reproduces. */
  function generator(seed: number): () => number {
    let state = seed >>> 0;
    return () => {
      state = (state + 0x6d2b79f5) >>> 0;
      let t = state;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  const VALUES: readonly unknown[] = [
    null, true, false, 0, 1, 2, 1.5, '', 'x', [], {}, [null], ['x', 'x'],
    'page', 'manual', 'toolbar', 'button', 'api', 'hover', 'drawer', 'modal', 'auto', 'en-US', 'de', 'off', 'intent', 'customer',
    'summary', 'rank', 'compare', 'contribution', ['summary'], ['rank', 'rank'], ['summary', 'compare'],
    '/api/lens/session', '/a', '//evil', 'api', '/a?b', '#dashboard',
    'time', 'measure', 'dimension', 'id', 'ignore',
    'date', 'datetime', 'number', 'string', 'boolean',
    'YYYY-MM', 'YYYY-MM-DD', 'DD/MM/YYYY', 'MM/DD/YYYY', 'iso-instant',
    '%', 'USD', 'tickets', 'fraction', 'percent', 'none', 'sum', 'balance',
    ['overdue receivables', 'AR over 60'], ['plant'], ['AR', 'AR'], ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i'], [''],
    'day', 'month', 'UTC', 'region', 'revenue', 'currency', 'Region', 'Net revenue', chars(64),
    '2026-02', '2026-03', '2026-13', '2026-2', '2026-02-14', '2026-02-31', '2026-02-32',
    ['2026-02'], ['2026-02-14'], ['2026-02', '2026-02'], ['2026-02', '2026-02-14'],
    '120000', '-15.50', '1e5', '01', '0',
    { mode: 'off' }, { mode: 'intent', tokenEndpoint: '/api' }, { mode: 'intent' },
    { mode: 'customer', tokenEndpoint: '/relay' }, { mode: 'customer' }, { entry: 'hover', surface: 'modal' }, { surface: 'page' },
    { role: 'measure' }, { role: 'time', format: 'YYYY-MM-DD' }, { role: 'measure', unit: '%', percentScale: 'percent' },
    { role: 'dimension', label: 'Region' }, { role: 'measure', label: '' }, { role: 'id', label: 5 },
    { role: 'dimension', aliases: ['plant', 'site'] }, { role: 'time', aliases: ['date', 'date'] }, { role: 'id', aliases: 'order' },
    { role: 'measure', unit: 'USD', aggregation: 'balance' }, { role: 'measure', unit: '%', percentScale: 'fraction', aggregation: 'balance' },
    { role: 'dimension', additive: false }, { role: 'dimension', additive: true }, { role: 'measure', additive: false },
    { role: 'dimension', additive: 'false' }, { role: 'time', additive: true },
    { '2026-02': '1' }, { '2026-02-14': '1' }, { x: '1' }, { '2026-02': 1 },
    chars(33), chars(65), chars(129), chars(257),
  ];

  const KEYS: readonly string[] = [
    'schemaVersion', 'attach', 'scope', 'tools', 'ui', 'entry', 'surface', 'locale', 'ai', 'mode', 'tokenEndpoint',
    'fields', 'rowKey', 'periods', 'partition', 'role', 'label', 'aliases', 'type', 'format', 'unit', 'percentScale',
    'currencyField', 'aggregation', 'additive', 'field', 'grain', 'timeZone', 'complete', 'measure', 'exclusive',
    'exhaustive', 'controlTotals', '2026-02', '2026-03', '2026-02-14', '2026-13', 'extra', '', 'month', 'region', 'revenue',
  ];

  type Container = Record<string, unknown> | unknown[];

  function containers(root: unknown): Container[] {
    const found: Container[] = [];
    const visit = (node: unknown): void => {
      if (typeof node !== 'object' || node === null) return;
      found.push(node as Container);
      for (const child of Array.isArray(node) ? node : Object.values(node)) visit(child);
    };
    visit(root);
    return found;
  }

  function mutate(base: unknown, random: () => number): unknown {
    const pick = <T>(items: readonly T[]): T => items[Math.floor(random() * items.length)] as T;
    const clone = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T;
    // Always a fresh copy: a shared value would be edited by later mutations.
    const value = (): unknown => clone(pick(VALUES));
    if (random() < 0.02) return value();
    const root = clone(base) as Container;
    const edits = 1 + Math.floor(random() * 2);
    for (let i = 0; i < edits; i++) {
      const target = pick(containers(root));
      const action = random();
      if (Array.isArray(target)) {
        if (action < 0.3) target.push(value());
        else if (action < 0.5 && target.length > 0) target.push(clone(target[Math.floor(random() * target.length)]));
        else if (action < 0.7 && target.length > 0) target.splice(Math.floor(random() * target.length), 1);
        else if (target.length > 0) target[Math.floor(random() * target.length)] = value();
        else target.push(value());
      } else {
        const present = Object.keys(target);
        if (action < 0.3 || present.length === 0) target[pick(KEYS)] = value();
        else if (action < 0.55) delete target[pick(present)];
        else target[pick(present)] = value();
      }
    }
    return root;
  }

  /** Sets or removes one top-level option, so that option pairings are met often enough to count. */
  function direct(input: unknown, random: () => number, edits: Record<string, readonly unknown[]>): unknown {
    if (typeof input !== 'object' || input === null || Array.isArray(input)) return input;
    const keys = Object.keys(edits);
    const key = keys[Math.floor(random() * keys.length)] as string;
    const choices = edits[key] as readonly unknown[];
    const choice = choices[Math.floor(random() * choices.length)];
    const target = input as Record<string, unknown>;
    if (choice === REMOVE) delete target[key];
    else target[key] = JSON.parse(JSON.stringify(choice)) as unknown;
    return target;
  }
  const REMOVE = Symbol('remove');

  /** Counts, per schema feature, how many inputs carrying it were accepted and rejected. */
  class Tally {
    private readonly counts = new Map<string, { accepted: number; rejected: number }>();
    constructor(private readonly features: Record<string, (text: string) => boolean>) {
      for (const name of Object.keys(features)) this.counts.set(name, { accepted: 0, rejected: 0 });
    }
    record(input: unknown, accepted: boolean): void {
      const text = JSON.stringify(input) ?? '';
      for (const [name, present] of Object.entries(this.features)) {
        const count = this.counts.get(name);
        if (count && present(text)) count[accepted ? 'accepted' : 'rejected']++;
      }
    }
    /** Every feature must have been seen at least `minimum` times on each side. */
    weakest(): { feature: string; side: string; count: number } {
      let weakest = { feature: '', side: '', count: Number.POSITIVE_INFINITY };
      for (const [feature, count] of this.counts) {
        for (const side of ['accepted', 'rejected'] as const) {
          if (count[side] < weakest.count) weakest = { feature, side, count: count[side] };
        }
      }
      return weakest;
    }
  }

  const RE_ENDPOINT = /^\/[A-Za-z0-9._~/-]+$/;
  /** A complete, schema-valid `ai` object in customer mode. */
  function isCustomerAi(ai: unknown): boolean {
    if (typeof ai !== 'object' || ai === null || Array.isArray(ai)) return false;
    const { mode, tokenEndpoint, ...rest } = ai as Record<string, unknown>;
    return mode === 'customer' && typeof tokenEndpoint === 'string' && RE_ENDPOINT.test(tokenEndpoint) &&
      !tokenEndpoint.startsWith('//') && Object.keys(rest).length === 0;
  }

  it('agrees with the schema on mutated app configurations, apart from the two stricter rules', () => {
    const random = generator(20261203);
    const bases = [
      {}, EXACT_DEFAULT, APPLICATION_EXAMPLE, PLAN_EXAMPLE,
      { attach: 'manual', ai: { mode: 'off' } },
      { ui: { entry: 'api', locale: 'de' }, tools: [] },
      { ui: { entry: 'toolbar', locale: 'auto', surface: 'drawer' }, tools: ['summary', 'rank'] },
      { schemaVersion: 2, ui: { entry: 'hover', surface: 'modal', locale: 'en-GB' }, ai: { mode: 'intent', tokenEndpoint: '/api/lens/session' } },
    ];
    const directed: Record<string, readonly unknown[]> = {
      schemaVersion: [REMOVE, 1, 2, 2, 3],
      ai: [REMOVE, { mode: 'off' }, { mode: 'intent', tokenEndpoint: '/api' }, { mode: 'customer', tokenEndpoint: '/relay' }, { mode: 'customer' }],
      ui: [
        REMOVE, { entry: 'hover' }, { entry: 'toolbar' }, { entry: 'toolbar', surface: 'modal' }, { surface: 'modal' },
        { entry: 'hover', surface: 'drawer' }, { surface: 'sheet' }, { entry: 'focus' }, { entry: 'toolbar', theme: 'dark' },
      ],
    };
    const tally = new Tally({
      'schemaVersion 2': (text) => text.includes('"schemaVersion":2'),
      'ui.entry toolbar': (text) => text.includes('"entry":"toolbar"'),
      'ui.entry hover': (text) => text.includes('"entry":"hover"'),
      'ui.surface': (text) => text.includes('"surface":'),
      'ai.mode customer': (text) => text.includes('"mode":"customer"'),
    });
    const mismatches: string[] = [];
    let accepted = 0;
    let rejected = 0;
    // The pairing rule: a complete customer `ai` object, by the schemaVersion beside it.
    const customer = { withVersion2: { accepted: 0, rejected: 0 }, withVersion1: 0, withoutVersion: 0 };
    for (let i = 0; i < 9000; i++) {
      let input = mutate(bases[i % bases.length], random);
      if (random() < 0.35) input = direct(input, random, directed);
      const bySchema = Boolean(schemaAcceptsConfig(input));
      const expected = bySchema && !stricterRuleApplies(input);
      const result = validateAppConfig(input);
      if (expected) accepted++; else rejected++;
      tally.record(input, expected);
      if (typeof input === 'object' && input !== null && !Array.isArray(input) && isCustomerAi((input as { ai?: unknown }).ai)) {
        const version = (input as { schemaVersion?: unknown }).schemaVersion;
        if (version === 2) customer.withVersion2[expected ? 'accepted' : 'rejected']++;
        else {
          // Without an explicit version 2 the customer mode is never valid.
          if (expected && mismatches.length < 10) mismatches.push(`${JSON.stringify(input)}: customer mode accepted without schemaVersion 2`);
          if (version === 1) customer.withVersion1++;
          if (version === undefined) customer.withoutVersion++;
        }
      }
      if (result.ok !== expected && mismatches.length < 10) {
        mismatches.push(`${JSON.stringify(input)}: schema ${bySchema}, expected ${expected}, SDK ${result.ok}`);
      }
      if (!result.ok && !wellFormed(result.diagnostics) && mismatches.length < 10) {
        mismatches.push(`${JSON.stringify(input)}: malformed diagnostics`);
      }
    }
    expect(mismatches).toEqual([]);
    expect(accepted).toBeGreaterThan(300);
    expect(rejected).toBeGreaterThan(300);
    // Seeded, so these are exact counts in practice; the floors leave room for pool edits.
    expect(tally.weakest().count, JSON.stringify(tally.weakest())).toBeGreaterThanOrEqual(60);
    expect(customer.withVersion2.accepted).toBeGreaterThanOrEqual(60);
    expect(customer.withVersion2.rejected).toBeGreaterThanOrEqual(60);
    expect(customer.withVersion1).toBeGreaterThanOrEqual(30);
    expect(customer.withoutVersion).toBeGreaterThanOrEqual(50);
  });

  it('agrees with the schema on mutated per-view options', () => {
    const random = generator(8675309);
    const bases = [
      {},
      REVENUE_BY_REGION,
      CONVERSION,
      BACKLOG_SNAPSHOT,
      RECEIVABLES,
      BUDGET_VS_ACTUAL,
      { ...REVENUE_BY_REGION, partition: { ...REVENUE_BY_REGION.partition, controlTotals: { '2026-02': '120000', '2026-03': '105000' } } },
      { ...CHART_MAPPING, fields: { ...CHART_MAPPING.fields, series: { role: 'dimension', type: 'string', label: 'Region', aliases: ['plant', 'site'] } } },
      {
        fields: {
          date: { role: 'time', label: 'Day', type: 'date', format: 'YYYY-MM-DD' },
          seen: { role: 'time', type: 'datetime', format: 'iso-instant' },
          rate: { role: 'measure', label: 'Conversion', aliases: ['conversion rate'], unit: '%', percentScale: 'percent', aggregation: 'none' },
          amount: { role: 'measure', unit: 'USD', currencyField: 'currency', aggregation: 'sum' },
          on_hand: { role: 'measure', label: 'On hand', aliases: ['inventory', 'stock'], unit: 'units', aggregation: 'balance' },
          currency: { role: 'dimension', label: 'Currency' },
          order_id: { role: 'id', label: 'Order', type: 'string' },
          notes: { role: 'ignore', label: 'Notes' },
        },
        rowKey: ['order_id'],
        periods: { field: 'date', grain: 'day', complete: ['2026-03-02', '2026-03-09'] },
      },
    ];
    const tally = new Tally({
      label: (text) => text.includes('"label":'),
      aliases: (text) => text.includes('"aliases":'),
      'aggregation balance': (text) => text.includes('"aggregation":"balance"'),
      additive: (text) => text.includes('"additive":'),
      'additive false': (text) => text.includes('"additive":false'),
    });
    const mismatches: string[] = [];
    let accepted = 0;
    let rejected = 0;
    for (let i = 0; i < 12000; i++) {
      const input = mutate(bases[i % bases.length], random);
      const bySchema = Boolean(schemaAcceptsDataset(input));
      const result = validateDataset(input);
      if (bySchema) accepted++; else rejected++;
      tally.record(input, bySchema);
      if (result.ok !== bySchema && mismatches.length < 10) {
        mismatches.push(`${JSON.stringify(input)}: schema ${bySchema}, SDK ${result.ok}`);
      }
      if (!result.ok && !wellFormed(result.diagnostics) && mismatches.length < 10) {
        mismatches.push(`${JSON.stringify(input)}: malformed diagnostics`);
      }
    }
    expect(mismatches).toEqual([]);
    expect(accepted).toBeGreaterThan(600);
    expect(rejected).toBeGreaterThan(600);
    expect(tally.weakest().count, JSON.stringify(tally.weakest())).toBeGreaterThanOrEqual(200);
  });
});
