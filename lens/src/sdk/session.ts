/**
 * One view's state: the current revision of its data, the analysis of that revision,
 * the viewer's session mapping, and the answer on screen. It is the PanelController
 * the panel UI talks to.
 *
 * Revisions. Anything that could change an answer (new data, a legend toggle, a mapping
 * correction, new host declarations) starts a new revision. The answer on screen is
 * marked expired and any notice is cleared in the same synchronous step, before any
 * redraw, so nothing from an old revision can be copied, highlighted or read as current.
 * Analysis is lazy: nothing is profiled until a panel is open, a Lens-owned view needs
 * drawing, or the host calls inspect().
 */
import { oversize } from '../core/snapshot';
import { MAX_FIELDS, MAX_ROWS } from '../core/limits';
import {
  analyse, answer, answerEstimate, applySelection, describeEstimate, describeRequest, emptyInspection, estimateMenu,
  estimatesOf, evidenceSummary, evidenceTable, interpret, scopeLabel, selectionControls, viewTitle,
} from '../engine';
import type { EstimateId, EstimateRequest, EstimateResult, RenderedEstimate } from '../estimates/types';
import type { Analysis } from '../engine';
import { exportCsv, figures, fileSlug } from '../engine/figures';
import type { Figure } from '../engine/figures';
import { leadSuggestion } from '../engine/lead';
import type { ChatActivity } from '../ai/conversation';
import { createFormatter } from '../render';
import type {
  AnswerView, CheckView, DatasetOptions, DeveloperView, EstimateMenuItem, EstimateView, Diagnostic, EvidenceTable, FieldHint, FieldRole, Formatter,
  Inspection, NoticeView, OperationRequest, OperationResult, PanelController, PanelState, RenderedAnswer,
  Snapshot, SourceRef, ToolName,
} from '../types';
import { TOOL_NAMES } from '../types';

export interface SourceReading {
  /** null when there is nothing to analyse (unsupported chart, disposed chart, invalid options). */
  snapshot: Snapshot | null;
  title: string;
  /** The host's declaration in force for this reading, after it was checked against the data. */
  dataset?: DatasetOptions;
  hints?: Readonly<Record<string, FieldHint>>;
  /** Why no tool may run although data was read (visibility cannot be proven). */
  blocked?: { code: string; reason: string; hint?: string };
  /** Why there is no snapshot, in plain language. */
  unavailable?: string;
  /** What the host or the viewer can do about `unavailable`. */
  unavailableHint?: string;
  /** Set while the data is still loading: the calm words to show meanwhile. Not an error. */
  pending?: string;
  /** The population in view when the host or adapter knows it: "40 selected rows", "200 loaded rows, total unknown". */
  population?: string;
  /** Row and field counts when the input was too large to copy. */
  oversize?: { rows: number; fields: number };
  diagnostics: Diagnostic[];
}

export interface ViewSource {
  origin: 'rows' | 'chart';
  read(revision: number): SourceReading;
  /** When the same source can be analysed over more than one population: the choice in force and the options. */
  scopes?(): { value: string; options: { value: string; label: string }[] };
  choose?(value: string): void;
}

/** A view's place in the installation's review: the set of sources a workspace reviews together. */
export interface ReviewMembership {
  state(): { included: boolean; canInclude: boolean; count: number; limit: number };
  set(included: boolean): void;
  /** Called whenever any view joins or leaves the review, so every view's count stays current. */
  onChange?(listener: () => void): () => void;
}

/** A content-free signal for host-approved pilot counters: what happened, never what was asked or shown. */
export type Activity =
  | { type: 'open' }
  | { type: 'answer'; tool: ToolName; status: OperationResult['status'] }
  | { type: 'copy'; kind: 'brief' | 'mapping' | 'review' }
  | { type: 'export'; kind: 'csv' | 'brief' | 'review' }
  /** The chat beside the chart: opened, answered (which mode, how it ended) or copied. */
  | ChatActivity
  /** A statistic or an estimate was made (or declined): which method, and how it ended. */
  | { type: 'estimate'; method: EstimateId; status: EstimateResult['status'] };

