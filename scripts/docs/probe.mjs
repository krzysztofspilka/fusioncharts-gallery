/**
 * Asks FusionCharts itself how it behaves, for whoever writes the docs. It runs a small script in a real browser with
 * the installed library loaded, and prints what the script logs and returns, along with any error.
 *
 *   node scripts/docs/probe.mjs try.js [picture.jpg]
 *
 * The script gets these helpers:
 *   draw(options)           draws a chart and resolves with it once it has rendered
 *   shapes()                lists what is drawn: the kind, the group's class, and the center to point at
 *   hover([x, y])           moves the mouse there and resolves with the tooltip's text. A CSS selector works too
 *   click([x, y])           clicks there for real
 *   wait(ms)
 */
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { chromium } from "@playwright/test";

const [file, picture] = process.argv.slice(2);
if (!file) throw new Error("Usage: node scripts/docs/probe.mjs try.js [picture.jpg]");
const code = readFileSync(file, "utf8");
const home = dirname(createRequire(import.meta.url).resolve("fusioncharts/package.json"));

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 900, height: 560 } });
page.on("console", (message) => console.log(`[${message.type()}]`, message.text()));
page.on("pageerror", (error) => console.log("[page error]", error.message));
await page.setContent(`<body style="margin:0;background:#fff"><div id="chart" style="width:900px"></div></body>`);
// The parts load in this order: the later packs build on the earlier ones.
const packs = ["fusioncharts", "fusioncharts.charts", "fusioncharts.powercharts", "fusioncharts.widgets", "fusioncharts.gantt", "fusioncharts.treemap", "fusioncharts.zoomscatter", "fusioncharts.zoomline", "fusioncharts.overlappedbar2d", "fusioncharts.overlappedcolumn2d", "fusioncharts.maps", "fusioncharts.timeseries"];
for (const pack of packs) await page.addScriptTag({ path: join(home, `${pack}.js`) }).catch(() => console.log(`(no ${pack}.js)`));
for (const theme of ["nova-light", "nova-dark"]) await page.addScriptTag({ path: join(home, "themes", `fusioncharts.theme.${theme}.js`) });

const shape = async (selector, index = 0) => {
  if (Array.isArray(selector)) return selector;
  const box = await page.locator(`#chart ${selector}`).nth(index).boundingBox();
  if (!box) throw new Error(`Nothing drawn matches ${selector} at ${index}`);
  return [box.x + box.width / 2, box.y + box.height / 2];
};
await page.exposeFunction("hover", async (selector, index) => {
  await page.mouse.move(5, 5);
  await page.mouse.move(...(await shape(selector, index)), { steps: 4 });
  await page.waitForTimeout(350);
  // The tooltip brings its own style tags along.
  return page.evaluate(() => {
    const tips = [...document.querySelectorAll("#chart .fc__tooltip")].filter((e) => getComputedStyle(e).visibility !== "hidden");
    const copy = tips[0]?.cloneNode(true);
    copy?.querySelectorAll("style").forEach((e) => e.remove());
    copy?.querySelectorAll("br").forEach((e) => e.replaceWith(" / "));
    return copy?.textContent.replace(/\s+/g, " ").trim() ?? null;
  });
});
await page.exposeFunction("click", async (selector, index) => page.mouse.click(...(await shape(selector, index))));

const result = await page
  .evaluate(async (source) => {
    const wait = (ms) => new Promise((done) => setTimeout(done, ms));
    const draw = (options) =>
      new Promise((done, fail) => {
        const chart = new FusionCharts({ renderAt: "chart", width: "100%", height: 500, dataFormat: "json", ...options });
        chart.addEventListener("renderComplete", () => setTimeout(() => done(chart), 900));
        chart.addEventListener("dataInvalid", () => fail(new Error("Invalid data")));
        chart.render();
      });
    const shapes = () =>
      [...document.querySelectorAll("#chart svg :is(rect, path, circle, ellipse, polygon, text)")]
        .map((e) => ({ e, box: e.getBoundingClientRect() }))
        .filter(({ box }) => box.width > 1 && box.height > 1)
        .map(({ e, box }) => `${e.tagName} ${e.closest("g")?.getAttribute("class")?.replace(/raphael-group-\d+-/, "") ?? ""} [${Math.round(box.x + box.width / 2)}, ${Math.round(box.y + box.height / 2)}] ${Math.round(box.width)}x${Math.round(box.height)} ${e.textContent.slice(0, 40)}`);
    const AsyncFunction = (async () => {}).constructor;
    const value = await new AsyncFunction("draw", "wait", "shapes", "hover", "click", source)(draw, wait, shapes, window.hover, window.click);
    return typeof value === "string" ? value : JSON.stringify(value, null, 2);
  }, code)
  .catch((error) => `Failed: ${error.message}`);
if (result !== undefined) console.log(result);
if (picture) await page.screenshot({ path: picture, type: "jpeg", quality: 70 });
await browser.close();
