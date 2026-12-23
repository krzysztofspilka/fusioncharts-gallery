import { PYRENEES } from "./geo";
import { Art, C, Dot, INK, Label, Land, Mover, fix, type Pt } from "./kit";

const { at } = PYRENEES;
const MAP: Pt = [4, 2];
const onMap = ([x, y]: Pt): Pt => [MAP[0] + x, MAP[1] + y];

/** The stage profile, kilometre and altitude: Pau, the Tourmalet, Aspin, Peyresourde and the climb to Superbagnères. */
const PROFILE: Pt[] = [
  [0, 205], [18, 330], [27, 360], [43, 400], [56, 460], [61, 480], [66, 560], [73, 710], [77, 880], [81, 1100], [85, 1400], [88, 1700],
  [92, 2115], [96, 1850], [100, 1500], [105, 1100], [109, 850], [112, 1000], [116, 1180], [119, 1350], [121.8, 1489], [126, 1200],
  [130, 900], [134.3, 705], [138, 900], [142, 1150], [145, 1380], [147.5, 1569], [152, 1250], [157, 900], [162.8, 630], [166, 850],
  [170, 1150], [174, 1400], [178, 1640], [181.3, 1804],
];
const STAGE_KM = 181.3;
const px = (km: number) => fix(8 + (km / STAGE_KM) * 176);
const py = (alt: number) => fix(106 - ((alt - 200) / 1915) * 34);
const LINE = PROFILE.map(([km, alt]) => [px(km), py(alt)] as Pt);
const LINE_D = `M${LINE.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L")}`;

/** How far along the drawn profile a kilometre sits, from 0 to 100, so riders rest at the right place. */
const LENGTHS = LINE.slice(1).reduce<number[]>((acc, p, i) => [...acc, acc[i] + Math.hypot(p[0] - LINE[i][0], p[1] - LINE[i][1])], [0]);
const along = (km: number) => {
  const i = PROFILE.findIndex(([k]) => k >= km);
  const [k0, k1] = [PROFILE[i - 1][0], PROFILE[i][0]];
  return fix(((LENGTHS[i - 1] + ((km - k0) / (k1 - k0)) * (LENGTHS[i] - LENGTHS[i - 1])) / LENGTHS[LENGTHS.length - 1]) * 100);
};
const altAt = (km: number) => {
  const i = PROFILE.findIndex(([k]) => k >= km);
  const [[k0, a0], [k1, a1]] = [PROFILE[i - 1], PROFILE[i]];
  return a0 + ((km - k0) / (k1 - k0)) * (a1 - a0);
};

const SUMMITS = [92, 121.8, 147.5];
const BREAK_KM = 144;
const CHASE_KM = 139.5;

/** Cycling Race Tracker: the route over the Pyrenees, and the breakaway holding its gap on the stage profile. */
export function GrandTourArt({ className }: { className?: string }) {
  return (
    <Art className={className}>
      <defs>
        <linearGradient id="grand-tour-profile" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor={C.violet} stopOpacity="0.4" />
          <stop offset="1" stopColor={C.violet} stopOpacity="0.02" />
        </linearGradient>
        <clipPath id="grand-tour-map">
          <rect x={MAP[0]} y={MAP[1]} width={PYRENEES.w} height={PYRENEES.h} />
        </clipPath>
        <radialGradient id="grand-tour-fade-g" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0.6" stopColor="#ffffff" />
          <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
        </radialGradient>
        <mask id="grand-tour-fade" maskUnits="userSpaceOnUse" x={MAP[0]} y={MAP[1]} width={PYRENEES.w} height={PYRENEES.h}>
          <rect x={MAP[0]} y={MAP[1]} width={PYRENEES.w} height={PYRENEES.h} fill="url(#grand-tour-fade-g)" />
        </mask>
      </defs>

      <g clipPath="url(#grand-tour-map)" mask="url(#grand-tour-fade)">
        <g transform={`translate(${MAP[0]} ${MAP[1]})`}>
          <Land d={PYRENEES.spain} dim />
          <Land d={PYRENEES.andorra} dim />
          <Land d={PYRENEES.france} />
          <path d={PYRENEES.toCome} fill="none" stroke={C.lavender} strokeOpacity="0.7" strokeWidth="0.8" strokeDasharray="1.4 1.1" />
          <path d={PYRENEES.raced} fill="none" stroke={C.teal} strokeWidth="1.4" strokeLinejoin="round" strokeLinecap="round" />
        </g>
      </g>
      {[at.tourmalet, at.aspin, at.peyresourde].map((p) => {
        const [x, y] = onMap(p);
        return <path key={x} d={`M${x} ${y - 3.2}l2 3.2h-4z`} fill={C.amber} stroke={INK} strokeWidth="0.4" />;
      })}
      <circle cx={onMap(at.pau)[0]} cy={onMap(at.pau)[1]} r="1.4" fill="#ffffff" stroke={INK} strokeWidth="0.5" />
      <path d={`M${onMap(at.finish)[0]} ${onMap(at.finish)[1]}v-4.4h3.2l-0.8 1.1 0.8 1.1h-3.2`} fill={C.pink} stroke={C.pink} strokeWidth="0.5" strokeLinejoin="round" />
      <Dot at={onMap(at.chasers)} r={2} color={C.amber} />
      <Dot at={onMap(at.breakaway)} r={1.6} color={C.teal} />

      {/* The stage profile with its summits, and the two groups on the road. */}
      <path d={`${LINE_D}L184 106L8 106Z`} fill="url(#grand-tour-profile)" />
      <line x1="8" x2="184" y1="106.3" y2="106.3" stroke="#ffffff" strokeOpacity="0.16" strokeWidth="0.5" />
      {SUMMITS.map((km) => (
        <line key={km} x1={px(km)} x2={px(km)} y1={py(altAt(km)) - 1.6} y2="106" stroke="#ffffff" strokeOpacity="0.14" strokeWidth="0.5" strokeDasharray="0.8 1" />
      ))}
      <path d={LINE_D} fill="none" stroke={C.lavender} strokeOpacity="0.9" strokeWidth="1.2" strokeLinejoin="round" />
      {SUMMITS.map((km) => (
        <path key={km} d={`M${px(km)} ${py(altAt(km)) - 5}l1.7 2.8h-3.4z`} fill={C.amber} />
      ))}
      <Mover d={LINE_D} color={C.amber} at={along(CHASE_KM)} seconds={30} size={3.4} />
      <Mover d={LINE_D} color={C.teal} at={along(BREAK_KM)} seconds={30} size={2.8} />
      {/* The breakaway's lead over the chasers, as the race radio gives it. */}
      <Label x={184} y={68} anchor="end" color={C.teal}>
        +1:40
      </Label>
    </Art>
  );
}
