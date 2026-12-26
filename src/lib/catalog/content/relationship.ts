import type { ChartContent } from "@/lib/catalog/types";

export const relationshipContent: Record<string, ChartContent> = {
  "heat-map": {
    description:
      "Take a table and replace the numbers with colors. Now you see where things happen without reading a cell. Rows and columns are two categories, such as day and hour. In this example they are the blocks of the periodic table and the time when the elements were found. One column glows from top to bottom: the 1800s, with 50 of the 118 elements. The single hottest cell is the p-block of that century, with 16. Color shows patterns well and exact values badly, so print the numbers if people need them. For two or three rows, grouped columns say it better.",
    bestFor: {
      intro: "It answers where the busy spots are when two categories meet.",
      points: [
        "Support: calls by weekday and hour",
        "Retail: sales by store and product group",
        "Web: visits by country and month",
        "HR: absences by team and week",
        "Manufacturing: defects by machine and shift",
      ],
    },
  },
  "advanced-heat-map": {
    description:
      "A heat map can carry a whole history. This one has 25 countries as rows and 15 years as columns, and the color is the share of electricity that comes from the sun. The rows are sorted by the year a country first reached 1%, so the change of color runs down the page like a staircase. Then the late starters stand out. Hungary had practically nothing in 2010 and leads the list in 2024 with 24.2%. The color steps grow by about three times each, otherwise the early years would all look empty. Explain a scale like that in the key. To follow one country closely, draw its line.",
    bestFor: {
      intro: "It shows who started when, and how fast they caught up.",
      points: [
        "Product: feature adoption by customer and month",
        "Public health: vaccination by region and year",
        "Finance: share of digital payments by branch",
        "HR: completed training by team and quarter",
        "Energy: use of heat pumps by district",
      ],
    },
  },
  "tree-map": {
    description:
      "A tree map fills a rectangle with smaller ones, and the area of each is its value. Groups sit together, so you see the big parts and the family they belong to in one look. It is at its best when a few items take up nearly everything. Here the tiles are the known moons of the planets. Saturn has 293, more than all the others together, and Earth's single moon is a sliver in the corner. Areas are hard to compare when they are close. If the ranking matters, use bars. If the levels matter more than the sizes, try a sunburst.",
    bestFor: {
      intro: "It answers what takes up the space, when there are too many items for a pie.",
      points: [
        "IT: disk space by folder and file",
        "Finance: a portfolio by sector and share",
        "Retail: sales by category and product",
        "Budgeting: spending by department and purpose",
        "Web: size of the files on a page",
      ],
    },
  },
  "sunburst": {
    description:
      "Start in the middle and work your way out. The center is the whole, the first ring divides it into groups, and each ring after that divides them again. The wider a segment, the larger its share of the one inside it. This sunburst is your skeleton with its 206 bones. More than half are in the limbs. The arms with the hands have 60, as many as the legs with the feet. Names in narrow segments get cut off, so keep them short. With more than three or four rings, or with hundreds of items, a tree map gives you more room.",
    bestFor: {
      intro: "Use it to break a whole down level by level.",
      points: [
        "Finance: budget by department, then team",
        "Web: paths people take from the home page",
        "HR: staff by region, then country",
        "Retail: sales by category, then brand",
        "IT: storage by drive, then folder",
      ],
    },
  },
  "sankey-diagram": {
    description:
      "In a Sankey diagram everything flows. A band runs from where something comes from to where it goes, and its width is the amount. Follow the wide bands first, then look for the thin ones. The example is a true story. In 1915 Shackleton's ship sank in the Antarctic ice with 28 men stranded. Six sailed off in a small boat to get help and 22 waited on an island. At the end all the bands meet in one block, because every man was saved. What goes into a step has to come out again. If you only need how many are left at each step, use a funnel.",
    bestFor: {
      intro: "It answers where things come from and where they end up.",
      points: [
        "Energy: from fuel to use, with the losses",
        "Web: how visitors move through a site",
        "Finance: from revenue through costs to profit",
        "Hiring: where candidates come from and where they drop out",
        "Logistics: goods from factory to depot to shop",
      ],
    },
  },
  "advanced-sankey-diagram": {
    description:
      "Once the simple version makes sense, this is what a real one looks like. It follows Sweden's energy in 2024 through four stages, from fuel to final use, and some bands skip a stage. Start on the left and let the thick bands lead you. Nuclear fuel is the largest source at 141.7 TWh, yet a big part of it never reaches anybody. On the right side, losses come to about 120 TWh, and all homes and services use only a little more. Past about twenty blocks it becomes a plate of spaghetti, so group the small ones.",
    bestFor: {
      intro: "It shows a whole system on one page, with its losses.",
      points: [
        "Energy: a whole country or a single plant",
        "Water: from source through treatment to homes",
        "Public money: from taxes through budgets to services",
        "Recycling: what is collected and what is reused",
        "Manufacturing: materials that become products or waste",
      ],
    },
  },
  "chord-diagram": {
    description:
      "A chord diagram shows who trades with whom. The members stand around a circle, and a ribbon joins each pair. It can be wide on one side and narrow on the other, because each direction has its own amount. The example is the electricity traded by the Nordic countries in 2025. Here the length of a country's arc is what it receives, so Denmark has the longest one. Sweden is the big giver: it sends 10.61 TWh to Finland and gets 0.66 back. Say in the title whether the arc means sent or received. With more than ten members, use a table with colored cells.",
    bestFor: {
      intro: "It answers who gives and who takes, for every pair in a group.",
      points: [
        "Trade: goods between a group of countries",
        "Telecom: customers moving between providers",
        "HR: people changing teams inside a company",
        "Transport: trips between city districts",
        "Banking: payments between branches",
      ],
    },
  },
  "radar": {
    description:
      "A radar chart puts several scores on spokes around a center and joins them up. Each contestant becomes a shape, and you compare shapes: round means balanced, spiky means a specialist. It fits the decathlon perfectly. Here the last two world record holders are set against each other in all ten events. Ashton Eaton bulges out where running matters, and Kevin Mayer where you throw or jump up high. Mayer has 81 points more in total, though each of them won five events. The order of the spokes shapes the picture, so never judge by the filled area. For single scores, bars are easier.",
    bestFor: {
      intro: "It sets the strengths and weaknesses of two or three contestants against each other.",
      points: [
        "HR: skills of a candidate against the job profile",
        "Product: your product and a rival on six criteria",
        "Sport: two players on the same statistics",
        "Quality: an audit this year and last",
        "Food: the taste of two coffees",
      ],
    },
  },
  "marimekko": {
    description:
      "This one looks like a stacked column chart where somebody pulled the columns to different widths. That is the idea: the width of a column is its total, and the blocks inside are shares. So you see at once how big each group is and what it consists of. The example has the four countries with the most World Heritage sites. Italy is the widest, with 62. In China a quarter of the sites are natural ones, far more than anywhere else here. It works for a few wide columns. With ten narrow ones, a 100% stacked bar with the totals in the labels does better.",
    bestFor: {
      intro: "It shows the size of each group and its makeup in one picture.",
      points: [
        "Strategy: market size by region, split by supplier",
        "Finance: revenue by division, split by product",
        "Retail: sales by store type, split by category",
        "Energy: demand by sector, split by source",
        "Media: ad spend by channel, split by brand",
      ],
    },
  },
  "calendar-heat-map": {
    description:
      "Give every day of the year a little square and color it by its value. Weeks run from left to right and weekdays from top to bottom. That arrangement does the work, because habits show up as stripes. The example has US births per day in the second half of 2003. The two rows at the bottom are pale all the way, since fewer babies are born at weekends. The palest square of all is Christmas Day, with 6,628 births. On an ordinary Thursday there were about twice as many. The colors won't tell you the trend over the months. For that, draw a line with a seven-day average.",
    bestFor: {
      intro: "It answers which days are different, and whether there is a weekly rhythm.",
      points: [
        "Support: tickets per day",
        "Software: commits or releases per day",
        "Retail: sales per day, with holidays standing out",
        "Fitness: minutes of exercise per day",
        "Energy: power use per day of the year",
      ],
    },
  },
  "correlation-matrix": {
    description:
      "This is a good first look at a table with many measures. Every measure is set against every other one, and the color says how closely the two move together. Near 1 they rise and fall together. Near −1 one goes up while the other goes down, and around 0 there is no clear link. The example uses four body measurements of 342 penguins. The strongest pair is flipper length and body mass, at 0.87. The table repeats itself across the diagonal, so you need to read only half. One number can fool you, so draw a scatter plot of any pair you care about.",
    bestFor: {
      intro: "It answers which of your measures move together, before you look any deeper.",
      points: [
        "Data science: picking the inputs of a model",
        "Finance: how the shares in a portfolio move together",
        "Marketing: channels against sales",
        "Manufacturing: settings of a machine against quality",
        "Research: answers in a long questionnaire",
      ],
    },
  },
  "confusion-matrix": {
    description:
      "A confusion matrix checks predictions against what really happened. One side is the forecast, the other is the truth, and the right calls sit on the diagonal. Everything off the diagonal is a mistake, and you see which kind. The forecaster here is Phil, the famous groundhog, over ten years. He was right three times. Six times he announced more winter, and spring came early. A plain \"30% correct\" would never tell you that he errs in one direction. That matters whenever one type of mistake costs more than the other. If you only want to compare two models quickly, a table with a few key rates is enough.",
    bestFor: {
      intro: "It tells you in which way a prediction goes wrong, and not just how often.",
      points: [
        "Medicine: a test result against the real diagnosis",
        "Banking: payments flagged as fraud against real fraud",
        "Email: what the spam filter caught and what it missed",
        "Manufacturing: automatic inspection against a manual check",
        "Machine learning: how a classifier mixes up its classes",
      ],
    },
  },
  "vertical-sankey": {
    description:
      "The same flowing bands as in a normal Sankey, but they run down the page. That feels natural for things that fall or drain, and it fits a tall, narrow space. Start at the top with everything, and watch it split. The example follows the sunlight that reaches the Earth, about 340 watts for every square meter. Some 30% is thrown back into space, mostly by clouds and air. Of the rest, 163.3 watts end up in the ground and the sea. Names have less room here than in the horizontal layout. If yours are long, turn the diagram on its side again.",
    bestFor: {
      intro: "It follows one total as it divides on its way down.",
      points: [
        "Water: from rain to rivers and soil",
        "Finance: from gross pay to what lands in the account",
        "Healthcare: from first contact to treatment",
        "Manufacturing: from raw material to finished part",
        "Support: from first line to the specialists",
      ],
    },
  },
  "org-chart": {
    description:
      "Boxes and lines, with each box hanging under the one it belongs to. You know it from companies, but it fits anything that has a clear parent. Read down to see what a group contains, or start with one box and read up. The example is part of the family tree of carnivores. Follow the hyena upward and you land with the cats, although it looks like a dog. Bears go with the dogs. Keep it to three or four levels per page and use short names. If some boxes have two parents, this chart can't show it properly, and a network diagram is the better choice.",
    bestFor: {
      intro: "It answers who or what belongs under whom.",
      points: [
        "HR: teams and who they report to",
        "Biology: species and the families they belong to",
        "IT: a system and its parts",
        "Education: subjects and the courses inside them",
        "Law: a holding company and its subsidiaries",
      ],
    },
  },
  "risk-matrix": {
    description:
      "Here is a heat map with words in place of numbers. Two categories cross, and the color of the cell names a level, such as light or strict. Find your row and column, and the cell tells you what applies. The example is the rulebook for space missions. An orbiter around Mars falls under medium rules and a lander under strict ones, so that no microbes from Earth travel along. For asteroids that were once heated there are none. Stop at four or five levels, because people have to keep the colors in mind. If the levels come from real measurements, show the numbers in an ordinary heat map.",
    bestFor: {
      intro: "It turns a set of rules into something you can look up in seconds.",
      points: [
        "Safety: likelihood of an accident against its harm",
        "IT: urgency against impact of an incident",
        "Projects: risks by chance and cost",
        "Healthcare: patient group against level of care",
        "Compliance: type of data against who may see it",
      ],
    },
  },
  "packed-bubble": {
    description:
      "Circles pushed together like balloons in a box. The bigger the circle, the bigger the number, and the place it lands in means nothing. The example shows medals from the Paris Olympics, with a flag on each circle. The United States has 126 and China 91, and those two are what you see first. Then the eye starts to wander, because nobody can rank circles of nearly the same size. That's fine for a welcome page and annoying for an analyst. For anything that has to be compared, use bars. If the parts add up to a whole, use a treemap.",
    bestFor: {
      intro: "It shows who the giants are among many.",
      points: [
        "Sport: medals or titles by team",
        "Web: visits by article",
        "Marketing: mentions by brand",
        "Finance: spending by supplier",
        "Media: topics of the week",
      ],
    },
  },
  "network-graph": {
    description:
      "Circles are things and lines are relations. The layout pulls friends together and pushes strangers apart, so groups appear on their own. The example is a real group of 62 dolphins in New Zealand, watched from 1994 to 2001. A line joins two that often swim together. You see a green group on the right, and only a few animals link it to the rest. Those are often the interesting ones. The position itself has no meaning, only the lines do. Beyond a hundred or so nodes you get a hairball. Then filter first, or show the links in a heat map.",
    bestFor: {
      intro: "It answers who knows whom, and who holds the groups together.",
      points: [
        "HR: who asks whom for advice",
        "IT: which services depend on each other",
        "Finance: accounts that send money around",
        "Research: authors who write together",
        "Biology: animals that stay together",
      ],
    },
  },
  "venn-diagram": {
    description:
      "Circles that overlap where two groups have something in common. The number in each area says how many belong there. In the example the three circles are the hosts of three events: both Olympic Games and the men's World Cup. Eight countries have hosted all of them, and they sit in the middle. China is the only one with both Games and no World Cup. The circles are not drawn to scale, and the chart says so. Three circles are the limit. With four or more sets, nobody can follow the borders, and a table with check marks is better.",
    bestFor: {
      intro: "It answers who belongs to one group, and who belongs to several.",
      points: [
        "Marketing: customers who bought both products",
        "HR: skills that people share",
        "Research: studies that meet your criteria",
        "Education: comparing two or three ideas",
        "IT: users who have access to several systems",
      ],
    },
  },
  "arc-diagram": {
    description:
      "Everybody stands in one line, and an arc joins those who have to do with each other. The thicker the arc, the more they do. The example is Shakespeare's A Midsummer Night's Dream. Two characters are joined when one answers the other. The fattest arc is between Bottom and Quince, with 47 replies. Most arcs are short, since lovers talk to lovers and fairies to fairies, and only a few long ones cross the whole stage. The order decides how it looks, so put friends next to each other. When every member has many links, use a network graph.",
    bestFor: {
      intro: "It shows whether links stay close or reach across the whole line.",
      points: [
        "Literature: who talks to whom",
        "Software: modules that call each other",
        "HR: teams that work together",
        "Biology: genes that interact",
        "Transport: connections between stops on a line",
      ],
    },
  },
  "radial-tree": {
    description:
      "A family tree that grows outward from the middle. The first ring holds the main branches, the next one what belongs to them. A circle has more room on the outside, just where a tree needs it. The example is the solar system. The Sun is in the center, and at the ends are the moons larger than 1,000 km. Look at the giants: Jupiter has four of them and Saturn five, while Venus and Mercury have none. The angle carries no information. Names are harder to read around a circle, so if they matter, take a tree that runs from left to right.",
    bestFor: {
      intro: "It shows what belongs to what, starting from one center.",
      points: [
        "Company sites: the structure of a group",
        "IT: folders and what is in them",
        "Biology: a tree of species",
        "Websites: pages below the home page",
        "Education: a mind map around one idea",
      ],
    },
  },
};
