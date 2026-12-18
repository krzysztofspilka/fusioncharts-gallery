/**
 * Statistics and estimates, kept apart from the checks. See types.ts for the three labels.
 *
 *   checkEstimates    which methods this view supports, with the reason when one does not
 *   runEstimate       one request → a typed result, or the reason it cannot be made
 *   renderEstimate    the sentences, the evidence, the brief and the mini chart data
 *   estimateQuestion  a request in the words a viewer would type
 */
export { checkEstimates, estimateQuestion } from './eligibility';
export { runEstimate, isEstimateIssue } from './run';
export { localizeMessage, renderEstimate, KIND_LABELS, NOT_A_CAUSE, NOT_A_PREDICTION } from './render';
export type { EstimateRenderOptions } from './render';
export { ESTIMATE_IDS, ESTIMATE_KINDS, ESTIMATE_LABELS, MINIMUM_POINTS } from './types';
export type * from './types';
