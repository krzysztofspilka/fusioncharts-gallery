import type { ChartContent } from "@/lib/catalog/types";

export const gaugesContent: Record<string, ChartContent> = {
  "angular-gauge": {
    description:
      "You know this one from the car: a needle on a dial with a few colored bands. It shows one number and tells you at once whether that number is fine. Look at the band first and at the exact value second. This dial shows the fastest object ever built, the Parker Solar Probe, at 192.2 km/s. The blue band ends at 68.6, which was the record until 2018, so you see how far the old one was left behind. A gauge takes a lot of space for a single number and has no memory. If people ask how the value got there, give them a line chart.",
    bestFor: {
      intro: "It answers whether one number is in a good or a bad range right now.",
      points: [
        "Factories: pressure or speed of a machine",
        "IT: load of a server",
        "Sales: percent of the target reached this month",
        "Call centers: calls waiting",
        "Energy: power drawn by a building",
      ],
    },
  },
  "linear-gauge": {
    description:
      "A linear gauge is a ruler with a pointer. The colored stretches say what each part of the scale means, and the pointer shows where you are. It needs little height, so you can stack several of them, one per measure. The example is about a bird. In 2022 a bar-tailed godwit, five months old, flew 13,560 km from Alaska to Tasmania without a stop. The first band ends at 11,500 km, the previous record, and the second shows what this bird added. Keep the bands to three or four. To compare the value with one clear target, a bullet graph is even more compact.",
    bestFor: {
      intro: "It shows how far along a scale you are, in a single line of the screen.",
      points: [
        "Projects: budget used so far",
        "Fitness: steps of the day against the goal",
        "Logistics: load of a truck",
        "IT: storage used on a server",
        "Education: points earned in a course",
      ],
    },
  },
  "thermometer": {
    description:
      "Everybody can read a thermometer, and that is the reason to use one. The fuller the tube, the higher the value. People think of heat, or of a goal they are filling up. This one shows the highest temperature at which life is known to grow: 122 °C, for a microbe from a deep-sea vent. The mark sits well above boiling water, which makes the point better than the number alone. A thermometer is for one value. To compare several places use columns, and to see the day's ups and downs use a line.",
    bestFor: {
      intro: "It answers how warm it is, or how full the pot is, without a word of explanation.",
      points: [
        "Cold chain: temperature in a truck or a fridge",
        "Charity: money raised toward the goal",
        "Factories: heat of an oven",
        "Buildings: temperature of a server room",
        "Events: tickets sold so far",
      ],
    },
  },
  "bullet-graph": {
    description:
      "A bullet graph fits a result and its target into one thin strip. The dark bar is where you are and the short line is where you want to be. The shaded zones behind say how good that is. The example shows how much of the world's land is protected: 18.7%, against a goal of 30% by 2030. The bar has just passed into the second zone, which means the old goal of 17% is met and the new one is still far off. Several of them under each other make a good dashboard. For people who have never seen one, a gauge is easier.",
    bestFor: {
      intro: "It shows whether you have reached your target, and how far off you are.",
      points: [
        "Sales: revenue against quota for each region",
        "Finance: costs against the budget",
        "Support: share answered in time against the promise",
        "Manufacturing: output against the plan",
        "HR: hires made against the plan",
      ],
    },
  },
  "vertical-bullet": {
    description:
      "The bullet graph again, standing up. It takes little width, so you can put five or six next to each other. The bar climbs toward a short line, the target, and the zones behind it say how good the level is. Here the bar is the share of the ocean that is protected. It stands at 10%, just touching the edge of the first zone. That edge is the goal the world had set for 2020, reached six years late. The new target, 30%, is still a long way up. If the names of your measures are long, the horizontal version gives them more room.",
    bestFor: {
      intro: "It compares a few measures with their targets where space is narrow.",
      points: [
        "Sales: one bar for each rep, against quota",
        "Manufacturing: output of each line against the plan",
        "Energy: use of each building against its limit",
        "Fitness: each day of the week against the goal",
        "Finance: spend of each team against budget",
      ],
    },
  },
  "horizontal-led": {
    description:
      "Picture the level meter on a stereo. Small segments light up from left to right, and their color changes as the value climbs. You notice the color before you read the number, which is what you want on a screen across the room. The example shows the magnetic storm of May 2024. Every segment is lit, up to 9, because that is where the scale ends. The last time that happened was in October 2003. The steps hide small changes, so don't use it when a tenth matters. A pointer on a linear gauge does that better.",
    bestFor: {
      intro: "It shows from across the room whether a level is calm or critical.",
      points: [
        "Studios: loudness of a signal",
        "Telecom: strength of a connection",
        "IT: load of a server on a wall screen",
        "Weather: level of a storm warning",
        "Factories: vibration of a machine",
      ],
    },
  },
  "vertical-led": {
    description:
      "Imagine a column of small lights that fill up from the bottom. It suits anything that rises, like water in a tank. The example makes the segments climb like the sea at Burntcoat Head in Canada. The largest tide ever recorded there was 16.3 m, from low water to high. The darker segments near the top show how far that record goes beyond the usual spring tide of 14.5 m. The pale ones above are a height no tide is known to have reached. The steps look lively, but each one covers a stretch of values. If the reading should move smoothly, take a thermometer.",
    bestFor: {
      intro: "It shows how high a level stands and which zone it has entered.",
      points: [
        "Water: level of a tank or a river",
        "Audio: volume of a channel",
        "Buildings: number of people in a hall",
        "Energy: charge of a battery",
        "Safety: noise at a workplace",
      ],
    },
  },
  "radial-bar": {
    description:
      "Here the bars are bent into rings around a center. Each ring is one item, and how far it goes round is its share of the full scale. It looks good on a dashboard and holds three or four values in a small square. The example compares daylight on 21 June in four cities. In Singapore the Sun is up for half the day, and in Tromsø all day long. Now look at the lengths. The full ring of Tromsø is the smallest one, since it sits inside. So judge the angle and never the length, and print the values. Plain bars are easier to compare whenever looks don't matter.",
    bestFor: {
      intro: "It shows how complete a few things are, in a small and friendly picture.",
      points: [
        "Fitness: steps and minutes of exercise today",
        "Projects: progress of three or four phases",
        "HR: training finished by each team",
        "Sales: target reached by region",
        "IT: use of processor and memory",
      ],
    },
  },
  "sparkline": {
    description:
      "A sparkline is a tiny line chart without an axis, small enough to sit in a table or in a sentence. It gives you the shape of a trend and leaves out the rest. The numbers beside it mark the start and the end, the high and the low, so you still get the facts. This one follows the Iberian lynx, a cat that nearly died out. The line only goes up, from 1,111 animals in 2020 to 2,663 in 2025. Put twenty of these under each other, and the odd one jumps out. As soon as someone asks what happened in a given month, open a full line chart.",
    bestFor: {
      intro: "It shows which way a number is going, right next to the number.",
      points: [
        "Finance: the last weeks of each share in a list",
        "Sales: a year of revenue beside each account",
        "IT: response time of every service",
        "Support: tickets per week for each team",
        "Health: weight or pulse over the last month",
      ],
    },
  },
  "spark-column": {
    description:
      "Tiny columns in a row, no axis, no labels. Each one is a period, and the best and the worst get their own color. Use it where every period counts for itself, such as orders per day, while a sparkline is better for something that flows. The example counts rocket launches to orbit. The low point is 85 in 2016, and the high point is the last column, with 329 launches in 2025. You take that in with one look, and that's all it is for. When the reader needs to compare two columns closely, use a normal column chart with labels.",
    bestFor: {
      intro: "It shows the highs and lows of a short series inside a table or a tile.",
      points: [
        "Retail: sales on each of the last fourteen days",
        "Web: posts published per week",
        "Manufacturing: output by shift",
        "Transport: delays per day on each line",
        "Support: calls per hour today",
      ],
    },
  },
  "win-loss": {
    description:
      "Only two things can happen here: a win goes up, a loss goes down. All marks have the same size, because the margin doesn't matter. You look for streaks. This one is the Boat Race between Oxford and Cambridge, seen from the Cambridge side. Oxford had the better of it from 2013 to 2015. Lately Cambridge has won four in a row. The small gray mark is 2020, when there was no race. If you care how big each win was, this chart throws away what you need. Take columns above and below zero for that.",
    bestFor: {
      intro: "It answers how the last games went and whether there is a streak.",
      points: [
        "Sport: a team's results this season",
        "Sales: deals won and lost in order",
        "Finance: days that closed up or down",
        "Manufacturing: batches that passed or failed",
        "Projects: weeks on plan or behind it",
      ],
    },
  },
  "multi-needle-gauge": {
    description:
      "Two needles on one dial, so you can compare a value with another one that belongs to it. Give them a different width or color, or people will mix them up. The bands show what each part of the scale means. In this example the needles are two land speed records. The thin one is Thrust2 at 1,019.47 km/h, from 1983. The thick one is Thrust SSC, which reached 1,227.985 in 1997 and was the first car to go faster than sound. Two needles are fine and three are the limit. For more values than that, bars are quicker to read.",
    bestFor: {
      intro: "It sets one reading against a second one on the same scale.",
      points: [
        "Factories: actual speed and set speed",
        "Energy: use now and the peak of the day",
        "Vehicles: current and average speed",
        "Heating: inside and outside temperature",
        "Sales: this month and the same month last year",
      ],
    },
  },
  "pictogram": {
    description:
      "Forty little people, and four of them are green. That is how many are left-handed, about one in ten. You could write 10%, but people remember the four. A pictogram counts real things in small numbers, which makes a share feel true. Pick a round total such as 10 or 100. Use the same icon for all, or readers will look for a meaning in the differences. The studies behind the example say 9.6 and 10.6 percent, so the picture is rounded. When you compare several shares, the isotype chart puts them in rows.",
    bestFor: {
      intro: "It makes one share easy to picture.",
      points: [
        "Health: how many people have a condition",
        "Surveys: how many agreed",
        "Charities: how many children go to school",
        "Safety: how many accidents happen at home",
        "Museums: a number on the wall for all ages",
      ],
    },
  },
  "clock": {
    description:
      "A clock is an angular gauge that goes all the way round, with three needles that move every second. This one shows the time in Greenwich, on the line from which the world counts its time zones. In 1884 a conference in Washington agreed on that. London keeps this time only in winter, so in summer the clock seems to be an hour off. It is a useful trick to know: any gauge can take several needles and new values while it runs. On a real dashboard, add a clock only if the hands help. When people need the exact minute, digits are easier.",
    bestFor: {
      intro: "It puts the time of day on a screen that people see from afar.",
      points: [
        "Operations rooms: local time at several sites",
        "Trading: time in the city whose market is open",
        "Broadcast: a studio clock with a second hand",
        "Transport: departure boards and control rooms",
        "Education: teaching children to read a clock",
      ],
    },
  },
  "compass": {
    description:
      "Direction is a value too, and a compass is the honest way to draw it. The gauge runs the full circle, so 359° and 1° end up next to each other, which no bar or line can do. The example stands at Stonehenge. The red needle points at 50°, toward the sunrise in midsummer. The gray one points the opposite way, to the midwinter sunset, and the stones are lined up with both. A compass shows one moment. If you want to know where the wind usually comes from, use a wind rose, which counts the directions over a whole year.",
    bestFor: {
      intro: "It answers which way something is pointing.",
      points: [
        "Weather: the direction of the wind right now",
        "Shipping: a ship's heading and its course",
        "Drones: which way the craft is facing",
        "Solar energy: the angle of the panels and of the Sun",
        "Architecture: the sides of a building that get the light",
      ],
    },
  },
};
