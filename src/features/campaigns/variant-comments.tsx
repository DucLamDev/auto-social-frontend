"use client";

import { MessageSquareText, Send, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { PermissionGate } from "@/components/auth/permission-gate";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Label, Textarea } from "@/components/ui/form";
import { useResourceMutation } from "@/hooks/use-resources";
import { formatDate } from "@/lib/utils";
import { resourcesService } from "@/services/resources.service";
import type { ContentVariant, VariantComment } from "@/types/domain";

/** The server's limits: a note of at most 2,000 characters, at most 100 notes on one post. */
export const MAX_COMMENT_LENGTH = 2000;
export const MAX_COMMENTS = 100;

const authorOf = (comment: VariantComment) => comment.author?.displayName ?? "Tài khoản đã xoá";

/** "2 nhận xét" on a post's header, so notes are seen while the post is folded. */
export function CommentCount({ variant }: { variant: ContentVariant }) {
  const count = variant.comments?.length ?? 0;
  if (!count) return null;
  return <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2 py-0.5 text-xs font-semibold text-primary">
    <MessageSquareText aria-hidden className="size-3.5" />{count} nhận xét
  </span>;
}

/**
 * "Nhận xét của admin" at the end of a post under review, read like editor's notes under the text
 * (name, time, words, a thin line between notes). Everyone who can read the post reads them; only an
 * admin writes or deletes them, and the server checks that too. The notes come with the variant list,
 * which this page refreshes every 2 seconds, so a new note shows up by itself.
 */
export function VariantComments({ variant }: { variant: ContentVariant }) {
  const comments = variant.comments ?? [];
  const [text, setText] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<VariantComment | null>(null);
  const add = useResourceMutation((body: string) => resourcesService.addVariantComment(variant.id, body), ["variants"]);
  const remove = useResourceMutation((commentId: string) => resourcesService.deleteVariantComment(variant.id, commentId), ["variants"]);
  const headingId = `comments-title-${variant.id}`;

  const submit = async () => {
    const body = text.trim();
    if (!body || add.isPending) return;
    try {
      await add.mutateAsync(body);
      setText("");
      toast.success(`Đã thêm nhận xét cho bài ${variant.platform}.`);
    } catch (error) { toast.error(error instanceof Error ? error.message : "Không thêm được nhận xét"); }
  };

  return <section aria-labelledby={headingId} className="space-y-3 border-t border-border pt-4">
    <h4 id={headingId} className="flex items-center gap-2 text-sm font-semibold text-slate-800">
      <MessageSquareText aria-hidden className="size-4 shrink-0 text-primary" />Nhận xét của admin{comments.length ? ` (${comments.length})` : ""}
    </h4>
    {comments.length ? <ol className="divide-y divide-border">{comments.map((comment) => <li key={comment.id} className="py-3 first:pt-0">
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
        <span className="font-semibold text-slate-800">{authorOf(comment)}</span>
        <time dateTime={comment.createdAt} className="text-muted">{formatDate(comment.createdAt)}</time>
        <PermissionGate allow={["ADMIN"]}>
          <Button size="sm" variant="ghost" className="ml-auto max-sm:min-h-11" aria-label={`Xoá nhận xét của ${authorOf(comment)} lúc ${formatDate(comment.createdAt)}`}
            disabled={remove.isPending} onClick={() => setDeleteTarget(comment)}><Trash2 className="size-4" />Xoá</Button>
        </PermissionGate>
      </div>
      <p className="mt-1 whitespace-pre-wrap break-words text-sm leading-6 text-slate-700">{comment.body}</p>
    </li>)}</ol> : <p className="text-xs text-muted">Chưa có nhận xét cho bài này.</p>}
    <PermissionGate allow={["ADMIN"]}>
      {comments.length >= MAX_COMMENTS
        ? <p className="text-xs text-amber-700">Bài này đã có {MAX_COMMENTS} nhận xét. Xoá bớt nhận xét cũ để thêm nhận xét mới.</p>
        : <form className="space-y-2" onSubmit={(event) => { event.preventDefault(); void submit(); }}>
          <Label htmlFor={`comment-${variant.id}`}>Thêm nhận xét</Label>
          <Textarea id={`comment-${variant.id}`} className="min-h-20" maxLength={MAX_COMMENT_LENGTH} value={text} disabled={add.isPending}
            placeholder="Ví dụ: đoạn mở bài còn giống quảng cáo, nên nêu một con số cụ thể."
            onChange={(event) => setText(event.target.value)}
            onKeyDown={(event) => { if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) { event.preventDefault(); void submit(); } }} />
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs text-muted">{text.length}/{MAX_COMMENT_LENGTH} ký tự · Ctrl + Enter để gửi</span>
            {/* Secondary on purpose: the card's only filled button is "Duyệt & đăng". */}
            <Button type="submit" size="sm" variant="secondary" className="max-sm:min-h-11" disabled={!text.trim()} loading={add.isPending}><Send className="size-4" />Gửi nhận xét</Button>
          </div>
        </form>}
    </PermissionGate>
    <ConfirmDialog
      open={Boolean(deleteTarget)}
      title="Xoá nhận xét này?"
      description={deleteTarget ? `Xoá nhận xét của ${authorOf(deleteTarget)} lúc ${formatDate(deleteTarget.createdAt)} dưới bài ${variant.platform}. Không khôi phục được.` : ""}
      confirmLabel="Xoá nhận xét"
      danger
      busy={remove.isPending}
      onClose={() => setDeleteTarget(null)}
      onConfirm={async () => {
        if (!deleteTarget) return;
        try {
          await remove.mutateAsync(deleteTarget.id);
          setDeleteTarget(null);
          toast.success("Đã xoá nhận xét.");
        } catch (error) { toast.error(error instanceof Error ? error.message : "Không xoá được nhận xét"); }
      }}
    />
  </section>;
}
