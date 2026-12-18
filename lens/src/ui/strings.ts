/**
 * The toolbar's own words, by key: every label, tooltip, menu item and confirmation the
 * strip shows. `ui.lang` replaces any of them. What an answer says comes from the engine
 * and the renderer, not from here.
 *
 * Values are plain text. `{name}` is filled in with a value Lens supplies (a count, a
 * title, a format); nothing is ever parsed as markup.
 */
import { BOUNDARY_NO_FORECAST, BOUNDARY_TEXT, BOUNDARY_WITH_ESTIMATES, COPY_FAILED, EXPIRED_TEXT } from './sections';

export const DEFAULT_STRINGS = {
  // The strip
  toolbarName: 'Lens',
  toolbarNameWithTitle: 'Lens: {title}',
  lens: 'Lens',
  lensOpen: 'Open Lens',
  lensOpenWithTitle: 'Open Lens: {title}',
  lensTools: 'Lens tools',
  lensToolsWithTitle: 'Lens tools: {title}',
  dataChanged: 'Data changed',
  populationTitle: 'Population: {population}',
  // Check
  check: 'Check',
  checkMenu: 'What Lens can check here',
  checkUnavailable: '{name} · not available here',
  checkNone: 'Nothing can be checked for this view yet.',
  checkBoundary: BOUNDARY_TEXT,
  checkBoundaryEstimates: BOUNDARY_WITH_ESTIMATES,
  checkBoundaryNoForecast: BOUNDARY_NO_FORECAST,
  // Estimate
  estimate: 'Estimate',
  estimateMenu: 'What Lens can estimate here',
  estimateUnavailable: '{name} · not available here',
  estimateNote: 'Estimates are not checked figures. Each is labelled as an estimate, with how it was made.',
  // What an answer is
  kindChecked: 'Checked',
  kindStatistic: 'Statistic',
  kindEstimate: 'Estimate',
  // Ask
  ask: 'Ask',
  askLabel: 'Ask in your own words',
  askSubmit: 'Ask',
  // Chart, Table, Figures
  showAs: 'Show as',
  chart: 'Chart',
  table: 'Table',
  figures: 'Figures',
  layerTable: 'Source values',
  layerFigures: 'Key figures',
  layerEmpty: 'There are no source values to show for this view.',
  showingTable: 'Showing the source values as a table.',
  showingFigures: 'Showing the key figures.',
  // Evidence
  evidence: 'Evidence',
  evidencePopulation: 'Population',
  evidenceSelection: 'Selection',
  notReadYet: 'Not read yet.',
  showWork: 'Show work',
  showWorkUnavailable: 'Run a check first: there is no working yet',
  sourceValues: 'Source values',
  computedHere: 'Lens computes in this browser. Nothing is sent anywhere.',
  // Export
  export: 'Export',
  copyBrief: 'Copy brief',
  copyBriefDetail: 'The answer, its scope and its notes as text',
  downloadBrief: 'Download brief',
  downloadBriefDetail: 'A text file',
  exportCsv: 'Export source values',
  exportCsvDetail: 'A CSV file of the values you may see',
  copyMapping: 'Copy mapping',
  copyMappingDetail: 'For developers: the field mapping as JSON',
  needAnswer: 'Run a check first',
  needRerun: 'The data changed: run the answer again first',
  noSourceValues: 'No source values for this view',
  noMapping: 'No mapping yet',
  downloadSvg: 'Download SVG',
  downloadSvgDetail: 'The chart as a vector image',
  downloadPng: 'Download PNG',
  downloadPngDetail: 'The chart as an image',
  downloadJpeg: 'Download JPEG',
  downloadJpegDetail: 'The chart as a photo-style image',
  downloadPdf: 'Download PDF',
  downloadPdfDetail: 'The chart as a one-page document',
  print: 'Print chart',
  printDetail: 'The chart alone, to paper or a PDF',
  // Review
  review: 'Review',
  reviewCount: 'Review, {count} of {limit}',
  addToReview: 'Add to review',
  inReview: 'In the review',
  removeFromReview: 'Remove from review',
  reviewFull: 'A review takes up to {limit} views: remove one first',
  reviewCountDetail: '{count} of {limit} in the review',
  openWorkspace: 'Open workspace',
  openWorkspaceDetail: 'The review side by side, and one brief',
  // Fullscreen
  fullscreen: 'Fullscreen',
  exitFullscreen: 'Exit fullscreen',
  // More
  more: 'More',
  moreAsk: 'Ask a question',
  changeSelection: 'Change selection',
  openInvestigation: 'Open the full investigation',
  developer: 'Developer details',
  developerDetail: 'Fields, checks, diagnostics and the mapping',
  // The answer under the strip
  answer: 'Answer',
  open: 'Open',
  dismiss: 'Dismiss',
  runAgain: 'Run again',
  expired: EXPIRED_TEXT,
  // Confirmations
  briefCopied: 'Brief copied.',
  mappingCopied: 'Mapping copied.',
  copyFailed: COPY_FAILED,
  csvSaved: 'Source values saved as a CSV file.',
  briefSaved: 'Brief saved as a text file.',
  saveFailed: 'The browser did not allow the file to be saved.',
  noCsv: 'There are no source values to export.',
  addedToReview: 'Added to the review.',
  removedFromReview: 'Removed from the review.',
  imageSaved: 'Chart saved as {format}.',
  imageFailed: 'The chart could not be saved as {format}.',
  printing: 'Printing the chart.',
} as const;

export type StringKey = keyof typeof DEFAULT_STRINGS;
export type Strings = Readonly<Record<StringKey, string>>;

const KEYS = new Set<string>(Object.keys(DEFAULT_STRINGS));

/** The host's overrides over the defaults. Unknown keys and values that are not text are left out. */
export function createStrings(overrides?: Readonly<Record<string, unknown>> | null): Strings {
  const strings: Record<string, string> = { ...DEFAULT_STRINGS };
  if (overrides) {
    for (const [key, value] of Object.entries(overrides)) {
      if (KEYS.has(key) && typeof value === 'string' && value.trim() !== '') strings[key] = value;
    }
  }
  return strings as Strings;
}

/** The keys in `overrides` that Lens does not know: each is reported and ignored. */
export function unknownStringKeys(overrides?: Readonly<Record<string, unknown>> | null): string[] {
  return overrides ? Object.keys(overrides).filter((key) => !KEYS.has(key)) : [];
}

/** `template` with each `{name}` replaced by its value; names without a value stay as written. */
export function fill(template: string, values: Readonly<Record<string, string | number>>): string {
  return template.replace(/\{([a-zA-Z]+)\}/g, (whole, name: string) => (name in values ? String(values[name]) : whole));
}
