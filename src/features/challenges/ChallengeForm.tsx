"use client";

import { useEffect, useState } from "react";
import { Trash2 } from "lucide-react";
import { Modal } from "@/components/ui";
import { useAuth, useT, useUi } from "@/providers";
import { supabase } from "@/lib/supabase/client";
import { iso } from "@/lib/dates";
import type { Challenge } from "@/lib/types";

const DURATIONS = [7, 14, 21, 30, 60, 90, 100];

export function ChallengeForm({ open, onClose, challenge, onSaved }: {
  open: boolean; onClose: () => void; challenge: Challenge | null; onSaved: (id?: string) => void;
}) {
  const { t } = useT();
  const { user } = useAuth();
  const { bump } = useUi();
  const [title, setTitle] = useState("");
  const [emoji, setEmoji] = useState("");
  const [days, setDays] = useState(30);
  const [desc, setDesc] = useState("");
  const [start, setStart] = useState(iso(new Date()));
  const [target, setTarget] = useState("");
  const [unit, setUnit] = useState("");
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setErr(null);
    setTitle(challenge?.title ?? ""); setEmoji(challenge?.emoji ?? ""); setDays(challenge?.duration_days ?? 30);
    setDesc(challenge?.description ?? ""); setStart(challenge?.start_date ?? iso(new Date()));
    setTarget(challenge?.target_value != null ? String(challenge.target_value) : ""); setUnit(challenge?.unit ?? "");
  }, [open, challenge]);

  async function save() {
    if (!user || !title.trim()) return;
    const row = {
      title: title.trim(), emoji: emoji.trim() || null, duration_days: days, description: desc.trim() || null,
      start_date: start, target_value: target ? Number(target) : null, unit: target ? unit.trim() || null : null,
    };
    const sb = supabase();
    const res = challenge
      ? await sb.from("challenges").update(row).eq("id", challenge.id).select("id").maybeSingle()
      : await sb.from("challenges").insert({ ...row, user_id: user.id }).select("id").maybeSingle();
    if (res.error) return setErr(res.error.message);
    bump();
    onSaved((res.data as { id: string } | null)?.id ?? challenge?.id);
    onClose();
  }
  async function remove() {
    if (!challenge || !confirm(t("habits.confirmDelete"))) return;
    await supabase().from("challenges").delete().eq("id", challenge.id);
    bump(); onSaved(); onClose();
  }

  return (
    <Modal open={open} onClose={onClose} title={challenge ? t("challenges.edit") : t("challenges.create")} width="max-w-md">
      <div className="max-h-[70vh] space-y-3.5 overflow-y-auto pr-1 scroll-soft">
        <div className="flex gap-3">
          <input className="field !w-16 text-center" maxLength={4} value={emoji} placeholder="🧘" onChange={(e) => setEmoji(e.target.value)} />
          <input className="field flex-1" autoFocus value={title} placeholder={t("challenges.namePh")} onChange={(e) => setTitle(e.target.value)} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <label className="block text-sm text-muted">{t("challenges.duration")}
            <select className="field mt-1" value={days} onChange={(e) => setDays(Number(e.target.value))}>
              {DURATIONS.map((d) => <option key={d} value={d}>{t("challenges.nDays", { n: d })}</option>)}
            </select></label>
          <label className="block text-sm text-muted">{t("challenges.start")}
            <input type="date" className="field mt-1" value={start} onChange={(e) => setStart(e.target.value)} /></label>
        </div>
        <label className="block text-sm text-muted">{t("challenges.goal")}
          <textarea className="field mt-1 min-h-[64px]" value={desc} onChange={(e) => setDesc(e.target.value)} /></label>
        <div className="grid grid-cols-2 gap-3">
          <label className="block text-sm text-muted">{t("habits.target")}
            <input type="number" step="any" className="field mt-1" value={target} onChange={(e) => setTarget(e.target.value)} /></label>
          <label className="block text-sm text-muted">{t("habits.unit")}
            <input className="field mt-1" value={unit} disabled={!target} onChange={(e) => setUnit(e.target.value)} /></label>
        </div>
        {err && <p className="rounded-xl bg-danger/10 px-3 py-2 text-sm text-danger">{err}</p>}
      </div>
      <div className="mt-5 flex items-center justify-between">
        {challenge ? <button className="icon-btn text-danger" onClick={remove} aria-label={t("common.delete")}><Trash2 size={16} /></button> : <span />}
        <div className="flex gap-2">
          <button className="btn" onClick={onClose}>{t("common.cancel")}</button>
          <button className="btn btn-primary" disabled={!title.trim()} onClick={save}>{challenge ? t("common.save") : t("challenges.create")}</button>
        </div>
      </div>
    </Modal>
  );
}
