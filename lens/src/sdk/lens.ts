/**
 * The installation: FusionLens.init, chart discovery, and the two kinds of view.
 *
 *   attach(chart)          enhances a host chart. The host's presentation is never changed.
 *   explore(element, data) creates a Lens-owned view of authorized data: rows, columns, a
 *                          query result, text, a file, a URL or a function (src/data).
 *
 * Order of checks for every attachment: host authorization and excluded subtrees first,
 * then scope, then configuration validity, then whether the chart is supported.
 * A failed check produces a host diagnostic and an inert handle. Nothing here throws into
 * the host page: every public entry point is guarded.
 *
 * Installations are recorded on a registry shared by every copy of the SDK on the page
 * (a script tag and a bundled import, say), so one chart never gets two entries.
 */
import {
  chartTypeOf, getChartContainer, isSupportedChartType, readChart, readingFingerprint, renderOwnedChart, watchCharts,
} from '../adapter';
import {
  DEFAULT_APP_CONFIG, resolveLocale, resolveScope, validateAppConfig, validateDataset,
} from '../config';
import { DataFeed, errorDiagnostic, planSource } from '../data';
import type { Outcome, SourcePlan } from '../data';
import { applyReferenceChecks } from './declarations';
import { validateToolbarConfig } from '../config';
import { MAX_FIELDS, MAX_REVIEW_SOURCES, MAX_ROWS } from '../core/limits';
import { snapshotFromChart, snapshotFromRows } from '../core/snapshot';
import { emptyInspection, evidenceTable, groupedTable, metricOf, ownedChartData, viewTitle } from '../engine';
import type { Analysis } from '../engine';
import type {
  AppConfig, ChartReading, DataSource, DatasetOptions, Diagnostic, EntryAction, EntryStatus, EvidenceTable, FieldHint, InlineViewState, Inspection, Lens,
  LensRowsView, LensView, LensWorkspace, OwnedChartData, Panel, PanelFocus, PanelState, ResolvedAppConfig, Surface, ToolbarView,
} from '../types';
import type { ToolbarBeside, ToolbarConfig, ToolbarImageExport } from '../types';
import { mergeToolbar } from '../ui';
import { chartImage } from './chart-image';
import { createStripRoom, stripEstimate } from './strip-room';
import type { StripRoom } from './strip-room';
import {
  canHoldToolbar, chartAppearance, createContextMenu, createEntryButton, createInlineView, createPanel, createToolbar,
  createWorkspace, createWorkspaceDialog, watchTheme,
} from '../ui';
import type { ChartAppearance, ThemeName } from '../ui';
import { ViewSession } from './session';
import type { Activity, ReviewMembership, SourceReading, ViewSource } from './session';
import { Conversation } from '../ai/conversation';
import type { ChatHost } from '../ai/conversation';
import { createChatDock, DEFAULT_CHAT_UI } from '../ai/dock';
import type { ChatDock, DockSubject } from '../ai/dock';
import { createChatPanel } from '../ui/chat';
import { registerEstimateCharts } from '../ui/estimate-chart';
import type { ChatHook } from '../types';
import type { EstimateId, ToolbarEstimateItem, ToolbarEstimates } from '../types';
import { ESTIMATE_IDS, ESTIMATE_LABELS } from '../estimates/types';
import { TableSource } from './table-source';
import { Workspace } from './workspace';

export const VERSION = '0.1.0';

/** Chat panel ids, unique on the page for this copy of the SDK. */
let chatSequence = 0;

const OFF_ATTRIBUTE = 'data-fusionlens';
const OWNED_ATTRIBUTE = 'data-fusionlens-view';
const ACTIVITY_EVENT = 'fusionlens:activity';
const INLINE_TABLE_ROWS = 200;
/** The figure of a Lens-owned view when the host element has no height of its own. */
const DEFAULT_FIGURE_HEIGHT = 260;
const MIN_FIGURE_HEIGHT = 180;
/** A host element at least this tall is filled; the sentence, checks and brief take about VIEW_CHROME_HEIGHT of it. */
const MIN_VIEW_HEIGHT = 380;
const VIEW_CHROME_HEIGHT = 200;

type Root = Document | Element;

const isObject = (value: unknown): value is object =>
  (typeof value === 'object' && value !== null) || typeof value === 'function';
const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

// ───────── The composed tree: exclusion and scope see through shadow roots ─────────

function composedParent(node: Node): Node | null {
  const parent = node.parentNode;
  if (parent && parent.nodeType === 11 && (parent as ShadowRoot).host) return (parent as ShadowRoot).host;
  return parent;
}

function composedAncestor(element: Element, test: (candidate: Element) => boolean): boolean {
  for (let node: Node | null = element; node; node = composedParent(node)) {
    if (node.nodeType === 1 && test(node as Element)) return true;
  }
  return false;
}

const isExcluded = (element: Element): boolean =>
  composedAncestor(element, (candidate) => candidate.getAttribute(OFF_ATTRIBUTE)?.trim().toLowerCase() === 'off');

const isInsideOwnedView = (element: Element): boolean =>
  composedAncestor(element, (candidate) => candidate.hasAttribute(OWNED_ATTRIBUTE));

function isWithin(root: Root, element: Element): boolean {
  // A document scope covers its own elements, attached or not yet attached.
  if (root.nodeType === 9) return element.ownerDocument === root;
  return composedAncestor(element, (candidate) => candidate === root);
}

// ───────── Diagnostics ─────────

class Reporter {
  private readonly list: Diagnostic[] = [];
  private readonly seen = new Set<string>();

  report(diagnostic: Diagnostic): void {
    const key = `${diagnostic.code}|${diagnostic.message}`;
    if (this.seen.has(key)) return;
    this.seen.add(key);
    if (this.list.length < 200) this.list.push(diagnostic);
    if (typeof console === 'undefined') return;
    const text = `[FusionLens] ${diagnostic.message} (${diagnostic.code})`;
    if (diagnostic.severity === 'info') console.info(text);
    else console.warn(text);
  }

  all(): Diagnostic[] {
    return [...this.list];
  }
}

const INTERNAL_ERROR: Diagnostic = {
  code: 'internal-error',
  severity: 'error',
  message: 'FusionLens hit an unexpected error and left this part of the page unchanged.',
};

/** Run `body`; if it throws, report without any data and return the fallback. */
function guard<T>(report: (diagnostic: Diagnostic) => void, fallback: () => T, body: () => T): T {
  try {
    return body();
  } catch {
    try {
      report(INTERNAL_ERROR);
    } catch {
      /* reporting must never throw either */
    }
    return fallback();
  }
}

// ───────── Inert handles ─────────

function inertView(view: Inspection['view'], reason: string, diagnostics: readonly Diagnostic[]): LensRowsView {
  return {
    open() {},
    close() {},
    ask() {},
    chat() {},
    closeChat() {},
    estimate() {},
    configure() {},
    inspect: () => emptyInspection(view, 0, reason, diagnostics),
    destroy() {},
    replace() {},
    reload: () => Promise.resolve(),
  };
}

function inertLens(config: ResolvedAppConfig, reporter: Reporter, reason: string): Lens {
  return {
    config,
    explore: () => inertView('table', reason, reporter.all()),
    attach: () => inertView('host', reason, reporter.all()),
    table: () => inertView('table', reason, reporter.all()),
    analyze: () => inertView('table', reason, reporter.all()),
    workspace: () => ({ brief: () => '', destroy() {} }),
    diagnostics: () => reporter.all(),
    destroy() {},
  };
}

// ───────── Views ─────────

abstract class BaseView implements LensView {
  protected panel: Panel | null = null;
  private panelSurface: Surface | null = null;
  protected button: { readonly element: HTMLElement; update(state: { status: EntryStatus }): void; destroy(): void } | null = null;
  private buttonContainer: HTMLElement | null = null;
  private readonly stopStatus: () => void;
  protected destroyed = false;

  protected constructor(
    protected readonly lens: LensImpl,
    readonly session: ViewSession,
  ) {
    // The entry shows the state of its session (asked, open, expired) without computing anything.
    this.stopStatus = session.subscribe((state) => this.syncEntry(state));
    // A trend, forecast or control-limit answer is drawn in Lens's own surfaces with the host's FusionCharts.
    registerEstimateCharts(session, lens.chartConstructor);
  }

  protected abstract container(): HTMLElement | null;
  /** False while there is nothing a viewer could open (a chart with no data or an unsupported type). */
  protected available(): boolean {
    return true;
  }

  get isDestroyed(): boolean {
    return this.destroyed;
  }

  protected removeButton(): void {
    this.button?.destroy();
    this.button = null;
    this.buttonContainer = null;
    // A strip beside the chart gives the chart its width back with it.
    this.stripRoom?.release();
  }

  // ───────── Room beside the chart for a strip on the left or right ─────────

  private stripRoom: StripRoom | null = null;
  private readonly onChatForStrip = (): void => this.stripRoom?.refresh();
  /**
   * The box width at which room beside the chart could not be made or was lost. The strip
   * stays above the chart until the box is wider than this: a rebuild can never try the
   * same width again, so losing the room can never become a loop.
   */
  private stripLostAt: number | null = null;
  /** Watches the box while the room is lost, to bring the strip back to the side once it is wide enough. */
  private stripWatch: ResizeObserver | null = null;
  /** A rebuild of the toolbar after the room changed, at most one a frame and never inside the toolbar's own work. */
  private stripRebuild: { cancel(): void } | null = null;
  /** The strip's width as it was last drawn: the room is reserved for at least that. */
  private stripWidth = 0;

  private stripBoxWidth(): number {
    try {
      return this.stripSubject()?.box()?.getBoundingClientRect().width ?? 0;
    } catch {
      return 0;
    }
  }

  /** No room at this width: remember it, watch for the box to grow, and rebuild once, later. */
  private stripLost(rebuild: boolean): void {
    this.stripLostAt = this.stripBoxWidth();
    this.watchStripBox();
    if (rebuild) this.scheduleStripRebuild();
  }

  private watchStripBox(): void {
    const view = this.lens.doc.defaultView;
    const box = this.stripSubject()?.box();
    if (this.stripWatch || !box || !view || typeof view.ResizeObserver !== 'function') return;
    this.stripWatch = new view.ResizeObserver(() => {
      if (this.destroyed || this.stripLostAt === null) return;
      // Wider than where the room went: the strip comes back to the side, once.
      if (this.stripBoxWidth() > this.stripLostAt + 1) {
        this.stripLostAt = null;
        this.unwatchStripBox();
        this.scheduleStripRebuild();
      }
    });
    this.stripWatch.observe(box);
  }

  private unwatchStripBox(): void {
    this.stripWatch?.disconnect();
    this.stripWatch = null;
  }

  private scheduleStripRebuild(): void {
    if (this.stripRebuild || this.destroyed) return;
    const view = this.lens.doc.defaultView;
    const run = (): void => {
      this.stripRebuild = null;
      if (this.destroyed) return;
      guard(this.lens.report, () => undefined, () => {
        this.removeButton();
        this.ensureButton();
      });
    };
    if (view && typeof view.requestAnimationFrame === 'function') {
      const frame = view.requestAnimationFrame(run);
      this.stripRebuild = { cancel: () => view.cancelAnimationFrame(frame) };
    } else {
      const timer = setTimeout(run, 16);
      this.stripRebuild = { cancel: () => clearTimeout(timer) };
    }
  }

