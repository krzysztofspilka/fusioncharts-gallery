import type { Pack } from "@/lib/catalog";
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
  /** Whose question the map answers, how they read it, and what to try here. */
  about: string[];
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
    summary: "A simulated day of air traffic over Europe. See how full each country's airspace is, and what one line of storms does to the airports beneath it.",
    about: [
      "Someone has to watch the whole of Europe's sky and see where it will jam an hour from now. This map gives you that view for one simulated day. Countries are colored by the flights in their airspace, and about 340 aircraft move over them, one for every 12 in the air. The airlines are fictional.",
      "A strong color only means a busy country, which is normal at noon. Switch the map to delay and you see where busy has become too busy. Then click an airport and compare its movements with its capacity. When more aircraft arrive than it can land, they start to circle nearby, and that delay travels to every airport they were meant to fly to next.",
      "Press Run scenario to build a line of storms over southern Germany in the afternoon. Planes bend around it while Munich's arrivals start to hold, and soon weather is the largest cause of delay. Click one of the five largest countries to open its own map, with the regional airports.",
    ],
    fit: "Air traffic is a map with a clock attached. FusionCharts has the map of Europe with the country maps behind it, and a Pareto chart that sorts the causes of delay again as the day goes on.",
    elements: [
      { name: "Aircraft", text: "One flight in 12, drawn on the shortest path between its two airports. Positions change every two seconds." },
      { name: "Countries", text: "Flights in each airspace right now, or the delay over the last hour. One switch changes between them." },
      { name: "Airports", chart: "bubble-map", text: "An airport's circle grows with its movements an hour. Click one for its arrivals and departures through the day." },
      { name: "Storm cells", text: "Each storm is drawn where it stands, so you see which routes it blocks." },
      { name: "Network flights an hour", chart: "multi-series-line", text: "Today's traffic hour by hour, against the same day last year. It tells you whether the day is busy or only feels busy." },
      { name: "Delay by cause", chart: "pareto", text: "Delay minutes by cause, largest first. Work on the first bar, since the others hardly move the total." },
    ],
    packs: ["maps", "charts"],
  },
  {
    slug: "hurricane-tracker",
    title: "Hurricane Advisory Tracker",
    tagline: "Forecast cone and coastal warnings",
    summary: "A fictional hurricane heads for the US Gulf coast, one advisory at a time. See where it may land and how many people are under each warning.",
    about: [
      "When a hurricane is on its way, everyone along the coast asks the same thing: is it coming here? This map answers the way official advisories do, for a fictional storm called Mara. It shows the track so far and the cone where the center may go next. The coast is colored stretch by stretch with its watches and warnings.",
      "Do not read the cone as the size of the storm. It is only where the center could pass, and the wind reaches much further, which is what the two wind zones around the storm are for. Check the strength letters along the forecast, then the stretch of coast you care about. A watch means get ready, and a warning means it is time to act.",
      "Press Run scenario and Mara grows from a tropical storm to a category 3 hurricane in three advisories, while watches turn into warnings. You can also step through all 21 advisories at your own pace. Click a colored state for its counties and the number of people inside the cone.",
    ],
    fit: "A storm is drawn by latitude and longitude, but people live in counties. FusionCharts maps carry both, so the cone lies on the same map whose states open into counties.",
    elements: [
      { name: "Forecast cone", text: "Where the center is likely to go. It widens day by day, because the forecast gets less certain the further it looks." },
      { name: "Watches and warnings", text: "Each stretch of coast in the standard color of its alert, and each state in the color of its highest one." },
      { name: "Wind field", text: "How far tropical storm winds and hurricane winds reach from the center. It moves with the storm between advisories." },
      { name: "Counties", text: "Click a state to see which of its counties are on alert and how many people live in them." },
      { name: "Intensity forecast", chart: "time-series", text: "The wind measured so far and the wind expected, with a band for how far off the forecast may be." },
      { name: "People under watches and warnings", chart: "stacked-column", text: "How many people each advisory put on alert. A tall step from one to the next means many of them have just been told to act." },
    ],
    packs: ["maps", "charts", "timeseries"],
  },
  {
    slug: "outbreak",
    title: "Outbreak Surveillance",
    tagline: "How a virus travels, day by day",
    summary: "A fictional virus spreads from Singapore to 123 countries over 400 days. Follow it a day at a time, and see where each country's first case came from.",
    about: [
      "In the first weeks of an outbreak there is one question: where is it going next? This map answers it for a virus that does not exist, over 400 simulated days. Countries are shaded by new cases per 100,000 people. When one of them reports its first case, a line lights up from the country it came from.",
      "Never judge a country by its circle alone. A large circle can be an old wave that is already over, while the shading tells you what is happening this week. Read the two together. A pale country with a large circle is getting better, and a deeply colored one with a small circle is where help should go next.",
      "Press Play, or drag the slider to any day. Click a country to watch the same days region by region. Then press Run variant scenario. A faster strain turns up in Frankfurt on day 220, and the second wave it brings is taller than the first.",
    ],
    fit: "Each day here is one frame, and a map and a curve have to turn the page together. FusionCharts draws both from the same day, and its world map opens into country maps without leaving the page.",
    elements: [
      { name: "Shaded countries", text: "New cases per 100,000 people, as a 7-day average. That is fair to small countries, which a plain count is not." },
      { name: "Case circles", chart: "bubble-map", text: "Total cases so far in each country. They show how much has already happened, not what is happening now." },
      { name: "Travel links", text: "A line from the source country to each new one. It glows for three days, so you catch the routes that are active." },
      { name: "Top 10 countries", chart: "bar-chart", text: "The countries with the most cases, sorted again every day. Switch it to cases per 100,000 people and the order often changes." },
      { name: "Daily new cases", chart: "time-series", text: "Reported cases each day with a 7-day line through them. Follow the line, since single days jump up and down." },
      { name: "Regions", text: "Click a country and its own map takes over, on the same day." },
    ],
    packs: ["maps", "charts", "timeseries"],
  },
  {
    slug: "power-grid-europe",
    title: "Grid Carbon and Power Flows",
    tagline: "How clean is the power this hour?",
    summary: "How clean each European country's power is this hour, and who is sending it to whom across 33 countries, with every figure simulated.",
    about: [
      "If you want to run a factory or charge a fleet on clean power, the hour matters as much as the country. This map shows both. It colors 33 European countries by the carbon in the power they use right now, with arrows for what flows across each border.",
      "Find the green countries, then follow the arrows out of them. Power flows from where it is cheap to where it is dear, so a wide arrow tells you who has too much. The icon on a country shows its largest source, which usually explains its color. When the lines across a border are full, the prices on the two sides drift apart, and that is where a new cable would pay for itself.",
      "Drag the slider back over the last 24 hours, or switch to the next 72 for a forecast. It is drawn hatched, so you never mistake it for a measurement. Press Run windy evening to watch a front come in from the Atlantic after sunset. Europe's carbon falls by about half within hours. Every figure is simulated, starting with the weather.",
    ],
    fit: "Carbon and cross-border flow belong on the same map, one as a color and one as an arrow. FusionCharts draws connectors as wide as the flow over the shaded countries, and changes both when the hour changes.",
    elements: [
      { name: "Carbon map", text: "Each country shaded by the carbon in its power this hour. Switch it to renewable share or to price, and the map answers another question." },
      { name: "Flow arrows", text: "Who sends power to whom, as wide as the flow. An arrow that has just changed direction turns pink." },
      { name: "Generation mix", chart: "donut-chart", text: "What Europe is running on this hour, or the one country you click." },
      { name: "Net exports by country", chart: "bar-chart", text: "Who sells and who buys. Exporters are to the right of zero and importers to the left." },
      { name: "Carbon and price", chart: "dual-axis", text: "Both over the same hours. When they fall together, the cheap hour is also the clean one." },
      { name: "Carbon against price", chart: "bubble-chart", text: "Each country as a bubble, sized by its demand. The bottom left corner is where you want to be: clean and cheap." },
    ],
    packs: ["maps", "charts"],
  },
  {
    slug: "follow-the-sun",
    title: "Global Market Hours",
    tagline: "Which markets are open right now",
    summary: "Twelve stock exchanges open and close as the day moves west. See which ones are trading now, and how long it is until the next one opens.",
    about: [
      "Anyone who works with markets on other continents keeps asking the same small question: are they open yet? This map answers it for twelve real exchanges, from Sydney to New York. Night moves across the world as the clock runs, and an exchange lights up when it starts to trade.",
      "Look at the two countdowns first, the next open and the next close. They tell you how much time you have left to reach someone at their desk. The gauge counts the markets trading at the same moment, and it peaks when two regions overlap. In a thin hour, with only one or two exchanges lit, news has few places to go.",
      "The clock starts at the real time. Play it at up to an hour a second, or drag it through the trading day. Press Run scenario for a sell-off that begins in Asia and follows the sun to New York. The trading hours are real, though public holidays are left out. Every index figure is simulated.",
    ],
    fit: "Daylight and trading hours run on the same clock but never quite match. FusionCharts draws the night as a band over its world map and recolors the countries under it, so you see both at once.",
    elements: [
      { name: "Day and night", text: "Where the sun is down right now, with a soft edge for twilight. It moves west as the clock runs." },
      { name: "Business hours", text: "Each country in the color of its working day. Where there is an exchange, its own trading hours are used." },
      { name: "Exchange markers", text: "Lit while trading and dim when closed. The label counts down to the next open or close." },
      { name: "Markets open now", chart: "angular-gauge", text: "How many of the twelve are trading. It never reaches twelve, since Sydney has closed long before New York opens." },
      { name: "Today's index move", chart: "bar-chart", text: "Each exchange's latest session, around a zero line. A sell-off shows as red that spreads down the list, from Asia to the Americas." },
      { name: "Intraday candles", chart: "stock-chart-with-volume", text: "Five-minute candles with volume, for the exchange you click or for the one that opened last." },
    ],
    packs: ["maps", "charts", "widgets", "timeseries"],
  },
  {
    slug: "trade-chokepoints",
    title: "Maritime Chokepoint Monitor",
    tagline: "What one closed strait costs",
    summary: "World trade squeezes through eight narrow waters. Close one in this simulation and see which ships take the long way, and how many days that adds.",
    about: [
      "Most of what you buy from far away has passed through a narrow piece of water. A supply planner knows those places by name, because when one closes, the delivery dates on the desk are wrong by the afternoon. This map follows 23 trade lanes through eight of them.",
      "Select a chokepoint and look at the countries. The stronger the color, the more of a country's sea trade passes through it, and those are the suppliers to call first. Then read the voyage days. Ten extra days do not sound like much, until you remember that the ship also comes back late. You need more ships to carry the same cargo.",
      "Close any chokepoint you like, or press Close the Red Sea to live through 20 weeks that begin with a security warning. Nine lanes turn south around Africa, and Shanghai to Rotterdam grows from 33 days to 43. A few closures have no way round at all, and then the ships are stuck. The ship counts are simulated at real-world scale, and each lane stands for a whole corridor.",
    ],
    fit: "A lane is a chain of points that can be laid another way around the world. FusionCharts draws it as connectors on its world map, so when a strait closes you see the line move and the voyage bar grow.",
    elements: [
      { name: "Shipping lanes", text: "Lines that thicken with the ships on them each week. Close a strait and they swing around Africa or Cape Horn." },
      { name: "Chokepoints", chart: "bubble-map", text: "A circle for each, sized by ships a day. When one closes, watch where its ships turn up instead." },
      { name: "Who depends on it", chart: "bar-chart", text: "The ten countries with the largest share of sea trade through the chokepoint you picked, from a simple model of trade between 35 ports." },
      { name: "Voyage days by lane", chart: "stacked-bar", text: "The normal voyage, plus the days a detour adds. A lane with no sea route left is called out." },
      { name: "Daily transits", chart: "time-series", text: "Ships a day through the chokepoint and through the one that takes over its traffic, with a projection for the next three months." },
      { name: "Chokepoint list", chart: "sparkline", text: "All eight with their recent traffic as a small line. This is where you close one, or open it again." },
    ],
    packs: ["maps", "charts", "timeseries"],
  },
  {
    slug: "wildfire-smoke",
    title: "Wildfire Response Operations",
    tagline: "Where the fire goes tonight",
    summary: "The incident map of a fictional California wildfire, from the crews on each part of the line to the smoke it sends to cities far away.",
    about: [
      "On a large fire everyone works from one map. This is the one for the Elk Hollow Fire, a fictional fire in Lake and Colusa counties in California. The red edge is still open. The rest is line that crews have finished.",
      "Containment is the number the news asks for, but the head of the fire is what you watch. Look at what lies in front of it, and how far away that is. The lettered divisions tell you who is working there and whether their line is done. Then check the resources. If far more was requested than has arrived, plan tonight with what you have, not with what you ordered.",
      "Press Run overnight scenario. The wind shifts and the fire runs toward Stonyford and Lodoga, so warnings become orders. Containment falls although the crews keep finishing line, because the edge grows faster than they can close it. By morning the smoke has reached Sacramento. Switch to California to see it as air quality, county by county. All of it is simulated.",
    ],
    fit: "The same fire has to be read at three sizes, from a crew's part of the line to a whole country under smoke. FusionCharts has the maps for each step, and the containment gauge stays beside them all the way.",
    elements: [
      { name: "Incident map", text: "The edge of the fire now and where it was 12 hours ago, with the evacuation zones around the towns." },
      { name: "Divisions", text: "Lettered tags, clockwise from the heel of the fire, colored by how much of their line is done. Hover one for its crews." },
      { name: "Containment", chart: "angular-gauge", text: "Finished line as a share of the whole edge. It can go down on a night when the crews did everything right." },
      { name: "Resources, requested and assigned", chart: "overlapped-bar", text: "What was asked for and what is on scene, for each kind of unit. The gap is the help you do not have yet." },
      { name: "Fire growth", chart: "dual-axis", text: "Satellite detections per hour, with the size of the fire as a line. The columns rise first and the acres follow." },
      { name: "Smoke downwind", chart: "multi-series-line", text: "Fine particles in the county you pick, hour by hour, over the air quality bands." },
      { name: "Air quality by population", chart: "stacked-bar", text: "The share of Californians in each air quality category, now and at three earlier times." },
    ],
    packs: ["maps", "charts", "widgets", "overlappedbar2d"],
  },
  {
    slug: "grand-tour",
    title: "Cycling Race Tracker",
    tagline: "Breakaway gaps on a mountain stage",
    summary: "A fictional mountain stage from Pau to Superbagnères as the team car sees it: the gap to the break, and the road that is left to close it.",
    about: [
      "In the team car you drive behind the race and hardly see it. What you have is a radio and a gap in minutes, and from those you decide when to start the chase. This map gives you that view for a fictional stage over the Pyrenees, 181 km with the finish on top of the last climb.",
      "Read the gap together with the road that is left. An old rule of thumb says a bunch wins back a minute every ten kilometers on the flat. Climbs break that rule, so look at the gradients too. The gap chart shows whether the lead is already shrinking, and the profile shows how much climbing is still to come.",
      "Press Run scenario for the last 20 km in one minute. The break starts with about 1:40 and is caught 3 km from the line. Click a group for its riders, or a climb for its gradient kilometer by kilometer. Hover the road and it tells you how far the finish is. The race and its 152 riders are simulated.",
    ],
    fit: "A stage is a map from above and a profile from the side. FusionCharts draws the road over the departments of France and the same road as a climb, with every group in the same place on both.",
    elements: [
      { name: "Rider groups", text: "Each group on the road as a circle, sized by its riders. Click one to see who is in it, team by team." },
      { name: "Time gaps", text: "The time between two groups, written on the road between them. It is taken when the second group passes the same point." },
      { name: "Stage profile", chart: "combination-chart", text: "The climbs from the side, with every group marked on them. You see at once who is already over the top." },
      { name: "Gap to the peloton", chart: "multi-series-line", text: "The lead at every kilometer so far. If the line bends down before the last climb, the break is in trouble." },
      { name: "Live speed", chart: "realtime-line", text: "The speed of the group you picked. On a climb, the one that keeps its speed is the one to follow." },
      { name: "Gradient of a climb", chart: "column-chart", text: "One climb, a column for each kilometer. The steepest ones are where the attacks go." },
      { name: "Race radio", text: "Every move as it is called, newest first, with the race time." },
    ],
    packs: ["maps", "charts", "widgets"],
  },
  {
    slug: "song-contest",
    title: "Contest Voting Results",
    tagline: "Who gets the twelve points?",
    summary: "The final of a fictional song contest, vote by vote, with the points flying across Europe and a lead that is not safe until the last reveal.",
    about: [
      "The vote is the best part of the evening and the hardest to follow. Thirty-eight countries each give two sets of points, one from a jury and one from the viewers. Here every jury's points are drawn as they are announced, from the country that votes to the acts it picked.",
      "Look past the lead and keep an eye on the points still to come. While there are more of them than the gap, nobody has won. The chord diagram is worth a look too, because it shows who gives twelve points to whom, and neighbors tend to look after each other. Then split the juries from the viewers, since the two rarely agree.",
      "Play the evening, or step through it one vote at a time. Click a country to see every point it gave or received. Press Run the final reveal for the finish. France leads by 41 after the juries, and Finland passes it on the very last reveal to win by 8. The contest is simulated, votes included.",
    ],
    fit: "Points have to travel before they count. FusionCharts draws each vote as connectors on its map of Europe, and once they land, the bars of the scoreboard are sorted again.",
    elements: [
      { name: "Point flows", text: "Lines from the voting country to the acts it scored, thicker for more points. The twelve comes last and glows pink." },
      { name: "Score on the map", text: "Each finalist's total at its capital, with the country shaded by its points so far." },
      { name: "Scoreboard", chart: "stacked-bar", text: "All 25 finalists in order of points. Two colors keep the juries and the viewers apart." },
      { name: "Race for the lead", chart: "multi-series-line", text: "The top five across the evening. Where two lines cross, the lead changed hands." },
      { name: "Who gave 12 points to whom", chart: "chord-diagram", text: "Every twelve as a ribbon from voter to act, grouped by region, so friendly neighbors are easy to spot." },
      { name: "Can still win", text: "How many acts could still take it, counted after every vote. When it says one, the contest is over." },
    ],
    packs: ["maps", "charts", "powercharts"],
  },
  {
    slug: "sales-territories",
    title: "Sales Territory Planner",
    tagline: "A fair patch for every sales rep",
    summary: "Plan the sales territories of a fictional company on a US map. Click a state to give it to another rep and see at once whether the plan is fairer.",
    about: [
      "Every sales team knows which territory is the good one. A planner's job is to make that less true, so that each rep has a fair share of the potential and a drive they can live with. The team on this map belongs to Larkfield Instruments, a fictional company with eight reps and 200 key accounts.",
      "Begin with the balance score and see where it loses points. Here the Northeast holds 39% more potential than its target, and more visits than one person can make in a month. A rep in that spot looks successful and still leaves money behind. Then check the long drives, since a territory can be fair on paper and put a rep fourteen hours from an account.",
      "Pick a rep, then click a state to hand it over. Every change can be undone, so try the bold ones too. Auto-balance moves border states for you. Run scenario hires a ninth rep and builds a territory for them, until all nine are within 10% of target. Texas and California open by county, because giving away a whole big state is often too much.",
    ],
    fit: "You plan a territory with a click on the map, and you judge it by a number. FusionCharts recolors the state and moves the gauge in the same step, so a bad idea shows itself right away.",
    elements: [
      { name: "Territory map", text: "One color for each rep. Click a state and it changes hands." },
      { name: "Key accounts", chart: "bubble-map", text: "Customers sized by revenue. A dashed line runs from each rep to the farthest one, with the driving time on it." },
      { name: "Balance score", chart: "angular-gauge", text: "One number for the whole plan. Under it you see what costs the points, such as long drives." },
      { name: "Potential against target", chart: "bullet-graph", text: "Each territory against the same target, with a band of 10% either side. In a fair plan every bar ends inside the band." },
      { name: "Accounts and visits", chart: "multi-series-bar", text: "The visits a month each territory needs, against the 80 one rep can make." },
      { name: "Assignment table", text: "Who owns which state or county, ready to export as CSV." },
    ],
    packs: ["maps", "widgets", "charts"],
  },
  {
    slug: "drought-monitor",
    title: "Drought Monitor",
    tagline: "Where it is getting drier",
    summary: "A simulated year of drought across the United States, one weekly map at a time, and a second map that shows where it got worse or better.",
    about: [
      "Drought does not arrive on a date. It creeps in over weeks, so people who manage water spend more time comparing maps than reading them. This one covers a simulated year in the US with a new map every week, the way drought maps are really published.",
      "The current map tells you how bad it is. Switch to Change to learn where it is heading, which is usually the better question. Pick a window of four weeks, and whatever turned orange got worse. Then look at the reservoirs nearby. A dry county with a full lake has time, and one with a low lake does not.",
      "Press Run flash drought for a few weeks of heat over central Texas. Some counties get two categories worse, and 44% of the state slips within four weeks. Click a state for its counties, then a county for its whole year.",
    ],
    fit: "A level and a change need two kinds of color, one that runs from pale to dark and one that splits at zero. FusionCharts maps take either on the same states, so you can switch without losing your place.",
    elements: [
      { name: "Weekly map", text: "Each state shaded by how much of it is in severe drought or worse. Press Play and the year goes by in half a minute." },
      { name: "Change map", chart: "diverging-choropleth", text: "Orange where it got worse and green where it got better, over any window from 1 to 52 weeks." },
      { name: "Counties", text: "The five standard categories, county by county, for the state you open." },
      { name: "Lowest six reservoirs", chart: "realtime-cylinder", text: "How full each one is, drawn as the tank it is. Below 40% it is flagged." },
      { name: "Share of area in each category", chart: "stacked-area", text: "How much of the country is in each category, week by week. You see a drought build long before it peaks." },
      { name: "Biggest weekly degradation", chart: "bar-chart", text: "The states that lost the most ground since last week. Click one to open it." },
    ],
    packs: ["maps", "charts", "widgets"],
  },
  {
    slug: "space-station",
    title: "Satellite Ground Track",
    tagline: "When can you see it from your city?",
    summary: "A simulated space station circles the world about every 92 minutes. See where it is now, and when it next passes over your city in the dark.",
    about: [
      "On a clear evening you can see a space station with your own eyes, if you know when to look up. This map works that out for a simulated one, about 420 km up. The circle around it is the ground it can be seen from.",
      "Two things have to be true at once. The station must be above your horizon and in sunlight, and it must be dark where you stand. So look at the circle and at the night side together. A city that glows has both. The pass chart does the same sum for the next three days, and a pass marked visible is worth setting an alarm for.",
      "Speed the clock up to 60 times and one orbit takes a minute and a half. Click a city to see its passes, or switch to the space telescope. Then press Run reboost scenario. A burn lifts the orbit by 2.9 km and each lap takes 3.6 seconds longer, so three days later your pass comes nearly three minutes late. The numbers are true to life, but this is not live tracking.",
    ],
    fit: "Knowing that a satellite will come is of little use without the hour. FusionCharts shows the orbit on its world map and the coming passes as a Gantt chart, so the place and the time sit side by side.",
    elements: [
      { name: "Ground track", text: "The last orbit as a solid line and the next as a dashed one. Each lap lands further west, because the Earth turns underneath." },
      { name: "Footprint", text: "Everyone inside this circle has the station above the horizon. It crosses a country in minutes." },
      { name: "Passes over your city", chart: "gantt", text: "The next passes over the city you picked, each centered on its highest point. The minutes you can really see it are marked." },
      { name: "Altitude, last 30 days", chart: "time-series", text: "The slow fall of an orbit, then a step up where the engines pushed it back." },
      { name: "Speed", chart: "angular-gauge", text: "About 27,600 km an hour for the station. The band shows what is normal for the satellite you picked." },
      { name: "Who can see it now", text: "The cities and tracking stations inside the circle, and the cities that come next." },
    ],
    packs: ["maps", "charts", "widgets", "timeseries", "gantt"],
  },
  {
    slug: "route-map",
    title: "Route Map",
    tagline: "Three record trips around the world",
    summary: "Three real journeys around the world, from Nellie Bly's 72 days by ship and train in 1889 to Wiley Post's flight of less than 8 days in 1933.",
    about: [
      "How long does it take to go around the world? In 1889 Nellie Bly did it in 72 days, by steamship and train. The airship Graf Zeppelin needed 21 days in 1929, and four years later Wiley Post flew it alone in less than 8. Here all three leave on the same day, on one clock.",
      "Watch the stops as closely as the lines. Bly spent five days in Hong Kong before her next ship sailed. The lower chart splits each trip into moving and waiting, and you see how much of a record is made on the ground.",
      "Play the clock and Post is home on the day Bly reaches England. Or pick one traveler and follow them stop by stop. Click a stop to read the date and what happened there. The dates and totals are real, and each is confirmed in at least two sources.",
    ],
    fit: "The shortest way around a globe looks like a curve on a flat map. FusionCharts draws it as a chain of connectors on the world map, and the line chart beside it measures the same path day by day.",
    elements: [
      { name: "Routes", text: "Each leg follows the shortest path over the globe. The legs by train are dashed." },
      { name: "Stops", text: "A marker for every stop, with the day of the journey and a fact from the sources." },
      { name: "Travelers", text: "All three move on one clock, with the road behind them drawn bright. A plane makes a steamship look very slow." },
      { name: "Distance along the route", chart: "multi-series-line", text: "How far each had come at the end of every day. The flat parts are days spent waiting." },
      { name: "Moving and waiting", chart: "stacked-bar", text: "Days on the way against days at a stop. Click a bar to follow that journey." },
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
    tagline: "The world's great telescopes, by kind",
    summary: "Nineteen great observatories around the world, each with an icon for its kind, and a ring around the optical ones that have a dark sky right now.",
    about: [
      "An observatory is built where the sky is good, which is often far from anywhere. This map shows 19 of the great ones, and the icon tells you the kind at once. A dome is an optical telescope and a dish is a radio telescope. The two long arms are a detector for gravitational waves.",
      "An optical telescope can only work at night, so look for the rings. A ring means it is properly dark there now. Radio telescopes do not mind the sun and get no ring. Notice the crowd in northern Chile, where dry air and high ground meet. The icons there have been moved apart, with a thin line back to each real site.",
      "Press Play a day and night travels around the world in six seconds, handing the sky from one telescope to the next. Turn a kind off to see the others better, or click an icon for its story. The sites and the years are real. The ring follows the sun and knows nothing about clouds.",
    ],
    fit: "Here the picture does the work of a legend. FusionCharts maps accept your own images as markers, so a dome or a dish can stand where a plain dot would.",
    elements: [
      { name: "Icons by kind", text: "One picture and one color for each kind, so you do not need a legend to read the map." },
      { name: "Dark sky now", text: "A ring around each optical telescope where the sun is more than 12 degrees below the horizon." },
      { name: "Host countries", text: "Shaded by how many of the observatories they hold." },
      { name: "Kind buttons", text: "Turn each kind on or off. The chart and the numbers follow the map." },
      { name: "Years at work", chart: "bar-chart", text: "How long each one has been observing, oldest first. Parkes in Australia has been listening since 1961." },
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
    summary: "Every UNESCO World Heritage site, counted on one map. Click a continent, then a country, and see which kinds of site it protects.",
    about: [
      "There are 1,273 World Heritage sites, and a map with 1,273 dots would tell you very little. So this one starts with the continents and lets you walk in. Click one and its own map opens, with every country shaded by its number of sites.",
      "Go down one level at a time and compare what is on screen. Each continent has its own scale, so a strong color in Africa can stand for fewer sites than a pale one in Europe. Then look at the split by kind. Worldwide 78% of the sites are cultural and only 19% natural, but some countries turn that around.",
      "Switch to natural sites and every level is counted again. The bars and the doughnut are clickable too, and Back brings you up a level. The counts are real, from UNESCO after its 2026 session. A site shared by two countries counts for both.",
    ],
    fit: "A drill-down is only as good as the maps behind it. FusionCharts has a map for every continent shown here, so a click swaps the map and the charts beside it count the new level.",
    elements: [
      { name: "Two levels of map", text: "The world by continent, then a continent by country. The trail above the map takes you back." },
      { name: "Kind of site", text: "A switch that shows one kind of site at a time, on every level." },
      { name: "Sites by continent", chart: "stacked-bar", text: "The count split by kind, for the continents or for the countries inside one. A click on a bar goes down a level, like a click on the map." },
      { name: "Kinds of site", chart: "donut-chart", text: "The split for the level on screen. Click a slice to keep only that kind." },
      { name: "Country panel", text: "The numbers for one country. Those with the most sites also get a famous example." },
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
    summary: "Put a circle on each location and size it by its value, so a small city with a big number stands out more than a large country without one.",
    about: [
      "A shaded map favors large countries, because they fill more of the picture. A bubble map does not. Each place gets a circle the size of its number, so a city stands out for its value and not for the country around it.",
      "Use it when your numbers belong to places you could drive to, such as stores or warehouses. A few dozen circles is a good limit, since after that they start to cover each other. The four cities here are real, and their user counts are simulated sample data.",
    ],
    fit: "FusionCharts can size the circles from your values. You set the smallest and the largest radius once, and every new number finds its place between them.",
    elements: [
      { name: "Circles", text: "One for each city, sized by its monthly users. Tokyo is the largest with 150 thousand." },
      { name: "City names", text: "Each name sits above its circle, so you read the map without hovering. Hover for the number." },
      { name: "Quiet land", text: "The countries stay in one pale color and hold no data, which leaves the attention on the circles." },
      { name: "One color", text: "Every circle has the same color, so size is the only thing to compare." },
    ],
    packs: ["maps"],
  },
  {
    slug: "diverging-choropleth",
    title: "Diverging Choropleth",
    tagline: "Above and below zero on a map",
    summary: "Color each region by which way it moved and how far, with a neutral color in the middle, so growth and decline can be read from one map.",
    about: [
      "Some numbers only make sense against a middle. Did the rent go up or down, and by how much? This map gives each direction its own color and lets both fade toward a neutral center, so you see the direction first and the size of the change second.",
      "Choose the middle with care, because it decides the story. Zero works for change, and an average works for comparison. Keep both ends the same distance from it, like the 8% on each side here, or one color will look stronger than it should. The rent changes on this map are simulated sample data, not real rents.",
    ],
    fit: "FusionCharts blends the colors between the points you set on the scale. Here those are the two ends and the neutral middle, and every state gets its own shade in between.",
    elements: [
      { name: "States", text: "Each one in the color of its change on last year. Hover a state for the exact figure." },
      { name: "Neutral middle", text: "States that hardly moved stay pale, so your eye goes to the ones that did." },
      { name: "Scale", text: "The bar under the map runs from falling to rising, with no change in the middle." },
      { name: "State labels", text: "The postal code on each state, so nobody has to guess where Iowa is." },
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
