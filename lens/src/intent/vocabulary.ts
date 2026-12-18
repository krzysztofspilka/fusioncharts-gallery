/**
 * The English the local parser knows. Everything is matched on whole lower-case tokens
 * (see text.ts), so there is no pattern here that could backtrack.
 */

const words = (list: string): ReadonlySet<string> => new Set(list.split(/\s+/).filter(Boolean));
const union = (...sets: ReadonlySet<string>[]): ReadonlySet<string> => new Set(sets.flatMap((set) => [...set]));
const phrases = (...list: string[]): readonly (readonly string[])[] => list.map((phrase) => phrase.split(' '));

// ───────── Function words ─────────

/**
 * Words that carry grammar, not content. A single one of them never names a field or a
 * value, and a noun phrase ends where one begins.
 */
export const STOP = words(`
  a an the this that these those it its is are was were be been being am
  do does did done has have had having will would can could should shall might must
  i me my we us our you your they them their he she his her
  and or but nor not no so if then than as at by for from in into of on onto off out over under
  to up down with without within about above below after before between during since until
  through per via across among around against along
  what which who whom whose when where why how
  all any both each every few many much more most less other some such only own same too very just
  also still even ever yet again there here now today overall
  please show tell give list display get find see let lets make
  vs versus one
`);

/** Verbs that end a noun phrase: "which region generated the most…". */
export const VERBS = words(`
  generate generates generated produce produces produced makes made bring brings brought
  earn earns earned sell sells sold post posts posted record records recorded report reports reported
  deliver delivers delivered perform performs performed lead leads led experience experiences experienced
  receive receives received handle handles handled log logs logged account accounts accounted
  represent represents represented take takes took got gets hold holds held carry carries carried
  come comes came go goes went look looks looked seem seems seemed happen happens happened
  need needs needed want wants wanted use uses used remain remains remained stay stays stayed
  end ends ended start starts started finish finished hit hits reach reaches reached
  exceed exceeds exceeded beat beats miss misses missed underperform underperforms underperformed
  outperform outperforms outperformed saw sees seen shows showed shown had contain contains contained
  performing selling win wins won gave give gives send sends sent spend spends spent pay pays paid
  buy buys bought build builds built run runs ran keep keeps kept cost costs put puts add adds added
  close closes closed ship ships shipped book books booked
`);

/**
 * Verbs that name a quantity of their own: units sold, staff hired, orders shipped. Asked
 * of a measure that is a level (stock on hand, headcount, backlog), they ask for something
 * the level is not.
 */
export const QUANTITY_VERBS = words(`
  sell sells sold selling ship ships shipped shipping buy buys bought buying hire hires hired hiring
  deliver delivers delivered receive receives received spend spends spent pay pays paid book books booked
  win wins won close closes closed opened resolve resolves resolved process processes processed
  produce produces produced return returns returned cancel cancels cancelled canceled refund refunds refunded
  churn churns churned convert converts converted consume consumes consumed
`);
/** "days of cover", "weeks of supply": how long a level lasts, which is not the level. */
export const COVERAGE_UNITS = words('days weeks months years hours');
/** "months of data", "days of history": a count of observations, not a metric. */
export const DATA_NOUNS = words('data history records observations values figures numbers results');
/** Words in a measure's name that mark it as a ratio or a rate. */
export const RATIO_NAME_WORDS = words('per rate ratio percent percentage pct average avg mean share yield');
/** Words in a measure's name that mark it as a level at a point in time. */
export const STOCK_NAME_WORDS = words('stock inventory backlog balance headcount hand outstanding');

/** Nouns too generic to be a requested breakdown: "which one", "what factors". */
export const GENERIC_NOUNS = words(`
  one ones thing things factor factors part parts item items group groups
  component components driver drivers piece pieces element elements value values number numbers
  figure figures metric metrics measure measures amount amounts level levels
  kind type sort time date extent else impact effect influence role reason reasons cause causes
  data result results answer way change changes difference performer performers
`);

