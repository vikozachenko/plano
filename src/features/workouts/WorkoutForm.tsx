"use client";

import { useEffect, useState } from "react";
import { Plus, Trash2, X } from "lucide-react";
import { useAuth, useT, useUi } from "@/providers";
import { supabase } from "@/lib/supabase/client";
import { unwrap } from "@/lib/hooks";
import { iso } from "@/lib/dates";
import type { Workout, WorkoutExercise } from "@/lib/types";
import { useWorkoutTypes } from "./useWorkoutTypes";

type Ex = { name: string; duration_min: string; done: boolean };

export function WorkoutForm({ workout, onDone }: { workout: Workout | null; onDone: () => void }) {
  const { t } = useT();
  const { user } = useAuth();
  const { bump } = useUi();
  const wt = useWorkoutTypes();
  const [type, setType] = useState("taekwondo");
  const [date, setDate] = useState(iso(new Date()));
  const [dur, setDur] = useState("60");
  const [kcal, setKcal] = useState("");
  const [hr, setHr] = useState("");
  const [exs, setExs] = useState<Ex[]>([]);
  const [newEx, setNewEx] = useState("");
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    setErr(null);
    setType(workout?.type ?? "taekwondo"); setDate(workout?.date ?? iso(new Date()));
    setDur(workout?.duration_min ? String(workout.duration_min) : "60"); setKcal(workout?.calories ? String(workout.calories) : "");
    setHr(workout?.avg_heart_rate ? String(workout.avg_heart_rate) : ""); setExs([]);
    if (workout) {
      (async () => {
        const rows = unwrap(await supabase().from("workout_exercises").select("*").eq("workout_id", workout.id).order("position")) as WorkoutExercise[];
        setExs(rows.map((r) => ({ name: r.name, duration_min: r.duration_min ? String(r.duration_min) : "", done: r.done })));
      })();
    }
  }, [workout]);

  async function save() {
    if (!user) return;
    const row = { type, date, duration_min: Math.max(1, Number(dur) || 0) || null, calories: kcal ? Math.max(0, Number(kcal)) : null, avg_heart_rate: hr ? Math.max(0, Number(hr)) : null, status: "done" };
    const sb = supabase();
    let id = workout?.id;
    if (workout) {
      const r = await sb.from("workouts").update(row).eq("id", workout.id);
      if (r.error) return setErr(r.error.message);
      await sb.from("workout_exercises").delete().eq("workout_id", workout.id);
    } else {
      const r = await sb.from("workouts").insert({ ...row, user_id: user.id }).select("id").maybeSingle();
      if (r.error) return setErr(r.error.message);
      id = (r.data as { id: string } | null)?.id;
    }
    if (id && exs.length) {
      const r = await sb.from("workout_exercises").insert(exs.map((e, i) => ({ user_id: user.id, workout_id: id, name: e.name, duration_min: e.duration_min ? Number(e.duration_min) : null, done: e.done, position: i })));
      if (r.error) return setErr(r.error.message);
    }
    bump();
    if (!workout) { setExs([]); setKcal(""); setHr(""); }
    onDone();
  }
  async function remove() {
    if (!workout || !confirm(t("habits.confirmDelete"))) return;
    await supabase().from("workouts").delete().eq("id", workout.id);
    bump(); onDone();
  }

  return (
    <div className="space-y-3.5">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <label className="block text-sm text-muted">{t("workouts.type")}
          <select className="field mt-1" value={type} onChange={(e) => setType(e.target.value)}>
            {(wt.active.some((x) => x.key === type) ? wt.active : [...wt.active, wt.find(type)]).map((x) => <option key={x.key} value={x.key}>{x.emoji} {x.name}</option>)}
          </select></label>
        <label className="block text-sm text-muted">{t("learning.date")}
          <input type="date" className="field mt-1" value={date} onChange={(e) => setDate(e.target.value)} /></label>
        <label className="block text-sm text-muted">{t("workouts.duration")}
          <input type="number" min={1} className="field mt-1" value={dur} onChange={(e) => setDur(e.target.value)} /></label>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <label className="block text-sm text-muted">{t("workouts.kcal")}
          <input type="number" min={0} className="field mt-1" value={kcal} onChange={(e) => setKcal(e.target.value)} /></label>
        <label className="block text-sm text-muted">{t("workouts.hr")}
          <input type="number" min={0} className="field mt-1" value={hr} onChange={(e) => setHr(e.target.value)} /></label>
      </div>
      <div>
        <div className="mb-2 text-sm font-semibold">{t("workouts.exercises")} <span className="font-normal text-muted">({t("workouts.optional")})</span></div>
        <ul className="space-y-2">
          {exs.map((e, i) => (
            <li key={i} className="group flex items-center gap-3 text-[15px]">
              <input type="checkbox" className="cbx" checked={e.done} onChange={() => setExs((a) => a.map((x, j) => (j === i ? { ...x, done: !x.done } : x)))} />
              <span className="flex-1">{e.name}{e.duration_min && <span className="text-muted"> · {e.duration_min} {t("workouts.min")}</span>}</span>
              <button aria-label={t("common.delete")} onClick={() => setExs((a) => a.filter((_, j) => j !== i))}><X size={14} className="text-muted" /></button>
            </li>
          ))}
        </ul>
        {wt.presets.filter((p) => p.type === type && !exs.some((e) => e.name === p.name)).length > 0 && (
          <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
            <span className="text-xs text-muted">{t("workouts.fromPresets")}</span>
            {wt.presets.filter((p) => p.type === type && !exs.some((e) => e.name === p.name)).map((p) => (
              <button key={p.id} className="chip !py-1 text-sm" onClick={() => setExs((a) => [...a, { name: p.name, duration_min: "", done: true }])}>+ {p.name}</button>
            ))}
          </div>
        )}
        <div className="mt-2.5 flex gap-2">
          <input className="field !py-2" value={newEx} placeholder={t("workouts.addExercise")} onChange={(e) => setNewEx(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter" && newEx.trim()) { setExs((a) => [...a, { name: newEx.trim(), duration_min: "", done: true }]); setNewEx(""); } }} />
          <button className="btn !px-3" onClick={() => { if (newEx.trim()) { setExs((a) => [...a, { name: newEx.trim(), duration_min: "", done: true }]); setNewEx(""); } }}><Plus size={16} /></button>
        </div>
      </div>
      {err && <p className="rounded-xl bg-danger/10 px-3 py-2 text-sm text-danger">{err}</p>}
      <div className="flex items-center justify-between pt-1">
        {workout ? <button className="icon-btn text-danger" onClick={remove} aria-label={t("common.delete")}><Trash2 size={16} /></button> : <span />}
        <button className="btn btn-primary" disabled={!(Number(dur) > 0)} onClick={save}><Plus size={16} /> {workout ? t("common.save") : t("workouts.add")}</button>
      </div>
    </div>
  );
}
