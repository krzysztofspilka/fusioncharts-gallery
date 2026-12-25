/**
 * The search box above a static list: a section's sidebar. It hides the rows whose
 * `data-q` text doesn't hold the query, then any group left empty, and shows the "no match" line once nothing is left.
 * `onFilter` hears how many rows match, and the query. The returned function clears the box and shows the whole list.
 */
export function initListFilter(root: HTMLElement, onFilter?: (shown: number, query: string) => void): (() => void) | undefined {
  const box = root.querySelector<HTMLInputElement>("input[data-nav-filter]");
  if (!box) return;
  const rows = [...root.querySelectorAll<HTMLElement>("[data-q]")];
  const groups = [...root.querySelectorAll<HTMLElement>("[data-nav-group]")];
  const empty = root.querySelector<HTMLElement>("[data-nav-empty]");
  const echo = empty?.querySelector("[data-nav-query]");
  const apply = () => {
    const q = box.value.trim().toLowerCase();
    let shown = 0;
    for (const row of rows) {
      const hit = !q || (row.dataset.q ?? "").includes(q);
      row.hidden = !hit;
      if (hit) shown++;
    }
    for (const group of groups) group.hidden = !group.querySelector("[data-q]:not([hidden])");
    if (empty) empty.hidden = shown > 0;
    if (echo) echo.textContent = box.value;
    onFilter?.(shown, q);
  };
  box.addEventListener("input", apply);
  // Back and Forward can bring the page back with the box still filled in.
  if (box.value) apply();
  window.addEventListener("pageshow", () => box.value && apply());
  return () => {
    box.value = "";
    apply();
  };
}
