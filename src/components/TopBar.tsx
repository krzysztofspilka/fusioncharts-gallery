"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { AI_CREATOR_URL, LOGO_URL, TRIAL_URL, type NavLink } from "@/lib/site";
import { cn } from "@/lib/cn";
import { useTheme } from "@/components/theme";
import { ExternalIcon, MenuIcon, MoonIcon, SparkIcon, SunIcon } from "@/components/Icon";

const SITE_SECTIONS: NavLink[] = [
  { label: "Charts", href: "/" },
  { label: "Dashboards", href: "/dashboards" },
  { label: "Maps", href: "/maps" },
  { label: "Theme Editor", href: "/theme-editor" },
  { label: "Solutions", href: "/solutions" },
];

export function TopBar({ showNav, onMenu }: { showNav: boolean; onMenu: () => void }) {
  const { mode, toggle } = useTheme();
  const pathname = usePathname() ?? "/";

  return (
    <header className="brand-header sticky top-0 z-30 text-white">
      <div className="flex h-16 items-center gap-6 px-4 sm:px-6">
        <div className="flex shrink-0 items-center gap-2">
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
          <Link href="/" className="flex items-center" aria-label="FusionCharts home">
            <BrandLogo />
          </Link>
        </div>

        <nav className="hidden h-full items-stretch gap-1 lg:flex" aria-label="Primary">
          {SITE_SECTIONS.map((s) => {
            const active = isActive(pathname, s.href);
            return (
              <Link
                key={s.href}
                href={s.href}
                aria-current={active ? "page" : undefined}
                className={cn("relative inline-flex items-center px-3 text-sm font-medium transition", active ? "text-white" : "text-white/70 hover:text-white")}
              >
                {s.label}
                {active && <span className="absolute inset-x-3 bottom-0 h-0.5 rounded-full bg-white" aria-hidden="true" />}
              </Link>
            );
          })}
          <a
            href={AI_CREATOR_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3 text-sm font-medium text-white/70 transition hover:text-white"
          >
            <SparkIcon size={14} />
            Create with AI
            <ExternalIcon size={12} className="opacity-60" />
          </a>
        </nav>

        <div className="ml-auto flex shrink-0 items-center gap-2">
          <MobileMenu />
          <button
            type="button"
            onClick={toggle}
            aria-label={mode === "dark" ? "Switch to light theme" : "Switch to dark theme"}
            className="grid h-9 w-9 place-items-center rounded-lg text-white/90 transition hover:bg-white/10"
          >
            {mode === "dark" ? <SunIcon size={18} /> : <MoonIcon size={18} />}
          </button>
          <a href={TRIAL_URL} target="_blank" rel="noopener noreferrer" className="btn-mint hidden h-9 items-center rounded-lg px-4 text-sm font-semibold sm:inline-flex">
            Start free trial
          </a>
        </div>
      </div>
    </header>
  );
}

function isActive(pathname: string, href: string): boolean {
  if (href === "/") return pathname === "/" || pathname.startsWith("/c/");
  return pathname === href || pathname.startsWith(`${href}/`);
}

function BrandLogo() {
  const [failed, setFailed] = useState(false);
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
    <Image
      src={LOGO_URL}
      alt="FusionCharts"
      width={160}
      height={26}
      unoptimized
      priority
      onError={() => setFailed(true)}
      className="h-[26px] w-auto brightness-0 invert"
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
            </Link>
          ))}
          <a href={AI_CREATOR_URL} target="_blank" rel="noopener noreferrer" role="menuitem" className={item}>
            Create with AI
          </a>
        </div>
      )}
    </div>
  );
}
