/**
 * One view's chat: the conversation, and how each question is answered.
 *
 *   local (ai.mode "off", and "intent" or "customer", which this build does not run)
 *     The deterministic parser reads the question and the engine answers it, exactly as the
 *     drawer would. Nothing leaves the page.
 *
 *   ai (ai.mode "host")
 *     Lens first reads the question itself. What its parser declines (causes it would have
 *     to guess, what-ifs, statistics or estimates the data cannot support, words the view
 *     does not have) is declined in Lens's words, with no model call. Everything else goes to the host's model with the
 *     view's lexicon and the eligible checks as tools; the checks run here, in the engine,
 *     and the model's final words pass the number guard. Any failure of the round trip
 *     gives the local answer with a note saying so.
 *
 * Answers belong to the data revision they were computed on: when the data changes, every
 * answer on screen expires at once and anything in flight is abandoned.
 */
import type { Analysis } from '../engine';
import { answer, answerEstimate, describeEstimate, describeRequest, estimatesOf, interpret } from '../engine';
import type { EstimateId, EstimateRequest } from '../estimates/types';
import { MAX_QUESTION_LENGTH } from '../intent';
import type {
  AiConfig, AiHostConfig, AiMessage, AiPayload, AiToolResult, ChatController, ChatResultRef, ChatState, ChatTurn,
  Formatter, OperationRequest, ToolName,
} from '../types';
import { AI_HISTORY_TURNS, AI_MAX_ROUNDS, AI_PROTOCOL, AI_ROUND_TIMEOUT_MS, AiTransportError } from './contract';
import { TOOL_LABELS, describeView, systemPrompt, toolSpecs } from './describe';
import { ESTIMATE_LABELS } from '../estimates/types';
import type { AllowedFigures } from './guard';
import { allowClaim, allowEstimate, allowSentence, emptyAllowed, guardReply } from './guard';
import type { Executed, ExecutedEstimate } from './tools';
import { runToolCall } from './tools';
import { createTransport } from './transport';
import type { Transport } from './transport';

/** What the chat needs from the view it belongs to. */
export interface ChatHost {
  /** The analysis of the current revision, brought up to date. null when nothing can be analysed. */
  analysis(): Analysis | null;
  readonly revision: number;
  readonly formatter: Formatter;
  title(): string;
  /** Called after any change to the view's state; the chat checks the revision itself. */
  subscribe(listener: () => void): () => void;
  /** Put this request on the investigation as the current answer and open its working. */
  showWork(request: OperationRequest, question: string, trigger: HTMLElement): void;
  /** The same for a statistic or an estimate: its method, inputs, range and assumptions. */
  showEstimate?(request: EstimateRequest, question: string, trigger: HTMLElement): void;
}

/**
 * Content-free, like every activity: that the chat opened, answered or was copied, which mode
 * answered and how it ended. Never the question, the answer or a figure.
 */
export type ChatActivity =
  | { type: 'chat'; event: 'open'; mode: 'local' | 'ai' }
  | { type: 'chat'; event: 'answer'; mode: 'local' | 'ai'; outcome: 'answer' | 'declined' | 'fallback'; corrected: boolean }
  | { type: 'chat'; event: 'copy'; mode: 'local' | 'ai' };

export interface ConversationOptions {
  host: ChatHost;
  ai: AiConfig;
  document: Document;
  onActivity?: (activity: ChatActivity) => void;
  /** Replaces the transport built from `ai` (tests). */
  transport?: Transport;
  timeoutMs?: number;
}

const PLACEHOLDER = {
  local: 'Ask about a change, a ranking, an average or a trend',
  ai: 'Ask about this data',
};
const STATUS = {
  local: 'Local answers · computed in this browser',
  ai: 'AI wording · every figure computed by Lens',
  working: 'Checking…',
};
const NOTHING = 'This view cannot be analysed, so Lens cannot answer questions about it.';

interface Turn {
  view: ChatTurn;
  revision: number;
  executed: Executed[];
  /** Statistics and estimates made for this turn, kept apart from the checks. */
  estimates: ExecutedEstimate[];
  /** The reply as plain text, for the next question's history. */
  replyText: string;
}

/** An engine refusal in its own words. The rendered sentence often already ends with the hint. */
const refusalOf = (message: string, hint: string | undefined): { message: string; hint?: string } =>
  hint && !message.includes(hint.trim()) ? { message, hint } : { message };

