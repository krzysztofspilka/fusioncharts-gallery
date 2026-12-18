/**
 * One field: who says what it means, whether every value agrees, and the normalized column.
 *
 * Meaning comes from the highest source that speaks: a host declaration, then chart
 * adapter metadata, then a session mapping, then inference from the values. A reading is
 * suggested from a sample and accepted only after it validates against every row. A
 * value that does not fit is never coerced or dropped: the field needs a mapping instead.
 */
import { Decimal } from '../core/decimal';
import { BAR_MAX_CATEGORIES } from '../core/limits';
import { looksLikeEpoch, parseTime } from '../core/time';
import type {
  Aggregation, Column, DateFormat, DeclaredType, Diagnostic, FieldHint, FieldProfile, FieldRole,
  FieldSource, FieldSpec, FieldStatus, PercentScale, PhysicalType, TimeGrain,
} from '../types';
import { isCurrencyCode } from './currency';
import { nameSignals, sentenceCase } from './names';
import type { NameSignals } from './names';
import { sampleOf, storedType } from './scan';
import type { Scan } from './scan';
import { SHAPES, SHAPE_NOUNS, classify, currencyToken, isDigitLike, parsePercentString } from './shapes';
import type { Shape } from './shapes';
import { describeValue, listAnd, mergeRows, plural, pointer, quantity, rowList } from './util';

export interface FieldContext {
  name: string;
  scan: Scan;
  /** The evenly spaced snapshot rows that suggestions are based on. */
  sample: readonly number[];
  host?: FieldSpec | undefined;
  adapter?: FieldHint | undefined;
  session?: FieldHint | undefined;
  /**
   * True for the label fields of a chart snapshot ("category", "series"). Their values are
   * axis or legend labels: dates in one unambiguous format, or categories. Never quantities.
   */
  labelAxis?: boolean;
}

export interface FieldOutcome {
  profile: FieldProfile;
  /** Present only when the whole column validated for a time, measure or dimension role. */
  column: Column | null;
  diagnostics: Diagnostic[];
}

type MeasureInfo = NonNullable<FieldProfile['measure']>;
type TimeInfo = NonNullable<FieldProfile['time']>;
type DeclaredSource = Exclude<FieldSource, 'inferred'>;

interface Draft {
  type: PhysicalType;
  role: FieldRole | null;
  status: FieldStatus;
  source: FieldSource;
  evidence: string[];
  usable: boolean;
  hidden: boolean;
  valid: number;
  invalid: number;
  time?: TimeInfo;
  measure?: MeasureInfo;
  alternatives?: string[];
  invalidRows?: readonly number[];
  column?: Column;
}

/** A role stated by the host, the chart adapter or the session, with what else they said. */
interface Meaning {
  source: DeclaredSource;
  role: FieldRole;
  type?: DeclaredType;
  format?: DateFormat;
  unit?: string;
  percentScale?: PercentScale;
  aggregation: Aggregation;
}

const LONG_TEXT_AVERAGE = 50;
const MAX_INVALID_SAMPLES = 5;

const KEEP_AS_CATEGORY = 'A category: set the role to "dimension" to keep every value as a label.';
const NOT_NEEDED = 'Not needed: set the role to "ignore".';
const NOT_COERCED = 'Nothing is coerced or dropped: the field is not used until this is resolved.';

// ───────── Who says what the field means ─────────

const ANALYTIC_KEYS = ['role', 'type', 'format', 'unit', 'percentScale', 'aggregation'] as const;
const REFINABLE_KEYS = ['role', 'type', 'format', 'unit', 'percentScale'] as const;

const speaks = (hint: FieldHint | undefined): hint is FieldHint =>
  hint !== undefined && ANALYTIC_KEYS.some((key) => hint[key] !== undefined);
const givesUnit = (hint: FieldHint | undefined): hint is FieldHint =>
  hint !== undefined && (hint.unit !== undefined || hint.percentScale !== undefined);

function resolveMeaning(ctx: FieldContext, diagnostics: Diagnostic[]): Meaning | null {
  const { name, host, adapter, session } = ctx;

  if (host) {
    if (speaks(session)) {
      diagnostics.push({
        code: 'session-mapping-ignored',
        severity: 'warning',
        field: name,
        message: `"${name}" is declared by the host, so the session correction for it was ignored. Changing a host declaration needs a host update.`,
      });
    }
    const meaning: Meaning = {
      source: 'host',
      role: host.role,
      // Only a host declaration makes a measure additive: a flow ("sum") or a stock ("balance").
      aggregation: host.role === 'measure' && (host.aggregation === 'sum' || host.aggregation === 'balance') ? host.aggregation : 'none',
    };
    if (host.type !== undefined) meaning.type = host.type;
    if (host.role === 'time') {
      const format = host.format ?? adapter?.format;
      if (format !== undefined) meaning.format = format;
    }
    if (host.role === 'measure') {
      // The unit and its scale travel together, from the highest source that gives either.
      const from = givesUnit(host) ? host : givesUnit(adapter) ? adapter : undefined;
      if (from) {
        meaning.unit = from.unit ?? '%';
        if (from.percentScale !== undefined) meaning.percentScale = from.percentScale;
      }
    }
    return meaning;
  }

  const asked = [adapter?.aggregation, session?.aggregation].find((value) => value === 'sum' || value === 'balance');
  if (asked !== undefined) {
    diagnostics.push({
      code: 'aggregation-not-declared',
      severity: 'warning',
      field: name,
      message: `Only a host declaration can make "${name}" additive. The "${asked}" hint was ignored, so its values are compared and ranked but never added.`,
    });
  }
  if (adapter && session) {
    const overridden = REFINABLE_KEYS.filter(
      (key) => adapter[key] !== undefined && session[key] !== undefined && adapter[key] !== session[key],
    );
    if (overridden.length > 0) {
      diagnostics.push({
        code: 'session-mapping-ignored',
        severity: 'info',
        field: name,
        message: `Chart metadata takes precedence over the session correction for "${name}" (${listAnd(overridden)}). A session mapping can add to chart metadata but not contradict it.`,
      });
    }
  }

  const from = (key: 'role' | 'type' | 'format'): DeclaredSource | undefined =>
    adapter?.[key] !== undefined ? 'adapter' : session?.[key] !== undefined ? 'session' : undefined;
  const type = adapter?.type ?? session?.type;
  const format = adapter?.format ?? session?.format;
  const unitHint = givesUnit(adapter) ? adapter : givesUnit(session) ? session : undefined;
  const unitSource: DeclaredSource | undefined = unitHint === undefined ? undefined : unitHint === adapter ? 'adapter' : 'session';

  let role = adapter?.role ?? session?.role;
  let source = from('role');
  if (role === undefined) {
    // No role was given, but what was given implies one.
    if (format !== undefined) {
      role = 'time';
      source = from('format');
    } else if (unitHint !== undefined) {
      role = 'measure';
      source = unitSource;
    } else if (type === 'date' || type === 'datetime') {
      role = 'time';
      source = from('type');
    } else if (type === 'string' || type === 'boolean') {
      role = 'dimension';
      source = from('type');
    }
  }
  if (role === undefined || source === undefined) return null;

  const meaning: Meaning = { source, role, aggregation: 'none' };
  if (type !== undefined) meaning.type = type;
  if (role === 'time' && format !== undefined) meaning.format = format;
  if (role === 'measure' && unitHint !== undefined) {
    meaning.unit = unitHint.unit ?? '%';
    if (unitHint.percentScale !== undefined) meaning.percentScale = unitHint.percentScale;
  }
  return meaning;
}

