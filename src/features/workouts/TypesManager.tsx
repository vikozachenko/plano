"use client";

import { useState } from "react";
import { ChevronDown, Trash2, X } from "lucide-react";
import { Modal } from "@/components/ui";
import { useT } from "@/providers";
import { useWorkoutTypes } from "./useWorkoutTypes";

const QUICK = ["🥋", "💪", "🏃", "🧘", "🚴", "🏊", "💃", "⚽", "🏀", "🎾", "🧗", "🚶", "🤸", "🥊", "⛸️", "🏋️"];

export function TypesManager({ open, onClose, wt }: { open: boolean; onClose: () => void; wt: ReturnType<typeof useWorkoutTypes> }) {
  const { t } = useT();
  const [nt, setNt] = useState({ name: "", emoji: "🥋", color: "#52a2ff" });
  const [openKey, setOpenKey] = useState<string | null>(null);
  const [ex, setEx] = useState("");
  const [err, setErr] = useState<string | null>(null);

  async function addType() {
    setErr(null);
    try { await wt.add(nt.name, nt.emoji, nt.color); setNt({ ...nt, name: "" }); }
    catch (e) { setErr(e instanceof Error ? e.message : String(e)); }
  }
  async function addEx(type: string) {
    if (!ex.trim()) return;
    setErr(null);
    try { await wt.addPreset(type, ex); setEx(""); } catch (e) { setErr(e instanceof Error ? e.message : String(e)); }
  }

  return (
    <Modal open={open} onClose={onClose} title={t("workouts.cats")} width="max-w-lg">
      <p className="mb-3 text-sm text-muted">{t("workouts.catsHint")}</p>
      <div className="max-h-[48vh] space-y-2 overflow-y-auto pr-1 scroll-soft">
        {wt.all.map((c) => {
          const on = !wt.hidden.includes(c.key);
          const pr = wt.presets.filter((p) => p.type === c.key);
          const isOpen = openKey === c.key;
          return (
            <div key={c.key} className="rounded-2xl border border-line bg-white/40 p-2.5">
              <div className="flex items-center gap-2">
                <input type="checkbox" className="cbx" checked={on} onChange={() => wt.toggle(c.key)} aria-label={t("workouts.show")} />
                {c.builtin ? (
                  <span className="flex-1 px-1 text-[15px]">{c.emoji} {c.name}</span>
                ) : (
                  <>
                    <input className="field !w-14 !px-1 text-center" defaultValue={c.emoji} maxLength={4} onBlur={(e) => e.target.value !== c.emoji && wt.update(c.key, { emoji: e.target.value || null })} />
                    <input className="field flex-1 !py-2" defaultValue={c.name} onBlur={(e) => e.target.value.trim() && e.target.value !== c.name && wt.update(c.key, { name: e.target.value.trim() })} />
                    <input type="color" value={c.color} onChange={(e) => wt.update(c.key, { color: e.target.value })} className="h-8 w-8 shrink-0 cursor-pointer rounded-full border-0 bg-transparent p-0" />
                  </>
                )}
                <button className="chip !px-2.5 !py-1 text-xs" data-on={isOpen} onClick={() => setOpenKey(isOpen ? null : c.key)}>
                  {t("workouts.presets")} {pr.length > 0 && `· ${pr.length}`} <ChevronDown size={12} className={isOpen ? "rotate-180" : ""} />
                </button>
                {!c.builtin && <button className="icon-btn text-danger" aria-label={t("common.delete")} onClick={() => confirm(t("habits.confirmDelete")) && wt.remove(c.key)}><Trash2 size={15} /></button>}
              </div>
              {isOpen && (
                <div className="mt-2.5 border-t border-line/60 pt-2.5">
                  <div className="flex flex-wrap gap-1.5">
                    {pr.map((p) => (
                      <span key={p.id} className="chip !py-1 text-sm">{p.name}
                        <button aria-label={t("common.delete")} onClick={() => wt.removePreset(p.id)}><X size={12} /></button></span>
                    ))}
                    {pr.length === 0 && <span className="text-sm text-muted">{t("workouts.presetsEmpty")}</span>}
                  </div>
                  <div className="mt-2 flex gap-2">
                    <input className="field !py-2" placeholder={t("workouts.addExercise")} value={ex} onChange={(e) => setEx(e.target.value)} onKeyDown={(e) => e.key === "Enter" && addEx(c.key)} />
                    <button className="btn !px-3" disabled={!ex.trim()} onClick={() => addEx(c.key)}>{t("common.add")}</button>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
      <div className="mt-3 border-t border-line pt-3">
        <div className="mb-2 text-sm font-semibold">{t("workouts.newCat")}</div>
        <div className="mb-2 flex flex-wrap gap-1">
          {QUICK.map((e) => <button key={e} className="rounded-lg px-1.5 py-0.5 text-lg transition hover:bg-white/60" data-on={nt.emoji === e} style={nt.emoji === e ? { background: "rgba(82,162,255,.2)" } : undefined} onClick={() => setNt({ ...nt, emoji: e })}>{e}</button>)}
        </div>
        <div className="flex items-center gap-2">
          <input type="color" value={nt.color} onChange={(e) => setNt({ ...nt, color: e.target.value })} className="h-8 w-8 shrink-0 cursor-pointer rounded-full border-0 bg-transparent p-0" />
          <input className="field !w-14 !px-1 text-center" value={nt.emoji} maxLength={4} onChange={(e) => setNt({ ...nt, emoji: e.target.value })} />
          <input className="field flex-1" placeholder={t("workouts.catName")} value={nt.name} onChange={(e) => setNt({ ...nt, name: e.target.value })} onKeyDown={(e) => e.key === "Enter" && addType()} />
          <button className="btn btn-primary" disabled={!nt.name.trim()} onClick={addType}>{t("common.add")}</button>
        </div>
        {err && <p className="mt-2 rounded-xl bg-danger/10 px-3 py-2 text-sm text-danger">{err}{/workout_|relation|schema/i.test(err) ? ` — ${t("workouts.migrationHint")}` : ""}</p>}
      </div>
    </Modal>
  );
}
