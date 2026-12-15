"use client";

import dynamic from "next/dynamic";

const ChartBuilder = dynamic(() => import("@/components/builder/ChartBuilder"), {
  ssr: false,
  loading: () => <div className="h-[80vh] animate-pulse rounded-xl border border-line bg-surface" />,
});

export function ChartBuilderLoader() {
  return <ChartBuilder />;
}
