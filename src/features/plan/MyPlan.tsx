"use client";

import { useRef, useState } from "react";
import { ClipboardList, Link2, Plus, X } from "lucide-react";
import clsx from "clsx";
import { Card } from "@/components/ui";
import { useAuth, useT } from "@/providers";
import { supabase } from "@/lib/supabase/client";
import { unwrap, useLoad } from "@/lib/hooks";
import type { Note, PlanContent } from "@/lib/types";

const EMPTY: PlanContent = { checklist: [], links: [] };
const uid = () => Math.random().toString(36).slice(2, 10);

/** Free-form plan: a checklist plus useful links, stored as one note of kind "plan". */
export function MyPlan() {
  const { t } = useT();
  const { user } = useAuth();
  const noteId = useRef<string | null>(null);
  const [text, setText] = useState("");
  const [linkOpen, setLinkOpen] = useState(false);
  const [lt, setLt] = useState("");
  const [lu, setLu] = useState("");

  const { data: content, setData } = useLoad(
    async () => {
      const n = unwrap(
        await supabase().from("notes").select("*").eq("kind", "plan").order("created_at").limit(1).maybeSingle(),
      ) as Note | null;
      noteId.current = n?.id ?? null;
      const c = (n?.content ?? {}) as Partial<PlanContent>;
      return { checklist: c.checklist ?? [], links: c.links ?? [] } as PlanContent;
    },
    [],
    EMPTY,
  );

  async function persist(next: PlanContent) {
    setData(next);
    if (!user) return;
    const sb = supabase();
    if (noteId.current) {
      await sb.from("notes").update({ content: next }).eq("id", noteId.current);
    } else {
      const { data } = await sb
        .from("notes")
        .insert({ user_id: user.id, title: "Мій план", kind: "plan", content: next })
        .select()
        .single();
      noteId.current = (data as Note | null)?.id ?? null;
    }
  }

  return (
    <Card
      title={<span>{t("plan.myPlan")}<span className="block text-sm font-normal text-muted">{t("plan.myPlanSub")}</span></span>}
      icon={<ClipboardList size={22} className="text-pink" />}
    >
      <ul className="space-y-2.5">
        {content.checklist.map((c) => (
          <li key={c.id} className="group flex items-center gap-3">
            <input
              type="checkbox" className="cbx" checked={c.done}
              onChange={() => persist({ ...content, checklist: content.checklist.map((x) => (x.id === c.id ? { ...x, done: !x.done } : x)) })}
            />
            <span className={clsx("flex-1 text-[15px]", c.done && "text-muted line-through")}>{c.text}</span>
            <button
              className="text-faint opacity-0 hover:text-danger group-hover:opacity-100"
              onClick={() => persist({ ...content, checklist: content.checklist.filter((x) => x.id !== c.id) })}
              aria-label={t("common.delete")}
            ><X size={14} /></button>
          </li>
        ))}
      </ul>

      <div className="mt-5 border-t border-line pt-4">
        <div className="mb-2 flex items-center justify-between">
          <h3 className="text-[15px] font-semibold">{t("plan.links")}</h3>
          <button className="text-sm font-medium text-accent" onClick={() => setLinkOpen((v) => !v)}>
            <Plus size={14} className="mr-0.5 inline" />{t("plan.addLink")}
          </button>
        </div>
        <ul className="space-y-1.5">
          {content.links.map((l) => (
            <li key={l.id} className="group flex items-center gap-2 text-[15px]">
              <Link2 size={15} className="text-muted" />
              <a href={l.url} target="_blank" rel="noopener noreferrer" className="flex-1 truncate font-medium text-accent hover:underline">{l.title}</a>
              <button
                className="text-faint opacity-0 hover:text-danger group-hover:opacity-100"
                onClick={() => persist({ ...content, links: content.links.filter((x) => x.id !== l.id) })}
                aria-label={t("common.delete")}
              ><X size={14} /></button>
            </li>
          ))}
        </ul>
        {linkOpen && (
          <form
            className="mt-3 flex flex-col gap-2 sm:flex-row"
            onSubmit={(e) => {
              e.preventDefault();
              if (!lu.trim()) return;
              const url = /^https?:\/\//.test(lu) ? lu : `https://${lu}`;
              persist({ ...content, links: [...content.links, { id: uid(), title: lt.trim() || url, url }] });
              setLt(""); setLu(""); setLinkOpen(false);
            }}
          >
            <input className="field" placeholder={t("plan.linkTitle")} value={lt} onChange={(e) => setLt(e.target.value)} />
            <input className="field" placeholder={t("plan.linkUrl")} value={lu} onChange={(e) => setLu(e.target.value)} />
            <button className="btn btn-primary">{t("common.add")}</button>
          </form>
        )}
      </div>

      <form
        className="mt-4"
        onSubmit={(e) => {
          e.preventDefault();
          if (!text.trim()) return;
          persist({ ...content, checklist: [...content.checklist, { id: uid(), text: text.trim(), done: false }] });
          setText("");
        }}
      >
        <input className="field" placeholder={t("plan.addNote")} value={text} onChange={(e) => setText(e.target.value)} />
      </form>
    </Card>
  );
}
