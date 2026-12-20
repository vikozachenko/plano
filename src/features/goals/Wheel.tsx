"use client";

import { useState } from "react";
import { Orbit, Trash2 } from "lucide-react";
import { WheelSvg } from "@/features/goals/WheelSvg";
import { Card, Modal } from "@/components/ui";
import { useAuth, useT, useUi } from "@/providers";
import { supabase } from "@/lib/supabase/client";
import { iso } from "@/lib/dates";
import type { LifeArea, WheelScore, WheelSnapshot } from "@/lib/types";

export function Wheel({ year, areas, snapshots, scores }: {
  year: number; areas: LifeArea[]; snapshots: WheelSnapshot[]; scores: WheelScore[];
}) {
  const { t } = useT();
  const { user } = useAuth();
  const { bump } = useUi();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<Record<string, number>>({});
  const [edit, setEdit] = useState(false);
  const [na, setNa] = useState({ emoji: "✨", name: "", color: "#52a2ff" });
  async function patchArea(id: string, patch: Partial<LifeArea>) { await supabase().from("life_areas").update(patch).eq("id", id); bump(); }
  async function delArea(id: string) { if (!confirm(t("areas.confirmDelete"))) return; await supabase().from("life_areas").delete().eq("id", id); bump(); }
  async function addArea() {
    if (!user || !na.name.trim()) return;
    await supabase().from("life_areas").insert({ user_id: user.id, name: na.name.trim(), emoji: na.emoji || null, color: na.color, position: areas.length });
    setNa({ emoji: "✨", name: "", color: na.color }); bump();
  }

  const ordered = [...snapshots].sort((a, b) => b.taken_on.localeCompare(a.taken_on));
  const latest = ordered[0];
  const prev = ordered[1];
  const scoreOf = (snap: WheelSnapshot | undefined, a: LifeArea) =>
    snap ? scores.find((s) => s.snapshot_id === snap.id && s.area_id === a.id)?.score ?? 0 : 0;
  const avg = latest && areas.length ? areas.reduce((s, a) => s + scoreOf(latest, a), 0) / areas.length : 0;

  function openModal() {
    setDraft(Object.fromEntries(areas.map((a) => [a.id, scoreOf(latest, a) || 5])));
    setOpen(true);
  }

  async function save() {
    if (!user) return;
    const sb = supabase();
    const today = iso(new Date());
    const same = snapshots.find((s) => s.taken_on === today);
    if (same) await sb.from("wheel_snapshots").delete().eq("id", same.id);
    const r = await sb.from("wheel_snapshots").insert({ user_id: user.id, taken_on: today }).select("id").maybeSingle();
    const id = (r.data as { id: string } | null)?.id;
    if (!id) return;
    await sb.from("wheel_scores").insert(areas.map((a) => ({ user_id: user.id, snapshot_id: id, area_id: a.id, score: draft[a.id] ?? 5 })));
    bump();
    setOpen(false);
  }

  return (
    <Card title={t("goals.wheel", { year })} icon={<Orbit size={20} className="text-violet" />}>
      {latest ? (
        <WheelSvg areas={areas} scores={areas.map((a) => scoreOf(latest, a))} prev={prev ? areas.map((a) => scoreOf(prev, a)) : undefined} />
      ) : (
        <p className="rounded-2xl border border-dashed border-line px-4 py-10 text-center text-sm text-muted">{t("goals.wheelEmpty")}</p>
      )}
      <div className="mt-3 flex items-center justify-between border-t border-line pt-4">
        <div className="text-sm text-muted">
          {t("goals.balance")}: <b className="text-lg text-ink">{avg ? avg.toFixed(1) : "–"} / 10</b>
        </div>
        <div className="flex gap-2"><button className="btn" onClick={() => setEdit(true)}>{t("areas.edit")}</button><button className="btn btn-primary" onClick={openModal}>{t("goals.rateNow")}</button></div>
      </div>

      <Modal open={edit} onClose={() => setEdit(false)} title={t("areas.edit")} width="max-w-md">
        <p className="mb-3 text-sm text-muted">{t("areas.hint")}</p>
        <div className="max-h-[50vh] space-y-2 overflow-y-auto pr-1 scroll-soft">
          {areas.map((a) => (
            <div key={a.id} className="flex items-center gap-2">
              <input type="color" value={a.color ?? "#52a2ff"} onChange={(e) => patchArea(a.id, { color: e.target.value })} className="h-8 w-8 shrink-0 cursor-pointer rounded-full border-0 bg-transparent p-0" />
              <input className="field !w-14 !px-1 text-center" defaultValue={a.emoji ?? ""} maxLength={4} onBlur={(e) => e.target.value !== (a.emoji ?? "") && patchArea(a.id, { emoji: e.target.value || null })} />
              <input className="field flex-1" defaultValue={a.name} onBlur={(e) => e.target.value.trim() && e.target.value !== a.name && patchArea(a.id, { name: e.target.value.trim() })} />
              <button className="icon-btn text-danger" onClick={() => delArea(a.id)} aria-label={t("common.delete")}><Trash2 size={15} /></button>
            </div>
          ))}
        </div>
        <div className="mt-3 flex items-center gap-2 border-t border-line pt-3">
          <input type="color" value={na.color} onChange={(e) => setNa({ ...na, color: e.target.value })} className="h-8 w-8 shrink-0 cursor-pointer rounded-full border-0 bg-transparent p-0" />
          <input className="field !w-14 !px-1 text-center" value={na.emoji} maxLength={4} onChange={(e) => setNa({ ...na, emoji: e.target.value })} />
          <input className="field flex-1" placeholder={t("areas.name")} value={na.name} onChange={(e) => setNa({ ...na, name: e.target.value })} onKeyDown={(e) => e.key === "Enter" && addArea()} />
          <button className="btn btn-primary" disabled={!na.name.trim()} onClick={addArea}>{t("common.add")}</button>
        </div>
      </Modal>

      <Modal open={open} onClose={() => setOpen(false)} title={t("goals.rateNow")} width="max-w-md">
        <div className="max-h-[60vh] space-y-3.5 overflow-y-auto pr-1 scroll-soft">
          {areas.map((a) => (
            <div key={a.id}>
              <div className="mb-1 flex justify-between text-sm">
                <span>{a.emoji} {a.name}</span><b className="tabular-nums">{draft[a.id] ?? 5}</b>
              </div>
              <input
                type="range" min={1} max={10} step={1} className="slider w-full" value={draft[a.id] ?? 5}
                style={{ "--p": `${(((draft[a.id] ?? 5) - 1) / 9) * 100}%` } as React.CSSProperties}
                onChange={(e) => setDraft((d) => ({ ...d, [a.id]: Number(e.target.value) }))}
              />
            </div>
          ))}
        </div>
        <div className="mt-5 flex justify-end gap-2">
          <button className="btn" onClick={() => setOpen(false)}>{t("common.cancel")}</button>
          <button className="btn btn-primary" onClick={save}>{t("common.save")}</button>
        </div>
      </Modal>
    </Card>
  );
}