export interface SessionOptions {
  source: ViewSource;
  tools: readonly ToolName[];
  locale: string;
  onHighlight?: (ref: SourceRef | null) => void;
  onActivity?: (activity: Activity) => void;
  /** Debounce for re-analysis while a panel is open, in milliseconds. */
  refreshDelay?: number;
  /**
   * A Lens-owned view shows this session on the page all the time. Its most useful
   * question is answered as soon as there is data, and answered afresh when the data
   * changes while no surface is open. An answer the viewer asked for is never replaced
   * this way: it expires and waits for "Run again".
   */
  live?: boolean;
  /** Present when the installation has a review this view can join. */
  review?: ReviewMembership;
  /** The statistics and estimates allowed (config `estimates`). Omitted: all of them. */
  estimates?: readonly EstimateId[];
}

/** How the answer on screen was asked, so "Run again" can ask it again against new data. */
type Origin = { kind: 'typed'; text: string } | { kind: 'suggestion'; id: string } | { kind: 'request' };

/** A statistic or an estimate on screen. Never at the same time as a checked answer. */
interface CurrentEstimate {
  id: string;
  question: string;
  origin: Origin;
  request: EstimateRequest;
  result: EstimateResult;
  rendered: RenderedEstimate;
  yesNo: boolean;
  expired: boolean;
}

interface CurrentAnswer {
  id: string;
  question: string;
  origin: Origin;
  request: OperationRequest;
  result: OperationResult;
  rendered: RenderedAnswer;
  expired: boolean;
  /** Produced for a live view without the viewer asking. Not counted as an answer until a surface opens on it. */
  automatic: boolean;
}

/** The viewer's word for each check. The scope of an answer and the developer details keep the tool names. */
/**
 * Why a check cannot run, in a viewer's words. The developer's wording (what to declare)
 * stays in inspect() and the developer view.
 */
function viewerReason(code: string | undefined, fallback: string | undefined): string {
  switch (code) {
    case 'no-partition':
      return 'Needs the groups behind the total, set up by this app as a complete split.';
    case 'no-complete-periods':
      return 'Needs two complete periods to compare.';
    case 'no-categories':
      return 'Needs several groups measured at the same point.';
    case 'repeated-categories':
      return 'The groups repeat here, so there is not one value for each.';
    case 'no-observations':
      return 'Needs two comparable values.';
    case 'no-measure':
      return 'Needs a number to work with, and this view has none Lens can use yet.';
    case 'duplicate-row-key':
      return 'Some rows repeat, so their values cannot be told apart.';
    default:
      return fallback ?? 'Not available for this view.';
  }
}

const CHECK_LABELS: Readonly<Record<ToolName, string>> = {
  summary: 'Summary',
  rank: 'Ranking',
  compare: 'Change',
  contribution: 'Breakdown',
};

const ROLE_OPTIONS: FieldRole[] = ['measure', 'dimension', 'time', 'id', 'ignore'];
const QUESTION_PLACEHOLDER = 'Ask about a change, a ranking or a breakdown';
/** A stream of updates may delay re-analysis by at most this long. */
const MAX_REFRESH_WAIT = 250;

const emptyDeveloper = (diagnostics: Diagnostic[]): DeveloperView => ({
  fields: [], tools: [], diagnostics, mappingJson: '{}', hasSessionMapping: false,
});

export class ViewSession implements PanelController {
  private revision = 1;
  private dirty = true;
  private destroyed = false;
  private active = false;
  private reading: SourceReading | null = null;
  private analysis: Analysis | null = null;
  private evidence: EvidenceTable | null = null;
  private sessionMapping: Record<string, FieldHint> = {};
  private current: CurrentAnswer | null = null;
  private currentEstimate: CurrentEstimate | null = null;
  private notice: NoticeView | null = null;
  private answerSequence = 0;
  private refreshTimer: ReturnType<typeof setTimeout> | null = null;
  private refreshDue = 0;
  /** The last settled developer view, kept on screen while a new revision is analysed. */
  private settledDeveloper: DeveloperView | null = null;
  private readonly listeners = new Set<(state: PanelState) => void>();
  private readonly formatter: Formatter;
  /** Called after every completed analysis, for a Lens-owned view to redraw itself. */
  onAnalysed: ((analysis: Analysis | null) => void) | null = null;

  constructor(private readonly options: SessionOptions) {
    this.formatter = createFormatter(options.locale);
    // Another view joining or leaving the review changes this view's count ("Review, 2 of 3").
    this.stopReview = options.review?.onChange?.(() => {
      if (!this.destroyed) this.emit();
    }) ?? null;
  }

  private readonly stopReview: (() => void) | null;

  get currentRevision(): number {
    return this.revision;
  }

  get format(): Formatter {
    return this.formatter;
  }

  get isDirty(): boolean {
    return this.dirty;
  }

  // ───────── Lifecycle ─────────

