"use client";

import { useState } from "react";
import { CalendarClock, Plus, Trash2 } from "lucide-react";
import clsx from "clsx";
import { Card, Empty, Modal, Progress } from "@/components/ui";
import { useAuth, useT, useUi } from "@/providers";
import { supabase } from "@/lib/supabase/client";
import { unwrap, useLoad } from "@/lib/hooks";
import { hm, pct } from "@/lib/dates";
import type { Habit, Routine, RoutineLog, RoutineStep } from "@/lib/types";

type Data = { routines: Routine[]; steps: RoutineStep[]; logs: RoutineLog[] };

export function Routines({ date, habits }: { date: string; habits: Habit[] }) {
  const { t } = useT();
  const { user } = useAuth();
  const { bump } = useUi();
  const [active, setActive] = useState<string | null>(null);
  const [newRoutine, setNewRoutine] = useState(false);
  const [newStep, setNewStep] = useState(false);

  const { data, setData } = useLoad<Data>(async () => {
    const sb = supabase();
    const routines = unwrap(await sb.from("routines").select("*").order("position")) as Routine[];
    const steps = unwrap(await sb.from("routine_steps").select("*").order("position")) as RoutineStep[];
    const logs = unwrap(await sb.from("routine_logs").select("*").eq("date", date)) as RoutineLog[];
    return { routines, steps, logs };
  }, [date], { routines: [], steps: [], logs: [] });

  const current = data.routines.find((r) => r.id === active) ?? data.routines[0];
  const steps = current
    ? data.steps.filter((s) => s.routine_id === current.id).sort((a, b) => (a.step_time ?? "99").localeCompare(b.step_time ?? "99") || a.position - b.position)
    : [];
  const isDone = (id: string) => data.logs.some((l) => l.step_id === id && l.done);
  const doneCount = steps.filter((s) => isDone(s.id)).length;

  const range = (r: Routine) => {
    const times = data.steps.filter((s) => s.routine_id === r.id && s.step_time).map((s) => hm(s.step_time));
    if (!times.length) return "";
    times.sort();
    return times.length > 1 ? ` (${times[0]} – ${times[times.length - 1]})` : ` (${times[0]})`;
  };

  async function toggle(s: RoutineStep) {
    if (!user) return;
    const sb = supabase();
    const on = !isDone(s.id);
    setData((d) => ({
      ...d,
      logs: on ? [...d.logs, { id: `tmp-${s.id}`, step_id: s.id, date, done: true }] : d.logs.filter((l) => l.step_id !== s.id),
    }));
    if (on) await sb.from("routine_logs").upsert({ user_id: user.id, step_id: s.id, date, done: true }, { onConflict: "step_id,date" });
    else await sb.from("routine_logs").delete().eq("step_id", s.id).eq("date", date);
    // a step linked to a habit also ticks (or unticks) that habit for the day
    if (s.habit_id) {
      const h = habits.find((x) => x.id === s.habit_id);
      if (on) await sb.from("habit_logs").upsert({ user_id: user.id, habit_id: s.habit_id, date, done: true, value: h?.target_value ?? null }, { onConflict: "habit_id,date" });
      else await sb.from("habit_logs").delete().eq("habit_id", s.habit_id).eq("date", date);
      bump();
    }
  }

  async function removeStep(id: string) {
    await supabase().from("routine_steps").delete().eq("id", id);
    bump();
  }

  async function removeRoutine(r: Routine) {
    if (!confirm(t("habits.confirmDelete"))) return;
    await supabase().from("routines").delete().eq("id", r.id);
    setActive(null);
    bump();
  }

  return (
    <Card
      title={t("habits.routines")}
      icon={<CalendarClock size={20} className="text-accent" />}
      action={<button className="icon-btn !h-9 !w-9" onClick={() => setNewRoutine(true)} aria-label={t("habits.newRoutine")}><Plus size={16} /></button>}
    >
      {data.routines.length === 0 ? (
        <Empty>{t("habits.noRoutines")}</Empty>
      ) : (
        <>
          <div className="segmented mb-4 w-full overflow-x-auto">
            {data.routines.map((r) => (
              <button key={r.id} data-on={current?.id === r.id} className="flex-1 whitespace-nowrap" onClick={() => setActive(r.id)}>
                {r.emoji} {r.title}{range(r)}
              </button>
            ))}
          </div>

          <ul className="space-y-3">
            {steps.map((s) => {
              const linked = s.habit_id ? habits.find((h) => h.id === s.habit_id) : null;
              return (
                <li key={s.id} className="group flex items-start gap-3">
                  <input type="checkbox" className="cbx mt-0.5" checked={isDone(s.id)} onChange={() => toggle(s)} />
                  <div className={clsx("min-w-0 flex-1 text-[15px]", isDone(s.id) && "text-muted line-through decoration-1")}>
                    <span className="tabular-nums text-muted">{hm(s.step_time)}{s.step_time ? " · " : ""}</span>
                    {s.title}
                    {linked && <div className="text-xs text-muted no-underline">({t("habits.linked")}: {linked.title})</div>}
                  </div>
                  <button className="icon-btn !h-7 !w-7 opacity-0 transition group-hover:opacity-100 focus:opacity-100" onClick={() => removeStep(s.id)} aria-label={t("common.delete")}>
                    <Trash2 size={13} />
                  </button>
                </li>
              );
            })}
          </ul>

          <div className="mt-4 flex items-center justify-between gap-2">
            <button className="btn !px-3 text-sm" onClick={() => setNewStep(true)}><Plus size={14} /> {t("habits.addStep")}</button>
            <button className="text-xs text-muted hover:text-danger" onClick={() => current && removeRoutine(current)}>{t("habits.deleteRoutine")}</button>
          </div>
          <Progress className="mt-4" value={pct(doneCount, steps.length)} />
          <div className="mt-2 text-sm text-muted">{t("habits.stepsDone", { a: doneCount, b: steps.length, p: pct(doneCount, steps.length) })}</div>
        </>
      )}

      <RoutineModal open={newRoutine} onClose={() => setNewRoutine(false)} onCreated={(id) => { setActive(id); bump(); }} />
      {current && (
        <StepModal open={newStep} onClose={() => setNewStep(false)} routine={current} habits={habits} position={steps.length} />
      )}
    </Card>
  );
}

