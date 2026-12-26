/**
 * Builds the demos that run on the Integrations pages, from the example projects in `starters/`.
 *
 *   pnpm gen:integration-demos              every demo whose sources changed since its last build
 *   pnpm gen:integration-demos vue svelte   these, whether or not they changed
 *   pnpm gen:integration-demos all          all of them, after a change to this script
 *
 * Each project is copied to a temporary folder, installed from its lockfile and built as its framework builds it. The
 * result goes to `public/integrations/live/<slug>/`, with four changes that the page needs and the project does not:
 * - FusionCharts comes from the one copy that all the demos share, so it is in no build;
 * - inline scripts move to files, as the site's security policy allows no others;
 * - `frame.js` runs first, for the card's theme and the frame's height;
 * - a page that asks a server gets the answers that the project's own server gave while this script ran it.
 * Beside each demo goes `licenses.txt`, with the licenses of the software that is in it.
 *
 * The script then opens each demo in a browser, and stops if a chart doesn't draw or the page logs an error. It writes
 * `src/lib/integrations/live.json`, where a unit test finds builds that are older than their sources.
 *
 * It needs pnpm, and Node 24.15 or newer for Angular. The Python projects need uv. PHP needs FrankenPHP and Java a JDK,
 * Rails needs Ruby, and ASP.NET and Blazor need the .NET SDK.
 */
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, renameSync, rmSync, statSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { basename, dirname, extname, join, relative, resolve } from "node:path";
import { chromium } from "@playwright/test";
import { LIBRARY_NAMES, libraryCode } from "../src/lib/integrations/live-library.ts";
import { saveFromServer } from "./lib/demo-server.mjs";
import { demoLicenses } from "./lib/demo-licenses.mjs";
import { DEMOS } from "./lib/integration-demos.mjs";
import { LEFTOVERS, starterHash } from "./lib/starter-hash.mjs";

const ROOT = resolve(import.meta.dirname, "..");
const LIVE = join(ROOT, "public/integrations/live");
const MANIFEST = join(ROOT, "src/lib/integrations/live.json");
const PORT = 4391;

const manifest = JSON.parse(readFileSync(MANIFEST, "utf8"));
const asked = process.argv[2] === "all" ? Object.keys(DEMOS) : process.argv.slice(2);
for (const slug of asked) if (!DEMOS[slug]) throw new Error(`No demo called "${slug}" in scripts/lib/integration-demos.mjs`);
const changed = Object.keys(DEMOS).filter((slug) => manifest[slug]?.sources !== starterHash(join(ROOT, "starters", slug)));
const slugs = asked.length > 0 ? asked : changed;

const env = { ...process.env, CI: "1", EXPO_NO_TELEMETRY: "1", NEXT_TELEMETRY_DISABLED: "1", NUXT_TELEMETRY_DISABLED: "1", STORYBOOK_DISABLE_TELEMETRY: "1", NG_CLI_ANALYTICS: "false" };
const within = (folder) => ({ ...env, PATH: `${join(folder, "node_modules/.bin")}:${env.PATH}` });
const run = (folder, command) => {
  try {
    execFileSync("sh", ["-c", command], { cwd: folder, env: within(folder), stdio: "pipe", maxBuffer: 1e8 });
  } catch (error) {
    throw new Error(`"${command}" failed:\n${String(error.stdout).slice(-3000)}\n${String(error.stderr).slice(-3000)}`);
  }
};

