/**
 * Collects the licenses of the software inside a built demo, for the `licenses.txt` beside it.
 *
 * Source maps name every file that went into a build, and so every package. A demo whose tool comes built already, with
 * no maps, names its packages itself in `ships`.
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const LICENSE_FILE = /^(licen[cs]e|copying|notice)([.-].*)?$/i;
/** FusionCharts comes from the site's own copy, and has a license of its own. */
const NOT_LISTED = /^(fusioncharts|@fusioncharts\/.*)$/;

const read = (file) => JSON.parse(readFileSync(file, "utf8"));

/** A map can hold several, one for each part of its file. */
const sourcesOf = (map) => [...(map.sources ?? []), ...(map.sections ?? []).flatMap((section) => sourcesOf(section.map))];

/** The folder of the package that a source file is from, inside the project that was built. */
function packageOf(project, source) {
  const path = decodeURIComponent(source).replaceAll("\\", "/");
  const name = /^.*node_modules\/((?:@[^/]+\/)?[^/.][^/]*)\//.exec(path)?.[1];
  if (!name) return undefined;
  const id = /node_modules\/\.pnpm\/([^/]+)\/node_modules\/(?!.*node_modules\/)/.exec(path)?.[1];
  // Next.js carries its own copies of some packages, each with its license.
  const copy = /\/next\/dist\/compiled\/((?:@[^/]+\/)?[^/]+)\//.exec(path)?.[1];
  const folders = [id && `.pnpm/${id}/node_modules/${name}`, name, `.pnpm/node_modules/${name}`].filter(Boolean).map((folder) => join(project, "node_modules", folder));
  const found = folders.find((folder) => existsSync(join(folder, "package.json")));
  const inner = found && copy && join(found, "dist/compiled", copy);
  return inner && existsSync(join(inner, "package.json")) ? inner : found;
}

function textOf(folder, { license, licenses }) {
  const files = readdirSync(folder).filter((file) => LICENSE_FILE.test(file)).sort();
  const text = files.map((file) => readFileSync(join(folder, file), "utf8").replace(/\r\n?/g, "\n").trim()).join("\n\n");
  const named = [license ?? licenses].flat().map((item) => item?.type ?? item).filter(Boolean).join(" or ");
  return text || `This package comes without a license file. It names its license as ${named || "unknown"}.`;
}

/** The text of `licenses.txt`, or an error when a build doesn't say what is in it. */
export function demoLicenses(project, built, ships = []) {
  const maps = readdirSync(built, { recursive: true, encoding: "utf8" }).filter((file) => file.endsWith(".map"));
  const sources = maps.flatMap((file) => sourcesOf(read(join(built, file))));
  const folders = new Set([...sources.map((source) => packageOf(project, source)), ...ships.map((name) => packageOf(project, `node_modules/${name}/`))].filter(Boolean));
  if (folders.size === 0) throw new Error("The build has no source maps, so its licenses are not known");

  // Packages with the same text share one copy of it.
  const texts = new Map();
  for (const folder of folders) {
    const about = read(join(folder, "package.json"));
    const name = about.name ?? folder.split("/dist/compiled/")[1];
    if (NOT_LISTED.test(name)) continue;
    const text = textOf(folder, about);
    texts.set(text, new Set([...(texts.get(text) ?? []), [name, about.version].filter(Boolean).join(" ")]));
  }
  const parts = [...texts].map(([text, names]) => `${[...names].sort().join("\n")}\n\n${text}`).sort((a, b) => a.localeCompare(b));
  return `This demo contains the software below. Each license stands under the packages it covers.\n\n${"=".repeat(80)}\n\n${parts.join(`\n\n${"=".repeat(80)}\n\n`)}\n`;
}