/** Words of a field name that are too generic to stand for the field on their own. */
export const GENERIC_FIELD_WORDS = words(`
  name id type code key label no num number total sum count pct percent per of value amount
`);

/** A measure whose every name is one of these has no name of its own (a chart with no axis title). */
export const UNNAMED_MEASURE_WORDS = words('value values amount amounts count total number measure metric y data series');

/** Words skipped between a trigger and its noun: "which of the regions", "top 5 of our products". */
export const SLOT_FILLERS = words('of the our my all a an these those single individual specific particular');

/** Words that open a noun phrase without being part of what it names. */
export const DETERMINERS = words('the a an our my their your its this that these those all both any some each every');

/**
 * Prepositions whose object is a filter, a date or a counterpart. When that object matches
 * nothing in the view, the question asked for something the view does not have.
 */
export const PREPOSITIONS = words(
  'for in at on during since from between within versus vs against after before until till through than about',
);
/** Words that join the two sides of a comparison. */
export const PAIR_LINKS = words('vs versus and to than with against or compared');
/** Words that may sit beside a pair link without breaking it: "in Negotiation than in Verbal commit". */
export const PAIR_PADDING = words('the in for of a an');

// ───────── Filler ─────────

/** Politeness, hedges and pointers at the screen: never a qualifier. */
export const FILLER = words(`
  please thanks thank hey hi hello ok okay lens exactly precisely roughly approximately really actually
  currently basically simply quickly briefly far sure kindly quick simple general particular detail details
  numbers figures chart graph view dashboard table report picture screen right moment present
  example instance fact order terms absolute relative percent percentage pct points point dollars euros pounds
  usd eur gbp company business organization organisation everything everyone anything whole entire
  given respective actual current latest newest recent recorded reported observed raw final full complete
  available existing shown displayed plotted visible listed altogether combined together
  kpi kpis fyi asap going happening doing
`);
/** Adjectives of size: "high sell-through", "little stock". They qualify nothing; the noun after them is a metric. */
export const MAGNITUDE = words('high low little big small large strong weak good poor bad');
/** Requests to the tool itself, not about the data: "plot revenue", "can you check…". */
export const IMPERATIVES = words(`
  plot analyze analyse review check pull calculate compute print fetch load open visualize visualise draw
  examine inspect explore understand know help wondering curious
`);
/**
 * Words for "what happened" rather than names of metrics: "contributed most to the backlog",
 * "behind the shortfall". They stand for the movement of the measure in view.
 */
export const SITUATION = words(`
  backlog shortfall spike surge slump uptick downturn upturn overspend overrun slowdown slide bump
  loss losses deterioration recovery rebound turnaround performance situation story outcome dropoff falloff
  bounce lift boost reduction shrinkage contraction expansion volatility fluctuation fluctuations blip pattern
  problem issue
`);

// ───────── Calendar words ─────────

/** "en-US" month names: [short, long, …other spellings]. */
export const MONTH_FORMS: readonly (readonly string[])[] = [
  ['jan', 'january'], ['feb', 'february'], ['mar', 'march'], ['apr', 'april'], ['may', 'may'], ['jun', 'june'],
  ['jul', 'july'], ['aug', 'august'], ['sep', 'september', 'sept'], ['oct', 'october'], ['nov', 'november'],
  ['dec', 'december'],
];
export const MONTH_WORDS: ReadonlySet<string> = new Set(MONTH_FORMS.flat());
export const QUARTER_LABELS = words('q1 q2 q3 q4 h1 h2');
export const WEEKDAYS = words('monday tuesday wednesday thursday friday saturday sunday weekend weekday weekdays');

export type PeriodUnit = 'day' | 'week' | 'month' | 'quarter' | 'year' | 'period';

export const PERIOD_UNITS: ReadonlyMap<string, PeriodUnit> = new Map([
  ['day', 'day'], ['days', 'day'], ['daily', 'day'],
  ['week', 'week'], ['weeks', 'week'], ['weekly', 'week'],
  ['month', 'month'], ['months', 'month'], ['monthly', 'month'],
  ['quarter', 'quarter'], ['quarters', 'quarter'], ['quarterly', 'quarter'],
  ['year', 'year'], ['years', 'year'], ['yearly', 'year'], ['annual', 'year'],
  ['period', 'period'], ['periods', 'period'],
]);

