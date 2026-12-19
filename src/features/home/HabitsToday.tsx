"use client";

import { Sprout } from "lucide-react";
import Link from "next/link";
import clsx from "clsx";
import { Card, Empty, Progress } from "@/components/ui";
import { useAuth, useT } from "@/providers";
import { supabase } from "@/lib/supabase/client";
import { unwrap, useLoad } from "@/lib/hooks";
import { fromISO, isoWeekday } from "@/lib/dates";
import type { Habit, HabitLog } from "@/lib/types";

const fmt = (n: number) => new Intl.NumberFormat("en-US").format(n);

export function HabitsToday({ date }: { date: string }) {
  const { t } = useT();
  const { user } = useAuth();
  const { data, setData } = useLoad(
    async () => {
      const sb = supabase();
      const habits = unwrap(await sb.from("habits").select("*").eq("archived", false).order("position")) as Habit[];
      const logs = unwrap(await sb.from("habit_logs").select("*").eq("date", date)) as HabitLog[];
      return { habits, logs };
    },
    [date],
    { habits: [] as Habit[], logs: [] as HabitLog[] },
  );

  const wd = isoWeekday(fromISO(date));
  const today = data.habits.filter((h) => h.schedule_days.includes(wd) && h.start_date <= date);
  const logOf = (id: string) => data.logs.find((l) => l.habit_id === id);
  const doneCount = today.filter((h) => logOf(h.id)?.done).length;

  async function toggle(h: Habit) {
    if (!user) return;
    const sb = supabase();
    const existing = logOf(h.id);
    if (existing?.done) {
      setData((d) => ({ ...d, logs: d.logs.filter((l) => l.habit_id !== h.id) }));
      await sb.from("habit_logs").delete().eq("habit_id", h.id).eq("date", date);
    } else {
      const row = { user_id: user.id, habit_id: h.id, date, done: true, value: h.target_value };
      setData((d) => ({ ...d, logs: [...d.logs.filter((l) => l.habit_id !== h.id), { id: `tmp-${h.id}`, ...row } as HabitLog] }));
      await sb.from("habit_logs").upsert(row, { onConflict: "habit_id,date" });
    }
  }

  return (
    <Card title={t("home.habitsToday")} icon={<Sprout size={20} className="text-mint" />}>
      {today.length === 0 ? (
        <Empty>
          {t("home.noHabits")} <Link href="/habits" className="font-medium text-accent">→</Link>
        </Empty>
      ) : (
        <>
          <ul className="space-y-3.5">
            {today.map((h) => {
              const log = logOf(h.id);
              return (
                <li key={h.id} className="flex items-center gap-3">
                  <input type="checkbox" className="cbx" checked={!!log?.done} onChange={() => toggle(h)} />
                  <span className="min-w-0 flex-1 truncate text-[15px]">
                    {h.title} {h.emoji}
                  </span>
                  {h.target_value != null && (
                    <span className={clsx("shrink-0 text-sm tabular-nums", log?.done ? "text-ink/80" : "text-muted")}>
                      {log?.value != null && log.value !== h.target_value
                        ? `${fmt(log.value)} / ${fmt(h.target_value)} ${h.unit ?? ""}`
                        : `${fmt(h.target_value)} ${h.unit ?? ""}`}
                    </span>
                  )}
                </li>
              );
            })}
          </ul>
          <div className="mt-5 text-sm text-muted">{t("home.doneOf", { a: doneCount, b: today.length })}</div>
          <Progress className="mt-2" value={(doneCount / today.length) * 100} />
        </>
      )}
    </Card>
  );
}
