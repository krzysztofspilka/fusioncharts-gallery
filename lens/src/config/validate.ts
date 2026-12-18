/**
 * Hand-written validators for FusionLens-Config.schema.json.
 *
 * The SDK ships with no runtime dependencies and must run under a strict
 * Content-Security-Policy, so the schema is not compiled at runtime. The differential test
 * in schema-parity.test.ts proves these functions return the same verdict as the schema.
 *
 * Two rules are deliberately stricter than the schema:
 *   ui.locale          must be "auto" or a tag Intl.getCanonicalLocales accepts
 *   ai.tokenEndpoint   must not contain "." or ".." path segments (intent and customer modes)
 *
 * Reading rules for host objects:
 *   - only own enumerable properties are read, each exactly once
 *   - a known option whose value is undefined counts as omitted
 *   - the input is never mutated; the result is a fresh plain object
 */
import type {
  Aggregation, AiConfig, DatasetOptions, DateFormat, DeclaredType, EntryMode, FieldRole, FieldSpec,
  PartitionSpec, PercentScale, PeriodsSpec, ResolvedAppConfig, Surface, ToolName,
  ValidateAppConfigFn, ValidateDatasetFn, Validation,
} from '../types';
import { TOOL_NAMES } from '../types';
import { ESTIMATE_IDS } from '../estimates/types';
import type { EstimateId } from '../estimates/types';
import type { Sink } from './internal';
import { AI_HOST_KEYS, chatOptions, hostAiOptions } from './ai';
import { langOptions, toolbarOptions } from './toolbar';
import {
  UNREADABLE, canonicalLocale, codePointLength, createSink, forEachItem, isArray, isObject,
  listOf, pointer, prop, quote, readObject, setOwn, show,
} from './internal';

// ─── Vocabulary (schema enums and patterns) ──────────────────────────────────

const ATTACH = ['page', 'manual'] as const;
const SCHEMA_VERSIONS = [1, 2] as const;
const ENTRY: readonly EntryMode[] = ['toolbar', 'button', 'hover', 'api'];
const SURFACES: readonly Surface[] = ['drawer', 'modal'];
const AI_MODES = ['off', 'host', 'intent', 'customer'] as const;
type AiMode = (typeof AI_MODES)[number];
const ROLES: readonly FieldRole[] = ['time', 'measure', 'dimension', 'id', 'ignore'];
const TYPES: readonly DeclaredType[] = ['date', 'datetime', 'number', 'string', 'boolean'];
const FORMATS: readonly DateFormat[] = ['YYYY-MM', 'YYYY-MM-DD', 'DD/MM/YYYY', 'MM/DD/YYYY', 'iso-instant'];
const PERCENT_SCALES: readonly PercentScale[] = ['fraction', 'percent'];
const AGGREGATIONS: readonly Aggregation[] = ['none', 'sum', 'balance'];
const GRAINS = ['day', 'month'] as const;

const APP_KEYS = ['schemaVersion', 'attach', 'scope', 'tools', 'ui', 'ai', 'estimates'];
const UI_KEYS = ['entry', 'locale', 'surface', 'chat', 'toolbar', 'lang'];
const AI_KEYS = ['mode', 'tokenEndpoint', 'endpoint', 'headers', 'request', 'share', 'context'];
const DATASET_KEYS = ['fields', 'rowKey', 'periods', 'partition'];
const FIELD_KEYS = ['role', 'label', 'aliases', 'type', 'format', 'unit', 'percentScale', 'currencyField', 'aggregation', 'additive'];
const PERIODS_KEYS = ['field', 'grain', 'timeZone', 'complete'];
const PARTITION_KEYS = ['field', 'measure', 'exclusive', 'exhaustive', 'controlTotals'];

const RE_TOKEN_ENDPOINT = /^\/[A-Za-z0-9._~/-]+$/;
const RE_MONTH = /^[0-9]{4}-(0[1-9]|1[0-2])$/;
const RE_DAY = /^[0-9]{4}-(0[1-9]|1[0-2])-(0[1-9]|[12][0-9]|3[01])$/;
const RE_CONTROL_PERIOD = /^[0-9]{4}-(0[1-9]|1[0-2])(-(0[1-9]|[12][0-9]|3[01]))?$/;
const RE_DECIMAL = /^-?(0|[1-9][0-9]*)([.][0-9]+)?$/;

const NAME_MAX = 128;
const LABEL_MAX = 64;
const ALIAS_MAX = 64;
const ALIASES_MAX_ITEMS = 8;
const UNIT_MAX = 32;

// ─── Defaults ────────────────────────────────────────────────────────────────

/**
 * What `FusionLens.init(FusionCharts, {})` means: the defaults the schema states. The
 * spec's "Exact default" paragraph predates two of them: `ui.entry` is now "toolbar"
 * (it was "button"), and `ui.surface` was added with the default "drawer".
 */
function defaults(): ResolvedAppConfig {
  return {
    schemaVersion: 1,
    attach: 'page',
    tools: [...TOOL_NAMES],
    ui: { entry: 'toolbar', locale: 'auto', surface: 'drawer' },
    ai: { mode: 'off' },
  };
}

function frozenDefaults(): Readonly<ResolvedAppConfig> {
  const config = defaults();
  Object.freeze(config.tools);
  Object.freeze(config.ui);
  Object.freeze(config.ai);
  return Object.freeze(config);
}

