/**
 * Statistics and estimates, method by method, on small datasets whose figures were worked
 * out by hand (the working is in the comments). Every refusal condition has a case, and so
 * does the rounding and the wording: an estimate is never stated as fact.
 */
import { describe, expect, it } from 'vitest';
import { snapshotFromRows } from '../core/snapshot';
import { analyse } from '../engine';
import type { DatasetOptions, Row } from '../types';
import { TOOL_NAMES } from '../types';
import { checkEstimates, renderEstimate, runEstimate } from './index';
import { chiSquareQuantile, ols, roundTo, stepFor, tQuantile } from './numeric';
import type { EstimateOk, EstimateRequest, EstimateResult } from './types';

const months = (values: readonly (number | null)[], start = 1): Row[] =>
  values.map((value, index) => ({ month: `2026-${String(start + index).padStart(2, '0')}`, value }));

function model(rows: readonly Row[], dataset: DatasetOptions = {}) {
  return analyse({ snapshot: snapshotFromRows(rows, 1).snapshot, dataset, tools: TOOL_NAMES }).model;
}

const SERIES: DatasetOptions = { fields: { month: { role: 'time', type: 'date', format: 'YYYY-MM' }, value: { role: 'measure', type: 'number', aggregation: 'none' } } };

function ok(result: EstimateResult): EstimateOk {
  if (result.status !== 'ok') throw new Error(`${result.code}: ${result.message}`);
  return result;
}
const figure = (result: EstimateOk, id: string): string | undefined => result.figures.find((item) => item.id === id)?.value;
const run = (rows: readonly Row[], request: EstimateRequest, dataset: DatasetOptions = SERIES): EstimateResult => runEstimate(model(rows, dataset), request);
const words = (result: EstimateResult): string => renderEstimate(result, { locale: 'en-US', origin: 'rows' }).headline;

describe('numerical parts, against published tables', () => {
  it("gives Student's t quantiles", () => {
    expect(tQuantile(0.975, 1)).toBeCloseTo(12.706, 3);
    expect(tQuantile(0.975, 4)).toBeCloseTo(2.776, 3);
    expect(tQuantile(0.975, 10)).toBeCloseTo(2.228, 3);
    expect(tQuantile(0.975, 30)).toBeCloseTo(2.042, 3);
  });

  it('gives chi-square quantiles', () => {
    expect(chiSquareQuantile(0.975, 7)).toBeCloseTo(16.013, 3);
    expect(chiSquareQuantile(0.025, 7)).toBeCloseTo(1.690, 3);
    expect(chiSquareQuantile(0.975, 10)).toBeCloseTo(20.483, 3);
  });

  it('fits a line by least squares', () => {
    const fit = ols([10, 12, 14, 16, 18, 20]);
    expect(fit.slope).toBeCloseTo(2, 12);
    expect(fit.intercept).toBeCloseTo(10, 12);
    expect(fit.r2).toBe(1);
  });

  it('rounds to about three significant figures of the largest, or a whole step', () => {
    expect(roundTo(108437.2, stepFor([108437.2, 96210, 120664]))).toBe('108000');
    expect(roundTo(2.345, stepFor([2.345]))).toBe('2.35');
    expect(roundTo(12.4, stepFor([12.4, -298.7, 330.1]))).toBe('12');
    expect(roundTo(47.3, stepFor([47.3], 1))).toBe('47');
    expect(roundTo(-0.0004, 0.01)).toBe('0');
  });
});

