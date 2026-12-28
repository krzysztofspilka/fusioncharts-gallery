import type { ReactNode } from "react";
import { EUROPE, GULF, LANES, US, WEST, WORLD } from "./art/geo";
import { arc, Art, C, Dot, GROUND, Halo, Land, Region, Ripple, Route, travel, WorldMap, type Pt } from "./art/kit";
import styles from "./art/kit.module.css";

/* Glyphs, each around 0,0. */

/** A plane that flies to the right. */
const PLANE = "M10.5 0C10.5 1.3 8.6 1.8 6.6 1.8L3.4 1.8L-2 10L-4.6 10L-2.2 1.8L-6.8 1.8L-8.8 4.6L-10.6 4.6L-9.4 0L-10.6 -4.6L-8.8 -4.6L-6.8 -1.8L-2.2 -1.8L-4.6 -10L-2 -10L3.4 -1.8L6.6 -1.8C8.6 -1.8 10.5 -1.3 10.5 0Z";
const FLAME = "M1 -19C4 -11 13 -6 13 5C13 13 7 18 0 18C-7 18 -13 13 -13 5C-13 0 -10 -4 -7.5 -7C-7 -4 -5 -2 -3 -2C-4.5 -8 -2.5 -15 1 -19Z";
const FLAME_CORE = "M0 1C2 4 6 6.5 6 11C6 14.5 3.5 17 0 17C-3.5 17 -6 14.5 -6 11C-6 7 -2 5 0 1Z";

/** A five-pointed star of radius `r`, as an SVG path. */
const star = (r: number) =>
  `M${Array.from({ length: 10 }, (_, k) => {
    const [angle, far] = [(k * Math.PI) / 5, k % 2 ? r * 0.45 : r];
    return `${(far * Math.sin(angle)).toFixed(1)} ${(-far * Math.cos(angle)).toFixed(1)}`;
  }).join("L")}Z`;

const move = ([x, y]: Pt, more = "") => `translate(${x} ${y})${more}`;

/* The pictures. */

function AirTraffic() {
  const { frankfurt, lisbon, helsinki, istanbul } = EUROPE.at;
  const long = arc(lisbon, helsinki, 26);
  return (
    <>
      <Land d={EUROPE.land} />
      <Route d={arc(lisbon, istanbul, 22)} color={C.teal} />
      <Route d={arc(frankfurt, istanbul, 12)} color={C.amber} />
      <Route d={long} color={C.mark} />
      {[lisbon, frankfurt, istanbul, helsinki].map((at, i) => (
        <Dot key={i} at={at} color={C.mark} />
      ))}
      <path d={PLANE} fill={C.mark} stroke={GROUND} strokeWidth="1.4" {...travel(long, 48, 9, true)} />
    </>
  );
}

function Hurricane() {
  const { storm, landfall } = GULF.at;
  // The cone widens towards the coast.
  const [dx, dy] = [landfall[0] - storm[0], landfall[1] - storm[1]];
  const len = Math.hypot(dx, dy);
  const [nx, ny] = [-dy / len, dx / len];
  const edge = (side: number) => `${(landfall[0] + nx * side * 21).toFixed(1)} ${(landfall[1] + ny * side * 21).toFixed(1)}`;
  return (
    <>
      <Land d={GULF.land} />
      <path d={`M${storm[0]} ${storm[1]}L${edge(1)}A21 21 0 0 0 ${edge(-1)}Z`} fill={C.pink} fillOpacity="0.42" />
      <g transform={move(storm)}>
        <g className={styles.spin}>
          <circle r="17" fill="none" />
          <path d="M-7 0A11.5 11.5 0 0 1 5 -14.5M7 0A11.5 11.5 0 0 1 -5 14.5" fill="none" stroke={C.pink} strokeWidth="4.6" strokeLinecap="round" />
          <circle r="7" fill={GROUND} stroke={C.pink} strokeWidth="4.6" />
        </g>
      </g>
    </>
  );
}

