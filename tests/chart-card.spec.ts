import { expect, test, type Locator, type Page } from "@playwright/test";
import { chartHref, groupOf } from "@/lib/catalog";
import { sourceHref } from "@/lib/data-sources/cards";
import { buildChart } from "@/lib/builders";
import { mapDemoHref } from "@/lib/map-demos";
import { ASSISTANTS } from "@/lib/ai-assistants";
import { ROUTES } from "@/lib/routes";
import { CHART_SVG, collectErrors, linkTo, visit, withBase } from "./helpers";

/** A demo's address, by its slug. */
const demo = (slug: string) => chartHref({ slug });

/** The colour of the series users drag, in the chart theme the card draws by default, Nova Dark. */
const dragColour = (slug: string) => {
  const sets = (buildChart(slug, "dark")?.dataSource.dataset ?? []) as { color?: string }[];
  return (sets.at(-1)?.color ?? "").toLowerCase();
};

/** Every value of every series, as FusionCharts holds them after a drag. */
const dragValues = (page: Page) =>
  page.evaluate(() => {
    const charts = (window as unknown as { FusionCharts: { items: Record<string, { getDataWithId: () => unknown }> } }).FusionCharts.items;
    return JSON.stringify(Object.values(charts)[0].getDataWithId());
  });

/** What `look` sees once the chart's entry animation is over: two looks a moment apart agree. */
async function settled<T>(look: () => Promise<T>): Promise<T> {
  let last = "";
  await expect
    .poll(
      async () => {
        const now = JSON.stringify(await look());
        const same = now === last;
        last = now;
        return same;
      },
      { intervals: [400], timeout: 15_000 },
    )
    .toBe(true);
  return look();
}

/**
 * The centres of the shapes drawn in `colour`, no wider than `max` pixels, in the order FusionCharts drew them, once
 * there are at least `count` and the chart has finished drawing them.
 */
async function shapesIn(page: Page, colour: string, max: number, count: number) {
  const find = () =>
    page.locator(`${CHART_SVG} :is(rect, path)`).evaluateAll(
      (els, [c, m]) =>
        els
          .filter((el) => el.getAttribute("fill")?.toLowerCase() === c)
          .map((el) => el.getBoundingClientRect())
          .filter((b) => b.width > 2 && b.width <= Number(m))
          .map((b) => ({ x: b.x + b.width / 2, top: b.y, y: b.y + b.height / 2 })),
      [colour, String(max)] as const,
    );
  await expect.poll(async () => (await find()).length, { timeout: 15_000 }).toBeGreaterThanOrEqual(count);
  return settled(find);
}

/** A real drag: press, move in steps, release. */
async function drag(page: Page, from: { x: number; y: number }, by: { x: number; y: number }) {
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(from.x + by.x, from.y + by.y, { steps: 10 });
  await page.mouse.up();
}

/** Where a node's label is, to the pixel. */
const labelAt = (page: Page, text: string) =>
  page
    .locator(`${CHART_SVG} text`, { hasText: text })
    .first()
    .evaluate((el) => {
      const b = el.getBoundingClientRect();
      return { x: Math.round(b.x + b.width / 2), y: Math.round(b.y + b.height / 2) };
    });

const DRAGGABLE: { slug: string; hint: string; grab: (page: Page) => Promise<{ x: number; y: number }> }[] = [
  {
    slug: "drag-column",
    hint: "Drag the top of an orange column",
    // The top edge is the handle: one pixel inside the second orange column.
    grab: async (page) => {
      const columns = await shapesIn(page, dragColour("drag-column"), 200, 5);
      return { x: columns[1].x, y: columns[1].top + 1 };
    },
  },
  { slug: "drag-line", hint: "Drag an orange dot up or down", grab: async (page) => (await shapesIn(page, dragColour("drag-line"), 16, 10))[8] },
  { slug: "drag-area", hint: "Drag an orange dot up or down", grab: async (page) => (await shapesIn(page, dragColour("drag-area"), 16, 5))[2] },
];

