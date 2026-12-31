import { describe, expect, it } from "vitest";
import type { ExtensionLoginCheckRow } from "@/services/resources.service";
import { keepAliveLabel, keepAliveNote, keepAliveSummary, keepAliveWhen } from "./session-keepalive";

const now = Date.parse("2026-12-19T10:00:00.000Z");
const at = (minutes: number) => new Date(now + minutes * 60_000).toISOString();

describe("session keep-alive texts", () => {
  it("names the interval, with 0 as off", () => {
    expect(keepAliveLabel(12)).toBe("Mỗi 12 giờ");
    expect(keepAliveLabel(0)).toBe("Tắt");
    expect(keepAliveLabel(undefined)).toBe("—");
  });

  it("says a due visit waits for Chrome to be free, and gives a later one as a distance", () => {
    expect(keepAliveWhen(at(-30), now)).toBe("khi Chrome rảnh");
    expect(keepAliveWhen(at(1), now)).toBe("khi Chrome rảnh");
    expect(keepAliveWhen(at(180), now)).toBe("khoảng 3 giờ nữa");
    // Nothing planned: a check is queued or running, or the keep-alive is off.
    expect(keepAliveWhen(null, now)).toBeNull();
    expect(keepAliveWhen("not a date", now)).toBeNull();
  });

  it("words the next visit after the account's last result", () => {
    expect(keepAliveNote({ nextAt: at(-5), verifyOnly: false, failing: false, heldPosts: 0 }, now)).toBe("Tự kiểm tiếp khi Chrome rảnh");
    expect(keepAliveNote({ nextAt: at(-5), verifyOnly: false, failing: true, heldPosts: 1 }, now)).toBe("Tự thử đăng nhập lại khi Chrome rảnh");
    expect(keepAliveNote({ nextAt: at(-5), verifyOnly: true, failing: true, heldPosts: 1 }, now)).toBe("Tự kiểm phiên khi Chrome rảnh: cần đăng nhập tay trong Chrome");
    expect(keepAliveNote({ nextAt: null, verifyOnly: false, failing: false, heldPosts: 0 }, now)).toBeNull();
    expect(keepAliveNote(null, now)).toBeNull();
  });

  it("counts only the accounts the keep-alive looks after", () => {
    const row = (id: string, keepAlive: ExtensionLoginCheckRow["keepAlive"]): ExtensionLoginCheckRow => ({ id, name: id, platform: "Forum", configured: true, issues: [], check: null, keepAlive });
    const summary = keepAliveSummary([
      row("ok", { nextAt: at(600), verifyOnly: false, failing: false, heldPosts: 0 }),
      row("signed-out", { nextAt: at(30), verifyOnly: false, failing: true, heldPosts: 2 }),
      row("locked", { nextAt: at(30), verifyOnly: true, failing: true, heldPosts: 1 }),
      row("api", null),
      row("old-backend", undefined),
    ]);
    expect(summary.kept).toBe(3);
    expect(summary.failing.map((item) => item.id)).toEqual(["signed-out", "locked"]);
    expect(summary.heldPosts).toBe(3);
  });
});