  /** The chart a strip on the left or right makes room beside; null where there is none to narrow. */
  protected stripSubject(): { box(): HTMLElement | null; chart(): object | null } | null {
    return null;
  }

  /** The chat docked in this view's box, as the strip's room needs to know it. */
  private dockedChat(): { side: 'left' | 'right'; width: number } | null {
    if (this.chatDock?.presentation() !== 'dock') return null;
    const chat = this.lens.config.ui.chat ?? DEFAULT_CHAT_UI;
    return { side: chat.position, width: chat.width };
  }

  /**
   * Room for a vertical strip beside the chart, made by narrowing the chart as the chat does.
   * Undefined where it cannot be made (a table, a narrow card): the toolbar then puts the
   * strip above the subject, and says so.
   */
  private besideFor(config: ToolbarConfig | undefined, container: HTMLElement | undefined): ToolbarBeside | undefined {
    const side = config?.position;
    if ((side !== 'left' && side !== 'right') || config?.target !== undefined || container !== undefined) return undefined;
    const subject = this.stripSubject();
    if (!subject) return undefined;
    if (this.stripLostAt !== null) {
      // Not wider than where the room went: above the chart, without trying again.
      if (this.stripBoxWidth() <= this.stripLostAt + 1) {
        this.watchStripBox();
        return undefined;
      }
      this.stripLostAt = null;
      this.unwatchStripBox();
    }
    if (!this.stripRoom) {
      this.stripRoom = createStripRoom(
        { box: () => subject.box(), chart: () => subject.chart(), chat: () => this.dockedChat() },
        {
          document: this.lens.doc,
          // The room went (the card narrowed, the strip is wider than reserved): the strip
          // goes above the chart, in a rebuild after the toolbar's own work, never inside it.
          onLost: () => {
            if (!this.destroyed) this.stripLost(true);
          },
        },
      );
      this.chatListeners.add(this.onChatForStrip);
    }
    const compact = config?.density === 'compact' || (config?.density === undefined && config?.preset === 'minimal');
    const room = this.stripRoom;
    // At least as wide as the strip will be drawn: what it measured last, or a cautious estimate.
    const width = Math.max(stripEstimate(this.lens.doc, compact), this.stripWidth);
    if (!room.reserve(side, width)) {
      this.stripLost(false);
      return undefined;
    }
    return {
      offset: () => room.offset(),
      fit: (drawn) => {
        if (drawn > 0) this.stripWidth = drawn;
        room.fit(drawn);
      },
    };
  }

  /** How this view's entry is presented. A chart's entry follows the installation; a Lens view's is its own. */
  protected entryOptions(): { mode: 'button' | 'hover'; placement?: 'overlay' | 'inline'; anchor?: HTMLElement; label?: string; subject?: string; actions?: EntryAction[]; focus?: PanelFocus } {
    const mode = this.lens.config.ui.entry === 'hover' ? 'hover' : 'button';
    // In hover mode the chart offers its actions side by side; neither computes anything until chosen.
    return mode === 'hover' ? { mode, actions: [{ id: 'ask', label: 'Ask a question' }] } : { mode };
  }

  /** What the entry says about this session: none of it needs an analysis. */
  protected entryStatus(state: PanelState): EntryStatus {
    if (this.panel?.isOpen()) return 'open';
    if (!state.answer) return 'idle';
    return state.answer.expired ? 'expired' : 'answered';
  }

  protected syncEntry(state?: PanelState): void {
    if (this.destroyed || !this.button) return;
    this.button.update({ status: this.entryStatus(state ?? this.session.getState()) });
  }

  /**
   * Where the toolbar goes and what it is on, when this view can have one: the element it
   * takes a row before (a chart container, a table), or the slot of a Lens view.
   */
  protected toolbarOptions(): { subject: HTMLElement; container?: HTMLElement; kind: 'chart' | 'table' | 'view'; title?: string; answer?: boolean; onView?: (view: ToolbarView) => void; image?: ToolbarImageExport } | null {
    return null;
  }

  /** This view's own toolbar settings (view.configure), over the installation's ui.toolbar. */
  private ownToolbar: ToolbarConfig | null = null;

  /** ui.toolbar with this view's own settings on top; undefined when neither was given. */
  protected toolbarConfig(): ToolbarConfig | undefined {
    return mergeToolbar(this.lens.config.ui.toolbar, this.ownToolbar);
  }

  configure(options: { toolbar?: ToolbarConfig | null }): void {
    if (this.destroyed) return;
    guard(this.lens.report, () => undefined, () => {
      if (!isRecord(options) || !('toolbar' in options)) return;
      const next = options.toolbar;
      if (next === null || next === undefined) {
        this.ownToolbar = null;
      } else {
        const validation = validateToolbarConfig(next);
        if (!validation.ok) {
          // Invalid settings change nothing.
          validation.diagnostics.forEach((diagnostic) => this.lens.report(diagnostic));
          return;
        }
        this.ownToolbar = validation.value;
      }
      this.removeButton();
      this.ensureButton();
    });
  }

  ensureButton(): void {
    const entry = this.lens.config.ui.entry;
    if (this.destroyed || entry === 'api') return;
    const container = this.available() ? this.container() : null;
    if (!container) {
      this.removeButton();
      return;
    }
    // A chart re-rendered into another element takes its entry with it.
    if (this.button?.element.isConnected && this.buttonContainer === container) {
      this.syncEntry();
      return;
    }
    this.removeButton();
    // The toolbar needs a row of its own before the subject. Where the page gives it none
    // (the chart is one of a row of flex items, say), the compact entry is used instead.
    // ui.toolbar (or a view's own) makes the toolbar the entry; ui.entry "hover" and
    // "button" then only set its visibility, unless ui.toolbar sets one.
    const config = this.toolbarConfig();
    const toolbar = entry === 'toolbar' || config !== undefined ? this.toolbarOptions() : null;
    if (toolbar && (toolbar.container !== undefined || config?.target !== undefined || canHoldToolbar(toolbar.subject))) {
      const visibility = entry === 'hover' ? 'hover' : entry === 'button' ? 'compact' : undefined;
      const beside = this.besideFor(config, toolbar.container);
      this.button = createToolbar({
        ...toolbar,
        ...(beside ? { beside } : {}),
        controller: this.session,
        config: config && visibility && config.visibility === undefined ? { ...config, visibility } : config,
        strings: this.lens.config.ui.lang,
        view: this,
        report: (diagnostic) => this.lens.report(diagnostic),
        onOpen: (trigger, focus) => this.openFrom(trigger, undefined, focus),
        onOpenWorkspace: (trigger) => this.lens.openWorkspace(this.session, trigger),
        chat: this.chatHook(),
        estimates: this.toolbarEstimates(),
      });
    } else {
      const { focus, ...options } = this.entryOptions();
      this.button = createEntryButton({
        container,
        ...options,
        onActivate: (button, action) => this.openFrom(button, undefined, action === 'ask' ? 'question' : focus),
      });
    }
    this.buttonContainer = container;
    this.syncEntry();
  }

  /**
   * Show this view's analysis in a drawer or a modal. Both are the same session: moving
   * between them keeps the answer, the selection and the evidence revision.
   */
  private show(trigger: HTMLElement | null, requested?: Surface, focus?: PanelFocus): void {
    const surface: Surface = requested === 'modal' || requested === 'drawer' ? requested : this.lens.config.ui.surface;
    this.lens.willOpen(this);
    if (this.panel && this.panelSurface !== surface) {
      this.panel.destroy();
      this.panel = null;
    }
    const panel =
      this.panel ??
      createPanel({
        document: this.lens.doc,
        controller: this.session,
        surface,
        onClose: () => {
          this.session.setActive(false);
          this.lens.didClose(this);
          this.syncEntry();
        },
        // The investigation carries over: the workspace opens on this same session.
        onOpenWorkspace: (trigger) => {
          const back = this.button?.element ?? trigger;
          this.panel?.close();
          this.lens.openWorkspace(this.session, back);
        },
      });
    this.panel = panel;
    this.panelSurface = surface;
    this.session.setActive(true);
    panel.open(trigger ?? this.button?.element ?? null, focus);
    this.syncEntry();
  }

  /** Open from an entry control, so focus returns to it on close. `focus` opens at one part of the investigation. */
  openFrom(trigger: HTMLElement | null, surface?: Surface, focus?: PanelFocus): void {
    if (this.destroyed) return;
    guard(this.lens.report, () => undefined, () => this.show(trigger, surface, focus));
  }

  open(options?: { surface?: Surface }): void {
    this.openFrom(null, isRecord(options) ? (options.surface as Surface | undefined) : undefined);
  }

  close(): void {
    guard(this.lens.report, () => undefined, () => this.panel?.close());
  }

  ask(question: string): void {
    if (this.destroyed || typeof question !== 'string') return;
    guard(this.lens.report, () => undefined, () => {
      this.show(null);
      this.session.ask(question);
    });
  }

  /** Open the chat beside this view; with a question, ask it there. */
  chat(question?: string): void {
    if (this.destroyed) return;
    guard(this.lens.report, () => undefined, () => this.openChat(null, typeof question === 'string' ? question : undefined));
  }

  closeChat(): void {
    guard(this.lens.report, () => undefined, () => this.chatDock?.close());
  }

  /**
   * The toolbar's Estimate menu. Its items are read on every draw: before the view has been
   * analysed (nothing is computed until the viewer reaches for the toolbar) they are the
   * methods this app allows, so the menu keeps its place; opening it analyses the view, and
   * then each item says what it would answer here, or why it cannot.
   */
  private toolbarEstimates(): ToolbarEstimates | undefined {
    const allowed = this.lens.config.estimates ?? ESTIMATE_IDS;
    if (allowed.length === 0) return undefined;
    const session = this.session;
    const self = this;
    return {
      get items(): ToolbarEstimateItem[] {
        if (session.isDirty) return allowed.map((id) => ({ id, label: ESTIMATE_LABELS[id], question: '', available: true }));
        return (session.getState().estimates ?? []).map((item) => ({
          id: item.id,
          label: item.label,
          question: item.question,
          available: item.available,
          ...(item.reason ? { reason: item.reason } : {}),
        }));
      },
      run(id: string) {
        if ((ESTIMATE_IDS as readonly string[]).includes(id)) self.estimate(id as EstimateId);
      },
    };
  }

  /** Open the view and make one statistic or estimate with its default question. */
  estimate(id: EstimateId): void {
    if (this.destroyed || typeof id !== 'string') return;
    guard(this.lens.report, () => undefined, () => {
      this.show(null);
      this.session.runEstimate(id);
    });
  }

  // ───────── The chat beside the chart ─────────

  protected chatDock: ChatDock | null = null;
  private conversation: Conversation | null = null;
  private chatPanelId: string | null = null;
  private readonly chatListeners = new Set<(open: boolean) => void>();
  private hook: ChatHook | null = null;

  /** The box the chat docks in and the chart it narrows. A view without either opens it as a sheet. */
  protected chatSubject(): DockSubject {
    return { box: () => null, chart: () => null };
  }

