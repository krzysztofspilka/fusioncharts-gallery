import type { Pack } from "@/lib/catalog";
import { ROUTES } from "@/lib/routes";

export type DashboardCategory = "Finance" | "Technology" | "Transport" | "Industry" | "Science & health" | "Sport & media";

/** Category order on the Dashboards page. */
export const DASHBOARD_CATEGORIES: DashboardCategory[] = ["Finance", "Technology", "Transport", "Industry", "Science & health", "Sport & media"];

/** One colour per category, for the filter chips and the sidebar glyphs. */
export const DASHBOARD_TINT: Record<DashboardCategory, string> = {
  Finance: "#eab308",
  Technology: "#5b8def",
  Transport: "#28d9c5",
  Industry: "#ff7a59",
  "Science & health": "#3dd68c",
  "Sport & media": "#d946ef",
};

interface DashboardElement {
  /** Short name of the element, shown in bold. */
  name: string;
  /** One or two sentences on what it shows and why it matters. */
  text: string;
}

export interface Dashboard {
  slug: string;
  title: string;
  category: DashboardCategory;
  /** Who the screen is designed for. */
  audience: string;
  /** One line under the tile title. */
  tagline: string;
  /** Subtitle under the page heading. */
  summary: string;
  /** Where the data comes from, for the Markdown version. Without it, the data is simulated in the browser. */
  data?: string;
  /** One or two plain-English paragraphs on what the dashboard contains. */
  about: string[];
  /** The elements that matter most on this dashboard. */
  elements: DashboardElement[];
  /** FusionCharts packs the dashboard renders with, warmed when its tile is hovered. */
  packs: Pack[];
}

export function dashboardHref(slug: string): string {
  return `${ROUTES.dashboards}/${slug}`;
}

export function matchesDashboard(item: Dashboard, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  return [item.title, item.tagline, item.category, item.summary, item.audience].some((field) => field.toLowerCase().includes(q));
}