const plural = (count: number, one: string, many: string): string => `${count.toLocaleString('en-US')} ${count === 1 ? one : many}`;

export class Conversation implements ChatController {
  private turns: Turn[] = [];
  private sequence = 0;
  private revision: number;
  private inflight: { controller: AbortController; turn: Turn } | null = null;
  /** Figures computed on the current revision: a follow-up may restate them. */
  private allowed: AllowedFigures = emptyAllowed();
  private readonly listeners = new Set<(state: ChatState) => void>();
  private readonly stopHost: () => void;
  private readonly transport: Transport | null;
  private readonly hostConfig: AiHostConfig | null;
  private destroyed = false;

  constructor(private readonly options: ConversationOptions) {
    this.revision = options.host.revision;
    this.hostConfig = options.ai.mode === 'host' ? options.ai : null;
    this.transport = options.transport ?? (this.hostConfig ? createTransport(this.hostConfig, options.document, options.timeoutMs ?? AI_ROUND_TIMEOUT_MS) : null);
    this.stopHost = options.host.subscribe(() => {
      // A new revision expires what is on screen; any other change (the analysis settling) is redrawn.
      if (!this.checkRevision()) this.emit();
    });
  }

  get mode(): 'local' | 'ai' {
    return this.transport ? 'ai' : 'local';
  }

  // ───────── State ─────────

