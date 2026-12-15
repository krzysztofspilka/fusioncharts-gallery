"use client";

import dynamic from "next/dynamic";

const RetirementOdds = dynamic(() => import("@/components/lab/RetirementOdds"), {
  ssr: false,
  loading: () => <div className="h-[560px] animate-pulse rounded-2xl border border-line bg-surface" />,
});

export function Build() {
  return <RetirementOdds />;
}
