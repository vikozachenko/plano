"use client";

import { useEffect, useRef, useState } from "react";
import { Camera, Check, Download, LogOut, Moon, Palette, Sun, Target, User, Database, Bell, CalendarDays } from "lucide-react";
import clsx from "clsx";
import { Avatar, Card } from "@/components/ui";
import { useAuth, useT, useTheme } from "@/providers";
import { supabase } from "@/lib/supabase/client";
import { uploadImage } from "@/lib/images";
import { ACCENTS } from "@/lib/colors";
import { GoogleSync } from "@/features/calendar/GoogleSync";
import { googleConfigured } from "@/lib/google";
import { useCategories } from "@/lib/categories";

const USER_TABLES = [
  "day_entries", "day_blocks", "day_priorities", "habits", "habit_logs", "routines", "routine_steps", "routine_logs", "weekly_reviews", "notes", "tasks",
  "projects", "project_tasks", "links", "goals", "goal_milestones", "life_areas", "wheel_snapshots", "wheel_scores", "vision_boards", "vision_items",
  "bucket_categories", "bucket_items", "challenges", "challenge_logs", "workouts", "workout_exercises", "books", "reading_logs",
  "learning_topics", "learning_sessions", "learning_resources", "events", "categories", "workout_types", "workout_presets", "quotes", "media_items",
];

function Toggle({ on, onChange }: { on: boolean; onChange: (v: boolean) => void }) {
  return (
    <button role="switch" aria-checked={on} onClick={() => onChange(!on)} className={clsx("relative h-7 w-12 rounded-full transition", on ? "bg-[#4cc38a]" : "bg-track")}>
      <i className={clsx("absolute top-0.5 h-6 w-6 rounded-full bg-white shadow transition-all", on ? "left-[22px]" : "left-0.5")} />
    </button>
  );
}

function download(name: string, text: string, mime: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([text], { type: mime }));
  a.download = name; a.click(); URL.revokeObjectURL(a.href);
}
const csvCell = (v: unknown) => { const s = v == null ? "" : typeof v === "object" ? JSON.stringify(v) : String(v); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };

