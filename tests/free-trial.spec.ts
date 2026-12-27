import { expect, test, type Page } from "@playwright/test";
import { TRIAL_ACTION } from "@/lib/edge/trial";
import { ROUTES } from "@/lib/routes";
import { collectErrors, visit } from "./helpers";

/** The free trial page: the sign-up, what follows it, and the ways back to it. No test sends a real sign-up. */

const answerWith = (page: Page, result: string, status = 200) => page.route(`**${TRIAL_ACTION}`, (route) => route.fulfill({ status, json: { result } }));

async function signUp(page: Page) {
  await page.getByLabel("First name").fill("Ada");
  await page.getByLabel("Work email").fill("ada@example.com");
  await page.getByRole("combobox", { name: "Country" }).selectOption("Poland");
  await page.getByRole("checkbox", { name: /I agree/ }).check();
  await page.getByRole("button", { name: "Start my free trial" }).click();
}

test("a visitor signs up and is shown where to begin", async ({ page }) => {
  const errors = collectErrors(page);
  await answerWith(page, "ok");
  await visit(page, `${ROUTES.trial}?utm_source=news`);
  const request = page.waitForRequest(`**${TRIAL_ACTION}`);
  await signUp(page);
  expect(Object.fromEntries(new URLSearchParams((await request).postData()!))).toMatchObject({ first_name: "Ada", email: "ada@example.com", country: "Poland", terms: "yes", utm_source: "news" });
  await expect(page.getByRole("heading", { name: "You're in, Ada" })).toBeFocused();
  await expect(page.getByRole("link", { name: "Make my first chart" })).toHaveAttribute("href", /\/docs\/getting-started\/quick-start$/);
  expect(errors).toEqual([]);
});

test("no sign-up is lost when the system is down", async ({ page }) => {
  await answerWith(page, "unavailable", 503);
  await visit(page, ROUTES.trial);
  await signUp(page);
  await expect(page.getByRole("heading", { name: "Almost there, Ada" })).toBeFocused();
  await expect(page.getByRole("link", { name: /Confirm my details/ })).toHaveAttribute("href", /resources\.fusioncharts\.com/);
});

test("the form fits one screen, clear of the pause button", async ({ page, viewport }) => {
  const phone = (viewport?.width ?? 0) < 1024;
  if (!phone) await page.setViewportSize({ width: 1440, height: 752 });
  await visit(page, ROUTES.trial);
  const button = page.getByRole("button", { name: "Start my free trial" });
  await expect(page.locator(".bar")).toBeVisible();
  if (!phone) await expect(button).toBeInViewport({ ratio: 1 });
  await button.scrollIntoViewIfNeeded();
  await button.click({ trial: true });
});

test("the last button of the page leads back to the form", async ({ page }) => {
  await visit(page, ROUTES.trial);
  await page.locator(".web-closing").getByRole("link", { name: "Try for free" }).click();
  await expect(page.getByLabel("First name")).toBeInViewport();
});