/** Deeply frozen. `validateAppConfig` never returns this object, only fresh copies. */
export const DEFAULT_APP_CONFIG: Readonly<ResolvedAppConfig> = frozenDefaults();

// ─── Small checkers ──────────────────────────────────────────────────────────

/** Where a value sits: its pointer, how to name it in a sentence, and its field if any. */
interface At {
  path: string;
  subject: string;
  field?: string;
}

type Entries = Map<string, unknown>;

/** The value of an option, or undefined when it is omitted or could not be read. */
function given(entries: Entries, key: string): unknown {
  const value = entries.get(key);
  return value === UNREADABLE ? undefined : value;
}

function problem(sink: Sink, code: string, at: At, message: string): void {
  const field = prop(at, 'field');
  sink.add(field === undefined ? { code, path: at.path, message } : { code, path: at.path, message, field });
}

function rejectUnknown(
  entries: Entries,
  allowed: readonly string[],
  path: string,
  sink: Sink,
  describe: (key: string) => string,
  field?: string,
): void {
  for (const key of entries.keys()) {
    if (allowed.includes(key)) continue;
    const at: At = field === undefined ? { path: pointer(path, key), subject: '' } : { path: pointer(path, key), subject: '', field };
    problem(sink, 'unknown-option', at, `${describe(key)} Allowed here: ${allowed.join(', ')}.`);
    if (sink.full) return;
  }
}

function checkEnum<T extends string>(value: unknown, allowed: readonly T[], at: At, sink: Sink): T | undefined {
  if (typeof value === 'string' && (allowed as readonly string[]).includes(value)) return value as T;
  problem(
    sink,
    typeof value === 'string' ? 'invalid-value' : 'invalid-type',
    at,
    `${at.subject} must be ${listOf(allowed)}; got ${show(value)}.`,
  );
  return undefined;
}

/** A string of 1 to `max` Unicode code points. `what` completes "must be ...". */
function checkString(value: unknown, max: number, what: string, at: At, sink: Sink): string | undefined {
  if (typeof value !== 'string') {
    problem(sink, 'invalid-type', at, `${at.subject} must be ${what}; got ${show(value)}.`);
    return undefined;
  }
  if (value.length === 0) {
    problem(sink, 'invalid-value', at, `${at.subject} must be ${what} and cannot be empty.`);
    return undefined;
  }
  // The schema counts Unicode code points, so an emoji is one character.
  if (value.length > max) {
    const length = codePointLength(value);
    if (length > max) {
      problem(sink, 'invalid-value', at, `${at.subject} must be at most ${max} characters long; got ${length}.`);
      return undefined;
    }
  }
  return value;
}

function checkName(value: unknown, at: At, sink: Sink): string | undefined {
  return checkString(value, NAME_MAX, 'a field name (a string)', at, sink);
}

/**
 * A unique list of strings, in the host's order. `at.subject` is the bare option name
 * ("tools", "aliases"); `prefix` starts each sentence ("Field "revenue": "). `checkItem`
 * reports and returns false for an item that is not acceptable. Diagnostics carry
 * `at.field` when the list belongs to a field; otherwise `itemsAreFields` puts the
 * duplicated name there. `length` is the length of the host array, or -1 when it could
 * not be read.
 */
function checkUniqueStrings(
  value: readonly unknown[],
  at: At,
  sink: Sink,
  checkItem: (item: unknown, itemAt: At) => boolean,
  itemsAreFields: boolean,
  prefix = '',
): { items: string[]; length: number } {
  const seen = new Map<string, number>();
  const items: string[] = [];
  const owner = prop(at, 'field');
  const length = forEachItem(value, at.path, sink, (item, index) => {
    const itemAt: At = { path: pointer(at.path, index), subject: `${prefix}"${at.subject}[${index}]"` };
    if (owner !== undefined) itemAt.field = owner;
    if (!checkItem(item, itemAt) || typeof item !== 'string') return;
    const first = seen.get(item);
    if (first !== undefined) {
      const field = owner !== undefined ? owner : itemsAreFields ? item : undefined;
      sink.add({
        code: 'duplicate-item',
        path: itemAt.path,
        message: `${prefix}"${at.subject}" lists ${quote(item)} more than once (items ${first} and ${index}). List each value once.`,
        ...(field === undefined ? {} : { field }),
      });
      return;
    }
    seen.set(item, index);
    items.push(item);
  });
  return { items, length };
}

// ─── App configuration (schema root) ─────────────────────────────────────────

function toolList(value: unknown, sink: Sink): ToolName[] | undefined {
  const at: At = { path: '/tools', subject: 'tools' };
  if (!isArray(value)) {
    problem(sink, 'invalid-type', at, `"tools" must be an array of tool names (${listOf(TOOL_NAMES)}), for example ["summary", "compare"]; got ${show(value)}.`);
    return undefined;
  }
  const listed = checkUniqueStrings(
    value, at, sink,
    (item, itemAt) => checkEnum(item, TOOL_NAMES, itemAt, sink) !== undefined,
    false,
  ).items;
  // An allowlist is a set: report it in the canonical tool order.
  return TOOL_NAMES.filter((tool) => listed.includes(tool));
}

