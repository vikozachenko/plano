"use client";

import { useState } from "react";
import { Plus, Star, X } from "lucide-react";
import clsx from "clsx";
import { Card } from "@/components/ui";
import { useAuth, useT } from "@/providers";
import { supabase } from "@/lib/supabase/client";
import { unwrap, useLoad } from "@/lib/hooks";
import { hm } from "@/lib/dates";
import type { DayPriority } from "@/lib/types";

const DOTS = ["#b885ff", "#ff7baf", "#4be3e3", "#52a2ff"];

export function Priorities({ date }: { date: string }) {
  const { t } = useT();
  const { user } = useAuth();
  const [text, setText] = useState("");
  const { data, setData, reload } = useLoad(
    async () =>
      unwrap(
        await supabase().from("day_priorities").select("*").eq("date", date).order("due_time").order("position"),
      ) as DayPriority[],
    [date],
    [] as DayPriority[],
  );

  async function toggle(p: DayPriority) {
    setData((l) => l.map((x) => (x.id === p.id ? { ...x, done: !x.done } : x)));
    await supabase().from("day_priorities").update({ done: !p.done }).eq("id", p.id);
  }
  async function remove(p: DayPriority) {
    setData((l) => l.filter((x) => x.id !== p.id));
    await supabase().from("day_priorities").delete().eq("id", p.id);
  }
  async function add(e: React.FormEvent) {
    e.preventDefault();
    if (!text.trim() || !user) return;
    await supabase().from("day_priorities").insert({
      user_id: user.id, date, title: text.trim(), position: data.length,
      color: DOTS[data.length % DOTS.length],
    });
    setText("");
    reload();
  }

  return (
    <Card title={t("home.priorities")} icon={<Star size={20} className="fill-amber text-amber" />}>
      <ul className="space-y-3">
        {data.map((p, i) => (
          <li key={p.id} className="group flex items-center gap-3">
            <input type="checkbox" className="cbx" checked={p.done} onChange={() => toggle(p)} />
            <span className={clsx("min-w-0 flex-1 truncate text-[15px]", p.done && "text-muted line-through decoration-faint/60")}>
              {p.title}
              {p.due_time && <span className="text-muted"> · {hm(p.due_time)}</span>}
            </span>
            <button
              onClick={() => remove(p)}
              className="rounded-lg p-1 text-faint opacity-0 transition hover:text-danger group-hover:opacity-100"
              aria-label={t("common.delete")}
            ><X size={14} /></button>
            <i className="h-3 w-3 shrink-0 rounded-full" style={{ background: p.color ?? DOTS[i % DOTS.length] }} />
          </li>
        ))}
      </ul>
      <form onSubmit={add} className="mt-4 flex items-center gap-2 text-muted">
        <Plus size={16} />
        <input
          className="w-full bg-transparent text-[15px] outline-none placeholder:text-faint"
          placeholder={t("home.addPriority")} value={text} onChange={(e) => setText(e.target.value)}
        />
      </form>
    </Card>
  );
}