  /** The chat, made the first time it is asked for: nothing is built or analysed before. */
  private ensureChat(): ChatDock {
    if (this.chatDock) return this.chatDock;
    const session = this.session;
    const chatHost: ChatHost = {
      analysis: () => session.ensureAnalysis(),
      get revision() {
        return session.currentRevision;
      },
      formatter: session.format,
      title: () => session.title(),
      subscribe: (listener) => session.subscribe(() => listener()),
      showWork: (request, question, trigger) => {
        // The investigation opens on the same request, through the same engine, at its working.
        if (session.runRequest(request, question)) this.openFrom(trigger, undefined, 'work');
      },
      showEstimate: (request, question, trigger) => {
        // A statistic or an estimate opens with its method, inputs, range and assumptions.
        if (session.runEstimateRequest(request, question)) this.openFrom(trigger, undefined, 'work');
      },
    };
    const conversation = new Conversation({ host: chatHost, ai: this.lens.config.ai, document: this.lens.doc, onActivity: this.lens.activity });
    this.conversation = conversation;
    this.chatPanelId = this.lens.nextChatId();
    const panel = createChatPanel({
      document: this.lens.doc,
      controller: conversation,
      id: this.chatPanelId,
      onRequestClose: () => this.chatDock?.close(),
    });
    this.chatDock = createChatDock({
      document: this.lens.doc,
      panel,
      config: this.lens.config.ui.chat,
      subject: this.chatSubject(),
      fallbackFocus: () => this.button?.element ?? null,
      onOpenChange: (open) => {
        if (open) {
          this.lens.willOpenChat(this);
          this.lens.activity({ type: 'chat', event: 'open', mode: conversation.mode });
        } else {
          this.lens.didCloseChat(this);
        }
        for (const listener of [...this.chatListeners]) listener(open);
      },
    });
    return this.chatDock;
  }

  /** Open the chat. `trigger` gets focus back when it closes; `question` is asked there. */
  openChat(trigger: HTMLElement | null, question?: string, focus = true, besideOnly = false): void {
    if (this.destroyed || !this.available()) return;
    const dock = this.ensureChat();
    // Opened on load rather than by the viewer: never as a sheet over the page.
    if (besideOnly && dock.wouldOpenAs() === 'sheet') return;
    dock.open(trigger, focus);
    if (question !== undefined && question.trim() !== '') this.conversation?.ask(question);
  }

  /** What the toolbar's Ask uses: whether the chat is open, and a way to open or close it. */
  chatHook(): ChatHook {
    if (this.hook) return this.hook;
    const self = this;
    this.hook = {
      get open() {
        return self.chatDock?.isOpen ?? false;
      },
      get panelId() {
        return self.chatPanelId ?? undefined;
      },
      toggle(question?: string) {
        guard(self.lens.report, () => undefined, () => {
          if (self.chatDock?.isOpen && (question === undefined || question.trim() === '')) {
            self.chatDock.close();
            return;
          }
          const active = self.lens.doc.activeElement;
          const trigger = self.button?.element ?? (active instanceof HTMLElement ? active : null);
          self.openChat(trigger, typeof question === 'string' ? question : undefined);
        });
      },
      subscribe(listener: (open: boolean) => void) {
        self.chatListeners.add(listener);
        return () => {
          self.chatListeners.delete(listener);
        };
      },
    };
    return this.hook;
  }

  inspect(): Inspection {
    return guard(
      this.lens.report,
      () => emptyInspection('table', 0, 'This view cannot be analysed.', [INTERNAL_ERROR]),
      () => this.session.inspect(),
    );
  }

  /** Called by the host: the view goes away and Lens does not attach to the same chart again by itself. */
  destroy(): void {
    if (this.destroyed) return;
    guard(this.lens.report, () => undefined, () => {
      this.lens.hostDetached(this);
      this.teardown();
    });
  }

  /** Remove everything this view added and release what it holds. */
  teardown(): void {
    if (this.destroyed) return;
    this.destroyed = true;
    try {
      this.panel?.destroy();
      this.chatDock?.destroy();
      this.conversation?.destroy();
    } finally {
      this.panel = null;
      this.panelSurface = null;
      this.chatDock = null;
      this.conversation = null;
      this.chatListeners.clear();
      this.stopStatus();
      this.removeButton();
      this.stripRoom?.destroy();
      this.stripRoom = null;
      this.stripRebuild?.cancel();
      this.stripRebuild = null;
      this.unwatchStripBox();
      this.session.destroy();
      this.lens.forget(this);
    }
  }
}

function readChartSource(chart: object, revision: number, declared: DatasetOptions, report: (diagnostic: Diagnostic) => void): SourceReading {
  let reading: ChartReading;
  try {
    reading = readChart(chart);
  } catch {
    return {
      snapshot: null,
      title: 'Chart',
      unavailable: 'This chart could not be read.',
      diagnostics: [{ code: 'chart-read-failed', severity: 'error', message: 'Reading the chart data failed. The chart is unchanged.' }],
    };
  }
  if (!reading.supported) {
    return {
      snapshot: null,
      title: reading.title,
      unavailable: reading.reason ?? `Chart type "${reading.chartType}" is not supported.`,
      diagnostics: reading.diagnostics,
    };
  }
  if (reading.rows.length > MAX_ROWS) {
    // Too large: say so without copying or profiling the points.
    const fields = reading.rows[0] ? Object.keys(reading.rows[0]).length : 0;
    return { snapshot: null, title: reading.title, oversize: { rows: reading.rows.length, fields }, diagnostics: [] };
  }
  // The declaration is checked against what the chart holds now, on every reading: a
  // chart attached before its data arrived keeps its declaration.
  const fieldNames = [...new Set(reading.rows.flatMap((row) => Object.keys(row)))];
  const checked = applyReferenceChecks(declared, fieldNames);
  checked.diagnostics.forEach(report);
  return {
    snapshot: snapshotFromChart(reading, revision),
    title: reading.title,
    dataset: checked.dataset,
    hints: reading.hints,
    blocked:
      reading.visibility === 'unknown'
        ? {
            code: 'visibility-unknown',
            reason: 'Lens cannot tell which series are visible on this chart right now, so it will not calculate from them.',
            hint: 'Pass the visible rows to lens.explore() instead, or reload the chart.',
          }
        : undefined,
    diagnostics: [...checked.diagnostics, ...reading.diagnostics],
  };
}

class ChartView extends BaseView {
  private chartRef: object | null;
  private readonly state: { declared: DatasetOptions };
  private readable = false;
  /** The chart's caption as last read, for the entry's accessible name. */
  private title = '';

  constructor(lens: LensImpl, chart: object, declared: DatasetOptions) {
    const state = { declared };
    const source: ViewSource = {
      origin: 'chart',
      read: (revision) => readChartSource(chart, revision, state.declared, lens.report),
    };
    const link = lens.reviewLink();
    super(lens, new ViewSession({ source, tools: lens.config.tools, estimates: lens.config.estimates, locale: lens.locale, onActivity: lens.activity, review: link.membership }));
    link.bind(this.session);
    this.chartRef = chart;
    this.state = state;
    this.refresh();
  }

  get chart(): object | null {
    return this.chartRef;
  }

  /** New host declarations for this chart. */
  declare(declared: DatasetOptions): void {
    this.state.declared = declared;
    this.session.invalidate();
  }

  protected container(): HTMLElement | null {
    return this.chartRef ? getChartContainer(this.chartRef) : null;
  }

  protected override available(): boolean {
    return this.readable;
  }

  protected override entryOptions(): ReturnType<BaseView['entryOptions']> {
    const options = super.entryOptions();
    return this.title === '' || this.title === 'Chart' ? options : { ...options, subject: this.title };
  }

  protected override toolbarOptions(): ReturnType<BaseView['toolbarOptions']> {
    const subject = this.container();
    if (!subject) return null;
    // The chart's picture, made by FusionCharts in the page: the Export menu's image items.
    const image = this.chartRef ? chartImage(this.lens.chartConstructor, this.chartRef, this.lens.doc) : null;
    return { subject, kind: 'chart', title: this.title === 'Chart' ? '' : this.title, ...(image ? { image } : {}) };
  }

  /**
   * The chart reported a change: new data, a legend toggle, or just a new theme or other
   * attribute. A new revision starts only when what Lens reads from the chart changed (the
   * rows, the series visibility, the field hints), so a theme switch leaves every answer
   * current.
   */
  changed(): void {
    if (this.destroyed || !this.chartRef) return;
    this.refresh(true, true);
  }

  /** What the chart established when it was last read; null before the first reading. */
  private fingerprint: string | null = null;

  /** Note what a reading establishes. Anything different from the last reading is a real change. */
  private observe(chart: object, reading: ChartReading | null): void {
    let next: string | null = null;
    try {
      next = reading ? readingFingerprint(chart, reading) : null;
    } catch {
      next = null;
    }
    const known = this.fingerprint !== null;
    const same = next !== null && next === this.fingerprint;
    this.fingerprint = next;
    if (known && !same) this.session.invalidate();
  }

  /**
   * Re-check whether there is something a viewer could open. After a change to the chart
   * the data is read once to find out; after a plain redraw (a resize) only the chart
   * type is checked, so Lens reads nothing while nobody is looking. `event` is true when
   * the chart itself reported the change.
   */
  refresh(changed = true, event = false): void {
    if (this.destroyed || !this.chartRef) return;
    const chart = this.chartRef;
    let readable = false;
    try {
      const supportedType = isSupportedChartType(chartTypeOf(chart));
      if (supportedType && changed) {
        let reading: ChartReading | null = null;
        try {
          reading = readChart(chart);
        } finally {
          this.observe(chart, reading);
        }
        readable = reading.supported;
        this.title = typeof reading.title === 'string' ? reading.title : '';
      } else {
        // Nothing to compare against: a reported change is taken as a real one.
        if (event) {
          this.fingerprint = null;
          this.session.invalidate();
        }
        readable = supportedType && this.readable;
      }
    } catch {
      readable = false;
    }
    this.readable = readable;
    if (!readable) {
      this.panel?.close();
      this.chatDock?.close();
    }
    this.ensureButton();
    // A redraw may have moved or resized the chart: the docked chat follows it.
    this.chatDock?.refresh();
    if (readable) this.lens.openChatOnLoad(this);
  }

  /** The chat docks inside the chart's own container and narrows the chart to make room. */
  protected override chatSubject(): ReturnType<BaseView['chatSubject']> {
    return { box: () => this.container(), chart: () => this.chartRef };
  }

  protected override stripSubject(): ReturnType<BaseView['stripSubject']> {
    return { box: () => this.container(), chart: () => this.chartRef };
  }

  override teardown(): void {
    super.teardown();
    this.chartRef = null;
    this.state.declared = {};
  }
}

/** What a view shows while the first load of its data is under way. */
const LOADING_TEXT = 'Loading the data…';

/** Holds a private copy of the host's rows, so later host mutations cannot reach an answer. */
class RowsStore {
  private rows: unknown[] = [];
  private size: { rows: number; fields: number } | null = null;
  private invalid: string | null = null;
  private invalidHint: string | null = null;
  /** True while the first load of an asynchronous source is under way. */
  private pending = false;
  /** The source's own field order (a header row, a column list), kept even for names such as "2024". */
  private order: string[] | null = null;
  /** What the source itself says about its fields: a unit read from a cell format. */
  private hints: Record<string, FieldHint> | undefined;
  /** Notes from reading the source, shown in inspect(). */
  private notes: Diagnostic[] = [];
  /** The size of the full result, when the source says these rows are part of it (one page of a query). */
  private sourceTotal: number | undefined;
  /** What these rows are, when the host says: a selection, and the size of the result they came from. */
  scope: { selection?: boolean; total?: number } = {};
  title = '';

  private reset(): void {
    this.rows = [];
    this.size = null;
    this.invalid = null;
    this.invalidHint = null;
    this.pending = false;
    this.order = null;
    this.hints = undefined;
    this.notes = [];
    this.sourceTotal = undefined;
  }

