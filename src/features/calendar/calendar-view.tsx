"use client";
import { addDays, addMonths, eachDayOfInterval, endOfDay, endOfMonth, endOfWeek, format, isSameDay, isSameMonth, isToday, startOfDay, startOfMonth, startOfWeek, subDays, subMonths } from "date-fns";
import { vi } from "date-fns/locale";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useState } from "react";
import { PageHeader } from "@/components/layout/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/states";
import { useIsPhone } from "@/hooks/use-media-query";
import { usePublishJobs } from "@/hooks/use-resources";
import { cn, formatDate } from "@/lib/utils";

type CalendarMode = "day" | "week" | "month";
export function CalendarView() {
  const [mode, setMode] = useState<CalendarMode>("month"); const [cursor, setCursor] = useState(() => new Date());
  const isPhone = useIsPhone();
  const monthStart = startOfWeek(startOfMonth(cursor), { weekStartsOn: 1 }); const monthEnd = endOfWeek(endOfMonth(cursor), { weekStartsOn: 1 });
  // The day view asks for the whole day: the API filters scheduledAt between from and to exactly.
  const rangeStart = mode === "month" ? monthStart : mode === "week" ? startOfWeek(cursor, { weekStartsOn: 1 }) : startOfDay(cursor); const rangeEnd = mode === "month" ? monthEnd : mode === "week" ? endOfWeek(cursor, { weekStartsOn: 1 }) : endOfDay(cursor);
  const openDay = (day: Date) => { setCursor(day); setMode("day"); };
  const query = usePublishJobs({ limit: 1000, from: rangeStart.toISOString(), to: rangeEnd.toISOString() }, false); const jobs = query.data?.items ?? [];
  const move = (direction: number) => setCursor((date) => mode === "month" ? (direction > 0 ? addMonths(date, 1) : subMonths(date, 1)) : direction > 0 ? addDays(date, mode === "week" ? 7 : 1) : subDays(date, mode === "week" ? 7 : 1));
  const days = mode === "month" ? eachDayOfInterval({ start: monthStart, end: monthEnd }) : mode === "week" ? eachDayOfInterval({ start: rangeStart, end: rangeEnd }) : [cursor];
  return <div className="animate-enter"><PageHeader eyebrow="Schedule" title="Lịch xuất bản" description="Theo dõi lịch đăng theo timezone hệ thống. Scheduler tại backend chỉ enqueue job khi tới giờ." action={<div className="flex rounded-xl border border-border bg-white p-1">{(["day", "week", "month"] as const).map((item) => <button key={item} type="button" aria-pressed={mode === item} onClick={() => setMode(item)} className={cn("rounded-lg px-3 py-2 text-xs font-semibold capitalize max-sm:min-h-11 max-sm:px-4 max-sm:text-[13px]", mode === item ? "bg-primary text-white" : "text-slate-500 hover:bg-slate-50 max-sm:font-medium max-sm:text-slate-600")}>{item === "day" ? "Ngày" : item === "week" ? "Tuần" : "Tháng"}</button>)}</div>} />
    <Card className="overflow-hidden"><div className="flex items-center justify-between border-b border-border p-4"><div className="flex items-center gap-2"><Button variant="secondary" size="icon" onClick={() => move(-1)} aria-label="Trước"><ChevronLeft className="size-4" /></Button><Button variant="secondary" size="icon" onClick={() => move(1)} aria-label="Sau"><ChevronRight className="size-4" /></Button><Button variant="ghost" size="sm" onClick={() => setCursor(new Date())}>Hôm nay</Button></div><h2 className="text-sm font-bold capitalize">{mode === "day" ? format(cursor, "EEEE, dd MMMM yyyy", { locale: vi }) : format(cursor, "MMMM yyyy", { locale: vi })}</h2></div>
      {query.isPending ? <div className="grid grid-cols-7 gap-px bg-border p-px">{Array.from({ length: 35 }).map((_, index) => <Skeleton key={index} className="h-28 rounded-none bg-white" />)}</div> : query.isError ? <ErrorState error={query.error} onRetry={() => void query.refetch()} /> : mode === "month" ? <><div className="grid grid-cols-7 border-b border-border bg-slate-50">{["T2", "T3", "T4", "T5", "T6", "T7", "CN"].map((day) => <div key={day} className="px-2 py-3 text-center text-[10px] font-bold uppercase text-slate-400 max-sm:px-0 max-sm:py-2 max-sm:text-xs max-sm:font-semibold max-sm:text-slate-600">{day}</div>)}</div><div className="grid grid-cols-7 gap-px bg-border">{days.map((day) => { const dayJobs = jobs.filter((job) => job.scheduledAt && isSameDay(new Date(job.scheduledAt), day));
        // Phones: a cell is too narrow for the posts, so it shows how many there are and opens that day's list.
        // Its name comes from its content: one hidden sentence that starts with the day number and holds the count shown.
        if (isPhone) return <button key={day.toISOString()} type="button" onClick={() => openDay(day)} className={cn("flex min-h-14 flex-col items-center gap-1 bg-white py-1.5 transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary/40 motion-reduce:transition-none", !isSameMonth(day, cursor) && "bg-slate-50/60 text-slate-600")}>
          <span aria-hidden className={cn("grid size-7 place-items-center rounded-full text-xs font-semibold", isToday(day) && "bg-primary text-white")}>{format(day, "d")}</span>
          {dayJobs.length > 0 && <span aria-hidden className="min-w-5 rounded-full bg-indigo-50 px-1.5 text-center text-xs font-semibold leading-5 text-indigo-700">{dayJobs.length}</span>}
          <span className="sr-only">{`${format(day, "d")} tháng ${format(day, "M")} (${format(day, "EEEE", { locale: vi })}): ${dayJobs.length ? `${dayJobs.length} bài đã lên lịch` : "chưa có lịch"}`}</span>
        </button>;
        return <div key={day.toISOString()} className={cn("min-h-28 bg-white p-2", !isSameMonth(day, cursor) && "bg-slate-50/60 text-slate-300")}><span className={cn("grid size-7 place-items-center rounded-full text-xs font-semibold", isToday(day) && "bg-primary text-white")}>{format(day, "d")}</span><div className="mt-1 space-y-1">{dayJobs.slice(0, 3).map((job) => <div key={job.id} title={job.contentTitle} className="truncate rounded-md border-l-2 border-indigo-400 bg-indigo-50 px-1.5 py-1 text-[9px] font-medium text-indigo-800">{format(new Date(job.scheduledAt!), "HH:mm")} · {job.platform}</div>)}{dayJobs.length > 3 && <p className="px-1 text-[9px] font-semibold text-muted">+{dayJobs.length - 3} khác</p>}</div></div>; })}</div>{isPhone && <p className="px-4 py-3 text-xs text-muted">Chạm vào một ngày để xem các bài đã lên lịch.</p>}</> : <div className="divide-y divide-border">{days.map((day) => { const dayJobs = jobs.filter((job) => job.scheduledAt && isSameDay(new Date(job.scheduledAt), day)); return <section className="grid min-h-28 sm:grid-cols-[150px_1fr] max-sm:min-h-0" key={day.toISOString()}>
        {/* Phones: the day's name and date as one short band above its posts. */}
        <div className="bg-slate-50 p-4 max-sm:flex max-sm:items-baseline max-sm:gap-2 max-sm:py-2.5"><p className="text-xs font-bold capitalize max-sm:text-[13px]">{format(day, "EEEE", { locale: vi })}</p><p className="mt-1 text-2xl font-bold max-sm:order-first max-sm:mt-0 max-sm:text-lg">{format(day, "dd")}</p></div>
        <div className="p-4 max-sm:py-3">{dayJobs.length ? <div className="space-y-2">{dayJobs.map((job) => <div key={job.id} className="flex flex-wrap items-center gap-3 rounded-xl border border-border p-3 max-sm:gap-x-2 max-sm:gap-y-1"><span className="text-xs font-bold">{formatDate(job.scheduledAt, "HH:mm")}</span><span className="min-w-0 flex-1 truncate text-sm max-sm:font-semibold">{job.contentTitle}</span><span className="text-xs font-semibold text-muted max-sm:basis-full max-sm:truncate max-sm:font-medium">{job.platform} · {job.account}</span><Badge value={job.status} /></div>)}</div> : <p className="py-7 text-center text-xs text-muted max-sm:py-0 max-sm:text-left">Không có lịch đăng</p>}</div></section>; })}</div>}
      {!query.isPending && !query.isError && !jobs.length && mode === "day" && <EmptyState title="Ngày này chưa có lịch" description="Tạo campaign và chọn thời điểm để job xuất hiện trên lịch." />}
    </Card>
  </div>;
}