export const DASHBOARDS: Dashboard[] = [
  {
    slug: "trading-desk",
    title: "Trading Desk",
    category: "Finance",
    audience: "Macro trader",
    tagline: "A cross-asset market terminal",
    summary: "A market terminal that replays real days from December 2026. Currencies, Treasury yields and energy close on their real values, and the Fed's hike lands at 14:00.",
    data: "real daily closes for currencies (Fed H.10), Treasury yields (US Treasury) and energy (EIA), replaying 9 to 15 December 2026. Paths within each day, the order book and positions are simulated.",
    about: [
      "A replay of real trading days for a macro desk, starting with the Fed's decision on 9 December 2026. Currencies come from the Fed's H.10, Treasury yields from the Treasury's par curve and energy from the EIA. Each day ends on its real close; the path within the day is a model.",
      "The top of the screen follows one instrument: its real daily closes on a FusionTime axis, with the intraday path below. Type a code or a function in the command bar to jump anywhere. The order book, positions and P&L are simulated on real prices. Replay 14:00 to watch the quarter-point hike land again.",
    ],
    elements: [
      { name: "Command bar", text: "Type an instrument such as EURUSD or a short code to open a panel. BUY 5M EURUSD fills in the order ticket." },
      { name: "Daily and intraday charts", text: "Two years of real daily closes on one FusionTime axis, with moving averages, Bollinger Bands and the Fed's rate moves marked. Below, the day's path runs from the prior close to the real one." },
      { name: "Market map", text: "A treemap of every instrument, grouped by asset class and colored by today's move against a usual day. Select a tile to open it." },
      { name: "Yield curve and option volatility", text: "The Treasury curve today against its real level a month earlier, beside a model option smile set from real realized volatility." },
      { name: "Positions and order ticket", text: "A simulated book on real prices, with value at risk from real volatility and correlations. Orders fill against the simulated book." },
      { name: "Alerts", text: "Each rule raises a watch alert first and a critical one if things get worse. Select an alert to jump to the panel behind it." },
    ],
    packs: ["timeseries", "charts", "widgets", "treemap"],
  },
  {
    slug: "retirement-odds",
    title: "Retirement Odds",
    category: "Finance",
    audience: "Financial planner",
    tagline: "Monte Carlo retirement planning",
    summary: "A retirement plan tested against 1,000 simulated markets. Every slider move re-runs it in a background worker, with stress tests and a second plan alongside.",
    data: "Treasury yields from 22 December 2026, BLS inflation, SSA cost-of-living adjustments and the SSA life table. The market paths are a model estimate.",
    about: [
      "Set a client's plan on the left and 1,000 simulated markets re-run in a background worker as you drag. Savings grow along a glide path from stocks to bonds until retirement. After that the plan draws spending under the chosen rule, and a market counts as a success when spending never falls below 80% of the target.",
      "Pick a stress test to see the plan after a crash in the first year of retirement, or after a bad first decade. The sensitivity chart shows which input moves the odds most, and plan B puts a second retirement age or spending rule on the same markets. Bond returns, inflation and the discount rate start from Treasury yields on 22 December 2026, and the SSA's life table shows how many clients live to the plan's end. Stock returns are assumed, so every result is a model estimate.",
    ],
    elements: [
      { name: "Portfolio fan", text: "Percentile bands of the portfolio by age, with the median and worst 10% drawn as lines. A dashed base median appears while a stress test is applied." },
      { name: "Plan success", text: "A gauge and an on-track-by-age curve for the share of markets that keep spending above 80% of the target." },
      { name: "Stress tests", text: "Three market shocks run on the same 1,000 markets as the base plan. Select one and the whole screen shows the plan under that shock." },
      { name: "What moves the odds", text: "A sensitivity chart that re-runs the plan with each input one step lower and higher. The longest bar is the lever worth discussing first." },
      { name: "Income by source", text: "Median yearly income split into pension and portfolio withdrawals, against the target. The worst 10% line shows how low income can go." },
      { name: "Plan A against plan B", text: "A second plan with its own retirement age and spending, run on the same markets. Differences come from the plan, not from sampling noise." },
    ],
    packs: ["charts", "widgets"],
  },
  {
    slug: "revenue-drilldown",
    title: "Revenue Drill-down",
    category: "Finance",
    audience: "Finance lead",
    tagline: "Revenue you can click through",
    summary: "A revenue workspace for a fictional company. Every filter and click recomputes the page.",
    about: [
      "A revenue workspace for Lumen Co., a fictional company. Cards across the top compare the period with budget. Below them, monthly revenue runs against budget and forecast. Further down, each chart splits revenue a different way.",
      "Every chart doubles as a filter. Click a bar or a slice and the whole page narrows to it. A finance lead can start from a missed number and click down to the country and product line behind it.",
    ],
    elements: [
      { name: "Revenue story", text: "Monthly revenue for the last two years against budget and forecast. The variance chart underneath shows which months beat plan and which fell short." },
      { name: "Top movers", text: "The country and product line pairs that gained or lost most against the prior period. Click one to filter the page to it." },
      { name: "Drill-down chart", text: "Click a region to open its countries. Click a country to open its product lines, and press Back to climb out." },
      { name: "Whole tree", text: "The same hierarchy as a sunburst, so every region and country is visible at once. Click any ring to filter the workspace." },
      { name: "Profit and loss", text: "Revenue down to EBITDA, set against budget and the prior period. Variance bars show at a glance which lines are off plan." },
    ],
    packs: ["charts", "powercharts"],
  },
  {
    slug: "hedge-fund",
    title: "Hedge Fund Monitor",
    category: "Finance",
    audience: "Portfolio manager",
    tagline: "Performance and risk for a fund",
    summary: "A multi-strategy fund on one screen. Performance, risk and exposure read together, so the story behind the numbers is visible.",
    data: "real Treasury yields and Fed exchange rates since 2023 drive the market backdrop. The fund, its holdings and equities are simulated.",
    about: [
      "A fictional multi-strategy fund on a real market backdrop. Rates and dollar moves come from Treasury yields and the Fed's exchange rates since 2023, and December 2026 replays day by day. Equities, credit and the fund's book are simulated. Four headline numbers sit above the fund's value against its benchmark.",
      "Further down, the screen answers why. Return charts show which strategies made the money. Risk panels show how close the book is to its limits. Pick a stress scenario and the screen shows the book as if that shock had just hit.",
    ],
    elements: [
      { name: "NAV vs benchmark", text: "The fund's value against simulated global equities, both rebased to 100 over the chosen range. The drawdown chart below marks the 5% risk cut and the 7.5% stop." },
      { name: "Risk limits", text: "Value at risk and leverage get gauges, and every other limit gets a bar. Warnings start at 80%, so the team can act before a breach." },
      { name: "Stress tests", text: "Four instant shocks to the current book, each with its profit or loss and the risk left afterwards. Click a row to view the book under that shock." },
      { name: "Intraday P&L", text: "Today's profit and loss, live, against what market moves alone would have made. The gap between the two lines is what the managers added. Below it, the replayed day's real Treasury yields, euro and Brent." },
      { name: "Return attribution", text: "A waterfall of what each strategy added or cost over the range, after fees. Click a bar to open that strategy's positions." },
    ],
    packs: ["charts", "powercharts", "widgets", "maps"],
  },
  {
    slug: "payments-fraud",
    title: "Payments & Fraud Ops",
    category: "Finance",
    audience: "Payments ops and fraud lead",
    tagline: "A card network watched second by second",
    summary: "A fictional card network, one second at a time. Start an attack and every fix shows what it costs in good customers.",
    about: [
      "Halyard is a fictional card network carrying about 3,800 payments a second through six issuers. The top chart streams transactions per second with the approval rate on a second axis, so a drop in approvals lines up with the traffic that caused it. Declines are split by reason underneath, and a heat map shows which merchants and regions are hit.",
      "Use the scenario switch to start a card-testing attack or take an issuer offline, then act. Every rule in the Actions panel is priced live on the current traffic, so you see how much fraud it stops and how many good customers it turns away before you switch it on. The block threshold chart shows the same trade-off for every setting. Click a column to move the line.",
    ],
    elements: [
      { name: "Transactions and approval rate", text: "A live dual-axis line fed every second. Each scenario and action leaves a marker, so cause and effect sit on one timeline." },
      { name: "Live price of each rule", text: "Every action runs the same model twice, with the rule on and off. The difference is shown as fraud stopped and good customers declined per minute." },
      { name: "Block threshold trade-off", text: "Columns for good customers declined and a line for fraud stopped at each threshold. Click a column to move the threshold." },
      { name: "Fraud score distribution", text: "Genuine and fraud payments on a log scale with the block line drawn in. It shows why a lower threshold catches more fraud and more good customers too." },
      { name: "Card-testing attack", text: "A bot tries thousands of small online payments on one BIN range. It keeps going while it finds live cards and gives up once a rule stops its approvals." },
      { name: "Issuer and acquirer health", text: "One row per partner with a written status. An outage or a slow issuer is named straight away." },
    ],
    packs: ["charts", "widgets", "powercharts"],
  },
  {
    slug: "ops-center",
    title: "Live Ops Center",
    category: "Technology",
    audience: "On-call engineer",
    tagline: "An SRE war room for a cloud platform",
    summary: "Inject a failure and watch it spread through the service map. Then work the runbook and watch every chart recover.",
    about: [
      "One simulation drives the whole screen. Traffic flows through four regions into a graph of eight services, so a fault in one place shows up as latency and errors in everything that depends on it. Four failures are built in. A region can go dark. A batch job can saturate the database. A checkout release can ship a bug. A flash sale can double demand.",
      "The on-call engineer reads the service map and the latency heat map to find where the trouble started, then picks an action from the runbook. Each action changes the model after a realistic delay, and each has a cost. A failover makes the other regions run hotter. Scaling out raises the hourly bill. The error budget panel shows what the incident cost, and the incident timeline shows how fast it was caught and fixed.",
    ],
    elements: [
      { name: "Service map", text: "A drag-node graph of eight services. Arrows take the color of the service they call, so you can follow a failure back to where it started." },
      { name: "Runbook", text: "Five actions that change the live model. The next step is suggested from what the signals show, and each action states what it costs." },
      { name: "Error budget", text: "Burn rate over the last 5 minutes and the last hour, with a 30-day budget burn-down. The projection turns red when the current burn would use up the month's budget." },
      { name: "Latency by service", text: "A heat map of each service's p95 against its own normal, in 5-second columns. It shows the order in which services slowed down." },
      { name: "Traffic and failures", text: "Real-time charts with a marker at every deploy or action. Failed requests are split by cause, so shed load looks different from a crash." },
      { name: "Regions", text: "A world map with status markers and dashed lines for traffic moved off a drained region. A status bulb shows the health of each region." },
    ],
    packs: ["widgets", "powercharts", "charts", "maps"],
  },
  {
    slug: "earthquake-watch",
    title: "Earthquake Simulator",
    category: "Science & health",
    audience: "Emergency planner",
    tagline: "What a big California quake would do",
    summary: "Drop an epicenter on a real California fault, or pick a historic quake, and watch the waves cross the state. Shaking zones and warning times come from published models.",
    data: "real fault traces (USGS and California Geological Survey), 2020 Census population and a real day of USGS earthquakes. Scenario shaking is a model estimate, not a forecast.",
    about: [
      "A what-if simulator for California earthquakes. Set a magnitude, then click the map to drop an epicenter, and it snaps to the nearest mapped fault. Or pick a historic quake, from San Francisco in 1906 to Ridgecrest in 2019. Press Run and the P and S waves spread out at their real speeds, played ten times faster. Each city counts down the warning an early-warning alert would give it, then lights up with its shaking as the S wave arrives.",
      "Every number is a model estimate, not a forecast. Shaking comes from the intensity equation USGS uses for California. Rupture length follows a standard scaling with magnitude, and people come from the 2020 Census. The Live view replays every quake recorded in California on 14 April 2025, the day of the M5.2 near Julian, from the USGS catalog.",
    ],
    elements: [
      { name: "Epicenter map", text: "Real fault traces from USGS and the California Geological Survey, with the plate boundary and major cities. Shaking zones fill in behind the S wave, and each city shows its shaking as the wave arrives." },
      { name: "Scenario builder", text: "A magnitude slider from M4 to M8 and six historic quakes. Click the map to drop an epicenter; it snaps to the nearest mapped fault." },
      { name: "People by shaking level", text: "How many Californians would feel each level of shaking, from where the 2020 Census counts them." },
      { name: "Warning time by city", text: "Seconds between an early-warning alert and the S wave for the nearest cities. Close to the epicenter the shaking comes first." },
      { name: "Wave arrival", text: "P and S wave arrival times against distance, with the cities and the alert marked." },
      { name: "Live replay", text: "Every quake recorded in California on 14 April 2025, replayed in order from the USGS catalog, with a modeled seismograph." },
    ],
    packs: ["maps", "widgets", "charts", "powercharts"],
  },
  {
    slug: "mars-mission",
    title: "Mars Mission Control",
    category: "Science & health",
    audience: "Flight director",
    tagline: "Flight control for an eight-person crew",
    summary: "An eight-person crew on the way to Mars, seen through telemetry that is eleven minutes old. Real weather and drives from NASA's Perseverance rover show the landing site they are heading for.",
    data: "real Perseverance weather and drives for sols 1880 to 1979, from NASA, replayed in the browser. The ship and its crew are simulated.",
    about: [
      "Flight control for the transit ship Meridian, on day 142 of a 210-day trip to Mars. Everything on screen is about eleven minutes old, because that is how long the signal takes to reach Earth. The crew vitals sit at the top. Below them, the comms panel shows every message traveling between Earth and the ship. The ship systems and the mission timeline follow.",
      "Start a solar flare or a CO2 scrubber fault and a decision appears. Each option shows what the model projects before you choose. Your order then travels to the ship at the speed of light, and you watch it arrive in the comms panel. The crew's reaction reaches you about 22 minutes after you sent it.",
      "The Jezero crater panel replays 100 real sols of NASA's Perseverance rover, from June to September 2026, a Mars hour a second. Its weather station's air temperature or pressure streams hour by hour beside the meters it drove each sol, and the odometer passes marathon distance on sol 1890. Drag the sol slider to jump anywhere in the replay.",
    ],
    elements: [
      { name: "Crew vitals grid", text: "One card per crew member, each with a live heart-rate sparkline. A written status says what is wrong when something is, so color is never the only signal." },
      { name: "Messages in flight", text: "Each message sits on the path between Earth and the ship at its share of the light time. The table gives when it lands and the earliest moment a reply can come back." },
      { name: "Director's decision", text: "Each option is projected by the same model before you choose. Once sent, the order shows when it reaches the crew and when you will see the result." },
      { name: "Radiation and dose", text: "A live dose-rate chart compares the habitat with what the crew actually receives. Each person's career dose is shown against the 600 mSv limit." },
      { name: "Light time to Earth", text: "One-way and round-trip delay across the whole mission, past and projected. It shows why the conversation slows as the ship nears Mars." },
      { name: "Consumables", text: "Days of supply at the current rate of use, against days to Mars and a 30-day reserve. A scrubber fault visibly cuts the oxygen margin." },
      { name: "Jezero crater", text: "Real MEDA air temperature and pressure by Mars hour, with drives and the odometer by sol. A slider jumps to any of the 100 sols." },
    ],
    packs: ["charts", "widgets"],
  },
  {
    slug: "nuclear-plant",
    title: "Reactor Control Room",
    category: "Industry",
    audience: "Reactor operator",
    tagline: "Monitoring a nuclear power unit",
    summary: "A simulated nuclear unit laid out the way control-room standards ask for: calm when normal, impossible to miss when not. Below it sit two years of a real unit of the same design.",
    data: "the control room is simulated. The unit history is McGuire 1's real daily power for 2025 and 2026, from NRC reports.",
    about: [
      "A simulated pressurized water reactor running at full power. The banner at the top states the plant condition in plain words. The four readings beneath it are the ones an operator checks first.",
      "Three scenarios put the layout to work. Load follow ramps power down for the grid and back up. Turbine trip and tube leak are faults to spot fast. Normal running is drawn in grays, and color is saved for anything that needs attention.",
      "The unit history at the bottom is real. It shows McGuire 1 in North Carolina, a reactor of the same design, every day of 2025 and 2026 from NRC reports. Its two refueling outages show as gaps, the last one 29 days long.",
    ],
    elements: [
      { name: "Critical safety functions", text: "One tile for each function that keeps the plant safe, such as core cooling. A glance shows whether the basics are covered, whatever else is going on." },
      { name: "Plant state polygon", text: "Eight key readings drawn as a radar. In normal running it is a regular octagon, so any bulge or dent shows a problem before you read a number." },
      { name: "Alarm list", text: "Alarms sorted by priority, each with a colored badge. New alarms pulse until the operator acknowledges them." },
      { name: "Reactor and turbine", text: "Reactor power and generator output over the last ten plant minutes. The trip line at 109% shows how much margin is left." },
      { name: "Safety margins", text: "Four readings, each on a scale with its normal band and alarm zones marked. Where the pointer sits in the band says more than the number alone." },
      { name: "Unit history", text: "McGuire 1's real daily power for 2025 and 2026, from NRC reports. Shaded spans are refueling outages." },
    ],
    packs: ["charts", "powercharts", "widgets"],
  },
  {
    slug: "warehouse-flow",
    title: "Warehouse Flow Control",
    category: "Industry",
    audience: "Shift manager",
    tagline: "Goods flowing through a warehouse",
    summary: "A distribution center in motion. Goods flow from inbound docks through storage to outbound waves, with bottlenecks surfacing as they form.",
    about: [
      "A simulated distribution center, DC-07 Northfield, running through a shift. The headline at the top says whether orders will make their carrier cut-offs. When a wave is at risk, it names the wave and what is holding it up.",
      "Below it, the goods flow diagram traces every unit from the dock to the truck. A shift manager can move staff between areas and watch the cut-off projections change. The inbound surge button tests how the floor copes with eight extra trailers.",
    ],
    elements: [
      { name: "Goods flow", text: "A Sankey diagram of units per hour moving through the building. Stages at risk or acting as the constraint change color, so the bottleneck is easy to find." },
      { name: "Outbound waves", text: "Progress on the next five waves, with a projected finish for each. The slack column shows minutes to spare, or minutes late, against each carrier's cut-off." },
      { name: "Labor panel", text: "Associates assigned to each area against how many are needed. Use the plus and minus buttons to fix a shortfall, or press Rebalance." },
      { name: "Pick load", text: "A heat map of work against picker capacity for every aisle. Click a zone to highlight it in the labor panel." },
      { name: "Dock doors", text: "Shows what every inbound and outbound door is doing right now. Trailers that sit too long at an inbound door are flagged." },
    ],
    packs: ["charts", "powercharts"],
  },
  {
    slug: "election-night",
    title: "Election Night",
    category: "Sport & media",
    audience: "Newsroom data desk",
    tagline: "The 2024 result as the map fills in",
    summary: "The certified 2024 presidential result, replayed in poll-closing order. Each state fills in as its polls close, beside the race to 270.",
    data: "the certified 2024 US presidential result from the FEC and the Clerk of the House, replayed in poll-closing order.",
    about: [
      "A replay of election night on 5 November 2024, built from the certified result. Each state shows its final count the moment its last polls close, in the real order of poll closing times. The bar at the top tracks the race to 270 electoral votes.",
      "Drag the timeline to revisit any moment, or skip to the final result. Click a state on the map to flip it, and the whole screen recounts. A data desk can use it to explain what each candidate needed.",
    ],
    elements: [
      { name: "Race to 270", text: "Electoral votes fill one bar from each end, with the votes still to come between them. A line marks the 270 needed to win." },
      { name: "Electoral map", text: "Each state is shaded by its winner's margin. Click one to flip it and explore a what-if result." },
      { name: "Popular vote", text: "A needle for the certified two-candidate vote in the states counted so far. It swings with each wave of poll closings." },
      { name: "Closest results", text: "The eight states with the narrowest margins, each filled in as its polls close." },
      { name: "Paths to 270", text: "An exact count of every way the open states can fall. It shows each candidate's shortest route and any state they cannot afford to lose." },
    ],
    packs: ["maps", "charts", "widgets"],
  },
  {
    slug: "match-day",
    title: "Match Day",
    category: "Sport & media",
    audience: "Match analyst",
    tagline: "The World Cup final, minute by minute",
    summary: "The 2026 World Cup final, Spain against Argentina, replayed minute by minute. Every event is real, from FIFA and ESPN. Follow any player and watch each side's shape.",
    data: "a replay of the real 2026 World Cup final, from FIFA and ESPN match data. Player detail and shot positions are simulated.",
    about: [
      "A replay of the 2026 World Cup final in New Jersey, where Spain beat Argentina 1\u20130 after extra time with a 106th-minute goal from substitute Ferran Torres. The line-ups and every event are real, from FIFA's match data checked against ESPN. The 144 minutes, added time included, play in under two minutes.",
      "Drag the timeline or jump to a key moment, and every panel shows the match as it stood then. Click any player for a spotlight on their game. The team totals reach the official figures at full time, while player ratings and passes are simulated around the real events.",
    ],
    elements: [
      { name: "Live player ratings", text: "Both teams on the pitch with their real line-ups and changes, and a simulated rating badge on every player. Ratings move with each action, so you can see who is playing well." },
      { name: "Player spotlight", text: "The selected player's real shots and goals, plus simulated passing and duels. A radar compares them with the average player in the same position." },
      { name: "Passing network", text: "Who passes to whom, simulated from the real line-ups and the official pass totals. Thicker links mean more passes, so each team's shape shows through." },
      { name: "Shot map", text: "All 22 real shots, placed near where the commentary says each was taken. Shots on target are solid, and Spain's 20 against Argentina's 2 tell the story of the final." },
      { name: "Attack momentum", text: "Pressure minute by minute from the real shots and corners, above the line for Spain and below for Argentina. Spells of pressure stand out even when no goal came from them." },
    ],
    packs: ["charts", "powercharts"],
  },
  {
    slug: "rank-race",
    title: "Rank Race",
    category: "Sport & media",
    audience: "Political data desk",
    tagline: "The 2024 campaign money race",
    summary: "Every 2024 presidential campaign's money, month by month from FEC filings. The lead changes hands as the race plays out.",
    data: "monthly net receipts of the 2024 presidential campaigns, from their FEC filings.",
    about: [
      "Net receipts of the 14 campaigns for president that each took in over $3 million, from December 2022 to December 2024. The figures come from the reports each campaign filed with the FEC. The top eight race in a bar chart that re-sorts itself as they overtake each other.",
      "The key moments list jumps to each lead change and to dates on the election calendar. A treemap and a share history chart add context for any month.",
    ],
    elements: [
      { name: "Bar chart race", text: "The top eight campaigns by net receipts, re-ranked continuously as the months play. Pause or drag the month slider to study any moment." },
      { name: "Race summary", text: "The leader and its share of all receipts sit beside the total taken in by every campaign. The top two figure shows how concentrated the money became." },
      { name: "Share treemap", text: "Each campaign's slice of all receipts in the current month. It shows at a glance whether the money is spread out or held by a few." },
      { name: "Share history", text: "Every campaign's share from December 2022 up to the current month. Long rises and falls read as clear lines, which the race alone can hide." },
      { name: "Key moments", text: "Lead changes and dates on the election calendar, with future lead changes kept hidden. Click one to jump the whole page to that date." },
    ],
    packs: ["charts", "treemap"],
  },
  {
    slug: "chart-art",
    title: "Chart Art",
    category: "Sport & media",
    audience: "Designer",
    tagline: "Generative art drawn with a chart",
    summary: "Rose curves and spirographs plotted point by point. Move the sliders and the artwork redraws itself.",
    about: [
      "Generative artwork drawn entirely with points on a single scatter chart. Three patterns are on offer, each based on a classic curve. The sliders shape the curve and set how many layers it uses.",
      "While it plays, the layers turn slowly against each other, so the piece never looks the same twice. The Surprise me button picks a random design. When you like one, save it as an image from the menu in the chart's corner.",
    ],
    elements: [
      { name: "Scatter canvas", text: "Every line in the artwork is a run of scatter points on one chart. The caption counts the points and the redraw time, so you can see how much the chart handles." },
      { name: "Pattern picker", text: "Each pattern is a classic mathematical curve. Switching patterns blooms a new figure out from the center." },
      { name: "Shape sliders", text: "The first two sliders take their names from the pattern, such as petals and twist for a rose. Small moves give very different results." },
      { name: "Color palettes", text: "Five color schemes, each with its own background. The same shape can feel calm in one and electric in another." },
      { name: "Export menu", text: "The chart's own export menu saves the current piece as an image. SVG keeps it sharp at any size." },
    ],
    packs: ["charts"],
  },
  {
    slug: "gpu-cluster",
    title: "GPU Cluster Operations",
    category: "Technology",
    audience: "Cluster SRE",
    tagline: "A 16,384-GPU AI training hall",
    summary: "A fictional AI training cluster running one model across 15,360 GPUs. Fail a node and watch the job stop, the power trace collapse and surge, and effective training time slip.",
    about: [
      "Fernhill Compute's Hall 2 is a fictional cluster of 2,048 nodes in 256 racks. One flagship job, Kitewing 4, runs on 15,360 of its GPUs. The hall map shows every rack in its row position, colored by the view you pick. Click a rack to see its eight nodes and the temperature of every GPU. The training timeline shows step time and throughput with checkpoints marked. Each interruption is shaded, and clicking one shows its root cause and how long recovery took.",
      "Press Play scenario to fail one GPU's memory mid-run. The job stops and the node drains. A hot spare takes its place, then the job reloads its last checkpoint. When every GPU restarts at once, the hall power surges toward the contracted limit. Effective training time drops from 94% to 92%, and the Pareto chart gains one memory fault. The time control switches between a live feed, the last hour and the last day. Replay steps back through the last hour.",
    ],
    elements: [
      { name: "Data hall floor", text: "A heat map of all 256 racks that switches between power, temperature and errors. A mark flags racks past their alert line, and a click opens the rack's nodes and GPUs." },
      { name: "Training job progress", text: "A FusionTime chart of step time and throughput with checkpoint markers and shaded interruptions. Clicking an interruption shows its root cause, recovery time and the work lost." },
      { name: "Power", text: "A live dual-axis line updated every second. Every training step drops the hall by about 7 MW, and a restart surges toward the contracted capacity." },
      { name: "Effective training time", text: "A gauge of productive time over the last 24 hours, with the run to date and the minutes lost today." },
      { name: "Interruptions by cause", text: "A Pareto chart of 466 interruptions over 54 days. GPU and memory faults cause about half of the unplanned ones." },
      { name: "Cooling and fabric", text: "Supply and return water for four coolant units, and a heat map of 120 leaf and spine switches. Both react when the job stops, reloads and restarts." },
    ],
    packs: ["powercharts", "charts", "widgets", "timeseries"],
  },
  {
    slug: "security-ops",
    title: "Security Operations Center",
    category: "Technology",
    audience: "SOC analyst and CISO",
    tagline: "Every alert mapped to MITRE ATT&CK",
    summary: "A security operations center for a fictional manufacturer with 25,000 endpoints, beside a replay of real known exploited vulnerabilities. It turns about 150,000 events a second into a handful of incidents and shows which attacker techniques it can and cannot see.",
    data: "CISA's real catalog of known exploited vulnerabilities for 2025 and 2026, with NIST NVD scores, replayed in the browser. The company, its alerts and its analysts are simulated.",
    about: [
      "Quillon Dynamics is a fictional manufacturer whose security team watches about 150,000 log events a second. The main chart is a MITRE ATT&CK heat map with tactics as columns and techniques as cells. Color shows today's alerts. Hatched cells have no detection at all, so an attacker using them raises nothing. Red cells belong to the selected incident. A second panel replays CISA's real catalog of known exploited vulnerabilities from 2025 and 2026, a day a second, with each CVE's CVSS score and due date.",
      "An analyst starts at the status line and the alert rail, then opens an incident to load its attack timeline and the hosts and accounts it touched. Containment is one click with a confirm step. Play scenario runs a phishing-led credential theft in 90 seconds. Cells light up across the matrix as the attacker moves host by host. The analyst isolates two hosts and disables the account, and the response clock stops at 38 minutes.",
    ],
    elements: [
      { name: "ATT&CK heat map", text: "Shows where today's alerts land and where the blind spots are. Hatched cells are techniques with no detection, which is where an attacker goes unseen." },
      { name: "Active incident timeline", text: "A Gantt bar for each attack step, with a star where it was detected. The gap between a bar's start and its star is the time the attacker had." },
      { name: "Lateral movement graph", text: "The hosts and accounts the incident touched, colored by state. Containment actions sit underneath it, each with a confirm step." },
      { name: "Alert funnel", text: "Billions of events narrow to a few confirmed incidents. It shows how much work automation and triage remove before an analyst ever looks." },
      { name: "Ingestion by source", text: "A feed that drops by more than half turns the dashboard to Watch, because detections that depend on it go blind." },
      { name: "Response times", text: "Weekly time to detect and time to respond against target, by severity. A slipping trend shows up here before it becomes a missed target." },
      { name: "Known exploited vulnerabilities", text: "CISA's real catalog replayed a day a second. Weekly additions by CVSS score sit beside the latest CVEs and their due dates." },
    ],
    packs: ["powercharts", "widgets", "charts", "gantt", "timeseries", "maps"],
  },
  {
    slug: "f1-pit-wall",
    title: "F1 Pit Wall",
    category: "Sport & media",
    audience: "Race strategist",
    tagline: "Pit now or stay out, answered every lap",
    summary: "A strategist's live view of one team's two cars against a 22-car field at a fictional grand prix. Everything updates sector by sector, with a predictor for where a pit stop would put each car.",
    about: [
      "The header answers the questions a strategist checks every lap, from the gap ahead to whether the pit window is open. Below it, the race trace shows every car's gap to the leader, with pit stops and safety car periods marked. The panels around it follow the two team cars in detail, from live telemetry to tire temperatures.",
      "Pick Brandt or Calloway at the top and every panel follows that car. Use Replay to scrub back to any lap. Click a pit marker to see how long the car stood still and what it cost. Play safety car runs a lap 34 incident: the pit window reopens, the rejoin predictor shows P3 if the car boxes, and the field bunches up on the trace.",
    ],
    elements: [
      { name: "Race trace", text: "FusionTime gaps for the field with safety car bands and pit markers. It shows at a glance who is gaining and where a stop would put you." },
      { name: "Pit rejoin predictor", text: "One bar per neighboring car, showing the projected gap if you box this lap. It turns the pit call into a number." },
      { name: "Tire strategy", text: "A Gantt of every driver's stints by compound with predicted stops starred. It shows who still has to stop and on what." },
      { name: "Live telemetry", text: "A 10 Hz stream plus a lap trace against a rival's fastest lap. It shows where on the lap time is being lost." },
      { name: "Tires and brakes", text: "A tire heat map and a brake chart, both against the operating window. Watch and Critical states flag cold tires behind the safety car or a lock-up." },
      { name: "Header and alerts", text: "Five KPI tiles and an alert rail with undercut threats and track status changes. Clicking an alert replays that lap." },
    ],
    packs: ["timeseries", "charts", "powercharts", "widgets", "gantt"],
  },
  {
    slug: "social-monitoring",
    title: "Social Media Monitoring",
    category: "Sport & media",
    audience: "Brand and comms lead",
    tagline: "A live war room for brand conversation",
    summary: "Every public mention of a fictional dog food brand and four rivals streams in minute by minute. Spikes are flagged as they start, and a rising wave of negative talk switches the board into crisis mode.",
    about: [
      "A live listening room for Hearthound, a fictional dog food brand, tracked against four fictional rivals on six platforms. One simulated minute passes every second. The mention stream shows volume by platform against the expected range for the time of day, and marks each spike where it starts. The panels around it show who is talking and how they feel. Clicking a chart filters the whole board.",
      "Play the rumor scenario to watch a crisis unfold in about 90 seconds. A rumor about batch 4417 starts on short video and spreads. Negative mentions grow about eightfold in six minutes and a new topic appears. Once the negative share passes 40% and keeps rising, the board switches to crisis mode and pauses scheduled posts. Post the official statement to shorten the spike. Add responders to bring first response back under target.",
    ],
    elements: [
      { name: "Mention stream", text: "Mentions per minute by platform against the expected range. A dashed marker names the cause the moment a spike starts." },
      { name: "Crisis mode", text: "When the negative share passes 40% and keeps rising for five minutes, the board turns critical. Scheduled posts pause and a case timer starts." },
      { name: "Crisis response", text: "The lead's levers in one place. The official statement shortens the spike and answers part of the queue in one go. Extra responders clear replies faster." },
      { name: "Conversation flow", text: "A Sankey from platform to topic to sentiment. It shows where negative talk starts and which topic carries it." },
      { name: "Trending topics", text: "A treemap sized by volume and colored by how sentiment moved in the last hour. New topics are labeled as they appear." },
      { name: "Care response SLA", text: "First response time on each channel, against that channel's own target." },
    ],
    packs: ["charts", "powercharts", "widgets", "treemap"],
  },
  {
    slug: "airline-occ",
    title: "Airline Operations Control",
    category: "Transport",
    audience: "OCC duty director",
    tagline: "Eight US hubs on a record travel day",
    summary: "Real flights at eight US hubs on 22 June 2025, then the busiest day at TSA checkpoints, replayed a minute a second. A simulated airline flies through them, so a late aircraft pushes back its next flights, its crew and its connecting passengers.",
    data: "real BTS flights at eight US hubs on 22 June 2025, with a simulated airline.",
    about: [
      "The control screen of Velora Air, a fictional airline with eight hubs and 900 aircraft, on a real day. Every flight at the eight hubs on Sunday 22 June 2025 comes from BTS on-time data, with all airlines added together. So every hub figure on the screen is real, from on-time shares to delay causes. The airline itself is simulated, and its flights run late about as often as real flights did at each hub that hour.",
      "Live replays the day from 16:40 Eastern time at a minute a second, as Denver's evening storms build. A duty director picks a hub on the map or in the hub filter at the top, and every panel follows. Dragging a flight onto another aircraft tests a tail swap and shows the knock-on delay before it is applied. Clicking a band in the connections diagram lists the bookings behind it. Play winter storm runs a simulated scenario that halves Chicago's arrival rate through to a clean next morning.",
    ],
    elements: [
      { name: "Aircraft rotations", text: "One row per aircraft of the simulated airline, grouped by fleet. Bars slide right as delays build, while the planned times stay behind them. Drag a flight onto another ship to test a tail swap." },
      { name: "Network map", text: "Hubs colored by their real average departure delay, with the simulated airline's flights on their routes. Click a hub to filter the whole screen." },
      { name: "Connections at risk", text: "Simulated passengers whose connection is now shorter than the minimum. Click a band to see the bookings and the flights they could move to." },
      { name: "Crew legality", text: "How close each base's tightest simulated crews are to the legal duty limit, hour by hour. Pick a hub to see its ten tightest crews." },
      { name: "Hub on-time performance", text: "Real departures within 15 minutes and arrivals within 14 minutes at each hub, all airlines together, against an 80% target." },
    ],
    packs: ["gantt", "maps", "widgets", "charts", "powercharts"],
  },
  {
    slug: "grid-control",
    title: "Grid Control Room",
    category: "Industry",
    audience: "Grid control engineer",
    tagline: "Holding 50 Hz on a national grid",
    summary: "Great Britain's grid on 22 April 2026, the day gas fell to 1.2% of generation, replayed from open data. The national figures are real, and the network under them is simulated. Play the scenario to watch a simulated interconnector trip and the recovery.",
    data: "Great Britain's real grid on 22 April 2026, from Elexon and NESO open data, replayed in the browser. The network under the national figures and the trip scenario are simulated.",
    about: [
      "The national figures are real. They replay from Elexon and NESO open data at 15 seconds a tick, from frequency every 15 seconds to balancing costs every half hour. The single-line diagram at the center is a fictional network fed with those totals. Each link is a circuit colored by how close it runs to its thermal rating, with an arrow in the direction of flow. Dashed links have their breakers open, and the diagram switches between its three voltage levels. Beside it, a live trace shows how far frequency is from 50 Hz.",
      "Click a substation to see its transformers and fault level. Click a circuit, or a row in the top 10 list, to open its current and rating history. Play scenario trips BritNed, a 1,000 MW interconnector, at 14:05 on the real day. Frequency falls towards 49.7 Hz while batteries and pumped storage respond, and the control room re-dispatches within a minute. The trip is simulated. Use Replay to scrub back through it.",
    ],
    elements: [
      { name: "Single-line diagram", text: "Drag-node chart of substations and circuits. Link color shows loading against thermal rating, so an overload stands out before you read a number." },
      { name: "System frequency", text: "Real frequency every 15 seconds, with the operational band shaded and the statutory limits marked. It is the first sign of a lost infeed." },
      { name: "Top 10 loaded circuits", text: "Current against static rating, with the dynamic rating as the target marker. They rank the circuits the engineer must watch." },
      { name: "Transformer thermal", text: "Heat map of the hottest hot-spot each hour for 16 supergrid transformers, with a gauge bar for the one selected. Slow heating shows up hours before an alarm." },
      { name: "Response holding", text: "Stacked columns of frequency response held per service against the requirement line. After a trip it shows how much cover is left for the next loss." },
      { name: "Balancing cost build-up", text: "Waterfall of the day's real balancing costs from NESO, built up half hour by half hour. A step below zero is money the system earned back." },
    ],
    packs: ["powercharts", "widgets", "charts", "timeseries"],
  },
  {
    slug: "hospital-capacity",
    title: "Hospital Capacity Command",
    category: "Science & health",
    audience: "Capacity command lead",
    tagline: "Live bed board for a 1,000-bed hospital",
    summary: "A capacity command center for Kestrel Bay Medical Center, a fictional 1,000-bed hospital, run at the real load of Massachusetts' 2025\u201326 respiratory season. It shows where every admitted patient will go and warns hours before the house runs out of staffed beds.",
    data: "real CDC NHSN and NSSP weekly data for Massachusetts, 2025\u201326, replayed in the browser. The hospital itself is simulated.",
    about: [
      "The hero is a heat map of all 40 units over the last day, colored by how full each one is. Click a row to open that unit and see every bed on it. The forecast predicts the census for the next 72 hours against staffed beds, and a surge-plan prompt appears when it passes 100%.",
      "Below the hero, the respiratory season panel replays real CDC data for Massachusetts, a week every 15 seconds. Columns show admissions for each virus, and lines show how full the state's beds were. Each week rebuilds Kestrel Bay at that week's load, so the flu peak in early January fills the house.",
      "The panels below follow a patient through the house. Ambulances and transfers move on the map and the arrivals Gantt. The operating-room Gantt shows cases held in surgery for want of a recovery bay. The discharge funnel and the Sankey show who is leaving and where they go. Switch to the System view to compare the six hospitals, or press Play surge to watch a Monday morning crisis build and settle in 90 seconds.",
    ],
    elements: [
      { name: "Bed census heat map", text: "Forty units by hour, so the units that filled overnight stand out at a glance. Click a row to see its beds." },
      { name: "Unit beds", text: "Every bed on the chosen unit with its state, plus marks for patients ready to leave and for early-warning alerts. Bed numbers only, no names." },
      { name: "Respiratory season", text: "Real weekly CDC NHSN data for Massachusetts in 2025\u201326, with admissions by virus and bed occupancy. Play, pause or scrub it a week at a time." },
      { name: "Occupancy forecast", text: "A FusionTime line with an 80% band against staffed beds. It drives the Watch and Critical alerts and the surge-plan prompt." },
      { name: "Incoming patients", text: "A region map with moving ambulances and transfers, and a Gantt of their arrival times, so the team sees demand before it reaches the door." },
      { name: "Operating rooms", text: "All 35 rooms, scheduled against actual. Red bars show patients held in surgery because recovery is full." },
      { name: "Patient flow", text: "A Sankey from point of entry, through service and level of care, to discharge destination. Click a band to list the beds on that path." },
    ],
    packs: ["powercharts", "widgets", "charts", "gantt", "timeseries", "maps"],
  },
  {
    slug: "ecommerce-ops",
    title: "E-commerce Live Ops",
    category: "Finance",
    audience: "E-commerce director",
    tagline: "Black Friday war room for six brands",
    summary: "A peak-day war room for a fictional retail group with six brands in 14 country storefronts. Every panel updates live as Black Friday rolls across time zones.",
    about: [
      "The hero stream stacks sales per minute by brand against the same minute last year. Below it, a world map pings each storefront as orders arrive, and a heat map shows every brand in every storefront against today's target. Payment providers sit against their SLA, and the stock panels flag hero products that are running out.",
      "Pick a brand or a storefront and every panel follows. Clicking a heat map cell or a map marker does the same, and clicking a bubble shows that SKU's stock in each warehouse. Play scenario runs Black Friday evening at 160 times real time. Midnight reaches Europe and orders jump. A card provider fails and its traffic moves to the backup. A doorbuster sells out, and the group passes its daily target.",
    ],
    elements: [
      { name: "Sales stream", text: "FusionTime stacked area of sales per minute by brand, with last year as a dashed line and a marker when GMV crosses the daily target." },
      { name: "Live order map", text: "Storefront markers sized by orders, with pings that speed up as orders arrive. Click one to filter the whole screen." },
      { name: "Brand by storefront grid", text: "Heat map of GMV against today's target for all 84 brand and storefront pairs. Click a cell to filter." },
      { name: "Payments health", text: "Each provider against the 95% SLA, and a real-time line of declines that shows traffic moving to the backup." },
      { name: "Hero products and stock risk", text: "A Pareto of the top 30 SKUs and a bubble chart of days of cover against stock sold. Click a bubble to see its stock in each warehouse." },
      { name: "Revenue bridge", text: "Waterfall from today's plan to actual. Each step shows how much one driver added or cost." },
    ],
    packs: ["timeseries", "maps", "powercharts", "widgets", "charts"],
  },
  {
    slug: "taxi-fleet",
    title: "Taxi Fleet Live Ops",
    category: "Transport",
    audience: "Fleet operations manager",
    tagline: "New York's busiest taxi day, replayed",
    summary: "A dispatch floor that replays Saturday 1 November 2025, the busiest yellow-taxi day of 2025 in New York. Real trips by zone meet a simulated fleet of 9,178 cabs across 120 hexagon zones.",
    data: "real NYC yellow-taxi trips from 1 November 2025, replayed with a simulated fleet.",
    about: [
      "The hero is a hexagon map of New York's 120 busiest taxi zones, laid out from their real positions. Each zone is colored by real demand against the free cars nearby. A zone turns amber at 2 and red at 3, with a warning icon on top. Small marks show where the simulated cars are and what they are doing. Click a zone to see what its real trips paid that day. Its open requests and nearest free cars sit beside them, with a repositioning tool that predicts the pickup time before it sends cars.",
      "Every pickup that day arrives as a request, zone by zone, replayed 30 times faster. A FusionTime chart compares the trips with a usual Saturday, and the night after Halloween stands out. The cabs and their drivers are simulated, scaled to the TLC's own fleet figures. Play the concert surge to see a simulated crowd of 3,000 hit the zones around Penn Station and the fleet recover.",
    ],
    elements: [
      { name: "Hexagon zone map", text: "A scatter chart with six-sided markers draws New York's 120 busiest taxi zones from their real positions, so no map file is needed. Color and an icon flag the zones short of cars." },
      { name: "Repositioning tool", text: "Predicts the pickup time in a zone before you move cars there, then sends them through the live model." },
      { name: "Pickup ETA by district", text: "Box plots show the spread as well as the median, so one overloaded district stands out at once." },
      { name: "Driver quality bubbles", text: "Each bubble is a simulated driver placed by acceptance and rating. Size shows trips and color shows the safety score. Click one for the shift card." },
      { name: "Corporate accounts", text: "Each simulated key account's on-time pickups against its 95% contract, flagged Watch the moment it slips." },
      { name: "Trips against a usual Saturday", text: "FusionTime columns of real trips every 15 minutes, with a usual Saturday as a dashed line. The night after Halloween runs far above it." },
    ],
    packs: ["charts", "powercharts", "widgets", "timeseries"],
  },
  {
    slug: "offshore-wind",
    title: "Offshore Wind Farm",
    category: "Industry",
    audience: "Wind farm control room operator",
    tagline: "Beatrice wind farm, replayed live",
    summary: "Beatrice, a real offshore wind farm of 84 turbines in the Moray Firth, replayed from open data on Britain's record wind day. Replay the storm to watch it stop in winds of 35 m/s and restart before dawn.",
    data: "Beatrice wind farm's real metered output from Elexon, with ERA5 wind and waves through Open-Meteo, replayed in the browser. Each turbine, the crews and the jobs are simulated.",
    about: [
      "Beatrice has 84 turbines of 7 MW, 13 km off the Caithness coast. Its metered output comes from Elexon, and the wind and waves at the site from ERA5 through Open-Meteo. The replay opens on 25 March 2026, the day Britain's wind fleet set a record of 23,880 MW. Each turbine's state and readings are simulated and held to the farm's real output. Select a turbine on the map or in a chart to see its readings.",
      "Below the map, output runs against a forecast built from the previous day's wind forecast. The Gantt sets simulated crew transfer jobs against the real sea state. Replay the storm to watch the night of 3 October 2025. The turbines stop one by one as the wind passes 28 m/s and restart before dawn. One stays down with a gearbox fault, waiting for calmer seas.",
    ],
    elements: [
      { name: "Farm layout", text: "Every turbine as a marker shaped and colored by its state and sized by its output, with the wind direction in the corner. A storm front shows up as it sweeps across the farm." },
      { name: "Power curve", text: "Each turbine's output against the wind at its rotor, over the reference curve. A turbine sitting well below the curve is losing energy and is worth a visit." },
      { name: "Output against forecast", text: "The farm's real metered output against a forecast built from the previous day's wind forecast, with its 588 MW capacity marked. Elexon shows no curtailment on either day." },
      { name: "Metocean", text: "Real wind and gusts at the site against wave height, with the forecast wind after now. The wave line against the 1.5 m mark tells the team when crews can step onto a turbine." },
      { name: "Maintenance and vessels", text: "Simulated crew transfer jobs for the next day against the windows when the real sea allows a transfer. Jobs at risk from the waves are flagged before the boats leave port." },
      { name: "Wake losses by row", text: "How much power each row loses to the turbines upwind of it. It shows what the wind direction costs the farm." },
    ],
    packs: ["charts", "widgets", "gantt"],
  },
  {
    slug: "engineering-productivity",
    title: "Engineering Productivity",
    category: "Technology",
    audience: "VP Engineering",
    tagline: "DORA metrics and AI impact by team",
    summary: "A leadership view of a 600-engineer organization that ties DORA delivery metrics to how much code AI assistants and agents now write. Drill from the whole organization down to a single repository.",
    about: [
      "The screen follows one engineering organization of 600 people in 48 teams. Four header tiles sum up delivery for the window you pick. Below them, the five DORA metrics run over 26 weeks with every release and policy change marked on the timeline, and a grid rates each team from Elite to Low on each metric.",
      "Click a row in the grid to drill in. Bubbles and alerts open their team too, and the rest of the page then follows the level you picked. Compare rollout sets the four weeks before an AI rollout against the latest four weeks. Play scenario follows the Payments team through a coding agent pilot. Deploys double, then failures and unreviewed agent merges climb until a review-policy change settles them.",
    ],
    elements: [
      { name: "DORA trends", text: "Five stacked FusionTime panels, one per DORA metric, over 26 weeks. Release and policy markers show what changed when." },
      { name: "Team DORA grid", text: "A heat map that rates every team Elite to Low on each metric. Click a row to drill down to its repositories." },
      { name: "AI against outcomes", text: "One bubble per team plots AI-assisted share against PR cycle time, sized by volume and colored by failure rate. The trend line shows whether more AI goes with faster delivery." },
      { name: "Review safety net", text: "Tracks how many PRs merge without review, split by human and agent authors, against a 5% limit for agent PRs." },
      { name: "Commit rhythm", text: "Commits by weekday and hour on two color scales, so after-hours work stands out." },
      { name: "Alert rail", text: "Open alerts for every team, critical first, then recent recoveries. Click one to open that team." },
    ],
    packs: ["timeseries", "powercharts", "charts"],
  },
  {
    slug: "ski-resort",
    title: "Ski Resort Operations",
    category: "Sport & media",
    audience: "Lift operations manager",
    tagline: "Wind holds in a real winter's weather",
    summary: "A mountain operations desk for a fictional 24-lift resort, run in the real weather of the 2025\u201326 winter at Fremont Pass, Colorado. It shows which lifts must slow or stop for wind, and where queues build as skiers move across the mountain.",
    data: "the real 2025\u201326 weather at Fremont Pass, Colorado, from NRCS SNOTEL, the NWS and NOAA's HRRR model, replayed in the browser. The lifts and skiers are simulated.",
    about: [
      "The hero is a piste map of Mont Selvane with every lift drawn between its stations. Each line carries its state as a color and a word. Arrows at the summit stations show where the wind blows and how hard. Click a lift on the map, the heat map, an alert or the list to open its card. The card draws the line with its towers and wind sensors. It counts the carriers on the rope and lets you set a speed stage.",
      "Below the map, crosswind at the six most exposed lifts streams against the reduce and hold thresholds, beside the alert rail. The snow panel holds the real season day by day: pick a day, or click the chart, to replay it. Press Play 14 Mar storm to jump to the windiest afternoon both weather models agree on. The wind builds from the west, lifts step down to reduced speed, and the summit gondola stops for wind at 15:45 with cabins on the line.",
    ],
    elements: [
      { name: "Lift map", text: "A drag-node chart over a drawn piste map. Every line shows its lift's state, and wind arrows at the summit stations show direction and strength." },
      { name: "Wind per lift", text: "Crosswind at the critical tower of six exposed lifts, modeled from the real summit wind. The reduce zone from 12 m/s and the hold zone from 15 m/s are shaded, so you see which lift stops next." },
      { name: "Lift card", text: "The line profile with its towers and anemometers, plus the carriers on the rope. When a lift is held, an evacuation readiness timer counts towards the decision point. The speed stage is set here." },
      { name: "Queue waits", text: "A heat map of the longest wait at every bottom station for each hour of the day. A stopped lift shows up as hot cells at its alternative." },
      { name: "Lift throughput", text: "Skiers per hour against design capacity, with skiers arriving per hour as the marker. When the marker passes the bar, a queue is building." },
      { name: "Snow and weather", text: "The real 2025\u201326 season at Fremont Pass, day by day, with a second station's depth as a check. Pick or click a day to replay it. The avalanche level is simulated from that snow and wind." },
    ],
    packs: ["powercharts", "widgets", "charts"],
  },
  {
    slug: "container-terminal",
    title: "Container Terminal",
    category: "Transport",
    audience: "Terminal control room",
    tagline: "Rotterdam's real volumes, berth by berth",
    summary: "A control room for a fictional automated terminal in the port of Rotterdam, run at the port's real container volume. Pick a quarter from 2024 to 2026 and the terminal replays a day at that volume.",
    data: "real quarterly container volumes for the port of Rotterdam, with the terminal simulated.",
    about: [
      "The berth plan at the top shows the 1,000 m quay in 100 m rows across seven days. Each vessel is a block over the quay it takes, with its planned window as a line on top. Red blocks mark clashes. Click a vessel to see which cranes work it and how far each bay has got. Drag a vessel that has not berthed yet to test a new time or place before you apply it.",
      "Beneath it, the Port of Rotterdam panel charts the real TEU handled each quarter from 2024 to 2026, in the port's own count and in Eurostat's. Pick a quarter, or click its column, and the terminal starts again at that quarter's volume. The terminal itself, Westmaas Gateway, is fictional and simulated.",
      "Further down, each panel answers one question a duty manager asks. Crane bullets show who is hitting 30 moves an hour. The wind chart shows how close gusts are to the stop limit. The yard heat map shows which blocks are filling, and a click opens their stacks. Play late arrival to watch a 24,000 TEU ship run 10 hours late into the next call. A gust front then stops every crane for 40 minutes, and the yard climbs past 85%.",
    ],
    elements: [
      { name: "Berth plan", text: "Gantt of the quay over seven days, with ETA, all-fast and sailing milestones. Drag a vessel to test a re-berth and see clashes light up." },
      { name: "Port of Rotterdam", text: "Real TEU per quarter from 2024 to 2026, the port's count as columns and Eurostat's as a line. Pick a quarter to replay it." },
      { name: "Crane productivity", text: "A bullet per crane against the 30 moves an hour target, plus a live line for the crane you pick." },
      { name: "Crane wind", text: "Peak gusts against the caution zone and the 72 km/h stop limit. Crossing it pauses every crane and turns the status critical." },
      { name: "Yard occupancy", text: "Heat map of 60 blocks, marked at 85% and 92%. Click a block for its stack heights and reefers." },
      { name: "Approaching vessels", text: "Europe map of inbound ships on their sea lanes, shaped and colored by how late they run." },
      { name: "Truck gate", text: "Hourly turnaround boxes beside appointment adherence, so a widening queue shows at a glance." },
    ],
    packs: ["gantt", "widgets", "charts", "powercharts", "maps"],
  },
  {
    slug: "metro-control",
    title: "Metro Control Center",
    category: "Transport",
    audience: "Line controller",
    tagline: "A record New York subway day, replayed",
    summary: "A line controller's desk for four New York City subway lines. It replays the real gate entries at all 105 stations on 29 October 2026, the busiest subway day since the pandemic, with simulated trains and an emergency drill on top.",
    data: "real MTA subway entries from 29 October 2026, with simulated trains.",
    about: [
      "The line diagram puts four real lines on one screen, and they meet in a ring of interchanges. Stations sit on the track and fill from the MTA's hourly entries for that day, while simulated trains move above or below it by direction. Shape and color show how late each train is. Click a train for its load and next stops, or a station for its real gate entries and its crowding. Click a tunnel marker to arm the emergency tools for that section only.",
      "Everything apart from the gate entries is simulated, scaled to the real load. When smoke or heat crosses its limit in a tunnel, emergency mode opens by itself and the header turns red. The controller then works through the tools. Each one needs a second click to confirm, and shows its state on a lamp and a running timer. Play the drill to watch a train stop in a smoky tunnel under the East River and the line recover on a reduced service.",
    ],
    elements: [
      { name: "Line diagram", text: "A drag-node chart of four real lines and their 105 stations, redrawn every second. Simulated trains change shape and color as they run late, and gaps in service are labeled on the track." },
      { name: "Emergency tools", text: "Six tools act on the armed section only. Each has a two-step confirm, a lamp for its state and a timer against its target." },
      { name: "Incident timeline", text: "A Gantt chart of the six incident steps, from detect to restore. It fills every second with the elapsed time per step, next to a dial of passengers detrained." },
      { name: "Train graph", text: "A zoom line chart of simulated trains against the timetable, over the real distances between stations. Holds show as flat lines and a reduced service as missing paths." },
      { name: "Platform crowding", text: "A heat map of people per m\u00b2 on each platform and ticket hall of the focus line, driven by each station's real entries. Platforms above the safe level get a close station entry prompt." },
      { name: "Tunnel environment", text: "Temperature and smoke in six monitored sections, against watch and alarm bands. Crossing the alarm level opens emergency mode." },
    ],
    packs: ["powercharts", "zoomline", "widgets", "charts", "gantt"],
  },
  {
    slug: "autonomous-mine",
    title: "Autonomous Mine Operations",
    category: "Industry",
    audience: "Remote operations supervisor",
    tagline: "Driverless haul trucks, trains and port",
    summary: "A remote operations center for four iron-ore pits run by 130 driverless haul trucks, with the trains and port stockpiles they feed 500 km away.",
    about: [
      "The pit map shows every autonomous truck on its haul road, shaped and colored by state, with the shovels, crushers and ramps around them. The panels around it track every step from the shovel to the crusher. The rail network and port stockpiles follow the ore all the way to the ships.",
      "Pick a mine to filter every panel. Click a truck for its cycle history and sensor feed, or a shovel for its queue and loading rate. A shovel on the pit floor can be rerouted from its card. Play the rain scenario to watch a storm slow one pit. A truck fault then blocks the main ramp, and the knock-on effects reach the port.",
    ],
    elements: [
      { name: "Pit map", text: "A scatter chart drawn as a site plan, because no FusionMaps definition exists for a pit. Trucks move every 2 seconds and a fault shows where the road is blocked." },
      { name: "Tonnes against plan", text: "FusionTime lines of cumulative tonnes this shift against a dashed plan, so a pit falling behind shows as a widening gap." },
      { name: "Cycle time bridge", text: "A waterfall from the target haul cycle to today's average, phase by phase, so the reason a cycle is slow is plain." },
      { name: "Rail network", text: "A drag-node diagram of the line from mine to port with each train placed on its track and held trains marked." },
      { name: "Port stockpiles", text: "Stock of each product grade, turning amber under three days of shipping." },
      { name: "Equipment health", text: "A heat map of three sensor readings per truck. Click a cell to open that truck." },
    ],
    packs: ["charts", "powercharts", "widgets", "timeseries"],
  },
  {
    slug: "semiconductor-fab",
    title: "Semiconductor Fab Yield",
    category: "Industry",
    audience: "Fab yield engineer",
    tagline: "Spot a drifting chamber, trace bad dies",
    summary: "A yield cockpit for a fictional 300 mm wafer fab. It catches a drifting tool chamber on its SPC and fault-detection data, then traces failing lots and wafer maps back to it.",
    about: [
      "The screen follows Larkspur Fab 2, a simulated fab with 400 tools and 1,200 chambers. Four header tiles track the state of the fab. Below them, stacked SPC charts show every lot run on the chosen chamber against its control limits, with rule breaks flagged. A wafer map shows the die test bins of any lot you click.",
      "A yield engineer starts from whatever turns amber or red, such as a chamber warming up on the tool health grid. Clicking a chamber makes it the SPC chamber and lines it up against another. Dragging across the yield trend narrows the commonality analysis to those lots, and the thickest band points at the chamber they share. Play chamber drift runs a 90-second incident from the first drifting lot to a chamber clean and recovered yield.",
    ],
    elements: [
      { name: "SPC charts", text: "Three FusionTime canvases share one time axis, each with its control limits. Rule breaks are marked on the lot, and clicking a point opens that lot's wafer maps." },
      { name: "Wafer map", text: "A heat map of about 600 dies inside a drawn wafer outline. A failure signature such as an edge ring stands out at a glance, and the strip below compares all 25 wafers in the lot." },
      { name: "Tool health", text: "Fault scores for every chamber in a bay. A chamber turns amber at 50 and inhibits its tool at 70. Clicking two chambers compares their scores side by side." },
      { name: "Commonality analysis", text: "A Sankey that runs from failing lots through step and tool to chamber. The thickest band points at the culprit, and clicking it lists the lots." },
      { name: "Yield trend", text: "A zoom line of die yield for every lot over 30 days, with excursion lots marked. Dragging across it filters the commonality analysis." },
    ],
    packs: ["timeseries", "powercharts", "charts", "zoomline", "widgets"],
  },
  {
    slug: "ev-factory",
    title: "Electric Car Factory",
    category: "Industry",
    audience: "Plant manager",
    tagline: "See which station costs you the plan",
    summary: "One shift at a simulated electric car plant, with every car on a map of the line. See which of the 18 stations is losing cars, and whether the shift will still build its 450.",
    about: [
      "The plant runs from the first weld to the last water test, with its own line for battery packs. Buffers of cars between the shops hide small stops. When one runs empty or full, the stop spreads: stations after it starve and stations before it block. Every number comes from the same simulated line, so the stops always add up to the cars lost.",
      "Play marriage stop to see a bolt gun fail where the body meets its battery. The forecast drops below the plan within seconds. Send the repair crew to the station and watch how many cars come back. Click any station for its story. Click any car for its battery and charge tests.",
    ],
    elements: [
      { name: "Line map", text: "A drag-node chart of the whole plant, redrawn every second. A station changes color when it is held up, and carries the number of cars it has cost the shift." },
      { name: "Station times against takt", text: "Stacked columns of seconds per car at each station. The dashed line is the takt, the time per car the plan allows, so the station that sets the pace stands out." },
      { name: "Win cars back", text: "Bars with the shift forecast after each choice. Clicking one makes the choice, and every panel follows." },
      { name: "How a stop spreads", text: "A heat map of the stations over the last two hours. One stop turns into a wedge of blocked cells above it and starved cells below." },
      { name: "From plan to forecast", text: "A waterfall that charges every lost car to the station that caused it, and ends on the forecast." },
      { name: "Battery and charge test", text: "The 96 cell groups of one car's pack as a heat map, with its leak tests and its charging curve. The cell lot shows which other cars share it." },
    ],
    packs: ["powercharts", "charts", "widgets"],
  },
  {
    slug: "pharma-pipeline",
    title: "Pharma R&D Pipeline",
    category: "Science & health",
    audience: "Head of R&D",
    tagline: "Which trial decides the next ten years",
    summary: "Twenty candidate medicines of a fictional company, and the approvals they can bring by 2036. Call any trial a success or a failure and watch the whole portfolio move.",
    data: "Real success rates and phase lengths come from two published studies. Trial sizes come from ClinicalTrials.gov and yearly approvals from the FDA. The company, its candidates and all money are simulated.",
    about: [
      "The year 2027 plays day by day at Aldermoor Therapeutics, a company that doesn't exist. Patients join its trials, and results arrive on their dates. Each candidate carries the real success rate of its disease area, so the expected approvals, the money and the timeline all follow from the same odds.",
      "Click a bar under Deciding results to call a result before it arrives. Every panel follows: a failed heart trial empties years of the plan and takes its spending with it. Play slow enrollment to see that trial slip by months, then what forty more sites win back. The last three panels show the real record behind the odds, and a switch runs the portfolio on the older study instead.",
    ],
    elements: [
      { name: "Approvals by year", text: "Stacked columns that add up each candidate's chance of approval in each year. Diamonds keep the plan of January 1 in sight, so a slip shows as a column that moves away from its mark." },
      { name: "Deciding results", text: "Bars around zero with the money each result would add or take away. The longest bar is the trial to watch, and a click calls its result." },
      { name: "Pipeline to 2036", text: "A Gantt chart with one row per candidate. Bars fade as the odds multiply, which shows how little of a full timeline is likely to happen." },
      { name: "Enrollment", text: "Patients against the plan, with a forecast at the pace of the last six weeks. Adding sites shows the weeks they win back and what those weeks are worth." },
      { name: "How often each phase works", text: "Real success rates from two studies side by side. Both agree that phase 2 is the hardest step in all six areas." },
      { name: "Real trials, size and length", text: "Thousands of completed company trials from ClinicalTrials.gov as one bubble per disease area. The open candidate's simulated trial sits among them." },
    ],
    packs: ["gantt", "charts", "widgets"],
  },
  {
    slug: "crypto-trading",
    title: "Crypto Trading",
    category: "Finance",
    audience: "Individual trader",
    tagline: "What your coins are worth right now",
    summary: "One real day of crypto trading, replayed block by block, with a practice account beside it. See what your coins are worth, and what a buy or a sale costs before you confirm it.",
    data: "every price and trade is real, from the public Ethereum ledger on 22 December 2026, read through SQD Portal and checked against PublicNode and Chainlink's price rounds. Bitcoin trades there as WBTC, a token backed one for one, and the gold token as PAXG. The practice account, its orders and its 1% fee are simulated.",
    about: [
      "The screen belongs to one person rather than a trading desk. The price moves with every block of real trades, and the ticket beside it shows the fee and the price impact before you confirm. The account starts the day with $10,000 of pretend money, and every panel follows the coin you pick.",
      "Play the big move jumps to the evening bitcoin gained 8% in two hours. An alert goes off on the way up, a waiting order sells some ether, and the price then slips back. Place your own orders as it runs. They trade at the real price, and against the depth the market had that day.",
    ],
    elements: [
      { name: "Live price", text: "A real-time line fed one point per block of trades. Your orders, your alerts and the price you paid are marked on it." },
      { name: "Buy or sell", text: "The ticket works out the fee and the price impact as you type, and how far the price must move to earn them back. A large order asks once more." },
      { name: "Where it came from", text: "A waterfall that splits the day's change into what the market did to each coin and what trading cost. The bars always add up to the total." },
      { name: "Five-minute candles", text: "The last four hours, with the newest candle still forming. Click one to see its trades." },
      { name: "Room to trade", text: "How many dollars it takes to push the price up or down, from the money that stood in the market that day. Click a price to set a waiting order there." },
      { name: "Latest trades", text: "Real trades as bubbles, sized by dollars, so a $100,000 purchase stands out from the small ones." },
    ],
    packs: ["widgets", "charts", "powercharts"],
  },
];

export function getDashboard(slug: string): Dashboard | undefined {
  return DASHBOARDS.find((d) => d.slug === slug);
}

/** Dashboards in page order: grouped by category, catalog order within each group. */
export const DASHBOARD_ORDER: Dashboard[] = DASHBOARD_CATEGORIES.flatMap((c) => DASHBOARDS.filter((d) => d.category === c));
