/**
 * The first view (spec: "How FusionLens chooses the first view").
 *
 * A chart is proposed only for a shape that needs no guess: one row per time key or per
 * category. Anything else shows the rows and says which choice would unlock a chart.
 * Values are never added and duplicates are never dropped to make a chart fit.
 */
import { BAR_MAX_CATEGORIES, BAR_MIN_CATEGORIES } from '../core/limits';
import { periodKey } from '../core/time';
import type {
  Aggregation, Column, DataModel, DatasetOptions, FieldProfile, FieldRole, FirstView, PartitionSpec, PeriodsSpec,
} from '../types';
import type { CurrencyBlock } from './dataset';
import { listAnd, listOr, own, plural, quantity } from './util';

export interface ViewInput {
  origin: 'rows' | 'chart';
  rowCount: number;
  fieldOrder: readonly string[];
  fields: Readonly<Record<string, FieldProfile>>;
  columns: Readonly<Record<string, Column>>;
  /** The host declaration in force. */
  dataset: DatasetOptions;
  rowKey: DataModel['rowKey'];
  currencyFields: ReadonlySet<string>;
  currencyBlocks: ReadonlyMap<string, CurrencyBlock>;
}

type Plan =
  | { ok: true; kind: 'line' | 'bar' | 'table'; field: string; reason: string; unlock?: string }
  | { ok: false; reason: string; unlock: string };

const GRAIN_NOUN = { month: 'month', day: 'date', instant: 'timestamp' } as const;

function keysOf(column: Column | undefined): readonly (string | null)[] {
  if (column?.kind === 'time') return column.keys;
  if (column?.kind === 'dimension') return column.values;
  return [];
}

/** True when some group has values at more than one date inside one declared period. */
function severalDatesPerPeriod(
  columns: Readonly<Record<string, Column>>,
  partition: PartitionSpec,
  periods: PeriodsSpec,
): boolean {
  const groups = own(columns, partition.field);
  const values = own(columns, partition.measure);
  const time = own(columns, periods.field);
  if (groups?.kind !== 'dimension' || values?.kind !== 'measure' || time?.kind !== 'time') return false;
  const dateOf = new Map<string, string>();
  for (let row = 0; row < time.keys.length; row += 1) {
    const group = groups.values[row];
    const date = time.keys[row];
    if (group === null || group === undefined || date === null || date === undefined || values.values[row] === null) continue;
    const period = periodKey(date, time.grain, periods.grain, periods.timeZone ?? 'UTC');
    if (period === null) continue;
    const cell = `${period}|${group}`;
    const first = dateOf.get(cell);
    if (first === undefined) dateOf.set(cell, date);
    else if (first !== date) return true;
  }
  return false;
}

function tally(keys: readonly (string | null)[]): { missing: number; distinct: number } {
  const seen = new Set<string>();
  let missing = 0;
  for (const key of keys) {
    if (key === null || key === undefined) missing += 1;
    else seen.add(key);
  }
  return { missing, distinct: seen.size };
}