const ROLE_NOUN: Readonly<Record<FieldRole, string>> = {
  time: 'a time field',
  measure: 'a measure',
  dimension: 'a dimension',
  id: 'an identifier',
  ignore: 'a field to ignore',
};

function declaredAs(meaning: Meaning): string {
  const noun = ROLE_NOUN[meaning.role];
  if (meaning.source === 'host') return `Declared by the host as ${noun}`;
  if (meaning.source === 'adapter') return `Described by the chart as ${noun}`;
  return `Mapped in this session as ${noun}`;
}

// ───────── Reading whole columns ─────────

interface NumberRead {
  values: (Decimal | null)[];
  /** Rows holding a canonical number with a percent suffix ("2.5%"). */
  percentRows: number[];
  /** Rows holding anything that is neither a plain number nor a percent string. */
  invalidRows: number[];
}

function readNumbers(scan: Scan): NumberRead {
  const values = new Array<Decimal | null>(scan.values.length).fill(null);
  const percentRows: number[] = [];
  const invalidRows: number[] = [];
  for (const row of scan.present) {
    const raw = scan.values[row];
    let parsed: Decimal | null = null;
    if (typeof raw === 'number') {
      parsed = Decimal.fromNumber(raw);
    } else if (typeof raw === 'string') {
      parsed = Decimal.fromCanonical(raw);
      if (parsed === null) {
        parsed = parsePercentString(raw);
        if (parsed !== null) percentRows.push(row);
      }
    }
    if (parsed === null) invalidRows.push(row);
    else values[row] = parsed;
  }
  return { values, percentRows, invalidRows };
}

const GRAIN_OF: Readonly<Record<DateFormat, TimeGrain>> = {
  'YYYY-MM': 'month',
  'YYYY-MM-DD': 'day',
  'DD/MM/YYYY': 'day',
  'MM/DD/YYYY': 'day',
  'iso-instant': 'instant',
};
const DATE_FORMATS: readonly DateFormat[] = ['YYYY-MM-DD', 'YYYY-MM', 'DD/MM/YYYY', 'MM/DD/YYYY'];
const ALL_FORMATS: readonly DateFormat[] = [...DATE_FORMATS, 'iso-instant'];

const FORMAT_NOUN: Readonly<Record<DateFormat, readonly [string, string]>> = {
  'YYYY-MM': ['an ISO month (YYYY-MM)', 'ISO months (YYYY-MM)'],
  'YYYY-MM-DD': ['an ISO date (YYYY-MM-DD)', 'ISO dates (YYYY-MM-DD)'],
  'DD/MM/YYYY': ['a DD/MM/YYYY date', 'DD/MM/YYYY dates'],
  'MM/DD/YYYY': ['an MM/DD/YYYY date', 'MM/DD/YYYY dates'],
  'iso-instant': ['an offset-qualified ISO timestamp', 'offset-qualified ISO timestamps'],
};

interface TimeRead {
  format: DateFormat;
  keys: (string | null)[];
  invalidRows: number[];
}

function readTimes(scan: Scan, format: DateFormat): TimeRead {
  const keys = new Array<string | null>(scan.values.length).fill(null);
  const invalidRows: number[] = [];
  for (const row of scan.present) {
    const parsed = parseTime(scan.values[row], format);
    if (parsed === null) invalidRows.push(row);
    else keys[row] = parsed.key;
  }
  return { format, keys, invalidRows };
}

function timeDraft(read: TimeRead, scan: Scan, source: FieldSource, status: FieldStatus, evidence: string[]): Draft {
  const grain = GRAIN_OF[read.format];
  return {
    type: grain === 'instant' ? 'datetime' : 'date',
    role: 'time',
    status,
    source,
    evidence,
    usable: true,
    hidden: false,
    valid: scan.present.length,
    invalid: 0,
    time: { format: read.format, grain },
    column: { kind: 'time', keys: read.keys, grain },
  };
}

const GRAIN_NOTE: Readonly<Record<TimeGrain, string>> = {
  month: 'Month values are calendar months and never shift with a time zone.',
  day: 'Date-only values are calendar dates and never shift with a time zone.',
  instant: 'Offset-qualified timestamps keep the instant.',
};

// ───────── Fields that get no column ─────────

function emptyDraft(ctx: FieldContext, meaning: Meaning | null, diagnostics: Diagnostic[]): Draft {
  const evidence = ['Every value is missing (null, undefined or blank), so no role is suggested.'];
  if (meaning) {
    evidence.push(`${declaredAs(meaning)}, but there is nothing to check it against.`);
    if (meaning.source === 'host') {
      diagnostics.push({
        code: 'empty-field',
        severity: 'warning',
        field: ctx.name,
        path: pointer('/fields', ctx.name),
        message: `"${ctx.name}" is declared as ${ROLE_NOUN[meaning.role]}, but every value is missing in this snapshot, so it cannot be used.`,
      });
    }
  }
  return {
    type: 'empty',
    role: null,
    status: meaning ? 'confirmed' : 'inferred',
    source: meaning?.source ?? 'inferred',
    evidence,
    usable: false,
    hidden: false,
    valid: 0,
    invalid: 0,
  };
}

