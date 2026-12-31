"use client";
import { RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { PermissionGate } from "@/components/auth/permission-gate";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Select } from "@/components/ui/form";
import { useExtensionLoginChecks, useResourceMutation, useSessionKeepAlive } from "@/hooks/use-resources";
import { resourcesService } from "@/services/resources.service";
import { KEEPALIVE_OPTIONS, keepAliveLabel, keepAliveSummary, keepAliveWhen } from "./session-keepalive";

/** Shown in full; more accounts that must sign in again are left to the table. */
const LISTED = 6;

/**
 * Chrome tab of the accounts page: how often Chrome visits each account to keep it signed in (an admin picks it, the
 * choice saves at once), and the accounts it could not sign in again, with their posts waiting for that sign-in.
 */
export function SessionKeepAliveCard() {
  const settings = useSessionKeepAlive();
  const rows = useExtensionLoginChecks().data ?? [];
  const save = useResourceMutation((hours: number) => resourcesService.updateSessionKeepAlive(hours), ["session-keepalive", "extension-login-checks"]);
  const hours = settings.data?.intervalHours;
  const options = settings.data?.options?.length ? settings.data.options : KEEPALIVE_OPTIONS;
  const { kept, failing, heldPosts } = keepAliveSummary(rows);
  const on = typeof hours === "number" && hours > 0;
  const change = (value: number) => void save.mutateAsync(value)
    .then(() => toast.success(value ? `Chrome sẽ tự giữ đăng nhập mỗi ${value} giờ` : "Đã tắt tự giữ đăng nhập"))
    .catch((error: unknown) => toast.error(error instanceof Error ? error.message : "Không lưu được chu kỳ tự giữ đăng nhập"));

  return <Card className="mb-5 p-4" aria-labelledby="keepalive-title">
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div className="min-w-0 flex-1 basis-80">
        <h2 id="keepalive-title" className="text-sm font-bold">Tự giữ đăng nhập</h2>
        <p className="mt-0.5 text-xs leading-5 text-muted">Chrome tự ghé từng tài khoản theo chu kỳ để phiên không hết hạn: phiên còn thì chỉ ghé, phiên hết thì tự đăng nhập bằng thông tin đã lưu. Chỉ chạy khi Chrome rảnh, từng tài khoản một.</p>
        {settings.isSuccess && (on
          ? <p className="mt-2 text-xs font-semibold text-slate-700">{kept
            ? `${kept} tài khoản được giữ đăng nhập${failing.length ? ` · ${failing.length} cần đăng nhập lại` : ""}${heldPosts ? ` · ${heldPosts} bài chờ đăng nhập lại` : ""}`
            : "Chưa có tài khoản nào gắn với Chrome để giữ đăng nhập."}</p>
          : <p className="mt-2 text-xs font-semibold text-amber-700">Đang tắt: phiên có thể hết hạn khi lâu không đăng, và bài của tài khoản chưa đăng nhập sẽ báo lỗi như trước.</p>)}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {settings.isPending ? <p className="text-xs text-muted">Đang tải…</p>
          : settings.isError ? <>
            <p role="alert" className="text-xs font-semibold text-danger">Không tải được chu kỳ tự giữ đăng nhập.</p>
            <Button variant="ghost" size="sm" onClick={() => void settings.refetch()}><RefreshCw className="size-4" />Thử lại</Button>
          </>
          : <PermissionGate allow={["ADMIN"]} fallback={<p className="text-xs font-semibold text-slate-700">Chu kỳ: {keepAliveLabel(hours)}</p>}>
            <label htmlFor="keepalive-interval" className="shrink-0 text-xs font-semibold text-slate-600">Chu kỳ</label>
            <Select id="keepalive-interval" className="w-40" value={String(hours)} disabled={save.isPending} aria-busy={save.isPending} onChange={(event) => change(Number(event.target.value))}>
              {options.map((option) => <option key={option} value={option}>{keepAliveLabel(option)}</option>)}
            </Select>
          </PermissionGate>}
      </div>
    </div>
    {on && failing.length > 0 && <ul aria-label="Tài khoản cần đăng nhập lại" className="mt-3 divide-y divide-border border-t border-border">
      {failing.slice(0, LISTED).map((row) => {
        const when = keepAliveWhen(row.keepAlive.nextAt);
        return <li key={row.id} className="py-2 text-xs leading-5">
          <span className="font-semibold">{row.name}</span>
          <span className="text-amber-700">{row.keepAlive.heldPosts ? ` · ${row.keepAlive.heldPosts} bài đang chờ` : ""}{row.keepAlive.verifyOnly
            ? " · đã thử đăng nhập 3 lần không được: đăng nhập tay trong Chrome rồi bấm Test"
            : when ? ` · tự thử lại ${when}` : " · đang kiểm tra"}</span>
          {row.check?.message && <p className="line-clamp-2 text-muted" title={row.check.message}>{row.check.message}</p>}
        </li>;
      })}
      {failing.length > LISTED && <li className="py-2 text-xs text-muted">Còn {failing.length - LISTED} tài khoản khác: xem cột Trạng thái trong bảng.</li>}
    </ul>}
  </Card>;
}
