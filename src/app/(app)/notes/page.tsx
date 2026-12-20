"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, Bold, Heading2, ImagePlus, Italic, List, ListChecks, ListOrdered, Link2, Pencil, Pin, Plus, Strikethrough, Trash2, Underline, X } from "lucide-react";
import { format } from "date-fns";
import clsx from "clsx";
import { Empty } from "@/components/ui";
import { useAuth, useT, useUi } from "@/providers";
import { supabase } from "@/lib/supabase/client";
import { unwrap, useDebouncedCallback, useLoad } from "@/lib/hooks";
import { uploadImage, useImageUrl } from "@/lib/images";
import type { NoteRow } from "@/lib/types";
import { Sketch } from "@/features/notes/Sketch";

/** Remove anything executable from stored HTML before it goes into the editor. */
function clean(html: string) {
  const doc = new DOMParser().parseFromString(html, "text/html");
  doc.querySelectorAll("script,iframe,object,embed,style,link,meta").forEach((n) => n.remove());
  doc.querySelectorAll("*").forEach((el) => {
    [...el.attributes].forEach((a) => {
      if (a.name.startsWith("on") || (["href", "src"].includes(a.name) && /^\s*javascript:/i.test(a.value))) el.removeAttribute(a.name);
    });
  });
  return doc.body.innerHTML;
}
const plain = (html: string) => { const d = document.createElement("div"); d.innerHTML = clean(html).replace(/<(\/?(div|p|li|ul|ol|h[1-6]|br))[^>]*>/gi, " <$1> "); return (d.textContent ?? "").replace(/\s+/g, " ").trim(); };

function Pic({ path, onRemove }: { path: string; onRemove: () => void }) {
  const url = useImageUrl(path);
  return (
    <div className="group relative h-28 w-28 overflow-hidden rounded-xl border border-line bg-white/60">
      {url
        // eslint-disable-next-line @next/next/no-img-element
        ? <img src={url} alt="" data-zoom className="h-full w-full cursor-zoom-in object-cover" /> : null}
      <button aria-label="remove" onClick={onRemove} className="absolute right-1 top-1 hidden rounded-full bg-white/90 p-1 group-hover:block"><X size={12} /></button>
    </div>
  );
}