/** `estimates`: true (every method), false (none), or a list of method ids. Resolved to the list, in canonical order. */
function estimateList(value: unknown, sink: Sink): EstimateId[] | undefined {
  if (value === true) return [...ESTIMATE_IDS];
  if (value === false) return [];
  const at: At = { path: '/estimates', subject: 'estimates' };
  if (!isArray(value)) {
    problem(sink, 'invalid-type', at, `"estimates" must be true, false or an array of method names (${listOf(ESTIMATE_IDS)}), for example ["statistics", "trend"]; got ${show(value)}.`);
    return undefined;
  }
  const listed = checkUniqueStrings(
    value, at, sink,
    (item, itemAt) => checkEnum(item, ESTIMATE_IDS, itemAt, sink) !== undefined,
    false,
  ).items;
  return ESTIMATE_IDS.filter((id) => listed.includes(id));
}

function uiOptions(value: unknown, sink: Sink): ResolvedAppConfig['ui'] | undefined {
  const ui = defaults().ui;
  if (!isObject(value)) {
    sink.add({ code: 'invalid-type', path: '/ui', message: `"ui" must be an object such as { "entry": "api" }; got ${show(value)}.` });
    return undefined;
  }
  const entries = readObject(value, '/ui', sink);
  if (!entries) return undefined;
  rejectUnknown(entries, UI_KEYS, '/ui', sink, (key) => `Unknown option "ui.${quote(key).slice(1, -1)}".`);

  const entry = given(entries, 'entry');
  if (entry !== undefined) {
    const checked = checkEnum(entry, ENTRY, { path: '/ui/entry', subject: '"ui.entry"' }, sink);
    if (checked !== undefined) ui.entry = checked;
  }

  const surface = given(entries, 'surface');
  if (surface !== undefined) {
    const checked = checkEnum(surface, SURFACES, { path: '/ui/surface', subject: '"ui.surface"' }, sink);
    if (checked !== undefined) ui.surface = checked;
  }

  const locale = given(entries, 'locale');
  if (locale !== undefined) {
    const at: At = { path: '/ui/locale', subject: '"ui.locale"' };
    const text = checkString(locale, 64, '"auto" or a BCP 47 language tag such as "en-US"', at, sink);
    if (text !== undefined) {
      if (text === 'auto') {
        ui.locale = 'auto';
      } else {
        const canonical = canonicalLocale(text);
        if (canonical === null) {
          // Stricter than the schema, which accepts any string of 1 to 64 characters.
          problem(sink, 'invalid-locale', at, `"ui.locale" must be "auto" or a BCP 47 language tag such as "en-US" or "de-DE"; got ${show(text)}.`);
        } else {
          ui.locale = canonical;
        }
      }
    }
  }

  // The AI chat beside the chart (src/config/ai.ts). Present in the result only when given.
  const chat = given(entries, 'chat');
  if (chat !== undefined) {
    const checked = chatOptions(chat, sink);
    if (checked !== undefined) ui.chat = checked;
  }

  // The toolbar's items, place and look, and its words (src/config/toolbar.ts). Present only when given.
  const toolbar = given(entries, 'toolbar');
  if (toolbar !== undefined) {
    const checked = toolbarOptions(toolbar, sink);
    if (checked !== undefined) ui.toolbar = checked;
  }
  const lang = given(entries, 'lang');
  if (lang !== undefined) {
    const checked = langOptions(lang, sink);
    if (checked !== undefined) ui.lang = checked;
  }
  return ui;
}

function tokenEndpoint(value: unknown, sink: Sink): string | undefined {
  const at: At = { path: '/ai/tokenEndpoint', subject: '"ai.tokenEndpoint"' };
  const allowed = 'a same-origin path such as "/api/lens/session"';
  if (typeof value !== 'string') {
    problem(sink, 'invalid-type', at, `"ai.tokenEndpoint" must be ${allowed}; got ${show(value)}.`);
    return undefined;
  }
  if (value.startsWith('//')) {
    problem(sink, 'invalid-value', at, `"ai.tokenEndpoint" must be ${allowed}. A path starting with "//" points at another host; got ${show(value)}.`);
    return undefined;
  }
  if (!RE_TOKEN_ENDPOINT.test(value)) {
    problem(sink, 'invalid-value', at, `"ai.tokenEndpoint" must be ${allowed}: it starts with "/" and uses only letters, digits and . _ ~ / - (no scheme, host, query or fragment); got ${show(value)}.`);
    return undefined;
  }
  const segments = value.split('/');
  if (segments.includes('.') || segments.includes('..')) {
    // Stricter than the schema: a dot segment makes the fetched path differ from the configured one.
    problem(sink, 'dot-segment', at, `"ai.tokenEndpoint" must not contain "." or ".." path segments; got ${show(value)}. Write the final path, such as "/api/lens/session".`);
    return undefined;
  }
  return value;
}

