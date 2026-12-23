import type { ChartContent } from "@/lib/catalog/types";

export const gaugesContent: Record<string, ChartContent> = {
  "angular-gauge": {
    description:
      "An angular gauge places a single value on a dial split into coloured bands, reading like a speedometer. At a glance you see not just the number but the band it falls in. This one shows the top speed of the fastest object ever built, a probe that flew closer to the Sun than any before it.",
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
      "A linear gauge places a single value on a horizontal track split into coloured bands, reading like a progress meter. It makes a compact tile for dashboards where vertical space is tight. Here the track measures the longest non-stop flight of any bird, made by a young bar-tailed godwit in 2022.",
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
      "A thermometer widget shows one value as a vertical fill against a range, so it reads at once. Because the tube shows only the current level, it suits one value at a time; use a bullet graph if you also need a target marker. Here it shows the hottest temperature at which life is known to grow, 122 °C.",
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
      "A bullet graph packs a single measure into one horizontal track: a slim bar reads against a target marker, both laid over bands that say what each stretch of the scale means. Designed as a space-saving replacement for gauges, it shows the number and its status at once. This one shows how much of the world's land is protected, against the goal of 30% by 2030.",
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
      "A vertical bullet graph is the upright version of the bullet graph. A slim bar shows the measure and a marker shows the target, over shaded bands that say what each stretch means. Choose it over the horizontal version when width is limited and several measures stand side by side. Here it shows the share of the ocean that is protected, against the same 30% goal.",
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
      "A horizontal LED gauge shows one value as a row of small segments, lit from left to right up to the current value, much like a signal meter. The segments are coloured by range, so each zone shows its status at once. This one shows the planetary Kp index during the storm of May 2024, when it reached the top of its scale.",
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
      "A vertical LED gauge shows one value as a column of small segments that light up from the bottom, like a level meter on a mixing desk. Segments are coloured by range, so each zone shows its status at once. Here the segments rise like a tide gauge, to the largest tidal range in the world. For a smooth fill rather than steps, use a thermometer or cylinder.",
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
      "A radial bar chart bends bars into concentric arcs, one ring per category. The length of each arc shows that category's value against a shared maximum, so the rings read like progress bars curled into a circle. Here each ring is the share of the longest day of 2026 with the Sun up, in four cities from the Arctic to the equator. Outer rings are longer than inner ones, so keep the number of rings low.",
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
      "A sparkline is a word-sized line chart with no axes or legend, just the shape of a trend, sized to sit inline beside a number. FusionCharts marks the key points with coloured anchors and prints their values, so a single tile shows where the series started and ended, plus its peak and trough. This one tracks the count of Iberian lynx in the wild from 2020 to 2025.",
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
      "A spark column is the bar-chart cousin of the sparkline: a row of tiny columns with no axes or legend, sized to sit inline. Each column shows one period's value, and FusionCharts colours the highest and lowest columns so peaks and troughs jump out. It suits counts where each period matters more than a smooth trend. This one counts orbital launch attempts each year from 2014 to 2025.",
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
      "A win/loss sparkline reduces a run of results to a row of identical marks: a win sits above the midline and a loss below it. It carries no size, only direction, which is the point when you only care who won. Here each mark is one Boat Race between Oxford and Cambridge, from Cambridge's side, with a small mark for the year without a race.",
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
  "multi-needle-gauge": {
    description:
      "A multi-needle gauge puts several values on the same dial. Needles of different width and colour set the values apart, and coloured bands show what each stretch of the scale means. Here the needles are the last two land speed records. The newer one, set in 1997, was the first faster than sound.",
    bestFor: {
      intro: "Use it for two or three related values that share one scale.",
      points: [
        "Data: two or three values on the same scale, plus bands",
        "Sales: this year, last year and the target",
        "Support: satisfaction now and a year ago",
        "IT: average and peak load",
        "HR: engagement for a team and the whole company",
      ],
    },
  },
  "pictogram": {
    description:
      "A pictogram repeats an icon and colors some of them to show a share. Four people out of forty feels more real than 10%, which makes this chart useful when the audience is not used to reading data. Here the coloured icons are the left-handed.",
    bestFor: {
      intro: "Use it for one simple message aimed at a general audience.",
      points: [
        "Data: one count out of a small round total",
        "Health: patients who respond to a treatment",
        "Transport: commuters who cycle",
        "Education: students who pass",
        "Charity: households that receive support",
      ],
    },
  },
  "clock": {
    description:
      "This clock is an angular gauge that runs a full circle with three needles. It keeps the time at the prime meridian in Greenwich, which the world has counted its time zones from since 1884. It also shows how to drive several needles and move them every second.",
    bestFor: {
      intro: "Use it on dashboards that show local time, or to learn what the gauge can do.",
      points: [
        "Data: the current time",
        "Offices: local time in several cities",
        "Operations: time on a wall display",
        "Events: a countdown to the start",
        "Learning: an example of gauge settings",
      ],
    },
  },
  "compass": {
    description:
      "This compass is an angular gauge that runs a full circle. The red needle points to the midsummer sunrise at Stonehenge, and the grey one to the midwinter sunset opposite it. The same chart could follow live data from a phone or a vehicle.",
    bestFor: {
      intro: "Use it to show one heading or wind direction.",
      points: [
        "Data: one angle from 0 to 360",
        "Marine: a boat heading",
        "Aviation: drone direction",
        "Weather: current wind direction",
        "Mobile: a phone sensor demo",
      ],
    },
  },
};
