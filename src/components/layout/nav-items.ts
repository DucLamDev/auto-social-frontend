import { BarChart3, BookOpenText, CalendarDays, CheckCheck, Clock3, FileText, LayoutDashboard, Megaphone, MessageSquareCode, ScrollText, Send, Settings, Sparkles, UsersRound, type LucideIcon } from "lucide-react";

/** `also`: other pages under this entry (it stays highlighted there). */
export type NavItem = { label: string; href: string; icon: LucideIcon; also?: readonly string[] };

/** Every page of the app, grouped as on the desktop sidebar (the phone menu shows the same groups). */
export const NAV_GROUPS: ReadonlyArray<{ label: string; items: readonly NavItem[] }> = [
  { label: "Tổng quan", items: [{ label: "Dashboard", href: "/dashboard", icon: LayoutDashboard }] },
  // Content Studio is the page of one library item, so it has no menu entry; "Thư viện nội dung" stays lit there.
  { label: "Nội dung", items: [{ label: "Nguồn nội dung", href: "/sources", icon: BookOpenText }, { label: "Thư viện nội dung", href: "/contents", icon: FileText, also: ["/studio"] }, { label: "Content đợi duyệt", href: "/ai-content", icon: Sparkles }, { label: "Prompt templates", href: "/prompts", icon: MessageSquareCode }] },
  { label: "Phân phối", items: [{ label: "Tài khoản", href: "/accounts", icon: UsersRound }, { label: "Chiến dịch", href: "/campaigns", icon: Megaphone }, { label: "Lịch xuất bản", href: "/calendar", icon: CalendarDays }, { label: "Publishing", href: "/publishing", icon: BarChart3 }, { label: "Bài chờ duyệt", href: "/pending-posts", icon: Clock3 }, { label: "Bài đã đăng", href: "/published-posts", icon: CheckCheck }] },
  { label: "Hệ thống", items: [{ label: "Hướng dẫn API", href: "/api-guide", icon: BookOpenText }, { label: "Nhật ký", href: "/logs", icon: ScrollText }, { label: "Cài đặt", href: "/settings", icon: Settings }] },
];

/** The phone's bottom bar: the four daily jobs of an operator; every other page is in the Menu sheet. */
export const PHONE_TABS: readonly NavItem[] = [
  { label: "Tổng quan", href: "/dashboard", icon: LayoutDashboard },
  { label: "Duyệt bài", href: "/ai-content", icon: Sparkles },
  { label: "Xuất bản", href: "/publishing", icon: Send, also: ["/pending-posts", "/published-posts"] },
  { label: "Tài khoản", href: "/accounts", icon: UsersRound },
];

export function isNavActive(pathname: string, item: Pick<NavItem, "href" | "also">) {
  return [item.href, ...(item.also ?? [])].some((href) => pathname === href || pathname.startsWith(`${href}/`));
}