/** `mode` is the validated mode even when the rest of `ai` is not valid. */
function aiOptions(value: unknown, sink: Sink): { ai?: AiConfig; mode?: AiMode } {
  if (!isObject(value)) {
    sink.add({
      code: 'invalid-type',
      path: '/ai',
      message: `"ai" must be { "mode": "off" }, { "mode": "host", "endpoint": "/your/ai/path" }, { "mode": "intent", "tokenEndpoint": "/your/session/path" } or { "mode": "customer", "tokenEndpoint": "/your/relay/path" }; got ${show(value)}.`,
    });
    return {};
  }
  const entries = readObject(value, '/ai', sink);
  if (!entries) return {};
  rejectUnknown(entries, AI_KEYS, '/ai', sink, (key) => `Unknown option "ai.${quote(key).slice(1, -1)}".`);

  const rawMode = entries.get('mode');
  let mode: AiMode | undefined;
  if (rawMode === undefined) {
    sink.add({ code: 'missing-required', path: '/ai/mode', message: `"ai.mode" is required: set it to ${listOf(AI_MODES)}.` });
  } else if (rawMode !== UNREADABLE) {
    mode = checkEnum(rawMode, AI_MODES, { path: '/ai/mode', subject: '"ai.mode"' }, sink);
  }

  // The AI chat through the host's own endpoint (src/config/ai.ts).
  if (mode === 'host') {
    const host = hostAiOptions(entries, sink);
    return host === undefined ? { mode } : { ai: host, mode };
  }
  if (mode !== undefined) {
    for (const key of AI_HOST_KEYS) {
      if (entries.get(key) === undefined) continue;
      sink.add({
        code: 'conflicting-options',
        path: `/ai/${key}`,
        message: `"ai.${key}" is only allowed when "ai.mode" is "host"; "ai.mode" is "${mode}". Remove "ai.${key}" or set "ai.mode": "host".`,
      });
    }
  }

  const rawEndpoint = entries.get('tokenEndpoint');
  if (mode === 'off') {
    if (rawEndpoint !== undefined) {
      sink.add({
        code: 'conflicting-options',
        path: '/ai/tokenEndpoint',
        message: '"ai.tokenEndpoint" is only allowed when "ai.mode" is "intent" or "customer"; "ai.mode" is "off". Remove "ai.tokenEndpoint" or change "ai.mode".',
      });
      return { mode };
    }
    return { ai: { mode: 'off' }, mode };
  }

  // "intent" and "customer" take the same same-origin path.
  let endpoint: string | undefined;
  if (rawEndpoint === undefined) {
    if (mode !== undefined) {
      const target = mode === 'intent' ? 'your session endpoint' : 'the relay that calls your own model account';
      sink.add({
        code: 'missing-required',
        path: '/ai/tokenEndpoint',
        message: `"ai.tokenEndpoint" is required when "ai.mode" is "${mode}": give the same-origin path of ${target}, such as "/api/lens/session".`,
      });
    }
  } else if (rawEndpoint !== UNREADABLE) {
    endpoint = tokenEndpoint(rawEndpoint, sink);
  }
  if (mode === undefined) return {};
  return endpoint === undefined ? { mode } : { ai: { mode, tokenEndpoint: endpoint }, mode };
}

function appConfig(input: unknown, sink: Sink): ResolvedAppConfig | undefined {
  const base = defaults();
  if (input === undefined) return base;
  if (!isObject(input)) {
    sink.add({ code: 'invalid-type', path: '', message: `The FusionLens configuration must be an object such as {} or { "attach": "manual" }; got ${show(input)}.` });
    return undefined;
  }
  const entries = readObject(input, '', sink);
  if (!entries) return undefined;
  rejectUnknown(entries, APP_KEYS, '', sink, (key) => `Unknown option ${quote(key)}.`);

  let schemaVersion = base.schemaVersion;
  const rawVersion = given(entries, 'schemaVersion');
  // False when a version was given and is not one this SDK knows (reported here).
  let versionOk = true;
  if (rawVersion !== undefined) {
    if (rawVersion === 1 || rawVersion === 2) {
      schemaVersion = rawVersion;
    } else {
      versionOk = false;
      sink.add({
        code: typeof rawVersion === 'number' ? 'invalid-value' : 'invalid-type',
        path: '/schemaVersion',
        message: `"schemaVersion" must be the number ${SCHEMA_VERSIONS.join(' or ')} (2 is needed for "ai.mode": "customer"); got ${show(rawVersion)}.`,
      });
    }
  }

  let attach = base.attach;
  const rawAttach = given(entries, 'attach');
  if (rawAttach !== undefined) {
    attach = checkEnum(rawAttach, ATTACH, { path: '/attach', subject: '"attach"' }, sink) ?? attach;
  }

  let scope: string | undefined;
  const rawScope = given(entries, 'scope');
  if (rawScope !== undefined) {
    scope = checkString(rawScope, 256, 'a CSS selector for one element (a string)', { path: '/scope', subject: '"scope"' }, sink);
  }

  let tools = base.tools;
  const rawTools = given(entries, 'tools');
  if (rawTools !== undefined) tools = toolList(rawTools, sink) ?? tools;

  let ui = base.ui;
  const rawUi = given(entries, 'ui');
  if (rawUi !== undefined) ui = uiOptions(rawUi, sink) ?? ui;

  let ai = base.ai;
  const rawAi = given(entries, 'ai');
  if (rawAi !== undefined) {
    const checked = aiOptions(rawAi, sink);
    ai = checked.ai ?? ai;
    // The customer-model mode belongs to configuration version 2, stated explicitly.
    if (checked.mode === 'customer' && versionOk && entries.get('schemaVersion') !== UNREADABLE) {
      if (rawVersion === undefined) {
        sink.add({
          code: 'missing-required',
          path: '/schemaVersion',
          message: '"schemaVersion": 2 is required when "ai.mode" is "customer". Add "schemaVersion": 2 to the configuration.',
        });
      } else if (schemaVersion !== 2) {
        sink.add({
          code: 'conflicting-options',
          path: '/schemaVersion',
          message: `"schemaVersion" must be 2 when "ai.mode" is "customer"; got ${show(rawVersion)}. Set "schemaVersion": 2, or choose another "ai.mode".`,
        });
      }
    }
  }

  // Present only when the host gave it: absent means every method.
  let estimates: EstimateId[] | undefined;
  const rawEstimates = given(entries, 'estimates');
  if (rawEstimates !== undefined) estimates = estimateList(rawEstimates, sink);

  // Key order follows the spec's examples.
  const config: ResolvedAppConfig = { schemaVersion, attach, tools, ui, ai };
  const scoped: ResolvedAppConfig = scope === undefined ? config : { schemaVersion, attach, scope, tools, ui, ai };
  return estimates === undefined ? scoped : { ...scoped, estimates };
}

