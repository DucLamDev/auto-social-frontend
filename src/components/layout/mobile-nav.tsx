"use client";
import type { Route } from "next";
import Link from "next/link";
import { usePathname } from "next/navigation";
// Menu is three lines, not a grid: the grid icon looked the same as Tổng quan next to it.
import { LogOut, Menu as MenuIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { useCurrentUser } from "@/hooks/use-auth";
import { cn, initials } from "@/lib/utils";
import { NAV_GROUPS, PHONE_TABS, isNavActive } from "./nav-items";
import { useLogoutAndLeave } from "./use-logout-and-leave";

const tabClass = "flex h-full flex-col items-center justify-center gap-0.5 rounded-xl text-xs transition-colors motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40";
const pillClass = "grid h-8 w-14 place-items-center rounded-full transition-colors motion-reduce:transition-none";

/**
 * Bottom bar of phones and tablets (below 1024px): the four daily pages in thumb reach, and Menu for the
 * rest. Menu is lit while the page shown is not one of the four.
 */
export function MobileNav({ menuOpen, onMenu }: { menuOpen: boolean; onMenu: () => void }) {
  const pathname = usePathname();
  const elsewhere = menuOpen || !PHONE_TABS.some((tab) => isNavActive(pathname, tab));
  return <nav aria-label="Điều hướng nhanh" className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-white pb-[env(safe-area-inset-bottom)] lg:hidden">
    <ul className="mx-auto grid h-16 max-w-lg grid-cols-5 px-1">
      {PHONE_TABS.map((tab) => {
        const active = !menuOpen && isNavActive(pathname, tab);
        const Icon = tab.icon;
        return <li key={tab.href}><Link href={tab.href as Route} aria-current={active ? "page" : undefined} className={cn(tabClass, active ? "font-semibold text-primary-text" : "font-medium text-muted hover:text-foreground")}>
          <span aria-hidden className={cn(pillClass, active && "bg-primary-soft")}><Icon className="size-5" strokeWidth={active ? 2.3 : 2} /></span>{tab.label}
        </Link></li>;
      })}
      <li><button type="button" onClick={onMenu} aria-haspopup="dialog" aria-expanded={menuOpen} className={cn(tabClass, "w-full", elsewhere ? "font-semibold text-primary-text" : "font-medium text-muted hover:text-foreground")}>
        <span aria-hidden className={cn(pillClass, elsewhere && "bg-primary-soft")}><MenuIcon className="size-5" strokeWidth={elsewhere ? 2.3 : 2} /></span>Menu
      </button></li>
    </ul>
  </nav>;
}

/** The Menu sheet: who is signed in, sign out, and every page in the same groups as the desktop sidebar. */
export function MobileMenu({ open, onClose }: { open: boolean; onClose: () => void }) {
  const pathname = usePathname();
  const { data: user } = useCurrentUser();
  const { leave, pending } = useLogoutAndLeave();
  return <Modal open={open} onClose={onClose} title="Menu">
    <div className="space-y-5">
      <div className="flex items-center gap-3 rounded-2xl bg-slate-50 p-3">
        <span aria-hidden className="grid size-10 shrink-0 place-items-center rounded-xl bg-indigo-100 text-sm font-bold text-primary">{initials(user?.name)}</span>
        <div className="min-w-0 flex-1"><p className="truncate text-sm font-bold">{user?.name}</p><p className="truncate text-xs text-muted">{user?.email}</p></div>
        <Button variant="secondary" size="sm" className="h-11 shrink-0" loading={pending} onClick={() => void leave()}><LogOut className="size-4" />Đăng xuất</Button>
      </div>
      {NAV_GROUPS.map((group) => <section key={group.label}>
        <h3 className="mb-2 px-1 text-[13px] font-semibold text-muted">{group.label}</h3>
        <ul className="grid grid-cols-2 gap-2">{group.items.map((item) => {
          const active = isNavActive(pathname, item);
          const Icon = item.icon;
          return <li key={item.href}><Link href={item.href as Route} onClick={onClose} aria-current={active ? "page" : undefined}
            className={cn("flex min-h-12 items-center gap-2.5 rounded-xl border px-3 py-2 text-[13px] font-semibold leading-tight transition-colors", active ? "border-primary/30 bg-primary-soft text-primary-text" : "border-border bg-white text-slate-700 hover:bg-slate-50")}>
            <Icon aria-hidden className={cn("size-[18px] shrink-0", !active && "text-muted")} />{item.label}
          </Link></li>;
        })}</ul>
      </section>)}
    </div>
  </Modal>;
}
