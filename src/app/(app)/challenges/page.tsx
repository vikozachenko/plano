"use client";

import { useState } from "react";
import { Check, Flame, Pencil, Plus } from "lucide-react";
import clsx from "clsx";
import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Card, Empty } from "@/components/ui";
import { useAuth, useT, useUi } from "@/providers";
import { supabase } from "@/lib/supabase/client";
import { unwrap, useLoad } from "@/lib/hooks";
import { iso } from "@/lib/dates";
import type { Challenge, ChallengeLog } from "@/lib/types";
import { challengeStats } from "@/features/challenges/stats";
import { ChallengeForm } from "@/features/challenges/ChallengeForm";

export default function ChallengesPage() {
  const { t } = useT();
  const { user } = useAuth();
  const { bump } = useUi();
  const today = iso(new Date());
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [form, setForm] = useState<{ open: boolean; challenge: Challenge | null }>({ open: false, challenge: null });

  const { data, setData, loading } = useLoad(async () => {
    const sb = supabase();
    const challenges = unwrap(await sb.from("challenges").select("*").order("created_at")) as Challenge[];
    const logs = unwrap(await sb.from("challenge_logs").select("*")) as ChallengeLog[];
    return { challenges, logs };
  }, [], { challenges: [] as Challenge[], logs: [] as ChallengeLog[] });

  const logsOf = (id: string) => data.logs.filter((l) => l.challenge_id === id);
  const selected = data.challenges.find((c) => c.id === selectedId) ?? data.challenges[0];
  const st = selected ? challengeStats(selected, logsOf(selected.id), today) : null;

  async function toggle(date: string) {
    if (!user || !selected) return;
    const sb = supabase();
    const has = data.logs.find((l) => l.challenge_id === selected.id && l.date === date && l.done);
    if (has) {
      setData((d) => ({ ...d, logs: d.logs.filter((l) => !(l.challenge_id === selected.id && l.date === date)) }));
      await sb.from("challenge_logs").delete().eq("challenge_id", selected.id).eq("date", date);
    } else {
      const row = { user_id: user.id, challenge_id: selected.id, date, done: true, value: selected.target_value };
      setData((d) => ({ ...d, logs: [...d.logs, { id: `tmp-${date}`, ...row } as ChallengeLog] }));
      await sb.from("challenge_logs").upsert(row, { onConflict: "challenge_id,date" });
    }
    bump();
  }

  const chart = selected && st
    ? Array.from({ length: Math.max(1, st.dayIndex) }, (_, i) => {
        let n = 0;
        for (let j = 0; j <= i; j++) if (st.done.has(st.dateOf(j))) n++;
        return { day: i + 1, value: Math.round((n / (i + 1)) * 100) };
      })
    : [];

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-xl font-semibold">{t("nav.challenges")}</h1>
        <button className="btn btn-primary" onClick={() => setForm({ open: true, challenge: null })}><Plus size={16} /> {t("challenges.create")}</button>
      </div>

      {!loading && data.challenges.length === 0 ? <Empty>{t("challenges.empty")}</Empty> : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
          {data.challenges.map((c) => {
            const s = challengeStats(c, logsOf(c.id), today);
            return (
              <article key={c.id} onClick={() => setSelectedId(c.id)}
                className={clsx("glass cursor-pointer p-5 transition", selected?.id === c.id ? "ring-2 ring-accent/45 shadow-[0_10px_40px_-12px_var(--accent)]" : "hover:-translate-y-0.5")}>
                <div className="flex items-start justify-between"><span className="text-4xl">{c.emoji ?? "🏆"}</span>
                  <span className="chip !px-2.5 !py-0.5 text-xs">{t("challenges.nDays", { n: c.duration_days })}</span></div>
                <h3 className="mt-3 text-[17px] font-semibold">{c.title}</h3>
                <div className="mt-2 text-sm text-muted">{t("challenges.progressOf", { a: s.doneCount, b: c.duration_days, p: s.pct })}</div>
                <div className="mt-2 h-2 overflow-hidden rounded-full bg-track"><i className="block h-full rounded-full" style={{ width: `${s.pct}%`, background: "var(--grad)" }} /></div>
                <span className="chip mt-3 !gap-1 !px-2.5 !py-1 text-sm">{t("challenges.streak", { n: s.streak })} <Flame size={13} className="text-[#ff8a3d]" /></span>
              </article>
            );
          })}
        </div>
      )}

      {selected && st && (
        <Card
          title={<span>{selected.title} {selected.emoji}</span>}
          action={<button className="btn !px-3 text-sm" onClick={() => setForm({ open: true, challenge: selected })}><Pencil size={14} /> {t("habits.edit")}</button>}
        >
          {selected.description && <p className="-mt-2 mb-4 text-sm text-muted">{selected.description}</p>}
          <div className="flex flex-wrap gap-x-7 gap-y-2 rounded-2xl bg-track/60 px-5 py-3.5 text-[15px]">
            <span>{t("challenges.dayOf", { a: Math.max(1, st.dayIndex), b: selected.duration_days })}</span>
            <span className="text-muted">{t("challenges.pctDone", { p: st.pct })}</span>
            <span>{t("challenges.streak", { n: st.streak })} 🔥</span>
            <span className="text-muted">{t("challenges.left", { n: st.left })}</span>
            {selected.target_value != null && <span className="text-muted">{t("challenges.total")}: {st.total} {selected.unit}</span>}
          </div>

          <div className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-6">
            {Array.from({ length: selected.duration_days }, (_, i) => {
              const d = st.dateOf(i);
              const done = st.done.has(d);
              const future = d > today;
              return (
                <button key={d} disabled={future} onClick={() => toggle(d)}
                  className={clsx("flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium transition",
                    done ? "text-white" : "border border-line bg-white/50 text-muted hover:border-accent",
                    d === today && !done && "border-accent text-ink", future && "cursor-not-allowed opacity-45")}
                  style={done ? { background: "linear-gradient(90deg, var(--accent), var(--violet) 60%, var(--pink))" } : undefined}>
                  {t("challenges.day", { n: i + 1 })}
                  {done ? <Check size={16} strokeWidth={3} /> : <span className="h-4 w-4 rounded border border-line" />}
                </button>
              );
            })}
          </div>

          <h4 className="mb-1 mt-6 font-semibold">{t("challenges.dynamics")}</h4>
          <div className="h-[170px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chart} margin={{ top: 12, right: 14, left: 14, bottom: 0 }}>
                <defs>
                  <linearGradient id="chF" x1="0" x2="0" y1="0" y2="1">
                    <stop offset="0%" style={{ stopColor: "var(--violet)", stopOpacity: 0.3 }} />
                    <stop offset="100%" style={{ stopColor: "var(--violet)", stopOpacity: 0 }} />
                  </linearGradient>
                </defs>
                <XAxis dataKey="day" axisLine={false} tickLine={false} tick={{ fill: "var(--muted)", fontSize: 12 }} />
                <YAxis hide domain={[0, 100]} />
                <Tooltip formatter={(v) => [`${v}%`, ""]} labelFormatter={(l) => t("challenges.day", { n: Number(l) })} separator=""
                  contentStyle={{ borderRadius: 12, border: "1px solid var(--line)", background: "var(--glass-strong)" }} />
                <Area type="monotone" dataKey="value" stroke="var(--violet)" strokeWidth={3} fill="url(#chF)" dot={{ r: 3.5, fill: "#fff", stroke: "var(--violet)", strokeWidth: 2 }} isAnimationActive={false} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>
      )}

      <ChallengeForm open={form.open} challenge={form.challenge} onClose={() => setForm({ open: false, challenge: null })} onSaved={(id) => id && setSelectedId(id)} />
    </div>
  );
}
