import type { ChartContent } from "@/lib/catalog/types";

export const relationshipContent: Record<string, ChartContent> = {
  "heat-map": {
    description:
      "A heat map represents the values of a table as colors. The rows and columns are two categories, and the color of each cell represents the value where they meet. Patterns that are difficult to find in a table of numbers become visible.\n\nThis example counts the chemical elements by periodic-table block and era of discovery. The 1800s have the highest count in every block, with 50 of the 118 elements in total. The highest single value, 16, belongs to the p-block in that century.\n\nColors show patterns well but exact values poorly, so data labels are advisable when the figures matter. For a table with only two or three rows, a multi-series column chart is a better choice.",
    components: [
      "Cells: the number of elements for one block and one era",
      "Rows: the four blocks of the periodic table",
      "Columns: the eras of discovery, from before 1700 to 1950 onwards",
      "Data labels: the exact count in each cell",
      "Color legend: the scale from fewer elements to more",
    ],
    bestFor: [
      "Customer support: calls by weekday and hour",
      "Retail: sales by store and product group",
      "Web analytics: visits by country and month",
      "Human resources: absences by team and week",
      "Manufacturing: defects by machine and shift",
    ],
  },
  "advanced-heat-map": {
    description:
      "An advanced heat map shows how a value develops for many items over a long period. Each row represents one item and each column one year. Sorted rows and a color scale with unequal steps make early and late developments visible in the same chart.\n\nThis example shows the share of electricity from solar power in 25 countries over 15 years. The rows follow the year in which a country first reached 1%, so the change of color moves down the chart in steps. Hungary had almost no solar power in 2010 and has the highest share in 2024, at 24.2%.\n\nA color scale with unequal steps requires a clear key. To follow a single country in detail, a line chart is a better choice.",
    components: [
      "Cells: the solar share of one country in one year",
      "Rows: the 25 countries, sorted by the year in which they reached 1%",
      "Columns: the years from 2010 to 2024",
      "Color key: a scale on which each step is about three times the previous one",
      "Dashed line: the date on which the Paris Agreement was adopted",
    ],
    bestFor: [
      "Software: feature adoption by customer and month",
      "Public health: vaccination coverage by region and year",
      "Retail banking: the share of digital payments by branch and quarter",
      "Telecommunications: fiber coverage by municipality and year",
      "Housing: the share of homes with heat pumps by district and year",
    ],
  },
  "tree-map": {
    description:
      "A tree map shows a hierarchy as rectangles inside a larger rectangle. The area of each tile represents its value, and the tiles of one group lie together. The chart is most effective when a few items account for most of the total.\n\nThis example shows the known moons of the planets, grouped by type of planet. Saturn has 293 known moons, more than all other planets combined. The tile for the single moon of Earth is barely visible.\n\nAreas of similar size are difficult to compare, so a bar chart is a better choice for a ranking. When the levels of the hierarchy matter more than the sizes, a sunburst chart is clearer.",
    components: [
      "Tiles: the planets, with an area that represents the number of known moons",
      "Group headers: the type of planet above its tiles",
      "Colors: one for each type of planet",
      "Tile labels: the names of the planets, where the tile offers enough space",
    ],
    bestFor: [
      "IT administration: disk space by folder and file",
      "Asset management: a portfolio by sector and company",
      "Grocery retail: sales by category and product",
      "Government: spending by ministry and program",
      "Web development: the size of a page by file type and file",
    ],
  },
  "sunburst": {
    description:
      "A sunburst chart shows a hierarchy as concentric rings. The center represents the whole, and each ring divides the previous level into its parts. The wider a segment, the larger its share.\n\nThis example divides the 206 bones of the human skeleton by region. More than half of the bones belong to the limbs. The arms and hands contain 60 bones, the same number as the legs and feet.\n\nNarrow segments offer little space, so labels should be short. For more than three or four rings, or for hundreds of items, a tree map is a better choice.",
    components: [
      "Center: the complete skeleton",
      "Inner ring: the two main divisions, the core and the limbs",
      "Outer ring: the regions within each division, such as the spine",
      "Segment width: the number of bones",
      "Colors: one for each main division, in two shades for its regions",
    ],
    bestFor: [
      "Corporate finance: a budget by department and team",
      "Digital marketing: visitor paths from the home page, step by step",
      "Human resources: employees by region and country",
      "Fashion retail: sales by category and brand",
      "Environmental reporting: emissions by sector and source",
    ],
  },
  "sankey-diagram": {
    description:
      "A Sankey diagram shows how a quantity moves from one stage to the next. Each link connects two nodes, and its width represents the amount that flows between them. The amount that enters an intermediate node is equal to the amount that leaves it.\n\nThis example follows the 28 men of Shackleton's Endurance, whose ship sank in the Antarctic ice in 1915. Six men sailed for help in a small boat, and 22 waited on an island. All links end in one node, because every man survived.\n\nA Sankey diagram is useful when a quantity divides or merges. When only the number that remains at each step matters, a funnel chart is a better choice.",
    components: [
      "Nodes: the groups of men and the places they reached",
      "Links: the movement of men from one node to the next",
      "Link width: the number of men",
      "Node labels: the name of each group or place",
      "Legend: the color of each node",
    ],
    bestFor: [
      "E-commerce: visitors from the landing page to purchase or exit",
      "Corporate finance: revenue through costs to net profit",
      "Recruitment: applicants by source and by result of each stage",
      "Logistics: goods from factory through depot to store",
      "Higher education: students from first subject to final degree",
    ],
  },
  "advanced-sankey-diagram": {
    description:
      "An advanced Sankey diagram shows the flows of a complete system across several stages. The width of each link represents its amount, and some links skip a stage. Losses have a node of their own, so the diagram also shows what does not reach the final use.\n\nThis example follows energy in Sweden in 2024 from source to final use. The widest link carries 141.7 TWh from nuclear fuel to thermal plants. Losses amount to about 120 TWh, almost as much as homes and services use.\n\nWith more than about 20 nodes, the links of a Sankey diagram become difficult to follow. Smaller nodes should then be combined.",
    components: [
      "Nodes: the energy sources, conversion steps and final uses",
      "Links: the energy that moves between two nodes",
      "Link width: the amount of energy in TWh",
      "Link colors: a gradient between the colors of the two connected nodes",
      "Losses node: the energy lost at all stages",
    ],
    bestFor: [
      "Energy agencies: national fuel supply by conversion step and final use",
      "Water utilities: water from source through treatment to consumers, with leakage",
      "Public finance: taxes through budgets to public services",
      "Waste management: collected materials by treatment and reuse",
      "Chemical industry: raw materials that become products, by-products or waste",
    ],
  },
  "chord-diagram": {
    description:
      "A chord diagram shows the flows between the members of a group. The members form a circle, and a ribbon connects each pair. The two ends of a ribbon can differ in width, because each direction has its own amount.\n\nThis example shows the electricity traded between Nordic countries in 2025. The length of an arc represents the electricity that a country received, so Denmark has the longest arc. Sweden sent 10.61 TWh to Finland and received 0.66 TWh in return.\n\nThe title or subtitle should state whether an arc represents the amount sent or received. For more than ten members, a heat map is a better choice.",
    components: [
      "Arcs: the countries, with a length that represents the electricity received",
      "Ribbons: the trade between two countries",
      "Ribbon width: the amount in each direction",
      "Labels: the name of each country outside the circle",
      "Subtitle: the meaning of the arc length",
    ],
    bestFor: [
      "International trade: exports between the members of a trade agreement",
      "Telecommunications: customers who change from one provider to another",
      "Human resources: internal transfers between departments",
      "Urban transport: trips between city districts",
      "Banking: payments between member banks",
    ],
  },
  "radar": {
    description:
      "A radar chart compares items on several measures, each with an axis that starts at a common center. The values of one item form a closed shape. A regular shape indicates balanced values, and a sharp point indicates a particular strength.\n\nThis example compares the last two world records in the decathlon across all ten events. Ashton Eaton scored more in every running event, and Kevin Mayer in every throwing event. Each athlete leads in five events, and Mayer has 81 points more in total.\n\nThe order of the axes influences the shape, so the filled area is not a reliable measure. For the scores of a single item, a bar chart is easier to read.",
    components: [
      "Shapes: the scores of the two athletes",
      "Axes: the ten events, arranged around the center",
      "Points: the score in one event, farther from the center for a higher score",
      "Event names: labels in the color of the athlete who scored more",
      "Legend: the two athletes, where pointing at a name fades the other shape",
    ],
    bestFor: [
      "Recruitment: the skills of a candidate against the job profile",
      "Product marketing: two competing products on the same criteria",
      "Sports coaching: two players on the same performance statistics",
      "Quality management: audit scores by area for two consecutive years",
      "Food industry: the flavor profiles of two coffees",
    ],
  },
  "marimekko": {
    description:
      "A Marimekko chart is a stacked column chart in which the width of each column represents the total of its category. The blocks within a column show how that total is divided. The size and the composition of each category are therefore visible together.\n\nThis example shows the four countries with the most World Heritage sites, divided by type of site. Italy has the widest column, with 62 sites. In China about a quarter of the sites are natural, a much larger share than in the other three countries.\n\nA Marimekko chart is suitable for a small number of wide columns. For ten or more narrow columns, a 100% stacked bar chart with totals in the labels is a better choice.",
    components: [
      "Columns: the countries, with a width that represents the total number of sites",
      "Blocks: the share of each type of site within a country",
      "Category axis: the country names with their totals",
      "Value axis: the share of the sites of each country",
      "Legend: the three types of site",
    ],
    bestFor: [
      "Strategy consulting: market size by region, divided by supplier",
      "Corporate finance: revenue by division, divided by product line",
      "Retail: sales by store format, divided by category",
      "Energy: demand by sector, divided by source",
      "Advertising: spending by channel, divided by brand",
    ],
  },
  "calendar-heat-map": {
    description:
      "A calendar heat map shows one value for each day, with weeks as columns and weekdays as rows. The color of a cell represents the value of that day. Weekly patterns appear as horizontal bands, and unusual days as single cells in a different shade.\n\nThis example shows the number of births per day in the United States in the second half of 2003. The two rows for the weekend stay near the low end of the color scale, because fewer births take place on those days. The lowest value, 6,628 on Christmas Day, is about half that of an ordinary Thursday.\n\nA calendar heat map does not show a gradual trend clearly. For the development over several months, a line chart with a seven-day average is a better choice.",
    components: [
      "Cells: the number of births on one day",
      "Rows: the days of the week, from Monday to Sunday",
      "Columns: the weeks, from 30 June 2003",
      "Color legend: the scale from fewer births to more",
      "Tooltips: the date and the exact number of births",
    ],
    bestFor: [
      "Customer support: tickets per day, to plan weekend shifts",
      "Software development: releases per day over a year",
      "Retail: sales per day, with public holidays visible",
      "Fitness applications: minutes of exercise per day",
      "Power supply: electricity consumption per day",
    ],
  },
  "correlation-matrix": {
    description:
      "A correlation matrix shows how closely each pair of measures in a data set is related. Two measures with a value near 1 rise and fall together, while a value near −1 means that one rises as the other falls. A value around 0 indicates no clear relationship.\n\nThis example compares four body measurements of 342 penguins. The strongest correlation, 0.87, is between flipper length and body mass. Each value appears twice, on either side of the diagonal, so half of the matrix is sufficient.\n\nA single coefficient can conceal important details. Before any conclusion about a pair of measures, a scatter plot of that pair is advisable.",
    components: [
      "Cells: the correlation between two measures",
      "Rows and columns: the same four measures in the same order",
      "Diagonal: the correlation of each measure with itself, which is always 1",
      "Data labels: the coefficient with two decimals",
      "Color legend: the scale from −1 to 1",
    ],
    bestFor: [
      "Data science: candidate input variables for a predictive model",
      "Portfolio management: price movements of the shares in a portfolio",
      "Marketing analytics: spending by channel together with sales",
      "Process engineering: machine settings together with product quality",
      "Survey research: answers to related questions in a questionnaire",
    ],
  },
  "confusion-matrix": {
    description:
      "A confusion matrix compares predictions with actual outcomes. One axis represents the prediction and the other the outcome, so correct predictions lie on the diagonal. Every other cell shows one type of error.\n\nThis example evaluates ten forecasts by Punxsutawney Phil, a groundhog that traditionally predicts the end of winter. Three forecasts were correct. In six years the forecast was more winter but spring came early, so most of the errors have the same direction.\n\nA confusion matrix is most useful when one type of error has greater consequences than another. For a quick comparison of two models, a table with a few key rates is sufficient.",
    components: [
      "Cells: the combinations of forecast and outcome, in a stronger color for a higher count",
      "Columns: the forecast, either early spring or more winter",
      "Rows: the actual weather, in the same two categories",
      "Diagonal: the correct forecasts",
      "Data labels: the number of years printed in each cell",
    ],
    bestFor: [
      "Medicine: diagnostic test results against confirmed diagnoses",
      "Banking: payments flagged as fraud against confirmed fraud",
      "Email security: messages marked as spam against actual spam",
      "Manufacturing: automatic inspection results against manual checks",
      "Machine learning: predicted classes against labeled test data",
    ],
  },
  "vertical-sankey": {
    description:
      "A vertical Sankey diagram shows how a total divides from top to bottom. The complete quantity enters at the top, and each level below shows its parts. The width of a link represents its amount, and the layout suits narrow spaces.\n\nThis example follows the sunlight that reaches Earth, about 340 watts per square meter. About 30% is reflected into space, mostly by clouds and air. The land and the sea absorb 163.3 watts per square meter, the largest part of the remainder.\n\nThe vertical layout offers less space for names than the horizontal one. For long names, a horizontal Sankey diagram is a better choice.",
    components: [
      "Nodes: the points at which sunlight is reflected or absorbed",
      "Links: the energy that passes from one level to the next",
      "Link width: the amount in watts per square meter",
      "Levels: three stages, from incoming sunlight to its destination",
      "Node labels: the name inside each node",
    ],
    bestFor: [
      "Hydrology: rainfall that becomes runoff, evaporation or groundwater",
      "Payroll: gross pay divided into taxes, contributions and net pay",
      "Healthcare: patients from first contact to specialist treatment",
      "Metal production: raw material that becomes finished parts or scrap",
      "IT support: tickets from the first line to specialist teams",
    ],
  },
  "org-chart": {
    description:
      "An org chart shows a hierarchy as boxes connected by lines. Each box is placed below the unit to which it belongs. The structure is common in companies, but suits any system in which every item has one parent.\n\nThis example shows part of the family tree of carnivores. Hyenas belong to the cat-like group, although they resemble dogs. Bears belong to the dog-like group.\n\nAn org chart is most legible with three or four levels and short names. When an item has two parents, a network graph is a better choice.",
    components: [
      "Boxes: the groups of animals",
      "Connecting lines: the link between each group and its parent",
      "Levels: three rows, from the order at the top to the families",
      "Colors: one for each main branch",
    ],
    bestFor: [
      "Human resources: teams and their reporting lines",
      "Biology: species and the families to which they belong",
      "IT architecture: a system and its components",
      "Higher education: faculties with their departments and courses",
      "Corporate law: a holding company and its subsidiaries",
    ],
  },
  "risk-matrix": {
    description:
      "A risk matrix assigns a named level to every combination of two categories. The row and the column identify the case, and the color of the cell shows the level that applies. Readers can therefore find the rule for a case quickly.\n\nThis example shows the planetary protection rules for space missions. An orbiter around Mars is subject to medium rules and a lander to strict ones, so that no microbes from Earth reach the planet. For heated asteroids the level is none.\n\nA risk matrix should have no more than four or five levels, because readers must remember the meaning of each color. When the levels come from measurements, a heat map with the values is a better choice.",
    components: [
      "Cells: the level of protection for one target and one type of mission",
      "Rows: the target of the mission, such as Mars",
      "Columns: the type of mission, such as a sample return",
      "Cell labels: the official category, such as IV",
      "Legend: the four levels, from none to strict",
    ],
    bestFor: [
      "Occupational safety: the likelihood of an accident against its severity",
      "IT service management: the urgency of an incident against its impact",
      "Construction: project risks by probability and cost",
      "Hospital hygiene: patient group against required precautions",
      "Data protection: type of data against access rights",
    ],
  },
  "packed-bubble": {
    description:
      "A packed bubble chart shows values as circles placed close together, without axes. The area of a circle represents its value, and its position carries no data. The largest items stand out first.\n\nThis example shows the medals of the 22 most successful teams at the Paris 2024 Olympic Games. The United States leads with 126 medals, followed by China with 91.\n\nCircles of similar size are difficult to rank, so a bar chart is a better choice for exact comparison. When the parts add up to a whole, a tree map is clearer.",
    components: [
      "Circles: one for each team",
      "Circle area: the total number of medals",
      "Flags: the team that each circle represents",
      "Labels: the team names on the largest circles",
      "Tooltips: the number of medals of each kind",
    ],
    bestFor: [
      "Sports media: medals or titles by team",
      "Publishing: page views by article",
      "Brand monitoring: mentions in social media by brand",
      "Procurement: spending by supplier",
      "Event planning: proposed topics by number of votes",
    ],
  },
  "network-graph": {
    description:
      "A network graph shows the relations between items as circles connected by lines. The layout places connected items close together and separates the others, so groups become visible. The exact position of a circle carries no data.\n\nThis example shows 62 dolphins in New Zealand, observed from 1994 to 2001. A line connects two animals that often swim together. Community 1, on the right, is connected to the rest by only a few animals.\n\nWith more than about 100 circles, the lines become too dense to follow. A filter, or a heat map of the connections, is then a better choice.",
    components: [
      "Circles: one for each dolphin, larger for an animal with more companions",
      "Lines: pairs of dolphins that often swim together",
      "Colors: the community of each dolphin",
      "Name labels: the name below each circle",
      "Legend: the four communities",
    ],
    bestFor: [
      "Organizational development: requests for advice between employees",
      "Software architecture: dependencies between services",
      "Fraud prevention: transfers between bank accounts",
      "Academic publishing: researchers who publish together",
      "Wildlife research: associations between animals in a population",
    ],
  },
  "venn-diagram": {
    description:
      "A Venn diagram shows what two or three groups have in common. Each circle represents one group, and an overlap contains the members that belong to more than one. The number in each area gives the count of its members.\n\nThis example compares the countries that have hosted the Olympic Games and the men's World Cup, with separate circles for the Summer and Winter Games. Eight countries have hosted all three events. China is the only country that has hosted both Olympic Games but no World Cup.\n\nA Venn diagram is suitable for no more than three groups. For four or more, a table with check marks is a better choice.",
    components: [
      "Circles: the host countries of each event, not drawn to scale",
      "Overlaps: the countries that have hosted more than one event",
      "Numbers: the count of countries in each area",
      "Group names: the event that each circle represents",
      "Tooltips: the names of the countries in each area",
    ],
    bestFor: [
      "Marketing: customers who bought one product or both",
      "Talent management: skills that two teams share",
      "Scientific reviews: studies that meet several selection criteria",
      "Education: the common features of two or three concepts",
      "Identity management: users with access to several systems",
    ],
  },
  "arc-diagram": {
    description:
      "An arc diagram shows the links between items that are arranged along one line. Each arc connects two items, and its thickness represents the strength of the link. Short arcs connect neighbors, and long arcs connect distant items.\n\nThis example shows which characters answer each other in A Midsummer Night's Dream by Shakespeare. The thickest arc connects Bottom and Quince, with 47 replies. Most arcs are short, because the characters speak mainly within their own group.\n\nThe order of the items determines how readable an arc diagram is, so related items should be neighbors. When every item has many links, a network graph is a better choice.",
    components: [
      "Dots: the characters, arranged in one row",
      "Arcs: pairs of characters who answer each other",
      "Arc thickness: the number of replies",
      "Dot colors: the group of each character, such as lovers or fairies",
      "Name labels: the character below each dot",
      "Legend: the four groups of characters",
    ],
    bestFor: [
      "Literary studies: dialogue between the characters of a play",
      "Software engineering: calls between the modules of a program",
      "Operations management: handovers between the steps of a process",
      "Genetics: interactions between genes along a chromosome",
      "Rail transport: journeys between the stations of one line",
    ],
  },
  "radial-tree": {
    description:
      "A radial tree shows a hierarchy that extends outward from a center. The first ring contains the main branches, and each further ring contains the items that belong to them. The outer rings offer the most space, which suits a hierarchy that widens at each level.\n\nThis example shows the solar system, from the Sun to the moons with a diameter over 1,000 km. Jupiter has four such moons and Saturn has five. Venus and Mercury have none.\n\nThe angle of a branch carries no data, and names around a circle are more difficult to read. When the names matter, a tree that extends from left to right is a better choice.",
    components: [
      "Center: the Sun, from which all branches start",
      "First ring: the groups of planets, such as the gas giants",
      "Second ring: the planets and dwarf planets",
      "Outer ring: the moons with a diameter over 1,000 km",
      "Connecting lines: the link between each item and its parent",
      "Colors: one for each group",
    ],
    bestFor: [
      "Automotive: a vehicle with its assemblies and parts",
      "Knowledge management: folders and their documents",
      "Linguistics: language families and their languages",
      "Web design: the pages of a site below the home page",
      "Genealogy: the descendants of one ancestor by generation",
    ],
  },
};
