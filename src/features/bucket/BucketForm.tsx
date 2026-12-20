"use client";

import { useEffect, useRef, useState } from "react";
import { ImagePlus, Trash2 } from "lucide-react";
import { Modal } from "@/components/ui";
import { useAuth, useT, useUi } from "@/providers";
import { supabase } from "@/lib/supabase/client";
import { uploadImage, useImageUrl } from "@/lib/images";
import { iso } from "@/lib/dates";
import { ACCENTS } from "@/lib/colors";
import type { BucketCategory, BucketItem, BucketStatus } from "@/lib/types";

export const STATUS_BY_KIND: Record<"bucket" | "wish", BucketStatus[]> = {
  bucket: ["dream", "planned", "in_progress", "done"],
  wish: ["wanted", "saving", "buy_now", "planned", "done"],
};

export function BucketForm({ open, onClose, item, kind, categories, preset }: {
  preset?: { title: string; cat: string };
  open: boolean; onClose: () => void; item: BucketItem | null; kind: "bucket" | "wish"; categories: BucketCategory[];
}) {
  const { t } = useT();
  const { user } = useAuth();
  const { bump } = useUi();
  const fileRef = useRef<HTMLInputElement>(null);
  const [k, setK] = useState<"bucket" | "wish">(kind);
  const [title, setTitle] = useState("");
  const [desc, setDesc] = useState("");
  const [cat, setCat] = useState("");
  const [status, setStatus] = useState<BucketStatus>("wanted");
  const [priority, setPriority] = useState(2);
  const [price, setPrice] = useState("");
  const [url, setUrl] = useState("");
  const [target, setTarget] = useState("");
  const [image, setImage] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const preview = useImageUrl(image);

  useEffect(() => {
    if (!open) return;
    const kk = item?.kind ?? kind;
    setErr(null); setK(kk);
    setTitle(item?.title ?? preset?.title ?? ""); setDesc(item?.description ?? "");
    setCat(item ? categories.find((c) => c.id === item.category_id)?.name ?? "" : preset?.cat ?? "");
    setStatus(item?.status ?? STATUS_BY_KIND[kk][0]); setPriority(item?.priority ?? 2);
    setPrice(item?.price != null ? String(item.price) : ""); setUrl(item?.url ?? "");
    setTarget(item?.target_date ?? ""); setImage(item?.image_url ?? null);
  }, [open, item, kind, categories, preset]);

  function switchKind(nk: "bucket" | "wish") {
    setK(nk);
    if (!STATUS_BY_KIND[nk].includes(status)) setStatus(STATUS_BY_KIND[nk][0]);
  }

  async function save() {
    if (!user || !title.trim()) return;
    const sb = supabase();
    let category_id: string | null = null;
    const name = cat.trim();
    if (name) {
      const found = categories.find((c) => c.name.toLowerCase() === name.toLowerCase());
      if (found) category_id = found.id;
      else {
        const r = await sb.from("bucket_categories").insert({ user_id: user.id, name, color: ACCENTS[categories.length % ACCENTS.length], position: categories.length }).select("id").maybeSingle();
        if (r.error) return setErr(r.error.message);
        category_id = (r.data as { id: string } | null)?.id ?? null;
      }
    }
    const row = {
      kind: k, title: title.trim(), description: desc.trim() || null, category_id, status, priority,
      price: k === "wish" && price ? Math.max(0, Number(price)) : null, currency: "UAH", url: url.trim() || null,
      target_date: target || null, image_url: image,
      done_at: status === "done" ? item?.done_at ?? iso(new Date()) : null,
    };
    const res = item ? await sb.from("bucket_items").update(row).eq("id", item.id) : await sb.from("bucket_items").insert({ ...row, user_id: user.id });
    if (res.error) return setErr(res.error.message);
    bump(); onClose();
  }
  async function remove() {
    if (!item || !confirm(t("habits.confirmDelete"))) return;
    await supabase().from("bucket_items").delete().eq("id", item.id);
    bump(); onClose();
  }
  async function pick(f?: File | null) {
    if (!f || !user) return;
    try { setImage(await uploadImage(f, user.id, "bucket")); } catch (e) { setErr(e instanceof Error ? e.message : String(e)); }
  }

  return (
    <Modal open={open} onClose={onClose} title={item ? t("bucket.edit") : t("bucket.new")} width="max-w-lg">
      <div className="max-h-[72vh] space-y-3.5 overflow-y-auto pr-1 scroll-soft">
        <div className="segmented w-full">
          <button className="flex-1" data-on={k === "bucket"} onClick={() => switchKind("bucket")}>{t("bucket.tab.bucket")}</button>
          <button className="flex-1" data-on={k === "wish"} onClick={() => switchKind("wish")}>{t("bucket.tab.wish")}</button>
        </div>
        <div className="grid grid-cols-[1fr_auto] gap-3">
          <input className="field" autoFocus value={title} placeholder={t("habits.name")} onChange={(e) => setTitle(e.target.value)} />
          {k === "wish" && <input type="number" min={0} className="field !w-28" value={price} placeholder="₴" onChange={(e) => setPrice(e.target.value)} />}
        </div>
        <label className="block text-sm text-muted">{t("projects.category")}
          <input className="field mt-1" list="bk-cats" value={cat} onChange={(e) => setCat(e.target.value)} />
          <datalist id="bk-cats">{categories.map((c) => <option key={c.id} value={c.name} />)}</datalist></label>
        <div className="flex flex-wrap gap-2">
          {STATUS_BY_KIND[k].map((s) => <button key={s} type="button" className="chip" data-on={status === s} onClick={() => setStatus(s)}>{t(`bucket.status.${s}`)}</button>)}
        </div>
        <div className="grid grid-cols-2 gap-3">
          <label className="block text-sm text-muted">{t("bucket.priority")}
            <select className="field mt-1" value={priority} onChange={(e) => setPriority(Number(e.target.value))}>
              <option value={1}>{t("bucket.p1")}</option><option value={2}>{t("bucket.p2")}</option><option value={3}>{t("bucket.p3")}</option>
            </select></label>
          <label className="block text-sm text-muted">{t("bucket.target")}
            <input type="date" className="field mt-1" value={target} onChange={(e) => setTarget(e.target.value)} /></label>
        </div>
        <label className="block text-sm text-muted">{t("bucket.url")}
          <input className="field mt-1" placeholder="https://…" value={url} onChange={(e) => setUrl(e.target.value)} /></label>
        <div>
          <button type="button" onClick={() => fileRef.current?.click()} className="grid h-[92px] w-full place-items-center overflow-hidden rounded-2xl border border-dashed border-line text-muted hover:border-accent">
            {preview
              // eslint-disable-next-line @next/next/no-img-element
              ? <img src={preview} alt="" className="h-full w-full object-cover" /> : <span className="flex items-center gap-2 text-sm"><ImagePlus size={18} /> {t("bucket.photo")}</span>}
          </button>
          <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => pick(e.target.files?.[0])} />
          {image && <button type="button" className="mt-1.5 text-xs text-muted hover:text-danger" onClick={() => setImage(null)}>{t("habits.removeCover")}</button>}
        </div>
        <label className="block text-sm text-muted">{t("habits.desc")}
          <textarea className="field mt-1 min-h-[64px]" value={desc} onChange={(e) => setDesc(e.target.value)} /></label>
        {err && <p className="rounded-xl bg-danger/10 px-3 py-2 text-sm text-danger">{err}</p>}
      </div>
      <div className="mt-5 flex items-center justify-between">
        {item ? <button className="icon-btn text-danger" onClick={remove} aria-label={t("common.delete")}><Trash2 size={16} /></button> : <span />}
        <div className="flex gap-2">
          <button className="btn" onClick={onClose}>{t("common.cancel")}</button>
          <button className="btn btn-primary" disabled={!title.trim()} onClick={save}>{item ? t("common.save") : t("common.add")}</button>
        </div>
      </div>
    </Modal>
  );
}
