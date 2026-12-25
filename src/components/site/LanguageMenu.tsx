import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { cn } from "@/lib/cn";
import { loadLanguages, resumeLanguage, switchLanguage, useLanguages, type LanguageState } from "@/lib/weglot";
import { CheckIcon, GlobeIcon } from "@/components/Icon";

const NOTES: Partial<Record<LanguageState["status"], string>> = {
  idle: "Loading languages…",
  loading: "Loading languages…",
  failed: "Languages didn't load. Reload the page to try again.",
  "no-key": "Set PUBLIC_WEGLOT_API_KEY to list languages here.",
};

/** The language menu in the header. `path` is the current page's address. */
export function LanguageMenu({ path }: { path: string }) {
  const { status, languages, current } = useLanguages();
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLDivElement>(null);

  useEffect(() => resumeLanguage(path), [path]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [open]);

  // The languages can arrive after the menu opens, so the focus moves in once they are there.
  useEffect(() => {
    if (open && status === "ready") list.current?.querySelector<HTMLElement>('[aria-checked="true"]')?.focus();
  }, [open, status]);

  const close = () => {
    setOpen(false);
    button.current?.focus();
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (!open) return;
    if (e.key === "Escape") return close();
    if (e.key === "Tab") return setOpen(false);
    const items = [...(list.current?.querySelectorAll<HTMLElement>('[role="menuitemradio"]') ?? [])];
    const at = items.indexOf(document.activeElement as HTMLElement);
    const to = { ArrowDown: (at + 1) % items.length, ArrowUp: at <= 0 ? items.length - 1 : at - 1, Home: 0, End: items.length - 1 }[e.key];
    if (to === undefined || !items.length) return;
    e.preventDefault();
    items[to].focus();
  };

  return (
    <div ref={root} onKeyDown={onKeyDown} className="relative" data-wg-notranslate="">
      <button
        ref={button}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Language"
        title="Language"
        onClick={() => {
          loadLanguages(path);
          setOpen((o) => !o);
        }}
        className="grid h-9 w-9 place-items-center rounded-lg text-white/90 transition hover:bg-white/10"
      >
        <GlobeIcon size={18} />
      </button>
      {open && (
        <div className="absolute right-0 top-full z-40 mt-2 max-h-[70vh] w-48 overflow-y-auto rounded-xl border border-line bg-surface p-1.5 text-left shadow-[var(--shadow-raised)]">
          {status === "ready" ? (
            <div ref={list} role="menu" aria-label="Language">
              {languages.map(({ code, name }) => (
                <button
                  key={code}
                  type="button"
                  role="menuitemradio"
                  aria-checked={code === current}
                  lang={code}
                  tabIndex={-1}
                  onClick={() => {
                    switchLanguage(code);
                    close();
                  }}
                  className={cn(
                    "flex min-h-10 w-full items-center justify-between gap-2 rounded-lg px-3 text-left text-sm transition hover:bg-surface2 hover:text-ink sm:min-h-8",
                    code === current ? "font-medium text-ink" : "text-muted",
                  )}
                >
                  {name}
                  {code === current && <CheckIcon size={15} />}
                </button>
              ))}
            </div>
          ) : (
            <p role="status" className="break-words px-3 py-1.5 text-sm text-muted">
              {NOTES[status]}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
