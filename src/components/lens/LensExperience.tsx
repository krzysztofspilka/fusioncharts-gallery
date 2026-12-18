"use client";

import { useState, type ReactNode } from "react";
import { ExampleBrowser } from "./ExampleBrowser";
import { EXAMPLES, FUNCTIONS } from "./library";
import { HERO, LensStage } from "./LensStage";
import { Section } from "./Section";

/**
 * The live stage and the examples browser share one choice: the decision on the stage. The sections
 * between them come from the page.
 */
export function LensExperience({ children }: { children: ReactNode }) {
  const [activeId, setActiveId] = useState(HERO[0]);

  const openFromBrowser = (id: string) => {
    setActiveId(id);
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    document.getElementById("try")?.scrollIntoView({ behavior: calm ? "auto" : "smooth", block: "start" });
    document.getElementById("lens-stage-panel")?.focus({ preventScroll: true });
  };

  return (
    <>
      <Section id="try" first title="Try it on a decision" lead="Pick who is deciding, then ask a question. Every answer is worked out live on this page.">
        <LensStage activeId={activeId} onSelect={setActiveId} />
      </Section>

      {children}

      <Section
        id="examples"
        title="Browse the example decisions"
        lead={`${EXAMPLES.length} decisions across ${FUNCTIONS.length} business functions. Open any of them on the stage.`}
      >
        <ExampleBrowser activeId={activeId} onOpen={openFromBrowser} />
      </Section>
    </>
  );
}
