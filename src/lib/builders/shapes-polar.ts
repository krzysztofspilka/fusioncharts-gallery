import { ANNOTATIONS_CODE, drawingSource } from "@/lib/builders/drawing";
import { list } from "@/lib/builders/creative-shared";
import { mix, table, type Attrs, type Builder } from "@/lib/builders/shared";
import { CAPTION_ROOM, inks, TEXT_CODE, textMaker } from "@/lib/builders/shapes-shared";
import { cited, copyAttrs, unitText } from "@/lib/real-data";
import { CUSTOM_SHAPES } from "@/lib/real-data/custom-shapes";

/*
 * Polar drawings: ring segments (wedges) as filled paths around one centre, for the Wind Rose and the Radar Heat Map.
 */

/** A ring segment from angle a0 to a1 (radians, clockwise from north), between radius r0 and r1, as an SVG path. */
function wedgeAt(cx: number, cy: number) {
  return (r0 = 0, r1 = 0, a0 = 0, a1 = 0) => {
    const steps = Math.max(4, Math.ceil((a1 - a0) / 0.06));
    const at = (r = 0, a = 0) => `${(cx + r * Math.sin(a)).toFixed(1)},${(cy - r * Math.cos(a)).toFixed(1)}`;
    const outer = Array.from({ length: steps + 1 }, (_, i) => at(r1, a0 + ((a1 - a0) * i) / steps));
    const inner = Array.from({ length: steps + 1 }, (_, i) => at(r0, a1 - ((a1 - a0) * i) / steps));
    return `M${[...outer, ...inner].join("L")}Z`;
  };
}

const WEDGE_CODE = [
  "const wedge = (r0 = 0, r1 = 0, a0 = 0, a1 = 0) => {",
  "  const steps = Math.max(4, Math.ceil((a1 - a0) / 0.06));",
  "  const at = (r = 0, a = 0) => `${(cx + r * Math.sin(a)).toFixed(1)},${(cy - r * Math.cos(a)).toFixed(1)}`;",
  "  const outer = Array.from({ length: steps + 1 }, (_, i) => at(r1, a0 + ((a1 - a0) * i) / steps));",
  "  const inner = Array.from({ length: steps + 1 }, (_, i) => at(r0, a1 - ((a1 - a0) * i) / steps));",
  '  return `M${[...outer, ...inner].join("L")}Z`;',
  "};",
].join("\n");

const sum = (values: number[]) => values.reduce((total, v) => total + v, 0);

/* Wind Rose */

/** Rings every 5% of the time, the length of 1% in drawing units, the empty middle, and the centre below the caption. */
const RINGS = [5, 10, 15, 20, 25, 30];
const PER_CENT = 5.4;
const HOLE = 14;
const [WX, WY] = [310, CAPTION_ROOM + 202];
/** How far out the direction names sit. */
const NAMES = 190;

const WIND_CODE = [
  "const width = (2 * Math.PI) / directions.length;",
  "const items = [",
  "  ...[...rings].reverse().map((p) => ({",
  '    id: `ring${p}`, type: "circle", x: String(cx), y: String(cy), radius: String(hole + p * perCent),',
  '    fillcolor: surface, color: surface, showborder: "1", bordercolor: grid, borderthickness: "1",',
  "  })),",
  "  ...shares.flatMap((row, i) => {",
  "    const a = i * width;",
  "    return [",
  "      ...row.flatMap((share, j) => {",
  "        if (!share) return [];",
  "        const from = hole + row.slice(0, j).reduce((total, v) => total + v, 0) * perCent;",
  "        const tip = `<b>${directions[i]}</b>, ${speeds[j]} m/s<br>${share}% of hours`;",
  '        return [{ id: `petal${i}_${j}`, type: "path", path: wedge(from, from + share * perCent, a - width * 0.42, a + width * 0.42), fillcolor: colors[j], color: colors[j], tooltext: tip }];',
  "      }),",
  `      text(\`dir\${i}\`, directions[i], cx + ${NAMES} * Math.sin(a), cy - ${NAMES} * Math.cos(a), 11, i % 4 === 0 ? { bold: "1", color: ink } : {}),`,
  "    ];",
  "  }),",
  "  ...rings.slice(1).map((p) => {",
  "    const r = hole + p * perCent;",
  '    return text(`ringLabel${p}`, `${p}%`, cx + r * Math.sin(0.59), cy - r * Math.cos(0.59), 10, { color: muted, bgcolor: surface, bordercolor: surface });',
  "  }),",
  `  text("legend", "Wind speed", 580, ${WY - 62}, 12, { align: "left", bold: "1" }),`,
  "  ...speeds.flatMap((speed, j) => [",
  `    { id: \`key\${j}\`, type: "rectangle", x: "580", y: String(${WY - 46} + j * 26), tox: "596", toy: String(${WY - 30} + j * 26), fillcolor: colors[j], color: colors[j], showborder: "0", radius: "2" },`,
  `    text(\`keyText\${j}\`, \`\${speed} m/s\`, 604, ${WY - 38} + j * 26, 12, { align: "left" }),`,
  "  ]),",
  "];",
].join("\n");

