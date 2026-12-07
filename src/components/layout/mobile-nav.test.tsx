import { fireEvent, render, screen, within } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { MobileMenu, MobileNav } from "./mobile-nav";

const nav = vi.hoisted(() => ({ pathname: "/pending-posts" }));
vi.mock("next/navigation", () => ({ usePathname: () => nav.pathname, useRouter: () => ({ replace: vi.fn() }) }));
vi.mock("@/hooks/use-auth", () => ({
  useCurrentUser: () => ({ data: { name: "Minh Anh", email: "minhanh@example.com" } }),
  useLogout: () => ({ mutateAsync: vi.fn(), isPending: false }),
}));

/** The bottom bar and its Menu sheet, wired the way AppShell wires them. */
function Phone() {
  const [open, setOpen] = useState(false);
  return <><MobileNav menuOpen={open} onMenu={() => setOpen(true)} /><MobileMenu open={open} onClose={() => setOpen(false)} /></>;
}

describe("phone navigation", () => {
  it("keeps the four daily pages in the bottom bar and lights the one shown", () => {
    nav.pathname = "/pending-posts";
    render(<Phone />);
    const bar = screen.getByRole("navigation", { name: "Điều hướng nhanh" });
    // Bài chờ duyệt belongs to Xuất bản.
    expect(within(bar).getByRole("link", { name: "Xuất bản" })).toHaveAttribute("aria-current", "page");
    for (const name of ["Tổng quan", "Duyệt bài", "Tài khoản"]) expect(within(bar).getByRole("link", { name })).not.toHaveAttribute("aria-current");
    expect(within(bar).getByRole("button", { name: "Menu" })).toHaveAttribute("aria-expanded", "false");
  });

  it("opens every other page from Menu and closes on the way there", () => {
    nav.pathname = "/campaigns";
    render(<Phone />);
    fireEvent.click(screen.getByRole("button", { name: "Menu" }));
    const sheet = screen.getByRole("dialog", { name: "Menu" });
    expect(within(sheet).getByText("minhanh@example.com")).toBeInTheDocument();
    expect(within(sheet).getByRole("link", { name: "Chiến dịch" })).toHaveAttribute("aria-current", "page");
    expect(within(sheet).getByRole("link", { name: "Nhật ký" })).toHaveAttribute("href", "/logs");
    // jsdom cannot open another document; what matters here is that the sheet gets out of the way.
    const stay = (event: MouseEvent) => event.preventDefault();
    window.addEventListener("click", stay);
    fireEvent.click(within(sheet).getByRole("link", { name: "Nhật ký" }));
    window.removeEventListener("click", stay);
    expect(screen.queryByRole("dialog", { name: "Menu" })).not.toBeInTheDocument();
  });
});
