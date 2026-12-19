import { addDays, differenceInCalendarDays } from "date-fns";
import { fromISO, iso } from "@/lib/dates";
import type { Challenge, ChallengeLog } from "@/lib/types";

export function challengeStats(c: Challenge, logs: ChallengeLog[], today: string) {
  const done = new Set(logs.filter((l) => l.done).map((l) => l.date));
  const dayIndex = Math.min(c.duration_days, Math.max(0, differenceInCalendarDays(fromISO(today), fromISO(c.start_date)) + 1));
  // streak: consecutive done days ending today (or yesterday if today is still open)
  let streak = 0;
  let cur = fromISO(today);
  if (!done.has(iso(cur))) cur = addDays(cur, -1);
  while (done.has(iso(cur)) && iso(cur) >= c.start_date) { streak++; cur = addDays(cur, -1); }
  const doneCount = [...done].filter((d) => d >= c.start_date && d <= iso(addDays(fromISO(c.start_date), c.duration_days - 1))).length;
  const total = logs.filter((l) => l.done && l.value != null).reduce((s, l) => s + (l.value ?? 0), 0);
  return {
    doneCount, dayIndex, streak, total,
    pct: Math.round((doneCount / c.duration_days) * 100),
    left: Math.max(0, c.duration_days - dayIndex),
    dateOf: (i: number) => iso(addDays(fromISO(c.start_date), i)),
    done,
  };
}
