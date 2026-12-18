/**
 * Locale-aware display of exact decimal strings.
 *
 * Values arrive as canonical decimal strings and are never turned into floats: the
 * integer part is formatted by Intl as a BigInt (locale grouping and digits) and the
 * fraction digits are placed by hand, so a value prints exactly however long it is.
 *
 * Copy is English. The locale only decides digit grouping, the decimal separator,
 * currency placement and date names. A negative number carries the real minus sign
 * (U+2212) in front; `signed` adds "+" to a positive one. Zero never carries a sign.
 */
import type {
  CreateFormatterFn,
  DecimalString,
  FieldProfile,
  Formatter,
  MetricRef,
  SourceRef,
  TimeGrain,
} from '../types';
import { Decimal } from '../core/decimal';
import { formatTimeKey, parseTime } from '../core/time';

export const MINUS = '−';
export const EM_DASH = '—';
const FALLBACK_LOCALE = 'en-US';

/**
 * How much of the unit to print.
 *   full     "$15,000"  "7 tickets"  "2.5%"  "0.5 percentage points"
 *   compact  the same without a unit word: "7". For table cells and arithmetic.
 *   none     the bare number.
 */
export type UnitDisplay = 'full' | 'compact' | 'none';

export interface MeasureOptions {
  signed?: boolean;
  /** Fixed number of fraction digits. Omitted: chosen from the value itself. */
  fractionDigits?: number;
  unit?: UnitDisplay;
}

/** How a metric's unit is written: Intl currency, a currency sign prefix, percent, a word, or nothing. */
export type UnitKind = 'currency' | 'symbol' | 'rate' | 'word' | 'none';

/** The public Formatter plus what the answer renderer needs to keep one answer consistent. */
export interface LensFormatter extends Formatter {
  measure(value: DecimalString, metric: MetricRef, options?: MeasureOptions): string;
  change(value: DecimalString, metric: MetricRef, options?: MeasureOptions): string;
  unitKind(metric: MetricRef): UnitKind;
  /**
   * The fraction digits at which every one of `values` of this metric is shown: as many as
   * the most precise value needs, and for a currency cents only when some value has them.
   */
  digitsFor(metric: MetricRef, values: readonly DecimalString[]): number;
  /** A whole count: "1,234". */
  count(count: number): string;
}

/** "$", "€", "£", "¥" and their relatives, optionally with a country prefix ("US$", "R$"). */
const CURRENCY_SIGN = /^[A-Z]{0,2}\p{Sc}$/u;
/** Currency signs whose currencies have no minor unit in everyday use. */
const WHOLE_UNIT_SIGNS = new Set(['¥', '₩']);

interface Split {
  negative: boolean;
  zero: boolean;
  whole: bigint;
  /** Exactly `digits` ASCII digits, or "" when none are shown. */
  fraction: string;
}

interface CurrencyStyle {
  standardDigits: number;
  /** The unsigned amount in the locale's currency pattern. */
  format(split: Split): string;
}

function resolveLocale(locale: string): string {
  try {
    const [supported] = Intl.NumberFormat.supportedLocalesOf([locale]);
    if (supported) return supported;
  } catch {
    // Not a language tag at all.
  }
  return FALLBACK_LOCALE;
}

function validDigits(digits: number | undefined): number | undefined {
  return digits !== undefined && Number.isInteger(digits) && digits >= 0 && digits <= 100 ? digits : undefined;
}

/** Round half-up to `digits` for display and split into whole and fraction digits. */
function splitForDisplay(value: Decimal, digits: number): Split {
  const rounded = value.round(digits);
  const scaled = rounded.coef * 10n ** BigInt(digits - rounded.scale);
  const magnitude = scaled < 0n ? -scaled : scaled;
  const unit = 10n ** BigInt(digits);
  return {
    negative: scaled < 0n,
    zero: scaled === 0n,
    whole: magnitude / unit,
    fraction: digits === 0 ? '' : (magnitude % unit).toString().padStart(digits, '0'),
  };
}

function signOf(split: Split, signed: boolean | undefined): string {
  if (split.negative) return MINUS;
  return signed && !split.zero ? '+' : '';
}

function decimalSeparatorOf(format: Intl.NumberFormat): string {
  return format.formatToParts(1.5).find((part) => part.type === 'decimal')?.value ?? '.';
}

function plainText(raw: unknown): string {
  if (typeof raw === 'string') return raw;
  if (typeof raw === 'object' && raw !== null) {
    try {
      return JSON.stringify(raw) ?? String(raw);
    } catch {
      return String(raw);
    }
  }
  return String(raw);
}

