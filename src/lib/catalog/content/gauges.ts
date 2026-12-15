import type { ChartContent } from "@/lib/catalog/types";

export const gaugesContent: Record<string, ChartContent> = {
  "angular-gauge": {
    description:
      "An angular gauge places a single value on a dial split into coloured bands, reading like a speedometer. Purpose-built for one KPI measured against thresholds — at a glance you see not just the number but whether it's in a safe band.",
    bestFor: {
      intro: "Best when one number matters most and the reader needs to see at once whether it sits in a healthy range.",
      points: [
        "Data: a single value with a known range and threshold bands",
        "Operations: server load against safe limits",
        "Customer support: CSAT or first-response time against service targets",
        "Sales: quota attainment for a rep or a team",
        "Manufacturing: machine temperature or pressure against safe operating ranges",
      ],
    },
  },
  "linear-gauge": {
    description:
      "A linear gauge places a single value on a horizontal track split into coloured bands, reading like a progress meter. A compact KPI tile for dashboards where vertical space is tight.",
    bestFor: {
      intro: "Suits dashboards where a KPI has to fit a narrow strip but still show its status against thresholds.",
      points: [
        "Data: one value on a fixed scale with coloured threshold ranges",
        "Finance: budget consumed against spending limits",
        "IT: disk usage in a compact tile",
        "Sales: quota progress in a table row or sidebar card",
        "Logistics: warehouse capacity used at each site",
      ],
    },
  },
  "thermometer": {
    description:
      "A thermometer widget shows one value as a vertical fill against a range — instantly readable for any 0-to-target metric, such as utilisation. Because the tube shows only the current level, it suits one value at a time; use a bullet graph if you also need a target marker.",
    bestFor: {
      intro: "Works when a metric is naturally read as a level that fills towards a goal, such as temperature or progress.",
      points: [
        "Data: one value between a minimum and a maximum",
        "Fundraising: money raised towards a campaign goal",
        "Facilities: room or equipment temperature readings",
        "Sales: attainment against the quarterly target",
        "Operations: utilisation of a team",
      ],
    },
  },
  "bullet-graph": {
    description:
      "A bullet graph packs a single KPI into one horizontal track: a slim measure bar reads against a target marker, both laid over qualitative bands from poor to good, so a reader sees the number and its status at once. Designed as a space-efficient replacement for dashboard gauges, it suits a metric such as quota attainment, where vertical space is tight and a single row must show the result against its target.",
    bestFor: {
      intro: "Best for comparing actual performance with a target across several KPIs in a small space, in place of gauges or progress bars.",
      points: [
        "Data: one measure with a target and two or three qualitative ranges",
        "Sales: quota attainment by rep or region",
        "Finance: budget versus actual by cost centre",
        "Support: SLA attainment against agreed targets",
        "Dashboards: stacked KPI rows that share one scale",
      ],
    },
  },
  "vertical-bullet": {
    description:
      "A vertical bullet graph is the upright version of the bullet graph. A slim bar shows the measure and a marker shows the target. Shaded bands behind them show qualitative ranges from poor to good. Each KPI takes one column, so the reader sees the value and its target together. Choose it over the horizontal version when width is limited and several KPIs need to stand side by side.",
    bestFor: {
      intro: "Useful when several KPIs must sit side by side and there is more height than width to spare.",
      points: [
        "Data: a few measures, each with a target and quality bands",
        "Sales: monthly revenue against goal in a row of KPI tiles",
        "Operations: output versus plan for each production line",
        "Finance: spend against budget by department",
        "Customer success: renewal rate against target by segment",
      ],
    },
  },
  "horizontal-led": {
    description:
      "A horizontal LED gauge shows one value as a row of small segments, lit from left to right up to the current value, much like a signal meter. The segments are colour-coded by range, so each zone shows status at once. It is quicker to read than a number and more compact than a dial. If a target marker matters, use a bullet graph instead.",
    bestFor: {
      intro: "Best for monitoring screens where a single level has to be read from across a room.",
      points: [
        "Data: one value on a fixed scale with colour-coded ranges",
        "IT: CPU load in a monitoring panel",
        "Audio and media: signal or volume level meters",
        "Manufacturing: line speed or machine load on a control screen",
        "Energy: power draw against available capacity",
      ],
    },
  },
  "vertical-led": {
    description:
      "A vertical LED gauge shows one value as a column of small segments that light up from the bottom, like a level meter on a mixing desk. Segments are colour-coded by range, so each zone shows status at once. It suits narrow spaces and fill-level metrics. For a smooth fill rather than discrete steps, use a thermometer or cylinder.",
    bestFor: {
      intro: "Useful for level-style metrics in narrow spaces, where the reader wants status first and the exact figure second.",
      points: [
        "Data: one value on a fixed scale with colour-coded ranges",
        "Energy: battery charge or grid load",
        "Logistics: stock or tank level at a site",
        "Audio and media: peak level meters",
        "Operations: queue depth on a team wallboard",
      ],
    },
  },
  "radial-bar": {
    description:
      "A radial bar chart bends bars into concentric arcs, one ring per category. The length of each arc shows that category's value against a shared maximum, so the rings read like progress bars curled into a circle. It is compact for a small set of categories. Outer rings are physically longer than inner ones, so keep the number of rings low and rely on the labels.",
    bestFor: {
      intro: "Useful for showing progress towards a goal for a handful of categories in a compact, circular layout.",
      points: [
        "Data: a few categories, each measured against a shared maximum",
        "Fitness: goals completed per activity",
        "HR: training completion by department",
        "Sales: quota attainment by product line",
        "Project management: percent complete per workstream",
      ],
    },
  },
  "sparkline": {
    description:
      "A sparkline is a word-sized line chart with no axes or legend — just the shape of a trend, sized to sit inline beside a number. FusionCharts marks the key points with coloured anchors and prints their values, so a single tile shows where the metric started and ended, plus its peak and trough. Ideal for dashboards and tables that pack one trend per row, where a full chart would be overkill.",
    bestFor: {
      intro: "Best where many trends must be scanned together, each squeezed beside a figure in a table or KPI tile.",
      points: [
        "Data: a short ordered series, one per row or tile",
        "Finance: share price or revenue trend beside the latest figure",
        "Marketing: daily traffic per campaign in a results table",
        "Support: ticket volume per team over recent weeks",
        "Executive dashboards: trend context under each headline KPI",
      ],
    },
  },
  "spark-column": {
    description:
      "A spark column is the bar-chart cousin of the sparkline: a row of tiny columns with no axes or legend, sized to sit inline beside a metric. Each column encodes one period's value, and FusionCharts auto-highlights the single highest and lowest columns in distinct colours so peaks and troughs jump out without reading any numbers. It suits discrete, count-like series, such as weekly signups, where individual periods matter more than a continuous trend line.",
    bestFor: {
      intro: "Suits short series of discrete period counts, where each period matters more than the overall trend line.",
      points: [
        "Data: a short series of counts or totals per period",
        "Retail: daily orders per store",
        "Marketing: weekly signups per campaign",
        "Contact centre: calls per hour across a shift",
        "Manufacturing: units produced per shift",
      ],
    },
  },
  "win-loss": {
    description:
      "A win/loss sparkline reduces a sequence of binary (or ternary) outcomes to a row of identical up/down ticks: a win sits above the midline and a loss below it. A tie sits on the midline, and each outcome has its own colour. It carries no magnitude — only direction — which is exactly the point when you only care whether each period met its goal. The classic use is a weekly target tracker, where a row of ticks tells you the streak far faster than a table of pass/fail.",
    bestFor: {
      intro: "Best when each period either met its goal or did not, and the streak matters more than the size of the result.",
      points: [
        "Data: a sequence of outcomes, one per period, each outcome a win or a loss",
        "Sales: weeks in which the team hit its target",
        "Sport: match results across a season",
        "Engineering: builds or releases that passed or failed",
        "Support: days the SLA was met",
      ],
    },
  },
};
