import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import ts from "typescript";
import { describe, expect, it } from "vitest";

/**
 * The site's copy is in US spelling: color, center, license. This test reads the strings a reader can see and fails on
 * a UK spelling, so new copy can't drift back.
 *
 * What it reads:
 * - every string, template piece and JSX text in `src/**\/*.ts` and `.tsx`, and in the frontmatter of `.astro` files;
 * - the plain text and the visible attributes of `.astro` templates;
 * - the summaries and facts of the map wiki, `src/lib/map-wiki/*.json`.
 *
 * What it leaves alone, because a reader never sees it or because it is not the site's to respell:
 * - comments, identifiers, object keys, import paths, class names and addresses;
 * - a string that is one lower-case word, such as "cancelled": those are keys the code compares, not copy;
 * - code shown to readers, which keeps its own names;
 * - the name of a source, which sits beside its `url` and is that page's own title;
 * - proper nouns and quoted text, listed in `KEPT` below;
 * - text inside `{...}` in an `.astro` template, which needs Astro's own parser to read;
 * - `map-profiles.json`, `map-catalog.json` and `map-drill.json`, which hold place names from their sources.
 *
 * It checks spelling only. Words that differ in use, such as "tonnes" or "towards", are not in the list.
 */

/** UK spellings, each as it has been written on this site or is likely to be. */
const UK = new RegExp(
  [
    "colour",
    "centr(?:e|es|ed|ing)\\b",
    "cancell(?:ed|ing)",
    "labell(?:ed|ing)",
    "modell(?:ed|ing)",
    "travell(?:ed|ing|er)",
    "fuell(?:ed|ing)",
    "\\btyres?\\b",
    "metres?\\b",
    "rumour|labour|neighbour|favour|behaviour|harbour|honour|humour",
    "organis(?:e|ed|es|ing|ation|er)",
    "(?:utilis|localis|serialis|prioritis|pressuris|industrialis|urbanis|civilis|mechanis|fertilis)(?:e|ed|es|er|ing|ation)",
    "(?:realis|summaris|recognis|energis)(?:e|ed|es|ing|able|ation)",
    "emphasis(?:e|es|ed|ing)\\b",
    "\\bgrey(?:s|ed|er|ish|scale)?\\b",
    "catalogu",
    "licence|defence|offence",
    "theatre|programme|enrolment|aluminium|chequered|sulphur|woollen|jeweller|fibre|yoghurt",
    "practis(?:e|ed|ing)\\b",
  ].join("|"),
  "i",
);

/** Proper nouns and titles that keep their own spelling. Each is taken out of a string before it is checked. */
const KEPT = [
  // A French region, and UNESCO's names for three World Heritage Sites.
  "Centre-Val de Loire",
  "Historic Centre of",
  // New York's taxi zone, as the city names it.
  "Theatre District",
  // A product in CISA's catalog, and a star catalog's own title.
  "CentreStack",
  "Bright Star Catalogue",
  // The address of an old docs page.
  "colouring-based-on-data-range",
];

const ROOT = process.cwd();
const SRC = join(ROOT, "src");

function filesUnder(dir: string, ending: RegExp): string[] {
  return readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile() && ending.test(entry.name) && !entry.name.endsWith(".d.ts"))
    .map((entry) => join(entry.parentPath, entry.name));
}

