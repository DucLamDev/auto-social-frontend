"use client";
import { useState, type PropsWithChildren } from "react";
import { cn } from "@/lib/utils";
import { MobileMenu, MobileNav } from "./mobile-nav";
import { Sidebar } from "./sidebar";
import { Topbar } from "./topbar";

/** Desktop: sidebar + top bar. Below 1024px: a slim top bar, the bottom bar and its Menu sheet (main leaves room for the bar). */
export function AppShell({ children }: PropsWithChildren) {
  const [collapsed, setCollapsed] = useState(false); const [menuOpen, setMenuOpen] = useState(false);
  return <div className="min-h-screen">
    <Sidebar collapsed={collapsed} onCollapse={() => setCollapsed((v) => !v)} />
    <div className={cn("min-h-screen transition-[margin] duration-300", collapsed ? "lg:ml-[76px]" : "lg:ml-[252px]")}>
      <Topbar />
      <main className="mx-auto max-w-[1600px] px-4 pb-[calc(6rem+env(safe-area-inset-bottom))] pt-5 sm:px-6 sm:pt-6 lg:p-8">{children}</main>
    </div>
    <MobileNav menuOpen={menuOpen} onMenu={() => setMenuOpen(true)} />
    <MobileMenu open={menuOpen} onClose={() => setMenuOpen(false)} />
  </div>;
}