function Outbreak() {
  const { congo, delhi, saoPaulo, newYork, london } = WORLD.at;
  return (
    <>
      <WorldMap />
      <Halo at={congo} r={27} color={C.pink} level={0.16} />
      <Halo at={congo} r={16} color={C.pink} level={0.32} />
      <Ripple at={congo} r={32} color={C.pink} />
      <Dot at={congo} r={6.5} color={C.pink} />
      {[delhi, saoPaulo, newYork, london].map((at, i) => (
        <g key={i}>
          <Halo at={at} r={8} color={C.pink} level={0.26} />
          <Dot at={at} color={C.pink} />
        </g>
      ))}
    </>
  );
}

/** How clean the power of each country is, in four steps. */
const GRID = {
  [C.green]: ["no", "se", "fr", "fi", "ch"],
  [C.teal]: ["es", "pt", "gb", "dk", "at", "sk", "si", "hr", "be", "lt", "lv", "hu"],
  [C.amber]: ["de", "nl", "it", "ie", "ro", "gr", "ee"],
  [C.coral]: ["pl", "cz", "rs", "ba", "bg"],
} satisfies Record<string, (keyof typeof EUROPE.countries)[]>;

const PowerGrid = () => (
  <>
    <Land d={EUROPE.land} level={0.2} />
    {Object.entries(GRID).flatMap(([color, codes]) => codes.map((code) => <Region key={code} d={EUROPE.countries[code]} color={color} />))}
  </>
);

const MarketHours = () => (
  <>
    <WorldMap level={0.9} />
    <path d={WORLD.night} fill={GROUND} fillOpacity="0.72" />
    <Halo at={WORLD.at.sun} r={19} color={C.yellow} level={0.22} />
    <Ripple at={WORLD.at.sun} r={24} color={C.yellow} />
    <circle cx={WORLD.at.sun[0]} cy={WORLD.at.sun[1]} r="10.5" fill={C.yellow} />
  </>
);

function Chokepoints() {
  const { gate, ship } = LANES.at;
  return (
    <>
      <Land d={LANES.land} />
      <Route d={LANES.suez} color={C.pink} dash="0.1 5.6" />
      <Route d={LANES.cape} color={C.amber} width={3.2} />
      <Halo at={gate} r={13} color={C.pink} level={0.3} />
      <circle cx={gate[0]} cy={gate[1]} r="7" fill={C.pink} stroke={GROUND} strokeWidth="1.6" />
      <path d="M-2.4 -2.4L2.4 2.4M2.4 -2.4L-2.4 2.4" transform={move(gate)} stroke={GROUND} strokeWidth="2" strokeLinecap="round" />
      <Ripple at={ship} r={14} color={C.amber} />
      <Dot at={ship} r={5} color={C.amber} />
    </>
  );
}

function Wildfire() {
  const [x, y] = WEST.at.fire;
  return (
    <>
      <Land d={WEST.california} level={0.42} />
      {/* The smoke drifts away with the wind. */}
      <path
        d={`M${x} ${y - 4}C${x + 14} ${y - 6} ${x + 18} ${y - 20} ${x + 34} ${y - 18}C${x + 42} ${y - 36} ${x + 66} ${y - 36} ${x + 72} ${y - 22}C${x + 92} ${y - 30} ${x + 104} ${y - 8} ${x + 88} ${y - 1}C${x + 74} ${y + 6} ${x + 58} ${y + 2} ${x + 46} ${y + 3}C${x + 30} ${y + 5} ${x + 16} ${y + 10} ${x} ${y + 8}Z`}
        fill={C.mark}
        fillOpacity="0.13"
      />
      <g transform={move([x, y], " scale(1.15)")}>
        <path d={FLAME} fill={C.coral} stroke={GROUND} strokeWidth="1.8" />
        <path d={FLAME_CORE} fill={C.yellow} />
      </g>
    </>
  );
}

