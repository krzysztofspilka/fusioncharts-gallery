import { describe, expect, it } from 'vitest';
import { Decimal, divide, isCanonicalNumericString } from './decimal';

const d = (value: string | number) => {
  const parsed = Decimal.parse(value);
  if (!parsed) throw new Error(`not a decimal: ${value}`);
  return parsed;
};

describe('Decimal parsing', () => {
  it('accepts canonical numeric strings and keeps source precision', () => {
    expect(d('1234.50').toString()).toBe('1234.50');
    expect(d('-0.125').toString()).toBe('-0.125');
    expect(d('0').toString()).toBe('0');
  });

  it('rejects anything that is not canonical', () => {
    for (const text of ['007', '02134', '1,234', '$5', '1e3', ' 5', '5 ', '+5', '.5', '5.', '', '-', '--1', '0x10', 'NaN']) {
      expect(isCanonicalNumericString(text), text).toBe(false);
      expect(Decimal.parse(text), text).toBeNull();
    }
  });

  it('reads numbers through their shortest representation', () => {
    expect(d(0.1).toString()).toBe('0.1');
    expect(d(70000).toString()).toBe('70000');
    expect(d(-0).toString()).toBe('0');
    expect(d(1e21).toString()).toBe('1000000000000000000000');
    expect(d(1.5e-7).toString()).toBe('0.00000015');
    expect(Decimal.parse(Number.NaN)).toBeNull();
    expect(Decimal.parse(Number.POSITIVE_INFINITY)).toBeNull();
  });

  it('ignores non-numeric inputs', () => {
    for (const value of [null, undefined, true, {}, [], 10n]) expect(Decimal.parse(value)).toBeNull();
  });
});

describe('Decimal arithmetic', () => {
  it('adds what floats cannot', () => {
    expect(d(0.1).add(d(0.2)).toString()).toBe('0.3');
    expect(d('19.99').mul(d(3)).toString()).toBe('59.97');
  });

  it('reconciles the acceptance fixture exactly', () => {
    const feb = Decimal.sum([d(70000), d(50000)]);
    const mar = Decimal.sum([d(50000), d(55000)]);
    const net = mar.sub(feb);
    expect([feb.toString(), mar.toString(), net.toString()]).toEqual(['120000', '105000', '-15000']);
    const west = d(50000).sub(d(70000));
    const east = d(55000).sub(d(50000));
    expect(west.add(east).eq(net)).toBe(true);
    const relative = divide(net, feb, 6);
    expect(relative?.exact).toBe(true);
    expect(relative?.value.normalize().toString()).toBe('-0.125');
    expect(relative?.value.shift(2).normalize().toString()).toBe('-12.5');
  });

  it('shifts the decimal point exactly in both directions', () => {
    expect(d('0.025').shift(2).toString()).toBe('2.5');
    expect(d('2.5').shift(-2).toString()).toBe('0.025');
    expect(d('3').shift(2).toString()).toBe('300');
  });

  it('compares across scales and reports sign', () => {
    expect(d('2.50').eq(d('2.5'))).toBe(true);
    expect(d('-1').cmp(d('0.5'))).toBe(-1);
    expect([d('-3').sign(), d('0.00').sign(), d('0.01').sign()]).toEqual([-1, 0, 1]);
    expect(d('-4.2').abs().toString()).toBe('4.2');
    expect(d('0').neg().toString()).toBe('0');
  });

  it('rounds ties away from zero by default and to even on request', () => {
    expect(d('2.5').round(0).toString()).toBe('3');
    expect(d('-2.5').round(0).toString()).toBe('-3');
    expect(d('2.5').round(0, 'half-even').toString()).toBe('2');
    expect(d('3.5').round(0, 'half-even').toString()).toBe('4');
    expect(d('1.005').round(2).toString()).toBe('1.01');
    expect(d('1.2').round(4).toString()).toBe('1.2');
  });

  it('divides with rounding and says when the quotient is exact', () => {
    expect(divide(d(1), d(3), 6)).toMatchObject({ exact: false });
    expect(divide(d(1), d(3), 6)?.value.toString()).toBe('0.333333');
    expect(divide(d(2), d(3), 6)?.value.toString()).toBe('0.666667');
    expect(divide(d(-2), d(3), 6)?.value.toString()).toBe('-0.666667');
    expect(divide(d(7), d(35), 6)?.value.normalize().toString()).toBe('0.2');
    expect(divide(d(1), d(-4), 2)?.value.toString()).toBe('-0.25');
    expect(divide(d(1), d(0), 2)).toBeNull();
  });

  it('normalizes and serializes', () => {
    expect(d('2.500').normalize().toString()).toBe('2.5');
    expect(d('100').normalize().toString()).toBe('100');
    expect(JSON.stringify({ v: d('0.05') })).toBe('{"v":"0.05"}');
    expect(d('0.05').toNumber()).toBe(0.05);
  });
});