  /** The underlying data, filters, visibility or declarations changed. */
  invalidate(): void {
    if (this.destroyed) return;
    this.revision += 1;
    this.dirty = true;
    if (this.current) this.current.expired = true;
    if (this.currentEstimate) this.currentEstimate.expired = true;
    // A notice belongs to the revision it was written for.
    this.notice = null;
    this.options.onHighlight?.(null);
    if (this.active) {
      this.emit();
      this.scheduleRefresh();
    } else {
      // A workspace watching several sources hears about the change without the panel being open.
      this.emit();
    }
  }

  /** A panel showing this session opened or closed. */
  setActive(active: boolean): void {
    if (this.destroyed || this.active === active) return;
    this.active = active;
    if (!active) return;
    this.options.onActivity?.({ type: 'open' });
    if (this.dirty) this.scheduleRefresh(0);
    else if (!this.answerFirst()) this.countAutomatic();
  }

  /** An answer a live view produced by itself counts once a viewer opens a surface on it. */
  private countAutomatic(): void {
    const current = this.current;
    if (!current || !current.automatic || current.expired) return;
    current.automatic = false;
    this.options.onActivity?.({ type: 'answer', tool: current.result.tool, status: current.result.status });
  }

  /**
   * A live view leads with an answer without being asked: when nothing is on screen, or
   * when what is on screen is its own earlier answer and the data has changed under it.
   */
  private answerLive(): void {
    // A statistic or an estimate the viewer asked for stays until they ask for something else.
    if (!this.options.live || this.notice || this.currentEstimate) return;
    const current = this.current;
    if (current && !(current.automatic && current.expired && !this.active)) return;
    const analysis = this.analysis;
    // The sentence should be about what the figure shows: a ranked bar leads with its
    // ranking, anything else with the most useful question.
    const first = analysis ? leadSuggestion(analysis) : undefined;
    if (!analysis || !first || analysis.model.view.kind === 'picker') {
      // Nothing can be said about the new data without being asked: the old sentence goes.
      if (current) {
        this.current = null;
        this.emit();
      }
      return;
    }
    this.run(first.request, first.text, null, { kind: 'suggestion', id: first.id }, true);
  }

  /**
   * When a view is opened with nothing on screen yet, answer its most useful question
   * straight away, so the first thing the viewer sees is the change and not a menu.
   * Returns true when it produced (and emitted) an answer.
   */
  private answerFirst(): boolean {
    if (!this.active || this.current || this.currentEstimate || this.notice) return false;
    const analysis = this.analysis;
    const first = analysis ? leadSuggestion(analysis) : undefined;
    if (!analysis || !first || analysis.model.view.kind === 'picker') return false;
    return this.run(first.request, first.text, null, { kind: 'suggestion', id: first.id });
  }

  /** Bring the analysis up to date now. Returns null when nothing can be analysed. */
  ensureAnalysis(): Analysis | null {
    if (this.destroyed) return null;
    if (!this.dirty) return this.analysis;
    let reading: SourceReading;
    let analysis: Analysis | null = null;
    try {
      reading = this.options.source.read(this.revision);
      const tooLarge = reading.oversize ?? (reading.snapshot ? oversize(reading.snapshot) : null);
      if (tooLarge) reading = { ...reading, oversize: tooLarge };
      if (reading.snapshot && !tooLarge) {
        analysis = analyse({
          snapshot: reading.snapshot,
          dataset: reading.dataset ?? {},
          adapterHints: reading.hints,
          sessionMapping: this.sessionMapping,
          tools: this.options.tools,
          ...(this.options.estimates ? { estimates: this.options.estimates } : {}),
          blocked: reading.blocked,
          diagnostics: reading.diagnostics,
        });
      }
    } catch {
      // Never let a defect or a hostile input reach the host page. No values are reported.
      reading = {
        snapshot: null,
        title: this.reading?.title ?? '',
        unavailable: 'Lens could not analyse this data.',
        diagnostics: [{ code: 'analysis-failed', severity: 'error', message: 'Analysing this view failed unexpectedly. Nothing is shown for it.' }],
      };
      analysis = null;
    }
    this.reading = reading;
    this.analysis = analysis;
    this.evidence = null;
    this.dirty = false;
    this.onAnalysed?.(analysis);
    this.answerLive();
    return analysis;
  }