export const windRose: Builder = (ctx) => {
  const set = CUSTOM_SHAPES["wind-rose"];
  const { directions, spoken, speeds, shares } = set.data;
  const pct = unitText(set.copy);
  const c = inks(ctx);
  const text = textMaker(c.label);
  const wedge = wedgeAt(WX, WY);
  const p = ctx.palette;
  const colors = [mix(p[4], c.surface, 0.45), p[3], p[1], p[5]];
  const width = (2 * Math.PI) / directions.length;
  const items: Attrs[] = [
    ...[...RINGS].reverse().map((ring) => ({
      id: `ring${ring}`,
      type: "circle",
      x: String(WX),
      y: String(WY),
      radius: String(HOLE + ring * PER_CENT),
      fillcolor: c.surface,
      color: c.surface,
      showborder: "1",
      bordercolor: c.grid,
      borderthickness: "1",
    })),
    ...shares.flatMap((row, i) => {
      const a = i * width;
      return [
        // A band with no hours in a direction would still draw its outline, so it is left out.
        ...row.flatMap((share, j) => {
          if (!share) return [];
          const from = HOLE + sum(row.slice(0, j)) * PER_CENT;
          const tip = `<b>${directions[i]}</b>, ${speeds[j]} m/s<br>${share}% of hours`;
          return [{ id: `petal${i}_${j}`, type: "path", path: wedge(from, from + share * PER_CENT, a - width * 0.42, a + width * 0.42), fillcolor: colors[j], color: colors[j], tooltext: tip }];
        }),
        text(`dir${i}`, directions[i], WX + NAMES * Math.sin(a), WY - NAMES * Math.cos(a), 11, i % 4 === 0 ? { bold: "1", color: c.text } : {}),
      ];
    }),
    ...RINGS.slice(1).map((ring) => {
      const r = HOLE + ring * PER_CENT;
      return text(`ringLabel${ring}`, `${ring}%`, WX + r * Math.sin(0.59), WY - r * Math.cos(0.59), 10, { color: c.muted, bgcolor: c.surface, bordercolor: c.surface });
    }),
    text("legend", "Wind speed", 580, WY - 62, 12, { align: "left", bold: "1" }),
    ...speeds.flatMap((speed, j) => [
      { id: `key${j}`, type: "rectangle", x: "580", y: String(WY - 46 + j * 26), tox: "596", toy: String(WY - 30 + j * 26), fillcolor: colors[j], color: colors[j], showborder: "0", radius: "2" },
      text(`keyText${j}`, `${speed} m/s`, 604, WY - 38 + j * 26, 12, { align: "left" }),
    ]),
  ];
  // Each direction's total, rounded as the shares are: adding floats would print 26.200000000000003.
  const totals = shares.map((row) => Math.round(sum(row) * 10) / 10);
  const order = totals.map((_, i) => i).sort((a, b) => totals[b] - totals[a]);
  const fastest = speeds.length - 1;
  const strong = shares.map((row) => row[fastest]);
  const strongest = strong.indexOf(Math.max(...strong));
  return {
    config: {
      type: ctx.meta.type,
      dataSource: drawingSource(ctx, items, copyAttrs(set.copy)),
      code: {
        before: [
          `const directions = ${list(directions)};`,
          `const speeds = ${list(speeds)};`,
          "const shares = [",
          ...shares.map((row) => `  ${list(row)},`),
          "];",
          `const colors = ${list(colors)};`,
          `const ink = "${c.text}";`,
          `const label = "${c.label}";`,
          `const muted = "${c.muted}";`,
          `const grid = "${c.grid}";`,
          `const surface = "${c.surface}";`,
          `const rings = ${list(RINGS)};`,
          `const perCent = ${PER_CENT};`,
          `const hole = ${HOLE};`,
          `const cx = ${WX};`,
          `const cy = ${WY};`,
          "",
          TEXT_CODE,
          WEDGE_CODE,
          "",
          WIND_CODE,
        ].join("\n"),
        fields: { annotations: ANNOTATIONS_CODE },
      },
      alt: `Wind rose for Gibraltar airport from 2021 to 2025. The wind comes most often from the ${spoken[order[0]]}, ${pct(totals[order[0]])} of hours, and next from the ${spoken[order[1]]}, ${pct(totals[order[1]])}. Winds of ${speeds[fastest]} m/s blow ${pct(Math.round(sum(strong) * 10) / 10)} of the time, ${strong[strongest] === sum(strong) ? "all" : "most"} from the ${spoken[strongest]}.`,
    },
    table: table(
      `${set.copy.caption}: the share of hours the wind blows from each direction, by speed. All cells add up to 100%.`,
      ["Direction", ...speeds.map((s) => `${s} m/s`), "All speeds"],
      shares.map((row, i) => [directions[i], ...row.map(pct), pct(totals[i])]),
    ),
    ...cited(set),
  };
};

