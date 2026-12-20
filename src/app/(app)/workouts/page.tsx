"use client";

import { useState } from "react";
import { CheckCircle2, Dumbbell, Settings2 } from "lucide-react";
import { endOfMonth, format, startOfMonth, subDays } from "date-fns";
import { Area, AreaChart, Bar, BarChart, LabelList, ReferenceLine, ResponsiveContainer, XAxis, YAxis } from "recharts";
import { Card, Empty, Modal } from "@/components/ui";
import { useAuth, useT } from "@/providers";
import { supabase } from "@/lib/supabase/client";
import { unwrap, useLoad } from "@/lib/hooks";
import { fromISO, iso, weekStartOf } from "@/lib/dates";
import type { Workout } from "@/lib/types";
import { WorkoutForm } from "@/features/workouts/WorkoutForm";
import { useWorkoutTypes } from "@/features/workouts/useWorkoutTypes";
import { TypesManager } from "@/features/workouts/TypesManager";


export default function WorkoutsPage() {
  const { t, df } = useT();
  const { profile } = useAuth();
  const GOAL_MIN = profile?.daily_workout_goal_min ?? 40;
  const [range, setRange] = useState<"all" | "week" | "month">("all");
  const [edit, setEdit] = useState<Workout | null>(null);
  const { data: everything, loading } = useLoad(async () => unwrap(await supabase().from("workouts").select("*").order("date", { ascending: false })) as Workout[], [], [] as Workout[]);
  const wt = useWorkoutTypes();
  const [sel, setSel] = useState<string[]>([]);      // chosen categories; empty = all
  const [manage, setManage] = useState(false);
  const all = sel.length ? everything.filter((w) => sel.includes(w.type)) : everything;
  const typeMeta = wt.find;

  const now = new Date();
  const ws = weekStartOf(now, 1);
  const week = Array.from({ length: 7 }, (_, i) => {
    const d = iso(new Date(ws.getTime() + i * 86400000));
    const ofDay = all.filter((w) => w.date === d);
    return { d, name: format(fromISO(d), "EEEEEE", { locale: df }), min: ofDay.reduce((a, w) => a + (w.duration_min ?? 0), 0), kcal: ofDay.reduce((a, w) => a + (w.calories ?? 0), 0), type: ofDay[0]?.type };
  });
  const weekMin = week.reduce((a, x) => a + x.min, 0);
  const weekCount = week.filter((x) => x.min > 0).length;
  const weekKcal = week.reduce((a, x) => a + x.kcal, 0);
  const monthStart = iso(startOfMonth(now));
  const monthEnd = iso(endOfMonth(now));
  const shown = all.filter((w) => range === "all" ? true : range === "week" ? w.date >= week[0].d && w.date <= week[6].d : w.date >= monthStart && w.date <= monthEnd).slice(0, range === "all" ? 12 : 100);
  const days = Array.from({ length: endOfMonth(now).getDate() }, (_, i) => {
    const d = iso(new Date(now.getFullYear(), now.getMonth(), i + 1));
    return { n: i + 1, type: all.find((w) => w.date === d)?.type };
  });
  const lead = (new Date(now.getFullYear(), now.getMonth(), 1).getDay() + 6) % 7;
  void subDays;

  return (
    <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
      <div className="min-w-0 space-y-5">
        <Card title={<span className="flex items-center gap-2"><Dumbbell size={18} className="text-accent" /> {t("workouts.journal")}</span>}
          action={<div className="segmented">{(["all", "week", "month"] as const).map((r) => <button key={r} data-on={range === r} onClick={() => setRange(r)}>{t(`workouts.r.${r}`)}</button>)}</div>}>
          <div className="-mt-1 mb-3 flex flex-wrap items-center gap-1.5">
            <button className="chip !py-1 text-sm" data-on={sel.length === 0} onClick={() => setSel([])}>{t("workouts.allCats")}</button>
            {wt.active.map((x) => (
              <button key={x.key} className="chip !py-1 text-sm" data-on={sel.includes(x.key)} onClick={() => setSel((a) => a.includes(x.key) ? a.filter((k) => k !== x.key) : [...a, x.key])}>{x.emoji} {x.name}</button>
            ))}
            <button className="icon-btn !h-8 !w-8" aria-label={t("workouts.cats")} title={t("workouts.cats")} onClick={() => setManage(true)}><Settings2 size={15} /></button>
          </div>
          {!loading && shown.length === 0 ? <Empty>{t("workouts.empty")}</Empty> : (
            <div className="overflow-x-auto">
              <table className="w-full text-left sm:min-w-[520px] text-[15px]">
                <thead><tr className="border-b border-line text-sm text-muted"><th className="pb-2 font-medium">{t("learning.date")}</th><th className="pb-2 font-medium">{t("workouts.type")}</th><th className="pb-2 font-medium">{t("workouts.duration")}</th><th className="hidden pb-2 font-medium sm:table-cell">{t("workouts.kcal")}</th><th className="hidden pb-2 font-medium sm:table-cell">{t("workouts.status")}</th></tr></thead>
                <tbody>
                  {shown.map((w) => {
                    const m = typeMeta(w.type);
                    return (
                      <tr key={w.id} onClick={() => setEdit(w)} className="cursor-pointer border-b border-line/60 transition hover:bg-white/40">
                        <td className="py-3">{format(fromISO(w.date), "d MMM", { locale: df })}</td>
                        <td><span className="chip !px-3 !py-1 text-sm" style={{ background: `${m.color}26`, color: m.color }}>{m.emoji} {m.name}</span></td>
                        <td>{w.duration_min} {t("workouts.min")}</td>
                        <td className="hidden sm:table-cell">{w.calories ? `${w.calories} ${t("workouts.kcalShort")}` : "—"}</td>
                        <td className="hidden sm:table-cell"><span className="flex items-center gap-1.5 text-[#1f9d6b]"><CheckCircle2 size={16} /> {t("workouts.done")}</span></td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </Card>
        <Card title={<span>📝 {t("workouts.addTitle")}</span>}><WorkoutForm workout={null} onDone={() => {}} /></Card>
      </div>

      <div className="min-w-0 space-y-5">
        <Card title={<span>📊 {t("workouts.weekTitle")}</span>}>
          <div className="h-[190px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={week} margin={{ top: 22, right: 8, left: 8, bottom: 0 }}>
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: "var(--muted)", fontSize: 12 }} />
                <YAxis hide domain={[0, "dataMax + 15"]} />
                <ReferenceLine y={GOAL_MIN} stroke="var(--muted)" strokeDasharray="4 4" label={{ value: t("workouts.goal", { n: GOAL_MIN }), position: "insideTopRight", fill: "var(--muted)", fontSize: 11 }} />
                <Bar dataKey="min" fill="var(--violet)" fillOpacity={0.6} radius={[8, 8, 0, 0]} isAnimationActive={false}>
                  <LabelList dataKey="min" position="top" formatter={(v) => `${v}${t("workouts.minShort")}`} style={{ fontSize: 11, fill: "var(--muted)" }} />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-1 text-sm font-semibold">{weekMin} {t("workouts.minShort")} · {t("workouts.sessions", { n: weekCount })}</div>
        </Card>

        <Card title={<span>🔥 {t("workouts.kcalDays")}</span>}>
          <div className="h-[170px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={week} margin={{ top: 22, right: 18, left: 18, bottom: 0 }}>
                <defs><linearGradient id="wkF" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" style={{ stopColor: "var(--cyan)", stopOpacity: 0.35 }} /><stop offset="100%" style={{ stopColor: "var(--cyan)", stopOpacity: 0 }} /></linearGradient></defs>
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: "var(--muted)", fontSize: 12 }} />
                <YAxis hide domain={[0, "dataMax + 40"]} />
                <Area type="monotone" dataKey="kcal" stroke="var(--violet)" strokeWidth={3} fill="url(#wkF)" isAnimationActive={false} dot={{ r: 3.5, fill: "#fff", stroke: "var(--cyan)", strokeWidth: 2 }}>
                  <LabelList dataKey="kcal" position="top" style={{ fontSize: 11, fill: "var(--muted)" }} />
                </Area>
              </AreaChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-1 flex justify-between text-sm"><span className="text-muted">{t("workouts.total")}: <b className="text-ink">{weekKcal.toLocaleString("en-US")} {t("workouts.kcalShort")}</b></span>
            <span className="text-muted">{t("workouts.avg")}: <b className="text-ink">{Math.round(weekKcal / 7)} {t("workouts.kcalShort")}/{t("workouts.day")}</b></span></div>
        </Card>

        <Card title={<span>📆 {t("workouts.activity")} · {format(now, "LLLL", { locale: df })}</span>}>
          <div className="grid grid-cols-7 gap-1.5 text-center text-sm">
            {Array.from({ length: lead }, (_, i) => <span key={`e${i}`} />)}
            {days.map((d) => {
              const c = d.type ? typeMeta(d.type).color : null;
              return <span key={d.n} className="rounded-lg py-2" style={c ? { background: `${c}40`, color: "var(--ink)", fontWeight: 600 } : { background: "var(--track)", color: "var(--muted)" }}>{d.n}</span>;
            })}
          </div>
          <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted">
            {wt.active.filter((x) => x.key !== "other").map((x) => <span key={x.key} className="flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-full" style={{ background: x.color }} />{x.emoji} {x.name}</span>)}
          </div>
        </Card>
      </div>

      <TypesManager open={manage} onClose={() => setManage(false)} wt={wt} />
      <Modal open={!!edit} onClose={() => setEdit(null)} title={t("workouts.edit")} width="max-w-lg">
        <div className="max-h-[72vh] overflow-y-auto pr-1 scroll-soft"><WorkoutForm workout={edit} onDone={() => setEdit(null)} /></div>
      </Modal>
    </div>
  );
}
