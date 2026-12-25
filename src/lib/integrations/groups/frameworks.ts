import { ADD } from "@/lib/integrations/groups/add";
import type { IntegrationGroup } from "@/lib/integrations/types";

export const FRAMEWORKS: IntegrationGroup = {
  id: "frameworks",
  title: "Frameworks",
  tint: "teal",
  items: [
    {
      slug: "vite",
      name: "Vite",
      line: "The page opens first, the charts load after",
      kind: "project",
      docs: "https://vite.dev/guide/",
      install: `npm create vite@latest my-app -- --template react-ts\ncd my-app\n${ADD}`,
      steps: ["`draw-chart.ts` brings FusionCharts in with `import()`, so Vite keeps it out of your first bundle.", "The slider only changes React state. The chart redraws from its new data."],
      files: ["src/App.tsx", "src/chart/draw-chart.ts"],
    },
    {
      slug: "react-router",
      name: "React Router",
      line: "A loader for each route feeds its chart",
      kind: "project",
      docs: "https://reactrouter.com/start/framework/data-loading",
      install: `npx create-react-router@latest my-app\ncd my-app\n${ADD}`,
      steps: ["The `loader` runs on the server, so the browser receives one country and not the whole file.", "Each country has its own address, and the back button returns to the chart before."],
      files: ["app/country.tsx", "app/routes.ts"],
    },
    {
      slug: "tanstack-start",
      name: "TanStack Start",
      line: "The address picks the data, with types",
      kind: "project",
      docs: "https://tanstack.com/start/latest/docs/framework/react/overview",
      install: `npx @tanstack/cli@latest create my-app\ncd my-app\n${ADD}`,
      steps: ["`validateSearch` turns the address into a country that exists in the data.", "The loader takes that country, and TypeScript checks every link to it."],
      files: ["src/routes/index.tsx", "src/router.tsx"],
    },
  ],
};
