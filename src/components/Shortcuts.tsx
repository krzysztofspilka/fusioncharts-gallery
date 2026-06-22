"use client";

/**
 * Global keyboard shortcuts (GitHub/Highcharts-style) plus a `?` cheat-sheet:
 *   [ / ]  previous / next chart      t  toggle theme
 *   /      focus search               ?  show this help      ⌘K  command menu
 * Shortcuts are ignored while typing in a field. The ⌘K palette lives in
 * CommandMenu; it's listed here for discoverability.
 */
import { useCallback, useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { neighbors } from "@/lib/catalog";
import { useTheme } from "@/components/theme";

const SHEET: { keys: string[]; label: string }[] = [
  { keys: ["⌘", "K"], label: "Open command menu" },
  { keys: ["["], label: "Previous chart" },
  { keys: ["]"], label: "Next chart" },
  { keys: ["/"], label: "Focus search" },
  { keys: ["t"], label: "Toggle theme" },
  { keys: ["?"], label: "Show shortcuts" },
];

function isTyping(target: EventTarget | null): boolean {
  const el = target as HTMLElement | null;
  if (!el) return false;
  const tag = el.tagName;
  return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || el.isContentEditable;
}

export function Shortcuts() {
  const router = useRouter();
  const pathname = usePathname();
  const { toggle } = useTheme();
  const [helpOpen, setHelpOpen] = useState(false);

  const onKey = useCallback(
    (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setHelpOpen(false);
        return;
      }
      if (e.metaKey || e.ctrlKey || e.altKey || isTyping(e.target)) return;

      const slug = pathname?.startsWith("/c/") ? pathname.slice(3) : null;

      switch (e.key) {
        case "[": {
          if (!slug) return;
          const { prev } = neighbors(slug);
          if (prev) {
            e.preventDefault();
            router.push(`/c/${prev.slug}`);
          }
          break;
        }
        case "]": {
          if (!slug) return;
          const { next } = neighbors(slug);
          if (next) {
            e.preventDefault();
            router.push(`/c/${next.slug}`);
          }
          break;
        }
        case "t":
          e.preventDefault();
          toggle();
          break;
        case "/": {
          const input = document.querySelector<HTMLInputElement>('input[type="search"]:not([hidden])');
          if (input) {
            e.preventDefault();
            input.focus();
          }
          break;
        }
        case "?":
          e.preventDefault();
          setHelpOpen((o) => !o);
          break;
      }
    },
    [pathname, router, toggle],
  );

  useEffect(() => {
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onKey]);

  if (!helpOpen) return null;

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/55 backdrop-blur-sm" onClick={() => setHelpOpen(false)} />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Keyboard shortcuts"
        className="relative w-full max-w-sm overflow-hidden rounded-2xl border border-line bg-surface p-5 shadow-[var(--shadow-raised)]"
      >
        <h2 className="text-sm font-semibold text-ink">Keyboard shortcuts</h2>
        <ul className="mt-4 space-y-2.5">
          {SHEET.map((row) => (
            <li key={row.label} className="flex items-center justify-between gap-4 text-sm">
              <span className="text-muted">{row.label}</span>
              <span className="flex gap-1">
                {row.keys.map((k) => (
                  <kbd
                    key={k}
                    className="min-w-6 rounded-md border border-line bg-surface2 px-1.5 py-0.5 text-center font-mono text-xs text-ink"
                  >
                    {k}
                  </kbd>
                ))}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
