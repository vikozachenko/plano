"use client";

import { useEffect, useState } from "react";
import { Trash2 } from "lucide-react";
import { Modal } from "@/components/ui";
import { useT, useUi } from "@/providers";
import { supabase } from "@/lib/supabase/client";
import { useCategories } from "@/lib/categories";
import { hm } from "@/lib/dates";
import type { DayBlock } from "@/lib/types";

export function BlockForm({ block, onClose }: { block: DayBlock | null; onClose: () => void }) {
  const { t } = useT(); const { bump } = useUi(); const cats = useCategories();
  const [title, setTitle] = useState(""); const [date, setDate] = useState(""); const [start, setStart] = useState(""); const [end, setEnd] = useState(""); const [cat, setCat] = useState("work");
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => {
    if (!block) return;
    setErr(null); setTitle(block.title); setDate(block.date); setStart(hm(block.start_time)); setEnd(block.end_time ? hm(block.end_time) : ""); setCat(block.category ?? "work");
  }, [block]);
  if (!block) return null;
  async function save() {
    if (!block || !title.trim() || !start) return;
    const c = cats.find(cat);
    const r = await supabase().from("day_blocks").update({ title: title.trim(), date, start_time: start, end_time: end || null, category: cat, color: c?.color ?? block.color }).eq("id", block.id);
    if (r.error) return setErr(r.error.message);
    bump(); onClose();
  }
  async function remove() { if (!block) return; await supabase().from("day_blocks").delete().eq("id", block.id); bump(); onClose(); }
  return (
    <Modal open onClose={onClose} title={t("block.edit")} width="max-w-md">
      <div className="space-y-3.5">
        <input className="field" autoFocus value={title} onChange={(e) => setTitle(e.target.value)} />
        <div className="grid grid-cols-3 gap-2">
          <label className="text-xs text-muted">{t("add.dateLabel")}<input type="date" className="field mt-1" value={date} onChange={(e) => setDate(e.target.value)} /></label>
          <label className="text-xs text-muted">{t("add.from")}<input type="time" className="field mt-1" value={start} onChange={(e) => setStart(e.target.value)} /></label>
          <label className="text-xs text-muted">{t("add.to")}<input type="time" className="field mt-1" value={end} onChange={(e) => setEnd(e.target.value)} /></label>
        </div>
        <div className="flex flex-wrap gap-2">
          {cats.list.map((c) => (
            <button type="button" key={c.key} className="chip" data-on={cat === c.key} onClick={() => setCat(c.key)}>
              <i className="h-2 w-2 rounded-full" style={{ background: c.color }} /> {c.emoji} {c.name}
            </button>
          ))}
        </div>
        {err && <p className="rounded-xl bg-danger/10 px-3 py-2 text-sm text-danger">{err}</p>}
      </div>
      <div className="mt-5 flex items-center justify-between">
        <button className="icon-btn text-danger" onClick={remove} aria-label={t("common.delete")}><Trash2 size={16} /></button>
        <div className="flex gap-2"><button className="btn" onClick={onClose}>{t("common.cancel")}</button><button className="btn btn-primary" disabled={!title.trim() || !start} onClick={save}>{t("common.save")}</button></div>
      </div>
    </Modal>
  );
}
