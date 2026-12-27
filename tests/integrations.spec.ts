import { expect, test, type FrameLocator, type Locator, type Page } from "@playwright/test";
import { aboutTitle } from "@/lib/about";
import { DOTNET_DOCS } from "@/lib/docs/nav";
import { getIntegration, INTEGRATION_GROUPS, INTEGRATIONS, INTEGRATIONS_TAGLINE, integrationHref, integrationTitle } from "@/lib/integrations";
import { integrationAbout } from "@/lib/integrations/about";
import { integrationCode, sharedCode } from "@/lib/integrations/code";
import { installWith, runnersFor } from "@/lib/integrations/install";
import { PLAYGROUNDS } from "@/lib/integrations/playgrounds";
import { ROUTES } from "@/lib/routes";
import { chartsDrawn, collectErrors, hydrated, openFromMenu, visit, withBase } from "./helpers";

/**
 * The Integrations section: the menu item, the catalog, and every integration's page with its card and its text. Each demo
 * gets a real click, and its charts must draw something new in answer. An example project runs in a frame of its own.
 */

const isDesktop = (page: Page) => (page.viewportSize()?.width ?? 0) >= 1024;

const demoOf = (page: Page) => page.locator("[data-integration-demo]");

/** The page's card, one of its tabs, and the code on show. */
const card = (page: Page) => page.locator("main section", { has: page.getByRole("tablist", { name: "Demo view" }) });
const tab = (page: Page, name: string) => card(page).getByRole("tab", { name, exact: true });
const shownCode = (page: Page) => card(page).locator("pre").filter({ visible: true });

/** What the demo's charts draw right now. */
const drawing = (demo: Locator) => demo.locator(".fc-canvas svg").evaluateAll((charts) => charts.map((chart) => chart.textContent + [...chart.querySelectorAll("rect, path")].map((shape) => (shape.getAttribute("fill") ?? "") + (shape.getAttribute("d") ?? shape.getAttribute("height") ?? "")).join()).join("|"));

/** Presses the pointer on `from` and lets go at `to`, in steps, as a hand does. */
async function drag(page: Page, from: Locator, to: { x: number; y: number }) {
  await from.scrollIntoViewIfNeeded();
  const box = (await from.boundingBox())!;
  const start = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  await page.mouse.move(start.x, start.y);
  await page.mouse.down();
  await page.mouse.move(start.x + to.x / 4, start.y + to.y / 4, { steps: 5 });
  await page.mouse.move(start.x + to.x, start.y + to.y, { steps: 12 });
  await page.mouse.up();
}

/** What a reader does in each live demo, and what must follow besides a new drawing. */
const ACTIONS: Record<string, (demo: Locator, page: Page) => Promise<void>> = {
  tailwind: (demo) => demo.getByText("Sunset").click(),
  "shadcn-ui": async (demo, page) => {
    await demo.getByRole("combobox", { name: "Country" }).click();
    await page.getByRole("option", { name: "Germany" }).click();
  },
  mui: (demo) => demo.getByRole("button", { name: "Teal" }).click(),
  motion: async (demo) => {
    await demo.getByRole("button", { name: /Japan/ }).click();
    await expect(demo.getByRole("button", { name: "Close" })).toBeVisible();
  },
  tanstack: async (demo) => {
    await demo.getByText("Italy", { exact: true }).click();
    await expect(demo.getByRole("heading", { name: "Solar electricity in Italy" })).toBeVisible();
    await demo.getByRole("button", { name: "Added" }).click();
    await expect(demo.getByRole("columnheader", { name: "Added" })).toHaveAttribute("aria-sort", /ascending|descending/);
  },
  axios: async (demo) => {
    await demo.getByText("Japan", { exact: true }).click();
    await expect(demo.getByRole("heading", { name: "Solar electricity in Japan" })).toBeVisible();
  },
  zustand: pickFirstBar,
  "redux-toolkit": pickFirstBar,
  "react-hook-form": async (demo) => {
    await demo.getByLabel("Yearly return, in percent").fill("7");
    await expect(demo.getByRole("heading", { name: /after 15 years/ })).toBeVisible();
    await demo.getByLabel("Years", { exact: true }).fill("90");
    await expect(demo.getByText("Enter 40 or less")).toBeVisible();
  },
  nuqs: async (demo, page) => {
    await demo.getByText("Italy", { exact: true }).click();
    await demo.getByText("Area", { exact: true }).click();
    await expect(page).toHaveURL(/\?country=Italy&chart=area2d$/);
  },
  "dnd-kit": async (demo, page) => {
    const titles = demo.getByRole("heading", { level: 3 });
    const [first, second] = await titles.allTextContents();
    const handle = demo.getByRole("button", { name: `Move ${first}` });
    if (isDesktop(page)) {
      const [from, to] = [(await titles.nth(0).boundingBox())!, (await titles.nth(1).boundingBox())!];
      await drag(page, handle, { x: to.x - from.x, y: to.y - from.y });
    } else {
      // On a phone the tiles stand in one column, and the keyboard moves them as well.
      await handle.press("Space");
      await expect(page.getByText(/moved over droppable area countries/)).toBeAttached();
      // dnd-kit listens to the arrow keys a moment after it picks a tile up.
      await expect(async () => {
        await page.keyboard.press("ArrowDown");
        await expect(page.getByText(/moved over droppable area history/)).toBeAttached({ timeout: 1000 });
      }).toPass();
      await page.keyboard.press("Space");
    }
    await expect(titles.first()).toHaveText(second);
  },
  "resizable-panels": async (demo, page) => {
    const left = demo.getByRole("separator", { name: /left/ });
    const before = (await left.boundingBox())!.x;
    await drag(page, left, { x: 60, y: 0 });
    expect((await left.boundingBox())!.x).toBeGreaterThan(before + 20);
  },
  i18next: async (demo) => {
    await demo.getByText("العربية").click();
    await expect(demo.locator("[dir=rtl]").first()).toBeVisible();
  },
  astro: (demo) => demo.getByText("Italy", { exact: true }).click(),
};