function identifierDraft(scan: Scan, source: FieldSource, status: FieldStatus, evidence: string[]): Draft {
  return {
    type: storedType(scan),
    role: 'id',
    status,
    source,
    evidence: [...evidence, 'Hidden from suggested measures, grouping and the evidence table.'],
    usable: false,
    hidden: true,
    valid: scan.present.length,
    invalid: 0,
  };
}

function sensitiveDraft(scan: Scan, reason: string): Draft {
  return {
    type: storedType(scan),
    role: null,
    status: 'inferred',
    source: 'inferred',
    evidence: [reason, 'Likely sensitive: hidden and given no analytic role.'],
    usable: false,
    hidden: true,
    valid: scan.present.length,
    invalid: 0,
  };
}

/** An inferred field with competing readings and no way to choose between them. */
function unresolvedDraft(
  ctx: FieldContext,
  diagnostics: Diagnostic[],
  options: { code: string; evidence: string[]; alternatives: string[]; type?: PhysicalType; invalidRows?: readonly number[] },
): Draft {
  const present = ctx.scan.present.length;
  const invalid = options.invalidRows?.length ?? 0;
  diagnostics.push({
    code: options.code,
    severity: 'warning',
    field: ctx.name,
    message: `"${ctx.name}" needs a mapping. ${options.evidence[0]}`,
  });
  const draft: Draft = {
    type: options.type ?? storedType(ctx.scan),
    role: null,
    status: 'needs-mapping',
    source: 'inferred',
    evidence: options.evidence,
    usable: false,
    hidden: false,
    valid: present - invalid,
    invalid,
    alternatives: options.alternatives,
  };
  if (options.invalidRows && invalid > 0) draft.invalidRows = options.invalidRows;
  return draft;
}

// ───────── A stated role, checked against every value ─────────

function conflictDraft(
  ctx: FieldContext,
  meaning: Meaning,
  diagnostics: Diagnostic[],
  problem: { misfit: readonly [string, string]; invalidRows: readonly number[]; alternatives?: string[] },
): Draft {
  const present = ctx.scan.present.length;
  const bad = problem.invalidRows.length;
  const detail =
    `${declaredAs(meaning)}, but ${quantity(bad)} of ${plural(present, 'value')} ` +
    `${bad === 1 ? problem.misfit[0] : problem.misfit[1]} (${rowList(problem.invalidRows)}).`;
  const fix = meaning.source === 'host' ? 'declaration or the data' : 'mapping or the data';
  const message = `"${ctx.name}" is ${detail.charAt(0).toLowerCase()}${detail.slice(1)} The field needs a mapping, and tools that depend on it stay disabled until the ${fix} is corrected.`;
  if (meaning.source === 'host') {
    diagnostics.push({ code: 'declaration-conflict', severity: 'error', field: ctx.name, path: pointer('/fields', ctx.name), message });
  } else {
    diagnostics.push({
      code: meaning.source === 'adapter' ? 'adapter-hint-conflict' : 'session-mapping-conflict',
      severity: 'warning',
      field: ctx.name,
      message,
    });
  }
  const draft: Draft = {
    type: storedType(ctx.scan),
    role: null,
    status: 'needs-mapping',
    source: meaning.source,
    evidence: [detail, NOT_COERCED],
    usable: false,
    hidden: false,
    valid: present - bad,
    invalid: bad,
    invalidRows: problem.invalidRows,
  };
  if (problem.alternatives) draft.alternatives = problem.alternatives;
  return draft;
}

/** A stated role that the values neither confirm nor contradict: a choice is still open. */
function openChoiceDraft(
  ctx: FieldContext,
  meaning: Meaning | null,
  diagnostics: Diagnostic[],
  options: { code: string; evidence: string[]; alternatives: string[] },
): Draft {
  const diagnostic: Diagnostic = {
    code: options.code,
    severity: meaning?.source === 'host' ? 'error' : 'warning',
    field: ctx.name,
    message: `"${ctx.name}" needs a mapping. ${options.evidence[0]}`,
  };
  if (meaning?.source === 'host') diagnostic.path = pointer('/fields', ctx.name);
  diagnostics.push(diagnostic);
  return {
    type: storedType(ctx.scan),
    role: null,
    status: 'needs-mapping',
    source: meaning?.source ?? 'inferred',
    evidence: meaning ? [...options.evidence, `${declaredAs(meaning)}, which does not settle it.`] : options.evidence,
    usable: false,
    hidden: false,
    valid: ctx.scan.present.length,
    invalid: 0,
    alternatives: options.alternatives,
  };
}

function ambiguousSlashDraft(ctx: FieldContext, meaning: Meaning | null, diagnostics: Diagnostic[]): Draft {
  return openChoiceDraft(ctx, meaning, diagnostics, {
    code: 'ambiguous-date',
    evidence: [
      'Every value is a slash date that reads as both DD/MM/YYYY and MM/DD/YYYY.',
      'The browser locale is never used to decide between them.',
    ],
    alternatives: [
      'DD/MM/YYYY: the day comes first.',
      'MM/DD/YYYY: the month comes first.',
      'A category: set the role to "dimension" to keep the original labels.',
    ],
  });
}

function looksSensitive(ctx: FieldContext): boolean {
  if (nameSignals(ctx.name).sensitive !== null) return true;
  const rows = sampleOf(ctx.scan, ctx.sample);
  let emails = 0;
  for (const row of rows) if (classify(ctx.scan.values[row]) === 'email') emails += 1;
  return rows.length > 0 && emails * 2 >= rows.length;
}

