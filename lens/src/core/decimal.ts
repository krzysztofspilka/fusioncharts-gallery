/**
 * Exact base-10 arithmetic on a BigInt coefficient and a non-negative scale.
 *
 *   value = coef / 10^scale
 *
 * Instances are immutable. Sums and differences are exact, so a set of signed
 * group changes can be reconciled against a net movement without float error.
 * The scale is preserved ("source precision"): parsing "1234.50" keeps two
 * fraction digits. Formatting for display happens elsewhere, after calculation.
 */

/** Optional minus, no leading zeros, optional fraction, no exponent, no separators. */
const CANONICAL = /^-?(?:0|[1-9]\d*)(?:\.\d+)?$/;
/** What `String(number)` can produce for a finite number. */
const NUMBER_REPR = /^(-?)(\d+)(?:\.(\d+))?(?:e([+-]?\d+))?$/;
const MAX_TEXT_LENGTH = 64;

/** `half-up` rounds a tie away from zero; `half-even` rounds a tie to the even digit. */
export type RoundingMode = 'half-up' | 'half-even';

function pow10(exponent: number): bigint {
  return 10n ** BigInt(exponent);
}

/** True for strings such as "0", "-12", "1234.50". False for "007", "1,234", "1e3", " 5". */
export function isCanonicalNumericString(text: string): boolean {
  return text.length <= MAX_TEXT_LENGTH && CANONICAL.test(text);
}

export class Decimal {
  static readonly ZERO = new Decimal(0n, 0);
  static readonly ONE = new Decimal(1n, 0);
  static readonly HUNDRED = new Decimal(100n, 0);

  private constructor(
    readonly coef: bigint,
    readonly scale: number,
  ) {}

  static of(coef: bigint | number, scale = 0): Decimal {
    if (!Number.isInteger(scale) || scale < 0) throw new RangeError('scale must be a non-negative integer');
    return new Decimal(BigInt(coef), scale);
  }

  /** A finite number, a canonical numeric string, or a Decimal. Anything else is null. */
  static parse(input: unknown): Decimal | null {
    if (input instanceof Decimal) return input;
    if (typeof input === 'number') return Decimal.fromNumber(input);
    if (typeof input === 'string') return Decimal.fromCanonical(input);
    return null;
  }

  /** Strict: see {@link isCanonicalNumericString}. No trimming, no separators, no exponent. */
  static fromCanonical(text: string): Decimal | null {
    if (!isCanonicalNumericString(text)) return null;
    const negative = text.startsWith('-');
    const body = negative ? text.slice(1) : text;
    const dot = body.indexOf('.');
    const whole = dot < 0 ? body : body.slice(0, dot);
    const fraction = dot < 0 ? '' : body.slice(dot + 1);
    const coef = BigInt(whole + fraction);
    return new Decimal(negative ? -coef : coef, fraction.length);
  }

  /** Uses the shortest round-trip representation, so 0.1 becomes exactly 0.1. */
  static fromNumber(value: number): Decimal | null {
    if (!Number.isFinite(value)) return null;
    const match = NUMBER_REPR.exec(String(value));
    if (!match) return null;
    const [, sign, whole = '0', fraction = '', exponent = '0'] = match;
    let coef = BigInt(whole + fraction);
    let scale = fraction.length - Number(exponent);
    if (scale < 0) {
      coef *= pow10(-scale);
      scale = 0;
    }
    return new Decimal(sign && coef !== 0n ? -coef : coef, scale);
  }

  static sum(values: Iterable<Decimal>): Decimal {
    let total = Decimal.ZERO;
    for (const value of values) total = total.add(value);
    return total;
  }

  static min(a: Decimal, b: Decimal): Decimal {
    return a.cmp(b) <= 0 ? a : b;
  }

  static max(a: Decimal, b: Decimal): Decimal {
    return a.cmp(b) >= 0 ? a : b;
  }

  private static align(a: Decimal, b: Decimal): [bigint, bigint, number] {
    const scale = Math.max(a.scale, b.scale);
    return [a.coef * pow10(scale - a.scale), b.coef * pow10(scale - b.scale), scale];
  }

  add(other: Decimal): Decimal {
    const [x, y, scale] = Decimal.align(this, other);
    return new Decimal(x + y, scale);
  }

  sub(other: Decimal): Decimal {
    const [x, y, scale] = Decimal.align(this, other);
    return new Decimal(x - y, scale);
  }

  mul(other: Decimal): Decimal {
    return new Decimal(this.coef * other.coef, this.scale + other.scale);
  }

