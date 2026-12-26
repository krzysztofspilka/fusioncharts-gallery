import type { ChartContent } from "@/lib/catalog/types";

export const pieDonutContent: Record<string, ChartContent> = {
  "pie-chart": {
    description:
      "A pie chart cuts one whole into slices, and the size of a slice is its share. People get it without any explanation. It is good for rough questions: is it about half, or a quarter? In this one, oxygen makes up almost half of the Earth's crust, and together with silicon it is three quarters of it. Put the largest slice first and keep to five or six, with a last one for \"all others\". Our eyes are bad at comparing angles. When two slices are close, or when the exact order matters, a bar chart is fairer to your data.",
    bestFor: {
      intro: "It shows how one whole splits up, when a rough impression is enough.",
      points: [
        "Finance: where each dollar of the budget goes",
        "Marketing: visits by source",
        "Surveys: answers to a yes or no question",
        "Retail: sales by category for one month",
        "IT: storage by type of file",
      ],
    },
  },
  "donut-chart": {
    description:
      "A donut is a pie with the middle taken out, and the middle is the best part, because you can write the main number there. The ring gives the shares, and the center says what to remember. This one shows the air on Mars. The center reads 95.1% carbon dioxide, and the ring is one color almost all the way around. It also shows the limit of the form. Oxygen, at 0.16%, is too thin to see, so its label has to give the value. If the small parts are what you care about, put them in a table or a bar chart without the giant.",
    bestFor: {
      intro: "It gives one headline number and shows the shares around it.",
      points: [
        "Finance: total spend in the center, cost types around it",
        "Projects: percent done in the center, open work around it",
        "Web: total visits in the center, devices around it",
        "Energy: today's output in the center, sources around it",
        "HR: headcount in the center, offices around it",
      ],
    },
  },
  "pie-3d": {
    description:
      "Tip a pie chart back, give it some thickness, and you have this one. It looks friendly on a poster or a slide. But in a tilted pie the slices in front grow while those at the back shrink. The example shows it. Shakespeare's First Folio has 14 comedies and 12 tragedies, yet the tragedies sit in front and look at least as big. So keep a 3D pie to three or four slices, and print the values. If anyone will compare the slices, use the flat pie, or bars.",
    bestFor: {
      intro: "It decorates a page with a simple split that everybody can check from the labels.",
      points: [
        "Marketing: a flyer that shows how gifts are spent",
        "Education: a poster on what children eat in a day",
        "Events: guests by country on a welcome screen",
        "Sales: a slide with three product groups",
        "Tourism: visitors by season in a brochure",
      ],
    },
  },
  "donut-3d": {
    description:
      "Give a donut some height and it becomes a solid ring, with space in the middle for the total. Here the ring is the salt in a kilogram of seawater, and the center gives the sum, 35 g. Chloride and sodium are the two big arcs. Together they are more than 85%, and they are also what table salt is made of. As with every tilted chart, the arcs in front look larger than the ones behind, so lean on the labels. It does well in a printed report or on a screen in the lobby. On a dashboard that people work with, the flat donut is the honest choice.",
    bestFor: {
      intro: "It shows the parts of a total where looks matter and the labels carry the numbers.",
      points: [
        "Nutrition: what a meal consists of, with calories in the center",
        "Finance: a fund's holdings on a fact sheet",
        "Construction: materials in a building, with the total weight",
        "Charity: donations by source in a yearly report",
        "Travel: a trip's budget with the full price in the middle",
      ],
    },
  },
  "pie-styling": {
    description:
      "Sometimes one slice is the whole story, and this pie shows how to say so. The main slice is pulled out a little and filled with stripes, so it still stands out in black and white. The labels sit outside on thin lines, which keeps even the narrow slices readable. The slice in question is Jupiter. It holds 71.2% of the mass of all the planets, two and a half times as much as the others together. All four rocky planets, ours included, make up 0.4%. Do this to one slice only. If you want to stress two or three, no slice stands out. Bars are better then.",
    bestFor: {
      intro: "Use it when one share is the message and the rest is there for scale.",
      points: [
        "Finance: the one customer who brings most of the revenue",
        "Politics: the largest party after an election",
        "Marketing: your share of the market",
        "IT: the service that causes most of the cost",
        "Energy: the source that supplies most homes",
      ],
    },
  },
  "multi-level-pie": {
    description:
      "Here the rings go from general to detailed. The inner ring has the main groups, and each group's parts sit right outside it, in the same slice of the circle. Read from the center outward. The example is the human genome. The inner ring separates the 22 ordinary chromosomes from X and Y, and the outer ring shows every one by length. They are numbered by size, more or less. Look closely and you find that 21 is actually smaller than 22. Two or three rings are enough, because the outer slices get narrow quickly. For deeper levels, or for long names, a treemap uses the space better.",
    bestFor: {
      intro: "It shows the groups inside a whole, and then the parts inside each group.",
      points: [
        "Finance: budget by department, then by project",
        "Retail: sales by category, then by product",
        "HR: staff by country, then by office",
        "IT: storage by folder, then by subfolder",
        "Libraries: books by subject, then by topic",
      ],
    },
  },
  "funnel": {
    description:
      "A funnel follows people through a process and shows how many are left at each step. The top is everyone who started, and it narrows as they drop out. You look for the place where it narrows most, since that is where you lose people. This one uses the Moon. In all, 28 people have traveled there, 12 of them walked on it, and only 6 drove the lunar rover. Each step has to be a part of the step before, or the picture makes no sense. If you want to compare the steps of two groups, or read the losses exactly, sorted bars do that better.",
    bestFor: {
      intro: "It answers where in the process you lose people.",
      points: [
        "Sales: from first call to signed contract",
        "E-commerce: from product page to paid order",
        "Hiring: from application to job offer",
        "Marketing: from newsletter sent to link clicked",
        "Healthcare: from invitation to screening done",
      ],
    },
  },
  "pyramid": {
    description:
      "A pyramid chart stacks layers that rest on each other, with the widest at the bottom. It suits things that thin out toward the top. The height of a layer is its value, so compare heights and not areas. The wide base always looks a bit bigger than it is. The example is a spring in Florida. Plants catch 20,810 kcal per square meter in a year, and only 21 of them reach the fish at the top. Three of the four layers squeeze into the tip, and that is exactly the point. If you need to read the small layers, use bars with a log scale.",
    bestFor: {
      intro: "It shows levels that build on each other and get smaller toward the top.",
      points: [
        "HR: staff by grade, from entry level to the board",
        "Marketing: customers by tier, from free to premium",
        "Safety: near misses at the base, serious accidents at the top",
        "Ecology: energy or animals at each feeding level",
        "Learning: students by level, from beginner to expert",
      ],
    },
  },
  "semi-circle-donut": {
    description:
      "Half a donut, resting on its flat side. It takes up half the height, which makes it handy at the top of a dashboard. The total fits below the arch. This one divides a year into the four northern seasons. They look the same, and that is almost true: summer is the longest with 93.65 days and winter the shortest with 88.98. The difference of almost five days is lost in the picture, and only the labels give it. So use the half ring for three or four parts that differ clearly. For close values, a small table is better.",
    bestFor: {
      intro: "It shows a simple split where there is little height to spare.",
      points: [
        "Politics: seats in a parliament by party",
        "Finance: budget spent and budget left",
        "Projects: tasks done and tasks open",
        "IT: used and free storage",
        "Surveys: happy and unhappy customers",
      ],
    },
  },
  "nightingale-rose": {
    description:
      "Twelve slices of the same width, and the value decides how far each reaches out. Florence Nightingale made this form famous in 1858. It suits things that come round again, like months, because December sits next to January. The example is sunshine in Abisko, in the far north of Sweden. June has 232 hours, and in December and January there is nothing at all. A slice twice as long covers four times the area, so big values look even bigger. When fair comparison matters more than the circle, use columns.",
    bestFor: {
      intro: "It shows which parts of a cycle are strong and which are weak.",
      points: [
        "Weather: sun or rain by month",
        "Tourism: guests by month",
        "Retail: sales by hour of the day",
        "Hospitals: cases through the year",
        "Agriculture: work on a farm through the year",
      ],
    },
  },
  "waffle-chart": {
    description:
      "Take a hundred little squares and color them by share. That is a waffle chart, and one square is one percent. You can count, so nobody has to judge an angle. In this example the squares are the whole universe. Dark energy fills 68 of them and dark matter 27. The last five, at the bottom, are ordinary matter: every star and planet, and you too. It works well for people who don't read charts often, because \"5 out of 100\" is easy to picture. It is less good with many parts or with decimals. Then a bar chart is quicker to read.",
    bestFor: {
      intro: "It turns a percentage into something people can count.",
      points: [
        "Healthcare: how many in a hundred have a condition",
        "Surveys: the share of people who agree",
        "Charity: where each hundred dollars goes",
        "Education: the share of students who passed",
        "Public sector: how many homes out of a hundred have fiber",
      ],
    },
  },
};
