"use client";

import { useMemo, useState } from "react";
import { Check, LayoutGrid, List, Plus } from "lucide-react";
import clsx from "clsx";
import { Empty } from "@/components/ui";
import { useT, useUi } from "@/providers";
import { supabase } from "@/lib/supabase/client";
import { unwrap, useLoad } from "@/lib/hooks";
import { useImageUrl } from "@/lib/images";
import { iso } from "@/lib/dates";
import type { BucketCategory, BucketItem } from "@/lib/types";
import { BucketForm } from "@/features/bucket/BucketForm";

const SORTS = ["new", "price", "priority"] as const;

function ItemCard({ item, cat, list, onOpen, onToggle }: {
  item: BucketItem; cat?: BucketCategory; list: boolean; onOpen: () => void; onToggle: () => void;
}) {
  const { t } = useT();
  const img = useImageUrl(item.image_url);
  const c = cat?.color ?? "#b885ff";
  const done = item.status === "done";
  return (
    <article onClick={onOpen} className={clsx("glass group cursor-pointer overflow-hidden transition hover:-translate-y-0.5", list && "flex items-center gap-4 p-3")}>
      <div className={clsx("relative shrink-0 overflow-hidden", list ? "h-16 w-24 rounded-xl" : "h-[190px]")}
        style={{ background: `radial-gradient(circle at 30% 25%, ${c}66, transparent 62%), linear-gradient(135deg, ${c}33, #ffffff00)` }}>
        {img
          // eslint-disable-next-line @next/next/no-img-element
          ? <img src={img} alt="" data-zoom decoding="async" className={clsx("h-full w-full object-cover", done && "opacity-70")} />
          : <span className={clsx("absolute inset-0 grid place-items-center", list ? "text-2xl" : "text-5xl")}>{cat?.emoji ?? (item.kind === "wish" ? "🛍️" : "✨")}</span>}
        <button aria-label="done" onClick={(e) => { e.stopPropagation(); onToggle(); }}
          className={clsx("absolute left-2.5 top-2.5 grid h-7 w-7 place-items-center rounded-full border backdrop-blur", done ? "border-transparent bg-accent text-white" : "border-white/70 bg-white/60 text-transparent group-hover:text-accent/60")}>
          <Check size={15} strokeWidth={3} />
        </button>
      </div>
      <div className={clsx(list ? "flex flex-1 flex-wrap items-center gap-x-4 gap-y-1" : "p-4")}>
        <h3 className={clsx("text-[16px] font-semibold leading-snug", done && "text-muted line-through", list && "min-w-[180px] flex-1")}>{item.title}</h3>
        <div className={clsx("flex items-center gap-2", !list && "mt-2")}>
          {cat && <span className="chip !px-2.5 !py-0.5 text-xs" style={{ background: `${c}26`, color: c }}>{cat.name}</span>}
        </div>
        <div className={clsx("flex items-center justify-between gap-2", !list && "mt-2")}>
          <span className="chip !px-2.5 !py-0.5 text-xs">{t(`bucket.status.${item.status}`)}</span>
          {item.price != null && <span className="rounded-lg bg-white/70 px-2.5 py-1 text-sm font-semibold shadow-sm">₴{item.price.toLocaleString("en-US")}</span>}
        </div>
      </div>
    </article>
  );
}

