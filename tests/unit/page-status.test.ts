import { describe, expect, it } from "vitest";
import { pageStatus, STATUS_TEXT } from "@/lib/page-status";
import { boardHtml, categories, columns, countTasks, pageStages, projectHtml, STAGES } from "@/lib/roadmap";

/** A board of our own, as the real one is edited by hand and may say anything. */
const BOARD = `
<!-- <li><h3><a href="/wrong">An example</a></h3><b>#example</b></li> -->
<section id="project"><dl><div><dt>Date</dt><dd>Soon</dd></div></dl></section>
<section id="ideas"><h2>New ideas</h2><ul></ul></section>
<section id="backlog"><h2>Backlog</h2><ul>
  <li><h3>Rebuild something</h3><p>With <a href="/linked">a link in the text</a>.</p><b>#feature</b></li>
  <li><h3><a href="/docs/api/">API</a></h3><b>#content</b></li>
</ul></section>
<section id="progress"><h2>In progress</h2><ul>
  <li><h3><a href="/">Home</a></h3><b>#content</b></li>
  <li><h3><a href="/docs">Docs</a></h3><b> #content </b>
</ul></section>
<section id="qa"><h2>Internal QA</h2><ul>
  <li><h3><a href="/demos/charts">Charts</a></h3><b>#content</b></li>
  <li><h3><a href="https://example.test/">Elsewhere</a></h3><p>To do:</p><ul><li>One</li><li>Two</li></ul><b>#design</b></li>
</ul></section>
<section id="done"><h2>Done</h2><ul></ul></section>`;

describe("the board", () => {
  it("gives each list its own tasks, and skips the examples in comments", () => {
    expect(columns(BOARD).map(({ stage, html }) => [stage, countTasks(html)])).toEqual([["ideas", 0], ["backlog", 2], ["progress", 2], ["qa", 2], ["done", 0]]);
    expect(categories(BOARD)).toEqual(["#content", "#design", "#feature"]);
    expect(boardHtml(BOARD)).not.toContain("example</b>");
    expect(projectHtml(BOARD)).toContain("Soon");
    expect(projectHtml(BOARD)).not.toContain("New ideas");
  });

  it("is a page's stage where a title links to it, for the pages under it too", () => {
    const pages = pageStages(BOARD);
    expect([...pages]).toEqual([["/docs/api", "backlog"], ["/", "progress"], ["/docs", "progress"], ["/demos/charts", "qa"]]);
    const stage = (path: string) => pageStatus(path, pages);
    expect(stage("/docs/charts/column")).toBe("progress");
    // The longest address wins, Home covers itself alone, and a page without a card is not started.
    expect(stage("/docs/api/chart/column2d")).toBe("backlog");
    expect(stage("/")).toBe("progress");
    expect(stage("/demos/charts/bar-chart")).toBe("qa");
    for (const path of ["/pricing", "/linked", "/demos/chartsx", "/404"]) expect(stage(path), path).toBe("backlog");
  });

  it("has its five lists, and a category on every task", () => {
    expect(columns().map(({ stage }) => stage)).toEqual([...STAGES]);
    for (const { stage, html } of columns()) expect((html.match(/<b>\s*#\S+\s*<\/b>/g) ?? []).length, stage).toBe(countTasks(html));
  });

  it("says each stage in a few words", () => {
    for (const text of Object.values(STATUS_TEXT)) expect(text.length).toBeLessThanOrEqual(32);
  });
});