for (const width of [1280, 390]) {
  test.describe(`drag demos at ${width}px`, () => {
    test.skip(({ isMobile }) => isMobile, "the phone width runs in the desktop project, with a mouse");
    test.use({ viewport: { width, height: 900 } });
    // The shapes to drag are found by their color, which is the dark theme's.
    test.beforeEach(({ page }) => page.addInitScript(() => localStorage.setItem("fc-chart-theme", "dark")));

    for (const { slug, hint, grab } of DRAGGABLE) {
      test(`${slug} says what to drag, drags for real and resets`, async ({ page }) => {
        const errors = collectErrors(page);
        await visit(page, demo(slug));
        await expect(page.locator(CHART_SVG).first()).toBeVisible({ timeout: 30_000 });
        await expect(page.getByText(hint, { exact: true })).toBeVisible();
        // FusionCharts' own menu, with its axis limits, is gone, and no empty button is left.
        await expect(page.locator(`${CHART_SVG} g[class$="-toolbar"] > g`)).toHaveCount(0);

        const before = await dragValues(page);
        await drag(page, await grab(page), { x: 0, y: -30 });
        await expect.poll(() => dragValues(page)).not.toBe(before);

        await page.getByRole("button", { name: "Reset" }).click();
        await expect.poll(() => dragValues(page)).toBe(before);
        expect(errors).toEqual([]);
      });
    }

    test("drag-node moves a node and resets it", async ({ page }) => {
      const errors = collectErrors(page);
      await visit(page, demo("drag-node"));
      await expect(page.locator(CHART_SVG).first()).toBeVisible({ timeout: 30_000 });
      await expect(page.getByText("Drag a place or bridge to move it", { exact: true })).toBeVisible();
      await expect(page.locator(`${CHART_SVG} g[class$="-toolbar"] > g`)).toHaveCount(0);

      const start = await settled(() => labelAt(page, "Kneiphof"));
      await drag(page, start, { x: 40, y: 30 });
      await expect.poll(async () => (await labelAt(page, "Kneiphof")).x - start.x).toBeGreaterThan(20);

      await page.getByRole("button", { name: "Reset" }).click();
      await expect.poll(() => labelAt(page, "Kneiphof")).toEqual(start);
      expect(errors).toEqual([]);
    });

    test("select-scatter selects with a dragged box and clears it on Reset", async ({ page }) => {
      const errors = collectErrors(page);
      await visit(page, demo("select-scatter"));
      const svg = page.locator(CHART_SVG).first();
      await expect(svg).toBeVisible({ timeout: 30_000 });
      await expect(page.getByText("Drag across the plot to select points", { exact: true })).toBeVisible();
      await expect(page.locator(`${CHART_SVG} g[class$="-toolbar"] > g`)).toHaveCount(0);

      // A selection is a box users can move, so FusionCharts gives it a move cursor; Reset takes every box away.
      const boxes = () => page.locator(`${CHART_SVG} rect`).evaluateAll((els) => els.filter((el) => (el as SVGElement).style.cursor === "move").length);
      await settled(() => labelAt(page, "Meteor showers"));
      expect(await boxes()).toBe(0);
      const box = (await svg.boundingBox())!;
      await drag(page, { x: box.x + box.width * 0.35, y: box.y + box.height * 0.3 }, { x: box.width * 0.2, y: box.height * 0.25 });
      await expect.poll(boxes).toBeGreaterThan(0);

      await page.getByRole("button", { name: "Reset" }).click();
      await expect.poll(boxes).toBe(0);
      expect(errors).toEqual([]);
    });
  });
}

