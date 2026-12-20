"use client";

import { useEffect, useRef, useState } from "react";
import { Flower2, ImagePlus, Maximize2, Minimize2, Plus, RotateCw, StickyNote, X } from "lucide-react";
import { Card, Modal } from "@/components/ui";
import { useAuth, useT, useUi } from "@/providers";
import { supabase } from "@/lib/supabase/client";
import { uploadImage, useImageUrl } from "@/lib/images";
import type { VisionBoard as Board, VisionItem } from "@/lib/types";

function Item({ item, onPointerDown, onResize, onRotate, onDelete }: {
  item: VisionItem; onPointerDown: (e: React.PointerEvent) => void; onResize: (e: React.PointerEvent) => void; onRotate: () => void; onDelete: () => void;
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
          <img src={url} alt="" draggable={false} className="block h-auto w-full" />
        )}
        {item.text && <p className={isImage ? "px-1 pt-1 text-center text-[11px] text-[#3a3556]" : "text-center text-[13px] font-medium text-[#3a3556]"}>{item.text}</p>}
      </div>
      <button
        onPointerDown={(e) => e.stopPropagation()} onClick={onDelete}
        className="keep-light absolute -right-2 -top-2 hidden h-6 w-6 place-items-center rounded-full bg-white text-[#6b6788] shadow group-hover:grid [@media(hover:none)]:grid"
        aria-label="Delete"
      ><X size={12} /></button>
      <button
        onPointerDown={(e) => e.stopPropagation()} onClick={onRotate}
        className="keep-light absolute -left-2 -top-2 hidden h-6 w-6 place-items-center rounded-full bg-white text-[#6b6788] shadow group-hover:grid [@media(hover:none)]:grid"
        aria-label="Rotate"
      ><RotateCw size={12} /></button>
      <span
        onPointerDown={onResize}
        className="keep-light absolute -bottom-2 -right-2 hidden h-5 w-5 cursor-nwse-resize rounded-full border-2 border-white bg-violet shadow group-hover:block [@media(hover:none)]:block"
        style={{ touchAction: "none" }}
      />
    </div>
  );
}

