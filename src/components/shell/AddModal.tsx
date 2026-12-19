"use client";

import { useEffect, useState } from "react";
import { AlarmClock } from "lucide-react";
import { Modal } from "@/components/ui";
import { useAuth, useT, useUi } from "@/providers";
import { supabase } from "@/lib/supabase/client";
import { CATEGORIES, CATEGORY_COLOR, PRIORITY_COLOR, type Category } from "@/lib/colors";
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
  const [category, setCategory] = useState<Category>("work");
  const [prio, setPrio] = useState<Prio>("normal");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (addOpen) {
      setTitle("");
      setDate(addPreset.date ?? iso(new Date()));
      setStart(addPreset.start ?? "");
      setEnd("");
      setCategory("work");
      setPrio("normal");
    }
  }, [addOpen, addPreset]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || !user) return;
    setBusy(true);
    const sb = supabase();
    const color = prio === "normal" ? CATEGORY_COLOR[category] : PRIORITY_COLOR[prio];
    try {
      if (start) {
        await sb.from("day_blocks").insert({
          user_id: user.id, date, start_time: start, end_time: end || null,
          title: title.trim(), color: CATEGORY_COLOR[category], category,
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
            {CATEGORIES.map((c) => (
              <button type="button" key={c} className="chip" data-on={category === c} onClick={() => setCategory(c)}>
                <i className="h-2 w-2 rounded-full" style={{ background: CATEGORY_COLOR[c] }} />
                {t(`cat.${c}` as Key)}
              </button>
            ))}
          </div>
        </div>

        <button className="btn btn-primary w-full !py-3" disabled={busy || !title.trim()}>
          {t("common.create")}
        </button>
      </form>
    </Modal>
  );
}
