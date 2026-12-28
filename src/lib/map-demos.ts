import type { Pack } from "@/lib/catalog";
import { CITIES_NOTE, CITIES_SOURCES } from "@/lib/real-data/maps-shared";
import type { Source } from "@/lib/real-data/types";
import { ROUTES } from "@/lib/routes";

interface MapDemoElement {
  name: string;
  text: string;
  /** The demo of the chart that draws it, by its slug. */
  chart?: string;
}

export interface MapDemo {
  slug: string;
  /** Gallery card title. */
  title: string;
  /** One-line teaser under the tile title, at most 40 characters. */
  tagline: string;
  /** Subtitle under the page heading. */
  summary: string;
  /** What the map is, what this example shows, and what a reader can change. */
  about: string[];
  /** Where such a map works best, each as "Industry: use case". */
  bestFor: string[];
  /** Why FusionCharts fits, in a sentence or two over the list of its layers and charts. */
  fit?: string;
  /** The layers and charts that matter most. */
  elements: MapDemoElement[];
  /** FusionCharts packs the example uses, warmed when its tile is hovered. */
  packs: Pack[];
  /**
   * For an example built on real facts: how they were confirmed, and where they come from. The others are simulated,
   * and say so in their copy, which `tests/unit/map-examples.test.ts` checks.
   */
  note?: string;
  sources?: readonly Source[];
}

export function mapDemoHref(slug: string): string {
  return `${ROUTES.mapExamples}/${slug}`;
}

