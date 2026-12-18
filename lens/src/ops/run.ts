/**
 * runOperation: validate one request and run it against one immutable revision.
 * Bad input of any kind comes back as an IssueResult; nothing here throws.
 */
import type { DataModel, IssueResult, OperationRequest, RunOperationFn, ToolName } from '../types';
import { TOOL_NAMES } from '../types';
import { runCompare } from './compare';
import { runContribution } from './contribution';
import { runRank } from './rank';
import { isRecord, placeholderMetric } from './shared';
import { runSummary } from './summary';

/** A request too malformed to echo: reported under the tool it named, or summary. */
function rejected(model: DataModel, tool: ToolName, message: string): IssueResult {
  const request: OperationRequest =
    tool === 'summary' ? { tool, measure: '' }
    : tool === 'rank' ? { tool, measure: '', by: '' }
    : tool === 'compare' ? { tool, measure: '', axis: '', prior: '', current: '' }
    : { tool, prior: '', current: '' };
  const revision = isRecord(model) && typeof model.revision === 'number' ? model.revision : 0;
  return {
    version: 1,
    revision,
    tool,
    request,
    metric: placeholderMetric(''),
    filters: {},
    fields: {},
    claims: [],
    notes: [],
    status: 'needs-input',
    code: 'invalid-request',
    message,
  };
}

export const runOperation: RunOperationFn = (model, request) => {
  const raw: unknown = request;
  const named = isRecord(raw) ? raw.tool : undefined;
  const tool = TOOL_NAMES.find((name) => name === named);
  try {
    if (!isRecord(raw) || tool === undefined) {
      return rejected(model, 'summary', 'The request does not name one of the four question types: summary, rank, compare or contribution.');
    }
    switch (tool) {
      case 'summary':
        return runSummary(model, raw);
      case 'rank':
        return runRank(model, raw);
      case 'compare':
        return runCompare(model, raw);
      case 'contribution':
        return runContribution(model, raw);
    }
  } catch {
    // Reaching this means the model itself is malformed. Abstain rather than guess.
    return rejected(model, tool ?? 'summary', 'This question could not be checked against the current data, so no answer is given.');
  }
};
