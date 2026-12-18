/**
 * Statistics and estimates: what Lens says beyond the four checks, kept apart from them.
 *
 * A checked figure (OperationResult) is exact and needs no qualifier. The outputs here
 * carry one of two labels instead, and never travel inside an OperationResult:
 *
 *   statistic  an exact descriptive figure that rests on a summarising choice: a mean, a
 *              median, the lowest and highest, a count, a histogram. The method and the
 *              population are always stated ("Unweighted mean of 4 regions' March revenue").
 *              Computed in exact decimal arithmetic. A mean that does not terminate is shown
 *              rounded, with "about".
 *   estimate   a figure from a model: a trend line, a forecast, unusual values, control
 *              limits, a correlation, a standard deviation. Every estimate states its method,
 *              its inputs (which observations, complete periods only), its fit, its
 *              uncertainty (a range, its level and how it was computed) and its assumptions.
 *              Its figures are rounded to about three significant figures and always said
 *              with "about"; nothing here is stated as fact.
 *
 * Everything below is plain JSON, like OperationResult: no class instances, no functions.
 */
import type { DecimalString, MetricRef, ResultField, ScopeLine, Slice, SourceRef, TimeGrain, WorkStep, EvidenceTable } from '../types';

/**
 * The methods, by id. These ids are what `estimates` in the configuration lists, what the
 * toolbar's Estimate menu runs and what view.estimate(id) takes.
 *
 *   statistics      mean, median, lowest, highest and count of one population   statistic
 *   distribution    a histogram of one population, with its bin rule             statistic
 *   trend           least-squares straight line through a time series            estimate
 *   forecast        the next periods of a time series, with a prediction range   estimate
 *   anomalies       values unusual compared with the rest (robust z-score)       estimate
 *   control-limits  centre line and ±2σ / ±3σ limits of a time series            estimate
 *   correlation     Pearson correlation of two measures on aligned keys           estimate
 *   spread          the standard deviation of one population                     estimate
 */
export type EstimateId =
  | 'statistics' | 'distribution' | 'trend' | 'forecast' | 'anomalies' | 'control-limits' | 'correlation' | 'spread';

export const ESTIMATE_IDS: readonly EstimateId[] = [
  'statistics', 'distribution', 'trend', 'forecast', 'anomalies', 'control-limits', 'correlation', 'spread',
];

export type EstimateKind = 'statistic' | 'estimate';

export const ESTIMATE_KINDS: Readonly<Record<EstimateId, EstimateKind>> = {
  statistics: 'statistic',
  distribution: 'statistic',
  trend: 'estimate',
  forecast: 'estimate',
  anomalies: 'estimate',
  'control-limits': 'estimate',
  correlation: 'estimate',
  spread: 'estimate',
};

/** The viewer's name for each method, as the Estimate menu and the answers say it. */
export const ESTIMATE_LABELS: Readonly<Record<EstimateId, string>> = {
  statistics: 'Average and median',
  distribution: 'Distribution',
  trend: 'Trend line',
  forecast: 'Forecast',
  anomalies: 'Unusual values',
  'control-limits': 'Control limits',
  correlation: 'Correlation',
  spread: 'Standard deviation',
};

/** The minimum number of observations each method needs. See README "Estimates". */
export const MINIMUM_POINTS: Readonly<Record<EstimateId, number>> = {
  statistics: 2,
  distribution: 8,
  trend: 4,
  forecast: 6,
  anomalies: 8,
  'control-limits': 8,
  correlation: 6,
  spread: 3,
};

/** The figure a statistics question asked for, so the answer leads with it. */
export type StatisticFocus = 'mean' | 'median' | 'min' | 'max' | 'count';
/** For spread: the standard deviation, or the variance when that is what was asked. */
export type SpreadFocus = 'sd' | 'variance';

export interface EstimateRequest {
  method: EstimateId;
  measure: string;
  /** correlation: the second measure. */
  versus?: string;
  /**
   * The field whose values make the series or the population: a time field (one value per
   * period), or a category field (one value per group, at one observation). Omitted: the
   * view's time axis when the method needs one or the view has one, else its one group field.
   */
  along?: string;
  slice?: Slice;
  /** forecast: the period asked about, as a canonical key. Omitted: every period in the horizon. */
  target?: string;
  focus?: StatisticFocus | SpreadFocus;
  /**
   * forecast: a value of a version dimension to judge the projection against ("Budget"),
   * read from the data at the projected period. A verdict is given only when the whole range
   * lies on one side of it.
   */
  threshold?: { field: string; value: string; side: 'over' | 'under' };
}

/** Where one population or series runs. */
export interface EstimateAxis {
  field: string;
  label: string;
  kind: 'time' | 'category' | 'row';
  grain?: TimeGrain;
  /** Days between consecutive observations, for an evenly spaced day series (7 for weekly). */
  step?: number;
}

export interface EstimatePoint {
  key: string;
  value: DecimalString;
  sources: SourceRef[];
  /** True when the value adds several source rows (a month's total across regions). */
  aggregated: boolean;
}

