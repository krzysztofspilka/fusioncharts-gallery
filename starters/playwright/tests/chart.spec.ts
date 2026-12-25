import { expect, test } from "@playwright/test";
import { SOLAR } from "../src/solar";

test("a click on a bar shows that country, year by year", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Spain, year by year" })).toBeVisible();

  // The chart library loads after the page, so wait until every bar is there.
  const countries = page.getByRole("img", { name: "Solar electricity by country" });
  const bars = countries.locator("[class$=plot-group] > rect");
  await expect(bars).toHaveCount(SOLAR.length);

  await bars.nth(SOLAR.findIndex(({ name }) => name === "Germany")).click();

  const history = page.getByRole("img", { name: "Solar electricity in Germany by year" });
  await expect(history).toBeVisible();
  // Germany peaks at 74.1, so the scale now ends at 80. For Spain it ended at 60.
  await expect(history.getByText("80 TWh")).toBeVisible();

  await expect(history).toHaveScreenshot("germany.png");
});
