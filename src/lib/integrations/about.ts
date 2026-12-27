import type { About } from "@/lib/about";

/** The text under each integration's demo, by slug: what the tool is, what it gives the users of a chart, and where it works best. */
const TEXTS: Record<string, About> = {
  tailwind: {
    what: "Tailwind CSS is a styling framework that defines a design with short class names in the markup. Tailwind CSS allows a team to share one palette and one scale of sizes without separate style sheets.",
    gain: "Thanks to the integration with FusionCharts, users can read charts in the design of the page because the card classes set their colors and font. A new class changes the chart as well.",
    bestFor: [
      "Software products: usage charts that match the rest of the interface",
      "Design agencies: one chart component in the brand colors of each client",
      "E-commerce: a campaign page with a separate look for each season",
      "Startups: an internal dashboard without a custom style sheet",
    ],
  },
  "shadcn-ui": {
    what: "shadcn/ui is a collection of React components that developers copy into their own code base. shadcn/ui allows a team to change every line of a card or button because no code is hidden in a package.",
    gain: "Thanks to the integration with FusionCharts, users can read gauges and heat maps inside familiar cards because charts and cards share the same color variables. Light and dark themes need no extra code.",
    bestFor: [
      "Energy: a card with the output history beside a card with a growth gauge",
      "Human resources: a heat map of absences in an administration panel",
      "Finance: an account overview with a gauge for the used budget",
      "Software: an analytics page where the team owns the code of every card",
    ],
  },
  mui: {
    what: "MUI is a React component library that follows Material Design. MUI allows a team to define the brand colors once in a theme that every component follows.",
    gain: "Thanks to the integration with FusionCharts, users can work with forms and charts in one style because the MUI theme supplies the chart palette. A new brand color changes the columns as well.",
    bestFor: [
      "Banking: customer portals with charts in the colors of the bank",
      "Insurance: claims applications that combine long forms with charts",
      "Healthcare: administration screens where an MUI slider sets the period of a chart",
      "Software vendors: one product that is sold under several brands",
    ],
  },
  motion: {
    what: "Motion is an animation library for React. Motion allows one element to change into another, so a small card can expand into a full panel.",
    gain: "Thanks to the integration with FusionCharts, users can expand a small tile into a detailed chart in place because both sizes draw the same data. The tile shows a plain line, and the panel adds axes and tooltips.",
    bestFor: [
      "Investment: a watchlist where each tile expands into the price history",
      "Retail: store tiles that open the sales of one branch",
      "Executive reporting: a page of key figures that open in place for detail",
      "Telecommunications: region tiles that expand into network traffic by hour",
    ],
  },
  "next-themes": {
    what: "next-themes is a library that adds light and dark themes to a React application. next-themes allows a site to follow the system setting of each reader and to store an individual choice.",
    gain: "Thanks to the integration with FusionCharts, users can switch the theme and keep the same chart because its background and text change with the page. The chart component contains no theme code.",
    bestFor: [
      "Operations: monitoring pages for control rooms with low light",
      "Publishing: articles with charts that follow the theme of the reader",
      "Developer tools: usage dashboards with a dark theme by default",
      "Healthcare: ward statistics for day and night shifts",
    ],
  },
  tanstack: {
    what: "TanStack is a family of libraries for data in web applications. TanStack Query allows a page to load data once and keep it available. TanStack Table sorts the rows and leaves the HTML to the developer.",
    gain: "Thanks to the integration with FusionCharts, users can sort a table and see the chart in the same order because both read the same rows. A return to a country that is already loaded is instant.",
    bestFor: [
      "Sales: a sortable list of accounts with a chart in the same order",
      "Energy: output by year, with the exact figures in a table beside the chart",
      "Logistics: delivery times that stay loaded while a planner compares routes",
      "Procurement: suppliers that a buyer sorts by price or by volume",
    ],
  },
  axios: {
    what: "Axios is an HTTP client for the browser and Node.js. Axios allows a developer to set addresses and time limits in one place and to handle every failed request in the same way.",
    gain: "Thanks to the integration with FusionCharts, users can move between data sets without interruption because the last chart stays in place when a request fails. A plain message states the problem.",
    bestFor: [
      "Field services: charts that stay readable on an unreliable connection",
      "Financial services: dashboards that load data from several internal APIs",
      "Travel: price charts that cancel the previous request when the route changes",
      "Public sector: pages that explain when an open data service is unavailable",
    ],
  },
  nestjs: {
    what: "NestJS is a Node.js framework for server applications in TypeScript. NestJS allows a large team to keep a growing server organized because every feature has its own module.",
    gain: "Thanks to the integration with FusionCharts, users can explore the figures of an internal service because the back end sends plain rows to the chart. The Pareto chart calculates the cumulative share itself.",
    bestFor: [
      "Manufacturing: a Pareto chart of defects by cause from a quality system",
      "Banking: internal reports from a service that validates every request",
      "Retail: product lines ranked by revenue from an order database",
      "Telecommunications: a large back end with a separate module for each report",
    ],
  },
  zustand: {
    what: "Zustand is a small state library for React. Zustand allows any part of a page to read and change shared values without passing them through every component.",
    gain: "Thanks to the integration with FusionCharts, users can filter the whole dashboard by selecting one bar because every chart reads and updates the same store. The charts themselves serve as the filters.",
    bestFor: [
      "Sales: a regional dashboard where a selected bar filters every other chart",
      "Quality management: defects by plant and month in four linked views",
      "Marketing: campaign results that analysts filter without a separate form",
      "Human resources: headcount by department with the history of the selected one",
    ],
  },
  "redux-toolkit": {
    what: "Redux Toolkit is the official toolset for Redux, a state library for large React applications. Redux Toolkit allows a team to follow every change by name in Redux DevTools.",
    gain: "Thanks to the integration with FusionCharts, users can filter a page with its charts because each click becomes an action in the Redux store. A support team can review the actions that led to a reported problem.",
    bestFor: [
      "Banking: risk dashboards where a team must trace every filter change",
      "Insurance: claims analysis in an application that already uses Redux",
      "Healthcare: patient flow charts in a product with a long support period",
      "Logistics: a control page where many charts share one selection",
    ],
  },
  "react-hook-form": {
    what: "React Hook Form is a form library for React, and Zod is a library that validates values. Together, the two libraries allow a form to explain an error in plain words before any data is sent.",
    gain: "Thanks to the integration with FusionCharts, users can change one number and see the result at once because every valid value reaches the chart. An invalid value leaves the last valid chart on the screen.",
    bestFor: [
      "Banking: a savings calculator that separates deposits from earnings",
      "Insurance: premium estimates that change with each answer",
      "Energy: the payback period of a solar installation",
      "Real estate: mortgage costs at different interest rates",
      "Human resources: pension projections by monthly contribution",
    ],
  },
  nuqs: {
    what: "nuqs is a state library for React that stores values in the address of a page. nuqs allows a component to use each value as ordinary React state, with a type and a default.",
    gain: "Thanks to the integration with FusionCharts, users can share a chart as a link because the whole view is part of the address. Everyone who opens the link sees the same chart.",
    bestFor: [
      "Finance: a filtered report that a colleague opens from a message",
      "Customer support: a link to the exact view a customer sees",
      "Sales: a saved view for each region",
      "Journalism: a chart that opens on the figures an article quotes",
    ],
  },
  "dnd-kit": {
    what: "dnd-kit is a drag-and-drop toolkit for React. dnd-kit allows users to reorder a page with a mouse or a finger. The toolkit also supports the keyboard and screen readers.",
    gain: "Thanks to the integration with FusionCharts, users can arrange a dashboard by their own priorities because every chart fills the tile that holds it. Tooltips and clicks continue to work because only the handle starts a drag.",
    bestFor: [
      "Operations: a shift dashboard with the most urgent charts first",
      "Finance: a portfolio page that each analyst arranges differently",
      "Software vendors: customer dashboards with a personal order of tiles",
      "Public sector: dashboards that must be operable from the keyboard",
    ],
  },
  "resizable-panels": {
    what: "The react-resizable-panels library divides a React page into panels with movable dividers. The library allows users to change the layout with a pointer or with the arrow keys.",
    gain: "Thanks to the integration with FusionCharts, users can give more space to the chart under review because each chart redraws to fit its panel. The text remains sharp at every size.",
    bestFor: [
      "Trading: price and volume charts with an adjustable divider between them",
      "Engineering: sensor readings in panels sized for a wide monitor",
      "Data analysis: a workspace with a ranking above two detail charts",
      "Network operations: a traffic chart that fills most of the screen during an incident",
    ],
  },
  nextjs: {
    what: "Next.js is a React framework that builds pages on the server. Next.js allows visitors and search engines to receive finished text at once, while only the interactive parts run in the browser.",
    gain: "Thanks to the integration with FusionCharts, users can read the page and its figures before the chart appears because the server sends them first. The chart library loads only in the browser.",
    bestFor: [
      "Publishing: data articles that search engines index together with their figures",
      "E-commerce: public pages with the price history of a product",
      "Government: statistics pages with key figures in the text and in a chart",
      "Software: a pricing page with one interactive chart among static content",
    ],
  },
  vite: {
    what: "Vite is a build tool for web projects. Vite allows developers to see each edit in the browser at once. Vite also splits the finished code into smaller files.",
    gain: "Thanks to the integration with FusionCharts, users can start to read while the chart is still loading because the chart library is in separate files. The application loads only the parts of the library that it uses.",
    bestFor: [
      "Startups: the first dashboard of a single-page application",
      "Internal tools: a reporting page where the controls appear before the chart",
      "Mobile commerce: sales pages for visitors on slow connections",
      "Software teams: a chart prototype that changes several times a day",
    ],
  },
  "react-router": {
    what: "React Router is a widely used routing library for React applications. React Router allows each address to load its own data before the page appears.",
    gain: "Thanks to the integration with FusionCharts, users can link directly to the chart of one country because every country has its own address. The back button returns to the previous chart.",
    bestFor: [
      "Real estate: a page with price trends for each city",
      "Retail: the sales history of every store under its own address",
      "Sports: a statistics page for each team in a league",
      "Education: results by school on pages that parents can bookmark",
    ],
  },
  "tanstack-start": {
    what: "TanStack Start is a full-stack framework for React. TanStack Start allows TypeScript to check every route and link, so an error appears in the editor first.",
    gain: "Thanks to the integration with FusionCharts, users can rely on a shared link because the page checks each address against the data before it loads. The title and the chart always show the same country.",
    bestFor: [
      "Statistics offices: country pages that still open when an address contains an error",
      "Software products: reports with many links between charts",
      "Travel: destination pages with prices by month",
      "Research: data portals where every citation links to a valid chart",
    ],
  },
  javascript: {
    what: "Plain JavaScript is the programming language that every browser runs. JavaScript allows a developer to build an interactive page without a framework or a build step.",
    gain: "Thanks to the integration with FusionCharts, users can explore animated charts on a basic page because a few script tags and one element are sufficient. The legend and the tooltips are included.",
    bestFor: [
      "Education: teaching material that consists of a few plain files",
      "Nonprofits: an annual report on a static website",
      "Manufacturing: a status page on a machine controller",
      "Content management: a chart in a page template without a build process",
    ],
  },
  angular: {
    what: "Angular is a complete framework for web applications, developed by Google. Angular allows a large team to work in the same way across a product because routing and forms are built in.",
    gain: "Thanks to the integration with FusionCharts, users can select a year and update the whole page because one Angular signal supplies both chart and text. A click on a slice arrives as an ordinary Angular output.",
    bestFor: [
      "Banking: large internal applications that several teams maintain",
      "Government: case management portals with statistics by year",
      "Telecommunications: customer shares by tariff in an operations portal",
      "Healthcare: hospital administration systems with many forms and reports",
    ],
  },
  react: {
    what: "React is a library for building interfaces from components. React allows developers to describe a page for each state, and then updates the page when the state changes.",
    gain: "Thanks to the integration with FusionCharts, users can change columns into a pie with one click because the chart type is an ordinary prop. The official component redraws the chart from the same data.",
    bestFor: [
      "Software products: dashboards where each customer selects a chart type",
      "Marketing: campaign results as columns for comparison or as a pie for shares",
      "E-commerce: a seller portal with one chart component on every page",
      "Media: audience figures in an editorial application",
    ],
  },
  "react-native": {
    what: "React Native is a framework for building iOS and Android applications with React. React Native allows one team to deliver native screens for both platforms from a single project.",
    gain: "Thanks to the integration with FusionCharts, users can rotate a pie with a finger while offline because the chart library is part of the application. The same chart also runs on the web.",
    bestFor: [
      "Field services: job statistics on a phone in areas without a signal",
      "Fitness: training time by activity in a mobile application",
      "Personal finance: spending by category on iOS and Android",
      "Agriculture: harvest shares by crop for staff in the field",
    ],
  },
  vue: {
    what: "Vue is a web framework with templates that are based on HTML. Vue allows developers to connect a control to a value with `v-model`. The page then updates automatically.",
    gain: "Thanks to the integration with FusionCharts, users can add a country to the line chart because Vue redraws only what depends on the selection. The official plugin provides the chart as a tag in the template.",
    bestFor: [
      "Economics: inflation in the countries that a reader selects",
      "E-commerce: sales lines for a chosen set of product groups",
      "Environmental monitoring: temperature at stations that users add or remove",
      "Education: exam results of selected schools over ten years",
    ],
  },
  jquery: {
    what: "jQuery is a small library that finds elements of a page and responds to events. jQuery still runs on a large share of the web and allows older sites to grow without a rewrite.",
    gain: "Thanks to the integration with FusionCharts, users can compare two countries on a long-established website because the official plugin adds a chart in one line. Each country keeps its color in every pair.",
    bestFor: [
      "Universities: enrollment in two faculties on an established website",
      "Municipalities: budget pages in an older content management system",
      "Wholesale: sales by product line in a legacy ordering portal",
      "Publishing: two election results compared in an existing site theme",
    ],
  },
  ember: {
    what: "Ember is a web framework with strong conventions. Ember allows a new team member to become productive quickly because every application has the same structure.",
    gain: "Thanks to the integration with FusionCharts, users can select a year and compare growth by country because Ember tracks the values that the chart reads. The bars are sorted again without additional code.",
    bestFor: [
      "Energy: countries ranked by growth since a selected year",
      "Recruitment: hiring statistics in a platform with a long life cycle",
      "Customer support: ticket volumes by team in an established help desk",
      "Investment: funds ranked by performance since a selected date",
    ],
  },
  svelte: {
    what: "Svelte is a framework that compiles components into small files of plain JavaScript. Svelte allows developers to keep state in ordinary variables because the compiler determines what to update.",
    gain: "Thanks to the integration with FusionCharts, users can switch between totals and shares in one chart because the chart follows its props like any component. Both views use the same rows.",
    bestFor: [
      "Media: small interactive graphics inside an article",
      "Retail: revenue by category in absolute or relative terms",
      "Market research: survey answers as counts or as percentages",
      "Transport: passenger totals and the share of each mode of travel",
    ],
  },
  ionic: {
    what: "Ionic is a toolkit for building mobile applications with web technology. Ionic allows one page to take the appearance of each platform and to reach the app stores through Capacitor.",
    gain: "Thanks to the integration with FusionCharts, users can read the total of each year on a gauge because the needle follows a slider. A single value is suitable for a small screen.",
    bestFor: [
      "Fitness: progress toward a weekly goal on a gauge",
      "Utilities: household consumption in a customer application",
      "Automotive: battery charge in a companion application for a vehicle",
      "Field sales: results of the current quarter against a target",
    ],
  },
  blazor: {
    what: "Blazor is a Microsoft framework for building web pages in C#. Blazor allows .NET developers to write the front end in the same language as the server.",
    gain: "Thanks to the integration with FusionCharts, users can read small and large values together because one click changes the scale to steps of ten. The chart is described in C# like any other component.",
    bestFor: [
      "Epidemiology: case numbers on a linear or a logarithmic scale",
      "Manufacturing: defect counts that differ by several orders of magnitude",
      "Banking: internal reports from a team that works only in C#",
      "Telecommunications: traffic of small and large regions in one chart",
    ],
  },
  php: {
    what: "PHP is a server language that is available on almost every web host. PHP allows a site to calculate the figures before the page is sent.",
    gain: "Thanks to the integration with FusionCharts, users can follow the ranks of eight countries because PHP calculates each rank before the page is sent. The chart shows first place at the top, and the data needs no second request.",
    bestFor: [
      "Sports: league positions after each round",
      "E-commerce: bestseller ranks by month in an existing online shop",
      "Associations: member statistics on shared web hosting",
      "Music: chart positions of a song from week to week",
    ],
  },
  java: {
    what: "Java is a programming language for large business systems, often together with Spring Boot. Java allows a server to describe its data as short records and to return them as JSON.",
    gain: "Thanks to the integration with FusionCharts, users can see a total and its parts together because nested records become the rings of a multi-level pie. A tooltip shows the value of each slice.",
    bestFor: [
      "Asset management: holdings by asset class and fund",
      "Insurance: premiums by line of business and product",
      "Manufacturing: product cost by assembly and part",
      "Public administration: a national budget by ministry and program",
    ],
  },
  aspnet: {
    what: "ASP.NET is a Microsoft framework for websites and services in C#. ASP.NET allows a server to group and total figures in a few lines of code.",
    gain: "Thanks to the integration with FusionCharts, users can compare size and share in one Marimekko chart because the official package creates it from C# data. A wider column represents a year with a higher output.",
    bestFor: [
      "Market analysis: market size and vendor share by segment",
      "Energy: annual output with the share of each region",
      "Pharmaceuticals: sales by therapy area and brand",
      "Retail: revenue by season and department in a .NET intranet",
    ],
  },
  rails: {
    what: "Ruby on Rails is a web framework that prefers convention over configuration. Ruby on Rails allows a small team to build a complete product quickly because most decisions have a default.",
    gain: "Thanks to the integration with FusionCharts, users can compare small charts of all countries side by side because Rails repeats one partial for each row. Eight charts require no more code than one.",
    bestFor: [
      "Marketplaces: a sales trend on the tile of every seller",
      "Property management: occupancy by month for each building",
      "Recruitment: applications by week for every open position",
      "Startups: activity by customer account in an administration area",
    ],
  },
  django: {
    what: "Django is a Python web framework with a built-in database layer and templates. Django allows developers to turn a database table into a finished page with one short function.",
    gain: "Thanks to the integration with FusionCharts, users can see size and growth in one treemap because the view sends its rows together with the page. A separate API is not necessary.",
    bestFor: [
      "Investment: portfolio positions by value, colored by annual return",
      "Research: grant funding by field with its growth as color",
      "Publishing: readership by section in the administration area of a news site",
      "Grocery: product groups by revenue and yearly change",
    ],
  },
  solidjs: {
    what: "SolidJS is a JavaScript framework with components similar to those of React. SolidJS allows a page to remain fast because only the changed parts are updated.",
    gain: "Thanks to the integration with FusionCharts, users can play a race of bars because the chart is created once and then receives each new year. Every country keeps its color throughout.",
    bestFor: [
      "Journalism: an animated ranking of countries over several decades",
      "Sports: the points of each team as a season advances",
      "Broadcasting: vote counts that change during a live program",
      "Education: population growth by continent as an animation",
    ],
  },
  expo: {
    what: "Expo is a framework and a set of tools for React Native applications. Expo allows one project to run on phones and on the web, with web components among the native ones.",
    gain: "Thanks to the integration with FusionCharts, users can tap a column and see the native screen respond because the application receives each tap. Tooltips work in the same way as on the web.",
    bestFor: [
      "Healthcare: blood pressure by day, with the tapped value in large text",
      "Personal finance: monthly spending where a tapped column opens the transactions",
      "Smart homes: energy use by hour on iOS and Android from one project",
      "Startups: a first mobile release from a team of web developers",
    ],
  },
  hono: {
    what: "Hono is a small web framework that runs on Node.js and on edge platforms. Hono allows a page to know the type of every response without generated code.",
    gain: "Thanks to the integration with FusionCharts, users can change the first year of a stacked chart because the server sends only the requested years. An incorrect field name appears as an error in the editor.",
    bestFor: [
      "Media: chart data from a server location close to the reader",
      "Internet of Things: a small service between devices and a status page",
      "E-commerce: order totals by sales channel from an edge function",
      "Telecommunications: stacked traffic by service for a selected period",
    ],
  },
  trpc: {
    what: "tRPC is a library that calls server functions from TypeScript as if they were local. tRPC allows both sides to share one set of types, so a renamed field appears as an error at once.",
    gain: "Thanks to the integration with FusionCharts, users can compare any two years because one typed call returns the rows of both. A pair of years that is already loaded appears at once.",
    bestFor: [
      "Finance: two reporting periods side by side for each cost center",
      "Retail: sales of the current season against an earlier one",
      "Software: product metrics where one repository holds the server and the page",
      "Manufacturing: output by plant before and after a process change",
    ],
  },
  prisma: {
    what: "Prisma is a database toolkit for TypeScript. Prisma allows developers to describe all tables in one schema file. Every query then has complete types.",
    gain: "Thanks to the integration with FusionCharts, users can see each region with its countries because Prisma returns nested rows that fit a stacked chart. The legend takes its names from the same rows.",
    bestFor: [
      "Sales: revenue by region and country from related tables",
      "Education: enrollment by faculty and department",
      "Logistics: shipments by hub and carrier",
      "Subscription services: customers by plan and billing period",
    ],
  },
  drizzle: {
    what: "Drizzle is a TypeScript library for queries that resemble SQL. Drizzle allows developers to leave the calculations to the database and to receive typed results.",
    gain: "Thanks to the integration with FusionCharts, users can see the change in every year because the query returns the differences for a waterfall chart. Each difference is one step, and a decrease appears as a step down.",
    bestFor: [
      "Finance: monthly changes in a cash balance",
      "Energy: annual gains and losses in solar output",
      "Human resources: the net change in headcount by quarter",
      "Subscription services: customers gained or lost each month",
    ],
  },
  typeorm: {
    what: "TypeORM is a library that maps database tables to TypeScript classes. TypeORM allows a project to start with a small database and to move to a larger one later.",
    gain: "Thanks to the integration with FusionCharts, users can identify the best years of every country because one query fills a complete heat map. The color ranges are configurable, and the legend follows them.",
    bestFor: [
      "Hospitality: occupancy by hotel and month",
      "Retail: visitors by store and weekday",
      "Manufacturing: downtime by machine and shift",
      "Agriculture: yields by field as a percentage of the best season",
    ],
  },
  sqlalchemy: {
    what: "SQLAlchemy is a database toolkit for Python, and FastAPI is a framework for building APIs. Together, the two tools allow a data team to publish validated results without leaving Python.",
    gain: "Thanks to the integration with FusionCharts, users can compare size with growth in one chart because each measure has its own axis. One response of the API contains both measures.",
    bestFor: [
      "Data science: results that a Python team publishes for other departments",
      "Economics: gross domestic product and growth rate by country",
      "Banking: loan volume and default rate by customer segment",
      "Public health: case numbers and their rate of change by region",
    ],
  },
  duckdb: {
    what: "DuckDB is an analytics database that runs inside an application. DuckDB allows a program to query large CSV or Parquet files in place, without a separate server.",
    gain: "Thanks to the integration with FusionCharts, users can explore decades of daily readings because DuckDB reduces them to a short result for the chart. A slider selects the first decade, and the page itself remains small.",
    bestFor: [
      "Climate research: daily temperatures averaged by month and decade",
      "Finance: trade records in Parquet files without a data warehouse",
      "Information technology: server logs summarized by hour from plain files",
      "Astronomy: long observation series that are stored as CSV",
    ],
  },
  nuxt: {
    what: "Nuxt is a framework for Vue applications, and Pinia is the official store for Vue. Together, the two tools allow the server to send finished pages and the application to keep a selection.",
    gain: "Thanks to the integration with FusionCharts, users can select a bar and see a second chart change because both charts read the same store. One small component draws both charts.",
    bestFor: [
      "Tourism: arrivals by destination with the trend of the selected one",
      "E-commerce: a category overview linked to monthly orders",
      "Banking: a branch ranking with the history of the selected branch",
      "Publishing: audience by channel on pages that the server prepares",
    ],
  },
  sveltekit: {
    what: "SvelteKit is the framework for complete websites with Svelte. SvelteKit allows each page to load its own data and keeps the code in the browser small.",
    gain: "Thanks to the integration with FusionCharts, users can share the exact year on the screen because the year is part of the page address. One small component covers every chart type.",
    bestFor: [
      "Journalism: results of one election year under a permanent link",
      "Government: annual statistics with an address for each year",
      "Sports: season tables that supporters share",
      "Nonprofits: yearly donation reports on a public website",
    ],
  },
  astro: {
    what: "Astro is a web framework for sites that consist mostly of content. Astro allows a page to send plain HTML and to add JavaScript only where a component needs it.",
    gain: "Thanks to the integration with FusionCharts, users can work with an interactive chart on a page that opens fast because only the chart uses JavaScript. The chart loads when a reader scrolls to it.",
    bestFor: [
      "Documentation: technical guides with an interactive example",
      "Publishing: long articles with a chart near the end",
      "Marketing: product pages with strict loading time targets",
      "Research institutes: reports with mostly text and one interactive chart",
    ],
  },
  "ai-sdk": {
    what: "The Vercel AI SDK is a TypeScript toolkit for applications with language models. The AI SDK allows a team to change the model provider with little code and checks each answer against a schema.",
    gain: "Thanks to the integration with FusionCharts, users can request a chart in plain language because the model only describes the chart as data. Every number comes from the application, so the model cannot invent a figure.",
    bestFor: [
      "Business intelligence: questions about sales without a query language",
      "Energy: comparisons of countries and years from a typed question",
      "Customer support: ticket statistics on request for team leads",
      "Finance: ad hoc charts where every figure must come from the ledger",
    ],
  },
  storybook: {
    what: "Storybook is a tool for building and documenting components outside an application. Storybook allows a team to see every state of a component without opening the product.",
    gain: "Thanks to the integration with FusionCharts, teams can check every state of a chart before a release because Storybook shows each state separately. Each state has its own settings, so a clipped label is found before users see it.",
    bestFor: [
      "Design systems: approved chart types in light and dark themes",
      "Software agencies: chart components that a client reviews before a release",
      "Enterprise software: one chart component shared by several products",
      "Quality assurance: charts at small heights or with long labels",
    ],
  },
  playwright: {
    what: "Playwright is a testing tool that controls real browsers. Playwright allows a team to test a page as a visitor uses it and to compare the result with an earlier image.",
    gain: "Thanks to the integration with FusionCharts, teams can test a chart like any page element because labels are real text and bars are real shapes. Problems appear in a test run and not in production.",
    bestFor: [
      "Banking: regression tests for the charts of regulated reports",
      "E-commerce: a check of the sales dashboard before every deployment",
      "Healthcare: proof that a chart shows the expected values",
      "Software vendors: image comparisons after an update of a dependency",
    ],
  },
  i18next: {
    what: "i18next is a translation library for JavaScript applications. i18next allows users to change the language without a reload and identifies the languages that read from right to left.",
    gain: "Thanks to the integration with FusionCharts, users can read the complete chart in their own language because the number format changes together with the words. In Arabic, the chart also reads from right to left.",
    bestFor: [
      "International organizations: one statistics page in several official languages",
      "Online retail: sales figures in the number format of each market",
      "Travel: booking trends for readers of Arabic or Hebrew",
      "Manufacturing: plant reports for teams in Germany and India",
    ],
  },
};

export const integrationAbout = (slug: string): About => TEXTS[slug];
