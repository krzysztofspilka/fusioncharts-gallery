"use client";

import dynamic from "next/dynamic";

const OffshorePlatform = dynamic(() => import("@/components/lab/OffshorePlatform"), {
  ssr: false,
  loading: () => <div className="h-[560px] animate-pulse rounded-2xl border border-line bg-surface" />,
});

export function Build() {
  return <OffshorePlatform />;
}
