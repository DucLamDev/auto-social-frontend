import type { ReactNode } from "react";

/**
 * Page title, description and actions. On phones the small eyebrow label is left out and the actions stay on
 * one row that scrolls sideways instead of stacking one button per line.
 */
export function PageHeader({ eyebrow, title, description, action }: { eyebrow?: string; title: string; description?: string; action?: ReactNode }) {
  return <div className="mb-5 flex flex-col justify-between gap-3 sm:mb-6 sm:flex-row sm:items-end sm:gap-4">
    <div className="min-w-0">
      {eyebrow && <p className="mb-1 hidden text-[11px] font-bold uppercase tracking-[.16em] text-primary sm:block">{eyebrow}</p>}
      <h1 className="text-2xl font-bold tracking-tight max-sm:text-[22px] max-sm:leading-tight sm:text-[28px]">{title}</h1>
      {description && <p className="mt-1 max-w-2xl text-[13px] leading-5 text-muted sm:mt-1.5 sm:text-sm sm:leading-6">{description}</p>}
    </div>
    {action && <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 max-sm:relative sm:mx-0 sm:shrink-0 sm:overflow-visible sm:px-0 max-sm:[&>*]:w-max max-sm:[&>*]:flex-nowrap max-sm:[&>*>*]:shrink-0 max-sm:[&_a]:whitespace-nowrap">{action}</div>}
  </div>;
}