/** "month over month", "month on month", "month to month", "month by month". */
export const PERIOD_LINKS = words('over on to by');
/** "the month before", "a month earlier". */
export const PERIOD_TAILS = words('before earlier prior');
/** "previous month", "prior period". */
export const PREVIOUS = words('previous prior preceding');
export const PERIOD_ABBREVIATIONS: ReadonlyMap<string, PeriodUnit> = new Map([
  ['mom', 'month'], ['dod', 'day'], ['qoq', 'quarter'], ['yoy', 'year'],
]);

// ───────── Numbers ─────────

export const NUMBER_WORDS: ReadonlyMap<string, number> = new Map(
  `one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen
   sixteen seventeen eighteen nineteen twenty`
    .split(/\s+/)
    .map((word, index) => [word, index + 1]),
);
export const MAX_LIMIT = 1000;

// ───────── Families ─────────

export const FORECAST = words(`
  forecast forecasts forecasted forecasting predict predicts predicted predicting prediction predictions
  projection projections projected extrapolate extrapolated extrapolation outlook whatll tomorrow future
`);
export const FORECAST_PHRASES = phrases(
  'what if', 'what will', 'what would', 'going to', 'happens if', 'happen if', 'expected to',
);
/** A forecast only next to something about the data: "will revenue grow", not "will you help". */
export const FUTURE = words('will wont');
/** "next month", "next quarter": always a projection, never a comparison. */
export const NEXT = 'next';

/** Analytical requests outside the four tools, with the name to use for each. */
export const OTHER_ANALYSIS: ReadonlyMap<string, string> = new Map([
  ...['average', 'averages', 'averaged', 'avg'].map((word): [string, string] => [word, 'Averages']),
  ...['median', 'medians'].map((word): [string, string] => [word, 'Medians']),
  ...['correlation', 'correlations', 'correlate', 'correlates', 'correlated'].map(
    (word): [string, string] => [word, 'Correlations'],
  ),
  ...['anomaly', 'anomalies', 'outlier', 'outliers', 'unusual'].map((word): [string, string] => [word, 'Anomaly checks']),
  ...['trend', 'trends', 'trending', 'seasonality', 'seasonal', 'regression'].map(
    (word): [string, string] => [word, 'Trend analyses'],
  ),
  ...['variance', 'deviation', 'percentile', 'percentiles', 'quartile', 'quartiles'].map(
    (word): [string, string] => [word, 'Distribution statistics'],
  ),
]);
/** "the mean", "mean of": the statistical sense only, not "what does this mean". */
export const MEAN_PHRASES = phrases('the mean', 'mean of', 'a mean');
/** "revenue over time": a request for the shape of a series. */
export const TREND_PHRASES = phrases('over time');

export const CAUSAL_PREPOSITIONS = phrases(
  'caused by', 'because of', 'due to', 'thanks to', 'result of', 'result from', 'resulted from',
  'results from', 'resulting from', 'driven by', 'attributable to', 'attributed to', 'explained by',
  'owing to', 'because',
);
export const CAUSE_VERBS = words('cause caused causes causing');
/** Counted as causal only in a question that opens with an auxiliary: "Did the promotion hurt revenue?". */
export const EFFECT_VERBS = words(`
  affect affected affecting impact impacted impacting hurt hurting help helped helping boost boosted
  influence influenced drive drove driving explain explains contribute contributed contributing
`);
export const EFFECT_PHRASES = phrases('lead to', 'led to', 'leads to', 'result in', 'resulted in', 'responsible for', 'to blame');
/**
 * Change verbs that take an object: "Did the redesign improve conversion?". With a subject
 * that is not the measure, the subject is a claimed cause.
 */
