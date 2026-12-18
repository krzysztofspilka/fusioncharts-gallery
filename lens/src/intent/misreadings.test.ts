/**
 * Natural questions that used to get a wrong or misleading response, from the example
 * library's author. Each view below mirrors the example the question was asked of.
 */
import { describe, expect, it } from 'vitest';
import type { Intent, Lexicon } from '../types';
import { buildLexicon, parseQuestion } from './index';
import { makeModel } from './__fixtures__/models';
import { readingOf } from './__fixtures__/phrases';

/** finance/october-spend-against-budget-by-department */
const spend = buildLexicon(makeModel([
  { name: 'dept_name', role: 'dimension', label: 'Department', values: ['Rooms', 'Rooms', 'IT', 'IT', 'Maintenance', 'Maintenance'] },
  { name: 'scenario', role: 'dimension', aliases: ['version'], values: ['Budget', 'Actual', 'Budget', 'Actual', 'Budget', 'Actual'] },
  { name: 'amount_usd', role: 'measure', label: 'Spend', aliases: ['expense', 'operating expense'], unit: 'USD', aggregation: 'sum', values: [1, 2, 3, 4, 5, 6] },
]));
/** finance/parks-budget-against-actual: a chart whose series are the scenarios. */
const parks = buildLexicon(makeModel([
  { name: 'category', role: 'dimension', label: 'Expense line', values: ['Utilities', 'Training', 'Utilities', 'Training'] },
  { name: 'series', role: 'dimension', label: 'Scenario', values: ['Budget', 'Budget', 'Actual', 'Actual'] },
  { name: 'value', role: 'measure', label: 'Expenditure', values: [1, 2, 3, 4] },
]));
/** marketing/paid-spend-by-channel: no budget in the view at all. */
const channels = buildLexicon(makeModel([
  { name: 'month', role: 'time', values: ['2026-09', '2026-10', '2026-09', '2026-10'] },
  { name: 'series', role: 'dimension', label: 'Channel', values: ['Paid search', 'Paid search', 'Display', 'Display'] },
  { name: 'value', role: 'measure', label: 'Paid media spend', aggregation: 'sum', values: [1, 2, 3, 4] },
]));
/** sales/q3-quota-attainment-by-rep */
const quota = buildLexicon(makeModel([
  { name: 'category', role: 'dimension', label: 'Rep', values: ['Okafor', 'Lindqvist', 'Novak', 'Haddad'] },
  { name: 'value', role: 'measure', label: 'Quota attainment', values: [1, 2, 3, 4] },
]));
/** supply-chain/stock-on-hand-by-location */
const stock = buildLexicon(makeModel([
  { name: 'as_of', role: 'time', format: 'YYYY-MM-DD', label: 'Count date', values: ['2026-11-20', '2026-11-27', '2026-11-20', '2026-11-27'] },
  { name: 'location_name', role: 'dimension', label: 'Location', values: ['Central warehouse', 'Central warehouse', 'Northgate store', 'Northgate store'] },
  {
    name: 'on_hand_qty', role: 'measure', label: 'Stock on hand', aliases: ['inventory', 'units on hand', 'stock'], unit: 'units',
    aggregation: 'balance', values: [1, 2, 3, 4],
  },
]));
/** supply-chain/units-shipped-by-warehouse: a flow, for contrast with the level above. */
const shipped = buildLexicon(makeModel([
  { name: 'date', role: 'time', format: 'YYYY-MM-DD', values: ['2026-12-01', '2026-12-02', '2026-12-01', '2026-12-02'] },
  { name: 'warehouse', role: 'dimension', values: ['Reno', 'Reno', 'Columbus', 'Columbus'] },
  { name: 'units_shipped', role: 'measure', unit: 'units', aggregation: 'sum', values: [1, 2, 3, 4] },
]));
/** marketing/cost-per-lead-by-campaign */
const campaigns = buildLexicon(makeModel([
  { name: 'campaign', role: 'dimension', values: ['Fibre search', 'Connected TV'] },
  { name: 'spend', role: 'measure', unit: 'USD', aggregation: 'sum', values: [1, 2] },
  { name: 'leads', role: 'measure', unit: 'leads', aggregation: 'sum', values: [1, 2] },
  { name: 'cost_per_lead', role: 'measure', aliases: ['CPL'], unit: 'USD', values: [1, 2] },
]));
/** product-growth/trial-conversion-by-plan: a declared rate. */
const trials = buildLexicon(makeModel([
  { name: 'month', role: 'time', values: ['2026-09', '2026-10', '2026-09', '2026-10'] },
  { name: 'plan', role: 'dimension', values: ['Starter', 'Starter', 'Team', 'Team'] },
  { name: 'conversion_rate', role: 'measure', unit: '%', values: [1, 2, 3, 4] },
]));
const days: string[] = [];
for (let day = 1; day <= 28; day += 1) days.push(`2026-02-${String(day).padStart(2, '0')}`);
for (let day = 1; day <= 31; day += 1) days.push(`2026-03-${String(day).padStart(2, '0')}`);
/** product-growth/daily-sign-ups-by-channel */
const signUps = buildLexicon(makeModel(
  [
    { name: 'date', role: 'time', format: 'YYYY-MM-DD', values: days },
    { name: 'channel', role: 'dimension', values: days.map((_, index) => (index % 2 === 0 ? 'Paid' : 'Organic')) },
    { name: 'sign_ups', role: 'measure', label: 'Sign-ups', aliases: ['registrations'], aggregation: 'sum', values: days.map((_, index) => index) },
  ],
  { periods: { field: 'date', grain: 'month', complete: ['2026-02', '2026-03'] } },
));
/** customer-operations/incidents-nearing-sla-by-queue */
const incidents = buildLexicon(makeModel([
  { name: 'obs_date', role: 'time', format: 'YYYY-MM-DD', label: 'Observation date', values: ['2026-11-23', '2026-11-30', '2026-11-23', '2026-11-30'] },
  { name: 'assignment_group', role: 'dimension', label: 'Queue', aliases: ['assignment group'], values: ['Network', 'Network', 'Crew apps', 'Crew apps'] },
  { name: 'nearing_sla', role: 'measure', label: 'Incidents nearing SLA', aliases: ['at-risk incidents', 'incidents at risk'], aggregation: 'balance', values: [1, 2, 3, 4] },
  { name: 'open_incidents', role: 'measure', label: 'Open incidents', aliases: ['backlog'], aggregation: 'balance', values: [1, 2, 3, 4] },
]));
/** supply-chain/cases-on-hand-by-storage-class */
const cases = buildLexicon(makeModel([
  { name: 'series', role: 'time', format: 'YYYY-MM-DD', values: ['2026-11-16', '2026-11-30', '2026-11-16', '2026-11-30'] },
  { name: 'category', role: 'dimension', label: 'Storage class', values: ['Ambient', 'Ambient', 'Cold chain', 'Cold chain'] },
  { name: 'value', role: 'measure', label: 'Cases on hand', values: [1, 2, 3, 4] },
]));

