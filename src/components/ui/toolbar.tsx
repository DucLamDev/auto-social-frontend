"use client";
import { Search, SlidersHorizontal } from "lucide-react";
import { useState } from "react";
import { Button } from "./button";
import { Input, Select } from "./form";
import { Modal } from "./modal";

/**
 * Search, filters and an end slot above a list. On phones the filters move into a "Lọc" sheet (the button shows
 * how many are in use, `activeFilters`), so the search box keeps the row and the list starts higher.
 */
export function Toolbar({ search, onSearch, searchPlaceholder = "Tìm kiếm…", filters, end, activeFilters = 0 }: { search: string; onSearch: (value: string) => void; searchPlaceholder?: string; filters?: React.ReactNode; end?: React.ReactNode; activeFilters?: number }) {
  const [sheet, setSheet] = useState(false);
  return <div className="flex flex-wrap items-center gap-2 border-b border-border p-3 sm:flex-nowrap sm:gap-3 sm:p-4">
    <div className="relative min-w-40 flex-1 sm:w-full sm:max-w-xs sm:flex-none"><Search className="absolute left-3.5 top-3.5 size-4 text-slate-400 max-sm:text-slate-500" /><Input value={search} onChange={(e) => onSearch(e.target.value)} placeholder={searchPlaceholder} className="pl-10" /></div>
    {filters && <>
      <Button type="button" variant="secondary" className="h-11 shrink-0 px-3.5 sm:hidden" aria-haspopup="dialog" onClick={() => setSheet(true)}>
        <SlidersHorizontal className="size-4" />Lọc{activeFilters > 0 && <span className="grid h-5 min-w-5 place-items-center rounded-full bg-primary px-1.5 text-[11px] font-bold text-white">{activeFilters}</span>}
      </Button>
      <div className="hidden flex-1 flex-wrap items-center gap-2 sm:flex"><SlidersHorizontal className="ml-1 size-4 text-slate-400" />{filters}</div>
      <Modal open={sheet} onClose={() => setSheet(false)} title="Lọc danh sách">
        <div className="flex flex-col gap-3 [&_select]:w-full">{filters}</div>
        <Button type="button" className="mt-5 h-11 w-full" onClick={() => setSheet(false)}>Xem kết quả</Button>
      </Modal>
    </>}
    {end && <div className="shrink-0 sm:ml-auto">{end}</div>}
  </div>;
}
export function StatusFilter({ value, onChange }: { value: string; onChange: (value: string) => void }) { return <Select aria-label="Lọc trạng thái" className="w-44" value={value} onChange={(e) => onChange(e.target.value)}><option value="">Tất cả trạng thái</option><option value="ACTIVE">Hoạt động</option><option value="DRAFT">Bản nháp</option><option value="SCHEDULED">Đã lên lịch</option><option value="PUBLISHED">Đã đăng</option><option value="FAILED">Thất bại</option><option value="NEEDS_ACTION">Cần thao tác</option></Select>; }