export default function SettingsPage() {
  const { t, locale, setLocale } = useT();
  const { user, profile, updateProfile, signOut } = useAuth();
  const { resolved, setMode, accent, setAccent } = useTheme();
  const fileRef = useRef<HTMLInputElement>(null);
  const [name, setName] = useState("");
  const [saved, setSaved] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const cats = useCategories();
  const [nc, setNc] = useState({ name: "", color: ACCENTS[0] });

  useEffect(() => { if (profile) setName(profile.display_name); }, [profile?.display_name]); // eslint-disable-line react-hooks/exhaustive-deps
  const flash = (m: string) => { setMsg(m); setTimeout(() => setMsg(null), 3500); };

  async function saveName() {
    if (!profile || name.trim() === profile.display_name) return;
    await updateProfile({ display_name: name.trim() });
    setSaved(true); setTimeout(() => setSaved(false), 1800);
  }
  async function pickAvatar(f?: File | null) {
    if (!f || !user) return;
    try { await updateProfile({ avatar_url: await uploadImage(f, user.id, "avatar") }); flash(t("settings.saved")); } catch (e) { flash(e instanceof Error ? e.message : String(e)); }
  }
  async function resetPassword() {
    if (!user?.email) return;
    const r = await supabase().auth.resetPasswordForEmail(user.email, { redirectTo: `${location.origin}/auth/callback` });
    flash(r.error ? r.error.message : t("settings.resetSent"));
  }
  async function collect() {
    const sb = supabase();
    const out: Record<string, unknown[]> = {};
    for (const tb of USER_TABLES) { const r = await sb.from(tb).select("*"); if (!r.error && r.data) out[tb] = r.data as unknown[]; }
    return out;
  }
  async function exportJson() {
    setBusy(true);
    try { download(`plano-export-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify({ profile, ...(await collect()) }, null, 2), "application/json"); } finally { setBusy(false); }
  }
  async function exportCsv() {
    setBusy(true);
    try {
      const all = await collect();
      const text = Object.entries(all).filter(([, rows]) => rows.length).map(([tb, rows]) => {
        const cols = [...new Set(rows.flatMap((r) => Object.keys(r as object)))];
        return `# ${tb}\n${cols.join(",")}\n${rows.map((r) => cols.map((c) => csvCell((r as Record<string, unknown>)[c])).join(",")).join("\n")}`;
      }).join("\n\n");
      download(`plano-export-${new Date().toISOString().slice(0, 10)}.csv`, text, "text/csv");
    } finally { setBusy(false); }
  }
  async function wipe() {
    if (!user || !confirm(t("settings.wipeConfirm"))) return;
    if (prompt(t("settings.wipeType")) !== "DELETE") return;
    setBusy(true);
    const sb = supabase();
    for (const tb of ["habits", "routines", "projects", "goals", "life_areas", "vision_boards", "bucket_items", "bucket_categories", "challenges", "workouts", "workout_types", "workout_presets", "categories", "quotes", "media_items", "books", "learning_topics", "events", "tasks", "notes", "weekly_reviews", "day_entries", "day_blocks", "day_priorities", "wheel_snapshots", "links"]) {
      await sb.from(tb).delete().eq("user_id", user.id);
    }
    setBusy(false); await signOut();
  }

  const num = (k: "yearly_book_goal" | "weekly_learning_goal_hours" | "daily_workout_goal_min", d: number) => (
    <input type="number" min={1} className="field !w-24 text-center" defaultValue={profile?.[k] ?? d} key={`${k}-${profile?.[k]}`}
      onBlur={(e) => { const v = Number(e.target.value); if (v > 0 && v !== (profile?.[k] ?? d)) updateProfile({ [k]: v }); }} />
  );
  const Row = ({ label, children }: { label: string; children: React.ReactNode }) => <div className="flex items-center justify-between gap-4"><span className="font-medium">{label}</span>{children}</div>;
  const head = (title: string, sub: string) => <span>{title}<span className="block text-sm font-normal text-muted">{sub}</span></span>;

  return (
    <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
      <div className="space-y-5">
        <Card title={head(t("settings.profile"), t("settings.profileSub"))} icon={<User size={22} className="text-accent" />}>
          <div className="space-y-4">
            <div className="flex items-center gap-4">
              <button onClick={() => fileRef.current?.click()} className="relative" aria-label="avatar"><Avatar src={profile?.avatar_url} name={profile?.display_name} size={72} />
                <span className="absolute -bottom-1 -right-1 grid h-7 w-7 place-items-center rounded-full bg-white shadow"><Camera size={14} /></span></button>
              <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => pickAvatar(e.target.files?.[0])} />
              <button className="btn" onClick={() => fileRef.current?.click()}>{t("settings.changePhoto")}</button>
            </div>
            <label className="block text-sm text-muted">{t("settings.name")}<input className="field mt-1" value={name} onChange={(e) => setName(e.target.value)} onBlur={saveName} /></label>
            <label className="block text-sm text-muted">{t("settings.email")}<input className="field mt-1 opacity-70" value={user?.email ?? ""} readOnly /></label>
            <div className="flex items-center justify-between gap-3">
              <button className="btn text-sm" onClick={resetPassword}>{t("settings.changePassword")}</button>
              <span className="h-5 text-sm text-[#1f9a52]">{saved && <><Check size={14} className="mr-1 inline" />{t("settings.saved")}</>}</span>
            </div>
          </div>
        </Card>

        <Card title={head(t("settings.appearance"), t("settings.appearanceSub"))} icon={<Palette size={22} className="text-pink" />}>
          <div className="space-y-6">
            <Row label={t("settings.language")}>
              <div className="segmented"><button data-on={locale === "uk"} onClick={() => setLocale("uk")}>Українська</button><button data-on={locale === "en"} onClick={() => setLocale("en")}>English</button></div>
            </Row>
            <div>
              <div className="mb-2 font-medium">{t("settings.theme")}</div>
              <div className="grid grid-cols-2 gap-3">
                {([["light", Sun, "settings.light"], ["dark", Moon, "settings.dark"]] as const).map(([m, Icon, label]) => (
                  <button key={m} onClick={() => setMode(m)} className={clsx("flex items-center justify-between rounded-2xl border p-4 text-left font-medium transition",
                    resolved === m ? "border-accent ring-4 ring-accent/15" : "border-line", m === "dark" ? "bg-[#161430] text-white" : "keep-light bg-white/80 text-[#1d1d35]")}>
                    <span className="flex items-center gap-2"><Icon size={17} />{t(label)}</span>{resolved === m && <Check size={17} />}
                  </button>
                ))}
              </div>
            </div>
            <Row label={t("settings.accent")}>
              <div className="flex gap-3">{ACCENTS.map((c) => <button key={c} onClick={() => setAccent(c)} aria-label={c} className={clsx("h-8 w-8 rounded-full transition", accent.toLowerCase() === c && "ring-4 ring-accent/25")} style={{ background: c }} />)}</div>
            </Row>
          </div>
        </Card>

        <Card title={head(t("cat.manage"), t("cat.manageSub"))} icon={<Palette size={22} className="text-accent" />}>
          <div className="space-y-2.5">
            {cats.list.map((c) => (
              <div key={c.key} className="flex items-center gap-3">
                <input type="color" disabled={c.builtin} value={c.color} onChange={(e) => cats.update(c.key, { color: e.target.value })} className="h-8 w-8 shrink-0 cursor-pointer rounded-full border-0 bg-transparent p-0 disabled:cursor-default" />
                {c.builtin ? <span className="flex-1 font-medium">{c.name} <span className="text-xs font-normal text-muted">· {t("cat.builtin")}</span></span>
                  : <input className="field flex-1 !py-1.5" defaultValue={c.name} onBlur={(e) => e.target.value.trim() && e.target.value !== c.name && cats.update(c.key, { name: e.target.value.trim() })} />}
                {!c.builtin && <button className="icon-btn text-danger" onClick={() => confirm(t("habits.confirmDelete")) && cats.remove(c.key)} aria-label={t("common.delete")}>✕</button>}
              </div>
            ))}
            <div className="flex items-center gap-3 border-t border-line pt-3">
              <input type="color" value={nc.color} onChange={(e) => setNc({ ...nc, color: e.target.value })} className="h-8 w-8 shrink-0 cursor-pointer rounded-full border-0 bg-transparent p-0" />
              <input className="field flex-1 !py-1.5" placeholder={t("cat.name")} value={nc.name} onChange={(e) => setNc({ ...nc, name: e.target.value })} />
              <button className="btn text-sm" disabled={!nc.name.trim()} onClick={async () => { try { await cats.add(nc.name, nc.color); setNc({ name: "", color: nc.color }); } catch (e) { flash(e instanceof Error ? e.message : String(e)); } }}>{t("common.add")}</button>
            </div>
          </div>
        </Card>

        <Card title={head(t("settings.goals"), t("settings.goalsSub"))} icon={<Target size={22} className="text-violet" />}>
          <div className="space-y-4">
            <Row label={t("settings.goalBooks")}>{num("yearly_book_goal", 36)}</Row>
            <Row label={t("settings.goalLearn")}>{num("weekly_learning_goal_hours", 10)}</Row>
            <Row label={t("settings.goalWorkout")}>{num("daily_workout_goal_min", 40)}</Row>
          </div>
        </Card>
      </div>

      <div className="space-y-5">
        <Card title={head(t("settings.calendarTitle"), t("settings.calendarSub"))} icon={<CalendarDays size={22} className="text-accent" />}>
          <div className="space-y-5">
            <Row label={t("settings.weekStart")}>
              <div className="segmented"><button data-on={(profile?.week_starts_on ?? 1) === 1} onClick={() => updateProfile({ week_starts_on: 1 })}>{t("settings.monday")}</button><button data-on={profile?.week_starts_on === 0} onClick={() => updateProfile({ week_starts_on: 0 })}>{t("settings.sunday")}</button></div>
            </Row>
            <div className="rounded-2xl border border-line bg-white/50 p-4">
              <div className="flex items-center gap-2 font-semibold">Google Calendar {!googleConfigured && <span className="chip !px-2.5 !py-0.5 text-xs">{t("settings.soon")}</span>}</div>
              <p className="mt-1 text-sm text-muted">{t("settings.googleText")}</p>
              <div className="mt-3"><GoogleSync /></div>
            </div>
          </div>
        </Card>

        <Card title={head(t("settings.notifs"), t("settings.notifsSub"))} icon={<Bell size={22} className="text-pink" />}>
          <div className="space-y-4">
            <Row label={t("settings.nTasks")}><Toggle on={profile?.notify_tasks ?? true} onChange={(v) => updateProfile({ notify_tasks: v })} /></Row>
            <Row label={t("settings.nMorning")}><Toggle on={profile?.notify_morning_checkin ?? true} onChange={(v) => updateProfile({ notify_morning_checkin: v })} /></Row>
            <Row label={t("settings.nSummary")}><Toggle on={profile?.notify_daily_summary ?? true} onChange={(v) => updateProfile({ notify_daily_summary: v })} /></Row>
            <p className="text-xs text-muted">{t("settings.nNote")}</p>
          </div>
        </Card>

        <Card title={head(t("settings.dataTitle"), t("settings.dataSub"))} icon={<Database size={22} className="text-accent" />}>
          <div className="space-y-5">
            <div>
              <div className="font-medium">{t("settings.export")}</div>
              <p className="mb-2 text-sm text-muted">{t("settings.exportText")}</p>
              <div className="flex flex-wrap gap-2"><button className="btn" disabled={busy} onClick={exportJson}><Download size={15} /> JSON</button><button className="btn" disabled={busy} onClick={exportCsv}><Download size={15} /> CSV</button></div>
            </div>
            <div className="border-t border-line pt-4">
              <div className="mb-2 font-medium">{t("settings.account")}</div>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <button className="text-sm text-danger hover:underline" disabled={busy} onClick={wipe}>{t("settings.wipe")}</button>
                <button className="btn text-danger" onClick={signOut}><LogOut size={15} /> {t("common.signOut")}</button>
              </div>
              <p className="mt-2 text-xs text-muted">{t("settings.wipeNote")}</p>
            </div>
            {msg && <p className="rounded-xl bg-accent/10 px-3 py-2 text-sm">{msg}</p>}
          </div>
        </Card>
      </div>
    </div>
  );
}
