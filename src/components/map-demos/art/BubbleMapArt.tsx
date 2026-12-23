import { WORLD } from "./geo";
import { Art, C, WorldMap, fix } from "./kit";

type City = keyof typeof WORLD.at;

/** The largest cities by people, in millions (UN World Urbanization Prospects, 2018), coloured by region. */
const CITIES: [City, number, string][] = [
  ["tokyo", 37.5, C.violet],
  ["delhi", 28.5, C.violet],
  ["shanghai", 25.6, C.violet],
  ["saoPaulo", 21.7, C.teal],
  ["mexicoCity", 21.6, C.teal],
  ["cairo", 20.1, C.amber],
  ["mumbai", 20.0, C.violet],
  ["beijing", 19.6, C.violet],
  ["dhaka", 19.6, C.violet],
  ["newYork", 18.8, C.teal],
  ["karachi", 15.4, C.violet],
  ["buenosAires", 15.0, C.teal],
  ["istanbul", 14.8, C.blue],
  ["manila", 13.5, C.violet],
  ["lagos", 13.5, C.amber],
  ["kinshasa", 13.2, C.amber],
  ["losAngeles", 12.5, C.teal],
  ["moscow", 12.4, C.blue],
  ["paris", 11.0, C.blue],
  ["bogota", 10.6, C.teal],
  ["jakarta", 10.5, C.violet],
  ["lima", 10.4, C.teal],
  ["london", 9.0, C.blue],
  ["chicago", 8.9, C.teal],
];

/** Radius by area, so a city twice as big has a bubble twice the area. */
const radius = (people: number) => 0.8 + 6 * Math.sqrt(people / 37.5);

/** Bubble Map: circles sized by value at each place, with a size key in the corner. */
export function BubbleMapArt({ className }: { className?: string }) {
  // Biggest first, so small bubbles stay on top and visible.
  const bubbles = [...CITIES].sort((a, b) => b[1] - a[1]);
  return (
    <Art className={className}>
      <WorldMap y={11}>
        {bubbles.map(([city, people, color], i) => {
          const [x, y] = WORLD.at[city];
          return (
            <g key={city} className="dash-pulse" style={{ animationDuration: "3.6s", animationDelay: `${-((i * 0.37) % 3.6)}s` }}>
              <circle cx={x} cy={y} r={fix(radius(people))} fill={color} fillOpacity="0.2" stroke={color} strokeOpacity="0.9" strokeWidth="0.6" />
              <circle cx={x} cy={y} r="0.55" fill={color} />
            </g>
          );
        })}
      </WorldMap>
      {/* The size key: three nested circles on one baseline. */}
      <g fill="none" stroke="#ffffff" strokeOpacity="0.35" strokeWidth="0.5">
        {[10, 20, 37.5].map((people) => {
          const r = radius(people);
          return (
            <g key={people}>
              <circle cx="16" cy={fix(105 - r)} r={fix(r)} />
              <line x1="16" x2="27" y1={fix(105 - 2 * r)} y2={fix(105 - 2 * r)} strokeDasharray="0.8 0.8" />
            </g>
          );
        })}
      </g>
    </Art>
  );
}
