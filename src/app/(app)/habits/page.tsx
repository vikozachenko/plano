"use client";

import { useMemo, useState } from "react";
import { Plus, Sprout } from "lucide-react";
import { addDays, subDays } from "date-fns";
import { Empty } from "@/components/ui";
import { useAuth, useT, useUi } from "@/providers";
import { supabase } from "@/lib/supabase/client";
import { unwrap, useLoad } from "@/lib/hooks";
import { fromISO, iso, weekDays, weekStartOf } from "@/lib/dates";
import type { Habit, HabitLog } from "@/lib/types";
import { HabitCard } from "@/features/habits/HabitCard";
import { Analysis } from "@/features/habits/Analysis";
import { Routines } from "@/features/habits/Routines";
import { HabitForm } from "@/features/habits/HabitForm";
import { LogValueModal } from "@/features/habits/LogValueModal";
import { computeStats, withEffectiveStart } from "@/features/habits/stats";

export default function HabitsPage() {
  const { t } = useT();
  const { user, profile } = useAuth();
  const { bump } = useUi();
  const today = iso(new Date());
  const weekStartsOn = (profile?.week_starts_on ?? 1) as 0 | 1;
  const week = useMemo(() => weekDays(weekStartOf(fromISO(today), weekStartsOn)).map(iso), [today, weekStartsOn]);

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [form, setForm] = useState<{ open: boolean; habit: Habit | null }>({ open: false, habit: null });
  const [logFor, setLogFor] = useState<Habit | null>(null);

  const { data, setData, loading } = useLoad(
    async () => {
      const sb = supabase();
      const habits = unwrap(await sb.from("habits").select("*").eq("archived", false).order("position").order("created_at")) as Habit[];
      const logs = unwrap(await sb.from("habit_logs").select("*").gte("date", iso(subDays(new Date(), 400)))) as HabitLog[];
      return { habits, logs };
    },
    [],
    { habits: [] as Habit[], logs: [] as HabitLog[] },
  );

  const habits = data.habits;
  const selected = habits.find((h) => h.id === selectedId) ?? habits[0];
  const logsOf = (id: string) => data.logs.filter((l) => l.habit_id === id);
  const eff = (h: Habit) => withEffectiveStart(h, logsOf(h.id));

  async function toggleDay(h: Habit, date: string) {
    if (!user) return;
    const sb = supabase();
    const exists = data.logs.find((l) => l.habit_id === h.id && l.date === date && l.done);
    if (exists) {
      setData((d) => ({ ...d, logs: d.logs.filter((l) => !(l.habit_id === h.id && l.date === date)) }));
      await sb.from("habit_logs").delete().eq("habit_id", h.id).eq("date", date);
    } else {
      const row = { user_id: user.id, habit_id: h.id, date, done: true, value: h.target_value };
      setData((d) => ({ ...d, logs: [...d.logs.filter((l) => !(l.habit_id === h.id && l.date === date)), { id: `tmp-${h.id}-${date}`, ...row } as HabitLog] }));
      await sb.from("habit_logs").upsert(row, { onConflict: "habit_id,date" });
    }
    bump();
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <h1 className="flex items-center gap-2 text-xl font-semibold">
          <Sprout size={22} className="text-mint" /> {t("habits.title")}
        </h1>
        <button className="btn btn-primary" onClick={() => setForm({ open: true, habit: null })}>
          <Plus size={16} /> {t("habits.new")}
        </button>
      </div>

      {!loading && habits.length === 0 ? (
        <Empty>{t("habits.empty")}</Empty>
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
          {habits.map((h) => (
            <HabitCard
              key={h.id} habit={eff(h)} logs={logsOf(h.id)} week={week} today={today}
              stats={computeStats(eff(h), logsOf(h.id), today)}
              selected={selected?.id === h.id}
              onSelect={() => setSelectedId(h.id)}
              onToggle={(d) => toggleDay(h, d)}
              onLog={() => setLogFor(h)}
            />
          ))}
        </div>
      )}

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1.9fr)_minmax(0,1fr)]">
        {selected ? (
          <Analysis
            habit={eff(selected)} logs={logsOf(selected.id)} stats={computeStats(eff(selected), logsOf(selected.id), today)}
            week={week} today={today} weekStartsOn={weekStartsOn}
            onEdit={() => setForm({ open: true, habit: selected })}
          />
        ) : <div />}
        <Routines date={today} habits={habits} />
      </div>

      <HabitForm
        open={form.open} habit={form.habit} onClose={() => setForm({ open: false, habit: null })}
        onSaved={(id) => id && setSelectedId(id)}
      />
      <LogValueModal
        habit={logFor} date={today} current={logFor ? data.logs.find((l) => l.habit_id === logFor.id && l.date === today) : undefined}
        onClose={() => setLogFor(null)}
      />
    </div>
  );
}