/** Clicks the longest bar of the first chart, which is China's. */
async function pickFirstBar(demo: Locator, page: Page) {
  const chart = demo.locator(".fc-canvas").first();
  await chart.scrollIntoViewIfNeeded();
  const longest = () =>
    chart.evaluate((box) => {
      const bars = [...box.querySelectorAll("rect[fill^='#']")].map((rect) => rect.getBoundingClientRect()).filter((rect) => rect.height > 4 && rect.height < 40);
      const { x = 0, y = 0, width = 0, height = 0 } = bars.sort((a, b) => b.width - a.width)[0] ?? {};
      return { x: x + width / 2, y: y + height / 2, width };
    });
  // The bars grow from nothing, so wait until one is long enough to click.
  await expect.poll(async () => (await longest()).width).toBeGreaterThan(60);
  const bar = await longest();
  await page.mouse.click(bar.x, bar.y);
  await expect(demo.getByRole("heading", { name: "China, year by year" })).toBeVisible();
}

test("the menu item opens the page", async ({ page }) => {
  await visit(page, ROUTES.charts);
  await openFromMenu(page, "Integrations");
  await expect(page).toHaveURL(withBase(ROUTES.integrations));
  await hydrated(page);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Integrations");
});

test("the header fits on one line at its narrowest", async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 768 });
  await visit(page, ROUTES.integrations);
  const items = page.getByRole("banner").locator(".bar-item, .bar-button").filter({ visible: true });
  await expect(items.first()).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
  // The text of an item that wraps is taller than one line of 20 px.
  const heights = await items.evaluateAll((all) => all.map((item) => { const text = document.createRange(); text.selectNodeContents(item.firstChild!); return text.getBoundingClientRect().height; }));
  expect(Math.max(...heights)).toBeLessThan(30);
});

