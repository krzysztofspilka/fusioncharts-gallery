import { useEffect, useRef, useState } from "react";
import { AI_BUILDER_URL, LOGO_URL, OPEN_SIDEBAR, type NavLink } from "@/lib/site";
import { isWithin, ROUTES } from "@/lib/routes";
import { cn } from "@/lib/cn";
import { withBase } from "@/lib/base-path";
import { LANGUAGE_MENU } from "@/lib/weglot";
import { useTheme } from "@/components/theme";
import { Link } from "@/components/Link";
import { LanguageMenu } from "@/components/site/LanguageMenu";
import { ExternalIcon, MenuIcon, MoonIcon, SunIcon } from "@/components/Icon";

/** `isNew` adds a small raised "new" after the name, for sections added recently. */
const SITE_SECTIONS: (NavLink & { isNew?: boolean })[] = [
  { label: "Charts", href: ROUTES.charts },
  { label: "Stock", href: ROUTES.stock },
  { label: "Maps", href: ROUTES.maps },
  { label: "Dashboards", href: ROUTES.dashboards },
  { label: "Comparisons", href: ROUTES.comparisons },
  { label: "Data sources", href: ROUTES.dataSources },
  { label: "Integrations", href: ROUTES.integrations },
  // Solutions stays live at its address, but is out of the menu for now.
  { label: "Editor", href: ROUTES.themeEditor },
];

/** The site header. `path` is the current page's address, which marks its section in the menu. */
export function TopBar({ path, showNav }: { path: string; showNav: boolean }) {
  const { mode, toggle } = useTheme();

  return (
    <header className="brand-header sticky top-0 z-30 text-white">
      {/* On the narrowest phones, 320 px wide, the bar has less room than its parts ask for: the gaps close up and the
          logo gives way, scaled down whole, so the page never scrolls sideways and the theme button stays in view. */}
      <div className="flex h-16 items-center gap-3 px-4 sm:gap-6 sm:px-6 lg:gap-3 xl:gap-6">
        <div className="flex min-w-0 items-center gap-2 sm:shrink-0">
          {showNav && (
            <button
              type="button"
              onClick={() => window.dispatchEvent(new Event(OPEN_SIDEBAR))}
              aria-label="Open chart menu"
              className="grid h-9 w-9 shrink-0 place-items-center rounded-lg text-white/90 hover:bg-white/10 lg:hidden"
            >
              <MenuIcon size={20} />
            </button>
          )}
          <Link href={ROUTES.home} className="flex min-w-0 items-center" aria-label="FusionCharts home">
            <BrandLogo />
          </Link>
        </div>

        {/* The menu takes the space between the logo and the controls, and centres itself in it. */}
        <nav className="hidden h-full flex-1 items-stretch justify-center lg:flex xl:gap-1" aria-label="Primary">
          {SITE_SECTIONS.map((s) => {
            const active = isWithin(path, s.href);
            return (
              <Link
                key={s.href}
                href={s.href}
                aria-current={active ? "page" : undefined}
                className={cn("relative inline-flex items-center px-1.5 text-sm font-medium transition xl:px-3", active ? "text-white" : "text-white/70 hover:text-white")}
              >
                {s.label}
                {s.isNew && (
                  <>
                    {" "}
                    <span className="relative -top-1.5 ml-0.5 text-[10px] font-semibold leading-none tracking-wide text-[#6dffc0]">new</span>
                  </>
                )}
                {active && <span className="absolute inset-x-1.5 bottom-0 h-0.5 rounded-full bg-white xl:inset-x-3" aria-hidden="true" />}
              </Link>
            );
          })}
          <a
            href={AI_BUILDER_URL}
            target="_blank"
            rel="noopener noreferrer"
            title="FusionDev AI"
            className="inline-flex items-center gap-1.5 px-1.5 text-sm font-medium text-white/70 transition hover:text-white xl:px-3"
          >
            AI Builder
            <ExternalIcon size={12} className="opacity-60" />
          </a>
        </nav>

        <div className="ml-auto flex shrink-0 items-center gap-2">
          <MobileMenu />
          {LANGUAGE_MENU && <LanguageMenu path={path} />}
          <button
            type="button"
            onClick={toggle}
            aria-label={mode === "dark" ? "Switch to light theme" : "Switch to dark theme"}
            className="grid h-9 w-9 place-items-center rounded-lg text-white/90 transition hover:bg-white/10"
          >
            {mode === "dark" ? <SunIcon size={18} /> : <MoonIcon size={18} />}
          </button>
        </div>
      </div>
    </header>
  );
}

function BrandLogo() {
  const [failed, setFailed] = useState(false);
  const img = useRef<HTMLImageElement>(null);
  // The logo can fail before the header hydrates, when no error handler is listening yet.
  useEffect(() => {
    if (img.current?.complete && img.current.naturalWidth === 0) setFailed(true);
  }, []);
  if (failed) {
    return (
      <span className="flex items-center gap-2 text-lg font-semibold tracking-tight">
        <svg width="26" height="26" viewBox="0 0 32 32" aria-hidden="true">
          <rect x="2" y="18" width="5.5" height="12" rx="1.6" fill="#fff" />
          <rect x="9.5" y="11" width="5.5" height="19" rx="1.6" fill="#fff" />
          <rect x="17" y="4" width="5.5" height="26" rx="1.6" fill="#fff" />
          <rect x="24.5" y="22" width="5.5" height="8" rx="1.6" fill="#5fdcc0" />
        </svg>
        FusionCharts
      </span>
    );
  }
  return (
    <img
      ref={img}
      src={withBase(LOGO_URL)}
      alt="FusionCharts"
      width={160}
      height={26}
      fetchPriority="high"
      onError={() => setFailed(true)}
      className="brand-logo h-[26px] w-auto min-w-0 max-w-full object-contain object-left brightness-0 invert"
    />
  );
}

function MobileMenu() {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDoc);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDoc);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const item = "block rounded-lg px-3 py-1.5 text-sm text-muted transition hover:bg-surface2 hover:text-ink";

  return (
    <div ref={ref} className="relative lg:hidden">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Site menu"
        onClick={() => setOpen((o) => !o)}
        className="grid h-9 w-9 place-items-center rounded-lg text-white/90 transition hover:bg-white/10"
      >
        <MenuIcon size={18} />
      </button>
      {open && (
        <div role="menu" className="absolute right-0 top-full z-40 mt-2 min-w-48 rounded-xl border border-line bg-surface p-1.5 text-left shadow-[var(--shadow-raised)]">
          {SITE_SECTIONS.map((s) => (
            <Link key={s.href} href={s.href} role="menuitem" onClick={() => setOpen(false)} className={item}>
              {s.label}
              {s.isNew && (
                <>
                  {" "}
                  <span className="relative -top-1.5 ml-0.5 text-[10px] font-semibold leading-none tracking-wide text-[#0d9f6e] dark:text-[#6dffc0]">new</span>
                </>
              )}
            </Link>
          ))}
          <a href={AI_BUILDER_URL} target="_blank" rel="noopener noreferrer" role="menuitem" title="FusionDev AI" className={item}>
            AI Builder
          </a>
        </div>
      )}
    </div>
  );
}