test.describe("chart theme", () => {
  const picker = (page: Page) => page.getByRole("combobox", { name: "Chart theme" });
  const area = (page: Page) => page.locator("[data-chart-area]");

  test("a chart follows the site until the reader picks a theme, which carries to other chart pages", async ({ page }) => {
    const errors = collectErrors(page);
    await page.addInitScript(() => {
      if (!sessionStorage.getItem("seeded")) {
        localStorage.setItem("fc-theme", "light");
        localStorage.removeItem("fc-chart-theme");
        sessionStorage.setItem("seeded", "1");
      }
    });
    await visit(page, demo("column-chart"));
    await expect(page.locator(CHART_SVG).first()).toBeVisible({ timeout: 30_000 });
    await expect(picker(page)).toHaveValue("auto");
    await expect(area(page)).toHaveAttribute("data-theme", "light");

    // The preview takes the chart's theme inside the light card; the toolbar keeps the site's.
    await picker(page).selectOption("dark");
    await expect(area(page)).toHaveAttribute("data-theme", "dark");
    await expect(page.locator("html")).toHaveAttribute("data-theme", "light");

    await picker(page).selectOption("light");
    await expect(area(page)).toHaveAttribute("data-theme", "light");
    await expect(page.locator(CHART_SVG).first()).toBeVisible({ timeout: 30_000 });

    // The Code tab prints the chart in the theme it is drawn in.
    await page.getByRole("tab", { name: "Code" }).click();
    await expect(page.locator("pre").first()).toContainText("nova-light");

    await visit(page, demo("bar-chart"));
    await expect(picker(page)).toHaveValue("light");
    expect(errors).toEqual([]);
  });

  test("Auto follows the site's theme", async ({ page }) => {
    const errors = collectErrors(page);
    await page.addInitScript(() => {
      localStorage.setItem("fc-theme", "dark");
      localStorage.setItem("fc-chart-theme", "auto");
    });
    await visit(page, demo("column-chart"));
    await expect(page.locator(CHART_SVG).first()).toBeVisible({ timeout: 30_000 });
    await expect(area(page)).toHaveAttribute("data-theme", "dark");
    await page.getByRole("combobox", { name: "Theme", exact: true }).selectOption("light");
    await expect(area(page)).toHaveAttribute("data-theme", "light");
    await expect(page.locator(CHART_SVG).first()).toBeVisible({ timeout: 30_000 });
    expect(errors).toEqual([]);
  });

  for (const choice of ["light", "auto"]) {
    test(`a chart in ${choice} loads on a light box, before the page's code runs`, async ({ page }) => {
      await page.addInitScript((value) => {
        localStorage.setItem("fc-theme", "light");
        localStorage.setItem("fc-chart-theme", value);
      }, choice);
      // Without its script files, the page stays as it is while a chart loads.
      await page.route("**/*", (route) => (route.request().resourceType() === "script" ? route.abort() : route.continue()));
      await page.goto(withBase(demo("column-chart")));
      await expect(area(page)).toHaveAttribute("data-theme", "light");
      await expect(area(page)).toHaveCSS("background-color", "rgb(255, 255, 255)");
      await expect(picker(page)).toHaveValue(choice);
    });
  }

  test("the keyboard reaches the theme menu and Reset", async ({ page, isMobile }) => {
    test.skip(isMobile, "keyboard");
    await visit(page, demo("drag-column"));
    await expect(page.locator(CHART_SVG).first()).toBeVisible({ timeout: 30_000 });
    await page.getByRole("tab", { name: "Install" }).focus();
    await page.keyboard.press("Tab");
    await expect(page.getByRole("button", { name: "Reset" })).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(page.getByRole("button", { name: "Build with AI" })).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(picker(page)).toBeFocused();
  });
});

