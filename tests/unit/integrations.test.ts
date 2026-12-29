import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import lz from "lz-string";
import { describe, expect, it } from "vitest";
import { LAST_YEAR, SOLAR, YEARS } from "@/components/integrations/demos/data/solar";
import { SITE_PAGES } from "@/lib/discovery/pages";
import { REALTIME_CREATIVE } from "@/lib/real-data/realtime-creative";
import { TIME_FINANCE } from "@/lib/real-data/time-finance";
import { INTEGRATIONS, getIntegration, integrationData, integrationHref } from "@/lib/integrations";
import { integrationCode, sharedCode } from "@/lib/integrations/code";
import { installWith, RUNNER_NAMES, runnersFor } from "@/lib/integrations/install";
import { liveBuild, liveHref } from "@/lib/integrations/live";
import { underBase } from "@/lib/integrations/live-base";
import { integrationMarkdown } from "@/lib/integrations/markdown";
import { packOf } from "@/lib/integrations/packs";
import { PLAYGROUNDS, PLAYGROUNDS_TAGLINE } from "@/lib/integrations/playgrounds";
import { DOC_PAGES, getDocPage } from "@/lib/docs/pages";
import { docTwin } from "@/lib/docs/markdown";
import { starterHash } from "../../scripts/lib/starter-hash.mjs";

const root = process.cwd();
const read = (path: string) => readFileSync(join(root, path), "utf8");
const json = (path: string) => JSON.parse(read(join("public", path)));

const DEMOS = "src/components/integrations/demos";
const PROJECTS = INTEGRATIONS.filter((integration) => integration.kind === "project");

