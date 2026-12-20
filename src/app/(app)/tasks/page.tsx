"use client";

import { useRef, useState } from "react";
import { CalendarDays, Columns3, List, Plus } from "lucide-react";
import { format } from "date-fns";
import clsx from "clsx";
import { Empty } from "@/components/ui";
import { useAuth, useT, useUi } from "@/providers";
import { supabase } from "@/lib/supabase/client";
import { unwrap, useLoad } from "@/lib/hooks";
import { fromISO, iso } from "@/lib/dates";
import { PRIORITY_COLOR } from "@/lib/colors";
import { useCategories } from "@/lib/categories";
import type { Project, Task } from "@/lib/types";
import { TaskForm } from "@/features/tasks/TaskForm";

const FILTERS = ["open", "today", "overdue", "done", "all"] as const;
const PCOLOR = [PRIORITY_COLOR.normal, PRIORITY_COLOR.normal, PRIORITY_COLOR.important, PRIORITY_COLOR.urgent];

export default function TasksPage() {
  const { t, df } = useT();
  const cats = useCategories();
  const { user } = useAuth();
  const { bump } = useUi();
  const today = iso(new Date());
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>("open");
  const [view, setView] = useState<"list" | "board">("list");
  const [q, setQ] = useState("");
  const [form, setForm] = useState<{ open: boolean; task: Task | null }>({ open: false, task: null });

  const { data, setData, loading } = useLoad(async () => {
    const sb = supabase();
    const tasks = unwrap(await sb.from("tasks").select("*").order("created_at", { ascending: false })) as Task[];
    const projects = unwrap(await sb.from("projects").select("*").neq("status", "archived")) as Project[];
    return { tasks, projects };
  }, [], { tasks: [] as Task[], projects: [] as Project[] });

  const match: Record<(typeof FILTERS)[number], (x: Task) => boolean> = {
    open: (x) => x.status !== "done", today: (x) => x.status !== "done" && x.due_date === today,
    overdue: (x) => x.status !== "done" && !!x.due_date && x.due_date < today, done: (x) => x.status === "done", all: () => true,
  };
  const sortFn = (a: Task, b: Task) => (a.due_date ?? "9999").localeCompare(b.due_date ?? "9999") || b.priority - a.priority;
  const shown = data.tasks.filter(match[filter]).sort(sortFn);
  const projTitle = (id: string | null) => data.projects.find((p) => p.id === id)?.title;

  async function setStatus(x: Task, status: Task["status"]) {
    setData((d) => ({ ...d, tasks: d.tasks.map((y) => (y.id === x.id ? { ...y, status } : y)) }));
    await supabase().from("tasks").update({ status, done_at: status === "done" ? new Date().toISOString() : null }).eq("id", x.id);
    bump();
  }
  const adding = useRef(false);
  async function quickAdd() {
    const title = q.trim();
    if (!user || !title || adding.current) return;
    adding.current = true;
    setQ(""); // clear at once so a repeated Enter cannot create a duplicate
    const tmpId = `tmp-${Date.now()}`;
    const due = filter === "today" ? today : null;
    setData((d) => ({ ...d, tasks: [{ id: tmpId, user_id: user.id, title, due_date: due, status: "todo", priority: 1, project_id: null, category: null, notes: null, created_at: new Date().toISOString() } as unknown as Task, ...d.tasks] }));
    try {
      const r = await supabase().from("tasks").insert({ user_id: user.id, title, due_date: due });
      if (r.error) { setData((d) => ({ ...d, tasks: d.tasks.filter((y) => y.id !== tmpId) })); setQ(title); }
    } finally { adding.current = false; bump(); }
  }
  // kanban drag & drop between columns
  const [dragId, setDragId] = useState<string | null>(null);
  const [overCol, setOverCol] = useState<string | null>(null);
  function dropOn(s: Task["status"]) {
    const x = data.tasks.find((y) => y.id === dragId);
    setDragId(null); setOverCol(null);
    if (x && x.status !== s) void setStatus(x, s);
  }
  const boardMatch = (x: Task) => filter === "today" ? x.due_date === today : filter === "overdue" ? !!x.due_date && x.due_date < today : true;
  const dueLabel = (x: Task) => (x.due_date ? (x.due_date === today ? t("tasks.today") : format(fromISO(x.due_date), "d MMM", { locale: df })) : null);

  const Row = ({ x }: { x: Task }) => (
    <div className="glass flex items-center gap-3 px-4 py-3" onClick={() => setForm({ open: true, task: x })}>
      <input type="checkbox" className="cbx" checked={x.status === "done"} onClick={(e) => e.stopPropagation()} onChange={() => setStatus(x, x.status === "done" ? "todo" : "done")} />
      <i className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: PCOLOR[x.priority] }} title={t("bucket.priority")} />
      <div className="min-w-0 flex-1">
        <div className={clsx("truncate text-[15px] font-medium", x.status === "done" && "text-muted line-through")}>{x.title}</div>
        {(x.project_id || x.notes) && <div className="truncate text-xs text-muted">{projTitle(x.project_id)}{x.project_id && x.notes ? " · " : ""}{x.notes}</div>}
      </div>
      {x.status === "doing" && <span className="chip !px-2.5 !py-0.5 text-xs" data-on="true">{t("tasks.status.doing")}</span>}
      {x.category && <span className="chip hidden !px-2.5 !py-0.5 text-xs sm:inline-flex" style={{ background: `${cats.find(x.category)?.color ?? "#888888"}26`, color: cats.find(x.category)?.color }}>{cats.find(x.category)?.name ?? x.category}</span>}
      {dueLabel(x) && <span className={clsx("flex items-center gap-1 text-sm", x.due_date! < today && x.status !== "done" ? "text-danger" : "text-muted")}><CalendarDays size={14} /> {dueLabel(x)}</span>}
    </div>
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="scroll-soft flex gap-2 overflow-x-auto">
          {FILTERS.map((f) => <button key={f} className="chip whitespace-nowrap" data-on={filter === f} onClick={() => setFilter(f)}>{t(`tasks.f.${f}`)} ({data.tasks.filter(match[f]).length})</button>)}
        </div>
        <div className="segmented">
          <button data-on={view === "list"} onClick={() => setView("list")} aria-label="list"><List size={15} /></button>
          <button data-on={view === "board"} onClick={() => setView("board")} aria-label="board"><Columns3 size={15} /></button>
        </div>
      </div>
      <div className="glass flex items-center gap-3 px-4 py-3">
        <Plus size={18} className="text-muted" />
        <input className="flex-1 bg-transparent outline-none" value={q} placeholder={t("tasks.quickPh")} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => e.key === "Enter" && quickAdd()} />
        <button className="btn" onClick={() => (q.trim() ? quickAdd() : setForm({ open: true, task: null }))}>{q.trim() ? t("common.add") : t("tasks.new")}</button>
      </div>

      {view === "list" ? (
        !loading && shown.length === 0 ? <Empty>{t("tasks.empty")}</Empty> : <div className="space-y-2.5">{shown.map((x) => <Row key={x.id} x={x} />)}</div>
      ) : (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
          {(["todo", "doing", "done"] as const).map((s) => (
            <div key={s} className={clsx("space-y-2.5 rounded-3xl bg-white/30 p-3 transition-shadow", overCol === s && "ring-2 ring-accent")}
              onDragOver={(e) => { if (dragId) { e.preventDefault(); setOverCol(s); } }}
              onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setOverCol(null); }}
              onDrop={(e) => { e.preventDefault(); dropOn(s); }}>
              <div className="flex items-center justify-between px-1.5 text-sm font-semibold">{t(`tasks.status.${s}`)} <span className="text-muted">{data.tasks.filter((x) => x.status === s && boardMatch(x)).length}</span></div>
              {data.tasks.filter((x) => x.status === s && boardMatch(x)).sort(sortFn).slice(0, s === "done" ? 8 : 50).map((x) => (
                <div key={x.id} draggable onDragStart={() => setDragId(x.id)} onDragEnd={() => { setDragId(null); setOverCol(null); }} className={clsx("cursor-grab", dragId === x.id && "opacity-50")}>
                  <Row x={x} />
                  {s !== "done" && <div className="mt-1 flex justify-end"><button className="text-xs text-muted hover:text-accent" onClick={() => setStatus(x, s === "todo" ? "doing" : "done")}>{s === "todo" ? t("tasks.start") : t("tasks.finish")} →</button></div>}
                </div>
              ))}
            </div>
          ))}
        </div>
      )}
      <TaskForm open={form.open} task={form.task} projects={data.projects} onClose={() => setForm({ open: false, task: null })} />
    </div>
  );
}
