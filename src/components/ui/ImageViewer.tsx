"use client";

import { useEffect, useState } from "react";
import { ExternalLink, X } from "lucide-react";

/** Tap any picture marked with `data-zoom` to see it full screen (pinch to zoom works natively on iPhone). */
export function ImageViewer() {
  const [src, setSrc] = useState<string | null>(null);
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const img = (e.target as HTMLElement | null)?.closest?.("img[data-zoom]") as HTMLImageElement | null;
      if (!img) return;
      const s = img.currentSrc || img.src;
      if (!s) return;
      e.stopPropagation(); e.preventDefault();
      setSrc(s);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setSrc(null);
    document.addEventListener("click", onClick, true);
    window.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("click", onClick, true); window.removeEventListener("keydown", onKey); };
  }, []);
  if (!src) return null;
  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/90 p-2" onClick={() => setSrc(null)} style={{ touchAction: "pinch-zoom" }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt="" className="max-h-[100dvh] max-w-full rounded-xl object-contain" onClick={(e) => e.stopPropagation()} />
      <div className="absolute right-3 top-[max(0.75rem,env(safe-area-inset-top))] flex gap-2">
        <a href={src} target="_blank" rel="noopener noreferrer" onClick={(e) => e.stopPropagation()} className="grid h-11 w-11 place-items-center rounded-full bg-white/15 text-white backdrop-blur"><ExternalLink size={18} /></a>
        <button onClick={() => setSrc(null)} aria-label="close" className="grid h-11 w-11 place-items-center rounded-full bg-white/15 text-white backdrop-blur"><X size={20} /></button>
      </div>
    </div>
  );
}
