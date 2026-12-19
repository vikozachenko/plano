"use client";

import { Check, Flame, Plus, Target } from "lucide-react";
import { format } from "date-fns";
import clsx from "clsx";
import { useT } from "@/providers";
import { useImageUrl } from "@/lib/images";
import { cap, fromISO } from "@/lib/dates";
import type { Habit, HabitLog } from "@/lib/types";
import { isScheduled, type HabitStats } from "./stats";

const fmt = (n: number) => new Intl.NumberFormat("en-US").format(n);

export function HabitCover({ habit, className }: { habit: Habit; className?: string }) {
  const url = useImageUrl(habit.image_url);
  const color = habit.color ?? "#52a2ff";
  return (
    <div
      className={clsx("relative overflow-hidden", className)}
      style={{ background: `linear-gradient(135deg, ${color}66, ${color}1f)` }}
    >
      {url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={url} alt="" className="h-full w-full object-cover" />
      ) : (
        <span className="absolute inset-0 grid place-items-center text-5xl drop-shadow-sm">{habit.emoji || "✨"}</span>
      )}
    </div>
  );
}

export function HabitCard({
  habit, logs, week, today, stats, selected, onSelect, onToggle, onLog,
}: {
  habit: Habit;
  logs: HabitLog[];
  week: string[];
  today: string;
  stats: HabitStats;
  selected: boolean;
  onSelect: () => void;
  onToggle: (date: string) => void;
  onLog: () => void;
}) {
  const { t, df } = useT();
  const color = habit.color ?? "#52a2ff";
  const doneOn = (d: string) => logs.some((l) => l.date === d && l.done);

  return (
    <article
      onClick={onSelect}
      className={clsx(
        "glass cursor-pointer p-4 transition",
        selected ? "ring-2 ring-accent/45 shadow-[0_10px_40px_-12px_var(--accent)]" : "hover:-translate-y-0.5",
      )}
    >
      <HabitCover habit={habit} className="h-[120px] rounded-2xl" />
      <div className="mt-3 flex items-center justify-between gap-2">
        <h3 className="truncate text-[17px] font-semibold">
          {habit.title} {habit.image_url ? habit.emoji : ""}
        </h3>
        <span className="chip shrink-0 !gap-1 !px-2.5 !py-1 text-sm" style={{ background: "#ffa36b22", color: "#d9732a" }}>
          {t("habits.days", { n: stats.current })} <Flame size={14} />
        </span>
      </div>

      <div className="mt-3 grid grid-cols-7 gap-1 text-center">
        {week.map((d) => {
          const done = doneOn(d);
          const sched = isScheduled(habit, d);
          const future = d > today;
          return (
            <div key={d} className="flex flex-col items-center gap-1.5">
              <span className="text-xs text-muted">{cap(format(fromISO(d), "EEEEEE", { locale: df }))}</span>
              <button
                type="button"
                disabled={future}
                onClick={(e) => { e.stopPropagation(); onToggle(d); }}
                aria-label={d}
                className={clsx(
                  "grid h-7 w-7 place-items-center rounded-full border-2 transition",
                  done ? "border-transparent text-white" : sched ? "border-line hover:border-accent" : "border-dashed border-line/70 opacity-50",
                  future && "cursor-not-allowed opacity-40",
                  d === today && !done && "border-accent/60",
                )}
                style={done ? { background: color } : undefined}
              >
                {done && <Check size={14} strokeWidth={3} />}
              </button>
            </div>
          );
        })}
      </div>

      <div className="mt-3 flex items-center justify-between border-t border-line pt-3 text-sm text-muted">
        <span className="flex items-center gap-2">
          <Target size={15} style={{ color }} />
          {habit.target_value != null
            ? `${fmt(habit.target_value)} ${habit.unit ?? ""} ${t("habits.perDay")}`
            : t("habits.noTarget")}
        </span>
        <button
          type="button" className="icon-btn !h-8 !w-8 !rounded-lg" aria-label={t("habits.logValue")}
          onClick={(e) => { e.stopPropagation(); onLog(); }}
        >
          <Plus size={15} />
        </button>
      </div>
    </article>
  );
}