function declaredDimension(ctx: FieldContext, meaning: Meaning, diagnostics: Diagnostic[]): Draft {
  const { scan } = ctx;
  const values = new Array<string | null>(scan.values.length).fill(null);
  const invalidRows: number[] = [];
  for (const row of scan.present) {
    const raw = scan.values[row];
    let label: string | null = null;
    switch (meaning.type) {
      case 'string':
      case 'date':
      case 'datetime':
        if (typeof raw === 'string') label = raw;
        break;
      case 'boolean':
        if (typeof raw === 'boolean') label = String(raw);
        else if (raw === 'true' || raw === 'false') label = raw;
        break;
      case 'number':
        if ((typeof raw === 'number' || typeof raw === 'string') && Decimal.parse(raw) !== null) label = String(raw);
        break;
      default:
        if (typeof raw === 'string') label = raw;
        else if ((typeof raw === 'number' && Number.isFinite(raw)) || typeof raw === 'boolean') label = String(raw);
    }
    if (label === null) invalidRows.push(row);
    else values[row] = label;
  }
  if (invalidRows.length > 0) {
    const misfit: Record<string, readonly [string, string]> = {
      string: ['is not text', 'are not text'],
      date: ['is not text', 'are not text'],
      datetime: ['is not text', 'are not text'],
      boolean: ['is not a boolean', 'are not booleans'],
      number: ['is not a finite number or a plain numeric string', 'are not finite numbers or plain numeric strings'],
      any: ['is not text, a number or a boolean', 'are not text, numbers or booleans'],
    };
    return conflictDraft(ctx, meaning, diagnostics, { misfit: misfit[meaning.type ?? 'any'] as readonly [string, string], invalidRows });
  }
  const typed = meaning.type !== undefined ? ` of type ${meaning.type}` : '';
  return {
    type: meaning.type ?? storedType(scan),
    role: 'dimension',
    status: 'confirmed',
    source: meaning.source,
    evidence: [`${declaredAs(meaning)}${typed}.`, 'Every value fits and is kept as its label.'],
    usable: true,
    hidden: false,
    valid: scan.present.length,
    invalid: 0,
    column: { kind: 'dimension', values },
  };
}

const NOT_A_NUMBER: readonly [string, string] = [
  'is not a finite number or a plain numeric string',
  'are not finite numbers or plain numeric strings',
];
const NOT_ADDITIVE = 'Not declared additive: values are compared and ranked, never summed.';
/** Units that say "rate" in words. The schema only treats the unit "%" as one. */
const RE_RATE_LIKE_UNIT = /^(?:percent|percentage|pct|per cent|percent(?:age)? points?)$/i;
const RATE_NOTE = 'A rate: compared in percentage points, never summed.';

function declaredMeasure(ctx: FieldContext, meaning: Meaning, diagnostics: Diagnostic[]): Draft {
  const { scan, name } = ctx;
  const present = scan.present.length;
  const read = readNumbers(scan);
  let unit = meaning.unit;
  let scale = meaning.percentScale;
  let invalidRows = read.invalidRows;
  let suffixSetsScale = false;

  if (unit === '%') {
    if (scale === undefined && read.percentRows.length === present) {
      scale = 'percent';
      suffixSetsScale = true;
    }
    // A "2.5%" string is in percent: it cannot be a stored fraction.
    if (scale === 'fraction') invalidRows = mergeRows(invalidRows, read.percentRows);
  } else if (read.percentRows.length > 0) {
    if (unit === undefined && read.percentRows.length === present) {
      unit = '%';
      scale = 'percent';
      suffixSetsScale = true;
    } else {
      invalidRows = mergeRows(invalidRows, read.percentRows);
    }
  }

  if (invalidRows.length > 0) {
    return conflictDraft(ctx, meaning, diagnostics, { misfit: NOT_A_NUMBER, invalidRows });
  }
  if (unit === '%' && scale === undefined) {
    return openChoiceDraft(ctx, meaning, diagnostics, {
      code: 'rate-scale-missing',
      evidence: ['A rate (unit "%") without a scale: 0.025 could mean 2.5% or 0.025%.'],
      alternatives: [
        'percentScale "fraction": the stored 0.025 means 2.5%.',
        'percentScale "percent": the stored 2.5 means 2.5%.',
      ],
    });
  }

  const isRate = unit === '%';
  let aggregation = meaning.aggregation;
  if (isRate && aggregation !== 'none') {
    const refused = aggregation;
    aggregation = 'none';
    diagnostics.push({
      code: 'rate-not-additive',
      severity: 'warning',
      field: name,
      path: pointer(pointer('/fields', name), 'aggregation'),
      message: `"${name}" is a rate, and rates are never added, across groups or across time. The declared aggregation "${refused}" was not applied.`,
    });
  }

  // "percent" is a unit like any other to the schema: only "%" with a scale declares a rate.
  const rateLikeUnit = !isRate && unit !== undefined && RE_RATE_LIKE_UNIT.test(unit.trim());
  if (rateLikeUnit) {
    const diagnostic: Diagnostic = {
      code: 'unit-looks-like-rate',
      severity: 'warning',
      field: name,
      message:
        `"${name}" has the unit "${unit}", which reads as a rate but does not declare one` +
        `${aggregation !== 'none' ? `, and its aggregation "${aggregation}" lets the values be totalled` : ''}. ` +
        'A rate is declared with unit "%" and percentScale "percent" or "fraction": it is then compared in percentage points and never summed.',
    };
    if (meaning.source === 'host') diagnostic.path = pointer(pointer('/fields', name), 'unit');
    diagnostics.push(diagnostic);
  }

  const values = isRate && scale === 'fraction' ? read.values.map((value) => (value === null ? null : value.shift(2))) : read.values;
  const measure: MeasureInfo = { isRate, aggregation };
  if (unit !== undefined) measure.unit = unit;
  if (!isRate && isCurrencyCode(unit)) measure.currency = unit;
  if (isRate && scale !== undefined) measure.percentScale = scale;

  const evidence = [`${declaredAs(meaning)}.`, 'Every value is a finite number or a plain numeric string.'];
  if (isRate) {
    evidence.push(
      suffixSetsScale
        ? 'The percent suffix on every value establishes the scale: percent.'
        : scale === 'fraction'
          ? 'Stored as fractions (0.025 means 2.5%) and normalized to percent units.'
          : 'Stored in percent units (2.5 means 2.5%).',
      RATE_NOTE,
    );
  } else {
    if (unit !== undefined) evidence.push(measure.currency ? `Unit ${unit}, a valid ISO 4217 currency code.` : `Unit "${unit}".`);
    if (rateLikeUnit) evidence.push('The unit reads as a rate, but only unit "%" with a percentScale declares one: this is treated as an ordinary quantity.');
    evidence.push(
      aggregation === 'sum'
        ? 'Declared additive: values may be summed.'
        : aggregation === 'balance'
          ? 'Declared a balance: values may be added across groups at one date, never across dates.'
          : NOT_ADDITIVE,
    );
  }

  return {
    type: 'number',
    role: 'measure',
    status: 'confirmed',
    source: meaning.source,
    evidence,
    usable: true,
    hidden: false,
    valid: present,
    invalid: 0,
    measure,
    column: { kind: 'measure', values },
  };
}

