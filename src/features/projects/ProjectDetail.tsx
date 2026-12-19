"use client";

import { useState } from "react";
import { Link2, Plus, X } from "lucide-react";
import { format } from "date-fns";
import clsx from "clsx";
import { Card } from "@/components/ui";
import { useAuth, useT, useUi } from "@/providers";
import { supabase } from "@/lib/supabase/client";
import { fromISO } from "@/lib/dates";
import type { LinkRow, Project, ProjectTask } from "@/lib/types";
import { Cover } from "./ProjectCard";

export function ProjectDetail({ project, tasks, links, onEdit }: {
  project: Project; tasks: ProjectTask[]; links: LinkRow[]; onEdit: () => void;
}) {
  const { t, df } = useT();
  const { user } = useAuth();
  const { bump } = useUi();
  const [text, setText] = useState("");
  const [linkUrl, setLinkUrl] = useState("");
  const [linkTitle, setLinkTitle] = useState("");
  const [addingLink, setAddingLink] = useState(false);
  const done = tasks.filter((x) => x.done).length;
  const pct = tasks.length ? Math.round((done / tasks.length) * 100) : 0;
  const R = 22, C = 2 * Math.PI * R;

  async function toggle(x: ProjectTask) {
    await supabase().from("project_tasks").update({ done: !x.done, done_at: x.done ? null : new Date().toISOString() }).eq("id", x.id);
    bump();
  }
  async function removeTask(id: string) { await supabase().from("project_tasks").delete().eq("id", id); bump(); }
  async function addTask() {
    if (!user || !text.trim()) return;
    await supabase().from("project_tasks").insert({ user_id: user.id, project_id: project.id, title: text.trim(), position: tasks.length });
    setText(""); bump();
  }
  async function addLink() {
    if (!user || !linkUrl.trim()) return;
    const url = /^https?:\/\//.test(linkUrl) ? linkUrl.trim() : `https://${linkUrl.trim()}`;
    await supabase().from("links").insert({ user_id: user.id, entity_type: "project", entity_id: project.id, title: linkTitle.trim() || url.replace(/^https?:\/\//, ""), url });
    setLinkUrl(""); setLinkTitle(""); setAddingLink(false); bump();
  }
  async function removeLink(id: string) { await supabase().from("links").delete().eq("id", id); bump(); }

  return (
    <Card className="min-w-0">
      <div className="relative">
        <Cover project={project} className="h-[150px] rounded-2xl" />
        <div className="absolute bottom-3 left-4 right-4">
          <h2 className="text-2xl font-bold leading-tight">{project.title}</h2>
          <div className="mt-1.5 flex gap-2 text-sm">
            <span className="chip !px-2.5 !py-0.5">{t(`projects.status.${project.status}`)}</span>
            {project.category && <span className="chip !px-2.5 !py-0.5">{project.category}</span>}
          </div>
        </div>
      </div>
      {project.description && <p className="mt-4 text-[15px]">{project.description}</p>}

      <div className="mt-5 flex items-center gap-3 border-t border-line pt-5">
        <svg width="56" height="56" viewBox="0 0 56 56" className="shrink-0 -rotate-90">
          <circle cx="28" cy="28" r={R} fill="none" stroke="var(--track)" strokeWidth="6" />
          <circle cx="28" cy="28" r={R} fill="none" stroke="var(--violet)" strokeWidth="6" strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C * (1 - pct / 100)} />
        </svg>
        <div>
          <div className="font-semibold">{t("projects.progress", { p: pct })}</div>
          <div className="text-sm text-muted">{t("projects.doneOf", { a: done, b: tasks.length })}</div>
        </div>
      </div>

      <ul className="mt-4 space-y-2.5">
        {tasks.map((x) => (
          <li key={x.id} className="group flex items-center gap-3 text-[15px]">
            <input type="checkbox" className="cbx" checked={x.done} onChange={() => toggle(x)} />
            <span className={clsx("flex-1", x.done && "text-muted line-through")}>
              {x.title}
              {x.due_date && !x.done && <span className="text-muted"> · {t("projects.deadline")}: {format(fromISO(x.due_date), "d MMM", { locale: df })}</span>}
            </span>
            <button className="opacity-0 transition group-hover:opacity-100" onClick={() => removeTask(x.id)} aria-label={t("common.delete")}><X size={14} className="text-muted" /></button>
          </li>
        ))}
      </ul>
      <div className="mt-3 flex gap-2">
        <input className="field !py-2" value={text} placeholder={t("projects.newTask")} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.key === "Enter" && addTask()} />
        <button className="btn !px-3" onClick={addTask} aria-label={t("common.add")}><Plus size={16} /></button>
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-2">
        {links.map((l) => (
          <span key={l.id} className="chip group !gap-1.5 !px-3 !py-1.5 text-sm">
            <a href={l.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1.5 text-accent"><Link2 size={14} /> {l.title}</a>
            <button className="hidden group-hover:block" onClick={() => removeLink(l.id)} aria-label={t("common.delete")}><X size={12} /></button>
          </span>
        ))}
        {addingLink ? (
          <div className="flex w-full flex-wrap gap-2">
            <input className="field !w-40 !py-2" placeholder={t("projects.linkTitle")} value={linkTitle} onChange={(e) => setLinkTitle(e.target.value)} />
            <input className="field !w-56 flex-1 !py-2" placeholder="https://…" value={linkUrl} onChange={(e) => setLinkUrl(e.target.value)} onKeyDown={(e) => e.key === "Enter" && addLink()} />
            <button className="btn !px-3" onClick={addLink}>{t("common.add")}</button>
          </div>
        ) : (
          <button className="text-sm text-muted hover:text-accent" onClick={() => setAddingLink(true)}>+ {t("projects.addLink")}</button>
        )}
      </div>

      <div className="mt-5 flex items-center justify-between border-t border-line pt-4">
        <span className="text-sm text-muted">{project.deadline ? `${t("projects.deadline")}: ${format(fromISO(project.deadline), "d MMMM yyyy", { locale: df })}` : ""}</span>
        <button className="btn" onClick={onEdit}>{t("projects.edit")}</button>
      </div>
    </Card>
  );
}