  /** "40 selected rows", "40 of 1,847 rows", "all 1,847 rows". undefined when the host said nothing. */
  private population(): string | undefined {
    const count = this.rows.length;
    const { selection } = this.scope;
    const total = this.scope.total ?? this.sourceTotal;
    const number = (value: number) => value.toLocaleString('en-US');
    const noun = count === 1 ? 'row' : 'rows';
    const known = typeof total === 'number' && Number.isFinite(total) && total >= count;
    if (selection) return known && (total as number) > count ? `${number(count)} selected ${noun} of ${number(total as number)}` : `${number(count)} selected ${noun}`;
    if (!known) return undefined;
    return total === count ? `All ${number(count)} ${noun}` : `${number(count)} of ${number(total as number)} rows`;
  }

  /**
   * Take a copy of the rows. Never throws: rows that cannot be read (a revoked proxy, a
   * getter that throws) leave the store empty and unavailable. An input over the limits is
   * counted, not copied.
   */
  set(rows: unknown): Diagnostic | null {
    this.reset();
    try {
      if (!Array.isArray(rows)) throw new TypeError('not an array');
      if (rows.length > MAX_ROWS) {
        const first: unknown = rows[0];
        this.size = { rows: rows.length, fields: isRecord(first) ? Object.keys(first).length : 0 };
        return null;
      }
      const names = new Set<string>();
      const copy: unknown[] = [];
      for (const row of rows) {
        if (!isRecord(row)) {
          copy.push(row);
          continue;
        }
        const own = { ...row };
        for (const key of Object.keys(own)) names.add(key);
        if (names.size > MAX_FIELDS) {
          this.size = { rows: rows.length, fields: names.size };
          return null;
        }
        copy.push(own);
      }
      this.rows = copy;
      return null;
    } catch {
      this.rows = [];
      this.size = null;
      this.invalid = 'The rows passed to Lens could not be read, so this view shows nothing.';
      return { code: 'invalid-rows', severity: 'error', message: 'Lens needs an array of plain row objects. The rows it was given could not be read.' };
    }
  }

  /**
   * Take what reading a source produced: rows built from it (already private copies),
   * rows to copy, a count of an input too large to copy, or why it could not be read.
   * Returns a diagnostic for a source that could not be read.
   */
  apply(outcome: Outcome): Diagnostic | null {
    switch (outcome.kind) {
      case 'rows':
        return this.set(outcome.rows);
      case 'oversize':
        this.reset();
        this.size = { rows: outcome.rows, fields: outcome.fields };
        return null;
      case 'error':
        this.fail(outcome.error.message, outcome.error.hint);
        return errorDiagnostic(outcome.error);
      default: {
        const { table } = outcome;
        this.reset();
        this.rows = table.rows;
        this.order = table.fields;
        this.hints = table.hints;
        this.notes = table.diagnostics;
        this.sourceTotal = table.total;
        return null;
      }
    }
  }

  /** The first load has begun: nothing to show yet. False when it was loading already. */
  loading(): boolean {
    if (this.pending) return false;
    this.reset();
    this.pending = true;
    return true;
  }

  /** The source could not be read: say why, and what to do about it. */
  fail(reason: string, hint?: string): void {
    this.reset();
    this.invalid = reason;
    this.invalidHint = hint ?? null;
  }

  /** Put the view out of use until valid rows and options arrive. */
  invalidate(reason: string): void {
    this.reset();
    this.invalid = reason;
  }

  clear(): void {
    this.reset();
  }

  /** Notes from reading the current data, for the console. */
  get sourceNotes(): readonly Diagnostic[] {
    return this.notes;
  }

  read(revision: number, declared: DatasetOptions, report: (diagnostic: Diagnostic) => void): SourceReading {
    if (this.pending) return { snapshot: null, title: this.title, pending: LOADING_TEXT, diagnostics: [] };
    if (this.invalid) {
      return {
        snapshot: null, title: this.title, unavailable: this.invalid,
        ...(this.invalidHint ? { unavailableHint: this.invalidHint } : {}), diagnostics: [...this.notes],
      };
    }
    if (this.size) return { snapshot: null, title: this.title, oversize: this.size, diagnostics: [...this.notes] };
    const read = snapshotFromRows(this.rows, revision);
    // A header's order is the source's own: "2024" stays after "region", where the source put it.
    const snapshot = this.order ? { ...read.snapshot, fieldOrder: [...this.order] } : read.snapshot;
    // The declaration is checked against the fields of every new row set.
    const checked = applyReferenceChecks(declared, [...snapshot.fieldOrder]);
    checked.diagnostics.forEach(report);
    return {
      snapshot, title: this.title, dataset: checked.dataset, population: this.population(),
      ...(this.hints ? { hints: this.hints } : {}),
      diagnostics: [...checked.diagnostics, ...this.notes, ...read.diagnostics],
    };
  }
}

/**
 * A rows view's data source. Rows, columns, query results and text are read at once. A
 * URL, a file, a response, bytes or a function is loaded by a feed, and the view says it
 * is loading meanwhile. Every load that brings data is a new revision; a reload or refresh
 * that fails leaves the data loaded earlier, whose answers are still true of it.
 */
class SourceLink {
  private feed: DataFeed | null = null;
  private changed: () => void = () => undefined;

  constructor(
    private readonly lens: LensImpl,
    private readonly store: RowsStore,
  ) {}

  /** What the view does when the data changes under it. */
  bind(changed: () => void): void {
    this.changed = changed;
  }

  /** True while a load is in flight. */
  get loading(): boolean {
    return this.feed?.loading ?? false;
  }

  /**
   * Put the source's data in the store now, or its loading state. Returns the diagnostic
   * for a source refused outright (not a source at all, or rows that cannot be read);
   * explore() and analyze() then make no view. A load begins with start().
   */
  use(plan: SourcePlan, caller: string): Diagnostic | null {
    this.stop();
    switch (plan.kind) {
      case 'rows':
        return this.store.set(plan.rows);
      case 'invalid':
        this.store.invalidate(`The data passed to Lens cannot be used. ${plan.message}`);
        return { code: 'invalid-source', severity: 'error', message: `${caller} cannot use the data it was given. ${plan.message}` };
      case 'ready':
        this.take(plan.outcome);
        return null;
      default:
        plan.diagnostics.forEach(this.lens.report);
        this.store.loading();
        this.feed = new DataFeed(plan, {
          started: (first) => {
            if (first && this.store.loading()) this.changed();
          },
          settled: (outcome, first) => {
            if (outcome.kind === 'error' && !first) {
              this.lens.report({
                code: 'data-reload-failed',
                severity: 'warning',
                message: `Loading the data again failed, so the data loaded before stays in use. ${outcome.error.message}`,
              });
              return;
            }
            this.take(outcome);
            this.changed();
          },
        }, this.lens.doc);
        return null;
    }
  }

  private take(outcome: Outcome): void {
    const problem = this.store.apply(outcome);
    if (problem) this.lens.report(problem);
    this.store.sourceNotes.forEach(this.lens.report);
  }

  /** Begin the load use() prepared, if there is one. */
  start(): void {
    void this.feed?.start();
  }

  /** Load a URL or function source again. Resolves when the load has settled. */
  reload(): Promise<void> {
    return this.feed?.reload() ?? Promise.resolve();
  }

  /** Stop loading: no load in flight or due will change the store. */
  stop(): void {
    this.feed?.destroy();
    this.feed = null;
  }
}

/**
 * Rows analysed without a Lens-owned view on the page: a selection in a host grid, or any
 * rows the host holds. It has no entry of its own; the host opens it.
 */
class DetachedRowsView extends BaseView implements LensRowsView {
  private readonly store: RowsStore;
  private readonly state: { declared: DatasetOptions };
  private readonly link: SourceLink;
  /** A question asked while the data was still loading, asked once it arrives. */
  private waiting: string | null = null;

  constructor(lens: LensImpl, store: RowsStore, declared: DatasetOptions, link: SourceLink) {
    const state = { declared };
    const source: ViewSource = { origin: 'rows', read: (revision) => store.read(revision, state.declared, lens.report) };
    const membership = lens.reviewLink();
    super(lens, new ViewSession({ source, tools: lens.config.tools, estimates: lens.config.estimates, locale: lens.locale, onActivity: lens.activity, review: membership.membership }));
    membership.bind(this.session);
    this.store = store;
    this.state = state;
    this.link = link;
    // Each load that brings data (or a reason it could not) is a new revision.
    link.bind(() => {
      if (this.destroyed) return;
      this.session.invalidate();
      this.askWaiting();
    });
  }

  protected container(): HTMLElement | null {
    return null;
  }

  override ask(question: string): void {
    if (!this.destroyed && typeof question === 'string' && this.link.loading) {
      this.waiting = question;
      this.open();
      return;
    }
    super.ask(question);
  }

  private askWaiting(): void {
    const question = this.waiting;
    if (question === null || this.link.loading) return;
    this.waiting = null;
    super.ask(question);
  }

  replace(source: DataSource, dataset?: DatasetOptions): void {
    if (this.destroyed) return;
    guard(this.lens.report, () => undefined, () => {
      if (dataset !== undefined) {
        const validation = validateDataset(dataset);
        if (!validation.ok) {
          validation.diagnostics.forEach(this.lens.report);
          this.link.stop();
          this.store.invalidate('The options passed to replace() are not valid, so this analysis shows nothing until they are corrected.');
          this.session.invalidate();
          return;
        }
        this.state.declared = validation.value;
      }
      const problem = this.link.use(planSource(source), 'replace()');
      if (problem) this.lens.report(problem);
      this.session.invalidate();
      this.link.start();
    });
  }

  reload(): Promise<void> {
    if (this.destroyed) return Promise.resolve();
    return guard(this.lens.report, () => Promise.resolve(), () => this.link.reload());
  }

  override teardown(): void {
    if (this.destroyed) return;
    this.link.stop();
    this.waiting = null;
    super.teardown();
    this.store.clear();
    this.state.declared = {};
  }
}

/**
 * A table the host already renders, offered for analysis. The table is never modified:
 * the entry sits beside it, and the rows are read only when the viewer opens Lens.
 */
class TableView extends BaseView {
  private readonly source: TableSource;
  private stopWatching: (() => void) | null = null;

  constructor(lens: LensImpl, readonly table: HTMLElement, source: TableSource) {
    const link = lens.reviewLink();
    super(lens, new ViewSession({ source, tools: lens.config.tools, estimates: lens.config.estimates, locale: lens.locale, onActivity: lens.activity, review: link.membership }));
    link.bind(this.session);
    this.source = source;
    try {
      this.stopWatching = source.watch(() => {
        // Rows, cells or the selection changed: what is on screen no longer describes the table.
        if (!this.destroyed) this.session.invalidate();
      });
    } catch {
      this.stopWatching = null;
    }
    this.ensureButton();
  }

  /** New host declarations or a new total for this table. */
  declare(declared: DatasetOptions | undefined, total: number | undefined): void {
    if (declared) this.source.declare(declared);
    this.source.setTotal(total);
    this.session.invalidate();
  }

  protected container(): HTMLElement | null {
    return this.table.parentElement;
  }

  private caption(): string {
    return this.table.querySelector('caption')?.textContent?.trim() || this.table.getAttribute('aria-label')?.trim() || '';
  }

  protected override entryOptions(): ReturnType<BaseView['entryOptions']> {
    const caption = this.caption();
    return { ...super.entryOptions(), anchor: this.table, label: 'Analyze in Lens', ...(caption ? { subject: caption } : {}) };
  }

