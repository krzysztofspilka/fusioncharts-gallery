export interface FeedSeries {
  start: number;
  min: number;
  max: number;
  step: number;
}

export interface FeedSpec {
  intervalMs: number;
  withLabel: boolean;
  series: FeedSeries[];
}

export function nextValue(current: number, s: FeedSeries, random: number): number {
  const moved = current + (random - 0.5) * 2 * s.step;
  return Math.round(Math.min(s.max, Math.max(s.min, moved)));
}

export function timeLabel(date: Date): string {
  return date.toLocaleTimeString("en-GB", { hour12: false });
}

export function feedMessage(spec: FeedSpec, values: number[], date: Date): string {
  const value = `&value=${values.join("|")}`;
  return spec.withLabel ? `&label=${timeLabel(date)}${value}` : value;
}

export function startFeed(spec: FeedSpec, send: (message: string) => void): () => void {
  const values = spec.series.map((s) => s.start);
  const id = window.setInterval(() => {
    spec.series.forEach((s, i) => {
      values[i] = nextValue(values[i], s, Math.random());
    });
    send(feedMessage(spec, values, new Date()));
  }, spec.intervalMs);
  return () => window.clearInterval(id);
}
