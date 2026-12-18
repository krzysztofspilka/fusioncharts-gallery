import { describe, expect, it } from 'vitest';
import type { Diagnostic, Validation } from '../types';
import { TOOL_NAMES } from '../types';
import { DEFAULT_APP_CONFIG, validateAppConfig, validateDataset } from './index';
import { MAX_DIAGNOSTICS } from './internal';

/** The spec's "Exact default" as it is printed there. It predates `ui.surface` and the "toolbar" entry. */
const SPEC_EXACT_DEFAULT = {
  schemaVersion: 1, attach: 'page',
  tools: ['summary', 'rank', 'compare', 'contribution'],
  ui: { entry: 'button', locale: 'auto' }, ai: { mode: 'off' },
};

/** What an empty configuration resolves to: the defaults the schema states today. */
const EXACT_DEFAULT = {
  schemaVersion: 1, attach: 'page',
  tools: ['summary', 'rank', 'compare', 'contribution'],
  ui: { entry: 'toolbar', locale: 'auto', surface: 'drawer' }, ai: { mode: 'off' },
};

/** Product plan, "Proposed configuration". */
const PLAN_EXAMPLE = {
  schemaVersion: 2,
  attach: 'manual',
  ai: { mode: 'customer', tokenEndpoint: '/api/lens/session' },
  ui: { entry: 'hover', surface: 'drawer' },
};

const APPLICATION_EXAMPLE = {
  schemaVersion: 1,
  attach: 'manual',
  scope: '#customer-dashboard',
  tools: ['summary', 'compare', 'contribution'],
  ui: { entry: 'button', locale: 'en-US' },
  ai: { mode: 'intent', tokenEndpoint: '/api/lens/session' },
};

const REVENUE_BY_REGION = {
  fields: {
    month: { role: 'time', type: 'date', format: 'YYYY-MM' },
    region: { role: 'dimension', type: 'string' },
    revenue: { role: 'measure', type: 'number', unit: 'USD', aggregation: 'sum' },
  },
  rowKey: ['month', 'region'],
  periods: { field: 'month', grain: 'month', timeZone: 'UTC', complete: ['2026-02', '2026-03'] },
  partition: {
    field: 'region', measure: 'revenue', exclusive: true, exhaustive: true,
    controlTotals: { '2026-02': '120000', '2026-03': '105000' },
  },
};

function accepted<T>(result: Validation<T>): T {
  if (!result.ok) throw new Error(`expected a valid result, got: ${result.diagnostics.map((d) => d.message).join(' | ')}`);
  expect(result.diagnostics).toEqual([]);
  return result.value;
}

function rejected<T>(result: Validation<T>): Diagnostic[] {
  expect(result.ok).toBe(false);
  expect('value' in result).toBe(false);
  expect(result.diagnostics.length).toBeGreaterThan(0);
  return result.diagnostics;
}

/** code, path and field of each diagnostic: the stable, machine-readable part. */
const summary = (diagnostics: Diagnostic[]) =>
  diagnostics.map(({ code, path, field }) => (field === undefined ? { code, path } : { code, path, field }));

function deepFreeze<T>(value: T): T {
  if (typeof value === 'object' && value !== null && !Object.isFrozen(value)) {
    Object.freeze(value);
    for (const child of Object.values(value)) deepFreeze(child);
  }
  return value;
}

// ─── Defaults ────────────────────────────────────────────────────────────────

describe('validateAppConfig: defaults', () => {
  it('turns {} into the schema\'s defaults: the toolbar entry, in a drawer', () => {
    expect(accepted(validateAppConfig({}))).toStrictEqual(EXACT_DEFAULT);
    expect(accepted(validateAppConfig({})).ui).toStrictEqual({ entry: 'toolbar', locale: 'auto', surface: 'drawer' });
    expect(accepted(validateAppConfig({ ui: {} })).ui.entry).toBe('toolbar');
    expect(DEFAULT_APP_CONFIG.ui).toStrictEqual({ entry: 'toolbar', locale: 'auto', surface: 'drawer' });
  });

  it('differs from the spec\'s printed default only where the schema moved on: the entry and the surface', () => {
    expect(EXACT_DEFAULT).toStrictEqual({ ...SPEC_EXACT_DEFAULT, ui: { entry: 'toolbar', locale: 'auto', surface: 'drawer' } });
  });

  it('keeps the compact button when the spec\'s printed default is passed explicitly', () => {
    expect(accepted(validateAppConfig(SPEC_EXACT_DEFAULT)))
      .toStrictEqual({ ...EXACT_DEFAULT, ui: { entry: 'button', locale: 'auto', surface: 'drawer' } });
  });

  it('treats an omitted configuration like {}', () => {
    expect(accepted(validateAppConfig(undefined))).toStrictEqual(EXACT_DEFAULT);
  });

  it('exposes the same default as a deeply frozen constant', () => {
    expect(DEFAULT_APP_CONFIG).toStrictEqual(EXACT_DEFAULT);
    expect(DEFAULT_APP_CONFIG.tools).toEqual(TOOL_NAMES);
    expect(Object.isFrozen(DEFAULT_APP_CONFIG)).toBe(true);
    expect(Object.isFrozen(DEFAULT_APP_CONFIG.tools)).toBe(true);
    expect(Object.isFrozen(DEFAULT_APP_CONFIG.ui)).toBe(true);
    expect(Object.isFrozen(DEFAULT_APP_CONFIG.ai)).toBe(true);
    expect(() => DEFAULT_APP_CONFIG.tools.push('rank')).toThrow(TypeError);
    expect(() => { DEFAULT_APP_CONFIG.ui.entry = 'api'; }).toThrow(TypeError);
    expect(accepted(validateAppConfig(DEFAULT_APP_CONFIG))).toStrictEqual(EXACT_DEFAULT);
  });

  it('returns a fresh, mutable object on every call, never the frozen default', () => {
    const first = accepted(validateAppConfig({}));
    const second = accepted(validateAppConfig({}));
    expect(first).not.toBe(DEFAULT_APP_CONFIG);
    expect(first.tools).not.toBe(DEFAULT_APP_CONFIG.tools);
    expect(first.ui).not.toBe(DEFAULT_APP_CONFIG.ui);
    expect(first.ai).not.toBe(DEFAULT_APP_CONFIG.ai);
    expect(first).not.toBe(second);
    expect(first.tools).not.toBe(second.tools);

    first.tools.length = 0;
    first.ui.locale = 'fr';
    first.attach = 'manual';
    expect(accepted(validateAppConfig({}))).toStrictEqual(EXACT_DEFAULT);
    expect(DEFAULT_APP_CONFIG).toStrictEqual(EXACT_DEFAULT);
  });

  it('fills in only what is omitted', () => {
    expect(accepted(validateAppConfig({ attach: 'manual' }))).toStrictEqual({ ...EXACT_DEFAULT, attach: 'manual' });
    expect(accepted(validateAppConfig({ ui: { entry: 'api' } })).ui).toStrictEqual({ entry: 'api', locale: 'auto', surface: 'drawer' });
    expect(accepted(validateAppConfig({ ui: { entry: 'button' } })).ui).toStrictEqual({ entry: 'button', locale: 'auto', surface: 'drawer' });
    expect(accepted(validateAppConfig({ ui: { locale: 'de' } })).ui).toStrictEqual({ entry: 'toolbar', locale: 'de', surface: 'drawer' });
    expect(accepted(validateAppConfig({ ui: { surface: 'modal' } })).ui).toStrictEqual({ entry: 'toolbar', locale: 'auto', surface: 'modal' });
    expect(accepted(validateAppConfig({ ui: {} })).ui).toStrictEqual({ entry: 'toolbar', locale: 'auto', surface: 'drawer' });
    expect(accepted(validateAppConfig({ tools: ['rank'] }))).toStrictEqual({ ...EXACT_DEFAULT, tools: ['rank'] });
    expect(accepted(validateAppConfig({ scope: '#operations' }))).toStrictEqual({
      schemaVersion: 1, attach: 'page', scope: '#operations',
      tools: ['summary', 'rank', 'compare', 'contribution'],
      ui: { entry: 'toolbar', locale: 'auto', surface: 'drawer' }, ai: { mode: 'off' },
    });
  });

  it('keeps the schemaVersion that was given, and defaults to 1', () => {
    expect(accepted(validateAppConfig({})).schemaVersion).toBe(1);
    expect(accepted(validateAppConfig({ schemaVersion: 1 })).schemaVersion).toBe(1);
    expect(accepted(validateAppConfig({ schemaVersion: 2 }))).toStrictEqual({ ...EXACT_DEFAULT, schemaVersion: 2 });
    // Everything valid under 1 is valid under 2, and resolves the same apart from the version.
    expect(accepted(validateAppConfig({ ...APPLICATION_EXAMPLE, schemaVersion: 2 })))
      .toStrictEqual({ ...accepted(validateAppConfig(APPLICATION_EXAMPLE)), schemaVersion: 2 });
  });

  it('accepts every entry mode and surface, and always states the surface', () => {
    for (const entry of ['toolbar', 'button', 'hover', 'api'] as const) {
      for (const surface of ['drawer', 'modal'] as const) {
        expect(accepted(validateAppConfig({ ui: { entry, surface } })).ui).toStrictEqual({ entry, locale: 'auto', surface });
      }
      expect(accepted(validateAppConfig({ ui: { entry } })).ui.surface).toBe('drawer');
    }
    expect(Object.keys(accepted(validateAppConfig({ ui: { surface: 'modal', locale: 'de', entry: 'hover' } })).ui))
      .toEqual(['entry', 'locale', 'surface']);
  });

  it('resolves the product plan\'s customer-model configuration', () => {
    expect(accepted(validateAppConfig(PLAN_EXAMPLE))).toStrictEqual({
      schemaVersion: 2,
      attach: 'manual',
      tools: ['summary', 'rank', 'compare', 'contribution'],
      ui: { entry: 'hover', locale: 'auto', surface: 'drawer' },
      ai: { mode: 'customer', tokenEndpoint: '/api/lens/session' },
    });
    const ai = accepted(validateAppConfig(PLAN_EXAMPLE)).ai;
    expect(ai).not.toBe(PLAN_EXAMPLE.ai);
    expect(Object.keys(ai)).toEqual(['mode', 'tokenEndpoint']);
  });

  it('adds no scope key when none is given: omission means the document', () => {
    expect('scope' in accepted(validateAppConfig({}))).toBe(false);
  });

  it('keeps an empty tools list empty', () => {
    expect(accepted(validateAppConfig({ tools: [] })).tools).toStrictEqual([]);
  });

  it('returns the spec\'s application example with only the default surface added', () => {
    const value = accepted(validateAppConfig(APPLICATION_EXAMPLE));
    expect(value).toStrictEqual({ ...APPLICATION_EXAMPLE, ui: { ...APPLICATION_EXAMPLE.ui, surface: 'drawer' } });
    expect(value.ai).toStrictEqual({ mode: 'intent', tokenEndpoint: '/api/lens/session' });
  });

  it('normalizes tool order and key order, so equal configurations serialize equally', () => {
    expect(accepted(validateAppConfig({ tools: ['contribution', 'summary', 'compare'] })).tools)
      .toStrictEqual(['summary', 'compare', 'contribution']);

    const shuffled = {
      ai: { tokenEndpoint: '/api/lens/session', mode: 'intent' },
      ui: { locale: 'en-us', entry: 'button' },
      tools: ['contribution', 'compare', 'summary'],
      scope: '#customer-dashboard',
      attach: 'manual',
    };
    const value = accepted(validateAppConfig(shuffled));
    expect(Object.keys(value)).toEqual(['schemaVersion', 'attach', 'scope', 'tools', 'ui', 'ai']);
    expect(JSON.stringify(value)).toBe(JSON.stringify(accepted(validateAppConfig(APPLICATION_EXAMPLE))));
  });
});

