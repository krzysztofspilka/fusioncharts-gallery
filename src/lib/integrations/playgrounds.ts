import { readFileSync } from "node:fs";
import { join } from "node:path";
import lz from "lz-string";

/**
 * The playgrounds on top of the Integrations page. Each opens a small FusionCharts example that a reader can change at
 * once. Its files are in `starters/playgrounds/`, and the page sends them along in a plain form, as each service's own
 * documentation describes. So nothing is stored in anyone's account, and the page needs no script for it.
 */
export interface Playground {
  /** The name of its picture, and of its folder in `starters/playgrounds/`. */
  id: string;
  /** The service, as its owner writes it. */
  name: string;
  /** What opens: at most 40 characters, sentence case, no full stop. */
  line: string;
  /** Where the form goes, and the fields it sends. A service with no form takes a link. */
  opens: { action: string; fields: Record<string, string> } | { href: string };
}

/** The block's words, shared by the page and its Markdown twin. */
export const PLAYGROUNDS_TITLE = "Playgrounds";
export const PLAYGROUNDS_TAGLINE = "Open a working chart in your browser, then make it yours";

const CDN = "https://cdn.fusioncharts.com/fusioncharts/latest";
const SCRIPTS = [`${CDN}/fusioncharts.js`, `${CDN}/themes/fusioncharts.theme.candy.js`];

const read = (id: string, file: string): string => readFileSync(join(process.cwd(), "starters/playgrounds", id, file), "utf8");

/** A project's files, each under the name `field` gives it. */
const filesOf = (id: string, files: string[], field: (file: string) => string): Record<string, string> => Object.fromEntries(files.map((file) => [field(file), read(id, file)]));

/** A project as CodeSandbox reads it: JSON, compressed, in letters that are safe in an address. */
const compressed = (project: object): string => lz.compressToBase64(JSON.stringify(project)).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "");

const CODESANDBOX_FILES = ["package.json", "public/index.html", "src/index.js", "src/App.js", "src/solar.js", "src/styles.css"];

export const PLAYGROUNDS: readonly Playground[] = [
  {
    // https://developer.stackblitz.com/platform/api/post-api. This template runs in the browser with nothing to install.
    id: "stackblitz",
    name: "StackBlitz",
    line: "TypeScript columns you can switch",
    opens: {
      action: "https://stackblitz.com/run?file=index.ts",
      fields: {
        "project[title]": "FusionCharts with TypeScript",
        "project[description]": "Solar electricity by country, drawn with FusionCharts",
        "project[template]": "typescript",
        "project[dependencies]": "{}",
        ...filesOf("stackblitz", ["index.html", "index.ts", "style.css"], (file) => `project[files][${file}]`),
      },
    },
  },
  {
    // The define API, which takes a project's files as compressed JSON.
    id: "codesandbox",
    name: "CodeSandbox",
    line: "React areas, lines and columns",
    opens: {
      action: "https://codesandbox.io/api/v1/sandboxes/define",
      fields: {
        query: "file=/src/App.js",
        parameters: compressed({ template: "create-react-app", files: Object.fromEntries(CODESANDBOX_FILES.map((file) => [file, { content: read("codesandbox", file) }])) }),
      },
    },
  },
  {
    // https://blog.codepen.io/documentation/prefill/
    id: "codepen",
    name: "CodePen",
    line: "Bars that race through the years",
    opens: {
      action: "https://codepen.io/pen/define",
      fields: {
        data: JSON.stringify({ title: "FusionCharts: a race in solar electricity", html: read("codepen", "index.html"), css: read("codepen", "style.css"), js: read("codepen", "script.js"), js_external: SCRIPTS.join(";"), editors: "0010" }),
      },
    },
  },
  {
    // https://docs.jsfiddle.net/api/display-a-fiddle-from-post
    id: "jsfiddle",
    name: "JSFiddle",
    line: "A doughnut with a year slider",
    opens: {
      action: "https://jsfiddle.net/api/post/library/pure/",
      fields: { title: "FusionCharts: solar electricity by country", html: read("jsfiddle", "index.html"), css: read("jsfiddle", "style.css"), js: read("jsfiddle", "script.js"), resources: SCRIPTS.join(","), wrap: "b" },
    },
  },
  {
    id: "plunker",
    name: "Plunker",
    line: "A map of Europe in four colors",
    opens: {
      action: "https://plnkr.co/edit/?p=preview&preview",
      fields: { description: "FusionCharts: solar's share of electricity in Europe", private: "true", ...filesOf("plunker", ["index.html", "script.js", "style.css"], (file) => `files[${file}]`) },
    },
  },
  {
    // https://docs.replit.com/features/integrations/open-in-replit. It takes a prompt, not files, and asks for an account.
    id: "replit",
    name: "Replit",
    line: "AI builds it in your own account",
    opens: { href: `https://replit.com/?stack=Build&prompt=${lz.compressToEncodedURIComponent(read("replit", "prompt.md").trim())}&referrer=fusioncharts` },
  },
];
