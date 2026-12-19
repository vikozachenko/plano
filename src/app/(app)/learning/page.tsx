"use client";

import { useState } from "react";
import { BarChart3, ExternalLink, NotebookPen, Plus } from "lucide-react";
import { format, subDays } from "date-fns";
import clsx from "clsx";
import { Bar, BarChart, LabelList, ResponsiveContainer, XAxis } from "recharts";
import { Card, Empty } from "@/components/ui";
import { useT } from "@/providers";
import { supabase } from "@/lib/supabase/client";
import { unwrap, useLoad } from "@/lib/hooks";
import { useImageUrl } from "@/lib/images";
import { fromISO, iso, weekStartOf } from "@/lib/dates";
import type { LearningResource, LearningSession, LearningTopic } from "@/lib/types";
import { RES_TYPES, ResourceForm, SessionForm, TopicForm } from "@/features/learning/forms";

const hrs = (min: number) => Math.round((min / 60) * 10) / 10;

function TopicCard({ topic, hours, selected, onSelect, tt }: { topic: LearningTopic; hours: number; selected: boolean; onSelect: () => void; tt: (k: string) => string }) {
  const c = topic.color ?? "#b885ff";
  const img = useImageUrl(topic.cover_url);
  return (
    <article onClick={onSelect} className={clsx("glass cursor-pointer p-4 transition", selected ? "ring-2 ring-accent/45 shadow-[0_10px_40px_-12px_var(--accent)]" : "hover:-translate-y-0.5")}>
      <div className="relative h-[110px] overflow-hidden rounded-2xl" style={{ background: `radial-gradient(circle at 25% 20%, ${c}55, transparent 60%), linear-gradient(135deg, ${c}22, #fff0)` }}>
        {img
          // eslint-disable-next-line @next/next/no-img-element
          ? <img src={img} alt="" className="h-full w-full object-cover" /> : <span className="absolute inset-0 grid place-items-center text-5xl">{topic.emoji ?? "📚"}</span>}
      </div>
      <div className="mt-3 flex items-center justify-between">
        <h3 className="text-[17px] font-semibold">{topic.title} {topic.emoji}</h3>
        {topic.status === "learning" && <span className="chip !px-2.5 !py-0.5 text-xs" data-on="true">{tt("learning.active")}</span>}
      </div>
      <div className="mt-0.5 text-sm text-muted">{hours} {tt("learning.hShort")} · {tt(`learning.status.${topic.status}`)}</div>
      <div className="mt-2 flex items-center gap-3">
        <div className="h-2 flex-1 overflow-hidden rounded-full bg-track"><i className="block h-full rounded-full" style={{ width: `${topic.progress}%`, background: "var(--grad)" }} /></div>
        <span className="text-sm font-medium">{topic.progress}%</span>
      </div>
    </article>
  );
}

