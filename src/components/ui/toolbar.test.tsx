import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Toolbar } from "./toolbar";

const platformFilter = <select aria-label="Nền tảng" defaultValue=""><option value="">Mọi nền tảng</option><option value="voz">Voz</option></select>;

describe("Toolbar", () => {
  it("moves the filters into a Lọc sheet that shows how many are in use", () => {
    render(<Toolbar search="" onSearch={() => {}} filters={platformFilter} activeFilters={2} />);
    fireEvent.click(screen.getByRole("button", { name: /^Lọc\s*2$/ }));
    const sheet = screen.getByRole("dialog", { name: "Lọc danh sách" });
    expect(within(sheet).getByRole("combobox", { name: "Nền tảng" })).toBeInTheDocument();
    fireEvent.click(within(sheet).getByRole("button", { name: "Xem kết quả" }));
    expect(screen.queryByRole("dialog", { name: "Lọc danh sách" })).not.toBeInTheDocument();
  });

  it("has no Lọc button when the list has no filters", () => {
    render(<Toolbar search="" onSearch={() => {}} />);
    expect(screen.queryByRole("button", { name: /^Lọc/ })).not.toBeInTheDocument();
  });
});
