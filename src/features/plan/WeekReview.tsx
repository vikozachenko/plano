"use client";

import { useEffect, useRef, useState } from "react";
import { NotebookPen, Star } from "lucide-react";
import { Card, Progress } from "@/components/ui";
import { useAuth, useT } from "@/providers";
import { supabase } from "@/lib/supabase/client";
import { unwrap, useDebouncedCallback, useLoad } from "@/lib/hooks";
import type { WeeklyReview } from "@/lib/types";
import type { Key } from "@/i18n/dict";
import { useProductivity } from "@/features/home/productivity";

type Vals = { wins: string; lessons: string; next_focus: string; rating: number | null };

export function WeekReview({ weekStart }: { weekStart: string }) {
  const { t } = useT();
  const { user } = useAuth();
  const [vals, setVals] = useState<Vals>({ wins: "", lessons: "", next_focus: "", rating: null });
  const filled = useRef<string | null>(null);

  const { data: row, loading } = useLoad(
    async () =>
      unwrap(
        await supabase().from("weekly_reviews").select("*").eq("week_start", weekStart).maybeSingle(),
      ) as WeeklyReview | null,
    [weekStart],
    null as WeeklyReview | null,
  );
  const { data: prod } = useProductivity(weekStart);

  useEffect(() => {
    if (loading || filled.current === weekStart) return;
    filled.current = weekStart;
    setVals({
      wins: row?.wins ?? "", lessons: row?.lessons ?? "",
      next_focus: row?.next_focus ?? "", rating: row?.rating ?? null,
    });
  }, [loading, row, weekStart]);

  const save = useDebouncedCallback(async (v: Vals) => {
    if (!user) return;
    await supabase().from("weekly_reviews").upsert(
      { user_id: user.id, week_start: weekStart, ...v },
      { onConflict: "user_id,week_start" },
    );
  }, 700);
  function update(patch: Partial<Vals>) {
    const next = { ...vals, ...patch };
    setVals(next);
    save(next);
  }

  const fields: { f: "wins" | "lessons" | "next_focus"; label: Key; emoji: string }[] = [
    { f: "wins", label: "plan.wins", emoji: "✨" },
    { f: "lessons", label: "plan.lessons", emoji: "💡" },
    { f: "next_focus", label: "plan.nextFocus", emoji: "🎯" },
  ];
  const stars = (vals.rating ?? 0) / 20;

  return (
    <Card
      title={<span>{t("plan.review")}<span className="block text-sm font-normal text-muted">{t("plan.reviewSub")}</span></span>}
      icon={<NotebookPen size={22} className="text-violet" />}
    >
      <div className="space-y-3.5">
        {fields.map(({ f, label, emoji }) => (
          <label key={f} className="block">
            <span className="mb-1 flex items-center gap-1.5 text-sm font-semibold">{emoji} {t(label)}</span>
            <textarea
              rows={2} className="field resize-none" value={vals[f]}
              onChange={(e) => update({ [f]: e.target.value } as Partial<Vals>)}
            />
          </label>
        ))}
      </div>

      <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <div className="mb-1 text-sm">{t("plan.rating")}</div>
          <div className="flex items-center gap-2">
            <div className="flex">
              {[1, 2, 3, 4, 5].map((n) => (
                <button key={n} onClick={() => update({ rating: n * 20 })} aria-label={`${n}`}>
                  <Star size={22} className={stars >= n - 0.25 ? "fill-amber text-amber" : "text-faint"} />
                </button>
              ))}
            </div>
            {vals.rating != null && <span className="font-semibold tabular-nums">{stars.toFixed(1)}/5</span>}
          </div>
        </div>
        <div>
          <div className="mb-2 flex justify-between text-sm">
            <span>{t("plan.productivity")}</span>
            <span className="font-semibold tabular-nums">{prod.weekPct}%</span>
          </div>
          <Progress value={prod.weekPct} />
        </div>
      </div>
    </Card>
  );
}
