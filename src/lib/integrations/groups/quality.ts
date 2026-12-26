import { ADD } from "@/lib/integrations/groups/add";
import type { IntegrationGroup } from "@/lib/integrations/types";

export const QUALITY: IntegrationGroup = {
  id: "quality",
  title: "Testing and languages",
  tint: "lime",
  items: [
    {
      slug: "storybook",
      name: "Storybook",
      line: "Every chart state, side by side",
      kind: "project",
      docs: "https://storybook.js.org/docs/writing-stories",
      install: `npm create storybook@latest\n${ADD}`,
      try: "Open another story, or change a control.",
      steps: ["Each story is one state of the chart, with controls for the year and the type.", "A switch in the toolbar changes the theme, and the chart changes with it."],
      files: ["src/Chart.stories.tsx", ".storybook/preview.tsx", ".storybook/manager.ts"],
    },
    {
      slug: "playwright",
      name: "Playwright",
      line: "Tests that click a bar and check the chart",
      kind: "project",
      docs: "https://playwright.dev/docs/test-snapshots",
      install: `npm init playwright@latest\n${ADD}`,
      try: "Click a bar, as the tests do.",
      steps: ["Charts are SVG, so a test can find a bar and click it as it would a button.", "Labels are real text. The test reads them, then compares a picture of the chart."],
      files: ["tests/chart.spec.ts", "playwright.config.ts", "src/App.tsx"],
    },
    {
      slug: "i18next",
      name: "i18next",
      line: "Charts that speak your reader's language",
      kind: "live",
      docs: "https://react.i18next.com/latest/using-with-hooks",
      install: `${ADD} i18next react-i18next`,
      try: "Switch the language. Arabic also reads from right to left.",
      steps: ["i18next translates the title and the unit.", "The browser supplies the country names, and the digit grouping each language uses.", "FusionCharts takes the separators as settings, so the axis follows as well."],
      files: ["LocalizedChart.tsx"],
    },
  ],
};
