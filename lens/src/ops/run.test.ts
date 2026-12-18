import { describe, expect, it } from 'vitest';
import type { DataModel, OperationRequest } from '../types';
import { TOOL_NAMES } from '../types';
import { REVENUE_DATASET, REVENUE_ROWS, buildModel } from './__fixtures__/model';
import { checkEligibility, runOperation } from './index';

const model = () => buildModel({ rows: REVENUE_ROWS, dataset: REVENUE_DATASET, revision: 9 });
const run = (request: unknown, on: DataModel = model()) => runOperation(on, request as OperationRequest);

describe('runOperation: bad input never throws', () => {
  it('returns an invalid-request issue for requests that are not requests', () => {
    for (const request of [null, undefined, 42, 'compare', [], {}, { tool: 'forecast' }, { tool: 'constructor' }]) {
      const result = run(request);
      expect(result).toMatchObject({ version: 1, revision: 9, status: 'needs-input', code: 'invalid-request', claims: [] });
      expect(TOOL_NAMES).toContain(result.tool);
    }
  });

  it('returns an issue for each tool when fields are missing or of the wrong type', () => {
    const requests: unknown[] = [
      { tool: 'summary' },
      { tool: 'summary', measure: 7 },
      { tool: 'summary', measure: 'revenue', slice: 'West' },
      { tool: 'summary', measure: 'revenue', slice: { region: 1 } },
      { tool: 'summary', measure: 'revenue', slice: ['West'] },
      { tool: 'rank' },
      { tool: 'rank', measure: 'revenue' },
      { tool: 'rank', measure: 'revenue', by: {} },
      { tool: 'rank', measure: 'revenue', by: 'region', limit: 'three' },
      { tool: 'rank', measure: 'revenue', by: 'region', limit: -1 },
      { tool: 'rank', measure: 'revenue', by: 'region', limit: Number.NaN },
      { tool: 'compare' },
      { tool: 'compare', measure: 'revenue' },
      { tool: 'compare', measure: 'revenue', axis: 'month' },
      { tool: 'compare', measure: 'revenue', axis: 'month', prior: '2026-02' },
      { tool: 'compare', measure: 'revenue', axis: 'month', prior: 2, current: 3 },
      { tool: 'contribution' },
      { tool: 'contribution', prior: '2026-02' },
      { tool: 'contribution', prior: null, current: null },
    ];
    for (const request of requests) {
      const result = run(request);
      expect(result.status, JSON.stringify(request)).toBe('needs-input');
      expect(result.status !== 'ok' && result.code, JSON.stringify(request)).toBe('invalid-request');
      expect(result.tool).toBe((request as { tool: string }).tool);
      expect(typeof (result as { message: string }).message).toBe('string');
    }
  });

  it('treats field names that shadow object properties as ordinary unknown fields', () => {
    for (const name of ['constructor', 'toString', '__proto__', 'hasOwnProperty']) {
      expect(run({ tool: 'summary', measure: name })).toMatchObject({ code: 'unknown-field' });
      expect(run({ tool: 'rank', measure: 'revenue', by: name })).toMatchObject({ code: 'unknown-field' });
      expect(run({ tool: 'compare', measure: 'revenue', axis: name, prior: 'a', current: 'b' })).toMatchObject({ code: 'unknown-field' });
      expect(run({ tool: 'summary', measure: 'revenue', slice: { [name]: 'x' } })).toMatchObject({ code: 'unknown-field' });
    }
  });

  it('abstains on a malformed model instead of throwing', () => {
    const broken = { ...model(), columns: null } as unknown as DataModel;
    for (const request of [
      { tool: 'summary', measure: 'revenue' },
      { tool: 'rank', measure: 'revenue', by: 'region' },
      { tool: 'compare', measure: 'revenue', axis: 'month', prior: '2026-02', current: '2026-03' },
      { tool: 'contribution', prior: '2026-02', current: '2026-03' },
    ]) {
      const result = run(request, broken);
      expect(result.status).not.toBe('ok');
      expect(result.claims).toEqual([]);
    }
    expect(() => checkEligibility(broken, TOOL_NAMES)).not.toThrow();
    expect(checkEligibility(broken, TOOL_NAMES).every((entry) => !entry.eligible)).toBe(true);
    expect(() => run({ tool: 'summary', measure: 'revenue' }, null as unknown as DataModel)).not.toThrow();
  });

  it('answers on an empty view with an issue', () => {
    const empty = buildModel({ rows: [] });
    expect(run({ tool: 'summary', measure: 'revenue' }, empty)).toMatchObject({ code: 'unknown-field' });
    expect(checkEligibility(empty, TOOL_NAMES).map((entry) => entry.eligible)).toEqual([false, false, false, false]);
  });
});

describe('runOperation: results', () => {
  const requests: OperationRequest[] = [
    { tool: 'summary', measure: 'revenue' },
    { tool: 'rank', measure: 'revenue', by: 'region', slice: { month: '2026-03' } },
    { tool: 'compare', measure: 'revenue', axis: 'month', prior: '2026-02', current: '2026-03' },
    { tool: 'contribution', prior: '2026-02', current: '2026-03' },
    { tool: 'contribution', prior: '2026-02', current: '2026-07' },
  ];

  it('are plain JSON carrying the revision, with complete claims', () => {
    for (const request of requests) {
      const result = run(request);
      expect(JSON.parse(JSON.stringify(result)), request.tool).toEqual(result);
      expect(result.version).toBe(1);
      expect(result.revision).toBe(9);
      expect(result.tool).toBe(request.tool);
      const ids = result.claims.map((claim) => claim.id);
      expect(new Set(ids).size, request.tool).toBe(ids.length);
      for (const claim of result.claims) {
        expect(claim.metric).toBe('revenue');
        expect(claim.operation).toBe(request.tool);
        expect(claim.revision).toBe(9);
        expect(claim.filters).toEqual(result.filters);
        expect(claim.value).toMatch(/^-?\d+(\.\d+)?$/);
        expect(Array.isArray(claim.observations)).toBe(true);
        // Only a count of zero has nothing to point at.
        if (claim.value !== '0' || claim.kind !== 'count') expect(claim.sources.length).toBeGreaterThan(0);
        for (const source of claim.sources) expect(source.revision).toBe(9);
      }
    }
  });

  it('do not change the model or the request', () => {
    const subject = model();
    const before = JSON.stringify(subject);
    for (const request of requests) {
      const frozen = Object.freeze({ ...request });
      run(frozen, subject);
      checkEligibility(subject, TOOL_NAMES);
    }
    expect(JSON.stringify(subject)).toBe(before);
  });

  it('are the same every time', () => {
    for (const request of requests) expect(run(request)).toEqual(run(request));
    expect(checkEligibility(model(), TOOL_NAMES)).toEqual(checkEligibility(model(), TOOL_NAMES));
  });
});
