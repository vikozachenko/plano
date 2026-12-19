"use client";

import { useEffect, useRef, useState } from "react";
import { ImagePlus, Trash2 } from "lucide-react";
import clsx from "clsx";
import { Modal } from "@/components/ui";
import { useAuth, useT, useUi } from "@/providers";
import { supabase } from "@/lib/supabase/client";
import { uploadImage, useImageUrl } from "@/lib/images";
import { ACCENTS } from "@/lib/colors";
import { cap, hm } from "@/lib/dates";
import { format, addDays, startOfWeek } from "date-fns";
import type { Habit } from "@/lib/types";

const EMOJIS = ["💧", "🧘", "📚", "🌿", "🏃", "💪", "🥗", "😴", "✍️", "🎧", "🇬🇧", "🧠", "🦷", "☀️", "🌙", "🎨"];
const UNITS = ["хв", "сторінок", "л", "кроків", "разів", "склянок", "км", "min", "pages"];

export function HabitForm({ open, onClose, habit, onSaved }: {
  open: boolean; onClose: () => void; habit: Habit | null; onSaved: (id?: string) => void;
}) {
  const { t, df } = useT();
  const { user } = useAuth();
  const { bump } = useUi();
  const fileRef = useRef<HTMLInputElement>(null);
  const [title, setTitle] = useState("");
  const [desc, setDesc] = useState("");
  const [emoji, setEmoji] = useState("✨");
  const [color, setColor] = useState(ACCENTS[0]);
  const [image, setImage] = useState<string | null>(null);
  const [days, setDays] = useState<number[]>([1, 2, 3, 4, 5, 6, 7]);
  const [target, setTarget] = useState("");
  const [unit, setUnit] = useState("");
  const [remind, setRemind] = useState(false);
  const [time, setTime] = useState("20:00");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const preview = useImageUrl(image);

  useEffect(() => {
    if (!open) return;
    setErr(null);
    setTitle(habit?.title ?? "");
    setDesc(habit?.description ?? "");
    setEmoji(habit?.emoji ?? "✨");
    setColor(habit?.color ?? ACCENTS[0]);
    setImage(habit?.image_url ?? null);
    setDays(habit?.schedule_days ?? [1, 2, 3, 4, 5, 6, 7]);
    setTarget(habit?.target_value != null ? String(habit.target_value) : "");
    setUnit(habit?.unit ?? "");
    setRemind(!!habit?.time_of_day);
    setTime(habit?.time_of_day ? hm(habit.time_of_day) : "20:00");
  }, [open, habit]);

  const monday = startOfWeek(new Date(), { weekStartsOn: 1 });
  const toggleDay = (d: number) => setDays((x) => (x.includes(d) ? x.filter((y) => y !== d) : [...x, d].sort()));

  async function pickFile(f?: File | null) {
    if (!f || !user) return;
    try { setImage(await uploadImage(f, user.id, "habits")); }
    catch (e) { setErr(e instanceof Error ? e.message : String(e)); }
  }

  async function save() {
    if (!title.trim() || !user) return;
    if (days.length === 0) return setErr(t("habits.needDay"));
    setBusy(true);
    setErr(null);
    const row = {
      title: title.trim(), description: desc.trim() || null, emoji, color, image_url: image,
      schedule_days: days, target_value: target ? Number(target) : null, unit: target ? unit.trim() || null : null,
      time_of_day: remind ? `${time}:00` : null,
    };
    const sb = supabase();
    const res = habit
      ? await sb.from("habits").update(row).eq("id", habit.id).select("id").maybeSingle()
      : await sb.from("habits").insert({ ...row, user_id: user.id }).select("id").maybeSingle();
    setBusy(false);
    if (res.error) return setErr(res.error.message);
    bump();
    onSaved((res.data as { id: string } | null)?.id ?? habit?.id);
    onClose();
  }

  async function archive() {
    if (!habit) return;
    await supabase().from("habits").update({ archived: true }).eq("id", habit.id);
    bump();
    onSaved();
    onClose();
  }

  async function remove() {
    if (!habit || !confirm(t("habits.confirmDelete"))) return;
    await supabase().from("habits").delete().eq("id", habit.id);
    bump();
    onSaved();
    onClose();
  }

  return (
    <Modal open={open} onClose={onClose} title={habit ? t("habits.editTitle") : t("habits.createTitle")} width="max-w-lg">
      <div className="max-h-[75vh] space-y-4 overflow-y-auto pr-1 scroll-soft">
        <label className="block text-sm text-muted">
          {t("habits.name")}
          <input className="field mt-1" value={title} placeholder={t("habits.namePh")} onChange={(e) => setTitle(e.target.value)} autoFocus />
        </label>

        <div>
          <div className="mb-1.5 text-sm text-muted">{t("habits.cover")}</div>
          <div className="flex items-center gap-3">
            <button
              type="button" onClick={() => fileRef.current?.click()}
              className="relative grid h-[76px] w-[110px] shrink-0 place-items-center overflow-hidden rounded-2xl border border-dashed border-line text-muted hover:border-accent"
              style={!preview ? { background: `linear-gradient(135deg, ${color}55, ${color}1f)` } : undefined}
            >
              {preview
                // eslint-disable-next-line @next/next/no-img-element
                ? <img src={preview} alt="" className="h-full w-full object-cover" />
                : <ImagePlus size={22} />}
            </button>
            <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => pickFile(e.target.files?.[0])} />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap gap-1.5">
                {EMOJIS.map((e) => (
                  <button key={e} type="button" onClick={() => setEmoji(e)}
                    className={clsx("grid h-8 w-8 place-items-center rounded-lg text-lg", emoji === e ? "bg-accent/15 ring-2 ring-accent/50" : "hover:bg-track")}>
                    {e}
                  </button>
                ))}
              </div>
              {image && (
                <button type="button" className="mt-2 text-xs text-muted hover:text-danger" onClick={() => setImage(null)}>
                  {t("habits.removeCover")}
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <span className="text-sm text-muted">{t("habits.color")}</span>
          <div className="flex gap-2.5">
            {ACCENTS.map((c) => (
              <button key={c} type="button" aria-label={c} onClick={() => setColor(c)}
                className={clsx("h-7 w-7 rounded-full", color === c && "ring-4 ring-accent/25 ring-offset-2 ring-offset-transparent")}
                style={{ background: c }} />
            ))}
          </div>
        </div>

        <div>
          <div className="mb-1.5 text-sm text-muted">{t("habits.freq")}</div>
          <div className="flex flex-wrap gap-2">
            {Array.from({ length: 7 }, (_, i) => (
              <button key={i} type="button" className="chip" data-on={days.includes(i + 1)} onClick={() => toggleDay(i + 1)}>
                {cap(format(addDays(monday, i), "EEEEEE", { locale: df }))}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <label className="block text-sm text-muted">
            {t("habits.target")}
            <input className="field mt-1" type="number" min="0" step="any" value={target} placeholder={t("habits.noTarget")} onChange={(e) => setTarget(e.target.value)} />
          </label>
          <label className="block text-sm text-muted">
            {t("habits.unit")}
            <input className="field mt-1" list="habit-units" value={unit} disabled={!target} onChange={(e) => setUnit(e.target.value)} />
            <datalist id="habit-units">{UNITS.map((u) => <option key={u} value={u} />)}</datalist>
          </label>
        </div>

        <div className="flex items-center justify-between gap-3 rounded-2xl border border-line px-4 py-3">
          <label className="flex items-center gap-2.5 text-sm">
            <input type="checkbox" className="cbx" checked={remind} onChange={(e) => setRemind(e.target.checked)} />
            {t("habits.reminder")}
          </label>
          <input type="time" className="field !w-auto !py-1.5" value={time} disabled={!remind} onChange={(e) => setTime(e.target.value)} />
        </div>

        <label className="block text-sm text-muted">
          {t("habits.desc")}
          <textarea className="field mt-1 min-h-[64px]" value={desc} onChange={(e) => setDesc(e.target.value)} />
        </label>

        {err && <p className="rounded-xl bg-danger/10 px-3 py-2 text-sm text-danger">{err}</p>}
      </div>

      <div className="mt-5 flex items-center justify-between gap-2">
        {habit ? (
          <div className="flex gap-1">
            <button type="button" className="btn !px-3 text-sm" onClick={archive}>{t("habits.archive")}</button>
            <button type="button" className="icon-btn text-danger" onClick={remove} aria-label={t("common.delete")}><Trash2 size={16} /></button>
          </div>
        ) : <span />}
        <div className="flex gap-2">
          <button type="button" className="btn" onClick={onClose}>{t("common.cancel")}</button>
          <button type="button" className="btn btn-primary" disabled={busy || !title.trim()} onClick={save}>
            {habit ? t("common.save") : t("habits.create")}
          </button>
        </div>
      </div>
    </Modal>
  );
}
