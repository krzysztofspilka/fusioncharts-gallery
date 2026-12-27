import type { ChartContent } from "@/lib/catalog/types";

export const interactiveContent: Record<string, ChartContent> = {
  "drag-column": {
    description:
      "A draggable column chart allows users to change values by moving the top of a column. The chart serves as an input control for planning, and the application can read the new values.\n\nThis example shows the 2026 budget of the European Space Agency for five domains. The blue columns represent the actual budget. The orange columns represent an alternative plan and start at the same values, such as €692 million for science.\n\nA numeric input field is a better choice when users know the exact value.",
    components: [
      "Reference columns: the actual budget, which remains fixed",
      "Draggable columns: the alternative plan of the user",
      "Data labels: the current value of each draggable column",
      "Category axis: the five domains of the agency",
      "Value axis: the budget in millions of euros",
      "Reset button: the return to the original values",
    ],
    bestFor: [
      "Finance departments: draft budget of each department for the next year",
      "Sales planning: quarterly targets by region",
      "Human resources: planned headcount by team",
      "Retail purchasing: order quantities by store",
      "Engineering services: planned hours by project phase",
    ],
  },
  "drag-line": {
    description:
      "A draggable line chart allows users to change a series by moving its points. The format is suitable for collecting forecasts, because users can draw an expected path next to the measured data.\n\nThis example shows the share of the world's electricity that came from wind and solar. The share rose from 4.5% in 2015 to 15.1% in 2024. The dashed line starts at the same values and can represent a faster or a slower path.\n\nManual adjustment is practical for about 12 points. An input field for a growth rate is a better choice for a series with a value for every day.",
    components: [
      "Solid line: the measured share of wind and solar",
      "Dashed line: the path that users change",
      "Handles: large dots that mark the movable points",
      "Year axis: 2015 to 2024",
      "Value axis: the share of world electricity in percent",
      "Reset button: the return to the measured values",
    ],
    bestFor: [
      "Management accounting: monthly revenue forecast of a business unit",
      "Grid planning: expected electricity demand over one day",
      "Product management: adoption curve of a new product",
      "Ceramics production: temperature profile of a kiln",
      "Education: student estimates of a trend before the data appears",
    ],
  },
  "drag-area": {
    description:
      "A draggable area chart allows users to reshape a filled area by moving points on its upper edge. The fill shows how small changes accumulate over time.\n\nThis example shows the plan to map the entire seafloor by 2030. The mapped share is 28.7% in 2026, and an even pace requires almost 18 percentage points per year. The increase from 2019 to 2026 was less than 14 points.\n\nSeveral areas in one plot hide each other. A draggable line chart is a better choice for the comparison of several plans.",
    components: [
      "Mapped area: the share completed from 2019 to 2026",
      "Path area: an even pace from 2026 to the complete map in 2030",
      "Handles: dots on the path that users move up or down",
      "Year axis: 2019 to 2030",
      "Value axis: the mapped share of the seafloor in percent",
      "Reset button: the return to the even pace",
    ],
    bestFor: [
      "Program management: work completed by month until a deadline",
      "Treasury: monthly cash balance under a revised plan",
      "Gas storage: fill level before the winter",
      "Media planning: advertising spend over a campaign",
      "Water supply: planned level of a reservoir by month",
    ],
  },
  "drag-node": {
    description:
      "A drag node chart represents a network as nodes and the connections between them. Users can move each node, and the connecting lines remain attached.\n\nThis example shows the historic problem of the seven bridges of Königsberg, which asks whether one walk can cross every bridge exactly once. No such walk exists, because each land area has an odd number of bridges. A new layout does not change the result, because only the connections matter.\n\nThe format is suitable for up to a few dozen nodes. An organization chart is a better choice for a strict hierarchy, because its layout is automatic.",
    components: [
      "Circles: the land areas of the city",
      "Rectangles: the seven bridges",
      "Connectors: lines between a bridge and the land on each side",
      "Node labels: the names of the land areas and the bridges",
      "Tooltip: the number of connections of a node",
      "Reset button: the return to the original layout",
    ],
    bestFor: [
      "IT architecture: servers and the services that depend on them",
      "Business analysis: process map developed in a workshop",
      "Distribution: warehouses and the routes between them",
      "Organizational development: collaboration between teams",
      "Teaching: concept map for a lesson",
    ],
  },
  "select-scatter": {
    description:
      "A select scatter chart is a scatter plot in which users select points by drawing a box around them. The application receives the selected points and can place them in a table or a file.\n\nThis example plots 11 meteor showers by entry speed and peak rate. The Geminids and the Quadrantids have the highest rates, at 150 and 120 meteors per hour. Both originate from bodies with asteroid names, while the others originate from comets.\n\nThe selection adds a control that readers must learn. A standard scatter plot is a better choice when the application does not use the selected points.",
    components: [
      "Points: meteor showers, positioned by speed and rate",
      "Point colors: the type of body from which a shower originates",
      "Selection box: the area that a user draws around points",
      "Horizontal axis: the entry speed in kilometers per second",
      "Vertical axis: the number of meteors per hour at the peak",
      "Reset button: the removal of all selections",
    ],
    bestFor: [
      "Direct marketing: customers for a targeted campaign",
      "Quality assurance: parts with unusual measurements",
      "Fraud detection: payments that require a manual review",
      "Laboratory analysis: samples for a repeated test",
      "Property search: homes within a range of size and price",
    ],
  },
  "drill-down-column": {
    description:
      "A drill-down column chart shows a summary first and opens the parts of a column when a user selects it. A button returns to the summary. The first view remains clear, and the details are available on request.\n\nThis example counts solar eclipses in four centuries. The 21st century has 224 eclipses. Its detail view shows that only 68 of them, less than a third, are total.\n\nA note should state that the columns open, because the interaction is not visible. A stacked column chart is a better choice when readers need both levels at the same time.",
    components: [
      "Summary columns: the number of eclipses in each century",
      "Detail columns: the eclipses of one century by type",
      "Data labels: the exact number above each column",
      "Subtitle: the note that a column opens its details",
      "Back button: the return to the summary",
    ],
    bestFor: [
      "Sales reporting: annual revenue with a view of each month",
      "Cost accounting: costs by department, then by account",
      "E-commerce: orders by category, then by product",
      "Help desks: tickets by team, then by subject",
      "Digital analytics: visits by country, then by city",
    ],
  },
};
