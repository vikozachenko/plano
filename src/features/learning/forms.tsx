"use client";

import { useEffect, useState } from "react";
import { Trash2 } from "lucide-react";
import { Modal } from "@/components/ui";
import { useAuth, useT, useUi } from "@/providers";
import { supabase } from "@/lib/supabase/client";
import { iso } from "@/lib/dates";
import { ACCENTS } from "@/lib/colors";
import type { LearningResource, LearningSession, LearningTopic } from "@/lib/types";

export const SESSION_CATS = ["course", "practice", "book", "video", "other"] as const;
export const RES_TYPES = ["course", "book", "video", "article", "link"] as const;

export function TopicForm({ open, onClose, topic, onSaved }: { open: boolean; onClose: () => void; topic: LearningTopic | null; onSaved: (id?: string) => void }) {
  const { t } = useT(); const { user } = useAuth(); const { bump } = useUi();
  const [title, setTitle] = useState(""); const [emoji, setEmoji] = useState(""); const [desc, setDesc] = useState("");
  const [color, setColor] = useState(ACCENTS[1]); const [status, setStatus] = useState<LearningTopic["status"]>("learning");
  const [goal, setGoal] = useState(""); const [progress, setProgress] = useState(0); const [err, setErr] = useState<string | null>(null);
  useEffect(() => {
    if (!open) return;
    setErr(null); setTitle(topic?.title ?? ""); setEmoji(topic?.emoji ?? ""); setDesc(topic?.description ?? ""); setColor(topic?.color ?? ACCENTS[1]);
    setStatus(topic?.status ?? "learning"); setGoal(topic?.goal_hours != null ? String(topic.goal_hours) : ""); setProgress(topic?.progress ?? 0);
  }, [open, topic]);
  async function save() {
    if (!user || !title.trim()) return;
    const row = { title: title.trim(), emoji: emoji.trim() || null, description: desc.trim() || null, color, status, goal_hours: goal ? Number(goal) : null, progress };
    const sb = supabase();
    const res = topic ? await sb.from("learning_topics").update(row).eq("id", topic.id).select("id").maybeSingle()
      : await sb.from("learning_topics").insert({ ...row, user_id: user.id }).select("id").maybeSingle();
    if (res.error) return setErr(res.error.message);
    bump(); onSaved((res.data as { id: string } | null)?.id ?? topic?.id); onClose();
  }
  async function remove() {
    if (!topic || !confirm(t("habits.confirmDelete"))) return;
    await supabase().from("learning_topics").delete().eq("id", topic.id); bump(); onSaved(); onClose();
  }
  return (
    <Modal open={open} onClose={onClose} title={topic ? t("learning.editTopic") : t("learning.newTopic")} width="max-w-md">
      <div className="space-y-3.5">
        <div className="flex gap-3">
          <input className="field !w-16 text-center" maxLength={4} value={emoji} placeholder="🎨" onChange={(e) => setEmoji(e.target.value)} />
          <input className="field flex-1" autoFocus value={title} placeholder={t("habits.name")} onChange={(e) => setTitle(e.target.value)} />
        </div>
        <div className="flex gap-2.5">{ACCENTS.map((c) => <button key={c} type="button" aria-label={c} onClick={() => setColor(c)} className={`h-7 w-7 rounded-full ${color === c ? "ring-4 ring-accent/25" : ""}`} style={{ background: c }} />)}</div>
        <div className="flex flex-wrap gap-2">
          {(["learning", "planned", "paused", "done"] as const).map((s) => <button key={s} type="button" className="chip" data-on={status === s} onClick={() => setStatus(s)}>{t(`learning.status.${s}`)}</button>)}
        </div>
        <div className="grid grid-cols-2 gap-3">
          <label className="block text-sm text-muted">{t("learning.goalHours")}
            <input type="number" className="field mt-1" value={goal} onChange={(e) => setGoal(e.target.value)} /></label>
          <label className="block text-sm text-muted">{t("learning.progress")}: {progress}%
            <input type="range" className="slider mt-3 w-full" min={0} max={100} value={progress} style={{ "--p": `${progress}%` } as React.CSSProperties} onChange={(e) => setProgress(Number(e.target.value))} /></label>
        </div>
        <textarea className="field min-h-[64px]" value={desc} placeholder={t("habits.desc")} onChange={(e) => setDesc(e.target.value)} />
        {err && <p className="rounded-xl bg-danger/10 px-3 py-2 text-sm text-danger">{err}</p>}
      </div>
      <div className="mt-5 flex items-center justify-between">
        {topic ? <button className="icon-btn text-danger" onClick={remove} aria-label={t("common.delete")}><Trash2 size={16} /></button> : <span />}
        <div className="flex gap-2"><button className="btn" onClick={onClose}>{t("common.cancel")}</button>
          <button className="btn btn-primary" disabled={!title.trim()} onClick={save}>{topic ? t("common.save") : t("common.create")}</button></div>
      </div>
    </Modal>
  );
}