test.describe("Build with AI", () => {
  test("opens the prompt for the chart on screen, also after another way to install was picked", async ({ page }) => {
    await visit(page, demo("drag-column"));
    const button = page.getByRole("button", { name: "Build with AI" });
    const prompt = page.getByRole("tab", { name: "AI prompt" });
    await button.click();
    await expect(page.getByRole("tab", { name: "Install" })).toHaveAttribute("aria-selected", "true");
    await expect(prompt).toHaveAttribute("aria-selected", "true");
    await expect(page.getByRole("tabpanel", { name: "Install" })).toContainText("FusionCharts");

    await page.getByRole("tab", { name: "pnpm" }).click();
    await expect(prompt).toHaveAttribute("aria-selected", "false");
    await page.getByRole("tab", { name: "Preview" }).click();
    await button.click();
    await expect(prompt).toHaveAttribute("aria-selected", "true");
  });

  for (const path of [demo("drag-column"), ROUTES.allMaps, "/docs/integrations/zustand"]) {
    test(`${path} offers the prompt to each assistant, in a new tab`, async ({ page }) => {
      await visit(page, path);
      await page.getByRole("button", { name: "Build with AI" }).click();
      const tiles = page.getByRole("list", { name: "Open the prompt in an AI assistant" }).getByRole("link");
      await expect(tiles).toHaveText(ASSISTANTS.map(({ name }) => new RegExp(name)));
      const title = (await page.getByRole("tabpanel", { name: "AI prompt" }).locator("pre").textContent())!.split("\n")[0];
      for (const tile of await tiles.all()) {
        await expect(tile).toHaveAttribute("target", "_blank");
        const { searchParams } = new URL((await tile.getAttribute("href"))!);
        expect([...searchParams.values()][0]).toContain(title);
      }
    });
  }

  test("a prompt too long for a link is copied, and a line says where to paste it", async ({ page, context }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await context.route((url) => !["localhost", "127.0.0.1"].includes(url.hostname), (route) => route.fulfill({ contentType: "text/html", body: "" }));
    await visit(page, demo("zoom-scatter"));
    await page.getByRole("button", { name: "Build with AI" }).click();
    const whole = await page.getByRole("tabpanel", { name: "AI prompt" }).locator("pre").textContent();
    const [opened] = await Promise.all([page.waitForEvent("popup"), page.getByRole("list", { name: "Open the prompt in an AI assistant" }).getByRole("link", { name: "Claude" }).click()]);
    await opened.close();
    await expect(page.getByText("This prompt is too long for a link, so it is copied. Paste it into Claude.")).toBeVisible();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(whole);
  });
});

test("a narrow toolbar folds Build with AI and the theme menu into their pictures, on one line", async ({ page, isMobile }) => {
  test.skip(isMobile, "sets its own widths");
  await visit(page, demo("bar-chart"));
  const card = page.locator("section.pop-card").first();
  const button = card.getByRole("button", { name: "Build with AI" });
  const theme = card.getByRole("combobox", { name: "Chart theme" });
  const width = async (part: Locator) => (await part.boundingBox())!.width;
  await page.setViewportSize({ width: 1440, height: 800 });
  await expect(button).toHaveText("Build with AI");
  expect(await width(theme)).toBeGreaterThan(100);
  await page.setViewportSize({ width: 620, height: 800 });
  await expect(button.getByText("Build with AI")).toBeHidden();
  for (const part of [button, theme]) expect(Math.round(await width(part))).toBe(34);
  const tab = (await card.getByRole("tab", { name: "Preview" }).boundingBox())!;
  expect(Math.abs((await button.boundingBox())!.y - tab.y)).toBeLessThan(4);
  // The names of the footer's buttons come before their pictures.
  for (const name of ["CodePen", "StackBlitz", "API reference"]) {
    const words = card.locator(".pop-button", { hasText: name });
    expect(await words.evaluate((el) => el.lastElementChild?.tagName.toLowerCase()), name).toBe("svg");
    expect(await words.evaluate((el) => (el.firstChild as Text).data?.trim()), name).toBe(name);
  }
});

