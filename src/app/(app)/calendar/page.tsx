"use client";

import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { addMonths, format, getDaysInMonth, startOfMonth } from "date-fns";
import clsx from "clsx";
import { Card } from "@/components/ui";
import { useAuth, useT } from "@/providers";
import { supabase } from "@/lib/supabase/client";
import { unwrap, useLoad } from "@/lib/hooks";
import { iso } from "@/lib/dates";
import { useWorkoutTypes } from "@/features/workouts/useWorkoutTypes";
import type { CalEvent, Project, Task, Workout } from "@/lib/types";
import { EventForm } from "@/features/calendar/EventForm";
import { GoogleSync } from "@/features/calendar/GoogleSync";
import { googleConfigured } from "@/lib/google";

type Mark = { kind: "event" | "deadline" | "personal" | "task" | "project" | "workout"; title: string; color: string; time?: string; event?: CalEvent };
const KIND_COLOR = { deadline: "#ff7baf", personal: "#b885ff", task: "#4be3e3", project: "#ffa36b", workout: "#8bd17c", event: "#52a2ff" } as const;

export default function CalendarPage() {
  const { t, df } = useT();
  const { profile } = useAuth();
  const wso = (profile?.week_starts_on ?? 1) as 0 | 1;
  const wt = useWorkoutTypes();
  const typeMeta = wt.find;
  const today = iso(new Date());
  const [year, setYear] = useState(new Date().getFullYear());
  const [month, setMonth] = useState(new Date().getMonth());
  const [view, setView] = useState<"year" | "month">("year");
  const [sel, setSel] = useState(today);
  const [form, setForm] = useState<{ open: boolean; event: CalEvent | null }>({ open: false, event: null });

  const { data } = useLoad(async () => {
    const sb = supabase();
    const a = `${year - 1}-12-25`, b = `${year + 1}-01-05`;
    return {
      events: unwrap(await sb.from("events").select("*").gte("start_at", a).lte("start_at", b).order("start_at")) as CalEvent[],
      tasks: unwrap(await sb.from("tasks").select("*").gte("due_date", a).lte("due_date", b)) as Task[],
      projects: unwrap(await sb.from("projects").select("*").gte("deadline", a).lte("deadline", b)) as Project[],
      workouts: unwrap(await sb.from("workouts").select("*").gte("date", a).lte("date", b)) as Workout[],
    };
  }, [year], { events: [] as CalEvent[], tasks: [] as Task[], projects: [] as Project[], workouts: [] as Workout[] });

  const marks = useMemo(() => {
    const m = new Map<string, Mark[]>();
    const add = (d: string, x: Mark) => m.set(d, [...(m.get(d) ?? []), x]);
    data.events.forEach((e) => add(format(new Date(e.start_at), "yyyy-MM-dd"), { kind: e.category, title: e.title, color: e.color ?? KIND_COLOR[e.category], time: e.all_day ? undefined : format(new Date(e.start_at), "HH:mm"), event: e }));
    data.tasks.filter((x) => x.status !== "done").forEach((x) => x.due_date && add(x.due_date, { kind: "task", title: x.title, color: KIND_COLOR.task }));
    data.projects.forEach((p) => p.deadline && add(p.deadline, { kind: "project", title: p.title, color: KIND_COLOR.project }));
    data.workouts.forEach((w) => add(w.date, { kind: "workout", title: `${typeMeta(w.type).emoji} ${typeMeta(w.type).name} · ${w.duration_min} ${t("workouts.min")}`, color: KIND_COLOR.workout }));
    return m;
  }, [data, t]);

  const dayNames = Array.from({ length: 7 }, (_, i) => format(new Date(2024, 0, 7 + ((i + wso) % 7)), "EEEEEE", { locale: df }));
  const lead = (y: number, mo: number) => (new Date(y, mo, 1).getDay() - wso + 7) % 7;
  const cellDate = (y: number, mo: number, n: number) => iso(new Date(y, mo, n));

  function MonthGrid({ mo, big }: { mo: number; big?: boolean }) {
    const n = getDaysInMonth(new Date(year, mo, 1));
    return (
      <div className={clsx("grid grid-cols-7", big ? "gap-2" : "gap-0.5 text-[11px]")}>
        {dayNames.map((d, i) => <span key={i} className={clsx("pb-1 text-center text-muted", big ? "text-sm" : "text-[10px]")}>{d}</span>)}
        {Array.from({ length: lead(year, mo) }, (_, i) => <span key={`e${i}`} />)}
        {Array.from({ length: n }, (_, i) => {
          const d = cellDate(year, mo, i + 1);
          const ms = marks.get(d) ?? [];
          return (
            <button key={d} onClick={() => { setSel(d); if (big) return; }} onDoubleClick={() => { setMonth(mo); setView("month"); }}
              className={clsx("relative flex flex-col items-center rounded-lg transition hover:bg-accent/10", big ? "min-h-[84px] items-stretch bg-white/40 p-2 text-left" : "py-1",
                d === today && "font-bold text-accent ring-1 ring-accent/50", sel === d && "bg-accent/15")}>
              <span className={clsx(big && "text-sm")}>{i + 1}</span>
              {big ? (
                <span className="mt-1 space-y-0.5">{ms.slice(0, 3).map((x, j) => <span key={j} className="block truncate rounded px-1 text-[11px]" style={{ background: `${x.color}33`, color: "var(--ink)" }}>{x.title}</span>)}{ms.length > 3 && <span className="text-[11px] text-muted">+{ms.length - 3}</span>}</span>
              ) : (
                <span className="mt-0.5 flex h-1.5 gap-0.5">{[...new Set(ms.map((x) => x.color))].slice(0, 3).map((c) => <i key={c} className="h-1.5 w-1.5 rounded-full" style={{ background: c }} />)}</span>
              )}
            </button>
          );
        })}
      </div>
    );
  }

  const dayMarks = marks.get(sel) ?? [];
  const prev = () => (view === "year" ? setYear(year - 1) : (() => { const d = addMonths(startOfMonth(new Date(year, month, 1)), -1); setYear(d.getFullYear()); setMonth(d.getMonth()); })());
  const next = () => (view === "year" ? setYear(year + 1) : (() => { const d = addMonths(startOfMonth(new Date(year, month, 1)), 1); setYear(d.getFullYear()); setMonth(d.getMonth()); })());

  return (
    <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1.9fr)_minmax(0,1fr)]">
      <div className="min-w-0 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button className="icon-btn" onClick={prev} aria-label="prev"><ChevronLeft size={18} /></button>
            <h1 className="min-w-[150px] text-center text-xl font-semibold capitalize">{view === "year" ? year : format(new Date(year, month, 1), "LLLL yyyy", { locale: df })}</h1>
            <button className="icon-btn" onClick={next} aria-label="next"><ChevronRight size={18} /></button>
            <button className="btn !py-1.5 text-sm" onClick={() => { const n = new Date(); setYear(n.getFullYear()); setMonth(n.getMonth()); setSel(today); }}>{t("tasks.today")}</button>
          </div>
          <div className="segmented"><button data-on={view === "year"} onClick={() => setView("year")}>{t("calendar.year")}</button><button data-on={view === "month"} onClick={() => setView("month")}>{t("calendar.month")}</button></div>
        </div>
        {view === "year" ? (
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-3 2xl:grid-cols-4">
            {Array.from({ length: 12 }, (_, mo) => (
              <div key={mo} className="glass p-3.5">
                <button className="mb-2 font-semibold capitalize hover:text-accent" onClick={() => { setMonth(mo); setView("month"); }}>{format(new Date(year, mo, 1), "LLLL", { locale: df })}</button>
                <MonthGrid mo={mo} />
              </div>
            ))}
          </div>
        ) : <div className="glass p-4"><MonthGrid mo={month} big /></div>}
        <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted">
          {([["event", "calendar.cat.event"], ["deadline", "calendar.cat.deadline"], ["personal", "calendar.cat.personal"], ["task", "calendar.k.task"], ["project", "calendar.k.project"], ["workout", "calendar.k.workout"]] as const).map(([k, l]) => (
            <span key={k} className="flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-full" style={{ background: KIND_COLOR[k] }} />{t(l)}</span>
          ))}
        </div>
      </div>

      <Card className="self-start" title={<span className="capitalize">{format(new Date(`${sel}T00:00:00`), "EEEE, d MMMM", { locale: df })}</span>}
        action={<button className="btn btn-primary !px-3 text-sm" onClick={() => setForm({ open: true, event: null })}><Plus size={15} /> {t("calendar.newEvent")}</button>}>
        {dayMarks.length === 0 ? <p className="text-sm text-muted">{t("calendar.nothing")}</p> : (
          <ul className="space-y-2.5">
            {dayMarks.map((x, i) => (
              <li key={i} onClick={() => x.event && setForm({ open: true, event: x.event })} className={clsx("flex items-center gap-3 rounded-xl bg-white/50 px-3 py-2.5 text-[15px]", x.event && "cursor-pointer hover:bg-white/80")}>
                <i className="h-8 w-1.5 shrink-0 rounded-full" style={{ background: x.color }} />
                <div className="min-w-0 flex-1"><div className="truncate font-medium">{x.title}</div>
                  <div className="text-xs text-muted">{x.event ? t(`calendar.cat.${x.kind as "event"}`) : t(`calendar.k.${x.kind as "task"}`)}{x.time && ` · ${x.time}`}{x.event?.location && ` · ${x.event.location}`}</div></div>
              </li>
            ))}
          </ul>
        )}
        {googleConfigured ? <div className="mt-4"><GoogleSync compact /></div> : <p className="mt-4 text-xs text-muted">{t("calendar.googleSoon")}</p>}
      </Card>
      <EventForm open={form.open} event={form.event} date={sel} onClose={() => setForm({ open: false, event: null })} />
    </div>
  );
}
