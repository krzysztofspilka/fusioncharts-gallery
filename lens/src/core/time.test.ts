import { describe, expect, it } from 'vitest';
import {
  compareTimeKeys, formatTimeKey, isAdjacentPeriod, isValidPeriodKey, isValidTimeZone,
  looksLikeEpoch, parseTime, periodKey, previousPeriod, nextPeriod, shiftPeriod, sniffTime,
} from './time';

describe('parseTime', () => {
  it('parses each declared format to a canonical key', () => {
    expect(parseTime('2026-02', 'YYYY-MM')).toEqual({ key: '2026-02', grain: 'month' });
    expect(parseTime('2026-03-02', 'YYYY-MM-DD')).toEqual({ key: '2026-03-02', grain: 'day' });
    expect(parseTime('03/04/2026', 'DD/MM/YYYY')).toEqual({ key: '2026-04-03', grain: 'day' });
    expect(parseTime('03/04/2026', 'MM/DD/YYYY')).toEqual({ key: '2026-03-04', grain: 'day' });
    expect(parseTime('2026-03-02T10:30:00+02:00', 'iso-instant')).toEqual({
      key: '2026-03-02T08:30:00.000Z', grain: 'instant',
    });
    expect(parseTime('2026-03-02T23:59Z', 'iso-instant')?.key).toBe('2026-03-02T23:59:00.000Z');
  });

  it('rejects impossible calendar values and loose input', () => {
    expect(parseTime('2026-02-31', 'YYYY-MM-DD')).toBeNull();
    expect(parseTime('2025-02-29', 'YYYY-MM-DD')).toBeNull();
    expect(parseTime('2024-02-29', 'YYYY-MM-DD')).not.toBeNull();
    expect(parseTime('2026-13', 'YYYY-MM')).toBeNull();
    expect(parseTime('31/04/2026', 'DD/MM/YYYY')).toBeNull();
    expect(parseTime('13/01/2026', 'MM/DD/YYYY')).toBeNull();
    expect(parseTime('2026-03-02T10:30:00', 'iso-instant')).toBeNull();
    expect(parseTime('2026-02-30T00:00:00Z', 'iso-instant')).toBeNull();
    expect(parseTime(' 2026-02', 'YYYY-MM')).toBeNull();
    expect(parseTime(202602, 'YYYY-MM')).toBeNull();
  });
});

describe('sniffTime', () => {
  it('infers only unambiguous ISO forms', () => {
    expect(sniffTime('2026-03-02')).toMatchObject({ kind: 'time', format: 'YYYY-MM-DD' });
    expect(sniffTime('2026-03')).toMatchObject({ kind: 'time', format: 'YYYY-MM' });
    expect(sniffTime('2026-03-02T10:30:00Z')).toMatchObject({ kind: 'time', format: 'iso-instant' });
  });

  it('flags slash dates, quarters and local date-times as ambiguous', () => {
    expect(sniffTime('03/04/2026')).toMatchObject({ kind: 'ambiguous', candidates: ['DD/MM/YYYY', 'MM/DD/YYYY'] });
    expect(sniffTime('25/12/2026')).toMatchObject({ kind: 'ambiguous', candidates: ['DD/MM/YYYY'] });
    expect(sniffTime('Q1')).toMatchObject({ kind: 'ambiguous' });
    expect(sniffTime('Q3 2026')).toMatchObject({ kind: 'ambiguous' });
    expect(sniffTime('2026-03-02 10:30')).toMatchObject({ kind: 'ambiguous' });
  });

  it('returns null for things that are not dates', () => {
    for (const value of ['West', '99/99/2026', '', 'Mar', 20260302, null, '2026-3-2']) {
      expect(sniffTime(value), String(value)).toBeNull();
    }
  });

  it('recognizes plausible epoch integers without treating them as dates', () => {
    expect(looksLikeEpoch(1772409600)).toBe(true);
    expect(looksLikeEpoch(1772409600000)).toBe(true);
    expect(looksLikeEpoch(42)).toBe(false);
    expect(looksLikeEpoch('1772409600')).toBe(false);
  });
});

describe('periods', () => {
  it('maps keys to their period', () => {
    expect(periodKey('2026-03-02', 'day', 'month')).toBe('2026-03');
    expect(periodKey('2026-03', 'month', 'month')).toBe('2026-03');
    expect(periodKey('2026-03', 'month', 'day')).toBeNull();
    expect(periodKey('2026-03-01T02:00:00.000Z', 'instant', 'day', 'UTC')).toBe('2026-03-01');
    expect(periodKey('2026-03-01T02:00:00.000Z', 'instant', 'day', 'America/New_York')).toBe('2026-02-28');
    expect(periodKey('2026-03-01T02:00:00.000Z', 'instant', 'month', 'America/New_York')).toBe('2026-02');
    expect(periodKey('2026-03-01T02:00:00.000Z', 'instant', 'day', 'Not/AZone')).toBeNull();
  });

  it('steps across month and year boundaries', () => {
    expect(previousPeriod('2026-03', 'month')).toBe('2026-02');
    expect(previousPeriod('2026-01', 'month')).toBe('2025-12');
    expect(nextPeriod('2025-12', 'month')).toBe('2026-01');
    expect(previousPeriod('2026-03-01', 'day')).toBe('2026-02-28');
    expect(nextPeriod('2024-02-28', 'day')).toBe('2024-02-29');
    expect(shiftPeriod('2026-03', 'month', -14)).toBe('2025-01');
    expect(shiftPeriod('2026-13', 'month', 1)).toBeNull();
  });

  it('knows adjacency, validity and order', () => {
    expect(isAdjacentPeriod('2026-02', '2026-03', 'month')).toBe(true);
    expect(isAdjacentPeriod('2026-01', '2026-03', 'month')).toBe(false);
    expect(isAdjacentPeriod('2026-03', '2026-02', 'month')).toBe(false);
    expect(isValidPeriodKey('2026-02-31', 'day')).toBe(false);
    expect(isValidPeriodKey('2026-02', 'month')).toBe(true);
    expect(isValidPeriodKey('2026-02', 'day')).toBe(false);
    expect(compareTimeKeys('2026-02', '2026-03')).toBe(-1);
    expect(isValidTimeZone('UTC')).toBe(true);
    expect(isValidTimeZone('Europe/Warsaw')).toBe(true);
    expect(isValidTimeZone('Mars/Olympus')).toBe(false);
  });
});

describe('formatTimeKey', () => {
  it('formats months and days in the three styles', () => {
    expect(formatTimeKey('2026-02', 'month', 'en-US', 'bare')).toBe('February');
    expect(formatTimeKey('2026-02', 'month', 'en-US', 'long')).toBe('February 2026');
    expect(formatTimeKey('2026-02', 'month', 'en-US', 'short')).toBe('Feb 2026');
    expect(formatTimeKey('2026-03-02', 'day', 'en-US', 'bare')).toBe('March 2');
    expect(formatTimeKey('2026-03-02', 'day', 'en-US', 'long')).toBe('March 2, 2026');
    expect(formatTimeKey('2026-03-02', 'day', 'en-GB', 'long')).toBe('2 March 2026');
  });

  it('labels instants as UTC and passes through unknown keys', () => {
    expect(formatTimeKey('2026-03-02T08:30:00.000Z', 'instant', 'en-US')).toMatch(/March 2, 2026.*08:30 UTC$/);
    expect(formatTimeKey('not-a-key', 'month', 'en-US')).toBe('not-a-key');
    expect(formatTimeKey('2026-02', 'month', 'xx-invalid-locale-tag-zz', 'bare')).toBeTruthy();
  });
});
