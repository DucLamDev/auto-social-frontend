import { fromNow } from "@/lib/utils";
import type { ExtensionLoginCheckRow, SessionKeepAliveInfo } from "@/services/resources.service";

/** The choices of the session keep-alive interval (backend 1.41.0); 0 is off. */
export const KEEPALIVE_OPTIONS = [0, 6, 12, 24];

export function keepAliveLabel(hours: number | undefined): string {
  if (hours === undefined) return "—";
  return hours ? `Mỗi ${hours} giờ` : "Tắt";
}

/**
 * When Chrome next visits the account: "khoảng 3 giờ nữa", or "khi Chrome rảnh" once due (Chrome takes one account at a
 * time, and only while it has no post to publish). Null when no visit is planned (a check is running, or it is off).
 */
export function keepAliveWhen(nextAt: string | null | undefined, now = Date.now()): string | null {
  if (!nextAt) return null;
  const at = Date.parse(nextAt);
  if (!Number.isFinite(at)) return null;
  return at - now <= 60_000 ? "khi Chrome rảnh" : fromNow(nextAt, now);
}

/** The line under "last check" of a Chrome account the keep-alive looks after; null when nothing is planned. */
export function keepAliveNote(info: SessionKeepAliveInfo | null | undefined, now = Date.now()): string | null {
  if (!info) return null;
  const when = keepAliveWhen(info.nextAt, now);
  if (!when) return null;
  if (info.failing && info.verifyOnly) return `Tự kiểm phiên ${when}: cần đăng nhập tay trong Chrome`;
  if (info.failing) return `Tự thử đăng nhập lại ${when}`;
  return `Tự kiểm tiếp ${when}`;
}

/** The card's counts: accounts looked after, those that must sign in again, and their posts waiting for it. */
export function keepAliveSummary(rows: ExtensionLoginCheckRow[]) {
  const kept = rows.filter((row): row is ExtensionLoginCheckRow & { keepAlive: SessionKeepAliveInfo } => Boolean(row.keepAlive));
  const failing = kept.filter((row) => row.keepAlive.failing);
  return { kept: kept.length, failing, heldPosts: kept.reduce((sum, row) => sum + (row.keepAlive.heldPosts || 0), 0) };
}
