"use client";

import { addDays, endOfMonth, endOfWeek, format, startOfMonth, startOfWeek } from "date-fns";
import clsx from "clsx";
import { Card } from "@/components/ui";
import { useAuth, useT } from "@/providers";
import { supabase } from "@/lib/supabase/client";
import { unwrap, useLoad } from "@/lib/hooks";
import { cap, iso } from "@/lib/dates";
import type { DayBlock } from "@/lib/types";
import { blockColor } from "./WeekGrid";

export function MonthView({ anchor, onPick }: { anchor: Date; onPick: (d: Date) => void }) {
  const { df } = useT();
  const { profile } = useAuth();
  const wso = profile?.week_starts_on ?? 1;
  const first = startOfWeek(startOfMonth(anchor), { weekStartsOn: wso });
  const last = endOfWeek(endOfMonth(anchor), { weekStartsOn: wso });
  const total = Math.round((last.getTime() - first.getTime()) / 86400000) + 1;
  const days = Array.from({ length: total }, (_, i) => addDays(first, i));
  const today = iso(new Date());

  const { data: blocks } = useLoad(
    async () =>
      unwrap(
        await supabase().from("day_blocks").select("*").gte("date", iso(first)).lte("date", iso(last)),
      ) as DayBlock[],
    [iso(first), iso(last)],
    [] as DayBlock[],
  );

  return (
    <Card title={cap(format(anchor, "LLLL yyyy", { locale: df }))}>
      <div className="grid grid-cols-7 gap-1.5 text-center text-xs font-medium text-muted">
        {days.slice(0, 7).map((d) => <div key={iso(d)} className="py-1">{cap(format(d, "EEEEEE", { locale: df }))}</div>)}
      </div>
      <div className="mt-1 grid grid-cols-7 gap-1.5">
        {days.map((d) => {
          const key = iso(d);
          const list = blocks.filter((b) => b.date === key);
          const inMonth = d.getMonth() === anchor.getMonth();
          return (
            <button
              key={key} onClick={() => onPick(d)}
              className={clsx(
                "min-h-[74px] rounded-2xl border p-2 text-left transition hover:bg-accent/10",
                key === today ? "border-accent bg-accent/10" : "border-line bg-white/40 dark:bg-white/5",
                !inMonth && "opacity-40",
              )}
            >
              <div className={clsx("text-sm font-semibold", key === today && "text-accent")}>{format(d, "d")}</div>
              <div className="mt-1 flex flex-wrap gap-1">
                {list.slice(0, 6).map((b) => (
                  <i key={b.id} className="h-2 w-2 rounded-full" style={{ background: blockColor(b) }} />
                ))}
              </div>
              {list.length > 0 && <div className="mt-1 text-[11px] text-muted">{list.length}</div>}
            </button>
          );
        })}
      </div>
    </Card>
  );
}
