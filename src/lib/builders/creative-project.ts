import { chart, mix, surface, table, type Builder } from "@/lib/builders/shared";
import { blankAxes, json, list, MONTHS } from "@/lib/builders/creative-shared";
import { cited, copyAttrs } from "@/lib/real-data";
import { CUSTOM_RELATIONS } from "@/lib/real-data/custom-relations";

/* Project */

/** Plot width over height in the frame at full size, so the turns come out as half circles. */
const SERPENT_ASPECT = 2.06;
/** Two events closer than this along the path would print their years on top of each other, so the later one prints below. */
const CLOSE = 0.6;

/**
 * A path of three straight rows joined by half-circle turns. `at(s)` walks a distance s along it and returns the point there;
 * the thick line is 241 such points, and each event sits at the distance its date gives.
 */
export const serpentine: Builder = (ctx) => {
  const set = CUSTOM_RELATIONS["serpentine-timeline"];
  const events = set.data.events.map((e) => ({ ...e }));
  const kinds = [...set.data.kinds];
  const rows = 3;
  const length = 8;
  const radius = 1.1;
  const turn = Math.PI * radius;
  const total = rows * length + (rows - 1) * turn;
  const at = (s: number) => {
    const row = Math.min(rows - 1, Math.floor(s / (length + turn)));
    const t = s - row * (length + turn);
    const right = row % 2 === 0;
    const y = 5.4 - row * 2 * radius;
    if (t <= length) return { x: right ? 1.2 + t : 1.2 + length - t, y };
    const angle = (t - length) / radius;
    const cx = right ? 1.2 + length : 1.2;
    return { x: cx + (right ? 1 : -1) * radius * Math.sin(angle), y: y - radius + radius * Math.cos(angle) };
  };
  const first = set.data.from;
  const span = set.data.to - first;
  const along = events.map((e) => ((e.year + (e.month - 1) / 12 - first) / span) * total);
  const where = along.map((s) => at(s));
  const below = along.map((s, i) => i > 0 && s - along[i - 1] < CLOSE);
  const p = ctx.palette;
  const colors = [p[1], p[0], p[2]];
  const path = { seriesname: "Path", includeInLegend: "0", drawLine: "1", drawAnchors: "0", lineThickness: "12", color: mix(surface(ctx.mode), ctx.ink.subtext, 0.28) };
  const marker = { anchorSides: "0", anchorRadius: "8", anchorAlpha: "100", anchorBgAlpha: "100", anchorBorderColor: surface(ctx.mode), anchorBorderThickness: "2" };
  const label = { seriesname: "Years", includeInLegend: "0", drawAnchors: "0", showValues: "1" };
  const height = 5.9;
  return {
    config: {
      type: ctx.meta.type,
      dataSource: {
        chart: chart(ctx, {
          ...blankAxes,
          ...copyAttrs(set.copy),
          xAxisMinValue: ((10.4 - height * SERPENT_ASPECT) / 2).toFixed(2),
          xAxisMaxValue: ((10.4 + height * SERPENT_ASPECT) / 2).toFixed(2),
          yAxisMinValue: "0.2",
          yAxisMaxValue: String(0.2 + height),
          valueFontColor: ctx.ink.label,
          valueFontSize: "11",
          valueFontBold: "1",
        }),
        dataset: [
          { ...path, data: Array.from({ length: 241 }, (_, i) => at((total * i) / 240)).map((q) => ({ x: q.x.toFixed(3), y: q.y.toFixed(3) })) },
          ...kinds.map((kind, k) => ({
            seriesname: kind,
            ...marker,
            color: colors[k],
            anchorBgColor: colors[k],
            data: events
              .map((e, i) => ({ e, q: where[i] }))
              .filter((d) => d.e.kind === kind)
              .map((d) => ({ x: d.q.x.toFixed(3), y: d.q.y.toFixed(3), toolText: `<b>${MONTHS[d.e.month - 1]} ${d.e.year}: ${d.e.title}</b><br/>${d.e.story}` })),
          })),
          { ...label, data: events.map((e, i) => ({ x: where[i].x.toFixed(3), y: (where[i].y + (below[i] ? -0.62 : 0.38)).toFixed(3), displayValue: String(e.year) })) },
        ],
      },
      code: {
        before: [
          "const events = [",
          ...events.map((e) => `  { year: ${e.year}, month: ${e.month}, kind: ${json(e.kind)}, title: ${json(e.title)}, story: ${json(e.story)} },`),
          "];",
          `const kinds = ${list(kinds)};`,
          `const months = ${list(MONTHS)};`,
          `const colors = ${list(colors)};`,
          `const path = ${json(path)};`,
          `const marker = ${json(marker)};`,
          `const label = ${json(label)};`,
          "const rows = 3;",
          "const length = 8;",
          "const radius = 1.1;",
          "const turn = Math.PI * radius;",
          "const total = rows * length + (rows - 1) * turn;",
          "const at = (s = 0) => {",
          "  const row = Math.min(rows - 1, Math.floor(s / (length + turn)));",
          "  const t = s - row * (length + turn);",
          "  const right = row % 2 === 0;",
          "  const y = 5.4 - row * 2 * radius;",
          "  if (t <= length) return { x: right ? 1.2 + t : 1.2 + length - t, y };",
          "  const angle = (t - length) / radius;",
          "  const cx = right ? 1.2 + length : 1.2;",
          "  return { x: cx + (right ? 1 : -1) * radius * Math.sin(angle), y: y - radius + radius * Math.cos(angle) };",
          "};",
          `const first = ${first};`,
          `const span = ${set.data.to} - first;`,
          "const along = events.map((e) => ((e.year + (e.month - 1) / 12 - first) / span) * total);",
          "const where = along.map((s) => at(s));",
          `const below = along.map((s, i) => i > 0 && s - along[i - 1] < ${CLOSE});`,
        ].join("\n"),
        fields: {
          dataset: [
            "[",
            "    { ...path, data: Array.from({ length: 241 }, (_, i) => at((total * i) / 240)).map((q) => ({ x: q.x.toFixed(3), y: q.y.toFixed(3) })) },",
            "    ...kinds.map((kind, k) => ({",
            "      seriesname: kind,",
            "      ...marker,",
            "      color: colors[k],",
            "      anchorBgColor: colors[k],",
            "      data: events",
            "        .map((e, i) => ({ e, q: where[i] }))",
            "        .filter((d) => d.e.kind === kind)",
            "        .map((d) => ({ x: d.q.x.toFixed(3), y: d.q.y.toFixed(3), toolText: `<b>${months[d.e.month - 1]} ${d.e.year}: ${d.e.title}</b><br/>${d.e.story}` })),",
            "    })),",
            "    { ...label, data: events.map((e, i) => ({ x: where[i].x.toFixed(3), y: (where[i].y + (below[i] ? -0.62 : 0.38)).toFixed(3), displayValue: String(e.year) })) },",
            "  ]",
          ].join("\n"),
        },
      },
    },
    table: table(
      `${set.copy.caption}.`,
      [set.copy.category, "Event", "Kind", "What happened"],
      events.map((e) => [`${MONTHS[e.month - 1]} ${e.year}`, e.title, e.kind, e.story]),
    ),
    ...cited(set),
  };
};
