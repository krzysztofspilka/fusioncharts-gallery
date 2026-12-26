import type { ChartContent } from "@/lib/catalog/types";

export const interactiveContent: Record<string, ChartContent> = {
  "drag-column": {
    description:
      "You don't type a number here, you grab the top of a column and pull it up or down. That turns a report into a planning tool, because people try things they would never put in a form. Here the blue columns are the real budget of the European Space Agency for 2026, in five areas. The orange ones start out the same and are yours. Give Science more than its €692 million and see how it looks next to Earth observation. Your app can read the new values from the chart. When people know the exact figure, a plain input field is faster.",
    bestFor: {
      intro: "It answers \"what if the money went elsewhere?\" with the numbers in front of you.",
      points: [
        "Finance: next year's budget by department",
        "Sales: targets for each region",
        "HR: head count by team",
        "Retail: stock to order for each store",
        "Projects: hours for each phase",
      ],
    },
  },
  "drag-line": {
    description:
      "A line you can bend. Take a point, move it, and the line follows. It's a friendly way to ask people for a forecast, since they draw what they expect. The solid line in this example is the share of the world's electricity that came from wind and solar. It rose from 4.5% in 2015 to 15.1% in 2024. The dashed line starts on top of it, so pull it to see a faster or a slower path. Your app can read back every point. It suits a dozen points. With a value for every day, offer a growth rate to type instead.",
    bestFor: {
      intro: "It lets you draw the path you expect next to the one that happened.",
      points: [
        "Finance: a revenue forecast by month",
        "Energy: expected demand over the day",
        "Sales: how fast a new product will take off",
        "Factories: a temperature curve for an oven",
        "Education: students guess a trend, then see the real one",
      ],
    },
  },
  "drag-area": {
    description:
      "Here you shape a filled area by pulling its upper edge. Because the fill moves too, you notice how much a small change adds up to over time. The example is the plan to map the whole seafloor by 2030. The blue part is what is done, 28.7% in 2026. The orange part is what an even pace would need, almost 18 points every year. In the past seven years together it was less than 14, so try a curve you believe in. The new values can be read from the chart. For several plans on one chart, take draggable lines, since areas hide each other.",
    bestFor: {
      intro: "It draws the road to a goal and lets you change it.",
      points: [
        "Projects: work left until the deadline",
        "Finance: cash by month under a new plan",
        "Energy: storage filled before the winter",
        "Marketing: spend spread over a campaign",
        "Water: planned level of a reservoir",
      ],
    },
  },
  "drag-node": {
    description:
      "Circles and boxes joined by lines, and you can move any of them. The lines stay attached, so you tidy up the picture until it makes sense to you. The example is a famous puzzle. The city of Königsberg had seven bridges, and people wondered whether one walk could cross each of them once. Pull the land masses around as much as you like. The answer stays no, because each of them has an odd number of bridges, and only the connections count. This works up to a few dozen nodes. If your data is a strict hierarchy, use an org chart, which finds the layout by itself.",
    bestFor: {
      intro: "It shows how things are connected, in an order you decide.",
      points: [
        "IT: servers and the services that depend on them",
        "Projects: a process map drawn in a meeting",
        "Logistics: warehouses and routes between them",
        "HR: who works with whom across teams",
        "Education: a concept map for a lesson",
      ],
    },
  },
  "select-scatter": {
    description:
      "Draw a box around the points you care about, and the chart hands them to your app. From there they can go into a table or a file. Use it when picking is part of the job and looking isn't enough. The example shows meteor showers by speed and by the number of meteors in an hour. Two points stand far above the slow crowd: the Geminids with 150 and the Quadrantids with 120. Both come from bodies with asteroid names, while the others come from comets. Select them and you have your list. If nobody needs the selection, a plain scatter plot is one thing less to explain.",
    bestFor: {
      intro: "It lets you pick a group of points out of a cloud and work with them.",
      points: [
        "Marketing: customers to add to a campaign",
        "Quality: parts with odd measurements",
        "Finance: payments that need a second look",
        "Science: samples to test again",
        "Real estate: homes in your range of size and price",
      ],
    },
  },
  "drill-down-column": {
    description:
      "Start with a few columns. Click one and it opens into its parts. A button takes you back. It keeps the first view calm and still answers the next question, which is always \"and what's behind that?\" The example counts solar eclipses in four centuries. This century has 224. Open its column and you find that only 68 of them are total. So total eclipses are less than a third. Say somewhere that the columns can be clicked, because people won't guess it. If your readers need both levels at the same time, stacked columns show them without any clicking.",
    bestFor: {
      intro: "It answers the big question first, and the follow-up one click later.",
      points: [
        "Sales: a year, then its months",
        "Finance: costs by department, then by account",
        "Retail: categories, then products",
        "Support: tickets by team, then by subject",
        "Web: visits by country, then by city",
      ],
    },
  },
};
