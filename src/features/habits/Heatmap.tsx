"use client";

import { addDays, format, startOfWeek, subWeeks } from "date-fns";
import { useT } from "@/providers";
import { fromISO, iso } from "@/lib/dates";
import type { Habit, HabitLog } from "@/lib/types";
import { isScheduled, logStrength } from "./stats";

const GAP = 3;

export function Heatmap({ habit, logs, today, weekStartsOn }: {
  habit: Habit; logs: HabitLog[]; today: string; weekStartsOn: 0 | 1;
}) {
  const { t, df } = useT();
  const color = habit.color ?? "#52a2ff";
  const byDate = new Map(logs.map((l) => [l.date, l]));
  const first = startOfWeek(subWeeks(fromISO(today), 52), { weekStartsOn });
  const weeks = Array.from({ length: 53 }, (_, w) => Array.from({ length: 7 }, (_, d) => iso(addDays(first, w * 7 + d))));

  // month labels: put the name above the first week that contains the 1st..7th of a month
  const labels = weeks.map((wk, i) => {
    const d = fromISO(wk[0]);
    const prev = i > 0 ? fromISO(weeks[i - 1][0]) : null;
    return !prev || prev.getMonth() !== d.getMonth() ? format(d, "LLL", { locale: df }) : "";
  });

  return (
    <div className="scroll-soft overflow-x-auto pb-1">
      <div style={{ minWidth: 53 * 13 }}>
        <div className="mb-1 grid text-xs capitalize text-muted" style={{ gridTemplateColumns: "repeat(53, minmax(0, 1fr))", columnGap: GAP }}>
          {labels.map((m, i) => (
            <span key={i} className="overflow-visible whitespace-nowrap">{m}</span>
          ))}
        </div>
        <div
          className="grid"
          style={{ gridTemplateColumns: "repeat(53, minmax(0, 1fr))", gridTemplateRows: "repeat(7, auto)", gridAutoFlow: "column", gap: GAP }}
        >
          {weeks.flat().map((d) => {
            const future = d > today;
            const log = byDate.get(d);
            const s = logStrength(habit, log);
            const sched = isScheduled(habit, d);
            const style: React.CSSProperties = { aspectRatio: "1", borderRadius: 4 };
            if (future) style.background = "transparent";
            else if (s > 0) style.background = color, style.opacity = 0.3 + 0.7 * s;
            else if (sched) style.background = `${color}26`;
            else style.background = "var(--track)", style.opacity = 0.5;
            const title = `${format(fromISO(d), "d MMM yyyy", { locale: df })}${s > 0 ? (log?.value != null && habit.target_value ? ` · ${log.value} ${habit.unit ?? ""}` : " ✓") : ""}`;
            return <i key={d} title={title} style={style} className="block" />;
          })}
        </div>
        <div className="mt-3 flex items-center justify-end gap-2 text-xs text-muted">
          {t("habits.legendLess")}
          {[0.25, 0.5, 0.75, 1].map((o) => (
            <i key={o} style={{ width: 13, height: 13, borderRadius: 4, background: color, opacity: 0.3 + 0.7 * o }} />
          ))}
          {t("habits.legendMore")}
        </div>
      </div>
    </div>
  );
}
