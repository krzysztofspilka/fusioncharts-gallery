import type { About } from "@/lib/about";

/** The text under each integration's demo, by slug: why the two work well together, and what each one brings. */
const TEXTS: Record<string, About> = {
  tailwind: {
    subject: "Tailwind CSS",
    pair: "Tailwind keeps your design in class names, and FusionCharts can follow it there. Change a class and the chart takes the new look.",
    brings: "A wide palette that is also there as CSS variables, such as `--color-blue-600`. The same classes set the font.",
    chart: "Every color in a chart is a setting, so the classes on the card can reach all of them. Labels and tooltips match without extra work.",
  },
  "shadcn-ui": {
    subject: "shadcn/ui",
    pair: "shadcn/ui gives you cards and controls that live in your own code. FusionCharts fills them with rich charts, such as gauges and heat maps.",
    brings: "Components you can edit, with colors that come from variables such as `--card`. Light and dark are ready from the start.",
    chart: "The charts read the same variables, so a gauge looks at home beside your buttons. The time-series chart adds zooming by itself.",
  },
  mui: {
    subject: "MUI",
    pair: "MUI holds your brand in one theme object. FusionCharts takes its colors from there, so your charts and your buttons always agree.",
    brings: "Ready components in the Material Design style. One theme sets the palette for all of them, in light and dark.",
    chart: "Your palette becomes the colors of the chart. Switch the brand color and the columns change at once.",
  },
  motion: {
    subject: "Motion",
    pair: "Motion moves the page, and FusionCharts draws on it. A small tile opens into a full chart, so readers never lose their place.",
    brings: "Layout animations that turn one element into another. They also respect readers who ask for less movement.",
    chart: "The same data works at both sizes. It is a bare line in the tile, and a chart with axes and tooltips in the panel.",
  },
  "next-themes": {
    subject: "next-themes",
    pair: "next-themes switches your site between light and dark. The charts notice and switch too, with no extra code on any page.",
    brings: "A theme that follows the reader's system or their own choice, and is remembered. The page opens in the right one from the start.",
    chart: "Its colors are settings, so the background and the text can change on their own. The data stays where it is.",
  },
  tanstack: {
    subject: "TanStack",
    pair: "TanStack handles the data, and FusionCharts shows its shape. The table and the chart read the same rows, so they always agree.",
    brings: "Query loads data once and keeps it ready for the next visit. Table adds sorting, with HTML and styles that stay yours.",
    chart: "The chart takes the table's rows in the order the reader sorted them. Each year keeps its color wherever it lands.",
  },
  axios: {
    subject: "Axios",
    pair: "Axios brings the numbers, and FusionCharts draws them. Set the client up once, and every chart in your app loads its data the same way.",
    brings: "One place for addresses, headers and time limits. It can also change a request on its way out or a reply on its way in.",
    chart: "It takes the reply as plain rows, with no conversion in between. If a request fails, the last chart stays on screen.",
  },
  nestjs: {
    subject: "NestJS",
    pair: "NestJS gives your back end a clear order, and FusionCharts turns its answers into pictures. One app can serve both.",
    brings: "Modules, services and controllers that large teams can find their way in. Checks on what comes in are part of the framework.",
    chart: "The service sends plain rows, and a Pareto chart adds up the shares by itself. That is one less sum to write on the server.",
  },
  zustand: {
    subject: "Zustand",
    pair: "Zustand holds one small pick that the whole page can read. Click any chart, and the others redraw around that country.",
    brings: "Shared state in a few lines, with no provider around your app. Each part of the page reads only what it needs.",
    chart: "Every bar and slice reports its own click. That turns a chart into a filter, with no extra buttons to add.",
  },
  "redux-toolkit": {
    subject: "Redux Toolkit",
    pair: "If your app already runs on Redux, your charts can join in. A click on a chart becomes an action like any other.",
    brings: "One place for shared state, with far less code than plain Redux. Each change has a name, so it is easy to trace in Redux DevTools.",
    chart: "A click hands your code the bar's name and its place, ready to dispatch. Each chart that depends on the change redraws.",
  },
  "react-hook-form": {
    subject: "React Hook Form and Zod",
    pair: "The form asks the questions, and the chart answers at once. Readers can try a number and see what it does to their plan.",
    brings: "React Hook Form tracks the fields without redrawing the whole form. Zod checks each value and says what is wrong in plain words.",
    chart: "Stacked columns split every year into money paid in and money earned. Only a valid plan reaches the chart.",
  },
  nuqs: {
    subject: "nuqs",
    pair: "A good view of a chart is worth sharing. nuqs keeps the reader's choices in the address, so a copied link opens the same chart.",
    brings: "State that lives in the page's address, with a type for each value. Reload the page and the view is still there.",
    chart: "Change one setting and the same data becomes a line or an area. That makes the kind of chart something a link can hold.",
  },
  "dnd-kit": {
    subject: "dnd-kit",
    pair: "Everyone reads a dashboard in their own order. dnd-kit lets readers set it, and each chart keeps working after the move.",
    brings: "Dragging with a mouse or a finger, and full keyboard support. It also announces each move to screen readers.",
    chart: "Each chart fills the tile it is in, so any tile can hold any chart type. Only the handle drags, so tooltips and clicks still work.",
  },
  "resizable-panels": {
    subject: "react-resizable-panels",
    pair: "Readers can give more room to the chart they care about. The charts redraw to fit, so the text stays sharp at every size.",
    brings: "Panels that split a page side by side or one above the other. The dividers also answer to the arrow keys.",
    chart: "Set the height to `100%` and the chart follows its panel. Charts are vector drawings, so nothing blurs.",
  },
  nextjs: {
    subject: "Next.js",
    pair: "Next.js sends the text and the figures first, so the page reads well before any chart loads. FusionCharts then draws in the browser.",
    brings: "Pages built on the server, with quick moves between them. Only the parts you mark run in the browser.",
    chart: "One client component covers every chart in the app. It loads FusionCharts when a chart is on the page and not before.",
  },
  vite: {
    subject: "Vite",
    pair: "Vite makes a page quick to build and quick to open. FusionCharts arrives in files of its own, so the rest of the page does not wait for it.",
    brings: "A dev server that shows each edit at once. For release it splits your code into smaller files.",
    chart: "The library comes in parts, such as common charts and maps. Your app loads only the parts it draws with.",
  },
  "react-router": {
    subject: "React Router",
    pair: "Each route loads the data its chart needs. Readers can share a link to a country, and the back button works between charts.",
    brings: "A loader for each route, which runs before the page shows. Links change the page without a full reload.",
    chart: "It takes the loader's data as it is. When the country changes, the chart on screen redraws with the new numbers.",
  },
  "tanstack-start": {
    subject: "TanStack Start",
    pair: "TanStack Start checks the address before a page opens. The chart only ever gets a country that exists in the data.",
    brings: "Routes and links that TypeScript checks for you. A mistake in a link shows up in your editor and not in front of a reader.",
    chart: "Each address gives the chart one clear set of numbers. The title and the chart always show the same country.",
  },
  nuxt: {
    subject: "Nuxt and Pinia",
    pair: "Nuxt builds the page, and Pinia remembers what the reader picked. Two charts share that pick, so a click on one updates the other.",
    brings: "Nuxt gives a Vue app pages that are ready on the server. Pinia keeps shared state that any component can read.",
    chart: "One Vue component draws every chart type. It sends each click as an event, which goes straight to the store.",
  },
  sveltekit: {
    subject: "SvelteKit",
    pair: "SvelteKit hands each page its data, and one small component turns it into a chart. The year sits in the address, so every view has a link.",
    brings: "A `load` function for each page. Svelte compiles your components, which keeps the code in the browser small.",
    chart: "`Chart.svelte` works for every chart type. Change its props and the chart redraws.",
  },
  astro: {
    subject: "Astro",
    pair: "Astro sends plain HTML and adds JavaScript only where you ask for it. A chart is a good place to ask, since the text around it needs none.",
    brings: "Pages that arrive as finished HTML. Islands add the interactive parts, and each one can wait until it is needed.",
    chart: "One island holds the chart and its buttons. It loads FusionCharts as the reader scrolls to it.",
  },
  "ai-sdk": {
    subject: "Vercel AI SDK",
    pair: "People ask questions in their own words. The model picks a fitting chart, and FusionCharts draws it from your own numbers.",
    brings: "One set of functions for models from many providers. It checks each answer against your schema before your code sees it.",
    chart: "A chart is plain data here, so a model can describe one without writing code. FusionCharts then draws any type your schema allows.",
  },
  storybook: {
    subject: "Storybook",
    pair: "Storybook shows a chart in every state you care about. You find a clipped label or a weak color before your readers do.",
    brings: "A place to work on components outside your app, with controls for their props. The stories also document them for your team.",
    chart: "Its look comes from plain settings, so each state takes a few lines. Change a control and the chart redraws.",
  },
  playwright: {
    subject: "Playwright",
    pair: "A chart is part of the page, so it deserves a test like any other part. Playwright opens it in a real browser and checks what a reader sees.",
    brings: "Tests that run in Chromium and in other major browsers. It can also compare the page with an earlier picture of it.",
    chart: "Labels are real text and bars are real shapes. A test can read them and click them, with no special hooks in your code.",
  },
  i18next: {
    subject: "i18next",
    pair: "i18next translates your words, and FusionCharts formats the numbers to match. Readers get the whole chart in their own language.",
    brings: "Translations that change without a reload. It also knows which languages read from right to left.",
    chart: "Number separators are settings, so each language groups digits its own way. One more setting turns on right-to-left text.",
  },
};

export const integrationAbout = (slug: string): About => TEXTS[slug];
