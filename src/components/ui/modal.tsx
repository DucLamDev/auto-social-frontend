"use client";
import { X } from "lucide-react";
import { useEffect, useId, useLayoutEffect, useRef, type PropsWithChildren } from "react";
import { createPortal } from "react-dom";
import { playClosing } from "@/lib/overlay";
import { Button } from "./button";
import { cn } from "@/lib/utils";

/**
 * A dialog over the page: on a phone it is a sheet that slides up from the bottom (thumb reach), on wider
 * screens a centred box. It closes with its button, Esc or a click outside, animated both ways.
 */
export function Modal({ open, onClose, title, description, children, className }: PropsWithChildren<{ open: boolean; onClose: () => void; title: string; description?: string; className?: string }>) {
  const root = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLElement>(null);
  const scrollTop = useRef(0);
  const titleId = useId();

  useEffect(() => {
    if (!open) return;
    const listener = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", listener);
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", listener); document.body.style.overflow = ""; };
  }, [open, onClose]);
  // Focus moves into the dialog (unless a field already took it) and back to the opener once it is gone.
  useEffect(() => {
    if (!open) return;
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    if (panel.current && !panel.current.contains(document.activeElement)) panel.current.focus({ preventScroll: true });
    return () => { if (opener?.isConnected) opener.focus({ preventScroll: true }); };
  }, [open]);
  // The dialog leaves with an animation played on a copy (see playClosing).
  useLayoutEffect(() => {
    if (!open) return;
    const node = root.current;
    scrollTop.current = 0;
    return () => { if (node) playClosing(node, scrollTop.current); };
  }, [open]);

  if (!open || typeof document === "undefined") return null;
  return createPortal(<div ref={root} className="overlay-backdrop fixed inset-0 z-50 flex items-end justify-center bg-[#020617]/45 backdrop-blur-[2px] sm:items-center sm:p-4" role="presentation" onMouseDown={(e) => { if (e.currentTarget === e.target) onClose(); }}>
    <section ref={panel} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby={titleId} onScroll={(e) => { scrollTop.current = e.currentTarget.scrollTop; }}
      className={cn("overlay-panel max-h-[92dvh] w-full max-sm:max-h-[88dvh] max-w-lg overflow-y-auto overscroll-contain rounded-t-3xl bg-white shadow-2xl outline-none sm:rounded-2xl", className)}>
      <div className="sticky top-0 z-10 border-b border-border bg-white px-5 pb-4 pt-2 sm:px-6 sm:py-5">
        <div aria-hidden className="mx-auto mb-2 h-1 w-10 rounded-full bg-slate-300 sm:hidden" />
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0"><h2 id={titleId} className="text-lg font-bold">{title}</h2>{description && <p className="mt-1 text-sm text-muted">{description}</p>}</div>
          <Button variant="ghost" size="icon" className="-mr-2 shrink-0 sm:mr-0" onClick={onClose} aria-label="Đóng"><X className="size-5" /></Button>
        </div>
      </div>
      <div className="p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:p-6">{children}</div>
    </section>
  </div>, document.body);
}
