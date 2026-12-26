/**
 * Makes the halves of the comparison pages' charts that the site can't draw in the reader's browser itself, from the
 * code those pages show in `src/lib/comparisons/code/`.
 *
 *   pnpm gen:comparison-demos               every one whose code changed since it was last made
 *   pnpm gen:comparison-demos matplotlib    this one, whether or not it changed
 *
 * - Matplotlib and QuickChart draw pictures, so the page shows a picture that each made from the code.
 * - Google Charts only runs from Google's servers, which the site's security policy doesn't allow. Google lets anyone
 *   use screenshots of its charts, so the page shows a screenshot.
 * - ngx-charts runs in Angular, so it becomes a small Angular bundle that the page loads as one file.
 *
 * Everything goes to `public/comparisons/`. The script writes `src/lib/comparisons/made.json`, where a unit test finds
 * the ones that are older than their code. Matplotlib needs uv. ngx-charts needs pnpm, and the Node that Angular asks for.
 */
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { chromium } from "@playwright/test";
import sharp from "sharp";

const ROOT = resolve(import.meta.dirname, "..");
const CODE = join(ROOT, "src/lib/comparisons/code");
const OUT = join(ROOT, "public/comparisons");
const MANIFEST = join(ROOT, "src/lib/comparisons/made.json");
const THEMES = ["light", "dark"];

/** Packages and Python releases younger than three days are left out, as `pnpm-workspace.yaml` does for the site. */
const DAYS = 3;

const save = (image, slug, theme) => sharp(image).webp({ quality: 90 }).toFile(join(OUT, `${slug}-${theme}.webp`));

async function matplotlib(work) {
  cpSync(join(CODE, "matplotlib.py"), join(work, "chart.py"));
  const before = new Date(Date.now() - DAYS * 864e5).toISOString();
  const draws = THEMES.map((theme) => `chart.draw("${theme}.png", ${theme === "dark" ? "True" : "False"})`).join("; ");
  const env = { ...process.env, MPLBACKEND: "Agg", MPLCONFIGDIR: work };
  execFileSync("uv", ["run", "--no-project", "--exclude-newer", before, "--with", "matplotlib", "python", "-c", `import chart; ${draws}`], { cwd: work, env, stdio: "inherit" });
  for (const theme of THEMES) await save(join(work, `${theme}.png`), "matplotlib", theme);
}

async function quickchart() {
  const { draw } = await import(pathToFileURL(join(CODE, "quickchart.js")).href);
  for (const theme of THEMES) {
    const response = await fetch(draw(theme === "dark"));
    if (!response.ok) throw new Error(`QuickChart answered ${response.status}: ${response.headers.get("x-quickchart-error") ?? ""}`);
    await save(Buffer.from(await response.arrayBuffer()), "quickchart", theme);
  }
}

async function googleCharts() {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 480, height: 300 }, deviceScaleFactor: 2 });
  for (const theme of THEMES) {
    await page.setContent('<body style="margin:0"><div id="box" style="width:480px;height:300px"></div><script src="https://www.gstatic.com/charts/loader.js"></script>');
    await page.addScriptTag({ type: "module", content: `${readFileSync(join(CODE, "google-charts.js"), "utf8")}\ndraw(document.getElementById("box"), ${theme === "dark"});` });
    await page.locator("#box svg rect").nth(8).waitFor({ state: "attached", timeout: 20000 });
    await page.waitForTimeout(500);
    await save(await page.screenshot({ omitBackground: true }), "google-charts", theme);
  }
  await browser.close();
}

/** Puts the component in an element, `<ngx-solar-chart dark>`, so the page can draw it without knowing Angular. */
const ELEMENT = `import type { ApplicationRef, ComponentRef } from "@angular/core";
import { createApplication } from "@angular/platform-browser";
import { SolarChart } from "./solar-chart";

class SolarChartElement extends HTMLElement {
  static observedAttributes = ["dark"];
  private app?: Promise<ApplicationRef>;
  private chart?: ComponentRef<SolarChart>;

  async connectedCallback() {
    const app = await (this.app = createApplication());
    if (!this.isConnected) return app.destroy();
    this.chart = app.bootstrap(SolarChart, this);
    this.attributeChangedCallback();
  }

  attributeChangedCallback() {
    this.chart?.setInput("dark", this.hasAttribute("dark"));
  }

  disconnectedCallback() {
    void this.app?.then((app) => app.destroyed || app.destroy());
  }
}

customElements.define("ngx-solar-chart", SolarChartElement);
`;