describe('statistics', () => {
  it('states an exact mean exactly, and the median, lowest and highest with their keys', () => {
    const result = ok(run(months([10, 20, 30]), { method: 'statistics', measure: 'value' }));
    expect(result.kind).toBe('statistic');
    expect(figure(result, 'mean')).toBe('20');
    expect(figure(result, 'median')).toBe('20');
    expect(result.figures.find((item) => item.id === 'min')).toMatchObject({ value: '10', key: '2026-01' });
    expect(result.figures.find((item) => item.id === 'max')).toMatchObject({ value: '30', key: '2026-03' });
    expect(words(result)).toContain('is 20 (unweighted mean)');
  });

  it('says "about" when the mean does not terminate', () => {
    // (10 + 20 + 25) / 3 = 18.333…; the median of three is the middle one, 20.
    const result = ok(run(months([10, 20, 25]), { method: 'statistics', measure: 'value' }));
    expect(result.method === 'statistics' && result.mean.exact).toBe(false);
    expect(words(result)).toContain('about 18.3');
    expect(figure(result, 'median')).toBe('20');
  });

  it('takes the median of an even count as the average of the two middle values', () => {
    expect(figure(ok(run(months([1, 2, 3, 10]), { method: 'statistics', measure: 'value' })), 'median')).toBe('2.5');
  });

  it('labels a rate averaged across groups unweighted and says it is not the overall rate', () => {
    const rows = [
      { supplier: 'A', rate: 1.5 }, { supplier: 'B', rate: 2.5 }, { supplier: 'C', rate: 3 },
    ];
    const dataset: DatasetOptions = { fields: { supplier: { role: 'dimension' }, rate: { role: 'measure', unit: '%', percentScale: 'percent' } } };
    const result = ok(runEstimate(model(rows, dataset), { method: 'statistics', measure: 'rate', along: 'supplier' }));
    expect(words(result)).toMatch(/^Across the 3 suppliers, the unweighted mean rate is about 2\.33%/);
    expect(result.notes.join(' ')).toMatch(/unweighted mean of 3 rates.*not the overall Rate/);
  });

  it('averages a balance over time as an average balance', () => {
    const dataset: DatasetOptions = { fields: { month: { role: 'time', format: 'YYYY-MM' }, value: { role: 'measure', label: 'Receivables', aggregation: 'balance' } } };
    const result = ok(run(months([100, 200, 300]), { method: 'statistics', measure: 'value' }, dataset));
    expect(words(result)).toContain('Over the 3 months from January 2026 to March 2026, the average receivables is 200 (unweighted mean).');
    expect(result.notes.join(' ')).toMatch(/is a balance, so this is an average balance/);
  });

  it('uses complete periods only, and names the ones left out', () => {
    const dataset: DatasetOptions = { ...SERIES, periods: { field: 'month', grain: 'month', complete: ['2026-01', '2026-02', '2026-03'] } };
    const result = ok(run(months([10, 20, 30, 1]), { method: 'statistics', measure: 'value' }, dataset));
    expect(figure(result, 'count')).toBe('3');
    expect(result.inputs.excluded).toEqual([{ key: '2026-04', reason: 'incomplete' }]);
    const evidence = renderEstimate(result, { locale: 'en-US', origin: 'rows' }).evidence;
    expect(evidence.find((line) => line.label === 'Inputs')?.value).toMatch(/April 2026 left out: not declared complete/);
  });

  it('says when no period is declared complete', () => {
    const result = ok(run(months([10, 20, 30]), { method: 'statistics', measure: 'value' }));
    expect(result.notes.join(' ')).toMatch(/No Month period is declared complete, so the values are taken as supplied/);
  });

  it('holds a version dimension to one value, and offers the values', () => {
    const rows = [
      { month: '2026-01', scenario: 'Budget', value: 1 }, { month: '2026-01', scenario: 'Actual', value: 2 },
      { month: '2026-02', scenario: 'Budget', value: 3 }, { month: '2026-02', scenario: 'Actual', value: 4 },
    ];
    const dataset: DatasetOptions = { fields: { ...SERIES.fields, scenario: { role: 'dimension', additive: false } } };
    const result = runEstimate(model(rows, dataset), { method: 'statistics', measure: 'value' });
    expect(result).toMatchObject({ status: 'needs-input', code: 'needs-choice', choice: { field: 'scenario', values: ['Budget', 'Actual'] } });
    expect(ok(runEstimate(model(rows, dataset), { method: 'statistics', measure: 'value', slice: { scenario: 'Actual' } })).figures).toContainEqual(expect.objectContaining({ id: 'mean', value: '3' }));
  });

  it('adds a flow across groups only at complete periods, and asks for a choice otherwise', () => {
    const rows = ['2026-01', '2026-02', '2026-03'].flatMap((month, index) => [
      { month, region: 'West', revenue: 10 + index }, { month, region: 'East', revenue: 20 + index },
    ]);
    const fields: DatasetOptions['fields'] = { month: { role: 'time', format: 'YYYY-MM' }, region: { role: 'dimension' }, revenue: { role: 'measure', aggregation: 'sum' } };
    const undeclared = runEstimate(model(rows, { fields }), { method: 'statistics', measure: 'revenue' });
    expect(undeclared).toMatchObject({ status: 'needs-input', code: 'needs-choice', choice: { field: 'region' } });
    if (undeclared.status !== 'ok') expect(undeclared.message).toMatch(/declare complete periods on "month"/);
    const declared = ok(runEstimate(model(rows, { fields, periods: { field: 'month', grain: 'month', complete: ['2026-01', '2026-02', '2026-03'] } }), { method: 'statistics', measure: 'revenue' }));
    // Monthly totals 30, 32, 34: mean 32.
    expect(figure(declared, 'mean')).toBe('32');
    expect(declared.inputs.adds).toMatchObject({ field: 'region', count: 2 });
  });

  it('refuses totals that do not cover the same groups, since a missing value is unknown', () => {
    const rows = [
      { month: '2026-01', region: 'West', revenue: 1 }, { month: '2026-01', region: 'East', revenue: 2 },
      { month: '2026-02', region: 'West', revenue: 3 },
    ];
    const fields: DatasetOptions['fields'] = { month: { role: 'time', format: 'YYYY-MM' }, region: { role: 'dimension' }, revenue: { role: 'measure', aggregation: 'sum' } };
    const result = runEstimate(model(rows, { fields, periods: { field: 'month', grain: 'month', complete: ['2026-01', '2026-02'] } }), { method: 'statistics', measure: 'revenue' });
    expect(result).toMatchObject({ status: 'needs-input', code: 'missing-value' });
    if (result.status !== 'ok') expect(result.message).toMatch(/^East has no revenue value at 2026-02/i);
  });

  it('fixes the latest date for a population across groups, and says so', () => {
    const rows = ['2026-01', '2026-02'].flatMap((month, index) => [
      { month, region: 'West', revenue: 10 + index }, { month, region: 'East', revenue: 20 + index },
    ]);
    const fields: DatasetOptions['fields'] = { month: { role: 'time', format: 'YYYY-MM' }, region: { role: 'dimension' }, revenue: { role: 'measure', aggregation: 'sum' } };
    const result = ok(runEstimate(model(rows, { fields, rowKey: ['month', 'region'] }), { method: 'statistics', measure: 'revenue', along: 'region' }));
    expect(result.request.slice).toEqual({ month: '2026-02' });
    expect(result.notes[0]).toMatch(/^This uses 2026-02, the latest Month value with data/);
    expect(figure(result, 'mean')).toBe('16');
  });

  it('reads a period window on finer rows ("in March" on daily values)', () => {
    const rows: Row[] = [];
    for (let day = 1; day <= 28; day += 1) rows.push({ date: `2026-02-${String(day).padStart(2, '0')}`, n: 1 });
    for (let day = 1; day <= 31; day += 1) rows.push({ date: `2026-03-${String(day).padStart(2, '0')}`, n: day });
    const dataset: DatasetOptions = {
      fields: { date: { role: 'time', format: 'YYYY-MM-DD' }, n: { role: 'measure', aggregation: 'sum' } },
      periods: { field: 'date', grain: 'month', complete: ['2026-02', '2026-03'] },
    };
    // 1 + 2 + … + 31 = 496, over 31 days: 16.
    const result = ok(runEstimate(model(rows, dataset), { method: 'statistics', measure: 'n', slice: { date: '2026-03' } }));
    expect(figure(result, 'count')).toBe('31');
    expect(figure(result, 'mean')).toBe('16');
    const incomplete = runEstimate(model(rows, { ...dataset, periods: { field: 'date', grain: 'month', complete: ['2026-02'] } }), { method: 'statistics', measure: 'n', slice: { date: '2026-03' } });
    expect(incomplete).toMatchObject({ status: 'ineligible', code: 'too-few' });
  });

  it('refuses a measure that is not there, and a method that is turned off', () => {
    expect(run(months([1, 2]), { method: 'statistics', measure: 'profit' })).toMatchObject({ status: 'ineligible', code: 'no-measure' });
    expect(runEstimate(model(months([1, 2]), SERIES), { method: 'trend', measure: 'value' }, ['statistics'])).toMatchObject({ code: 'not-allowed' });
    expect(runEstimate(model(months([1, 2]), SERIES), { method: 'nonsense' } as unknown as EstimateRequest)).toMatchObject({ code: 'invalid-request' });
  });
});