export function VisionBoard({ board, items, year, tall, title }: { board: Board | null; items: VisionItem[]; year: number; tall?: boolean; title?: string }) {
  const { t } = useT();
  const { user } = useAuth();
  const { bump } = useUi();
  const area = useRef<HTMLDivElement>(null);
  const [local, setLocal] = useState<Record<string, Partial<VisionItem>>>({});
  const [modal, setModal] = useState<"image" | "text" | null>(null);
  const [text, setText] = useState("");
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

  function startResize(e: React.PointerEvent, item: VisionItem) {
    e.stopPropagation(); e.preventDefault();
    const box = area.current?.getBoundingClientRect();
    if (!box) return;
    const sx = e.clientX, w0 = item.width;
    let nw = w0;
    const move = (ev: PointerEvent) => {
      nw = Math.min(90, Math.max(10, w0 + ((ev.clientX - sx) / box.width) * 100));
      setLocal((l) => ({ ...l, [item.id]: { ...l[item.id], width: nw } }));
    };
    const up = async () => {
      window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", up);
      await supabase().from("vision_items").update({ width: nw }).eq("id", item.id);
      bump();
    };
    window.addEventListener("pointermove", move); window.addEventListener("pointerup", up);
  }
  async function rotate(item: VisionItem) {
    const r = (Math.round(item.rotation / 15) * 15 + 15) % 360;
    setLocal((l) => ({ ...l, [item.id]: { ...l[item.id], rotation: r } }));
    await supabase().from("vision_items").update({ rotation: r }).eq("id", item.id);
    bump();
  }

  const [full, setFull] = useState(false);
  const [files, setFiles] = useState<File[]>([]);
  useEffect(() => {
    if (!full) return;
    const k = (e: KeyboardEvent) => e.key === "Escape" && setFull(false);
    window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k);
  }, [full]);

  async function ensureBoard() {
    if (board) return board.id;
    const r = await supabase().from("vision_boards").insert({ user_id: user!.id, year, title: `${t("goals.visionTitle")} ${year}` }).select("id").maybeSingle();
    return (r.data as { id: string } | null)?.id ?? null;
  }

  async function uploadFiles(list: File[], caption?: string, at?: { x: number; y: number }) {
    if (!user) return;
    const boardId = await ensureBoard();
    if (!boardId) return;
    for (const [i, f] of list.entries()) {
      const path = await uploadImage(f, user.id, "vision");
      const x = at ? Math.min(70, Math.max(0, at.x - 12 + i * 4)) : 6 + ((i * 17 + Math.random() * 20) % 55);
      const y = at ? Math.min(65, Math.max(0, at.y - 10 + i * 4)) : 5 + ((i * 13 + Math.random() * 20) % 45);
      const rot = Math.round((Math.random() * 10 - 5) * 10) / 10;
      await supabase().from("vision_items").insert({ user_id: user.id, board_id: boardId, x, y, rotation: rot, z_index: Math.max(0, ...items.map((m) => m.z_index)) + 1 + i, type: "image", image_url: path, text: list.length === 1 ? caption?.trim() || null : null, width: 28, height: 26 });
    }
    bump();
  }
  async function onDrop(e: React.DragEvent) {
    const fl = Array.from(e.dataTransfer.files).filter((f) => f.type.startsWith("image/"));
    if (!fl.length) return;
    e.preventDefault();
    const box = area.current?.getBoundingClientRect();
    setBusy(true);
    try { await uploadFiles(fl, "", box ? { x: ((e.clientX - box.left) / box.width) * 100, y: ((e.clientY - box.top) / box.height) * 100 } : undefined); } finally { setBusy(false); }
  }
  async function pasteFiles(data: DataTransfer | null) {
    const fl = Array.from(data?.files ?? []).filter((f) => f.type.startsWith("image/"));
    if (!fl.length) return false;
    setBusy(true);
    try { await uploadFiles(fl); } finally { setBusy(false); }
    return true;
  }
  function onPaste(e: React.ClipboardEvent) {
    if (Array.from(e.clipboardData.files).some((f) => f.type.startsWith("image/"))) e.preventDefault();
    void pasteFiles(e.clipboardData);
  }
  // Ctrl+V anywhere on the page (not inside a text field) drops the pasted picture on the board
  const pasteRef = useRef(pasteFiles);
  useEffect(() => { pasteRef.current = pasteFiles; });
  useEffect(() => {
    const h = (e: ClipboardEvent) => {
      const el = e.target as HTMLElement | null;
      if (el?.closest("input, textarea, [contenteditable=true]")) return;
      if (area.current?.contains(el)) return; // already handled by the board's own onPaste
      if (!Array.from(e.clipboardData?.files ?? []).some((f) => f.type.startsWith("image/"))) return;
      e.preventDefault();
      void pasteRef.current(e.clipboardData);
    };
    window.addEventListener("paste", h);
    return () => window.removeEventListener("paste", h);
  }, []);

  async function add() {
    if (!user) return;
    setBusy(true);
    try {
      const boardId = await ensureBoard();
      if (!boardId) return;
      const rot = Math.round((Math.random() * 10 - 5) * 10) / 10;
      const base = { user_id: user.id, board_id: boardId, x: 8 + Math.random() * 50, y: 6 + Math.random() * 45, rotation: rot, z_index: Math.max(0, ...items.map((m) => m.z_index)) + 1 };
      if (modal === "image" && files.length) {
        await uploadFiles(files, text);
      } else if (modal === "text" && text.trim()) {
        await supabase().from("vision_items").insert({ ...base, type: "text", text: text.trim(), width: 30, height: 12 });
      } else return;
      setText(""); setFiles([]); setModal(null);
      bump();
    } finally { setBusy(false); }
  }

  async function remove(id: string) {
    await supabase().from("vision_items").delete().eq("id", id);
    bump();
  }

  const board_ = (
    <div ref={area} tabIndex={0} onDragOver={(e) => e.preventDefault()} onDrop={onDrop} onPaste={onPaste}
      className={full ? "relative min-h-0 flex-1 overflow-hidden rounded-2xl border border-line/60 bg-white/30 outline-none" : `relative ${tall ? "h-[68vh] min-h-[420px]" : "h-[380px]"} resize-y overflow-hidden rounded-2xl border border-line/60 bg-white/30 outline-none`}>
      {busy && <span className="absolute right-3 top-3 z-[5] rounded-full bg-white/80 px-3 py-1 text-xs text-[#3a3556]">…</span>}
      {merged.length === 0 && (
        <p className="absolute inset-0 grid place-items-center px-8 text-center text-sm text-muted">{t("goals.visionEmpty")}</p>
      )}
      {merged.map((it) => (
        <Item key={it.id} item={it} onPointerDown={(e) => startDrag(e, it)} onResize={(e) => startResize(e, it)} onRotate={() => rotate(it)} onDelete={() => remove(it.id)} />
      ))}
    </div>
  );
  const bar = (
    <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
      <button className="btn" onClick={() => setModal("image")}><ImagePlus size={15} /> {t("goals.addPhoto")}</button>
      <button className="btn" onClick={() => setModal("text")}><StickyNote size={15} /> {t("goals.addNote")}</button>
      <span className="hidden text-xs text-muted md:inline">{t("vision.hint")} {t("boards.dropHint")}</span>
    </div>
  );
  const dialog = (
    <Modal open={modal !== null} onClose={() => setModal(null)} title={<span className="flex items-center gap-2"><Plus size={16} /> {modal === "text" ? t("goals.addNote") : t("goals.addPhoto")}</span>} width="max-w-sm">
      <div className="space-y-3">
        {modal === "image" && (
          <><input type="file" accept="image/*" multiple className="field !py-2" onChange={(e) => setFiles(Array.from(e.target.files ?? []))} /><p className="text-xs text-muted">{t("vision.addMany")}</p></>
        )}
        <input className="field" autoFocus value={text} placeholder={modal === "image" ? t("goals.caption") : t("goals.wishText")}
          onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.key === "Enter" && add()} />
      </div>
      <div className="mt-5 flex justify-end gap-2">
        <button className="btn" onClick={() => setModal(null)}>{t("common.cancel")}</button>
        <button className="btn btn-primary" disabled={busy || (modal === "image" ? files.length === 0 : !text.trim())} onClick={add}>{t("common.add")}</button>
      </div>
    </Modal>
  );

  if (full) {
    return (
      <div className="fixed inset-0 z-[60] bg-black/45 p-3 backdrop-blur-sm">
        <div className="glass-strong flex h-full flex-col rounded-[26px] p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-lg font-semibold"><Flower2 size={20} className="text-pink" /> {title ?? t("goals.vision")}</h2>
            <button className="btn" onClick={() => setFull(false)}><Minimize2 size={15} /> {t("vision.exit")}</button>
          </div>
          {board_}
          {bar}
        </div>
        {dialog}
      </div>
    );
  }
  return (
    <Card
      title={title ?? t("goals.vision")}
      icon={<Flower2 size={20} className="text-pink" />}
      action={<button className="icon-btn" onClick={() => setFull(true)} aria-label={t("vision.full")} title={t("vision.full")}><Maximize2 size={16} /></button>}
    >
      {board_}
      {bar}
      {dialog}
    </Card>
  );
}
