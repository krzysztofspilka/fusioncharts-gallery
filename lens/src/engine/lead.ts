/**
 * Which question a view should lead with, and whether a category axis is really a sequence.
 *
 * A chart whose x-axis reads "Jan, Feb, Mar" is a category axis to the profiler (the labels
 * are not dates), but to a viewer it is a series over time: "how much did revenue change?"
 * means the last two. A chart whose x-axis reads "Billing, Onboarding, Security" is not:
 * comparing its last two bars answers nothing, and the useful first statement is a ranking.
 */
import type { CompareRequest, Suggestion } from '../types';
import type { Analysis } from './index';
import { eligibilityOf } from './shared';

const MONTHS = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];
const WEEKDAYS = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];

const named = (names: readonly string[]) => (label: string): boolean => {
  // "Jan", "January", "Jan 2026", "Jan '26", "Mon"
  const word = label.toLowerCase().replace(/[.,]/g, '').split(/[\s'’-]+/)[0] ?? '';
  return word.length >= 3 && names.some((name) => name === word || name.slice(0, 3) === word);
};

const SEQUENCE_PATTERNS: ((label: string) => boolean)[] = [
  named(MONTHS),
  named(WEEKDAYS),
  (label) => /^(?:fy\s?)?(?:19|20)\d{2}$/i.test(label),
  (label) => /^q[1-4](?:[\s'’-]*(?:\d{2}|\d{4}))?$/i.test(label) || /^(?:fy\s?)?(?:\d{2}|\d{4})[\s-]*q[1-4]$/i.test(label),
  (label) => /^h[12](?:[\s'’-]*(?:\d{2}|\d{4}))?$/i.test(label),
  (label) => /^(?:week|wk|w|day|d|month|m|period|p|sprint)\s?-?\d{1,3}$/i.test(label),
];

/** True when every label belongs to one ordered family: months, weekdays, years, quarters, numbered weeks. */
export function isSequence(labels: readonly string[]): boolean {
  if (labels.length < 2) return false;
  const trimmed = labels.map((label) => label.trim());
  return SEQUENCE_PATTERNS.some((matches) => trimmed.every(matches));
}

/** True when the view's default comparison runs along time, or along labels that stand for time. */
export function comparesOverTime(analysis: Analysis): boolean {
  const entry = eligibilityOf(analysis, 'compare');
  if (!entry?.eligible) return false;
  const axisField = (entry.defaults as CompareRequest | undefined)?.axis;
  const axis = entry.options?.axes.find((item) => item.field === axisField);
  if (!axis) return false;
  return axis.kind === 'time' || isSequence(axis.keys.map((item) => item.key));
}

/**
 * The question to answer first when a view opens. A breakdown of a change says the most;
 * then a change over time; then a ranking; then a summary. A comparison of two arbitrary
 * categories comes last: it is true, and rarely what anyone wanted first.
 */
export function leadSuggestion(analysis: Analysis): Suggestion | undefined {
  const { suggestions } = analysis;
  const of = (tool: Suggestion['tool']) => suggestions.find((item) => item.tool === tool);
  return (
    of('contribution') ??
    (comparesOverTime(analysis) ? of('compare') : undefined) ??
    of('rank') ??
    of('summary') ??
    of('compare') ??
    suggestions[0]
  );
}