/** True for a string that is code: a snippet shown to readers, a shader, a regular expression's source. */
const isCode = (text: string) => /=>|\bconst\b|\bfunction\b|\breturn\b|[{};]\s*$|^\s*[.\w]+\(|===|\buniform\b|#define/.test(text);

/** Attributes whose values are never read out or shown. */
const SILENT = /^(class|className|id|href|src|d|viewBox|style|key|type|role|rel|target|htmlFor|name|slot|fill|stroke|transform|points|data-.*)$/;

interface Found {
  where: string;
  text: string;
}

/** The strings in a TypeScript or TSX source that a reader could see. */
function stringsIn(source: string, file: string, tsx: boolean, lineOffset = 0): Found[] {
  const sf = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true, tsx ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
  const found: Found[] = [];
  const add = (node: ts.Node, text: string) => {
    const parent = node.parent;
    if (ts.isImportDeclaration(parent) || ts.isExportDeclaration(parent) || ts.isExternalModuleReference(parent)) return;
    if (ts.isLiteralTypeNode(parent) || ts.isElementAccessExpression(parent) || ts.isPropertySignature(parent)) return;
    if (ts.isCallExpression(parent) && parent.expression.kind === ts.SyntaxKind.ImportKeyword) return;
    if (ts.isPropertyAssignment(parent)) {
      if (parent.name === node) return;
      // A source's name, beside its address.
      const isSourceName = parent.name.getText(sf) === "name" && ts.isObjectLiteralExpression(parent.parent);
      if (isSourceName && parent.parent.properties.some((p) => ts.isPropertyAssignment(p) && p.name.getText(sf) === "url")) return;
    }
    if (ts.isJsxAttribute(parent) && SILENT.test(parent.name.getText(sf))) return;
    found.push({ where: `${file}:${sf.getLineAndCharacterOfPosition(node.getStart(sf)).line + 1 + lineOffset}`, text });
  };
  const visit = (node: ts.Node) => {
    if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) add(node, node.text);
    else if (ts.isTemplateExpression(node)) add(node, [node.head.text, ...node.templateSpans.map((span) => span.literal.text)].join(" "));
    else if (ts.isJsxText(node)) add(node, node.text);
    ts.forEachChild(node, visit);
  };
  visit(sf);
  return found;
}

/**
 * The text of an `.astro` template that needs no parser to find: what is left once the scripts, styles, comments,
 * `{...}` expressions and tags are gone, and the quoted values of the attributes a reader meets.
 */
function astroText(template: string): string[] {
  let html = template.replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, " ").replace(/<!--[\s\S]*?-->/g, " ").replace(/\{\/\*[\s\S]*?\*\/\}/g, " ");
  const shown = [...html.matchAll(/\s(?:title|alt|aria-label|placeholder|label|subtitle|description|what)=("[^"]*"|'[^']*')/g)].map((m) => m[1].slice(1, -1));
  // Expressions out, by counting braces and stepping over the strings inside them.
  let out = "";
  let depth = 0;
  for (let i = 0; i < html.length; i++) {
    const c = html[i];
    if (depth > 0 && (c === '"' || c === "'" || c === "`")) {
      const end = html.indexOf(c, i + 1);
      if (end === -1) return shown;
      i = end;
    } else if (c === "{") depth++;
    else if (c === "}") depth--;
    else if (depth === 0) out += c;
    if (depth < 0) return shown;
  }
  // A template whose braces don't pair up can't be read this way: only its attributes are checked.
  if (depth !== 0) return shown;
  html = out.replace(/<\/?[A-Za-z][^<>"']*(?:(?:"[^"]*"|'[^']*')[^<>"']*)*>/g, "\n");
  return [...shown, ...html.split("\n").map((line) => line.trim()).filter((line) => /[A-Za-z]{3}/.test(line) && !/[<>]/.test(line))];
}

const withoutKept = (text: string) => KEPT.reduce((rest, phrase) => rest.split(phrase).join(" "), text);

/** The UK spelling in a string of copy, or null. */
function ukIn(text: string): string | null {
  const copy = text.trim();
  // One lower-case word is a key, an address is not copy, and code keeps its own names.
  if (/^[a-z][a-z0-9-]*$/.test(copy) || copy.includes("://") || isCode(copy)) return null;
  return UK.exec(withoutKept(copy))?.[0] ?? null;
}

