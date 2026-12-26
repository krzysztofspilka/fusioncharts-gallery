import { useCallback, useEffect, useId, useRef, useState } from "react";
import { goTo } from "@/lib/base-path";
import { cn } from "@/lib/cn";
import { keepTabInside } from "@/lib/modal";
import { ROUTES } from "@/lib/routes";
import { useTheme } from "@/components/theme";
import { Switch } from "@/components/builder/controls";
import { SHOW_SHORTCUTS, singleKeysOn, useSingleKeys } from "@/components/site/shortcut-keys";

/** `single` marks a key pressed on its own, which the sheet's switch turns off. */
const SHEET: { keys: string[]; label: string; single?: boolean }[] = [
  { keys: ["⌘", "K"], label: "Open command menu" },
  { keys: ["["], label: "Previous chart", single: true },
  { keys: ["]"], label: "Next chart", single: true },
  { keys: ["/"], label: "Focus search", single: true },
  { keys: ["t"], label: "Toggle theme", single: true },
  { keys: ["?"], label: "Show shortcuts", single: true },
];

/** Roles whose own keys are letters, brackets or arrows, as a radio group's or a slider's are. */
const KEYED_ROLES = new Set([
  "checkbox",
  "combobox",
  "grid",
  "gridcell",
  "listbox",
  "menuitem",
  "menuitemcheckbox",
  "menuitemradio",
  "option",
  "radio",
  "searchbox",
  "slider",
  "spinbutton",
  "switch",
  "tab",
  "textbox",
  "tree",
  "treeitem",
]);

/**
 * True while the focus is on something that takes keys itself: a field, a menu, or a control such as a radio, a tab or
 * a slider. A single key pressed there belongs to the control, so no shortcut answers it. Buttons and links take only
 * Enter and Space, so shortcuts stay on over them.
 */
function takesKeys(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || target.isContentEditable || KEYED_ROLES.has(target.getAttribute("role") ?? "");
}

/**
 * True for an element the reader can see. A section's sidebar holds a search box too, and stays in the page while it is
 * collapsed or, on a phone, slid away: one is not drawn at all, the other is hidden with its panel.
 */
function isShown(el: HTMLElement): boolean {
  return el.getClientRects().length > 0 && getComputedStyle(el).visibility !== "hidden";
}

/**
 * The page's keyboard shortcuts, with a sheet that lists them: a native modal dialog, so the focus stays in it, Escape
 * closes it and the focus goes back where it was. `path` is the current page's address, and `themed` says whether the
 * page follows the reader's theme.
 */
export function Shortcuts({ path, themed }: { path: string; themed: boolean }) {
  const { toggle } = useTheme();
  const [helpOpen, setHelpOpen] = useState(false);
  const help = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const [singleKeys, setSingleKeys] = useSingleKeys();

  const onKey = useCallback(
    (e: KeyboardEvent) => {
      // The command menu opens under a modal sheet, out of reach, so the sheet makes way for it.
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") help.current?.close();
      if (e.metaKey || e.ctrlKey || e.altKey || !singleKeysOn() || takesKeys(e.target)) return;

      const slug = [ROUTES.charts, ROUTES.stock].some((root) => path.startsWith(`${root}/`)) ? path.slice(path.lastIndexOf("/") + 1) : null;

      switch (e.key) {
        case "[":
        case "]": {
          if (!slug) return;
          e.preventDefault();
          const step = e.key === "[" ? "prev" : "next";
          // The catalog loads on the first press, so pages don't carry it for a shortcut nobody uses.
          void import("@/lib/catalog").then(({ chartHref, neighbors }) => {
            const target = neighbors(slug)[step];
            if (target) goTo(chartHref(target));
          });
          break;
        }
        case "t":
          if (!themed) return;
          e.preventDefault();
          toggle();
          break;
        case "/": {
          // The first search box on screen: the sidebar's while it shows, otherwise the page's own. A page whose own
          // box finds more than the sidebar's marks it with `data-page-search`, and that one goes first.
          const boxes = [...document.querySelectorAll<HTMLInputElement>('input[type="search"]')].filter(isShown);
          const input = boxes.find((box) => "pageSearch" in box.dataset) ?? boxes[0];
          if (input) {
            e.preventDefault();
            input.focus();
          }
          break;
        }
        case "?":
          e.preventDefault();
          if (help.current?.open) help.current.close();
          else setHelpOpen(true);
          break;
      }
    },
    [path, themed, toggle],
  );

  useEffect(() => {
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onKey]);

  // The command menu opens the sheet too, which is the way in while the single keys are off.
  useEffect(() => {
    const show = () => setHelpOpen(true);
    window.addEventListener(SHOW_SHORTCUTS, show);
    return () => window.removeEventListener(SHOW_SHORTCUTS, show);
  }, []);

  useEffect(() => {
    const sheet = help.current;
    if (!helpOpen || !sheet || sheet.open) return;
    sheet.showModal();
    // The sheet itself takes the focus, not its switch, which a stray Space would flip.
    sheet.focus();
  }, [helpOpen]);

  if (!helpOpen) return null;

  return (
    <dialog
      ref={help}
      tabIndex={-1}
      aria-labelledby={titleId}
      onClose={() => setHelpOpen(false)}
      // A press on the backdrop, outside the sheet, closes it.
      onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}
      // Tab stays on the sheet's switch, not on to the browser's own controls.
      onKeyDown={(e) => keepTabInside(e, e.currentTarget)}
      className="m-auto w-[min(24rem,calc(100vw-2rem))] max-w-none pop-card overflow-hidden p-0 text-ink backdrop:bg-black/55 backdrop:backdrop-blur-sm"
    >
      <div className="p-5">
        <h2 id={titleId} className="text-lg font-bold text-ink">
          Keyboard shortcuts
        </h2>
        <ul className="mt-4 space-y-2.5">
          {SHEET.filter((row) => themed || !row.keys.includes("t")).map((row) => (
            <li key={row.label} className={cn("flex items-center justify-between gap-4 text-sm", row.single && !singleKeys && "opacity-50")}>
              <span className="text-muted">{row.label}</span>
              <span className="flex gap-1">
                {row.keys.map((k) => (
                  <kbd
                    key={k}
                    className="min-w-6 rounded-md border border-line bg-surface2 px-1.5 py-0.5 text-center font-mono text-note text-ink"
                  >
                    {k}
                  </kbd>
                ))}
              </span>
            </li>
          ))}
        </ul>
        <div className="mt-4 border-t border-line pt-4">
          <Switch label="Single-key shortcuts" checked={singleKeys} onChange={setSingleKeys} />
          {!singleKeys && <p className="mt-2 text-note leading-5 text-dim">Open this sheet from the command menu</p>}
        </div>
      </div>
    </dialog>
  );
}
