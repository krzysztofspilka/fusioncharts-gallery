import type { Pack } from "@/lib/catalog";
import type { Source } from "@/lib/real-data/types";
import { ROUTES } from "@/lib/routes";

interface MapDemoElement {
  name: string;
  text: string;
}

export interface MapDemo {
  slug: string;
  /** Gallery card title. */
  title: string;
  /** One-line teaser under the tile title, at most 40 characters. */
  tagline: string;
  /** Subtitle under the page heading. */
  summary: string;
  /** One or two plain-English paragraphs on what the example shows. */
  about: string[];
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
    tagline: "Simulated flights and delays over Europe",
    summary: "Simulated European air traffic, from airport load to storm holds.",
    about: [
      "A simulated day of European air traffic, flown by fictional airlines. Every country is colored by the flights in its airspace right now, or by en-route delay. Airports are circles sized by movements an hour, and the busiest city pairs are drawn as routes. About 340 aircraft, one in every 12 flights, glide along their great-circle paths and update every two seconds.",
      "Click an airport to highlight its routes and open its hourly arrivals and departures. Click a country to open its own map with regional airports. Run the scenario to watch a thunderstorm line build over southern Germany at 15:00. Planes reroute around it and Munich's arrivals go into holding stacks. Weather then overtakes ATC capacity as the biggest cause of delay.",
    ],
    elements: [
      { name: "Moving aircraft", text: "One in 12 flights drawn as a plane on its great-circle route. Positions update every 2 seconds and glide in between." },
      { name: "Country layer", text: "Flights in each national airspace or en-route delay in the last hour, switched with one toggle." },
      { name: "Airports and routes", text: "Circles sized by movements an hour. Route lines get thicker with traffic and change color with delay." },
      { name: "Storm cells", text: "Thunderstorm polygons placed by latitude and longitude. Aircraft fly around them and Munich's arrivals hold." },
      { name: "Drill-down", text: "Click one of five big countries to open its own map with regional airports and domestic routes." },
      { name: "Linked charts", text: "Network flights an hour against last year, and delay minutes by cause as a Pareto that re-sorts itself." },
    ],
    packs: ["maps", "charts"],
  },
  {
    slug: "hurricane-tracker",
    title: "Hurricane Advisory Tracker",
    tagline: "Forecast cone and coastal warnings",
    summary: "A hurricane tracked advisory by advisory, with its forecast cone and coastal warnings.",
    about: [
      "A fictional hurricane, Mara, forms south of the Cayman Islands and heads for the US Gulf coast. Each advisory draws its past track, a forecast track with a strength letter at every point, and the cone where the center will likely go. Wind circles follow the storm between advisories. States take the color of their highest watch or warning, and the coast is colored stretch by stretch.",
      "Play the advisories, scrub to any of the 21, or run the scenario to watch Mara grow from a tropical storm to a major hurricane while the cone swings west and the watches become warnings. Click a state to see its counties, with the people under each warning and inside the cone.",
    ],
    elements: [
      { name: "Forecast cone", text: "Circles along the forecast track, merged into one shape and placed on the map by latitude and longitude." },
      { name: "Watches and warnings", text: "Hurricane and tropical storm alerts in their standard colors, from state level down to single counties." },
      { name: "Track and forecast points", text: "Past positions colored by strength, and forecast points lettered D, S, H or M. Hover one for its time, wind and pressure." },
      { name: "Wind field", text: "Tropical-storm-force and hurricane-force winds around the storm, moving with it between advisories." },
      { name: "County drill-down", text: "Click a state to see which counties are on alert and how many people live inside the cone." },
      { name: "Intensity and people charts", text: "The wind forecast with its uncertainty band, and how many people each advisory put under a watch or warning." },
    ],
    packs: ["maps", "charts", "timeseries"],
  },
  {
    slug: "outbreak",
    title: "Outbreak Surveillance",
    tagline: "Daily cases and travel-linked spread",
    summary: "A fictional virus spreading across 123 countries, one day per frame.",
    about: [
      "A world map plays back 400 days of a fictional outbreak, one frame per day. Countries are shaded by new cases per 100,000 people and red circles grow with each country's total. When a country reports its first case, a line lights up from the country it came from, glows and fades. Every chart on the page follows the same frame.",
      "Play the run at one of three speeds or drag the scrubber to any day. Hover a country to see its numbers and where its first case came from. Click it to open its own map, where the time-lapse carries on region by region. Run the variant scenario to watch a faster-spreading strain appear in Frankfurt on day 220, travel out within a week and drive a second, taller wave.",
    ],
    elements: [
      { name: "Shaded countries", text: "New cases per 100,000 people, 7-day average, from a gradient color range. Restyled every frame." },
      { name: "Case circles", text: "Map markers sized by each country's total cases, in the red-circle style of the classic outbreak dashboards." },
      { name: "Travel links", text: "Connectors from the source country to each new one. They glow for three days, then fade." },
      { name: "Date stamp", text: "Map annotations in the corner show the date and the running total." },
      { name: "Region drill-down", text: "Click a country to swap in its own map. The ranking and the daily chart follow it." },
      { name: "Linked charts", text: "Daily cases with a 7-day line and a marker at the current frame, beside a top 10 that re-sorts every day." },
    ],
    packs: ["maps", "charts", "timeseries"],
  },
  {
    slug: "power-grid-europe",
    title: "Grid Carbon and Power Flows",
    tagline: "Carbon intensity and cross-border flows",
    summary: "How clean each country's power is this hour, and the flows crossing its borders.",
    about: [
      "The map colors 33 countries by the carbon intensity of the power they use this hour, and a toggle switches it to renewable share or price. An icon on each country shows its largest source. Arrows between neighbors show how much power crosses each border and which way. All figures are simulated: weather and demand set each country's price, and power flows from cheap to dear until the lines are full.",
      "Click a country to open its generation mix and its trade with each neighbor. Drag the scrubber back through the last 24 hours, or switch to the next 72 hours to see the forecast drawn hatched. Run the windy evening to watch a front sweep in from the Atlantic after sunset. The north turns green over four hours and Germany starts sending power to France.",
    ],
    elements: [
      { name: "Carbon map", text: "Countries colored on a gradient by carbon intensity. A toggle swaps in renewable share or price without redrawing the page." },
      { name: "Flow arrows", text: "Connectors as wide as the flow, with an arrowhead and a label showing megawatts and direction. A flow that has just reversed turns pink." },
      { name: "Source icons", text: "Image markers show each country's largest source this hour, so a nuclear France and a wind-powered Denmark stand out at a glance." },
      { name: "Forecast mode", text: "The next 72 hours on the same map, hatched and labeled as a forecast so it is never mistaken for a measurement." },
      { name: "Weather overlay", text: "The wind front and the sunset line are drawn by latitude and longitude, which shows why the colors change." },
      { name: "Linked charts", text: "The country panel and the charts below follow the map's hour and the country you pick." },
    ],
    packs: ["maps", "charts"],
  },
  {
    slug: "follow-the-sun",
    title: "Global Market Hours",
    tagline: "Exchange sessions across time zones",
    summary: "Twelve stock exchanges opening and closing as the day moves west.",
    about: [
      "A world map with every country colored by its local business hours, from night through the working day to after hours. A shaded band shows where the sun is down right now, with soft twilight edges, and it moves west as the clock runs. Twelve real exchanges light up while they trade and dim when they close. Each one counts down to its next open or close.",
      "The clock starts at the real time. Play it at up to an hour a second, or drag the scrubber through the trading day. Run scenario replays a simulated sell-off that starts in Asia. Index bars turn red as Tokyo and Hong Kong open, and the handover lines pulse red into Europe. The gauge follows the open markets west until New York closes. Hover a country for its local time, or click an exchange for its intraday chart. Index figures are simulated.",
    ],
    elements: [
      { name: "Day and night band", text: "Annotation paths placed by latitude and longitude and recalculated every simulated minute, with twilight in three steps." },
      { name: "Business hours", text: "Each country is colored from a categorical color range by its local time, using its exchange's own session where it has one." },
      { name: "Exchange markers", text: "Lit while trading and dimmed when closed, with live countdown labels updated in place." },
      { name: "Session handovers", text: "Connectors that follow the trading day west and pulse when the exchange at their end opens." },
      { name: "Intraday candles", text: "A FusionTime candlestick with volume for the exchange you pick, or for the latest to open." },
      { name: "Index moves", text: "Bars around zero for each exchange's simulated main index. A gauge beside the map counts the markets open now." },
    ],
    packs: ["maps", "charts", "widgets", "timeseries"],
  },
  {
    slug: "trade-chokepoints",
    title: "Maritime Chokepoint Monitor",
    tagline: "Shipping lanes and reroute impact",
    summary: "Shipping lanes through eight chokepoints, and what closing one costs.",
    about: [
      "The map shows 23 trade lanes routed through eight chokepoints, from Suez and Bab el-Mandeb to Panama and the Cape of Good Hope. Lines thicken with ships a week, chokepoint circles grow with ships a day, and countries are shaded by how much of their seaborne trade passes the chokepoint you select. Transits are simulated at real-world scale, and each lane stands for a whole corridor.",
      "Close any chokepoint and the model reroutes every lane that used it, or marks it stuck when there is no way round. The charts below show what each closure costs in days and fuel, and who is most exposed. Run the scenario to watch a security warning turn into a Red Sea closure over 20 weeks.",
    ],
    elements: [
      { name: "Lanes as connector chains", text: "Port-to-port lanes run through chokepoint and sea waypoints, so a closure visibly swings them round Africa or Cape Horn." },
      { name: "Chokepoint markers", text: "Size is ships a day and color is status, so a closed canal shrinks to red while the Cape swells." },
      { name: "Country shading", text: "Each country's share of seaborne trade through the selected chokepoint, or rerouted, from a simple gravity model of trade." },
      { name: "Risk zones", text: "Security warning areas drawn by latitude and longitude as map annotations." },
      { name: "Voyage days by lane", text: "The normal voyage plus the days rerouting adds, with lanes that have no sea route called out." },
      { name: "Daily transits", text: "FusionTime lines for the selected chokepoint and the one that takes its traffic, with event markers and a three-month projection." },
    ],
    packs: ["maps", "charts", "timeseries"],
  },
  {
    slug: "wildfire-smoke",
    title: "Wildfire Response Operations",
    tagline: "Incident command map for wildfires",
    summary: "An incident command map for a growing wildfire, from its divisions and aircraft out to the smoke it sends across the country.",
    about: [
      "The page opens on the Elk Hollow Fire, a fictional fire in Lake and Colusa counties, California. The red edge is uncontrolled fire and the ink edge is completed line. Lettered tags mark the divisions, clockwise from the heel, with the units working each one. Evacuation orders and warnings surround the towns in the fire's path. In daylight, helicopters work from the nearest reservoirs while air tankers lay retardant ahead of the head.",
      "Below the map, the panels follow the fire as it runs. Switch to California to see the smoke as air quality, county by county, or to the whole country for every active fire. Run the overnight scenario to watch a wind shift push the fire toward Stonyford and Lodoga. Orders replace warnings. Containment falls as the perimeter outruns the line. By dawn the smoke reaches Sacramento, just before the morning air attack.",
    ],
    elements: [
      { name: "Incident map", text: "The California county map, drawn at incident scale and cropped to the fire. The perimeter and evacuation zones are annotations placed by latitude and longitude." },
      { name: "Division tags", text: "One marker per division with its letter and the units working it, colored by line status. Hover a tag for its crews and engines." },
      { name: "Aircraft", text: "Helicopters cycle between dip sites and the fire edge, and air tankers lay retardant ahead of the head. They fly in daylight only." },
      { name: "Containment", text: "A gauge of completed line against the perimeter, with the status of each division beside it." },
      { name: "Resources requested and assigned", text: "Overlapped bars for each kind of unit. The gap closes as the incident commander's orders arrive." },
      { name: "Drill-down", text: "Out to California's counties in the six AQI categories, then the whole country. Click a county for its hourly PM2.5." },
    ],
    packs: ["maps", "charts", "widgets", "overlappedbar2d"],
  },
  {
    slug: "grand-tour",
    title: "Cycling Race Tracker",
    tagline: "Breakaway gaps on a mountain stage",
    summary: "A Pyrenean mountain stage live, with the breakaway's gap closing on the final climb.",
    about: [
      "A fictional queen stage runs 181 km from Pau to a summit finish at Superbagnères, over four classified climbs in the Pyrenees. Departments change color as the head of the race crosses them, and the route fills in behind it. Each rider group rides the road as a labeled circle sized by its riders, with the time gap printed on the road to the group ahead.",
      "Click a group to see its riders by team, or a climb to see its gradient kilometer by kilometer. Hover the road for the distance to the finish. Run the scenario to play the last 20 km in a minute. The breakaway starts with 1:40 in hand. On the final climb the gap line drops and the chasers are caught. The break is swept up 3 km from the line.",
    ],
    elements: [
      { name: "Rider groups", text: "Every group on the road as a circle sized by its riders. They glide along the route each second, and a click lists the riders by team." },
      { name: "Time gaps", text: "The road between two groups is shaded and carries the gap, timed as the second group passes the same point." },
      { name: "Route and departments", text: "The route is a chain of FusionMaps connectors, one a kilometer, each with its distance to the finish. Departments turn from still to come to raced." },
      { name: "Waypoints", text: "Shaped markers for every point a sports director plans around. Click a climb for its gradient by kilometer." },
      { name: "Linked charts", text: "The stage profile with each group marked on it, and the breakaway's gap by kilometer. A live line follows the speed of the selected group." },
      { name: "Race radio", text: "Every move of the race as it happens, newest first, with the race time." },
    ],
    packs: ["maps", "charts", "widgets"],
  },
  {
    slug: "song-contest",
    title: "Contest Voting Results",
    tagline: "Jury and televote points, vote by vote",
    summary: "A fictional contest final vote by vote, with the points flying across Europe.",
    about: [
      "Thirty-eight countries vote in the final. Each gives two sets of points from 12 down to 1, one from its jury and one from its viewers. Countries are shaded by their points so far, and each finalist's capital shows its live score. When a jury votes, a ring marks the country and its points fly out to the ten acts it chose. The 12 comes last and brightest.",
      "Play the evening at three speeds or step through it vote by vote. A toggle splits the jury points from the televote. Click a country to see every point it gave or received. Run the final reveal to watch France lead by 41 after the juries. Finland's televote then overtakes it on the last reveal, by 8 points.",
    ],
    elements: [
      { name: "Point flows", text: "Connectors from the voting country to each act it scores, thicker for more points. The 12 glows pink with its label on the line." },
      { name: "Shaded countries", text: "Points so far on a gradient color range, restyled after every vote. The winner floods pink at the end." },
      { name: "Score badges", text: "A marker at each finalist's capital, with its running total as the label." },
      { name: "Spotlight", text: "An annotation ring around the country now voting, placed from its latitude and longitude." },
      { name: "Follow a country", text: "Click a country, badge, flow or scoreboard bar. Its points given or received are drawn as their own set of connectors." },
      { name: "Linked charts", text: "A scoreboard re-sorts after every vote. A line follows the top five, and a chord diagram shows who gave 12 to whom." },
    ],
    packs: ["maps", "charts", "powercharts"],
  },
  {
    slug: "sales-territories",
    title: "Sales Territory Planner",
    tagline: "Assign and balance territories by click",
    summary: "Click states to move them between reps and watch every territory rebalance live.",
    about: [
      "A US map colored by the eight sales territories of a fictional company. Key accounts are circles sized by revenue, and a dashed line runs from every rep to their farthest account with the drive time. Each territory's label shows its potential and how far it sits from target. Texas and California are split by county, so you can open either one and hand counties over one at a time.",
      "Pick a rep under the map, then click states to give them to that rep. Every chart and the assignment table update with each click. Undo and redo any change, or scrub through the plan's history. Auto-balance moves border states for you, and the plan exports as CSV. Run the scenario to hire a ninth rep and watch a Mid-Atlantic territory carved out of the two most overloaded ones.",
    ],
    elements: [
      { name: "Territory colors", text: "States take a categorical color range, one color per territory. A click recolors the map at once." },
      { name: "County drill-down", text: "Texas and California open by county, with the same click to assign. Export the plan as a state and county assignment table." },
      { name: "Accounts and reps", text: "Key accounts are circles sized by revenue. Reps are person icons at their home base." },
      { name: "Reach lines", text: "Connectors run from each rep to their farthest account, labeled with the drive time." },
      { name: "Target bullets", text: "Each territory's potential against a shared target band, 10% either side." },
      { name: "Balance gauge", text: "One score for the whole plan, with the points lost to each kind of imbalance underneath." },
    ],
    packs: ["maps", "widgets", "charts"],
  },
  {
    slug: "drought-monitor",
    title: "Drought Monitor",
    tagline: "Weekly drought categories and change",
    summary: "A simulated year of US drought, week by week, then a map of where it got worse or better.",
    about: [
      "The map plays a simulated year of drought across the US, one weekly map at a time. States are shaded by the share of their area in severe drought or worse. Circles mark major reservoirs, sized by capacity and labeled with how full they are. Switch to Change and pick a window of up to 52 weeks to see where conditions got worse in orange or better in green.",
      "Click a state to open its counties, each colored by its drought category from D0 to D4, and the charts below follow it. Run the flash drought scenario to watch central Texas jump two categories in six weeks while Lake Travis and Lake Texoma fall below 40% full.",
    ],
    elements: [
      { name: "Weekly map", text: "States shaded by the share of their area in severe drought or worse. One map a week, a year in 30 seconds." },
      { name: "Change map", text: "The same map recolored: orange where conditions got worse, green where they got better, over 1 to 52 weeks." },
      { name: "County drill-down", text: "Click any state for its counties in the five standard categories. Click a county to see its whole year." },
      { name: "Reservoirs", text: "Circles sized by capacity with a live percent-full label, and cylinder gauges for the lowest six." },
      { name: "Share of area", text: "The classic stacked area of each category, week by week, for the country or the open state." },
      { name: "Weekly degradation", text: "The states where the most area got worse since last week. Click a bar to open that state." },
    ],
    packs: ["maps", "charts", "widgets"],
  },
  {
    slug: "space-station",
    title: "Satellite Ground Track",
    tagline: "Where a satellite is and who can see it",
    summary: "A space station circles the world map every 92 minutes, showing where it is, where it goes next and who can see it.",
    about: [
      "A simulated space station orbits about 420 km up at 51.6°, once every 92 minutes. Its last orbit is a solid line, its next orbit a dashed line, and both are split where they leave the map's edge. A circle follows the station and shows the ground it can be seen from. The country under it lights up and the night side moves with the sun. Cities glow when a visible pass is under way, and tracking stations show a dashed link while they are in contact.",
      "Speed up to 60× to watch one orbit in about 90 seconds, or switch to a space telescope or an Earth-observation satellite. Click a city to see its passes for the next 3 days. Run the scenario to watch a reboost burn raise the orbit by 2.9 km. The altitude chart steps up and each lap gets about 3.6 seconds longer. The pass chart then shows how much later each pass comes, from seconds tonight to nearly 3 minutes in three days.",
    ],
    elements: [
      { name: "Ground track", text: "Last orbit solid and next orbit dashed, drawn by latitude and longitude and split at the map's edge." },
      { name: "Footprint", text: "The ground the satellite can be seen from, recalculated as it moves. It turns into a band over the poles." },
      { name: "Cities and tracking stations", text: "Markers recolored in place as each one gains or loses sight of the satellite." },
      { name: "Altitude, last 30 days", text: "A FusionTime line of slow decay and reboost burns, each marked R." },
      { name: "Pass Gantt", text: "Each pass over the chosen city, centered on its highest point and split into visible, daylight and Earth's shadow." },
      { name: "Speed gauge", text: "Orbital speed, with a band for each satellite's orbit." },
    ],
    packs: ["maps", "charts", "widgets", "timeseries", "gantt"],
  },
  {
    slug: "route-map",
    title: "Route Map",
    tagline: "Three record trips around the world",
    summary: "Three record journeys around the world, from 72 days by sea and rail to under 8 days by air.",
    about: [
      "The map follows three real journeys around the world, stop by stop. Nellie Bly went by steamship and train in 1889. The airship Graf Zeppelin flew round in 1929, and Wiley Post flew alone in 1933. Each route follows the great circle between its stops, and the countries where a traveler stopped are shaded.",
      "Play the clock to watch all three set off on the same day, or pick one traveler to follow. Click a stop on the map or in the list for the date and what happened there. The charts below show how far each had come by the end of every day, and how much of each trip went on waiting.",
    ],
    elements: [
      { name: "Great-circle routes", text: "Each leg is a chain of connectors between invisible markers, so long hops curve the way they were flown or sailed. Train legs are dashed." },
      { name: "Stops", text: "A marker at every stop. Its tooltip gives the day of the journey and a fact from the sources." },
      { name: "Travelers", text: "Each traveler moves along the route on a shared clock, with the road behind them drawn bright." },
      { name: "Countries with a stop", text: "Shaded from a color range by how many of the shown journeys stopped there. Hover one to see where." },
      { name: "Distance by day", text: "One line a journey, growing as the clock runs. Post's line ends on day 8 and Bly's on day 73." },
      { name: "Moving and waiting", text: "Stacked bars of days on the way and days waiting, leg by leg. Click a bar to open that stop." },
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
    summary: "Nineteen great observatories, each marked with an icon for its kind, and which have a dark sky right now.",
    about: [
      "Each of the 19 observatories is an image marker, drawn as an icon for its kind. Optical telescopes are domes and radio telescopes are dishes. Gravitational-wave detectors show the two long arms they are built around. Where icons would overlap, as in northern Chile, they move apart and a thin line leads back to the real site.",
      "Turn each kind on or off, and the host countries recolor with them. The sun moves too. A ring marks every optical telescope under a dark sky right now, and Play a day runs the next 24 hours in six seconds. Click an icon or a bar in the chart for the observatory's numbers and its story.",
    ],
    elements: [
      { name: "Icons by kind", text: "Image markers drawn from SVG, one shape and color per kind, so the type of place reads without a legend." },
      { name: "Overlap handling", text: "Icons that would cover each other move apart, with a dot and a line back to the true site." },
      { name: "Dark sky now", text: "The sun's position is worked out for the time shown. Optical telescopes more than 12° into the night get a turning ring." },
      { name: "Host countries", text: "Shaded from a color range by how many of the shown observatories they hold." },
      { name: "Kind filter", text: "Buttons above the map turn each kind on or off. The map, the chart and the numbers follow." },
      { name: "Years at work", text: "A bar for each observatory, longest first, labeled with its year of first light. Click a bar to open it." },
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
    summary: "UNESCO World Heritage sites on a world map that opens each continent's countries, with the split by kind at every level.",
    about: [
      "The world map shades each continent by the World Heritage sites of its countries, 1,273 sites in all after the 2026 session. Click a continent and its own map opens, with every country shaded by its count. Click a country for its sites by kind and one famous example.",
      "A switch above the map picks one kind of site, and every level recolors. The bars rank the continents, or the countries inside one, and a click on a bar drills down too. The doughnut gives the split by kind for the level on screen; click a slice to filter by it.",
    ],
    elements: [
      { name: "Two levels of map", text: "The world map with its continents, then a continent's own map with its countries. Back and the trail above the map return." },
      { name: "Shading", text: "A gradient color range for each kind of site, from few sites to many. Countries with none stay plain and do not react." },
      { name: "Kind of site", text: "A switch that recolors every level by one kind. The doughnut and the bars follow it." },
      { name: "Linked bars", text: "Sites by kind, stacked, for the continents or a continent's top countries. A click on a bar drills down." },
      { name: "Doughnut", text: "The split by kind for the level on screen. Click a slice to filter the map by it." },
      { name: "Country panel", text: "The counts by kind, and a famous example for the countries with the most sites." },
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
    summary: "Circles sized by value at exact locations",
    about: [
      "A bubble map places a circle at each location and sizes it by value. Unlike a shaded map, it does not let large countries dominate the picture, so a small city with a high value still stands out.",
      "Use it when values belong to cities, sites or stores and not to whole regions.",
    ],
    elements: [
      { name: "Data", text: "One value for each of a few to a few dozen locations" },
      { name: "Retail", text: "Revenue by store or city" },
      { name: "Marketing", text: "Event attendance by venue" },
      { name: "Operations", text: "Stock held at each warehouse" },
      { name: "IT", text: "Traffic served by each data center" },
    ],
    packs: ["maps"],
  },
  {
    slug: "diverging-choropleth",
    title: "Diverging Choropleth",
    tagline: "Above and below zero on a map",
    summary: "Above and below zero on a map",
    about: [
      "A diverging choropleth uses two colors that meet at a neutral middle. Regions that rose take one color, regions that fell take the other, and pale regions barely changed. Direction and strength are visible in one view.",
      "Use it for change, balance or distance from an average.",
    ],
    elements: [
      { name: "Data", text: "Values on both sides of a meaningful middle" },
      { name: "Business", text: "Growth or decline by state" },
      { name: "Politics", text: "Swing between two parties" },
      { name: "Climate", text: "Difference from the normal temperature" },
      { name: "Real estate", text: "Price change by region" },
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
