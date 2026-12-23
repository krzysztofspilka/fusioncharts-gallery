import { chart, mix, surface, table, type Builder } from "@/lib/builders/shared";
import { blankAxes, json } from "@/lib/builders/creative-shared";
import { cited, copyAttrs } from "@/lib/real-data";
import { CUSTOM_CREATIVE } from "@/lib/real-data/custom-creative";
import { GAUGES_CREATIVE } from "@/lib/real-data/gauges-creative";

/* Gauges & KPI */

/** A person as an SVG data URI, so the example needs no image files. */
const personIcon = (color: string) =>
  `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="26" height="40" viewBox="0 0 26 40"><circle cx="13" cy="7" r="6.5" fill="${color}"/><path d="M2 39V24a11 11 0 0 1 22 0v15z" fill="${color}"/></svg>`)}`;

/**
 * Forty image nodes on a 10 by 4 grid of a Drag Node chart, with dragging turned off. Each icon is one in forty people,
 * and the first ones get the coloured icon: the counted group.
 */
export const pictogram: Builder = (ctx) => {
  const set = CUSTOM_CREATIVE.pictogram;
  const { total, highlighted: count, share, label: name, rest, unit, trait } = set.data;
  const on = ctx.palette[0];
  const off = mix(surface(ctx.mode), ctx.ink.subtext, ctx.mode === "dark" ? 0.4 : 0.3);
  const node = { shape: "rectangle", width: "26", height: "40", imageNode: "1", imageWidth: "26", imageHeight: "40", imageAlign: "middle", alpha: "0", label: " " };
  const place = (i: number) => ({ x: (50 + ((i % 10) - 4.5) * 8.6).toFixed(1), y: (66 - Math.floor(i / 10) * 17).toFixed(1) });
  const headline = `${count} of ${total} ${unit} ${trait}`;
  const groups = [
    { name: `${name} (${count})`, color: on, from: 0, to: count, tip: name },
    { name: `${rest} (${total - count})`, color: off, from: count, to: total, tip: rest },
  ];
  return {
    config: {
      type: ctx.meta.type,
      dataSource: {
        chart: chart(ctx, {
          ...copyAttrs(set.copy),
          ...blankAxes,
          xAxisMinValue: "0",
          xAxisMaxValue: "100",
          yAxisMinValue: "0",
          yAxisMaxValue: "100",
          viewMode: "1",
          showFormBtn: "0",
          is3D: "0",
          showLegend: "1",
        }),
        dataset: groups.map((g) => ({
          seriesname: g.name,
          color: g.color,
          data: Array.from({ length: g.to - g.from }, (_, k) => ({
            id: `p${g.from + k}`,
            ...place(g.from + k),
            ...node,
            imageURL: personIcon(g.color),
            toolText: `<b>${g.tip}</b><br/>${headline}, ${share}%`,
          })),
        })),
        labels: { label: [{ text: headline, x: "50", y: "94", fontSize: "16", color: ctx.ink.text, allowDrag: "0" }] },
      },
      code: {
        before: [
          `const total = ${total};`,
          `const count = ${count};`,
          `const share = ${share};`,
          `const on = ${json(on)};`,
          `const off = ${json(off)};`,
          `const textColor = ${json(ctx.ink.text)};`,
          `const headline = \`\${count} of \${total} ${unit} ${trait}\`;`,
          `const node = ${json(node)};`,
          "const personIcon = (color = \"\") =>",
          '  `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="26" height="40" viewBox="0 0 26 40"><circle cx="13" cy="7" r="6.5" fill="${color}"/><path d="M2 39V24a11 11 0 0 1 22 0v15z" fill="${color}"/></svg>`)}`;',
          "const place = (i = 0) => ({ x: (50 + ((i % 10) - 4.5) * 8.6).toFixed(1), y: (66 - Math.floor(i / 10) * 17).toFixed(1) });",
          "const groups = [",
          `  { name: \`${name} (\${count})\`, color: on, from: 0, to: count, tip: ${json(name)} },`,
          `  { name: \`${rest} (\${total - count})\`, color: off, from: count, to: total, tip: ${json(rest)} },`,
          "];",
        ].join("\n"),
        fields: {
          dataset: [
            "groups.map((g) => ({",
            "    seriesname: g.name,",
            "    color: g.color,",
            "    data: Array.from({ length: g.to - g.from }, (_, k) => ({",
            "      id: `p${g.from + k}`,",
            "      ...place(g.from + k),",
            "      ...node,",
            "      imageURL: personIcon(g.color),",
            "      toolText: `<b>${g.tip}</b><br/>${headline}, ${share}%`,",
            "    })),",
            "  }))",
          ].join("\n"),
          labels: '{ label: [{ text: headline, x: "50", y: "94", fontSize: "16", color: textColor, allowDrag: "0" }] }',
        },
      },
    },
    table: table(`${set.copy.caption}: ${share}% of ${unit}, about ${count} in ${total}.`, [set.copy.category ?? "Group", `Out of ${total} ${unit}`, `Share of ${unit}`], [
      [name, String(count), `${share}%`],
      [rest, String(total - count), `${100 - share}%`],
    ]),
    ...cited(set),
  };
};

