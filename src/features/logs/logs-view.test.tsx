import { fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { pretendPhone } from "@/test/phone";
import { LogsView } from "./logs-view";

vi.mock("@/hooks/use-auth", () => ({ useCurrentUser: () => ({ data: { role: "ADMIN" } }) }));
vi.mock("@/hooks/use-resources", () => ({
  useLogs: () => ({ data: { items: [
    { id: "pl-1", platform: "mastodon", account: "vpsttt", contentTitle: "Bật AAAA record", attempt: 1, maxAttempts: 3, status: "PUBLISHED", publishedUrl: "https://example.com/p1", error: null, startedAt: "2026-12-07T08:00:00Z", finishedAt: "2026-12-07T08:01:00Z" },
    { id: "pl-2", platform: "x", account: "vpsttt_vn", contentTitle: "Checklist SSH", attempt: 1, maxAttempts: 3, status: "FAILED", publishedUrl: null, error: { code: "PLATFORM_AUTH_FAILED", message: "Token X đã hết hạn." }, startedAt: "2026-12-07T02:00:00Z", finishedAt: "2026-12-07T02:00:05Z" },
  ] }, isPending: false, isError: false }),
  useAudit: () => ({ data: { items: [
    { id: "al-1", action: "campaign.automate", resource: "campaign", resourceId: "c1", actor: { name: "Minh Anh", email: "minhanh@example.com" }, requestId: "req-1", metadata: { accounts: 3 }, createdAt: "2026-12-07T08:00:00Z" },
  ] }, isPending: false, isError: false }),
}));

describe("LogsView on a phone", () => {
  let restore: () => void;
  beforeEach(() => { restore = pretendPhone(); });
  afterEach(() => restore());

  it("lists publish attempts as rows with the post link or the error, and the ID to trace", () => {
    render(<LogsView />);
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
    const [published, failed] = within(screen.getByRole("list", { name: "Publish logs" })).getAllByRole("listitem");
    expect(within(published!).getByRole("link")).toHaveAttribute("href", "https://example.com/p1");
    expect(within(failed!).getByText("PLATFORM_AUTH_FAILED")).toBeInTheDocument();
    expect(within(failed!).getByText("pl-2")).toBeInTheDocument();
  });

  it("lists audit entries with who did what", () => {
    render(<LogsView />);
    fireEvent.click(screen.getByRole("button", { name: /Audit logs/ }));
    const entry = within(screen.getByRole("list", { name: "Audit logs" })).getByRole("listitem");
    expect(within(entry).getByText("campaign.automate")).toBeInTheDocument();
    expect(within(entry).getByText("Minh Anh · minhanh@example.com")).toBeInTheDocument();
    expect(within(entry).getByText("request req-1 · al-1")).toBeInTheDocument();
  });
});
