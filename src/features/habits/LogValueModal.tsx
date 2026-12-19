"use client";

import { useEffect, useState } from "react";
import { Modal } from "@/components/ui";
import { useAuth, useT, useUi } from "@/providers";
import { supabase } from "@/lib/supabase/client";
import type { Habit, HabitLog } from "@/lib/types";

export function LogValueModal({ habit, date, current, onClose }: {
  habit: Habit | null; date: string; current?: HabitLog; onClose: () => void;
}) {
  const { t } = useT();
  const { user } = useAuth();
  const { bump } = useUi();
  const [v, setV] = useState("");
  useEffect(() => { setV(current?.value != null ? String(current.value) : habit?.target_value != null ? String(habit.target_value) : ""); }, [habit, current]);
  if (!habit) return null;

  async function save() {
    if (!user || !habit) return;
    const value = v === "" ? null : Number(v);
    const done = value == null ? true : habit.target_value ? value >= habit.target_value : value > 0;
    await supabase().from("habit_logs").upsert(
      { user_id: user.id, habit_id: habit.id, date, done, value },
      { onConflict: "habit_id,date" },
    );
    bump();
    onClose();
  }

  return (
    <Modal open onClose={onClose} title={`${habit.emoji ?? ""} ${habit.title}`} width="max-w-sm">
      <label className="block text-sm text-muted">
        {t("habits.value")} {habit.unit ? `(${habit.unit})` : ""}
        <input className="field mt-1" type="number" step="any" min="0" autoFocus value={v}
          onChange={(e) => setV(e.target.value)} onKeyDown={(e) => e.key === "Enter" && save()} />
      </label>
      {habit.target_value != null && (
        <p className="mt-2 text-xs text-muted">{t("habits.targetHint", { n: habit.target_value, u: habit.unit ?? "" })}</p>
      )}
      <div className="mt-5 flex justify-end gap-2">
        <button className="btn" onClick={onClose}>{t("common.cancel")}</button>
        <button className="btn btn-primary" onClick={save}>{t("common.save")}</button>
      </div>
    </Modal>
  );
}
