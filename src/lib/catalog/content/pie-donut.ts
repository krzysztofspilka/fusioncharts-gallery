import type { ChartContent } from "@/lib/catalog/types";

export const pieDonutContent: Record<string, ChartContent> = {
  "pie-chart": {
    description:
      "A pie chart shows how one whole divides into parts. Each slice represents one part, and the angle of the slice represents its share of the total. The chart gives an approximate impression, such as a half or a quarter.\n\nThis example shows the composition of the Earth's crust by weight. Oxygen accounts for almost half, at 46.6%. Oxygen and silicon together account for about three quarters.\n\nA pie chart is suitable for five or six slices, with a final slice for all smaller parts. A bar chart is a better choice when shares are close or when their order matters.",
    components: [
      "Slices: one for each element, with an angle that represents its share by weight",
      "Remainder slice: all other elements combined",
      "Data labels: the name and percentage of each slice",
      "Legend: the color of each element",
    ],
    bestFor: [
      "Finance: operating costs by category for one year",
      "Digital marketing: website visits by traffic source",
      "Survey research: answers to a question with two or three options",
      "Retail: revenue by product category for one month",
      "IT administration: storage used by file type",
    ],
  },
  "donut-chart": {
    description:
      "A donut chart is a pie chart with an open center. The ring shows the share of each part, and the center provides space for a key figure.\n\nThis example shows the composition of the atmosphere of Mars. The center states the share of carbon dioxide, 95.1%, which fills almost the entire ring. Oxygen accounts for only 0.16%, which is too small to be visible as a segment.\n\nA donut chart does not suit data in which the small parts matter and one part dominates. A table is a better choice, or a bar chart without the dominant part.",
    components: [
      "Ring segments: one for each gas, with an arc that represents its share by volume",
      "Center label: the key figure, here the share of carbon dioxide",
      "Data labels: the name and percentage of each gas",
      "Legend: the color of each gas",
    ],
    bestFor: [
      "Procurement: spending by supplier category, with total spend in the center",
      "Web analytics: sessions by device type, with total sessions in the center",
      "Energy: daily generation by source, with total output in the center",
      "Human resources: headcount by office, with the total workforce in the center",
      "Software delivery: open work by status, with percent complete in the center",
    ],
  },
  "pie-3d": {
    description:
      "A 3D pie chart is a pie chart that is tilted and drawn with depth. The slices still represent shares of one whole, but the perspective enlarges those at the front and reduces those at the back.\n\nThis example shows the 36 plays in Shakespeare's First Folio of 1623. The book contains 14 comedies and 12 tragedies. The slice for the tragedies nevertheless appears at least as large, because it is at the front.\n\nA 3D pie chart is suitable for three or four slices with printed values. A flat pie chart or a bar chart is a better choice when readers compare the slices.",
    components: [
      "Slices: one for each type of play, with an angle that represents the number of plays",
      "Depth: the visible side of the slices, which does not represent data",
      "Data labels: the name and number of plays for each slice",
      "Legend: the color of each type of play",
    ],
    bestFor: [
      "Nonprofits: use of donations on a printed flyer",
      "Nutrition education: food groups of a daily diet on a classroom poster",
      "Event management: guests by country on a welcome screen",
      "Corporate communications: revenue of three product groups in a presentation",
      "Tourism: visitors by season in a regional brochure",
    ],
  },
  "donut-3d": {
    description:
      "A 3D donut chart shows the parts of a whole as a solid ring with depth. The open center holds the total or another key figure.\n\nThis example shows the salt in a kilogram of seawater, with the total of 35 g in the center. Chloride and sodium together account for more than 85% of the salt. Table salt consists of the same two substances.\n\nThe tilt makes the segments at the front appear larger than those at the back, so the labels must carry the values. A flat donut chart is a better choice for dashboards in daily use.",
    components: [
      "Ring segments: one for each dissolved substance, with an arc that represents its mass",
      "Ring depth: the visible side of the ring, which does not represent a value",
      "Center figure: the total mass of salt in one kilogram of seawater",
      "Data labels: the name of each substance and its mass in grams",
      "Legend: the color of each substance",
    ],
    bestFor: [
      "Investment funds: asset allocation on a printed fact sheet",
      "Food industry: nutrients in one serving, with total calories in the center",
      "Construction: materials in a building by weight, with the total in the center",
      "Charities: donations by source in an annual report",
      "Travel: cost components of a trip, with the full price in the center",
    ],
  },
  "pie-styling": {
    description:
      "A styled pie chart uses visual formatting to emphasize one slice of a pie. The main slice is separated from the others and filled with stripes, so the emphasis remains visible in black and white. Thin connector lines keep the labels of narrow slices readable.\n\nThis example shows the mass of the planets. Jupiter accounts for 71.2% of the total, about two and a half times the mass of all the other planets combined. The four rocky planets together account for 0.4%.\n\nThe emphasis is effective for one slice only. A bar chart is a better choice when two or three categories require emphasis.",
    components: [
      "Highlighted slice: the largest share, separated from the pie and filled with stripes",
      "Plain slices: the other planets, in solid colors",
      "Connector lines: thin lines from the slices to their labels",
      "Data labels: the name of each planet and its percentage of the total mass",
      "Legend: the color of each planet and of the rocky group",
    ],
    bestFor: [
      "Sales: revenue share of the largest customer",
      "Politics: vote share of the leading party after an election",
      "Market analysis: market share of one company among its competitors",
      "Cloud operations: share of the total cost that one service causes",
      "Energy policy: share of electricity from the main source",
    ],
  },
  "multi-level-pie": {
    description:
      "A multi-level pie chart shows a hierarchy as concentric rings. The center represents the whole, and each ring outward divides the groups of the previous ring into smaller parts.\n\nThis example shows the human genome by the length of its chromosomes. The inner ring separates the 22 autosomes from the X and Y chromosomes, and the outer ring shows each chromosome. The numbering follows size only approximately: chromosome 21 is shorter than chromosome 22.\n\nA multi-level pie chart is suitable for two or three rings, because the outer slices become narrow. A treemap uses the space better for deeper hierarchies or long names.",
    components: [
      "Center: the whole genome and its total length",
      "Inner ring: the two main groups of chromosomes",
      "Outer ring: one slice for each chromosome, next to its group",
      "Slice angle: the length of the chromosome in millions of base pairs",
      "Tooltip: the full name, the length and the share of the whole",
    ],
    bestFor: [
      "Public finance: budget by department and then by project",
      "E-commerce: sales by category and then by product",
      "Human resources: workforce by country and then by office",
      "IT administration: storage by folder and then by subfolder",
      "Libraries: holdings by subject and then by topic",
    ],
  },
  "funnel": {
    description:
      "A funnel chart shows how many people or items remain after each stage of a process. Each stage is a part of the stage before, so the shape narrows from top to bottom. The chart identifies the stage with the largest loss.\n\nThis example shows the people who traveled to the Moon between 1968 and 2026. Of the 28 travelers, 12 walked on the surface and 6 rode the lunar rover. The largest loss, 16 people, occurs between the first and the second stage.\n\nA funnel chart is valid only when every stage is contained in the one before. A sorted bar chart is a better choice for two groups or for exact losses.",
    components: [
      "Slices: one for each step between two stages, with a height that represents the loss",
      "Slice width: the number of people who remain at a stage",
      "Stage labels: the name and number of people for each stage",
      "Tooltip: the exact number of people at the stage",
    ],
    bestFor: [
      "Sales: opportunities from first contact to signed contract",
      "E-commerce: sessions from product page to paid order",
      "Recruitment: candidates from application to job offer",
      "Email marketing: recipients from delivery to click",
      "Healthcare: patients from screening invitation to completed test",
    ],
  },
  "pyramid": {
    description:
      "A pyramid chart shows ordered levels as stacked layers, with the largest at the base. The height of a layer represents its value. The wide base appears larger than its value, so readers must compare heights rather than areas.\n\nThis example shows the energy at each feeding level of a spring in Florida. Plants capture 20,810 kcal per square meter in a year. Only 21 kcal reach the fish at the top level.\n\nThe small layers near the tip are difficult to read. A bar chart with a logarithmic scale is a better choice when those layers matter.",
    components: [
      "Layers: one for each feeding level, with a height that represents its energy",
      "Base: the plants, which capture the most energy",
      "Tip: the top carnivores, which receive the least energy",
      "Layer labels: the name and energy of each level",
    ],
    bestFor: [
      "Human resources: employees by grade, from entry level to the board",
      "Occupational safety: incidents by severity, from near misses to serious accidents",
      "Subscription services: customers by plan, from free to premium",
      "Ecology: animals at each feeding level of a habitat",
      "Language schools: learners by level, from beginner to expert",
    ],
  },
  "semi-circle-donut": {
    description:
      "A semi-circle donut chart shows the parts of a whole as half a ring. The chart needs about half the height of a full donut chart, and the total fits below the arch.\n\nThis example divides one year into the four northern seasons. Summer is the longest at 93.65 days, and winter is the shortest at 88.98 days. The difference of almost five days is visible only in the labels.\n\nA semi-circle donut chart is suitable for three or four parts that differ clearly. A small table is a better choice for values that are close together.",
    components: [
      "Arc segments: one for each season, with a length that represents its days",
      "Center text: the length of the full year in days",
      "Data labels: the name and number of days of each season",
      "Tooltip: the share of the year that each season covers",
    ],
    bestFor: [
      "Politics: seats in a parliament by party",
      "Finance: budget spent and budget remaining",
      "Project management: tasks completed and tasks open",
      "Hospitality: occupied and vacant rooms in a hotel",
      "Customer research: satisfied and dissatisfied respondents",
    ],
  },
  "nightingale-rose": {
    description:
      "A Nightingale rose is a circular chart with wedges of equal angle. The radius of each wedge represents its value. Florence Nightingale made the form well known in 1858.\n\nThis example shows the hours of sunshine by month in Abisko, in the far north of Sweden. June has the most sunshine, with 232 hours, while December and January have none. The circle places December next to January, so the yearly cycle is continuous.\n\nA wedge with twice the radius covers four times the area, so large values appear even larger. A column chart is a better choice when an exact comparison is required.",
    components: [
      "Wedges: one for each month, with a radius that represents the hours of sunshine",
      "Wedge colors: from blue for the darkest months to orange for the sunniest",
      "Month labels: the names of the months around the circle",
      "Grid rings: equal steps of the value from the center outward",
    ],
    bestFor: [
      "Climatology: rainfall by month at a weather station",
      "Tourism: overnight stays by month in a resort region",
      "Retail: transactions by hour of the day",
      "Epidemiology: reported cases of influenza by month",
      "Agriculture: labor hours by month on a farm",
    ],
  },
  "waffle-chart": {
    description:
      "A waffle chart shows percentages as a grid of 100 squares. Each square represents one percent, and its color identifies the part it belongs to. Readers can count the squares instead of estimating an angle.\n\nThis example shows the composition of the universe. Dark energy fills 68 squares, and dark matter fills 27. The last five squares, at the bottom of the grid, represent ordinary matter, which includes every star and planet.\n\nA waffle chart is suitable for a few parts with whole percentages. A bar chart is a better choice for many parts or for decimal values.",
    components: [
      "Squares: 100 cells, each of which represents one percent of the whole",
      "Square colors: the part of the universe that a square belongs to",
      "Grid: ten rows of ten squares, filled from the top",
      "Legend: the name and percentage of each part",
    ],
    bestFor: [
      "Healthcare: patients in every 100 who have a condition",
      "Public policy: homes in every 100 with a fiber connection",
      "Charities: use of every 100 dollars donated",
      "Education: share of students who passed an exam",
      "Survey research: share of respondents who agree with a statement",
    ],
  },
};