/** Puts a stand-in where the project installed FusionCharts. It hands over the copy that `page()` loads before the app. */
function shareLibrary(folder) {
  const store = join(folder, "node_modules/.pnpm");
  for (const name of readdirSync(store).filter((entry) => /^fusioncharts@/.test(entry))) {
    const target = join(store, name, "node_modules/fusioncharts");
    const { version } = JSON.parse(readFileSync(join(target, "package.json"), "utf8"));
    const modules = readdirSync(target).filter((file) => /^fusioncharts\.\w+\.js$/.test(file));
    rmSync(target, { recursive: true });
    mkdirSync(join(target, "themes"), { recursive: true });
    const types = "declare const module: any;\nexport default module;\n";
    writeFileSync(join(target, "package.json"), JSON.stringify({ name: "fusioncharts", version, main: "fusioncharts.js", types: "fusioncharts.d.ts" }));
    writeFileSync(join(target, "fusioncharts.js"), "module.exports = globalThis.FusionCharts;\n");
    writeFileSync(join(target, "fusioncharts.d.ts"), types);
    // The shared copy has its modules already, so adding one again does nothing.
    for (const file of [...modules, "themes/fusioncharts.theme.fusion.js"]) {
      writeFileSync(join(target, file), "module.exports = function () {};\n");
      writeFileSync(join(target, file.replace(/\.js$/, ".d.ts")), types);
    }
  }
}

