"use client";

import { useMemo, useState } from "react";
import { Check, ExternalLink, Headphones, Pencil, Play, Plus, Search, Star, Trash2 } from "lucide-react";
import clsx from "clsx";
import { Card, Empty, Modal } from "@/components/ui";
import { useAuth, useT, useUi } from "@/providers";
import { supabase } from "@/lib/supabase/client";
import { unwrap, useLoad } from "@/lib/hooks";
import type { MediaItem } from "@/lib/types";
import { parseMedia, platformMeta, type Kind } from "@/features/media/parse";
import { Embed } from "@/features/media/Embed";
import { usePlayer } from "@/features/media/player";
import type { Key } from "@/i18n/dict";

const KINDS: Kind[] = ["video", "audio", "social", "link"];

function Thumb({ it }: { it: MediaItem }) {
  const m = platformMeta(it.platform ?? "link");
  return (
    <div className="relative aspect-video w-full overflow-hidden rounded-2xl" style={{ background: `linear-gradient(135deg, ${m.color}55, ${m.color}18)` }}>
      {it.thumb ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={it.thumb} alt="" loading="lazy" referrerPolicy="no-referrer" className="h-full w-full object-cover" />
      ) : (
        <div className="grid h-full place-items-center text-5xl">{m.emoji}</div>
      )}
      <span className="absolute left-2 top-2 rounded-full bg-white/85 px-2.5 py-0.5 text-xs font-semibold text-[#3a3556] keep-light">{m.emoji} {m.label}</span>
    </div>
  );
}

