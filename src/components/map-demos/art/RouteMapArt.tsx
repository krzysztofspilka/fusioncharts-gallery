import { WORLD } from "./geo";
import { arc, Art, C, Dot, fix, Mover, Ring, WorldMap, type Pt } from "./kit";

/** A place on the world tile from longitude and latitude; the frame is equirectangular, so this is exact. */
const ll = (lon: number, lat: number): Pt => [fix(WORLD.origin[0] + lon * WORLD.scale[0]), fix(WORLD.origin[1] - lat * WORLD.scale[1])];
const line = (pts: Pt[]) => pts.map(([x, y], i) => `${i ? "L" : "M"}${x} ${y}`).join("");

/**
 * The example's three journeys. Each runs east from New York to the Pacific's western shore, then on from the map's
 * other edge, so a route is two pieces. The Atlantic hop curves as a great circle would.
 */
const BLY = [ll(-1.4, 50.9), ll(-0.1, 51.5), ll(2.3, 49.9), ll(17.9, 40.6), ll(32.3, 31.3), ll(45, 12.8), ll(79.8, 6.9), ll(100.3, 5.4), ll(103.8, 1.3), ll(114.2, 22.3), ll(139.6, 35.4), ll(180, 40)];
const BLY_HOME = [ll(-180, 40), ll(-122.4, 37.8), ll(-106.6, 35.1), ll(-94.6, 39.1), ll(-87.6, 41.9), ll(-74, 40.7)];
const ZEP = [ll(9.5, 47.7), ll(62, 60), ll(129.7, 62), ll(140.2, 36), ll(180, 41)];
const ZEP_HOME = [ll(-180, 41), ll(-122.5, 37.8), ll(-118.4, 33.9), ll(-106.4, 31.8), ll(-94.6, 39.1), ll(-87.6, 41.9), ll(-74.4, 40)];
const POST = [ll(13.4, 52.5), ll(20.6, 54.7), ll(37.5, 55.8), ll(82.9, 55), ll(104.3, 52.3), ll(123.9, 54), ll(135.1, 48.5), ll(180, 58)];
const POST_HOME = [ll(-180, 60), ll(-158, 62.5), ll(-147.7, 64.8), ll(-113.5, 53.6), ll(-73.9, 40.6)];
const NY = ll(-74, 40.7);

const ROUTES = [
  { color: C.amber, atlantic: arc(NY, BLY[0], 5), out: line(BLY), home: line(BLY_HOME), stops: [...BLY.slice(0, -1), ...BLY_HOME.slice(1, -1)], at: 38, seconds: 7.2 },
  { color: C.violet, atlantic: arc(ll(-74.4, 40), ZEP[0], 7), out: line(ZEP), home: line(ZEP_HOME), stops: [ZEP[0], ZEP[3], ZEP_HOME[2]], at: 62, seconds: 4.6 },
  { color: C.teal, atlantic: arc(ll(-73.9, 40.6), POST[0], 9), out: line(POST), home: line(POST_HOME), stops: [...POST.slice(0, -1), ...POST_HOME.slice(1, -1)], at: 20, seconds: 3 },
];

/** Route Map: three record journeys around the world, with a traveller moving along each on hover. */
export function RouteMapArt({ className }: { className?: string }) {
  return (
    <Art className={className}>
      <WorldMap y={11}>
        {ROUTES.map((r) => (
          <g key={r.color} fill="none" stroke={r.color} strokeLinecap="round" strokeLinejoin="round">
            <path d={r.atlantic} strokeOpacity="0.75" strokeWidth="1" />
            <path d={r.out} strokeOpacity="0.75" strokeWidth="1" />
            <path d={r.home} strokeOpacity="0.75" strokeWidth="1" strokeDasharray={r.color === C.amber ? "2 1.4" : undefined} />
          </g>
        ))}
        {ROUTES.map((r) => r.stops.map((p) => <circle key={`${r.color}${p}`} cx={p[0]} cy={p[1]} r="0.75" fill={r.color} fillOpacity="0.85" />))}
        {ROUTES.map((r) => (
          <Mover key={r.color} d={r.out} color="#ffffff" at={r.at} seconds={r.seconds} length={4} size={1.6} />
        ))}
        {/* Start and finish for all three. */}
        <Ring at={NY} r={2.4} color="#ffffff" />
        <Dot at={NY} r={1} color="#ffffff" />
      </WorldMap>
    </Art>
  );
}