export function chooseView(input: ViewInput): FirstView {
  const { fields, columns, fieldOrder, rowCount, dataset } = input;
  const profileOf = (name: string): FieldProfile | undefined => own(fields, name);
  const label = (name: string): string => profileOf(name)?.label ?? name;
  const withRole = (role: FieldRole): string[] =>
    fieldOrder.filter((name) => {
      const profile = profileOf(name);
      return profile !== undefined && profile.usable && !profile.hidden && profile.role === role;
    });

  const times = withRole('time');
  const measures = withRole('measure');
  const allDimensions = withRole('dimension');
  // A field that says which currency a row is in is not a category to chart by.
  const dimensions = allDimensions.filter((name) => !input.currencyFields.has(name));
  const picker = (reason: string, unlock: string): FirstView => ({ kind: 'picker', reason, unlock });

  if (input.origin === 'chart') {
    const view: FirstView = {
      kind: 'host',
      reason: "An existing FusionCharts chart: the host's presentation is kept, and the same rules decide which questions are offered.",
    };
    const time = times.includes('category') ? 'category' : times.length === 1 ? times[0] : undefined;
    // The chart's own category axis stays its category, whatever its labels are.
    const category = allDimensions.includes('category')
      ? 'category'
      : time === undefined && dimensions.length === 1 ? dimensions[0] : undefined;
    const measure = measures.includes('value') ? 'value' : measures.length === 1 ? measures[0] : undefined;
    if (time !== undefined) view.time = time;
    if (category !== undefined) view.category = category;
    if (measure !== undefined) view.measure = measure;
    return view;
  }

  // Nothing to choose between: an empty table, not a field picker.
  if (rowCount === 0) return { kind: 'table', reason: 'No rows were supplied.', unlock: 'Supply at least one row to see a chart.' };

  const unmapped = fieldOrder.filter((name) => profileOf(name)?.status === 'needs-mapping');
  if (unmapped.length > 0) {
    const first = profileOf(unmapped[0] as string) as FieldProfile;
    return picker(
      `${first.label} needs a mapping. ${first.evidence[0] ?? ''}`.trim(),
      `Choose how to read ${listAnd(unmapped.map(label))} to see a chart.`,
    );
  }

  if (input.rowKey && !input.rowKey.unique) {
    const key = listAnd(input.rowKey.fields.map(label));
    return picker(
      `The declared row key (${key}) repeats, so the rows are not one observation each.`,
      `Supply one row per ${key} to see a chart. Rows are never merged or dropped.`,
    );
  }

  if (measures.length === 0) {
    return picker('No numeric measure was recognized.', 'Map one field as a measure to see a chart.');
  }

  // Time, one additive measure and a declared complete partition.
  if (dataset.partition && dataset.periods) {
    const { partition, periods } = dataset;
    const blocked = input.currencyBlocks.get(partition.measure);
    if (blocked) return picker(blocked.reason, blocked.unlock);
    const grouped = profileOf(partition.measure)?.measure;
    if (grouped?.aggregation === 'balance' && severalDatesPerPeriod(columns, partition, periods)) {
      // Grouping by period would add one group's values across dates, which a balance never allows.
      const noun = periods.grain;
      return picker(
        `${label(partition.measure)} is a balance, and ${label(partition.field)} has more than one date within a ${noun}. ` +
        `A balance is added across groups at one date, never across dates, so it is not grouped by ${noun}.`,
        `Supply one date per ${label(partition.field)} and ${noun}, or declare periods at the grain of ${label(periods.field)}, to see grouped values.`,
      );
    }
    return {
      kind: 'grouped-table',
      time: periods.field,
      category: partition.field,
      measure: partition.measure,
      reason:
        `${label(partition.measure)} is ${grouped?.aggregation === 'balance' ? 'a balance' : 'additive'} and ${label(partition.field)} is declared a complete partition: ` +
        `values are grouped by ${label(partition.field)} and ${periods.grain}, and the contribution question is available.`,
    };
  }

  // Which dimension could be the category of a bar. A flag yields to a named category
  // ("flags can act as dimensions when mapped"), and when several remain, the only one
  // with one row per value is the grain of the rows. Anything else is the viewer's choice.
  let categories = dimensions;
  let grainNote = '';
  if (categories.length > 1) {
    const named = categories.filter((name) => {
      const profile = profileOf(name);
      return !(profile?.type === 'boolean' && profile.source === 'inferred');
    });
    if (named.length > 0) categories = named;
  }
  if (categories.length > 1) {
    const perRow = categories.filter((name) => {
      const { missing, distinct } = tally(keysOf(own(columns, name)));
      return missing === 0 && distinct === rowCount;
    });
    if (perRow.length === 1) {
      const others = categories.filter((name) => name !== perRow[0]).map(label);
      grainNote = ` ${label(perRow[0] as string)} is the only category with one row per value; ${listAnd(others)} ${others.length === 1 ? 'repeats' : 'repeat'}.`;
      categories = perRow;
    }
  }

  /** Where one measure would be placed, given the time and category fields that are present. */
  const plan = (measureLabel: string, rollup: Aggregation, theMeasure = measureLabel): Plan => {
    if (times.length > 1) {
      return {
        ok: false,
        reason: `${plural(times.length, 'time field')} (${listAnd(times.map(label))}).`,
        unlock: `Choose one time field (${listOr(times.map(label))}) to see a line.`,
      };
    }
    const axis = times[0] ?? (categories.length === 1 ? categories[0] : undefined);
    if (axis === undefined) {
      return categories.length === 0
        ? {
            ok: false,
            reason: `${measureLabel} has ${plural(rowCount, 'value')} and no time or category field to place them on.`,
            unlock: 'Map a time or category field to see a chart.',
          }
        : {
            ok: false,
            reason: `${plural(categories.length, 'category field')} (${listAnd(categories.map(label))}).`,
            unlock: `Choose one category (${listOr(categories.map(label))}) to see a bar.`,
          };
    }

    const column = own(columns, axis);
    const isTime = column?.kind === 'time';
    const chart = isTime ? 'line' : 'bar';
    const axisLabel = label(axis);
    const { missing, distinct } = tally(keysOf(column));
    if (missing > 0) {
      return {
        ok: false,
        reason: `${plural(missing, 'row has', 'rows have')} no ${axisLabel}, so ${missing === 1 ? 'it' : 'they'} cannot be placed on a ${chart}.`,
        unlock: `Supply ${axisLabel} for every row to see a ${chart}. Rows are never dropped.`,
      };
    }
    if (distinct < rowCount) {
      const unit = isTime && column.kind === 'time' ? GRAIN_NOUN[column.grain] : 'value';
      const repeats = `${axisLabel} repeats: ${plural(rowCount, 'row')} for ${plural(distinct, unit)}.`;
      // A flow is added across anything. A balance is added across the rows of one date only,
      // so repeated dates are fine and repeated categories (rows with no date) are not.
      if (rollup === 'sum' || (rollup === 'balance' && isTime)) {
        // A rollup is declared, so questions may total the rows. The first view still shows them as supplied.
        return {
          ok: true,
          kind: 'table',
          field: axis,
          reason: rollup === 'sum'
            ? `${repeats} ${measureLabel} is declared additive, so questions can total it; the rows are shown as supplied.`
            : `${repeats} ${measureLabel} is a balance, so questions can total it across the rows of one ${unit}, never across ${unit}s; the rows are shown as supplied.`,
          unlock: isTime && categories.length === 1
            ? `Declare ${label(categories[0] as string)} as a complete partition with complete periods to see grouped values, or supply one row per ${axisLabel} to see a line.`
            : `Supply one row per ${axisLabel} to see a ${chart}.`,
        };
      }
      if (rollup === 'balance') {
        return {
          ok: false,
          reason:
            `${repeats} ${measureLabel} is a balance: it is added across groups at one date, never across dates, ` +
            'and nothing here says the repeated rows are one date.',
          unlock: `Supply one row per ${axisLabel} to see a ${chart}, or supply the date of each row.`,
        };
      }
      return {
        ok: false,
        reason: `${repeats} ${measureLabel} has no declared rollup, and values are never added silently.`,
        unlock:
          `Supply one row per ${axisLabel} to see a ${chart}. ` +
          `If the rows can be added, declare aggregation "sum" for ${theMeasure} so that questions can total them.`,
      };
    }
    if (isTime) {
      return {
        ok: true,
        kind: 'line',
        field: axis,
        reason: `One time field (${axisLabel}), one measure (${theMeasure}) and one observation per ${GRAIN_NOUN[column.grain]}.`,
      };
    }
    if (distinct < BAR_MIN_CATEGORIES) {
      return {
        ok: false,
        reason: `Only one ${axisLabel} is present.`,
        unlock: `Supply ${quantity(BAR_MIN_CATEGORIES)} or more ${axisLabel} values to see a bar.`,
      };
    }
    if (distinct > BAR_MAX_CATEGORIES) {
      return {
        ok: true,
        kind: 'table',
        field: axis,
        reason: `One category (${axisLabel}) with ${plural(distinct, 'value')}: more than ${quantity(BAR_MAX_CATEGORIES)}, so a sortable table instead of a bar.`,
        unlock: `Narrow the slice to ${quantity(BAR_MAX_CATEGORIES)} or fewer ${axisLabel} values to see a bar.`,
      };
    }
    return {
      ok: true,
      kind: 'bar',
      field: axis,
      reason: `One category (${axisLabel}), one measure (${theMeasure}) and one observation per category for ${plural(distinct, 'category', 'categories')}.${grainNote}`,
    };
  };

  if (measures.length > 1) {
    const names = measures.map(label);
    const choose = `Choose one measure (${listOr(names)})`;
    const after = plan('The chosen measure', 'none', 'the chosen measure');
    let unlock: string;
    if (after.ok && after.kind !== 'table') {
      unlock = `${choose} to see a ${after.kind} ${after.kind === 'line' ? 'over' : 'by'} ${label(after.field)}.`;
    } else if (after.ok) {
      unlock = `${choose}. ${after.unlock ?? ''}`.trim();
    } else {
      unlock = `${choose}. ${after.reason} ${after.unlock}`;
    }
    return picker(`${plural(measures.length, 'plausible measure')}: ${listAnd(names)}.`, unlock);
  }

  const measure = measures[0] as string;
  const blocked = input.currencyBlocks.get(measure);
  if (blocked) return picker(blocked.reason, blocked.unlock);

  if (rowCount === 1) {
    const view: FirstView = {
      kind: 'value',
      measure,
      reason: `One measure (${label(measure)}) and one observation: the value with its unit and its evidence row.`,
    };
    if (times.length === 1) view.time = times[0] as string;
    if (categories.length === 1) view.category = categories[0] as string;
    return view;
  }

  const info = profileOf(measure)?.measure;
  const chosen = plan(label(measure), info === undefined || info.isRate ? 'none' : info.aggregation);
  if (!chosen.ok) return picker(chosen.reason, chosen.unlock);
  const view: FirstView = { kind: chosen.kind, measure, reason: chosen.reason };
  if (own(columns, chosen.field)?.kind === 'time') view.time = chosen.field;
  else view.category = chosen.field;
  if (chosen.unlock !== undefined) view.unlock = chosen.unlock;
  return view;
}