export default function MediaPage() {
  const { t } = useT();
  const { user } = useAuth();
  const { bump } = useUi();
  const player = usePlayer();
  const [url, setUrl] = useState("");
  const [coll, setColl] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const [kind, setKind] = useState<Kind | "all">("all");
  const [collF, setCollF] = useState<string | null>(null);
  const [favOnly, setFavOnly] = useState(false);
  const [unseen, setUnseen] = useState(false);
  const [watch, setWatch] = useState<MediaItem | null>(null);
  const [edit, setEdit] = useState<MediaItem | null>(null);

  const { data: items, setData, loading } = useLoad(async () => unwrap(await supabase().from("media_items").select("*").order("created_at", { ascending: false })) as MediaItem[], [], [] as MediaItem[]);

  const collections = useMemo(() => Array.from(new Set(items.map((i) => i.collection).filter(Boolean) as string[])), [items]);
  const shown = items.filter((i) =>
    (kind === "all" || i.kind === kind) && (!collF || i.collection === collF) && (!favOnly || i.favorite) && (!unseen || !i.seen) &&
    (!q.trim() || `${i.title ?? ""} ${i.author ?? ""} ${i.collection ?? ""} ${i.note ?? ""} ${i.url}`.toLowerCase().includes(q.trim().toLowerCase())));

  const lines = url.split(/\s+/).filter(Boolean);
  const detected = lines.length === 1 ? parseMedia(lines[0]) : null;

  async function addAll() {
    if (!user || lines.length === 0) return;
    setBusy(true); setErr(null);
    try {
      for (const line of lines) {
        const p = parseMedia(line);
        if (!p) continue;
        let title: string | null = null, author: string | null = null, thumb = p.thumb ?? null;
        try {
          const r = await fetch(`/api/oembed?url=${encodeURIComponent(p.url)}`);
          const j = (await r.json()) as { title: string | null; author: string | null; thumbnail: string | null };
          title = j.title; author = j.author; thumb = thumb ?? j.thumbnail;
        } catch { /* title stays empty: she can rename it */ }
        const res = await supabase().from("media_items").insert({
          user_id: user.id, url: p.url, platform: p.platform, kind: p.kind,
          title: title ?? (p.what === "playlist" ? `${p.label} playlist` : `${p.label}`), author, thumb, collection: coll.trim() || null,
        });
        if (res.error) throw new Error(res.error.message);
      }
      setUrl(""); bump();
    } catch (e) { setErr(e instanceof Error ? e.message : String(e)); } finally { setBusy(false); }
  }

  async function patch(it: MediaItem, p: Partial<MediaItem>) {
    setData((a) => a.map((x) => (x.id === it.id ? { ...x, ...p } : x)));
    await supabase().from("media_items").update(p).eq("id", it.id);
  }
  async function remove(it: MediaItem) {
    if (!confirm(t("habits.confirmDelete"))) return;
    await supabase().from("media_items").delete().eq("id", it.id);
    bump();
  }
  function open(it: MediaItem) { setWatch(it); if (!it.seen) patch(it, { seen: true }); }

  const wp = watch ? parseMedia(watch.url) : null;

  return (
    <div className="space-y-5">
      <Card title={<span>🐷 {t("media.title")}</span>}
        action={<span className="text-sm text-muted">{t("media.count", { n: items.length })}</span>}>
        <div className="flex flex-col gap-2.5 md:flex-row">
          <textarea className="field min-h-[72px] flex-1 resize-y md:min-h-[48px]" rows={2} value={url} placeholder={t("media.paste")} onChange={(e) => setUrl(e.target.value)} />
          <input className="field md:w-[260px]" list="coll" value={coll} placeholder={t("media.collection")} onChange={(e) => setColl(e.target.value)} />
          <datalist id="coll">{collections.map((c) => <option key={c} value={c} />)}</datalist>
          <button className="btn btn-primary" disabled={busy || lines.length === 0} onClick={addAll}><Plus size={16} /> {t("media.add")}</button>
        </div>
        <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-muted">
          {detected ? <span className="chip !py-1 text-sm" data-on>{detected.emoji} {t("media.detected")}: {detected.platform === "link" ? t("media.plain") : detected.label}{detected.what === "playlist" ? " · playlist" : ""}</span>
            : lines.length > 1 ? <span>{lines.length} ×</span> : <span>{t("media.pasteHint")}</span>}
        </div>
        {err && <p className="mt-2 rounded-xl bg-danger/10 px-3 py-2 text-sm text-danger">{err}{/media_items|relation|schema/i.test(err) ? ` — ${t("media.migrationHint")}` : ""}</p>}
      </Card>

      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-[200px] flex-1 md:max-w-xs">
          <Search size={15} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
          <input className="field !pl-10" value={q} placeholder={t("media.search")} onChange={(e) => setQ(e.target.value)} />
        </div>
        <div className="segmented max-w-full overflow-x-auto scroll-soft">
          <button data-on={kind === "all"} onClick={() => setKind("all")}>{t("media.all")}</button>
          {KINDS.map((k) => <button key={k} data-on={kind === k} onClick={() => setKind(k)}>{t(`media.k.${k}` as Key)}</button>)}
        </div>
        <button className="chip" data-on={favOnly} onClick={() => setFavOnly((v) => !v)}><Star size={13} /> {t("media.fav")}</button>
        <button className="chip" data-on={unseen} onClick={() => setUnseen((v) => !v)}>{t("media.unseen")}</button>
        {collections.map((c) => <button key={c} className="chip" data-on={collF === c} onClick={() => setCollF(collF === c ? null : c)}>📁 {c}</button>)}
      </div>

      {!loading && items.length === 0 ? <Card><Empty>{t("media.empty")}</Empty></Card>
        : shown.length === 0 && !loading ? <Card><Empty>{t("media.emptyFilter")}</Empty></Card> : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
            {shown.map((it) => {
              const p = parseMedia(it.url);
              return (
                <article key={it.id} className="glass flex flex-col gap-3 p-3.5">
                  <button className="group relative text-left" onClick={() => open(it)} aria-label={t("media.watch")}>
                    <Thumb it={it} />
                    <span className="absolute inset-0 grid place-items-center rounded-2xl bg-black/0 opacity-0 transition group-hover:bg-black/25 group-hover:opacity-100">
                      <span className="grid h-12 w-12 place-items-center rounded-full bg-white/90 text-[#3a3556] keep-light"><Play size={20} className="ml-0.5" /></span>
                    </span>
                  </button>
                  <div className="min-w-0 flex-1 px-0.5">
                    <h3 className="line-clamp-2 text-[15px] font-semibold leading-snug">{it.title || t("media.untitled")}</h3>
                    <div className="mt-1 truncate text-sm text-muted">{[it.author, it.collection && `📁 ${it.collection}`].filter(Boolean).join(" · ")}</div>
                    {it.note && <p className="mt-1.5 line-clamp-2 text-sm text-muted">{it.note}</p>}
                  </div>
                  <div className="flex items-center gap-1">
                    {p?.dockable && <button className="btn !px-3 text-sm" onClick={() => { player.play(it.title || p.label, it.url); if (!it.seen) patch(it, { seen: true }); }} title={t("media.dock")}><Headphones size={15} /> {t("media.k.audio")}</button>}
                    <span className="ml-auto flex items-center gap-0.5">
                      <button className={clsx("icon-btn !h-8 !w-8", it.favorite && "text-amber")} onClick={() => patch(it, { favorite: !it.favorite })} aria-label={t("media.fav")}><Star size={15} className={it.favorite ? "fill-amber" : ""} /></button>
                      <button className={clsx("icon-btn !h-8 !w-8", it.seen && "text-[#1f9d6b]")} onClick={() => patch(it, { seen: !it.seen })} aria-label={t("media.seen")} title={t("media.seen")}><Check size={15} /></button>
                      <a className="icon-btn !h-8 !w-8" href={it.url} target="_blank" rel="noopener noreferrer" aria-label={t("media.open")} title={t("media.open")}><ExternalLink size={15} /></a>
                      <button className="icon-btn !h-8 !w-8" onClick={() => setEdit(it)} aria-label={t("media.edit")}><Pencil size={15} /></button>
                      <button className="icon-btn !h-8 !w-8 text-danger" onClick={() => remove(it)} aria-label={t("common.delete")}><Trash2 size={15} /></button>
                    </span>
                  </div>
                </article>
              );
            })}
          </div>
        )}

      <Modal open={!!watch} onClose={() => setWatch(null)} title={watch?.title || t("media.untitled")} width={wp?.vertical ? "max-w-md" : "max-w-3xl"}>
        {wp && <Embed p={wp} autoplay />}
        {watch?.note && <p className="mt-3 text-sm text-muted">{watch.note}</p>}
      </Modal>

      <Modal open={!!edit} onClose={() => setEdit(null)} title={t("media.edit")} width="max-w-md">
        {edit && <EditForm key={edit.id} it={edit} collections={collections} onClose={() => setEdit(null)} onSave={(p) => { patch(edit, p); setEdit(null); }} />}
      </Modal>
    </div>
  );
}