describe('distribution', () => {
  it("bins by Sturges' rule widened to a round width; the last bin includes its top edge", () => {
    // ⌈log₂ 8⌉ + 1 = 4 bins; range 7 / 4 = 1.75 → width 2; start ⌊1/2⌋ × 2 = 0.
    const result = ok(run(months([1, 2, 3, 4, 5, 6, 7, 8]), { method: 'distribution', measure: 'value' }));
    if (result.method !== 'distribution') throw new Error('distribution');
    expect(result.rule).toEqual({ name: 'Sturges', count: 4, width: '2' });
    expect(result.bins.map((bin) => [bin.from, bin.to, bin.count, bin.closed])).toEqual([
      ['0', '2', 1, false], ['2', '4', 2, false], ['4', '6', 2, false], ['6', '8', 3, true],
    ]);
    expect(result.kind).toBe('statistic');
  });

  it('needs eight values', () => {
    const result = run(months([1, 2, 3]), { method: 'distribution', measure: 'value' });
    expect(result).toMatchObject({ status: 'ineligible', code: 'too-few' });
    if (result.status !== 'ok') expect(result.message).toBe('A distribution needs at least 8 months; there are 3.');
  });
});

describe('trend', () => {
  it('fits a straight line on the period index, with the slope range from t on n − 2 degrees of freedom', () => {
    // t = 0…5, y = 10 13 13 17 17 21: Sxx 17.5, Σ(t − t̄)y = 35.5, slope 2.0286; SSE 4.819, SST 76.833,
    // R² 0.937; s = √(4.819/4) = 1.0976; half-range 2.7764 × 1.0976 / √17.5 = 0.7285.
    const result = ok(run(months([10, 13, 13, 17, 17, 21]), { method: 'trend', measure: 'value' }));
    expect(result.kind).toBe('estimate');
    expect(figure(result, 'slope')).toBe('2.03');
    expect(figure(result, 'slope-lower')).toBe('1.3');
    expect(figure(result, 'slope-upper')).toBe('2.76');
    expect(figure(result, 'r2')).toBe('0.94');
    expect(result.range).toMatchObject({ level: 0.95 });
    const said = words(result);
    expect(said).toMatch(/rose by about 2\.03 a month \(95% range \+1\.30 to \+2\.76 a month\)/);
    expect(said).toContain('The line fits closely (R² 0.94).');
  });

  it('says when the data does not establish a direction', () => {
    const result = ok(run(months([10, 14, 9, 13, 10, 14]), { method: 'trend', measure: 'value' }));
    expect(result.method === 'trend' && result.directionEstablished).toBe(false);
    expect(words(result)).toMatch(/includes zero, so the data does not establish a direction/);
    expect(words(result)).toMatch(/fits poorly/);
  });

  it('needs four observations, evenly spaced, over time', () => {
    const few = run(months([1, 2, 3]), { method: 'trend', measure: 'value' });
    if (few.status !== 'ok') expect(few.message).toBe('A trend line needs at least 4 months; there are 3.');
    const gap = run([...months([1, 2, 3]), { month: '2026-05', value: 5 }], { method: 'trend', measure: 'value' });
    expect(gap).toMatchObject({ status: 'ineligible', code: 'uneven' });
    const missing = run(months([1, 2, null, 4, 5]), { method: 'trend', measure: 'value' });
    expect(missing).toMatchObject({ code: 'uneven' });
    if (missing.status !== 'ok') expect(missing.message).toMatch(/^2026-03 has no value.*A missing value is unknown, not zero/);
    const snapshot = runEstimate(model([{ region: 'West', v: 1 }, { region: 'East', v: 2 }]), { method: 'trend', measure: 'v' });
    expect(snapshot).toMatchObject({ code: 'snapshot' });
    if (snapshot.status !== 'ok') expect(snapshot.message).toBe('This view is a single snapshot by region, so it has no history to fit a trend to.');
  });
});

