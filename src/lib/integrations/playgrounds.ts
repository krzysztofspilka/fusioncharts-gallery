import { readFileSync } from "node:fs";
import { join } from "node:path";
import lz from "lz-string";

/**
 * The playgrounds on top of the Integrations page. Every one opens the same small FusionCharts example, which a reader
 * can change at once. Its three files are in `starters/playgrounds/`, and the page sends them along in a plain form, as
 * each service's own documentation describes. So nothing is stored in anyone's account, and the page needs no script.
 */
export interface Playground {
  /** The name of its logo in `public/brand/playgrounds/`. */
  id: string;
  /** The logo's color, for the block under its tile. A black logo has none. */
  color?: string;
  /** The service, as its owner writes it. */
  name: string;
  /** Where the form goes, and the fields it sends. A service with no form takes a link. */
  opens: { action: string; fields: Record<string, string> } | { href: string };
}

/** The block's words, shared by the page and its Markdown twin. */
export const PLAYGROUNDS_TITLE = "Playgrounds";
export const PLAYGROUNDS_TAGLINE = "Open a working chart in an interactive playground";

const read = (file: string): string => readFileSync(join(process.cwd(), "starters/playgrounds", file), "utf8");

const HTML = read("index.html");
const SCRIPT = read("index.ts");
const STYLE = read("style.css");
const TITLE = "FusionCharts with TypeScript";
const ABOUT = "Solar electricity by country, drawn with FusionCharts";

/** Some services keep the page, its style and its script in a panel each, so they take these parts. */
const BODY = HTML.match(/<body>\n([\s\S]*?)\n\s*<\/body>/)![1].replace(/^ {4}/gm, "");
const CDN = [...HTML.matchAll(/<script src="([^"]+)">/g)].map(([, address]) => address);
const SCRIPT_ALONE = SCRIPT.replace(/^import "\.\/style\.css";\n\n/, "");

/** For services that serve the files as they are, the page names its own style and script. */
const PAGE = HTML.replace("  </head>", '    <link rel="stylesheet" href="style.css">\n  </head>').replace("  </body>", '    <script src="index.js"></script>\n  </body>');

/** A project as CodeSandbox reads it: JSON, compressed, in letters that are safe in an address. */
const compressed = (project: object): string => lz.compressToBase64(JSON.stringify(project)).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "");

/** Replit takes a request in words, so it gets the files with a line on what to do with them. */
const REQUEST = `Make a one-page TypeScript app with Vite from these three files. Keep them as they are, and load index.ts from index.html as a module.

index.html

\`\`\`html
${HTML}\`\`\`

index.ts

\`\`\`ts
${SCRIPT}\`\`\`

style.css

\`\`\`css
${STYLE}\`\`\``;

export const PLAYGROUNDS: readonly Playground[] = [
  {
    // https://developer.stackblitz.com/platform/api/post-api. This template runs in the browser with nothing to install.
    id: "stackblitz",
    color: "#1389fd",
    name: "StackBlitz",
    opens: {
      action: "https://stackblitz.com/run?file=index.ts",
      fields: {
        "project[title]": TITLE,
        "project[description]": ABOUT,
        "project[template]": "typescript",
        "project[dependencies]": "{}",
        "project[files][index.html]": HTML,
        "project[files][index.ts]": SCRIPT,
        "project[files][style.css]": STYLE,
      },
    },
  },
  {
    // The define API, which takes a project's files as compressed JSON.
    id: "codesandbox",
    name: "CodeSandbox",
    opens: {
      action: "https://codesandbox.io/api/v1/sandboxes/define",
      fields: {
        query: "file=/index.ts",
        parameters: compressed({
          template: "parcel",
          files: {
            "package.json": { content: JSON.stringify({ name: "fusioncharts-example", private: true, main: "index.html" }, null, 2) },
            "index.html": { content: HTML.replace("  </body>", '    <script src="index.ts"></script>\n  </body>') },
            "index.ts": { content: SCRIPT },
            "style.css": { content: STYLE },
          },
        }),
      },
    },
  },
  {
    // https://blog.codepen.io/documentation/prefill/
    id: "codepen",
    name: "CodePen",
    opens: {
      action: "https://codepen.io/pen/define",
      fields: { data: JSON.stringify({ title: TITLE, description: ABOUT, html: BODY, css: STYLE, js: SCRIPT_ALONE, js_pre_processor: "typescript", js_external: CDN.join(";"), editors: "001" }) },
    },
  },
  {
    // https://docs.jsfiddle.net/api/display-a-fiddle-from-post. Language 4 is TypeScript. The docs call the field
    // js_panel, but the service reads panel_js.
    id: "jsfiddle",
    color: "#4679bd",
    name: "JSFiddle",
    opens: {
      action: "https://jsfiddle.net/api/post/library/pure/",
      fields: { title: TITLE, description: ABOUT, html: BODY, css: STYLE, js: SCRIPT_ALONE, panel_js: "4", resources: CDN.join(","), wrap: "b" },
    },
  },
  {
    // It turns index.ts into the index.js that the page asks for.
    id: "plunker",
    name: "Plunker",
    opens: {
      action: "https://plnkr.co/edit/?p=preview&preview",
      fields: { description: ABOUT, private: "true", "files[index.html]": PAGE, "files[index.ts]": SCRIPT_ALONE, "files[style.css]": STYLE },
    },
  },
  {
    // https://docs.replit.com/features/integrations/open-in-replit. It takes a prompt, not files, and asks for an account.
    id: "replit",
    color: "#f26207",
    name: "Replit",
    opens: { href: `https://replit.com/?stack=Build&prompt=${lz.compressToEncodedURIComponent(REQUEST)}&referrer=fusioncharts` },
  },
];
