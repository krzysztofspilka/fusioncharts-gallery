/**
 * Operations: eligibility and the four deterministic tools.
 *
 *   checkEligibility(model, allow)  → four Eligibility entries in TOOL_NAMES order
 *   runOperation(model, request)    → OkResult | IssueResult, exact decimal arithmetic
 */
export { checkEligibility } from './eligibility';
export { runOperation } from './run';