export function SessionForm({ open, onClose, topics, topicId }: { open: boolean; onClose: () => void; topics: LearningTopic[]; topicId?: string }) {
  const { t } = useT(); const { user } = useAuth(); const { bump } = useUi();
  const [tid, setTid] = useState(""); const [what, setWhat] = useState(""); const [h, setH] = useState("1"); const [m, setM] = useState("0");
  const [date, setDate] = useState(iso(new Date())); const [cat, setCat] = useState<LearningSession["category"]>("practice"); const [err, setErr] = useState<string | null>(null);
  useEffect(() => { if (open) { setErr(null); setTid(topicId ?? topics[0]?.id ?? ""); setWhat(""); setH("1"); setM("30"); setDate(iso(new Date())); setCat("practice"); } }, [open, topicId, topics]);
  async function save() {
    const minutes = (Number(h) || 0) * 60 + (Number(m) || 0);
    if (!user || !tid || minutes <= 0) return;
    const res = await supabase().from("learning_sessions").insert({ user_id: user.id, topic_id: tid, date, minutes, what: what.trim() || null, category: cat });
    if (res.error) return setErr(res.error.message);
    bump(); onClose();
  }
  return (
    <Modal open={open} onClose={onClose} title={t("learning.addSession")} width="max-w-md">
      <div className="space-y-3.5">
        <label className="block text-sm text-muted">{t("learning.topic")}
          <select className="field mt-1" value={tid} onChange={(e) => setTid(e.target.value)}>{topics.map((x) => <option key={x.id} value={x.id}>{x.title} {x.emoji}</option>)}</select></label>
        <label className="block text-sm text-muted">{t("learning.what")}
          <input className="field mt-1" autoFocus value={what} onChange={(e) => setWhat(e.target.value)} /></label>
        <div className="grid grid-cols-3 gap-3">
          <label className="block text-sm text-muted">{t("learning.hours")}<input type="number" min={0} className="field mt-1" value={h} onChange={(e) => setH(e.target.value)} /></label>
          <label className="block text-sm text-muted">{t("learning.min")}<input type="number" min={0} max={59} className="field mt-1" value={m} onChange={(e) => setM(e.target.value)} /></label>
          <label className="block text-sm text-muted">{t("learning.date")}<input type="date" className="field mt-1" value={date} onChange={(e) => setDate(e.target.value)} /></label>
        </div>
        <div className="flex flex-wrap gap-2">{SESSION_CATS.map((c) => <button key={c} type="button" className="chip" data-on={cat === c} onClick={() => setCat(c)}>{t(`learning.cat.${c}`)}</button>)}</div>
        {err && <p className="rounded-xl bg-danger/10 px-3 py-2 text-sm text-danger">{err}</p>}
      </div>
      <div className="mt-5 flex justify-end gap-2"><button className="btn" onClick={onClose}>{t("common.cancel")}</button>
        <button className="btn btn-primary" onClick={save}>{t("learning.saveSession")}</button></div>
    </Modal>
  );
}

export function ResourceForm({ open, onClose, topicId, resource }: { open: boolean; onClose: () => void; topicId: string; resource: LearningResource | null }) {
  const { t } = useT(); const { user } = useAuth(); const { bump } = useUi();
  const [type, setType] = useState<LearningResource["type"]>("course"); const [title, setTitle] = useState(""); const [url, setUrl] = useState("");
  const [status, setStatus] = useState<LearningResource["status"]>("todo"); const [progress, setProgress] = useState(0); const [err, setErr] = useState<string | null>(null);
  useEffect(() => { if (open) { setErr(null); setType(resource?.type ?? "course"); setTitle(resource?.title ?? ""); setUrl(resource?.url ?? ""); setStatus(resource?.status ?? "todo"); setProgress(resource?.progress ?? 0); } }, [open, resource]);
  async function save() {
    if (!user || !title.trim()) return;
    const row = { type, title: title.trim(), url: url.trim() || null, status, progress: status === "done" ? 100 : progress };
    const sb = supabase();
    const res = resource ? await sb.from("learning_resources").update(row).eq("id", resource.id) : await sb.from("learning_resources").insert({ ...row, user_id: user.id, topic_id: topicId });
    if (res.error) return setErr(res.error.message);
    bump(); onClose();
  }
  async function remove() { if (!resource) return; await supabase().from("learning_resources").delete().eq("id", resource.id); bump(); onClose(); }
  return (
    <Modal open={open} onClose={onClose} title={resource ? t("learning.editRes") : t("learning.addRes")} width="max-w-md">
      <div className="space-y-3.5">
        <div className="flex flex-wrap gap-2">{RES_TYPES.map((x) => <button key={x} type="button" className="chip" data-on={type === x} onClick={() => setType(x)}>{t(`learning.type.${x}`)}</button>)}</div>
        <input className="field" autoFocus value={title} placeholder={t("habits.name")} onChange={(e) => setTitle(e.target.value)} />
        <input className="field" value={url} placeholder="https://…" onChange={(e) => setUrl(e.target.value)} />
        <div className="flex flex-wrap gap-2">{(["todo", "doing", "done"] as const).map((s) => <button key={s} type="button" className="chip" data-on={status === s} onClick={() => setStatus(s)}>{t(`learning.res.${s}`)}</button>)}</div>
        {status === "doing" && <label className="block text-sm text-muted">{t("learning.progress")}: {progress}%
          <input type="range" className="slider mt-2 w-full" min={0} max={100} value={progress} style={{ "--p": `${progress}%` } as React.CSSProperties} onChange={(e) => setProgress(Number(e.target.value))} /></label>}
        {err && <p className="rounded-xl bg-danger/10 px-3 py-2 text-sm text-danger">{err}</p>}
      </div>
      <div className="mt-5 flex items-center justify-between">
        {resource ? <button className="icon-btn text-danger" onClick={remove} aria-label={t("common.delete")}><Trash2 size={16} /></button> : <span />}
        <div className="flex gap-2"><button className="btn" onClick={onClose}>{t("common.cancel")}</button>
          <button className="btn btn-primary" disabled={!title.trim()} onClick={save}>{resource ? t("common.save") : t("common.add")}</button></div>
      </div>
    </Modal>
  );
}