// ─── Per-view options (#/$defs/dataset) ──────────────────────────────────────

function fieldSpec(value: unknown, name: string, path: string, sink: Sink): FieldSpec | undefined {
  const who = `Field ${quote(name)}`;
  const at = (key: string): At => ({ path: pointer(path, key), subject: `${who}: "${key}"`, field: name });
  if (!isObject(value)) {
    sink.add({ code: 'invalid-type', path, field: name, message: `${who} must be declared with an object such as { "role": "measure" }; got ${show(value)}.` });
    return undefined;
  }
  const entries = readObject(value, path, sink);
  if (!entries) return undefined;
  rejectUnknown(entries, FIELD_KEYS, path, sink, (key) => `${who}: unknown option ${quote(key)}.`, name);

  const rawRole = entries.get('role');
  let role: FieldRole | undefined;
  if (rawRole === undefined) {
    problem(sink, 'missing-required', at('role'), `${who}: "role" is required. Set it to ${listOf(ROLES)}.`);
  } else if (rawRole !== UNREADABLE) {
    role = checkEnum(rawRole, ROLES, at('role'), sink);
  }

  /**
   * An option that belongs to one role. Declared on another role it is a conflict and its
   * value is not examined further. When the role itself is missing or invalid that has
   * already been reported, so the value is checked on its own terms.
   */
  const forRole = (key: string, needs: FieldRole): unknown => {
    const raw = given(entries, key);
    if (raw === undefined) return undefined;
    if (role !== undefined && role !== needs) {
      problem(sink, 'conflicting-options', at(key), `${who}: "${key}" is only allowed when "role" is "${needs}"; this field's role is "${role}". Remove "${key}" or change the role.`);
      return undefined;
    }
    return raw;
  };

  // A display name. Allowed for every role and independent of every other option.
  const rawLabel = given(entries, 'label');
  const label = rawLabel === undefined
    ? undefined
    : checkString(rawLabel, LABEL_MAX, 'a display name such as "Region" (a string)', at('label'), sink);

  // Other names a viewer may use. Allowed for every role, like the label.
  let aliases: string[] | undefined;
  const rawAliases = given(entries, 'aliases');
  if (rawAliases !== undefined) {
    const aliasesAt: At = { path: pointer(path, 'aliases'), subject: 'aliases', field: name };
    if (!isArray(rawAliases)) {
      problem(sink, 'invalid-type', aliasesAt, `${who}: "aliases" must be an array of up to ${ALIASES_MAX_ITEMS} names, for example ["overdue receivables"]; got ${show(rawAliases)}.`);
    } else {
      const checked = checkUniqueStrings(
        rawAliases, aliasesAt, sink,
        (item, itemAt) => checkString(item, ALIAS_MAX, 'a name viewers may use for this field, such as "overdue receivables" (a string)', itemAt, sink) !== undefined,
        false,
        `${who}: `,
      );
      if (checked.length > ALIASES_MAX_ITEMS) {
        problem(sink, 'invalid-value', aliasesAt, `${who}: "aliases" lists ${checked.length} names; at most ${ALIASES_MAX_ITEMS} are allowed.`);
      }
      if (checked.length >= 0) aliases = checked.items;
    }
  }

  const rawType = given(entries, 'type');
  const type = rawType === undefined ? undefined : checkEnum(rawType, TYPES, at('type'), sink);

  const rawFormat = forRole('format', 'time');
  const format = rawFormat === undefined ? undefined : checkEnum(rawFormat, FORMATS, at('format'), sink);

  const rawUnit = forRole('unit', 'measure');
  const unit = rawUnit === undefined
    ? undefined
    : checkString(rawUnit, UNIT_MAX, 'a short unit name such as "USD", "tickets" or "%"', at('unit'), sink);
  const isRate = unit === '%';

  const rawScale = forRole('percentScale', 'measure');
  const percentScale = rawScale === undefined ? undefined : checkEnum(rawScale, PERCENT_SCALES, at('percentScale'), sink);

  let currencyField: string | undefined;
  const rawCurrency = forRole('currencyField', 'measure');
  if (rawCurrency !== undefined) {
    if (isRate) {
      problem(sink, 'conflicting-options', at('currencyField'), `${who}: "currencyField" is not allowed when "unit" is "%". A rate has no currency; remove one of the two.`);
    } else {
      currencyField = checkName(rawCurrency, at('currencyField'), sink);
    }
  }

  const rawAggregation = forRole('aggregation', 'measure');
  const aggregation = rawAggregation === undefined ? undefined : checkEnum(rawAggregation, AGGREGATIONS, at('aggregation'), sink);

  // Dimensions only. false: the dimension's values are alternative versions of the same
  // figures, so nothing is added across them. Whether a measure adds up is "aggregation".
  let additive: boolean | undefined;
  const rawAdditive = given(entries, 'additive');
  if (rawAdditive !== undefined) {
    if (role !== undefined && role !== 'dimension') {
      const instead = role === 'measure'
        ? 'Whether a measure can be added up is declared with "aggregation" ("none", "sum" or "balance").'
        : 'It marks a dimension whose values are alternative versions of the same figures, such as Budget and Actual. Whether a measure can be added up is declared with "aggregation" on the measure.';
      problem(sink, 'conflicting-options', at('additive'), `${who}: "additive" is only allowed on a dimension; this field's role is "${role}". ${instead} Remove "additive".`);
    } else if (typeof rawAdditive !== 'boolean') {
      problem(sink, 'invalid-type', at('additive'), `${who}: "additive" must be true or false (false when the values are alternative versions of the same figures, such as Budget and Actual); got ${show(rawAdditive)}.`);
    } else {
      additive = rawAdditive;
    }
  }

  // The declared type has to agree with the role, then with the format.
  if (type !== undefined) {
    if (role === 'time' && type !== 'date' && type !== 'datetime') {
      problem(sink, 'conflicting-options', at('type'), `${who}: "type" must be "date" or "datetime" when "role" is "time"; got "${type}".`);
    } else if (role === 'measure' && type !== 'number') {
      problem(sink, 'conflicting-options', at('type'), `${who}: "type" must be "number" when "role" is "measure"; got "${type}".`);
    } else if (format === 'iso-instant' && type !== 'datetime') {
      problem(sink, 'conflicting-options', at('type'), `${who}: "type" must be "datetime" when "format" is "iso-instant"; got "${type}".`);
    } else if (format !== undefined && format !== 'iso-instant' && type !== 'date') {
      problem(sink, 'conflicting-options', at('type'), `${who}: "type" must be "date" when "format" is "${format}"; got "${type}".`);
    }
  }

  // A rate is declared with both "unit": "%" and a percentScale.
  if (percentScale !== undefined) {
    if (entries.get('unit') === undefined) {
      problem(sink, 'missing-required', at('unit'), `${who}: "unit": "%" is required when "percentScale" is set. Add it, or remove "percentScale".`);
    } else if (unit !== undefined && !isRate) {
      problem(sink, 'conflicting-options', at('percentScale'), `${who}: "percentScale" is only allowed when "unit" is "%"; the unit is ${quote(unit)}.`);
    }
  }
  if (isRate) {
    if (entries.get('percentScale') === undefined) {
      problem(sink, 'missing-required', at('percentScale'), `${who}: "percentScale" is required when "unit" is "%". Set it to "fraction" (0.025 means 2.5%) or "percent" (2.5 means 2.5%).`);
    }
    if (aggregation !== undefined && aggregation !== 'none') {
      problem(sink, 'conflicting-options', at('aggregation'), `${who}: "aggregation" must be "none" when "unit" is "%"; got "${aggregation}". Rates are never added.`);
    }
  }

  if (role === undefined) return undefined;
  const spec: FieldSpec = { role };
  if (label !== undefined) spec.label = label;
  if (aliases !== undefined) spec.aliases = aliases;
  if (type !== undefined) spec.type = type;
  if (format !== undefined) spec.format = format;
  if (unit !== undefined) spec.unit = unit;
  if (percentScale !== undefined) spec.percentScale = percentScale;
  if (currencyField !== undefined) spec.currencyField = currencyField;
  if (aggregation !== undefined) spec.aggregation = aggregation;
  // Written only when the host wrote it: absent means true, and no default is materialized.
  if (additive !== undefined) spec.additive = additive;
  return spec;
}

