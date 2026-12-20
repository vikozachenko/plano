"use client";

import { useMemo, useRef, useState } from "react";
import { addDays, format } from "date-fns";
import { CalendarRange, Check, X } from "lucide-react";
import clsx from "clsx";
import { Card } from "@/components/ui";
import { useT, useUi } from "@/providers";
import { supabase } from "@/lib/supabase/client";
import { unwrap, useLoad } from "@/lib/hooks";
import { cap, fromISO, fromMin, hm, iso, toMin, weekDays } from "@/lib/dates";
import { CATEGORY_COLOR } from "@/lib/colors";
import type { DayBlock } from "@/lib/types";

const HOUR_H = 56;
const LABEL_W = 52;

export function blockColor(b: Pick<DayBlock, "color" | "category">) {
  return b.color ?? (b.category ? CATEGORY_COLOR[b.category] : undefined) ?? "#52a2ff";
}

export function WeekGrid({ weekStart }: { weekStart: string }) {
  const { t, df } = useT();
  const { openAdd, bump } = useUi();
  const start = fromISO(weekStart);
  const days = weekDays(start);
  const end = iso(addDays(start, 6));
  const today = iso(new Date());

  const { data: blocks, setData } = useLoad(
    async () =>
      unwrap(
        await supabase().from("day_blocks").select("*").gte("date", weekStart).lte("date", end).order("start_time"),
      ) as DayBlock[],
    [weekStart],
    [] as DayBlock[],
  );

  const { startH, endH } = useMemo(() => {
    let s = 8, e = 20;
    for (const b of blocks) {
      s = Math.min(s, Math.floor(toMin(hm(b.start_time)) / 60));
      const en = b.end_time ? toMin(hm(b.end_time)) : toMin(hm(b.start_time)) + 60;
      e = Math.max(e, Math.ceil(en / 60));
    }
    return { startH: s, endH: Math.min(24, e) };
  }, [blocks]);
  const hours = Array.from({ length: endH - startH + 1 }, (_, i) => startH + i);

  async function toggle(b: DayBlock) {
    setData((l) => l.map((x) => (x.id === b.id ? { ...x, done: !x.done } : x)));
    await supabase().from("day_blocks").update({ done: !b.done }).eq("id", b.id);
  }
  const gridRef = useRef<HTMLDivElement>(null);
  const [drag, setDrag] = useState<{ id: string; date: string; start: number; end: number } | null>(null);
  function startDrag(ev: React.PointerEvent, b: DayBlock) {
    if (ev.button !== 0 || (ev.target as HTMLElement).closest("button")) return;
    const box = gridRef.current?.getBoundingClientRect();
    if (!box) return;
    const colW = box.width / 7;
    const s0 = toMin(hm(b.start_time));
    const len = (b.end_time ? toMin(hm(b.end_time)) : s0 + 60) - s0;
    const d0 = days.findIndex((d) => iso(d) === b.date);
    const sx = ev.clientX, sy = ev.clientY;
    let moved = false, cur = { date: b.date, start: s0 };
    const move = (e: PointerEvent) => {
      if (!moved && Math.hypot(e.clientX - sx, e.clientY - sy) < 5) return;
      moved = true;
      const di = Math.min(6, Math.max(0, d0 + Math.round((e.clientX - sx) / colW)));
      const start = Math.min(24 * 60 - len, Math.max(0, Math.round((s0 + ((e.clientY - sy) / HOUR_H) * 60) / 15) * 15));
      cur = { date: iso(days[di]), start };
      setDrag({ id: b.id, date: cur.date, start, end: start + len });
    };
    const up = async () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      setDrag(null);
      if (!moved || (cur.date === b.date && cur.start === s0)) return;
      const st = fromMin(cur.start), en = b.end_time ? fromMin(cur.start + len) : null;
      setData((l) => l.map((x) => (x.id === b.id ? { ...x, date: cur.date, start_time: st, end_time: en } : x)));
      await supabase().from("day_blocks").update({ date: cur.date, start_time: st, end_time: en }).eq("id", b.id);
      bump();
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  }
  async function remove(b: DayBlock) {
    setData((l) => l.filter((x) => x.id !== b.id));
    await supabase().from("day_blocks").delete().eq("id", b.id);
  }

  return (
    <Card
      title={t("plan.schedule")}
      icon={<CalendarRange size={20} className="text-accent" />}
      action={
        <span className="text-sm text-muted">
          {cap(format(days[0], "EEEEEE", { locale: df }))} – {cap(format(days[6], "EEEEEE", { locale: df }))}
        </span>
      }
    >
      <div className="scroll-soft overflow-x-auto">
        <div className="min-w-[760px]">
          {/* day headers */}
          <div className="flex">
            <div style={{ width: LABEL_W }} />
            <div className="grid flex-1 grid-cols-7">
              {days.map((d) => {
                const isToday = iso(d) === today;
                return (
                  <div key={iso(d)} className={clsx("rounded-t-2xl py-2 text-center", isToday && "bg-accent/10")}>
                    <div className="text-sm text-muted">{cap(format(d, "EEEEEE", { locale: df }))}</div>
                    <div className={clsx("text-xl font-semibold", isToday && "text-accent")}>{format(d, "d")}</div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* hours + columns */}
          <div className="relative flex" style={{ height: (endH - startH) * HOUR_H + 10 }}>
            <div className="relative" style={{ width: LABEL_W }}>
              {hours.map((h) => (
                <span key={h} className="absolute -translate-y-1/2 text-[12px] tabular-nums text-faint" style={{ top: (h - startH) * HOUR_H }}>
                  {fromMin(h * 60)}
                </span>
              ))}
            </div>
            <div ref={gridRef} className="relative grid flex-1 grid-cols-7">
              {hours.map((h) => (
                <span key={h} className="pointer-events-none absolute inset-x-0 h-px bg-line" style={{ top: (h - startH) * HOUR_H }} />
              ))}
              {days.map((d) => {
                const key = iso(d);
                const list = blocks.map((b) => (drag?.id === b.id ? { ...b, date: drag.date, start_time: fromMin(drag.start), end_time: b.end_time ? fromMin(drag.end) : null } : b)).filter((b) => b.date === key);
                return (
                  <div
                    key={key}
                    className={clsx("relative cursor-cell border-l border-line", key === today && "bg-accent/[0.06]")}
                    onClick={(e) => {
                      const y = e.clientY - e.currentTarget.getBoundingClientRect().top;
                      const hour = Math.min(endH - 1, startH + Math.floor(y / HOUR_H));
                      openAdd({ date: key, start: fromMin(hour * 60) });
                    }}
                  >
                    {list.map((b) => {
                      const s = toMin(hm(b.start_time));
                      const e = b.end_time ? toMin(hm(b.end_time)) : s + 60;
                      const c = blockColor(b);
                      return (
                        <div
                          key={b.id}
                          onPointerDown={(ev) => startDrag(ev, b)}
                          onClick={(ev) => ev.stopPropagation()}
                          className={clsx(
                            "group absolute inset-x-1 cursor-grab touch-none select-none overflow-hidden rounded-xl border px-2 py-1 text-[12.5px] leading-tight transition hover:z-10 hover:shadow-md",
                            b.done && "opacity-60",
                          )}
                          style={{
                            top: ((s - startH * 60) / 60) * HOUR_H + 2,
                            height: Math.max(30, ((e - s) / 60) * HOUR_H - 4),
                            background: `linear-gradient(135deg, color-mix(in srgb, ${c} 18%, var(--glass-strong)), color-mix(in srgb, ${c} 8%, var(--glass-strong)))`,
                            borderColor: `color-mix(in srgb, ${c} 38%, transparent)`,
                          }}
                        >
                          <div className="flex items-center gap-1 font-semibold tabular-nums">
                            {hm(b.start_time)}
                            <button
                              className={clsx("grid h-4 w-4 place-items-center rounded border", b.done ? "border-[#2fb36a] bg-[#2fb36a]/20" : "border-line")}
                              onClick={(ev) => { ev.stopPropagation(); toggle(b); }}
                              aria-label="done"
                            >{b.done && <Check size={11} className="text-[#2fb36a]" />}</button>
                          </div>
                          <div className={clsx("line-clamp-3", b.done && "line-through")}>{b.title}</div>
                          <button
                            className="absolute right-1 top-1 rounded p-0.5 text-faint opacity-0 hover:text-danger group-hover:opacity-100"
                            onClick={(ev) => { ev.stopPropagation(); remove(b); }}
                            aria-label={t("common.delete")}
                          ><X size={12} /></button>
                        </div>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </Card>
  );
}
