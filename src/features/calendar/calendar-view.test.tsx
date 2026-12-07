import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { pretendPhone } from "@/test/phone";
import { CalendarView } from "./calendar-view";

const mocks = vi.hoisted(() => ({ usePublishJobs: vi.fn() }));
vi.mock("@/hooks/use-resources", () => ({ usePublishJobs: mocks.usePublishJobs }));

const job = { id: "j1", platform: "Mastodon", account: "vpsttt", contentTitle: "Bật AAAA record", status: "SCHEDULED", attempt: 0, scheduledAt: new Date(2026, 11, 9, 9, 30).toISOString() };
const lastParams = () => mocks.usePublishJobs.mock.lastCall?.[0] as { from: string; to: string };

describe("CalendarView", () => {
  beforeEach(() => {
    // A fixed today (Monday 7/12/2026) so the month shown and the days asked for are known.
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date(2026, 11, 7, 15, 0));
    mocks.usePublishJobs.mockReset().mockReturnValue({ data: { items: [job] }, isPending: false, isError: false });
  });
  afterEach(() => { vi.useRealTimers(); });

  it("asks for the whole day in the day view, not only the current moment", () => {
    render(<CalendarView />);
    fireEvent.click(screen.getByRole("button", { name: "Ngày" }));
    expect(lastParams().from).toBe(new Date(2026, 11, 7, 0, 0, 0, 0).toISOString());
    expect(lastParams().to).toBe(new Date(2026, 11, 7, 23, 59, 59, 999).toISOString());
  });

  describe("on a phone", () => {
    let restore: () => void;
    beforeEach(() => { restore = pretendPhone(); });
    afterEach(() => restore());

    it("shows how many posts each day has and opens that day's list", () => {
      render(<CalendarView />);
      expect(screen.getByRole("button", { name: /^8 tháng 12 \(.+\): chưa có lịch$/ })).toBeInTheDocument();
      fireEvent.click(screen.getByRole("button", { name: /^9 tháng 12 \(.+\): 1 bài đã lên lịch$/ }));
      expect(screen.getByRole("button", { name: "Ngày" })).toHaveAttribute("aria-pressed", "true");
      expect(lastParams().from).toBe(new Date(2026, 11, 9).toISOString());
      expect(screen.getByText("Bật AAAA record")).toBeInTheDocument();
    });
  });
});
