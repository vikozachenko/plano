"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { Empty } from "@/components/ui";
import { useAuth, useT } from "@/providers";
import { supabase } from "@/lib/supabase/client";
import { unwrap, useLoad } from "@/lib/hooks";
import { pct } from "@/lib/dates";
import type { Goal, LifeArea, Milestone, VisionBoard as Board, VisionItem, WheelScore, WheelSnapshot } from "@/lib/types";
import { GoalCard } from "@/features/goals/GoalCard";
import { GoalForm } from "@/features/goals/GoalForm";
import { Wheel } from "@/features/goals/Wheel";
import { VisionBoard } from "@/features/goals/VisionBoard";
import { DEFAULT_AREAS, goalProgress } from "@/features/goals/areas";

type Data = {
  areas: LifeArea[]; goals: Goal[]; milestones: Milestone[];
  snapshots: WheelSnapshot[]; scores: WheelScore[]; board: Board | null; items: VisionItem[];
};
const EMPTY: Data = { areas: [], goals: [], milestones: [], snapshots: [], scores: [], board: null, items: [] };

export default function GoalsPage() {
  const { t } = useT();
  const { user } = useAuth();
  const [year, setYear] = useState(new Date().getFullYear());
  const [form, setForm] = useState<{ open: boolean; goal: Goal | null }>({ open: false, goal: null });

  const { data, loading } = useLoad<Data>(async () => {
    const sb = supabase();
    let areas = unwrap(await sb.from("life_areas").select("*").order("position")) as LifeArea[];
    if (areas.length === 0 && user) {
      await sb.from("life_areas").insert(DEFAULT_AREAS.map((a, i) => ({ ...a, user_id: user.id, position: i })));
      areas = unwrap(await sb.from("life_areas").select("*").order("position")) as LifeArea[];
    }
    const goals = unwrap(await sb.from("goals").select("*").eq("year", year).order("created_at")) as Goal[];
    const milestones = unwrap(await sb.from("goal_milestones").select("*").order("position")) as Milestone[];
    const snapshots = unwrap(await sb.from("wheel_snapshots").select("*").order("taken_on", { ascending: false }).limit(2)) as WheelSnapshot[];
    const scores = snapshots.length
      ? (unwrap(await sb.from("wheel_scores").select("*").in("snapshot_id", snapshots.map((s) => s.id))) as WheelScore[])
      : [];
    const board = (unwrap(await sb.from("vision_boards").select("*").eq("year", year).limit(1)) as Board[])[0] ?? null;
    const items = board ? (unwrap(await sb.from("vision_items").select("*").eq("board_id", board.id)) as VisionItem[]) : [];
    return { areas, goals, milestones, snapshots, scores, board, items };
  }, [year, user?.id], EMPTY);

  const rows = data.goals.map((g) => {
    const ms = data.milestones.filter((m) => m.goal_id === g.id);
    return { goal: g, ms, progress: goalProgress(g, ms) };
  });
  const doneGoals = rows.filter((r) => r.progress >= 100 || r.goal.status === "done").length;
  const overall = rows.length ? Math.round(rows.reduce((s, r) => s + r.progress, 0) / rows.length) : 0;

  return (
    <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
      <section className="glass p-5 sm:p-6">
        <header className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button className="icon-btn !h-9 !w-9" onClick={() => setYear(year - 1)} aria-label="prev"><ChevronLeft size={16} /></button>
            <h1 className="text-xl font-bold">{t("goals.heading", { year })} ✨</h1>
            <button className="icon-btn !h-9 !w-9" onClick={() => setYear(year + 1)} aria-label="next"><ChevronRight size={16} /></button>
          </div>
          <div className="flex items-center gap-2">
            <span className="chip !px-3.5 !py-1.5 text-sm">{t("goals.overall", { p: overall, a: doneGoals, b: rows.length })}</span>
            <button className="btn btn-primary" onClick={() => setForm({ open: true, goal: null })}><Plus size={16} /> {t("goals.new")}</button>
          </div>
        </header>

        {!loading && rows.length === 0 ? (
          <Empty>{t("goals.empty")}</Empty>
        ) : (
          <div className="space-y-4">
            {rows.map(({ goal, ms, progress }) => (
              <GoalCard key={goal.id} goal={goal} area={data.areas.find((a) => a.id === goal.area_id)} milestones={ms}
                progress={progress} onEdit={() => setForm({ open: true, goal })} />
            ))}
          </div>
        )}
      </section>

      <div className="space-y-5">
        <Wheel year={year} areas={data.areas} snapshots={data.snapshots} scores={data.scores} />
        <VisionBoard board={data.board} items={data.items} year={year} />
      </div>

      <GoalForm open={form.open} goal={form.goal} areas={data.areas} year={year} onClose={() => setForm({ open: false, goal: null })} />
    </div>
  );
}
