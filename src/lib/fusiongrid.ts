import type { FusionGridInstance } from "fusiongrid";

/** A grid's data, as rows and what each column holds, and any setting of FusionGrid's own beside them. */
export interface GridConfig {
  schema: readonly { name: string; type?: "string" | "number" | "datetime"; format?: string }[];
  data: readonly (readonly unknown[])[];
  [option: string]: unknown;
}

const STYLE_ID = "fusiongrid-style";

/**
 * FusionGrid's stylesheet, made to fit the site. Its fonts come from Google, which the site's security policy blocks, so
 * the site's own font takes their place. Rules that reach the rest of the page go too. The last lines give the grid the
 * page's colors, light or dark. Its frame is an outline, as the columns fill the full width and a border of its own would
 * leave them two pixels short, with a scrollbar for those.
 */
function styleOf(css: string): string {
  const own = css
    .replace(/@font-face\{[^}]*\}/g, "")
    .replace(/body,html\{[^}]*\}/, "")
    .replace(/input::placeholder/, ".fg-root-wrapper input::placeholder")
    .replace(/\/\*#[^*]*\*\//, "")
    .replace(/"Source Sans Pro[^"]*"/g, "inherit");
  return `${own}
.fg-root-wrapper{color:var(--text)}
.fg-root-wrapper :is(.fg-body-container,.fg-header-container,.fg-card-cell,.fg-card-header,.fg-pagination-container,.fg-pagination-page-details,.fg-pagination-options-helper-text,.fg-pagination-record-details){font-size:14px;color:var(--text)}
.fg-root-wrapper :is(.fg-header-container,.fg-card-header){font-weight:600}
.fg-root-wrapper :is(.fg-cell,.fg-header-cell,.fg-header-cell-textbox,.fg-pagination-container,.fg-card-container){border-color:var(--border)}
.fg-root-wrapper :is(.fg-grid-wrapper,.fg-card-container){background-color:var(--surface)}
.fg-root-wrapper .fg-grid-wrapper{border:0;outline:1px solid var(--border);outline-offset:-1px}
.fg-root-wrapper .fg-header-cell{overflow:hidden}
.fg-root-wrapper :is(.fg-header-row,.fg-pagination-container){background-color:var(--surface-2)}
.fg-root-wrapper :is(.fg-row-hover,.fg-column-hover,.fg-column-header-hover,.fg-header-cell:hover){background-color:var(--surface-2);border-color:var(--border)}
.fg-root-wrapper .fg-header-cell-label{width:auto;max-width:calc(100% - 20px)}
.fg-root-wrapper .searchBox{box-sizing:border-box;width:calc(100% - 16px);height:25px;border-color:var(--border);background-color:var(--surface);color:var(--text)}
.fg-root-wrapper .fg-pagination-page-size-options{border-color:var(--border);background-color:var(--surface);color:var(--text)}`;
}

/**
 * What FusionGrid leaves out for a keyboard and a screen reader. Each search box takes its name from the column it is
 * under, and the arrow keys can scroll the rows. The grid draws itself again after a sort, so this keeps watching.
 */
function helpAssistiveTech(element: HTMLElement): () => void {
  const help = () => {
    element.querySelectorAll<HTMLElement>(".fg-grid-wrapper:not([tabindex]),.fg-card-scroller:not([tabindex])").forEach((rows) => {
      rows.tabIndex = 0;
      rows.setAttribute("role", "group");
      rows.setAttribute("aria-label", "Table rows");
    });
    const columns = [...element.querySelectorAll(".fg-header-cell")];
    element.querySelectorAll(".fg-header-cell-textbox").forEach((cell, i) => {
      const box = cell.querySelector("input");
      const label = `Search ${columns[i]?.textContent?.trim() ?? "this column"}`;
      if (box && box.getAttribute("aria-label") !== label) box.setAttribute("aria-label", label);
    });
  };
  const watcher = new MutationObserver(help);
  watcher.observe(element, { childList: true, subtree: true });
  help();
  return () => watcher.disconnect();
}

/** FusionGrid and its styles. A fetch that failed is forgotten, so a later grid tries again. */
let loading: Promise<typeof import("fusiongrid").default> | null = null;
function loadGrid() {
  loading ??= Promise.all([import("fusiongrid"), import("fusiongrid/dist/fusiongrid.css?raw")])
    .then(([module, { default: css }]) => {
      if (!document.getElementById(STYLE_ID)) document.head.append(Object.assign(document.createElement("style"), { id: STYLE_ID, textContent: styleOf(css) }));
      return module.default;
    })
    .catch((error: unknown) => {
      loading = null;
      throw error;
    });
  return loading;
}

/**
 * Draws a FusionGrid in `element`, which needs a height of its own. FusionGrid is fetched the first time, so a page
 * without a grid never loads it. It has a license of its own, and carries its trial mark here. Call `dispose` when the
 * grid's place on the page goes away. `events` are listened to from before the first drawing.
 */
export async function drawGrid(element: HTMLElement, { schema, data, ...options }: GridConfig, events: Record<string, (...args: unknown[]) => unknown> = {}): Promise<{ grid: FusionGridInstance; dispose: () => void }> {
  const FusionGrid = await loadGrid();
  const table = new FusionGrid.DataStore().createDataTable(
    data.map((row) => [...row]),
    schema.map((column) => ({ ...column })),
  );
  // FusionGrid can leave its last drawing behind, so each one gets a place of its own that goes with it.
  const place = document.createElement("div");
  place.style.height = "100%";
  element.append(place);
  const grid = new FusionGrid(place, table, options);
  for (const [name, listener] of Object.entries(events)) grid.on(name, listener);
  grid.render();
  const stopHelping = helpAssistiveTech(place);
  return {
    grid,
    dispose: () => {
      stopHelping();
      grid.dispose();
      place.remove();
    },
  };
}