  protected override toolbarOptions(): ReturnType<BaseView['toolbarOptions']> {
    return { subject: this.table, kind: 'table', title: this.caption() };
  }

  // ───────── The right-click route, when the host asks for it ─────────

  private menu: { close(): void } | null = null;
  private stopMenu: (() => void) | null = null;

  /**
   * Offer "Analyze in Lens" on right-click, and so on the Menu key and Shift+F10, which
   * send the same event. Off unless the host asks: the page's own context menu is the
   * host's to give away. The toolbar or the entry stays as the route for touch.
   */
  setContextMenu(on: boolean): void {
    if (this.destroyed || on === (this.stopMenu !== null)) return;
    if (!on) {
      this.stopMenu?.();
      this.stopMenu = null;
      return;
    }
    const onContextMenu = (event: MouseEvent): void => {
      guard(this.lens.report, () => undefined, () => {
        if (this.destroyed) return;
        event.preventDefault();
        this.menu?.close();
        // Asking for the menu is the viewer acting: the table may be read now, so the
        // menu can say how many rows are selected and how many are loaded.
        this.session.prepare();
        const scopes = this.source.scopes?.();
        const items =
          scopes && scopes.options.length > 1
            ? scopes.options.map((option) => ({ id: option.value, label: `Analyze in Lens: ${option.label}` }))
            : [{ id: '', label: 'Analyze in Lens', detail: 'The rows this table shows' }];
        // A keyboard request carries no pointer position: open at the focused cell.
        let { clientX: x, clientY: y } = event;
        if (x === 0 && y === 0) {
          const at = (event.target as Element | null)?.getBoundingClientRect?.() ?? this.table.getBoundingClientRect();
          x = at.left + 8;
          y = at.bottom;
        }
        const trigger = (event.target as HTMLElement | null) ?? this.table;
        this.menu = createContextMenu({
          document: this.lens.doc,
          x,
          y,
          label: 'Lens',
          items,
          onChoose: (id) => {
            if (id !== '') this.session.chooseScope(id);
            this.openFrom(this.button?.element ?? trigger);
          },
          onClose: () => {
            this.menu = null;
          },
        });
      });
    };
    this.table.addEventListener('contextmenu', onContextMenu);
    this.stopMenu = () => {
      this.table.removeEventListener('contextmenu', onContextMenu);
      this.menu?.close();
      this.menu = null;
    };
  }

  override teardown(): void {
    if (this.destroyed) return;
    this.stopWatching?.();
    this.stopWatching = null;
    this.stopMenu?.();
    this.stopMenu = null;
    super.teardown();
  }
}

type OwnedChart = { chart: object; update(data: OwnedChartData, appearance?: ChartAppearance): void; dispose(): void };

class RowsView extends BaseView implements LensRowsView {
  private readonly store: RowsStore;
  private readonly state: { declared: DatasetOptions };
  private readonly wrapper: HTMLElement;
  private readonly chartElement: HTMLElement;
  /** The composed view: sentence, figure, checks and brief. The chart is drawn in its chart element. */
  private readonly inline: ReturnType<typeof createInlineView>;
  private readonly stopTheme: () => void;
  private theme: ThemeName = 'light';
  private owned: OwnedChart | null = null;
  private disposingOwned = false;
  /** The chart the view should be showing, while the first draw is still pending. */
  private wanted: { data: OwnedChartData; analysis: Analysis } | null = null;
  private starting = false;
  private chartUnavailable = false;
  private drawTimer: ReturnType<typeof setTimeout> | null = null;

  private readonly link: SourceLink;
  /** A question asked while the data was still loading, asked once it arrives. */
  private waiting: string | null = null;

  constructor(lens: LensImpl, readonly element: HTMLElement, store: RowsStore, declared: DatasetOptions, link: SourceLink) {
    const state = { declared };
    const source: ViewSource = {
      origin: 'rows',
      read: (revision) => store.read(revision, state.declared, lens.report),
    };
    // A Lens-owned view is on the page all the time, so its session leads with an answer by itself.
    const membership = lens.reviewLink();
    super(lens, new ViewSession({ source, tools: lens.config.tools, estimates: lens.config.estimates, locale: lens.locale, onActivity: lens.activity, live: true, review: membership.membership }));
    membership.bind(this.session);
    this.store = store;
    this.state = state;
    this.link = link;
    // Each load that brings data (or a reason it could not) is a new revision, drawn at once.
    link.bind(() => {
      if (this.destroyed) return;
      this.session.invalidate();
      this.scheduleDraw();
      this.askWaiting();
    });
    const doc = lens.doc;
    this.wrapper = doc.createElement('div');
    this.wrapper.setAttribute(OWNED_ATTRIBUTE, '');
    this.wrapper.style.position = 'relative';
    // A host element with a real height is filled; otherwise the figure gets a default.
    const figureHeight =
      element.clientHeight >= MIN_VIEW_HEIGHT ? Math.max(MIN_FIGURE_HEIGHT, element.clientHeight - VIEW_CHROME_HEIGHT) : DEFAULT_FIGURE_HEIGHT;
    element.append(this.wrapper);
    this.inline = createInlineView({
      container: this.wrapper,
      state: { kind: 'chart', title: '' },
      controller: this.session,
      onRequestMapping: () => this.openFrom(this.button?.element ?? null),
      onOpen: (trigger, focus) => this.openFrom(trigger, undefined, focus),
      // With the toolbar the view leaves its checks, its views and its actions to it.
      tools: lens.config.ui.entry === 'toolbar' || lens.config.ui.toolbar !== undefined ? 'toolbar' : 'own',
    });
    this.chartElement = this.inline.chartElement;
    this.chartElement.style.width = '100%';
    this.chartElement.style.height = `${figureHeight}px`;
    // The chart is dressed for the surface it sits on, and again when that changes.
    this.stopTheme = watchTheme(doc, this.wrapper, (theme) => {
      if (theme === this.theme) return;
      this.theme = theme;
      if (this.owned && this.wanted) this.owned.update(this.wanted.data, chartAppearance(theme));
    });
    this.session.onAnalysed = (analysis) => this.render(analysis);
    this.session.ensureAnalysis();
    this.ensureButton();
    this.lens.openChatOnLoad(this);
  }

  /**
   * The chat docks inside this view's own box. The view makes room in its own wrapper, so the
   * sentence, the toolbar and the figure all narrow; the chart is narrowed through its API.
   */
  protected override chatSubject(): ReturnType<BaseView['chatSubject']> {
    return {
      box: () => this.wrapper,
      chart: () => this.owned?.chart ?? null,
      makeRoom: (side, width) => {
        const property = side === 'left' ? 'padding-left' : 'padding-right';
        if (width === null) this.wrapper.style.removeProperty(property);
        else this.wrapper.style.setProperty(property, `${width}px`);
      },
    };
  }

  protected container(): HTMLElement | null {
    return this.inline.entryContainer;
  }

  /** Inside its own view the entry is an ordinary control that leads to the question field. */
  protected override entryOptions(): ReturnType<BaseView['entryOptions']> {
    return { mode: 'button', placement: 'inline', label: 'Ask a question', focus: 'question' };
  }

  /** The toolbar sits in the view's own slot; the view states the answer and draws the table and the figures. */
  protected override toolbarOptions(): ReturnType<BaseView['toolbarOptions']> {
    return {
      subject: this.inline.element,
      container: this.inline.entryContainer,
      kind: 'view',
      answer: false,
      onView: (view) => this.inline.setView(view),
    };
  }

  /** The view itself shows when its answer has expired; its entry only shows whether the analysis is open. */
  protected override entryStatus(): EntryStatus {
    return this.panel?.isOpen() ? 'open' : 'idle';
  }

  override ask(question: string): void {
    if (!this.destroyed && typeof question === 'string' && this.link.loading) {
      this.waiting = question;
      this.open();
      return;
    }
    super.ask(question);
  }

  private askWaiting(): void {
    const question = this.waiting;
    if (question === null || this.link.loading) return;
    this.waiting = null;
    super.ask(question);
  }

  replace(source: DataSource, dataset?: DatasetOptions): void {
    if (this.destroyed) return;
    guard(this.lens.report, () => undefined, () => {
      let refused: string | null = null;
      if (dataset !== undefined) {
        const validation = validateDataset(dataset);
        if (validation.ok) {
          this.state.declared = validation.value;
        } else {
          validation.diagnostics.forEach(this.lens.report);
          refused = 'The options passed to replace() are not valid, so this view shows nothing until they are corrected.';
        }
      }
      // Invalid input never leaves the previous data on screen as if it were current.
      if (refused) {
        this.link.stop();
        this.store.invalidate(refused);
      } else {
        const problem = this.link.use(planSource(source), 'replace()');
        if (problem) this.lens.report(problem);
      }
      this.session.invalidate();
      this.scheduleDraw();
      this.link.start();
    });
  }

  reload(): Promise<void> {
    if (this.destroyed) return Promise.resolve();
    return guard(this.lens.report, () => Promise.resolve(), () => this.link.reload());
  }

  /** A Lens-owned view is on screen whether or not a panel is open. Redraw once per burst of changes. */
  private scheduleDraw(): void {
    if (this.drawTimer !== null) return;
    this.drawTimer = setTimeout(() => {
      this.drawTimer = null;
      if (!this.destroyed) guard(this.lens.report, () => undefined, () => void this.session.ensureAnalysis());
    }, 0);
  }

  private disposeOwned(): void {
    const owned = this.owned;
    this.owned = null;
    if (!owned) return;
    this.disposingOwned = true;
    try {
      owned.dispose();
    } finally {
      this.disposingOwned = false;
    }
  }

  private showInline(state: InlineViewState): void {
    this.wanted = null;
    this.disposeOwned();
    this.inline.update(state);
  }

  /** The figure is the chart; its rows come along so the viewer can switch to the table. */
  private showChart(analysis: Analysis): void {
    this.inline.update({ kind: 'chart', title: viewTitle(analysis), table: this.tableState(analysis, 'table').table });
  }

  private tableState(analysis: Analysis, kind: InlineViewState['kind'], extra: Partial<InlineViewState> = {}): InlineViewState {
    const full = evidenceTable(analysis, this.session.format);
    const table: EvidenceTable =
      full.rows.length > INLINE_TABLE_ROWS
        ? {
            ...full,
            caption: `${full.caption}: first ${INLINE_TABLE_ROWS} of ${full.rows.length.toLocaleString('en-US')} rows. Open Lens for all of them.`,
            rows: full.rows.slice(0, INLINE_TABLE_ROWS),
          }
        : { ...full, rows: full.rows.slice() };
    return { kind, title: viewTitle(analysis), table, ...extra };
  }

  /** The host's constructor lists Lens-owned charts too, so host code can dispose one. Draw it again if so. */
  private watchOwned(owned: OwnedChart): void {
    const chart = owned.chart as { addEventListener?: (type: string, listener: () => void) => unknown };
    if (typeof chart.addEventListener !== 'function') return;
    try {
      chart.addEventListener('disposed', () => {
        if (this.destroyed || this.disposingOwned || this.owned !== owned) return;
        this.owned = null;
        const analysis = this.wanted?.analysis;
        if (analysis) this.render(analysis);
      });
    } catch {
      /* a constructor without instance events: nothing to watch */
    }
  }

