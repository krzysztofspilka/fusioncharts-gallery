import { readdir, readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { parseLiteral } from "./literal";

const LIST = "virtual:docs-functions";
const PAGES = fileURLToPath(new URL("../../content/docs/", import.meta.url));
const EXAMPLE = /^(`{3,})\w+ (?:[^\n]* )?example\b[^\n]*\n([\s\S]*?)\n\1[ \t]*$/gm;

/** The part of Vite's dev server this uses. */
interface DevServer {
  watcher: { on: (event: "add" | "unlink", listener: (file: string) => void) => DevServer["watcher"] };
  environments: Record<string, { moduleGraph: { getModuleById: (id: string) => object | undefined; invalidateModule: (module: never) => void } }>;
}

/** A page's examples as code: for each one, a function that takes the example's own `console` and returns its functions by their path. */
export function functionsModule(markdown: string): string {
  const examples = [...markdown.matchAll(EXAMPLE)].map((match, i) => {
    const entries = [...parseLiteral(match[2]).functions].map(([path, code]) => {
      const expression = /^(?:async\s+)?(?:function\b|\([^()]*\)\s*=>|[A-Za-z_$][\w$]*\s*=>)/.test(code) ? `(${code})` : `Object.values({ ${code} })[0]`;
      return `${JSON.stringify(path)}: ${expression}`;
    });
    return `${JSON.stringify(`example-${i + 1}`)}: (console, FusionCharts) => ({ ${entries.join(",\n")} })`;
  });
  return `export default { ${examples.join(",\n")} };`;
}

/**
 * Makes the functions inside the docs' live examples real code. The site's security policy forbids running text as code
 * in the browser, so this turns each page's functions into a small module when the site is built. `virtual:docs-functions`
 * lists them by page, such as "interactivity/events", and each loads when an example on that page needs it.
 */
export function exampleFunctions() {
  return {
    name: "docs-example-functions",
    /** A page added or removed while the dev server runs changes the list. */
    configureServer(server: DevServer) {
      const renew = (file: string) => {
        if (!file.startsWith(PAGES)) return;
        for (const { moduleGraph } of Object.values(server.environments)) {
          const list = moduleGraph.getModuleById(`\0${LIST}`);
          if (list) moduleGraph.invalidateModule(list as never);
        }
      };
      server.watcher.on("add", renew).on("unlink", renew);
    },
    resolveId(id: string) {
      if (id === LIST || id.startsWith(`${LIST}/`)) return `\0${id}`;
    },
    async load(this: { addWatchFile: (file: string) => void }, id: string) {
      if (id === `\0${LIST}`) {
        const files = (await readdir(PAGES, { recursive: true })).filter((file) => file.endsWith(".md"));
        const pages = files.map((file) => file.slice(0, -3).replaceAll("\\", "/")).sort();
        return `export default { ${pages.map((page) => `${JSON.stringify(page)}: () => import(${JSON.stringify(`${LIST}/${page}`)})`).join(",\n")} };`;
      }
      if (!id.startsWith(`\0${LIST}/`)) return;
      const file = `${PAGES}${id.slice(LIST.length + 2)}.md`;
      this.addWatchFile(file);
      return functionsModule(await readFile(file, "utf8"));
    },
  };
}