describe('validateAppConfig: ui.locale', () => {
  it('keeps "auto" as it is', () => {
    expect(accepted(validateAppConfig({ ui: { locale: 'auto' } })).ui.locale).toBe('auto');
  });

  it.each([
    ['en-us', 'en-US'],
    ['EN', 'en'],
    ['zh-hans-cn', 'zh-Hans-CN'],
    ['PT-br', 'pt-BR'],
    ['de-DE-u-nu-latn', 'de-DE-u-nu-latn'],
    ['iw', 'he'],
  ])('stores %s in canonical form as %s', (given, canonical) => {
    expect(accepted(validateAppConfig({ ui: { locale: given } })).ui.locale).toBe(canonical);
  });

  it.each(['en_US', 'english!', 'AUTO', 'Auto', 'x', 'en-', ' en', 'en US'])('rejects %j as not a language tag', (locale) => {
    const diagnostics = rejected(validateAppConfig({ ui: { locale } }));
    expect(summary(diagnostics)).toEqual([{ code: 'invalid-locale', path: '/ui/locale' }]);
    expect(diagnostics[0]?.message).toContain('"ui.locale"');
    expect(diagnostics[0]?.message).toContain('"auto"');
    expect(diagnostics[0]?.message).toContain(JSON.stringify(locale));
  });
});

// ─── Per-view options: normalization ─────────────────────────────────────────

describe('validateDataset: the returned value', () => {
  it('accepts an empty object and an omitted argument as "no declarations"', () => {
    expect(accepted(validateDataset({}))).toStrictEqual({});
    expect(accepted(validateDataset(undefined))).toStrictEqual({});
  });

  it('returns the spec\'s revenue example unchanged, as fresh objects all the way down', () => {
    const value = accepted(validateDataset(REVENUE_BY_REGION));
    expect(value).toStrictEqual(REVENUE_BY_REGION);
    expect(value).not.toBe(REVENUE_BY_REGION);
    expect(value.fields).not.toBe(REVENUE_BY_REGION.fields);
    expect(value.fields?.revenue).not.toBe(REVENUE_BY_REGION.fields.revenue);
    expect(value.rowKey).not.toBe(REVENUE_BY_REGION.rowKey);
    expect(value.periods).not.toBe(REVENUE_BY_REGION.periods);
    expect(value.periods?.complete).not.toBe(REVENUE_BY_REGION.periods.complete);
    expect(value.partition).not.toBe(REVENUE_BY_REGION.partition);
    expect(value.partition?.controlTotals).not.toBe(REVENUE_BY_REGION.partition.controlTotals);
  });

  it('does not invent declarations: schema defaults for timeZone and aggregation stay implicit', () => {
    const value = accepted(validateDataset({
      fields: { tickets: { role: 'measure' } },
      periods: { field: 'date', grain: 'day', complete: [] },
    }));
    expect(value).toStrictEqual({
      fields: { tickets: { role: 'measure' } },
      periods: { field: 'date', grain: 'day', complete: [] },
    });
  });

  it('writes field options in schema order whatever order the host used', () => {
    const value = accepted(validateDataset({
      fields: { revenue: { aggregation: 'sum', currencyField: 'currency', unit: 'USD', type: 'number', aliases: ['sales'], label: 'Revenue', role: 'measure' } },
    }));
    expect(Object.keys(value.fields?.revenue ?? {})).toEqual(['role', 'label', 'aliases', 'type', 'unit', 'currencyField', 'aggregation']);

    const scenario = accepted(validateDataset({ fields: { scenario: { additive: false, type: 'string', aliases: ['version'], label: 'Scenario', role: 'dimension' } } }));
    expect(Object.keys(scenario.fields?.scenario ?? {})).toEqual(['role', 'label', 'aliases', 'type', 'additive']);
  });

  it('passes additive through as written and never materializes its default', () => {
    const value = accepted(validateDataset({
      fields: {
        scenario: { role: 'dimension', additive: false },
        region: { role: 'dimension', additive: true },
        product: { role: 'dimension' },
        amount: { role: 'measure', unit: 'USD', aggregation: 'sum' },
      },
    }));
    expect(value.fields).toStrictEqual({
      scenario: { role: 'dimension', additive: false },
      region: { role: 'dimension', additive: true },
      product: { role: 'dimension' },
      amount: { role: 'measure', unit: 'USD', aggregation: 'sum' },
    });
    // Absent means true, and stays absent: no key is added to any field.
    expect('additive' in (value.fields?.product ?? {})).toBe(false);
    expect('additive' in (value.fields?.amount ?? {})).toBe(false);
    expect(value.fields?.scenario?.additive).toBe(false);
    expect(value.fields?.region?.additive).toBe(true);
  });

  it('returns the Budget and Actual declaration unchanged', () => {
    const input = {
      fields: {
        month: { role: 'time', type: 'date', format: 'YYYY-MM' },
        scenario: { role: 'dimension', label: 'Scenario', aliases: ['version', 'plan'], additive: false },
        region: { role: 'dimension', label: 'Region' },
        amount: { role: 'measure', type: 'number', unit: 'USD', aggregation: 'sum' },
      },
      rowKey: ['month', 'scenario', 'region'],
      periods: { field: 'month', grain: 'month', complete: ['2026-02', '2026-03'] },
      partition: { field: 'region', measure: 'amount', exclusive: true, exhaustive: true },
    };
    expect(accepted(validateDataset(input))).toStrictEqual(input);
  });

  it.each(['time', 'measure', 'dimension', 'id', 'ignore'] as const)('accepts and returns aliases on a %s field', (role) => {
    const value = accepted(validateDataset({ fields: { f: { role, aliases: ['plant', 'site'] } } }));
    expect(value).toStrictEqual({ fields: { f: { role, aliases: ['plant', 'site'] } } });
  });

  it('returns aliases as given, in order, as a fresh array', () => {
    const aliases = ['overdue receivables', 'AR over 60', 'ar', 'AR', '  padded  ', '\u{1F600}'.repeat(64), 'x'.repeat(64), 'Z'];
    const input = { fields: { ar_over60_usd: { role: 'measure', label: 'Overdue receivables', aliases, unit: 'USD', aggregation: 'balance' } } };
    const value = accepted(validateDataset(input));
    expect(value).toStrictEqual(input);
    expect(value.fields?.ar_over60_usd?.aliases).toEqual(aliases);
    expect(value.fields?.ar_over60_usd?.aliases).not.toBe(aliases);
    expect(value.fields?.ar_over60_usd?.aggregation).toBe('balance');
    // An empty list is a list: it is kept, not dropped.
    expect(accepted(validateDataset({ fields: { f: { role: 'id', aliases: [] } } }))).toStrictEqual({ fields: { f: { role: 'id', aliases: [] } } });
  });

  it('accepts a balance wherever it accepts a sum', () => {
    for (const aggregation of ['sum', 'balance'] as const) {
      expect(accepted(validateDataset({ fields: { f: { role: 'measure', unit: 'USD', currencyField: 'ccy', aggregation } } })).fields?.f?.aggregation).toBe(aggregation);
      expect(summary(rejected(validateDataset({ fields: { f: { role: 'measure', unit: '%', percentScale: 'fraction', aggregation } } }))))
        .toEqual([{ code: 'conflicting-options', path: '/fields/f/aggregation', field: 'f' }]);
      expect(summary(rejected(validateDataset({ fields: { f: { role: 'dimension', aggregation } } }))))
        .toEqual([{ code: 'conflicting-options', path: '/fields/f/aggregation', field: 'f' }]);
    }
  });

  it.each(['time', 'measure', 'dimension', 'id', 'ignore'] as const)('accepts and returns a label on a %s field', (role) => {
    const value = accepted(validateDataset({ fields: { f: { role, label: 'Region' } } }));
    expect(value).toStrictEqual({ fields: { f: { role, label: 'Region' } } });
  });

  it('returns the label that lets a chart\'s series field be called "Region"', () => {
    const mapping = {
      fields: {
        category: { role: 'time', type: 'date', format: 'YYYY-MM' },
        series: { role: 'dimension', label: 'Region', type: 'string' },
        value: { role: 'measure', label: 'Net revenue', type: 'number', unit: 'USD', aggregation: 'sum' },
      },
      rowKey: ['category', 'series'],
      periods: { field: 'category', grain: 'month', timeZone: 'UTC', complete: ['2026-02', '2026-03'] },
      partition: { field: 'series', measure: 'value', exclusive: true, exhaustive: true },
    };
    const value = accepted(validateDataset(mapping));
    expect(value).toStrictEqual(mapping);
    expect(value.fields?.series?.label).toBe('Region');
    expect(value.fields?.category).toStrictEqual({ role: 'time', type: 'date', format: 'YYYY-MM' });
  });

  it('returns a label exactly as written and counts its length in characters, as for unit', () => {
    const astral = '\u{1F600}'.repeat(64); // 64 characters, 128 UTF-16 code units
    const value = accepted(validateDataset({
      fields: {
        a: { role: 'dimension', label: '  R\u00e9gion (EMEA)  ' },
        b: { role: 'dimension', label: 'x'.repeat(64) },
        c: { role: 'dimension', label: astral },
        d: { role: 'measure', unit: '\u{1F600}'.repeat(32) },
      },
    }));
    expect(value.fields?.a?.label).toBe('  R\u00e9gion (EMEA)  ');
    expect(value.fields?.b?.label).toHaveLength(64);
    expect(value.fields?.c?.label).toBe(astral);
    expect(rejected(validateDataset({ fields: { c: { role: 'dimension', label: `${astral}\u{1F600}` } } }))[0]?.message)
      .toBe('Field "c": "label" must be at most 64 characters long; got 65.');
  });

  it('keeps fields named __proto__ and constructor as ordinary own entries', () => {
    const input = JSON.parse('{"fields":{"__proto__":{"role":"dimension"},"constructor":{"role":"id"},"toString":{"role":"ignore"}}}') as unknown;
    const value = accepted(validateDataset(input));
    const fields = value.fields ?? {};
    expect(Object.keys(fields)).toEqual(['__proto__', 'constructor', 'toString']);
    expect(Object.getPrototypeOf(fields)).toBe(Object.prototype);
    expect(Object.getOwnPropertyDescriptor(fields, '__proto__')?.value).toStrictEqual({ role: 'dimension' });
    expect(Object.getOwnPropertyDescriptor(fields, 'constructor')?.value).toStrictEqual({ role: 'id' });
    expect(JSON.stringify(value)).toBe(JSON.stringify(input));
    // Nothing leaked onto the shared prototype.
    expect(({} as Record<string, unknown>).role).toBeUndefined();
  });
});

