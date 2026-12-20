"use client";

import { useEffect, useState } from "react";
import { Flower2, Pencil, Plus, Trash2 } from "lucide-react";
import { Card, Empty, Modal } from "@/components/ui";
import { useAuth, useT, useUi } from "@/providers";
import { supabase } from "@/lib/supabase/client";
import { unwrap, useLoad } from "@/lib/hooks";
import type { VisionBoard as Board, VisionItem } from "@/lib/types";
import { VisionBoard } from "@/features/goals/VisionBoard";

type Data = { boards: Board[]; items: VisionItem[] };

export default function BoardsPage() {
  const { t } = useT();
  const { user } = useAuth();
  const { bump } = useUi();
  const [sel, setSel] = useState<string | null>(null);
  const [form, setForm] = useState<{ open: boolean; board: Board | null }>({ open: false, board: null });
  const [name, setName] = useState("");
  const [year, setYear] = useState(new Date().getFullYear() + 1);
  const [err, setErr] = useState<string | null>(null);

  const { data, loading } = useLoad<Data>(async () => {
    const sb = supabase();
    const boards = unwrap(await sb.from("vision_boards").select("*").order("created_at")) as Board[];
    const cur = boards.find((b) => b.id === sel) ?? boards[0];
    const items = cur ? (unwrap(await sb.from("vision_items").select("*").eq("board_id", cur.id)) as VisionItem[]) : [];
    return { boards, items };
  }, [sel], { boards: [], items: [] });

  const current = data.boards.find((b) => b.id === sel) ?? data.boards[0] ?? null;
  useEffect(() => { if (!sel && data.boards[0]) setSel(data.boards[0].id); }, [data.boards, sel]);

  function openForm(board: Board | null) {
    setErr(null); setForm({ open: true, board });
    const y = board?.year ?? new Date().getFullYear() + 1;
    setYear(y); setName(board?.title ?? t("boards.defaultName", { year: y }));
  }
  async function save() {
    if (!user || !name.trim()) return;
    setErr(null);
    const sb = supabase();
    if (form.board) {
      const r = await sb.from("vision_boards").update({ title: name.trim(), year }).eq("id", form.board.id);
      if (r.error) return setErr(r.error.message);
    } else {
      const r = await sb.from("vision_boards").insert({ user_id: user.id, title: name.trim(), year }).select("id").maybeSingle();
      if (r.error) return setErr(r.error.message);
      const id = (r.data as { id: string } | null)?.id;
      if (id) setSel(id);
    }
    setForm({ open: false, board: null }); bump();
  }
  async function remove(b: Board) {
    if (!confirm(t("boards.confirmDelete"))) return;
    await supabase().from("vision_boards").delete().eq("id", b.id);
    setSel(null); bump();
  }

  return (
    <div className="space-y-5">
      <Card title={t("boards.title")} icon={<Flower2 size={20} className="text-pink" />}
        action={<button className="btn btn-primary text-sm" onClick={() => openForm(null)}><Plus size={15} /> {t("boards.new")}</button>}>
        {!loading && data.boards.length === 0 ? <Empty>{t("boards.empty")}</Empty> : (
          <div className="flex flex-wrap items-center gap-2">
            {data.boards.map((b) => (
              <button key={b.id} className="chip" data-on={current?.id === b.id} onClick={() => setSel(b.id)}>🌸 {b.title}</button>
            ))}
            {current && (
              <span className="ml-auto flex gap-1.5">
                <button className="icon-btn !h-9 !w-9" aria-label={t("boards.rename")} title={t("boards.rename")} onClick={() => openForm(current)}><Pencil size={15} /></button>
                <button className="icon-btn !h-9 !w-9 text-danger" aria-label={t("common.delete")} onClick={() => remove(current)}><Trash2 size={15} /></button>
              </span>
            )}
          </div>
        )}
      </Card>

      {current && <VisionBoard key={current.id} board={current} items={data.items.filter((i) => i.board_id === current.id)} year={current.year} tall title={current.title} />}

      <Modal open={form.open} onClose={() => setForm({ open: false, board: null })} title={form.board ? t("boards.rename") : t("boards.new")} width="max-w-sm">
        <div className="space-y-3">
          <label className="block text-sm text-muted">{t("boards.name")}
            <input className="field mt-1" autoFocus value={name} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => e.key === "Enter" && save()} /></label>
          <label className="block text-sm text-muted">{t("boards.year")}
            <input type="number" className="field mt-1" value={year} onChange={(e) => setYear(Number(e.target.value) || year)} /></label>
          {err && <p className="rounded-xl bg-danger/10 px-3 py-2 text-sm text-danger">{err}</p>}
        </div>
        <div className="mt-5 flex justify-end gap-2">
          <button className="btn" onClick={() => setForm({ open: false, board: null })}>{t("common.cancel")}</button>
          <button className="btn btn-primary" disabled={!name.trim()} onClick={save}>{t("common.save")}</button>
        </div>
      </Modal>
    </div>
  );
}
