/**
 * What a reading of a chart establishes, in a comparable form, so that a change event
 * that leaves it the same (a theme switch, a palette, a font, a caption) does not start a
 * new revision and expire every answer.
 *
 * The fingerprint covers everything an answer depends on: the rows and their locators
 * (which already hold only the visible series), the series visibility verdict, and the
 * hints that name and measure the fields (axis names, number prefix and suffix). It is
 * compared exactly, never hashed, so two different readings can never look the same.
 */
import type { ChartInstance, ChartReading } from '../types';
import { asChart } from './fc-types';
import { visibilityFingerprint } from './read';

export function readingFingerprint(chart: ChartInstance, reading: ChartReading): string {
  if (!reading.supported) return JSON.stringify(['unsupported', reading.chartType, reading.reason ?? '']);
  let visible = '';
  try {
    const instance = asChart(chart);
    visible = (instance ? visibilityFingerprint(instance) : undefined) ?? '';
  } catch {
    visible = 'unreadable';
  }
  return JSON.stringify(['chart', visible, reading.visibility, reading.hints, reading.rows, reading.points]);
}
