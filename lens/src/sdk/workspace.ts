/**
 * The workspace: one review across several sources.
 *
 * Each source is a view the installation already has (a chart, a rows view, a table) with
 * its own session. The workspace shows them side by side: what each one covers, its most
 * useful verified finding, how the sources line up, and one review brief. It never joins
 * sources or adds figures from one to figures from another; a shared date alone does not
 * authorize that. Where two sources report the same metric for the same observation, it
 * says whether they agree.
 *
 * Opening a source for investigation hands out that source's own PanelController, so the
 * investigation is the same session a drawer or modal would show.
 */
import { MAX_REVIEW_SOURCES } from '../core/limits';
import { Decimal } from '../core/decimal';
import { answer } from '../engine';
import type { Analysis } from '../engine';
import type {
  Formatter, OperationResult, PanelController, PanelState, RenderedAnswer, ScopeLine, WorkspaceController,
  WorkspaceSource, WorkspaceState,
} from '../types';
import type { ViewSession } from './session';

export interface WorkspaceEntry {
  id: string;
  kind: WorkspaceSource['kind'];
  session: ViewSession;
}

/**
 * Which sources take part in the review. The installation owns one, shared with every
 * view's toolbar ("Add to review"), so the workspace and the views always agree.
 */
export interface ReviewStore {
  readonly limit: number;
  has(session: ViewSession): boolean;
  count(): number;
  /** Returns false when the review is full. */
  set(session: ViewSession, included: boolean): boolean;
  onChange(listener: () => void): () => void;
}