  private render(analysis: Analysis | null): void {
    if (this.destroyed) return;
    if (!analysis) {
      const inspection = this.session.inspect();
      this.showInline({ kind: 'message', title: 'Data', message: Object.values(inspection.disabled)[0] ?? 'This view cannot be analysed.' });
      return;
    }
    const { view } = analysis.model;
    const formatter = this.session.format;
    const data = ownedChartData(analysis, formatter);
    const constructor = this.lens.chartConstructor;

    if (data && constructor && !this.chartUnavailable) {
      this.wanted = { data, analysis };
      if (this.owned) {
        this.owned.update(data, chartAppearance(this.theme));
        this.showChart(analysis);
        return;
      }
      if (this.starting) return;
      this.starting = true;
      this.showChart(analysis);
      const startedTheme = this.theme;
      void renderOwnedChart(constructor, this.chartElement, data, chartAppearance(startedTheme)).then((handle) => {
        this.starting = false;
        const wanted = this.wanted;
        if (this.destroyed || !wanted) {
          handle?.dispose();
          return;
        }
        if (!handle) {
          this.chartUnavailable = true;
          this.lens.report({
            code: 'chart-module-unavailable',
            severity: 'info',
            message: `FusionCharts has no ${wanted.data.kind} chart type loaded, so this view is shown as a table. The questions and evidence still work.`,
          });
          this.showInline(this.tableState(wanted.analysis, 'table'));
          return;
        }
        this.owned = handle;
        this.watchOwned(handle);
        // The data or the page's theme may have changed while the chart module was loading.
        if (wanted.data !== data || this.theme !== startedTheme) handle.update(wanted.data, chartAppearance(this.theme));
        this.showChart(wanted.analysis);
      });
      return;
    }

    switch (view.kind) {
      case 'grouped-table': {
        const table = groupedTable(analysis, formatter);
        this.showInline(table ? { kind: 'grouped-table', title: viewTitle(analysis), table } : this.tableState(analysis, 'table'));
        break;
      }
      case 'value': {
        const field = view.measure && Object.hasOwn(analysis.model.fields, view.measure) ? analysis.model.fields[view.measure] : undefined;
        const column = view.measure && Object.hasOwn(analysis.model.columns, view.measure) ? analysis.model.columns[view.measure] : undefined;
        const value = column?.kind === 'measure' ? column.values.find((item) => item !== null) : undefined;
        if (field && value) {
          this.showInline({
            kind: 'value',
            title: viewTitle(analysis),
            value: { label: field.label, value: formatter.measure(value.toString(), metricOf(field)) },
          });
        } else {
          this.showInline(this.tableState(analysis, 'table'));
        }
        break;
      }
      case 'picker':
        this.showInline(this.tableState(analysis, 'picker', { message: view.reason, unlock: view.unlock }));
        break;
      default:
        this.showInline(this.tableState(analysis, 'table', { message: view.kind === 'table' ? view.reason : undefined, unlock: view.unlock }));
    }
  }

  override teardown(): void {
    if (this.destroyed) return;
    if (this.drawTimer !== null) clearTimeout(this.drawTimer);
    this.drawTimer = null;
    this.wanted = null;
    // Nothing in flight may reach a view that is gone.
    this.link.stop();
    this.waiting = null;
    try {
      this.stopTheme();
      this.disposeOwned();
      this.inline.destroy();
    } finally {
      super.teardown();
      this.wrapper.remove();
      // Clear in-memory data on destroy.
      this.store.clear();
      this.state.declared = {};
    }
  }
}

// ───────── The installation ─────────

/**
 * What one installation exposes to the registry. Other copies of the SDK on the page see
 * installations only through these members, so this shape must stay stable.
 */
interface Installation {
  readonly root: Root;
  readonly configKey: string;
  readonly origin: 'auto' | 'host';
  readonly isDestroyed: boolean;
  /** Another caller asked for the same installation: count it and hand back the public object. */
  retain(): Lens;
  /** Tear down regardless of how many callers hold it. */
  teardown(): void;
  /** A more specific installation now covers `root`: let go of the charts inside it. */
  release?(root: Root): void;
  /** The host asked for this installation by name: it is no longer the automatic one, and stays. */
  adopt?(): void;
}

const REGISTRY_KEY = Symbol.for('fusionlens.installations.1');
const NO_CONSTRUCTOR_KEY = Symbol.for('fusionlens.no-constructor.1');

function installationsFor(key: object): Installation[] {
  const scope = globalThis as unknown as Record<symbol, unknown>;
  let registry = scope[REGISTRY_KEY] as WeakMap<object, Installation[]> | undefined;
  if (!(registry instanceof WeakMap)) {
    registry = new WeakMap<object, Installation[]>();
    scope[REGISTRY_KEY] = registry;
  }
  let list = registry.get(key);
  if (!list) {
    list = [];
    registry.set(key, list);
  }
  // Forget what is gone, and retire installations whose scope element left the page.
  for (const installation of [...list]) {
    if (installation.isDestroyed) {
      list.splice(list.indexOf(installation), 1);
    } else if (installation.root.nodeType === 1 && !(installation.root as Element).isConnected) {
      installation.teardown();
      list.splice(list.indexOf(installation), 1);
    }
  }
  return list;
}

/** Registry key for an installation without a usable constructor (rows only). */
function noConstructorKey(): object {
  const scope = globalThis as unknown as Record<symbol, unknown>;
  if (!isObject(scope[NO_CONSTRUCTOR_KEY])) scope[NO_CONSTRUCTOR_KEY] = {};
  return scope[NO_CONSTRUCTOR_KEY] as object;
}

/** True when `chart` is an instance the given constructor knows about. */
function belongsTo(constructor: object, chart: object): boolean {
  try {
    if (typeof constructor === 'function' && chart instanceof (constructor as new () => object)) return true;
    const items = (constructor as { items?: unknown }).items;
    return isRecord(items) && Object.values(items).includes(chart);
  } catch {
    return false;
  }
}

class LensImpl implements Lens, Installation {
  readonly doc: Document;
  readonly locale: string;
  private readonly charts = new Map<object, ChartView>();
  private readonly rowsViews = new Map<Element, RowsView>();
  private readonly detachedViews = new Set<DetachedRowsView>();
  /** Charts the host took away from Lens: never attached again automatically. */
  private readonly detached = new WeakSet<object>();
  private stopWatching: (() => void) | null = null;
  private openView: BaseView | null = null;
  private destroyed = false;
  private holders = 1;

  constructor(
    readonly config: ResolvedAppConfig,
    readonly configKey: string,
    readonly chartConstructor: object | null,
    readonly root: Root,
    public origin: 'auto' | 'host',
    private readonly reporter: Reporter,
  ) {
    this.doc = root.nodeType === 9 ? (root as Document) : ((root as Element).ownerDocument as Document);
    this.locale = resolveLocale(config.ui.locale, this.doc);
  }

  get isDestroyed(): boolean {
    return this.destroyed;
  }

  retain(): Lens {
    this.holders += 1;
    return this;
  }

  adopt(): void {
    this.origin = 'host';
  }

  // ───────── The review: the sources a workspace looks at together ─────────

  private readonly reviewed = new Set<ViewSession>();
  private readonly reviewListeners = new Set<() => void>();

  /** The sessions currently in the review, for the workspace. */
  readonly review = {
    limit: MAX_REVIEW_SOURCES,
    has: (session: ViewSession): boolean => this.reviewed.has(session),
    count: (): number => this.reviewed.size,
    set: (session: ViewSession, included: boolean): boolean => {
      if (included === this.reviewed.has(session)) return true;
      if (included && this.reviewed.size >= MAX_REVIEW_SOURCES) return false;
      if (included) this.reviewed.add(session);
      else this.reviewed.delete(session);
      for (const listener of [...this.reviewListeners]) listener();
      return true;
    },
    onChange: (listener: () => void): (() => void) => {
      this.reviewListeners.add(listener);
      return () => {
        this.reviewListeners.delete(listener);
      };
    },
  };

  /** A view's handle on the review, created before its session exists and bound to it afterwards. */
  reviewLink(): { membership: ReviewMembership; bind(session: ViewSession): void } {
    let bound: ViewSession | null = null;
    return {
      membership: {
        state: () => {
          const included = bound !== null && this.reviewed.has(bound);
          return { included, canInclude: included || this.reviewed.size < MAX_REVIEW_SOURCES, count: this.reviewed.size, limit: MAX_REVIEW_SOURCES };
        },
        set: (included) => {
          if (bound) this.review.set(bound, included);
        },
        onChange: (listener) => this.review.onChange(listener),
      },
      bind: (session) => {
        bound = session;
      },
    };
  }

  /** Every live view of this installation as a workspace source. */
  sources(): { id: string; kind: 'chart' | 'rows' | 'table'; session: ViewSession }[] {
    const out: { id: string; kind: 'chart' | 'rows' | 'table'; session: ViewSession }[] = [];
    const idOf = (session: ViewSession): string => {
      let id = this.sourceIds.get(session);
      if (!id) {
        this.sourceSequence += 1;
        id = `source-${this.sourceSequence}`;
        this.sourceIds.set(session, id);
      }
      return id;
    };
    for (const view of this.charts.values()) out.push({ id: idOf(view.session), kind: 'chart', session: view.session });
    for (const view of this.tables.values()) out.push({ id: idOf(view.session), kind: 'table', session: view.session });
    for (const view of this.rowsViews.values()) out.push({ id: idOf(view.session), kind: 'rows', session: view.session });
    for (const view of this.detachedViews) out.push({ id: idOf(view.session), kind: 'rows', session: view.session });
    return out;
  }

  private readonly sourceIds = new WeakMap<ViewSession, string>();
  private sourceSequence = 0;

  // ───────── The workspace: the review on a page of its own, or in a dialog ─────────

  /** The workspace the host mounted on its own route, if it did. */
  private mounted: { controller: Workspace; view: { readonly element: HTMLElement; destroy(): void } } | null = null;
  /** The same component in a full-window dialog, for a page without a mounted workspace. */
  private floating: { controller: Workspace; dialog: ReturnType<typeof createWorkspaceDialog> } | null = null;

  private newWorkspace(): Workspace {
    return new Workspace(() => this.sources(), () => this.activity({ type: 'copy', kind: 'review' }), this.review);
  }

  /** A view was created or went away: the workspace's sources follow. */
  private refreshWorkspaces(): void {
    if (this.destroyed) return;
    this.mounted?.controller.refresh();
    if (this.floating?.dialog.isOpen()) this.floating.controller.refresh();
  }

  workspace(element: Element): LensWorkspace {
    const inert: LensWorkspace = { brief: () => '', destroy() {} };
    return guard(this.report, () => inert, () => {
      if (this.destroyed) {
        this.report({ code: 'destroyed', severity: 'warning', message: 'This FusionLens installation was destroyed. Call FusionLens.init again.' });
        return inert;
      }
      if (!isObject(element) || (element as Element).nodeType !== 1) {
        this.report({ code: 'invalid-element', severity: 'error', message: 'workspace() needs a DOM element to mount the workspace in.' });
        return inert;
      }
      const placement = this.placement(element, 'The element');
      if (placement) {
        this.report(placement);
        return inert;
      }
      // One mounted workspace per installation: a new call replaces the earlier one.
      const earlier = this.mounted;
      this.mounted = null;
      earlier?.view.destroy();
      earlier?.controller.destroy();

      const controller = this.newWorkspace();
      const view = createWorkspace({
        container: element as HTMLElement,
        controller,
        onDownload: () => this.activity({ type: 'export', kind: 'review' }),
      });
      const mounted = { controller, view };
      this.mounted = mounted;
      return {
        brief: () => guard(this.report, () => '', () => (this.mounted === mounted ? controller.getState().brief : '')),
        destroy: () =>
          guard(this.report, () => undefined, () => {
            if (this.mounted === mounted) this.mounted = null;
            view.destroy();
            controller.destroy();
          }),
      };
    });
  }

