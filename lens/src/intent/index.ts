/**
 * Intent: local question parsing and suggested questions (English).
 * Runs in the browser with no network: a deterministic parser, no model.
 */
export { buildLexicon, MAX_CATEGORY_KEYS, MAX_DIMENSION_VALUES } from './lexicon';
export type { KnownMeasure, NamedAxis } from './lexicon';
export { createParser, parseQuestion } from './parse';
export { suggestQuestions } from './suggest';
export { MAX_QUESTION_LENGTH } from './text';
