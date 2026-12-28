import { useEffect, useRef, type ReactNode } from "react";
import { cn } from "@/lib/cn";
import { CloseIcon } from "@/components/Icon";

/** Tailwind's `lg`, in rem as the stylesheet has it, so both follow the reader's font size. */
const DESKTOP = "(min-width: 64rem)";

/**
 * A sticky side column on desktop. Below `lg` it leaves the page flow so the
 * result comes first, and opens on demand: `left` is a modal drawer for
 * navigation, `bottom` is a non-modal sheet that keeps the page above it
 * visible and usable, for controls whose effect should stay in view.
 */
export function SidePanel({
  label,
  open,
  onClose,
  side = "left",
  className,
  children,
}: {
  label: string;
  open: boolean;
  onClose: () => void;
  side?: "left" | "bottom";
  className?: string;
  children: ReactNode;
}) {
  const panelRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  });
  const modal = side === "left";

  useEffect(() => {
    if (!open) return;
    const close = () => onCloseRef.current();
    const panel = panelRef.current;
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    closeRef.current?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    const desktop = window.matchMedia(DESKTOP);
    const onWiden = () => desktop.matches && close();
    document.addEventListener("keydown", onKey);
    desktop.addEventListener("change", onWiden);
    const root = document.documentElement;
    if (modal) root.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      desktop.removeEventListener("change", onWiden);
      if (modal) root.style.overflow = "";
      const active = document.activeElement;
      const focusLost = !active || active === document.body || panel?.contains(active);
      if (focusLost && opener?.isConnected) opener.focus({ preventScroll: true });
    };
  }, [open, modal]);

  return (
    <>
      {modal && (
        <div
          aria-hidden="true"
          onClick={onClose}
          className={cn(
            "fixed inset-0 z-40 bg-black/50 backdrop-blur-sm transition-opacity duration-200 lg:hidden",
            open ? "opacity-100" : "pointer-events-none opacity-0",
          )}
        />
      )}
      <div
        ref={panelRef}
        role={open ? "dialog" : "complementary"}
        aria-modal={open && modal ? true : undefined}
        aria-label={label}
        className={cn(
          "fixed z-50 flex flex-col overflow-hidden border-line bg-surface shadow-[var(--shadow-raised)] duration-200 ease-out",
          side === "left" ? "inset-y-0 left-0 w-[88vw] max-w-sm border-r" : "inset-x-0 bottom-0 h-[48dvh] rounded-t-2xl border-t",
          open
            ? "visible translate-x-0 translate-y-0 transition-[translate]"
            : cn("invisible transition-[translate,visibility]", side === "left" ? "-translate-x-full" : "translate-y-full"),
          "lg:visible lg:sticky lg:inset-auto lg:top-[calc(var(--below-bar)+0.5rem)] lg:z-auto lg:translate-none lg:rounded-xl lg:border lg:shadow-none lg:transition-none",
          side === "left" ? "lg:w-auto lg:max-w-none" : "lg:h-auto",
          className,
        )}
      >
        <div className="flex shrink-0 items-center justify-between gap-2 border-b border-line py-2 pl-4 pr-2 lg:hidden">
          <h2 className="text-base font-bold text-ink">{label}</h2>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="Close panel"
            className="grid size-11 place-items-center rounded-lg text-muted transition hover:bg-surface2 hover:text-ink"
          >
            <CloseIcon size={18} />
          </button>
        </div>
        {children}
      </div>
    </>
  );
}
