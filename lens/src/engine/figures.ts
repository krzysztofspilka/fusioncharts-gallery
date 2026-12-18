/**
 * Key figures: the few verified values worth seeing at a glance (the latest value, the
 * change, the leader, the total), and the source values as a CSV file.
 *
 * Every figure comes from running one of the four operations, so it is checked the same
 * way an answer is, and activating it opens that answer with its working.
 */
import { Decimal } from '../core/decimal';
import { runOperation } from '../ops';
import type {
  CompareRequest, Direction, FigureView, Formatter, OperationRequest, OperationResult, ToolName,
} from '../types';
import type { Analysis } from './index';
import { comparesOverTime } from './lead';
import { eligibilityOf, visibleFields } from './shared';

export interface Figure extends FigureView {
  request: OperationRequest;
}

const MAX_FIGURES = 4;

function keyLabel(analysis: Analysis, field: string, key: string, formatter: Formatter, style: 'bare' | 'long' = 'long'): string {
  const profile = Object.hasOwn(analysis.model.fields, field) ? analysis.model.fields[field] : undefined;
  return profile?.time ? formatter.timeKey(key, profile.time.grain, style) : key;
}

/** The filters an answer was held to, as a viewer reads them: "March 2026, West". */
function scopeOf(analysis: Analysis, filters: Readonly<Record<string, string>>, formatter: Formatter): string {
  return Object.entries(filters)
    .map(([field, key]) => keyLabel(analysis, field, key, formatter))
    .join(', ');
}

function tryRun(analysis: Analysis, tool: ToolName): { request: OperationRequest; result: Extract<OperationResult, { status: 'ok' }> } | null {
  const entry = eligibilityOf(analysis, tool);
  if (!entry?.eligible || !entry.defaults) return null;
  try {
    const result = runOperation(analysis.model, entry.defaults);
    return result.status === 'ok' ? { request: entry.defaults, result } : null;
  } catch {
    return null;
  }
}

/** True when the view's default comparison sets two versions of the same figures side by side. */
function comparesVersions(analysis: Analysis): boolean {
  const entry = eligibilityOf(analysis, 'compare');
  const axis = entry?.eligible ? (entry.defaults as CompareRequest | undefined)?.axis : undefined;
  if (axis === undefined || !Object.hasOwn(analysis.model.fields, axis)) return false;
  return analysis.model.fields[axis]?.additive === false;
}

