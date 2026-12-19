"use client";

import { useEffect, useRef, useState } from "react";
import { ImagePlus, Trash2 } from "lucide-react";
import clsx from "clsx";
import { Modal } from "@/components/ui";
import { useAuth, useT, useUi } from "@/providers";
import { supabase } from "@/lib/supabase/client";
import { uploadImage, useImageUrl } from "@/lib/images";
import { ACCENTS } from "@/lib/colors";
import type { Project } from "@/lib/types";

const STATUSES = ["idea", "active", "paused", "done", "archived"] as const;

export function ProjectForm({ open, onClose, project, categories, onSaved }: {
  open: boolean; onClose: () => void; project: Project | null; categories: string[]; onSaved: (id?: string) => void;
}) {
  const { t } = useT();
  const { user } = useAuth();
  const { bump } = useUi();
  const fileRef = useRef<HTMLInputElement>(null);
  const [title, setTitle] = useState("");
  const [desc, setDesc] = useState("");
  const [emoji, setEmoji] = useState("");
  const [category, setCategory] = useState("");
  const [status, setStatus] = useState<Project["status"]>("active");
  const [color, setColor] = useState(ACCENTS[1]);
  const [cover, setCover] = useState<string | null>(null);
  const [deadline, setDeadline] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const preview = useImageUrl(cover);

  useEffect(() => {
    if (!open) return;
    setErr(null);
    setTitle(project?.title ?? ""); setDesc(project?.description ?? ""); setEmoji(project?.emoji ?? "");
    setCategory(project?.category ?? ""); setStatus(project?.status ?? "active"); setColor(project?.color ?? ACCENTS[1]);
    setCover(project?.cover_url ?? null); setDeadline(project?.deadline ?? "");
  }, [open, project]);

  async function save() {
    if (!user || !title.trim()) return;
    const row = {
      title: title.trim(), description: desc.trim() || null, emoji: emoji.trim() || null, category: category.trim() || null,
      status, color, cover_url: cover, deadline: deadline || null,
    };
    const sb = supabase();
    const res = project
      ? await sb.from("projects").update(row).eq("id", project.id).select("id").maybeSingle()
      : await sb.from("projects").insert({ ...row, user_id: user.id }).select("id").maybeSingle();
    if (res.error) return setErr(res.error.message);
    bump();
    onSaved((res.data as { id: string } | null)?.id ?? project?.id);
    onClose();
  }
  async function remove() {
    if (!project || !confirm(t("habits.confirmDelete"))) return;
    await supabase().from("projects").delete().eq("id", project.id);
    bump(); onSaved(); onClose();
  }
  async function pick(f?: File | null) {
    if (!f || !user) return;
    try { setCover(await uploadImage(f, user.id, "projects")); } catch (e) { setErr(e instanceof Error ? e.message : String(e)); }
  }

  return (
    <Modal open={open} onClose={onClose} title={project ? t("projects.edit") : t("projects.new")} width="max-w-lg">
      <div className="max-h-[72vh] space-y-3.5 overflow-y-auto pr-1 scroll-soft">
        <label className="block text-sm text-muted">{t("habits.name")}
          <input className="field mt-1" autoFocus value={title} onChange={(e) => setTitle(e.target.value)} /></label>
        <div>
          <div className="mb-1.5 text-sm text-muted">{t("projects.cover")}</div>
          <button type="button" onClick={() => fileRef.current?.click()} className="relative grid h-[96px] w-full place-items-center overflow-hidden rounded-2xl border border-dashed border-line text-muted hover:border-accent"
            style={!preview ? { background: `linear-gradient(135deg, ${color}44, ${color}11)` } : undefined}>
            {preview
              // eslint-disable-next-line @next/next/no-img-element
              ? <img src={preview} alt="" className="h-full w-full object-cover" /> : <ImagePlus size={22} />}
          </button>
          <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => pick(e.target.files?.[0])} />
          {cover && <button type="button" className="mt-1.5 text-xs text-muted hover:text-danger" onClick={() => setCover(null)}>{t("habits.removeCover")}</button>}
        </div>
        <div className="grid grid-cols-2 gap-3">
          <label className="block text-sm text-muted">{t("projects.category")}
            <input className="field mt-1" list="proj-cats" value={category} onChange={(e) => setCategory(e.target.value)} />
            <datalist id="proj-cats">{categories.map((c) => <option key={c} value={c} />)}</datalist></label>
          <label className="block text-sm text-muted">{t("projects.deadline")}
            <input type="date" className="field mt-1" value={deadline} onChange={(e) => setDeadline(e.target.value)} /></label>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <input className="field !w-16 text-center" maxLength={4} value={emoji} placeholder="🎨" onChange={(e) => setEmoji(e.target.value)} />
          <div className="flex gap-2.5">
            {ACCENTS.map((c) => <button key={c} type="button" aria-label={c} onClick={() => setColor(c)} className={clsx("h-7 w-7 rounded-full", color === c && "ring-4 ring-accent/25 ring-offset-2 ring-offset-transparent")} style={{ background: c }} />)}
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {STATUSES.map((s) => <button key={s} type="button" className="chip" data-on={status === s} onClick={() => setStatus(s)}>{t(`projects.status.${s}`)}</button>)}
        </div>
        <label className="block text-sm text-muted">{t("habits.desc")}
          <textarea className="field mt-1 min-h-[72px]" value={desc} onChange={(e) => setDesc(e.target.value)} /></label>
        {err && <p className="rounded-xl bg-danger/10 px-3 py-2 text-sm text-danger">{err}</p>}
      </div>
      <div className="mt-5 flex items-center justify-between">
        {project ? <button className="icon-btn text-danger" onClick={remove} aria-label={t("common.delete")}><Trash2 size={16} /></button> : <span />}
        <div className="flex gap-2">
          <button className="btn" onClick={onClose}>{t("common.cancel")}</button>
          <button className="btn btn-primary" disabled={!title.trim()} onClick={save}>{project ? t("common.save") : t("common.create")}</button>
        </div>
      </div>
    </Modal>
  );
}
