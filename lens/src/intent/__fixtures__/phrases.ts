/**
 * The views PHRASES.md reads its examples against, and the one-line form it writes a
 * reading in. Shared by the phrase-set test so that the document and the parser cannot drift.
 */
import type { Intent, Lexicon } from '../../types';
import { buildLexicon } from '../lexicon';
import { makeModel, queueSnapshot, revenueByRegion } from './models';

const dayKeys: string[] = [];
for (let day = 1; day <= 31; day += 1) dayKeys.push(`2026-01-${String(day).padStart(2, '0')}`);
for (let day = 1; day <= 28; day += 1) dayKeys.push(`2026-02-${String(day).padStart(2, '0')}`);
for (let day = 1; day <= 9; day += 1) dayKeys.push(`2026-03-${String(day).padStart(2, '0')}`);

/** View name → what it has. The descriptions are the "Views" table of PHRASES.md. */
export const PHRASE_VIEWS: Record<string, { description: string; lexicon: Lexicon }> = {
  revenue: {
    description: 'month (2026-02, 2026-03) × region (West, East) × revenue',
    lexicon: buildLexicon(revenueByRegion),
  },
  total: {
    description: 'month (2026-02, 2026-03) × revenue, with no breakdown',
    lexicon: buildLexicon(makeModel([
      { name: 'month', role: 'time', values: ['2026-02', '2026-03'] },
      { name: 'revenue', role: 'measure', values: [120000, 105000] },
    ])),
  },
  years: {
    description: 'month (2025-01, 2025-02, 2025-03, 2025-12, 2026-01, 2026-02, 2026-03) × region (West, East) × revenue',
    lexicon: buildLexicon(makeModel([
      { name: 'month', role: 'time', values: ['2025-01', '2025-02', '2025-03', '2025-12', '2026-01', '2026-02', '2026-03'] },
      { name: 'region', role: 'dimension', values: ['West', 'East', 'West', 'East', 'West', 'East', 'West'] },
      { name: 'revenue', role: 'measure', values: [1, 2, 3, 4, 5, 6, 7] },
    ])),
  },
  daily: {
    description: 'date (every day from 2026-01-01 to 2026-03-09) × region (West, East) × revenue, with periods declared by month',
    lexicon: buildLexicon(makeModel(
      [
        { name: 'date', role: 'time', format: 'YYYY-MM-DD', values: dayKeys },
        { name: 'region', role: 'dimension', values: dayKeys.map((_, index) => (index % 2 === 0 ? 'East' : 'West')) },
        { name: 'revenue', role: 'measure', values: dayKeys.map((_, index) => index) },
      ],
      { periods: { field: 'date', grain: 'month', complete: ['2026-01', '2026-02'] } },
    )),
  },
  queues: {
    description: 'queue (Billing, Technical support, Returns, Onboarding) × open_tickets, one snapshot',
    lexicon: buildLexicon(queueSnapshot),
  },
  channels: {
    description: 'a chart: category labelled "Channel" (Phone, Live chat, Email) × value labelled "First response time"',
    lexicon: buildLexicon(makeModel([
      { name: 'category', role: 'dimension', label: 'Channel', values: ['Phone', 'Live chat', 'Email'] },
      { name: 'value', role: 'measure', label: 'First response time', values: [1, 2, 3] },
    ])),
  },
  segments: {
    description: 'month (2026-02, 2026-03) × region (West, East, Other) × segment (Enterprise, SMB, Other) × revenue, margin',
    lexicon: buildLexicon(makeModel([
      { name: 'month', role: 'time', values: ['2026-02', '2026-03', '2026-02', '2026-03'] },
      { name: 'region', role: 'dimension', values: ['West', 'Other', 'East', 'Other'] },
      { name: 'segment', role: 'dimension', values: ['Enterprise', 'SMB', 'Other', 'Other'] },
      { name: 'revenue', role: 'measure', values: [1, 2, 3, 4] },
      { name: 'margin', role: 'measure', values: [1, 2, 3, 4] },
    ])),
  },
  receivables: {
    description:
      'as_of (2026-09-30, 2026-10-31) × customer (Acme, Globex) × ar_over60_usd labelled "Overdue receivables" ' +
      '(aliases "AR over 60", "balance"), ar_total_usd labelled "Total receivables" (alias "balance")',
    lexicon: buildLexicon(makeModel([
      { name: 'as_of', role: 'time', format: 'YYYY-MM-DD', label: 'As of', values: ['2026-09-30', '2026-10-31', '2026-09-30', '2026-10-31'] },
      { name: 'customer', role: 'dimension', values: ['Acme', 'Acme', 'Globex', 'Globex'] },
      { name: 'ar_over60_usd', role: 'measure', label: 'Overdue receivables', aliases: ['AR over 60', 'balance'], values: [1, 2, 3, 4] },
      { name: 'ar_total_usd', role: 'measure', label: 'Total receivables', aliases: ['balance'], values: [1, 2, 3, 4] },
    ])),
  },
  budget: {
    description:
      'dept_name labelled "Department" (Rooms, IT) × scenario (Budget, Actual) × amount_usd labelled "Spend" (additive)',
    lexicon: buildLexicon(makeModel([
      { name: 'dept_name', role: 'dimension', label: 'Department', values: ['Rooms', 'Rooms', 'IT', 'IT'] },
      { name: 'scenario', role: 'dimension', values: ['Budget', 'Actual', 'Budget', 'Actual'] },
      { name: 'amount_usd', role: 'measure', label: 'Spend', aggregation: 'sum', values: [1, 2, 3, 4] },
    ])),
  },
  scenarios: {
    description: 'scenario (Budget, Forecast, Actual) × amount_usd labelled "Spend" (additive)',
    lexicon: buildLexicon(makeModel([
      { name: 'scenario', role: 'dimension', values: ['Budget', 'Forecast', 'Actual'] },
      { name: 'amount_usd', role: 'measure', label: 'Spend', aggregation: 'sum', values: [1, 2, 3] },
    ])),
  },
  quota: {
    description: 'a chart: category labelled "Rep" (Okafor, Lindqvist, Novak) × value labelled "Quota attainment"',
    lexicon: buildLexicon(makeModel([
      { name: 'category', role: 'dimension', label: 'Rep', values: ['Okafor', 'Lindqvist', 'Novak'] },
      { name: 'value', role: 'measure', label: 'Quota attainment', values: [1, 2, 3] },
    ])),
  },
  stock: {
    description:
      'as_of (2026-11-20, 2026-11-27) × location_name labelled "Location" (Central warehouse, Northgate store) × ' +
      'on_hand_qty labelled "Stock on hand" (a level; aliases "inventory", "units on hand", "stock")',
    lexicon: buildLexicon(makeModel([
      { name: 'as_of', role: 'time', format: 'YYYY-MM-DD', label: 'Count date', values: ['2026-11-20', '2026-11-27', '2026-11-20', '2026-11-27'] },
      { name: 'location_name', role: 'dimension', label: 'Location', values: ['Central warehouse', 'Central warehouse', 'Northgate store', 'Northgate store'] },
      {
        name: 'on_hand_qty', role: 'measure', label: 'Stock on hand', aliases: ['inventory', 'units on hand', 'stock'],
        aggregation: 'balance', values: [1, 2, 3, 4],
      },
    ])),
  },
  incidents: {
    description:
      'assignment_group labelled "Queue" (Network, Crew apps) × nearing_sla labelled "Incidents nearing SLA", ' +
      'open_incidents labelled "Open incidents" (both levels)',
    lexicon: buildLexicon(makeModel([
      { name: 'assignment_group', role: 'dimension', label: 'Queue', values: ['Network', 'Crew apps'] },
      { name: 'nearing_sla', role: 'measure', label: 'Incidents nearing SLA', aggregation: 'balance', values: [1, 2] },
      { name: 'open_incidents', role: 'measure', label: 'Open incidents', aggregation: 'balance', values: [3, 4] },
    ])),
  },
  campaigns: {
    description: 'campaign (Fibre search, Connected TV) × spend (additive), leads (additive), cost_per_lead',
    lexicon: buildLexicon(makeModel([
      { name: 'campaign', role: 'dimension', values: ['Fibre search', 'Connected TV'] },
      { name: 'spend', role: 'measure', aggregation: 'sum', values: [1, 2] },
      { name: 'leads', role: 'measure', aggregation: 'sum', values: [1, 2] },
      { name: 'cost_per_lead', role: 'measure', values: [1, 2] },
    ])),
  },
};