test("every integration has a tile in its group that opens its page", async ({ page }) => {
  const errors = collectErrors(page);
  await visit(page, ROUTES.integrations);
  await expect(page.locator("main header p")).toHaveText(INTEGRATIONS_TAGLINE);
  await expect(page.locator("main").getByRole("heading", { level: 2 })).toHaveText(INTEGRATION_GROUPS.map((group) => group.title));
  for (const group of INTEGRATION_GROUPS) {
    const links = page.locator(`main section#${group.id} [data-integration] a`);
    expect(await links.evaluateAll((all) => all.map((a) => a.getAttribute("href")))).toEqual(group.items.map((integration) => withBase(integrationHref(integration.slug))));
    // A tile holds the tool's name and one line on it, beside its logo.
    const tiles = page.locator(`main section#${group.id} [data-integration]`);
    expect(await tiles.evaluateAll((all) => all.map((tile) => [...tile.children].map((child) => child.textContent)))).toEqual(group.items.map((integration) => [integration.name, integration.line]));
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
  expect(errors).toEqual([]);
});

for (const { id, name, opens } of PLAYGROUNDS) {
  test(`the ${name} tile opens its example in a new tab`, async ({ page, context }) => {
    // The service itself stays out of the test. Its answer here is a page that says what it received.
    const address = "href" in opens ? opens.href : opens.action;
    const host = new URL(address).origin;
    let sent: { method: string; body: string } | undefined;
    await context.route(
      (url) => url.origin === host,
      (route) => {
        sent ??= { method: route.request().method(), body: route.request().postData() ?? "" };
        return route.fulfill({ contentType: "text/html", body: `<title>${name}</title>` });
      },
    );
    await visit(page, ROUTES.docs);
    const tile = page.locator(`[data-playground="${id}"]`).getByRole("href" in opens ? "link" : "button");
    await expect(tile).toContainText(name);
    const logo = tile.locator("img");
    await expect.poll(() => logo.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBe(128);

    const opened = context.waitForEvent("page");
    await tile.click();
    const other = await opened;
    await expect(other).toHaveTitle(name);
    expect(new URL(other.url()).origin).toBe(host);
    expect(sent?.method).toBe("href" in opens ? "GET" : "POST");
    // Every field of the example arrives.
    if ("fields" in opens) for (const field of Object.keys(opens.fields)) expect(decodeURIComponent(sent!.body.replaceAll("+", " ")), field).toContain(field);
    await expect(page).toHaveURL(withBase(ROUTES.docs));
  });
}

test("every live integration has an action to test", () => {
  expect(Object.keys(ACTIONS).sort()).toEqual(INTEGRATIONS.filter((integration) => integration.kind === "live").map((integration) => integration.slug).sort());
});

for (const slug of Object.keys(ACTIONS)) {
  test(`${getIntegration(slug)?.name}: the demo draws, and answers a click`, async ({ page }) => {
    const errors = collectErrors(page);
    await visit(page, integrationHref(slug));
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(integrationTitle(getIntegration(slug)!));
    const demo = demoOf(page);
    await demo.scrollIntoViewIfNeeded();
    await chartsDrawn(page);
    const before = await drawing(demo);
    await ACTIONS[slug](demo, page);
    await expect.poll(() => drawing(demo)).not.toEqual(before);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
    expect(errors).toEqual([]);
  });
}

const later = (demo: FrameLocator) => demo.getByRole("slider").press("ArrowRight");
const earlier = (demo: FrameLocator) => demo.getByRole("slider").press("ArrowLeft");
/** Clicks one of the bars a chart draws, counted from its first. */
const clickBar = (index: number) => (demo: FrameLocator) => demo.locator("[class$=plot-group] > rect").nth(index).click();

/** What a reader does in each example project. */
const PROJECT_ACTIONS: Record<string, (demo: FrameLocator) => Promise<unknown>> = {
  "ai-sdk": async (demo) => {
    // The page holds answers to its sample questions, and says so when it gets another one.
    await demo.getByRole("textbox").fill("Will it rain?");
    await demo.getByRole("button", { name: "Draw it" }).click();
    await expect(demo.getByText(/runs no model/)).toBeVisible();
    await demo.getByRole("button", { name: "Which country made the most in 2020?" }).click();
    await expect(demo.getByRole("img", { name: "Solar electricity in 2020" })).toBeVisible();
  },
  angular: earlier,
  aspnet: (demo) => demo.getByRole("link", { name: "By region" }).click(),
  blazor: (demo) => demo.getByRole("link", { name: "Steps of ten" }).click(),
  django: (demo) => demo.getByRole("link", { name: "2020" }).click(),
  drizzle: (demo) => demo.getByRole("radio", { name: "Brazil" }).click(),
  duckdb: later,
  ember: (demo) => demo.getByRole("button", { name: "2021" }).click(),
  expo: (demo) => demo.getByRole("button", { name: "Japan" }).click(),
  hono: later,
  ionic: earlier,
  java: earlier,
  javascript: earlier,
  jquery: (demo) => demo.locator("#first").selectOption("Spain"),
  nestjs: earlier,
  "next-themes": async (demo) => {
    await demo.getByRole("radio", { name: "Light" }).click();
    await expect(demo.locator("html")).toHaveClass(/light/);
    await demo.getByRole("radio", { name: "Dark" }).click();
  },
  nextjs: (demo) => demo.getByRole("combobox").selectOption("Italy"),
  nuxt: clickBar(1),
  php: (demo) => demo.getByRole("link", { name: "Since 2020" }).click(),
  playwright: clickBar(3),
  prisma: later,
  rails: (demo) => demo.getByRole("link", { name: "Most growth" }).click(),
  react: (demo) => demo.getByRole("button", { name: "Pie" }).click(),
  "react-native": (demo) => demo.getByRole("button", { name: "The year before" }).click(),
  "react-router": (demo) => demo.getByRole("link", { name: "United States" }).click(),
  solidjs: later,
  sqlalchemy: later,
  storybook: async (demo) => {
    // On a phone the list of stories opens from a bar at the bottom.
    const story = demo.getByRole("row", { name: "Doughnut" });
    const list = demo.getByRole("button", { name: "Open navigation menu" });
    await expect(story.or(list).first()).toBeVisible();
    if (await list.isVisible()) await list.click();
    await story.click();
  },
  svelte: (demo) => demo.getByRole("button", { name: /share/i }).click(),
  sveltekit: (demo) => demo.getByRole("link", { name: "2019" }).click(),
  "tanstack-start": (demo) => demo.getByRole("link", { name: "United States" }).click(),
  trpc: (demo) => demo.getByRole("combobox").first().selectOption("2015"),
  typeorm: later,
  vite: earlier,
  vue: (demo) => demo.getByRole("checkbox").last().click(),
};

const PROJECTS = INTEGRATIONS.filter((integration) => integration.kind === "project");

test("every example project has an action to test", () => {
  expect(Object.keys(PROJECT_ACTIONS).sort()).toEqual(PROJECTS.map(({ slug }) => slug).sort());
});

for (const integration of PROJECTS) {
  test(`${integration.name}: the project runs on its page, answers a click and takes the card's theme`, async ({ page }) => {
    const errors = collectErrors(page);
    await visit(page, integrationHref(integration.slug));
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(integrationTitle(integration));
    const frame = page.locator("iframe[data-live-project]");
    await expect(frame).toHaveAttribute("title", `${integration.name} demo`);
    await frame.scrollIntoViewIfNeeded();
    const demo = page.frameLocator("iframe[data-live-project]");
    // Storybook shows its charts in a frame of its own.
    const inside = integration.slug === "storybook" ? demo.frameLocator("#storybook-preview-iframe") : demo;
    const charts = inside.locator(".fusioncharts-container");
    // A link in the demo can load a new page. Nothing is drawn while the old one goes away.
    const drawn = () => charts.locator("svg, canvas").evaluateAll((all) => all.map((chart) => chart.outerHTML.replace(/(id|clip-path|xlink:href|href)="[^"]*"/g, "")).join()).catch(() => "");
    await expect(charts.first().locator("svg, canvas").first()).toBeVisible();
    /** Waits until the charts have stopped moving, and gives what they draw. */
    const still = async () => {
      let last = "";
      await expect.poll(async () => { const now = await drawn(); const same = now !== "" && now === last; last = now; return same; }, { intervals: [400] }).toBe(true);
      return last;
    };

    const first = await still();
    await PROJECT_ACTIONS[integration.slug](demo);
    await expect.poll(async () => ["", first].includes(await drawn())).toBe(false);

    const theme = page.getByRole("combobox", { name: "Chart theme" });
    await theme.selectOption("light");
    // next-themes has a switch of its own, which this test left on dark.
    const light = await still();
    if (integration.slug !== "next-themes") {
      await theme.selectOption("dark");
      await expect.poll(async () => ["", light].includes(await drawn())).toBe(false);
    }
    // The frame is as tall as the demo and as wide as the card, so neither scrolls.
    await expect.poll(() => frame.evaluate((element: HTMLIFrameElement) => { const { scrollHeight, clientHeight, scrollWidth, clientWidth } = element.contentDocument!.documentElement; return Math.max(scrollHeight - clientHeight, scrollWidth - clientWidth); })).toBeLessThanOrEqual(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
    expect(errors).toEqual([]);
  });
}

test("the tiles of a group share one soft color, and no two groups have the same", async ({ page }) => {
  await visit(page, ROUTES.integrations);
  for (const theme of ["light", "dark"]) {
    await page.evaluate((value) => localStorage.setItem("fc-theme", value), theme);
    await visit(page, ROUTES.integrations);
    await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
    const colors = await page
      .locator("main section:has([data-integration])")
      .evaluateAll((all) => all.map((group) => [...new Set([...group.querySelectorAll("[data-integration]")].map((tile) => getComputedStyle(tile).borderTopColor))]));
    expect(colors.map((shades) => shades.length), theme).toEqual(INTEGRATION_GROUPS.map(() => 1));
    expect(new Set(colors.flat()).size, theme).toBe(INTEGRATION_GROUPS.length);
  }
});

for (const integration of INTEGRATIONS) {
  test(`${integration.name}: the card holds its code and what to install, and the text below says what each side brings`, async ({ page }) => {
    await visit(page, integrationHref(integration.slug));
    const shared = sharedCode(integration);
    await tab(page, "Code").click();
    for (const { name, code } of integrationCode(integration)) {
      await tab(page, name.split("/").pop()!).click();
      await expect(shownCode(page)).toHaveCount(1);
      await expect(shownCode(page)).toContainText(code.split("\n")[0]);
    }
    await expect(tab(page, "Shared files")).toHaveCount(shared.length > 0 ? 1 : 0);
    if (shared.length > 0) {
      await tab(page, "Shared files").click();
      await expect(shownCode(page)).toHaveCount(shared.length);
    }

    await tab(page, "Install").click();
    await expect(shownCode(page)).toContainText(integration.install.split("\n")[0]);
    for (const runner of runnersFor(integration.install)) {
      await tab(page, runner).click();
      await expect(shownCode(page)).toContainText(installWith(runner, integration.install).split("\n")[0]);
    }
    await tab(page, "AI prompt").click();
    await expect(shownCode(page)).toContainText(integrationTitle(integration));

    await expect(page.locator("main").getByRole("link", { name: "View as Markdown", exact: true })).toHaveAttribute("href", withBase(`${integrationHref(integration.slug)}.md`));
    await expect(card(page).getByRole("link", { name: `Read docs for ${integration.name}` })).toHaveAttribute("href", integration.docs);

    await expect(page.locator("main").getByRole("heading", { level: 2 })).toHaveText(["Demo", aboutTitle("integration"), "Where it works best", ...(integration.slug === "aspnet" ? [`Guides for ${DOTNET_DOCS.label}`] : [])]);
    await expect(page.locator("main").getByText(integrationAbout(integration.slug).what.replace(/`/g, ""), { exact: true })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
  });
}

for (const slug of ["tailwind", "shadcn-ui", "mui"])
  test(`${getIntegration(slug)?.name}: the demo takes the theme the reader picks in its card`, async ({ page }) => {
    await visit(page, integrationHref(slug));
    const demo = demoOf(page);
    await demo.scrollIntoViewIfNeeded();
    await chartsDrawn(page);
    const theme = page.getByRole("combobox", { name: "Chart theme" });
    await theme.selectOption("light");
    await expect(page.locator("main [data-chart-area]")).toHaveAttribute("data-theme", "light");
    await chartsDrawn(page);
    const before = await drawing(demo);
    await theme.selectOption("dark");
    await expect.poll(() => drawing(demo)).not.toEqual(before);
  });

test("Build with AI opens the prompt for the page's own integration", async ({ page }) => {
  await visit(page, integrationHref("zustand"));
  await card(page).getByRole("button", { name: "Build with AI" }).click();
  await expect(tab(page, "Install")).toHaveAttribute("aria-selected", "true");
  await expect(tab(page, "AI prompt")).toHaveAttribute("aria-selected", "true");
  await expect(shownCode(page)).toContainText("FusionCharts with Zustand");
});

test("a menu inside a demo works in fullscreen, and the first Escape closes only the menu", async ({ page }) => {
  await visit(page, integrationHref("shadcn-ui"));
  await chartsDrawn(page);
  await card(page).getByRole("button", { name: /fullscreen/i }).click();
  const full = page.locator("main section[data-full]");
  await expect(full).toHaveCount(1);
  await demoOf(page).getByRole("combobox", { name: "Country" }).click();
  await expect(page.getByRole("option", { name: "Germany" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("option", { name: "Germany" })).toHaveCount(0);
  await expect(full).toHaveCount(1);
  await page.keyboard.press("Escape");
  await expect(full).toHaveCount(0);
});

test("an open tile closes on Escape, and fullscreen stays", async ({ page }) => {
  await visit(page, integrationHref("motion"));
  await chartsDrawn(page);
  await card(page).getByRole("button", { name: /fullscreen/i }).click();
  await demoOf(page).getByRole("button", { name: /Japan/ }).click();
  await expect(demoOf(page).getByRole("button", { name: "Close" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(demoOf(page).getByRole("button", { name: "Close" })).toHaveCount(0);
  await expect(page.locator("main section[data-full]")).toHaveCount(1);
});