export const CHANGE_VERBS = words(`
  improve improved improves increase increased increases raise raised raises lift lifted lifts
  reduce reduced reduces lower lowered lowers decrease decreased decreases cut cuts grow grew grows
  shrink shrank shrinks double doubled halve halved change changed changes move moved moves
`);
export const AUXILIARIES = words('did does do is are was were has have had could can would might');
/** Dropped from the start of a factor: "a promotion" → "promotion". */
export const FACTOR_LEAD = words('a an the our their that this some any my your its');
/** Dropped from the end of a factor: "the promotion really" → "promotion". */
export const FACTOR_TRAIL = words(`
  a an the really actually possibly directly also just maybe perhaps likely potentially not
  in on at for from to during of and or main root primary real biggest only sole key major underlying
`);
/** A "factor" that names nothing: "what caused…", "did something cause…", "can you explain…". */
export const EMPTY_FACTORS = words(`
  what which who anything something it that this there whatever everything
  you we i they us anyone someone anybody somebody
`);

export const CONTRIBUTION = words(`
  contributed contribute contributes contributing contribution contributions contributor contributors
  drove drive drives driving driven driver drivers why breakdown breakdowns decompose decomposition
  explain explains explained attribute attributed attribution responsible behind
`);
export const CONTRIBUTION_PHRASES = phrases(
  'break down', 'breaks down', 'broken down', 'account for', 'accounts for', 'accounted for',
  'what caused', 'what causes', 'what is causing', 'whats causing', 'made up', 'makes up', 'how come',
);

export const RANK_DESC = words('most highest top largest biggest best greatest leading strongest longest');
export const RANK_ASC = words('lowest least bottom smallest worst fewest weakest lagging shortest cheapest');
export const RANK_NEUTRAL = words('rank ranks ranked ranking rankings sort sorted leaderboard split');
export const RANK_PHRASES = phrases('order by', 'ordered by');
/** After one of these, "by <noun>" names the measure to rank on, not a breakdown. */
export const RANK_BY_HEADS = words('rank ranks ranked ranking sort sorted order ordered top bottom');
/** Words that open a ranking: "rank regions…", "top products…". */
export const RANK_HEADS = words('rank ranking sort top bottom');
/** "most expensive", "least costly": the adjective completes the direction and names nothing. */
export const COST_ADJECTIVES = words('expensive costly');
/**
 * Superlatives whose direction depends on the measure: the fastest channel has the lowest
 * response time and the highest throughput. Lens does not guess.
 */
export const UNPOLARIZED = words(`
  fastest slowest quickest efficient inefficient productive effective healthiest unhealthiest riskiest safest
`);

/** Words that say a value moved. With a breakdown they make a contribution question. */
export const MOVEMENT = words(`
  change changed changes changing decline declined declines declining drop dropped drops dropping
  fall fell fallen falls falling increase increased increases increasing decrease decreased decreases
  decreasing grow grew grown grows growing growth rise rose risen rises rising improve improved improves
  improving improvement gain gained gains lose lost losing shrink shrank shrunk delta movement move moved shift
  shifted swing jump jumped dip dipped worsen worsened deteriorate deteriorated recover recovered
  happened
`);
/** Movement upward: a ranking by change puts the largest rise first. */
export const RISING = words(`
  rose rise risen rises rising grew grow grown grows growing growth increase increased increases increasing
  gain gained gains improve improved improves improving improvement jump jumped recover recovered up
`);
/** Movement downward: a ranking by change puts the largest fall first. */
export const FALLING = words(`
  fell fall fallen falls falling lost lose losing drop dropped drops dropping decline declined declines declining
  decrease decreased decreases decreasing shrink shrank shrunk dip dipped worsen worsened deteriorate deteriorated down
`);
/** "the smallest rise", "bottom 5 by growth": the other end of the same ranking. */
export const SMALLEST = words('least smallest lowest fewest bottom');
/** Movement words too common to count on their own: "is revenue up". */
export const WEAK_MOVEMENT = words('up down');
/** Words that set two observations side by side without saying anything moved. */
export const COMPARISON = words(`
  difference differences differ differs compare compared compares comparing comparison vs versus against
  higher lower better worse gap than
  longer shorter bigger smaller larger greater fewer faster slower cheaper pricier further farther ahead
`);
/** Openers that ask how something moved, counted only when the question names something. */
export const COMPARE_PHRASES = phrases('relative to', 'how is', 'how are', 'how did', 'how has', 'how have', 'how was');
/** "A behind B", "A than B", "Actual over Budget": the side after the word is the baseline. */
export const BASELINE_WORDS = words('than behind ahead over above under below beyond');
/** The side before the word is the larger one: a ranking by change puts rises first. */
export const OVER_WORDS = words('over above ahead beyond');
/** The side before the word is the smaller one: a ranking by change puts falls first. */
export const UNDER_WORDS = words('under below behind');