const THRESHOLD = /^Lens does not check values against a threshold or a target\./;

function read(text: string, lexicon: Lexicon): string {
  return readingOf(parseQuestion(text, lexicon), (message) => message);
}
function message(text: string, lexicon: Lexicon): string {
  const intent: Intent = parseQuestion(text, lexicon);
  expect(intent.kind, `${text} → ${JSON.stringify(intent)}`).toBe('unsupported');
  return intent.kind === 'unsupported' ? intent.message : '';
}

describe('1. a target that is also a value of the view is still a target', () => {
  it('refuses "over budget" and points at the form that works', () => {
    const text = message('Which departments are over budget?', spend);
    expect(text).toMatch(THRESHOLD);
    expect(text).toContain('ask "Which departments rose the most from Budget to Actual?" or "What is the difference between Budget and Actual?".');
    expect(message('Which departments are under budget?', spend)).toContain('"Which departments fell the most from Budget to Actual?"');
    expect(message('Which expense lines are over budget?', parks)).toContain('"Which expense lines rose the most from Budget to Actual?"');
    expect(message('Is spend over budget?', spend)).toMatch(/side by side: ask "What is the difference between Budget and Actual\?"\.$/);
  });

  it.each([
    'Which departments are over budget?', 'Which departments are under budget?', 'Which departments are above budget?',
    'Which departments are below Budget?', 'Which departments are ahead of budget?', 'Which departments are behind budget?',
    'Which departments are within budget?', 'Did IT beat budget?', 'Which departments are above plan?', 'Which departments are below target?',
  ])('%s', (text) => {
    expect(message(text, spend)).toMatch(THRESHOLD);
  });

  it('still refuses when the view has no such value', () => {
    expect(message('Which channels are over budget?', channels)).toMatch(/^Lens does not check values against a threshold or a target\. It can rank the values[^"]*$/);
  });

  it('leaves the value alone where it is not a target', () => {
    expect(read('What is the total budget?', spend)).toBe('summary slice={scenario:Budget} wantsTotal');
    expect(read('What is total actual spend?', spend)).toBe('summary measure=amount_usd slice={scenario:Actual} wantsTotal');
    expect(read('Which departments have the highest budget?', spend)).toBe('rank groupBy=dept_name slice={scenario:Budget} order=desc');
    expect(read('Which departments rose the most from Budget to Actual?', spend)).toBe(
      'rank groupBy=dept_name rankBy=change axis=scenario prior=Budget current=Actual order=desc',
    );
    expect(read('What is the difference in spend between Budget and Actual for IT?', spend)).toBe(
      'compare measure=amount_usd axis=scenario prior=Budget current=Actual slice={dept_name:IT}',
    );
  });
});

describe('2. a verb that checks a value against a target is a threshold question', () => {
  it.each([
    'Which reps beat quota?', 'Who missed quota?', 'Who hit quota?', 'Which reps met quota?', 'Which reps exceeded quota?',
    'Which reps fell short of quota?', 'Did Okafor hit quota?', 'Which reps met their target?', 'Which reps beat the plan?',
    'Which reps exceeded quota attainment?', 'Which reps hit 100?',
  ])('%s', (text) => {
    expect(message(text, quota)).toMatch(THRESHOLD);
  });

  it('leaves the same verbs alone where nothing is checked', () => {
    expect(read('Which reps have the highest quota attainment?', quota)).toBe('rank measure=value groupBy=category order=desc');
    expect(read('Which reps hit the highest quota attainment?', quota)).toBe('rank measure=value groupBy=category order=desc');
    expect(read('Summarize quota attainment', quota)).toBe('summary measure=value');
  });
});

describe('3. a metric the view does not have is reported wherever it stands', () => {
  it.each([
    ['How much did sell-through change?', 'compare unbound=["sell-through"]'],
    ['Which location sold the most units?', 'rank measure=on_hand_qty groupBy=location_name order=desc unbound=["sold"]'],
    ['How many units did Northgate store sell?', 'summary measure=on_hand_qty slice={location_name:Northgate store} unbound=["sell"]'],
    ['How many days of stock does Northgate store have left?', 'summary measure=on_hand_qty slice={location_name:Northgate store} unbound=["days of stock"]'],
    ['Which location hired the most?', 'rank groupBy=location_name order=desc unbound=["hired"]'],
    ['Which location shipped the most stock?', 'rank measure=on_hand_qty groupBy=location_name order=desc unbound=["shipped"]'],
  ] as const)('%s', (text, reading) => {
    expect(read(text, stock)).toBe(reading);
  });

  it('accepts the verb when it is the measure, or when the measure is not a level', () => {
    expect(read('Which warehouses shipped the most units on December 2?', shipped)).toBe(
      'rank measure=units_shipped groupBy=warehouse slice={date:2026-12-02} order=desc',
    );
    expect(read('How many units were shipped on December 2?', shipped)).toBe('summary measure=units_shipped slice={date:2026-12-02}');
    expect(read('Where did we spend the most in October?', channels)).toBe('rank measure=value slice={month:2026-10} order=desc');
    expect(read('Which campaign won the most leads?', campaigns)).toBe('rank measure=leads groupBy=campaign order=desc');
    expect(read('Which locations have the lowest stock on hand on Nov 27?', stock)).toBe(
      'rank measure=on_hand_qty groupBy=location_name slice={as_of:2026-11-27} order=asc',
    );
  });

  it('knows a level from the model, and otherwise from its name', () => {
    const fields = (aggregation?: 'sum'): Lexicon => buildLexicon(makeModel([
      { name: 'store', role: 'dimension', values: ['A', 'B'] },
      { name: 'inventory', role: 'measure', values: [1, 2], ...(aggregation ? { aggregation } : {}) },
    ]));
    // No declaration: "inventory" is a level by its name.
    expect(read('Which store sold the most inventory?', fields())).toBe('rank measure=inventory groupBy=store order=desc unbound=["sold"]');
    // Declared additive: the host says it is a flow, so the verb is taken as given.
    expect(read('Which store sold the most inventory?', fields('sum'))).toBe('rank measure=inventory groupBy=store order=desc');
  });
});

describe('4. "in percentage terms" is not dropped from a ranking', () => {
  it.each([
    'Which locations fell the most in percentage terms?', 'Which locations fell the most in percent?', 'Which locations fell the most by percent?',
    'Which locations fell the most proportionally?', 'Which locations fell the most relative to their size?', 'Which locations had the largest percentage drop?',
    'Which locations have the highest stock as a percentage?', 'top 5 locations by percent change in stock',
  ])('%s', (text) => {
    expect(message(text, stock)).toMatch(/^Lens ranks groups by the size of each value or change, not by its percentage\./);
  });

  it('leaves a comparison alone: it reports the change in percent anyway', () => {
    expect(read('How much did stock on hand change in percentage terms?', stock)).toBe('compare measure=on_hand_qty');
    expect(read('Which locations fell the most?', stock)).toBe('rank groupBy=location_name rankBy=change order=asc');
  });
});

describe('5. one figure for every group, of a ratio or a rate', () => {
  it.each([
    'What is the overall cost per lead across all campaigns?', 'What is the cost per lead across all campaigns?', 'What is the combined cost per lead?',
    'What is the blended cost per lead?', 'What is the aggregate CPL?', 'cost per lead for all campaigns altogether',
  ])('%s', (text) => {
    expect(message(text, campaigns)).toMatch(/^Ratios and blended rates are not available/);
  });

  it('refuses the same for a declared rate', () => {
    expect(message('What is the combined conversion rate?', trials)).toMatch(/^Ratios and blended rates/);
    expect(message('What is the conversion rate across all plans?', trials)).toMatch(/^Ratios and blended rates/);
  });

  it('leaves an additive measure, a per-group question and a plain "overall" alone', () => {
    expect(read('What is total spend across all campaigns?', campaigns)).toBe('summary measure=spend wantsTotal');
    expect(read('What is the combined spend?', campaigns)).toBe('summary measure=spend wantsTotal');
    expect(read('Which campaigns have the highest cost per lead?', campaigns)).toBe('rank measure=cost_per_lead groupBy=campaign order=desc');
    expect(read('Compare cost per lead across campaigns', campaigns)).toBe('rank measure=cost_per_lead groupBy=campaign');
    // The caller explains why no total is shown for a rate.
    expect(read('What is the overall conversion rate in October?', trials)).toBe('summary measure=conversion_rate slice={month:2026-10} wantsTotal');
    expect(read('What is the overall cost per lead?', campaigns)).toBe('summary measure=cost_per_lead wantsTotal');
  });
});

describe('6. a figure per period is an average', () => {
  it.each([
    'How many sign-ups per day in March?', 'How many sign-ups a day?', 'How many sign-ups each day in March?', 'How much did we get per week?',
    'What is the number of sign-ups per day?', 'What is the daily average of sign-ups?', 'How many sign-ups on average?',
  ])('%s', (text) => {
    // An average is a statistic now: labelled, with its method and population stated.
    expect(read(text, signUps)).toMatch(/^estimate:statistics focus=mean/);
  });

  it('keeps the month a per-day average is asked for', () => {
    expect(read('How many sign-ups per day in March?', signUps)).toBe('estimate:statistics focus=mean measure=sign_ups slice={date:2026-03} keys=2026-03');
  });

  it('leaves a total, a day and a breakdown alone', () => {
    expect(read('How many sign-ups in March?', signUps)).toBe('summary measure=sign_ups slice={date:2026-03}');
    expect(read('What were sign-ups on March 3?', signUps)).toBe('summary measure=sign_ups slice={date:2026-03-03}');
    expect(read('How many sign-ups per channel?', signUps)).toBe('rank measure=sign_ups groupBy=channel');
    expect(message('How many sign-ups a month ago?', signUps)).toMatch(/does not read the clock/);
  });
});

describe('7. the unbound report names the whole thing that is missing', () => {
  it('keeps a hyphenated word whole', () => {
    expect(read('Which locations have the highest sell-through?', stock)).toBe('rank groupBy=location_name order=desc unbound=["sell-through"]');
    expect(read('What is the run-out date for Northgate store?', stock)).toBe('summary slice={location_name:Northgate store} unbound=["run-out date"]');
    expect(read('How did sell-through change for Northgate store?', stock)).toBe('compare slice={location_name:Northgate store} unbound=["sell-through"]');
  });

  it('reports the noun in the metric position, not the adjective in front of another', () => {
    expect(read('Which products have high sell-through and little stock left?', stock)).toBe(
      'rank measure=on_hand_qty order=asc requestedBreakdown="product" unbound=["sell-through"]',
    );
    expect(read('Which locations have low stock?', stock)).toBe('rank measure=on_hand_qty groupBy=location_name order=asc');
    expect(read('Which locations have high stock and low turnover?', stock)).toBe(
      'rank measure=on_hand_qty groupBy=location_name order=desc unbound=["turnover"]',
    );
  });

  it('does not mistake a hyphenated name of the view for something missing', () => {
    expect(read('How many sign-ups in March?', signUps)).toBe('summary measure=sign_ups slice={date:2026-03}');
    expect(read('Which queues have the most at-risk incidents?', incidents)).toBe('rank measure=nearing_sla groupBy=assignment_group order=desc');
  });
});

describe('8. a word in front of a known noun that matches nothing is the unknown part', () => {
  it('reports the modifier, not an ambiguity', () => {
    expect(read('Which queues have the most breached incidents?', incidents)).toBe('rank groupBy=assignment_group order=desc unbound=["breached"]');
    expect(read('How many escalated incidents are there?', incidents)).toBe('summary unbound=["escalated"]');
    expect(read('Which queues have the most critical open incidents?', incidents)).toBe(
      'rank measure=open_incidents groupBy=assignment_group order=desc unbound=["critical"]',
    );
  });

  it('still asks which one when the noun stands alone, and binds a full name', () => {
    expect(read('Which queues have the most incidents?', incidents)).toBe(
      'rank groupBy=assignment_group order=desc ambiguous=["incidents": nearing_sla or open_incidents]',
    );
    expect(read('Which queues have the most open incidents?', incidents)).toBe('rank measure=open_incidents groupBy=assignment_group order=desc');
    expect(read('Which queues have the most incidents nearing SLA?', incidents)).toBe('rank measure=nearing_sla groupBy=assignment_group order=desc');
  });
});

describe('9. a finance variance is a difference, not the statistic', () => {
  it('refuses a restatement at another exchange rate in its own words', () => {
    for (const text of [
      'What is the variance at constant exchange rates?', 'What is the variance in constant currency?', 'spend at constant FX',
      'How much did spend change at constant rates?',
    ]) {
      expect(message(text, spend), text).toMatch(/^Lens does not restate figures at another exchange rate/);
    }
    // A projection is still a projection.
    expect(parseQuestion('What would the variance be at constant exchange rates?', spend)).toMatchObject({ kind: 'unsupported', category: 'forecast' });
  });

  it('reads a variance against a plan as the difference from the plan', () => {
    const pair = 'axis=scenario prior=Budget current=Actual';
    expect(read('What is the budget variance?', spend)).toBe(`compare ${pair}`);
    expect(read('What is the variance to budget for Rooms?', spend)).toBe(`compare ${pair} slice={dept_name:Rooms}`);
    expect(read('What is the actual variance?', spend)).toBe(`compare ${pair}`);
    expect(read('What is the spend variance?', spend)).toBe(`compare measure=amount_usd ${pair}`);
    expect(read('What is the variance between Budget and Actual?', spend)).toBe(`compare ${pair}`);
  });

  it('asks for both sides when the field has more than two', () => {
    const three = buildLexicon(makeModel([
      { name: 'scenario', role: 'dimension', values: ['Budget', 'Forecast', 'Actual'] },
      { name: 'amount_usd', role: 'measure', label: 'Spend', aggregation: 'sum', values: [1, 2, 3] },
    ]));
    expect(message('What is the budget variance?', three)).toBe(
      'A variance sets two scenario values side by side, and this view has more than two. Name both, for example "What is the difference between Budget and Forecast?".',
    );
    expect(read('What is the variance between Budget and Actual?', three)).toBe('compare axis=scenario prior=Budget current=Actual');
  });

  it('still reads a variance as the statistic where nothing is planned', () => {
    expect(read('What is the variance of stock on hand?', stock)).toBe('estimate:spread focus=variance measure=on_hand_qty');
  });
});

describe('10. how long a level lasts is a metric, not a count of days', () => {
  it.each([
    ['How many days of cover does Cold chain have?', 'summary slice={category:Cold chain} unbound=["days of cover"]'],
    ['How many weeks of supply are left?', 'summary unbound=["weeks of supply"]'],
    ['How many days of cases on hand are left for Ambient?', 'summary measure=value slice={category:Ambient} unbound=["days of cases on hand"]'],
    ['What is the days of cover for Cold chain?', 'summary slice={category:Cold chain} unbound=["days of cover"]'],
  ] as const)('%s', (text, reading) => {
    expect(read(text, cases)).toBe(reading);
  });

  it('still refuses a count of periods, and a projection', () => {
    expect(message('How many days of data do we have?', cases)).toMatch(/does not count how many days/);
    expect(message('How many days are there?', cases)).toMatch(/does not count how many days/);
    // "When will …" asks when a line is crossed, which a projection of values does not say.
    expect(parseQuestion('When will Cold chain run out?', cases)).toMatchObject({ kind: 'unsupported', category: 'forecast' });
    expect(message('When will Cold chain run out?', cases)).toMatch(/^Lens does not say when something will happen/);
  });
});

describe('11. one side set against the other', () => {
  const pair = 'axis=scenario prior=Budget current=Actual';

  it('reads both sides named as a comparison, with the plan as the baseline', () => {
    expect(read('How much is actual spend over budget?', spend)).toBe(`compare measure=amount_usd ${pair}`);
    expect(read('How much is actual spend under budget?', spend)).toBe(`compare measure=amount_usd ${pair}`);
    expect(read('Is actual spend above budget?', spend)).toBe(`compare measure=amount_usd ${pair}`);
    expect(read('What is the difference between Budget and Actual?', spend)).toBe(`compare ${pair}`);
    expect(read('How much is Actual over Budget for IT?', spend)).toBe(`compare ${pair} slice={dept_name:IT}`);
  });

  it('ranks the groups by the change from one side to the other', () => {
    const ranking = `rank measure=amount_usd groupBy=dept_name rankBy=change ${pair}`;
    expect(read('Which departments explain actual spend above budget?', spend)).toBe(`${ranking} order=desc`);
    expect(read('Which departments account for actual spend above budget?', spend)).toBe(`${ranking} order=desc`);
    expect(read('Which departments have actual spend above budget?', spend)).toBe(`${ranking} order=desc`);
    expect(read('Which departments have actual spend below budget?', spend)).toBe(`${ranking} order=asc`);
    expect(read('What explains actual spend above budget?', spend)).toBe(`rank measure=amount_usd rankBy=change ${pair} order=desc`);
    expect(read('Which expense lines explain actual expenditure above budget?', parks)).toBe(
      'rank measure=value groupBy=category rankBy=change axis=series prior=Budget current=Actual order=desc',
    );
  });

  it('leaves a contribution over periods, and a pair of the ranked field itself, as they were', () => {
    expect(read('Which channels explain the rise in paid media spend?', channels)).toBe('contribution measure=value groupBy=series');
    expect(read('Which queues account for the rise in open incidents?', incidents)).toBe('contribution measure=open_incidents groupBy=assignment_group');
    expect(message('Which departments explain the difference between Rooms and IT?', spend)).toMatch(/one department at a time/);
  });
});
