import { WORLD } from "./geo";
import { Art, C, fix, INK, Ripple, WorldMap, type Pt } from "./kit";

/** A place on the world tile from longitude and latitude; the frame is equirectangular, so this is exact. */
const ll = (lon: number, lat: number): Pt => [fix(WORLD.origin[0] + lon * WORLD.scale[0]), fix(WORLD.origin[1] - lat * WORLD.scale[1])];

type Kind = "optical" | "radio" | "waves";

const COLOR: Record<Kind, string> = { optical: C.amber, radio: C.teal, waves: C.violet };

/** The example's glyphs, small: a dome, a dish, and the two arms of a detector. Drawn about the badge's centre. */
const GLYPH: Record<Kind, string> = {
  optical: "M-1.9 0.9A1.9 1.9 0 0 1 1.9 0.9ZM-2.2 0.9H2.2V1.7H-2.2Z",
  radio: "M-2 -1.6A2.6 2.6 0 0 0 1.4 1.8ZM-0.4 0.2L1.4 -1.6L1.8 -1.2L0 0.6Z",
  waves: "M-1.6 -1.9H-0.9V0.9H2V1.6H-1.6Z",
};

/** Observatories from the example, a few moved aside where they would overlap, as the live map does. */
const SITES: [Pt, Kind, boolean][] = [
  [ll(-155.5, 19.8), "optical", true],
  [ll(-109.9, 34.5), "optical", false],
  [ll(-104, 30), "radio", false],
  [ll(-79.8, 38.4), "radio", false],
  [ll(-119.4, 46.5), "waves", false],
  [ll(-90.8, 30.6), "waves", false],
  [ll(-73, -24.6), "optical", false],
  [ll(-64.5, -21), "radio", false],
  [ll(-70.8, -31.5), "optical", false],
  [ll(-17.9, 28.8), "optical", true],
  [ll(6.9, 56), "radio", false],
  [ll(6.9, 49.5), "radio", false],
  [ll(10.5, 43.6), "waves", false],
  [ll(18, -32), "optical", false],
  [ll(24.5, -29.5), "radio", false],
  [ll(106.9, 25.7), "radio", false],
  [ll(137.3, 36.4), "waves", false],
  [ll(146.5, -33.5), "radio", false],
  [ll(151.5, -29.5), "optical", true],
];

/** Icon Map: great observatories, an icon for each kind, with a ring where the sky is dark. */
export function IconMapArt({ className }: { className?: string }) {
  return (
    <Art className={className}>
      <WorldMap y={8}>
        {SITES.filter(([, , dark]) => dark).map(([at], i) => (
          <Ripple key={`r${at}`} at={at} r={7} color={C.amber} seconds={3} delay={i * 0.9} />
        ))}
        {SITES.map(([[x, y], kind], i) => (
          <g key={`${x}-${y}`} transform={`translate(${x} ${y})`}>
            <g className="dash-rise" style={{ animationDuration: "2.6s", animationDelay: `${-i * 0.3}s` }}>
              <circle r="3.4" fill={COLOR[kind]} stroke={INK} strokeWidth="0.7" />
              <path d={GLYPH[kind]} fill={INK} />
            </g>
          </g>
        ))}
      </WorldMap>
    </Art>
  );
}
