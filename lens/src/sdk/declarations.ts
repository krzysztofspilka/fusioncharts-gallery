/** Checking a host's declaration against the fields a source actually has. */
import { checkDatasetReferences } from '../config';
import type { DatasetOptions, Diagnostic } from '../types';

/**
 * A declaration that fails a runtime check disables what depends on it. The affected
 * part is removed so no operation can rely on it; the diagnostic says what and why.
 * A currency field that cannot be found is left in place: the engine then refuses every
 * calculation on that measure, which is the safe outcome. Removing it would make the
 * measure look as if its currency had been verified.
 */
export function applyReferenceChecks(
  dataset: DatasetOptions,
  fieldNames: readonly string[],
): { dataset: DatasetOptions; diagnostics: Diagnostic[] } {
  // No rows means no field names yet: nothing to check references against.
  if (fieldNames.length === 0) return { dataset, diagnostics: [] };
  const diagnostics = checkDatasetReferences(dataset, fieldNames);
  const errors = diagnostics.filter((diagnostic) => diagnostic.severity === 'error');
  if (errors.length === 0) return { dataset, diagnostics };
  const next: DatasetOptions = { ...dataset };
  for (const error of errors) {
    const path = error.path ?? '';
    if (path.startsWith('/periods')) {
      delete next.periods;
      delete next.partition;
    } else if (path.startsWith('/partition') || error.tool === 'contribution') {
      delete next.partition;
    } else if (path.startsWith('/rowKey')) {
      delete next.rowKey;
    }
  }
  return { dataset: next, diagnostics };
}
