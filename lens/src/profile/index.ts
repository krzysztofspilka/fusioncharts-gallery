/**
 * Column recognition and the first view.
 *
 *   profile({ snapshot, dataset, adapterHints?, sessionMapping? }) → DataModel
 *
 * Deterministic and local: no network, no storage, no clock. The same input always
 * produces the same model.
 */
import type { Column, DataModel, Diagnostic, FieldProfile, ProfileFn } from '../types';
import { resolveDataset } from './dataset';
import { profileField } from './fields';
import { evenlySpaced, scanField } from './scan';
import type { Scan } from './scan';
import { own, put } from './util';
import { chooseView } from './view';

/** The label fields of the standard chart reading: the category axis and the series names. */
const CHART_LABEL_FIELDS: ReadonlySet<string> = new Set(['category', 'series']);

export const profile: ProfileFn = (input) => {
  const { snapshot } = input;
  const declared = input.dataset ?? {};
  const rowCount = snapshot.rows.length;
  const sample = evenlySpaced(rowCount);

  const fields: Record<string, FieldProfile> = {};
  const columns: Record<string, Column> = {};
  const scans = new Map<string, Scan>();
  const diagnostics: Diagnostic[] = [];

  for (const name of snapshot.fieldOrder) {
    if (scans.has(name)) continue;
    const scan = scanField(snapshot.rows, name);
    scans.set(name, scan);
    const outcome = profileField({
      name,
      scan,
      sample,
      host: own(declared.fields, name),
      adapter: own(input.adapterHints, name),
      session: own(input.sessionMapping, name),
      labelAxis: snapshot.origin === 'chart' && CHART_LABEL_FIELDS.has(name),
    });
    put(fields, name, outcome.profile);
    if (outcome.column) put(columns, name, outcome.column);
    diagnostics.push(...outcome.diagnostics);
  }

  const resolved = resolveDataset({ declared, rowCount, fieldOrder: snapshot.fieldOrder, fields, columns, scans, diagnostics });
  const view = chooseView({
    origin: snapshot.origin,
    rowCount,
    fieldOrder: snapshot.fieldOrder,
    fields,
    columns,
    dataset: resolved.dataset,
    rowKey: resolved.rowKey,
    currencyFields: resolved.currencyFields,
    currencyBlocks: resolved.currencyBlocks,
  });

  const model: DataModel = {
    revision: snapshot.revision,
    origin: snapshot.origin,
    rowCount,
    fieldOrder: snapshot.fieldOrder,
    fields,
    columns,
    refs: snapshot.refs,
    dataset: resolved.dataset,
    rowKey: resolved.rowKey,
    view,
    diagnostics,
  };
  if (resolved.inferredCurrencyField !== undefined) model.inferredCurrencyField = resolved.inferredCurrencyField;
  return model;
};
