"use client";

import { useState } from "react";
import { Pencil, Plus, X } from "lucide-react";
import { format } from "date-fns";
import { useAuth, useT, useUi } from "@/providers";
import { supabase } from "@/lib/supabase/client";
import { cap, fromISO } from "@/lib/dates";
import type { Goal, LifeArea, Milestone } from "@/lib/types";

export function GoalCard({ goal, area, milestones, progress, onEdit }: {
  goal: Goal; area?: LifeArea; milestones: Milestone[]; progress: number; onEdit: () => void;
}) {
  const { t, df } = useT();
  const { user } = useAuth();
  const { bump } = useUi();
  const [adding, setAdding] = useState(false);
  const [text, setText] = useState("");
  const color = area?.color ?? "#52a2ff";

  async function toggle(m: Milestone) {
    await supabase().from("goal_milestones").update({ done: !m.done }).eq("id", m.id);
    bump();
  }
  async function remove(m: Milestone) {
    await supabase().from("goal_milestones").delete().eq("id", m.id);
    bump();
  }
  async function add() {
    if (!user || !text.trim()) return;
    await supabase().from("goal_milestones").insert({ user_id: user.id, goal_id: goal.id, title: text.trim(), position: milestones.length });
    setText("");
    bump();
  }
  async function setValue(v: string) {
    await supabase().from("goals").update({ current_value: Number(v) || 0 }).eq("id", goal.id);
    bump();
  }

  return (
    <article className="glass p-5">
      <header className="flex items-start justify-between gap-3">
        <h3 className="flex items-center gap-2 text-lg font-semibold">
          <span className="text-xl">{area?.emoji ?? "🎯"}</span> {area?.name ?? t("goals.noArea")}
        </h3>
        <div className="flex items-center gap-2">
          <span className="chip !px-3 !py-1 text-sm font-semibold" style={{ background: `${color}26`, color }}>
            {progress}% · {t(`goals.status.${goal.status}`)}
          </span>
          <button className="icon-btn !h-8 !w-8" onClick={onEdit} aria-label={t("habits.edit")}><Pencil size={14} /></button>
        </div>
      </header>

      <div className="mt-3 flex items-baseline justify-between gap-3">
        <div className="min-w-0 text-[17px]">{goal.title}</div>
        {goal.target_date && (
          <div className="shrink-0 text-sm text-muted">{cap(format(fromISO(goal.target_date), "LLLL yyyy", { locale: df }))}</div>
        )}
      </div>
      {goal.description && <p className="mt-0.5 text-sm text-muted">{goal.description}</p>}

      <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-track">
        <i className="block h-full rounded-full transition-all" style={{ width: `${progress}%`, background: `linear-gradient(90deg, ${color}, ${color}aa)` }} />
      </div>

      {goal.target_value != null && (
        <div className="mt-3 flex items-center gap-2 text-sm text-muted">
          <input
            type="number" step="any" className="field !w-28 !py-1.5" defaultValue={goal.current_value}
            onBlur={(e) => e.target.value !== String(goal.current_value) && setValue(e.target.value)}
          />
          <span>/ {goal.target_value} {goal.unit}</span>
        </div>
      )}

      <div className="mt-4 text-sm text-muted">{t("goals.milestones")}</div>
      <ul className="mt-2 grid grid-cols-1 gap-x-6 gap-y-2 sm:grid-cols-2">
        {milestones.map((m) => (
          <li key={m.id} className="group flex items-center gap-2.5 text-[15px]">
            <input type="checkbox" className="cbx" checked={m.done} onChange={() => toggle(m)} style={{ accentColor: color }} />
            <span className={m.done ? "flex-1 text-muted line-through" : "flex-1"}>{m.title}</span>
            <button className="opacity-0 transition group-hover:opacity-100" onClick={() => remove(m)} aria-label={t("common.delete")}>
              <X size={13} className="text-muted" />
            </button>
          </li>
        ))}
      </ul>
      {adding ? (
        <div className="mt-3 flex gap-2">
          <input className="field !py-2" autoFocus value={text} placeholder={t("goals.milestonePh")} onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter") add(); if (e.key === "Escape") setAdding(false); }} />
          <button className="btn !px-3" onClick={add}>{t("common.add")}</button>
        </div>
      ) : (
        <button className="mt-3 flex items-center gap-1.5 text-sm text-muted hover:text-accent" onClick={() => setAdding(true)}>
          <Plus size={14} /> {t("goals.addMilestone")}
        </button>
      )}
    </article>
  );
}