/* Radar Heat Map */

const [HX, HY] = [320, CAPTION_ROOM + 200];
/** The innermost ring's radius, the step from one ring to the next, and how far out the hour names sit. */
const [INNER, STEP, HOURS] = [48, 10, 186];
const KEY_STEPS = 8;

/** Mixes two hex colours: 0 gives the first, 1 the second. The printed code has the same function. */
const mixHex = (a = "#000000", b = "#000000", t = 0) =>
  `#${[1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) + (parseInt(b.slice(i, i + 2), 16) - parseInt(a.slice(i, i + 2), 16)) * t).toString(16).padStart(2, "0")).join("")}`;

const HEAT_CODE = [
  "const mixHex = (a = \"#000000\", b = \"#000000\", t = 0) =>",
  '  `#${[1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) + (parseInt(b.slice(i, i + 2), 16) - parseInt(a.slice(i, i + 2), 16)) * t).toString(16).padStart(2, "0")).join("")}`;',
  "const colorAt = (v = 0) => {",
  "  const k = Math.min(stops.length - 2, Math.floor(v * (stops.length - 1)));",
  "  return mixHex(stops[k], stops[k + 1], v * (stops.length - 1) - k);",
  "};",
  "const hour = (h = 0) => `${String(h).padStart(2, \"0\")}:00`;",
  "const width = (2 * Math.PI) / 24;",
  "const top = Math.ceil(Math.max(...shares.flat()) / 5) * 5;",
  "const items = [",
  "  ...shares.flatMap((row, d) => [",
  "    ...row.map((v, h) => {",
  "      const fill = colorAt(v / top);",
  `      const r = ${INNER} + d * ${STEP};`,
  `      return { id: \`cell\${d}_\${h}\`, type: "path", path: wedge(r, r + ${STEP - 0.5}, h * width, (h + 1) * width), fillcolor: fill, color: fill, tooltext: \`<b>\${rings[d]}, \${hour(h)} to \${hour(h + 1)}</b><br>\${v}% of reports\` };`,
  "    }),",
  `    text(\`ring\${d}\`, rings[d], cx, cy - ${INNER + (STEP - 0.5) / 2} - d * ${STEP}, 8, { bold: "1", color: ink }),`,
  "  ]),",
  `  ...Array.from({ length: 8 }, (_, k) => text(\`hour\${k}\`, hour(k * 3), cx + ${HOURS} * Math.sin(k * 3 * width), cy - ${HOURS} * Math.cos(k * 3 * width), 11)),`,
  `  text("key", "Reports with thunder", 600, ${HY - 110}, 12, { align: "left", bold: "1" }),`,
  "  ...Array.from({ length: keySteps }, (_, k) => {",
  "    const fill = colorAt(k / (keySteps - 1));",
  `    const y = ${HY + 70} - (k + 1) * 20;`,
  '    return { id: `key${k}`, type: "rectangle", x: "600", y: String(y), tox: "618", toy: String(y + 20), fillcolor: fill, color: fill, showborder: "0" };',
  "  }),",
  `  text("keyHigh", \`\${top}%\`, 626, ${HY - 80}, 11, { align: "left", color: muted }),`,
  `  text("keyLow", "0%", 626, ${HY + 60}, 11, { align: "left", color: muted }),`,
  "];",
].join("\n");

