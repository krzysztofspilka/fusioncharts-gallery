/**
 * Rendering: deterministic text from verified results.
 *
 *   createFormatter  locale-aware number, unit, percent, date and evidence-cell formatting
 *   renderAnswer     OperationResult → sentences with claim ids, scope, work, operands, brief
 */
export { createFormatter } from './format';
export { renderAnswer } from './answer';