const quoted = (text: string): string => JSON.stringify(text);

/**
 * A reading on one line, in a fixed order:
 *
 *   compare measure=revenue axis=month prior=2026-02 current=2026-03 slice={region:West}
 *   unsupported:forecast          (the id of the refusal: see `refusalId`)
 *   unrecognized
 */
export function readingOf(intent: Intent, refusalId: (message: string) => string): string {
  if (intent.kind === 'unrecognized') return 'unrecognized';
  if (intent.kind === 'unsupported') return `unsupported:${refusalId(intent.message)}`;
  if (intent.kind === 'estimate') {
    const parts: string[] = [`estimate:${intent.method}`];
    if (intent.focus !== undefined) parts.push(`focus=${intent.focus}`);
    if (intent.measure !== undefined) parts.push(`measure=${intent.measure}`);
    if (intent.versus !== undefined) parts.push(`versus=${intent.versus}`);
    if (intent.along !== undefined) parts.push(`along=${intent.along}`);
    if (intent.slice !== undefined) parts.push(`slice={${Object.entries(intent.slice).map(([field, value]) => `${field}:${value}`).join(', ')}}`);
    if (intent.keys !== undefined) parts.push(`keys=${intent.keys.join(',')}`);
    if (intent.when !== undefined) {
      const when = intent.when;
      parts.push(`when=${'month' in when ? `month:${when.month}${when.year !== undefined ? `/${when.year}` : ''}` : 'next' in when ? `next:${when.next} ${when.unit}` : when.span}`);
    }
    if (intent.perGroup !== undefined) parts.push(`perGroup=${intent.perGroup}`);
    if (intent.threshold !== undefined) parts.push(`threshold=${intent.threshold.side} ${intent.threshold.value}`);
    if (intent.line !== undefined) parts.push(`line=${quoted(intent.line)}`);
    if (intent.yesNo) parts.push('yesNo');
    if (intent.causal !== undefined) parts.push(`causal=${quoted(intent.causal.factor)}`);
    if (intent.unbound !== undefined) parts.push(`unbound=[${intent.unbound.map(quoted).join(', ')}]`);
    if (intent.ambiguous !== undefined) {
      parts.push(`ambiguous=[${intent.ambiguous.map((item) => `${quoted(item.text)}: ${item.fields.join(' or ')}`).join(', ')}]`);
    }
    return parts.join(' ');
  }
  const parts: string[] = [intent.tool];
  if (intent.measure !== undefined) parts.push(`measure=${intent.measure}`);
  if (intent.groupBy !== undefined) parts.push(`groupBy=${intent.groupBy}`);
  if (intent.rankBy !== undefined) parts.push(`rankBy=${intent.rankBy}`);
  if (intent.axis !== undefined) parts.push(`axis=${intent.axis}`);
  if (intent.prior !== undefined) parts.push(`prior=${intent.prior}`);
  if (intent.current !== undefined) parts.push(`current=${intent.current}`);
  if (intent.relative !== undefined) parts.push(`relative=${intent.relative}`);
  if (intent.slice !== undefined) parts.push(`slice={${Object.entries(intent.slice).map(([field, value]) => `${field}:${value}`).join(', ')}}`);
  if (intent.order !== undefined) parts.push(`order=${intent.order}`);
  if (intent.limit !== undefined) parts.push(`limit=${intent.limit}`);
  if (intent.requestedBreakdown !== undefined) parts.push(`requestedBreakdown=${quoted(intent.requestedBreakdown)}`);
  if (intent.causal !== undefined) parts.push(`causal=${quoted(intent.causal.factor)}`);
  if (intent.wantsTotal) parts.push('wantsTotal');
  if (intent.unbound !== undefined) parts.push(`unbound=[${intent.unbound.map(quoted).join(', ')}]`);
  if (intent.ambiguous !== undefined) {
    parts.push(`ambiguous=[${intent.ambiguous.map((item) => `${quoted(item.text)}: ${item.fields.join(' or ')}`).join(', ')}]`);
  }
  return parts.join(' ');
}