  inspect(): Inspection {
    const analysis = this.ensureAnalysis();
    if (analysis) {
      if (this.estimatesOff()) return analysis.inspection;
      const estimates = estimatesOf(analysis)
        .filter((entry) => entry.code !== 'not-allowed')
        .map((entry) => ({ id: entry.id, kind: entry.kind, eligible: entry.eligible, ...(entry.question ? { question: entry.question } : {}), ...(entry.reason ? { reason: entry.reason } : {}) }));
      return { ...analysis.inspection, estimates };
    }
    const view = this.options.source.origin === 'chart' ? 'host' : 'table';
    return emptyInspection(view, this.revision, this.unavailableReason(), this.outsideDiagnostics());
  }

  destroy(): void {
    if (this.destroyed) return;
    this.destroyed = true;
    this.stopReview?.();
    if (this.refreshTimer !== null) clearTimeout(this.refreshTimer);
    this.refreshTimer = null;
    this.listeners.clear();
    // Clear in-memory data on destroy.
    this.analysis = null;
    this.reading = null;
    this.evidence = null;
    this.current = null;
    this.notice = null;
    this.settledDeveloper = null;
    this.sessionMapping = {};
    this.onAnalysed = null;
  }

  /**
   * Re-analyse soon. A burst of changes is analysed once, after it settles, but a steady
   * stream cannot postpone it forever: the first pending refresh runs within MAX_REFRESH_WAIT.
   */
  private scheduleRefresh(delay = this.options.refreshDelay ?? 40): void {
    const now = Date.now();
    if (this.refreshTimer !== null) {
      if (now + delay >= this.refreshDue) return;
      clearTimeout(this.refreshTimer);
    } else {
      this.refreshDue = now + Math.max(delay, MAX_REFRESH_WAIT);
    }
    const wait = Math.max(0, Math.min(delay, this.refreshDue - now));
    this.refreshTimer = setTimeout(() => {
      this.refreshTimer = null;
      if (this.destroyed) return;
      this.ensureAnalysis();
      // A redraw of an owned view may have brought the analysis up to date already; the
      // panel still needs the settled state.
      if (!this.answerFirst()) {
        this.countAutomatic();
        this.emit();
      }
    }, wait);
  }

  private outsideDiagnostics(): Diagnostic[] {
    const diagnostics = [...(this.reading?.diagnostics ?? [])];
    const size = this.reading?.oversize;
    if (size) {
      diagnostics.push({
        code: 'oversize',
        severity: 'error',
        message: `The input has ${size.rows.toLocaleString('en-US')} rows and ${size.fields} fields. Lens analyses up to ${MAX_ROWS.toLocaleString('en-US')} rows and ${MAX_FIELDS} fields.`,
      });
    }
    return diagnostics;
  }

  private unavailableReason(): string {
    if (this.reading?.oversize) return 'The input is too large. Pass a smaller authorized slice.';
    if (this.reading?.pending) return this.reading.pending;
    return this.reading?.unavailable ?? 'This view cannot be analysed.';
  }

  // ───────── PanelController: state ─────────

