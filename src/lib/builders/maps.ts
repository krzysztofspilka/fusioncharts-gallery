import { mapAlias } from "@/lib/catalog";
import { mapEntities } from "@/lib/data";
import { chart, PALETTE, quiet, str, table, type Builder } from "@/lib/builders/shared";

export const mapBuilder: Builder = (ctx) => {
  const { meta, d, mode } = ctx;
  const alias = mapAlias(meta) ?? "world";
  const variant = meta.variant ?? "revenue";
  const factor = variant === "users" ? 1.3 : 1;
  const entities = mapEntities(alias);
  const data = entities.map(([id, label]) => ({ id, label, value: Math.round(d.mapValue(id) * factor) }));
  const max = Math.max(...data.map((e) => e.value), 1);
  const third = Math.round(max / 3);

  const colorRange =
    variant === "bands"
      ? {
          gradient: "0",
          color: [
            { minValue: "0", maxValue: str(third), code: PALETTE[1], displayValue: "Tier 3" },
            { minValue: str(third), maxValue: str(third * 2), code: PALETTE[3], displayValue: "Tier 2" },
            { minValue: str(third * 2), maxValue: str(max + 1), code: PALETTE[0], displayValue: "Tier 1" },
          ],
        }
      : {
          gradient: "1",
          minValue: "0",
          code: variant === "users" ? PALETTE[2] : mode === "dark" ? "#2a2546" : "#ece9fb",
          startLabel: "Low",
          endLabel: "High",
          color: [{ maxValue: str(max), code: variant === "users" ? PALETTE[7] : PALETTE[0] }],
        };

  return {
    config: {
      type: meta.type,
      dataSource: {
        chart: chart(ctx, {
          showLabels: entities.length <= 16 ? "1" : "0",
          nullEntityColor: quiet(mode),
          nullEntityAlpha: "70",
          entityFillHoverColor: PALETTE[5],
          entityFillHoverAlpha: "85",
          borderColor: mode === "dark" ? "#0b0c10" : "#ffffff",
          borderThickness: "0.5",
          showLegend: "1",
          legendPosition: "bottom",
          numberPrefix: variant === "users" || variant === "bands" ? "" : "$",
          numberSuffix: variant === "bands" ? "" : "K",
          entityToolText: "<b>$lName</b><br/>$value",
        }),
        colorRange,
        data: data.map((e) => ({ id: e.id, value: str(e.value) })),
      },
    },
    table: table(
      `${variant === "users" ? "Active users" : variant === "bands" ? "Market value" : "Revenue"} by ${entities.length} map regions.`,
      ["Region", "Value"],
      [...data].sort((a, b) => b.value - a.value).map((e) => [e.label, variant === "revenue" ? `$${e.value}K` : `${e.value}K`]),
    ),
  };
};
