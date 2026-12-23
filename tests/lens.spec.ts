import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { expect, test, type Page } from "@playwright/test";
import { EXAMPLES } from "@/components/lens/library";
import { HERO } from "@/components/lens/LensStage";
import { ROUTES } from "@/lib/routes";
import { collectErrors, visit } from "./helpers";

type Example = {
  id: string;
  function: string;
  title: string;
  role: string;
  industry: string;
  decision: string;
  source: { kind: string };
  checks: { question: string; expect: { headlineIncludes?: string[] } }[];
  limits: { question: string; expect: { noticeIncludes?: string[]; includes?: string[] } }[];
};

const ROOT = join(process.cwd(), "lens", "examples");
const FILES = readdirSync(ROOT, { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .flatMap((dir) => readdirSync(join(ROOT, dir.name)).filter((file) => file.endsWith(".json")).map((file) => join(ROOT, dir.name, file)));
const read = (id: string): Example => {
  const file = FILES.find((path) => path.endsWith(`/${id}.json`));
  if (!file) throw new Error(`No example ${id}`);
  return JSON.parse(readFileSync(file, "utf8")) as Example;
};

const STAGE = "#lens-stage";
const TOOLBAR = '[data-fusionlens-ui="entry"][data-entry="toolbar"]';
/** The chat Lens opens: docked beside the chart on wide screens, under it on narrow ones. */
const CHAT = '[data-fusionlens-ui="chat"] .fl-chat';

async function overflow(page: Page) {
  return page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
}

/** The first stage example is on screen with its chart drawn and Lens on it. */
async function stageReady(page: Page, id: string) {
  const example = read(id);
  await expect(page.locator("#lens-stage-panel")).toContainText(example.decision);
  if (example.source.kind === "chart") await expect(page.locator(`${STAGE} .fc-canvas svg`).first()).toBeVisible();
  await expect(page.locator(`${STAGE} ${TOOLBAR}`).first()).toBeVisible();
}

test("the example index matches lens/examples", () => {
  const files = FILES.map((file) => JSON.parse(readFileSync(file, "utf8")) as Example);
  expect(EXAMPLES.map((entry) => entry.id).sort()).toEqual(files.map((example) => example.id).sort());
  for (const example of files) {
    const entry = EXAMPLES.find((item) => item.id === example.id)!;
    expect({ fn: entry.fn, title: entry.title, role: entry.role, industry: entry.industry, source: entry.source }, example.id).toEqual({
      fn: example.function,
      title: example.title,
      role: example.role,
      industry: example.industry,
      source: example.source.kind,
    });
  }
  for (const id of HERO) expect(EXAMPLES.some((entry) => entry.id === id), id).toBe(true);
});

test("the Lens page renders with its heading and Lens on the stage chart", async ({ page }) => {
  const errors = collectErrors(page);
  await visit(page, ROUTES.lens);
  await expect(page.getByRole("heading", { name: "FusionLens", exact: true, level: 1 })).toBeVisible();
  await expect(page).toHaveTitle(/^FusionLens/);
  await stageReady(page, HERO[0]);
  expect(await overflow(page)).toBeLessThanOrEqual(0);
  expect(errors).toEqual([]);
});

test("a question chip is answered in the chat", async ({ page }) => {
  const errors = collectErrors(page);
  await visit(page, ROUTES.lens);
  await stageReady(page, HERO[0]);
  const check = read(HERO[0]).checks[1];
  await page.getByRole("group", { name: "Ask in the chat" }).getByRole("button", { name: check.question }).click();
  const chat = page.locator(CHAT);
  await expect(chat).toContainText(check.question);
  await expect(chat).toContainText(check.expect.headlineIncludes![0]);
  expect(errors).toEqual([]);
});

test("switching decisions on the stage works without errors", async ({ page }) => {
  const errors = collectErrors(page);
  await visit(page, ROUTES.lens);
  await stageReady(page, HERO[0]);
  for (const id of [...HERO.slice(1), HERO[0]]) {
    const tab = page.getByRole("tab", { name: new RegExp(read(id).role.split(",")[0]) });
    await tab.click();
    await expect(tab).toHaveAttribute("aria-selected", "true");
    await stageReady(page, id);
    // One chart and one toolbar at a time: the previous example is gone.
    await expect(page.locator(`${STAGE} ${TOOLBAR}`)).toHaveCount(1);
    await expect(page.locator(`${STAGE} .fusioncharts-container`)).toHaveCount(1);
  }
  // Every chart FusionCharts still holds is on the page: none was left behind undisposed.
  const charts = await page.evaluate(() => ({
    live: Object.keys((window as unknown as { FusionCharts: { items: object } }).FusionCharts.items).length,
    shown: document.querySelectorAll(".fusioncharts-container").length,
  }));
  expect(charts.live).toBe(charts.shown);
  expect(await overflow(page)).toBeLessThanOrEqual(0);
  expect(errors).toEqual([]);
});

test("the examples browser opens a decision on the stage", async ({ page }) => {
  const errors = collectErrors(page);
  await visit(page, ROUTES.lens);
  await stageReady(page, HERO[0]);
  const example = read("march-revenue-by-region");
  const browser = page.getByRole("list", { name: "Example decisions" });
  await page.getByRole("button", { name: "Finance", exact: true }).click();
  await browser.getByRole("button", { name: new RegExp(example.title.replace(/[?:]/g, ".")) }).click();
  await expect(page.getByRole("tab", { name: new RegExp(example.role) })).toHaveAttribute("aria-selected", "true");
  await stageReady(page, example.id);
  await expect(page.locator(`${STAGE} [data-fusionlens-ui="view"]`)).toHaveCount(1);
  const chip = page.getByRole("group", { name: "Ask in the chat" }).getByRole("button").first();
  await chip.click();
  await expect(page.locator(CHAT)).toContainText(example.checks[0].expect.headlineIncludes![0]);
  expect(errors).toEqual([]);
});

test("the limits are asked live and Lens says what the data cannot establish", async ({ page }) => {
  const errors = collectErrors(page);
  await visit(page, ROUTES.lens);
  const example = read("churned-revenue-by-plan");
  const cause = example.limits.find((limit) => /cause/.test(limit.question))!;
  const section = page.locator("#limits");
  await section.scrollIntoViewIfNeeded();
  await expect(section.locator(TOOLBAR).first()).toBeVisible();
  await section.getByRole("button", { name: cause.question }).click();
  await expect(section.locator("#lens-limits")).toContainText(cause.expect.noticeIncludes![0]);
  expect(await overflow(page)).toBeLessThanOrEqual(0);
  expect(errors).toEqual([]);
});

test("Lens follows the site theme", async ({ page }) => {
  const errors = collectErrors(page);
  await visit(page, ROUTES.lens);
  await stageReady(page, HERO[0]);
  const root = page.locator(`${STAGE} ${TOOLBAR} .fl-root`).first();
  const before = await page.evaluate(() => document.documentElement.dataset.theme);
  await expect(root).toHaveAttribute("data-theme", before!);
  await page.getByRole("button", { name: /Switch to (light|dark) theme/ }).first().click();
  const after = before === "dark" ? "light" : "dark";
  await expect(root).toHaveAttribute("data-theme", after);
  await expect(page.locator(`${STAGE} .fc-canvas svg`).first()).toBeVisible();
  expect(errors).toEqual([]);
});
