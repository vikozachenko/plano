"use client";

import { useEffect, useRef, useState } from "react";
import { ImagePlus, Trash2 } from "lucide-react";
import clsx from "clsx";
import { Modal } from "@/components/ui";
import { useAuth, useT, useUi } from "@/providers";
import { supabase } from "@/lib/supabase/client";
import { uploadImage, useImageUrl } from "@/lib/images";
import { iso } from "@/lib/dates";
import { ACCENTS } from "@/lib/colors";
import type { Book } from "@/lib/types";

const STATUSES = ["want", "reading", "finished"] as const;
const SPINES = [...ACCENTS, "#8bd17c", "#f2c14e", "#6f7bf7"];

export function BookForm({ open, onClose, book, defaultStatus }: {
  open: boolean; onClose: () => void; book: Book | null; defaultStatus: Book["status"];
}) {
  const { t } = useT();
  const { user } = useAuth();
  const { bump } = useUi();
  const fileRef = useRef<HTMLInputElement>(null);
  const [title, setTitle] = useState("");
  const [author, setAuthor] = useState("");
  const [status, setStatus] = useState<Book["status"]>("want");
  const [pages, setPages] = useState("");
  const [cur, setCur] = useState("0");
  const [rating, setRating] = useState("");
  const [color, setColor] = useState(ACCENTS[1]);
  const [cover, setCover] = useState<string | null>(null);
  const [summary, setSummary] = useState("");
  const [goal, setGoal] = useState("");
  const [genre, setGenre] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const preview = useImageUrl(cover);

  useEffect(() => {
    if (!open) return;
    setErr(null);
    setTitle(book?.title ?? ""); setAuthor(book?.author ?? ""); setStatus(book?.status ?? defaultStatus);
    setPages(book?.pages ? String(book.pages) : ""); setCur(String(book?.current_page ?? 0));
    setRating(book?.rating != null ? String(book.rating) : ""); setColor(book?.spine_color ?? ACCENTS[Math.floor(Math.random() * ACCENTS.length)]);
    setCover(book?.cover_url ?? null); setSummary(book?.summary ?? ""); setGoal(book?.target_finish_on ?? ""); setGenre(book?.genre ?? "");
  }, [open, book, defaultStatus]);

  async function save() {
    if (!user || !title.trim()) return;
    const today = iso(new Date());
    const total = pages && Number(pages) > 0 ? Math.floor(Number(pages)) : null;
    const curNum = Math.max(0, Math.floor(Number(cur) || 0));
    const curPage = total ? Math.min(curNum, total) : curNum;
    // reaching the last page finishes a book that was being read
    const st = status === "reading" && total && curPage >= total ? "finished" : status;
    const row = {
      title: title.trim(), author: author.trim() || null, status: st, pages: total,
      current_page: st === "finished" && total ? total : curPage,
      rating: rating ? Math.min(5, Math.max(0, Number(rating))) : null, spine_color: color, cover_url: cover,
      summary: summary.trim() || null, target_finish_on: goal || null, genre: genre.trim() || null,
      started_on: st === "want" ? null : book?.started_on ?? today,
      finished_on: st === "finished" ? book?.finished_on ?? today : null,
    };
    const sb = supabase();
    const res = book ? await sb.from("books").update(row).eq("id", book.id) : await sb.from("books").insert({ ...row, user_id: user.id });
    if (res.error) return setErr(res.error.message);
    bump(); onClose();
  }
  async function remove() {
    if (!book || !confirm(t("habits.confirmDelete"))) return;
    await supabase().from("books").delete().eq("id", book.id);
    bump(); onClose();
  }
  async function pick(f?: File | null) {
    if (!f || !user) return;
    try { setCover(await uploadImage(f, user.id, "books")); } catch (e) { setErr(e instanceof Error ? e.message : String(e)); }
  }

  return (
    <Modal open={open} onClose={onClose} title={book ? t("library.edit") : t("library.add")} width="max-w-lg">
      <div className="max-h-[72vh] space-y-3.5 overflow-y-auto pr-1 scroll-soft">
        <input className="field" autoFocus value={title} placeholder={t("library.title")} onChange={(e) => setTitle(e.target.value)} />
        <input className="field" value={author} placeholder={t("library.author")} onChange={(e) => setAuthor(e.target.value)} />
        <div className="segmented w-full">
          {STATUSES.map((s) => <button key={s} className="flex-1" data-on={status === s} onClick={() => setStatus(s)}>{t(`library.status.${s}`)}</button>)}
        </div>
        <div className="grid grid-cols-3 gap-3">
          <label className="block text-sm text-muted">{t("library.pages")}
            <input type="number" min={1} className="field mt-1" value={pages} onChange={(e) => setPages(e.target.value)} /></label>
          <label className="block text-sm text-muted">{t("library.current")}
            <input type="number" min={0} className="field mt-1" value={cur} disabled={status === "want"} onChange={(e) => setCur(e.target.value)} /></label>
          <label className="block text-sm text-muted">{t("library.rating")}
            <input type="number" step="0.1" min="0" max="5" className="field mt-1" value={rating} onChange={(e) => setRating(e.target.value)} /></label>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <label className="block text-sm text-muted">{t("library.goalDate")}
            <input type="date" className="field mt-1" value={goal} onChange={(e) => setGoal(e.target.value)} /></label>
          <label className="block text-sm text-muted">{t("library.genre")}
            <input className="field mt-1" value={genre} onChange={(e) => setGenre(e.target.value)} /></label>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-sm text-muted">{t("library.spine")}</span>
          <div className="flex flex-wrap gap-2.5">
            {SPINES.map((c) => <button key={c} type="button" aria-label={c} onClick={() => setColor(c)} className={clsx("h-7 w-7 rounded-full", color === c && "ring-4 ring-accent/25")} style={{ background: c }} />)}
          </div>
        </div>
        <div>
          <button type="button" onClick={() => fileRef.current?.click()} className="grid h-[80px] w-full place-items-center overflow-hidden rounded-2xl border border-dashed border-line text-muted hover:border-accent">
            {preview
              // eslint-disable-next-line @next/next/no-img-element
              ? <img src={preview} alt="" className="h-full w-full object-cover" /> : <span className="flex items-center gap-2 text-sm"><ImagePlus size={18} /> {t("library.cover")}</span>}
          </button>
          <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => pick(e.target.files?.[0])} />
          {cover && <button type="button" className="mt-1.5 text-xs text-muted hover:text-danger" onClick={() => setCover(null)}>{t("habits.removeCover")}</button>}
        </div>
        <textarea className="field min-h-[64px]" value={summary} placeholder={t("habits.desc")} onChange={(e) => setSummary(e.target.value)} />
        {err && <p className="rounded-xl bg-danger/10 px-3 py-2 text-sm text-danger">{err}</p>}
      </div>
      <div className="mt-5 flex items-center justify-between">
        {book ? <button className="icon-btn text-danger" onClick={remove} aria-label={t("common.delete")}><Trash2 size={16} /></button> : <span />}
        <div className="flex gap-2">
          <button className="btn" onClick={onClose}>{t("common.cancel")}</button>
          <button className="btn btn-primary" disabled={!title.trim()} onClick={save}>{book ? t("common.save") : t("library.toShelf")}</button>
        </div>
      </div>
    </Modal>
  );
}
