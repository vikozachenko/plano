"use client";

import { useState } from "react";
import { LayoutGrid, List, Plus } from "lucide-react";
import clsx from "clsx";
import { Empty } from "@/components/ui";
import { useT } from "@/providers";
import { supabase } from "@/lib/supabase/client";
import { unwrap, useLoad } from "@/lib/hooks";
import type { LinkRow, Project, ProjectTask } from "@/lib/types";
import { ProjectCard } from "@/features/projects/ProjectCard";
import { ProjectDetail } from "@/features/projects/ProjectDetail";
import { ProjectForm } from "@/features/projects/ProjectForm";

export default function ProjectsPage() {
  const { t } = useT();
  const [filter, setFilter] = useState("all");
  const [view, setView] = useState<"grid" | "list">("grid");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [form, setForm] = useState<{ open: boolean; project: Project | null }>({ open: false, project: null });

  const { data, loading } = useLoad(async () => {
    const sb = supabase();
    const projects = unwrap(await sb.from("projects").select("*").neq("status", "archived").order("position").order("created_at")) as Project[];
    const tasks = unwrap(await sb.from("project_tasks").select("*").order("position")) as ProjectTask[];
    const links = unwrap(await sb.from("links").select("*").eq("entity_type", "project")) as LinkRow[];
    return { projects, tasks, links };
  }, [], { projects: [] as Project[], tasks: [] as ProjectTask[], links: [] as LinkRow[] });

  const cats = [...new Set(data.projects.map((p) => p.category).filter(Boolean))] as string[];
  const inProgress = data.projects.filter((p) => p.status === "active");
  const chips: { key: string; label: string; n: number }[] = [
    { key: "all", label: t("projects.all"), n: data.projects.length },
    { key: "status:active", label: t("projects.status.active"), n: inProgress.length },
    ...cats.map((c) => ({ key: `cat:${c}`, label: c, n: data.projects.filter((p) => p.category === c).length })),
  ];
  const shown = data.projects.filter((p) =>
    filter === "all" ? true : filter.startsWith("status:") ? p.status === filter.slice(7) : p.category === filter.slice(4));
  const selected = data.projects.find((p) => p.id === selectedId) ?? shown[0];
  const tasksOf = (id: string) => data.tasks.filter((x) => x.project_id === id);
  const stat = (id: string) => { const ts = tasksOf(id); return { done: ts.filter((x) => x.done).length, total: ts.length }; };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="scroll-soft flex gap-2 overflow-x-auto">
          {chips.map((c) => (
            <button key={c.key} className="chip whitespace-nowrap" data-on={filter === c.key} onClick={() => setFilter(c.key)}>{c.label} ({c.n})</button>
          ))}
        </div>
        <div className="flex items-center gap-2">
          <button className="btn btn-primary" onClick={() => setForm({ open: true, project: null })}><Plus size={16} /> {t("projects.new")}</button>
          <div className="segmented">
            <button data-on={view === "grid"} onClick={() => setView("grid")} aria-label="grid"><LayoutGrid size={15} /></button>
            <button data-on={view === "list"} onClick={() => setView("list")} aria-label="list"><List size={15} /></button>
          </div>
        </div>
      </div>

      {!loading && data.projects.length === 0 ? <Empty>{t("projects.empty")}</Empty> : (
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
          <div className={clsx("grid content-start gap-5", view === "grid" ? "sm:grid-cols-2" : "grid-cols-1")}>
            {shown.map((p) => <ProjectCard key={p.id} project={p} {...stat(p.id)} selected={selected?.id === p.id} onSelect={() => setSelectedId(p.id)} />)}
          </div>
          {selected && (
            <ProjectDetail project={selected} tasks={tasksOf(selected.id)} links={data.links.filter((l) => l.entity_id === selected.id)}
              onEdit={() => setForm({ open: true, project: selected })} />
          )}
        </div>
      )}
      <ProjectForm open={form.open} project={form.project} categories={cats} onClose={() => setForm({ open: false, project: null })} onSaved={(id) => id && setSelectedId(id)} />
    </div>
  );
}