function fieldMap(value: unknown, sink: Sink): Record<string, FieldSpec> | undefined {
  if (!isObject(value)) {
    sink.add({ code: 'invalid-type', path: '/fields', message: `"fields" must be an object that maps field names to declarations, such as { "revenue": { "role": "measure" } }; got ${show(value)}.` });
    return undefined;
  }
  const entries = readObject(value, '/fields', sink);
  if (!entries) return undefined;
  const fields: Record<string, FieldSpec> = {};
  for (const [name, raw] of entries) {
    if (sink.full) break;
    const path = pointer('/fields', name);
    let nameOk = true;
    if (name.length === 0) {
      nameOk = false;
      sink.add({ code: 'invalid-value', path, field: name, message: '"fields" contains an empty field name. A field name is 1 to 128 characters long.' });
    } else if (name.length > NAME_MAX && codePointLength(name) > NAME_MAX) {
      nameOk = false;
      sink.add({ code: 'invalid-value', path, field: name, message: `The field name ${quote(name)} in "fields" must be at most ${NAME_MAX} characters long; got ${codePointLength(name)}.` });
    }
    if (raw === UNREADABLE) continue;
    const spec = fieldSpec(raw, name, path, sink);
    if (nameOk && spec !== undefined) setOwn(fields, name, spec);
  }
  return fields;
}

function rowKeyList(value: unknown, sink: Sink): string[] | undefined {
  const at: At = { path: '/rowKey', subject: 'rowKey' };
  if (!isArray(value)) {
    problem(sink, 'invalid-type', at, `"rowKey" must be an array of field names, for example ["month", "region"]; got ${show(value)}.`);
    return undefined;
  }
  const { items, length } = checkUniqueStrings(value, at, sink, (item, itemAt) => checkName(item, itemAt, sink) !== undefined, true);
  if (length === 0) {
    problem(sink, 'invalid-value', at, '"rowKey" must name at least one field, for example ["month", "region"]. Omit "rowKey" when rows have no key.');
  }
  return items;
}