function ngxCharts(work) {
  const angular = "^22.3.0";
  const files = {
    "package.json": {
      name: "ngx-charts-comparison",
      private: true,
      dependencies: {
        "@angular/animations": angular,
        "@angular/cdk": "^22.0.0",
        "@angular/common": angular,
        "@angular/compiler": angular,
        "@angular/core": angular,
        "@angular/forms": angular,
        "@angular/platform-browser": angular,
        "@angular/platform-browser-dynamic": angular,
        "@swimlane/ngx-charts": "^25.0.4",
        rxjs: "^7.8.2",
        tslib: "^2.8.1",
      },
      devDependencies: { "@angular/build": angular, "@angular/cli": angular, "@angular/compiler-cli": angular, typescript: "~6.0.3" },
    },
    "angular.json": {
      version: 1,
      cli: { analytics: false },
      projects: {
        chart: {
          projectType: "application",
          root: "",
          architect: { build: { builder: "@angular/build:application", options: { browser: "main.ts", index: false, tsConfig: "tsconfig.json", outputPath: "dist", outputHashing: "none", optimization: true, extractLicenses: true } } },
        },
      },
    },
    "tsconfig.json": {
      compilerOptions: { target: "ES2023", lib: ["ES2023", "DOM", "DOM.Iterable"], module: "preserve", moduleResolution: "bundler", experimentalDecorators: true, importHelpers: true, strict: true, skipLibCheck: true, types: [] },
      files: ["main.ts"],
    },
    "pnpm-workspace.yaml": `minimumReleaseAge: ${DAYS * 24 * 60}\n`,
    "main.ts": ELEMENT,
  };
  for (const [name, content] of Object.entries(files)) writeFileSync(join(work, name), typeof content === "string" ? content : JSON.stringify(content));
  cpSync(join(CODE, "ngx-charts.ts.txt"), join(work, "solar-chart.ts"));
  const run = (...command) => execFileSync("pnpm", command, { cwd: work, env: { ...process.env, CI: "1", NG_CLI_ANALYTICS: "false" }, stdio: "inherit" });
  run("install", "--no-frozen-lockfile", "--ignore-scripts");
  run("exec", "ng", "build");
  const built = readFileSync(join(work, "dist/browser/main.js"), "utf8");
  // A built file, so the site's own checks have nothing to say about it.
  writeFileSync(join(OUT, "ngx-charts.js"), `/* eslint-disable */\n// @ts-nocheck\n${built}`);
  cpSync(join(work, "dist/3rdpartylicenses.txt"), join(OUT, "ngx-charts-licenses.txt"));
}

const MAKERS = {
  "google-charts": { file: "google-charts.js", make: googleCharts },
  matplotlib: { file: "matplotlib.py", make: matplotlib },
  "ngx-charts": { file: "ngx-charts.ts.txt", make: ngxCharts },
  quickchart: { file: "quickchart.js", make: quickchart },
};

const hash = (file) => createHash("sha256").update(readFileSync(join(CODE, file))).digest("hex");
const made = JSON.parse(readFileSync(MANIFEST, "utf8"));
const asked = process.argv.slice(2);
for (const slug of asked) if (!MAKERS[slug]) throw new Error(`Nothing to make for "${slug}". Choose from ${Object.keys(MAKERS).join(", ")}.`);
const slugs = asked.length > 0 ? asked : Object.keys(MAKERS).filter((slug) => made[MAKERS[slug].file] !== hash(MAKERS[slug].file));

mkdirSync(OUT, { recursive: true });
for (const slug of slugs) {
  const { file, make } = MAKERS[slug];
  const work = mkdtempSync(join(tmpdir(), `comparison-${slug}-`));
  try {
    await make(work);
    made[file] = hash(file);
    writeFileSync(MANIFEST, `${JSON.stringify(Object.fromEntries(Object.entries(made).sort(([a], [b]) => a.localeCompare(b))), null, 2)}\n`);
    console.log(`Made ${slug}`);
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
}
if (slugs.length === 0) console.log("Everything is up to date.");
