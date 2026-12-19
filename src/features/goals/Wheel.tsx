"use client";

import { useState } from "react";
import { Orbit } from "lucide-react";
import { PolarAngleAxis, PolarGrid, PolarRadiusAxis, Radar, RadarChart, ResponsiveContainer } from "recharts";
import { Card, Modal } from "@/components/ui";
import { useAuth, useT, useUi } from "@/providers";
import { supabase } from "@/lib/supabase/client";
import { iso } from "@/lib/dates";
import type { LifeArea, WheelScore, WheelSnapshot } from "@/lib/types";

export function Wheel({ year, areas, snapshots, scores }: {
  year: number; areas: LifeArea[]; snapshots: WheelSnapshot[]; scores: WheelScore[];
}) {
  const { t } = useT();
  const { user } = useAuth();
  const { bump } = useUi();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<Record<string, number>>({});

  const ordered = [...snapshots].sort((a, b) => b.taken_on.localeCompare(a.taken_on));
  const latest = ordered[0];
  const prev = ordered[1];
  const scoreOf = (snap: WheelSnapshot | undefined, a: LifeArea) =>
    snap ? scores.find((s) => s.snapshot_id === snap.id && s.area_id === a.id)?.score ?? 0 : 0;
  const data = areas.map((a) => ({ area: a.name, now: scoreOf(latest, a), before: scoreOf(prev, a) }));
  const avg = latest && areas.length ? data.reduce((s, d) => s + d.now, 0) / areas.length : 0;

  function openModal() {
    setDraft(Object.fromEntries(areas.map((a) => [a.id, scoreOf(latest, a) || 5])));
    setOpen(true);
  }

  async function save() {
    if (!user) return;
    const sb = supabase();
    const today = iso(new Date());
    const same = snapshots.find((s) => s.taken_on === today);
    if (same) await sb.from("wheel_snapshots").delete().eq("id", same.id);
    const r = await sb.from("wheel_snapshots").insert({ user_id: user.id, taken_on: today }).select("id").maybeSingle();
    const id = (r.data as { id: string } | null)?.id;
    if (!id) return;
    await sb.from("wheel_scores").insert(areas.map((a) => ({ user_id: user.id, snapshot_id: id, area_id: a.id, score: draft[a.id] ?? 5 })));
    bump();
    setOpen(false);
  }

  return (
    <Card title={t("goals.wheel", { year })} icon={<Orbit size={20} className="text-violet" />}>
      {latest ? (
        <div className="h-[290px]">
          <ResponsiveContainer width="100%" height="100%">
            <RadarChart data={data} outerRadius="68%">
              <PolarGrid stroke="var(--line)" />
              <PolarAngleAxis dataKey="area" tick={{ fill: "var(--ink)", fontSize: 13 }} />
              <PolarRadiusAxis angle={90} domain={[0, 10]} tick={{ fill: "var(--muted)", fontSize: 10 }} axisLine={false} tickCount={6} />
              {prev && <Radar dataKey="before" stroke="var(--cyan)" fill="var(--cyan)" fillOpacity={0.1} strokeWidth={1.5} isAnimationActive={false} />}
              <Radar dataKey="now" stroke="var(--violet)" fill="var(--violet)" fillOpacity={0.28} strokeWidth={2.5}
                dot={{ r: 3.5, fill: "var(--violet)" }} isAnimationActive={false} />
            </RadarChart>
          </ResponsiveContainer>
        </div>
      ) : (
        <p className="rounded-2xl border border-dashed border-line px-4 py-10 text-center text-sm text-muted">{t("goals.wheelEmpty")}</p>
      )}
      <div className="mt-3 flex items-center justify-between border-t border-line pt-4">
        <div className="text-sm text-muted">
          {t("goals.balance")}: <b className="text-lg text-ink">{avg ? avg.toFixed(1) : "–"} / 10</b>
        </div>
        <button className="btn" onClick={openModal}>{t("goals.rateNow")}</button>
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title={t("goals.rateNow")} width="max-w-md">
        <div className="max-h-[60vh] space-y-3.5 overflow-y-auto pr-1 scroll-soft">
          {areas.map((a) => (
            <div key={a.id}>
              <div className="mb-1 flex justify-between text-sm">
                <span>{a.emoji} {a.name}</span><b className="tabular-nums">{draft[a.id] ?? 5}</b>
              </div>
              <input
                type="range" min={1} max={10} step={1} className="slider w-full" value={draft[a.id] ?? 5}
                style={{ "--p": `${(((draft[a.id] ?? 5) - 1) / 9) * 100}%` } as React.CSSProperties}
                onChange={(e) => setDraft((d) => ({ ...d, [a.id]: Number(e.target.value) }))}
              />
            </div>
          ))}
        </div>
        <div className="mt-5 flex justify-end gap-2">
          <button className="btn" onClick={() => setOpen(false)}>{t("common.cancel")}</button>
          <button className="btn btn-primary" onClick={save}>{t("common.save")}</button>
        </div>
      </Modal>
    </Card>
  );
}
