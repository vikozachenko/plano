"use client";

import { useEffect, useMemo, useState } from "react";
import { CalendarClock, ChevronDown, ChevronUp, X } from "lucide-react";
import clsx from "clsx";
import { Card, Empty } from "@/components/ui";
import { useT, useUi } from "@/providers";
import { supabase } from "@/lib/supabase/client";
import { unwrap, useLoad } from "@/lib/hooks";
import { fromMin, hm, iso, toMin } from "@/lib/dates";
import type { DayBlock } from "@/lib/types";

const HOUR_H = 60;

export function DayPlan({ date, title, collapsible = false, onOpenChange }: { date: string; title?: string; collapsible?: boolean; onOpenChange?: (open: boolean) => void }) {
  const { t } = useT();
  const { openAdd } = useUi();
  const { data: blocks, setData } = useLoad(
    async () =>
      unwrap(await supabase().from("day_blocks").select("*").eq("date", date).order("start_time")) as DayBlock[],
    [date],
    [] as DayBlock[],
  );

  const [open, setOpenState] = useState(!collapsible);
  const setOpen = (v: boolean) => { setOpenState(v); onOpenChange?.(v); };
  const isToday = date === iso(new Date());
  const [nowMin, setNowMin] = useState(() => new Date().getHours() * 60 + new Date().getMinutes());
  useEffect(() => {
    const id = setInterval(() => setNowMin(new Date().getHours() * 60 + new Date().getMinutes()), 30000);
    return () => clearInterval(id);
  }, []);

  const { startH, endH } = useMemo(() => {
    let s = 8, e = 22;
    for (const b of blocks) {
      s = Math.min(s, Math.floor(toMin(hm(b.start_time)) / 60));
      const end = b.end_time ? toMin(hm(b.end_time)) : toMin(hm(b.start_time)) + 60;
      e = Math.max(e, Math.ceil(end / 60));
    }
    return { startH: s, endH: Math.min(24, e) };
  }, [blocks]);

  const hours = Array.from({ length: endH - startH + 1 }, (_, i) => startH + i);
  const top = (min: number) => ((min - startH * 60) / 60) * HOUR_H;

  async function toggle(b: DayBlock) {
    setData((list) => list.map((x) => (x.id === b.id ? { ...x, done: !x.done } : x)));
    await supabase().from("day_blocks").update({ done: !b.done }).eq("id", b.id);
  }
  async function remove(b: DayBlock) {
    setData((list) => list.filter((x) => x.id !== b.id));
    await supabase().from("day_blocks").delete().eq("id", b.id);
  }

  if (collapsible && !open) {
    const pending = blocks.filter((b) => !b.done);
    const next = pending.find((b) => toMin(hm(b.start_time)) >= nowMin) ?? pending[0];
    return (
      <Card title={title ?? t("home.dayPlan")} icon={<CalendarClock size={20} className="text-violet" />}
        action={<button className="icon-btn" onClick={() => setOpen(true)} aria-label={t("home.expand")}><ChevronDown size={18} /></button>}>
        <button className="block w-full text-left" onClick={() => setOpen(true)}>
          <div className="text-[15px] font-medium">{t("home.blocksCount", { n: blocks.length })}</div>
          <div className="mt-1 truncate text-sm text-muted">
            {blocks.length === 0 ? t("home.emptyDay") : next ? `${t("home.next")}: ${hm(next.start_time)} · ${next.title}` : t("home.allDone")}
          </div>
        </button>
      </Card>
    );
  }

  return (
    <Card title={title ?? t("home.dayPlan")} icon={<CalendarClock size={20} className="text-violet" />}
      action={collapsible ? <button className="icon-btn" onClick={() => setOpen(false)} aria-label={t("home.collapse")}><ChevronUp size={18} /></button> : undefined}>
      <div className="relative" style={{ height: (endH - startH) * HOUR_H + 14 }}>
        {hours.map((h) => (
          <div key={h} className="absolute inset-x-0" style={{ top: (h - startH) * HOUR_H }}>
            <div className="flex items-center gap-3">
              <span className="w-11 shrink-0 text-right text-[13px] tabular-nums text-faint">{fromMin(h * 60)}</span>
              <span className="h-px flex-1 bg-line" />
            </div>
            {h < endH && (
              <button
                aria-label={`${fromMin(h * 60)}`}
                onClick={() => openAdd({ date, start: fromMin(h * 60) })}
                className="absolute left-14 right-0 top-0 rounded-xl transition hover:bg-accent/5"
                style={{ height: HOUR_H }}
              />
            )}
          </div>
        ))}

        <div className="pointer-events-none absolute inset-y-0 left-14 right-0">
          {blocks.map((b) => {
            const s = toMin(hm(b.start_time));
            const e = b.end_time ? toMin(hm(b.end_time)) : s + 60;
            const h = Math.max(46, ((e - s) / 60) * HOUR_H - 6);
            return (
              <div
                key={b.id}
                className={clsx(
                  "group pointer-events-auto absolute inset-x-0 flex gap-3 rounded-2xl border px-3 py-2 transition",
                  b.done ? "border-violet/25" : "border-line bg-white/70 dark:bg-white/5",
                )}
                style={{
                  top: top(s) + 5, height: h,
                  background: b.done
                    ? "linear-gradient(120deg, color-mix(in srgb, var(--accent) 14%, transparent), color-mix(in srgb, var(--violet) 18%, transparent))"
                    : undefined,
                }}
              >
                <input type="checkbox" className="cbx mt-0.5" checked={b.done} onChange={() => toggle(b)} />
                <div className="min-w-0 flex-1">
                  <div className="text-xs tabular-nums text-muted">
                    {hm(b.start_time)}{b.end_time ? ` – ${hm(b.end_time)}` : ""}
                  </div>
                  <div className={clsx("truncate text-[15px] font-medium", b.done && "opacity-80")}>{b.title}</div>
                </div>
                <button
                  onClick={() => remove(b)}
                  className="self-start rounded-lg p-1 text-faint opacity-0 transition hover:text-danger group-hover:opacity-100"
                  aria-label={t("common.delete")}
                >
                  <X size={14} />
                </button>
              </div>
            );
          })}

          {isToday && nowMin >= startH * 60 && nowMin <= endH * 60 && (
            <div className="absolute inset-x-0 flex items-center gap-2" style={{ top: top(nowMin) }}>
              <span className="h-px flex-1" style={{ background: "var(--grad)" }} />
              <span className="h-3 w-3 rounded-full border-2 border-white bg-violet shadow" />
              <span className="text-xs font-semibold text-violet">{t("home.now")} · {fromMin(nowMin)}</span>
            </div>
          )}
        </div>
      </div>
      {blocks.length === 0 && <Empty>{t("home.emptyDay")}</Empty>}
    </Card>
  );
}
