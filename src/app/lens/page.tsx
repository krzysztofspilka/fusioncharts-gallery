import type { Metadata } from "next";
import { PAGE_CONTAINER, PageHeader } from "@/components/PageHeader";
import { FigureKinds } from "@/components/lens/FigureKinds";
import { LensExperience } from "@/components/lens/LensExperience";
import { LensInstall } from "@/components/lens/LensInstall";
import { LensLimits } from "@/components/lens/LensLimits";
import "./lens.css";

export const metadata: Metadata = {
  title: "FusionLens",
  description: "FusionLens adds an analysis toolbar and a chat to FusionCharts charts. Every answer is worked out in the browser and shows its working.",
};

export default function LensPage() {
  return (
    <div className={`${PAGE_CONTAINER} py-10`}>
      <PageHeader
        eyebrow={<span className="font-mono text-[11px] uppercase tracking-[0.14em] text-brand [[data-theme=dark]_&]:text-[#a08bff]">Add-on for FusionCharts</span>}
        title="FusionLens"
        subtitle="Lens puts an analysis toolbar and a chat on the charts and data your app already has. It works out every answer in the browser and shows its working."
      />
      <LensExperience>
        <FigureKinds />
        <LensLimits />
      </LensExperience>
      <LensInstall />
    </div>
  );
}
