/** An island in the list says with this event that its own rows changed. `data-found` on it says it has some to show. */
export const FOUND = "nav-found";

/**
 * The search box above a list: a section's sidebar. It hides the rows whose `data-q` text doesn't hold the query, then
 * any group left empty, and shows the "no match" line once nothing is left. `onFilter` hears how many rows match, and
 * the query. The returned function clears the box and shows the whole list.
 */
export function initListFilter(root: HTMLElement, onFilter?: (shown: number, query: string) => void): (() => void) | undefined {
  const box = root.querySelector<HTMLInputElement>("input[data-nav-filter]");
  if (!box) return;
  const list = root.querySelector("nav");
  const rows = [...root.querySelectorAll<HTMLElement>("[data-q]")];
  const groups = [...root.querySelectorAll<HTMLElement>("[data-nav-group]")];
  // Groups that fold: all open while the box is in use, and back as they were after. Folds that share a name close each
  // other, so they give it up meanwhile.
  const folds = groups.filter((group) => group instanceof HTMLDetailsElement);
  const names = folds.map((fold) => fold.name);
  let open: Set<HTMLElement> | null = null;
  const empty = root.querySelector<HTMLElement>("[data-nav-empty]");
  const echo = empty?.querySelector("[data-nav-query]");
  const query = () => box.value.trim().toLowerCase();
  const hasRows = (el: ParentNode) => !!el.querySelector("[data-q]:not([hidden]), [data-found]");
  const settle = () => {
    const q = query();
    for (const group of groups) group.hidden = q !== "" && !hasRows(group);
    if (empty) empty.hidden = q === "" || hasRows(root);
  };
  const apply = () => {
    const q = query();
    let shown = 0;
    for (const row of rows) {
      const hit = !q || (row.dataset.q ?? "").includes(q);
      row.hidden = !hit;
      if (hit) shown++;
    }
    list?.toggleAttribute("data-searching", q !== "");
    if (q && !open) {
      open = new Set(folds.filter((fold) => fold.open));
      for (const fold of folds) fold.name = "";
    }
    if (open) for (const fold of folds) fold.open = q !== "" || open.has(fold);
    if (!q && open) {
      open = null;
      folds.forEach((fold, i) => (fold.name = names[i]));
    }
    if (echo) echo.textContent = box.value;
    settle();
    onFilter?.(shown, q);
  };
  box.addEventListener("input", apply);
  root.addEventListener(FOUND, settle);
  // Back and Forward can bring the page back with the box still filled in.
  if (box.value) apply();
  window.addEventListener("pageshow", () => box.value && apply());
  return () => {
    box.value = "";
    apply();
  };
}