/** Hour, minute and second in UTC as values on the face's 0 to 12 scale. */
const clockHands = (date: Date) => {
  const s = date.getUTCSeconds();
  const m = date.getUTCMinutes() + s / 60;
  const h = (date.getUTCHours() % 12) + m / 60;
  return [Math.round(h * 100) / 100, Math.round((m / 5) * 100) / 100, s / 5];
};

/**
 * An angular gauge whose scale runs from 0 to 12 round the whole circle, with one dial for each hand. The chart starts at
 * the data's time and the live feed moves the hands to the time at the prime meridian, UTC, every second.
 */
export const clock: Builder = (ctx) => {
  const set = GAUGES_CREATIVE.clock;
  const accent = ctx.tone.loss;
  const ink = ctx.ink.text;
  const [startHour, startMinute, startSecond] = set.data.start;
  const two = (n: number) => String(n).padStart(2, "0");
  const startText = `${startHour}:${two(startMinute)}:${two(startSecond)} ${set.data.timeZone}`;
  const start = clockHands(new Date(Date.UTC(2026, 0, 1, startHour, startMinute, startSecond)));
  const hour = { id: "hour", radius: "95", baseWidth: "12", topWidth: "5", bgColor: ink, borderAlpha: "0" };
  const minute = { id: "minute", baseWidth: "8", topWidth: "3", bgColor: ink, borderAlpha: "0" };
  const second = { id: "second", baseWidth: "3", topWidth: "1", rearExtension: "18", bgColor: accent, borderAlpha: "0" };
  return {
    config: {
      type: ctx.meta.type,
      dataSource: {
        chart: chart(ctx, {
          ...copyAttrs(set.copy),
          lowerLimit: "0",
          upperLimit: "12",
          // A full circle from twelve o'clock, clockwise; 0 and 12 share the top, so 0 is left blank.
          gaugeStartAngle: "90",
          gaugeEndAngle: "-270",
          lowerLimitDisplay: " ",
          majorTMNumber: "13",
          minorTMNumber: "4",
          majorTMHeight: "10",
          minorTMHeight: "5",
          majorTMColor: ctx.ink.label,
          minorTMColor: ctx.ink.subtext,
          placeTicksInside: "1",
          placeValuesInside: "1",
          tickValueDistance: "8",
          tickValueStep: "1",
          showValue: "0",
          gaugeInnerRadius: "94%",
          gaugeFillMix: "{light-0}",
          showGaugeBorder: "0",
          pivotRadius: "7",
          pivotFillColor: accent,
          pivotFillType: "flat",
          showTooltip: "0",
          // Hands jump from second to second, as on a real clock, instead of easing into place.
          animation: "0",
          // Real-time gauges redraw every 2 seconds by default; a clock needs every second.
          refreshInterval: "1",
          updateInterval: "1",
        }),
        colorRange: { color: [{ minValue: "0", maxValue: "12", code: mix(surface(ctx.mode), ctx.ink.subtext, 0.25) }] },
        dials: {
          dial: [
            { ...hour, value: String(start[0]) },
            { ...minute, value: String(start[1]) },
            { ...second, value: String(start[2]) },
          ],
        },
      },
      feed: { kind: "clock", intervalMs: 1000 },
      code: {
        before: [
          "const hands = (date = new Date()) => {",
          "  const s = date.getUTCSeconds();",
          "  const m = date.getUTCMinutes() + s / 60;",
          "  const h = (date.getUTCHours() % 12) + m / 60;",
          "  return [Math.round(h * 100) / 100, Math.round((m / 5) * 100) / 100, s / 5];",
          "};",
          `const start = hands(new Date(Date.UTC(2026, 0, 1, ${startHour}, ${startMinute}, ${startSecond})));`,
          `const hour = ${json(hour)};`,
          `const minute = ${json(minute)};`,
          `const second = ${json(second)};`,
        ].join("\n"),
        fields: {
          dials: "{ dial: [{ ...hour, value: String(start[0]) }, { ...minute, value: String(start[1]) }, { ...second, value: String(start[2]) }] }",
        },
      },
    },
    table: table(
      `The three hands on the face's 0 to 12 scale, shown at ${startText}. The live clock moves them every second.`,
      [set.copy.category ?? "Hand", `Value at ${startText}`, "One turn takes"],
      [
        ["Hour", String(start[0]), "12 hours"],
        ["Minute", String(start[1]), "1 hour"],
        ["Second", String(start[2]), "1 minute"],
      ],
    ),
    ...cited(set),
  };
};