function RoutineModal({ open, onClose, onCreated }: { open: boolean; onClose: () => void; onCreated: (id: string) => void }) {
  const { t } = useT();
  const { user } = useAuth();
  const [title, setTitle] = useState("");
  const [kind, setKind] = useState<Routine["kind"]>("morning");
  const emoji = { morning: "🌅", evening: "🌙", custom: "✨" }[kind];

  async function save() {
    if (!user || !title.trim()) return;
    const res = await supabase().from("routines").insert({ user_id: user.id, title: title.trim(), kind, emoji }).select("id").maybeSingle();
    if (res.error) return;
    setTitle("");
    onCreated((res.data as { id: string }).id);
    onClose();
  }

  return (
    <Modal open={open} onClose={onClose} title={t("habits.newRoutine")} width="max-w-sm">
      <div className="space-y-3">
        <div className="segmented w-full">
          {(["morning", "evening", "custom"] as const).map((k) => (
            <button key={k} data-on={kind === k} className="flex-1" onClick={() => { setKind(k); if (!title) setTitle(t(`habits.kind.${k}`)); }}>
              {t(`habits.kind.${k}`)}
            </button>
          ))}
        </div>
        <input className="field" value={title} placeholder={t("habits.routineName")} onChange={(e) => setTitle(e.target.value)} onKeyDown={(e) => e.key === "Enter" && save()} />
      </div>
      <div className="mt-5 flex justify-end gap-2">
        <button className="btn" onClick={onClose}>{t("common.cancel")}</button>
        <button className="btn btn-primary" disabled={!title.trim()} onClick={save}>{t("common.create")}</button>
      </div>
    </Modal>
  );
}

function StepModal({ open, onClose, routine, habits, position }: {
  open: boolean; onClose: () => void; routine: Routine; habits: Habit[]; position: number;
}) {
  const { t } = useT();
  const { user } = useAuth();
  const { bump } = useUi();
  const [title, setTitle] = useState("");
  const [time, setTime] = useState("");
  const [habit, setHabit] = useState("");

  async function save() {
    if (!user || !title.trim()) return;
    await supabase().from("routine_steps").insert({
      user_id: user.id, routine_id: routine.id, title: title.trim(),
      step_time: time ? `${time}:00` : null, habit_id: habit || null, position,
    });
    setTitle(""); setTime(""); setHabit("");
    bump();
    onClose();
  }

  return (
    <Modal open={open} onClose={onClose} title={`${routine.emoji ?? ""} ${routine.title}`} width="max-w-sm">
      <div className="space-y-3">
        <input className="field" autoFocus value={title} placeholder={t("habits.stepTitle")} onChange={(e) => setTitle(e.target.value)} onKeyDown={(e) => e.key === "Enter" && save()} />
        <input type="time" className="field" value={time} onChange={(e) => setTime(e.target.value)} />
        <label className="block text-sm text-muted">
          {t("habits.linkHabit")}
          <select className="field mt-1" value={habit} onChange={(e) => setHabit(e.target.value)}>
            <option value="">—</option>
            {habits.map((h) => <option key={h.id} value={h.id}>{h.emoji} {h.title}</option>)}
          </select>
        </label>
      </div>
      <div className="mt-5 flex justify-end gap-2">
        <button className="btn" onClick={onClose}>{t("common.cancel")}</button>
        <button className="btn btn-primary" disabled={!title.trim()} onClick={save}>{t("common.add")}</button>
      </div>
    </Modal>
  );
}
