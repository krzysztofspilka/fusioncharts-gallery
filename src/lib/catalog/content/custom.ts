import type { ChartContent } from "@/lib/catalog/types";

export const customContent: Record<string, ChartContent> = {
  "choropleth-globe": {
    description:
      "A choropleth globe shades each country on a globe by its value. The colors form steps, and a legend links each step to a range of values. Unlike most flat maps, a globe does not enlarge the countries near the poles.\n\nThis example shows the share of electricity that came from renewable sources in 2024. Brazil and Norway are in the highest step, at 80% or more. Countries where the two data sources disagree are gray.\n\nA globe shows only one half of the world at a time. A flat choropleth map is a better choice when all countries must be visible at once.",
    components: [
      "Countries: areas filled with the color of their step",
      "Color steps: five ranges of 20 percentage points each",
      "Gray areas: countries without data or with sources that differ",
      "Legend: the range of values behind each color",
      "Tooltip: the name of the country and its exact share",
      "Rotation: a globe that turns on its own or when a user drags it",
    ],
    bestFor: [
      "Energy: share of renewable electricity by country",
      "Public health: vaccination coverage by country in a global program",
      "Education: primary school completion rate by country",
      "Banking: central bank interest rates around the world",
      "Corporate reporting: revenue by country in an annual report",
    ],
  },
  "violin-plot": {
    description:
      "A violin plot shows the distribution of a numeric variable for each group. The width of a violin at any value represents the density of observations near that value. A bar and a dot inside the violin mark the middle half of the values and the median.\n\nThis example compares the body mass of 342 adult penguins from three species. The Gentoo violin has two peaks, near 4,800 g and 5,500 g, because females and males differ in size.\n\nThe curve is a smoothed estimate and requires enough observations to be reliable. For fewer than about 30 observations per group, a beeswarm chart is a better choice because it plots every value.",
    components: [
      "Violins: one for each species, with a width that represents density",
      "Inner bars: the range of the middle half of the values",
      "Median dots: the middle value of each species",
      "Value axis: the body mass in grams",
      "Group labels: the species below each violin",
      "Smoothing note: the method and the bandwidth behind the curves",
    ],
    bestFor: [
      "Clinical research: change in blood pressure by treatment group",
      "Human resources: distribution of salaries by pay grade",
      "Software performance: response times before and after a release",
      "Education: exam scores by school",
      "Manufacturing: diameters of parts by machine",
    ],
  },
  "candlevolume": {
    description:
      "A CandleVolume chart is a candlestick chart in which the width of each candle represents a second value. On a price chart, the second value is the trading volume, so a wide candle marks a price change with heavy trading.\n\nThis example applies the format to the weather in Rotterdam in March and April 2023. Each candle runs from the morning temperature to the evening temperature, and its width represents the rainfall. The widest candle is 23 April, with 23 mm of rain.\n\nCandles of different widths make the date axis uneven. A candlestick chart with a separate volume panel is a better choice when the dates must be evenly spaced.",
    components: [
      "Candle bodies: the range between the temperatures at 06:00 and 18:00 UTC",
      "Candle widths: the rainfall of the day, with a minimum width for dry days",
      "Wicks: the lowest and the highest temperature of the day",
      "Colors: one for days that became warmer and one for days that became cooler",
      "Value axis: the temperature in °C",
      "Date labels: selected days below the candles",
    ],
    bestFor: [
      "Equity trading: daily price ranges with the volume behind each session",
      "Power markets: price movement by delivery hour with the energy traded",
      "Commodities: weekly copper prices with exchange turnover",
      "Digital assets: price changes of a coin with its traded volume",
      "Meteorology: daily temperature range with rainfall",
    ],
  },
  "flame-chart": {
    description:
      "A flame chart displays a hierarchy of durations as rows of blocks. The bottom row represents the total, and each row above divides the blocks below it into their parts. The width of a block represents its duration.\n\nThis example divides the 195 hours of the Apollo 11 mission, from launch to splashdown. The outbound and homeward phases account for more than two thirds of the time. The moonwalk is a narrow block of 2 hours 31 minutes.\n\nA flame chart is suitable for data with several levels. For a single level, a bar chart presents the same information in a more familiar form.",
    components: [
      "Base block: the total duration of the mission",
      "Upper blocks: the phases and their parts, with one level per row",
      "Block widths: the time that each part takes",
      "Time scale: the hours since launch, with a mark for every 24 hours",
      "Block labels: the names of the blocks that are wide enough",
      "Tooltip: the exact duration and its share of the mission",
    ],
    bestFor: [
      "Software engineering: processor time by function call",
      "Assembly plants: cycle time by production step and sub-step",
      "Professional services: billable hours by phase and task",
      "Surgery departments: operating room time by stage of a procedure",
      "Cloud operations: latency of a request by service and internal call",
    ],
  },
  "partition-chart": {
    description:
      "A partition chart displays a hierarchy as adjacent columns of blocks. The first column holds the whole, and each further column divides it into smaller parts. The height of a block represents its value at every level.\n\nThis example divides the 4,567 million years of Earth's history into eons and eras. The era since the extinction of the dinosaurs is the smallest block. Its 66 million years represent 1.4% of the total.\n\nThe names remain horizontal, unlike in a sunburst chart. Very thin blocks have no room for a label, so a treemap is a better choice for dozens of small parts.",
    components: [
      "First column: the whole, with its total",
      "Blocks: the parts at each level, with a height that represents the value",
      "Columns: the levels of the hierarchy, from left to right",
      "Colors: one for each eon, with softer shades for its eras",
      "Block labels: the name and the length in millions of years",
      "Tooltip: the value and share of a block, including blocks without a label",
    ],
    bestFor: [
      "Management accounting: operating costs by division and cost center",
      "IT storage: disk usage by folder and subfolder",
      "Department stores: floor space by department and product range",
      "Biology: number of species by order and family",
      "Web analytics: page views by section of a site",
    ],
  },
  "wind-rose": {
    description:
      "A wind rose shows how often the wind blows from each direction and at what speed. Each petal points to the direction that the wind comes from, and its length represents the share of hours. The colored segments of a petal represent ranges of speed.\n\nThis example summarizes five years of hourly reports from Gibraltar airport. The wind comes from the east in 26% of the hours and from the west in 21.5%. Wind from the north or the south is rare.\n\nA wind rose describes typical conditions over a long period. A compass gauge is a better choice for the wind direction at the present moment.",
    components: [
      "Petals: 16 directions, with a length that represents frequency",
      "Segments: ranges of wind speed in meters per second",
      "Direction labels: the points of the compass",
      "Rings: the scale for the share of hours",
      "Legend: the color of each speed range",
    ],
    bestFor: [
      "Airport planning: runway orientation based on prevailing winds",
      "Architecture: placement of entrances and terraces",
      "Wind energy: siting and spacing of turbines",
      "Sailing: course planning at a regatta venue",
      "Environmental consulting: likely direction of smoke and odors from a plant",
    ],
  },
  "dotted-globe": {
    description:
      "A dotted globe represents land as evenly spaced dots on a sphere. The pattern identifies the continents without borders or labels.\n\nThis example spreads 5,000 dots evenly over the surface of Earth and draws only the dots on land. The result is 1,455 dots, or 29%, which is the share of the surface that is land.\n\nA dotted globe has too little detail for a comparison of places. A choropleth globe is a better choice for values by country, and a globe with bubbles for values by city.",
    components: [
      "Sphere: a dark background that represents the oceans",
      "Dots: land, with each dot standing for an equal area",
      "Dot colors: four bands of latitude",
      "Rotation: a change of the visible side when a user drags the globe",
    ],
    bestFor: [
      "Corporate websites: header image for a page about worldwide operations",
      "Telecommunications: illustration of global coverage on a product page",
      "Geography teaching: proportion of land and ocean on Earth",
      "Event management: opening slide of an international conference",
      "Logistics: background for global shipment figures",
    ],
  },
  "globe-with-flight-arcs": {
    description:
      "A globe with flight arcs shows connections between places as curves above the surface. Each arc follows the shortest path between two points, which often looks like a detour on a flat map.\n\nThis example shows the 17 flights of Solar Impulse, the first aircraft to circle the world on solar power alone. The thickest arc is the flight from Japan to Hawaii, which lasted almost 118 hours.\n\nArcs remain readable for up to a few dozen routes. A flat flow map is a better choice for hundreds of connections.",
    components: [
      "Arcs: one for each flight, with a thickness that represents flight time",
      "Arc colors: the year of the flight, 2015 or 2016",
      "Stops: circles at the landing sites",
      "Legend: the color of each year and a scale for the thickness",
      "Tooltip: the route of a flight with its duration and distance",
      "Globe: land and country borders, which turn when a user drags them",
    ],
    bestFor: [
      "Airlines: routes from one hub by number of weekly flights",
      "Maritime shipping: trade lanes between ports by cargo volume",
      "Network operations: data traffic between countries",
      "International trade: export value by main partner country",
      "Tour operators: legs of an itinerary by distance",
    ],
  },
  "globe-with-bubbles": {
    description:
      "A globe with bubbles places a circle on each location, and the area of the circle represents a value. The size of a country does not affect the size of its circles.\n\nThis example shows visitors to 12 of the most visited art museums in 2025. The Louvre in Paris leads with 9 million visitors, followed by the Shanghai Museum with 7 million.\n\nCircles overlap where locations are close together, as in Europe. A bar chart is a better choice when the exact ranking matters more than the location.",
    components: [
      "Bubbles: one for each museum, with an area that represents visitors",
      "Bubble colors: the region of the museum",
      "Size legend: sample circles for typical values",
      "Region legend: the color of each region",
      "Tooltip: the name of the museum and its number of visitors",
      "Globe: a rotating base map with country borders",
    ],
    bestFor: [
      "Retail chains: store revenue by city",
      "Tourism: annual visitors by destination",
      "Seismology: earthquakes by location and magnitude",
      "Supply chain: warehouse throughput by site",
      "Workplace management: number of employees by office location",
    ],
  },
  "globe-with-3d-columns": {
    description:
      "A globe with 3D columns displays the value of each location as a column that rises from the surface. The length of a column represents the value, and its color repeats the value in steps.\n\nThis example shows the tallest completed building in each of 13 cities. The building in Dubai leads at 828 m, followed by the one in Mecca at 601 m.\n\nThe viewing angle changes the apparent length of a column, so a column in the center of the globe looks short. A globe with bubbles or a bar chart is a better choice for the comparison of exact values.",
    components: [
      "Columns: one for each city, with a length that represents height",
      "Column caps: light dots that mark the upper end of each column",
      "Color steps: five ranges of height, each of which covers 170 m",
      "Legend: the range of heights behind each color",
      "Tooltip: the city and the height of its tallest building",
    ],
    bestFor: [
      "Real estate: height of the tallest building by city",
      "Demographics: population of the largest cities in the world",
      "Trade fairs: key figures by location on a large screen",
      "Power generation: annual output of plants by site",
      "Broadcasting: opening graphic for a report on world cities",
    ],
  },
  "day-and-night-globe": {
    description:
      "A day and night globe shows which half of Earth receives sunlight at a given moment. A shadow covers the half that faces away from the Sun, and lighter layers at its edge represent twilight.\n\nThis example shows the December solstice of 2026, at 20:50 UTC on 21 December. New York still has sunlight, while London has been dark for hours. The Arctic remains in shadow for the whole day.\n\nA globe displays only one side of Earth. A day and night map is a better choice when the whole world must be visible.",
    components: [
      "Globe: land and oceans, which turn when a user drags them",
      "Night area: the half of Earth without sunlight",
      "Twilight layers: the gradual transition from day to night",
      "Sun marker: the point where the Sun is directly overhead",
      "Time label: the date and time of the view in UTC",
    ],
    bestFor: [
      "Science education: the cause of the seasons",
      "Customer support: offices that are in daytime hours",
      "Aviation: night segments of long-haul flights",
      "Astronomy: hours of darkness at an observation site",
      "Solar energy: regions that can generate power at a given hour",
    ],
  },
  "day-and-night-map": {
    description:
      "A day and night map shows daylight and darkness across the whole world on a flat projection. The boundary between day and night appears as a wave, and its shape changes with the season.\n\nThis example shows the June solstice of 2026, at 08:24 UTC on 21 June. The Arctic receives sunlight for the whole day, and the area around the South Pole remains dark.\n\nThe wave shape is a result of the flat projection. A day and night globe is a better choice for an explanation of the geometry.",
    components: [
      "World map: land and country borders on a flat grid",
      "Night shading: the region where the Sun is below the horizon",
      "Twilight bands: lighter shades between day and full night",
      "Sun symbol: the place with the Sun directly overhead",
      "Timestamp: the moment that the map represents",
    ],
    bestFor: [
      "Operations centers: wall display for teams in several time zones",
      "Global service desks: handover of work between regional offices",
      "Merchant shipping: vessels that reach port after dark",
      "Radio communication: hours with favorable long-distance reception",
      "Business travel: daytime hours at a destination before a call",
    ],
  },
  "pixel-map": {
    description:
      "A pixel map represents land as a grid of equal squares. The map omits coastlines and small islands, so broad patterns stand out from geographic detail.\n\nThis example colors the land by hours of daylight on 21 June 2026. The colors form horizontal bands because day length depends on latitude. Cape Town receives 9 hours 54 minutes of daylight, compared with 16 hours 38 minutes in London.\n\nSmall countries can be missing from the grid. A standard choropleth map is a better choice when readers look for a specific country.",
    components: [
      "Squares: land, with one square for each cell of the grid",
      "Colors: four ranges of daylight hours",
      "Legend: the range of hours behind each color",
    ],
    bestFor: [
      "Climate services: zones of temperature or rainfall",
      "Web design: light world map as an illustration on a landing page",
      "Ecology: distribution of forests and deserts",
      "Marketing: sales regions in a presentation",
      "School publishing: climate zones in a textbook",
    ],
  },
  "world-map-projections": {
    description:
      "World map projections are methods for drawing the curved surface of Earth on a flat plane. Every projection distorts the size or the shape of countries, so the choice of projection affects how readers interpret a map.\n\nThis example draws the same world map in four projections. Africa is 14 times larger than Greenland, yet the two have a similar size in the Mercator projection.\n\nThe Mercator projection is suitable for street maps and navigation. A projection that preserves area, such as Equal Earth, is a better choice for maps that color countries by value.",
    components: [
      "Projection menu: Natural Earth, Equal Earth, Mercator or Equirectangular",
      "Countries: colored shapes that change with the projection",
      "Borders: lines between neighboring countries",
      "Grid: lines of latitude and longitude every 20 degrees",
      "Tooltip: the name of a country, with the area of Greenland for reference",
    ],
    bestFor: [
      "Cartography: selection of a base map for an atlas",
      "Journalism: review of a world map before publication",
      "Epidemiology: disease maps that require true areas",
      "Navigation: charts that require true directions",
      "Teacher training: lessons on the distortion of maps",
    ],
  },
  "word-cloud": {
    description:
      "A word cloud displays the words of a text in sizes that represent their frequency. The most frequent words are the largest, which gives an overview of the main topics.\n\nThis example shows the 50 most used words in the Universal Declaration of Human Rights. The word \"right\" appears 33 times and the word \"everyone\" 30 times. Common words such as \"the\" are excluded.\n\nLong words look larger than short words with the same frequency. A bar chart is a better choice when readers compare exact counts.",
    components: [
      "Words: the most used terms, with a size that represents the count",
      "Position: the most frequent words near the center",
      "Colors: separation of neighboring words, without further meaning",
      "Tooltip: the exact number of uses of a word",
    ],
    bestFor: [
      "Market research: recurring themes in open survey answers",
      "Service desks: frequent terms in the tickets of one week",
      "Political science: repeated words in the speeches of a candidate",
      "Literature courses: main topics of a novel before a discussion",
      "Workshop facilitation: ideas collected from the participants",
    ],
  },
  "radar-heat-map": {
    description:
      "A radar heat map is a heat map in circular form, with hours around the circle and months as rings. The color of a cell represents its value. The circular layout keeps the hours before and after midnight next to each other.\n\nThis example shows the share of weather reports with thunder in Singapore. The highest values occur between 14:00 and 18:00. April has the peak, with thunder in 17% of the reports between 16:00 and 17:00.\n\nOuter cells are larger than inner cells, which can exaggerate their importance. A rectangular heat map is a better choice when readers compare individual cells.",
    components: [
      "Cells: one for each combination of hour and month",
      "Rings: the months, from January at the center to December at the edge",
      "Hour labels: a 24-hour clock around the circle",
      "Color scale: the share of reports with thunder, from 0% to 20%",
      "Tooltip: the exact share for one hour and month",
    ],
    bestFor: [
      "Electricity supply: demand by hour and month",
      "Public transport: passenger numbers by hour and weekday",
      "Emergency care: patient arrivals by hour and day of the week",
      "Online media: page visits by hour and weekday",
      "Food service: restaurant orders by hour and season",
    ],
  },
  "voronoi-treemap": {
    description:
      "A Voronoi treemap divides a shape into irregular cells, and the area of each cell represents a value. The cells of one group lie next to each other and share a color.\n\nThis example shows the coffee production of the world in 2024/25. Brazil accounts for 37% of the total, more than twice the share of Vietnam.\n\nThe irregular outlines attract attention, but small cells are difficult to rank. A standard treemap is a better choice for analysis, because straight edges make areas easier to compare.",
    components: [
      "Cells: producing countries, with an area that represents the harvest",
      "Groups: regions of production, each with its own color",
      "Cell labels: the country and its production in millions of bags",
      "Legend: the color and the total of each region",
      "Tooltip: the share of a country in world production",
    ],
    bestFor: [
      "Magazine publishing: market shares by brand on a double page",
      "Agriculture: harvest of a crop by country and region",
      "Asset management: portfolio holdings by sector",
      "Public finance: a poster of budget items by ministry",
      "Museums: size of a collection by department on an exhibition panel",
    ],
  },
  "curved-columns": {
    description:
      "Curved columns are a decorative variant of the column chart in which each column narrows to a peak. The height of the peak represents the value, and the width has no meaning.\n\nThis example compares the highest mountain on each of the seven continents. Everest leads at 8,849 m. Vinson and Puncak Jaya, the two lowest, differ by only 8 m.\n\nThe pointed shapes make small differences difficult to read, so data labels are necessary. A standard column chart is a better choice for precise comparison.",
    components: [
      "Peaks: one for each mountain, with a height that represents elevation",
      "Value axis: the height above sea level in meters",
      "Data labels: the exact height above each peak",
      "Category labels: the name of the mountain and its continent",
    ],
    bestFor: [
      "Travel publishing: heights of towers or waterfalls in a guidebook",
      "Corporate communications: a few headline figures on a landing page",
      "Primary education: heights of animals or buildings in a worksheet",
      "Social media: world records in one sport by discipline",
      "Sales conferences: annual revenue by region on a keynote slide",
    ],
  },
  "pictorial-stacked": {
    description:
      "A pictorial stacked chart fills the outline of an object with layers. The height of each layer represents the share of one component, and the outline identifies the subject.\n\nThis example compares the composition of the human body by weight and by number of atoms. Oxygen accounts for 65% of the weight, while hydrogen accounts for 61.3% of the atoms.\n\nThe area of a layer also depends on the width of the figure, so only the height represents the share. Two stacked columns are a better choice for precise comparison.",
    components: [
      "Figures: two outlines of the same body, one for each measure",
      "Layers: chemical elements, with a height that represents the share",
      "Data labels: the percentage beside each layer",
      "Legend: the color of each element",
      "Figure titles: the measure that each outline shows",
    ],
    bestFor: [
      "Health education: water content of the human body",
      "Food and beverage: ingredients of a drink inside the outline of a bottle",
      "Battery manufacturing: materials of a cell by share of weight",
      "Waste management: contents of a household bin by material",
      "Earth science: layers of the atmosphere or of a soil profile",
    ],
  },
  "isotype-chart": {
    description:
      "An isotype chart represents quantities with repeated icons. Each icon stands for a fixed number, and the count of colored icons represents the value.\n\nThis example presents the world as 10 people. About nine of them have electricity at home, and about seven use the internet. The last colored figure is partly filled, so 74% appears as seven figures and part of an eighth.\n\nAn isotype chart is suitable for shares and small counts. A bar chart is a better choice for ten or more categories, and a line chart for changes over time.",
    components: [
      "Icons: ten figures in each row, each of which represents 10% of people",
      "Colored icons: the share of people to whom the measure applies",
      "Row labels: the name of each measure",
      "Data labels: the exact percentage and its rounded equivalent in people",
      "Key: the number of people that one figure represents",
    ],
    bestFor: [
      "Vaccination programs: coverage expressed as people out of ten",
      "Nonprofit organizations: access to clean water in a fundraising report",
      "Opinion research: number of respondents out of ten who support a proposal",
      "Visitor centers: panels with facts for readers of all ages",
      "Internal communications: participation rate of an employee survey",
    ],
  },
  "pictorial-bar": {
    description:
      "A pictorial bar chart replaces the bars of a bar chart with drawings of the subject. The filled part of each drawing represents the value.\n\nThis example shows the battery-electric share of new cars in 2025, with one battery for each of six countries. Norway has the highest share at 95.9%, ahead of Denmark at 68.5%. The share in the United Kingdom is below 25%.\n\nThe object requires straight sides, because a round shape distorts the scale. A standard bar chart is a better choice for long lists, such as 20 countries.",
    components: [
      "Batteries: one for each country, on a scale from 0% to 100%",
      "Fill levels: the share of new cars that are battery-electric",
      "Data labels: the exact percentage above each battery",
      "Category labels: the names of the countries",
    ],
    bestFor: [
      "Energy storage: state of charge by site",
      "Water management: reservoir levels by dam",
      "Charity campaigns: progress toward the donation target by team",
      "Automotive: electric share of vehicle sales by market",
      "Beverage industry: return rate of bottles by city",
    ],
  },
  "honeycomb-tile-map": {
    description:
      "A honeycomb tile map represents each region as a hexagon of equal size, placed close to its geographic position. Equal tiles keep small regions visible and prevent large ones from dominating the map.\n\nThis example shows when each of the 27 countries joined the European Union. The tile of Malta is as large as the tile of France. The largest group is 2004, when ten countries joined.\n\nReaders need time to locate a region, so each tile requires a short label. A geographic map is a better choice when distances or shared borders matter.",
    components: [
      "Hexagons: member countries, all of the same size",
      "Tile labels: the country code and the year of accession",
      "Colors: four periods of accession",
      "Legend: the period behind each color",
      "Tooltip: the full name of the country",
    ],
    bestFor: [
      "Politics: election results by constituency",
      "Health administration: waiting times for treatment by region",
      "Sales management: target achievement by territory",
      "Education policy: student performance by country",
      "Insurance: frequency of claims by state",
    ],
  },
};
