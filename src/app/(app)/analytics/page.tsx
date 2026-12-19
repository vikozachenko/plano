"use client";

import { useState } from "react";
import { addDays, format, subDays } from "date-fns";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Card } from "@/components/ui";
import { useT } from "@/providers";
import { supabase } from "@/lib/supabase/client";
import { unwrap, useLoad } from "@/lib/hooks";
import { fromISO, iso } from "@/lib/dates";
import { isScheduled } from "@/features/habits/stats";
import type { Book, DayEntry, Habit, HabitLog, LearningSession, LearningTopic, Task, Workout } from "@/lib/types";

const RANGES = [7, 30, 90] as const;
const tip = { contentStyle: { borderRadius: 12, border: "1px solid var(--line)", background: "var(--glass-strong)" } };
const axis = { axisLine: false, tickLine: false, tick: { fill: "var(--muted)", fontSize: 12 } } as const;

function Kpi({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="glass p-5">
      <div className="text-sm text-muted">{label}</div>
      <div className="mt-1 text-3xl font-bold">{value}</div>
      {sub && <div className="mt-0.5 text-xs text-muted">{sub}</div>}
    </div>
  );
}

export default function AnalyticsPage() {
  const { t, df } = useT();
  const [range, setRange] = useState<(typeof RANGES)[number]>(30);
  const today = iso(new Date());
  const from = iso(subDays(new Date(), range - 1));

  const { data } = useLoad(async () => {
    const sb = supabase();
    return {
      habits: unwrap(await sb.from("habits").select("*")) as Habit[],
      logs: unwrap(await sb.from("habit_logs").select("*").gte("date", from)) as HabitLog[],
      tasks: unwrap(await sb.from("tasks").select("*")) as Task[],
      workouts: unwrap(await sb.from("workouts").select("*").gte("date", from)) as Workout[],
      sessions: unwrap(await sb.from("learning_sessions").select("*").gte("date", from)) as LearningSession[],
      topics: unwrap(await sb.from("learning_topics").select("*")) as LearningTopic[],
      entries: unwrap(await sb.from("day_entries").select("*").gte("date", from)) as DayEntry[],
      books: unwrap(await sb.from("books").select("*").eq("status", "finished")) as Book[],
    };
  }, [range], { habits: [] as Habit[], logs: [] as HabitLog[], tasks: [] as Task[], workouts: [] as Workout[], sessions: [] as LearningSession[], topics: [] as LearningTopic[], entries: [] as DayEntry[], books: [] as Book[] });

  const days = Array.from({ length: range }, (_, i) => iso(addDays(fromISO(from), i)));
  const label = (d: string) => format(fromISO(d), range > 30 ? "d MMM" : "d", { locale: df });
  const done = new Set(data.logs.filter((l) => l.done).map((l) => `${l.habit_id}|${l.date}`));
  const habitSeries = days.map((d) => {
    const sched = data.habits.filter((h) => isScheduled(h, d));
    const n = sched.filter((h) => done.has(`${h.id}|${d}`)).length;
    return { d, name: label(d), pct: sched.length ? Math.round((n / sched.length) * 100) : null, n, total: sched.length };
  });
  const rated = habitSeries.filter((x) => x.total > 0);
  const habitPct = rated.length ? Math.round(rated.reduce((a, x) => a + (x.pct ?? 0), 0) / rated.length) : 0;

  const tasksDone = data.tasks.filter((x) => x.status === "done" && (x.done_at ?? "").slice(0, 10) >= from).length;
  const tasksOpen = data.tasks.filter((x) => x.status !== "done").length;
  const workoutMin = data.workouts.reduce((a, w) => a + (w.duration_min ?? 0), 0);
  const studyH = Math.round((data.sessions.reduce((a, s) => a + s.minutes, 0) / 60) * 10) / 10;
  const booksDone = data.books.filter((b) => (b.finished_on ?? "") >= from).length;

  const byTopic = data.topics.map((tp) => ({ name: `${tp.emoji ?? ""} ${tp.title}`, h: Math.round((data.sessions.filter((s) => s.topic_id === tp.id).reduce((a, s) => a + s.minutes, 0) / 60) * 10) / 10 })).filter((x) => x.h > 0);
  const weeks = Array.from({ length: Math.ceil(range / 7) }, (_, i) => {
    const chunk = days.slice(i * 7, i * 7 + 7);
    return { name: label(chunk[0]), min: data.workouts.filter((w) => chunk.includes(w.date)).reduce((a, w) => a + (w.duration_min ?? 0), 0) };
  });
  const mood = days.map((d) => {
    const e = data.entries.find((x) => x.date === d);
    return { name: label(d), mood: e?.mood ?? null, energy: e?.energy ?? null };
  });
  const hasMood = mood.some((m) => m.mood != null);

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-xl font-semibold">{t("analytics.title")}</h1>
        <div className="segmented">{RANGES.map((r) => <button key={r} data-on={range === r} onClick={() => setRange(r)}>{t("analytics.days", { n: r })}</button>)}</div>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        <Kpi label={t("analytics.habits")} value={`${habitPct}%`} sub={t("analytics.avgComplete")} />
        <Kpi label={t("analytics.tasksDone")} value={String(tasksDone)} sub={t("analytics.open", { n: tasksOpen })} />
        <Kpi label={t("analytics.workouts")} value={`${workoutMin}`} sub={`${t("workouts.min")} · ${t("workouts.sessions", { n: data.workouts.length })}`} />
        <Kpi label={t("analytics.study")} value={`${studyH}`} sub={t("learning.hShort")} />
        <Kpi label={t("analytics.books")} value={String(booksDone)} sub={t("analytics.finished")} />
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        <Card title={t("analytics.habitsChart")}>
          <div className="h-[220px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={habitSeries} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
                <defs><linearGradient id="anH" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" style={{ stopColor: "var(--violet)", stopOpacity: 0.3 }} /><stop offset="100%" style={{ stopColor: "var(--violet)", stopOpacity: 0 }} /></linearGradient></defs>
                <CartesianGrid vertical={false} stroke="var(--line)" />
                <XAxis dataKey="name" {...axis} interval={range > 30 ? 9 : range > 7 ? 3 : 0} />
                <YAxis {...axis} domain={[0, 100]} width={46} tickFormatter={(v) => `${v}%`} />
                <Tooltip {...tip} formatter={(v) => [`${v}%`, ""]} separator="" />
                <Area type="monotone" dataKey="pct" stroke="var(--violet)" strokeWidth={3} fill="url(#anH)" connectNulls isAnimationActive={false} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card title={t("analytics.studyChart")}>
          <div className="h-[220px]">
            {byTopic.length === 0 ? <p className="pt-16 text-center text-sm text-muted">{t("analytics.noData")}</p> : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={byTopic} layout="vertical" margin={{ top: 4, right: 24, left: 8, bottom: 0 }}>
                  <XAxis type="number" hide />
                  <YAxis type="category" dataKey="name" {...axis} width={120} />
                  <Tooltip {...tip} formatter={(v) => [`${v} ${t("learning.hShort")}`, ""]} separator="" cursor={false} />
                  <Bar dataKey="h" fill="var(--accent)" fillOpacity={0.7} radius={[0, 8, 8, 0]} isAnimationActive={false} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </Card>

        <Card title={t("analytics.workoutChart")}>
          <div className="h-[220px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={weeks} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
                <CartesianGrid vertical={false} stroke="var(--line)" />
                <XAxis dataKey="name" {...axis} />
                <YAxis {...axis} width={34} />
                <Tooltip {...tip} formatter={(v) => [`${v} ${t("workouts.min")}`, ""]} separator="" cursor={false} />
                <Bar dataKey="min" fill="var(--cyan)" fillOpacity={0.75} radius={[8, 8, 0, 0]} isAnimationActive={false} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card title={t("analytics.moodChart")}>
          <div className="h-[220px]">
            {!hasMood ? <p className="pt-16 text-center text-sm text-muted">{t("analytics.noMood")}</p> : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={mood} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
                  <CartesianGrid vertical={false} stroke="var(--line)" />
                  <XAxis dataKey="name" {...axis} interval={range > 30 ? 9 : range > 7 ? 3 : 0} />
                  <YAxis {...axis} domain={[0, 100]} width={46} />
                  <Tooltip {...tip} />
                  <Area type="monotone" dataKey="mood" name={t("analytics.mood")} stroke="var(--pink)" strokeWidth={2.5} fill="none" connectNulls isAnimationActive={false} />
                  <Area type="monotone" dataKey="energy" name={t("analytics.energy")} stroke="var(--cyan)" strokeWidth={2.5} fill="none" connectNulls isAnimationActive={false} />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