export default function BucketPage() {
  const { t } = useT();
  const { bump } = useUi();
  const [kind, setKind] = useState<"bucket" | "wish">("wish");
  const [cat, setCat] = useState("all");
  const [sort, setSort] = useState<(typeof SORTS)[number]>("new");
  const [view, setView] = useState<"grid" | "list">("grid");
  const [form, setForm] = useState<{ open: boolean; item: BucketItem | null }>({ open: false, item: null });
  const [qTitle, setQTitle] = useState("");
  const [qCat, setQCat] = useState("");
  const [preset, setPreset] = useState<{ title: string; cat: string } | undefined>();

  const { data, loading } = useLoad(async () => {
    const sb = supabase();
    const items = unwrap(await sb.from("bucket_items").select("*").order("created_at", { ascending: false })) as BucketItem[];
    const cats = unwrap(await sb.from("bucket_categories").select("*").order("position")) as BucketCategory[];
    return { items, cats };
  }, [], { items: [] as BucketItem[], cats: [] as BucketCategory[] });

  const ofKind = data.items.filter((i) => i.kind === kind);
  const counts = useMemo(() => {
    const m = new Map<string, number>();
    ofKind.forEach((i) => i.category_id && m.set(i.category_id, (m.get(i.category_id) ?? 0) + 1));
    return m;
  }, [ofKind]);
  const shown = ofKind
    .filter((i) => cat === "all" || i.category_id === cat)
    .sort((a, b) => sort === "price" ? (b.price ?? 0) - (a.price ?? 0) : sort === "priority" ? b.priority - a.priority : 0);
  const catOf = (id: string | null) => data.cats.find((c) => c.id === id);

  async function toggle(i: BucketItem) {
    const done = i.status === "done";
    await supabase().from("bucket_items").update({ status: done ? (i.kind === "wish" ? "wanted" : "dream") : "done", done_at: done ? null : iso(new Date()) }).eq("id", i.id);
    bump();
  }
  async function quickAdd() {
    const title = qTitle.trim();
    if (!title) return;
    setPreset({ title, cat: qCat });
    setForm({ open: true, item: null });
    setQTitle("");
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="segmented">
            <button data-on={kind === "bucket"} onClick={() => { setKind("bucket"); setCat("all"); }}>{t("bucket.tab.bucket")}</button>
            <button data-on={kind === "wish"} onClick={() => { setKind("wish"); setCat("all"); }}>{t("bucket.tab.wish")}</button>
          </div>
          <span className="chip">{ofKind.length}</span>
        </div>
        <div className="flex items-center gap-2">
          <select className="field !w-auto !py-2" value={sort} onChange={(e) => setSort(e.target.value as typeof sort)}>
            {SORTS.map((s) => <option key={s} value={s}>{t("bucket.sort")}: {t(`bucket.sort.${s}`)}</option>)}
          </select>
          <div className="segmented">
            <button data-on={view === "list"} onClick={() => setView("list")} aria-label="list"><List size={15} /></button>
            <button data-on={view === "grid"} onClick={() => setView("grid")} aria-label="grid"><LayoutGrid size={15} /></button>
          </div>
        </div>
      </div>

      <div className="scroll-soft flex gap-2 overflow-x-auto">
        <button className="chip whitespace-nowrap" data-on={cat === "all"} onClick={() => setCat("all")}>{t("projects.all")} ({ofKind.length})</button>
        {data.cats.filter((c) => counts.has(c.id)).map((c) => (
          <button key={c.id} className="chip whitespace-nowrap" data-on={cat === c.id} onClick={() => setCat(c.id)}>{c.name} ({counts.get(c.id)})</button>
        ))}
      </div>

      <div className="glass flex flex-wrap items-center gap-3 px-4 py-3">
        <span className="font-semibold">💡 {t("bucket.quick")}:</span>
        <input className="min-w-[200px] flex-1 bg-transparent outline-none" value={qTitle} placeholder={t("bucket.quickPh")} onChange={(e) => setQTitle(e.target.value)} onKeyDown={(e) => e.key === "Enter" && quickAdd()} />
        <select className="field !w-auto !py-2" value={qCat} onChange={(e) => setQCat(e.target.value)}>
          <option value="">{t("projects.category")}</option>
          {data.cats.map((c) => <option key={c.id} value={c.name}>{c.name}</option>)}
        </select>
        <button className="btn" onClick={() => (qTitle.trim() ? quickAdd() : (setPreset(undefined), setForm({ open: true, item: null })))}><Plus size={15} /> {t("bucket.addToList")}</button>
      </div>

      {!loading && shown.length === 0 ? <Empty>{t("bucket.empty")}</Empty> : (
        <div className={clsx("grid gap-5", view === "grid" ? "sm:grid-cols-2 xl:grid-cols-4" : "grid-cols-1")}>
          {shown.map((i) => <ItemCard key={i.id} item={i} cat={catOf(i.category_id)} list={view === "list"} onOpen={() => setForm({ open: true, item: i })} onToggle={() => toggle(i)} />)}
        </div>
      )}
      <BucketForm open={form.open} item={form.item} kind={form.item?.kind ?? kind} categories={data.cats} preset={preset}
        onClose={() => { setForm({ open: false, item: null }); setPreset(undefined); }} />
    </div>
  );
}