describe('forecast', () => {
  it('extends a straight line when it fits, for at most min(6, ⌊n/3⌋) periods', () => {
    const result = ok(run(months([10, 12, 14, 16, 18, 20]), { method: 'forecast', measure: 'value' }));
    if (result.method !== 'forecast') throw new Error('forecast');
    expect(result.model).toBe('linear');
    expect(result.horizon).toBe(2);
    expect(result.points.map((point) => [point.key, point.value, point.lower, point.upper])).toEqual([
      ['2026-07', '22', '22', '22'],
      ['2026-08', '24', '24', '24'],
    ]);
    const said = words(result);
    expect(said).toBe(
      'If the straight-line trend of the last 6 months continued, value in July 2026 would be about 22 (95% range 22 to 22). ' +
        'In August 2026, 2 months ahead, it would be about 24 (95% range 24 to 24); the range widens the further ahead it goes. ' +
        'Lens does not say whether this will happen: the range shows how far it could reasonably go if the pattern held.',
    );
  });

  it('uses the average of the last three when the line fits poorly (R² below 0.3)', () => {
    // R² 0.08. Level (13 + 10 + 14) / 3 = 12.333; one-step errors 2, −2, 3.333: s₁ = 2.524;
    // t(0.975, 2) = 4.3027: half-range 10.86 at one step, 15.36 at two (√2). The second lower bound dips below zero.
    // Every value is a whole number with no unit of money or rate, so the figures are stated in whole units.
    const result = ok(run(months([10, 14, 9, 13, 10, 14]), { method: 'forecast', measure: 'value' }));
    if (result.method !== 'forecast') throw new Error('forecast');
    expect(result.model).toBe('moving-average');
    expect(result.points.map((point) => [point.value, point.lower, point.upper])).toEqual([
      ['12', '1', '23'],
      ['12', '0', '28'],
    ]);
    expect(result.floored).toBe(true);
    expect(words(result)).toMatch(/^There is no clear straight-line trend in the last 6 months \(R² 0\.08\), so this uses the average of the last 3/);
  });

  it('refuses a period further ahead than it projects, or one already observed', () => {
    const rows = months([10, 12, 14, 16, 18, 20]);
    expect(run(rows, { method: 'forecast', measure: 'value', target: '2026-12' })).toMatchObject({ code: 'beyond-horizon' });
    expect(run(rows, { method: 'forecast', measure: 'value', target: '2026-03' })).toMatchObject({ code: 'already-observed' });
    expect(ok(run(rows, { method: 'forecast', measure: 'value', target: '2026-08' }))).toMatchObject({ target: '2026-08' });
  });

  it('needs six complete periods, and says which were left out', () => {
    const dataset: DatasetOptions = { ...SERIES, periods: { field: 'month', grain: 'month', complete: ['2026-01', '2026-02', '2026-03', '2026-04'] } };
    const result = run(months([1, 2, 3, 4, 5]), { method: 'forecast', measure: 'value' }, dataset);
    expect(result).toMatchObject({ status: 'ineligible', code: 'too-few' });
    if (result.status !== 'ok') expect(result.message).toBe('A forecast needs at least 6 complete months; there are 4. (2026-05 is not declared complete, so it is left out.)');
  });

  it('judges a threshold only when it is in the data and the whole range is on one side', () => {
    const rows: Row[] = [];
    ['2026-01', '2026-02', '2026-03', '2026-04', '2026-05', '2026-06'].forEach((month, index) => rows.push({ month, scenario: 'Actual', spend: 100 + 10 * index }));
    ['2026-07', '2026-08'].forEach((month) => rows.push({ month, scenario: 'Budget', spend: 140 }));
    const dataset: DatasetOptions = { fields: { month: { role: 'time', format: 'YYYY-MM' }, scenario: { role: 'dimension', additive: false }, spend: { role: 'measure', aggregation: 'sum' } } };
    const result = ok(runEstimate(model(rows, dataset), { method: 'forecast', measure: 'spend', slice: { scenario: 'Actual' }, target: '2026-07', threshold: { field: 'scenario', value: 'Budget', side: 'over' } }));
    if (result.method !== 'forecast') throw new Error('forecast');
    // A perfect line: July would be 160, above the July budget of 140.
    expect(result.threshold).toMatchObject({ verdict: 'over', amount: '140', key: '2026-07' });
    expect(words(result)).toContain('On this estimate it would be over the July 2026 budget of 140: the whole 95% range is above it. That is an estimate, not a checked figure.');
    const none = ok(runEstimate(model(rows.filter((row) => row.scenario === 'Actual'), dataset), { method: 'forecast', measure: 'spend', slice: { scenario: 'Actual' }, threshold: { field: 'scenario', value: 'Budget', side: 'over' } }));
    expect(none.method === 'forecast' && none.threshold?.verdict).toBe('missing');
  });
});

