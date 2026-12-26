/**
 * How each example project becomes the demo on its page: the command that builds it into static files, and the folder
 * they land in.
 *
 * - `packs` names what a demo draws with, when that is not the common charts alone.
 * - `content` finds the part of the page with the height of the demo, when that is not its <main>.
 * - `heights` is for an app that fills whatever frame it gets, so it has no height of its own.
 * - `inside` finds the frame where such an app shows the charts. Only `iframe.html`, the page in it, loads FusionCharts.
 * - `files` changes or adds files in the copy that is built: a function for each, from the text it has to the one it gets.
 *   A framework with a server gets told to write plain files here, and where they will be. A function that gives `null`
 *   takes the file out.
 * - `libraryFirst` holds the page back until FusionCharts is there, for apps that start before the page is complete.
 * - `theme: "own"` leaves the page's light or dark class to the demo.
 * - `start` is the page to open, when that is not the first one.
 * - `warns` is a warning the framework's own code gives, which the check lets pass.
 * - `ships` names the packages in a demo that comes without source maps, for its `licenses.txt`.
 * - `server` runs the project's own server and saves what it answers, as `demo-server.mjs` describes.
 */
const VITE = { build: "vite build --base ./ --sourcemap hidden", out: "dist" };

/** Every number from one to another, each made into something. */
const each = (from, to, make, step = 1) => Array.from({ length: (to - from) / step + 1 }, (_, i) => make(from + i * step));

/** The address of a demo whose framework has to know it. */
const at = (slug) => `/integrations/live/${slug}`;

const NEXT = (slug) => ({ files: { "next.config.ts": () => `export default { output: "export", basePath: "${at(slug)}", productionBrowserSourceMaps: true };` }, build: "next build", out: "out" });

/** A page on Vite with a server beside it, which `start` runs on the port it is given. */
const API = (server) => ({ build: "vite build --config web/vite.config.ts --base ./ --sourcemap hidden", out: "web/dist", server: { start: "node server/main.ts", ...server } });

/** A .NET project runs as it would on a live site. Its development server adds scripts of its own to a page. */
const DOTNET = (pages) => ({ prepare: "dotnet publish -c Release -o published", start: "cd published && dotnet Solar.dll --urls http://127.0.0.1:$PORT", pages });

/** One question to a tRPC server, in the address its client would use. */
const trpc = (name, input) => `/api/trpc/${name}?batch=1&input=${encodeURIComponent(JSON.stringify(input ? { 0: input } : {}))}`;

/** The AI SDK demo asks no model. It has the answers to its sample questions, and says so when asked another one. */
const SAMPLES = ["Which country made the most in 2020?", "How much do Germany, Spain and France make together?", "How did solar grow in Spain and Italy since 2018?"];
const ONLY_SAMPLES = "This demo runs no model, so it knows the sample questions only. Run the project with your own key to ask anything.";