// ─── Never mutates ───────────────────────────────────────────────────────────

describe('non-mutation', () => {
  const invalidConfig = {
    theme: 'dark', attach: 'auto', tools: ['rank', 'rank', 'x'],
    ui: { locale: 'en_US', extra: 1 }, ai: { mode: 'intent', tokenEndpoint: '/a/../b' },
  };
  const invalidDataset = {
    fields: { a: { role: 'dimension', unit: 'USD' }, b: { role: 'measure', unit: '%' }, '': 5 },
    rowKey: ['a', 'a'], periods: { field: 'a', grain: 'month', complete: ['2026-2'] },
    partition: { field: 'a', measure: 'b', exclusive: false, controlTotals: {} },
  };

  it.each([
    ['a valid configuration', validateAppConfig, { ...APPLICATION_EXAMPLE, ui: { entry: 'api', locale: 'en-us' }, tools: ['rank', 'summary'] }],
    ['an invalid configuration', validateAppConfig, invalidConfig],
    ['valid per-view options', validateDataset, REVENUE_BY_REGION],
    ['valid per-view options with labels', validateDataset, { fields: { series: { label: 'Region', role: 'dimension' }, value: { role: 'measure', label: 'Net revenue' } } }],
    ['valid per-view options with aliases and a balance', validateDataset, { fields: { ar: { aggregation: 'balance', aliases: ['overdue', 'AR'], role: 'measure' } } }],
    ['per-view options with invalid aliases', validateDataset, { fields: { ar: { role: 'measure', aliases: ['AR', 'AR', ''] } } }],
    ['per-view options with a non-additive dimension', validateDataset, { fields: { scenario: { additive: false, role: 'dimension' }, region: { role: 'dimension', additive: true } } }],
    ['per-view options with additive on a measure', validateDataset, { fields: { amount: { role: 'measure', additive: false } } }],
    ['the customer-model configuration', validateAppConfig, PLAN_EXAMPLE],
    ['a customer-model configuration without its schemaVersion', validateAppConfig, { ai: { mode: 'customer', tokenEndpoint: '/relay' }, ui: { surface: 'modal' } }],
    ['invalid per-view options', validateDataset, invalidDataset],
  ] as const)('leaves %s untouched', (_label, validate, input) => {
    const before = JSON.stringify(input);
    const frozen = deepFreeze(JSON.parse(before) as unknown);
    expect(() => validate(frozen)).not.toThrow();
    expect(JSON.stringify(frozen)).toBe(before);
    validate(input);
    expect(JSON.stringify(input)).toBe(before);
  });

  it('does not write the canonical locale or tool order back into the input', () => {
    const input = { tools: ['rank', 'summary'], ui: { locale: 'en-us' } };
    const value = accepted(validateAppConfig(input));
    expect(value.tools).toEqual(['summary', 'rank']);
    expect(value.ui.locale).toBe('en-US');
    expect(input).toStrictEqual({ tools: ['rank', 'summary'], ui: { locale: 'en-us' } });
  });
});

// ─── Diagnostics ─────────────────────────────────────────────────────────────