function periodsSpec(value: unknown, sink: Sink): PeriodsSpec | undefined {
  const path = '/periods';
  if (!isObject(value)) {
    sink.add({ code: 'invalid-type', path, message: `"periods" must be an object such as { "field": "month", "grain": "month", "complete": ["2026-02", "2026-03"] }; got ${show(value)}.` });
    return undefined;
  }
  const entries = readObject(value, path, sink);
  if (!entries) return undefined;
  rejectUnknown(entries, PERIODS_KEYS, path, sink, (key) => `Unknown option "periods.${quote(key).slice(1, -1)}".`);

  let field: string | undefined;
  const rawField = entries.get('field');
  if (rawField === undefined) {
    sink.add({ code: 'missing-required', path: '/periods/field', message: '"periods.field" is required: name the time field the periods refer to.' });
  } else if (rawField !== UNREADABLE) {
    field = checkName(rawField, { path: '/periods/field', subject: '"periods.field"' }, sink);
  }

  let grain: (typeof GRAINS)[number] | undefined;
  const rawGrain = entries.get('grain');
  if (rawGrain === undefined) {
    sink.add({ code: 'missing-required', path: '/periods/grain', message: '"periods.grain" is required: set it to "day" or "month".' });
  } else if (rawGrain !== UNREADABLE) {
    grain = checkEnum(rawGrain, GRAINS, { path: '/periods/grain', subject: '"periods.grain"' }, sink);
  }

  let timeZone: string | undefined;
  const rawZone = given(entries, 'timeZone');
  if (rawZone !== undefined) {
    timeZone = checkString(rawZone, 64, 'an IANA time zone name such as "UTC" or "Europe/Warsaw"', { path: '/periods/timeZone', subject: '"periods.timeZone"' }, sink);
  }

  let complete: string[] | undefined;
  const rawComplete = entries.get('complete');
  const completeAt: At = { path: '/periods/complete', subject: 'periods.complete' };
  if (rawComplete === undefined) {
    problem(sink, 'missing-required', completeAt, '"periods.complete" is required: list the periods you attest are complete, for example ["2026-02", "2026-03"]. An empty list is allowed.');
  } else if (rawComplete !== UNREADABLE) {
    if (!isArray(rawComplete)) {
      problem(sink, 'invalid-type', completeAt, `"periods.complete" must be an array of period strings, for example ["2026-02", "2026-03"]; got ${show(rawComplete)}.`);
    } else {
      // The item pattern follows the grain. With no valid grain (already reported) only the type is checked.
      const pattern = grain === 'month' ? RE_MONTH : grain === 'day' ? RE_DAY : undefined;
      const written = grain === 'month' ? 'a month written as YYYY-MM, such as "2026-03"' : 'a day written as YYYY-MM-DD, such as "2026-03-02"';
      const checked = checkUniqueStrings(rawComplete, completeAt, sink, (item, itemAt) => {
        if (typeof item !== 'string') {
          problem(sink, 'invalid-type', itemAt, `${itemAt.subject} must be a period string such as "2026-03" or "2026-03-02"; got ${show(item)}.`);
          return false;
        }
        if (pattern !== undefined && !pattern.test(item)) {
          problem(sink, 'invalid-value', itemAt, `${itemAt.subject} must be ${written}, because "periods.grain" is "${grain}"; got ${show(item)}.`);
          return false;
        }
        return true;
      }, false);
      if (checked.length >= 0) complete = checked.items;
    }
  }

  if (field === undefined || grain === undefined || complete === undefined) return undefined;
  return timeZone === undefined ? { field, grain, complete } : { field, grain, timeZone, complete };
}

function controlTotals(value: unknown, sink: Sink): Record<string, string> | undefined {
  const path = '/partition/controlTotals';
  if (!isObject(value)) {
    sink.add({ code: 'invalid-type', path, message: `"partition.controlTotals" must be an object that maps periods to decimal strings, such as { "2026-03": "105000" }; got ${show(value)}.` });
    return undefined;
  }
  const entries = readObject(value, path, sink);
  if (!entries) return undefined;
  if (entries.size === 0) {
    sink.add({ code: 'invalid-value', path, message: '"partition.controlTotals" must hold at least one period total, such as { "2026-03": "105000" }. Omit it when you have no independent totals.' });
    return undefined;
  }
  const totals: Record<string, string> = {};
  for (const [period, raw] of entries) {
    if (sink.full) break;
    const at: At = { path: pointer(path, period), subject: '' };
    const periodOk = RE_CONTROL_PERIOD.test(period);
    if (!periodOk) {
      problem(sink, 'invalid-value', at, `"partition.controlTotals" keys must be periods written as YYYY-MM or YYYY-MM-DD, such as "2026-03"; got ${quote(period)}.`);
    }
    if (raw === UNREADABLE) continue;
    if (typeof raw !== 'string') {
      problem(sink, 'invalid-type', at, `The "partition.controlTotals" total for ${quote(period)} must be a decimal string such as "105000" or "-15.50", so that no precision is lost; got ${show(raw)}.`);
    } else if (!RE_DECIMAL.test(raw)) {
      problem(sink, 'invalid-value', at, `The "partition.controlTotals" total for ${quote(period)} must be a plain decimal string such as "105000" or "-15.50" (digits, an optional leading minus and decimal point; no exponent, separators or symbols); got ${show(raw)}.`);
    } else if (periodOk) {
      setOwn(totals, period, raw);
    }
  }
  return totals;
}