describe("the integrations catalog", () => {
  it("has one entry per tool, each on one page of the docs", () => {
    expect(new Set(INTEGRATIONS.map((integration) => integration.slug)).size).toBe(INTEGRATIONS.length);
    const placed = DOC_PAGES.flatMap((page) => [...page.markdown.matchAll(/^```integration (\S+)$/gm)].map(([, slug]) => [slug, page.path]));
    expect(placed.map(([slug]) => slug).sort()).toEqual(INTEGRATIONS.map(({ slug }) => slug).sort());
    const site = { url: (path: string) => `https://example.test${path}`, updated: "2026-01-01" };
    for (const [slug, path] of placed) {
      expect(integrationHref(slug), slug).toBe(path);
      expect(SITE_PAGES).toContain(path);
      expect(docTwin(path, site), slug).toContain(integrationMarkdown(slug, site));
    }
  });

  it("opens a tool's own page with its demo, under the pair's name", () => {
    for (const page of DOC_PAGES.filter(({ section }) => section.slug === "integrations")) {
      const { name, line } = getIntegration(page.slug)!;
      expect(page.title).toBe(`FusionCharts with ${name}`);
      expect(page.line).toBe(line);
      expect(page.markdown.startsWith(`\`\`\`integration ${page.slug}\n\`\`\`\n`), page.slug).toBe(true);
      expect(getDocPage(page.path)!.description.length, page.slug).toBeGreaterThanOrEqual(95);
    }
  });

  it("keeps its copy short and plain", () => {
    for (const { line } of INTEGRATIONS) {
      expect(line.length, line).toBeLessThanOrEqual(60);
      expect(line, line).not.toMatch(/\.$|·/);
      expect(line, line).toMatch(/^[A-Z]/);
    }
    for (const integration of INTEGRATIONS) {
      const prose = [...integration.steps, ...(integration.note ? [integration.note] : [])];
      expect(integration.steps.length, integration.slug).toBeGreaterThanOrEqual(2);
      for (const text of prose) {
        expect(text, integration.slug).toMatch(/\.$/);
        expect(text, integration.slug).not.toMatch(/·|\d+\.\d+\.\d+/);
        expect(text.split("`").length % 2, `${integration.slug}: ${text}`).toBe(1);
        // Never three or more items in one sentence.
        for (const sentence of text.split(/(?<=[.?!])\s+/)) expect(sentence.split(",").length, sentence).toBeLessThanOrEqual(2);
      }
    }
  });

  it("writes the install commands for each package manager", () => {
    const next = getIntegration("nextjs")!.install;
    expect(installWith("npm", next)).toBe(next);
    expect(installWith("pnpm", next)).toMatch(/^pnpm dlx create-next-app@latest my-app\ncd my-app\npnpm add /);
    expect(installWith("yarn", getIntegration("vite")!.install)).toMatch(/^yarn create vite my-app --template react-ts\ncd my-app\nyarn add /);
    expect(installWith("pnpm", getIntegration("vite")!.install)).toMatch(/^pnpm create vite@latest my-app --template react-ts\n/);
    expect(runnersFor(next)).toEqual(RUNNER_NAMES);
    expect(runnersFor(getIntegration("django")!.install)).toEqual(["Terminal"]);
    for (const { slug, install } of INTEGRATIONS) {
      for (const runner of RUNNER_NAMES.filter((name) => name !== "npm")) {
        const lines = installWith(runner, install).split("\n");
        expect(lines, slug).toHaveLength(install.split("\n").length);
        for (const line of lines) expect(line, `${slug}: ${line}`).not.toMatch(/\bnp[mx]\b(?!:)/);
      }
    }
  });

  it("gives each integration its documentation", () => {
    for (const integration of INTEGRATIONS) {
      expect(integration.docs, integration.slug).toMatch(/^https:\/\//);
      // A page without a build step takes FusionCharts with a script tag.
      expect([integration.install, ...integrationCode(integration).map(({ code }) => code)].join("\n"), integration.slug).toMatch(/\bfusioncharts\b(?!\/)/);
    }
  });
});

describe("the playgrounds", () => {
  const files = readdirSync(join(root, "starters/playgrounds"));
  const example = (file: string) => read(join("starters/playgrounds", file));

  it("has a logo for each service", () => {
    for (const { id } of PLAYGROUNDS) expect(existsSync(join(root, `public/brand/playgrounds/${id}.webp`)), id).toBe(true);
    expect(PLAYGROUNDS_TAGLINE).toMatch(/^[A-Z][^·]*[^.]$/);
  });

  it("sends every service the same example", () => {
    expect(files.sort()).toEqual(["index.html", "index.ts", "style.css"]);
    // Each service takes the page in its own way. The script below its imports, the style and the page's body are the same.
    const parts = [example("index.ts").replace(/^import .*\n\n/, ""), example("style.css"), ...example("index.html").match(/<div .*/g)!];
    for (const { id, opens } of PLAYGROUNDS) {
      const packed = "href" in opens ? new URL(opens.href).searchParams.get("prompt")! : opens.fields.parameters;
      const sent =
        id === "replit"
          ? lz.decompressFromEncodedURIComponent(packed)
          : id === "codesandbox"
            ? lz.decompressFromBase64(packed.replaceAll("-", "+").replaceAll("_", "/"))
            : "fields" in opens
              ? Object.values(opens.fields).join("\n")
              : "";
      for (const part of parts) expect(sent.includes(part) || sent.includes(JSON.stringify(part).slice(1, -1)), `${id}: ${part.slice(0, 40)}`).toBe(true);
    }
  });

  it("may send a form to the services, and nowhere else", () => {
    const [, hosts] = read("public/_headers").match(/form-action 'self' ([^;]+);/)!;
    expect(hosts.split(" ").sort()).toEqual(PLAYGROUNDS.flatMap(({ opens }) => ("action" in opens ? [new URL(opens.action).origin] : [])).sort());
  });

  it("draws the confirmed solar figures", () => {
    const known = new Map(SOLAR.map(({ name, twh }) => [name, twh]));
    const rows = [...example("index.ts").matchAll(/^\s+(\w+): \[([\d., ]+)\],$/gm)];
    expect(rows).toHaveLength(5);
    for (const [, name, list] of rows) expect(JSON.parse(`[${list}]`), name).toEqual(known.get(name));
  });
});

describe("the integrations' code", () => {
  it("shows files that exist", () => {
    for (const integration of INTEGRATIONS) {
      const files = integrationCode(integration);
      expect(files.map((file) => file.name)).toEqual(integration.files);
      for (const { name, code } of files) expect(code.length, `${integration.slug}: ${name}`).toBeGreaterThan(40);
    }
  });

  it("shows with each integration the files its own build on, and no file twice", () => {
    for (const integration of INTEGRATIONS) {
      const own = integrationCode(integration);
      const shared = sharedCode(integration);
      const names = [...own, ...shared].map((file) => file.name);
      expect(new Set(names).size, integration.slug).toBe(names.length);
      if (integration.kind === "live") expect(shared.map((file) => file.name), integration.slug).toContain("chart/Chart.tsx");
      // Every file that the code imports by a relative path is on the page.
      if (integration.kind === "live" && shared.length > 0) {
        const listed = shared.map((file) => file.name.replace(/\.\w+$/, ""));
        for (const { name, code } of own) {
          for (const [, path] of code.matchAll(/ from "\.\.\/([^"]+)"/g)) expect(listed, `${integration.slug}/${name}: ${path}`).toContain(path);
        }
      }
    }
  });

  it("names the FusionCharts packs its charts draw with, so the page loads them early", () => {
    for (const integration of INTEGRATIONS.filter(({ kind }) => kind === "live")) {
      const code = integrationCode(integration).map((file) => file.code).join("\n");
      const types = [...code.matchAll(/<Chart\b[^>]*?\btype="([^"]+)"/g)].map(([, type]) => type);
      const packs = types.length > 0 ? [...new Set(types.map(packOf))].sort() : ["charts"];
      expect([...(integration.packs ?? ["charts"])].sort(), integration.slug).toEqual(packs);
    }
  });

  it("shows readers the chart files the example projects run", () => {
    const shared = {
      "Chart.tsx": read("starters/vite/src/chart/Chart.tsx"),
      "chart-theme.ts": read(`${DEMOS}/chart/chart-theme.ts`),
      "draw-chart.ts": read(`${DEMOS}/chart/draw-chart.ts`),
      "solar.ts": read(`${DEMOS}/data/solar.ts`),
    };
    for (const { slug } of PROJECTS) {
      const files = readdirSync(join(root, "starters", slug), { recursive: true, encoding: "utf8" }).filter((file) => !file.includes("node_modules"));
      for (const [name, code] of Object.entries(shared)) {
        // Nuxt's store has the same file name as the data it reads.
        for (const file of files.filter((path) => path.split("/").pop() === name && !path.includes("/stores/"))) expect(read(join("starters", slug, file)), `${slug}/${file}`).toBe(code);
      }
      expect(files.some((file) => /^(package\.json|pyproject\.toml|index\.html|public\/index\.php|pom\.xml|Gemfile|Solar\.csproj)$/.test(file)), slug).toBe(true);
    }
  });

  it("shows readers the colors the example projects use", () => {
    const colors = read("src/components/integrations/reader/tokens.css").trim();
    for (const { slug } of PROJECTS) {
      const files = readdirSync(join(root, "starters", slug), { recursive: true, encoding: "utf8" }).filter((file) => file.endsWith("tokens.css") && !file.includes("node_modules"));
      for (const file of files) expect(read(join("starters", slug, file)), `${slug}/${file}`).toContain(colors);
    }
  });

  it("runs every example project on its page, built from the files as they are now", () => {
    expect(readdirSync(join(root, "starters")).filter((name) => name !== "playgrounds" && !name.startsWith(".")).sort()).toEqual(PROJECTS.map(({ slug }) => slug).sort());
    for (const { slug } of PROJECTS) {
      expect(existsSync(join(root, "public", liveHref(slug).split("?")[0])), slug).toBe(true);
      expect(liveBuild(slug)?.sources, `starters/${slug} has changed. Run: pnpm gen:integration-demos ${slug}`).toBe(starterHash(join(root, "starters", slug)));
    }
  });

  it("keeps the demos to files of this site, with one FusionCharts for all of them", () => {
    for (const { slug } of PROJECTS) {
      const pages = readdirSync(join(root, "public/integrations/live", slug), { recursive: true, encoding: "utf8" }).filter((file) => file.endsWith(".html"));
      for (const file of pages) {
        const html = read(join("public/integrations/live", slug, file));
        expect(html, `${slug}/${file}`).toContain("/frame.js");
        // The integration's page is the one to find in a search.
        expect(html, `${slug}/${file}`).toContain('<meta name="robots" content="noindex">');
        // The security policy allows no script inside a page, and none from another site.
        for (const [tag, attributes, code] of html.matchAll(/<script\b((?:"[^"]*"|[^">])*)>([\s\S]*?)<\/script>/g)) if (!/type="application\/(ld\+)?json"/.test(attributes)) expect(code.trim(), `${slug}/${file}: ${tag.slice(0, 80)}`).toBe("");
        expect(html, `${slug}/${file}`).not.toMatch(/<(script|link)\b[^>]*\s(src|href)="(https?:)?\/\//);
      }
    }
  });
});

describe("a site under a sub-path", () => {
  it("moves the full addresses in the demos, and no others", () => {
    expect(underBase('src="/integrations/live/nuxt/a.js"', "/fusion")).toBe('src="/fusion/integrations/live/nuxt/a.js"');
    expect(underBase("basepath:`integrations/live/tanstack-start`", "/fusion")).toBe("basepath:`fusion/integrations/live/tanstack-start`");
    for (const text of ['src="./../frame.js"', "../integrations/live/vue/", "https://example.com/integrations/live/vue/"]) expect(underBase(text, "/fusion")).toBe(text);
  });
});

describe("the integrations' data", () => {
  const race = REALTIME_CREATIVE["bar-chart-race"].data;

  it("is the confirmed solar generation that the bar chart race draws", () => {
    expect(YEARS[0]).toBe(race.first);
    expect(LAST_YEAR).toBe(race.last);
    expect(SOLAR.map(({ name, twh }) => ({ name, values: twh }))).toEqual(race.items);
  });

  it("is the same in the projects that keep it as CSV", () => {
    expect(read("starters/php/solar.csv").trim().split("\n")).toEqual([["country", ...YEARS].join(), ...SOLAR.map(({ name, twh }) => [name, ...twh].join())]);
    const rows = SOLAR.flatMap(({ name, twh }) => twh.map((value, i) => [name, YEARS[i], value].join()));
    for (const file of ["aspnet/solar.csv", "blazor/solar.csv", "java/src/main/resources/solar.csv", "rails/db/solar.csv"]) {
      const lines = read(join("starters", file)).trim().split("\n").slice(1).map((line) => line.split(","));
      expect(lines.map(([country, , year, twh]) => [country, year, twh].join()), file).toEqual(rows);
    }
  });

  it("is the same in the Python project, which keeps it as JSON", () => {
    expect(JSON.parse(read("starters/sqlalchemy/app/solar.json"))).toEqual({ years: YEARS, countries: SOLAR.map(({ name, twh }) => ({ name, twh })) });
  });

  it("gives DuckDB the confirmed length of every day", () => {
    const { file, days, first, last, shortest, longest } = TIME_FINANCE["large-time-series"].data;
    const [head, ...rows] = read("starters/duckdb/data/day-length.csv").trim().split("\n");
    expect(head).toBe("day,ms");
    expect(rows).toHaveLength(days);
    expect([rows[0].split(",")[0], rows.at(-1)!.split(",")[0]]).toEqual([first, last]);
    for (const { date, value } of [shortest, longest]) expect(rows).toContain(`${date},${value}`);
    expect(rows.map((row) => Number(row.split(",")[1]))).toEqual(json(file).values);
  });

  it("has a file for each country and for each integration that names one", () => {
    for (const { name, twh } of SOLAR) expect(json(integrationData(`solar/${name.toLowerCase().replaceAll(" ", "-")}.json`))).toEqual({ name, years: YEARS, twh });
    for (const integration of INTEGRATIONS) if (integration.data) expect(json(integrationData(integration.data)), integration.slug).toBeTruthy();
  });
});