export const MAP_DEMOS: MapDemo[] = [
  {
    slug: "air-traffic",
    title: "Air Traffic Flow Monitor",
    tagline: "Where Europe's delays are building",
    summary: "The map shows one simulated day of air traffic over Europe. Color represents the load in each airspace, and a scenario adds a line of storms over Germany.",
    about: [
      "An air traffic flow map combines a choropleth map of airspace with moving markers for aircraft. The color of a country represents either the flights in its airspace or their delay. The traffic is simulated, and the airlines are fictional.",
      "This example covers one day over Europe and draws one aircraft in 12, about 340 in total. A strong color in the Flights view indicates a busy country, which is normal at noon. The Delay view indicates where traffic exceeds capacity. Aircraft hold near an airport when arrivals exceed its capacity, and the delay spreads to their next destinations.",
      "The Run scenario button adds a line of storms over southern Germany in the afternoon. Aircraft fly around the storms while arrivals at Munich begin to hold, and weather becomes the largest cause of delay. Selecting an airport compares its movements with its capacity. Five countries, including Germany, open their own maps with regional airports.",
    ],
    bestFor: [
      "Air navigation services: flights and delay by airspace for the flow control desk",
      "Airports: hourly arrivals against runway capacity for operations control",
      "Airlines: aircraft positions and holding times for the dispatch team",
      "Air cargo: delay by hub for the network planners",
      "Travel management: expected delay by destination for customer service",
    ],
    fit: "FusionCharts provides the map of Europe and the country maps that open from it. A Pareto chart beside the map sorts the causes of delay again as the day advances.",
    elements: [
      { name: "Aircraft", text: "The map draws one flight in 12, on the shortest path between two airports. Positions update every two seconds." },
      { name: "Countries", text: "The color represents the flights in each airspace now, or the delay over the last hour. A switch selects the measure." },
      { name: "Airports", chart: "bubble-map", text: "The size of a circle represents the movements an hour at an airport. Selecting a circle shows arrivals and departures through the day." },
      { name: "Storm cells", text: "Each storm appears at its current position, which identifies the routes that it blocks." },
      { name: "Network flights an hour", chart: "multi-series-line", text: "Two lines compare the traffic of each hour with the same day last year. The distance between them shows whether the day is busier than usual." },
      { name: "Delay by cause", chart: "pareto", text: "The chart ranks the causes of delay by minutes, with the largest first. The first cause has the greatest effect on the total." },
    ],
    packs: ["maps", "charts"],
  },
  {
    slug: "hurricane-tracker",
    title: "Hurricane Advisory Tracker",
    tagline: "Forecast cone and coastal warnings",
    summary: "The map follows a fictional hurricane toward the Gulf coast of the United States. Each advisory shows the forecast cone and the population under a warning.",
    about: [
      "A hurricane advisory map shows the observed track of a storm and the forecast of its path. The forecast cone marks the area that the center may cross. The color of each stretch of coast represents its watch or warning.",
      "This example follows Mara, a fictional storm, across 21 advisories. The cone represents the possible position of the center, not the size of the storm. Two wind zones around the storm show how far the wind reaches. A watch calls for preparation, and a warning calls for action.",
      "The Run scenario button shows Mara grow from a tropical storm to a category 3 hurricane within three advisories, while watches become warnings. The slider steps through every advisory. Selecting a colored state opens its counties and shows the number of people inside the cone.",
    ],
    bestFor: [
      "Emergency management: population under warning by county for evacuation planning",
      "Insurance: insured property inside the forecast cone for the catastrophe team",
      "Electric utilities: customers in the path of hurricane winds for crew placement",
      "Broadcasting: storm position and alerts by advisory for the weather desk",
      "Retail: stores under a watch or warning for the supply team",
    ],
    fit: "FusionCharts maps accept positions by latitude and longitude and include the counties of each state. The cone therefore lies on the same map whose states open into counties.",
    elements: [
      { name: "Forecast cone", text: "The shaded area shows where the center is likely to pass, and letters along the track give the expected strength. The cone widens because uncertainty grows with time." },
      { name: "Watches and warnings", text: "Each stretch of coast has the standard color of its alert. Each state has the color of its highest alert." },
      { name: "Wind field", text: "Two zones show the reach of tropical storm winds and hurricane winds from the center. The zones move with the storm between advisories." },
      { name: "Counties", text: "Selecting a state shows which of its counties are on alert and how many people live in them." },
      { name: "Intensity forecast", chart: "time-series", text: "The chart shows the wind measured so far and the wind expected. A band around the forecast represents its uncertainty." },
      { name: "People under watches and warnings", chart: "stacked-column", text: "Each column shows the number of people on alert in one advisory. A tall step between two columns means that many people have received a new alert." },
    ],
    packs: ["maps", "charts", "timeseries"],
  },
  {
    slug: "outbreak",
    title: "Outbreak Surveillance",
    tagline: "How a virus travels, day by day",
    summary: "The map shows a fictional virus that spreads from Singapore to 123 countries over 400 days. Lines trace the first case in each country back to its source.",
    about: [
      "An outbreak surveillance map shows the spread of a disease by country and by day. The shading represents new cases per 100,000 people, and the circles represent total cases. A line marks the first case in a country and leads back to the country of origin.",
      "This example covers 400 simulated days of a virus that does not exist. A large circle can represent an old wave that is already over, while the shading shows the current week. A pale country with a large circle is therefore recovering. A deeply colored country with a small circle has the greater need for support.",
      "The Play button and the slider move the map through the days. Selecting a country opens its regions on the same day. The Run variant scenario button introduces a faster strain in Frankfurt on day 220, and the second wave rises higher than the first.",
    ],
    bestFor: [
      "Public health: new cases per 100,000 people by country for the surveillance team",
      "Hospitals: admissions by region for bed planning",
      "Veterinary services: livestock infections by district for movement controls",
      "Pharmaceuticals: vaccine demand by country for the supply team",
      "Cybersecurity: infected devices by country for the response team",
    ],
    fit: "FusionCharts draws the map and the charts from the same day of data, so both advance together. The world map opens into country maps on the same page.",
    elements: [
      { name: "Shaded countries", text: "The color represents new cases per 100,000 people as a 7-day average. A rate makes small and large countries comparable, which a plain count does not." },
      { name: "Case circles", chart: "bubble-map", text: "The size of a circle represents the total cases in a country to date. The circles show past infection, not the current trend." },
      { name: "Travel links", text: "A line connects the country of origin to each newly affected country. The line stays bright for three days, which highlights the active routes." },
      { name: "Top 10 countries", chart: "bar-chart", text: "The bars rank the countries with the most cases and are sorted again every day. The Per 100K option ranks them by rate, which often changes the order." },
      { name: "Daily new cases", chart: "time-series", text: "The chart shows the reported cases of each day and a 7-day average. The average shows the trend more clearly, because single days vary." },
      { name: "Regions", text: "Selecting a country replaces the world map with a map of its regions on the same day." },
    ],
    packs: ["maps", "charts", "timeseries"],
  },
  {
    slug: "power-grid-europe",
    title: "Grid Carbon and Power Flows",
    tagline: "Clean power by country and hour",
    summary: "The map shows the carbon intensity of electricity in 33 European countries and the power that flows between them, hour by hour. Every figure is simulated.",
    about: [
      "A grid carbon map combines a choropleth map with a flow map. The color of a country represents the carbon intensity of the power in use there. An arrow across a border represents the power that flows from one country to another.",
      "This example covers 33 European countries, and every figure is simulated. Power flows from countries with low prices to countries with high prices, so a wide arrow identifies a surplus. Prices on the two sides of a border diverge when its lines are full. Such a border indicates where a new cable would recover its cost.",
      "The slider covers the last 24 hours, and the Next 72 h view shows a forecast. Hatching distinguishes the forecast from recorded hours. The Run windy evening button moves a weather front in from the Atlantic after sunset. The carbon intensity of Europe falls by about half within hours.",
    ],
    bestFor: [
      "Grid operators: cross-border flow against line capacity for the control room",
      "Energy trading: price differences between neighboring markets for the trading desk",
      "Data centers: carbon intensity by site and hour for workload scheduling",
      "Transport: the cleanest charging hours by depot for fleet managers",
      "Government: renewable share by country for climate reporting",
    ],
    fit: "FusionCharts draws connectors over the shaded countries, and the width of each connector follows the flow. Both layers update together when the hour changes.",
    elements: [
      { name: "Carbon map", text: "The color represents the carbon intensity of the power in each country this hour, and an icon shows the largest source. The Renewables and Price options change the measure." },
      { name: "Flow arrows", text: "The direction of an arrow shows which country sends power, and the width shows how much. A pink arrow marks a flow that has recently reversed." },
      { name: "Generation mix", chart: "donut-chart", text: "The slices show the share of each energy source this hour, for Europe or for the selected country." },
      { name: "Net exports by country", chart: "bar-chart", text: "Each bar shows the balance of exports and imports for one country. Exporters extend to the right of zero and importers to the left." },
      { name: "Carbon and price", chart: "dual-axis", text: "Two lines show both measures over the same hours. When both fall together, the least expensive hour is also the cleanest." },
      { name: "Carbon against price", chart: "bubble-chart", text: "Each bubble represents a country, sized by its demand. The lower left corner contains the countries with clean and inexpensive power." },
    ],
    packs: ["maps", "charts"],
  },
  {
    slug: "follow-the-sun",
    title: "Global Market Hours",
    tagline: "Which markets are open right now",
    summary: "The map shows which of 12 stock exchanges are open as daylight moves around the world. Two countdowns give the time until the next open and the next close.",
    about: [
      "A market hours map combines daylight with the trading hours of stock exchanges. A dark band represents night and moves west across the world as the clock runs. The marker of an exchange lights up when trading starts.",
      "This example covers 12 real exchanges, from Sydney to New York. The gauge counts the exchanges that trade at the same moment, and the count is highest when two regions overlap. In hours with one or two open exchanges, few markets can react to news. The trading hours are real but do not account for public holidays.",
      "The clock starts at the current time and runs at up to one hour a second. The slider moves through the trading day. The Run scenario button plays a sell-off that begins in Asia and continues west to New York. Every index figure is simulated.",
    ],
    bestFor: [
      "Asset management: open exchanges by region for the execution desk",
      "Banking: payment cut-off times by financial center for treasury teams",
      "Customer support: staffed hours by office for shift planning",
      "Investor relations: market hours by region for the timing of announcements",
      "Cloud services: hours of low demand by region for maintenance windows",
    ],
    fit: "FusionCharts draws the night as a band over its world map and recolors the countries below. Daylight and trading hours can therefore be compared on one map.",
    elements: [
      { name: "Day and night", text: "The shaded band covers the areas where the sun is down, with a soft edge for twilight." },
      { name: "Business hours", text: "The color of a country represents the phase of its working day. A country with an exchange follows the trading hours of that exchange." },
      { name: "Exchange markers", text: "A bright marker represents an open exchange, and a dim marker represents a closed one. The label counts down to the next open or close." },
      { name: "Markets open now", chart: "angular-gauge", text: "The gauge shows how many of the 12 exchanges are trading. The count never reaches 12, because Sydney closes long before New York opens." },
      { name: "Today's index move", chart: "bar-chart", text: "Each bar shows the latest session of one exchange, measured from a zero line. A sell-off appears as red bars that spread down the list from Asia to the Americas." },
      { name: "Intraday candles", chart: "stock-chart-with-volume", text: "Five-minute candles with volume show the session of the selected exchange. Without a selection, the chart follows the exchange that opened last." },
    ],
    packs: ["maps", "charts", "widgets", "timeseries"],
  },
  {
    slug: "trade-chokepoints",
    title: "Maritime Chokepoint Monitor",
    tagline: "What one closed strait costs",
    summary: "The map shows 23 trade lanes through eight maritime chokepoints. A simulated closure shows which ships take a longer route and how many days the detour adds.",
    about: [
      "A maritime chokepoint map is a flow map of shipping lanes and the passages that they share. The width of a lane represents the number of ships each week. The color of a country represents the share of its sea trade that passes through the selected chokepoint.",
      "This example covers 23 lanes and eight chokepoints. The countries with the strongest color are the most exposed to a closure. A detour of ten days also delays the return of each ship, so the same cargo requires more ships. The ship counts are simulated at real-world scale, and each lane represents a whole corridor.",
      "The Close and Reopen buttons change the state of any chokepoint. The Close the Red Sea button plays 20 weeks that begin with a security warning. Nine lanes turn south around Africa, and the voyage from Shanghai to Rotterdam grows from 33 days to 43. After some closures, a lane has no sea route and its ships cannot sail.",
    ],
    bestFor: [
      "Shipping lines: voyage days by lane for fleet deployment",
      "Procurement: share of imports through one strait for supplier risk reviews",
      "Marine insurance: ships by transit area for premium calculation",
      "Oil and gas: crude oil shipments through each strait for supply security",
      "Economic policy: exposure of sea trade by country for trade ministries",
    ],
    fit: "FusionCharts draws each lane as a chain of connectors on its world map. When a strait closes, the lane moves to its new path and the voyage chart shows the added days.",
    elements: [
      { name: "Shipping lanes", text: "The width of a line represents the ships on the lane each week. After a closure, affected lanes move to the route around Africa or Cape Horn." },
      { name: "Chokepoints", chart: "bubble-map", text: "The size of a circle represents ships a day. When one chokepoint closes, the circles that grow show where its traffic goes." },
      { name: "Who depends on it", chart: "bar-chart", text: "The bars rank the ten countries with the largest share of sea trade through the selected chokepoint. The shares come from a simple model of trade between 35 ports." },
      { name: "Voyage days by lane", chart: "stacked-bar", text: "Each bar shows the normal voyage and the days that a detour adds. A label identifies any lane without a sea route." },
      { name: "Daily transits", chart: "time-series", text: "Two lines show ships a day through the selected chokepoint and through the one that receives its traffic. A projection continues both lines for three months." },
      { name: "Chokepoint list", chart: "sparkline", text: "The list shows the recent traffic of all eight chokepoints as small lines. A button beside each one closes or reopens the passage." },
    ],
    packs: ["maps", "charts", "timeseries"],
  },
  {
    slug: "wildfire-smoke",
    title: "Wildfire Response Operations",
    tagline: "A wildfire and its smoke, hour by hour",
    summary: "The map shows a fictional wildfire in California, from the crews on each division of the fire line to the smoke in cities far away.",
    about: [
      "An incident map is the shared operational map of an emergency. For a wildfire, the map shows the fire perimeter and the line that crews have completed around it. Red marks the part of the perimeter that is still open.",
      "This example covers the Elk Hollow Fire, a fictional fire in Lake and Colusa counties in California. The head of the fire and its distance to the towns ahead are the main indicators of risk. A large gap between requested and assigned resources means that the plan for the night must rely on the units on scene. All data is simulated.",
      "The Run overnight scenario button shifts the wind, and the fire moves toward Stonyford and Lodoga. Evacuation warnings become orders. Containment falls because the perimeter grows faster than crews can close it. By morning the smoke has reached Sacramento, and the California view shows the air quality of each county.",
    ],
    bestFor: [
      "Fire services: completed line by division for the incident commander",
      "Public health: fine particles by county for smoke advisories",
      "Local government: evacuation zones by town for shelter planning",
      "Forestry: perimeter growth by hour for crew safety",
      "Power distribution: lines near the perimeter for shutoff decisions",
    ],
    fit: "FusionCharts provides a map for each scale, from one division of the fire line to the whole country. The containment gauge remains on the page at every scale.",
    elements: [
      { name: "Incident map", text: "The map shows the current perimeter and the perimeter of 12 hours ago. Zones around the towns show the state of the evacuation." },
      { name: "Divisions", text: "Lettered tags run clockwise from the heel of the fire. The color represents the share of completed line, and the tooltip lists the crews." },
      { name: "Containment", chart: "angular-gauge", text: "The gauge shows completed line as a share of the whole perimeter. The value can fall even while crews complete new line, because the perimeter also grows." },
      { name: "Resources, requested and assigned", chart: "overlapped-bar", text: "Each pair of bars compares the units requested with the units on scene. The difference shows the resources that have not arrived." },
      { name: "Fire growth", chart: "dual-axis", text: "The columns show satellite detections per hour, and the line shows the size of the fire. The detections rise first, and the acres follow." },
      { name: "Smoke downwind", chart: "multi-series-line", text: "The line shows fine particles in the selected county, hour by hour. The bands behind the line represent the air quality categories." },
      { name: "Air quality by population", chart: "stacked-bar", text: "Each bar divides the population of California by air quality category. The bars compare the present with three earlier times." },
    ],
    packs: ["maps", "charts", "widgets", "overlappedbar2d"],
  },
  {
    slug: "grand-tour",
    title: "Cycling Race Tracker",
    tagline: "Breakaway gaps on a mountain stage",
    summary: "The map follows a fictional mountain stage from Pau to Superbagnères. A chart shows the gap to the breakaway as the distance to the finish decreases.",
    about: [
      "A race tracking map is a live route map that shows the position of competitors along a course. In cycling, each circle represents a group of riders. The time between two groups appears on the road between them.",
      "This example covers a stage of 181 km over the Pyrenees, with the finish at the top of the last climb. By a common rule of thumb, a peloton recovers one minute every ten kilometers on flat roads. The rule does not apply to climbs, so the gradients matter as much as the gap. The race and its 152 riders are simulated.",
      "The Run scenario button plays the last 20 km in one minute. The breakaway starts with a lead of about 1:40 and is caught 3 km from the line. Selecting a group lists its riders, and selecting a climb shows its gradient for each kilometer. The tooltip of the road gives the distance to the finish.",
    ],
    bestFor: [
      "Sports broadcasting: time gaps by kilometer for race commentators",
      "Professional sports: lead and remaining climbs for the sports director",
      "Event management: position of the last competitor for road reopening",
      "Rail transport: distance between trains on one line for the control center",
      "Courier services: progress along each route for the dispatch office",
    ],
    fit: "FusionCharts draws the road on a map of the departments of France and the same road as an elevation profile. Every group has the same position on both.",
    elements: [
      { name: "Rider groups", text: "Each circle represents a group on the road, sized by the number of riders. Selecting a circle lists the riders by team." },
      { name: "Time gaps", text: "The figure on the road between two groups is the time that separates them. The time is measured when the second group passes the same point." },
      { name: "Stage profile", chart: "combination-chart", text: "The chart shows the altitude of the stage from start to finish, with a marker for every group. The markers show which groups have passed a summit." },
      { name: "Gap to the peloton", chart: "multi-series-line", text: "The line shows the lead of the breakaway at every kilometer so far. A decline before the last climb indicates that the lead is unlikely to last." },
      { name: "Live speed", chart: "realtime-line", text: "The line shows the speed of the selected group. On a climb, a constant speed identifies a strong group." },
      { name: "Gradient of a climb", chart: "column-chart", text: "Each column represents one kilometer of a climb. Attacks are most likely on the steepest kilometers." },
      { name: "Race radio", text: "The list shows every event of the race with its time, newest first." },
    ],
    packs: ["maps", "charts", "widgets"],
  },
  {
    slug: "song-contest",
    title: "Contest Voting Results",
    tagline: "Points from 38 countries, vote by vote",
    summary: "The map shows the votes in the final of a fictional song contest as lines between countries. A scoreboard ranks the 25 finalists after every vote.",
    about: [
      "A voting map is an origin and destination map in which each line connects a voter to a recipient of points. A thicker line represents more points. The shading of a country represents the points that it has received so far.",
      "This example covers a contest in which 38 countries each give two sets of points, one from a jury and one from the viewers. The result remains open while the points still to come exceed the lead. The chord diagram shows that neighboring countries tend to support each other. The contest and its votes are simulated.",
      "The Play button runs the whole evening, and the Next vote button advances one vote at a time. Selecting a country shows every point that it gave or received. The Run the final reveal button plays the finish. France leads by 41 points after the juries, and Finland wins by 8 points with the last reveal.",
    ],
    bestFor: [
      "Television: points by country for the results program",
      "Political finance: donations by region and candidate for audit teams",
      "Sports federations: ballots by member country for an award ceremony",
      "Foreign trade: exports between partner countries for market analysts",
      "Tourism: visitors by country of origin for marketing teams",
    ],
    fit: "FusionCharts draws each vote as connectors on its map of Europe. The bars of the scoreboard are sorted again after every vote.",
    elements: [
      { name: "Point flows", text: "Each line runs from the voting country to an act that received its points, and a thicker line represents more points. The 12 points appear last, in pink." },
      { name: "Score on the map", text: "The marker at each capital shows the total of the finalist. The shading of the country represents its points so far." },
      { name: "Scoreboard", chart: "stacked-bar", text: "The bars rank all 25 finalists by points. Two colors separate the points of the juries from the points of the viewers." },
      { name: "Race for the lead", chart: "multi-series-line", text: "The lines show the points of the top five acts across the evening. The lead changes where the two highest lines cross." },
      { name: "Who gave 12 points to whom", chart: "chord-diagram", text: "Each ribbon connects a voter to the act that received its 12 points. The countries are grouped by region, which makes mutual support between neighbors visible." },
      { name: "Can still win", text: "The figure shows how many acts can still win, counted after every vote. The contest is decided when the figure is one." },
    ],
    packs: ["maps", "charts", "powercharts"],
  },
  {
    slug: "sales-territories",
    title: "Sales Territory Planner",
    tagline: "Fair territories for every sales rep",
    summary: "The map shows the sales territories of a fictional company in the United States. A balance score rates the plan again each time a state moves to another rep.",
    about: [
      "A territory map is a choropleth map in which each color represents an owner instead of a value. In sales planning, each state has the color of the rep who covers it. A balanced plan gives every rep a fair share of the potential and a manageable travel time.",
      "This example covers Larkfield Instruments, a fictional company with eight reps and 200 key accounts. The Northeast holds 39% more potential than its target and requires more visits than one rep can make in a month. Driving time also matters, because a territory with the right potential can still place an account 14 hours from its rep.",
      "Selecting a rep and then a state assigns the state to that rep, and the Undo button reverses any change. The Auto-balance button moves border states. The Run scenario button adds a ninth rep and builds a new territory until all nine are within 10% of target. Texas and California open by county, which allows a large state to be divided.",
    ],
    bestFor: [
      "Sales operations: revenue potential by rep for annual planning",
      "Field service: open work orders by technician area for dispatch managers",
      "Franchising: households by franchise area for expansion planning",
      "Home healthcare: patients by nurse and district for visit schedules",
      "Education: students by school district for boundary reviews",
    ],
    fit: "FusionCharts recolors the state on the map and moves the gauge in the same step. The effect of an assignment on the whole plan is therefore visible at once.",
    elements: [
      { name: "Territory map", text: "Each color represents one rep. Selecting a state assigns it to the rep chosen in the list." },
      { name: "Key accounts", chart: "bubble-map", text: "The size of a circle represents the revenue of a customer. A dashed line connects each rep to the farthest account and shows the driving time." },
      { name: "Balance score", chart: "angular-gauge", text: "The gauge rates the whole plan with one number out of 100. The list below shows what reduces the score, such as long drives." },
      { name: "Potential against target", chart: "bullet-graph", text: "Each bar compares one territory with the shared target. In a balanced plan, every bar ends inside a band of 10% on either side of the target." },
      { name: "Accounts and visits", chart: "multi-series-bar", text: "The bars show the key accounts of each territory and the visits that it requires each month. One rep can make 80 visits a month." },
      { name: "Assignment table", text: "The table lists the states or counties of each rep. The Export CSV button saves the plan as a file." },
    ],
    packs: ["maps", "widgets", "charts"],
  },
  {
    slug: "drought-monitor",
    title: "Drought Monitor",
    tagline: "Where drought improves or worsens",
    summary: "The map shows a simulated year of drought across the United States, one week at a time. A second view shows where conditions improved or worsened.",
    about: [
      "A drought map is a choropleth map that is published at regular intervals, because drought develops over weeks. The color of an area represents the severity of the drought. A change map compares two dates and shows the direction of the change.",
      "This example covers a simulated year in the United States, with a new map every week. In the Change view, orange marks the states where conditions worsened over the selected period. Reservoir levels add context. A dry county with a full reservoir has more time to respond than one with a low reservoir.",
      "The Run flash drought button plays several weeks of heat over central Texas. Some counties worsen by two categories, and conditions decline across 44% of the state within four weeks. Selecting a state opens its counties, and selecting a county shows its whole year.",
    ],
    bestFor: [
      "Water management: drought category by county for supply restrictions",
      "Agriculture: soil moisture by growing region for irrigation planning",
      "Crop insurance: weeks in severe drought by county for the claims team",
      "Hydropower: reservoir level by plant for generation planning",
      "Food industry: drought in supplier regions for purchasing managers",
    ],
    fit: "FusionCharts maps support a sequential color scale for a level and a diverging color scale for a change. Both scales use the same states, so the two views are directly comparable.",
    elements: [
      { name: "Weekly map", text: "The color represents the share of each state in severe drought or worse. The Play button runs through the year in half a minute." },
      { name: "Change map", chart: "diverging-choropleth", text: "Orange marks the areas that worsened, and green marks the areas that improved. The period ranges from 1 to 52 weeks." },
      { name: "Counties", text: "The map of a state shows the five standard drought categories, county by county." },
      { name: "Lowest six reservoirs", chart: "realtime-cylinder", text: "Each cylinder shows how full one reservoir is. A level below 40% is flagged as low." },
      { name: "Share of area in each category", chart: "stacked-area", text: "The layers show how much of the country is in each category, week by week. The growth of a drought is visible long before its peak." },
      { name: "Biggest weekly degradation", chart: "bar-chart", text: "The bars rank the states where the largest share of the area worsened since last week. Selecting a bar opens the state." },
    ],
    packs: ["maps", "charts", "widgets"],
  },
  {
    slug: "space-station",
    title: "Satellite Ground Track",
    tagline: "Orbit and visible passes by city",
    summary: "The map shows a simulated space station that circles the Earth about every 92 minutes. A chart shows the passes over a selected city and marks the visible ones.",
    about: [
      "A ground track map shows the path of a satellite over the surface of the Earth. A circle around the satellite, called the footprint, contains every place from which the satellite is above the horizon. The station in this example is simulated at a height of about 420 km. The values are realistic, but the map does not provide live tracking.",
      "This example shows when the station is visible from a city. A visible pass has two conditions. The station must be above the horizon and in sunlight, and the city must be in darkness. The pass chart applies the same conditions to the next three days.",
      "The clock runs at up to 60 times normal speed, at which one orbit takes a minute and a half. Selecting a city shows its passes, and the Telescope option changes the satellite. The Run reboost scenario button raises the orbit by 2.9 km and lengthens each revolution by 3.6 seconds. After three days, a pass occurs nearly three minutes later than in the original orbit.",
    ],
    bestFor: [
      "Satellite operators: contact windows by ground station for mission control",
      "Earth observation: next pass over each site for image orders",
      "Disaster relief: time to the next satellite image of a flooded area for field teams",
      "Education: visible passes by city for astronomy classes",
      "Maritime communication: satellite coverage along a route for ship operators",
    ],
    fit: "FusionCharts shows the orbit on its world map and the coming passes as a Gantt chart. The place and the time of a pass therefore appear side by side.",
    elements: [
      { name: "Ground track", text: "A solid line shows the last orbit, and a dashed line shows the next one. Each orbit passes farther west, because the Earth rotates below the satellite." },
      { name: "Footprint", text: "The circle contains every place that has the station above the horizon. The footprint crosses a country in minutes." },
      { name: "Passes over the selected city", chart: "gantt", text: "Each bar represents one of the next passes over the selected city, centered on its highest point. A separate color marks the minutes in which the station is visible." },
      { name: "Altitude, last 30 days", chart: "time-series", text: "The line shows the slow loss of altitude in orbit. A step up marks the point at which the engines raised the orbit again." },
      { name: "Speed", chart: "angular-gauge", text: "The gauge shows the orbital speed, which is about 27,600 km an hour for the station. The band shows the normal range for the selected satellite." },
      { name: "Who can see it now", text: "The list shows the cities and tracking stations inside the footprint, followed by the cities that come next." },
    ],
    packs: ["maps", "charts", "widgets", "timeseries", "gantt"],
  },
  {
    slug: "route-map",
    title: "Route Map",
    tagline: "Three record trips around the world",
    summary: "The map compares three real journeys around the world. Nellie Bly needed 72 days by ship and train in 1889, and Wiley Post needed less than 8 by plane in 1933.",
    about: [
      "A route map shows the path of a journey and its stops in order. Each line represents one leg, and each marker represents one stop. Several journeys on one clock can be compared by speed as well as by path.",
      "This example shows three record journeys as if all had started on the same day. Nellie Bly traveled by steamship and train for 72 days and waited five of them in Hong Kong for her next ship. The airship Graf Zeppelin needed 21 days in 1929. Wiley Post flew alone in less than 8 days, four years later.",
      "The Play button starts the clock, and Post completes his flight on the day that Bly reaches England. Selecting a traveler shows one journey, stop by stop. Selecting a stop shows its date and the events there. The dates and totals are real, and at least two sources confirm each one.",
    ],
    bestFor: [
      "Freight forwarding: container journeys by leg for the customer service team",
      "Museums: historical expeditions by date for exhibition visitors",
      "Travel agencies: tour itineraries by day for customers",
      "Airlines: distance and flying time by leg for route planning",
      "Postal services: days in transit and days in storage by route for network planners",
    ],
    fit: "FusionCharts draws the shortest path over the globe as a chain of connectors on the world map. The line chart beside the map measures the same path day by day.",
    elements: [
      { name: "Routes", text: "Each leg follows the shortest path over the globe. A dashed line represents a leg by train." },
      { name: "Stops", text: "Each marker represents one stop, with the day of the journey and a fact from the sources." },
      { name: "Travelers", text: "All three travelers move on one clock, and a bright line shows the distance already covered. The map shows how much faster a plane travels than a steamship." },
      { name: "Distance along the route", chart: "multi-series-line", text: "Each line shows the distance that a traveler had covered by the end of every day. The flat sections represent days of waiting." },
      { name: "Moving and waiting", chart: "stacked-bar", text: "Each bar divides a journey into days on the way and days at a stop. Selecting a bar shows that journey alone." },
    ],
    packs: ["maps", "charts"],
    note: "Dates and totals are confirmed in at least two sources each; Bly's dates for Brindisi come from her own record of the trip. Distances on the chart are measured along the drawn route, from stop to stop, so they run shorter than the totals the travelers logged.",
    sources: [
      { name: "Nellie Bly: Around the World in Seventy-Two Days (1890), University of Pennsylvania transcription", url: "https://digital.library.upenn.edu/women/bly/world/world.html" },
      { name: "Heinz History Center: Nellie Bly's trip day by day", url: "https://www.heinzhistorycenter.org/learn/women-forging-the-way/nellie-bly/" },
      { name: "PBS American Experience: Nellie Bly milestones", url: "https://www.pbs.org/wgbh/americanexperience/features/world-nellie-milestones" },
      { name: "Airships.net: Graf Zeppelin's round-the-world flight", url: "https://www.airships.net/blog/graf-zeppelin-round-the-world-flight-august-1929/" },
      { name: "Wikipedia: LZ 127 Graf Zeppelin operational history", url: "https://en.wikipedia.org/wiki/LZ_127_Graf_Zeppelin_operational_history" },
      { name: "Smithsonian National Air and Space Museum: Wiley Post", url: "https://airandspace.si.edu/stories/editorial/wiley-post" },
      { name: "Oklahoma Historical Society: Wiley H. Post's around-the-world solo flight", url: "https://gateway.okhistory.org/ark:/67531/metadc2099518/m2/1/high_res_d/1977-v55-n03_a06.pdf" },
      { name: "This Day in Aviation: 22 July 1933", url: "https://www.thisdayinaviation.com/22-july-1933/" },
    ],
  },
  {
    slug: "icon-map",
    title: "Icon Map",
    tagline: "The world's major observatories, by kind",
    summary: "The map shows 19 major observatories around the world, each with an icon for its kind. A ring marks the optical telescopes that have a dark sky now.",
    about: [
      "An icon map marks locations with pictures instead of plain dots. The icon identifies the kind of place, so a reader can recognize each category without a legend. Color supports the same distinction.",
      "This example shows 19 observatories of three kinds. An optical telescope can work only at night, so a ring marks each one where the sky is fully dark. Radio telescopes work in daylight as well and have no ring. The icons in northern Chile are moved apart, with a thin line from each one to its real site.",
      "The Play a day option moves the night around the world in six seconds. The kind buttons hide or show each kind, and selecting an icon shows details of the observatory. The sites and the years are real. The rings follow the position of the sun and do not account for clouds.",
    ],
    bestFor: [
      "Tourism: attractions by type for visitor maps",
      "Scientific research: field stations by discipline for shared equipment",
      "Renewable energy: wind farms and solar parks by region for asset managers",
      "Telecommunications: masts by technology for maintenance crews",
      "Commercial property: shops and warehouses by format for leasing teams",
    ],
    fit: "FusionCharts maps accept custom images as markers. A dome or a dish can therefore replace a plain dot.",
    elements: [
      { name: "Icons by kind", text: "A dome represents an optical telescope, and a dish represents a radio telescope. Two long arms represent a detector for gravitational waves." },
      { name: "Dark sky now", text: "A ring marks each optical telescope where the sun is more than 12 degrees below the horizon." },
      { name: "Host countries", text: "The shading of a country represents the number of observatories in it." },
      { name: "Kind buttons", text: "Each button hides or shows one kind of observatory. The chart and the figures update with the map." },
      { name: "Years at work", chart: "bar-chart", text: "The bars show how long each observatory has been in operation, with the oldest first. Parkes in Australia has observed since 1961." },
    ],
    packs: ["maps", "charts"],
    note: "Positions, sizes and years of first light are confirmed in two sources each, usually the operator and an encyclopedia. A few heights come from one source, and the height of FAST is approximate. The dark-sky ring follows the sun for the time shown; it cannot see clouds.",
    sources: [
      { name: "ESO: Very Large Telescope", url: "https://www.eso.org/public/teles-instr/paranal-observatory/vlt/" },
      { name: "ESO: ALMA", url: "https://www.eso.org/public/teles-instr/alma/" },
      { name: "W. M. Keck Observatory: 25 years of first light", url: "https://keckobservatory.org/first_light_marks_25_years_of_hawaiis_leadership_in_astronomy/" },
      { name: "IAC: Gran Telescopio Canarias", url: "https://www.gtc.iac.es/gtc/gtc.php" },
      { name: "SALT: The telescope", url: "https://www.salt.ac.za/telescope/" },
      { name: "Rubin Observatory: Key numbers", url: "https://rubinobservatory.org/for-scientists/rubin-101/key-numbers" },
      { name: "Max Planck Institute for Radio Astronomy: Effelsberg", url: "https://www.mpifr-bonn.mpg.de/en/effelsberg" },
      { name: "SARAO: About MeerKAT", url: "https://www.sarao.ac.za/science/meerkat/about-meerkat/" },
      { name: "CSIRO: Parkes radio telescope users guide", url: "https://www.parkes.atnf.csiro.au/observing/documentation/users_guide/pkug.html" },
      { name: "ASTRON: LOFAR", url: "https://www.astron.nl/telescopes/lofar/" },
      { name: "LIGO Caltech: Facts", url: "https://www.ligo.caltech.edu/page/facts" },
      { name: "EGO: Virgo history", url: "https://www.virgo-gw.eu/about/virgo-history/" },
      { name: "ICRR, University of Tokyo: KAGRA", url: "https://www.icrr.u-tokyo.ac.jp/en/facility/4219/" },
      { name: "Wikipedia: the article on each observatory", url: "https://en.wikipedia.org/wiki/List_of_largest_optical_reflecting_telescopes" },
    ],
  },
  {
    slug: "drill-down-map",
    title: "Drill-down Map",
    tagline: "World Heritage by continent and country",
    summary: "The map counts every UNESCO World Heritage site by continent and then by country. Selecting a country shows which kinds of site it protects.",
    about: [
      "A drill-down map presents data in levels. Selecting a region replaces the map with a more detailed map of that region. The method keeps each level readable, because every map shows totals instead of single records.",
      "This example counts 1,273 World Heritage sites, first by continent and then by country. Worldwide, 78% of the sites are cultural and 19% are natural, although some countries reverse this proportion. Each continent has its own color scale. A strong color in Africa can therefore represent fewer sites than a pale color in Europe.",
      "The Natural option limits every level to natural sites. The bars open the next level in the same way as the map, and the Back button returns to the previous one. The counts are real and come from UNESCO after its 2026 session. A site that two countries share counts for both.",
    ],
    bestFor: [
      "Automotive: vehicles sold by country and region for sales directors",
      "Nonprofit organizations: projects by continent and country for program managers",
      "Internet services: outages by region and city for the operations center",
      "Human resources: headcount by country and office for workforce planning",
      "Heritage protection: listed buildings by state and district for conservation agencies",
    ],
    fit: "FusionCharts provides a map for every continent in this example. Selecting a continent changes the map, and the charts beside it count the new level.",
    elements: [
      { name: "Two levels of map", text: "The first level shows the world by continent, and the second shows one continent by country. The path above the map returns to the first level." },
      { name: "Kind of site", text: "The switch limits the map and the charts to one kind of site, on every level." },
      { name: "Sites by continent", chart: "stacked-bar", text: "The bars show the count by kind, for the continents or for the countries of one continent. Selecting a bar opens the same level as selecting the area on the map." },
      { name: "Kinds of site", chart: "donut-chart", text: "The slices show the share of each kind on the current level. Selecting a slice limits the example to that kind." },
      { name: "Country panel", text: "The panel shows the figures of one country. The countries with the most sites also have a well-known example." },
    ],
    packs: ["maps", "charts"],
    note: "Counts are UNESCO's, after the 48th session of the World Heritage Committee in July 2026, and match Wikipedia's country lists apart from two places where UNESCO's own listing differs. A site shared by two countries counts for each, so continent sums run higher than the world total. Russia and Türkiye count with Europe.",
    sources: [
      { name: "UNESCO: World Heritage List statistics", url: "https://whc.unesco.org/en/list/stat" },
      { name: "UNESCO: World Heritage List", url: "https://whc.unesco.org/en/list/" },
      { name: "UNESCO: Properties inscribed in 2026", url: "https://whc.unesco.org/en/newproperties/" },
      { name: "Wikipedia: World Heritage Site", url: "https://en.wikipedia.org/wiki/World_Heritage_Site" },
      { name: "Wikipedia: Lists of World Heritage Sites", url: "https://en.wikipedia.org/wiki/Lists_of_World_Heritage_Sites" },
    ],
  },
];


