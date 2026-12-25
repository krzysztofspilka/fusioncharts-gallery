import { expect, test, type Page } from "@playwright/test";
import { join } from "node:path";
import { CONNECTOR_COUNT, CONNECTOR_SECTIONS, CONNECTORS_TAGLINE, connectorId, countIn, routeLine, searchText } from "@/lib/connectors";
import { CONNECTOR_PAGES, connectorHref, connectorNeighbours, type DemoKind } from "@/lib/connectors/pages";
import {
  GEOJSON_FILE,
  JSONP_FILES,
  MAP_REGIONS,
  ODATA_QUERIES,
  PUSH_RANGE,
  SALES_FILES,
  SAMPLE_FILES,
  SAMPLE_TABLES,
  SHEET_ADDRESS,
  SHEET_FILE,
  TABLE_SAMPLE,
  TOPOJSON_FILE,
  fileName,
  liveRows,
} from "@/lib/connectors/samples";
import { FEED_PATH } from "@/lib/edge/connector-feed";
import { ROUTES } from "@/lib/routes";
import { chartsDrawn, collectErrors, hydrated, visit, withBase } from "./helpers";

/**
 * The Connectors section: the menu item, every tile of the catalog, the sidebar that lists and finds them, and the
 * live page of each connector that has one, with its demo. The numbers come from the catalog itself, so the spec
 * follows whatever it holds.
 */

const isDesktop = (page: Page) => (page.viewportSize()?.width ?? 0) >= 1024;

const ENTRIES = CONNECTOR_SECTIONS.flatMap((section) => section.groups.flatMap((group) => group.items.map((item) => ({ item, group, section }))));

/** The section's list in the sidebar, opening the drawer first on a phone. */
async function sidebarList(page: Page) {
  if (!isDesktop(page)) await page.getByRole("button", { name: /^open .*menu$/i }).click();
  const list = page.getByRole("navigation", { name: "Connector list" }).filter({ visible: true });
  await expect(list).toBeVisible();
  return list;
}

test("the menu item opens the page", async ({ page }) => {
  await visit(page, ROUTES.charts);
  if (isDesktop(page)) {
    await page.getByRole("navigation", { name: "Primary" }).getByRole("link", { name: /^Connectors/ }).click();
  } else {
    await page.getByRole("button", { name: "Site menu" }).click();
    await page.getByRole("menuitem", { name: /^Connectors/ }).click();
  }
  await expect(page).toHaveURL(withBase(ROUTES.connectors));
  await hydrated(page);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Connectors");
  if (isDesktop(page)) {
    await expect(page.getByRole("navigation", { name: "Primary" }).getByRole("link", { name: /^Connectors/ })).toHaveAttribute("aria-current", "page");
  }
});

test("every connector has a tile in its section, with no horizontal overflow", async ({ page }) => {
  const errors = collectErrors(page);
  await visit(page, ROUTES.connectors);

  await expect(page.locator("main [data-connector]")).toHaveCount(CONNECTOR_COUNT);
  for (const section of CONNECTOR_SECTIONS) {
    const block = page.locator(`main section#${section.id}`);
    await expect(block.getByRole("heading", { level: 2 })).toHaveText(section.title);
    await expect(block.locator("[data-connector]")).toHaveCount(countIn(section));
    await expect(block.getByRole("heading", { level: 3 })).toHaveText(section.groups.map((g) => g.title));
  }
  // The header, then straight to the catalog: one line under the title, and none under a section's heading.
  await expect(page.locator("main header p")).toHaveText(CONNECTORS_TAGLINE);
  await expect(page.locator("main").getByRole("heading", { level: 2 })).toHaveText(CONNECTOR_SECTIONS.map((section) => section.title));
  await expect(page.locator("main dl")).toHaveCount(0);
  for (const section of CONNECTOR_SECTIONS) await expect(page.locator(`main section#${section.id} > div:first-child > *`)).toHaveCount(1);
  await expect(page.locator("main")).toContainText("Product names are trademarks of their owners.");

  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(0);
  expect(errors).toEqual([]);
});