  subscribe(listener: (state: PanelState) => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private emit(): void {
    if (this.listeners.size === 0) return;
    const state = this.getState();
    for (const listener of [...this.listeners]) listener(state);
  }

  private answerView(analysis: Analysis | null): AnswerView | null {
    const current = this.current;
    if (!current) return null;
    return {
      ...current.rendered,
      id: current.id,
      tool: current.result.tool,
      status: current.result.status,
      question: current.question,
      expired: current.expired,
      selection: analysis && !current.expired ? selectionControls(analysis, current.request, this.formatter) : [],
    };
  }

  getState(): PanelState {
    const title = this.reading?.title ?? '';
    if (this.destroyed || this.dirty) {
      return {
        revision: this.revision,
        phase: 'working',
        title,
        scopeLabel: '',
        suggestions: [],
        question: { enabled: false, placeholder: QUESTION_PLACEHOLDER },
        notice: null,
        answer: this.answerView(null),
        estimate: this.estimateView(),
        evidence: null,
        evidenceSummary: '',
        // What is on screen while a refresh is pending is the last settled view, so a copy
        // made in that moment copies what the viewer can see.
        developer: this.settledDeveloper ?? emptyDeveloper([]),
      };
    }

    const analysis = this.analysis;
    if (!analysis) {
      const size = this.reading?.oversize;
      // Data that is still loading is not a problem: the view says so calmly and waits.
      const pending = size ? undefined : this.reading?.pending;
      this.settledDeveloper = emptyDeveloper(this.outsideDiagnostics());
      return {
        revision: this.revision,
        phase: size ? 'oversize' : pending ? 'working' : 'unavailable',
        title,
        scopeLabel: '',
        suggestions: [],
        question: { enabled: false, placeholder: QUESTION_PLACEHOLDER },
        notice: pending ? { tone: 'info', message: pending } : {
          tone: 'warning',
          message: size
            ? `This view has ${size.rows.toLocaleString('en-US')} rows and ${size.fields} fields. Lens analyses up to ${MAX_ROWS.toLocaleString('en-US')} rows and ${MAX_FIELDS} fields.`
            : this.unavailableReason(),
          hint: size ? 'Pass a smaller authorized slice, such as one period or one segment.' : this.reading?.unavailableHint,
        },
        answer: null,
        evidence: null,
        evidenceSummary: '',
        developer: this.settledDeveloper,
      };
    }

    const { model, inspection } = analysis;
    this.evidence ??= evidenceTable(analysis, this.formatter);
    const blocked = analysis.input.blocked;
    const anyEligible = analysis.eligibility.some((entry) => entry.eligible);
    const needsMapping =
      model.view.kind === 'picker' ||
      (!anyEligible && !blocked && model.fieldOrder.some((name) => Object.hasOwn(model.fields, name) && model.fields[name]?.status === 'needs-mapping'));

    let notice = this.notice;
    if (!notice && blocked) {
      notice = { tone: 'warning', message: blocked.reason, hint: blocked.hint };
    } else if (!notice && needsMapping) {
      notice = { tone: 'info', message: model.view.reason, hint: model.view.unlock };
    } else if (!notice && !anyEligible) {
      notice = {
        tone: 'warning',
        message: 'None of the questions Lens can check apply to this data. The source values are still available below.',
      };
    }

    this.settledDeveloper = {
      fields: model.fieldOrder.flatMap((name) => {
        const field = Object.hasOwn(model.fields, name) ? model.fields[name] : undefined;
        if (!field) return [];
        return [{
          name: field.name,
          label: field.label,
          type: field.type,
          role: field.role,
          status: field.status,
          source: field.source,
          evidence: field.evidence,
          hidden: field.hidden,
          // Host and adapter meaning outrank a session correction, so those are not editable here.
          editable: (field.source === 'inferred' || field.source === 'session') && field.type !== 'empty',
          roleOptions: ROLE_OPTIONS,
        }];
      }),
      tools: TOOL_NAMES.map((tool) => {
        const entry = analysis.eligibility.find((item) => item.tool === tool);
        return { tool, eligible: entry?.eligible ?? false, reason: entry?.reason, hint: entry?.hint };
      }),
      diagnostics: inspection.diagnostics,
      mappingJson: JSON.stringify(inspection.mapping, null, 2),
      hasSessionMapping: Object.keys(this.sessionMapping).length > 0,
    };

    return {
      revision: this.revision,
      phase: needsMapping ? 'needs-mapping' : 'ready',
      title: title || viewTitle(analysis),
      scopeLabel: blocked ? 'Series visibility unknown' : scopeLabel(analysis, this.reading?.population),
      suggestions: analysis.suggestions.map(({ id, text }) => ({ id, text })),
      checks: this.checks(analysis),
      figures: this.figuresOf(analysis).map(({ request: _request, ...view }) => view),
      ...(this.scopeChoices() ? { scopes: this.scopeChoices() } : {}),
      question: { enabled: anyEligible, placeholder: QUESTION_PLACEHOLDER },
      notice,
      answer: this.answerView(analysis),
      estimate: this.estimateView(),
      ...(this.estimatesOff() ? {} : { estimates: estimateMenu(analysis, this.currentEstimate && !this.currentEstimate.expired ? this.currentEstimate.request.method : null) }),
      evidence: this.evidence,
      evidenceSummary: evidenceSummary(analysis),
      developer: this.settledDeveloper,
    };
  }

  private figureCache: { revision: number; figures: Figure[] } | null = null;

  /** The view's key figures, computed once per revision. Nothing is shown while tools are blocked. */
  private figuresOf(analysis: Analysis): Figure[] {
    if (analysis.input.blocked) return [];
    if (this.figureCache?.revision !== this.revision) {
      let computed: Figure[] = [];
      try {
        computed = figures(analysis, this.formatter);
      } catch {
        computed = [];
      }
      this.figureCache = { revision: this.revision, figures: computed };
    }
    return this.figureCache.figures;
  }

  private scopeChoices(): { id: string; label: string; current: boolean }[] | undefined {
    const scopes = this.options.source.scopes?.();
    if (!scopes || scopes.options.length < 2) return undefined;
    return scopes.options.map((option) => ({ id: option.value, label: option.label, current: option.value === scopes.value }));
  }

  /**
   * Every check Lens has, most useful first, then the ones this view cannot run with the
   * reason. A check the host turned off is left out: that is the host's decision, not a
   * property of the data.
   */
  private checks(analysis: Analysis): CheckView[] {
    const current = this.current && !this.current.expired ? this.current.result.tool : null;
    const order = [...new Set<ToolName>([...analysis.suggestions.map((item) => item.tool), ...TOOL_NAMES])];
    const available: CheckView[] = [];
    const unavailable: CheckView[] = [];
    for (const tool of order) {
      const entry = analysis.eligibility.find((item) => item.tool === tool);
      if (!entry || entry.code === 'not-allowed') continue;
      const label = CHECK_LABELS[tool];
      if (entry.eligible) {
        const suggested = analysis.suggestions.find((item) => item.tool === tool)?.text;
        const question = suggested ?? (entry.defaults ? describeRequest(analysis, entry.defaults) : null) ?? label;
        available.push({ tool, label, available: true, question, current: tool === current });
      } else {
        unavailable.push({ tool, label, available: false, reason: viewerReason(entry.code, entry.reason), current: false });
      }
    }
    return [...available, ...unavailable];
  }

  // ───────── PanelController: actions ─────────

  /**
   * Run a request and put its answer on screen. Every path to an answer comes through
   * here, so this is where a tool that may not run is stopped: one outside the app's
   * allowlist, or any tool while the data cannot be trusted (visibility unknown).
   * Returns true when an answer was produced.
   */
  private run(request: OperationRequest, question: string, notice: NoticeView | null, origin: Origin, automatic = false): boolean {
    const analysis = this.ensureAnalysis();
    if (!analysis) return false;
    const entry = analysis.eligibility.find((item) => item.tool === request.tool);
    if (!entry?.eligible) {
      this.current = null;
      this.currentEstimate = null;
      this.notice = {
        tone: 'warning',
        // Nothing was answered: the question stays on screen with the reason.
        ...(question.trim() !== '' ? { question: question.trim() } : {}),
        message: entry?.reason ?? 'That question is not available for this view.',
        hint: entry?.hint,
      };
      this.emit();
      return false;
    }
    const { result, rendered } = answer(analysis, request, { locale: this.formatter.locale, origin: analysis.model.origin });
    this.answerSequence += 1;
    this.current = { id: `answer-${this.answerSequence}`, question, origin, request, result, rendered, expired: false, automatic };
    this.currentEstimate = null;
    this.notice = notice;
    // An answer nobody asked for is not an activation: it is counted when a surface opens on it.
    if (!automatic) this.options.onActivity?.({ type: 'answer', tool: result.tool, status: result.status });
    this.emit();
    return true;
  }

  ask(text: string): void {
    if (this.destroyed || typeof text !== 'string') return;
    const question = text.trim();
    if (question === '') return;
    const analysis = this.ensureAnalysis();
    if (!analysis) return;
    const interpretation = interpret(analysis, question, this.formatter);
    if (interpretation.kind === 'run') {
      this.run(interpretation.request, question, interpretation.notice ?? null, { kind: 'typed', text: question });
      return;
    }
    if (interpretation.kind === 'estimate') {
      this.runEstimateRequest(interpretation.request, question, interpretation.notice ?? null, { kind: 'typed', text: question }, interpretation.yesNo);
      return;
    }
    this.current = null;
    this.currentEstimate = null;
    // Declined: the question is shown with the reason, so the viewer sees what was not answered.
    this.notice = { ...interpretation.notice, question };
    this.emit();
  }

  /**
   * Put a request the chat ran on screen as the current answer, so the investigation shows
   * its working and source values. The same request through the same engine: the figures
   * are the chat's figures.
   */
  runRequest(request: OperationRequest, question: string): boolean {
    if (this.destroyed) return false;
    return this.run(request, question, null, { kind: 'request' });
  }

  /** The view's title without building the whole panel state: the source's, else the analysis's. */
  title(): string {
    const analysis = this.dirty ? null : this.analysis;
    return this.reading?.title || (analysis ? viewTitle(analysis) : '');
  }

  chooseSuggestion(id: string): void {
    const analysis = this.ensureAnalysis();
    const suggestion = analysis?.suggestions.find((item) => item.id === id);
    if (suggestion) this.run(suggestion.request, suggestion.text, null, { kind: 'suggestion', id: suggestion.id });
  }

  /**
   * The viewer reached for this view's tools. That is the viewer acting, so the view may
   * be analysed now: the checks, the population and the key figures fill in. Nothing is
   * answered, and it is not counted as opening the view.
   */
  prepare(): void {
    if (this.destroyed || !this.dirty) return;
    this.ensureAnalysis();
    this.emit();
  }

  /** Run one check with its default question. A check that is not available does nothing. */
  runCheck(tool: ToolName): void {
    const analysis = this.ensureAnalysis();
    if (!analysis) return;
    const suggestion = analysis.suggestions.find((item) => item.tool === tool);
    if (suggestion) {
      this.run(suggestion.request, suggestion.text, null, { kind: 'suggestion', id: suggestion.id });
      return;
    }
    const entry = analysis.eligibility.find((item) => item.tool === tool);
    if (!entry?.eligible || !entry.defaults) return;
    this.run(entry.defaults, describeRequest(analysis, entry.defaults) ?? CHECK_LABELS[tool], null, { kind: 'request' });
  }

  changeSelection(controlId: string, value: string): void {
    const analysis = this.ensureAnalysis();
    const current = this.current;
    if (!analysis || !current || current.expired) return;
    const request = applySelection(analysis, current.request, controlId, value);
    this.run(request, describeRequest(analysis, request) ?? current.question, null, { kind: 'request' });
  }

  // ───────── Statistics and estimates ─────────

  /** True when the host turned every statistic and estimate off. */
  private estimatesOff(): boolean {
    return this.options.estimates !== undefined && this.options.estimates.length === 0;
  }

  private estimateView(): EstimateView | null {
    const current = this.currentEstimate;
    if (!current) return null;
    const { result } = current;
    const actions =
      result.status === 'needs-input' && result.choice && !current.expired
        ? result.choice.values.slice(0, 8).map((value) => ({ id: `estimate-choice:${result.choice?.field}=${value}`, label: value }))
        : [];
    return {
      ...current.rendered,
      id: current.id,
      method: result.method,
      status: result.status,
      question: current.question,
      expired: current.expired,
      actions,
      ...(result.status !== 'ok' && result.hint ? { hint: result.hint } : {}),
      ...(result.status !== 'ok' ? { issue: { code: result.code, status: result.status } } : {}),
    };
  }

  /**
   * Make a statistic or an estimate and put it on screen. Every path to one comes through
   * here, so this is where a method the host turned off, or data that cannot be trusted, stops it.
   */
  runEstimateRequest(request: EstimateRequest, question: string, notice: NoticeView | null = null, origin: Origin = { kind: 'request' }, yesNo = false): boolean {
    const analysis = this.ensureAnalysis();
    if (!analysis || this.destroyed) return false;
    const { result, rendered } = answerEstimate(analysis, request, { locale: this.formatter.locale, origin: analysis.model.origin }, { yesNo });
    this.answerSequence += 1;
    this.currentEstimate = { id: `estimate-${this.answerSequence}`, question, origin, request, result, rendered, yesNo, expired: false };
    this.current = null;
    this.notice = notice;
    this.options.onActivity?.({ type: 'estimate', method: result.method, status: result.status });
    this.emit();
    return true;
  }

  /** Make one statistic or estimate with its default question. One that is not available here does nothing. */
  runEstimate(id: EstimateId): void {
    const analysis = this.ensureAnalysis();
    if (!analysis) return;
    const entry = estimatesOf(analysis).find((item) => item.id === id);
    if (!entry?.eligible || !entry.defaults) return;
    this.runEstimateRequest(entry.defaults, entry.question ?? entry.label, null, { kind: 'request' });
  }

  /** The statistics and estimates of the current analysis, for the toolbar and the developer. */
  estimates(): EstimateMenuItem[] {
    if (this.estimatesOff()) return [];
    const analysis = this.ensureAnalysis();
    if (!analysis) return [];
    return estimateMenu(analysis, this.currentEstimate && !this.currentEstimate.expired ? this.currentEstimate.request.method : null);
  }

  runNoticeAction(id: string): void {
    if (typeof id === 'string' && id.startsWith('estimate:')) {
      this.runEstimate(id.slice('estimate:'.length) as EstimateId);
      return;
    }
    if (typeof id === 'string' && id.startsWith('estimate-choice:')) {
      // The viewer chose one value: the same estimate, held to it.
      const current = this.currentEstimate;
      const choice = id.slice('estimate-choice:'.length);
      const at = choice.indexOf('=');
      if (!current || current.expired || at < 1) return;
      const field = choice.slice(0, at);
      const value = choice.slice(at + 1);
      const offered = current.result.status === 'needs-input' && current.result.choice?.field === field && current.result.choice.values.includes(value);
      if (!offered) return;
      const request: EstimateRequest = { ...current.request, slice: { ...(current.request.slice ?? {}), [field]: value } };
      const analysis = this.ensureAnalysis();
      this.runEstimateRequest(request, analysis ? describeEstimate(analysis, request) : current.question, null, { kind: 'request' }, current.yesNo);
      return;
    }
    if (typeof id === 'string' && id.startsWith('suggest:')) this.chooseSuggestion(id.slice('suggest:'.length));
  }

  /**
   * Ask the question on screen again against the current data. A typed or suggested
   * question is bound afresh, so "the latest two months" means the latest two now.
   */
  rerun(): void {
    const estimate = this.currentEstimate;
    if (estimate) {
      if (estimate.origin.kind === 'typed') this.ask(estimate.origin.text);
      else this.runEstimateRequest(estimate.request, estimate.question, null, estimate.origin, estimate.yesNo);
      return;
    }
    const current = this.current;
    if (!current) return;
    const { origin } = current;
    if (origin.kind === 'typed') {
      this.ask(origin.text);
      return;
    }
    if (origin.kind === 'suggestion' && this.ensureAnalysis()?.suggestions.some((item) => item.id === origin.id)) {
      this.chooseSuggestion(origin.id);
      return;
    }
    this.run(current.request, current.question, null, { kind: 'request' });
  }

  setFieldRole(field: string, role: FieldRole): void {
    const analysis = this.ensureAnalysis();
    const profile = analysis && Object.hasOwn(analysis.model.fields, field) ? analysis.model.fields[field] : undefined;
    // A host declaration can only be changed by the host; adapter metadata also outranks a session mapping.
    if (!profile || profile.source === 'host' || profile.source === 'adapter') return;
    if (!ROLE_OPTIONS.includes(role)) return;
    this.sessionMapping = { ...this.sessionMapping, [field]: { ...this.sessionMapping[field], role } };
    this.invalidate();
  }

  resetMapping(): void {
    if (Object.keys(this.sessionMapping).length === 0) return;
    this.sessionMapping = {};
    this.invalidate();
  }

  highlight(ref: SourceRef | null): void {
    // A reference from an older revision no longer points at anything the viewer can see.
    if (ref && (ref.revision !== this.revision || this.dirty || this.current?.expired)) return;
    this.options.onHighlight?.(ref);
  }

  didCopy(kind: 'brief' | 'mapping'): void {
    this.options.onActivity?.({ type: 'copy', kind: kind === 'mapping' ? 'mapping' : 'brief' });
  }

  /** Open the answer a key figure comes from. */
  runFigure(id: string): void {
    const analysis = this.ensureAnalysis();
    if (!analysis) return;
    const figure = this.figuresOf(analysis).find((item) => item.id === id);
    if (!figure) return;
    this.run(figure.request, describeRequest(analysis, figure.request) ?? figure.label, null, { kind: 'request' });
  }

  /** The source values the viewer may see, as a CSV file. Identifier and hidden fields are left out. */
  exportCsv(): { filename: string; content: string } | null {
    const analysis = this.ensureAnalysis();
    if (!analysis) return null;
    const title = this.reading?.title || viewTitle(analysis);
    return { filename: `${fileSlug(title)}-source-values.csv`, content: exportCsv(analysis) };
  }

  didExport(kind: 'csv' | 'brief'): void {
    this.options.onActivity?.({ type: 'export', kind: kind === 'csv' ? 'csv' : 'brief' });
  }

  /** Analyse a different population of the same source: the viewer's selection, or every loaded row. */
  chooseScope(id: string): void {
    const source = this.options.source;
    const scopes = source.scopes?.();
    if (!source.choose || !scopes?.options.some((option) => option.value === id) || scopes.value === id) return;
    source.choose(id);
    this.invalidate();
  }

  review(): { included: boolean; canInclude: boolean; count: number; limit: number } | null {
    return this.options.review?.state() ?? null;
  }

  setReview(included: boolean): void {
    const review = this.options.review;
    if (!review) return;
    review.set(included === true);
    // Every view hears of a change through onChange; without it, at least this one redraws.
    if (!review.onChange) this.emit();
  }
}