describe('validateAppConfig: diagnostics', () => {
  it('reports an unknown option as an error that names it and what is allowed', () => {
    const diagnostics = rejected(validateAppConfig({ theme: 'dark' }));
    expect(diagnostics).toEqual([{
      code: 'unknown-option',
      severity: 'error',
      path: '/theme',
      message: 'Unknown option "theme". Allowed here: schemaVersion, attach, scope, tools, ui, ai, estimates.',
    }]);
  });

  it.each<[string, unknown, { code: string; path: string }[]]>([
    ['null', null, [{ code: 'invalid-type', path: '' }]],
    ['an array', [], [{ code: 'invalid-type', path: '' }]],
    ['a string', 'manual', [{ code: 'invalid-type', path: '' }]],
    ['schemaVersion 3', { schemaVersion: 3 }, [{ code: 'invalid-value', path: '/schemaVersion' }]],
    ['schemaVersion 0', { schemaVersion: 0 }, [{ code: 'invalid-value', path: '/schemaVersion' }]],
    ['schemaVersion "2"', { schemaVersion: '2' }, [{ code: 'invalid-type', path: '/schemaVersion' }]],
    ['schemaVersion "1"', { schemaVersion: '1' }, [{ code: 'invalid-type', path: '/schemaVersion' }]],
    ['attach "auto"', { attach: 'auto' }, [{ code: 'invalid-value', path: '/attach' }]],
    ['attach 1', { attach: 1 }, [{ code: 'invalid-type', path: '/attach' }]],
    ['empty scope', { scope: '' }, [{ code: 'invalid-value', path: '/scope' }]],
    ['scope too long', { scope: 'a'.repeat(257) }, [{ code: 'invalid-value', path: '/scope' }]],
    ['scope not a string', { scope: 5 }, [{ code: 'invalid-type', path: '/scope' }]],
    ['tools not an array', { tools: 'summary' }, [{ code: 'invalid-type', path: '/tools' }]],
    ['unknown tool', { tools: ['summary', 'forecast'] }, [{ code: 'invalid-value', path: '/tools/1' }]],
    ['tool of the wrong type', { tools: [null] }, [{ code: 'invalid-type', path: '/tools/0' }]],
    ['duplicate tool', { tools: ['rank', 'summary', 'rank'] }, [{ code: 'duplicate-item', path: '/tools/2' }]],
    ['ui not an object', { ui: 'button' }, [{ code: 'invalid-type', path: '/ui' }]],
    ['unknown ui option', { ui: { theme: 'dark' } }, [{ code: 'unknown-option', path: '/ui/theme' }]],
    ['ui.entry "link"', { ui: { entry: 'link' } }, [{ code: 'invalid-value', path: '/ui/entry' }]],
    ['ui.entry "Toolbar"', { ui: { entry: 'Toolbar' } }, [{ code: 'invalid-value', path: '/ui/entry' }]],
    ['ui.surface "panel"', { ui: { surface: 'panel' } }, [{ code: 'invalid-value', path: '/ui/surface' }]],
    ['ui.surface not a string', { ui: { surface: 1 } }, [{ code: 'invalid-type', path: '/ui/surface' }]],
    ['surface at the top level', { surface: 'modal' }, [{ code: 'unknown-option', path: '/surface' }]],
    ['empty ui.locale', { ui: { locale: '' } }, [{ code: 'invalid-value', path: '/ui/locale' }]],
    ['ui.locale too long', { ui: { locale: 'a'.repeat(65) } }, [{ code: 'invalid-value', path: '/ui/locale' }]],
    ['ui.locale not a string', { ui: { locale: 5 } }, [{ code: 'invalid-type', path: '/ui/locale' }]],
    ['ai not an object', { ai: 'off' }, [{ code: 'invalid-type', path: '/ai' }]],
    ['ai without mode', { ai: {} }, [{ code: 'missing-required', path: '/ai/mode' }]],
    ['ai.mode "on"', { ai: { mode: 'on' } }, [{ code: 'invalid-value', path: '/ai/mode' }]],
    ['customer mode with no schemaVersion', { ai: { mode: 'customer', tokenEndpoint: '/relay' } }, [{ code: 'missing-required', path: '/schemaVersion' }]],
    ['customer mode with schemaVersion undefined', { schemaVersion: undefined, ai: { mode: 'customer', tokenEndpoint: '/relay' } }, [{ code: 'missing-required', path: '/schemaVersion' }]],
    ['customer mode under schemaVersion 1', { schemaVersion: 1, ai: { mode: 'customer', tokenEndpoint: '/relay' } }, [{ code: 'conflicting-options', path: '/schemaVersion' }]],
    ['customer mode under an unknown schemaVersion', { schemaVersion: 3, ai: { mode: 'customer', tokenEndpoint: '/relay' } }, [{ code: 'invalid-value', path: '/schemaVersion' }]],
    ['customer mode without endpoint', { schemaVersion: 2, ai: { mode: 'customer' } }, [{ code: 'missing-required', path: '/ai/tokenEndpoint' }]],
    ['customer mode without endpoint or schemaVersion', { ai: { mode: 'customer' } }, [
      { code: 'missing-required', path: '/ai/tokenEndpoint' },
      { code: 'missing-required', path: '/schemaVersion' },
    ]],
    ['customer mode with a credential in the browser config', { schemaVersion: 2, ai: { mode: 'customer', tokenEndpoint: '/relay', apiKey: 'x' } }, [{ code: 'unknown-option', path: '/ai/apiKey' }]],
    ['customer mode with an absolute endpoint', { schemaVersion: 2, ai: { mode: 'customer', tokenEndpoint: 'https://api.example/v1' } }, [{ code: 'invalid-value', path: '/ai/tokenEndpoint' }]],
    ['customer mode with a protocol-relative endpoint', { schemaVersion: 2, ai: { mode: 'customer', tokenEndpoint: '//x.example/relay' } }, [{ code: 'invalid-value', path: '/ai/tokenEndpoint' }]],
    ['customer mode with a dot segment', { schemaVersion: 2, ai: { mode: 'customer', tokenEndpoint: '/api/../relay' } }, [{ code: 'dot-segment', path: '/ai/tokenEndpoint' }]],
    ['customer mode with a dot segment and no schemaVersion', { ai: { mode: 'customer', tokenEndpoint: '/api/../relay' } }, [
      { code: 'dot-segment', path: '/ai/tokenEndpoint' },
      { code: 'missing-required', path: '/schemaVersion' },
    ]],
    ['intent without endpoint', { ai: { mode: 'intent' } }, [{ code: 'missing-required', path: '/ai/tokenEndpoint' }]],
    ['off with an endpoint', { ai: { mode: 'off', tokenEndpoint: '/api' } }, [{ code: 'conflicting-options', path: '/ai/tokenEndpoint' }]],
    ['unknown ai option', { ai: { mode: 'off', model: 'x' } }, [{ code: 'unknown-option', path: '/ai/model' }]],
    ['endpoint not a string', { ai: { mode: 'intent', tokenEndpoint: 5 } }, [{ code: 'invalid-type', path: '/ai/tokenEndpoint' }]],
    ['absolute endpoint', { ai: { mode: 'intent', tokenEndpoint: 'https://x.example/s' } }, [{ code: 'invalid-value', path: '/ai/tokenEndpoint' }]],
    ['protocol-relative endpoint', { ai: { mode: 'intent', tokenEndpoint: '//x.example/s' } }, [{ code: 'invalid-value', path: '/ai/tokenEndpoint' }]],
    ['endpoint with a query', { ai: { mode: 'intent', tokenEndpoint: '/s?x=1' } }, [{ code: 'invalid-value', path: '/ai/tokenEndpoint' }]],
    ['endpoint with a dot segment', { ai: { mode: 'intent', tokenEndpoint: '/api/../s' } }, [{ code: 'dot-segment', path: '/ai/tokenEndpoint' }]],
  ])('%s', (_label, input, expected) => {
    const diagnostics = rejected(validateAppConfig(input));
    expect(summary(diagnostics)).toEqual(expected);
    expect(diagnostics.every((d) => d.severity === 'error')).toBe(true);
  });

  it('reports every problem once, in option order', () => {
    const diagnostics = rejected(validateAppConfig({
      theme: 'x', schemaVersion: 3, attach: 'auto', scope: '',
      tools: ['summary', 'x', 'summary', 5],
      ui: { entry: 'link', locale: 'en_US', z: 1 },
      ai: { mode: 'intent', tokenEndpoint: '/a/../b' },
    }));
    expect(summary(diagnostics)).toEqual([
      { code: 'unknown-option', path: '/theme' },
      { code: 'invalid-value', path: '/schemaVersion' },
      { code: 'invalid-value', path: '/attach' },
      { code: 'invalid-value', path: '/scope' },
      { code: 'invalid-value', path: '/tools/1' },
      { code: 'duplicate-item', path: '/tools/2' },
      { code: 'invalid-type', path: '/tools/3' },
      { code: 'unknown-option', path: '/ui/z' },
      { code: 'invalid-value', path: '/ui/entry' },
      { code: 'invalid-locale', path: '/ui/locale' },
      { code: 'dot-segment', path: '/ai/tokenEndpoint' },
    ]);
  });

  it('says what is allowed', () => {
    const message = (input: unknown) => rejected(validateAppConfig(input))[0]?.message;
    expect(message({ attach: 'auto' })).toBe('"attach" must be "page" or "manual"; got "auto".');
    expect(message({ tools: ['forecast'] })).toBe('"tools[0]" must be "summary", "rank", "compare" or "contribution"; got "forecast".');
    expect(message({ ui: { entry: 5 } })).toBe('"ui.entry" must be "toolbar", "button", "hover" or "api"; got 5.');
    expect(message({ ui: { entry: 'Toolbar' } })).toBe('"ui.entry" must be "toolbar", "button", "hover" or "api"; got "Toolbar".');
    expect(message({ ui: { surface: 'page' } })).toBe('"ui.surface" must be "drawer" or "modal"; got "page".');
    expect(message({ ui: { theme: 'dark' } })).toBe('Unknown option "ui.theme". Allowed here: entry, locale, surface, chat, toolbar, lang.');
    expect(message({ schemaVersion: 3 })).toBe('"schemaVersion" must be the number 1 or 2 (2 is needed for "ai.mode": "customer"); got 3.');
    expect(message({ ai: { mode: 'byok' } })).toBe('"ai.mode" must be "off", "host", "intent" or "customer"; got "byok".');
    expect(message({ ai: {} })).toBe('"ai.mode" is required: set it to "off", "host", "intent" or "customer".');
    expect(message({ ai: { mode: 'customer', tokenEndpoint: '/relay' } }))
      .toBe('"schemaVersion": 2 is required when "ai.mode" is "customer". Add "schemaVersion": 2 to the configuration.');
    expect(message({ schemaVersion: 1, ai: { mode: 'customer', tokenEndpoint: '/relay' } }))
      .toBe('"schemaVersion" must be 2 when "ai.mode" is "customer"; got 1. Set "schemaVersion": 2, or choose another "ai.mode".');
    expect(message({ schemaVersion: 2, ai: { mode: 'customer' } }))
      .toContain('"ai.tokenEndpoint" is required when "ai.mode" is "customer"');
    expect(message({ ai: { mode: 'off', tokenEndpoint: '/relay' } }))
      .toContain('"ai.tokenEndpoint" is only allowed when "ai.mode" is "intent" or "customer"');
    expect(message({ ai: { mode: 'intent' } })).toContain('"ai.tokenEndpoint" is required when "ai.mode" is "intent"');
    expect(message(null)).toContain('must be an object');
    expect(message({ tools: ['rank', 'rank'] })).toBe('"tools" lists "rank" more than once (items 0 and 1). List each value once.');
  });
});