const STAGE = "M-6 96C14 94 24 88 36 74C44 64 48 50 57 50C67 50 70 72 82 72C94 72 98 24 112 24C126 24 130 66 143 66C152 66 156 56 164 50C174 43 186 42 200 42";

const GrandTour = () => (
  <>
    <path d="M-6 112L-6 90C20 84 28 40 52 40C72 40 74 70 90 62C108 53 118 32 140 34C164 36 168 74 200 66L200 112Z" fill={C.land} fillOpacity="0.2" />
    <path d={`${STAGE}L200 112L-6 112Z`} fill={C.land} fillOpacity="0.42" />
    <Route d={STAGE} color={C.line} />
    <path d="M112 24L112 6L125 10.5L112 15" fill={C.pink} stroke={C.pink} strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round" />
    <circle r="5" fill={C.yellow} stroke={GROUND} strokeWidth="1.8" {...travel(STAGE, 36, 10)} />
  </>
);

function SongContest() {
  const { stockholm, london, madrid, rome, athens, kyiv } = EUROPE.at;
  return (
    <>
      <Land d={EUROPE.land} />
      {[london, madrid, rome, athens, kyiv].map((from, i) => (
        <g key={i}>
          <Route d={arc(from, stockholm, i < 2 ? 10 : i > 2 ? -10 : 5)} color={C.pink} />
          <Dot at={from} color={C.pink} />
        </g>
      ))}
      <Halo at={stockholm} r={19} color={C.yellow} level={0.2} />
      <Ripple at={stockholm} r={25} color={C.yellow} />
      <path d={star(14)} transform={move(stockholm)} fill={C.yellow} stroke={GROUND} strokeWidth="1.8" strokeLinejoin="round" />
    </>
  );
}

type State = keyof typeof US.states;
const list = (codes: string) => codes.split(" ") as State[];

/** Five sales territories, each one flat color without its states' borders. */
const TERRITORIES: [string, Pt, State[]][] = [
  [C.teal, US.at.west, list("WA OR CA NV ID UT AZ")],
  [C.blue, US.at.north, list("MT WY CO ND SD NE KS MN IA MO")],
  [C.amber, US.at.south, list("NM TX OK AR LA")],
  [C.violet, US.at.lakes, list("WI IL IN MI OH KY WV PA NY VT NH ME MA RI CT NJ")],
  [C.pink, US.at.east, list("TN MS AL GA FL SC NC VA MD DE DC")],
];

const SalesTerritories = () => (
  <>
    {TERRITORIES.map(([color, at, states]) => (
      <g key={color}>
        <path d={states.map((code) => US.states[code]).join("")} fill={color} stroke={color} strokeWidth="0.7" strokeLinejoin="round" />
        <Ripple at={at} r={12} color={GROUND} />
        <circle cx={at[0]} cy={at[1]} r="3.8" fill={GROUND} />
      </g>
    ))}
  </>
);

function Drought() {
  const [[x, y], [x2, y2]] = [US.at.drought, US.at.drier];
  return (
    <>
      <defs>
        <clipPath id="drought-land">
          <path d={US.land} />
        </clipPath>
      </defs>
      <Land d={US.land} level={0.26} />
      <g clipPath="url(#drought-land)">
        <path d={`M${x - 40} ${y - 6}C${x - 38} ${y - 38} ${x + 12} ${y - 36} ${x + 24} ${y - 14}C${x + 34} ${y + 4} ${x2 + 26} ${y2 - 22} ${x2 + 26} ${y2 + 4}C${x2 + 26} ${y2 + 30} ${x2 - 22} ${y2 + 22} ${x - 6} ${y + 26}C${x - 26} ${y + 34} ${x - 42} ${y + 20} ${x - 40} ${y - 6}Z`} fill={C.yellow} fillOpacity="0.75" />
        <ellipse cx={x - 5} cy={y} rx="24" ry="19" fill={C.amber} />
        <ellipse cx={x2} cy={y2 + 4} rx="13" ry="10" fill={C.amber} />
        <ellipse className="dash-blink" style={{ animationDuration: "3s" }} cx={x - 6} cy={y + 1} rx="13" ry="10" fill={C.coral} />
      </g>
    </>
  );
}

