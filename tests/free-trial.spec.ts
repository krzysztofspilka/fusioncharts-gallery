import { expect, test, type Page } from "@playwright/test";
import { TRIAL_ACTION } from "@/lib/edge/trial";
import { ROUTES } from "@/lib/routes";
import { TRIAL_CHART, TRIAL_CHART_OWN } from "@/lib/website/trial";
import { TRIAL_SPLIT_PATH } from "@/lib/website/pages";
import { collectErrors, visit } from "./helpers";

/** The free trial pages: the live chart, the sign-up beside it, and what follows. No test sends a real sign-up. */

const chart = (page: Page, name: string) => page.getByRole("img", { name, exact: true });
const answerWith = (page: Page, result: string, status = 200) => page.route(`**${TRIAL_ACTION}`, (route) => route.fulfill({ status, json: { result } }));

async function signUp(page: Page) {
  await page.getByLabel("First name").fill("Ada");
  await page.getByLabel("Work email").fill("ada@example.com");
  await page.getByRole("combobox", { name: "Country" }).selectOption("Poland");
  await page.getByRole("checkbox", { name: /I agree/ }).check();
  await page.getByRole("button", { name: "Start my free trial" }).click();
}

test("a visitor changes the chart, signs up and gets that chart as code", async ({ page }) => {
  const errors = collectErrors(page);
  await answerWith(page, "ok");
  await visit(page, `${ROUTES.trial}?utm_source=news`);
  await expect(chart(page, TRIAL_CHART.title)).toBeVisible({ timeout: 30_000 });
  await page.getByRole("spinbutton", { name: "Japan" }).fill("21.5");
  await expect(chart(page, TRIAL_CHART_OWN)).toBeVisible();
  await page.getByRole("button", { name: "Doughnut" }).click();
  const request = page.waitForRequest(`**${TRIAL_ACTION}`);
  await signUp(page);
  expect(Object.fromEntries(new URLSearchParams((await request).postData()!))).toMatchObject({ first_name: "Ada", email: "ada@example.com", country: "Poland", terms: "yes", utm_source: "news" });
  await expect(page.getByRole("heading", { name: "You're in, Ada" })).toBeFocused();
  const code = page.locator(".web-build-code pre").first();
  await expect(code).toContainText("21.5");
  await page.getByRole("combobox", { name: "Pick your framework" }).selectOption({ label: "Angular" });
  await expect(page.getByText("npm install fusioncharts angular-fusioncharts")).toBeVisible();
  await expect(code).toContainText("@angular/core");
  expect(errors).toEqual([]);
});

test("a column can be dragged with the mouse", async ({ page, viewport }) => {
  test.skip((viewport?.width ?? 0) < 1024, "a phone changes the numbers instead");
  await visit(page, ROUTES.trial);
  await expect(chart(page, TRIAL_CHART.title)).toBeVisible({ timeout: 30_000 });
  const column = page.locator('.web-trial-stage svg rect[fill="#5b8def"]').first();
  await expect(column).toBeVisible();
  await page.waitForTimeout(1200);
  const box = (await column.boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2, box.y - 60, { steps: 8 });
  await page.mouse.up();
  await expect(chart(page, TRIAL_CHART_OWN)).toBeVisible();
  expect(Number(await page.getByRole("spinbutton", { name: "Germany" }).inputValue())).toBeGreaterThan(10);
});

for (const path of [ROUTES.trial, TRIAL_SPLIT_PATH]) {
  test(`${path} has no menu to leave by, and loses no sign-up when the system is down`, async ({ page }) => {
    await answerWith(page, "unavailable", 503);
    await visit(page, path);
    await expect(page.getByRole("navigation", { name: "Primary" })).toHaveCount(0);
    await signUp(page);
    await expect(page.getByRole("heading", { name: "Almost there, Ada" })).toBeFocused();
    await expect(page.getByRole("link", { name: /Confirm my details/ })).toHaveAttribute("href", /resources\.fusioncharts\.com/);
  });
}

test("the second trial page fits one screen and stays out of search results", async ({ page, viewport }) => {
  await visit(page, TRIAL_SPLIT_PATH);
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
  if ((viewport?.width ?? 0) < 1024) return;
  await page.setViewportSize({ width: 1440, height: 900 });
  await expect(page.getByRole("button", { name: "Start my free trial" })).toBeInViewport({ ratio: 1 });
  await expect(page.getByRole("heading", { name: /companies build/ })).toBeInViewport({ ratio: 1 });
});