  neg(): Decimal {
    return this.coef === 0n ? this : new Decimal(-this.coef, this.scale);
  }

  abs(): Decimal {
    return this.coef < 0n ? new Decimal(-this.coef, this.scale) : this;
  }

  /** Multiply by 10^places exactly. `shift(2)` turns the fraction 0.025 into 2.5. */
  shift(places: number): Decimal {
    if (!Number.isInteger(places)) throw new RangeError('places must be an integer');
    const scale = this.scale - places;
    return scale >= 0 ? new Decimal(this.coef, scale) : new Decimal(this.coef * pow10(-scale), 0);
  }

  cmp(other: Decimal): -1 | 0 | 1 {
    const [x, y] = Decimal.align(this, other);
    return x < y ? -1 : x > y ? 1 : 0;
  }

  eq(other: Decimal): boolean {
    return this.cmp(other) === 0;
  }

  sign(): -1 | 0 | 1 {
    return this.coef < 0n ? -1 : this.coef > 0n ? 1 : 0;
  }

  isZero(): boolean {
    return this.coef === 0n;
  }

  isNegative(): boolean {
    return this.coef < 0n;
  }

  isPositive(): boolean {
    return this.coef > 0n;
  }

  /** Round to at most `fractionDigits`. A value that already fits is returned unchanged. */
  round(fractionDigits: number, mode: RoundingMode = 'half-up'): Decimal {
    if (!Number.isInteger(fractionDigits) || fractionDigits < 0) {
      throw new RangeError('fractionDigits must be a non-negative integer');
    }
    if (fractionDigits >= this.scale) return this;
    const [quotient] = roundedQuotient(this.coef, pow10(this.scale - fractionDigits), mode);
    return new Decimal(quotient, fractionDigits);
  }

  /** Remove trailing fraction zeros: 2.500 becomes 2.5. */
  normalize(): Decimal {
    let { coef, scale } = this;
    while (scale > 0 && coef % 10n === 0n) {
      coef /= 10n;
      scale -= 1;
    }
    return scale === this.scale ? this : new Decimal(coef, scale);
  }

  /** Plain notation, keeping the scale: Decimal.of(12345n, 2) is "123.45". */
  toString(): string {
    const negative = this.coef < 0n;
    const digits = (negative ? -this.coef : this.coef).toString();
    if (this.scale === 0) return (negative ? '-' : '') + digits;
    const padded = digits.padStart(this.scale + 1, '0');
    const cut = padded.length - this.scale;
    return `${negative ? '-' : ''}${padded.slice(0, cut)}.${padded.slice(cut)}`;
  }

  toJSON(): string {
    return this.toString();
  }

  /** For display and charting only. Never feed the result back into a calculation. */
  toNumber(): number {
    return Number(this.toString());
  }
}

/** Integer division rounded per `mode`. Returns the quotient and whether it was exact. */
function roundedQuotient(numerator: bigint, denominator: bigint, mode: RoundingMode): [bigint, boolean] {
  let n = numerator;
  let d = denominator;
  if (d < 0n) {
    n = -n;
    d = -d;
  }
  const quotient = n / d; // truncates toward zero
  const remainder = n % d; // carries the sign of n
  if (remainder === 0n) return [quotient, true];
  const twice = (remainder < 0n ? -remainder : remainder) * 2n;
  const roundAway = twice > d || (twice === d && (mode === 'half-up' || quotient % 2n !== 0n));
  return [roundAway ? quotient + (n < 0n ? -1n : 1n) : quotient, false];
}

export interface Quotient {
  /** a / b rounded to `fractionDigits`. */
  value: Decimal;
  /** True when a / b terminates within `fractionDigits`, so `value` is the exact quotient. */
  exact: boolean;
}

/** Divide and round. Returns null when the divisor is zero. */
export function divide(
  a: Decimal,
  b: Decimal,
  fractionDigits: number,
  mode: RoundingMode = 'half-up',
): Quotient | null {
  if (!Number.isInteger(fractionDigits) || fractionDigits < 0) {
    throw new RangeError('fractionDigits must be a non-negative integer');
  }
  if (b.isZero()) return null;
  // a / b = (a.coef × 10^b.scale) / (b.coef × 10^a.scale); scale the numerator to keep the digits.
  const numerator = a.coef * pow10(b.scale + fractionDigits);
  const denominator = b.coef * pow10(a.scale);
  const [quotient, exact] = roundedQuotient(numerator, denominator, mode);
  return { value: Decimal.of(quotient, fractionDigits), exact };
}
