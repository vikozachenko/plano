"use client";

import { useRef, useState } from "react";
import { Flower2, ImagePlus, Plus, StickyNote, X } from "lucide-react";
import { Card, Modal } from "@/components/ui";
import { useAuth, useT, useUi } from "@/providers";
import { supabase } from "@/lib/supabase/client";
import { uploadImage, useImageUrl } from "@/lib/images";
import type { VisionBoard as Board, VisionItem } from "@/lib/types";

function Item({ item, onPointerDown, onDelete }: {
  item: VisionItem; onPointerDown: (e: React.PointerEvent) => void; onDelete: () => void;
}) {
  const url = useImageUrl(item.image_url);
  const isImage = item.type === "image";
  return (
    <div
      onPointerDown={onPointerDown}
      className="group absolute cursor-grab touch-none select-none active:cursor-grabbing"
      style={{ left: `${item.x}%`, top: `${item.y}%`, width: `${item.width}%`, transform: `rotate(${item.rotation}deg)`, zIndex: item.z_index }}
    >
      <div className={isImage ? "bg-white p-1.5 pb-1 shadow-[0_8px_22px_-8px_rgba(40,30,80,.45)]" : "keep-light bg-white/90 px-3 py-2.5 shadow-[0_8px_22px_-8px_rgba(40,30,80,.4)]"}>
        <i className="absolute -top-2 left-1/2 h-3.5 w-12 -translate-x-1/2 rotate-[-3deg] bg-[#e9e2f7]/80" />
        {isImage && url && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={url} alt="" draggable={false} className="aspect-[4/3] w-full object-cover" />
        )}
        {item.text && <p className={isImage ? "px-1 pt-1 text-center text-[11px] text-[#3a3556]" : "text-center text-[13px] font-medium text-[#3a3556]"}>{item.text}</p>}
      </div>
      <button
        onPointerDown={(e) => e.stopPropagation()} onClick={onDelete}
        className="absolute -right-2 -top-2 hidden h-6 w-6 place-items-center rounded-full bg-white text-[#6b6788] shadow group-hover:grid"
        aria-label="Delete"
      ><X size={12} /></button>
    </div>
  );
}

export function VisionBoard({ board, items, year }: { board: Board | null; items: VisionItem[]; year: number }) {
  const { t } = useT();
  const { user } = useAuth();
  const { bump } = useUi();
  const area = useRef<HTMLDivElement>(null);
  const [local, setLocal] = useState<Record<string, Partial<VisionItem>>>({});
  const [modal, setModal] = useState<"image" | "text" | null>(null);
  const [text, setText] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);

  const merged = items.map((i) => ({ ...i, ...local[i.id] }));

  function startDrag(e: React.PointerEvent, item: VisionItem) {
    const box = area.current?.getBoundingClientRect();
    if (!box) return;
    const sx = e.clientX, sy = e.clientY, ox = item.x, oy = item.y;
    const top = Math.max(0, ...merged.map((m) => m.z_index)) + 1;
    let nx = ox, ny = oy;
    const move = (ev: PointerEvent) => {
      nx = Math.min(88, Math.max(-2, ox + ((ev.clientX - sx) / box.width) * 100));
      ny = Math.min(88, Math.max(-2, oy + ((ev.clientY - sy) / box.height) * 100));
      setLocal((l) => ({ ...l, [item.id]: { x: nx, y: ny, z_index: top } }));
    };
    const up = async () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      await supabase().from("vision_items").update({ x: nx, y: ny, z_index: top }).eq("id", item.id);
      bump();
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  }

  async function ensureBoard() {
    if (board) return board.id;
    const r = await supabase().from("vision_boards").insert({ user_id: user!.id, year, title: `${t("goals.visionTitle")} ${year}` }).select("id").maybeSingle();
    return (r.data as { id: string } | null)?.id ?? null;
  }

  async function add() {
    if (!user) return;
    setBusy(true);
    try {
      const boardId = await ensureBoard();
      if (!boardId) return;
      const rot = Math.round((Math.random() * 10 - 5) * 10) / 10;
      const base = { user_id: user.id, board_id: boardId, x: 8 + Math.random() * 50, y: 6 + Math.random() * 45, rotation: rot, z_index: items.length + 1 };
      if (modal === "image" && file) {
        const path = await uploadImage(file, user.id, "vision");
        await supabase().from("vision_items").insert({ ...base, type: "image", image_url: path, text: text.trim() || null, width: 34, height: 30 });
      } else if (modal === "text" && text.trim()) {
        await supabase().from("vision_items").insert({ ...base, type: "text", text: text.trim(), width: 30, height: 12 });
      } else return;
      setText(""); setFile(null); setModal(null);
      bump();
    } finally { setBusy(false); }
  }

  async function remove(id: string) {
    await supabase().from("vision_items").delete().eq("id", id);
    bump();
  }

  return (
    <Card
      title={`${t("goals.vision")}`}
      icon={<Flower2 size={20} className="text-pink" />}
    >
      <div ref={area} className="relative h-[340px] overflow-hidden rounded-2xl border border-line/60 bg-white/30">
        {merged.length === 0 && (
          <p className="absolute inset-0 grid place-items-center px-8 text-center text-sm text-muted">{t("goals.visionEmpty")}</p>
        )}
        {merged.map((it) => (
          <Item key={it.id} item={it} onPointerDown={(e) => startDrag(e, it)} onDelete={() => remove(it.id)} />
        ))}
      </div>
      <div className="mt-4 flex flex-wrap justify-center gap-2">
        <button className="btn" onClick={() => setModal("image")}><ImagePlus size={15} /> {t("goals.addPhoto")}</button>
        <button className="btn" onClick={() => setModal("text")}><StickyNote size={15} /> {t("goals.addNote")}</button>
      </div>

      <Modal open={modal !== null} onClose={() => setModal(null)} title={<span className="flex items-center gap-2"><Plus size={16} /> {t("goals.addWish")}</span>} width="max-w-sm">
        <div className="space-y-3">
          {modal === "image" && (
            <input type="file" accept="image/*" className="field !py-2" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
          )}
          <input className="field" autoFocus value={text} placeholder={modal === "image" ? t("goals.caption") : t("goals.wishText")}
            onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.key === "Enter" && add()} />
        </div>
        <div className="mt-5 flex justify-end gap-2">
          <button className="btn" onClick={() => setModal(null)}>{t("common.cancel")}</button>
          <button className="btn btn-primary" disabled={busy || (modal === "image" ? !file : !text.trim())} onClick={add}>{t("common.add")}</button>
        </div>
      </Modal>
    </Card>
  );
}
