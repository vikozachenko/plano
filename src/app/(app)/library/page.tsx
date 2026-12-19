"use client";

import { useState } from "react";
import { BarChart3, LayoutGrid, Library, Plus } from "lucide-react";
import { format, subDays } from "date-fns";
import clsx from "clsx";
import { Area, AreaChart, LabelList, ResponsiveContainer, XAxis, YAxis } from "recharts";
import { Card, Empty } from "@/components/ui";
import { useAuth, useT, useUi } from "@/providers";
import { supabase } from "@/lib/supabase/client";
import { unwrap, useLoad } from "@/lib/hooks";
import { fromISO, iso, weekStartOf } from "@/lib/dates";
import type { Book, ReadingLog } from "@/lib/types";
import { BookCover, Stars } from "@/features/library/parts";
import { BookForm } from "@/features/library/BookForm";

const TABS = ["want", "reading", "finished"] as const;
const hash = (s: string) => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);

function lsGet(k: string, d: number) { try { const v = localStorage.getItem(k); return v ? Number(v) : d; } catch { return d; } }

export default function LibraryPage() {
  const { t, df } = useT();
  const { user } = useAuth();
  const { bump } = useUi();
  const [tab, setTab] = useState<(typeof TABS)[number]>("reading");
  const [view, setView] = useState<"list" | "shelf">("list");
  const [form, setForm] = useState<{ open: boolean; book: Book | null }>({ open: false, book: null });
  const [yearGoal, setYearGoal] = useState(() => lsGet("plano.bookGoal", 36));
  const [add, setAdd] = useState<Record<string, string>>({});

  const { data, loading } = useLoad(async () => {
    const sb = supabase();
    const books = unwrap(await sb.from("books").select("*").order("created_at", { ascending: false })) as Book[];
    const logs = unwrap(await sb.from("reading_logs").select("*").gte("date", iso(subDays(new Date(), 14)))) as ReadingLog[];
    return { books, logs };
  }, [], { books: [] as Book[], logs: [] as ReadingLog[] });

  const count = (s: Book["status"]) => data.books.filter((b) => b.status === s).length;
  const shown = data.books.filter((b) => b.status === tab);
  const year = String(new Date().getFullYear());
  const finishedYear = data.books.filter((b) => b.status === "finished" && (b.finished_on ?? "").startsWith(year));
  const rated = data.books.filter((b) => b.rating != null && b.status === "finished");
  const avg = rated.length ? rated.reduce((s, b) => s + (b.rating ?? 0), 0) / rated.length : 0;
  const goalPct = Math.min(100, Math.round((finishedYear.length / yearGoal) * 100));

  const ws = weekStartOf(new Date(), 1);
  const week = Array.from({ length: 7 }, (_, i) => {
    const d = iso(new Date(ws.getTime() + i * 86400000));
    return { d, name: format(fromISO(d), "EEEEEE", { locale: df }), pages: data.logs.filter((l) => l.date === d).reduce((s, l) => s + (l.pages ?? 0), 0) };
  });
  const weekTotal = week.reduce((s, x) => s + x.pages, 0);

  async function logPages(b: Book) {
    const n = Number(add[b.id]);
    if (!user || !n) return;
    const cur = Math.min(b.pages ?? Infinity, b.current_page + n);
    const sb = supabase();
    await sb.from("reading_logs").insert({ user_id: user.id, book_id: b.id, date: iso(new Date()), pages: n });
    const finished = b.pages != null && cur >= b.pages;
    await sb.from("books").update({ current_page: cur, ...(finished ? { status: "finished", finished_on: iso(new Date()) } : {}) }).eq("id", b.id);
    setAdd((a) => ({ ...a, [b.id]: "" }));
    bump();
  }
  function changeGoal() {
    const v = Number(prompt(t("library.goalPrompt"), String(yearGoal)));
    if (v > 0) { setYearGoal(v); try { localStorage.setItem("plano.bookGoal", String(v)); } catch {} }
  }

  const rows: Book[][] = [];
  for (let i = 0; i < shown.length; i += 14) rows.push(shown.slice(i, i + 14));

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="segmented">
          {TABS.map((s) => <button key={s} data-on={tab === s} onClick={() => setTab(s)}>{t(`library.status.${s}`)} ({count(s)})</button>)}
        </div>
        <div className="flex items-center gap-2">
          <button className="btn btn-primary" onClick={() => setForm({ open: true, book: null })}><Plus size={16} /> {t("library.add")}</button>
          <div className="segmented">
            <button data-on={view === "list"} onClick={() => setView("list")} aria-label="list"><LayoutGrid size={15} /></button>
            <button data-on={view === "shelf"} onClick={() => setView("shelf")} aria-label="shelf"><Library size={15} /></button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
        <div className="min-w-0">
          {!loading && shown.length === 0 ? <Empty>{t("library.empty")}</Empty> : view === "list" ? (
            <div className="space-y-4">
              {shown.map((b) => {
                const pct = b.pages ? Math.round((b.current_page / b.pages) * 100) : 0;
                return (
                  <article key={b.id} className="glass flex cursor-pointer gap-4 p-4" onClick={() => setForm({ open: true, book: b })}>
                    <BookCover book={b} className="h-[112px] w-[80px]" />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-3">
                        <h3 className="text-[17px] font-semibold">{b.title}</h3>
                        <span className="shrink-0 text-sm text-muted">{b.author}</span>
                      </div>
                      {b.rating != null && <div className="mt-1 flex items-center gap-2 text-sm"><Stars value={b.rating} /> <span className="text-muted">{b.rating.toFixed(1)} / 5</span></div>}
                      {b.status === "reading" && b.pages && (
                        <>
                          <div className="mt-1.5 text-sm">{t("library.progress", { a: b.current_page, b: b.pages, p: pct })}</div>
                          <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-track"><i className="block h-full rounded-full" style={{ width: `${pct}%`, background: "var(--grad)" }} /></div>
                        </>
                      )}
                      {b.summary && <p className="mt-2 line-clamp-2 text-sm text-muted">{b.summary}</p>}
                      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-sm text-muted">
                        <span>
                          {b.started_on && `${t("library.started")}: ${format(fromISO(b.started_on), "d MMM", { locale: df })}`}
                          {b.target_finish_on && ` · ${t("library.goal")}: ${format(fromISO(b.target_finish_on), "d MMM", { locale: df })}`}
                        </span>
                        {b.status === "reading" && (
                          <span className="flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
                            <input type="number" min={1} className="field !w-20 !py-1 text-center" placeholder={t("library.pagesShort")} value={add[b.id] ?? ""}
                              onChange={(e) => setAdd((a) => ({ ...a, [b.id]: e.target.value }))} onKeyDown={(e) => e.key === "Enter" && logPages(b)} />
                            <button className="btn !px-3 !py-1 text-sm" onClick={() => logPages(b)}>+</button>
                          </span>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="space-y-2">
              {rows.map((row, ri) => (
                <div key={ri}>
                  <div className="scroll-soft flex items-end gap-1.5 overflow-x-auto px-3 pt-4">
                    {row.map((b) => {
                      const h = 170 + (hash(b.id) % 60);
                      const w = Math.max(40, Math.min(66, Math.round((b.pages ?? 250) / 7)));
                      const c = b.spine_color ?? "#b885ff";
                      return (
                        <button key={b.id} title={`${b.title} — ${b.author ?? ""}`} onClick={() => setForm({ open: true, book: b })}
                          className="relative flex shrink-0 flex-col items-center justify-between rounded-t-md py-2.5 text-white shadow-[inset_-4px_0_6px_rgba(0,0,0,.12),0_6px_10px_-6px_rgba(0,0,0,.4)] transition hover:-translate-y-2"
                          style={{ width: w, height: h, background: `linear-gradient(90deg, ${c}, ${c}cc)` }}>
                          <span className="h-1 w-3/5 rounded-full bg-white/50" />
                          <span className="line-clamp-4 max-h-[110px] overflow-hidden text-[13px] font-bold leading-tight [writing-mode:vertical-rl]">{b.title}</span>
                          <span className="flex flex-col items-center text-[10px] font-semibold">{b.rating != null ? <>★ {b.rating.toFixed(1)}</> : <span className="h-3" />}</span>
                        </button>
                      );
                    })}
                  </div>
                  <div className="h-3 rounded-md bg-gradient-to-b from-[#d9c7ad] to-[#bda98a] shadow-[0_8px_14px_-8px_rgba(80,60,30,.5)] dark:from-[#5a4b3a] dark:to-[#3f3427]" />
                </div>
              ))}
            </div>
          )}
        </div>

        <Card title={t("library.stats")} icon={<BarChart3 size={17} className="text-accent" />} className="self-start">
          <p className="-mt-3 mb-4 text-sm text-muted">{t("library.statsSub", { y: year })}</p>
          <div className="grid grid-cols-2 gap-3">
            <button className="glass-inner flex items-center justify-between rounded-2xl bg-white/55 p-4 text-left" onClick={changeGoal}>
              <div><div className="text-sm text-muted">{t("library.booksYear")}</div>
                <div className="mt-1 text-2xl font-bold">{finishedYear.length} / {yearGoal}</div>
                <div className="text-xs text-muted">{t("library.goalPct", { p: goalPct })}</div></div>
              <svg width="54" height="54" viewBox="0 0 54 54" className="-rotate-90"><circle cx="27" cy="27" r="21" fill="none" stroke="var(--track)" strokeWidth="6" />
                <circle cx="27" cy="27" r="21" fill="none" stroke="var(--violet)" strokeWidth="6" strokeLinecap="round" strokeDasharray={132} strokeDashoffset={132 * (1 - goalPct / 100)} /></svg>
            </button>
            <div className="rounded-2xl bg-white/55 p-4">
              <div className="text-sm text-muted">{t("library.avg")}</div>
              <div className="mt-1"><Stars value={avg} size={15} /></div>
              <div className="text-2xl font-bold">{avg ? avg.toFixed(1) : "—"} <span className="text-base font-normal text-muted">/ 5</span></div>
            </div>
          </div>
          <h4 className="mb-1 mt-5 font-semibold">{t("library.pagesByDay")}</h4>
          <div className="h-[160px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={week} margin={{ top: 22, right: 16, left: 16, bottom: 0 }}>
                <defs><linearGradient id="libF" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" style={{ stopColor: "var(--violet)", stopOpacity: 0.3 }} /><stop offset="100%" style={{ stopColor: "var(--violet)", stopOpacity: 0 }} /></linearGradient></defs>
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: "var(--muted)", fontSize: 12 }} />
                <YAxis hide domain={[0, "dataMax + 10"]} />
                <Area type="monotone" dataKey="pages" stroke="var(--violet)" strokeWidth={3} fill="url(#libF)" isAnimationActive={false}
                  dot={{ r: 3.5, fill: "#fff", stroke: "var(--violet)", strokeWidth: 2 }}>
                  <LabelList dataKey="pages" position="top" formatter={(v) => `${v}${t("library.pagesShort")}`} style={{ fontSize: 11, fill: "var(--muted)" }} />
                </Area>
              </AreaChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-2 flex items-center justify-between text-sm"><span className="text-muted">{t("library.weekTotal")}</span><b>{weekTotal} {t("library.pagesWord")}</b></div>
        </Card>
      </div>
      <BookForm open={form.open} book={form.book} defaultStatus={tab} onClose={() => setForm({ open: false, book: null })} />
    </div>
  );
}
