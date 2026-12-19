"use client";

import { useEffect } from "react";
import { format } from "date-fns";
import { useAuth, useT, useUi } from "@/providers";
import { cap, iso, weekStartOf } from "@/lib/dates";
import { DayPlan } from "@/features/home/DayPlan";
import { Priorities } from "@/features/home/Priorities";
import { HabitsToday } from "@/features/home/HabitsToday";
import { CheckIn } from "@/features/home/CheckIn";
import { WeekStats } from "@/features/home/WeekStats";
import { QuoteCard } from "@/features/home/QuoteCard";

export default function HomePage() {
  const { t, df } = useT();
  const { profile } = useAuth();
  const { setHeader } = useUi();
  const now = new Date();
  const date = iso(now);
  const h = now.getHours();
  const greet = h < 5 ? "greet.night" : h < 12 ? "greet.morning" : h < 18 ? "greet.day" : "greet.evening";
  const name = profile?.display_name?.split(" ")[0] ?? "";

  useEffect(() => {
    setHeader({
      title: `${t(greet)}${name ? `, ${name}` : ""}! ✨`,
      subtitle: cap(format(now, "EEEE, d MMMM", { locale: df })),
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [t, name, df]);

  return (
    <div className="grid grid-cols-1 gap-5 xl:grid-cols-[1.05fr_1.1fr_1fr]">
      <DayPlan date={date} />
      <div className="space-y-5">
        <Priorities date={date} />
        <HabitsToday date={date} />
      </div>
      <div className="space-y-5">
        <CheckIn date={date} />
        <WeekStats weekStart={iso(weekStartOf(now, profile?.week_starts_on ?? 1))} />
        <QuoteCard />
      </div>
    </div>
  );
}