function localReview(): ReviewStore {
  const members = new Set<ViewSession>();
  const listeners = new Set<() => void>();
  return {
    limit: MAX_REVIEW_SOURCES,
    has: (session) => members.has(session),
    count: () => members.size,
    set: (session, included) => {
      if (included === members.has(session)) return true;
      if (included && members.size >= MAX_REVIEW_SOURCES) return false;
      if (included) members.add(session);
      else members.delete(session);
      for (const listener of [...listeners]) listener();
      return true;
    },
    onChange: (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}

interface Finding {
  revision: number;
  question: string;
  result: OperationResult;
  rendered: RenderedAnswer;
}

interface Reviewed {
  entry: WorkspaceEntry;
  analysis: Analysis | null;
  panel: PanelState;
  finding: Finding | null;
}

const REFRESH_DELAY = 60;

const plural = (count: number, one: string, many: string): string => `${count.toLocaleString('en-US')} ${count === 1 ? one : many}`;

function timeAxis(analysis: Analysis): { label: string; grain: 'day' | 'month' | 'instant'; first: string; last: string; count: number } | null {
  const axis = analysis.lexicon.axes.find((item) => item.kind === 'time' && item.grain && item.keys.length > 0);
  if (!axis?.grain) return null;
  const keys = axis.keys.map((item) => item.key).sort();
  return { label: axis.label, grain: axis.grain, first: keys[0] as string, last: keys[keys.length - 1] as string, count: keys.length };
}

function primaryMeasure(analysis: Analysis) {
  const { model } = analysis;
  const name = model.view.measure ?? analysis.lexicon.measures[0]?.field;
  return name !== undefined && Object.hasOwn(model.fields, name) ? model.fields[name] : undefined;
}

function factsOf(analysis: Analysis, formatter: Formatter): ScopeLine[] {
  const facts: ScopeLine[] = [];
  const measure = primaryMeasure(analysis);
  if (measure) {
    const unit = measure.measure?.unit;
    facts.push({ label: 'Metric', value: unit ? `${measure.label} (${unit})` : measure.label });
  }
  const time = timeAxis(analysis);
  if (time) {
    facts.push({ label: 'Current to', value: formatter.timeKey(time.last, time.grain, 'long') });
    const grain = time.grain === 'month' ? 'month' : time.grain === 'day' ? 'day' : 'observation';
    facts.push({ label: 'Grain', value: `${plural(time.count, grain, `${grain}s`)}` });
  } else {
    facts.push({ label: 'Current to', value: 'One snapshot, no dates' });
  }
  facts.push({ label: 'Size', value: plural(analysis.model.rowCount, 'value', 'values') });
  return facts;
}

/** The total a finding reports for its latest observation, when it reports one. */
function latestTotal(finding: Finding): { metric: string; unit: string | null; key: string; value: Decimal } | null {
  const { result } = finding;
  if (result.status !== 'ok' || (result.tool !== 'compare' && result.tool !== 'contribution')) return null;
  // Only an unfiltered total can be set against another source's total.
  if (Object.keys(result.filters).length > 0) return null;
  const value = Decimal.parse(result.current.value);
  if (!value) return null;
  return { metric: result.metric.label.trim().toLowerCase(), unit: result.metric.unit, key: result.current.key, value };
}

export class Workspace implements WorkspaceController {
  private readonly listeners = new Set<(state: WorkspaceState) => void>();
  private readonly members: ReviewStore;
  private readonly stopReview: () => void;
  private readonly findings = new Map<string, Finding>();
  private readonly subscriptions = new Map<string, () => void>();
  private activeId: string | null = null;
  private timer: ReturnType<typeof setTimeout> | null = null;
  private destroyed = false;

  constructor(
    /** The installation's current views. Called on every refresh, so sources come and go with the page. */
    private readonly entries: () => WorkspaceEntry[],
    private readonly onCopy?: () => void,
    review?: ReviewStore,
  ) {
    this.members = review ?? localReview();
    this.stopReview = this.members.onChange(() => this.schedule());
    this.sync();
    // A review nobody has chosen yet starts with the first sources, so the page is not empty.
    if (this.members.count() === 0) {
      for (const entry of this.entries().slice(0, this.members.limit)) this.members.set(entry.session, true);
    }
  }

  private isIncluded(entry: WorkspaceEntry): boolean {
    return this.members.has(entry.session);
  }

  /** The set of sources changed (a chart was drawn or disposed). */
  refresh(): void {
    if (this.destroyed) return;
    this.sync();
    this.emit();
  }

  destroy(): void {
    if (this.destroyed) return;
    this.destroyed = true;
    if (this.timer !== null) clearTimeout(this.timer);
    this.timer = null;
    if (this.activeId !== null) this.find(this.activeId)?.session.setActive(false);
    for (const stop of this.subscriptions.values()) stop();
    this.subscriptions.clear();
    this.stopReview();
    this.listeners.clear();
    this.findings.clear();
  }

  private find(id: string): WorkspaceEntry | undefined {
    return this.entries().find((entry) => entry.id === id);
  }

  /** Follow the sources that exist now: watch new ones, forget the ones that left. */
  private sync(): void {
    const current = this.entries();
    const ids = new Set(current.map((entry) => entry.id));
    for (const [id, stop] of this.subscriptions) {
      if (ids.has(id)) continue;
      stop();
      this.subscriptions.delete(id);
      this.findings.delete(id);
      if (this.activeId === id) this.activeId = null;
    }
    for (const entry of current) {
      if (!this.subscriptions.has(entry.id)) {
        this.subscriptions.set(entry.id, entry.session.subscribe(() => this.schedule()));
      }
    }
  }

  /** A source changed. Redraw once the burst has settled. */
  private schedule(): void {
    if (this.destroyed || this.timer !== null) return;
    this.timer = setTimeout(() => {
      this.timer = null;
      if (!this.destroyed) this.emit();
    }, REFRESH_DELAY);
  }

  private emit(): void {
    if (this.listeners.size === 0) return;
    const state = this.getState();
    for (const listener of [...this.listeners]) listener(state);
  }

  /** The most useful verified finding of one source, computed once per revision. */
  private findingOf(entry: WorkspaceEntry, analysis: Analysis | null): Finding | null {
    if (!analysis) return null;
    const cached = this.findings.get(entry.id);
    if (cached && cached.revision === analysis.model.revision) return cached;
    const first = analysis.suggestions[0];
    if (!first || analysis.model.view.kind === 'picker') {
      this.findings.delete(entry.id);
      return null;
    }
    const { result, rendered } = answer(analysis, first.request, { locale: entry.session.format.locale, origin: analysis.model.origin });
    const finding: Finding = { revision: analysis.model.revision, question: first.text, result, rendered };
    this.findings.set(entry.id, finding);
    return finding;
  }

  private review(): Reviewed[] {
    return this.entries().map((entry) => {
      let analysis: Analysis | null = null;
      try {
        analysis = entry.session.ensureAnalysis();
      } catch {
        analysis = null;
      }
      return { entry, analysis, panel: entry.session.getState(), finding: this.findingOf(entry, analysis) };
    });
  }

  /** How the included sources line up. Statements of fact only; nothing is joined. */
  private coverage(reviewed: readonly Reviewed[]): string[] {
    const notes: string[] = [];
    const included = reviewed.filter((item) => this.isIncluded(item.entry) && item.analysis);
    if (included.length < 2) return notes;
    const title = (item: Reviewed): string => item.panel.title || 'Untitled source';

    // Cutoffs and grains.
    const dated = included.flatMap((item) => {
      const time = item.analysis ? timeAxis(item.analysis) : null;
      return time ? [{ item, time }] : [];
    });
    const undated = included.filter((item) => !dated.some((entry) => entry.item === item));
    const byGrain = new Map<string, typeof dated>();
    for (const entry of dated) byGrain.set(entry.time.grain, [...(byGrain.get(entry.time.grain) ?? []), entry]);
    for (const group of byGrain.values()) {
      const cutoffs = new Set(group.map((entry) => entry.time.last));
      if (group.length > 1 && cutoffs.size > 1) {
        const parts = group.map((entry) => `${title(entry.item)} is current to ${entry.item.entry.session.format.timeKey(entry.time.last, entry.time.grain, 'long')}`);
        notes.push(`The sources end on different dates: ${parts.join('; ')}. Compare them only over the dates they share.`);
      }
    }
    if (byGrain.size > 1) {
      const parts = dated.map((entry) => `${title(entry.item)} is by ${entry.time.grain === 'instant' ? 'timestamp' : entry.time.grain}`);
      notes.push(`The sources use different time grains: ${parts.join('; ')}.`);
    }
    if (undated.length > 0 && dated.length > 0) {
      notes.push(`${undated.map(title).join(' and ')} ${undated.length === 1 ? 'is a single snapshot with no dates' : 'are single snapshots with no dates'}, so ${undated.length === 1 ? 'it' : 'they'} cannot be lined up with the dated sources.`);
    }

    // Units.
    const units = new Map<string, string[]>();
    for (const item of included) {
      const measure = item.analysis ? primaryMeasure(item.analysis) : undefined;
      const unit = measure?.measure?.unit ?? '';
      units.set(unit, [...(units.get(unit) ?? []), title(item)]);
    }
    if (units.size > 1) {
      const parts = [...units.entries()].map(([unit, titles]) =>
        unit === '' ? `${titles.join(' and ')} ${titles.length === 1 ? 'has' : 'have'} no declared unit` : `${titles.join(' and ')} ${titles.length === 1 ? 'is' : 'are'} in ${unit}`,
      );
      notes.push(`The sources are not in one unit: ${parts.join('; ')}. They are shown side by side and never added together.`);
    }

    // The same metric reported twice: say whether the two sources agree.
    const totals = included.flatMap((item) => {
      const total = item.finding ? latestTotal(item.finding) : null;
      return total ? [{ item, total }] : [];
    });
    for (let a = 0; a < totals.length; a += 1) {
      for (let b = a + 1; b < totals.length; b += 1) {
        const first = totals[a];
        const second = totals[b];
        if (!first || !second) continue;
        if (first.total.metric !== second.total.metric || first.total.unit !== second.total.unit || first.total.key !== second.total.key) continue;
        const formatter = first.item.entry.session.format;
        const metric = (first.item.finding?.result.metric) ?? null;
        const show = (value: Decimal): string => (metric ? formatter.measure(value.toString(), metric) : value.toString());
        if (first.total.value.eq(second.total.value)) {
          notes.push(`${title(first.item)} and ${title(second.item)} report the same metric and agree on its latest total (${show(first.total.value)}). Count it once.`);
        } else {
          const gap = first.total.value.sub(second.total.value).abs();
          notes.push(`${title(first.item)} and ${title(second.item)} report the same metric but disagree on its latest total: ${show(first.total.value)} against ${show(second.total.value)}, a difference of ${show(gap)}. Check which one is right before relying on either.`);
        }
      }
    }
    return notes;
  }

  private brief(sources: readonly WorkspaceSource[], reviewed: readonly Reviewed[], coverage: readonly string[]): string {
    const lines: string[] = ['Review brief'];
    const included = sources.filter((source) => source.included);
    if (included.length === 0) return 'Review brief\n\nNo sources are included in this review.';
    included.forEach((source, index) => {
      const item = reviewed.find((entry) => entry.entry.id === source.id);
      lines.push('', `${index + 1}. ${source.title}`);
      if (source.finding && item?.finding) {
        lines.push(`   ${source.finding.headline}`);
        for (const line of item.finding.rendered.scope) {
          if (['Metric', 'Compared', 'Slice', 'Population'].includes(line.label)) lines.push(`   ${line.label}: ${line.value}`);
        }
        for (const note of item.finding.rendered.notes) lines.push(`   Note: ${note}`);
      } else {
        lines.push(`   No verified finding. ${source.note ?? ''}`.trimEnd());
      }
      lines.push(`   Scope: ${source.scopeLabel || 'not available'}`);
    });
    if (coverage.length > 0) {
      lines.push('', 'How the sources line up');
      for (const note of coverage) lines.push(`- ${note}`);
    }
    const left = sources.filter((source) => !source.included);
    if (left.length > 0) lines.push('', `Not included in this review: ${left.map((source) => source.title).join(', ')}.`);
    return lines.join('\n');
  }

  // ───────── WorkspaceController ─────────

  getState(): WorkspaceState {
    this.sync();
    const reviewed = this.review();
    const includedCount = this.members.count();
    const sources: WorkspaceSource[] = reviewed.map(({ entry, analysis, panel, finding }) => {
      const included = this.isIncluded(entry);
      return {
        id: entry.id,
        title: panel.title || 'Untitled source',
        kind: entry.kind,
        included,
        canInclude: included || includedCount < this.members.limit,
        status: panel.phase,
        scopeLabel: panel.scopeLabel,
        facts: analysis ? factsOf(analysis, entry.session.format) : [],
        finding: finding
          ? { question: finding.question, headline: finding.rendered.headline, status: finding.result.status, tool: finding.result.tool }
          : null,
        note: finding ? null : (panel.notice?.message ?? (analysis ? 'None of the questions Lens can check apply to this source.' : 'This source cannot be analysed.')),
      };
    });
    const coverage = this.coverage(reviewed);
    const active = this.activeId !== null ? reviewed.find((item) => item.entry.id === this.activeId) : undefined;
    return {
      limit: this.members.limit,
      sources,
      coverage,
      activeId: active ? this.activeId : null,
      active: active ? active.panel : null,
      brief: this.brief(sources, reviewed, coverage),
    };
  }

  subscribe(listener: (state: WorkspaceState) => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  activate(id: string | null): void {
    if (this.destroyed || id === this.activeId) return;
    if (this.activeId !== null) this.find(this.activeId)?.session.setActive(false);
    const next = id !== null ? this.find(id) : undefined;
    this.activeId = next ? next.id : null;
    // The same session a drawer would show: opening it here answers its first question too.
    // Analysed first, so that answer is on screen as soon as the source opens.
    next?.session.ensureAnalysis();
    next?.session.setActive(true);
    this.emit();
  }

  panel(): PanelController | null {
    return this.activeId !== null ? (this.find(this.activeId)?.session ?? null) : null;
  }

  include(id: string, included: boolean): void {
    const entry = this.destroyed ? undefined : this.find(id);
    if (!entry) return;
    // A review covers a limited number of sources: the request is ignored beyond that.
    if (!this.members.set(entry.session, included)) return;
    this.emit();
  }

  didCopy(_kind: 'review'): void {
    this.onCopy?.();
  }
}
