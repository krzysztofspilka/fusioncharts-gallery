import { expect, test } from "@playwright/test";
import { CHARTS } from "@/lib/catalog";
import { standaloneHtml } from "@/lib/chart-export";

test.skip(!process.env.CHECK_SNIPPETS, "set CHECK_SNIPPETS=1 to run the HTML snippets against the FusionCharts CDN");

test.describe.configure({ mode: "serial" });

test("every HTML snippet renders from the FusionCharts CDN", async ({ page }) => {
  test.setTimeout(CHARTS.length * 30_000);
  const failures: string[] = [];
  for (const chart of CHARTS) {
    const errors: string[] = [];
    const onError = (e: Error) => errors.push(e.message);
    page.on("pageerror", onError);
    await page.setContent(standaloneHtml(chart.slug, "light"), { waitUntil: "load" });
    const shapes = page.locator("#chart-container svg :is(rect, path, circle, polygon)");
    try {
      await expect.poll(() => shapes.count(), { timeout: 25_000 }).toBeGreaterThan(5);
      const text = (await page.locator("#chart-container svg text").allTextContents()).join(" ");
      if (/no data to display|invalid data|chart type not supported/i.test(text)) failures.push(`${chart.slug}: ${text.slice(0, 120)}`);
    } catch {
      failures.push(`${chart.slug}: did not render`);
    }
    if (errors.length) failures.push(`${chart.slug}: ${errors.join(" | ")}`);
    page.off("pageerror", onError);
  }
  expect(failures).toEqual([]);
});