function declaredTime(ctx: FieldContext, meaning: Meaning, diagnostics: Diagnostic[]): Draft {
  const { scan } = ctx;
  const present = scan.present.length;

  if (meaning.format !== undefined) {
    const read = readTimes(scan, meaning.format);
    if (read.invalidRows.length > 0) {
      const [one, many] = FORMAT_NOUN[meaning.format];
      return conflictDraft(ctx, meaning, diagnostics, {
        misfit: [`is not ${one}`, `are not ${many}`],
        invalidRows: read.invalidRows,
      });
    }
    return timeDraft(read, scan, meaning.source, 'confirmed', [
      `${declaredAs(meaning)} with format ${meaning.format}.`,
      `Every value is ${FORMAT_NOUN[meaning.format][0]}.`,
      GRAIN_NOTE[GRAIN_OF[meaning.format]],
    ]);
  }

  // A time role without a format: the values have to settle it on their own.
  const candidates = meaning.type === 'datetime' ? (['iso-instant'] as const) : meaning.type === 'date' ? DATE_FORMATS : ALL_FORMATS;
  const reads = candidates.map((format) => readTimes(scan, format));
  const fits = reads.filter((read) => read.invalidRows.length === 0);
  if (fits.length === 1) {
    const read = fits[0] as TimeRead;
    return timeDraft(read, scan, meaning.source, 'confirmed', [
      `${declaredAs(meaning)}.`,
      `No format was given; every value is ${FORMAT_NOUN[read.format][0]}, and no other supported format fits.`,
      GRAIN_NOTE[GRAIN_OF[read.format]],
    ]);
  }
  if (fits.length > 1) return ambiguousSlashDraft(ctx, meaning, diagnostics);

  const best = reads.reduce((a, b) => (b.invalidRows.length < a.invalidRows.length ? b : a));
  const nothingFits = best.invalidRows.length === present;
  const [one, many] = FORMAT_NOUN[best.format];
  return conflictDraft(ctx, meaning, diagnostics, {
    misfit: nothingFits
      ? ['is not a date in a supported format', 'are not dates in a supported format']
      : [`is not ${one} like the rest`, `are not ${many} like the rest`],
    invalidRows: best.invalidRows,
    alternatives: [
      'A time: supply every value in one supported format (YYYY-MM, YYYY-MM-DD, DD/MM/YYYY, MM/DD/YYYY or an offset-qualified ISO timestamp).',
      KEEP_AS_CATEGORY,
    ],
  });
}

function declaredDraft(ctx: FieldContext, meaning: Meaning, diagnostics: Diagnostic[]): Draft {
  const { scan } = ctx;
  switch (meaning.role) {
    case 'id':
      return identifierDraft(scan, meaning.source, 'confirmed', [`${declaredAs(meaning)}.`]);
    case 'ignore': {
      const hidden = looksSensitive(ctx);
      return {
        type: storedType(scan),
        role: 'ignore',
        status: 'confirmed',
        source: meaning.source,
        evidence: hidden
          ? [`${declaredAs(meaning)}.`, 'Likely sensitive, so it is also hidden.']
          : [`${declaredAs(meaning)}.`],
        usable: false,
        hidden,
        valid: scan.present.length,
        invalid: 0,
      };
    }
    case 'dimension':
      return declaredDimension(ctx, meaning, diagnostics);
    case 'measure':
      return declaredMeasure(ctx, meaning, diagnostics);
    case 'time':
      return declaredTime(ctx, meaning, diagnostics);
  }
}

// ───────── Inference from the values ─────────

/** A single lossless interpretation suggested by the sample and then checked against every row. */
type Reading =
  | { kind: 'number' }
  | { kind: 'rate' }
  | { kind: 'time'; format: DateFormat }
  | { kind: 'flag' }
  | { kind: 'text' };

function countShapes(scan: Scan, rows: readonly number[]): Record<Shape, number> {
  const counts = {} as Record<Shape, number>;
  for (const shape of SHAPES) counts[shape] = 0;
  for (const row of rows) counts[classify(scan.values[row])] += 1;
  return counts;
}

function describeShapes(counts: Readonly<Record<Shape, number>>): string {
  // Number primitives and numeric strings read the same way, so they are counted together.
  const merged: [number, readonly [string, string]][] = [];
  const numbers = counts.number + counts.numstr;
  if (numbers > 0) merged.push([numbers, SHAPE_NOUNS.number]);
  for (const shape of SHAPES) {
    if (shape === 'number' || shape === 'numstr' || counts[shape] === 0) continue;
    merged.push([counts[shape], SHAPE_NOUNS[shape]]);
  }
  merged.sort((a, b) => b[0] - a[0]);
  return listAnd(merged.map(([count, noun]) => plural(count, noun[0], noun[1])));
}

function readingNouns(reading: Reading): { many: string; role: string } {
  switch (reading.kind) {
    case 'number':
      return { many: 'plain numbers', role: 'A measure' };
    case 'rate':
      return { many: 'percent strings', role: 'A rate' };
    case 'time':
      return { many: FORMAT_NOUN[reading.format][1], role: 'A time field' };
    case 'flag':
      return { many: 'booleans', role: 'A flag' };
    case 'text':
      return { many: 'text', role: 'A category' };
  }
}

function mixedDraft(ctx: FieldContext, diagnostics: Diagnostic[], reading: Reading, badRows: readonly number[]): Draft {
  const { scan, name } = ctx;
  const present = scan.present.length;
  const bad = badRows.length;
  const good = present - bad;
  const nouns = readingNouns(reading);
  const summary =
    `expected ${nouns.many}, but ${quantity(bad)} of ${plural(present, 'value')} ` +
    `${bad === 1 ? 'is' : 'are'} something else (${rowList(badRows)})`;
  diagnostics.push({
    code: 'mixed-types',
    severity: 'warning',
    field: name,
    message: `"${name}" mixes value types: ${summary}. It needs a mapping before it can be used; nothing is coerced or dropped.`,
  });
  const alternatives = [`${nouns.role}: correct the ${plural(bad, 'other value')} at the source.`];
  if (reading.kind !== 'text') alternatives.push(KEEP_AS_CATEGORY);
  alternatives.push(NOT_NEEDED);
  return {
    type: 'mixed',
    role: null,
    status: 'needs-mapping',
    source: 'inferred',
    evidence: [`Mixed values: ${summary}.`, NOT_COERCED],
    usable: false,
    hidden: false,
    valid: good,
    invalid: bad,
    invalidRows: badRows,
    alternatives,
  };
}

