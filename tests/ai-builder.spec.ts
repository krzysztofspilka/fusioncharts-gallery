import { expect, test, type Page } from "@playwright/test";
import { ROUTES } from "@/lib/routes";
import { collectErrors, visit } from "./helpers";

/** The AI Builder: a request or pasted data becomes a chart in the page, and the next message changes it. */

const chart = (page: Page, name: string) => page.getByRole("img", { name, exact: true });
const say = async (page: Page, message: string) => {
  await page.getByRole("textbox").fill(message);
  await page.keyboard.press("Enter");
};
const lastAnswer = (page: Page) => page.getByRole("log").getByRole("listitem").last();

test("a request becomes a chart, and its words never leave the browser", async ({ page }) => {
  const errors = collectErrors(page);
  const sent: string[] = [];
  page.on("request", (request) => sent.push(request.url() + (request.postData() ?? "")));
  await visit(page, ROUTES.aiBuilder);
  await say(page, "Compare revenue by department");
  await expect(chart(page, "Revenue by department")).toBeVisible({ timeout: 30_000 });
  await expect(page.locator(".web-build-stage svg").first()).toBeVisible({ timeout: 30_000 });
  await expect(page.getByText("The numbers are samples")).toBeVisible();
  expect(sent.filter((request) => /department/i.test(request))).toEqual([]);
  expect(errors).toEqual([]);
});

test("an empty prompt sends its own example, with published figures", async ({ page }) => {
  await visit(page, ROUTES.aiBuilder);
  await page.getByRole("button", { name: "Build my chart" }).click();
  await expect(chart(page, "AI spending and computing power")).toBeVisible({ timeout: 30_000 });
  await expect(page.getByRole("link", { name: /^Source: Gartner/ })).toHaveAttribute("href", /gartner\.com/);
  await expect(page.getByRole("link", { name: /^Source: IEA/ })).toHaveAttribute("href", /iea\.org/);
});

for (const [request, title] of [["G20 GDP by country", "GDP of the G20 countries in 2025"], ["SpaceX customer map", "Starlink customers by country"]]) {
  test(`the example "${request}" draws its chart`, async ({ page }) => {
    await visit(page, ROUTES.aiBuilder);
    await page.getByRole("list", { name: "Examples to try" }).getByRole("button", { name: request }).click();
    await expect(chart(page, title)).toBeVisible({ timeout: 30_000 });
  });
}

test("a link opens the builder with a request", async ({ page }) => {
  await visit(page, `${ROUTES.aiBuilder}#${new URLSearchParams({ ask: "Country,Visits\nGermany,83\nFrance,68" })}`);
  await expect(chart(page, "Visits by country")).toBeVisible({ timeout: 30_000 });
});

test("pasted rows become a chart that later messages change", async ({ page }) => {
  const errors = collectErrors(page);
  await visit(page, ROUTES.aiBuilder);
  await say(page, "Country\tVisits\nGermany\t83\nFrance\t68\nItaly\t59\nSpain\t48");
  await expect(chart(page, "Visits by country")).toBeVisible({ timeout: 30_000 });
  await expect(lastAnswer(page)).toContainText("The highest value is 83, for Germany.");
  // The numbers reach a screen reader as a table.
  await expect(page.getByRole("table", { name: "Visits by country" }).getByRole("row")).toHaveCount(5);

  await page.getByRole("button", { name: "Put it on a map" }).click();
  await expect(lastAnswer(page)).toContainText("It's a map now.");
  await say(page, "undo");
  await expect(page.locator(".web-build-stage svg").first()).toBeVisible({ timeout: 30_000 });
  await say(page, "call it Visits in May");
  await expect(chart(page, "Visits in May")).toBeVisible();

  // An earlier answer brings its own chart back.
  await page.getByRole("log").getByRole("button", { name: /Visits by country/ }).first().click();
  await expect(chart(page, "Visits by country")).toBeVisible();
  expect(errors).toEqual([]);
});

test("the Code tab follows the framework, and Copy copies it", async ({ page, context, browserName }) => {
  if (browserName === "chromium") await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await visit(page, `${ROUTES.aiBuilder}#ask=${encodeURIComponent("Show each market's share")}`);
  await page.getByRole("button", { name: "Code" }).click();
  await page.getByRole("combobox", { name: "Framework" }).selectOption({ label: "Angular" });
  await expect(page.locator(".web-build-code pre").first()).toContainText("@angular/core");
  const file = page.locator(".web-build-code figure").first();
  await file.getByRole("button").click();
  await expect(file.getByRole("button")).toContainText("Copied");
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain("@angular/core");
});

test("a type with data of its own shows one of the site's examples", async ({ page }) => {
  await visit(page, ROUTES.aiBuilder);
  await say(page, "Make me a Gantt chart");
  await expect(lastAnswer(page).getByRole("link", { name: /Open the example/ })).toHaveAttribute("href", /\/demos\/charts\//);
  await expect(page.locator(".web-build-stage svg").first()).toBeVisible({ timeout: 30_000 });
});

for (const [width, height] of [[1440, 900], [390, 844], [320, 640]] as const) {
  test(`the chart, the conversation and the prompt share a ${width} px screen`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await visit(page, ROUTES.aiBuilder);
    for (const message of ["Compare sales by region", "Make it horizontal", "Sort it"]) await say(page, message);
    await expect(page.getByRole("log").getByRole("listitem")).toHaveCount(3);
    const stage = (await page.locator(".web-build-stage").boundingBox())!;
    expect(stage.height).toBeGreaterThan(200);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    if (height >= 800) await expect(page.getByRole("textbox")).toBeInViewport();
  });
}
