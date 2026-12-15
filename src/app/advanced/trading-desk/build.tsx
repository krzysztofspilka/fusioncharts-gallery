"use client";

import dynamic from "next/dynamic";

const TradingDesk = dynamic(() => import("@/components/lab/TradingDesk"), {
  ssr: false,
  loading: () => <div className="h-[560px] animate-pulse rounded-2xl border border-line bg-surface" />,
});

export function Build() {
  return <TradingDesk />;
}