test.describe("a link to the view on screen", () => {
  /** Copies the card's link with its button, and gives what was copied. */
  async function copied(page: Page, card: Locator) {
    await card.getByRole("button", { name: "Copy link to this view" }).click();
    await expect(card.getByRole("button", { name: "Link copied" })).toBeVisible();
    return page.evaluate(() => navigator.clipboard.readText());
  }

  test.beforeEach(({ context }) => context.grantPermissions(["clipboard-read", "clipboard-write"]));

  test("the address and the share button follow the tab and the one inside it, and open them again", async ({ page }) => {
    await visit(page, demo("bar-chart"));
    const card = page.locator("section.pop-card").first();
    const tab = (name: string) => card.getByRole("tab", { name, exact: true });

    await tab("Code").click();
    await tab("TypeScript").click();
    await expect(page).toHaveURL(/\?view=code&tab=typescript$/);
    expect(await copied(page, card)).toBe(page.url());

    await page.goto(page.url());
    await expect(tab("Code")).toHaveAttribute("aria-selected", "true");
    await expect(tab("TypeScript")).toHaveAttribute("aria-selected", "true");

    await tab("Install").click();
    await expect(page).toHaveURL(/\?view=install&tab=npm$/);
    await tab("pnpm").click();
    await expect(page).toHaveURL(/\?view=install&tab=pnpm$/);
    await card.getByRole("button", { name: "Build with AI" }).click();
    await expect(page).toHaveURL(/\?view=install&tab=prompt$/);

    // The preview is what a page opens with, so its address says nothing.
    await tab("Preview").click();
    await expect(page).toHaveURL(new RegExp(`${withBase(demo("bar-chart"))}$`));
  });

  test("a map example opened at its code shows it once the map is drawn", async ({ page }) => {
    await visit(page, `${mapDemoHref("outbreak")}?view=code&tab=angular`);
    const card = page.locator("section.pop-card").first();
    await expect(card.getByRole("tab", { name: "Angular", exact: true })).toHaveAttribute("aria-selected", "true", { timeout: 30_000 });
    await expect(card.locator("pre").first()).toContainText("@angular/core");
  });

  test("a guide with several cards opens the one the link names", async ({ page }) => {
    const [guide] = sourceHref("xml").split("#");
    await visit(page, `${guide}?view=code&tab=javascript#demo-xml`);
    const card = (slug: string) => page.locator(`[data-source-demo="${slug}"] section`);
    await expect(card("xml").getByRole("tab", { name: "JavaScript", exact: true })).toHaveAttribute("aria-selected", "true", { timeout: 30_000 });
    await expect(card("xml").getByRole("tab", { name: "Code", exact: true })).toBeInViewport();
    // Its neighbor stays on the preview, and its own button copies a link to itself.
    await card("json").scrollIntoViewIfNeeded();
    await expect(page.locator('[data-source-demo="json"] astro-island[ssr]')).toHaveCount(0, { timeout: 30_000 });
    await expect(card("json").getByRole("tab", { name: "Preview", exact: true })).toHaveAttribute("aria-selected", "true");
    expect(await copied(page, card("json"))).toMatch(new RegExp(`${withBase(guide)}#demo-json$`));
  });
});

test.describe("breadcrumbs", () => {
  test("every crumb before the page is a link, and a group's opens the gallery on that group", async ({ page }) => {
    const group = groupOf("drag-column")!;
    await visit(page, demo("drag-column"));
    const trail = page.getByRole("navigation", { name: "Breadcrumb" });
    await expect(trail.getByRole("link")).toHaveCount(2);
    await expect(trail.locator(linkTo(ROUTES.charts))).toBeVisible();
    await expect(trail.locator('[aria-current="page"]')).toHaveText("Draggable Column");

    await trail.getByRole("link", { name: group.label }).click();
    await expect(page).toHaveURL(new RegExp(`${withBase(ROUTES.charts)}#${group.id}$`));
    await expect(page.getByRole("heading", { level: 2, name: group.label })).toBeInViewport();
  });

  test("a Stock demo's group crumb opens the Stock gallery on its group", async ({ page }) => {
    await visit(page, chartHref({ slug: "average-true-range" }));
    const group = groupOf("average-true-range")!;
    const trail = page.getByRole("navigation", { name: "Breadcrumb" });
    await expect(trail.getByRole("link", { name: group.label })).toHaveAttribute("href", withBase(`${ROUTES.stock}#${group.id}`));
  });

  test("a map example's trail links back to the examples on the Maps page", async ({ page }) => {
    await visit(page, mapDemoHref("grand-tour"));
    const trail = page.getByRole("navigation", { name: "Breadcrumb" });
    await expect(trail.getByRole("link", { name: "Advanced examples" })).toHaveAttribute("href", withBase(`${ROUTES.maps}#mh-advanced`));
  });
});