/** Which observations went in, and which were left out and why. */
export interface EstimateInputs {
  axis: EstimateAxis;
  filters: Slice;
  points: EstimatePoint[];
  excluded: { key: string; reason: 'incomplete' | 'missing' }[];
  /**
   * declared: periods are declared on the axis and only complete ones are used.
   * undeclared: a time axis with no declaration: observations are taken as supplied.
   * not-applicable: a population of groups or rows.
   */
  completeness: 'declared' | 'undeclared' | 'not-applicable';
  /** When each value adds several rows: the field whose values are added, and how many there are. */
  adds?: { field: string; label: string; count: number };
}

/** One figure, with the value as Lens states it. */
export interface EstimateFigure {
  /** Stable within a result: "mean", "median", "slope", "r2", "forecast:2026-04", "lower:2026-04" … */
  id: string;
  /**
   * value     in the metric's unit
   * change    a difference in the metric's unit (a slope per period); percentage points for a rate
   * count     a whole number of observations
   * ratio     a unitless coefficient (r, R², z)
   */
  kind: 'value' | 'change' | 'count' | 'ratio';
  /** Exact for a statistic; for an estimate, already rounded to the precision it is stated at. */
  value: DecimalString;
  /** True when `value` is the exact figure. Every estimate figure is false: it is said with "about". */
  exact: boolean;
  /** The observation or period the figure is about, when it is about one. */
  key?: string;
}

/** A range with its level and how it was computed. */
export interface EstimateRange {
  lower: DecimalString;
  upper: DecimalString;
  /** 0.95 for a 95% range. */
  level: number;
  /** "Student's t with 10 degrees of freedom on the residual spread". */
  how: string;
}

interface EstimateResultBase {
  version: 1;
  status: 'ok';
  revision: number;
  method: EstimateId;
  kind: EstimateKind;
  request: EstimateRequest;
  metric: MetricRef;
  inputs: EstimateInputs;
  fields: Record<string, ResultField>;
  figures: EstimateFigure[];
  /** The method in a sentence: "Unweighted mean of the 4 Region values". */
  methodText: string;
  /** The formula, written out: "ŷ = a + b·t, t = 0 … 11". */
  formula?: string;
  /** How well the model fits, for estimates that fit one. */
  fit?: { r2: number; residualSd: DecimalString };
  /** The uncertainty, for estimates. */
  range?: EstimateRange;
  /** What has to hold for the estimate to mean anything. */
  assumptions: string[];
  /** Caveats in plain words: a rate averaged across groups is not the overall rate. */
  notes: string[];
}

export interface StatisticsResult extends EstimateResultBase {
  method: 'statistics';
  kind: 'statistic';
  count: number;
  sum: DecimalString;
  mean: { value: DecimalString; exact: boolean };
  median: DecimalString;
  min: { key: string; value: DecimalString };
  max: { key: string; value: DecimalString };
  /** Every value counts once, whatever the size of the group or period behind it. */
  weighting: 'unweighted';
  /** A declared rate averaged across groups: the mean is not the overall rate. */
  rateAcrossGroups: boolean;
  /** A balance averaged over time: an average balance. */
  averageBalance: boolean;
}

export interface DistributionBin {
  from: DecimalString;
  to: DecimalString;
  /** The last bin includes its upper edge; every other bin stops short of it. */
  closed: boolean;
  count: number;
  keys: string[];
}

export interface DistributionResult extends EstimateResultBase {
  method: 'distribution';
  kind: 'statistic';
  bins: DistributionBin[];
  rule: { name: 'Sturges'; count: number; width: DecimalString };
  median: DecimalString;
}

export interface TrendResult extends EstimateResultBase {
  method: 'trend';
  kind: 'estimate';
  /** Fitted change per period, rounded. */
  slope: DecimalString;
  /** Fitted values at each observation, rounded, for the chart and the table. */
  fitted: { key: string; value: DecimalString }[];
  r2: number;
  /** True when the slope's range lies wholly above or below zero. */
  directionEstablished: boolean;
  /** The unit one step stands for: "month", "week", "day", "observation". */
  per: string;
}

export interface ForecastPoint {
  key: string;
  step: number;
  value: DecimalString;
  lower: DecimalString;
  upper: DecimalString;
}

export interface ForecastResult extends EstimateResultBase {
  method: 'forecast';
  kind: 'estimate';
  model: 'linear' | 'moving-average';
  r2: number;
  points: ForecastPoint[];
  horizon: number;
  /** The period the question asked about, when it asked about one. */
  target?: string;
  /** Fitted values over the history (linear), for the chart. */
  fitted: { key: string; value: DecimalString }[];
  /** True when a lower bound below zero was raised to zero for a measure that is never negative. */
  floored: boolean;
  per: string;
  /**
   * The threshold asked about, read from the data at the projected period.
   *   over / under  the whole range lies on that side of it
   *   spans         the range includes it: no verdict
   *   missing       the data has no such value for that period: no verdict
   */
  threshold?: { field: string; label: string; value: string; key: string; amount?: DecimalString; verdict: 'over' | 'under' | 'spans' | 'missing' };
}