const Satellite = () => (
  <>
    <WorldMap />
    <Route d={WORLD.track} color={C.line} />
    <g {...travel(WORLD.track, 27, 12)}>
      <g transform="rotate(-24)" stroke={GROUND} strokeWidth="1.4" strokeLinejoin="round">
        <path d="M-18 -4.5H-6V4.5H-18ZM6 -4.5H18V4.5H6Z" fill={C.blue} />
        <rect x="-5.5" y="-6.5" width="11" height="13" rx="2.4" fill={C.mark} />
      </g>
    </g>
  </>
);

function RouteMap() {
  const { newYork, london, mumbai, tokyo } = WORLD.at;
  const legs = [arc(newYork, london, 10), arc(london, mumbai, 9), arc(mumbai, tokyo, 14)];
  return (
    <>
      <WorldMap />
      {legs.map((d) => (
        <Route key={d} d={d} color={C.amber} />
      ))}
      <circle r="2.6" fill={C.mark} {...travel(`${legs[0]}${legs[1].replace(/^M[^Q]+/, "")}${legs[2].replace(/^M[^Q]+/, "")}`, 0, 7)} />
      {[newYork, london, mumbai].map((at, i) => (
        <Dot key={i} at={at} color={C.amber} />
      ))}
      {/* A pin where the journey ends. */}
      <g transform={move(tokyo)}>
        <path d="M0 1C-2 -5 -8 -8.5 -8 -14.5A8 8 0 0 1 8 -14.5C8 -8.5 2 -5 0 1Z" fill={C.pink} stroke={GROUND} strokeWidth="1.6" />
        <circle cy="-14.5" r="3" fill={GROUND} />
      </g>
    </>
  );
}

/** Three kinds of observatory: a dome, a dish and a wave. */
const DOME = "M-5.4 3.6A5.4 5.4 0 0 1 -1 -3.9V0.6H1V-3.9A5.4 5.4 0 0 1 5.4 3.6Z";
const DISH = "M-4.6 -4.2A6.4 6.4 0 0 0 4.4 2.6ZM0.4 1.4L2.6 5.6H-3L-1.2 1Z";
const WAVE = "M-5 0C-3.8 -5 -2.2 -5 -1 0S1.8 5 3 0S4.6 -3 5.2 -2.6";

function IconMap() {
  const { atacama, arizona, europe, china, australia } = WORLD.at;
  const badges: [Pt, string, "dome" | "dish" | "wave"][] = [
    [arizona, C.teal, "dish"],
    [atacama, C.amber, "dome"],
    [europe, C.pink, "wave"],
    [china, C.teal, "dish"],
    [australia, C.amber, "dome"],
  ];
  return (
    <>
      <WorldMap />
      {badges.map(([at, color, kind], i) => (
        <g key={i} transform={move(at)}>
          <Ripple at={[0, 0]} r={16} color={color} delay={i * 0.5} />
          <circle r="10" fill={color} stroke={GROUND} strokeWidth="1.8" />
          {kind === "wave" ? <path d={WAVE} fill="none" stroke={GROUND} strokeWidth="1.9" strokeLinecap="round" /> : <path d={kind === "dome" ? DOME : DISH} fill={GROUND} stroke={GROUND} strokeWidth="0.6" strokeLinejoin="round" />}
        </g>
      ))}
    </>
  );
}