  subscribe(listener: (state: ChatState) => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private emit(): void {
    if (this.destroyed || this.listeners.size === 0) return;
    const state = this.getState();
    for (const listener of [...this.listeners]) listener(state);
  }

  getState(): ChatState {
    const busy = this.inflight !== null;
    let analysis: Analysis | null = null;
    try {
      // Reading the state is the viewer looking at the chat: the view may be analysed now.
      analysis = this.destroyed ? null : this.options.host.analysis();
    } catch {
      analysis = null;
    }
    const usable = analysis !== null && analysis.eligibility.some((entry) => entry.eligible);
    const mode = this.mode;
    return {
      mode,
      status: busy ? STATUS.working : STATUS[mode],
      busy,
      title: this.options.host.title(),
      revision: this.options.host.revision,
      turns: this.turns.map((turn) => ({ ...turn.view, sentences: [...turn.view.sentences], refusals: [...turn.view.refusals], results: [...turn.view.results], actions: [...turn.view.actions] })),
      suggestions: usable ? (analysis as Analysis).suggestions.slice(0, 3).map(({ id, text }) => ({ id, text })) : [],
      input: { enabled: usable, placeholder: usable ? PLACEHOLDER[mode] : NOTHING },
    };
  }

  /** The data changed: every answer on screen expires, and what is in flight is abandoned. */
  private checkRevision(): boolean {
    const revision = this.options.host.revision;
    if (this.destroyed || revision === this.revision) return false;
    this.revision = revision;
    this.allowed = emptyAllowed();
    const pending = this.inflight;
    this.inflight = null;
    pending?.controller.abort();
    for (const turn of this.turns) {
      if (turn.revision === revision) continue;
      turn.view.expired = true;
      if (turn.view.state === 'pending') {
        turn.view.state = 'declined';
        turn.view.note = 'The data changed before this answer was ready. Ask again.';
      }
    }
    this.emit();
    return true;
  }

  // ───────── Asking ─────────

  ask(text: string): void {
    if (this.destroyed || typeof text !== 'string') return;
    const question = text.trim().slice(0, MAX_QUESTION_LENGTH);
    if (question === '') return;
    this.checkRevision();
    const analysis = this.options.host.analysis();
    const turn = this.newTurn(question);
    if (!analysis) {
      this.finish(turn, { state: 'declined', refusals: [{ message: NOTHING }] }, 'lens');
      return;
    }
    if (!this.transport || this.declinesItself(analysis, question)) {
      this.answerLocally(turn, analysis);
      return;
    }
    void this.answerWithModel(turn, analysis, question);
  }

  chooseSuggestion(id: string): void {
    const analysis = this.options.host.analysis();
    const suggestion = analysis?.suggestions.find((item) => item.id === id);
    if (!analysis || !suggestion) return;
    // Lens knows exactly what a suggestion asks: it is answered here, in Lens's words.
    const turn = this.newTurn(suggestion.text);
    this.answerRequest(turn, analysis, suggestion.request, suggestion.text);
  }

  runAction(id: string): void {
    if (typeof id === 'string' && id.startsWith('suggest:')) this.chooseSuggestion(id.slice('suggest:'.length));
    if (typeof id === 'string' && id.startsWith('estimate:')) {
      const analysis = this.options.host.analysis();
      const entry = analysis ? estimatesOf(analysis).find((item) => item.id === (id.slice('estimate:'.length) as EstimateId)) : undefined;
      if (!analysis || !entry?.eligible || !entry.defaults) return;
      const turn = this.newTurn(entry.question ?? entry.label);
      this.answerEstimateRequest(turn, analysis, entry.defaults, turn.view.question, false);
    }
  }

  rerun(turnId: string): void {
    const turn = this.turns.find((item) => item.view.id === turnId);
    if (turn) this.ask(turn.view.question);
  }

  clear(): void {
    const pending = this.inflight;
    this.inflight = null;
    pending?.controller.abort();
    this.turns = [];
    this.emit();
  }

  showWork(turnId: string, resultId: string, trigger: HTMLElement): void {
    const turn = this.turns.find((item) => item.view.id === turnId);
    if (!turn || turn.view.expired || turn.revision !== this.options.host.revision) return;
    const executed = turn.executed.find((item) => item.callId === resultId);
    if (executed) {
      this.options.host.showWork(executed.request, executed.question, trigger);
      return;
    }
    const estimate = turn.estimates.find((item) => item.callId === resultId);
    if (estimate) this.options.host.showEstimate?.(estimate.request, estimate.question, trigger);
  }

  didCopy(): void {
    this.options.onActivity?.({ type: 'chat', event: 'copy', mode: this.mode });
  }

  destroy(): void {
    if (this.destroyed) return;
    this.inflight?.controller.abort();
    this.inflight = null;
    this.destroyed = true;
    this.stopHost();
    this.listeners.clear();
    this.turns = [];
  }

  // ───────── Local answers ─────────

  private newTurn(question: string): Turn {
    this.sequence += 1;
    const turn: Turn = {
      view: {
        id: `turn-${this.sequence}`,
        question,
        state: 'pending',
        wording: 'lens',
        sentences: [],
        corrected: false,
        refusals: [],
        provenance: '',
        results: [],
        actions: [],
        expired: false,
        copyText: '',
      },
      revision: this.options.host.revision,
      executed: [],
      estimates: [],
      replyText: '',
    };
    this.turns.push(turn);
    this.emit();
    return turn;
  }

  /**
   * True when Lens's own reading of the question declines it, or binds it only in part:
   * a forecast, a what-if, an average or another analysis outside the checks, a cause, a
   * word the view does not have, a value that could mean two things. Those answers are
   * Lens's alone, with AI or without.
   */
  private declinesItself(analysis: Analysis, question: string): boolean {
    try {
      const intent = analysis.parse(question);
      if (intent.kind === 'unsupported') return true;
      if (intent.kind === 'estimate') {
        // Lens binds a statistic or an estimate itself when it can; what it declines it declines alone.
        return intent.causal !== undefined || (intent.unbound?.length ?? 0) > 0 || (intent.ambiguous?.length ?? 0) > 0 || interpret(analysis, question, this.options.host.formatter).kind === 'notice';
      }
      if (intent.kind !== 'operation') return false;
      return intent.causal !== undefined || (intent.unbound?.length ?? 0) > 0 || (intent.ambiguous?.length ?? 0) > 0;
    } catch {
      return false;
    }
  }

  private answerLocally(turn: Turn, analysis: Analysis, note?: string): void {
    const { formatter } = this.options.host;
    let interpretation: ReturnType<typeof interpret>;
    try {
      interpretation = interpret(analysis, turn.view.question, formatter);
    } catch {
      this.finish(turn, { state: 'declined', refusals: [{ message: 'Lens could not read that question.' }], note }, 'lens');
      return;
    }
    if (interpretation.kind === 'notice') {
      const { notice } = interpretation;
      this.finish(turn, {
        state: 'declined',
        refusals: [{ message: notice.message, ...(notice.hint ? { hint: notice.hint } : {}) }],
        actions: notice.actions ?? [],
        note,
      }, 'lens');
      return;
    }
    if (interpretation.kind === 'estimate') {
      this.answerEstimateRequest(turn, analysis, interpretation.request, turn.view.question, interpretation.yesNo, note);
      return;
    }
    this.answerRequest(turn, analysis, interpretation.request, turn.view.question, note, interpretation.notice
      ? { message: interpretation.notice.message, ...(interpretation.notice.hint ? { hint: interpretation.notice.hint } : {}) }
      : undefined);
  }

  /** Make one statistic or estimate in the engine and put it, in Lens's words, on the turn. */
  private answerEstimateRequest(turn: Turn, analysis: Analysis, request: EstimateRequest, question: string, yesNo: boolean, note?: string): void {
    const { formatter } = this.options.host;
    const ran = answerEstimate(analysis, request, { locale: formatter.locale, origin: analysis.model.origin }, { yesNo });
    const estimate: ExecutedEstimate = { callId: 'local-estimate-1', request: ran.result.request, result: ran.result, rendered: ran.rendered, question: describeEstimate(analysis, ran.result.request, ran.result) };
    turn.estimates = [estimate];
    turn.executed = [];
    const ok = ran.result.status === 'ok';
    this.remember([], [estimate]);
    this.finish(turn, {
      state: ok ? 'answered' : 'declined',
      sentences: ok ? ran.rendered.sentences.map((sentence) => ({ text: sentence.text, source: 'lens' as const })) : [],
      refusals: ran.result.status === 'ok' ? [] : [refusalOf(ran.result.message, ran.result.hint)],
      actions: [],
      note,
    }, 'lens');
  }

  /** Run one request in the engine and put its answer, in Lens's words, on the turn. */
  private answerRequest(turn: Turn, analysis: Analysis, request: OperationRequest, question: string, note?: string, caveat?: { message: string; hint?: string }): void {
    const { formatter } = this.options.host;
    const entry = analysis.eligibility.find((item) => item.tool === request.tool);
    if (!entry?.eligible) {
      this.finish(turn, { state: 'declined', refusals: [{ message: entry?.reason ?? 'That question is not available for this view.', ...(entry?.hint ? { hint: entry.hint } : {}) }], note }, 'lens');
      return;
    }
    const ran = answer(analysis, request, { locale: formatter.locale, origin: analysis.model.origin });
    const executed: Executed = {
      callId: 'local-1',
      request: ran.result.request,
      result: ran.result,
      rendered: ran.rendered,
      question: describeRequest(analysis, ran.result.request) ?? question,
    };
    turn.executed = [executed];
    const ok = ran.result.status === 'ok';
    this.remember([executed]);
    this.finish(turn, {
      state: ok ? 'answered' : 'declined',
      sentences: ok ? ran.rendered.sentences.map((sentence) => ({ text: sentence.text, source: 'lens' as const })) : [],
      refusals: [...(ran.result.status === 'ok' ? [] : [refusalOf(ran.rendered.headline, ran.result.hint)]), ...(caveat ? [caveat] : [])],
      note,
    }, 'lens');
  }

  // ───────── Answers worded by the model ─────────

  private history(revision: number): AiMessage[] {
    const earlier = this.turns.filter((turn) => turn.revision === revision && !turn.view.expired && turn.view.state !== 'pending' && turn.replyText !== '');
    return earlier.slice(-AI_HISTORY_TURNS).flatMap((turn): AiMessage[] => [
      { role: 'user', text: turn.view.question },
      { role: 'assistant', text: turn.replyText },
    ]);
  }

  private async answerWithModel(turn: Turn, analysis: Analysis, question: string): Promise<void> {
    const transport = this.transport as Transport;
    const config = this.hostConfig as AiHostConfig;
    const { host } = this.options;
    const formatter = host.formatter;
    const revision = host.revision;
    const controller = new AbortController();
    const earlier = this.inflight;
    if (earlier) {
      earlier.controller.abort();
      earlier.turn.view.state = 'declined';
      earlier.turn.view.note = 'Stopped: a newer question was asked.';
    }
    this.inflight = { controller, turn };
    this.emit();

    const share = config.share ?? 'lexicon';
    const view = describeView(analysis, host.title(), share);
    const context = [...(config.context?.text ?? [])];
    const history = this.history(revision);
    // A follow-up may name its category in the question before: "And for West?" after "…in East?".
    const previous = [...this.turns].reverse().find((item) => item !== turn && item.revision === revision && !item.view.expired);
    const asked = previous ? [question, previous.view.question] : [question];
    const messages: AiMessage[] = [...history, { role: 'user', text: question }];
    const executed: Executed[] = [];
    const estimates: ExecutedEstimate[] = [];
    const outputs: AiToolResult[] = [];
    let finalText = '';

    try {
      for (let round = 0; round < AI_MAX_ROUNDS; round += 1) {
        const payload: AiPayload = {
          protocol: AI_PROTOCOL,
          system: systemPrompt(view, context),
          view,
          context,
          tools: toolSpecs(analysis),
          toolChoice: round === AI_MAX_ROUNDS - 1 ? 'none' : 'auto',
          messages: messages.map((message) => ({ ...message })),
          share,
        };
        const response = await transport(payload, controller.signal);
        if (this.inflight?.controller !== controller) return;
        const calls = response.toolCalls ?? [];
        if (calls.length === 0 || round === AI_MAX_ROUNDS - 1) {
          finalText = response.text;
          break;
        }
        const results = calls.map((call) => runToolCall(call, { analysis, formatter, asked }));
        for (const result of results) {
          outputs.push(result.output);
          if (result.executed) executed.push(result.executed);
          if (result.estimate) estimates.push(result.estimate);
        }
        messages.push({ role: 'assistant', text: response.text, toolCalls: calls, ...(response.opaque !== undefined ? { opaque: response.opaque } : {}) });
        messages.push({ role: 'tool', results: results.map((result) => result.output) });
      }
    } catch (error) {
      if (this.inflight?.controller !== controller) return;
      this.inflight = null;
      const reason = error instanceof AiTransportError ? error : new AiTransportError('network');
      if (host.revision !== revision) return;
      this.answerLocally(turn, analysis, reason.note);
      return;
    }
    if (this.inflight?.controller !== controller) return;
    this.inflight = null;
    if (host.revision !== revision) return;

    this.remember(executed, estimates);
    turn.executed = executed;
    turn.estimates = estimates;
    const okResults = executed.filter((item) => item.result.status === 'ok');
    const okEstimates = estimates.filter((item) => item.result.status === 'ok');
    const engine = [
      ...okResults.flatMap((item) => item.rendered.sentences.map((sentence) => sentence.text)),
      ...okEstimates.flatMap((item) => item.rendered.sentences.map((sentence) => sentence.text)),
    ];
    const guarded = guardReply(finalText, this.allowed, engine, formatter.locale, this.masks(analysis));
    let sentences = guarded.sentences;
    // Lens's own refusals stand, in its words: an engine issue, or a check this view cannot run.
    const refusals = [
      ...executed.filter((item) => item.result.status !== 'ok').map((item) => refusalOf(item.rendered.headline, item.result.status !== 'ok' ? item.result.hint : undefined)),
      ...estimates.filter((item) => item.result.status !== 'ok').map((item) => refusalOf(item.rendered.headline, item.result.status !== 'ok' ? item.result.hint : undefined)),
      ...outputs.filter((output) => output.status === 'refused' && !executed.some((item) => item.callId === output.callId) && !estimates.some((item) => item.callId === output.callId)).map((output) => ({
        message: output.reason ?? 'That check is not available for this view.',
        ...(output.hint ? { hint: output.hint } : {}),
      })),
    ];
    if (sentences.length === 0 && engine.length > 0) {
      sentences = engine.map((text) => ({ text, source: 'lens' as const }));
    }
    if (sentences.length === 0 && refusals.length === 0) {
      // Nothing the model said could be checked, and it ran nothing: Lens answers itself.
      this.answerLocally(turn, analysis, "The AI's reply held nothing Lens could check, so this is Lens's local answer.");
      return;
    }
    this.finish(turn, {
      state: okResults.length > 0 || okEstimates.length > 0 || refusals.length === 0 ? 'answered' : 'declined',
      sentences,
      corrected: guarded.corrected,
      refusals,
    }, 'ai');
  }

  /** Names that may contain digits: category values, labels and aliases. They are not figures. */
  private masks(analysis: Analysis): string[] {
    const { lexicon } = analysis;
    return [
      ...lexicon.measures.flatMap((item) => [item.label, ...item.aliases]),
      ...lexicon.dimensions.flatMap((item) => [item.label, ...item.aliases, ...item.values]),
      ...lexicon.axes.filter((axis) => axis.kind === 'category').flatMap((axis) => [axis.label, ...axis.keys.map((key) => key.key)]),
    ];
  }

  /** The figures of these results may be used by any answer on the same data. */
  private remember(executed: readonly Executed[], estimates: readonly ExecutedEstimate[] = []): void {
    const { formatter } = this.options.host;
    const analysis = this.options.host.analysis();
    const masks = analysis ? this.masks(analysis) : [];
    for (const item of estimates) allowEstimate(this.allowed, item.result, item.rendered, formatter, masks);
    for (const item of executed) {
      if (item.result.status !== 'ok') continue;
      for (const claim of item.result.claims) allowClaim(this.allowed, claim, item.result.metric, formatter, masks);
      for (const sentence of item.rendered.sentences) allowSentence(this.allowed, sentence.text, formatter.locale, masks);
      for (const note of item.rendered.notes) allowSentence(this.allowed, note, formatter.locale, masks);
    }
  }

  // ───────── Finishing a turn ─────────

  private provenance(turn: Turn): string {
    const ok = turn.executed.filter((item) => item.result.status === 'ok');
    const okEstimates = turn.estimates.filter((item) => item.result.status === 'ok');
    if (ok.length === 0 && okEstimates.length === 0) return '';
    const sources = new Set<string>();
    for (const item of ok) {
      for (const claim of item.result.claims) for (const ref of claim.sources) sources.add(`${ref.kind}:${ref.row}`);
    }
    for (const item of okEstimates) {
      if (item.result.status !== 'ok') continue;
      for (const point of item.result.inputs.points) for (const ref of point.sources) sources.add(`${ref.kind}:${ref.row}`);
    }
    const count = sources.size > 0 ? `Rests on ${plural(sources.size, 'source value', 'source values')}` : 'Rests on the source values in view';
    return `${count} · revision ${turn.revision} · computed in this browser`;
  }

  private results(turn: Turn): ChatResultRef[] {
    return [
      ...turn.executed.map((item): ChatResultRef => ({
        id: item.callId,
        tool: item.result.tool as ToolName,
        kind: 'checked',
        label: TOOL_LABELS[item.result.tool as ToolName] ?? 'Check',
        status: item.result.status,
      })),
      ...turn.estimates.map((item): ChatResultRef => ({
        id: item.callId,
        tool: item.result.method,
        kind: item.result.kind,
        label: ESTIMATE_LABELS[item.result.method],
        status: item.result.status,
      })),
    ];
  }

  private finish(
    turn: Turn,
    outcome: { state: ChatTurn['state']; sentences?: ChatTurn['sentences']; refusals?: ChatTurn['refusals']; actions?: ChatTurn['actions']; corrected?: boolean; note?: string },
    wording: 'lens' | 'ai',
  ): void {
    if (this.destroyed || !this.turns.includes(turn)) return;
    const view = turn.view;
    view.state = outcome.state;
    view.wording = wording;
    view.sentences = outcome.sentences ?? [];
    view.refusals = outcome.refusals ?? [];
    view.actions = outcome.actions ?? [];
    view.corrected = outcome.corrected ?? false;
    if (outcome.note) view.note = outcome.note;
    else delete view.note;
    view.provenance = this.provenance(turn);
    view.results = this.results(turn);
    // The labels the answer carries: Checked for a check, Statistic or Estimate for the rest.
    const kinds = [...new Set(view.results.filter((result) => result.status === 'ok').map((result) => result.kind ?? 'checked'))];
    view.kinds = kinds;
    turn.replyText = view.sentences.map((sentence) => sentence.text).join(' ');
    const by = wording === 'ai' ? 'Wording by AI; every figure computed by Lens.' : 'Answered by Lens.';
    view.copyText = [
      `Q: ${view.question}`,
      ...view.sentences.map((sentence) => sentence.text),
      ...view.refusals.map((refusal) => [refusal.message, refusal.hint].filter(Boolean).join(' ')),
      ...(view.note ? [view.note] : []),
      view.provenance ? `${view.provenance}. ${by}` : by,
      ...turn.executed.filter((item) => item.result.status === 'ok').map((item) => `\nChecked: ${item.rendered.brief}`),
      ...turn.estimates.filter((item) => item.result.status === 'ok').map((item) => `\n${item.rendered.brief}`),
    ].join('\n');
    this.emit();
    this.options.onActivity?.({
      type: 'chat',
      event: 'answer',
      mode: wording === 'ai' ? 'ai' : 'local',
      outcome: outcome.note && this.mode === 'ai' && wording === 'lens' ? 'fallback' : outcome.state === 'declined' ? 'declined' : 'answer',
      corrected: view.corrected,
    });
  }
}
