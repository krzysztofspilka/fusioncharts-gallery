/**
 * What an answer is, said in a word beside it: "Checked" (a figure Lens worked out exactly
 * from the source values), "Statistic" (a descriptive measure of the values: mean, median,
 * minimum, maximum, count, distribution) or "Estimate" (a forecast, a trend line, an anomaly,
 * control limits, a correlation). The word carries the meaning; the frame (solid, or dashed
 * for an estimate) only repeats it.
 *
 * Styled by the Lens stylesheet: `.fl-kind-tag[data-kind]`, part `kind-tag`. It shows its
 * style only inside a Lens shadow root (createShell, adoptStyles).
 */
import type { AnswerKind } from '../types';
import { el } from './dom';

export const KIND_WORDS: Readonly<Record<AnswerKind, string>> = {
  checked: 'Checked',
  statistic: 'Statistic',
  estimate: 'Estimate',
};

/** A small tag naming what an answer is. `text` replaces the word (a translation), never the kind. */
export function createKindTag(doc: Document, kind: AnswerKind, text?: string): HTMLSpanElement {
  const tag = el(doc, 'span', 'fl-kind-tag', text && text.trim() !== '' ? text : KIND_WORDS[kind]);
  tag.setAttribute('data-kind', kind);
  tag.setAttribute('part', 'kind-tag');
  return tag;
}
