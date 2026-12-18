"use client";

import { useEffect, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { TopBar } from "@/components/TopBar";
import { Sidebar } from "@/components/Sidebar";
import { Footer } from "@/components/Footer";
import { CommandMenu } from "@/components/CommandMenu";
import { Shortcuts } from "@/components/Shortcuts";
import { markHydrated } from "@/lib/fusion";

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  useEffect(markHydrated, []);
  const showNav = pathname === "/" || (pathname?.startsWith("/c/") ?? false);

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