/** Readies one built page: shared scripts first, and every inline script in a file of its own. Search engines list the page around it. */
function page(file, out, demo) {
  const root = relative(dirname(file), out) || ".";
  const source = readFileSync(file, "utf8");
  // With a <base>, every address in the page starts from there.
  const based = /<base href="\/"/.test(source);
  const up = based ? "." : root;
  const moved = (attributes, code) => {
    const name = `inline-${createHash("sha256").update(code).digest("hex").slice(0, 10)}.js`;
    writeFileSync(join(out, name), code);
    return `<script${attributes} src="${up}/${name}"></script>`;
  };
  const html = source
    // A framework can write an empty address without its quotes.
    .replace(/(<a\b[^>]*?\shref)(?=[\s>])/g, '$1=""')
    // An address from the root of a site of its own becomes one from this page.
    .replace(based ? /(<(?:script|link|a)\b[^>]*?\s(?:src|href)=")()([^":]*)(?=")/g : /(<(?:script|link|a)\b[^>]*?\s(?:src|href)=")(\/)(?!\/)([^"]*)/g, (tag, start, slash, path) => {
      const name = [path, join(path, "index.html")].find((at) => existsSync(join(out, at)) && statSync(join(out, at)).isFile());
      return name ? `${start}${up}/${name}` : tag;
    })
    // The scripts below go first in the page, and the base has to come before them.
    .replace(/\s*<base href="\/"[^>]*>/, "")
    // A page without a build step takes FusionCharts from its CDN.
    .replace(/\s*<script src="https:\/\/cdn\.fusioncharts\.com\/[^>]*><\/script>/g, "")
    .replace(/<script((?:\s(?!src=)[\w:-]+(?:="[^"]*")?)*)\s*>([\s\S]*?)<\/script>/g, (tag, attributes, code) => (/type="(application|text)\/(json|ld\+json)"/.test(attributes) || !code.trim() ? tag : moved(attributes, code)))
    // The library loads with `defer`, so the page shows first. An app that loads with `async` could overtake it.
    .replace(/(<script\b[^>]*?)\sasync(?:="[^"]*")?/g, demo.libraryFirst ? "$&" : "$1 defer");
  const library = (demo.inside && !file.endsWith("iframe.html") ? [] : ["fusioncharts", ...(demo.packs ?? ["charts"]), "theme"]).map((name) => `<script${demo.libraryFirst ? "" : " defer"} src="${up}/../fusioncharts/${name}.js"></script>`).join("");
  writeFileSync(file, html.replace(/<head[^>]*>/, (head) => `${head}${based ? `<base href="${root}/">` : ""}<meta name="robots" content="noindex"><script src="${up}/../frame.js"${demo.content || demo.heights ? ` data-content="${demo.content ?? "none"}"` : ""}${demo.theme ? ` data-theme="${demo.theme}"` : ""}></script>${existsSync(join(out, "answers.js")) ? `<script src="${up}/answers.js"></script>` : ""}${library}`));
}

const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".woff2": "font/woff2" };
/** The site's own addresses for the demos, with its security policy, so a demo that works here works there. */
function serve() {
  const policy = readFileSync(join(ROOT, "public/_headers"), "utf8").match(/Content-Security-Policy: (.*)/)[1].replace(" 'unsafe-inline' https:", " https:").replace("; upgrade-insecure-requests", "");
  const library = new Map(LIBRARY_NAMES.map((name) => [`/integrations/live/fusioncharts/${name}.js`, libraryCode(name)]));
  return createServer((request, response) => {
    const { pathname, searchParams } = new URL(request.url, "http://localhost");
    const path = join(ROOT, "public", decodeURIComponent(pathname));
    if (pathname === "/frame") {
      response.writeHead(200, { "Content-Type": TYPES[".html"] });
      return response.end(`<!doctype html><body style="margin:0"><div data-theme="light"><iframe src="${searchParams.get("src")}" style="display:block;border:0;width:100%;height:${searchParams.get("height")}px"></iframe></div>`);
    }
    const found = library.get(pathname) ?? (existsSync(path) && statSync(path).isFile() ? readFileSync(path) : undefined);
    if (found === undefined) return response.writeHead(404).end();
    response.writeHead(200, { "Content-Type": TYPES[extname(path)] ?? "application/octet-stream", "Content-Security-Policy": policy });
    response.end(found);
  }).listen(PORT);
}

/** Opens a demo in a frame at two widths. It must draw a chart, log nothing and fit its frame. */
async function check(browser, slug, { start = "index.html", heights: given, inside, warns }) {
  const heights = {};
  for (const [name, width] of [["phone", 358], ["wide", 940]]) {
    const tab = await browser.newPage({ viewport: { width, height: 900 } });
    const problems = [];
    tab.on("console", (message) => ["error", "warning"].includes(message.type()) && !warns?.test(message.text()) && problems.push(message.text()));
    tab.on("pageerror", (error) => problems.push(String(error)));
    tab.on("response", (response) => response.status() >= 400 && problems.push(`${response.status()} ${response.url()}`));
    await tab.goto(`http://localhost:${PORT}/frame?src=${encodeURIComponent(`/integrations/live/${slug}/${start}`)}&height=${given?.[name] ?? 300}`);
    const demo = inside ? tab.frameLocator("iframe").frameLocator(inside) : tab.frameLocator("iframe");
    await demo.locator(".fusioncharts-container svg, .fusioncharts-container canvas").first().waitFor({ timeout: 20000 }).catch(() => problems.push("No chart was drawn"));
    await tab.waitForTimeout(1500);
    // FusionCharts draws a message where a chart has no data, or a type it doesn't know.
    for (const text of await demo.locator(".fusioncharts-container").allInnerTexts()) if (/No data to display|Invalid data|not supported|Error in loading/i.test(text)) problems.push(`A chart says: ${text.trim().slice(0, 80)}`);
    const [over, height] = await tab.evaluate(() => {
      const frame = document.querySelector("iframe");
      const { scrollWidth, clientWidth, scrollHeight, clientHeight } = frame.contentDocument.documentElement;
      return [Math.max(scrollWidth - clientWidth, scrollHeight - clientHeight), Math.round(frame.getBoundingClientRect().height)];
    });
    if (over > 0) problems.push(`The ${name} page is ${over}px larger than its frame`);
    if (process.env.PICTURES) for (const theme of ["light", "dark"]) {
      await tab.evaluate((value) => (document.querySelector("[data-theme]").dataset.theme = value), theme);
      await tab.waitForTimeout(1500);
      await tab.locator("iframe").screenshot({ path: join(process.env.PICTURES, `${slug}-${name}-${theme}.png`) });
    }
    if (problems.length > 0) throw new Error(`${slug} on a ${name} page:\n${[...new Set(problems)].join("\n")}`);
    heights[name] = height;
    await tab.close();
  }
  return heights;
}

/** What a build writes for a server, or for a page that the demo has not got. */
const UNUSED = /\.(map|gz|br)$|(^|\/)(_headers|project\.json|\.nojekyll|404\.html|_not-found.*|__next\..*\.txt|index\.txt|README\.md)$/;

const sizeOf = (folder) => readdirSync(folder, { recursive: true, withFileTypes: true }).filter((entry) => entry.isFile()).reduce((sum, entry) => sum + statSync(join(entry.parentPath, entry.name)).size, 0);

const server = serve();
const browser = await chromium.launch();
let failed = false;
for (const slug of slugs) {
  const demo = DEMOS[slug];
  const source = join(ROOT, "starters", slug);
  const work = realpathSync(mkdtempSync(join(tmpdir(), `demo-${slug}-`)));
  try {
    cpSync(source, work, { recursive: true, filter: (from) => !LEFTOVERS.test(relative(source, from)) });
    const installs = existsSync(join(work, "package.json"));
    if (installs) run(work, "pnpm install --frozen-lockfile");
    if (demo.server) await saveFromServer(work, demo.server, within(work), run);
    if (installs) shareLibrary(work);
    for (const [name, change] of Object.entries(demo.files ?? {})) {
      const file = join(work, name);
      const before = existsSync(file) ? readFileSync(file, "utf8") : "";
      const after = change(before);
      if (after === before) throw new Error(`${name} has changed, so the demo's edit to it no longer fits`);
      if (after === null) rmSync(file);
      else writeFileSync(file, after);
    }
    if (demo.build) run(work, demo.build);
    const out = join(LIVE, slug);
    rmSync(out, { recursive: true, force: true });
    cpSync(join(work, demo.out), out, { recursive: true, filter: (from) => !UNUSED.test(from) });
    if (installs) writeFileSync(join(out, "licenses.txt"), demoLicenses(work, join(work, demo.out), demo.ships));
    // A framework that is on no package registry for JavaScript has its licenses in a file here.
    const notices = join(import.meta.dirname, "lib/demo-notices", `${slug}.txt`);
    if (existsSync(notices)) cpSync(notices, join(out, "licenses.txt"));
    // The source maps stay behind, so no file may ask for one.
    for (const name of readdirSync(out, { recursive: true, encoding: "utf8" }).filter((file) => /\.(m?js|css)$/.test(file))) {
      const text = readFileSync(join(out, name), "utf8");
      const bare = text.replace(/\n?(\/\/# sourceMappingURL=\S+|\/\*# sourceMappingURL=[^*]+\*\/)(?=\s*(\/\/# debugId=\S+\s*)?$)/, "");
      if (bare !== text) writeFileSync(join(out, name), bare);
    }
    // A page called "United States" is saved under its address, and servers look for its name.
    for (const name of readdirSync(out, { recursive: true, encoding: "utf8" }).filter((path) => basename(path).includes("%")).sort().reverse()) renameSync(join(out, name), join(out, dirname(name), decodeURIComponent(basename(name))));
    if (existsSync(join(work, "answers.js"))) cpSync(join(work, "answers.js"), join(out, "answers.js"));
    for (const name of readdirSync(out, { recursive: true, encoding: "utf8" })) if (name.endsWith(".html")) page(join(out, name), out, demo);
    manifest[slug] = { sources: starterHash(source), ...(demo.start && { start: demo.start }), heights: await check(browser, slug, demo) };
    writeFileSync(MANIFEST, `${JSON.stringify(Object.fromEntries(Object.entries(manifest).sort(([a], [b]) => a.localeCompare(b))), null, 2)}\n`);
    console.log(`${slug}: ${Math.round(sizeOf(out) / 1024)} KB, ${manifest[slug].heights.wide}px high`);
  } catch (error) {
    failed = true;
    console.error(`${slug} FAILED\n${error.message}`);
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
}
await browser.close();
server.close();
if (slugs.length === 0) console.log("Every demo is up to date.");
process.exitCode = failed ? 1 : 0;
