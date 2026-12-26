import type { ChartContent } from "@/lib/catalog/types";

export const realtimeContent: Record<string, ChartContent> = {
  "realtime-line": {
    description:
      "A real-time line keeps drawing while you watch. New points come in on the right and old ones drop out, so you always see the latest stretch. Look for a jump or a slow drift out of the normal range. The example is the solar wind that blows past the Earth. The values here are simulated, but they move between 300 and 800 km/s, as the real wind does. In your own app you push new values in with feedData, or give the chart an address to ask. It forgets what has scrolled away. To look back over weeks, use a time series chart.",
    bestFor: {
      intro: "It answers what is happening right now, and whether it just changed.",
      points: [
        "IT: requests per second on a service",
        "Factories: pressure or heat in a machine",
        "Finance: a price during the trading day",
        "Hospitals: pulse of a patient",
        "Energy: load on the grid",
      ],
    },
  },
  "realtime-line-dual-axis": {
    description:
      "Two live values with a scale each, moving along together. It's useful when one explains the other, and the second axis keeps the smaller one from lying flat. The example replays the launch of Apollo 11, ten seconds of flight at a time. Altitude reads on the left and speed on the right. After about eight minutes the rocket hardly climbs any more, but it goes on gaining speed, because orbit is about going sideways fast. The key moments are measured, and the points between them are filled in with straight lines. If both values share a unit, a single axis is simpler and nobody can misread it.",
    bestFor: {
      intro: "It shows whether two live values move together.",
      points: [
        "IT: requests per second and response time",
        "Factories: speed of a motor and its temperature",
        "Energy: wind speed and power from a turbine",
        "Call centers: calls waiting and people on duty",
        "Sport: speed and heart rate of a rider",
      ],
    },
  },
  "realtime-area": {
    description:
      "Put a fill under a live line, and a flow looks like a flow. You feel it getting stronger or weaker. The example is the water going over Niagara Falls on a summer day, 15 minutes at a time. At 22:00 the area drops to half. That isn't nature. A treaty from 1950 lets the power stations take more water at night, when fewer visitors are looking. The levels are real and the small ripples are simulated. Start the axis at zero, or the fill misleads. If you only follow the shape, a line is calmer to watch for hours.",
    bestFor: {
      intro: "It shows how much of something is flowing at this moment.",
      points: [
        "IT: data through a network",
        "Water: flow through a pipe or a dam",
        "Web: people on the site right now",
        "Energy: solar output during the day",
        "Transport: cars per minute on a bridge",
      ],
    },
  },
  "realtime-column": {
    description:
      "Every few seconds a new column appears on the right and the oldest one drops off. Each column is a count for its own slice of time, and that is the difference from a line: nothing flows from one to the next. The example counts babies born in the world, five seconds to a column. About 21 is normal, since there are 4.2 births every second. The count in each column is simulated around that real rate. Watch it for a minute, and the number stops being a statistic. If the readings come so fast that single columns lose their meaning, switch to a real-time line.",
    bestFor: {
      intro: "It counts events as they happen, one interval at a time.",
      points: [
        "E-commerce: orders per minute",
        "IT: errors every ten seconds",
        "Call centers: calls per five minutes",
        "Factories: units finished per minute",
        "Social media: mentions per minute",
      ],
    },
  },
  "realtime-stacked-area": {
    description:
      "Several live streams on top of each other. The top edge is the total and each band is one stream, so you see at once whether the total changed or only the mix. The example shows that nicely. The Niagara River carries about 6,000 m³ of water a second, and that barely changes through the day. But at 22:00 the band for the falls shrinks to half, and the two bands for the power stations take over what it loses. Only the lowest band has a flat base to read from, so put the critical one there. To compare the bands with each other, use separate live lines.",
    bestFor: {
      intro: "It answers what a live total is made of, and what shifts inside it.",
      points: [
        "Energy: power by source on the grid",
        "IT: traffic by service",
        "Web: visitors by device right now",
        "Factories: output by production line",
        "Call centers: calls in progress by subject",
      ],
    },
  },
  "realtime-stacked-column": {
    description:
      "Each new column brings a total and shows what it is made of. The older ones move left and disappear. The example counts births by region, one column every five seconds. Out of about 21 births, ten or so are in Asia and seven in Africa, and the rest of the world shares three. The counts jump around from column to column, as real counts do, but they are simulated around the true rates. Keep it to three or four parts, because nobody can study a column that is about to leave. When the total alone is what you watch, plain real-time columns are quieter.",
    bestFor: {
      intro: "It shows how many just arrived, and of which kind.",
      points: [
        "E-commerce: orders per minute by channel",
        "IT: log messages by severity",
        "Support: new tickets per hour by priority",
        "Factories: good and rejected parts per minute",
        "Payments: card and app payments per minute",
      ],
    },
  },
  "realtime-angular-gauge": {
    description:
      "A dial whose needle moves with the data. You check it the way you check your speed in a car: a short look, and you know the zone. The example replays Usain Bolt's world record of 9.58 seconds, one stretch of ten meters each second. The needle swings up to 44.4 km/h between 60 and 70 meters, and then it slips back a little. Even he slowed down before the line. The speeds are averages over each stretch, from laser timing. The needle shows only now. If someone will ask how it got there, put a small real-time line next to it.",
    bestFor: {
      intro: "It tells you if a live value is in the safe zone at this second.",
      points: [
        "Factories: revolutions of a motor",
        "IT: processor load of a server",
        "Energy: power drawn by a factory hall",
        "Vehicles: speed or battery level",
        "Call centers: average waiting time now",
      ],
    },
  },
  "realtime-linear-gauge": {
    description:
      "A pointer travels along a colored ruler as new values come in. It needs less height than a dial, so you can fit a column of them on one screen. This one waits for the geyser Old Faithful. The pointer moves on by a minute every second, and the bands say how close the next eruption is. The colored window follows the official forecast: 94 minutes, give or take ten. When it erupts, the pointer jumps back to zero. The moment itself is simulated. It gives a position and no history, so for trends use a real-time line.",
    bestFor: {
      intro: "It shows how close a live value is to a limit or a deadline.",
      points: [
        "Manufacturing: hours since the last service",
        "Projects: minutes until the build is done",
        "Buildings: number of people against the limit",
        "Energy: charge of an electric car",
        "Logistics: load on a scale",
      ],
    },
  },
  "realtime-thermometer": {
    description:
      "The tube fills and empties as the readings come in. For temperature there is nothing more natural, and nobody needs a legend. The example takes you to Mars. At Gale crater the air warms up to about 0 °C in the early afternoon and falls to about −70 °C before dawn. Here a whole Martian day passes in 48 seconds, as a smooth wave that simplifies the real curve. A thermometer shows how things are, not where they are heading. For a freezer that must not warm up overnight, add a line chart, so somebody can see when it started.",
    bestFor: {
      intro: "It shows a temperature, or anything else that rises in a tube, as it is now.",
      points: [
        "Cold chain: a freezer or a truck",
        "Factories: an oven or a cooling tank",
        "Buildings: a server room",
        "Agriculture: a greenhouse",
        "Labs: an incubator",
      ],
    },
  },
  "realtime-bulb": {
    description:
      "A bulb is the simplest display there is. It has one light, and its color says whether things are fine. There's no scale to read, and that is what you want when you have fifty of them on a wall. The example is a northern lights alert. The Kp index says how disturbed the Earth's magnetic field is. At 5 or more it counts as a storm, and people far from the poles may see the sky glow. The value here moves at random every second. Color alone isn't enough for everyone, so write the status inside too. When people ask \"how bad?\", use a gauge.",
    bestFor: {
      intro: "It answers one question with a color: is it all right?",
      points: [
        "IT: is the service up?",
        "Factories: is the machine running?",
        "Buildings: is the door closed?",
        "Healthcare: is the reading in the normal range?",
        "Logistics: is the shipment on time?",
      ],
    },
  },
  "realtime-cylinder": {
    description:
      "The level in this glass goes up and down with your data. It's the picture people already have in mind for tanks and stocks, so they understand it without thinking. The example is the tide at Burntcoat Head in Canada, which has the highest tides in the world. In a little over six hours the water climbs 14.5 m and then drains away again. Here that takes under half a minute, and a smooth wave stands in for the real tide. The height of the glass must mean something, such as the capacity. If the level can go below zero, or if its history matters, use a line.",
    bestFor: {
      intro: "It shows how full something is at the moment.",
      points: [
        "Fuel: a tank at a station",
        "Water: a reservoir or a boiler",
        "Warehousing: a silo or a bin",
        "IT: a disk filling up",
        "Agriculture: milk in a cooling tank",
      ],
    },
  },
  "bar-chart-race": {
    description:
      "A ranking that moves. The bars grow and swap places from year to year, and the big number in the corner tells you when you are. It turns a dry table into a story people watch to the end. This one follows solar power in eight countries. In 2014 Germany is ahead. A year later China and the United States have both passed it, and by 2024 China makes 839 TWh, more than the other seven together. A race is for telling a story, not for looking things up. Nobody can compare two years while everything moves. For that, draw the same data as a line chart.",
    bestFor: {
      intro: "It tells how the order changed over the years, to people who watch rather than study.",
      points: [
        "Marketing: a clip on the history of your market",
        "Education: the largest cities through the centuries",
        "Media: the most used apps year by year",
        "Sales: products by revenue since the launch",
        "Sport: all-time top scorers, season by season",
      ],
    },
  },
  "animated-bubble-chart": {
    description:
      "Press play, and the bubbles start to travel. Each one sits at the crossing of two measures, its size is a third, and time does the rest. You follow one bubble and see the path it takes. The example shows four comets and Pluto. Watch Hale–Bopp, the big one. It falls toward the Sun faster and faster. Then it swings around and flies off, slower with every year. Pluto hardly moves. People remember such a film, but they can't quote numbers from it. When they need to, freeze a few years and put them side by side, or draw the path as a connected scatter plot.",
    bestFor: {
      intro: "It shows how several things move in two directions at once over time.",
      points: [
        "Public health: countries by income and life expectancy",
        "Finance: funds by risk and return over the years",
        "Retail: products by price and sales during a season",
        "HR: teams by size and satisfaction since the merger",
        "Education: schools by size and results over ten years",
      ],
    },
  },
};
