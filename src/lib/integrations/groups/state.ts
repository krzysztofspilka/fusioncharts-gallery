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
      try: "Click a country, then a year.",
      steps: ["One slice holds the pick, with an action for the country and another for the year.", "Each chart selects what it needs and dispatches when it is clicked."],
      files: ["ReduxCrossFilter.tsx", "store.ts"],
    },
    {
      slug: "react-hook-form",
      name: "React Hook Form and Zod",
      line: "A form that redraws the chart as you type",
      kind: "live",
      docs: "https://react-hook-form.com/get-started",
      install: `${ADD} react-hook-form @hookform/resolvers zod`,
      try: "Change the yearly return, then ask for 90 years.",
      steps: ["Zod checks every change, and only a valid plan reaches the chart.", "While a field is wrong, the last good chart stays up.", "`jitless` keeps Zod working under a strict content security policy."],
      files: ["SavingsForm.tsx"],
    },
    {
      slug: "nuqs",
      name: "nuqs",
      line: "A chart view you can share as a link",
      kind: "live",
      docs: "https://nuqs.dev/docs/installation",
      install: `${ADD} nuqs`,
      try: "Change the view, then copy the link.",
      steps: ["The whole view lives in the page's address, with types and defaults.", "A value that isn't allowed falls back to its default, so an old link still opens a chart."],
      files: ["SharedView.tsx"],
    },
  ],
};
