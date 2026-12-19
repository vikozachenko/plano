"use client";

import { useEffect, useState } from "react";
import { addDays, addMonths, format } from "date-fns";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useAuth, useT, useUi } from "@/providers";
import { cap, iso, weekStartOf } from "@/lib/dates";
import { WeekGrid } from "@/features/plan/WeekGrid";
import { WeekReview } from "@/features/plan/WeekReview";
import { MyPlan } from "@/features/plan/MyPlan";
import { MonthView } from "@/features/plan/MonthView";
import { DayPlan } from "@/features/home/DayPlan";
import { Priorities } from "@/features/home/Priorities";
import { useProductivity } from "@/features/home/productivity";

type View = "day" | "week" | "month";

function rangeLabel(start: Date, end: Date, df: import("date-fns").Locale) {
  const sameMonth = start.getMonth() === end.getMonth();
  return sameMonth
    ? `${format(start, "d")} – ${format(end, "d MMMM yyyy", { locale: df })}`
    : `${format(start, "d MMM", { locale: df })} – ${format(end, "d MMM yyyy", { locale: df })}`;
}

export default function PlanPage() {
  const { t, df } = useT();
  const { profile } = useAuth();
  const { setHeader } = useUi();
  const wso = profile?.week_starts_on ?? 1;
  const [view, setView] = useState<View>("week");
  const [anchor, setAnchor] = useState(() => new Date());

  const ws = weekStartOf(anchor, wso);
  const we = addDays(ws, 6);
  const { data: prod } = useProductivity(iso(ws));

  useEffect(() => {
    setHeader({ title: t("plan.headerTitle"), subtitle: rangeLabel(ws, we, df) });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [t, df, anchor, wso]);

  const step = (dir: -1 | 1) =>
    setAnchor((a) => (view === "day" ? addDays(a, dir) : view === "week" ? addDays(a, 7 * dir) : addMonths(a, dir)));

  const navLabel =
    view === "day" ? cap(format(anchor, "EEEE, d MMMM", { locale: df }))
    : view === "week" ? `${t("plan.thisWeek")}: ${rangeLabel(ws, we, df)}`
    : cap(format(anchor, "LLLL yyyy", { locale: df }));

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="segmented">
          {(["day", "week", "month"] as const).map((v) => (
            <button key={v} data-on={view === v} onClick={() => setView(v)}>{t(`plan.${v}` as const)}</button>
          ))}
        </div>
        <div className="flex items-center gap-3">
          <div className="glass-strong flex items-center gap-1 rounded-2xl p-1">
            <button className="icon-btn !h-9 !w-9 !border-0 !shadow-none" onClick={() => step(-1)} aria-label="Previous"><ChevronLeft size={18} /></button>
            <button className="px-2 text-sm font-semibold" onClick={() => setAnchor(new Date())}>{navLabel}</button>
            <button className="icon-btn !h-9 !w-9 !border-0 !shadow-none" onClick={() => step(1)} aria-label="Next"><ChevronRight size={18} /></button>
          </div>
          <div className="glass-strong hidden rounded-2xl px-4 py-2.5 text-sm font-medium text-muted sm:block">
            {t("plan.weekProgress", { p: prod.weekPct })}
          </div>
        </div>
      </div>

      {view === "month" && (
        <MonthView anchor={anchor} onPick={(d) => { setAnchor(d); setView("day"); }} />
      )}

      {view === "day" && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1.4fr_1fr]">
          <DayPlan date={iso(anchor)} />
          <div className="space-y-5"><Priorities date={iso(anchor)} /><MyPlan /></div>
        </div>
      )}

      {view === "week" && (
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-[1.7fr_1fr]">
          <WeekGrid weekStart={iso(ws)} />
          <div className="space-y-5">
            <WeekReview weekStart={iso(ws)} />
            <MyPlan />
          </div>
        </div>
      )}
    </div>
  );
}
