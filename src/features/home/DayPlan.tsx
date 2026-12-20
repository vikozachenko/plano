"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { CalendarClock, ChevronDown, ChevronUp, GripVertical, X } from "lucide-react";
import clsx from "clsx";
import { Card, Empty } from "@/components/ui";
import { useT, useUi } from "@/providers";
import { supabase } from "@/lib/supabase/client";
import { unwrap, useLoad } from "@/lib/hooks";
import { fromMin, hm, iso, toMin } from "@/lib/dates";
import { BlockForm } from "@/features/home/BlockForm";
import { useCategories } from "@/lib/categories";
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

  const cats = useCategories();
  const [editing, setEditing] = useState<DayBlock | null>(null);
  const [drag, setDrag] = useState<{ id: string; s: number; e: number } | null>(null);
  const ref = useRef<{ id: string; mode: "move" | "resize"; y0: number; s0: number; e0: number; moved: boolean; cur: { s: number; e: number } } | null>(null);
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

  const span = (b: DayBlock) => { const s = toMin(hm(b.start_time)); return { s, e: b.end_time ? toMin(hm(b.end_time)) : s + 60 }; };
  function down(ev: React.PointerEvent<HTMLElement>, b: DayBlock, mode: "move" | "resize") {
    const grip = !!(ev.target as HTMLElement).closest("[data-grip]");
    if ((ev.target as HTMLElement).closest("input,button")) return;
    if (ev.pointerType !== "mouse" && !grip && mode === "move") { ref.current = { id: b.id, mode, y0: ev.clientY, ...span(b), s0: span(b).s, e0: span(b).e, moved: false, cur: span(b) }; return; }
    ev.currentTarget.setPointerCapture(ev.pointerId);
    const { s, e } = span(b);
    ref.current = { id: b.id, mode, y0: ev.clientY, s0: s, e0: e, moved: false, cur: { s, e } };
  }
  function move(ev: React.PointerEvent) {
    const d = ref.current; if (!d || !ev.currentTarget.hasPointerCapture(ev.pointerId)) return;
    const dy = ev.clientY - d.y0;
    if (!d.moved && Math.abs(dy) < 4) return;
    d.moved = true;
    const dm = Math.round(((dy / HOUR_H) * 60) / 15) * 15;
    if (d.mode === "move") { const len = d.e0 - d.s0; const s = Math.max(0, Math.min(24 * 60 - len, d.s0 + dm)); d.cur = { s, e: s + len }; }
    else d.cur = { s: d.s0, e: Math.min(24 * 60, Math.max(d.s0 + 15, d.e0 + dm)) };
    setDrag({ id: d.id, ...d.cur });
  }
  async function up(b: DayBlock) {
    const d = ref.current; ref.current = null;
    if (!d) return;
    setDrag(null);
    if (!d.moved) { setEditing(b); return; }
    const patch = { start_time: fromMin(d.cur.s), end_time: fromMin(d.cur.e) };
    setData((list) => list.map((x) => (x.id === b.id ? { ...x, ...patch } : x)));
    await supabase().from("day_blocks").update(patch).eq("id", b.id);
  }

  // side-by-side lanes for overlapping blocks
  const lanes = useMemo(() => {
    const items = blocks.map((b) => ({ id: b.id, ...(() => { const s = toMin(hm(b.start_time)); return { s, e: Math.max(s + 30, b.end_time ? toMin(hm(b.end_time)) : s + 60) }; })() })).sort((a, b) => a.s - b.s || a.e - b.e);
    const out = new Map<string, { lane: number; n: number }>();
    let cluster: typeof items = []; let clusterEnd = -1;
    const flush = () => {
      const ends: number[] = [];
      for (const it of cluster) { let l = ends.findIndex((e) => e <= it.s); if (l < 0) { l = ends.length; ends.push(it.e); } else ends[l] = it.e; out.set(it.id, { lane: l, n: 0 }); }
      for (const it of cluster) out.get(it.id)!.n = ends.length;
      cluster = [];
    };
    for (const it of items) { if (cluster.length && it.s >= clusterEnd) { flush(); clusterEnd = -1; } cluster.push(it); clusterEnd = Math.max(clusterEnd, it.e); }
    if (cluster.length) flush();
    return out;
  }, [blocks]);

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
      <Card className="flex flex-col" title={title ?? t("home.dayPlan")} icon={<CalendarClock size={20} className="text-violet" />}
        action={<button className="icon-btn" onClick={() => setOpen(true)} aria-label={t("home.expand")}><ChevronDown size={18} /></button>}>
        <button className="block w-full text-left" onClick={() => setOpen(true)}>
          <div className="text-[15px] font-medium">{t("home.blocksCount", { n: blocks.length })}</div>
          <div className="mt-1 truncate text-sm text-muted">
            {blocks.length === 0 ? t("home.emptyDay") : next ? `${t("home.next")}: ${hm(next.start_time)} · ${next.title}` : t("home.allDone")}
          </div>
        </button>
        {pending.length > 0 && (
          <ul className="mt-4 space-y-2.5">
            {(pending.some((b) => toMin(hm(b.start_time)) >= nowMin) ? pending.filter((b) => toMin(hm(b.start_time)) >= nowMin) : pending).slice(0, 5).map((b) => (
              <li key={b.id} className="flex items-center gap-3 text-[15px]">
                <i className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: b.color ?? cats.find(b.category)?.color ?? "#52a2ff" }} />
                <span className="w-12 shrink-0 tabular-nums text-muted">{hm(b.start_time)}</span>
                <span className="truncate">{b.title}</span>
              </li>
            ))}
          </ul>
        )}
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
            const own = span(b);
            const dg = drag?.id === b.id ? drag : null;
            const st = dg ? dg.s : own.s, en = dg ? dg.e : own.e;
            const h = Math.max(46, ((en - st) / 60) * HOUR_H - 6);
            const ln = lanes.get(b.id) ?? { lane: 0, n: 1 };
            const color = b.color ?? cats.find(b.category)?.color ?? "#52a2ff";
            return (
              <div
                key={b.id}
                onPointerDown={(e) => down(e, b, "move")} onPointerMove={move} onPointerUp={() => up(b)} onPointerCancel={() => { ref.current = null; setDrag(null); }}
                className={clsx(
                  "group pointer-events-auto absolute flex select-none gap-2 rounded-2xl border px-2.5 py-2 transition-shadow",
                  dg ? "z-20 cursor-grabbing shadow-lg" : "cursor-grab",
                  b.done ? "border-violet/25" : "border-line bg-white/70 dark:bg-white/5",
                )}
                style={{
                  top: top(st) + 5, height: h, left: `${(ln.lane / ln.n) * 100}%`, width: `calc(${100 / ln.n}% - ${ln.n > 1 ? 4 : 0}px)`,
                  borderLeft: `4px solid ${color}`,
                  background: b.done
                    ? "linear-gradient(120deg, color-mix(in srgb, var(--accent) 14%, transparent), color-mix(in srgb, var(--violet) 18%, transparent))"
                    : undefined,
                }}
              >
                <span data-grip className="touch-none self-center text-faint" style={{ touchAction: "none" }} title={t("block.drag")}><GripVertical size={14} /></span>
                <input type="checkbox" className="cbx mt-0.5" checked={b.done} onChange={() => toggle(b)} />
                <div className="min-w-0 flex-1">
                  <div className="text-xs tabular-nums text-muted">{fromMin(st)} – {fromMin(en)}</div>
                  <div className={clsx("truncate text-[15px] font-medium", b.done && "opacity-80")}>{b.title}</div>
                </div>
                <button
                  onClick={() => remove(b)}
                  className="self-start rounded-lg p-1 text-faint opacity-0 transition hover:text-danger group-hover:opacity-100"
                  aria-label={t("common.delete")}
                >
                  <X size={14} />
                </button>
                <span onPointerDown={(e) => { e.stopPropagation(); down(e, b, "resize"); }} onPointerMove={move} onPointerUp={(e) => { e.stopPropagation(); up(b); }}
                  className="absolute inset-x-6 bottom-0 h-2 cursor-ns-resize rounded-full opacity-0 transition group-hover:opacity-100" style={{ background: color }} />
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
      <BlockForm block={editing} onClose={() => setEditing(null)} />
    </Card>
  );
}
