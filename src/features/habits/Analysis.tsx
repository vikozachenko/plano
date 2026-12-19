"use client";

import { Flame, Pencil, Trophy } from "lucide-react";
import { format } from "date-fns";
import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Card } from "@/components/ui";
import { useT } from "@/providers";
import { cap, fromISO, hm, pct } from "@/lib/dates";
import type { Habit, HabitLog } from "@/lib/types";
import { HabitCover } from "./HabitCard";
import { Heatmap } from "./Heatmap";
import { isScheduled, type HabitStats } from "./stats";

const fmt = (n: number) => new Intl.NumberFormat("en-US", { maximumFractionDigits: 1 }).format(n);

export function Analysis({ habit, logs, stats, week, today, weekStartsOn, onEdit }: {
  habit: Habit; logs: HabitLog[]; stats: HabitStats; week: string[]; today: string; weekStartsOn: 0 | 1; onEdit: () => void;
}) {
  const { t, df } = useT();
  const color = habit.color ?? "#52a2ff";
  const byDate = new Map(logs.map((l) => [l.date, l]));
  const hasTarget = habit.target_value != null;

  const chart = week.map((d) => {
    const l = byDate.get(d);
    return {
      day: cap(format(fromISO(d), "EEEEEE", { locale: df })),
      value: d > today ? null : hasTarget ? (l?.value ?? (l?.done ? habit.target_value : 0)) : l?.done ? 1 : 0,
    };
  });
  const sched = week.filter((d) => isScheduled(habit, d));
  const doneInWeek = sched.filter((d) => byDate.get(d)?.done).length;
  const total = chart.reduce((s, c) => s + (c.value ?? 0), 0);
  const gid = `ha-${habit.id}`;

  return (
    <Card
      className="min-w-0"
      title={<span>{t("habits.analysis", { name: habit.title })}</span>}
      icon={<span className="text-xl">{habit.emoji}</span>}
      action={<button className="btn !px-3 text-sm" onClick={onEdit}><Pencil size={14} /> {t("habits.edit")}</button>}
    >
      <div className="flex flex-col gap-4 sm:flex-row">
        <HabitCover habit={habit} className="h-[110px] w-full shrink-0 rounded-2xl sm:w-[170px]" />
        <div className="min-w-0">
          <h3 className="text-xl font-semibold">{habit.title}</h3>
          {habit.description && <p className="mt-0.5 text-sm text-muted">{habit.description}</p>}
          <div className="mt-2.5 flex flex-wrap items-center gap-2 text-sm">
            <span className="chip !gap-1 !px-3 !py-1" style={{ background: "#ffa36b22", color: "#d9732a" }}>
              {t("habits.streak", { n: stats.current })} <Flame size={14} />
            </span>
            <span className="flex items-center gap-1 text-muted"><Trophy size={14} /> {t("habits.best", { n: stats.best })}</span>
            <span className="text-muted">{t("habits.monthDone", { n: stats.monthPct })}</span>
          </div>
          <p className="mt-2 text-sm text-muted">
            {hasTarget ? `${t("habits.goal")}: ${fmt(habit.target_value!)} ${habit.unit ?? ""}` : t("habits.noTarget")}
            {habit.time_of_day ? ` • ${t("habits.at", { time: hm(habit.time_of_day) })}` : ""}
          </p>
        </div>
      </div>

      <h4 className="mb-3 mt-6 font-semibold">{t("habits.heatmap")}</h4>
      <Heatmap habit={habit} logs={logs} today={today} weekStartsOn={weekStartsOn} />

      <h4 className="mb-1 mt-6 font-semibold">{t("habits.weekProgress")}</h4>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="h-[150px] min-w-0 flex-1">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chart} margin={{ top: 14, right: 14, left: 14, bottom: 0 }}>
              <defs>
                <linearGradient id={`${gid}-f`} x1="0" x2="0" y1="0" y2="1">
                  <stop offset="0%" stopColor={color} stopOpacity={0.3} />
                  <stop offset="100%" stopColor={color} stopOpacity={0} />
                </linearGradient>
              </defs>
              <XAxis dataKey="day" axisLine={false} tickLine={false} tick={{ fill: "var(--muted)", fontSize: 13 }} />
              <YAxis hide domain={[0, "dataMax"]} />
              <Tooltip
                formatter={(v) => [hasTarget ? `${fmt(Number(v))} ${habit.unit ?? ""}` : Number(v) ? "✓" : "–", ""]}
                labelFormatter={() => ""} separator=""
                contentStyle={{ borderRadius: 12, border: "1px solid var(--line)", background: "var(--glass-strong)" }}
              />
              <Area type="monotone" dataKey="value" stroke={color} strokeWidth={3} fill={`url(#${gid}-f)`}
                dot={{ r: 4.5, fill: "#fff", stroke: color, strokeWidth: 2.5 }} isAnimationActive={false} connectNulls={false} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
        <div className="shrink-0 sm:w-[170px]">
          <div className="bg-clip-text text-4xl font-bold text-transparent" style={{ backgroundImage: "var(--grad)" }}>
            {pct(doneInWeek, sched.length)}%
          </div>
          <div className="mt-1 text-sm text-muted">
            {t("habits.weekTotal")}: <b className="text-ink">{hasTarget ? `${fmt(total)} ${habit.unit ?? ""}` : t("habits.daysN", { n: doneInWeek })}</b>
          </div>
          <div className="mt-1 text-sm text-muted">{t("habits.doneDays")}: <b className="text-ink">{stats.totalDone}</b></div>
        </div>
      </div>
    </Card>
  );
}