/**
 * Map chart examples: single maps with markers, routes or a drill-down, shown in the gallery's chart frame with its
 * Code and Install tabs. Their chart settings live in `src/lib/catalog/map-charts.ts` under the same slugs.
 */
export const MAP_CHART_DEMOS: MapDemo[] = [
  {
    slug: "bubble-map",
    title: "Bubble Map",
    tagline: "Circles sized by value at each location",
    summary: "A bubble map places a circle on each location and sizes it by a value. This example shows the 82 cities with more than 5 million people.",
    about: [
      "A bubble map represents the value of a location by the size of a circle. A choropleth map gives large countries more visual weight, because they fill more of the picture. On a bubble map, a city stands out for its value and not for the country around it.",
      "This example shows every city with more than 5 million people in 2025, as counted by the United Nations. Jakarta is the largest, with 41.9 million. More than half of the cities are in Asia, and the circles of eastern China and northern India almost join.",
      "A bubble map is suitable for values that belong to exact places. Circles that overlap remain readable when they are transparent and the small ones lie on top. For totals by country, a choropleth map is the better choice.",
    ],
    bestFor: [
      "Retail: weekly revenue by store for area managers",
      "Logistics: parcels by warehouse for capacity planning",
      "Software: active users by city for the growth team",
      "Seismology: earthquakes by magnitude for monitoring centers",
      "Hospitality: occupied rooms by hotel for revenue managers",
    ],
    fit: "FusionCharts places each circle by its coordinates on the map and draws it with its own radius and color. The circles keep their proportions when the map changes size.",
    elements: [
      { name: "Circles", text: "Each circle represents one city. Its area represents the population, so a city with twice the people has a circle of twice the area." },
      { name: "Colors", text: "The color represents the region of the world, which separates neighboring groups of cities." },
      { name: "City names", text: "Names appear beside some of the best-known cities. The tooltip gives the name and the population of every city." },
      { name: "Quiet land", text: "The continents share one pale color and hold no data, which keeps the emphasis on the circles." },
    ],
    packs: ["maps"],
    note: CITIES_NOTE,
    sources: CITIES_SOURCES,
  },
  {
    slug: "diverging-choropleth",
    title: "Diverging Choropleth",
    tagline: "Above and below zero on a map",
    summary: "A diverging choropleth colors each region by the direction and the size of a change. This example shows simulated rent changes by state.",
    about: [
      "A diverging choropleth is a shaded map with two colors that meet at a neutral midpoint. One color represents an increase, and the other represents a decrease. A stronger shade represents a larger change.",
      "This example shows the change in median rent by state, compared with last year. The scale has its midpoint at zero and ends at 8% on each side. The rent changes are simulated sample data, not real rents.",
      "Zero is a suitable midpoint for a change, and an average is suitable for a comparison. Both ends of the scale must be equally far from the midpoint. Otherwise, one color appears stronger than its values justify.",
    ],
    bestFor: [
      "Real estate: rent change by state for investment teams",
      "Political research: swing between two parties by district for election analysts",
      "Labor statistics: unemployment against the national average for policy makers",
      "Climate science: temperature against the long-term average for researchers",
      "Consumer goods: market share gained or lost by state for brand managers",
    ],
    fit: "FusionCharts blends the colors of a gradient scale between its two ends and a neutral midpoint. Every state receives its own shade from its value.",
    elements: [
      { name: "States", text: "The color of a state represents its change from last year. The tooltip gives the exact figure." },
      { name: "Neutral middle", text: "States with little change stay pale, which gives more weight to the states with a large change." },
      { name: "Scale", text: "The bar below the map runs from falling to rising, with no change in the middle." },
      { name: "State labels", text: "The postal code on the map identifies each state." },
    ],
    packs: ["maps"],
  },
];

/** Every map example in one list, as the Maps section shows them: the larger live examples, then the map charts. */
export const MAP_EXAMPLES: MapDemo[] = [...MAP_DEMOS, ...MAP_CHART_DEMOS];

export function getMapDemo(slug: string): MapDemo | undefined {
  return MAP_DEMOS.find((d) => d.slug === slug) ?? MAP_CHART_DEMOS.find((d) => d.slug === slug);
}

export const isMapChartDemo = (slug: string) => MAP_CHART_DEMOS.some((d) => d.slug === slug);
