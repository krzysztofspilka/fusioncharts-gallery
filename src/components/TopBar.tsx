"use client";

/**
 * Brand header in the FusionCharts marketing style: purple→blue gradient bar
 * (`.brand-header`), bar-mark logo + wordmark, a white center nav pill with
 * working dropdowns, and mint action buttons (`.btn-mint`). All destinations are
 * the real fusioncharts.com URLs (see catalog NAV_*). The mark is an original
 * SVG, not a copied asset.
 */
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  CART_URL,
  NAV_DEVELOPERS,
  NAV_LINKS,
  NAV_PRODUCTS,
  PRICING_URL,
  TRIAL_URL,
  VERCEL_DEPLOY_URL,
  type NavLink,
} from "@/lib/catalog";
import { cn } from "@/lib/cn";
import { useTheme } from "@/components/theme";
import { CartIcon, ChevronDownIcon, MenuIcon, MoonIcon, SunIcon, VercelIcon } from "@/components/Icon";

export function TopBar({ showNav, onMenu }: { showNav: boolean; onMenu: () => void }) {
  const { mode, toggle } = useTheme();

  return (
    <header className="brand-header sticky top-0 z-30 text-white">
      <div className="flex h-16 items-center gap-3 px-4 sm:px-6">
        {/* left: mobile menu + logo */}
        <div className="flex items-center gap-2">
          {showNav && (
            <button
              type="button"
              onClick={onMenu}
              aria-label="Open chart menu"
              className="grid h-9 w-9 place-items-center rounded-lg text-white/90 hover:bg-white/10 lg:hidden"
            >
              <MenuIcon size={20} />
            </button>
          )}

          <Link href="/" className="flex items-center gap-2.5" aria-label="FusionCharts demo home">
            <LogoMark />
            <span className="text-[19px] font-bold tracking-tight">FusionCharts</span>
          </Link>
        </div>

        {/* center: nav pill */}
        <nav className="mx-auto hidden xl:block" aria-label="Primary">
          <ul className="flex items-center gap-1 rounded-full bg-white px-2 py-1.5 text-[#1f2430] shadow-[0_4px_14px_-6px_rgba(0,0,0,0.4)]">
            <NavDropdown label="Products" items={NAV_PRODUCTS} />
            <NavDropdown label="Developers" items={NAV_DEVELOPERS} />
            {NAV_LINKS.map((link) => (
              <PillLink key={link.href} href={link.href}>
                {link.label}
              </PillLink>
            ))}
          </ul>
        </nav>

        {/* right: theme + actions */}
        <div className="ml-auto flex items-center gap-2">
          <button
            type="button"
            onClick={toggle}
            aria-label={mode === "dark" ? "Switch to light theme" : "Switch to dark theme"}
            className="grid h-9 w-9 place-items-center rounded-lg text-white/90 transition hover:bg-white/10"
          >
            {mode === "dark" ? <SunIcon size={18} /> : <MoonIcon size={18} />}
          </button>

          <a
            href={VERCEL_DEPLOY_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="hidden h-9 items-center gap-1.5 rounded-lg bg-black px-3.5 text-sm font-semibold text-white transition hover:bg-black/80 md:inline-flex"
          >
            <VercelIcon size={13} /> Deploy
          </a>
          <a href={PRICING_URL} target="_blank" rel="noopener noreferrer" className="btn-mint hidden h-9 items-center rounded-lg px-4 text-sm font-semibold sm:inline-flex">
            Pricing
          </a>
          <a href={TRIAL_URL} target="_blank" rel="noopener noreferrer" className="btn-mint inline-flex h-9 items-center rounded-lg px-4 text-sm font-semibold">
            Free Trial
          </a>
          <a href={CART_URL} target="_blank" rel="noopener noreferrer" aria-label="Buy now" className="btn-mint hidden h-9 w-9 place-items-center rounded-lg sm:grid">
            <CartIcon size={18} />
          </a>
        </div>
      </div>
    </header>
  );
}

function NavDropdown({ label, items }: { label: string; items: NavLink[] }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLLIElement>(null);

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

  return (
    <li ref={ref} className="relative">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-sm font-medium text-[#2a2f3a] transition hover:bg-[#f0eefc] hover:text-[#3a1d8a]"
      >
        {label}
        <ChevronDownIcon size={14} className={cn("opacity-60 transition", open && "rotate-180")} />
      </button>
      {open && (
        <div
          role="menu"
          className="absolute left-0 top-full z-40 mt-2 min-w-44 rounded-xl border border-line bg-surface p-1.5 text-left shadow-[var(--shadow-raised)]"
        >
          {items.map((item) => (
            <a
              key={item.href}
              href={item.href}
              target="_blank"
              rel="noopener noreferrer"
              role="menuitem"
              className="block rounded-lg px-3 py-1.5 text-sm text-muted transition hover:bg-surface2 hover:text-ink"
            >
              {item.label}
            </a>
          ))}
        </div>
      )}
    </li>
  );
}

function PillLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <li>
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center rounded-full px-3 py-1.5 text-sm font-medium text-[#2a2f3a] transition hover:bg-[#f0eefc] hover:text-[#3a1d8a]"
      >
        {children}
      </a>
    </li>
  );
}

/** Original bar-mark: four ascending rounded bars, evoking a column chart. */
function LogoMark() {
  return (
    <svg width="30" height="30" viewBox="0 0 32 32" aria-hidden="true" fill="#fff">
      <rect x="2" y="18" width="5.5" height="12" rx="1.6" />
      <rect x="9.5" y="11" width="5.5" height="19" rx="1.6" />
      <rect x="17" y="4" width="5.5" height="26" rx="1.6" />
      <rect x="24.5" y="22" width="5.5" height="8" rx="1.6" fill="#5fdcc0" />
    </svg>
  );
}
