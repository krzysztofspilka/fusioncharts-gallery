"use client";

/**
 * Top-level client shell: branded header + (on chart pages) a collapsible
 * sidebar around the server-rendered page content, with a global footer,
 * command palette (⌘K) and keyboard shortcuts. The gallery landing is
 * full-width; chart detail pages (`/c/...`) get the catalog rail. Page content
 * is passed through as `children`, so route bodies stay Server Components.
 */
import { useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { TopBar } from "@/components/TopBar";
import { Sidebar } from "@/components/Sidebar";
import { Footer } from "@/components/Footer";
import { CommandMenu } from "@/components/CommandMenu";
import { Shortcuts } from "@/components/Shortcuts";

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const showNav = pathname?.startsWith("/c/") ?? false;

  const [collapsed, setCollapsed] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);

  return (
    <div className="flex min-h-screen flex-col">
      <TopBar showNav={showNav} onMenu={() => setDrawerOpen(true)} />
      <div className="flex flex-1">
        {showNav && (
          <Sidebar
            collapsed={collapsed}
            onToggleCollapse={() => setCollapsed((c) => !c)}
            drawerOpen={drawerOpen}
            onCloseDrawer={() => setDrawerOpen(false)}
          />
        )}
        <main className="min-w-0 flex-1">{children}</main>
      </div>
      <Footer />
      <CommandMenu />
      <Shortcuts />
    </div>
  );
}
