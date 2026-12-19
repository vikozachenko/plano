"use client";

import { useEffect, useRef, useState } from "react";
import { Eraser, Undo2 } from "lucide-react";
import clsx from "clsx";
import { Modal } from "@/components/ui";
import { useT } from "@/providers";

const COLORS = ["#2b2a4a", "#52a2ff", "#b885ff", "#ff7baf", "#4be3a0", "#ffa36b"];

export function Sketch({ open, onClose, onSave }: { open: boolean; onClose: () => void; onSave: (file: File) => void }) {
  const { t } = useT();
  const ref = useRef<HTMLCanvasElement>(null);
  const drawing = useRef(false);
  const history = useRef<ImageData[]>([]);
  const [color, setColor] = useState(COLORS[0]);
  const [size, setSize] = useState(4);
  const [erase, setErase] = useState(false);

  useEffect(() => {
    if (!open) return;
    const id = requestAnimationFrame(() => {
      const c = ref.current; if (!c) return;
      const ctx = c.getContext("2d")!;
      ctx.fillStyle = "#ffffff"; ctx.fillRect(0, 0, c.width, c.height); history.current = [];
    });
    return () => cancelAnimationFrame(id);
  }, [open]);

  const pos = (e: React.PointerEvent) => { const c = ref.current!, r = c.getBoundingClientRect(); return { x: ((e.clientX - r.left) / r.width) * c.width, y: ((e.clientY - r.top) / r.height) * c.height }; };
  function down(e: React.PointerEvent) {
    const c = ref.current!, ctx = c.getContext("2d")!;
    history.current.push(ctx.getImageData(0, 0, c.width, c.height)); if (history.current.length > 20) history.current.shift();
    drawing.current = true; c.setPointerCapture(e.pointerId);
    const p = pos(e); ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x + 0.01, p.y);
    ctx.lineCap = "round"; ctx.lineJoin = "round"; ctx.lineWidth = erase ? size * 4 : size; ctx.strokeStyle = erase ? "#ffffff" : color; ctx.stroke();
  }
  function move(e: React.PointerEvent) {
    if (!drawing.current) return;
    const ctx = ref.current!.getContext("2d")!, p = pos(e); ctx.lineTo(p.x, p.y); ctx.stroke();
  }
  function undo() { const c = ref.current!, h = history.current.pop(); if (h) c.getContext("2d")!.putImageData(h, 0, 0); }
  function save() {
    ref.current!.toBlob((b) => { if (b) { onSave(new File([b], `sketch-${Date.now()}.png`, { type: "image/png" })); onClose(); } }, "image/png");
  }

  return (
    <Modal open={open} onClose={onClose} title={t("notes.sketch")} width="max-w-2xl">
      <div className="flex flex-wrap items-center gap-3 pb-3">
        {COLORS.map((c) => <button key={c} aria-label={c} onClick={() => { setColor(c); setErase(false); }} className={clsx("h-7 w-7 rounded-full", !erase && color === c && "ring-4 ring-accent/25")} style={{ background: c }} />)}
        <input type="range" min={2} max={16} value={size} onChange={(e) => setSize(Number(e.target.value))} className="slider w-28" style={{ "--p": `${((size - 2) / 14) * 100}%` } as React.CSSProperties} />
        <button className={clsx("icon-btn", erase && "!bg-accent/20")} onClick={() => setErase(!erase)} aria-label="erase"><Eraser size={16} /></button>
        <button className="icon-btn" onClick={undo} aria-label="undo"><Undo2 size={16} /></button>
      </div>
      <canvas ref={ref} width={1000} height={600} onPointerDown={down} onPointerMove={move} onPointerUp={() => (drawing.current = false)}
        className="w-full touch-none rounded-2xl border border-line bg-white" style={{ aspectRatio: "10/6", cursor: "crosshair" }} />
      <div className="mt-4 flex justify-end gap-2"><button className="btn" onClick={onClose}>{t("common.cancel")}</button><button className="btn btn-primary" onClick={save}>{t("notes.insert")}</button></div>
    </Modal>
  );
}