function buildFormatter(locale: string): LensFormatter {
  const wholeFormat = new Intl.NumberFormat(locale, { maximumFractionDigits: 0 });
  const digitFormat = new Intl.NumberFormat(locale, { useGrouping: false, maximumFractionDigits: 0 });
  const localDigits = Array.from({ length: 10 }, (_, digit) => digitFormat.format(digit));
  const separator = decimalSeparatorOf(
    new Intl.NumberFormat(locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 }),
  );
  const currencies = new Map<string, CurrencyStyle | null>();

  const latinDigits = localDigits.join('') === '0123456789';
  const localize = (digits: string): string =>
    latinDigits ? digits : digits.replace(/\d/g, (digit) => localDigits[Number(digit)] ?? digit);

  const unsigned = (split: Split): string => {
    const whole = wholeFormat.format(split.whole);
    return split.fraction ? whole + separator + localize(split.fraction) : whole;
  };

  /** null when Intl does not accept the code, so the caller can fall back to a unit word. */
  const currencyStyle = (code: string): CurrencyStyle | null => {
    const known = currencies.get(code);
    if (known !== undefined) return known;
    let style: CurrencyStyle | null = null;
    try {
      const base = { style: 'currency', currency: code } as const;
      const standardDigits = new Intl.NumberFormat(locale, base).resolvedOptions().maximumFractionDigits ?? 2;
      const whole = new Intl.NumberFormat(locale, { ...base, minimumFractionDigits: 0, maximumFractionDigits: 0 });
      const currencySeparator = decimalSeparatorOf(
        new Intl.NumberFormat(locale, { ...base, minimumFractionDigits: 1, maximumFractionDigits: 1 }),
      );
      // What follows the digits (" $" in de-DE, nothing in en-US) is the same for every amount,
      // so it is measured once and the fraction digits are placed just before it.
      const template = whole.formatToParts(1n);
      let lastInteger = -1;
      template.forEach((part, index) => {
        if (part.type === 'integer') lastInteger = index;
      });
      const suffixLength = template.slice(lastInteger + 1).reduce((length, part) => length + part.value.length, 0);
      style = {
        standardDigits,
        format(split) {
          const text = whole.format(split.whole);
          if (!split.fraction) return text;
          const end = text.length - suffixLength;
          return text.slice(0, end) + currencySeparator + localize(split.fraction) + text.slice(end);
        },
      };
    } catch {
      style = null;
    }
    currencies.set(code, style);
    return style;
  };

  const unitKind = (metric: MetricRef): UnitKind => {
    if (metric.isRate || metric.unit === '%') return 'rate';
    if (metric.currency && currencyStyle(metric.currency)) return 'currency';
    const unit = metric.unit?.trim() ?? '';
    if (unit.length === 0) return 'none';
    return CURRENCY_SIGN.test(unit) ? 'symbol' : 'word';
  };

  const digitsFor = (metric: MetricRef, values: readonly DecimalString[]): number => {
    // Trailing zeros in the source ("612500.00", "1.50") do not ask for digits: only a
    // value that really has a fraction does.
    let significant = 0;
    for (const text of values) {
      const parsed = Decimal.fromCanonical(text);
      if (parsed) significant = Math.max(significant, parsed.normalize().scale);
    }
    const kind = unitKind(metric);
    if (kind === 'currency') {
      // Whole amounts show no cents; otherwise the currency's own digits, or more when the source has more.
      const style = metric.currency ? currencyStyle(metric.currency) : null;
      return significant === 0 ? 0 : Math.max(style?.standardDigits ?? 0, significant);
    }
    if (kind === 'symbol') {
      const standard = WHOLE_UNIT_SIGNS.has(metric.unit?.trim() ?? '') ? 0 : 2;
      return significant === 0 ? 0 : Math.max(standard, significant);
    }
    return significant;
  };

  const number: Formatter['number'] = (value, options) => {
    const parsed = Decimal.fromCanonical(value);
    if (!parsed) return value;
    const split = splitForDisplay(parsed, validDigits(options?.fractionDigits) ?? parsed.scale);
    return signOf(split, options?.signed) + unsigned(split);
  };

  /** Shared by measure and change: everything except how a rate's unit is written. */
  const withUnit = (
    value: DecimalString,
    metric: MetricRef,
    options: MeasureOptions | undefined,
    rateSuffix: (split: Split, display: UnitDisplay) => string,
  ): string => {
    const parsed = Decimal.fromCanonical(value);
    if (!parsed) return value;
    const display = options?.unit ?? 'full';
    const split = splitForDisplay(parsed, validDigits(options?.fractionDigits) ?? digitsFor(metric, [value]));
    const sign = signOf(split, options?.signed);
    if (display === 'none') return sign + unsigned(split);
    switch (unitKind(metric)) {
      case 'currency': {
        const style = metric.currency ? currencyStyle(metric.currency) : null;
        return sign + (style ? style.format(split) : unsigned(split));
      }
      case 'symbol':
        return sign + (metric.unit?.trim() ?? '') + unsigned(split);
      case 'rate':
        return sign + unsigned(split) + rateSuffix(split, display);
      case 'word':
        return display === 'compact' ? sign + unsigned(split) : `${sign}${unsigned(split)} ${metric.unit?.trim() ?? ''}`;
      default:
        return sign + unsigned(split);
    }
  };

  const measure: LensFormatter['measure'] = (value, metric, options) => withUnit(value, metric, options, () => '%');

  const change: LensFormatter['change'] = (value, metric, options) =>
    withUnit(value, metric, options, (split, display) => {
      if (display === 'compact') return ' pp';
      return split.whole === 1n && split.fraction === '' ? ' percentage point' : ' percentage points';
    });

  const percent: Formatter['percent'] = (value, options) => {
    const parsed = Decimal.fromCanonical(value);
    if (!parsed) return value;
    const rounded = parsed.round(1).normalize();
    if (rounded.isZero() && !parsed.isZero()) {
      // A real movement too small for one decimal is not printed as "0%".
      const sign = parsed.isNegative() ? MINUS : options?.signed ? '+' : '';
      return `${sign}<${unsigned(splitForDisplay(Decimal.of(1, 1), 1))}%`;
    }
    const split = splitForDisplay(rounded, rounded.scale);
    return `${signOf(split, options?.signed)}${unsigned(split)}%`;
  };

  const timeKey: Formatter['timeKey'] = (key: string, grain: TimeGrain, style) =>
    formatTimeKey(key, grain, locale, style ?? 'long');

  const cell: Formatter['cell'] = (raw: unknown, field: FieldProfile) => {
    if (raw === null || raw === undefined) return EM_DASH;
    if (typeof raw === 'string' && raw.trim() === '') return EM_DASH;
    if (field.role === 'time') {
      const parsed = field.time ? parseTime(raw, field.time.format) : null;
      return parsed ? formatTimeKey(parsed.key, parsed.grain, locale, 'short') : plainText(raw);
    }
    if (field.role === 'measure') {
      const parsed = typeof raw === 'number' || typeof raw === 'string' ? Decimal.parse(raw) : null;
      if (!parsed) return plainText(raw);
      const isRate = field.measure?.isRate ?? false;
      const metric: MetricRef = {
        field: field.name,
        label: field.label,
        unit: field.measure?.unit ?? null,
        currency: field.measure?.currency ?? null,
        isRate,
        aggregation: field.measure?.aggregation ?? 'none',
      };
      // A stored fraction of 0.025 is shown the way answers show it: 2.5%.
      const shown = isRate && field.measure?.percentScale === 'fraction' ? parsed.shift(2) : parsed;
      return measure(shown.toString(), metric, { unit: 'compact' });
    }
    if (typeof raw === 'number' && field.role !== 'dimension' && field.role !== 'id') {
      const parsed = Decimal.fromNumber(raw);
      return parsed ? number(parsed.toString()) : String(raw);
    }
    return plainText(raw);
  };

  const sourceRef: Formatter['sourceRef'] = (ref: SourceRef) => {
    if (ref.kind === 'row') {
      // A table with hidden or unselected rows numbers its rows as the viewer sees them.
      const seen = ref.position;
      return `Row ${typeof seen === 'number' && Number.isSafeInteger(seen) && seen > 0 ? seen : ref.row + 1}`;
    }
    const category = ref.category?.trim() ? ref.category.trim() : `Point ${ref.categoryIndex + 1}`;
    const series = ref.series?.trim()
      ? ref.series.trim()
      : ref.seriesIndex > 0
        ? `Series ${ref.seriesIndex + 1}`
        : null;
    return series ? `${series} · ${category}` : category;
  };

  const count: LensFormatter['count'] = (value) =>
    Number.isSafeInteger(value) && value >= 0 ? wholeFormat.format(BigInt(value)) : String(value);

  return Object.freeze({
    locale,
    number,
    measure,
    change,
    percent,
    timeKey,
    cell,
    sourceRef,
    unitKind,
    digitsFor,
    count,
  });
}

const formatters = new Map<string, LensFormatter>();
/** Requested tag → formatter. Bounded, so a host passing arbitrary strings cannot grow it. */
const byRequest = new Map<string, LensFormatter>();
const REMEMBERED_REQUESTS = 32;

/**
 * One formatter per supported locale: building the Intl objects is the expensive part.
 * A rejected or unsupported locale shares the "en-US" formatter.
 */
export function getFormatter(requested: string): LensFormatter {
  const remembered = byRequest.get(requested);
  if (remembered) return remembered;
  const locale = resolveLocale(requested);
  let formatter = formatters.get(locale);
  if (!formatter) {
    formatter = buildFormatter(locale);
    formatters.set(locale, formatter);
  }
  if (byRequest.size < REMEMBERED_REQUESTS) byRequest.set(requested, formatter);
  return formatter;
}

export const createFormatter: CreateFormatterFn = (locale) => getFormatter(locale);
