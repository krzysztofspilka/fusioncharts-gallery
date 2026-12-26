import { categories, chart, mix, str, surface, table, type Builder } from "@/lib/builders/shared";
import { categoricalTable, cited, copyAttrs, needReal, points, unitText } from "@/lib/real-data";
import { PIE_DONUT } from "@/lib/real-data/pie-donut";

/** Values either side of zero, coloured by side: warm above it and cool below, as a temperature reads. */
const negative: Builder = (ctx) => {
  const { meta } = ctx;
  const set = needReal(meta.slug, "categorical");
  return {
    config: {
      type: meta.type,
      dataSource: {
        chart: chart(ctx, {
          ...copyAttrs(set.copy),
          setAdaptiveYMin: "0",
          showValues: "1",
          placeValuesInside: "0",
          valueFontBold: "1",
          plotToolText: "<b>$label</b><br/>$value",
        }),
        // The axis and the tooltips carry the unit; on twelve columns it would crowd the values.
        data: points(set, (v) => ({ color: (v ?? 0) >= 0 ? ctx.palette[2] : ctx.palette[3], displayValue: str(v ?? 0) })),
      },
    },
    table: categoricalTable(set),
    ...cited(set),
  };
};

const labels: Builder = (ctx) => {
  const { meta } = ctx;
  const set = needReal(meta.slug, "categorical");
  return {
    config: {
      type: meta.type,
      dataSource: {
        chart: chart(ctx, {
          ...copyAttrs(set.copy),
          showValues: "1",
          placeValuesInside: "1",
          rotateValues: "0",
          valueFontColor: "#ffffff",
          valueFontBold: "1",
          valueFontSize: "12",
          // Wide enough for a value with its unit, such as "4,989 km", to fit inside its column.
          maxColWidth: "96",
          plotToolText: "<b>$label</b><br/>$value",
        }),
        data: points(set),
      },
    },
    table: categoricalTable(set),
    ...cited(set),
  };
};

const rotated: Builder = (ctx) => {
  const { meta } = ctx;
  const set = needReal(meta.slug, "categorical");
  return {
    config: {
      type: meta.type,
      dataSource: {
        chart: chart(ctx, {
          ...copyAttrs(set.copy),
          labelDisplay: "rotate",
          slantLabel: "1",
          labelStep: "1",
          showValues: "0",
          plotToolText: "<b>$label</b><br/>$value",
        }),
        data: points(set),
      },
    },
    table: categoricalTable(set),
    ...cited(set),
  };
};

/** A dressed-up pie: the lead slice pulled out and striped, smart labels on thin lines, and each slice's share printed. */
const styled: Builder = (ctx) => {
  const { meta, mode } = ctx;
  const set = PIE_DONUT[meta.slug];
  if (!set) throw new Error(`No real data for "${meta.slug}"`);
  const { slices, hues, measure } = set.data;
  const fmt = unitText(set.copy);
  const total = slices.reduce((a, s) => a + s.value, 0);
  const share = (v: number) => `${((v / total) * 100).toFixed(1)}%`;
  return {
    config: {
      type: meta.type,
      dataSource: {
        chart: chart(ctx, {
          ...copyAttrs(set.copy),
          showValues: "1",
          showPercentValues: "1",
          decimals: "1",
          showLabels: "1",
          enableSmartLabels: "1",
          manageLabelOverflow: "1",
          enableSlicing: "1",
          startingAngle: "235",
          // Patterns are set for the whole pie: each plain slice gets a background in its own colour, so only the lead slice shows one.
          usePattern: "1",
          // Lifts the legend clear of the corner where FusionCharts prints its trial notice.
          chartBottomMargin: "26",
          slicingDistance: "14",
          showPlotBorder: "1",
          plotBorderColor: surface(mode),
          plotBorderThickness: "1",
          smartLineThickness: "1",
          smartLineColor: ctx.ink.label,
          smartLineAlpha: "60",
          labelDistance: "6",
        }),
        data: slices.map((s, i) => {
          const color = ctx.palette[hues[i] % ctx.palette.length];
          const slice = { label: s.label, value: str(s.value), color, toolText: `<b>${s.label}</b><br/>${fmt(s.value)}, ${share(s.value)}` };
          return i === 0
            ? { ...slice, isSliced: "1", patterntype: "line", patternAngle: "45", patternSize: "3", patternBgColor: mix(surface(mode), color, mode === "dark" ? 0.32 : 0.2) }
            : { ...slice, patternBgColor: color };
        }),
      },
    },
    table: table(
      `${set.copy.caption}.`,
      [set.copy.category ?? "Slice", measure, "Share"],
      slices.map((s) => [s.label, fmt(s.value), share(s.value)]),
    ),
    ...cited(set),
  };
};

