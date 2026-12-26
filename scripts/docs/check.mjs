/**
 * Opens docs pages the way a reader does and tries everything on them, for whoever writes them. It draws every example
 * on a computer and on a phone, in light and dark, presses every button, and prints what went wrong.
 *
 *   node scripts/docs/check.mjs /docs/charts/radar /docs/charts/sankey [--pictures folder]
 *
 * It needs the dev server, on port 4321 unless PORT says otherwise. With --pictures it saves the whole page in light on
 * a computer, and in dark on a phone.
 */
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { chromium } from "@playwright/test";

const args = process.argv.slice(2);
const flag = args.indexOf("--pictures");
const folder = flag >= 0 ? args.splice(flag, 2)[1] : null;
const paths = args.map((path) => `/${path.replace(/^\//, "")}`);
if (!paths.length) throw new Error("Usage: node scripts/docs/check.mjs /docs/charts/radar [--pictures folder]");
if (folder) mkdirSync(folder, { recursive: true });

const origin = `http://localhost:${process.env.PORT ?? 4321}`;
/** What FusionCharts writes in place of a chart it can't draw. */
const TROUBLE = /no data to display|not supported|invalid data|unable to load|error loading|chart type not/i;
const browser = await chromium.launch();
let failed = false;

for (const path of paths) {
  const problems = new Set();
  let count = 0;
  for (const [name, width, height, colorScheme] of [["computer", 1440, 1000, "light"], ["phone", 390, 844, "dark"]]) {
    const page = await browser.newPage({ viewport: { width, height }, colorScheme });
    const say = (problem) => problems.add(`${name}: ${problem}`);
    // The dev server reloads a page through a socket whenever a file is saved. A reload halfway would spoil the check.
    await page.routeWebSocket(/.*/, () => {});
    page.on("console", (message) => message.type() === "error" && say(`console: ${message.text().slice(0, 300)}`));
    page.on("pageerror", (error) => say(`error: ${error.message.slice(0, 300)}`));
    const response = await page.goto(origin + path);
    if (response.status() !== 200) {
      say(`answers ${response.status()}`);
      await page.close();
      continue;
    }
    if (!(await page.locator("h1").count())) say("has no heading, so the page itself is broken");
    const examples = await page.locator(".doc-example").all();
    // An example's card is only there once its island has woken up, which it does near the screen.
    const islands = page.locator("astro-island").filter({ has: page.locator(".doc-example") });
    count = Math.max(examples.length, await islands.count());
    for (let i = 0; i < count; i++) {
      const card = page.locator(".doc-example").nth(i);
      const title = (await card.getAttribute("aria-label")) ?? `example ${i + 1}`;
      await card.scrollIntoViewIfNeeded();
      const drawn = await card.locator("svg:has(g), .fg-cell, .fg-card-cell").first().waitFor({ timeout: 12_000 }).then(() => true, () => false);
      if (!drawn) {
        say(`"${title}" is not drawn`);
        continue;
      }
      await page.waitForTimeout(700);
      const settle = async (after) => {
        await page.waitForTimeout(500);
        const text = (await card.locator("> div").first().innerText().catch(() => "")) ?? "";
        const words = await card.locator("> div").first().locator("svg text").allTextContents();
        const trouble = [text, ...words].find((line) => TROUBLE.test(line));
        if (trouble) say(`"${title}" shows "${trouble.trim().slice(0, 80)}"${after}`);
        const alert = card.getByRole("alert");
        if (await alert.count()) say(`"${title}": ${await alert.first().innerText()}${after}`);
      };
      await settle("");
      const controls = card.locator("> div").nth(1).locator("button:not([role=tab])");
      const labels = await controls.allTextContents();
      if (!(await card.locator("> div").nth(1).locator("[role=tab]").count()))
        for (let b = 0; b < labels.length; b++) {
          await controls.nth(b).click({ timeout: 4000 }).catch(() => say(`"${title}": the button "${labels[b]}" can't be pressed`));
          await settle(` after "${labels[b]}"`);
        }
    }
    const wide = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    if (wide > 0) say(`scrolls sideways by ${wide} pixels`);
    if (folder) await page.screenshot({ path: join(folder, `${path.split("/").slice(2).join("-") || "docs"}-${name}.jpg`), type: "jpeg", quality: 60, fullPage: true }).catch(() => say("is too long for one picture"));
    await page.close();
  }
  console.log(`${problems.size ? "✗" : "✓"} ${path}, ${count} ${count === 1 ? "example" : "examples"}`);
  for (const problem of problems) console.log(`    ${problem}`);
  failed ||= problems.size > 0;
}
await browser.close();
process.exitCode = failed ? 1 : 0;
