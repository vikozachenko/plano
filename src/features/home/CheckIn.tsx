"use client";

import { useEffect, useRef, useState } from "react";
import { Card } from "@/components/ui";
import { useAuth, useT } from "@/providers";
import { supabase } from "@/lib/supabase/client";
import { unwrap, useDebouncedCallback, useLoad } from "@/lib/hooks";
import type { DayEntry } from "@/lib/types";
import type { Key } from "@/i18n/dict";

type Vals = { mood: number; energy: number; wellbeing: number; day_rating: number };
const DEFAULTS: Vals = { mood: 70, energy: 70, wellbeing: 80, day_rating: 70 };

const SLIDERS: { field: "mood" | "energy" | "wellbeing" | "day_rating"; label: Key; dot: string }[] = [
  { field: "mood", label: "home.mood", dot: "#52a2ff" },
  { field: "energy", label: "home.energy", dot: "#4fd1b0" },
  { field: "wellbeing", label: "home.health", dot: "#ef5a6f" },
  { field: "day_rating", label: "home.dayRating", dot: "#ffb86b" },
];

export function CheckIn({ date }: { date: string }) {
  const { t } = useT();
  const { user } = useAuth();
  const [vals, setVals] = useState<Vals>(DEFAULTS);
  const loadedFor = useRef<string | null>(null);

  const { data: entry, loading } = useLoad(
    async () =>
      (unwrap(await supabase().from("day_entries").select("*").eq("date", date).maybeSingle()) as DayEntry | null),
    [date],
    null as DayEntry | null,
  );

  // fill the form once the saved entry for this date has loaded
  useEffect(() => {
    if (loading || loadedFor.current === date) return;
    loadedFor.current = date;
    setVals(
      entry
        ? {
            mood: entry.mood ?? DEFAULTS.mood,
            energy: entry.energy ?? DEFAULTS.energy,
            wellbeing: entry.wellbeing ?? DEFAULTS.wellbeing,
            day_rating: entry.day_rating ?? DEFAULTS.day_rating,
          }
        : DEFAULTS,
    );
  }, [loading, entry, date]);

  const save = useDebouncedCallback(async (v: Vals) => {
    if (!user) return;
    await supabase().from("day_entries").upsert(
      { user_id: user.id, date, ...v },
      { onConflict: "user_id,date" },
    );
  }, 600);

  function update(patch: Partial<Vals>) {
    const next = { ...vals, ...patch };
    setVals(next);
    save(next);
  }

  return (
    <Card className="flex flex-col" title={t("home.checkin")} icon={<span className="text-xl leading-none">🌙</span>}>
      <div className="flex flex-1 flex-col justify-around gap-4">
        {SLIDERS.map(({ field, label, dot }) => (
          <div key={field} className="grid grid-cols-[110px_1fr_44px] items-center gap-3 text-[15px] sm:grid-cols-[120px_1fr_48px]">
            <span className="flex items-center gap-2">
              <i className="h-2.5 w-2.5 rounded-full" style={{ background: dot }} />
              {t(label)}
            </span>
            <input
              type="range" min={0} max={100} className="slider" value={vals[field]}
              style={{ ["--p" as string]: `${vals[field]}%` }}
              onChange={(e) => update({ [field]: Number(e.target.value) } as Partial<Vals>)}
            />
            <span className="text-right font-medium tabular-nums">{vals[field]}%</span>
          </div>
        ))}
      </div>
    </Card>
  );
}