/**
 * A line over two shaded zones that meet at the data's target: below it in green, above it in amber, for a measure
 * where lower is better. Each point takes the colour of the zone it falls in, and the line joins across years without
 * a value.
 */
const trendZones: Builder = (ctx) => {
  const { meta } = ctx;
  const set = needReal(meta.slug, "categorical");
  const line = set.data.target;
  if (!line) throw new Error(`"${meta.slug}" needs a target`);
  const top = set.copy.range?.max ?? 100;
  const fmt = unitText(set.copy);
  const series = set.data.series[0];
  const zone = (v: number) => (v <= line.value ? ctx.tone.gain : ctx.tone.warn);
  return {
    config: {
      type: meta.type,
      dataSource: {
        chart: chart(ctx, {
          ...copyAttrs(set.copy),
          connectNullData: "1",
          color: ctx.palette[3],
          lineThickness: "2.5",
          drawAnchors: "1",
          anchorAlpha: "100",
          anchorRadius: "5",
          anchorBorderThickness: "2",
          plotToolText: "<b>$label</b><br/>$dataValue",
        }),
        categories: categories(set.data.categories),
        dataset: [
          {
            seriesname: series.name,
            data: series.values.map((v) => (v === null ? {} : { value: str(v), anchorBgColor: zone(v), anchorBorderColor: zone(v) })),
          },
        ],
        trendlines: [
          {
            line: [
              { startValue: "0", endValue: str(line.value), isTrendZone: "1", color: ctx.tone.gain, alpha: "14", valueAlpha: "100", displayValue: `Meets ${line.label}`, valueOnRight: "1" },
              { startValue: str(line.value), endValue: str(top), isTrendZone: "1", color: ctx.tone.warn, alpha: "12", valueAlpha: "100", displayValue: `Above ${line.label}`, valueOnRight: "1" },
            ],
          },
        ],
      },
    },
    table: table(
      `${set.copy.caption}, against ${line.label} of ${fmt(line.value)}.`,
      [set.copy.xAxis ?? "Category", series.name, "Zone"],
      set.data.categories.flatMap((c, i) => {
        const v = series.values[i];
        return v === null ? [] : [[c, fmt(v), v <= line.value ? `Meets ${line.label}` : `Above ${line.label}`]];
      }),
    ),
    ...cited(set),
  };
};

/** Two series back to back: the first is stored as negative numbers so it draws to the left, and tooltips print it unsigned. */
const pyramid: Builder = (ctx) => {
  const { meta } = ctx;
  const set = needReal(meta.slug, "categorical");
  const { categories: bands, series } = set.data;
  const fmt = unitText(set.copy);
  const colours = [ctx.palette[2], ctx.palette[4]];
  const { min, max, steps } = { min: 0, max: 0, steps: 2, ...set.copy.range };
  const ticks = Array.from({ length: steps - 1 }, (_, i) => min + ((i + 1) * (max - min)) / steps);
  return {
    config: {
      type: meta.type,
      dataSource: {
        chart: chart(ctx, {
          ...copyAttrs(set.copy),
          // The axis would print minus signs on the left, so lines named after their size take its place.
          showYAxisValues: "0",
          plotSpacePercent: "10",
          showValues: "0",
          numberScaleUnit: "K,M",
          numberScaleValue: "1000,1000",
          plotToolText: "<b>$seriesName, $label</b><br/>$dataValue",
        }),
        categories: categories(bands),
        dataset: series.map((s, si) => ({
          seriesname: s.name,
          color: colours[si],
          data: s.values.map((v, i) => ({ value: str(si === 0 ? -(v ?? 0) : (v ?? 0)), toolText: `<b>${s.name}, ${bands[i]}</b><br/>${fmt(v)}` })),
        })),
        trendlines: [{ line: ticks.map((tick) => ({ startValue: str(tick), displayValue: tick ? `${Math.abs(tick) / 1000}K` : "0", color: ctx.ink.label, thickness: "0" })) }],
      },
    },
    table: categoricalTable(set),
    ...cited(set),
  };
};

export const variantBuilders: Record<string, Builder> = {
  negative,
  labels,
  rotated,
  styled,
  trendzones: trendZones,
  pyramid,
};
