"use client";

import { useEffect, useState } from "react";
import { Trash2 } from "lucide-react";
import { format } from "date-fns";
import clsx from "clsx";
import { Modal } from "@/components/ui";
import { useAuth, useT, useUi } from "@/providers";
import { supabase } from "@/lib/supabase/client";
import { ACCENTS } from "@/lib/colors";
import type { CalEvent } from "@/lib/types";
import { createGoogle, deleteGoogle, getToken, googleConfigured, isConnected, patchGoogle } from "@/lib/google";

export function EventForm({ open, onClose, event, date }: { open: boolean; onClose: () => void; event: CalEvent | null; date: string }) {
  const { t } = useT(); const { user } = useAuth(); const { bump } = useUi();
  const [title, setTitle] = useState(""); const [d, setD] = useState(date); const [allDay, setAllDay] = useState(true);
  const [from, setFrom] = useState("10:00"); const [to, setTo] = useState("11:00"); const [loc, setLoc] = useState("");
  const [cat, setCat] = useState<CalEvent["category"]>("event"); const [color, setColor] = useState(ACCENTS[0]); const [desc, setDesc] = useState("");
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => {
    if (!open) return;
    setErr(null);
    setTitle(event?.title ?? ""); setCat(event?.category ?? "event"); setColor(event?.color ?? ACCENTS[0]); setLoc(event?.location ?? ""); setDesc(event?.description ?? "");
    if (event) {
      const s = new Date(event.start_at);
      setD(format(s, "yyyy-MM-dd")); setAllDay(event.all_day); setFrom(format(s, "HH:mm")); setTo(event.end_at ? format(new Date(event.end_at), "HH:mm") : format(new Date(s.getTime() + 3600_000), "HH:mm"));
    } else { setD(date); setAllDay(true); setFrom("10:00"); setTo("11:00"); }
  }, [open, event, date]);
  const badRange = !allDay && !!from && !!to && to <= from;
  async function save() {
    if (!user || !title.trim() || badRange) return;
    const start = new Date(`${d}T${allDay ? "00:00" : from}:00`);
    const end = allDay ? null : new Date(`${d}T${to}:00`);
    const row = { title: title.trim(), description: desc.trim() || null, start_at: start.toISOString(), end_at: end ? end.toISOString() : null, all_day: allDay, category: cat, color, location: loc.trim() || null };
    const sb = supabase();
    const gOn = googleConfigured && isConnected();
    if (gOn) { try { await getToken(); } catch { /* offline from Google: still save locally */ } }
    const res = event ? await sb.from("events").update(row).eq("id", event.id) : await sb.from("events").insert({ ...row, user_id: user.id }).select("id").maybeSingle();
    if (res.error) return setErr(res.error.message);
    if (gOn) {
      try {
        if (event?.google_event_id) await patchGoogle(event.google_event_id, row);
        else {
          const id = event?.id ?? (res.data as { id?: string } | null)?.id;
          const gid = await createGoogle(row);
          if (id) await sb.from("events").update({ google_event_id: gid }).eq("id", id);
        }
      } catch (e) { bump(); return setErr(`Google: ${e instanceof Error ? e.message : e}`); }
    }
    bump(); onClose();
  }
  async function remove() {
    if (!event || !confirm(t("habits.confirmDelete"))) return;
    if (event.google_event_id && googleConfigured && isConnected()) { try { await deleteGoogle(event.google_event_id); } catch (e) { return setErr(`Google: ${e instanceof Error ? e.message : e}`); } }
    await supabase().from("events").delete().eq("id", event.id); bump(); onClose();
  }
  return (
    <Modal open={open} onClose={onClose} title={event ? t("calendar.editEvent") : t("calendar.newEvent")} width="max-w-md">
      <div className="space-y-3.5">
        <input className="field" autoFocus value={title} placeholder={t("calendar.titlePh")} onChange={(e) => setTitle(e.target.value)} />
        <div className="grid grid-cols-2 gap-3">
          <label className="block text-sm text-muted">{t("learning.date")}<input type="date" className="field mt-1" value={d} onChange={(e) => setD(e.target.value)} /></label>
          <label className="mt-6 flex items-center gap-2 text-sm"><input type="checkbox" className="cbx" checked={allDay} onChange={(e) => setAllDay(e.target.checked)} /> {t("calendar.allDay")}</label>
        </div>
        {!allDay && <div className="grid grid-cols-2 gap-3">
          <label className="block text-sm text-muted">{t("calendar.from")}<input type="time" className="field mt-1" value={from} onChange={(e) => setFrom(e.target.value)} /></label>
          <label className="block text-sm text-muted">{t("calendar.to")}<input type="time" className="field mt-1" value={to} onChange={(e) => setTo(e.target.value)} /></label>
        </div>}
        <div className="flex flex-wrap gap-2">{(["event", "deadline", "personal"] as const).map((c) => <button key={c} type="button" className="chip" data-on={cat === c} onClick={() => setCat(c)}>{t(`calendar.cat.${c}`)}</button>)}</div>
        <div className="flex gap-2.5">{ACCENTS.map((c) => <button key={c} type="button" aria-label={c} onClick={() => setColor(c)} className={clsx("h-7 w-7 rounded-full", color === c && "ring-4 ring-accent/25")} style={{ background: c }} />)}</div>
        <input className="field" value={loc} placeholder={t("calendar.location")} onChange={(e) => setLoc(e.target.value)} />
        <textarea className="field min-h-[56px]" value={desc} placeholder={t("habits.desc")} onChange={(e) => setDesc(e.target.value)} />
        {badRange && <p className="text-xs text-danger">{t("common.badRange")}</p>}
        {err && <p className="rounded-xl bg-danger/10 px-3 py-2 text-sm text-danger">{err}</p>}
      </div>
      <div className="mt-5 flex items-center justify-between">
        {event ? <button className="icon-btn text-danger" onClick={remove} aria-label={t("common.delete")}><Trash2 size={16} /></button> : <span />}
        <div className="flex gap-2"><button className="btn" onClick={onClose}>{t("common.cancel")}</button>
          <button className="btn btn-primary" disabled={!title.trim() || badRange} onClick={save}>{event ? t("common.save") : t("common.add")}</button></div>
      </div>
    </Modal>
  );
}