export interface FlaggedValue {
  key: string;
  value: DecimalString;
  /** The robust z-score, rounded to one decimal. */
  z: DecimalString;
  /** level: the value itself is unusual. change: the move from the observation before is. */
  basis: 'level' | 'change';
  direction: 'high' | 'low';
  /** For a change: the move from the observation before, exact. */
  change?: DecimalString;
}

export interface AnomaliesResult extends EstimateResultBase {
  method: 'anomalies';
  kind: 'estimate';
  median: DecimalString;
  /** Values in this band count as usual: robust z within ±3.5. */
  usual: { lower: DecimalString; upper: DecimalString };
  threshold: number;
  flagged: FlaggedValue[];
  /** How the spread was measured: the median absolute deviation, or the mean absolute deviation when half or more of the values are equal. */
  scale: 'mad' | 'meanad' | 'none';
}

export interface ControlLimitsResult extends EstimateResultBase {
  method: 'control-limits';
  kind: 'estimate';
  center: DecimalString;
  sigma: DecimalString;
  warning: { lower: DecimalString; upper: DecimalString };
  action: { lower: DecimalString; upper: DecimalString };
  outside: { key: string; value: DecimalString; zone: 'warning' | 'action'; side: 'above' | 'below' }[];
}

export interface CorrelationResult extends EstimateResultBase {
  method: 'correlation';
  kind: 'estimate';
  versus: MetricRef;
  r: DecimalString;
  strength: 'none' | 'weak' | 'moderate' | 'strong';
  direction: 'positive' | 'negative' | 'none';
  pairs: { key: string; x: DecimalString; y: DecimalString }[];
}

export interface SpreadResult extends EstimateResultBase {
  method: 'spread';
  kind: 'estimate';
  sd: DecimalString;
  variance: DecimalString;
  mean: DecimalString;
}

export type EstimateOk =
  | StatisticsResult | DistributionResult | TrendResult | ForecastResult | AnomaliesResult
  | ControlLimitsResult | CorrelationResult | SpreadResult;

export type EstimateIssueCode =
  | 'invalid-request'
  | 'not-allowed'
  | 'unknown-field'
  | 'no-measure'
  | 'snapshot'
  | 'too-few'
  | 'uneven'
  | 'missing-value'
  | 'needs-choice'
  | 'not-additive'
  | 'mixed-currency'
  | 'duplicate-row-key'
  | 'beyond-horizon'
  | 'already-observed'
  | 'no-pairs'
  | 'constant'
  | 'blocked';

/**
 * An estimate that could not be made, and why, in plain words.
 *   needs-input  the viewer can make a choice (one Region) and ask again
 *   ineligible   this data cannot support the method (a snapshot, too few periods)
 *   blocked      the data contradicts itself or cannot be trusted
 */
export interface EstimateIssue {
  version: 1;
  status: 'needs-input' | 'ineligible' | 'blocked';
  revision: number;
  method: EstimateId;
  kind: EstimateKind;
  request: EstimateRequest;
  code: EstimateIssueCode;
  message: string;
  hint?: string;
  /** For needs-input: the field to choose and its values, so the viewer can be offered them. */
  choice?: { field: string; label: string; values: string[] };
  metric?: MetricRef;
}

export type EstimateResult = EstimateOk | EstimateIssue;

/** One method and whether it can run on this view. */
export interface EstimateEligibility {
  id: EstimateId;
  kind: EstimateKind;
  label: string;
  eligible: boolean;
  code?: EstimateIssueCode;
  /** Why not, in plain language. */
  reason?: string;
  hint?: string;
  /** When eligible: the request behind the default question. */
  defaults?: EstimateRequest;
  /** When eligible: the default question, in words. */
  question?: string;
}

// ───────── Rendering ─────────

/** The data for the mini chart Lens draws in its own surfaces, never on the host's chart. */
export interface EstimateChart {
  kind: 'trend' | 'forecast' | 'control';
  measureLabel: string;
  labels: string[];
  actual: (number | null)[];
  /** The fitted line or the forecast, drawn dashed. */
  line: (number | null)[];
  lineLabel: string;
  /** The range, drawn as two dotted lines. */
  lower?: (number | null)[];
  upper?: (number | null)[];
  rangeLabel?: string;
  /** Horizontal limits (control limits). */
  limits?: { value: number; label: string; kind: 'center' | 'warning' | 'action' }[];
  numberPrefix?: string;
  numberSuffix?: string;
}

export interface RenderedEstimate {
  kind: EstimateKind;
  /** "Statistic" or "Estimate": shown beside every answer. */
  label: string;
  headline: string;
  sentences: { text: string; figures: string[] }[];
  /** Method, inputs, formula, fit, range, assumptions: label and value. */
  evidence: ScopeLine[];
  /** The arithmetic of a statistic, or the fitting of an estimate, step by step. */
  work: WorkStep[];
  /** The observations that went in (with fitted or forecast values where there are some). */
  table: EvidenceTable;
  /** Plain text to copy: the label, the sentences, the evidence and the notes. */
  brief: string;
  notes: string[];
  chart?: EstimateChart;
}
