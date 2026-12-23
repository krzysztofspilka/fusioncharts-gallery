import type { ChartContent } from "@/lib/catalog/types";

export const realtimeContent: Record<string, ChartContent> = {
  "realtime-line": {
    description:
      "A real-time line chart plots a value that keeps arriving. New points are added on the right and older ones scroll off the left, so the chart always shows the latest window of activity. Data is pushed in through the feedData API, or loaded from a dataStreamURL in production. Use it to watch a metric as it happens; for history across weeks or years, a time series chart is the better fit.",
    bestFor: {
      intro: "Most useful when a value changes continuously and the reader needs to spot spikes or drift as they happen.",
      points: [
        "Data: one measure arriving every few seconds or minutes",
        "IT: requests per second on a live server",
        "Finance: a live price or rate feed",
        "IoT: sensor readings from equipment or buildings",
        "Operations: orders or transactions per minute on a control-room screen",
      ],
    },
  },
  "realtime-line-dual-axis": {
    description:
      "A real-time dual axis line chart streams two measures at once and gives each its own y-axis, so measures with different units or magnitudes stay readable. New points arrive on the right and older ones scroll off the left. It suits pairs of related measures, such as volume and a rate, whose relationship matters. For two measures on the same scale, a single-axis real-time line is simpler.",
    bestFor: {
      intro: "Useful when two live measures with different scales need to be watched together to see how one moves with the other.",
      points: [
        "Data: two live measures with different units or magnitudes",
        "IT: request volume against response time",
        "Energy: power load against outside temperature",
        "Manufacturing: throughput against defect rate",
        "Trading: traded volume against price",
      ],
    },
  },
  "realtime-area": {
    description:
      "A real-time area chart is a real-time line with the space under the line filled, which gives the live value more visual weight. New values are added on the right and older ones scroll off the left. The fill suits measures where volume or magnitude is the point, such as traffic or load. Use the line version when you only need to follow the shape of the trend.",
    bestFor: {
      intro: "Best for live measures where the size of the value, not just its direction, is what the reader is watching.",
      points: [
        "Data: one measure that is always positive, arriving at regular intervals",
        "Web: concurrent visitors on a site during a launch",
        "Network: bandwidth in use on a link",
        "Energy: live power consumption of a site",
        "Support: open chats or calls in a queue",
      ],
    },
  },
  "realtime-column": {
    description:
      "A real-time column chart adds a new column for each incoming value and scrolls older columns off the left. Because each interval gets its own bar, it reads as a series of discrete counts or totals rather than a continuous line. Use it when each reading stands alone, such as orders per minute. A real-time line is the better choice when the continuous shape matters.",
    bestFor: {
      intro: "Useful when each new reading is a count or total for its own interval and the reader compares one interval with the next.",
      points: [
        "Data: a count or total per interval, arriving continuously",
        "E-commerce: orders per minute during a sale",
        "IT: errors or failed logins per interval",
        "Manufacturing: units produced per minute",
        "Events: check-ins per five minutes at a venue",
      ],
    },
  },
  "realtime-stacked-area": {
    description:
      "A real-time stacked area chart streams several series at once and stacks them, so the top edge shows the live total and each band shows one component's share. New values arrive on the right and older ones scroll off the left. It answers how a live total is made up. If you need to compare components precisely, the baseline of a stacked chart makes that harder than separate lines.",
    bestFor: {
      intro: "Best for watching a live total together with the mix of components that make it up.",
      points: [
        "Data: several series that add up to a meaningful total, streaming together",
        "IT: traffic split by service or region",
        "Energy: power drawn by source or site",
        "Support: live queue split by channel",
        "Web: visitors by device or traffic source",
      ],
    },
  },
  "realtime-stacked-column": {
    description:
      "A real-time stacked column chart adds a new stacked column for each interval and scrolls older ones off the left. The height of each column is the total for that interval and the segments show its components. It suits discrete intervals where both the total and the mix matter. For a continuous view of the same data, use the stacked area version.",
    bestFor: {
      intro: "Useful when each interval has a total made of several parts, and the reader tracks both as time moves on.",
      points: [
        "Data: several series per interval that add up to a total",
        "E-commerce: orders per minute split by channel",
        "IT: requests per interval split by status code",
        "Manufacturing: units per interval split by line or quality grade",
        "Support: tickets opened per interval by priority",
      ],
    },
  },
  "realtime-angular-gauge": {
    description:
      "A real-time angular gauge shows one live value on a dial, with coloured bands marking safe and risky ranges. The needle moves as each new value arrives, through the feedData API or a dataStreamURL. It is built for a single metric that must be checked at a glance, where the position in a band matters more than the history. For history, use a real-time line.",
    bestFor: {
      intro: "Best for a single live metric where the reader needs to know right now whether it is in a safe range.",
      points: [
        "Data: one value that updates every few seconds, with a known range",
        "IT: live CPU or memory load against warning levels",
        "Manufacturing: machine pressure",
        "Energy: current power demand against capacity",
        "Support: current queue wait time against the service target",
      ],
    },
  },
  "realtime-linear-gauge": {
    description:
      "A real-time linear gauge places one live value on a horizontal track split into coloured bands. The pointer moves as new values arrive, through the feedData API or a dataStreamURL. It takes less height than a dial, so it fits dashboards with several live KPIs in a column. Choose it when the current position in a range is the point, not the trend.",
    bestFor: {
      intro: "Useful for live KPIs in a compact strip, especially when several need to line up on one dashboard.",
      points: [
        "Data: one value that updates continuously, on a fixed scale",
        "IT: bandwidth or disk usage across a set of servers",
        "Logistics: live fill level of loading bays or warehouses",
        "Energy: current load per feeder or site",
        "Operations: live utilisation per team or machine",
      ],
    },
  },
  "realtime-thermometer": {
    description:
      "A real-time thermometer shows one live value as a fill level in a vertical tube that rises and falls as new values arrive. It reads instantly as a level against a range, which makes it a natural fit for temperature and any metric that behaves like a quantity. Use it for a single live reading; use a real-time line when the history of the reading matters.",
    bestFor: {
      intro: "Best for a live reading that people already think of as a level, most obviously temperature.",
      points: [
        "Data: one value that updates continuously between a minimum and a maximum",
        "Facilities: room or server-room temperature",
        "Manufacturing: furnace temperature",
        "Healthcare: cold-chain storage temperature",
        "Agriculture: greenhouse or soil temperature",
      ],
    },
  },
  "realtime-bulb": {
    description:
      "A real-time bulb is a status light. It takes a live value and shows a colour for the range that value falls in, such as green for fine and red for a fault, with no scale or number to read. Use it where the only question is whether something is fine, and place several in a grid to give a status board across systems or sites.",
    bestFor: {
      intro: "Most useful for status boards, where many systems need a quick fine-or-not check and exact values are secondary.",
      points: [
        "Data: a live value that can be mapped to a few status ranges",
        "IT: service health by server or region",
        "Manufacturing: machine status across a production floor",
        "Operations: site or store status on a control-room wall",
        "Support: queue health against service targets",
      ],
    },
  },
  "realtime-cylinder": {
    description:
      "A real-time cylinder shows one live value as the fill level of a tank. The level rises and falls as new values arrive, through the feedData API or a dataStreamURL. It communicates how full something is, against a known capacity, more naturally than a dial. Use it for storage and capacity metrics; use a real-time line when the history of the level matters.",
    bestFor: {
      intro: "Best for capacity-style metrics where the reader wants to know how full something is right now.",
      points: [
        "Data: one value that updates continuously against a known capacity",
        "Logistics: fuel tank levels",
        "IT: storage or queue capacity in use",
        "Manufacturing: hopper or silo fill level",
        "Utilities: reservoir or buffer levels",
      ],
    },
  },
  "bar-chart-race": {
    description:
      "Bars grow, shrink and change places as the years go by. The large label shows the current year. It turns a long table of rankings into a short story.",
    bestFor: {
      intro: "Use it to show how leaders change over a long period.",
      points: [
        "Data: a value for each item and year",
        "Technology: popular programming languages",
        "Economics: largest economies",
        "Sports: titles by team",
        "Media: most-followed accounts",
      ],
    },
  },
  "animated-bubble-chart": {
    description:
      "Each bubble is one group, placed by two measures and sized by a third. Press play and the bubbles move from year to year. Groups that move together or break away are easy to spot.",
    bestFor: {
      intro: "Use it to tell a story about change with several measures.",
      points: [
        "Data: two measures, a size and a year",
        "Development: income and life expectancy",
        "Business: price, share and revenue",
        "Education: spending and results",
        "Energy: use, cost and emissions",
      ],
    },
  },
};
