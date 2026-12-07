import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { pretendPhone } from "@/test/phone";
import { SourcesView } from "./sources-view";

const mocks = vi.hoisted(() => ({ sync: vi.fn(), promote: vi.fn() }));
vi.mock("@/hooks/use-auth", () => ({ useCurrentUser: () => ({ data: { role: "EDITOR" } }) }));
vi.mock("@/services/resources.service", () => ({ resourcesService: { createSource: vi.fn(), syncSource: mocks.sync, promoteSourceArticle: mocks.promote } }));
vi.mock("@/hooks/use-resources", () => ({
  useSources: () => ({ data: { items: [
    { id: "s1", name: "Blog VPSTTT", type: "RSS", url: "https://example.com/feed.xml", status: "ACTIVE", articleCount: 48, lastFetchedAt: "2026-12-07T08:00:00Z" },
    { id: "s2", name: "Bài viết thủ công", type: "MANUAL", url: null, status: "ACTIVE", articleCount: 9, lastFetchedAt: null },
  ] }, isPending: false, isError: false }),
  useSourceArticles: () => ({ data: { items: [
    { id: "a1", title: "Cấu hình firewall UFW", status: "FETCHED", publishedAt: "2026-12-06T00:00:00Z", source: { id: "s1", name: "Blog VPSTTT", type: "RSS" }, content: null },
    { id: "a2", title: "OpenNebula 6.10 có gì mới", status: "FETCHED", publishedAt: "2026-12-05T00:00:00Z", source: { id: "s1", name: "Blog VPSTTT", type: "RSS" }, content: { id: "ct-9", status: "WAITING_REVIEW" } },
  ], meta: { page: 1, totalPages: 1, total: 2 } }, isPending: false, isError: false }),
  useResourceMutation: (mutation: (...args: unknown[]) => unknown) => ({ isPending: false, mutateAsync: (...args: unknown[]) => mutation(...args) }),
}));

describe("SourcesView on a phone", () => {
  let restore: () => void;
  beforeEach(() => {
    restore = pretendPhone();
    mocks.sync.mockReset().mockResolvedValue({ inserted: 1, duplicates: 0, discovered: 1 });
  });
  afterEach(() => restore());

  it("lists sources as rows, and only fetched sources can be synced", async () => {
    render(<SourcesView />);
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
    const [feed, manual] = within(screen.getByRole("list", { name: "Nguồn nội dung" })).getAllByRole("listitem");
    expect(within(feed!).getByText(/^RSS Feed · 48 bài · Đồng bộ/)).toBeInTheDocument();
    expect(within(manual!).queryByRole("button", { name: /Đồng bộ ngay/ })).not.toBeInTheDocument();
    fireEvent.click(within(feed!).getByRole("button", { name: /Đồng bộ ngay/ }));
    await waitFor(() => expect(mocks.sync).toHaveBeenCalledWith("s1"));
  });

  it("lists crawled articles: Studio for those in the library, promotion for the rest", () => {
    render(<SourcesView />);
    fireEvent.click(screen.getByRole("button", { name: /Bài đã crawl/ }));
    const [fresh, promoted] = within(screen.getByRole("list", { name: "Bài đã crawl" })).getAllByRole("listitem");
    expect(within(fresh!).getByRole("button", { name: /Đưa vào thư viện/ })).toBeInTheDocument();
    expect(within(promoted!).getByRole("link", { name: /Mở Studio/ })).toHaveAttribute("href", "/studio/ct-9");
  });
});
