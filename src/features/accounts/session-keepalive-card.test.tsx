import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ExtensionLoginCheckRow, SessionKeepAliveSettings } from "@/services/resources.service";
import { SessionKeepAliveCard } from "./session-keepalive-card";

const mocks = vi.hoisted(() => ({
  role: "ADMIN",
  settings: { isPending: false, isSuccess: true, isError: false, data: undefined as SessionKeepAliveSettings | undefined },
  rows: [] as ExtensionLoginCheckRow[],
  update: vi.fn(),
  refetch: vi.fn(),
  toastSuccess: vi.fn(),
  toastError: vi.fn(),
}));

vi.mock("@/hooks/use-auth", () => ({ useCurrentUser: () => ({ data: { role: mocks.role } }) }));
vi.mock("@/hooks/use-resources", () => ({
  useSessionKeepAlive: () => ({ ...mocks.settings, refetch: mocks.refetch }),
  useExtensionLoginChecks: () => ({ data: mocks.rows }),
  useResourceMutation: (mutation: (value: never) => Promise<unknown>) => ({ isPending: false, mutateAsync: (value: never) => mutation(value) }),
}));
vi.mock("@/services/resources.service", () => ({ resourcesService: { updateSessionKeepAlive: mocks.update } }));
vi.mock("sonner", () => ({ toast: { success: mocks.toastSuccess, error: mocks.toastError } }));

const row = (id: string, keepAlive: ExtensionLoginCheckRow["keepAlive"], message?: string): ExtensionLoginCheckRow => ({
  id, name: id, platform: "Forum", configured: true, issues: [], keepAlive,
  check: message ? { id: `check-${id}`, status: "NEEDS_ACTION", message, source: "keepalive" } : null,
});
const later = () => new Date(Date.now() + 3 * 3_600_000).toISOString();

beforeEach(() => {
  mocks.role = "ADMIN";
  mocks.settings = { isPending: false, isSuccess: true, isError: false, data: { intervalHours: 12, options: [0, 6, 12, 24], updatedAt: null } };
  mocks.rows = [
    row("Linux Containers", { nextAt: later(), verifyOnly: false, failing: false, heldPosts: 0 }),
    row("Server Fault", { nextAt: later(), verifyOnly: true, failing: true, heldPosts: 2 }, "Nền tảng yêu cầu xác nhận thiết bị"),
    row("API account", null),
  ];
  mocks.update.mockReset().mockResolvedValue({ intervalHours: 6, options: [0, 6, 12, 24], updatedAt: null });
  mocks.toastSuccess.mockReset(); mocks.toastError.mockReset(); mocks.refetch.mockReset();
});
afterEach(cleanup);

describe("SessionKeepAliveCard", () => {
  it("sums up the accounts kept signed in and lists those a person has to sign in", () => {
    render(<SessionKeepAliveCard />);
    expect(screen.getByText("2 tài khoản được giữ đăng nhập · 1 cần đăng nhập lại · 2 bài chờ đăng nhập lại")).toBeInTheDocument();
    const list = screen.getByRole("list", { name: "Tài khoản cần đăng nhập lại" });
    expect(list).toHaveTextContent("Server Fault · 2 bài đang chờ · đã thử đăng nhập 3 lần không được: đăng nhập tay trong Chrome rồi bấm Test");
    expect(list).toHaveTextContent("Nền tảng yêu cầu xác nhận thiết bị");
    expect(list).not.toHaveTextContent("Linux Containers");
  });

  it("lets an admin change the interval, saved at once", async () => {
    render(<SessionKeepAliveCard />);
    const select = screen.getByLabelText("Chu kỳ");
    expect(select).toHaveValue("12");
    fireEvent.change(select, { target: { value: "6" } });
    await waitFor(() => expect(mocks.update).toHaveBeenCalledWith(6));
    expect(mocks.toastSuccess).toHaveBeenCalledWith("Chrome sẽ tự giữ đăng nhập mỗi 6 giờ");
  });

  it("says what turning it off means, and reports a refused change", async () => {
    mocks.update.mockRejectedValue(new Error("Chỉ quản trị viên được đổi"));
    render(<SessionKeepAliveCard />);
    fireEvent.change(screen.getByLabelText("Chu kỳ"), { target: { value: "0" } });
    await waitFor(() => expect(mocks.toastError).toHaveBeenCalledWith("Chỉ quản trị viên được đổi"));
    cleanup();

    mocks.settings = { ...mocks.settings, data: { intervalHours: 0, options: [0, 6, 12, 24], updatedAt: null } };
    render(<SessionKeepAliveCard />);
    expect(screen.getByText(/^Đang tắt: phiên có thể hết hạn/)).toBeInTheDocument();
    expect(screen.queryByRole("list", { name: "Tài khoản cần đăng nhập lại" })).not.toBeInTheDocument();
  });

  it("shows the interval read-only to other roles", () => {
    mocks.role = "EDITOR";
    render(<SessionKeepAliveCard />);
    expect(screen.getByText("Chu kỳ: Mỗi 12 giờ")).toBeInTheDocument();
    expect(screen.queryByRole("combobox")).not.toBeInTheDocument();
  });

  it("has loading, error and empty states", () => {
    mocks.settings = { isPending: true, isSuccess: false, isError: false, data: undefined };
    render(<SessionKeepAliveCard />);
    expect(screen.getByText("Đang tải…")).toBeInTheDocument();
    cleanup();

    mocks.settings = { isPending: false, isSuccess: false, isError: true, data: undefined };
    render(<SessionKeepAliveCard />);
    expect(screen.getByRole("alert")).toHaveTextContent("Không tải được chu kỳ tự giữ đăng nhập.");
    fireEvent.click(screen.getByRole("button", { name: "Thử lại" }));
    expect(mocks.refetch).toHaveBeenCalled();
    cleanup();

    mocks.settings = { isPending: false, isSuccess: true, isError: false, data: { intervalHours: 12, options: [0, 6, 12, 24], updatedAt: null } };
    mocks.rows = [];
    render(<SessionKeepAliveCard />);
    expect(screen.getByText("Chưa có tài khoản nào gắn với Chrome để giữ đăng nhập.")).toBeInTheDocument();
  });
});