function partitionSpec(value: unknown, sink: Sink): PartitionSpec | undefined {
  const path = '/partition';
  if (!isObject(value)) {
    sink.add({ code: 'invalid-type', path, message: `"partition" must be an object such as { "field": "region", "measure": "revenue", "exclusive": true, "exhaustive": true }; got ${show(value)}.` });
    return undefined;
  }
  const entries = readObject(value, path, sink);
  if (!entries) return undefined;
  rejectUnknown(entries, PARTITION_KEYS, path, sink, (key) => `Unknown option "partition.${quote(key).slice(1, -1)}".`);

  const name = (key: 'field' | 'measure', purpose: string): string | undefined => {
    const raw = entries.get(key);
    if (raw === undefined) {
      sink.add({ code: 'missing-required', path: pointer(path, key), message: `"partition.${key}" is required: ${purpose}.` });
      return undefined;
    }
    return raw === UNREADABLE ? undefined : checkName(raw, { path: pointer(path, key), subject: `"partition.${key}"` }, sink);
  };
  const field = name('field', 'name the dimension whose values are the groups');
  const measure = name('measure', 'name the additive measure the groups divide');

  const attested = (key: 'exclusive' | 'exhaustive', meaning: string): boolean => {
    const raw = entries.get(key);
    if (raw === true) return true;
    if (raw === UNREADABLE) return false;
    const reason = `"partition.${key}" must be true: it is your attestation that ${meaning}. Remove "partition" if that does not hold`;
    sink.add(
      raw === undefined
        ? { code: 'missing-required', path: pointer(path, key), message: `${reason}.` }
        : { code: typeof raw === 'boolean' ? 'invalid-value' : 'invalid-type', path: pointer(path, key), message: `${reason}; got ${show(raw)}.` },
    );
    return false;
  };
  const exclusive = attested('exclusive', 'no row belongs to two groups');
  const exhaustive = attested('exhaustive', 'the groups cover the whole measure in this slice');

  let totals: Record<string, string> | undefined;
  const rawTotals = given(entries, 'controlTotals');
  if (rawTotals !== undefined) totals = controlTotals(rawTotals, sink);

  if (field === undefined || measure === undefined || !exclusive || !exhaustive) return undefined;
  const spec: PartitionSpec = { field, measure, exclusive: true, exhaustive: true };
  if (totals !== undefined) spec.controlTotals = totals;
  return spec;
}

function datasetOptions(input: unknown, sink: Sink): DatasetOptions | undefined {
  if (input === undefined) return {};
  if (!isObject(input)) {
    sink.add({ code: 'invalid-type', path: '', message: `The per-view options must be an object such as {} or { "fields": { "revenue": { "role": "measure" } } }; got ${show(input)}.` });
    return undefined;
  }
  const entries = readObject(input, '', sink);
  if (!entries) return undefined;
  rejectUnknown(entries, DATASET_KEYS, '', sink, (key) => `Unknown per-view option ${quote(key)}.`);

  const dataset: DatasetOptions = {};

  const rawFields = given(entries, 'fields');
  if (rawFields !== undefined) {
    const fields = fieldMap(rawFields, sink);
    if (fields !== undefined) dataset.fields = fields;
  }

  const rawRowKey = given(entries, 'rowKey');
  if (rawRowKey !== undefined) {
    const rowKey = rowKeyList(rawRowKey, sink);
    if (rowKey !== undefined) dataset.rowKey = rowKey;
  }

  const rawPeriods = given(entries, 'periods');
  if (rawPeriods !== undefined) {
    const periods = periodsSpec(rawPeriods, sink);
    if (periods !== undefined) dataset.periods = periods;
  }

  const rawPartition = given(entries, 'partition');
  if (rawPartition !== undefined) {
    const partition = partitionSpec(rawPartition, sink);
    if (partition !== undefined) dataset.partition = partition;
    // dependentRequired: a partition is meaningless without field declarations and periods.
    if (entries.get('fields') === undefined) {
      sink.add({ code: 'missing-required', path: '/fields', message: '"fields" is required when "partition" is set: declare the partition field and its measure there.' });
    }
    if (entries.get('periods') === undefined) {
      sink.add({ code: 'missing-required', path: '/periods', message: '"periods" is required when "partition" is set: name the time field, its grain and the complete periods.' });
    }
  }

  return dataset;
}

// ─── Public functions ────────────────────────────────────────────────────────

function run<T>(
  input: unknown,
  validate: (input: unknown, sink: Sink) => T | undefined,
  what: string,
): Validation<T> {
  const sink = createSink();
  let value: T | undefined;
  try {
    value = validate(input, sink);
  } catch {
    // Last line of defence: host objects are only read through guarded helpers.
    value = undefined;
    sink.add({ code: 'unreadable-option', path: '', message: `${what} could not be read. Pass a plain object.` });
  }
  if (value !== undefined && sink.list.length === 0) {
    return { ok: true, value, diagnostics: [] };
  }
  if (sink.list.length === 0) {
    sink.add({ code: 'unreadable-option', path: '', message: `${what} could not be read. Pass a plain object.` });
  }
  return { ok: false, diagnostics: sink.list };
}

export const validateAppConfig: ValidateAppConfigFn = (input) =>
  run(input, appConfig, 'The FusionLens configuration');

export const validateDataset: ValidateDatasetFn = (input) =>
  run(input, datasetOptions, 'The per-view options');
