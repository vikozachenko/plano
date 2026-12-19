"use client";

import { addDays, subDays } from "date-fns";
import { supabase } from "@/lib/supabase/client";
import { unwrap, useLoad } from "@/lib/hooks";
import { fromISO, iso, isoWeekday, pct } from "@/lib/dates";
import type { DayBlock, DayPriority, Habit, HabitLog } from "@/lib/types";

export type DayStat = { date: string; pct: number | null; done: number; total: number };
export type WeekProductivity = {
  days: DayStat[];
  weekPct: number;
  prevPct: number | null;
  delta: number | null;
};
const EMPTY: WeekProductivity = { days: [], weekPct: 0, prevPct: null, delta: null };

/**
 * "Productivity" of a day = share of finished items among everything planned that day:
 * timeline blocks + top priorities + scheduled habits.
 */
export function useProductivity(weekStartISO: string) {
  return useLoad<WeekProductivity>(
    async () => {
      const sb = supabase();
      const start = fromISO(weekStartISO);
      const prevStart = iso(subDays(start, 7));
      const end = iso(addDays(start, 6));
      const [blocks, prios, habits, logs] = await Promise.all([
        sb.from("day_blocks").select("date,done").gte("date", prevStart).lte("date", end),
        sb.from("day_priorities").select("date,done").gte("date", prevStart).lte("date", end),
        sb.from("habits").select("*").eq("archived", false),
        sb.from("habit_logs").select("habit_id,date,done").gte("date", prevStart).lte("date", end),
      ]);
      const B = unwrap(blocks) as Pick<DayBlock, "date" | "done">[];
      const P = unwrap(prios) as Pick<DayPriority, "date" | "done">[];
      const H = unwrap(habits) as Habit[];
      const L = unwrap(logs) as Pick<HabitLog, "habit_id" | "date" | "done">[];

      const stat = (date: string): DayStat => {
        const wd = isoWeekday(fromISO(date));
        const sched = H.filter((h) => h.schedule_days.includes(wd) && h.start_date <= date);
        const b = B.filter((x) => x.date === date);
        const p = P.filter((x) => x.date === date);
        const total = b.length + p.length + sched.length;
        const done =
          b.filter((x) => x.done).length +
          p.filter((x) => x.done).length +
          sched.filter((h) => L.some((l) => l.habit_id === h.id && l.date === date && l.done)).length;
        return { date, pct: total ? pct(done, total) : null, done, total };
      };

      const today = iso(new Date());
      const cur = Array.from({ length: 7 }, (_, i) => stat(iso(addDays(start, i))));
      const prev = Array.from({ length: 7 }, (_, i) => stat(iso(addDays(subDays(start, 7), i))));
      const sum = (arr: DayStat[]) => arr.reduce((a, d) => ({ done: a.done + d.done, total: a.total + d.total }), { done: 0, total: 0 });
      const c = sum(cur.filter((d) => d.date <= today));
      const p = sum(prev);
      const weekPct = pct(c.done, c.total);
      const prevPct = p.total ? pct(p.done, p.total) : null;
      return {
        days: cur.map((d) => (d.date > today ? { ...d, pct: null } : d)),
        weekPct,
        prevPct,
        delta: prevPct == null ? null : weekPct - prevPct,
      };
    },
    [weekStartISO],
    EMPTY,
  );
}
