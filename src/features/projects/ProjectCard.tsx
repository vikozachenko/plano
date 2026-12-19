"use client";

import clsx from "clsx";
import { format } from "date-fns";
import { useT } from "@/providers";
import { useImageUrl } from "@/lib/images";
import { fromISO } from "@/lib/dates";
import type { Project } from "@/lib/types";

export function Cover({ project, className }: { project: Pick<Project, "cover_url" | "color" | "emoji">; className?: string }) {
  const url = useImageUrl(project.cover_url);
  const c = project.color ?? "#b885ff";
  return (
    <div className={clsx("relative overflow-hidden", className)}
      style={{ background: `radial-gradient(circle at 25% 20%, ${c}55, transparent 60%), radial-gradient(circle at 85% 90%, ${c}33, transparent 55%), linear-gradient(135deg, ${c}22, #ffffff00)` }}>
      {url
        // eslint-disable-next-line @next/next/no-img-element
        ? <img src={url} alt="" className="h-full w-full object-cover" />
        : project.emoji && <span className="absolute right-4 top-3 text-3xl opacity-80">{project.emoji}</span>}
    </div>
  );
}

export function ProjectCard({ project, done, total, selected, onSelect }: {
  project: Project; done: number; total: number; selected: boolean; onSelect: () => void;
}) {
  const { t, df } = useT();
  const pct = total ? Math.round((done / total) * 100) : project.status === "done" ? 100 : 0;
  const c = project.color ?? "#b885ff";
  return (
    <article onClick={onSelect} className={clsx("glass cursor-pointer p-4 transition", selected ? "ring-2 ring-accent/45 shadow-[0_10px_40px_-12px_var(--accent)]" : "hover:-translate-y-0.5")}>
      <Cover project={project} className="h-[130px] rounded-2xl" />
      <h3 className="mt-3 text-[17px] font-semibold">{project.title}</h3>
      <div className="mt-1.5 flex items-center gap-2 text-sm">
        {project.category && <span className="chip !px-2.5 !py-0.5 text-xs" style={{ background: `${c}26`, color: c }}>{project.category}</span>}
        <span className="text-muted">· {t(`projects.status.${project.status}`)}</span>
      </div>
      <div className="mt-3 text-sm font-medium">{t("projects.pctDone", { p: pct })}</div>
      <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-track"><i className="block h-full rounded-full" style={{ width: `${pct}%`, background: "var(--grad)" }} /></div>
      <div className="mt-2 text-sm text-muted">
        {t("projects.tasksOf", { a: done, b: total })}
        {project.deadline && ` · ${t("projects.deadline")}: ${format(fromISO(project.deadline), "d MMM", { locale: df })}`}
      </div>
    </article>
  );
}
