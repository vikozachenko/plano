"use client";

import { useEffect, useState } from "react";
import { format } from "date-fns";
import { useAuth, useT, useUi } from "@/providers";
import { cap, iso, weekStartOf } from "@/lib/dates";
import { DayPlan } from "@/features/home/DayPlan";
import { Priorities } from "@/features/home/Priorities";
import { HabitsToday } from "@/features/home/HabitsToday";
import { CheckIn } from "@/features/home/CheckIn";
import { WeekStats } from "@/features/home/WeekStats";
import { QuoteCard } from "@/features/home/QuoteCard";
import { WheelMini } from "@/features/home/WheelMini";
import clsx from "clsx";

export default function HomePage() {
  const { t, df } = useT();
  const { profile } = useAuth();
  const { setHeader } = useUi();
  const now = new Date();
  const date = iso(now);
  const name = profile?.display_name?.split(" ")[0] ?? "";

  useEffect(() => {
    setHeader({
      title: `${t("home.hello")}${name ? `, ${name}` : ""}! ✨`,
      subtitle: cap(format(now, "EEEE, d MMMM yyyy", { locale: df })),
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [t, name, df]);

  const [planOpen, setPlanOpen] = useState(false);
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-3 xl:auto-rows-[minmax(330px,auto)] [&>*]:min-w-0">
        <div className={clsx("flex [&>*]:w-full", planOpen && "xl:col-span-3")}><DayPlan date={date} collapsible onOpenChange={setPlanOpen} /></div>
        <Priorities date={date} />
        <HabitsToday date={date} />
      </div>
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-3 xl:auto-rows-[minmax(330px,auto)] [&>*]:min-w-0">
        <CheckIn date={date} />
        <WheelMini />
        <WeekStats weekStart={iso(weekStartOf(now, profile?.week_starts_on ?? 1))} />
      </div>
      <QuoteCard />
    </div>
  );
}
