"use client";

import { useEffect, useState } from "react";
import { Trash2 } from "lucide-react";
import { Modal } from "@/components/ui";
import { useAuth, useT, useUi } from "@/providers";
import { supabase } from "@/lib/supabase/client";
import { useCategories } from "@/lib/categories";
import type { Project, Task } from "@/lib/types";

export function TaskForm({ open, onClose, task, projects }: { open: boolean; onClose: () => void; task: Task | null; projects: Project[] }) {
  const { t } = useT(); const { user } = useAuth(); const { bump } = useUi(); const cats = useCategories();
  const [title, setTitle] = useState(""); const [notes, setNotes] = useState(""); const [status, setStatus] = useState<Task["status"]>("todo");
  const [priority, setPriority] = useState(2); const [category, setCategory] = useState(""); const [due, setDue] = useState(""); const [proj, setProj] = useState("");
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => {
    if (!open) return;
    setErr(null); setTitle(task?.title ?? ""); setNotes(task?.notes ?? ""); setStatus(task?.status ?? "todo"); setPriority(task?.priority ?? 2);
    setCategory(task?.category ?? ""); setDue(task?.due_date ?? ""); setProj(task?.project_id ?? "");
  }, [open, task]);
  async function save() {
    if (!user || !title.trim()) return;
    const row = { title: title.trim(), notes: notes.trim() || null, status, priority, category: category || null, due_date: due || null, project_id: proj || null,
      done_at: status === "done" ? task?.done_at ?? new Date().toISOString() : null };
    const sb = supabase();
    const res = task ? await sb.from("tasks").update(row).eq("id", task.id) : await sb.from("tasks").insert({ ...row, user_id: user.id });
    if (res.error) return setErr(res.error.message);
    bump(); onClose();
  }
  async function remove() { if (!task || !confirm(t("habits.confirmDelete"))) return; await supabase().from("tasks").delete().eq("id", task.id); bump(); onClose(); }
  return (
    <Modal open={open} onClose={onClose} title={task ? t("tasks.edit") : t("tasks.new")} width="max-w-md">
      <div className="space-y-3.5">
        <input className="field" autoFocus value={title} placeholder={t("tasks.titlePh")} onChange={(e) => setTitle(e.target.value)} />
        <div className="flex flex-wrap gap-2">{(["todo", "doing", "done"] as const).map((s) => <button key={s} type="button" className="chip" data-on={status === s} onClick={() => setStatus(s)}>{t(`tasks.status.${s}`)}</button>)}</div>
        <div className="grid grid-cols-2 gap-3">
          <label className="block text-sm text-muted">{t("bucket.priority")}
            <select className="field mt-1" value={priority} onChange={(e) => setPriority(Number(e.target.value))}><option value={1}>{t("bucket.p1")}</option><option value={2}>{t("bucket.p2")}</option><option value={3}>{t("bucket.p3")}</option></select></label>
          <label className="block text-sm text-muted">{t("tasks.due")}
            <input type="date" className="field mt-1" value={due} onChange={(e) => setDue(e.target.value)} /></label>
          <label className="block text-sm text-muted">{t("projects.category")}
            <select className="field mt-1" value={category} onChange={(e) => setCategory(e.target.value)}><option value="">—</option>{cats.list.map((c) => <option key={c.key} value={c.key}>{c.name}</option>)}</select></label>
          <label className="block text-sm text-muted">{t("tasks.project")}
            <select className="field mt-1" value={proj} onChange={(e) => setProj(e.target.value)}><option value="">—</option>{projects.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}</select></label>
        </div>
        <textarea className="field min-h-[64px]" value={notes} placeholder={t("tasks.notes")} onChange={(e) => setNotes(e.target.value)} />
        {err && <p className="rounded-xl bg-danger/10 px-3 py-2 text-sm text-danger">{err}</p>}
      </div>
      <div className="mt-5 flex items-center justify-between">
        {task ? <button className="icon-btn text-danger" onClick={remove} aria-label={t("common.delete")}><Trash2 size={16} /></button> : <span />}
        <div className="flex gap-2"><button className="btn" onClick={onClose}>{t("common.cancel")}</button>
          <button className="btn btn-primary" disabled={!title.trim()} onClick={save}>{task ? t("common.save") : t("common.add")}</button></div>
      </div>
    </Modal>
  );
}