export const SUMMARY = words(`
  summarize summarise summarized summarised summarizing summary summaries overview range minimum maximum
  min max total totals sum count describe statistics stats recap
`);
export const SUMMARY_PHRASES = phrases('how many', 'how much');
export const SUMMARY_MIN = words('minimum min');
export const SUMMARY_MAX = words('maximum max');

/** "since February", "from February": the key is the starting point. */
export const FROM_WORDS = words('since from after');
/** "from A to B", "A through B": the first key comes before the second. */
export const DIRECTIONAL_LINKS = words('to through until till');

/** A total asked for by name. */
export const TOTAL_WORDS = words('total totals sum sums summed combined altogether');
export const TOTAL_PHRASES = phrases('in all', 'in total', 'all together', 'added up', 'add up', 'adds up');

// ───────── Operators Lens does not have ─────────

export const SHARE_WORDS = words('share shares proportion proportions fraction fractions');
export const SHARE_PHRASES = phrases('percentage of', 'percent of', 'pct of', 'portion of', 'part of the total');
export const SIGNIFICANCE_WORDS = words('significant significance significantly statistically');
export const SIGNIFICANCE_PHRASES = phrases('p value', 'confidence interval');
export const RATIO_WORDS = words('blended weighted ratio ratios');
export const RATE_HEADS = words('overall combined total aggregate blended');
export const RATE_WORDS = words('rate rates');
/** With a number after them these set a threshold: "above 90%", "over 60 minutes". */
export const THRESHOLD_WORDS = words('above below over under within exceed exceeds exceeded exceeding');
export const THRESHOLD_PHRASES = phrases('more than', 'less than', 'fewer than', 'greater than', 'at least', 'at most', 'up to');
export const TARGET_WORDS = words('target targets quota quotas goal goals threshold thresholds tolerance benchmark benchmarks');
/** "over budget", "against plan": a target only next to one of these. */
export const SOFT_TARGET_WORDS = words('budget plan');
export const TARGET_LEADS = words('over under above below within against on off hit hits met meet missed beat to vs versus from');
/** Every noun that can stand for a target, also as the name of a value ("Budget", "Plan", "Forecast"). */
export const TARGET_NOUNS = union(TARGET_WORDS, SOFT_TARGET_WORDS, words('forecast baseline limit'));
/** "beat quota", "missed plan", "hit the number": checking a value against a target. */
export const THRESHOLD_VERBS = words(`
  beat beats beating miss misses missed hit hits met meet meets exceed exceeds exceeded exceeding reach reaches reached
`);
export const THRESHOLD_VERB_PHRASES = phrases('fell short of', 'fall short of', 'falls short of', 'short of', 'in excess of');
/** "over budget", "below plan", "ahead of target", "behind forecast". */
export const TARGET_SIDES = words('over under above below within ahead behind beyond against');
/** "in percentage terms", "proportionally", "the largest percentage drop": by percentage rather than by size. */
export const PERCENT_ADVERBS = words('proportionally proportionately relatively percentagewise');
export const PERCENT_NOUNS = words('percent percentage pct');
export const PERCENT_PHRASES = phrases(
  'in percentage terms', 'in percent terms', 'in relative terms', 'in percentage', 'in percent', 'by percent', 'by percentage',
  'as a percentage', 'as a percent', 'percentage wise', 'percent wise', 'relative to',
);
/** "How many sign-ups per day?": one figure per period is an average. */
export const PER_WORDS = words('per a an each every');
export const SINGLE_PERIODS = words('day week month quarter year hour minute');
export const QUANTITY_HEADS = phrases('how many', 'how much', 'what is', 'what was', 'what are', 'what were');
/** "combined", "blended", "across all campaigns": one figure made out of every group's. */
export const COMBINE_WORDS = words('combined aggregate aggregated pooled altogether');
/** "at constant exchange rates", "in constant currency": figures restated at another rate. */
export const CONSTANT_RATE_PHRASES = phrases(
  'constant exchange', 'constant currency', 'constant fx', 'constant rate', 'constant rates', 'constant dollars',
  'at constant', 'fx adjusted', 'currency neutral', 'currency adjusted',
);
/** With one of these, "variance" is a difference against a plan, not the statistic. */
export const VARIANCE_CONTEXT = words('budget budgeted plan planned forecast actual actuals target prior');
/** "last 3 months", "past six weeks": a window of several periods. */
export const WINDOW_HEADS = words('last past previous prior first trailing rolling recent');
export const WINDOW_SPANS = words('few several couple');
export const ORDINALS = words('first second third fourth final');
export const WINDOW_WORDS = words('ytd mtd qtd rolling trailing cumulative onwards onward');
export const WINDOW_PHRASES = phrases(
  'year to date', 'month to date', 'quarter to date', 'week to date', 'to date', 'running total',
  'before and after', 'prior to', 'up until',
);
/** With a date after them these open or close a window: "after Oct 5", "through March". */
export const WINDOW_EDGES = words('before after until till through');
export const NEGATION_WORDS = words(`
  not excluding exclude excludes excluded except excepting without besides minus ignoring
  didnt doesnt dont isnt arent wasnt werent hasnt havent
`);
export const NEGATION_PHRASES = phrases('other than', 'apart from', 'aside from', 'leaving out', 'leave out', 'rather than');
/** Days and periods that depend on today's date. */
export const CLOCK_WORDS = words('yesterday tonight recently lately nowadays');
export const CLOCK_HEADS = words('this last coming');
export const CLOCK_TAIL = 'ago';