function DrillDown() {
  const [x, y] = WORLD.at.europe;
  const lens: Pt = [146, 66];
  return (
    <>
      <WorldMap shade={{ eu: 1 }} level={0.24} />
      <path d={`M${x + 2} ${y - 9}L${lens[0] - 12} ${lens[1] - 35}L${lens[0] - 30} ${lens[1] + 22}Z`} fill={C.line} fillOpacity="0.22" />
      <defs>
        <clipPath id="drill-lens">
          <circle cx={lens[0]} cy={lens[1]} r="36" />
        </clipPath>
      </defs>
      <circle cx={lens[0]} cy={lens[1]} r="38" fill={GROUND} stroke={C.line} strokeWidth="2.6" />
      <g clipPath="url(#drill-lens)">
        <g transform={`translate(${lens[0] - 78} ${lens[1] - 67}) scale(0.94)`}>
          {Object.entries(EUROPE.countries).map(([code, d]) => (
            <Region key={code} d={d} color={C.land} level={code === "fr" ? 1 : 0.45} />
          ))}
        </g>
      </g>
    </>
  );
}

/** Some of the cities of the Bubble Map, in its colors, by population. */
const BUBBLES: [Pt, number, string][] = [
  [WORLD.at.jakarta, 12.5, C.coral],
  [WORLD.at.shanghai, 11, C.teal],
  [WORLD.at.delhi, 11, C.violet],
  [WORLD.at.cairo, 9.5, C.blue],
  [WORLD.at.saoPaulo, 9, C.amber],
  [WORLD.at.mexicoCity, 8, C.amber],
  [WORLD.at.newYork, 7.5, C.pink],
  [WORLD.at.lagos, 7, C.blue],
  [WORLD.at.london, 6.5, C.pink],
  [WORLD.at.losAngeles, 6, C.pink],
  [WORLD.at.buenosAires, 6, C.amber],
  [WORLD.at.johannesburg, 5, C.blue],
];

const BubbleMap = () => (
  <>
    <WorldMap level={0.26} />
    {BUBBLES.map(([at, r, color], i) => (
      <g key={i}>
        <circle cx={at[0]} cy={at[1]} r={r} fill={color} fillOpacity="0.82" stroke={GROUND} strokeWidth="1" />
        {i < 3 && <Ripple at={at} r={r + 8} color={color} delay={i * 0.6} />}
      </g>
    ))}
  </>
);

/** Rents up or down by state, two steps each way. */
const CHANGES: [string, number, State[]][] = [
  [C.pink, 0.95, list("CA NY LA MA")],
  [C.pink, 0.45, list("AZ IL MS PA WV NJ CT RI OR")],
  [C.teal, 0.95, list("TX ID MT NC SC FL TN UT")],
];

const Diverging = () => {
  const named = new Set(CHANGES.flatMap(([, , states]) => states));
  const rest = (Object.keys(US.states) as State[]).filter((code) => !named.has(code));
  return [...CHANGES, [C.teal, 0.45, rest] as const].flatMap(([color, level, states]) => states.map((code) => <Region key={code} d={US.states[code]} color={color} level={level} />));
};

const PICTURES: Readonly<Record<string, () => ReactNode>> = {
  "air-traffic": AirTraffic,
  "hurricane-tracker": Hurricane,
  outbreak: Outbreak,
  "power-grid-europe": PowerGrid,
  "follow-the-sun": MarketHours,
  "trade-chokepoints": Chokepoints,
  "wildfire-smoke": Wildfire,
  "grand-tour": GrandTour,
  "song-contest": SongContest,
  "sales-territories": SalesTerritories,
  "drought-monitor": Drought,
  "space-station": Satellite,
  "route-map": RouteMap,
  "icon-map": IconMap,
  "drill-down-map": DrillDown,
  "bubble-map": BubbleMap,
  "diverging-choropleth": Diverging,
};

/** The picture on the tile of each map example: one idea in a few bold shapes, still until its tile is hovered. */
export function MapDemoArt({ slug, className }: { slug: string; className?: string }) {
  const Picture = PICTURES[slug];
  return Picture ? (
    <Art className={className}>
      <Picture />
    </Art>
  ) : null;
}