test("each tile says how it connects, and opens its live page or its official documentation", async ({ page }) => {
  await visit(page, ROUTES.connectors);
  const first = ENTRIES[0];
  const tile = page.locator(`main #${connectorId(first.section, first.item)}`);
  await expect(tile).toContainText(first.item.name);
  await expect(tile).toContainText(first.item.how);
  await expect(tile).toContainText(routeLine(first.item));

  const links = await page.locator("main [data-connector] a").evaluateAll((all) =>
    all.map((a) => ({ href: a.getAttribute("href") ?? "", target: a.getAttribute("target"), rel: a.getAttribute("rel") ?? "" })),
  );
  // A connector with a live page links to it; every other tile links to its documentation, then to its guide.
  expect(links.map((l) => l.href)).toEqual(ENTRIES.flatMap((e) => (e.item.page ? [withBase(connectorHref(e.item.page))] : [e.item.docs, ...(e.item.guide ? [e.item.guide] : [])])));
  const own = new Set(CONNECTOR_PAGES.map((p) => withBase(connectorHref(p.slug))));
  for (const link of links) {
    if (own.has(link.href)) {
      // A page of this site opens in the same tab.
      expect(link.target, link.href).toBeNull();
      continue;
    }
    expect(link.href).toMatch(/^https:\/\//);
    expect(link.target, link.href).toBe("_blank");
    expect(link.rel, link.href).toContain("noopener");
  }
  expect(links.filter((l) => own.has(l.href))).toHaveLength(CONNECTOR_PAGES.length);
});

test("a tile with a live page opens it in the same tab", async ({ page, context }) => {
  await visit(page, ROUTES.connectors);
  const target = CONNECTOR_PAGES[CONNECTOR_PAGES.length - 1];
  await page.locator(`main #${connectorId(target.section, target.item)}`).click();
  await expect(page).toHaveURL(withBase(connectorHref(target.slug)));
  await hydrated(page);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(target.item.name);
  expect(context.pages()).toHaveLength(1);
});

test("the sidebar lists every connector, finds one by name and jumps to its tile", async ({ page }) => {
  await visit(page, ROUTES.connectors);
  const list = await sidebarList(page);
  await expect(list.locator("li[data-q]")).toHaveCount(CONNECTOR_COUNT);

  // The filter looks for the whole phrase in a row's text, as the sidebar's script does.
  const target = ENTRIES.find((e) => e.section.id === CONNECTOR_SECTIONS[CONNECTOR_SECTIONS.length - 1].id)!;
  const query = target.item.name.toLowerCase();
  const hits = ENTRIES.filter((e) => searchText(e.item, e.group, e.section).includes(query));
  const filter = page.getByRole("searchbox", { name: "Find a connector" }).filter({ visible: true });
  await filter.fill(query);
  await expect(list.locator("li[data-q]:not([hidden])")).toHaveCount(hits.length);

  const id = connectorId(target.section, target.item);
  await list.locator(`a[href$="#${id}"]`).click();
  await expect(page).toHaveURL(new RegExp(`#${id}$`));
  await expect(page.locator(`main #${id}`)).toBeInViewport();
});

test("the sidebar's rows for live pages open them, and mark the page the reader is on", async ({ page }) => {
  const [first, second] = CONNECTOR_PAGES;
  await visit(page, ROUTES.connectors);
  let list = await sidebarList(page);
  await expect(list.locator('a[aria-current="page"]')).toHaveText("Overview");
  for (const entry of CONNECTOR_PAGES) await expect(list.locator(`li[data-q] a[href="${withBase(connectorHref(entry.slug))}"]`)).toHaveText(entry.item.name);

  await list.locator(`li[data-q] a[href="${withBase(connectorHref(first.slug))}"]`).click();
  await expect(page).toHaveURL(withBase(connectorHref(first.slug)));
  await hydrated(page);
  list = await sidebarList(page);
  await expect(list.locator('a[aria-current="page"]')).toHaveText(first.item.name);
  // From a live page, a row without one still jumps to its tile in the catalog.
  await expect(list.locator(`li[data-q] a[href="${withBase(connectorHref(second.slug))}"]`)).not.toHaveAttribute("aria-current", "page");
  const other = ENTRIES.find((e) => !e.item.page)!;
  await expect(list.locator(`li[data-q] a[href="${withBase(ROUTES.connectors)}#${connectorId(other.section, other.item)}"]`)).toHaveText(other.item.name);
});

test("a sidebar search with no match says so", async ({ page }) => {
  await visit(page, ROUTES.connectors);
  const list = await sidebarList(page);
  await page.getByRole("searchbox", { name: "Find a connector" }).filter({ visible: true }).fill("zzzz-no-such-connector");
  await expect(list.locator("li[data-q]:not([hidden])")).toHaveCount(0);
  await expect(list.getByText("No connectors match")).toBeVisible();
});

/* Live pages --------------------------------------------------------------------------------------------- */

/** What a test reads from the page's one chart, through FusionCharts' own API. */
type Reading = "first value" | "caption" | "regions" | "last row" | "time axis end";

function readChart(page: Page, what: Reading): Promise<string | number | null> {
  return page.evaluate((reading) => {
    interface DrawnChart {
      disposed?: boolean;
      getJSONData: () => { chart?: Record<string, string>; data?: unknown };
      getTimeSelection?: () => { start: number; end: number };
    }
    const items = (window as unknown as { FusionCharts?: { items: Record<string, DrawnChart> } }).FusionCharts?.items ?? {};
    const chart = Object.values(items).find((c) => !c.disposed);
    if (!chart) return null;
    const { chart: settings, data } = chart.getJSONData();
    if (reading === "caption") return settings?.caption ?? null;
    if (reading === "first value") return (data as { value: string }[] | undefined)?.[0]?.value ?? null;
    if (reading === "regions") return (data as { id: string; value: string }[]).map((d) => `${d.id}=${d.value}`).join(",");
    // A time-series chart holds its rows in a table: the date first, then the values.
    if (reading === "last row") return (data as { getData: () => { data: unknown[][] } }).getData().data.at(-1)?.slice(1, 3).join(",") ?? null;
    return chart.getTimeSelection?.().end ?? null;
  }, what);
}

const firstValue = (page: Page) => readChart(page, "first value");
const caption = (page: Page) => readChart(page, "caption");

/** The text beside a readout's name, such as "Asked". */
const readout = (page: Page, name: string) => page.locator("main [data-connector-demo] dt", { hasText: new RegExp(`^${name}$`) }).locator("xpath=following-sibling::dd[1]");
const count = async (page: Page, name: string) => Number(((await readout(page, name).textContent()) ?? "").replace(/\D/g, ""));

/** Sets a slider with the keyboard: arrow keys from where it stands. */
async function nudge(page: Page, name: string | RegExp, by: number) {
  await page.getByRole("slider", { name }).focus();
  for (let i = 0; i < Math.abs(by); i++) await page.keyboard.press(by > 0 ? "ArrowRight" : "ArrowLeft");
}

/** Text typed into the box, and what the chart then shows for its first value. */
async function editsRedraw(page: Page, label: string, name: string, swap: (text: string) => string, shown: string, broken: (text: string) => string) {
  const box = page.getByLabel(label);
  const sample = await box.inputValue();
  const before = await firstValue(page);
  expect(before).not.toBe(shown);
  await box.fill(swap(sample));
  await expect.poll(() => firstValue(page)).toBe(shown);
  await expect(page.getByRole("status").filter({ hasText: `Valid ${name}` })).toBeVisible();

  // Text the chart can't read says so in a short line, and the last good chart stays.
  await box.fill(broken(swap(sample)));
  await expect(page.getByRole("status").filter({ hasText: `not valid ${name} yet` })).toBeVisible();
  await expect(box).toHaveAttribute("aria-invalid", "true");
  await page.waitForTimeout(600);
  expect(await firstValue(page)).toBe(shown);

  await page.getByRole("button", { name: "Reset" }).click();
  await expect(box).toHaveValue(sample);
  await expect.poll(() => firstValue(page)).toBe(before);
}

/** A file picked from the three, and the chart then drawing that file, fetched from the address the page shows. */
async function picksFile(page: Page, format: "json" | "xml") {
  const [first, second, third] = SAMPLE_FILES;
  await expect.poll(() => caption(page)).toBe(first.title);
  const fetched: string[] = [];
  page.on("request", (request) => {
    if (request.url().includes(third[format]) || request.url().includes(second[format])) fetched.push(new URL(request.url()).pathname);
  });
  await page.getByRole("radio", { name: fileName(third[format]) }).click();
  await expect.poll(() => caption(page)).toBe(third.title);
  await expect(readout(page, "Address")).toHaveText(withBase(third[format]));
  const link = page.getByRole("link", { name: `Open ${fileName(third[format])}` });
  await expect(link).toHaveAttribute("href", withBase(third[format]));
  await expect(link).toHaveAttribute("target", "_blank");
  // The arrow keys choose within the group, as in any radio group.
  await page.keyboard.press("ArrowLeft");
  await expect(page.getByRole("radio", { name: fileName(second[format]) })).toHaveAttribute("aria-checked", "true");
  await expect.poll(() => caption(page)).toBe(second.title);
  // The chart fetched each file itself, once.
  expect(fetched).toEqual([withBase(third[format]), withBase(second[format])]);
  expect((await page.request.get(withBase(third[format]))).status()).toBe(200);
}

/** Picks a column from one of the demos' menus, by its name. */
const pick = (page: Page, menu: string, column: string) => page.locator("main [data-connector-demo]").getByLabel(menu, { exact: true }).selectOption(column);

/** A text box of data in a shape the chart can't read: an edit redraws, broken text keeps the chart, a menu changes the column. */
async function parsesText(page: Page, label: string, swap: [string, string], broken: string, problem: RegExp, menu: [string, string, string]) {
  const box = page.getByLabel(label);
  const sample = await box.inputValue();
  await expect.poll(() => firstValue(page)).toBe("4200");
  await box.fill(sample.replace(swap[0], swap[1]));
  await expect.poll(() => firstValue(page)).toBe("9900");

  await box.fill(broken);
  await expect(page.getByRole("status").filter({ hasText: problem })).toBeVisible();
  await expect(box).toHaveAttribute("aria-invalid", "true");
  await page.waitForTimeout(600);
  expect(await firstValue(page)).toBe("9900");

  await page.getByRole("button", { name: "Reset" }).click();
  await expect(box).toHaveValue(sample);
  await expect.poll(() => firstValue(page)).toBe("4200");
  await pick(page, menu[0], menu[1]);
  await expect.poll(() => firstValue(page)).toBe(menu[2]);
}

/** A page that reads one sample file of this site: the file's text shows, the chart draws it, a menu changes the column. */
async function readsFile(page: Page, file: string, first: string, column: [string, string]) {
  const text = await (await page.request.get(withBase(file))).text();
  await expect(page.locator("main [data-connector-demo] pre")).toHaveText(text.replace(/\r\n/g, "\n"));
  await expect(page.getByRole("link", { name: `Open ${fileName(file)}` })).toHaveAttribute("href", withBase(file));
  await expect.poll(() => firstValue(page)).toBe(first);
  await pick(page, "Column to draw", column[0]);
  await expect.poll(() => firstValue(page)).toBe(column[1]);
}

/** Puts cells on the real clipboard, as a spreadsheet does: tab-separated text, and an HTML table when one is given. */
async function copyCells(page: Page, text: string, html?: string) {
  await page.context().grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.evaluate(
    async ([plain, table]) => {
      const parts: Record<string, Blob> = { "text/plain": new Blob([plain], { type: "text/plain" }) };
      if (table) parts["text/html"] = new Blob([table], { type: "text/html" });
      await navigator.clipboard.write([new ClipboardItem(parts)]);
    },
    [text, html ?? ""] as const,
  );
}

/** What the reader does on each page's demo, and what the chart must then show. */
const DEMOS: Record<DemoKind, (page: Page) => Promise<void>> = {
  json: (page) => editsRedraw(page, "JSON passed to the chart", "JSON", (text) => text.replace('"value": "42"', '"value": "99"'), "99", (text) => text.slice(0, -2)),
  xml: (page) => editsRedraw(page, "XML string passed to the chart", "XML", (text) => text.replace('value="620"', 'value="777"'), "777", (text) => text.replace("</chart>", "</chart")),
  jsonurl: (page) => picksFile(page, "json"),
  xmlurl: (page) => picksFile(page, "xml"),

  async map(page) {
    const [region] = MAP_REGIONS;
    const value = () => readChart(page, "regions");
    expect(await value()).toContain(`${region.id}=${region.value}`);
    await nudge(page, new RegExp(region.name), -5);
    await expect(page.locator("main [data-connector-demo] output").first()).toHaveText(String(region.value - 5));
    await expect.poll(value).toContain(`${region.id}=${region.value - 5}`);
    // The map writes each region's id and value on it.
    await expect(page.locator("main .fc-canvas svg text", { hasText: new RegExp(`^${region.id} ${region.value - 5}$`) })).toBeVisible();
    // Every region has its own slider, named with its id.
    await expect(page.getByRole("slider")).toHaveCount(MAP_REGIONS.length);
  },

  async table(page) {
    const [daily, hourly] = SAMPLE_TABLES;
    const lastRow = () => readChart(page, "last row");
    const last = daily.rows[daily.rows.length - 1];
    await expect.poll(lastRow).toBe(`${last[1]},${last[2]}`);
    const cell = page.getByRole("spinbutton", { name: `${daily.schema[1].name} on ${last[0]}` });
    await cell.fill("60");
    await expect.poll(lastRow).toBe(`60,${last[2]}`);

    await page.getByRole("radio", { name: hourly.label }).click();
    const lastHour = hourly.rows[hourly.rows.length - 1];
    await expect.poll(lastRow).toBe(`${lastHour[1]},${lastHour[2]}`);
    await expect(page.locator("main .fc-canvas svg text", { hasText: hourly.caption })).toBeVisible();
    await expect(page.getByRole("columnheader", { name: new RegExp(`^${hourly.schema[1].name}`) })).toBeVisible();
    // The first table keeps the reader's number.
    await page.getByRole("radio", { name: daily.label }).click();
    await expect(cell).toHaveValue("60");
    await expect.poll(lastRow).toBe(`60,${last[2]}`);
  },

  async polling(page) {
    const asks: string[] = [];
    page.on("request", (request) => {
      if (new URL(request.url()).pathname === withBase(FEED_PATH)) asks.push(request.url());
    });
    await expect(readout(page, "Address")).toHaveText(withBase(FEED_PATH));
    await expect.poll(() => count(page, "Asked"), { timeout: 20_000 }).toBeGreaterThanOrEqual(2);
    await expect(readout(page, "Last answer")).toHaveText(/^&label=\d\d:\d\d:\d\d&value=-?[\d.]+\|-?[\d.]+$/);
    expect(asks.length).toBeGreaterThanOrEqual(2);

    // Paused: no more asks, until Resume.
    await page.getByRole("button", { name: "Pause" }).click();
    await expect(page.getByRole("status").filter({ hasText: "Paused" })).toBeVisible();
    await page.waitForTimeout(700);
    const held = asks.length;
    await page.waitForTimeout(3_500);
    expect(asks.length).toBe(held);
    await page.getByRole("button", { name: "Resume" }).click();
    await expect.poll(() => asks.length, { timeout: 20_000 }).toBeGreaterThan(held);

    // A hidden tab stops the asking as well, and a tab shown again carries on.
    const setHidden = (hidden: boolean) =>
      page.evaluate((to) => {
        Object.defineProperty(document, "visibilityState", { value: to ? "hidden" : "visible", configurable: true });
        document.dispatchEvent(new Event("visibilitychange"));
      }, hidden);
    await setHidden(true);
    await expect(page.getByRole("status").filter({ hasText: "Waiting for the tab" })).toBeVisible();
    await page.waitForTimeout(700);
    const whileHidden = asks.length;
    await page.waitForTimeout(3_500);
    expect(asks.length).toBe(whileHidden);
    await setHidden(false);
    await expect.poll(() => asks.length, { timeout: 20_000 }).toBeGreaterThan(whileHidden);
  },

  async push(page) {
    const reading = PUSH_RANGE.start + 7;
    await nudge(page, "Reading to send", 7);
    await page.getByRole("button", { name: "Send a reading" }).click();
    await expect(readout(page, "Last message")).toHaveText(new RegExp(`^&label=\\d\\d:\\d\\d:\\d\\d&value=${reading}$`));
    await expect(readout(page, "Sent")).toHaveText("1 reading");
    // The chart writes each column's value above it.
    await expect(page.locator("main .fc-canvas svg text", { hasText: new RegExp(`^${reading}$`) })).toBeVisible();

    const auto = page.getByRole("switch", { name: "Send automatically" });
    await auto.click();
    await expect(auto).toHaveAttribute("aria-checked", "true");
    await expect.poll(() => count(page, "Sent"), { timeout: 20_000 }).toBeGreaterThanOrEqual(4);
    await auto.click();
    await expect(auto).toHaveAttribute("aria-checked", "false");
    const sent = await count(page, "Sent");
    await page.waitForTimeout(2_500);
    expect(await count(page, "Sent")).toBe(sent);
  },

  async "live-rows"(page) {
    const start = liveRows().length;
    const end = async () => Number(await readChart(page, "time axis end"));
    await expect(readout(page, "Rows")).toHaveText(String(start));
    const before = await end();
    await page.getByRole("button", { name: "Add a row" }).click();
    await expect(readout(page, "Rows")).toHaveText(String(start + 1));
    await expect(readout(page, "Last row")).toHaveText(/^\["\d{4}-\d\d-\d\d", \d+, \d+\]$/);
    // The chart's time axis moves on to the new row's day.
    await expect.poll(end, { timeout: 20_000 }).toBeGreaterThan(before);

    const auto = page.getByRole("switch", { name: "Add rows automatically" });
    await auto.click();
    await expect.poll(() => count(page, "Rows"), { timeout: 20_000 }).toBeGreaterThanOrEqual(start + 4);
    await auto.click();
    const rows = await count(page, "Rows");
    await page.waitForTimeout(2_500);
    expect(await count(page, "Rows")).toBe(rows);
  },

  csv: (page) => parsesText(page, "CSV the page parses", ["North,4200", "North,9900"], "Region,Sales", /needs a row of column names/, ["Column to draw", "Orders", "310"]),
  records: (page) => parsesText(page, "JSON in its own structure", ['"Sales": 4200', '"Sales": 9900'], '[{ "Region": "North", ', /not valid JSON yet/, ["Value field", "Returns", "24"]),

  async jsonp(page) {
    const [first, second] = JSONP_FILES;
    await expect.poll(() => caption(page)).toBe(first.title);
    await expect(readout(page, "Calls so far")).toHaveText("1");
    // The file arrives as a script, which the page added with a script tag.
    const loaded = page.waitForRequest((request) => new URL(request.url()).pathname === withBase(second.path));
    await page.getByRole("radio", { name: fileName(second.path) }).click();
    expect((await loaded).resourceType()).toBe("script");
    await expect.poll(() => caption(page)).toBe(second.title);
    await expect(readout(page, "Script address")).toHaveText(withBase(second.path));
    await expect(readout(page, "Calls so far")).toHaveText("2");
    // No script of the page is inline: the loader is a tag with an address, as the site's policy asks.
    await expect(page.locator(`head script[src="${withBase(second.path)}"]`)).toHaveCount(1);
    await expect(page.locator(`head script[src="${withBase(first.path)}"]`)).toHaveCount(0);
  },

  async "html-table"(page) {
    const [head, firstRow] = TABLE_SAMPLE;
    await expect.poll(() => firstValue(page)).toBe(firstRow[1]);
    // Real typing in a cell of the table, which the page then reads back from the document.
    const cell = page.getByRole("textbox", { name: `${head[1]} for ${firstRow[0]}` });
    await cell.click();
    await page.keyboard.press("ControlOrMeta+A");
    await page.keyboard.type("77");
    await expect.poll(() => firstValue(page)).toBe("77");
    await expect(page.locator("main [data-connector-demo] table tbody tr").first().locator("td").nth(1)).toHaveText("77");
    await pick(page, "Column to draw", head[2]);
    await expect.poll(() => firstValue(page)).toBe(firstRow[2]);
    // The label column is read from the table as well.
    await page.getByRole("textbox", { name: `${head[0]} of the row ${firstRow[0]}` }).fill("Help desk");
    await expect(page.locator("main .fc-canvas svg text", { hasText: /^Help desk$/ })).toBeVisible();
  },

  async geojson(page) {
    const [region] = MAP_REGIONS;
    await expect(readout(page, "Address")).toHaveText(withBase(GEOJSON_FILE));
    await expect(readout(page, "Features")).toHaveText(String(MAP_REGIONS.length));
    await expect.poll(() => readChart(page, "regions")).toContain(`${region.id}=${region.value}`);
    await pick(page, "Property to draw", "staff");
    await expect.poll(() => readChart(page, "regions")).toContain(`${region.id}=640`);
    await expect(page.locator("main .fc-canvas svg text", { hasText: new RegExp(`^${region.id} 640$`) })).toBeVisible();
  },

  async topojson(page) {
    await expect(readout(page, "Address")).toHaveText(withBase(TOPOJSON_FILE));
    // The two steps: what the file holds, then what it converts to.
    await expect(readout(page, "1. The file")).toHaveText("A topology: 4 regions that share 8 arcs");
    await expect(readout(page, "2. Converted")).toHaveText("4 GeoJSON features, each with its own outline");
    await expect.poll(() => firstValue(page)).toBe("38");
    await pick(page, "Property to draw", "staff");
    await expect.poll(() => firstValue(page)).toBe("210");
  },

  "server-csv": (page) => readsFile(page, SALES_FILES.csv, "4200", ["Orders", "310"]),
  "server-json": (page) => readsFile(page, SALES_FILES.json, "4200", ["Returns", "24"]),

  async sheet(page) {
    await expect(readout(page, "A real sheet's address")).toHaveText(SHEET_ADDRESS);
    await expect(page.locator("main [data-connector-demo]")).toContainText("saved in the format a published sheet returns");
    // A number the sheet shows as 12,400 arrives in quotes, and is still a number to the chart.
    await readsFile(page, SHEET_FILE, "12400", ["Revenue, USD", "8250"]);
  },

  async disk(page) {
    const demo = page.locator("main [data-connector-demo]");
    await expect(demo).toContainText("Pick a file, or drop one on the box.");
    for (const file of [SALES_FILES.csv, SALES_FILES.json]) {
      const link = demo.getByRole("link", { name: fileName(file), exact: true });
      await expect(link).toHaveAttribute("href", withBase(file));
      await expect(link).toHaveAttribute("download", fileName(file));
    }
    // A file picked from disk, through the file input.
    const input = page.getByLabel("A CSV or JSON file");
    await input.setInputFiles(join(process.cwd(), "public", SALES_FILES.csv));
    await expect(readout(page, "File")).toHaveText(/^sales\.csv, \d+ bytes$/);
    await expect(readout(page, "Rows")).toHaveText("5");
    await expect.poll(() => firstValue(page)).toBe("4200");
    await pick(page, "Column to draw", "Returns");
    await expect.poll(() => firstValue(page)).toBe("24");

    // A file dropped on the box: a JSON list this time, with other numbers.
    const dropped = JSON.stringify([
      { City: "Lima", Visitors: 321 },
      { City: "Oslo", Visitors: 123 },
    ]);
    const transfer = await page.evaluateHandle((text) => {
      const data = new DataTransfer();
      data.items.add(new File([text], "visitors.json", { type: "application/json" }));
      return data;
    }, dropped);
    await demo.locator("[data-drop-area]").dispatchEvent("dragover", { dataTransfer: transfer });
    await demo.locator("[data-drop-area]").dispatchEvent("drop", { dataTransfer: transfer });
    await expect(readout(page, "File")).toHaveText(/^visitors\.json, \d+ bytes$/);
    await expect.poll(() => firstValue(page)).toBe("321");

    // A file the page can't read says so, and draws nothing.
    await input.setInputFiles({ name: "notes.json", mimeType: "application/json", buffer: Buffer.from("not a list") });
    await expect(page.getByRole("status").filter({ hasText: "could not read rows from this file" })).toBeVisible();
    await expect(demo.locator(".fc-canvas svg")).toHaveCount(0);
  },

  async paste(page) {
    const demo = page.locator("main [data-connector-demo]");
    const box = page.getByLabel("Paste cells here");
    await expect(readout(page, "Read from")).toHaveText("Nothing yet");

    // The sample, for a reader with nothing to paste.
    await page.getByRole("button", { name: "Use sample" }).click();
    await expect(readout(page, "Read from")).toHaveText("The sample");
    await expect.poll(() => firstValue(page)).toBe(TABLE_SAMPLE[1][1]);
    await page.getByRole("button", { name: "Clear" }).click();
    await expect(demo.locator(".fc-canvas svg")).toHaveCount(0);

    // A real paste of tab-separated text, from the clipboard, with the keyboard.
    await copyCells(page, "City\tVisitors\tGuides\r\nLima\t321\t12\r\nOslo\t123\t7\r\n");
    await box.click();
    await page.keyboard.press("ControlOrMeta+V");
    await expect(readout(page, "Read from")).toHaveText("The tab-separated text on the clipboard");
    await expect(readout(page, "Rows")).toHaveText("2");
    await expect.poll(() => firstValue(page)).toBe("321");
    await pick(page, "Column to draw", "Guides");
    await expect.poll(() => firstValue(page)).toBe("12");

    // A real paste of what a spreadsheet copies: the same cells as an HTML table too, which the page reads first.
    await copyCells(page, "Team\tWins\nRed\t1\nBlue\t2", "<meta charset='utf-8'><table><tr><td>Team</td><td>Wins</td></tr><tr><td>Red</td><td>41</td></tr><tr><td>Blue</td><td>42</td></tr></table>");
    await box.click();
    await page.keyboard.press("ControlOrMeta+A");
    await page.keyboard.press("ControlOrMeta+V");
    await expect(readout(page, "Read from")).toHaveText("The HTML table on the clipboard");
    await expect(box).toHaveValue("Team\tWins\nRed\t41\nBlue\t42");
    await expect.poll(() => firstValue(page)).toBe("41");
  },

  async odata(page) {
    const [all, top] = ODATA_QUERIES;
    await expect(readout(page, "Stands for")).toHaveText(all.address);
    await expect(readout(page, "Rows")).toHaveText("8");
    await expect(page.locator("main [data-connector-demo]")).toContainText("saved in OData's JSON format");
    const fetched = page.waitForRequest((request) => new URL(request.url()).pathname === withBase(top.file));
    await page.getByRole("radio", { name: top.label }).click();
    // The page fetches the saved answer from this site, never the address it stands for.
    expect(new URL((await fetched).url()).origin).toBe(new URL(page.url()).origin);
    await expect(readout(page, "Stands for")).toHaveText(top.address);
    await expect(readout(page, "Rows")).toHaveText("5");
    await expect(page.getByRole("link", { name: `Open ${fileName(top.file)}` })).toHaveAttribute("href", withBase(top.file));
    await expect.poll(() => firstValue(page)).toBe("412");
    await pick(page, "Value to draw", "Rating");
    await expect.poll(() => firstValue(page)).toBe("4.6");
  },
};

/** The demos that draw nothing until the reader hands them data. */
const STARTS_EMPTY: readonly DemoKind[] = ["disk", "paste"];

for (const entry of CONNECTOR_PAGES) {
  const { item } = entry;
  const path = connectorHref(entry.slug);

  test(`${item.name}: its page, its links and its live demo`, async ({ page }) => {
    const errors = collectErrors(page);
    await visit(page, path);

    await expect(page.getByRole("heading", { level: 1 })).toHaveText(item.name);
    await expect(page.locator("main header p")).toHaveText(item.how);
    const crumbs = page.getByRole("navigation", { name: "Breadcrumb" });
    await expect(crumbs.getByRole("link", { name: "Connectors" })).toHaveAttribute("href", withBase(ROUTES.connectors));
    await expect(crumbs.locator('[aria-current="page"]')).toHaveText(item.name);
    await expect(page.locator("main").getByRole("link", { name: "Open as Markdown" })).toHaveAttribute("href", withBase(`${path}.md`));
    // The documentation link reads "Read docs", and says where it goes to a screen reader.
    const docs = page.locator("main").getByRole("link", { name: `Read docs for ${item.name}`, exact: true });
    await expect(docs).toHaveText(/^\s*Read docs/);
    await expect(docs).toHaveAttribute("href", item.docs);
    await expect(docs).toHaveAttribute("target", "_blank");
    await expect(docs).toHaveAttribute("rel", /noopener/);
    // The tile keeps its route line; the page does not repeat it.
    await expect(page.locator("main")).not.toContainText(routeLine(item));

    // Previous and next, among the live pages only.
    const { prev, next } = connectorNeighbours(entry.slug);
    for (const [rel, neighbour] of [["prev", prev], ["next", next]] as const) {
      const link = page.locator(`main a[rel="${rel}"]`);
      if (neighbour) await expect(link).toHaveAttribute("href", withBase(neighbour.href));
      else await expect(link).toHaveCount(0);
    }
    // The sidebar marks the page, whether its panel is open or folded away on a phone.
    await expect(page.locator('aside[data-sidebar="connectors"] nav a[aria-current="page"]')).toHaveText(item.name);

    // How it works comes first: the page's own lines, then the code. Then the demo to try.
    await expect(page.locator("main").getByRole("heading", { level: 2 })).toHaveText(["How it works", "Try it"]);
    const how = page.locator("main section", { has: page.getByRole("heading", { level: 2, name: "How it works" }) });
    await expect(how.locator("ul > li")).toHaveText(entry.steps.map((step) => step.replace(/`/g, "")));
    const blocks = [entry.code, ...(entry.also ? [entry.also] : [])];
    await expect(how.locator("figure figcaption > span")).toHaveText(blocks.map((block) => block.label));
    await expect(how.locator("pre").first()).toContainText(entry.code.code.split("\n")[0]);

    // The demo: it says once that its data is sample data, its chart draws, and it answers the reader.
    const demo = page.locator("main [data-connector-demo]");
    await expect(demo.getByText(/^Sample data/)).toHaveCount(1);
    if (STARTS_EMPTY.includes(entry.demo)) await expect(demo.locator(".fc-canvas svg")).toHaveCount(0);
    else {
      await chartsDrawn(page);
      await expect(demo.locator(".fc-canvas svg")).toHaveCount(1);
    }
    await DEMOS[entry.demo](page);

    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(0);
    expect(errors).toEqual([]);
  });
}

test("the sample feed answers in the real-time chart's format, and each live page has a Markdown twin", async ({ request }) => {
  const feed = await request.get(withBase(`${FEED_PATH}?num=0.5`));
  expect(feed.status()).toBe(200);
  expect(await feed.text()).toMatch(/^&label=\d\d:\d\d:\d\d&value=-?[\d.]+\|-?[\d.]+$/);

  for (const entry of CONNECTOR_PAGES) {
    const twin = await request.get(withBase(`${connectorHref(entry.slug)}.md`));
    expect(twin.status(), entry.slug).toBe(200);
    const text = await twin.text();
    expect(text, entry.slug).toContain(`\n# ${entry.item.name}\n`);
    expect(text, entry.slug).toContain("\n## How it works\n");
  }
});