describe('anomalies', () => {
  const groups = (values: readonly number[]): Row[] => values.map((value, index) => ({ store: `S${index + 1}`, value }));
  const STORES: DatasetOptions = { fields: { store: { role: 'dimension' }, value: { role: 'measure' } } };

  it('flags a robust z-score of 3.5 or more, and gives the usual band', () => {
    // Median 11, MAD 1: z(40) = 0.6745 × 29 = 19.6. Band 11 ± 3.5 / 0.6745 = 5.81 to 16.19, in whole units 6 to 16.
    const result = ok(runEstimate(model(groups([10, 11, 12, 10, 11, 12, 11, 40]), STORES), { method: 'anomalies', measure: 'value', along: 'store' }));
    if (result.method !== 'anomalies') throw new Error('anomalies');
    expect(result.flagged).toEqual([{ key: 'S8', value: '40', z: '19.6', basis: 'level', direction: 'high' }]);
    expect(result.usual).toEqual({ lower: '6', upper: '16' });
    expect(words(result)).toBe(
      'In value, one value is unusual compared with the other store values: S8 (40, far above the rest). Values from about 6 to 16 count as usual here. Lens flags them; it does not say why.',
    );
  });

  it('measures the spread by the mean absolute deviation when half the values are equal', () => {
    // Median 5, MAD 0; mean absolute deviation 5/8: z(9) = 4 / (1.2533 × 0.625) = 5.1.
    const result = ok(runEstimate(model(groups([5, 5, 5, 5, 5, 6, 5, 9]), STORES), { method: 'anomalies', measure: 'value', along: 'store' }));
    if (result.method !== 'anomalies') throw new Error('anomalies');
    expect(result.scale).toBe('meanad');
    expect(result.flagged.map((item) => [item.key, item.z])).toEqual([['S8', '5.1']]);
  });

  it('finds nothing unusual in a series of equal values, and says so', () => {
    const result = ok(runEstimate(model(groups([3, 3, 3, 3, 3, 3, 3, 3]), STORES), { method: 'anomalies', measure: 'value', along: 'store' }));
    expect(words(result)).toBe('No value value is unusual: all 8 are the same.');
  });

  it('along time also tests the change from one period to the next', () => {
    const result = ok(run(months([10, 11, 10, 11, 10, 11, 10, 18, 18, 17]), { method: 'anomalies', measure: 'value' }));
    if (result.method !== 'anomalies') throw new Error('anomalies');
    expect(result.flagged.some((item) => item.basis === 'change' && item.key === '2026-08')).toBe(true);
    expect(words(result)).toMatch(/the jump into August 2026 \(\+8 from the month before\)/);
  });

  it('needs eight values', () => {
    expect(runEstimate(model(groups([1, 2, 3]), STORES), { method: 'anomalies', measure: 'value', along: 'store' })).toMatchObject({ code: 'too-few' });
  });
});

