import type { ChartContent } from "@/lib/catalog/types";

export const xyContent: Record<string, ChartContent> = {
  "scatter-plot": {
    description:
      "Every dot is one thing you measured twice. One measure sets how far right it sits and the other how high. The cloud shows whether the two go together. Look for the direction of the cloud first, then for clumps, then for loners. The example has 342 penguins, placed by the length of their flippers and their weight. Longer flippers come with heavier birds. The Gentoo penguins form a group of their own, on average over 1,300 g heavier than the other two kinds. A cloud that leans doesn't prove that one thing causes the other. If one of your measures is time, draw a line instead.",
    bestFor: {
      intro: "It answers whether two things are related, and who doesn't follow the rule.",
      points: [
        "Marketing: ad spend and sales by campaign",
        "HR: years in the job and salary",
        "Real estate: floor area and price",
        "Manufacturing: speed of the machine and share of rejects",
        "Education: hours of study and exam result",
      ],
    },
  },
  "bubble-chart": {
    description:
      "A bubble chart is a scatter plot with one more number, and that number is the size of the dot. So each bubble tells you three things about one item. This example has the five Great Lakes. Further right means a larger surface, higher means deeper, and the bubble is the water inside. Look at Erie. Its surface is larger than Ontario's, but it is so shallow that it holds less than a third of the water. People are poor judges of circles, so use size for the measure where \"a lot more\" is precise enough. With more than twenty or thirty bubbles they start to hide each other.",
    bestFor: {
      intro: "It places items by two measures and shows how much weight each one has.",
      points: [
        "Sales: customers by margin and growth, sized by revenue",
        "Projects: tasks by effort and value, sized by cost",
        "Retail: products by price and rating, sized by units sold",
        "Public health: countries by income and life span, sized by population",
        "Finance: holdings by risk and return, sized by amount",
      ],
    },
  },
  "zoom-scatter": {
    description:
      "A few thousand points on one chart turn into a cloud with no detail. This version lets you drag a box around any part and look closer, and the buttons at the top take you back. The example shows the orbits of the first 2,000 numbered asteroids. Most of them crowd into one belt. Zoom into it, and thin empty strips appear at certain distances from the Sun. They are easy to miss at full size. A small group sits apart on the right and shares Jupiter's orbit. If your reader only needs the pattern and not the single points, a density heat map gets there faster.",
    bestFor: {
      intro: "It lets people explore a crowded cloud and find what hides inside it.",
      points: [
        "Labs: thousands of samples by two properties",
        "IT: requests by size and response time",
        "Finance: every trade of the day by price and volume",
        "Manufacturing: each part by two measured dimensions",
        "E-commerce: products by price and number of sales",
      ],
    },
  },
  "box-plot": {
    description:
      "A box plot sums up a group of measurements in one small drawing. Half of your values sit inside the box, and the line across it is the median, the one in the center. The whiskers reach to the smallest and the largest. Compare the boxes and you see more than an average can tell you. The example is an experiment by Charles Darwin. He grew maize from crossed and from self-fertilized seed. The middle plant of the crossed group, 21.5 inches, beats even the tallest one of the other group. With only a handful of values per group, show every dot in a strip plot.",
    bestFor: {
      intro: "It shows how whole groups differ, spread included, where an average would hide it.",
      points: [
        "HR: salaries by job level",
        "Healthcare: waiting time by clinic",
        "Manufacturing: part size by machine",
        "Education: test scores by class",
        "Logistics: delivery time by carrier",
      ],
    },
  },
  "error-bar": {
    description:
      "An error bar says how sure you are. The column gives your best estimate, and the thin line through its top shows the range where the true value probably lies. Compare the lines rather than the tops. If they overlap, the difference may be nothing at all. This example is one of the great arguments in physics: how fast the universe expands. Two careful methods give 67.4 and 73.04, and their error bars don't touch, so something is not yet understood. Always say what the bars stand for. The axis here starts at 55, which stretches the gaps. For estimates like these, dots instead of columns avoid that trap.",
    bestFor: {
      intro: "Use it to judge if a difference is real or could be chance.",
      points: [
        "Marketing: conversion rate of two versions of a page",
        "Labs: mean of repeated measurements for each sample",
        "Polling: support for each candidate with the margin of error",
        "Healthcare: the effect of each dose in a trial",
        "Manufacturing: average strength for each batch",
      ],
    },
  },
  "error-line": {
    description:
      "Take a line over time and add to each point how wrong it could be. The line gives the trend, the whiskers tell you how much to believe it. This one follows India's wild tigers from survey to survey. Nobody can count them all, so every survey gives an estimate with a range. For 2022 it runs from 3,167 to 3,925. Even the low end is above the high end of 2014, so the growth is real. Two of the surveys have no whisker, because the sources disagree about the range. When the uncertainty runs along the whole line, as in a forecast, a shaded band is easier to read.",
    bestFor: {
      intro: "It shows a trend together with how reliable each point is.",
      points: [
        "Conservation: animals counted from year to year",
        "Polling: support over a campaign with its margin",
        "Economics: unemployment estimates by quarter",
        "Labs: a value measured again each day",
        "Public health: estimated cases by week",
      ],
    },
  },
  "error-scatter": {
    description:
      "Here both numbers are uncertain, so every point carries a thin bar across and another one up. Picture a small box around each point. The true value is probably in there somewhere. The points are the seven planets of the star TRAPPIST-1, measured by size and mass. The bars for mass are longest on the heaviest planets. Planets b and g have almost the same radius, and their bars overlap, so you can't say for certain which of them is larger. This is a chart for people who know what a standard error is. For everyone else, a simple scatter plot with a sentence about accuracy says it better.",
    bestFor: {
      intro: "It shows whether a pattern survives once you admit how rough the measurements are.",
      points: [
        "Physics: two measured properties of each sample",
        "Chemistry: concentration and reaction speed",
        "Astronomy: size and mass of distant objects",
        "Engineering: load and bending of each test piece",
        "Medicine: dose and response in small groups",
      ],
    },
  },
  "scatter-with-regression-line": {
    description:
      "This scatter plot gets a straight line that runs as close as possible to all the points. The chart works it out for you. The slope says how much one measure changes with the other, and the distance of the dots says how far you can trust it. The example is a famous one: Edwin Hubble's data from 1929. The farther a galaxy is, the faster it moves away, and that was the first good sign that the universe grows. Five of the dots are blue, because those galaxies come closer instead. Draw the line only where a straight one makes sense. If the cloud bends, fit a curve.",
    bestFor: {
      intro: "It answers how much one thing tends to change when another one does.",
      points: [
        "Sales: temperature and ice cream sold",
        "Real estate: distance from the center and rent",
        "Marketing: budget and leads, campaign by campaign",
        "Manufacturing: age of a machine and hours of repair",
        "Health: weekly exercise and resting heart rate",
      ],
    },
  },
  "histogram": {
    description:
      "A histogram sorts many values into equal ranges and counts how many land in each. It looks like a column chart, but the bars touch, because each range begins where the last one ends. You read the shape: where most values are, and how long the tail gets. This one takes the 67 total solar eclipses of this century and sorts them by how long the darkness lasts. Two to three minutes is the most common, and only four of them last over six. The width of the ranges changes the picture, so try a few. To compare several groups, box plots take less room.",
    bestFor: {
      intro: "It shows what is normal in your data and what is rare.",
      points: [
        "IT: response times of all requests in an hour",
        "HR: age of the staff",
        "Retail: size of a typical order",
        "Manufacturing: weight of the filled packages",
        "Education: exam scores of a year group",
      ],
    },
  },
  "scatter-with-polynomial-trend": {
    description:
      "Not every relation is a straight line. Here the points rise and then fall, and the fitted curve follows them around the bend. Look for the top or the bottom of the curve, since that is usually the number people want. In this example it is the temperature at which water is heaviest, close to 4 °C. That is why a lake freezes from the top while the bottom stays liquid. The whole difference is about a tenth of a kilogram in a thousand, which the narrow axis makes visible. Don't read the curve past the last point. If a straight line fits nearly as well, take the straight line.",
    bestFor: {
      intro: "It finds the sweet spot, the point where more stops being better.",
      points: [
        "Retail: price and profit",
        "Agriculture: fertilizer and harvest",
        "Engines: speed and fuel use",
        "Marketing: number of emails and orders",
        "Sport: training hours and performance",
      ],
    },
  },
  "histogram-with-normal-curve": {
    description:
      "Here a histogram meets the bell curve it would follow if chance alone were at work. Where the bars and the curve match, you can use the usual rules about averages and spread. Where they part, something else is going on. The bars count 118 years of rain in Durham, England. They follow the curve closely: 23 years fall between 600 and 650 mm, and the curve expects 23.6. So an extremely wet year there is rare, but no surprise. Incomes or waiting times never look like this. For lopsided data like that, leave the curve out and show the median.",
    bestFor: {
      intro: "It answers whether your data behaves like a normal distribution before you calculate with it.",
      points: [
        "Manufacturing: part sizes against the expected spread",
        "Labs: errors of a measuring device",
        "Education: test results of a large group",
        "Finance: daily returns of a fund",
        "Weather: yearly rain or temperature",
      ],
    },
  },
  "box-plot-with-mean-and-outliers": {
    description:
      "This box plot adds two things that a plain one leaves out. A diamond marks the average, and the odd values get marks of their own. Set the diamond against the line in the box. If the two are apart, some extreme values pull the average to one side. The data is Michelson's 100 measurements of the speed of light from 1879. In his first experiment the median is 940 and the mean only 909, and the one low mark below the whisker is the reason. Outliers are where to start asking questions, not what to delete. For a general audience, a histogram needs less explaining.",
    bestFor: {
      intro: "It reveals the unusual values and what they do to the average.",
      points: [
        "Labs: repeated runs of the same experiment",
        "HR: pay by department, with the highest salaries marked",
        "IT: response time by server",
        "Healthcare: length of stay by ward",
        "Real estate: sale prices by district",
      ],
    },
  },
  "ridgeline-chart": {
    description:
      "A row of hills, one behind the other. Each hill is one group, and its shape shows where the values of that group lie. The overlap saves space and makes a wandering peak easy to follow. In this example every hill is a month in Armagh, in Northern Ireland, and the scale is the average daily high. The peaks move right until July, at 19.6 °C, and back again. September is a narrow hill, which means one September is much like another. The heights are only for comparing shapes, so don't look for exact counts. With two or three groups, simple histograms side by side are clearer.",
    bestFor: {
      intro: "It follows a whole distribution as it shifts from group to group.",
      points: [
        "Weather: temperatures by month",
        "IT: response times for each release",
        "Marketing: age of the visitors by channel",
        "Finance: size of orders by year",
        "Education: scores by grade",
      ],
    },
  },
  "parliament-chart": {
    description:
      "One dot, one seat. The dots sit in half circles like members in a chamber, and each color is a party. You can judge a majority with your eyes and count if you doubt it. The example has no parties. It seats the 206 national Olympic committees by continent. Africa has the most with 54, ahead of Europe with 50, and nobody comes near half. So no continent can decide anything alone. It works from about fifty seats to several hundred. For exact shares, or for a vote with two outcomes, one stacked bar is clearer.",
    bestFor: {
      intro: "It answers who has how many seats, and who needs help to reach a majority.",
      points: [
        "Politics: seats after an election",
        "Companies: votes on a board",
        "Sports: members of a federation",
        "Unions: delegates by region",
        "Education: how a parliament works",
      ],
    },
  },
  "beeswarm-plot": {
    description:
      "Each person gets a dot, or each of whatever you measured. Dots with nearly the same value step aside, so none is hidden and the crowd gets wider where many meet. The example shows the age of Nobel laureates on the day of the award, since 2010. Most are between 60 and 80. The youngest was 36 and the oldest 97, and you can hover to see who they were. The step to the side means nothing, only the height does. It works up to a few hundred dots. With thousands of them, draw a violin plot.",
    bestFor: {
      intro: "It shows every single value and still tells you where the crowd is.",
      points: [
        "Medicine: results of each patient",
        "HR: pay of each person in a grade",
        "Education: scores of each student",
        "Sport: age of the players in a league",
        "Science: every measurement in an experiment",
      ],
    },
  },
  "polar-scatter": {
    description:
      "A scatter plot on a compass. The angle of a dot is a direction, and the distance from the center is how strong it was. The example has one dot for each day at Mumbai airport in two months of 2025. The December dots lie near the center in the east, so a light wind came off the land. In July they sit in the west and farther out. That's the monsoon, blowing in from the sea at 19 km/h on average. If your data has no real direction or time of day, stay with ordinary axes. For the sum of many days, use a wind rose.",
    bestFor: {
      intro: "It gives each value a direction as well as a strength.",
      points: [
        "Weather: wind day by day",
        "Sport: where the shots came from",
        "Biology: directions taken by birds",
        "Telecom: signal around an antenna",
        "Geology: directions of cracks in rock",
      ],
    },
  },
  "spiral-plot": {
    description:
      "Time winds outward here, and one turn is one year. So all Januaries lie on the same line from the center, and so do all Julys. What repeats every year piles up on one side. The example is the temperature in De Bilt in the Netherlands, week by week, for five years. The warm colors gather at the bottom, in summer, and move a little from turn to turn. The coldest week was in February 2021, at −4.3 °C on average. A spiral is good for seeing a rhythm and bad for reading a trend. For the question whether it's getting warmer, draw a line.",
    bestFor: {
      intro: "It shows whether something comes back at the same time every year.",
      points: [
        "Weather: temperature through several years",
        "Retail: products that sell in season",
        "Health: waves of flu",
        "Energy: demand for heating",
        "Biology: when birds return",
      ],
    },
  },
  "strip-plot": {
    description:
      "No averages and no boxes, just every value as a dot. Each group has its row, and dots that would cover each other are moved up or down a little. That small shift has no meaning, only the horizontal position counts. The example has all the finalists of five women's Olympic 100 m finals. Most of them cross the line within a few tenths of a second. The dot far to the right in 2024 is a runner who pulled up, and any average would have been bent by her 13.84. It works for up to about fifty dots a row. Beyond that, use a box plot.",
    bestFor: {
      intro: "It lets people see every single result and still compare the groups.",
      points: [
        "Sport: finishing times by race",
        "Labs: each measurement by batch",
        "HR: salaries in small teams",
        "Education: marks by class",
        "Healthcare: recovery days by treatment",
      ],
    },
  },
  "forest-plot": {
    description:
      "This is how researchers put many studies on one page. Each row is one study: the marker is its result, and the line through it shows how certain it is. A short line means a precise study. The dashed line runs down from the agreed value, so you can see who is close to it. The example collects measurements of the gravitational constant. The two from 2018 come from the same university, HUST, and still their lines don't overlap. That is why this number remains so hard to pin down. Sort the rows by date or by size. For two or three results, a sentence is enough.",
    bestFor: {
      intro: "It answers whether separate studies agree, and how much each one weighs.",
      points: [
        "Medicine: the effect of a drug across trials",
        "Marketing: uplift from each test you ran",
        "Psychology: results of the same study in many labs",
        "Education: the effect of a method in several schools",
        "Physics: one constant measured by different teams",
      ],
    },
  },
  "connected-scatter": {
    description:
      "A connected scatter follows two measures through time at once. Every dot is a year, and the line joins them in order, so the path is the story. Find the labeled years and walk along. This one starts in 1960, when a woman had 4.7 children on average and people lived to 47.8. The path runs down and to the right, to longer lives and smaller families. Near the end it turns back for two years, 2020 and 2021, and then picks up again. It is a chart people need a minute for, so talk them through it. Otherwise draw two line charts, one under the other.",
    bestFor: {
      intro: "It shows how two measures moved together over time, detours included.",
      points: [
        "Economics: unemployment and inflation, year by year",
        "Energy: income and power use per person",
        "Sales: price and volume over the life of a product",
        "Public health: spending and life expectancy",
        "Climate: CO₂ and temperature by decade",
      ],
    },
  },
  "quadrant-chart": {
    description:
      "Two lines cut a scatter plot into four fields, and each field gets a name. That turns a cloud of points into a decision, which is why meetings love it. The lines here run through the medians. The example sorts ten fruits by vitamin C and fiber. Guava is far ahead in the top right corner, with 228 mg of vitamin C, over four times as much as an orange. Watch the items that sit close to a line. An apple and a pear end up in different fields with nearly the same values. If the ranking matters, use bars.",
    bestFor: {
      intro: "It sorts items into four groups that you treat differently.",
      points: [
        "Projects: quick wins and money pits, by effort and value",
        "Product: what to fix first, by importance and satisfaction",
        "Sales: accounts by size and growth",
        "Purchasing: suppliers by cost and reliability",
        "HR: skills by need and availability",
      ],
    },
  },
  "scatter-with-labels": {
    description:
      "Sometimes the reader doesn't care about the cloud but about the names in it. Then write the name next to each dot. It only works with a small number of points, twenty or so, before the words run into each other. The example has the eight planets, placed by density and gravity and colored by kind. The dashed line is water. Saturn is the only planet to the left of it, so it is lighter than water for its size. Even so, its gravity of 10.4 is close to the Earth's 9.8. With a hundred points, label the five you talk about and leave the rest as dots.",
    bestFor: {
      intro: "It answers where each named item stands on two measures.",
      points: [
        "Marketing: brands by price and quality",
        "Sales: reps by calls made and deals won",
        "Finance: funds by risk and return",
        "Sport: players by goals and assists",
        "Education: schools by size and results",
      ],
    },
  },
};