/** Every word that means something to the grammar. None of them is a requested breakdown. */
export const KEYWORDS = union(
  FORECAST, FUTURE, new Set(OTHER_ANALYSIS.keys()), CAUSE_VERBS, EFFECT_VERBS, CONTRIBUTION,
  RANK_DESC, RANK_ASC, RANK_NEUTRAL, RANK_BY_HEADS, MOVEMENT, WEAK_MOVEMENT, COMPARISON, SUMMARY,
  new Set(PERIOD_UNITS.keys()), new Set(PERIOD_ABBREVIATIONS.keys()), PREVIOUS, UNPOLARIZED, COST_ADJECTIVES,
  CHANGE_VERBS, TOTAL_WORDS, NEGATION_WORDS, CLOCK_WORDS, WEEKDAYS,
  words('next because due thanks owing attributable mean ago before earlier order ordered last past'),
);

// ───────── Messages ─────────

const CAN_DO = 'It can summarize, rank or compare the observed values, or break a change down by a declared grouping.';

/**
 * What-ifs: a change that has not happened. Forecasts themselves are labelled estimates now
 * (src/intent/estimates.ts binds them); what is left here is the hypothetical.
 */
export const FORECAST_MESSAGE =
  'What-ifs are not available: Lens works from the values that were observed and does not model a change that has not happened. ' +
  'It can project the pattern so far as a labelled estimate, or compare two observed values.';

export const SEASONAL_MESSAGE =
  'Seasonal patterns are not modelled: Lens fits a straight line or a recent average, never a season. ' +
  'It can show the trend line, or compare the same period across two years where the view has both.';

export const PERCENTILE_MESSAGE =
  'Percentiles are not available. Lens can give the median, the lowest and the highest, or show how the values are distributed.';

export const WHEN_MESSAGE =
  'Lens does not say when something will happen or when a line will be crossed. ' +
  'It can project the next periods of a series, labelled as an estimate, with their range.';

