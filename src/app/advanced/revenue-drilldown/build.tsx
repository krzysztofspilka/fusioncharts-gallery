"use client";

import dynamic from "next/dynamic";

const RevenueDrilldown = dynamic(() => import("@/components/lab/RevenueDrilldown"), {
  ssr: false,
  loading: () => <div className="h-[560px] animate-pulse rounded-2xl border border-line bg-surface" />,
});

export function Build() {
  return <RevenueDrilldown />;
}