function textDraft(ctx: FieldContext, signals: NameSignals, sampleRows: readonly number[], values: (string | null)[]): Draft {
  const { scan } = ctx;
  const present = scan.present.length;
  let length = 0;
  for (const row of sampleRows) {
    const value = scan.values[row];
    if (typeof value === 'string') length += value.length;
  }
  if (sampleRows.length > 0 && length / sampleRows.length > LONG_TEXT_AVERAGE) {
    return sensitiveDraft(scan, 'Long free text, not a category.');
  }
  if (signals.personalName && scan.distinct > BAR_MAX_CATEGORIES && scan.distinct * 10 >= present * 9) {
    return sensitiveDraft(scan, 'The field name suggests the name of a person or account, and nearly every value is different.');
  }
  const evidence = [
    'Every value is text: read as a category.',
    `${plural(scan.distinct, 'distinct value')} in ${plural(present, 'row')} with a value.`,
  ];
  return {
    type: 'string',
    role: 'dimension',
    status: 'inferred',
    source: 'inferred',
    evidence,
    usable: true,
    hidden: false,
    valid: present,
    invalid: 0,
    column: { kind: 'dimension', values },
  };
}

/** Validate a suggested reading against every row. Any misfit makes the field mixed. */
function tryReading(
  ctx: FieldContext,
  diagnostics: Diagnostic[],
  reading: Reading,
  signals: NameSignals,
  sampleRows: readonly number[],
): Draft {
  const { scan } = ctx;
  const present = scan.present.length;
  const base = { status: 'inferred', source: 'inferred', usable: true, hidden: false, valid: present, invalid: 0 } as const;

  switch (reading.kind) {
    case 'number': {
      const read = readNumbers(scan);
      const badRows = mergeRows(read.invalidRows, read.percentRows);
      if (badRows.length > 0) return mixedDraft(ctx, diagnostics, reading, badRows);
      const stored = scan.stored.string === 0
        ? 'Every value is a finite number.'
        : scan.stored.number === 0
          ? 'Every value is a plain numeric string.'
          : 'Every value is a finite number or a plain numeric string.';
      return {
        ...base,
        type: 'number',
        role: 'measure',
        evidence: [stored, NOT_ADDITIVE],
        measure: { isRate: false, aggregation: 'none' },
        column: { kind: 'measure', values: read.values },
      };
    }
    case 'rate': {
      const read = readNumbers(scan);
      if (read.percentRows.length !== present) {
        const percent = new Set(read.percentRows);
        return mixedDraft(ctx, diagnostics, reading, scan.present.filter((row) => !percent.has(row)));
      }
      return {
        ...base,
        type: 'number',
        role: 'measure',
        evidence: ['Every value is a plain number with a percent suffix, which establishes the scale: a rate in percent.', RATE_NOTE],
        measure: { unit: '%', isRate: true, percentScale: 'percent', aggregation: 'none' },
        column: { kind: 'measure', values: read.values },
      };
    }
    case 'time': {
      const read = readTimes(scan, reading.format);
      if (read.invalidRows.length > 0) return mixedDraft(ctx, diagnostics, reading, read.invalidRows);
      return timeDraft(read, scan, 'inferred', 'inferred', [
        `Every value is ${FORMAT_NOUN[reading.format][0]}.`,
        GRAIN_NOTE[GRAIN_OF[reading.format]],
      ]);
    }
    case 'flag': {
      const values = new Array<string | null>(scan.values.length).fill(null);
      const badRows: number[] = [];
      for (const row of scan.present) {
        const raw = scan.values[row];
        if (typeof raw === 'boolean') values[row] = String(raw);
        else badRows.push(row);
      }
      if (badRows.length > 0) return mixedDraft(ctx, diagnostics, reading, badRows);
      return {
        ...base,
        type: 'boolean',
        role: 'dimension',
        evidence: ['Every value is a boolean: read as a flag, a two-value category.'],
        column: { kind: 'dimension', values },
      };
    }
    case 'text': {
      const values = new Array<string | null>(scan.values.length).fill(null);
      const badRows: number[] = [];
      for (const row of scan.present) {
        const raw = scan.values[row];
        if (typeof raw === 'string') values[row] = raw;
        else badRows.push(row);
      }
      if (badRows.length > 0) return mixedDraft(ctx, diagnostics, reading, badRows);
      return textDraft(ctx, signals, sampleRows, values);
    }
  }
}

function inferSlash(ctx: FieldContext, diagnostics: Diagnostic[]): Draft {
  const { scan } = ctx;
  const dayFirst = readTimes(scan, 'DD/MM/YYYY');
  const monthFirst = readTimes(scan, 'MM/DD/YYYY');
  const dayFits = dayFirst.invalidRows.length === 0;
  const monthFits = monthFirst.invalidRows.length === 0;
  if (dayFits && monthFits) return ambiguousSlashDraft(ctx, null, diagnostics);
  if (dayFits || monthFits) {
    const read = dayFits ? dayFirst : monthFirst;
    const other = dayFits ? 'MM/DD/YYYY' : 'DD/MM/YYYY';
    return timeDraft(read, scan, 'inferred', 'inferred', [
      `Every value is a slash date that reads as ${read.format}; ${other} does not fit every value, so it is ruled out.`,
      'Read from the values, never from the browser locale. Declare the format to confirm it.',
      GRAIN_NOTE.day,
    ]);
  }
  const better = dayFirst.invalidRows.length <= monthFirst.invalidRows.length ? dayFirst : monthFirst;
  return mixedDraft(ctx, diagnostics, { kind: 'time', format: better.format }, better.invalidRows);
}