export default function LearningPage() {
  const { t, df } = useT();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [resTab, setResTab] = useState<"all" | LearningResource["type"]>("all");
  const [topicForm, setTopicForm] = useState<{ open: boolean; topic: LearningTopic | null }>({ open: false, topic: null });
  const [sessionOpen, setSessionOpen] = useState(false);
  const [resForm, setResForm] = useState<{ open: boolean; res: LearningResource | null }>({ open: false, res: null });

  const { data, loading } = useLoad(async () => {
    const sb = supabase();
    const topics = unwrap(await sb.from("learning_topics").select("*").order("created_at")) as LearningTopic[];
    const sessions = unwrap(await sb.from("learning_sessions").select("*").order("date", { ascending: false })) as LearningSession[];
    const resources = unwrap(await sb.from("learning_resources").select("*").order("created_at")) as LearningResource[];
    return { topics, sessions, resources };
  }, [], { topics: [] as LearningTopic[], sessions: [] as LearningSession[], resources: [] as LearningResource[] });

  const topic = data.topics.find((x) => x.id === selectedId) ?? data.topics[0];
  const mins = (id: string) => data.sessions.filter((s) => s.topic_id === id).reduce((a, s) => a + s.minutes, 0);
  const sess = topic ? data.sessions.filter((s) => s.topic_id === topic.id) : [];
  const ws = weekStartOf(new Date(), 1);
  const week = Array.from({ length: 7 }, (_, i) => {
    const d = iso(new Date(ws.getTime() + i * 86400000));
    return { d, name: format(fromISO(d), "EEEEEE", { locale: df }), h: hrs(sess.filter((s) => s.date === d).reduce((a, s) => a + s.minutes, 0)) };
  });
  const weekH = Math.round(week.reduce((a, x) => a + x.h, 0) * 10) / 10;
  const monthStart = iso(subDays(new Date(), 29));
  const monthH = hrs(sess.filter((s) => s.date >= monthStart).reduce((a, s) => a + s.minutes, 0));
  const res = topic ? data.resources.filter((r) => r.topic_id === topic.id) : [];
  const resShown = res.filter((r) => resTab === "all" || r.type === resTab);
  const goalPct = topic?.goal_hours ? Math.min(100, Math.round((weekH / (topic.goal_hours / 4)) * 100)) : null;

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-xl font-semibold">{t("learning.title")}</h1>
        <div className="flex gap-2">
          <button className="btn" onClick={() => setTopicForm({ open: true, topic: null })}><Plus size={16} /> {t("learning.newTopic")}</button>
          <button className="btn btn-primary" disabled={!data.topics.length} onClick={() => setSessionOpen(true)}><NotebookPen size={16} /> {t("learning.addSession")}</button>
        </div>
      </div>

      {!loading && data.topics.length === 0 ? <Empty>{t("learning.empty")}</Empty> : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
          {data.topics.map((x) => <TopicCard key={x.id} topic={x} hours={hrs(mins(x.id))} selected={topic?.id === x.id} onSelect={() => setSelectedId(x.id)} tt={(k) => t(k as never)} />)}
        </div>
      )}

      {topic && (
        <Card title={<span>{topic.title} {topic.emoji}</span>} action={<button className="btn !px-3 text-sm" onClick={() => setTopicForm({ open: true, topic })}>{t("habits.edit")}</button>}>
          {topic.description && <p className="-mt-2 mb-4 text-sm text-muted">{topic.description}</p>}
          <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
            <div className="space-y-5">
              <div className="rounded-2xl bg-white/50 p-5">
                <div className="flex items-center gap-2 font-semibold"><BarChart3 size={17} className="text-accent" /> {t("learning.stats")}</div>
                <div className="mt-3 flex gap-6">
                  <div className="shrink-0">
                    <div className="text-2xl font-bold">{weekH} {t("learning.hShort")}</div><div className="text-sm text-muted">{t("learning.thisWeek")}</div>
                    <div className="mt-3 text-2xl font-bold">{monthH} {t("learning.hShort")}</div><div className="text-sm text-muted">{t("learning.thisMonth")}</div>
                  </div>
                  <div className="h-[130px] min-w-0 flex-1">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={week} margin={{ top: 16, right: 0, left: 0, bottom: 0 }}>
                        <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: "var(--muted)", fontSize: 12 }} />
                        <Bar dataKey="h" fill="var(--violet)" radius={[6, 6, 0, 0]} isAnimationActive={false} fillOpacity={0.55}>
                          <LabelList dataKey="h" position="top" formatter={(v) => `${v}`} style={{ fontSize: 10, fill: "var(--muted)" }} />
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
                {goalPct != null && <div className="mt-3 text-sm text-muted">{t("learning.goalWeek", { h: Math.round(topic.goal_hours! / 4 * 10) / 10, p: goalPct })}</div>}
              </div>

              <div className="rounded-2xl bg-white/50 p-5">
                <div className="mb-3 flex items-center gap-2 font-semibold"><NotebookPen size={17} className="text-accent" /> {t("learning.feed")}</div>
                {sess.length === 0 ? <p className="text-sm text-muted">{t("learning.noSessions")}</p> : (
                  <ul className="space-y-2.5">
                    {sess.slice(0, 7).map((s) => (
                      <li key={s.id} className="flex items-center gap-3 text-sm">
                        <span className="w-[88px] shrink-0 rounded-lg bg-track/70 px-2 py-1 text-center text-xs text-muted">{format(fromISO(s.date), "d MMM", { locale: df })}</span>
                        <span className="flex-1">{s.what ?? (s.category ? t(`learning.cat.${s.category}`) : "—")}</span>
                        <span className="font-medium">{hrs(s.minutes)} {t("learning.hShort")}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>

            <div className="rounded-2xl bg-white/50 p-5">
              <div className="font-semibold">{t("learning.resources")}</div>
              <div className="scroll-soft mt-3 flex gap-4 overflow-x-auto border-b border-line text-sm">
                {(["all", ...RES_TYPES] as const).map((x) => {
                  const n = x === "all" ? res.length : res.filter((r) => r.type === x).length;
                  return <button key={x} onClick={() => setResTab(x)} className={clsx("whitespace-nowrap pb-2", resTab === x ? "border-b-2 border-accent font-semibold text-accent" : "text-muted")}>{x === "all" ? t("projects.all") : t(`learning.type.${x}`)} ({n})</button>;
                })}
              </div>
              <ul className="mt-2 divide-y divide-line/60">
                {resShown.map((r) => (
                  <li key={r.id} onClick={() => setResForm({ open: true, res: r })} className="flex cursor-pointer items-center gap-3 py-3 text-sm">
                    <span className="chip !px-2.5 !py-0.5 text-xs">{t(`learning.type.${r.type}`)}</span>
                    <span className="flex-1 font-medium">{r.title}</span>
                    {r.url && <a href={r.url} target="_blank" rel="noopener noreferrer" onClick={(e) => e.stopPropagation()} className="text-muted hover:text-accent"><ExternalLink size={14} /></a>}
                    <span className={clsx("chip !px-2.5 !py-0.5 text-xs", r.status === "done" && "!bg-[#4be3a026] !text-[#1f9d6b]", r.status === "todo" && "!bg-[#ffa36b26] !text-[#d9772c]")}>{t(`learning.res.${r.status}`)}</span>
                    <span className="w-10 text-right text-muted">{r.status === "todo" ? "" : `${r.progress}%`}</span>
                  </li>
                ))}
              </ul>
              <button className="btn mt-3 text-sm" onClick={() => setResForm({ open: true, res: null })}><Plus size={15} /> {t("learning.addRes")}</button>
            </div>
          </div>
        </Card>
      )}

      <TopicForm open={topicForm.open} topic={topicForm.topic} onClose={() => setTopicForm({ open: false, topic: null })} onSaved={(id) => id && setSelectedId(id)} />
      <SessionForm open={sessionOpen} topics={data.topics} topicId={topic?.id} onClose={() => setSessionOpen(false)} />
      {topic && <ResourceForm open={resForm.open} topicId={topic.id} resource={resForm.res} onClose={() => setResForm({ open: false, res: null })} />}
    </div>
  );
}
