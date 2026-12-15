"use client";

import dynamic from "next/dynamic";

const ElectionNight = dynamic(() => import("@/components/lab/ElectionNight"), {
  ssr: false,
  loading: () => <div className="h-[560px] animate-pulse rounded-2xl border border-line bg-surface" />,
});

export function Build() {
  return <ElectionNight />;
}