describe("the readers of the test: what counts as copy", () => {
  it("finds a UK spelling in copy, and none in a key, a kept name, an address or code", () => {
    expect(ukIn("Series colour")).toBe("colour");
    expect(ukIn("Drop an epicentre to start")).toBe("centre");
    expect(ukIn("Height in metres")).toBe("metres");
    expect(ukIn("A large organisation, modernised")).toBe("organisation");
    expect(ukIn("cancelled")).toBeNull();
    expect(ukIn("Centre-Val de Loire")).toBeNull();
    expect(ukIn("https://example.com/colour")).toBeNull();
    expect(ukIn("const colour = (v = 0) => v;")).toBeNull();
    for (const fine of ["A modernist center, with a specialist program", "Realistic emphasis on the greyhound", "Kilometers of fiber"]) expect(ukIn(fine), fine).toBeNull();
  });

  it("reads a TSX file's strings, and skips its keys, class names and source names", () => {
    const source = `
      import { x } from "./colour";
      const key = { "centre": 1, title: "Grey bars", sources: [{ name: "Ecological Modelling", url: "https://example.com" }] };
      export const View = () => <p className="list-grey" title="Colour key">Labelled {x} in \${"metres"}</p>;
      const note = \`A \${x} neighbour\`;
    `;
    expect(stringsIn(source, "x.tsx", true).map((found) => found.text.trim())).toEqual(["Grey bars", "https://example.com", "Colour key", "Labelled", "in $", "metres", "A   neighbour"]);
  });

  it("reads an Astro template's text and visible attributes, and nothing inside an expression", () => {
    const template = `<!-- A colour note --><section aria-label="Colour key" class="grey"><h2>The centre</h2>{items.map((i) => <li>{i.colour}</li>)}<p>Kilometres {count > 3 ? "x" : "y"} away</p></section><style>.colour { }</style>`;
    expect(astroText(template)).toEqual(["Colour key", "The centre", "Kilometres  away"]);
    expect(astroText("<p>{unbalanced</p>")).toEqual([]);
  });
});

describe("US spelling in the site's copy", () => {
  it("has no UK spelling in the strings of the source", { timeout: 60_000 }, () => {
    const found: Found[] = [];
    for (const file of filesUnder(SRC, /\.tsx?$/)) {
      const source = readFileSync(file, "utf8");
      if (UK.test(source)) found.push(...stringsIn(source, relative(ROOT, file), file.endsWith("x")));
    }
    // The scan saw the site: far more strings than any one section holds.
    expect(found.length).toBeGreaterThan(5_000);
    expect(found.flatMap(({ where, text }) => (ukIn(text) ? [`${where}: "${ukIn(text)}" in ${JSON.stringify(text.trim().slice(0, 90))}`] : []))).toEqual([]);
  });

  it("has none in the Astro files", () => {
    const files = filesUnder(SRC, /\.astro$/);
    expect(files.length).toBeGreaterThan(20);
    const wrong: string[] = [];
    for (const file of files) {
      const source = readFileSync(file, "utf8");
      const where = relative(ROOT, file);
      const [, frontmatter = "", template = source] = /^---\n([\s\S]*?)\n---\n?([\s\S]*)$/.exec(source) ?? [];
      for (const { where: at, text } of stringsIn(frontmatter, where, false, 1)) if (ukIn(text)) wrong.push(`${at}: "${ukIn(text)}"`);
      for (const text of astroText(template)) if (ukIn(text)) wrong.push(`${where}: "${ukIn(text)}" in ${JSON.stringify(text.slice(0, 90))}`);
    }
    expect(wrong).toEqual([]);
  });

  it("has none in the map wiki, apart from the names of places", () => {
    // Capitals mark a name, such as Victoria Harbour. At the start of a sentence they don't, so those words are
    // checked too, apart from the places whose name opens a sentence.
    const PLACES = /^(Centre(-\w+)?|Tyre)$/;
    const wrong: string[] = [];
    let entries = 0;
    for (const file of filesUnder(join(SRC, "lib/map-wiki"), /\.json$/)) {
      const wiki = JSON.parse(readFileSync(file, "utf8")) as Record<string, { summary: string; fact: string }>;
      for (const [slug, entry] of Object.entries(wiki)) {
        entries++;
        for (const text of [entry.summary, entry.fact]) {
          for (const match of text.matchAll(/[A-Za-z][A-Za-z'’-]*/g)) {
            const word = match[0];
            if (!UK.test(word)) continue;
            const opensSentence = match.index === 0 || /[.!?] $/.test(text.slice(0, match.index));
            if (/^[a-z]/.test(word) || (opensSentence && !PLACES.test(word))) wrong.push(`${slug}: "${word}"`);
          }
        }
      }
    }
    expect(entries).toBeGreaterThan(2_000);
    expect(wrong).toEqual([]);
  });
});
