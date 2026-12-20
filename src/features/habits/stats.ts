import { addDays, subDays } from "date-fns";
import { fromISO, iso, isoWeekday } from "@/lib/dates";
import type { Habit, HabitLog } from "@/lib/types";

/** Days marked as done before the habit's start_date still count, so the start moves back to the earliest done log. */
export function withEffectiveStart(h: Habit, logs: HabitLog[]): Habit {
  let first = h.start_date;
  for (const l of logs) if (l.done && l.date < first) first = l.date;
  return first === h.start_date ? h : { ...h, start_date: first };
}

export const isScheduled = (h: Habit, date: string) =>
  date >= h.start_date && h.schedule_days.includes(isoWeekday(fromISO(date)));

/** Fraction 0..1 of the daily target reached by a log (1 for habits without a target). */
export function logStrength(h: Habit, log?: HabitLog) {
  if (!log?.done) return 0;
  if (!h.target_value || log.value == null) return 1;
  return Math.max(0.35, Math.min(1, log.value / h.target_value));
}

export type HabitStats = {
  current: number;
  best: number;
  monthPct: number;
  totalDone: number;
};

export function computeStats(h: Habit, logs: HabitLog[], today: string): HabitStats {
  const done = new Set(logs.filter((l) => l.done).map((l) => l.date));
  // current streak: walk back over scheduled days; an unfinished today does not break it
  let current = 0;
  let cursor = fromISO(today);
  for (let i = 0; i < 800; i++) {
    const d = iso(cursor);
    if (d < h.start_date) break;
    if (isScheduled(h, d)) {
      if (done.has(d)) current++;
      else if (d !== today) break;
    }
    cursor = subDays(cursor, 1);
  }
  // best streak across the loaded window
  let best = 0, run = 0;
  const first = logs.length ? logs.reduce((m, l) => (l.date < m ? l.date : m), today) : today;
  const from = first < h.start_date ? h.start_date : first;
  for (let d = fromISO(from); iso(d) <= today; d = addDays(d, 1)) {
    const s = iso(d);
    if (!isScheduled(h, s)) continue;
    if (done.has(s)) { run++; best = Math.max(best, run); }
    else if (s !== today) run = 0;
  }
  best = Math.max(best, current);
  // this month
  const monthStart = `${today.slice(0, 7)}-01`;
  let sched = 0, ok = 0;
  for (let d = fromISO(monthStart); iso(d) <= today; d = addDays(d, 1)) {
    const s = iso(d);
    if (!isScheduled(h, s)) continue;
    sched++;
    if (done.has(s)) ok++;
  }
  return { current, best, monthPct: sched ? Math.round((ok / sched) * 100) : 0, totalDone: done.size };
}