function EditForm({ it, collections, onClose, onSave }: { it: MediaItem; collections: string[]; onClose: () => void; onSave: (p: Partial<MediaItem>) => void }) {
  const { t } = useT();
  const [title, setTitle] = useState(it.title ?? "");
  const [coll, setColl] = useState(it.collection ?? "");
  const [note, setNote] = useState(it.note ?? "");
  const [kind, setKind] = useState<Kind>(it.kind);
  const [link, setLink] = useState(it.url);
  return (
    <div className="space-y-3">
      <label className="block text-sm text-muted">{t("media.titleField")}<input className="field mt-1" value={title} onChange={(e) => setTitle(e.target.value)} /></label>
      <label className="block text-sm text-muted">{t("media.urlField")}<input className="field mt-1" value={link} onChange={(e) => setLink(e.target.value)} /></label>
      <div className="grid grid-cols-2 gap-3">
        <label className="block text-sm text-muted">{t("media.kindField")}
          <select className="field mt-1" value={kind} onChange={(e) => setKind(e.target.value as Kind)}>{KINDS.map((k) => <option key={k} value={k}>{t(`media.k.${k}` as Key)}</option>)}</select></label>
        <label className="block text-sm text-muted">📁
          <input className="field mt-1" list="coll2" value={coll} onChange={(e) => setColl(e.target.value)} />
          <datalist id="coll2">{collections.map((c) => <option key={c} value={c} />)}</datalist></label>
      </div>
      <label className="block text-sm text-muted">{t("media.note")}<textarea className="field mt-1 min-h-[70px]" value={note} onChange={(e) => setNote(e.target.value)} /></label>
      <div className="flex justify-end gap-2 pt-1">
        <button className="btn" onClick={onClose}>{t("common.cancel")}</button>
        <button className="btn btn-primary" onClick={() => {
          const p = parseMedia(link);
          onSave({ title: title.trim() || null, collection: coll.trim() || null, note: note.trim() || null, kind, ...(p && link !== it.url ? { url: p.url, platform: p.platform } : {}) });
        }}>{t("common.save")}</button>
      </div>
    </div>
  );
}