describe('control limits', () => {
  it('sets the centre at the mean and σ from the average moving range', () => {
    // Mean 111/8 = 13.875; moving ranges 2 1 2 1 1 1 18, mean 26/7 = 3.714; σ = 3.714 / 1.128 = 3.293.
    // ±2σ: 7.29 to 20.46; ±3σ: 4.00 to 23.75; in whole units, as the values are.
    const result = ok(run(months([10, 12, 11, 13, 12, 11, 12, 30]), { method: 'control-limits', measure: 'value' }));
    if (result.method !== 'control-limits') throw new Error('control');
    expect(result.center).toBe('14');
    expect(result.warning).toEqual({ lower: '7', upper: '20' });
    expect(result.action).toEqual({ lower: '4', upper: '24' });
    const decimals = ok(run(months([10.5, 12, 11, 13, 12, 11, 12, 30]), { method: 'control-limits', measure: 'value' }));
    expect(decimals.method === 'control-limits' && decimals.center).toBe('13.9');
    expect(result.outside).toEqual([{ key: '2026-08', value: '30', zone: 'action', side: 'above' }]);
    expect(words(result)).toMatch(/One month is outside the action limits: August 2026 \(30\)\./);
  });

  it('is only for a series over time', () => {
    const result = runEstimate(model([{ store: 'A', v: 1 }]), { method: 'control-limits', measure: 'v' });
    expect(result).toMatchObject({ code: 'snapshot' });
  });
});

