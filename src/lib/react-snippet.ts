export const REACT_FC_IMPORT = `import ReactFusionCharts from "react-fusioncharts";`;

export const REACT_FC_GUARD = "const ReactFC = ReactFusionCharts.default || ReactFusionCharts;";

export const NEXT_DYNAMIC = `dynamic(() => import("./Chart"), { ssr: false })`;

export const NEXT_LOADER = [`"use client";`, "", `import dynamic from "next/dynamic";`, "", `const Chart = ${NEXT_DYNAMIC};`].join("\n");

export function typeDeclarations(maps: boolean): { name: string; code: string } {
  return {
    name: "fusioncharts.d.ts",
    code: [
      `declare module "react-fusioncharts";`,
      `declare module "fusioncharts/*";`,
      ...(maps ? [`declare module "fusionmaps/*";`] : []),
    ].join("\n"),
  };
}