export const YEAR_OVER_YEAR_MESSAGE =
  'A year-over-year comparison needs the same period one year earlier, and this view does not have it. ' +
  'You can compare two observed periods instead.';

export const periodMismatchMessage = (unit: PeriodUnit, grain: string): string =>
  `Comparisons by ${unit} are not available here: this view is by ${grain}. ` +
  `You can compare two observed ${grain === 'observation time' ? 'values' : `${grain}s`} instead.`;

export const timeNounMessage = (unit: string, grain: string, periodGrain: string | null): string =>
  periodGrain
    ? `This view has one value per ${grain}, so Lens cannot say which ${unit} was highest or lowest. ` +
      `You can compare two ${periodGrain}s, or ask which ${grain} was highest.`
    : `This view has one value per ${grain}, so Lens cannot answer by ${unit}. ` +
      `You can ask which ${grain} was highest or lowest, or compare two ${grain}s.`;

export const SHARE_MESSAGE =
  'Shares of a total are not available. Lens can rank the groups by their values, ' +
  'or show how much each group contributed to a change where a complete split is declared.';

export const THRESHOLD_MESSAGE =
  'Lens does not check values against a threshold or a target. ' +
  'It can rank the values, so you can see which are above or below the line, or compare two of them.';

export const SIGNIFICANCE_MESSAGE =
  'Statistical significance is not available: Lens reports the measured difference and does not test it. ' +
  'You can compare two observed values.';

export const RATIO_MESSAGE =
  'Ratios and blended rates are not available: Lens reports each measure as the view has it, ' +
  'and does not divide one by another or combine rates. You can summarize, rank or compare a measure the view already has.';

export const WINDOW_MESSAGE =
  'Lens does not total or filter over a range of dates. ' +
  'It can summarize one period or all of them, or compare two periods.';

export const NEGATION_MESSAGE =
  'Lens cannot leave groups out or apply a negative condition ("not", "excluding", "without"). ' +
  'You can ask about one group at a time, or rank all of them.';

export const clockMessage = (phrase: string): string =>
  `Lens does not read the clock, so it cannot tell which dates "${phrase}" means. ` +
  'Name the dates or periods, or ask about "the previous month".';

export const PERCENT_RANK_MESSAGE =
  'Lens ranks groups by the size of each value or change, not by its percentage. ' +
  'You can compare one group at a time to see its change in percent.';

export const CONSTANT_RATE_MESSAGE =
  'Lens does not restate figures at another exchange rate: it reports the values in the currency the view has them in. ' +
  'You can compare two observed values as they are.';

/** The working form of an "over budget" question when the view holds both sides as values. */
export const targetPointer = (groups: string | null, verb: 'rose' | 'fell', baseline: string, other: string): string =>
  `This view has ${baseline} and ${other} side by side: ask ` +
  (groups ? `"Which ${groups} ${verb} the most from ${baseline} to ${other}?" or ` : '') +
  `"What is the difference between ${baseline} and ${other}?".`;

export const namePairMessage = (label: string, first: string, second: string): string =>
  `A variance sets two ${label} values side by side, and this view has more than two. ` +
  `Name both, for example "What is the difference between ${first} and ${second}?".`;

export const RANK_PERIODS_BY_CHANGE_MESSAGE =
  'Lens can rank groups by how much each one changed, but not periods. ' +
  'You can compare two periods, or ask which group rose or fell the most.';

export const severalValuesMessage = (label: string, first: string, second: string): string =>
  `Lens answers for one ${label} at a time, or for all of them together. ` +
  `You can compare ${first} with ${second}, or ask about each one separately.`;

export const rankAgainstMemberMessage = (plural: string, label: string, value: string): string =>
  `Lens cannot rank ${plural} against one of them. It can rank all of them, or compare ${value} with another ${label}.`;

export const countGroupsMessage = (plural: string): string =>
  `Lens does not count how many ${plural} a view has. It can rank them, which lists each one, or summarize a measure.`;

export const SEVERAL_MEASURES_MESSAGE =
  `Lens answers about one measure at a time. Ask about each measure separately. ${CAN_DO}`;
