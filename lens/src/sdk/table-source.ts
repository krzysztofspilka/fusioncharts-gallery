/**
 * A host table as a source: "Analyze in Lens" on a table the page already renders.
 *
 * Only rendered rows can be read, so the population is always stated: the viewer's
 * selection, all loaded rows, and whether that is the whole result. The host table is
 * never modified.
 */
import { snapshotFromRows } from '../core/snapshot';
import { readTable, watchTable } from '../table';
import type { DatasetOptions, Diagnostic, Snapshot, SourceRef } from '../types';
import { applyReferenceChecks } from './declarations';
import type { SourceReading, ViewSource } from './session';

/** Which rows of the table are analysed. */
export type TableScope = 'selection' | 'loaded';

const count = (value: number): string => value.toLocaleString('en-US');
const rowsWord = (value: number): string => (value === 1 ? 'row' : 'rows');

export class TableSource implements ViewSource {
  readonly origin = 'rows' as const;
  /** null: follow the viewer, using the selection whenever there is one. */
  private chosen: TableScope | null = null;
  private selectedCount = 0;
  private loadedCount = 0;
  private usingSelection = false;

  constructor(
    private readonly table: HTMLElement,
    private declared: DatasetOptions,
    private readonly report: (diagnostic: Diagnostic) => void,
    /** The size of the full result, when the host knows it. Overrides what the table states about itself. */
    private total?: number,
  ) {}

  declare(declared: DatasetOptions): void {
    this.declared = declared;
  }

  setTotal(total: number | undefined): void {
    this.total = total;
  }

  /** Analyse the viewer's selection, or every loaded row. Anything else follows the viewer again. */
  choose(scope: string | null): void {
    this.chosen = scope === 'selection' || scope === 'loaded' ? scope : null;
  }

  /** The scope in force after the last reading, and the choices to offer (only when there is a selection). */
  scopes(): { value: TableScope; options: { value: TableScope; label: string }[] } {
    const options: { value: TableScope; label: string }[] = [];
    if (this.selectedCount > 0) {
      options.push({ value: 'selection', label: `Selected ${rowsWord(this.selectedCount)} (${count(this.selectedCount)})` });
      options.push({ value: 'loaded', label: `All loaded rows (${count(this.loadedCount)})` });
    }
    return { value: this.usingSelection ? 'selection' : 'loaded', options };
  }

  watch(onChange: () => void): () => void {
    return watchTable(this.table, onChange);
  }

  private population(total: number | null): string {
    const loaded = this.loadedCount;
    const known = total !== null && total >= loaded;
    if (this.usingSelection) {
      const selected = this.selectedCount;
      return known
        ? `${count(selected)} selected ${rowsWord(selected)} of ${count(total as number)}`
        : `${count(selected)} selected ${rowsWord(selected)} of ${count(loaded)} loaded`;
    }
    if (!known) return `${count(loaded)} loaded ${rowsWord(loaded)}, total unknown`;
    return total === loaded ? `All ${count(loaded)} ${rowsWord(loaded)}` : `${count(loaded)} loaded ${rowsWord(loaded)} of ${count(total as number)}`;
  }

  read(revision: number): SourceReading {
    const reading = readTable(this.table);
    if (!reading.supported) {
      this.selectedCount = 0;
      this.loadedCount = 0;
      this.usingSelection = false;
      return {
        snapshot: null,
        title: reading.title,
        unavailable: reading.reason ?? 'This table cannot be read.',
        diagnostics: reading.diagnostics,
      };
    }
    this.loadedCount = reading.rows.length;
    this.selectedCount = reading.selected.length;
    this.usingSelection = this.selectedCount > 0 && (this.chosen ?? 'selection') === 'selection';

    const indexes = this.usingSelection ? reading.selected : reading.rows.map((_, index) => index);
    const copied = snapshotFromRows(indexes.map((index) => reading.rows[index]), revision);
    // Locators say "Row 12" as the viewer sees the table, not the position within the selection.
    const refs: SourceRef[] = copied.snapshot.refs.map((ref, row) => {
      const position = reading.positions[indexes[row] as number];
      return position !== undefined && position !== row + 1 ? { ...ref, position } : ref;
    });
    const snapshot: Snapshot = { ...copied.snapshot, refs, fieldOrder: reading.fields.filter((field) => copied.snapshot.fieldOrder.includes(field)) };

    const total = typeof this.total === 'number' && Number.isFinite(this.total) ? this.total : reading.total;
    const checked = applyReferenceChecks(this.declared, reading.fields);
    checked.diagnostics.forEach(this.report);
    return {
      snapshot,
      title: reading.title,
      dataset: checked.dataset,
      hints: reading.hints,
      population: this.population(total),
      diagnostics: [...checked.diagnostics, ...reading.diagnostics, ...copied.diagnostics],
    };
  }
}