function Editor({ note, onChange }: { note: NoteRow; onChange: (patch: Partial<NoteRow>) => void }) {
  const { t } = useT();
  const { user } = useAuth();
  const body = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const [title, setTitle] = useState(note.title);
  const [tags, setTags] = useState(note.tags.join(", "));
  const [sketch, setSketch] = useState(false);
  const images = note.content?.images ?? [];

  useEffect(() => { if (body.current) body.current.innerHTML = clean(note.content?.html ?? ""); }, [note.id]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { setTitle(note.title); setTags(note.tags.join(", ")); }, [note.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const saveHtml = useDebouncedCallback(() => onChange({ content: { ...(note.content ?? {}), html: body.current?.innerHTML ?? "" } }), 600);
  const cmd = (c: string, v?: string) => { body.current?.focus(); document.execCommand(c, false, v); saveHtml(); };
  async function addImage(f?: File | null) {
    if (!f || !user) return;
    try { const p = await uploadImage(f, user.id, "notes"); onChange({ content: { html: body.current?.innerHTML ?? "", images: [...images, p] } }); } catch { /* shown by missing image */ }
  }

  return (
    <div className="flex h-full min-h-[520px] flex-col">
      <div className="flex flex-wrap items-center gap-3 border-b border-line pb-3">
        <input className="min-w-[180px] flex-1 bg-transparent text-xl font-semibold outline-none" value={title} placeholder={t("notes.titlePh")}
          onChange={(e) => { setTitle(e.target.value); onChange({ title: e.target.value }); }} />
        <input className="w-48 bg-transparent text-sm text-accent outline-none" value={tags} placeholder="#tag, #tag"
          onChange={(e) => { setTags(e.target.value); onChange({ tags: e.target.value.split(/[,\s]+/).map((x) => x.replace(/^#/, "").trim()).filter(Boolean) }); }} />
        <button className={clsx("icon-btn", note.pinned && "!bg-accent/20 text-accent")} onClick={() => onChange({ pinned: !note.pinned })} aria-label="pin"><Pin size={16} /></button>
      </div>
      <div className="flex flex-wrap items-center gap-1 border-b border-line py-2">
        {([[Bold, "bold"], [Italic, "italic"], [Underline, "underline"], [Strikethrough, "strikeThrough"], [List, "insertUnorderedList"], [ListOrdered, "insertOrderedList"]] as const).map(([Icon, c]) => (
          <button key={c} className="icon-btn" onMouseDown={(e) => e.preventDefault()} onClick={() => cmd(c)} aria-label={c}><Icon size={16} /></button>
        ))}
        <button className="icon-btn" onMouseDown={(e) => e.preventDefault()} onClick={() => cmd("formatBlock", "<h3>")} aria-label="heading"><Heading2 size={16} /></button>
        <button className="icon-btn" onMouseDown={(e) => e.preventDefault()} onClick={() => cmd("insertHTML", '<div><input type="checkbox">&nbsp;</div>')} aria-label="checklist"><ListChecks size={16} /></button>
        <button className="icon-btn" onMouseDown={(e) => e.preventDefault()} onClick={() => { const u = prompt("URL"); if (u) cmd("createLink", /^https?:\/\//.test(u) ? u : `https://${u}`); }} aria-label="link"><Link2 size={16} /></button>
        <span className="mx-1 h-5 w-px bg-line" />
        <button className="btn !px-3 !py-1.5 text-sm" onClick={() => fileRef.current?.click()}><ImagePlus size={15} /> {t("notes.photo")}</button>
        <button className="btn !px-3 !py-1.5 text-sm" onClick={() => setSketch(true)}><Pencil size={15} /> {t("notes.draw")}</button>
        <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => { addImage(e.target.files?.[0]); e.target.value = ""; }} />
      </div>
      <div ref={body} contentEditable suppressContentEditableWarning spellCheck
        className="note-body min-h-[280px] flex-1 py-4 text-[16px] leading-relaxed outline-none [&_a]:text-accent [&_a]:underline [&_h3]:mb-2 [&_h3]:mt-3 [&_h3]:text-xl [&_h3]:font-bold [&_ol]:list-decimal [&_ol]:pl-6 [&_ul]:list-disc [&_ul]:pl-6 [&_input]:mr-2"
        onInput={saveHtml} onBlur={() => saveHtml()}
        onClick={(e) => { const el = e.target as HTMLInputElement; if (el.tagName === "INPUT" && el.type === "checkbox") { if (el.checked) el.setAttribute("checked", ""); else el.removeAttribute("checked"); saveHtml(); } }}
        onPaste={(e) => { e.preventDefault(); document.execCommand("insertText", false, e.clipboardData.getData("text/plain")); }} />
      {images.length > 0 && (
        <div className="flex flex-wrap gap-3 border-t border-line pt-4">
          {images.map((p) => <Pic key={p} path={p} onRemove={() => onChange({ content: { html: body.current?.innerHTML ?? "", images: images.filter((x) => x !== p) } })} />)}
        </div>
      )}
      <Sketch open={sketch} onClose={() => setSketch(false)} onSave={addImage} />
    </div>
  );
}

export default function NotesPage() {
  const { t, df } = useT();
  const { user } = useAuth();
  const { bump } = useUi();
  const [tag, setTag] = useState("all");
  const [q, setQ] = useState("");
  const [selId, setSelId] = useState<string | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);   // phones: list and note are separate screens
  const { data: notes, setData } = useLoad(async () => unwrap(await supabase().from("notes").select("*").neq("kind", "plan").order("updated_at", { ascending: false })) as NoteRow[], [], [] as NoteRow[]);

  const tags = useMemo(() => [...new Set(notes.flatMap((n) => n.tags))], [notes]);
  const match = (n: NoteRow) => (tag === "all" || n.tags.includes(tag)) && (!q.trim() || `${n.title} ${plain(n.content?.html ?? "")} ${n.tags.join(" ")}`.toLowerCase().includes(q.trim().toLowerCase()));
  const shown = notes.filter(match);
  const sel = notes.find((n) => n.id === selId) ?? shown[0];

  const persist = useDebouncedCallback(async (id: string, patch: Partial<NoteRow>) => { await supabase().from("notes").update({ ...patch, updated_at: new Date().toISOString() }).eq("id", id); }, 500);
  function change(id: string, patch: Partial<NoteRow>) {
    setData((all) => all.map((n) => (n.id === id ? { ...n, ...patch, updated_at: new Date().toISOString() } : n)));
    persist(id, patch);
  }
  async function create() {
    if (!user) return;
    const r = await supabase().from("notes").insert({ user_id: user.id, title: "", kind: "note", content: { html: "" }, tags: [] }).select("*").maybeSingle();
    const row = r.data as NoteRow | null;
    if (row) { setData((all) => [row, ...all]); setSelId(row.id); setMobileOpen(true); }
  }
  async function remove() {
    if (!sel || !confirm(t("habits.confirmDelete"))) return;
    await supabase().from("notes").delete().eq("id", sel.id);
    setSelId(null); setMobileOpen(false); bump();
  }

  const Item = ({ n }: { n: NoteRow }) => (
    <button onClick={() => { setSelId(n.id); setMobileOpen(true); }} className={clsx("w-full rounded-2xl border p-3.5 text-left transition", sel?.id === n.id ? "border-accent/40 bg-accent/10" : "border-line bg-white/50 hover:bg-white/80")}>
      <div className="flex items-center justify-between gap-2"><span className="truncate font-semibold">{n.title || t("notes.untitled")}</span>{n.pinned && <Pin size={14} className="shrink-0 text-accent" />}</div>
      <div className="mt-0.5 truncate text-xs text-muted">{format(new Date(n.updated_at), "d MMM, HH:mm", { locale: df })}{n.tags.length > 0 && <span className="text-accent"> · {n.tags.map((x) => `#${x}`).join(" ")}</span>}</div>
      <div className="mt-1 line-clamp-2 text-sm text-muted">{plain(n.content?.html ?? "")}</div>
    </button>
  );

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-[360px_minmax(0,1fr)]">
      <div className={clsx("glass space-y-3 self-start p-4", mobileOpen && "hidden lg:block")}>
        <button className="btn btn-primary w-full" onClick={create}><Plus size={16} /> {t("notes.new")}</button>
        <input className="field" value={q} placeholder={t("notes.search")} onChange={(e) => setQ(e.target.value)} />
        <div className="scroll-soft flex gap-2 overflow-x-auto pb-1">
          <button className="chip whitespace-nowrap" data-on={tag === "all"} onClick={() => setTag("all")}>{t("projects.all")}</button>
          {tags.map((x) => <button key={x} className="chip whitespace-nowrap" data-on={tag === x} onClick={() => setTag(x)}>#{x}</button>)}
        </div>
        <div className="max-h-[62vh] space-y-2.5 overflow-y-auto pr-1 scroll-soft">
          {shown.some((n) => n.pinned) && <div className="px-1 pt-1 text-sm font-semibold">{t("notes.pinned")} 📌</div>}
          {shown.filter((n) => n.pinned).map((n) => <Item key={n.id} n={n} />)}
          {shown.some((n) => n.pinned) && <div className="px-1 pt-2 text-sm font-semibold">{t("notes.all")} 📝</div>}
          {shown.filter((n) => !n.pinned).map((n) => <Item key={n.id} n={n} />)}
          {shown.length === 0 && <p className="px-1 text-sm text-muted">{t("notes.empty")}</p>}
        </div>
      </div>
      <div className={clsx("glass min-w-0 p-5 sm:p-6", !mobileOpen && "hidden lg:block")}>
        <button className="btn mb-3 text-sm lg:hidden" onClick={() => setMobileOpen(false)}><ArrowLeft size={15} /> {t("common.back")}</button>
        {sel ? (
          <div className="relative">
            <Editor key={sel.id} note={sel} onChange={(p) => change(sel.id, p)} />
            <button className="icon-btn absolute -top-1 right-0 hidden text-danger" onClick={remove} aria-label={t("common.delete")}><Trash2 size={16} /></button>
            <div className="mt-3 flex justify-end"><button className="btn text-sm text-danger" onClick={remove}><Trash2 size={15} /> {t("common.delete")}</button></div>
          </div>
        ) : <Empty>{t("notes.pick")}</Empty>}
      </div>
    </div>
  );
}