export const DEMOS = {
  "ai-sdk": {
    ...NEXT("ai-sdk"),
    files: { ...NEXT("ai-sdk").files, "app/api/chart/route.ts": () => null },
    server: {
      prepare: "MOCK_MODEL=1 next build",
      start: "MOCK_MODEL=1 next start --port $PORT",
      asks: SAMPLES.map((question) => ({ address: "/api/chart", body: { question } })),
      otherwise: [422, { message: ONLY_SAMPLES }],
    },
  },
  angular: { build: "ng build --base-href ./ --source-map", out: "dist/browser" },
  aspnet: { server: DOTNET(["/", "/country/", "/region/"]), out: "saved", libraryFirst: true },
  blazor: { server: { ...DOTNET(["/", "/log/"]), headers: ["blazor-enhanced-nav"] }, out: "saved", packs: ["charts", "powercharts"] },
  django: {
    packs: ["treemap"],
    server: {
      prepare: "uv run python manage.py migrate && uv run python manage.py loaddata solar",
      start: "uv run python manage.py runserver 127.0.0.1:$PORT --noreload",
      pages: ["/", ...each(2019, 2024, (year) => `/${year}/`)],
    },
    out: "saved",
  },
  drizzle: { ...API({ prepare: "pnpm seed", asks: ["Germany", "Spain", "Italy", "Brazil"].map((country) => `/api/steps/${country}`) }), packs: ["powercharts"] },
  duckdb: API({ asks: each(1970, 2010, (year) => `/api/days?since=${year}`, 10) }),
  ember: VITE,
  expo: { files: { "app.json": (text) => text.replace('"expo": {', `"expo": { "experiments": { "baseUrl": "${at("expo")}" },`) }, build: "expo export --platform web --source-maps", out: "dist", content: "div:has(> h1)" },
  hono: API({ asks: each(2014, 2022, (year) => `/api/solar?from=${year}`) }),
  ionic: { ...VITE, packs: ["widgets"], content: ".solar" },
  javascript: { out: ".", packs: ["widgets"] },
  java: {
    packs: ["powercharts"],
    server: { prepare: "./mvnw -q -B package", start: "java -jar target/solar-1.0.0.jar --server.port=$PORT", asks: each(2014, 2024, (year) => `/api/solar?year=${year}`) },
    out: "src/main/resources/static",
  },
  jquery: VITE,
  nestjs: API({ prepare: "nest build", start: "node dist/main.js", asks: each(2014, 2024, (year) => `/api/solar?year=${year}`) }),
  "next-themes": { ...NEXT("next-themes"), theme: "own" },
  nextjs: NEXT("nextjs"),
  nuxt: { files: { "nuxt.config.ts": (text) => text.replace("({", `({ app: { baseURL: "${at("nuxt")}/" }, experimental: { entryImportMap: false }, sourcemap: { client: "hidden" },`) }, build: "nuxt generate", out: ".output/public" },
  php: { packs: ["powercharts"], server: { start: "frankenphp php-server --root public --listen 127.0.0.1:$PORT", pages: ["/", "/2014/", "/2017/", "/2020/"] }, out: "saved" },
  playwright: VITE,
  prisma: API({ prepare: "pnpm seed", asks: each(2014, 2020, (year) => `/api/regions?since=${year}`) }),
  rails: { server: { prepare: "bundle install && bin/rails db:prepare", start: "bin/rails server -b 127.0.0.1 -p $PORT", pages: ["/", "/by/output/", "/by/growth/"] }, out: "saved" },
  react: VITE,
  "react-native": { build: "expo export --platform web --source-maps", out: "dist", content: "div:has(> h1)" },
  "react-router": {
    files: {
      // Without a server, the build runs the loader for every country and saves what it returns. The first address only
      // sends readers on to a country, which takes a server.
      "app/home.ts": () => "export default () => null;",
      "react-router.config.ts": () => `import { SOLAR } from "./app/solar";
export default { ssr: false, prerender: SOLAR.map(({ name }) => \`/countries/\${name}\`), basename: "${at("react-router")}/" };`,
      "vite.config.ts": (text) => text.replace("({", `({ base: "${at("react-router")}/", build: { sourcemap: "hidden" },`),
    },
    build: `react-router build && mkdir saved && cp -R build/client/assets build/client${at("react-router")}/. saved`,
    out: "saved",
    start: "countries/Spain/index.html",
  },
  solidjs: VITE,
  sqlalchemy: API({ prepare: "pnpm seed", start: "uv run uvicorn app.main:app --port $PORT", asks: each(2018, 2023, (year) => `/api/growth?since=${year}`) }),
  storybook: {
    build: "storybook build",
    out: "storybook-static",
    theme: "own",
    heights: { phone: 640, wide: 820 },
    inside: "#storybook-preview-iframe",
    warns: /position-visibility/,
    ships: ["storybook", "@storybook/react", "@storybook/react-vite", "@storybook/addon-themes", "react", "react-dom", "scheduler"],
  },
  svelte: VITE,
  sveltekit: {
    files: { "src/routes/+layout.ts": () => "export const prerender = true;\nexport const ssr = false;" },
    libraryFirst: true,
    build: "vite build --sourcemap hidden && mkdir saved && cp -R build/client/. build/prerendered/. saved",
    out: "saved",
  },
  "tanstack-start": {
    files: { "vite.config.ts": (text) => text.replace("({ plugins: [tanstackStart()", `({ base: "${at("tanstack-start")}/", plugins: [tanstackStart({ prerender: { enabled: true, crawlLinks: false, autoStaticPathsDiscovery: false }, pages: [{ path: "/?country=China", prerender: { enabled: true, outputPath: "/index.html" } }] })`) },
    libraryFirst: true,
    build: "vite build --sourcemap hidden",
    out: "dist/client",
    start: "index.html?country=China",
  },
  trpc: API({ asks: [trpc("years"), ...each(2014, 2024, (before) => each(2014, 2024, (after) => trpc("compare", { before, after }))).flat()] }),
  typeorm: { ...API({ prepare: "pnpm seed", start: "tsx server/main.ts", asks: each(2014, 2020, (year) => `/api/heat?since=${year}`) }), packs: ["powercharts"] },
  vite: VITE,
  vue: VITE,
};