describe('correlation', () => {
  const pairs = (xs: readonly number[], ys: readonly number[]): Row[] => xs.map((x, index) => ({ campaign: `C${index + 1}`, spend: x, leads: ys[index] }));
  const CAMPAIGNS: DatasetOptions = { fields: { campaign: { role: 'dimension' }, spend: { role: 'measure' }, leads: { role: 'measure' } } };

  it("gives Pearson's r with a Fisher-z range, its strength, and never a cause", () => {
    // Σdxdy 13.5, Σdx² 17.5, Σdy² 13.5: r = 0.878. z = 1.3685 ± 1.96/√3: 0.23 to 0.99.
    const result = ok(runEstimate(model(pairs([1, 2, 3, 4, 5, 6], [2, 4, 5, 4, 5, 7]), CAMPAIGNS), { method: 'correlation', measure: 'spend', versus: 'leads', along: 'campaign' }));
    if (result.method !== 'correlation') throw new Error('correlation');
    expect([result.r, figure(result, 'r-lower'), figure(result, 'r-upper')]).toEqual(['0.88', '0.23', '0.99']);
    expect(result.strength).toBe('strong');
    expect(words(result)).toBe(
      'Across the 6 campaigns, spend and leads moved together, strongly: Pearson r is about 0.88 (95% range 0.23 to 0.99). Moving together does not show that one causes the other.',
    );
  });

  it('labels strength by size', () => {
    const r = (ys: number[]) => {
      const result = runEstimate(model(pairs([1, 2, 3, 4, 5, 6], ys), CAMPAIGNS), { method: 'correlation', measure: 'spend', versus: 'leads', along: 'campaign' });
      return result.status === 'ok' && result.method === 'correlation' ? result.strength : result.status;
    };
    expect(r([6, 5, 4, 3, 2, 1])).toBe('strong');
    expect(r([1, 3, 2, 3, 2, 3])).toBe('moderate');
    expect(r([3, 1, 2, 2, 1, 3])).toBe('none');
  });

  it('needs two measures, six pairs, and values that vary', () => {
    const view = model(pairs([1, 2, 3, 4, 5, 6], [2, 4, 5, 4, 5, 7]), CAMPAIGNS);
    expect(runEstimate(view, { method: 'correlation', measure: 'spend', along: 'campaign' })).toMatchObject({ code: 'no-pairs' });
    expect(runEstimate(model(pairs([1, 2, 3], [1, 2, 3]), CAMPAIGNS), { method: 'correlation', measure: 'spend', versus: 'leads', along: 'campaign' })).toMatchObject({ code: 'too-few' });
    expect(runEstimate(model(pairs([1, 2, 3, 4, 5, 6], [2, 2, 2, 2, 2, 2]), CAMPAIGNS), { method: 'correlation', measure: 'spend', versus: 'leads', along: 'campaign' })).toMatchObject({ code: 'constant' });
  });
});

describe('spread', () => {
  it('gives the sample standard deviation with a chi-square range', () => {
    // Mean 5, Σ(x − 5)² = 32, s² = 32/7, s = 2.138; √(32/16.013) = 1.414; √(32/1.690) = 4.352.
    const result = ok(run(months([2, 4, 4, 4, 5, 5, 7, 9]), { method: 'spread', measure: 'value' }));
    expect([figure(result, 'sd'), figure(result, 'sd-lower'), figure(result, 'sd-upper')]).toEqual(['2.14', '1.41', '4.35']);
    expect(words(result)).toBe('Over the 8 months from January 2026 to August 2026, the standard deviation of value is about 2.14 (95% range 1.41 to 4.35), around a mean of about 5.');
  });

  it('says the variance when that is what was asked', () => {
    const result = ok(run(months([2, 4, 4, 4, 5, 5, 7, 9]), { method: 'spread', measure: 'value', focus: 'variance' }));
    expect(words(result)).toMatch(/the variance of value is about 4\.57 in squared units/);
  });
});