/** Up to four figures for a view, most informative first. Empty when nothing can be checked. */
export function figures(analysis: Analysis, formatter: Formatter): Figure[] {
  const out: Figure[] = [];

  // The latest value and how it moved, when the view runs over time; or one version of the
  // figures against another (Actual against Budget), when the host declared them versions.
  const versions = comparesVersions(analysis);
  const compared = comparesOverTime(analysis) || versions ? tryRun(analysis, 'compare') : null;
  if (compared && compared.result.tool === 'compare') {
    const { result, request } = compared;
    const axis = (request as CompareRequest).axis;
    const current = keyLabel(analysis, axis, result.current.key, formatter);
    const prior = keyLabel(analysis, axis, result.prior.key, formatter, 'bare');
    const scope = scopeOf(analysis, result.filters, formatter);
    out.push({
      id: 'latest',
      label: result.metric.label,
      value: formatter.measure(result.current.value, result.metric),
      detail: scope ? `${current} · ${scope}` : current,
      tool: 'compare',
      request,
    });
    const direction: Direction = result.direction;
    const change = formatter.change(result.absolute, result.metric, { signed: true });
    const relative = result.relative ? ` (${formatter.percent(result.relative.percent, { signed: true })})` : '';
    out.push({
      id: 'change',
      label: versions ? 'Difference' : 'Change',
      value: direction === 'flat' ? (versions ? 'No difference' : 'No change') : `${change}${relative}`,
      detail: versions ? `against ${prior}` : `since ${prior}`,
      direction,
      tool: 'compare',
      request,
    });
  }

  // What contributed most to that change, when the groups are a declared complete split.
  const broken = tryRun(analysis, 'contribution');
  if (broken && broken.result.tool === 'contribution') {
    const { result, request } = broken;
    const [driver] = result.groups;
    if (driver && driver.direction !== 'flat') {
      out.push({
        id: 'driver',
        label: `Largest ${driver.direction === 'up' ? 'rise' : 'fall'}`,
        value: driver.label,
        detail: formatter.change(driver.change, result.metric, { signed: true }),
        direction: driver.direction,
        tool: 'contribution',
        request,
      });
    }
  }

  // The leader, when there are groups to rank.
  const ranked = tryRun(analysis, 'rank');
  if (ranked && ranked.result.tool === 'rank') {
    const { result, request } = ranked;
    const leaders = result.entries.filter((entry) => entry.rank === 1);
    const [leader] = leaders;
    if (leader && result.change) {
      // Ranked by change: the leader is the largest rise, and only when something rose.
      const rose = (Decimal.parse(leader.operand.value)?.cmp(Decimal.ZERO) ?? 0) > 0;
      if (rose) {
        const from = keyLabel(analysis, result.change.axis.field, result.change.prior, formatter, 'bare');
        const to = keyLabel(analysis, result.change.axis.field, result.change.current, formatter, 'bare');
        out.push({
          id: 'leader',
          label: leaders.length > 1 ? `Largest rise (tie of ${leaders.length})` : 'Largest rise',
          value: leader.operand.key,
          detail: `${formatter.change(leader.operand.value, result.metric, { signed: true })} · ${from} to ${to}`,
          direction: 'up',
          tool: 'rank',
          request,
        });
      }
    } else if (leader) {
      // Say which observation the ranking was taken at, when one was fixed.
      const scope = scopeOf(analysis, result.filters, formatter);
      const figure = formatter.measure(leader.operand.value, result.metric);
      out.push({
        id: 'leader',
        label: leaders.length > 1 ? `Highest (tie of ${leaders.length})` : 'Highest',
        value: leader.operand.key,
        detail: scope ? `${figure} \u00b7 ${scope}` : figure,
        tool: 'rank',
        request,
      });
    }
  }

  // The total where one may be stated, otherwise the range.
  const summed = tryRun(analysis, 'summary');
  if (summed && summed.result.tool === 'summary') {
    const { result, request } = summed;
    if (result.total) {
      out.push({
        id: 'total',
        label: 'Total',
        value: formatter.measure(result.total.value, result.metric),
        detail: `${result.count.valid.toLocaleString('en-US')} values`,
        tool: 'summary',
        request,
      });
    } else if (out.length < MAX_FIGURES) {
      const same = Decimal.parse(result.min.value)?.eq(Decimal.parse(result.max.value) ?? Decimal.ZERO) ?? false;
      out.push({
        id: 'range',
        label: 'Range',
        value: same
          ? formatter.measure(result.min.value, result.metric)
          : `${formatter.measure(result.min.value, result.metric)} to ${formatter.measure(result.max.value, result.metric)}`,
        detail: `${result.count.valid.toLocaleString('en-US')} values${result.count.missing > 0 ? `, ${result.count.missing} missing` : ''}`,
        tool: 'summary',
        request,
      });
    }
  }

  return out.slice(0, MAX_FIGURES);
}

// ───────── Export ─────────

/** A leading character that makes a spreadsheet treat a text cell as a formula. */
const FORMULA_START = /^[=+\-@\t\r]/;
const PLAIN_NUMBER = /^-?(?:0|[1-9]\d*)(?:\.\d+)?$/;

function csvCell(value: unknown): string {
  if (value === null || value === undefined) return '';
  let text: string;
  if (typeof value === 'number') text = Number.isFinite(value) ? String(value) : '';
  else if (typeof value === 'boolean') text = value ? 'true' : 'false';
  else if (typeof value === 'string') {
    // Customer text is data, never a formula: neutralize it unless it is simply a number.
    text = FORMULA_START.test(value) && !PLAIN_NUMBER.test(value) ? `'${value}` : value;
  } else return '';
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

/** The source values the viewer may see, as supplied, in CSV. Hidden and identifier fields are left out. */
export function exportCsv(analysis: Analysis): string {
  const fields = visibleFields(analysis.model);
  const lines = [fields.map((field) => csvCell(field.label)).join(',')];
  for (const row of analysis.input.snapshot.rows) {
    lines.push(fields.map((field) => csvCell(Object.hasOwn(row, field.name) ? row[field.name] : null)).join(','));
  }
  return `${lines.join('\r\n')}\r\n`;
}

/** A safe file name from a view title: "Monthly revenue" → "monthly-revenue". */
export function fileSlug(title: string): string {
  const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60);
  return slug || 'lens';
}
