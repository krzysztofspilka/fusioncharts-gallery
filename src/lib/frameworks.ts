import type { Framework } from "@/lib/chart-export";

/**
 * The Code tab's frameworks, in tab order. They have a file of their own, away from `chart-export`, so a card that
 * writes no chart code of its own, as an integration's does, doesn't bring the chart catalog to its page.
 */
export const FRAMEWORKS: { id: Framework; label: string }[] = [
  { id: "react", label: "React" },
  { id: "typescript", label: "TypeScript" },
  { id: "angular", label: "Angular" },
  { id: "svelte", label: "Svelte" },
  { id: "javascript", label: "JavaScript" },
  { id: "html", label: "HTML" },
  { id: "prompt", label: "AI prompt" },
];
