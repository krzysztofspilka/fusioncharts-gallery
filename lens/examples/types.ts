/**
 * A decision example: one realistic situation in which someone has to decide something,
 * the data they have, the questions FusionLens can check for them, and the questions it
 * must not answer as asked.
 *
 * Each example is a JSON file at examples/<function>/<id>.json. The test suite runs every
 * example through the real engine, so every figure an example promises is verified, and
 * the showcase renders the same files. Together they are the versioned case set the
 * specification's "Correct and useful" release gate asks for.
 */
import type { DatasetOptions, EstimateId, IssueCode, ToolName } from '../src/types';

export type ExampleFunction =
  | 'finance'
  | 'sales'
  | 'supply-chain'
  | 'customer-operations'
  | 'product-growth'
  | 'people'
  | 'marketing';

export type SupportedChartType = 'line' | 'column2d' | 'bar2d' | 'msline' | 'mscolumn2d' | 'msbar2d';

export type ExampleSource =
  /** Authorized rows passed to lens.explore(element, rows, dataset). */
  | { kind: 'rows'; rows: Record<string, string | number | boolean | null>[] }
  /** A chart the host app already ships, enhanced with lens.attach(chart, dataset). Plain FusionCharts JSON. */
  | { kind: 'chart'; chartType: SupportedChartType; dataSource: Record<string, unknown> };

export interface ExampleCheck {
  /** Plain English, as the person deciding would type it. */
  question: string;
  /** The operation the question must bind to. */
  tool: ToolName;
  expect: {
    /**
     * Claim id → exact value as a canonical decimal string, worked out by hand from the
     * data: { "net": "-15000", "group:West": "-20000", "relative": "-12.5" }.
     * See the Claim documentation in src/types.ts for the ids each tool produces.
     * The "relative" claim is the percent (−12.5), not the fraction.
     */
    claims: Record<string, string>;
    /** Fragments that must appear in the rendered answer: ["$15,000", "12.5%"]. */
    headlineIncludes?: string[];
  };
  /** Why this answer matters to the decision. One sentence, shown beside the answer. */
  why: string;
}

/**
 * A question answered with a statistic or an estimate: labelled, kept apart from the checks,
 * with its method stated. The expected figures are worked out independently of Lens (by hand,
 * or with scripts/estimate-expectations.py, which shares no code with src/estimates).
 */
export interface ExampleEstimate {
  /** Plain English, as the person deciding would type it. */
  question: string;
  /** The method the question must bind to. */
  method: EstimateId;
  /** The label the answer carries: an exact statistic, or a model-based estimate. */
  kind: 'statistic' | 'estimate';
  expect: {
    /**
     * Figure id → the value as Lens states it, as a canonical decimal string: exact for a
     * statistic ({ "mean": "95.08125", "median": "98.75" }); for an estimate, rounded the way
     * Lens rounds it (about three significant figures, or the unit's step) ({ "forecast:2026-12": "87.8" }).
     * See the figure ids in src/estimates/types.ts.
     */
    figures: Record<string, string>;
    /** Fragments that must appear in the answer's sentences. */
    headlineIncludes?: string[];
    /** forecast: the model the data calls for. */
    model?: 'linear' | 'moving-average';
    /** anomalies: the observations flagged, in order. control-limits: those outside the warning limits. */
    flagged?: string[];
  };
  /** Why this matters to the decision, and what it does not establish. */
  why: string;
}

export interface ExampleLimit {
  /** A question the data cannot answer as asked. */
  question: string;
  expect:
    /** No answer: Lens explains (a forecast, an unsupported analysis, a tool that cannot run here). */
    | { kind: 'notice'; includes?: string[] }
    /** The operation ran and refused, with this status and code. */
    | { kind: 'issue'; tool: ToolName; status: 'needs-input' | 'blocked' | 'ineligible'; code: IssueCode }
    /** Lens answered something narrower and said so: the measured change for a "did X cause it" question, the total when the breakdown is missing. */
    | { kind: 'narrower'; tool: ToolName; noticeIncludes?: string[] };
  /** What is missing, in plain words. Shown in the showcase. */
  why: string;
}

export interface DecisionExample {
  /** kebab-case, unique across the library, equal to the file name without ".json". */
  id: string;
  version: 1;
  /** Short and concrete: "March revenue fell: which region?" */
  title: string;
  function: ExampleFunction;
  /** "SaaS", "Retail", "Logistics", "Healthcare" … */
  industry: string;
  /** Who is deciding: "Account manager", "Supply planner". */
  role: string;
  /** The decision to be made, one sentence. */
  decision: string;
  /** The situation, two or three sentences. Fictional organizations only. */
  context: string;
  source: ExampleSource;
  /** Host declarations (the third argument to explore, the second to attach). */
  dataset?: DatasetOptions;
  /** Three to six questions Lens answers, each with hand-computed expected figures. */
  checks: ExampleCheck[];
  /** Questions answered with a statistic or an estimate, each labelled. Optional. */
  estimates?: ExampleEstimate[];
  /** Up to three questions Lens must not answer as asked. */
  limits: ExampleLimit[];
  /** What the verified answers let the decider do. Must not claim more than the checks establish. */
  takeaway: string;
}
