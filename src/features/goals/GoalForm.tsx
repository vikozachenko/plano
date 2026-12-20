"use client";

import { useEffect, useState } from "react";
import { Trash2 } from "lucide-react";
import { Modal } from "@/components/ui";
import { useAuth, useT, useUi } from "@/providers";
import { supabase } from "@/lib/supabase/client";
import type { Goal, LifeArea } from "@/lib/types";

const STATUSES = ["planned", "active", "paused", "done", "dropped"] as const;

export function GoalForm({ open, onClose, goal, areas, year }: {
  open: boolean; onClose: () => void; goal: Goal | null; areas: LifeArea[]; year: number;
}) {
  const { t } = useT();
  const { user } = useAuth();
  const { bump } = useUi();
  const [title, setTitle] = useState("");
  const [desc, setDesc] = useState("");
  const [area, setArea] = useState("");
  const [na, setNa] = useState({ emoji: "✨", name: "" });
  const [date, setDate] = useState("");
  const [status, setStatus] = useState<Goal["status"]>("active");
  const [target, setTarget] = useState("");
  const [unit, setUnit] = useState("");
  const [steps, setSteps] = useState("");
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setErr(null);
    setTitle(goal?.title ?? "");
    setDesc(goal?.description ?? "");
    setArea(goal?.area_id ?? areas[0]?.id ?? "");
    setDate(goal?.target_date ?? "");
    setStatus(goal?.status ?? "active");
    setTarget(goal?.target_value != null ? String(goal.target_value) : "");
    setUnit(goal?.unit ?? "");
    setSteps("");
  }, [open, goal, areas]);

  async function save() {
    if (!user || !title.trim()) return;
    let areaId: string | null = area && area !== "__new" ? area : null;
    if (area === "__new" && na.name.trim()) {
      const palette = ["#52a2ff", "#b885ff", "#ff7baf", "#4be3e3", "#ffa36b"];
      const ar = await supabase().from("life_areas").insert({ user_id: user.id, name: na.name.trim(), emoji: na.emoji || null, color: palette[areas.length % palette.length], position: areas.length }).select("id").maybeSingle();
      if (ar.error) return setErr(ar.error.message);
      areaId = (ar.data as { id: string } | null)?.id ?? null;
    }
    const row = {
      title: title.trim(), description: desc.trim() || null, area_id: areaId, target_date: date || null,
      status, target_value: target ? Number(target) : null, unit: target ? unit.trim() || null : null,
    };
    const sb = supabase();
    if (goal) {
      const r = await sb.from("goals").update(row).eq("id", goal.id);
      if (r.error) return setErr(r.error.message);
    } else {
      const r = await sb.from("goals").insert({ ...row, user_id: user.id, year }).select("id").maybeSingle();
      if (r.error) return setErr(r.error.message);
      const lines = steps.split("\n").map((s) => s.trim()).filter(Boolean);
      const id = (r.data as { id: string } | null)?.id;
      if (id && lines.length) {
        await sb.from("goal_milestones").insert(lines.map((l, i) => ({ user_id: user.id, goal_id: id, title: l, position: i })));
      }
    }
    bump();
    onClose();
  }

  async function remove() {
    if (!goal || !confirm(t("habits.confirmDelete"))) return;
    await supabase().from("goals").delete().eq("id", goal.id);
    bump();
    onClose();
  }

  return (
    <Modal open={open} onClose={onClose} title={goal ? t("goals.edit") : t("goals.new")} width="max-w-lg">
      <div className="max-h-[72vh] space-y-3.5 overflow-y-auto pr-1 scroll-soft">
        <label className="block text-sm text-muted">
          {t("goals.title")}
          <input className="field mt-1" autoFocus value={title} onChange={(e) => setTitle(e.target.value)} />
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className="block text-sm text-muted">
            {t("goals.area")}
            <select className="field mt-1" value={area} onChange={(e) => setArea(e.target.value)}>
              {areas.map((a) => <option key={a.id} value={a.id}>{a.emoji} {a.name}</option>)}
              <option value="__new">＋ {t("areas.new")}</option>
            </select>
            {area === "__new" && (
              <span className="mt-2 flex gap-2">
                <input className="field !w-14 text-center" value={na.emoji} maxLength={4} onChange={(e) => setNa({ ...na, emoji: e.target.value })} />
                <input className="field flex-1" placeholder={t("areas.name")} value={na.name} onChange={(e) => setNa({ ...na, name: e.target.value })} />
              </span>
            )}
          </label>
          <label className="block text-sm text-muted">
            {t("goals.deadline")}
            <input type="date" className="field mt-1" value={date} onChange={(e) => setDate(e.target.value)} />
          </label>
        </div>
        <label className="block text-sm text-muted">
          {t("habits.desc")}
          <textarea className="field mt-1 min-h-[56px]" value={desc} onChange={(e) => setDesc(e.target.value)} />
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className="block text-sm text-muted">
            {t("goals.measure")}
            <input type="number" step="any" className="field mt-1" value={target} placeholder={t("goals.measurePh")} onChange={(e) => setTarget(e.target.value)} />
          </label>
          <label className="block text-sm text-muted">
            {t("habits.unit")}
            <input className="field mt-1" value={unit} disabled={!target} onChange={(e) => setUnit(e.target.value)} />
          </label>
        </div>
        <div>
          <div className="mb-1.5 text-sm text-muted">{t("goals.statusLabel")}</div>
          <div className="flex flex-wrap gap-2">
            {STATUSES.map((s) => <button key={s} type="button" className="chip" data-on={status === s} onClick={() => setStatus(s)}>{t(`goals.status.${s}`)}</button>)}
          </div>
        </div>
        {!goal && (
          <label className="block text-sm text-muted">
            {t("goals.stepsLines")}
            <textarea className="field mt-1 min-h-[72px]" value={steps} onChange={(e) => setSteps(e.target.value)} />
          </label>
        )}
        {err && <p className="rounded-xl bg-danger/10 px-3 py-2 text-sm text-danger">{err}</p>}
      </div>
      <div className="mt-5 flex items-center justify-between">
        {goal ? <button className="icon-btn text-danger" onClick={remove} aria-label={t("common.delete")}><Trash2 size={16} /></button> : <span />}
        <div className="flex gap-2">
          <button className="btn" onClick={onClose}>{t("common.cancel")}</button>
          <button className="btn btn-primary" disabled={!title.trim()} onClick={save}>{goal ? t("common.save") : t("common.create")}</button>
        </div>
      </div>
    </Modal>
  );
}
