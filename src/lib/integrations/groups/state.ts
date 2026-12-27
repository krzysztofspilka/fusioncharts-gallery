import { ADD } from "@/lib/integrations/groups/add";
import type { IntegrationGroup } from "@/lib/integrations/types";

export const STATE: IntegrationGroup = {
  id: "state",
  title: "State and forms",
  tint: "sky",
  items: [
    {
      slug: "redux-toolkit",
      name: "Redux Toolkit",
      line: "Cross-filtering from a single slice",
      kind: "live",
      docs: "https://redux.js.org/toolkit/introduction/getting-started",
      install: `${ADD} @reduxjs/toolkit react-redux`,
      steps: ["One slice holds the selection, with an action for the country and another for the year.", "Each chart selects the values it needs and dispatches an action when a user clicks it."],
      files: ["ReduxCrossFilter.tsx", "store.ts"],
    },
    {
      slug: "react-hook-form",
      name: "React Hook Form and Zod",
      line: "A form that redraws the chart on every change",
      kind: "live",
      docs: "https://react-hook-form.com/get-started",
      install: `${ADD} react-hook-form @hookform/resolvers zod`,
      steps: ["Zod checks every change, and only a valid plan reaches the chart.", "While a field is invalid, the last valid chart remains on the screen.", "`jitless` allows Zod to work under a strict content security policy."],
      files: ["SavingsForm.tsx"],
    },
    {
      slug: "nuqs",
      name: "nuqs",
      line: "A chart view to share as a link",
      kind: "live",
      docs: "https://nuqs.dev/docs/installation",
      install: `${ADD} nuqs`,
      steps: ["The address of the page holds the whole view, with types and defaults.", "A value that is not allowed falls back to its default, so an old link still opens a chart."],
      files: ["SharedView.tsx"],
    },
  ],
};