  /**
   * Take a view's investigation to the workspace. The view joins the review if there is
   * room and opens there as the active source: the same session, so the answer, the
   * selection and the evidence revision carry over. A mounted workspace is brought into
   * view; without one the workspace opens in a full-window dialog.
   */
  openWorkspace(session: ViewSession, trigger: HTMLElement | null): void {
    guard(this.report, () => undefined, () => {
      if (this.destroyed) return;
      // A drawer or modal on some view gives way to the workspace.
      this.openView?.close();
      let workspace = this.mounted?.controller ?? null;
      if (!workspace) {
        if (!this.floating) {
          const controller = this.newWorkspace();
          const dialog = createWorkspaceDialog({
            document: this.doc,
            controller,
            onDownload: () => this.activity({ type: 'export', kind: 'review' }),
            // Closing the dialog closes the source that was open in it.
            onClose: () => controller.activate(null),
          });
          this.floating = { controller, dialog };
        }
        workspace = this.floating.controller;
      }
      workspace.refresh();
      this.review.set(session, true);
      const id = this.sources().find((source) => source.session === session)?.id ?? null;
      if (id !== null) workspace.activate(id);
      if (this.mounted) {
        const target = this.mounted.view.element;
        if (typeof target.scrollIntoView === 'function') target.scrollIntoView({ block: 'start' });
        target.shadowRoot?.querySelector<HTMLElement>('.fl-ws-main')?.focus({ preventScroll: true });
      } else {
        this.floating?.dialog.open(trigger);
      }
    });
  }
  private readonly tables = new Map<Element, TableView>();

  release(root: Root): void {
    if (this.destroyed || root === this.root) return;
    for (const view of [...this.charts.values()]) {
      const container = view.chart ? getChartContainer(view.chart) : null;
      if (container && isWithin(root, container)) view.teardown();
    }
  }

  start(): void {
    if (!this.chartConstructor) return;
    try {
      this.stopWatching = watchCharts(this.chartConstructor, {
        onRender: (chart) => guard(this.report, () => undefined, () => this.handleRender(chart)),
        onChange: (chart) => guard(this.report, () => undefined, () => this.handleChange(chart)),
        onDispose: (chart) => guard(this.report, () => undefined, () => this.charts.get(chart)?.teardown()),
      });
    } catch {
      this.report({
        code: 'chart-discovery-failed',
        severity: 'error',
        message: 'FusionLens could not subscribe to the FusionCharts instance registry. Existing charts are not attached.',
      });
    }
  }

  readonly report = (diagnostic: Diagnostic): void => {
    this.reporter.report(diagnostic);
  };

  /**
   * Content-free signals for host-approved pilot counters. They say that a view was opened,
   * an answer completed or something was copied, never what was asked or shown. Nothing is
   * sent anywhere: the host may listen for the event on its own document, or not.
   */
  readonly activity = (activity: Activity): void => {
    try {
      this.doc.dispatchEvent(new CustomEvent(ACTIVITY_EVENT, { detail: { ...activity } }));
    } catch {
      /* an environment without CustomEvent: counters are optional */
    }
  };

  diagnostics(): Diagnostic[] {
    return this.reporter.all();
  }

  // ───────── The chat: one open at a time per installation ─────────

  private openChatView: BaseView | null = null;
  private chatOpenedOnLoad = false;

  nextChatId(): string {
    chatSequence += 1;
    return `fl-chat-${chatSequence}`;
  }

  willOpenChat(view: BaseView): void {
    if (this.openChatView && this.openChatView !== view) this.openChatView.closeChat();
    this.openChatView = view;
  }

  didCloseChat(view: BaseView): void {
    if (this.openChatView === view) this.openChatView = null;
  }

  /**
   * ui.chat.open: the first view that can be opened opens its chat, once, without taking
   * focus, where it sits beside the chart or in its target. Where it would be a sheet over
   * the page (a phone, a narrow card) it waits for the viewer: nothing covers the host's
   * page before anyone asked for it.
   */
  openChatOnLoad(view: BaseView): void {
    if (this.chatOpenedOnLoad || this.destroyed || this.config.ui.chat?.open !== true) return;
    this.chatOpenedOnLoad = true;
    view.openChat(null, undefined, false, true);
  }

  willOpen(view: BaseView): void {
    if (this.openView && this.openView !== view) this.openView.close();
    this.openView = view;
  }

  didClose(view: BaseView): void {
    if (this.openView === view) this.openView = null;
  }

  /** The host destroyed this view itself. */
  hostDetached(view: BaseView): void {
    if (view instanceof ChartView && view.chart) this.detached.add(view.chart);
  }

  forget(view: BaseView): void {
    this.didClose(view);
    if (view instanceof ChartView) {
      for (const [chart, candidate] of this.charts) if (candidate === view) this.charts.delete(chart);
    } else if (view instanceof RowsView && this.rowsViews.get(view.element) === view) {
      this.rowsViews.delete(view.element);
    } else if (view instanceof DetachedRowsView) {
      this.detachedViews.delete(view);
    } else if (view instanceof TableView && this.tables.get(view.table) === view) {
      this.tables.delete(view.table);
    }
    // A view that is gone is no longer part of the review.
    this.review.set(view.session, false);
    this.refreshWorkspaces();
  }

  /** null when the element may be used; otherwise the diagnostic explaining why not. */
  private placement(element: Element, what: string): Diagnostic | null {
    if (isExcluded(element)) {
      return {
        code: 'excluded-subtree',
        severity: 'info',
        message: `${what} is inside an element marked data-fusionlens="off", so FusionLens leaves it alone.`,
      };
    }
    if (!isWithin(this.root, element)) {
      return {
        code: 'outside-scope',
        severity: 'warning',
        message: `${what} is outside the configured scope${this.config.scope ? ` "${this.config.scope}"` : ''}, so FusionLens did not attach to it.`,
      };
    }
    return null;
  }

  /** True when a more specific installation for the same constructor covers this element. */
  private claimedElsewhere(element: Element): boolean {
    const key = this.chartConstructor ?? noConstructorKey();
    return installationsFor(key).some(
      (other) =>
        other !== this && !other.isDestroyed && other.root !== this.root && other.root.nodeType === 1 &&
        isWithin(this.root, other.root as Element) && isWithin(other.root, element),
    );
  }

  private handleRender(chart: object): void {
    if (this.destroyed) return;
    const existing = this.charts.get(chart);
    if (existing) {
      const container = getChartContainer(chart);
      const placement = container ? this.placement(container, 'The chart') : null;
      if (placement) {
        // A manually attached chart is checked again once it has a container.
        this.report(placement);
        existing.teardown();
      } else {
        existing.refresh(false);
      }
      return;
    }
    if (this.config.attach === 'page' && !this.detached.has(chart)) this.attachChart(chart, undefined, false);
  }

  private handleChange(chart: object): void {
    // The view decides whether the change is real: a theme switch is not.
    this.charts.get(chart)?.changed();
  }

  attach(chart: object, dataset?: DatasetOptions): LensView {
    return guard(
      this.report,
      () => inertView('host', INTERNAL_ERROR.message, [INTERNAL_ERROR]),
      () => this.attachChart(chart, dataset, true),
    );
  }

  private attachChart(chart: unknown, datasetInput: DatasetOptions | undefined, explicit: boolean): LensView {
    const refuse = (diagnostic: Diagnostic, announce = true): LensView => {
      if (announce) this.report(diagnostic);
      return inertView('host', diagnostic.message, [diagnostic]);
    };
    if (this.destroyed) {
      return refuse({ code: 'destroyed', severity: 'warning', message: 'This FusionLens installation was destroyed. Call FusionLens.init again.' });
    }
    if (!isObject(chart)) {
      return refuse({ code: 'invalid-chart', severity: 'error', message: 'attach() needs a FusionCharts chart instance.' });
    }
    if (this.chartConstructor && !belongsTo(this.chartConstructor, chart)) {
      return refuse({
        code: 'foreign-chart',
        severity: 'error',
        message: 'attach() was given a chart that was not created by the FusionCharts constructor this installation was started with, so it cannot be tracked.',
      });
    }

    const container = getChartContainer(chart);
    if (container) {
      // A chart that Lens drew for a rows view is not a host chart.
      if (isInsideOwnedView(container)) {
        return refuse({ code: 'lens-owned-chart', severity: 'info', message: 'This chart belongs to a FusionLens view.' }, false);
      }
      const placement = this.placement(container, 'The chart');
      if (placement) return refuse(placement, explicit);
      if (!explicit && this.claimedElsewhere(container)) {
        return refuse({ code: 'claimed-by-inner-scope', severity: 'info', message: 'A more specific FusionLens installation covers this chart.' }, false);
      }
    }

    const existing = this.charts.get(chart);
    let declared: DatasetOptions | undefined;
    if (datasetInput !== undefined) {
      const validation = validateDataset(datasetInput);
      if (!validation.ok) {
        validation.diagnostics.forEach(this.report);
        // Invalid options prevent the attachment, including one Lens made by itself earlier.
        existing?.teardown();
        this.detached.add(chart);
        return inertView('host', 'The options passed to attach() are not valid, so the chart is not attached.', validation.diagnostics);
      }
      declared = validation.value;
    }

    const chartType = chartTypeOf(chart);
    if (!isSupportedChartType(chartType)) {
      existing?.teardown();
      return refuse({
        code: 'unsupported-chart',
        severity: 'info',
        message: `Chart type "${chartType || 'unknown'}" is not supported. Supported types are line, column2d, bar2d, msline, mscolumn2d and msbar2d. The chart keeps its normal behavior.`,
      });
    }

    if (explicit) this.detached.delete(chart);
    if (existing) {
      // Explicit attachment refines the existing handle's metadata.
      if (declared !== undefined) existing.declare(declared);
      existing.refresh();
      return existing;
    }
    const view = new ChartView(this, chart, declared ?? {});
    this.charts.set(chart, view);
    this.refreshWorkspaces();
    return view;
  }

  explore(element: Element, source: DataSource, datasetInput?: DatasetOptions): LensRowsView {
    return guard(
      this.report,
      () => inertView('table', INTERNAL_ERROR.message, [INTERNAL_ERROR]),
      () => this.exploreRows(element, source, datasetInput),
    );
  }

