"use client";

import { useEffect, useState } from "react";
import { AlarmClock } from "lucide-react";
import { Modal } from "@/components/ui";
import { useAuth, useT, useUi } from "@/providers";
import { supabase } from "@/lib/supabase/client";
import { ACCENTS, PRIORITY_COLOR } from "@/lib/colors";
import { useCategories } from "@/lib/categories";
import { iso } from "@/lib/dates";
import type { Key } from "@/i18n/dict";

type Prio = "normal" | "important" | "urgent";

/**
 * "Add task" dialog (opened from the header or by clicking an hour).
 * - with a start time  -> a block on the day plan
 * - important / urgent -> also a "super important" item of that day
 * - no time and normal -> a plain task
 */
export function AddModal() {
  const { t } = useT();
  const { user } = useAuth();
  const { addOpen, addPreset, closeAdd, bump } = useUi();

  const [title, setTitle] = useState("");
  const [date, setDate] = useState(iso(new Date()));
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const cats = useCategories();
  const [category, setCategory] = useState<string>("work");
  const [newCat, setNewCat] = useState<{ name: string; color: string } | null>(null);
  const [prio, setPrio] = useState<Prio>("normal");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (addOpen) {
      setTitle("");
      setDate(addPreset.date ?? iso(new Date()));
      setStart(addPreset.start ?? "");
      setEnd("");
      setCategory("work");
      setNewCat(null);
      setPrio("normal");
    }
  }, [addOpen, addPreset]);

  const badRange = !!start && !!end && end <= start;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || !user || badRange) return;
    setBusy(true);
    const sb = supabase();
    const catColor = cats.find(category)?.color ?? "#52a2ff";
    const color = prio === "normal" ? catColor : PRIORITY_COLOR[prio];
    try {
      if (start) {
        await sb.from("day_blocks").insert({
          user_id: user.id, date, start_time: start, end_time: end || null,
          title: title.trim(), color: catColor, category,
        });
      }
      if (prio !== "normal") {
        await sb.from("day_priorities").insert({
          user_id: user.id, date, title: title.trim(), due_time: start || null, color, position: 99,
        });
      } else if (!start) {
        await sb.from("tasks").insert({
          user_id: user.id, title: title.trim(), due_date: date, category, priority: 2,
        });
      }
      bump();
      closeAdd();
    } finally {
      setBusy(false);
    }
  }

  const prios: { id: Prio; label: Key }[] = [
    { id: "normal", label: "add.normal" },
    { id: "important", label: "add.important" },
    { id: "urgent", label: "add.urgent" },
  ];

  return (
    <Modal open={addOpen} onClose={closeAdd} title={t("add.title")}>
      <form onSubmit={submit} className="space-y-4">
        <input
          autoFocus className="field" placeholder={t("add.name")}
          value={title} onChange={(e) => setTitle(e.target.value)}
        />

        <div className="grid grid-cols-3 gap-2">
          <label className="text-xs text-muted">
            {t("add.dateLabel")}
            <input type="date" className="field mt-1" value={date} onChange={(e) => setDate(e.target.value)} />
          </label>
          <label className="text-xs text-muted">
            <span className="inline-flex items-center gap-1"><AlarmClock size={12} /> {t("add.from")}</span>
            <input type="time" className="field mt-1" value={start} onChange={(e) => setStart(e.target.value)} />
          </label>
          <label className="text-xs text-muted">
            {t("add.to")}
            <input type="time" className="field mt-1" value={end} onChange={(e) => setEnd(e.target.value)} />
          </label>
        </div>
        {badRange && <p className="text-xs text-danger">{t("common.badRange")}</p>}

        <div>
          <div className="mb-1.5 text-xs text-muted">{t("add.priority")}</div>
          <div className="flex flex-wrap gap-2">
            {prios.map((p) => (
              <button type="button" key={p.id} className="chip" data-on={prio === p.id} onClick={() => setPrio(p.id)}>
                <i className="h-2 w-2 rounded-full" style={{ background: PRIORITY_COLOR[p.id] }} />
                {t(p.label)}
              </button>
            ))}
          </div>
        </div>

        <div>
          <div className="mb-1.5 text-xs text-muted">{t("add.category")}</div>
          <div className="flex flex-wrap gap-2">
            {cats.list.map((c) => (
              <button type="button" key={c.key} className="chip" data-on={category === c.key} onClick={() => setCategory(c.key)}>
                <i className="h-2 w-2 rounded-full" style={{ background: c.color }} />
                {c.emoji} {c.name}
              </button>
            ))}
            {!newCat && <button type="button" className="chip" onClick={() => setNewCat({ name: "", color: ACCENTS[0] })}>＋ {t("cat.new")}</button>}
          </div>
          {newCat && (
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <input className="field !w-44" autoFocus placeholder={t("cat.name")} value={newCat.name} onChange={(e) => setNewCat({ ...newCat, name: e.target.value })} />
              {ACCENTS.map((c) => <button type="button" key={c} aria-label={c} onClick={() => setNewCat({ ...newCat, color: c })} className="h-6 w-6 rounded-full" style={{ background: c, outline: newCat.color === c ? "3px solid color-mix(in srgb, var(--accent) 30%, transparent)" : "none" }} />)}
              <button type="button" className="btn text-sm" disabled={!newCat.name.trim()} onClick={async () => { const id = await cats.add(newCat.name, newCat.color); if (id) setCategory(id); setNewCat(null); }}>{t("common.add")}</button>
            </div>
          )}
        </div>

        <button className="btn btn-primary w-full !py-3" disabled={busy || !title.trim() || badRange}>
          {t("common.create")}
        </button>
      </form>
    </Modal>
  );
}
