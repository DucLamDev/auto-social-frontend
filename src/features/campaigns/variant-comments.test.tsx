import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { ContentVariant, UserRole } from "@/types/domain";
import { CommentCount, VariantComments } from "./variant-comments";

const mocks = vi.hoisted(() => ({ role: "ADMIN" as UserRole, add: vi.fn(), remove: vi.fn() }));
vi.mock("@/hooks/use-auth", () => ({ useCurrentUser: () => ({ data: { role: mocks.role } }) }));
vi.mock("@/hooks/use-resources", () => ({
  useResourceMutation: (fn: (...args: unknown[]) => unknown) => ({ mutateAsync: (...args: unknown[]) => fn(...args), isPending: false }),
}));
vi.mock("@/services/resources.service", () => ({ resourcesService: { addVariantComment: mocks.add, deleteVariantComment: mocks.remove } }));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

const variant = (comments: ContentVariant["comments"]): ContentVariant => ({ id: "variant-1", contentId: "content-1", platform: "Mastodon", platformSlug: "mastodon", body: "Bài viết", status: "GENERATED", comments });
const note = { id: "comment-1", body: "Đoạn mở bài còn giống quảng cáo.\nNêu một con số cụ thể.", createdAt: "2026-12-18T02:12:00.000Z", author: { id: "admin-1", displayName: "Quản trị" } };

describe("admin notes under a post under review", () => {
  beforeEach(() => {
    mocks.role = "ADMIN";
    mocks.add.mockReset().mockResolvedValue(note);
    mocks.remove.mockReset().mockResolvedValue({ deleted: true });
  });

  it("shows every note and its author to an editor, who can neither write nor delete one", () => {
    mocks.role = "EDITOR";
    render(<VariantComments variant={variant([note, { ...note, id: "comment-2", body: "Bỏ hashtag thứ hai.", author: null }])} />);
    expect(screen.getByRole("heading", { name: "Nhận xét của admin (2)" })).toBeInTheDocument();
    expect(screen.getByText("Quản trị")).toBeInTheDocument();
    // A note outlives its author's account.
    expect(screen.getByText("Tài khoản đã xoá")).toBeInTheDocument();
    expect(screen.getByText(/Nêu một con số cụ thể/)).toBeInTheDocument();
    expect(screen.queryByLabelText("Thêm nhận xét")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Xoá nhận xét/ })).not.toBeInTheDocument();
  });

  it("lets an admin send a trimmed note, then empties the field", async () => {
    render(<VariantComments variant={variant([])} />);
    expect(screen.getByText("Chưa có nhận xét cho bài này.")).toBeInTheDocument();
    const send = screen.getByRole("button", { name: "Gửi nhận xét" });
    expect(send).toBeDisabled();
    fireEvent.change(screen.getByLabelText("Thêm nhận xét"), { target: { value: "  Viết lại câu kết.  " } });
    fireEvent.click(send);
    await waitFor(() => expect(mocks.add).toHaveBeenCalledWith("variant-1", "Viết lại câu kết."));
    await waitFor(() => expect(screen.getByLabelText("Thêm nhận xét")).toHaveValue(""));
  });

  it("deletes a note only after the admin confirms it", async () => {
    render(<VariantComments variant={variant([note])} />);
    fireEvent.click(screen.getByRole("button", { name: /Xoá nhận xét của Quản trị/ }));
    expect(mocks.remove).not.toHaveBeenCalled();
    fireEvent.click(within(await screen.findByRole("dialog")).getByRole("button", { name: "Xoá nhận xét" }));
    await waitFor(() => expect(mocks.remove).toHaveBeenCalledWith("variant-1", "comment-1"));
  });

  it("counts the notes on the post header, and shows nothing for a post without notes", () => {
    const { rerender } = render(<CommentCount variant={variant([note])} />);
    expect(screen.getByText("1 nhận xét")).toBeInTheDocument();
    rerender(<CommentCount variant={variant([])} />);
    expect(screen.queryByText(/nhận xét/)).not.toBeInTheDocument();
  });
});