  private exploreRows(element: Element, source: DataSource, datasetInput?: DatasetOptions): LensRowsView {
    const refuse = (diagnostic: Diagnostic): LensRowsView => {
      this.report(diagnostic);
      return inertView('table', diagnostic.message, [diagnostic]);
    };
    if (this.destroyed) {
      return refuse({ code: 'destroyed', severity: 'warning', message: 'This FusionLens installation was destroyed. Call FusionLens.init again.' });
    }
    if (!isObject(element) || (element as Element).nodeType !== 1) {
      return refuse({ code: 'invalid-element', severity: 'error', message: 'explore() needs a DOM element to draw the view in.' });
    }
    const placement = this.placement(element, 'The element');
    if (placement) return refuse(placement);

    // A new call for an element supersedes the view that was there, whatever happens next.
    this.rowsViews.get(element)?.teardown();

    let dataset: DatasetOptions = {};
    if (datasetInput !== undefined) {
      const validation = validateDataset(datasetInput);
      if (!validation.ok) {
        validation.diagnostics.forEach(this.report);
        return inertView('table', 'The options passed to explore() are not valid, so no view was created.', validation.diagnostics);
      }
      dataset = validation.value;
    }

    // Rows, columns, query results and text are read now; a URL, a file or a function is
    // loaded after the view is on the page, which says that it is loading meanwhile.
    const store = new RowsStore();
    const link = new SourceLink(this, store);
    const problem = link.use(planSource(source), 'explore()');
    if (problem?.code === 'invalid-rows') {
      return refuse({ ...problem, message: 'explore() needs an array of plain row objects. The rows it was given could not be read.' });
    }
    if (problem) return refuse(problem);

    const view = new RowsView(this, element as HTMLElement, store, dataset, link);
    this.rowsViews.set(element, view);
    this.refreshWorkspaces();
    link.start();
    return view;
  }

  table(table: Element, options?: { dataset?: DatasetOptions; total?: number; contextMenu?: boolean }): LensView {
    return guard(
      this.report,
      () => inertView('table', INTERNAL_ERROR.message, [INTERNAL_ERROR]),
      () => {
        const refuse = (diagnostic: Diagnostic): LensView => {
          this.report(diagnostic);
          return inertView('table', diagnostic.message, [diagnostic]);
        };
        if (this.destroyed) {
          return refuse({ code: 'destroyed', severity: 'warning', message: 'This FusionLens installation was destroyed. Call FusionLens.init again.' });
        }
        if (!isObject(table) || (table as Element).nodeType !== 1) {
          return refuse({ code: 'invalid-element', severity: 'error', message: 'table() needs the table element to analyze.' });
        }
        const placement = this.placement(table, 'The table');
        if (placement) return refuse(placement);

        const given = isRecord(options) ? options : {};
        const total = typeof given.total === 'number' && Number.isFinite(given.total) ? given.total : undefined;
        let dataset: DatasetOptions | undefined;
        if (given.dataset !== undefined) {
          const validation = validateDataset(given.dataset);
          if (!validation.ok) {
            validation.diagnostics.forEach(this.report);
            // Invalid options prevent the attachment, including an earlier valid one.
            this.tables.get(table)?.teardown();
            return inertView('table', 'The options passed to table() are not valid, so the table is not attached.', validation.diagnostics);
          }
          dataset = validation.value;
        }

        const existing = this.tables.get(table);
        if (existing) {
          existing.declare(dataset, total);
          existing.ensureButton();
          if (typeof given.contextMenu === 'boolean') existing.setContextMenu(given.contextMenu);
          return existing;
        }
        const view = new TableView(this, table as HTMLElement, new TableSource(table as HTMLElement, dataset ?? {}, this.report, total));
        this.tables.set(table, view);
        // The right-click route is the host's to switch on.
        if (given.contextMenu === true) view.setContextMenu(true);
        this.refreshWorkspaces();
        return view;
      },
    );
  }

  analyze(
    source: DataSource,
    options?: { dataset?: DatasetOptions; title?: string; selection?: boolean; total?: number; surface?: Surface },
  ): LensRowsView {
    return guard(
      this.report,
      () => inertView('table', INTERNAL_ERROR.message, [INTERNAL_ERROR]),
      () => {
        const refuse = (diagnostic: Diagnostic): LensRowsView => {
          this.report(diagnostic);
          return inertView('table', diagnostic.message, [diagnostic]);
        };
        if (this.destroyed) {
          return refuse({ code: 'destroyed', severity: 'warning', message: 'This FusionLens installation was destroyed. Call FusionLens.init again.' });
        }
        const given = isRecord(options) ? options : {};
        let dataset: DatasetOptions = {};
        if (given.dataset !== undefined) {
          const validation = validateDataset(given.dataset);
          if (!validation.ok) {
            validation.diagnostics.forEach(this.report);
            return inertView('table', 'The options passed to analyze() are not valid, so nothing was analysed.', validation.diagnostics);
          }
          dataset = validation.value;
        }
        const store = new RowsStore();
        const link = new SourceLink(this, store);
        const problem = link.use(planSource(source), 'analyze()');
        if (problem?.code === 'invalid-rows') {
          return refuse({ ...problem, message: 'analyze() needs an array of plain row objects. The rows it was given could not be read.' });
        }
        if (problem) return refuse(problem);
        store.title = typeof given.title === 'string' ? given.title : '';
        store.scope = {
          selection: given.selection === true,
          total: typeof given.total === 'number' ? given.total : undefined,
        };
        const view = new DetachedRowsView(this, store, dataset, link);
        this.detachedViews.add(view);
        this.refreshWorkspaces();
        view.open({ surface: given.surface as Surface | undefined });
        link.start();
        return view;
      },
    );
  }

  /** Release this caller's hold. The installation goes away when the last holder releases it. */
  destroy(): void {
    if (this.destroyed) return;
    this.holders -= 1;
    if (this.holders <= 0) this.teardown();
  }

  teardown(): void {
    if (this.destroyed) return;
    this.destroyed = true;
    guard(this.report, () => undefined, () => {
      this.stopWatching?.();
      this.stopWatching = null;
      for (const view of [...this.charts.values()]) view.teardown();
      for (const view of [...this.rowsViews.values()]) view.teardown();
      for (const view of [...this.detachedViews]) view.teardown();
      for (const view of [...this.tables.values()]) view.teardown();
      this.mounted?.view.destroy();
      this.mounted?.controller.destroy();
      this.mounted = null;
      this.floating?.dialog.destroy();
      this.floating?.controller.destroy();
      this.floating = null;
    });
    this.tables.clear();
    this.reviewed.clear();
    this.reviewListeners.clear();
    this.charts.clear();
    this.rowsViews.clear();
    this.detachedViews.clear();
    this.openView = null;
  }
}

function create(constructor: object | null, resolved: ResolvedAppConfig, root: Root, origin: 'auto' | 'host', reporter: Reporter): LensImpl {
  // Keyed as init() keys it, so a configuration holding a function (ai.request) is found again.
  const lens = new LensImpl(resolved, JSON.stringify(resolved, configIdentity), constructor, root, origin, reporter);
  const installations = installationsFor(constructor ?? noConstructorKey());
  // A scoped installation takes over the charts inside its scope from any wider one.
  if (root.nodeType === 1) for (const other of installations) other.release?.(root);
  installations.push(lens);
  lens.start();
  return lens;
}

/**
 * Functions and elements in a configuration (a custom toolbar item's onClick, a toolbar
 * target) by identity, so two configurations that differ only in them are not the same.
 */
const identities = new WeakMap<object, number>();
let identityCount = 0;
function configIdentity(_key: string, value: unknown): unknown {
  if (typeof value === 'function' || (typeof value === 'object' && value !== null && typeof (value as { nodeType?: unknown }).nodeType === 'number')) {
    let id = identities.get(value as object);
    if (id === undefined) {
      identityCount += 1;
      id = identityCount;
      identities.set(value as object, id);
    }
    return `#ref${id}`;
  }
  return value;
}

/** Retire every installation the one-script entry started for this constructor. */
function retireAutomatic(key: object): void {
  for (const installation of installationsFor(key)) if (installation.origin === 'auto') installation.teardown();
}

/**
 * Start FusionLens for one FusionCharts constructor and scope.
 *
 * Calling it again with the same constructor, scope and options returns the same
 * installation, and each caller releases it with destroy(); it goes away when the last
 * one does. Calling it with different options replaces the earlier installation for that
 * scope. An explicit call always takes precedence over what the one-script entry started
 * by itself, including when the explicit options are invalid: then nothing is attached.
 */
export function init(FusionCharts: unknown, config?: AppConfig): Lens {
  const reporter = new Reporter();
  return guard(
    (diagnostic) => reporter.report(diagnostic),
    () => inertLens(DEFAULT_APP_CONFIG, reporter, INTERNAL_ERROR.message),
    () => {
      if (typeof document === 'undefined') {
        reporter.report({
          code: 'no-document',
          severity: 'warning',
          message: 'FusionLens runs in the browser. Call FusionLens.init after the page has mounted.',
        });
        return inertLens(DEFAULT_APP_CONFIG, reporter, 'FusionLens is not running in a browser.');
      }

      const constructor = isObject(FusionCharts) ? FusionCharts : null;
      const key = constructor ?? noConstructorKey();

      const validation = validateAppConfig(config === undefined ? {} : config);
      if (!validation.ok) {
        // The host asked for something specific and it is not valid: fail closed.
        retireAutomatic(key);
        validation.diagnostics.forEach((diagnostic) => reporter.report(diagnostic));
        return inertLens(DEFAULT_APP_CONFIG, reporter, 'The FusionLens configuration is not valid, so nothing was attached.');
      }
      const resolved = validation.value;
      validation.diagnostics.forEach((diagnostic) => reporter.report(diagnostic));

      const scope = resolveScope(document, resolved.scope);
      if (!scope.ok) {
        retireAutomatic(key);
        reporter.report(scope.diagnostic);
        return inertLens(resolved, reporter, 'The configured scope could not be resolved, so nothing was attached.');
      }

      if (!constructor) {
        reporter.report({
          code: 'invalid-constructor',
          severity: 'error',
          message: 'FusionLens.init needs the FusionCharts constructor as its first argument. Existing charts will not be attached, and rows are shown as tables.',
        });
      }

      const configKey = JSON.stringify(resolved, configIdentity);
      for (const existing of [...installationsFor(key)]) {
        if (existing.root === scope.root && existing.configKey === configKey) {
          // The host asked for exactly what the one-script entry started: it is the host's now.
          existing.adopt?.();
          return existing.retain();
        }
        if (existing.root === scope.root) {
          existing.teardown();
          if (existing.origin === 'host') {
            reporter.report({
              code: 'reinitialized',
              severity: 'info',
              message: 'FusionLens was initialized again for the same FusionCharts constructor and scope with different options. The new options replace the earlier installation.',
            });
          }
        } else if (existing.origin === 'auto') {
          // An explicit installation for another scope replaces the page-wide automatic one.
          existing.teardown();
        }
      }

      if (resolved.ai.mode === 'intent') {
        reporter.report({
          code: 'managed-intent-unavailable',
          severity: 'info',
          message: 'Managed intent is not part of this build. Questions are interpreted locally and no request is sent.',
        });
      } else if (resolved.ai.mode === 'customer') {
        reporter.report({
          code: 'customer-model-unavailable',
          severity: 'info',
          message: 'The customer-model mode needs a host relay that is not part of this build. Questions are interpreted locally and no request is sent.',
        });
      }

      return create(constructor, resolved, scope.root, 'host', reporter);
    },
  );
}

/**
 * What the one-script entry calls. It starts a default installation only when nothing
 * exists yet for this constructor, and never touches one the host created.
 */
export function initAutomatic(FusionCharts: unknown): void {
  const reporter = new Reporter();
  guard((diagnostic) => reporter.report(diagnostic), () => undefined, () => {
    if (typeof document === 'undefined' || !isObject(FusionCharts)) return;
    if (installationsFor(FusionCharts).length > 0) return;
    const validation = validateAppConfig({});
    if (!validation.ok) return;
    create(FusionCharts, validation.value, document, 'auto', reporter);
  });
}

export { ACTIVITY_EVENT, MAX_FIELDS, MAX_ROWS };