export const radarHeatMap: Builder = (ctx) => {
  const set = CUSTOM_SHAPES["radar-heat-map"];
  const { rings, values: shares } = set.data;
  const pct = unitText(set.copy);
  const c = inks(ctx);
  const text = textMaker(c.label);
  const wedge = wedgeAt(HX, HY);
  const p = ctx.palette;
  const stops = [mixHex(p[4], c.surface, 0.85), p[4], p[1], p[5]];
  const colorAt = (v = 0) => {
    const k = Math.min(stops.length - 2, Math.floor(v * (stops.length - 1)));
    return mixHex(stops[k], stops[k + 1], v * (stops.length - 1) - k);
  };
  const hour = (h = 0) => `${String(h).padStart(2, "0")}:00`;
  const width = (2 * Math.PI) / 24;
  // The key's top: the stormiest hour, rounded up to the next 5%.
  const top = Math.ceil(Math.max(...shares.flat()) / 5) * 5;
  const items: Attrs[] = [
    ...shares.flatMap((row, d) => [
      ...row.map((v, h) => {
        const fill = colorAt(v / top);
        const r = INNER + d * STEP;
        return { id: `cell${d}_${h}`, type: "path", path: wedge(r, r + STEP - 0.5, h * width, (h + 1) * width), fillcolor: fill, color: fill, tooltext: `<b>${rings[d]}, ${hour(h)} to ${hour(h + 1)}</b><br>${v}% of reports` };
      }),
      text(`ring${d}`, rings[d], HX, HY - (INNER + (STEP - 0.5) / 2) - d * STEP, 8, { bold: "1", color: c.text }),
    ]),
    ...Array.from({ length: 8 }, (_, k) => text(`hour${k}`, hour(k * 3), HX + HOURS * Math.sin(k * 3 * width), HY - HOURS * Math.cos(k * 3 * width), 11)),
    text("key", "Reports with thunder", 600, HY - 110, 12, { align: "left", bold: "1" }),
    ...Array.from({ length: KEY_STEPS }, (_, k) => {
      const fill = colorAt(k / (KEY_STEPS - 1));
      const y = HY + 70 - (k + 1) * 20;
      return { id: `key${k}`, type: "rectangle", x: "600", y: String(y), tox: "618", toy: String(y + 20), fillcolor: fill, color: fill, showborder: "0" };
    }),
    text("keyHigh", `${top}%`, 626, HY - 80, 11, { align: "left", color: c.muted }),
    text("keyLow", "0%", 626, HY + 60, 11, { align: "left", color: c.muted }),
  ];
  const cells = shares.flatMap((row, d) => row.map((v, h) => ({ d, h, v })));
  const peak = cells.reduce((a, b) => (b.v > a.v ? b : a));
  // The hour with the most thunder across the year, and the month with the most.
  const byHour = Array.from({ length: 24 }, (_, h) => sum(shares.map((row) => row[h])));
  const byMonth = shares.map((row) => sum(row));
  const stormyHour = byHour.indexOf(Math.max(...byHour));
  const calmMonth = byMonth.indexOf(Math.min(...byMonth));
  return {
    config: {
      type: ctx.meta.type,
      dataSource: drawingSource(ctx, items, copyAttrs(set.copy)),
      code: {
        before: [
          `const rings = ${list(rings)};`,
          "const shares = [",
          ...shares.map((row) => `  ${list(row)},`),
          "];",
          `const stops = ${list(stops)};`,
          `const ink = "${c.text}";`,
          `const label = "${c.label}";`,
          `const muted = "${c.muted}";`,
          `const cx = ${HX};`,
          `const cy = ${HY};`,
          `const keySteps = ${KEY_STEPS};`,
          "",
          TEXT_CODE,
          WEDGE_CODE,
          "",
          HEAT_CODE,
        ].join("\n"),
        fields: { annotations: ANNOTATIONS_CODE },
      },
      alt: `Radar heat map of thunder at Singapore's Changi Airport, by hour of the day, with one ring per month from ${rings[0]} inside to ${rings[rings.length - 1]} outside. Across the year thunder is most often heard around ${hour(stormyHour)}. The stormiest cell is ${rings[peak.d]} at ${hour(peak.h)}, when ${pct(peak.v)} of reports heard thunder, and ${rings[calmMonth]} is the calmest month.`,
    },
    table: table(
      `${set.copy.caption}: the share of half-hourly reports that heard thunder, 2015 to 2024.`,
      ["Hour", ...rings],
      Array.from({ length: 24 }, (_, h) => [`${hour(h)} to ${hour(h + 1)}`, ...shares.map((row) => pct(row[h]))]),
    ),
    ...cited(set),
  };
};