function inferFormatted(ctx: FieldContext, diagnostics: Diagnostic[], sampleRows: readonly number[]): Draft {
  const { scan } = ctx;
  const tokens = new Set<string>();
  for (const row of sampleRows) {
    const token = currencyToken(scan.values[row]);
    if (token !== null) tokens.add(token);
  }
  const written = [...tokens];
  if (written.length > 1) {
    return unresolvedDraft(ctx, diagnostics, {
      code: 'mixed-currency',
      evidence: [
        `Formatted amounts in more than one currency (${listAnd(written)}).`,
        'A symbol or a formatted string is a hint, not a number: the values are not parsed, converted or added.',
      ],
      alternatives: [
        'One currency: supply plain numbers and declare the unit, for example unit "USD".',
        'Several currencies: supply plain numbers with a currency code on each row and declare currencyField.',
        'A category: set the role to "dimension" to keep the original labels.',
      ],
    });
  }
  const token = written[0];
  const evidence = token === undefined
    ? [
        'Formatted numbers (separators, signs or spacing), not plain numeric values.',
        'Separators mean different things in different locales, so the values are not parsed.',
      ]
    : [
        `Formatted amounts written with "${token}", not plain numeric values.`,
        isCurrencyCode(token)
          ? `${token} is an ISO 4217 code: it can label the currency once the values are plain numbers.`
          : `"${token}" is a symbol, not a validated currency: declare an ISO 4217 code as the unit.`,
      ];
  return unresolvedDraft(ctx, diagnostics, {
    code: 'formatted-number',
    evidence,
    alternatives: [
      'A number: supply plain numeric values such as 1234.5 and declare the unit.',
      'A category: set the role to "dimension" to keep the original labels.',
    ],
  });
}

const STRUCTURED_READINGS: readonly [Shape, Reading][] = [
  ['numstr', { kind: 'number' }],
  ['iso-day', { kind: 'time', format: 'YYYY-MM-DD' }],
  ['iso-month', { kind: 'time', format: 'YYYY-MM' }],
  ['iso-instant', { kind: 'time', format: 'iso-instant' }],
  ['percent', { kind: 'rate' }],
];

function inferredDraft(ctx: FieldContext, diagnostics: Diagnostic[]): Draft {
  const { scan } = ctx;
  const signals = nameSignals(ctx.name);
  if (signals.sensitive !== null) return sensitiveDraft(scan, signals.sensitive);
  if (signals.identifier !== null) {
    return identifierDraft(scan, 'inferred', 'inferred', [signals.identifier, 'Names take precedence over numeric parsing.']);
  }

  const rows = sampleOf(scan, ctx.sample);
  const counts = countShapes(scan, rows);
  const size = rows.length;
  const all = (...shapes: Shape[]): boolean => shapes.reduce((sum, shape) => sum + counts[shape], 0) === size;
  const read = (reading: Reading): Draft => tryReading(ctx, diagnostics, reading, signals, rows);
  const sampled = size < scan.present.length ? ` in a sample of ${plural(size, 'row')}` : '';

  if (counts.email > 0 && counts.email * 2 >= size) return sensitiveDraft(scan, 'The values are shaped like email addresses.');
  if (all('uuid')) return identifierDraft(scan, 'inferred', 'inferred', ['The values are UUID-shaped.']);
  if (counts.zerostr > 0 && rows.every((row) => isDigitLike(scan.values[row]))) {
    return identifierDraft(scan, 'inferred', 'inferred', [
      'Digit strings with leading zeros: a code or identifier, not a quantity.',
      'Leading zeros take precedence over numeric parsing.',
    ]);
  }
  if (all('bool')) return read({ kind: 'flag' });

  if (all('number', 'numstr')) {
    if (signals.numericIdentifier) {
      return identifierDraft(scan, 'inferred', 'inferred', [
        'The field name reads as a code or reference number, and the values are numbers: an identifier, never a measure.',
        'Names take precedence over numeric parsing.',
      ]);
    }
    const epochs =
      signals.timeLike && scan.stored.number === scan.present.length &&
      scan.present.every((row) => looksLikeEpoch(scan.values[row]));
    if (epochs) {
      return unresolvedDraft(ctx, diagnostics, {
        code: 'ambiguous-date',
        type: 'number',
        evidence: [
          'Whole numbers in the range of Unix epoch timestamps, in a field whose name suggests a time.',
          'Epoch units (seconds or milliseconds) are not guessed.',
        ],
        alternatives: [
          'A time: supply ISO dates or offset-qualified timestamps instead (normalize upstream).',
          'A plain number: set the role to "measure".',
          NOT_NEEDED,
        ],
      });
    }
    return read({ kind: 'number' });
  }
  if (all('percent')) return read({ kind: 'rate' });

  const isoShapes = (['iso-day', 'iso-month', 'iso-instant'] as const).filter((shape) => counts[shape] > 0);
  if (isoShapes.length > 0 && all('iso-day', 'iso-month', 'iso-instant')) {
    if (isoShapes.length === 1) {
      const format = isoShapes[0] === 'iso-day' ? 'YYYY-MM-DD' : isoShapes[0] === 'iso-month' ? 'YYYY-MM' : 'iso-instant';
      return read({ kind: 'time', format });
    }
    return unresolvedDraft(ctx, diagnostics, {
      code: 'ambiguous-date',
      evidence: [
        `Time values in more than one format${sampled}: ${describeShapes(counts)}.`,
        'One field has to use one format and one grain.',
      ],
      alternatives: [
        'A time: supply every value in one format (YYYY-MM, YYYY-MM-DD or an offset-qualified ISO timestamp).',
        'A category: set the role to "dimension" to keep the original labels.',
      ],
    });
  }
  if (all('slash')) return inferSlash(ctx, diagnostics);
  if (all('localdt')) {
    return unresolvedDraft(ctx, diagnostics, {
      code: 'ambiguous-date',
      evidence: ['Date-times without a UTC offset: the instant depends on a time zone that is not given.'],
      alternatives: [
        'A time: supply offset-qualified ISO timestamps such as 2026-03-02T10:30:00Z, or date-only values.',
        'A category: set the role to "dimension" to keep the original labels.',
      ],
    });
  }
  if (all('quarter')) {
    return unresolvedDraft(ctx, diagnostics, {
      code: 'ambiguous-date',
      evidence: [
        'Quarter labels: a date or a category, depending on a calendar that is not given.',
        'Fiscal calendars need upstream normalization.',
      ],
      alternatives: [
        'A category: set the role to "dimension" to keep the original labels.',
        'A time: supply dates in a supported format such as YYYY-MM (normalize upstream).',
      ],
    });
  }
  if (counts.formatted > 0 && all('formatted', 'number', 'numstr', 'percent')) return inferFormatted(ctx, diagnostics, rows);
  if (all('bad')) {
    return unresolvedDraft(ctx, diagnostics, {
      code: 'unsupported-values',
      type: 'mixed',
      evidence: [
        'The values are not text, numbers or booleans (objects, arrays, Date objects or non-finite numbers).',
        'Rows have to be flat records.',
      ],
      alternatives: ['Supply flat values: ISO strings instead of Date objects, and no NaN or Infinity.', NOT_NEEDED],
      invalidRows: scan.present,
    });
  }

  if (counts.number + counts.bool + counts.bad === 0) {
    // Every sampled value is a string, in more than one shape.
    const labels = counts.text + counts.quarter + counts.uuid + counts.email + counts.zerostr;
    if (labels * 2 > size) return read({ kind: 'text' });
    let dominant: Reading | null = null;
    let most = 0;
    for (const [shape, reading] of STRUCTURED_READINGS) {
      if (counts[shape] > most) {
        most = counts[shape];
        dominant = reading;
      }
    }
    if (dominant !== null) return read(dominant);
    return unresolvedDraft(ctx, diagnostics, {
      code: 'mixed-types',
      type: 'mixed',
      evidence: [`Values in several formats${sampled}: ${describeShapes(counts)}.`, NOT_COERCED],
      alternatives: ['Supply every value in one format.', KEEP_AS_CATEGORY, NOT_NEEDED],
    });
  }

  // Different kinds of value in one field: expect the most common kind and report the rest.
  const groups: [number, Reading][] = [[counts.number + counts.numstr, { kind: 'number' }]];
  let structured = counts.number + counts.numstr + counts.bool + counts.bad;
  for (const [shape, reading] of STRUCTURED_READINGS) {
    if (shape === 'numstr') continue;
    groups.push([counts[shape], reading]);
    structured += counts[shape];
  }
  groups.push([counts.bool, { kind: 'flag' }], [size - structured, { kind: 'text' }]);
  const [, expected] = groups.reduce((a, b) => (b[0] > a[0] ? b : a));
  return read(expected);
}