describe('labels and wording', () => {
  const cases: EstimateRequest[] = [
    { method: 'trend', measure: 'value' },
    { method: 'forecast', measure: 'value' },
    { method: 'anomalies', measure: 'value' },
    { method: 'control-limits', measure: 'value' },
    { method: 'spread', measure: 'value' },
  ];
  const rows = months([10, 13, 13, 17, 17, 21, 20, 24, 26]);

  it.each(cases)('$method: is labelled Estimate, with method, inputs, range and assumptions, never as fact', (request) => {
    const result = ok(run(rows, request));
    const rendered = renderEstimate(result, { locale: 'en-US', origin: 'rows' });
    expect(rendered.label).toBe('Estimate');
    expect(rendered.brief.startsWith('Estimate: ')).toBe(true);
    for (const label of ['Label', 'Method', 'Inputs', 'Range', 'Assumptions', 'Source values']) {
      expect(rendered.evidence.map((line) => line.label), label).toContain(label);
    }
    expect(rendered.headline).toMatch(/\babout\b|\bwould\b|\bunusual\b/);
    expect(rendered.headline).not.toMatch(/\bwill (be|reach|rise|fall)\b/);
  });

  it('labels statistics Statistic and states the method and population', () => {
    const rendered = renderEstimate(ok(run(rows, { method: 'statistics', measure: 'value' })), { locale: 'en-US', origin: 'rows' });
    expect(rendered.label).toBe('Statistic');
    expect(rendered.brief.startsWith('Statistic: Over the 9 months')).toBe(true);
    expect(rendered.evidence.find((line) => line.label === 'Method')?.value).toBe('Unweighted mean and median of 9 months');
  });

  it('renders a refusal as the reason, with its label', () => {
    const rendered = renderEstimate(run(months([1, 2]), { method: 'forecast', measure: 'value' }), { locale: 'en-US', origin: 'rows' });
    expect(rendered.headline).toBe('A forecast needs at least 6 months; there are 2.');
    expect(rendered.brief).toMatch(/^Estimate \(Forecast\), not made: /);
  });

  it('draws trend, forecast and control limits as a mini chart: values, the dashed estimate and its range', () => {
    const trend = renderEstimate(ok(run(rows, { method: 'trend', measure: 'value' })), { locale: 'en-US', origin: 'rows' });
    expect(trend.chart).toMatchObject({ kind: 'trend', lineLabel: 'Straight-line fit (estimate)' });
    const forecast = renderEstimate(ok(run(rows, { method: 'forecast', measure: 'value' })), { locale: 'en-US', origin: 'rows' });
    expect(forecast.chart?.labels).toHaveLength(9 + 3);
    expect(forecast.chart?.actual.slice(-3)).toEqual([null, null, null]);
    expect(forecast.chart?.upper?.slice(0, 8).every((value) => value === null)).toBe(true);
    expect(renderEstimate(ok(run(rows, { method: 'control-limits', measure: 'value' })), { locale: 'en-US', origin: 'rows' }).chart?.kind).toBe('control');
    expect(renderEstimate(ok(run(rows, { method: 'statistics', measure: 'value' })), { locale: 'en-US', origin: 'rows' }).chart).toBeUndefined();
  });
});

describe('eligibility', () => {
  it('lists every method, with the reason when one cannot run', () => {
    const entries = checkEstimates(model(months([1, 2, 3]), SERIES));
    expect(entries.map((entry) => entry.id)).toEqual(['statistics', 'distribution', 'trend', 'forecast', 'anomalies', 'control-limits', 'correlation', 'spread']);
    expect(entries.find((entry) => entry.id === 'statistics')).toMatchObject({ eligible: true, kind: 'statistic', question: 'What is the average monthly value?' });
    expect(entries.find((entry) => entry.id === 'forecast')).toMatchObject({ eligible: false, reason: 'A forecast needs at least 6 months; there are 3.' });
    expect(entries.find((entry) => entry.id === 'correlation')).toMatchObject({ eligible: false, reason: 'Needs two measures, and this view has one.' });
  });

  it('keeps out what the app turned off', () => {
    const entries = checkEstimates(model(months([1, 2, 3, 4, 5, 6]), SERIES), ['trend']);
    expect(entries.filter((entry) => entry.eligible).map((entry) => entry.id)).toEqual(['trend']);
    expect(entries.find((entry) => entry.id === 'forecast')).toMatchObject({ code: 'not-allowed' });
  });

  it('stays available when a choice of group makes it work, and asks for that choice', () => {
    const rows = ['2026-01', '2026-02', '2026-03', '2026-04', '2026-05', '2026-06'].flatMap((month, index) => [
      { month, segment: 'A', users: 10 + index }, { month, segment: 'B', users: 20 - index },
    ]);
    const dataset: DatasetOptions = { fields: { month: { role: 'time', format: 'YYYY-MM' }, segment: { role: 'dimension', label: 'Segment' }, users: { role: 'measure' } } };
    const trend = checkEstimates(model(rows, dataset)).find((entry) => entry.id === 'trend');
    expect(trend).toMatchObject({ eligible: true, question: 'What is the trend in users for one segment?' });
  });

  it('says why a snapshot has no history', () => {
    const entries = checkEstimates(model([{ region: 'West', v: 1 }, { region: 'East', v: 2 }]));
    expect(entries.find((entry) => entry.id === 'forecast')?.reason).toBe('This view is a single snapshot by region, so it has no history to project.');
  });
});
