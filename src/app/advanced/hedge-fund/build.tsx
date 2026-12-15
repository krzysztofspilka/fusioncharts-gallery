"use client";

import dynamic from "next/dynamic";

const HedgeFund = dynamic(() => import("@/components/lab/HedgeFund"), {
  ssr: false,
  loading: () => <div className="h-[560px] animate-pulse rounded-2xl border border-line bg-surface" />,
});

export function Build() {
  return <HedgeFund />;
}