/**
 * A chart's label field when nobody gave it a role. The labels are already on screen as
 * categories, so that is the safe reading: "2024" is a label, not a quantity, and "Q1"
 * keeps its original text. They are read as time only when one format fits every label.
 */
function labelAxisDraft(ctx: FieldContext, diagnostics: Diagnostic[]): Draft {
  const { scan } = ctx;
  const present = scan.present.length;
  let slashBothWays = false;
  if (scan.stored.string === present) {
    const first = scan.values[scan.present[0] as number];
    const fits = ALL_FORMATS
      .filter((format) => parseTime(first, format) !== null)
      .map((format) => readTimes(scan, format))
      .filter((read) => read.invalidRows.length === 0);
    if (fits.length === 1) {
      const read = fits[0] as TimeRead;
      const slash = read.format === 'DD/MM/YYYY' || read.format === 'MM/DD/YYYY';
      return timeDraft(read, scan, 'inferred', 'inferred', [
        slash
          ? `Every label is a slash date, and ${read.format} is the only format that fits them all: read as time.`
          : `Every label is ${FORMAT_NOUN[read.format][0]}: read as time.`,
        GRAIN_NOTE[GRAIN_OF[read.format]],
      ]);
    }
    slashBothWays = fits.length > 1;
  }

  const values = new Array<string | null>(scan.values.length).fill(null);
  const badRows: number[] = [];
  for (const row of scan.present) {
    const raw = scan.values[row];
    if (typeof raw === 'string') values[row] = raw;
    else if ((typeof raw === 'number' && Number.isFinite(raw)) || typeof raw === 'boolean') values[row] = String(raw);
    else badRows.push(row);
  }
  if (badRows.length > 0) return mixedDraft(ctx, diagnostics, { kind: 'text' }, badRows);

  const evidence = ['The labels of the chart: kept as they are, as a category, and never read as quantities.'];
  if (slashBothWays) {
    evidence.push('The labels are slash dates that read as both DD/MM/YYYY and MM/DD/YYYY. Declare the format to compare them by calendar.');
  }
  return {
    type: storedType(scan),
    role: 'dimension',
    status: 'inferred',
    source: 'inferred',
    evidence,
    usable: true,
    hidden: false,
    valid: present,
    invalid: 0,
    column: { kind: 'dimension', values },
  };
}

// ───────── One field ─────────

export function profileField(ctx: FieldContext): FieldOutcome {
  const diagnostics: Diagnostic[] = [];
  const { scan } = ctx;
  const meaning = resolveMeaning(ctx, diagnostics);
  const draft =
    scan.present.length === 0
      ? emptyDraft(ctx, meaning, diagnostics)
      : meaning
        ? declaredDraft(ctx, meaning, diagnostics)
        : ctx.labelAxis === true
          ? labelAxisDraft(ctx, diagnostics)
          : inferredDraft(ctx, diagnostics);

  // The host's label, else the adapter's (an axis title, say), else the field name.
  const hinted = [ctx.host?.label, ctx.adapter?.label].find((label) => typeof label === 'string' && label.trim() !== '');
  const profile: FieldProfile = {
    name: ctx.name,
    label: hinted ?? sentenceCase(ctx.name),
    type: draft.type,
    role: draft.role,
    status: draft.status,
    source: draft.source,
    evidence: draft.evidence,
    usable: draft.usable,
    hidden: draft.hidden,
    counts: { valid: draft.valid, missing: scan.missing, invalid: draft.invalid, distinct: scan.distinct },
  };
  // Other names a viewer may use in a question. Only the host supplies them; they are never displayed.
  const aliases = (ctx.host?.aliases ?? []).filter((alias) => typeof alias === 'string' && alias.trim() !== '');
  if (aliases.length > 0) profile.aliases = aliases;
  // Only the host can say that a dimension's values are versions of the same figures
  // (Budget and Actual) and are never added together. A chart's metadata or the viewer's
  // session mapping can neither set nor clear it.
  if (ctx.host?.additive === false && draft.usable && draft.role === 'dimension' && draft.column?.kind === 'dimension') {
    profile.additive = false;
    profile.evidence.push('Declared not additive: its values are versions of the same figures and are never added together.');
  }
  if (draft.time) profile.time = draft.time;
  if (draft.measure) profile.measure = draft.measure;
  if (draft.alternatives) profile.alternatives = draft.alternatives;
  if (draft.invalidRows && draft.invalidRows.length > 0) {
    profile.invalidSamples = draft.invalidRows
      .slice(0, MAX_INVALID_SAMPLES)
      .map((row) => ({ row, value: describeValue(scan.values[row]) }));
  }
  return { profile, column: draft.usable && draft.column ? draft.column : null, diagnostics };
}