describe('validateDataset: diagnostics', () => {
  const field = (spec: unknown) => ({ fields: { revenue: spec } });
  const at = (code: string, key?: string) => ({
    code, path: key === undefined ? '/fields/revenue' : `/fields/revenue/${key}`, field: 'revenue',
  });

  it('points at the option inside the field, e.g. /fields/revenue/unit', () => {
    const diagnostics = rejected(validateDataset(field({ role: 'dimension', unit: 'USD' })));
    expect(diagnostics).toEqual([{
      code: 'conflicting-options',
      severity: 'error',
      path: '/fields/revenue/unit',
      field: 'revenue',
      message: 'Field "revenue": "unit" is only allowed when "role" is "measure"; this field\'s role is "dimension". Remove "unit" or change the role.',
    }]);
  });

  it.each<[string, unknown, { code: string; path: string; field?: string }[]]>([
    ['not an object', null, [{ code: 'invalid-type', path: '' }]],
    ['unknown option', { rows: [] }, [{ code: 'unknown-option', path: '/rows' }]],
    ['fields not an object', { fields: [] }, [{ code: 'invalid-type', path: '/fields' }]],
    ['empty field name', { fields: { '': { role: 'id' } } }, [{ code: 'invalid-value', path: '/fields/', field: '' }]],
    ['field not an object', field('measure'), [at('invalid-type')]],
    ['field without role', field({ type: 'number' }), [at('missing-required', 'role')]],
    ['unknown role', field({ role: 'metric' }), [at('invalid-value', 'role')]],
    ['unknown field option', field({ role: 'measure', title: 'Revenue' }), [at('unknown-option', 'title')]],
    ['empty label', field({ role: 'dimension', label: '' }), [at('invalid-value', 'label')]],
    ['label too long', field({ role: 'dimension', label: 'x'.repeat(65) }), [at('invalid-value', 'label')]],
    ['label not a string', field({ role: 'dimension', label: 5 }), [at('invalid-type', 'label')]],
    ['label null', field({ role: 'measure', label: null }), [at('invalid-type', 'label')]],
    ['an invalid label next to another problem', field({ role: 'dimension', label: '', unit: 'USD' }), [at('invalid-value', 'label'), at('conflicting-options', 'unit')]],
    ['unknown type', field({ role: 'dimension', type: 'text' }), [at('invalid-value', 'type')]],
    ['unknown format', field({ role: 'time', format: 'YYYY' }), [at('invalid-value', 'format')]],
    ['empty unit', field({ role: 'measure', unit: '' }), [at('invalid-value', 'unit')]],
    ['unit too long', field({ role: 'measure', unit: 'x'.repeat(33) }), [at('invalid-value', 'unit')]],
    ['unknown percentScale', field({ role: 'measure', unit: '%', percentScale: 'ratio' }), [at('invalid-value', 'percentScale')]],
    ['unknown aggregation', field({ role: 'measure', aggregation: 'avg' }), [at('invalid-value', 'aggregation')]],
    ['aliases not an array', field({ role: 'dimension', aliases: 'plant' }), [at('invalid-type', 'aliases')]],
    ['aliases null', field({ role: 'dimension', aliases: null }), [at('invalid-type', 'aliases')]],
    ['nine aliases', field({ role: 'dimension', aliases: ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i'] }), [at('invalid-value', 'aliases')]],
    ['duplicate alias', field({ role: 'dimension', aliases: ['plant', 'site', 'plant'] }), [at('duplicate-item', 'aliases/2')]],
    ['empty alias', field({ role: 'dimension', aliases: ['plant', ''] }), [at('invalid-value', 'aliases/1')]],
    ['alias too long', field({ role: 'dimension', aliases: ['x'.repeat(65)] }), [at('invalid-value', 'aliases/0')]],
    ['alias not a string', field({ role: 'dimension', aliases: [5, 'plant'] }), [at('invalid-type', 'aliases/0')]],
    ['several alias problems at once', field({ role: 'measure', aliases: ['a', 'a', '', 5, 'b', 'c', 'd', 'e', 'f'] }), [
      at('duplicate-item', 'aliases/1'), at('invalid-value', 'aliases/2'), at('invalid-type', 'aliases/3'), at('invalid-value', 'aliases'),
    ]],
    ['currencyField not a string', field({ role: 'measure', currencyField: 5 }), [at('invalid-type', 'currencyField')]],
    ['time field typed as number', field({ role: 'time', type: 'number' }), [at('conflicting-options', 'type')]],
    ['measure typed as string', field({ role: 'measure', type: 'string' }), [at('conflicting-options', 'type')]],
    ['format on a measure', field({ role: 'measure', format: 'YYYY-MM' }), [at('conflicting-options', 'format')]],
    ['aggregation on a dimension', field({ role: 'dimension', aggregation: 'sum' }), [at('conflicting-options', 'aggregation')]],
    ['currencyField on an id', field({ role: 'id', currencyField: 'currency' }), [at('conflicting-options', 'currencyField')]],
    ['percentScale on a time field', field({ role: 'time', percentScale: 'percent' }), [at('conflicting-options', 'percentScale')]],
    ['iso-instant typed as date', field({ role: 'time', type: 'date', format: 'iso-instant' }), [at('conflicting-options', 'type')]],
    ['a date format typed as datetime', field({ role: 'time', type: 'datetime', format: 'DD/MM/YYYY' }), [at('conflicting-options', 'type')]],
    ['percentScale without unit', field({ role: 'measure', percentScale: 'fraction' }), [at('missing-required', 'unit')]],
    ['percentScale with another unit', field({ role: 'measure', unit: 'USD', percentScale: 'percent' }), [at('conflicting-options', 'percentScale')]],
    ['unit % without percentScale', field({ role: 'measure', unit: '%' }), [at('missing-required', 'percentScale')]],
    ['a summed rate', field({ role: 'measure', unit: '%', percentScale: 'fraction', aggregation: 'sum' }), [at('conflicting-options', 'aggregation')]],
    ['a rate declared as a balance', field({ role: 'measure', unit: '%', percentScale: 'fraction', aggregation: 'balance' }), [at('conflicting-options', 'aggregation')]],
    ['a balance on a dimension', field({ role: 'dimension', aggregation: 'balance' }), [at('conflicting-options', 'aggregation')]],
    ['additive false on a measure', field({ role: 'measure', additive: false }), [at('conflicting-options', 'additive')]],
    ['additive true on a measure', field({ role: 'measure', additive: true }), [at('conflicting-options', 'additive')]],
    ['additive on a time field', field({ role: 'time', additive: false }), [at('conflicting-options', 'additive')]],
    ['additive on an id', field({ role: 'id', additive: true }), [at('conflicting-options', 'additive')]],
    ['additive on an ignored field', field({ role: 'ignore', additive: false }), [at('conflicting-options', 'additive')]],
    ['additive of the wrong type on a measure: one report', field({ role: 'measure', additive: 'false' }), [at('conflicting-options', 'additive')]],
    ['additive "false"', field({ role: 'dimension', additive: 'false' }), [at('invalid-type', 'additive')]],
    ['additive 0', field({ role: 'dimension', additive: 0 }), [at('invalid-type', 'additive')]],
    ['additive null', field({ role: 'dimension', additive: null }), [at('invalid-type', 'additive')]],
    ['additive misspelt', field({ role: 'dimension', additve: false }), [at('unknown-option', 'additve')]],
    ['isAdditive', field({ role: 'dimension', isAdditive: false }), [at('unknown-option', 'isAdditive')]],
    ['additive with no role', field({ additive: false }), [at('missing-required', 'role')]],
    ['additive of the wrong type with an unknown role', field({ role: 'category', additive: 'no' }), [at('invalid-value', 'role'), at('invalid-type', 'additive')]],
    ['a rate with a currency', field({ role: 'measure', unit: '%', percentScale: 'fraction', currencyField: 'ccy' }), [at('conflicting-options', 'currencyField')]],
    ['rowKey not an array', { rowKey: 'month' }, [{ code: 'invalid-type', path: '/rowKey' }]],
    ['empty rowKey', { rowKey: [] }, [{ code: 'invalid-value', path: '/rowKey' }]],
    ['duplicate rowKey entry', { rowKey: ['month', 'region', 'month'] }, [{ code: 'duplicate-item', path: '/rowKey/2', field: 'month' }]],
    ['rowKey entry not a string', { rowKey: ['month', 5] }, [{ code: 'invalid-type', path: '/rowKey/1' }]],
    ['periods not an object', { periods: 'month' }, [{ code: 'invalid-type', path: '/periods' }]],
    ['periods empty', { periods: {} }, [
      { code: 'missing-required', path: '/periods/field' },
      { code: 'missing-required', path: '/periods/grain' },
      { code: 'missing-required', path: '/periods/complete' },
    ]],
    ['unknown grain', { periods: { field: 'w', grain: 'week', complete: [] } }, [{ code: 'invalid-value', path: '/periods/grain' }]],
    ['empty time zone', { periods: { field: 'm', grain: 'month', timeZone: '', complete: [] } }, [{ code: 'invalid-value', path: '/periods/timeZone' }]],
    ['complete not an array', { periods: { field: 'm', grain: 'month', complete: '2026-02' } }, [{ code: 'invalid-type', path: '/periods/complete' }]],
    ['a day in a month list', { periods: { field: 'm', grain: 'month', complete: ['2026-02', '2026-02-14'] } }, [{ code: 'invalid-value', path: '/periods/complete/1' }]],
    ['a month in a day list', { periods: { field: 'd', grain: 'day', complete: ['2026-02'] } }, [{ code: 'invalid-value', path: '/periods/complete/0' }]],
    ['duplicate period', { periods: { field: 'm', grain: 'month', complete: ['2026-02', '2026-02'] } }, [{ code: 'duplicate-item', path: '/periods/complete/1' }]],
    ['period not a string', { periods: { field: 'm', grain: 'month', complete: [202602] } }, [{ code: 'invalid-type', path: '/periods/complete/0' }]],
    ['partition alone', { partition: { field: 'region', measure: 'revenue', exclusive: true, exhaustive: true } }, [
      { code: 'missing-required', path: '/fields' },
      { code: 'missing-required', path: '/periods' },
    ]],
    ['partition not attested', { fields: {}, periods: { field: 'm', grain: 'month', complete: [] }, partition: { field: 'region', measure: 'revenue', exclusive: false } }, [
      { code: 'invalid-value', path: '/partition/exclusive' },
      { code: 'missing-required', path: '/partition/exhaustive' },
    ]],
    ['partition without names', { fields: {}, periods: { field: 'm', grain: 'month', complete: [] }, partition: { exclusive: true, exhaustive: true } }, [
      { code: 'missing-required', path: '/partition/field' },
      { code: 'missing-required', path: '/partition/measure' },
    ]],
    ['control totals', {
      fields: {}, periods: { field: 'm', grain: 'month', complete: [] },
      partition: { field: 'region', measure: 'revenue', exclusive: true, exhaustive: true, controlTotals: { '2026-2': '1', '2026-03': 105000, '2026-04': '1e5' } },
    }, [
      { code: 'invalid-value', path: '/partition/controlTotals/2026-2' },
      { code: 'invalid-type', path: '/partition/controlTotals/2026-03' },
      { code: 'invalid-value', path: '/partition/controlTotals/2026-04' },
    ]],
    ['empty control totals', {
      fields: {}, periods: { field: 'm', grain: 'month', complete: [] },
      partition: { field: 'region', measure: 'revenue', exclusive: true, exhaustive: true, controlTotals: {} },
    }, [{ code: 'invalid-value', path: '/partition/controlTotals' }]],
  ])('%s', (_label, input, expected) => {
    const diagnostics = rejected(validateDataset(input));
    expect(summary(diagnostics)).toEqual(expected);
    expect(diagnostics.every((d) => d.severity === 'error')).toBe(true);
  });

  it('does not pile a second report onto an option that is not allowed at all', () => {
    // "unit" is wrong twice over (not for a dimension, and not a string): one diagnostic.
    expect(summary(rejected(validateDataset(field({ role: 'dimension', unit: 5 }))))).toEqual([
      { code: 'conflicting-options', path: '/fields/revenue/unit', field: 'revenue' },
    ]);
    // A format on a measure: the format is the problem, not the type next to it.
    expect(summary(rejected(validateDataset(field({ role: 'measure', type: 'number', format: 'YYYY-MM' }))))).toEqual([
      { code: 'conflicting-options', path: '/fields/revenue/format', field: 'revenue' },
    ]);
  });

  it('says what a label is and lists it among the field options', () => {
    const message = (spec: unknown) => rejected(validateDataset(field(spec)))[0]?.message;
    expect(message({ role: 'dimension', label: '' }))
      .toBe('Field "revenue": "label" must be a display name such as "Region" (a string) and cannot be empty.');
    expect(message({ role: 'dimension', label: 5 }))
      .toBe('Field "revenue": "label" must be a display name such as "Region" (a string); got 5.');
    expect(message({ role: 'dimension', label: 'x'.repeat(65) }))
      .toBe('Field "revenue": "label" must be at most 64 characters long; got 65.');
    expect(message({ role: 'measure', title: 'Revenue' }))
      .toBe('Field "revenue": unknown option "title". Allowed here: role, label, aliases, type, format, unit, percentScale, currencyField, aggregation, additive.');
  });

  it('explains additive in a developer\'s words, and points a measure at aggregation', () => {
    const message = (spec: unknown) => rejected(validateDataset(field(spec)))[0]?.message;
    expect(message({ role: 'measure', additive: false })).toBe(
      'Field "revenue": "additive" is only allowed on a dimension; this field\'s role is "measure". ' +
      'Whether a measure can be added up is declared with "aggregation" ("none", "sum" or "balance"). Remove "additive".',
    );
    expect(message({ role: 'time', additive: false })).toBe(
      'Field "revenue": "additive" is only allowed on a dimension; this field\'s role is "time". ' +
      'It marks a dimension whose values are alternative versions of the same figures, such as Budget and Actual. ' +
      'Whether a measure can be added up is declared with "aggregation" on the measure. Remove "additive".',
    );
    for (const role of ['id', 'ignore']) {
      expect(message({ role, additive: true })).toContain(`"additive" is only allowed on a dimension; this field's role is "${role}".`);
      expect(message({ role, additive: true })).toContain('declared with "aggregation" on the measure');
    }
    expect(message({ role: 'dimension', additive: 'false' })).toBe(
      'Field "revenue": "additive" must be true or false (false when the values are alternative versions of the same figures, such as Budget and Actual); got "false".',
    );
    expect(message({ role: 'dimension', additive: 0 })).toContain('"additive" must be true or false');
    expect(message({ role: 'dimension', additve: false }))
      .toBe('Field "revenue": unknown option "additve". Allowed here: role, label, aliases, type, format, unit, percentScale, currencyField, aggregation, additive.');
  });

  it('says what aliases are and how many are allowed', () => {
    const message = (spec: unknown) => rejected(validateDataset(field(spec)))[0]?.message;
    expect(message({ role: 'dimension', aliases: 'plant' }))
      .toBe('Field "revenue": "aliases" must be an array of up to 8 names, for example ["overdue receivables"]; got "plant".');
    expect(message({ role: 'dimension', aliases: ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i'] }))
      .toBe('Field "revenue": "aliases" lists 9 names; at most 8 are allowed.');
    expect(message({ role: 'dimension', aliases: ['plant', 'plant'] }))
      .toBe('Field "revenue": "aliases" lists "plant" more than once (items 0 and 1). List each value once.');
    expect(message({ role: 'dimension', aliases: [''] }))
      .toBe('Field "revenue": "aliases[0]" must be a name viewers may use for this field, such as "overdue receivables" (a string) and cannot be empty.');
    expect(message({ role: 'dimension', aliases: [5] }))
      .toBe('Field "revenue": "aliases[0]" must be a name viewers may use for this field, such as "overdue receivables" (a string); got 5.');
    expect(message({ role: 'dimension', aliases: ['\u{1F600}'.repeat(65)] }))
      .toBe('Field "revenue": "aliases[0]" must be at most 64 characters long; got 65.');
    expect(message({ role: 'measure', aggregation: 'avg' }))
      .toBe('Field "revenue": "aggregation" must be "none", "sum" or "balance"; got "avg".');
    expect(message({ role: 'measure', unit: '%', percentScale: 'fraction', aggregation: 'balance' }))
      .toBe('Field "revenue": "aggregation" must be "none" when "unit" is "%"; got "balance". Rates are never added.');
  });

  it('escapes field names in paths as JSON pointers and keeps the plain name in `field`', () => {
    const diagnostics = rejected(validateDataset({ fields: { 'net/revenue~usd': { role: 'bogus' } } }));
    expect(summary(diagnostics)).toEqual([
      { code: 'invalid-value', path: '/fields/net~1revenue~0usd/role', field: 'net/revenue~usd' },
    ]);
  });

  it('explains the periods grain rule', () => {
    const [diagnostic] = rejected(validateDataset({ periods: { field: 'm', grain: 'month', complete: ['2026-2'] } }));
    expect(diagnostic?.message).toBe(
      '"periods.complete[0]" must be a month written as YYYY-MM, such as "2026-03", because "periods.grain" is "month"; got "2026-2".',
    );
  });
});

// ─── Hostile and unusual input ───────────────────────────────────────────────

describe('hostile input', () => {
  const throwing = (): never => {
    throw new Error('boom');
  };
  const revoked = (): object => {
    const { proxy, revoke } = Proxy.revocable({}, {});
    revoke();
    return proxy;
  };
  const cyclic = (): Record<string, unknown> => {
    const node: Record<string, unknown> = { attach: 'manual' };
    node.self = node;
    node.ui = node;
    node.ai = node;
    node.tools = [node];
    node.fields = node;
    node.periods = node;
    node.partition = node;
    node.rowKey = [node, [node]];
    node.controlTotals = node;
    return node;
  };
  class Options {
    attach = 'manual';
  }

  const hostile: [string, () => unknown][] = [
    ['null', () => null],
    ['undefined', () => undefined],
    ['zero', () => 0],
    ['NaN', () => Number.NaN],
    ['empty string', () => ''],
    ['a symbol', () => Symbol('config')],
    ['a bigint', () => 10n],
    ['a function', () => () => ({})],
    ['a date', () => new Date(0)],
    ['a map', () => new Map([['attach', 'manual']])],
    ['a regular expression', () => /x/],
    ['a promise', () => Promise.resolve({})],
    ['an array', () => [{ attach: 'manual' }]],
    ['a nested array', () => [[[]]]],
    ['a null-prototype object', () => Object.assign(Object.create(null) as object, { attach: 'manual' })],
    ['a class instance', () => new Options()],
    ['a boxed string', () => new String('manual')],
    ['a cyclic object', cyclic],
    ['a proxy', () => new Proxy({ attach: 'manual' }, {})],
    ['a revoked proxy', revoked],
    ['a proxy whose ownKeys trap throws', () => new Proxy({}, { ownKeys: throwing })],
    ['a proxy whose get trap throws', () => new Proxy({ attach: 'manual', fields: {} }, { get: throwing })],
    ['a proxy whose descriptor trap throws', () => new Proxy({ attach: 'manual' }, { getOwnPropertyDescriptor: throwing })],
    ['an object whose getters throw', () => {
      const target = {};
      for (const key of ['schemaVersion', 'attach', 'scope', 'tools', 'ui', 'ai', 'fields', 'rowKey', 'periods', 'partition', 'other']) {
        Object.defineProperty(target, key, { enumerable: true, get: throwing });
      }
      return target;
    }],
    ['nested values that are revoked proxies', () => ({ ui: revoked(), ai: revoked(), tools: revoked(), fields: revoked(), rowKey: revoked(), periods: revoked(), partition: revoked() })],
    ['nested getters that throw', () => ({
      ui: Object.defineProperty({}, 'locale', { enumerable: true, get: throwing }),
      ai: Object.defineProperty({ mode: 'intent' }, 'tokenEndpoint', { enumerable: true, get: throwing }),
      fields: {
        a: Object.defineProperty({}, 'role', { enumerable: true, get: throwing }),
        b: Object.defineProperty({ role: 'dimension' }, 'label', { enumerable: true, get: throwing }),
      },
      periods: Object.defineProperty({ field: 'm', grain: 'month' }, 'complete', { enumerable: true, get: throwing }),
      partition: Object.defineProperty({ field: 'a', measure: 'b', exclusive: true, exhaustive: true }, 'controlTotals', { enumerable: true, get: throwing }),
    })],
    ['arrays whose items throw', () => {
      const items = ['summary'];
      Object.defineProperty(items, 1, { enumerable: true, get: throwing });
      return { tools: items, rowKey: items, periods: { field: 'm', grain: 'month', complete: items } };
    }],
    ['an array proxy with a hostile length', () => ({
      tools: new Proxy([], { get: (target, key) => (key === 'length' ? -1 : Reflect.get(target, key)) }),
      rowKey: new Proxy([], { get: (target, key) => (key === 'length' ? 'many' : Reflect.get(target, key)) }),
    })],
    ['values of every wrong type', () => ({
      schemaVersion: Symbol('1'), attach: 10n, scope: () => '#a', tools: new Set(['summary']),
      ui: new Map(), ai: new Date(0),
      fields: new Map(), rowKey: new Set(), periods: Symbol('p'), partition: 10n,
    })],
    ['aliases of every wrong type', () => ({
      fields: {
        a: { role: 'dimension', aliases: Symbol('plant') }, b: { role: 'dimension', aliases: new Set(['plant']) },
        c: { role: 'dimension', aliases: [Symbol('plant'), 10n, () => 'plant', new String('plant')] },
        d: { role: 'dimension', aliases: revoked() }, e: { role: 'dimension', aliases: [cyclic(), revoked()] },
        f: { role: 'dimension', aliases: new Proxy([], { get: (target, key) => (key === 'length' ? -1 : Reflect.get(target, key)) }) },
      },
    })],
    ['surface, entry and version of every wrong type', () => ({
      schemaVersion: new Number(2), ui: { entry: Symbol('hover'), surface: () => 'modal' }, ai: { mode: new String('customer'), tokenEndpoint: '/relay' },
    })],
    ['additive of every wrong type', () => ({
      fields: {
        a: { role: 'dimension', additive: Symbol('false') }, b: { role: 'dimension', additive: 0n },
        c: { role: 'dimension', additive: () => false }, d: { role: 'dimension', additive: new Boolean(false) },
        e: { role: 'dimension', additive: revoked() }, f: { role: 'measure', additive: cyclic() },
      },
    })],
    ['labels of every wrong type', () => ({
      fields: {
        a: { role: 'dimension', label: Symbol('Region') }, b: { role: 'dimension', label: 10n },
        c: { role: 'dimension', label: () => 'Region' }, d: { role: 'dimension', label: new String('Region') },
        e: { role: 'dimension', label: revoked() }, f: { role: 'dimension', label: cyclic() },
      },
    })],
  ];

  it.each(hostile)('never throws on %s', (_label, make) => {
    for (const validate of [validateAppConfig, validateDataset]) {
      let result: Validation<unknown> | undefined;
      expect(() => { result = validate(make()); }).not.toThrow();
      expect(typeof result?.ok).toBe('boolean');
      expect(Array.isArray(result?.diagnostics)).toBe(true);
      if (result?.ok === false) {
        expect(result.diagnostics.length).toBeGreaterThan(0);
        for (const diagnostic of result.diagnostics) {
          expect(diagnostic.severity).toBe('error');
          expect(diagnostic.code).toMatch(/^[a-z]+(-[a-z]+)*$/);
          expect(typeof diagnostic.message).toBe('string');
          expect(typeof diagnostic.path).toBe('string');
        }
      } else {
        expect(result?.diagnostics).toEqual([]);
      }
    }
  });

  it('reports a getter that throws, at its path', () => {
    const config = Object.defineProperty({ attach: 'manual' }, 'scope', { enumerable: true, get: throwing });
    expect(summary(rejected(validateAppConfig(config)))).toEqual([{ code: 'unreadable-option', path: '/scope' }]);

    const dataset = { fields: { revenue: Object.defineProperty({ role: 'measure' }, 'unit', { enumerable: true, get: throwing }) } };
    expect(summary(rejected(validateDataset(dataset)))).toEqual([{ code: 'unreadable-option', path: '/fields/revenue/unit' }]);

    const labelled = { fields: { series: Object.defineProperty({ role: 'dimension' }, 'label', { enumerable: true, get: throwing }) } };
    expect(summary(rejected(validateDataset(labelled)))).toEqual([{ code: 'unreadable-option', path: '/fields/series/label' }]);

    const aliased = { fields: { series: Object.defineProperty({ role: 'dimension' }, 'aliases', { enumerable: true, get: throwing }) } };
    expect(summary(rejected(validateDataset(aliased)))).toEqual([{ code: 'unreadable-option', path: '/fields/series/aliases' }]);
    const names = ['plant'];
    Object.defineProperty(names, 1, { enumerable: true, get: throwing });
    expect(summary(rejected(validateDataset({ fields: { series: { role: 'dimension', aliases: names } } }))))
      .toEqual([{ code: 'unreadable-option', path: '/fields/series/aliases/1' }]);

    const flagged = { fields: { scenario: Object.defineProperty({ role: 'dimension' }, 'additive', { enumerable: true, get: throwing }) } };
    expect(summary(rejected(validateDataset(flagged)))).toEqual([{ code: 'unreadable-option', path: '/fields/scenario/additive' }]);

    const surfaced = { ui: Object.defineProperty({}, 'surface', { enumerable: true, get: throwing }) };
    expect(summary(rejected(validateAppConfig(surfaced)))).toEqual([{ code: 'unreadable-option', path: '/ui/surface' }]);
    // An unreadable schemaVersion is reported once; the customer-mode rule does not guess at it.
    const versioned = Object.defineProperty({ ai: { mode: 'customer', tokenEndpoint: '/relay' } }, 'schemaVersion', { enumerable: true, get: throwing });
    expect(summary(rejected(validateAppConfig(versioned)))).toEqual([{ code: 'unreadable-option', path: '/schemaVersion' }]);
  });

  it('reports an object it cannot enumerate', () => {
    expect(summary(rejected(validateAppConfig(revoked())))).toEqual([{ code: 'unreadable-option', path: '' }]);
    expect(summary(rejected(validateDataset({ fields: revoked() })))).toEqual([{ code: 'unreadable-option', path: '/fields' }]);
  });

  it('reads each option exactly once, so a getter cannot pass validation and then change', () => {
    let reads = 0;
    const config = {
      get attach() {
        reads++;
        return reads === 1 ? 'manual' : 'page';
      },
    };
    expect(accepted(validateAppConfig(config)).attach).toBe('manual');
    expect(reads).toBe(1);
  });

  it('walks a cyclic object without recursing into it', () => {
    // The validator follows the schema's shape, not the object graph, so its depth is fixed.
    const config = rejected(validateAppConfig(cyclic()));
    expect(config.length).toBeLessThan(40);
    expect(summary(config)).toContainEqual({ code: 'unknown-option', path: '/self' });
    expect(summary(config)).toContainEqual({ code: 'unknown-option', path: '/ui/self' });
    expect(summary(config)).toContainEqual({ code: 'invalid-type', path: '/tools/0' });
    const dataset = rejected(validateDataset(cyclic()));
    expect(dataset.length).toBeLessThanOrEqual(MAX_DIAGNOSTICS + 1);
    expect(summary(dataset)).toContainEqual({ code: 'unknown-option', path: '/self' });
    expect(summary(dataset)).toContainEqual({ code: 'unknown-option', path: '/fields/fields/self', field: 'fields' });
  });

  it('ignores inherited properties', () => {
    const inherited = Object.create({ attach: 'manual', scope: '#x', bogus: 1, ai: { mode: 'intent', tokenEndpoint: '/evil' } }) as object;
    expect(accepted(validateAppConfig(inherited))).toStrictEqual(EXACT_DEFAULT);

    const fields = Object.create({ inherited: { role: 'bogus' } }) as Record<string, unknown>;
    fields.revenue = { role: 'measure' };
    expect(accepted(validateDataset({ fields }))).toStrictEqual({ fields: { revenue: { role: 'measure' } } });
  });

  /** Runs `work` while Object.prototype carries extra enumerable members, then removes them. */
  function withPollutedPrototype<T>(members: Record<string, unknown>, work: () => T): T {
    const prototype = Object.prototype as unknown as Record<string, unknown>;
    try {
      for (const [key, value] of Object.entries(members)) {
        Object.defineProperty(prototype, key, { value, enumerable: true, configurable: true, writable: true });
      }
      return work();
    } finally {
      for (const key of Object.keys(members)) delete prototype[key];
    }
  }

  it('takes nothing from a polluted Object.prototype', () => {
    const results = withPollutedPrototype({
      attach: 'manual',
      scope: '#evil',
      bogus: true,
      mode: 'intent',
      tokenEndpoint: '/evil',
      ai: { mode: 'intent', tokenEndpoint: '/evil' },
      role: 'measure',
      label: 'Ghost',
      aliases: ['ghost'],
      additive: false,
      surface: 'modal',
      entry: 'button',
      schemaVersion: 2,
      aggregation: 'sum',
      exclusive: true,
      exhaustive: true,
      controlTotals: { '2026-02': '1' },
    }, () => ({
      empty: validateAppConfig({}),
      off: validateAppConfig({ ai: { mode: 'off' } }),
      noMode: validateAppConfig({ ai: {} }),
      noRole: validateDataset({ fields: { revenue: {} } }),
      noAttestation: validateDataset({
        fields: {}, periods: { field: 'm', grain: 'month', complete: [] }, partition: { field: 'a', measure: 'b' },
      }),
      dimension: validateDataset({ fields: { revenue: { role: 'dimension' } } }),
    }));
    expect(({} as Record<string, unknown>).attach).toBeUndefined();

    expect(accepted(results.empty)).toStrictEqual(EXACT_DEFAULT);
    expect(accepted(results.off).ai).toStrictEqual({ mode: 'off' });
    // The inherited "mode" does not satisfy the required option.
    expect(summary(rejected(results.noMode))).toEqual([{ code: 'missing-required', path: '/ai/mode' }]);
    // The inherited "role" does not declare the field.
    expect(summary(rejected(results.noRole))).toEqual([
      { code: 'missing-required', path: '/fields/revenue/role', field: 'revenue' },
    ]);
    // The inherited attestations do not complete a partition.
    expect(summary(rejected(results.noAttestation))).toEqual([
      { code: 'missing-required', path: '/partition/exclusive' },
      { code: 'missing-required', path: '/partition/exhaustive' },
    ]);
    expect(accepted(results.dimension)).toStrictEqual({ fields: { revenue: { role: 'dimension' } } });
  });

  it('builds diagnostics that a polluted Object.prototype cannot alter', () => {
    const diagnostics = withPollutedPrototype({ severity: 'info', field: 'ghost', tool: 'rank' }, () =>
      validateAppConfig({ theme: 'dark' }).diagnostics.map((diagnostic) => ({ keys: Object.keys(diagnostic), severity: diagnostic.severity })));
    expect(diagnostics).toEqual([{ keys: ['code', 'severity', 'message', 'path'], severity: 'error' }]);
  });

  it('reads own enumerable string keys only: symbols and hidden properties are not options', () => {
    const config: Record<string | symbol, unknown> = { attach: 'manual', [Symbol('theme')]: 'dark' };
    Object.defineProperty(config, 'hidden', { value: 1, enumerable: false });
    expect(accepted(validateAppConfig(config)).attach).toBe('manual');
    expect(accepted(validateAppConfig(new Options())).attach).toBe('manual');
  });

  it('treats a known option set to undefined as omitted', () => {
    expect(accepted(validateAppConfig({
      schemaVersion: undefined, attach: undefined, scope: undefined, tools: undefined,
      ui: { entry: undefined, locale: undefined, surface: undefined }, ai: { mode: 'off', tokenEndpoint: undefined },
    }))).toStrictEqual(EXACT_DEFAULT);
    expect(accepted(validateDataset({ fields: undefined, rowKey: undefined, periods: undefined, partition: undefined }))).toStrictEqual({});
    expect(accepted(validateDataset({ fields: { a: { role: 'measure', label: undefined, aliases: undefined, unit: undefined, type: undefined, additive: undefined } } }))).toStrictEqual({ fields: { a: { role: 'measure' } } });
  });

  it('still rejects undefined where a value is required or the key is unknown', () => {
    expect(summary(rejected(validateAppConfig({ theme: undefined })))).toEqual([{ code: 'unknown-option', path: '/theme' }]);
    expect(summary(rejected(validateAppConfig({ ai: { mode: undefined } })))).toEqual([{ code: 'missing-required', path: '/ai/mode' }]);
    expect(summary(rejected(validateAppConfig({ tools: [undefined] })))).toEqual([{ code: 'invalid-type', path: '/tools/0' }]);
    expect(summary(rejected(validateDataset({ fields: { a: undefined } })))).toEqual([{ code: 'invalid-type', path: '/fields/a', field: 'a' }]);
    expect(summary(rejected(validateDataset({ fields: { a: { role: undefined } } })))).toEqual([{ code: 'missing-required', path: '/fields/a/role', field: 'a' }]);
  });

  it('caps the diagnostic list, so a pathological input stays cheap', () => {
    const manyKeys: Record<string, number> = {};
    for (let i = 0; i < 5000; i++) manyKeys[`option${i}`] = i;
    const fromKeys = rejected(validateAppConfig(manyKeys));
    expect(fromKeys).toHaveLength(MAX_DIAGNOSTICS + 1);
    expect(fromKeys[MAX_DIAGNOSTICS]).toMatchObject({ code: 'too-many-problems', severity: 'error', path: '' });

    // 4,294,967,295 holes: the loop must stop at the cap, not visit them all.
    const started = Date.now();
    const sparse = rejected(validateAppConfig({ tools: new Array(2 ** 32 - 1) }));
    const fromArrays = rejected(validateDataset({ rowKey: new Array(2 ** 32 - 1), periods: { field: 'm', grain: 'month', complete: new Array(2 ** 32 - 1) } }));
    expect(Date.now() - started).toBeLessThan(2000);
    const fromAliases = rejected(validateDataset({ fields: { f: { role: 'dimension', aliases: new Array(2 ** 32 - 1) } } }));
    expect(Date.now() - started).toBeLessThan(2000);
    expect(sparse).toHaveLength(MAX_DIAGNOSTICS + 1);
    expect(fromArrays).toHaveLength(MAX_DIAGNOSTICS + 1);
    expect(fromAliases).toHaveLength(MAX_DIAGNOSTICS + 1);
  });

  it('keeps messages and paths short when a name or value is enormous', () => {
    const huge = 'x'.repeat(100_000);
    const diagnostics = [
      ...rejected(validateAppConfig({ [huge]: 1, attach: huge, scope: huge })),
      ...rejected(validateDataset({ fields: { [huge]: { role: huge } }, rowKey: [huge] })),
    ];
    expect(diagnostics.length).toBeGreaterThanOrEqual(6);
    for (const diagnostic of diagnostics) {
      expect(diagnostic.message.length).toBeLessThan(400);
      expect((diagnostic.path ?? '').length).toBeLessThan(400);
    }
  });
});
