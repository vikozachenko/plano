"use client";

import { createContext, useContext, useState, type ReactNode } from "react";
import { ChevronDown, ChevronUp, X } from "lucide-react";
import { useT } from "@/providers";
import { Embed } from "./Embed";
import { parseMedia, type Parsed } from "./parse";

type Playing = { title: string; p: Parsed; nonce: number } | null;
const Ctx = createContext<{ playing: Playing; play: (title: string, url: string) => void; close: () => void }>({ playing: null, play: () => {}, close: () => {} });
export const usePlayer = () => useContext(Ctx);

/** Lives in the app shell, so music keeps playing while you move between sections. */
export function PlayerProvider({ children }: { children: ReactNode }) {
  const [playing, setPlaying] = useState<Playing>(null);
  const [min, setMin] = useState(false);
  const { t } = useT();
  const play = (title: string, url: string) => {
    const p = parseMedia(url);
    if (!p?.src) return;
    setMin(false);
    setPlaying({ title, p, nonce: Date.now() });
  };
  return (
    <Ctx.Provider value={{ playing, play, close: () => setPlaying(null) }}>
      {children}
      {playing && (
        <div className="fixed bottom-[calc(6.5rem+env(safe-area-inset-bottom))] right-3 z-40 w-[min(360px,calc(100vw-1.5rem))] lg:bottom-5 lg:right-5">
          <div className="glass-strong rounded-3xl p-2.5 shadow-xl">
            <div className="flex items-center gap-2 px-2 pb-2">
              <span className="text-lg">{playing.p.emoji}</span>
              <div className="min-w-0 flex-1">
                <div className="text-[11px] uppercase tracking-wider text-faint">{t("media.nowPlaying")}</div>
                <div className="truncate text-sm font-semibold">{playing.title}</div>
              </div>
              <button className="icon-btn !h-8 !w-8" onClick={() => setMin((m) => !m)} aria-label={t("media.minimize")}>{min ? <ChevronUp size={15} /> : <ChevronDown size={15} />}</button>
              <button className="icon-btn !h-8 !w-8" onClick={() => setPlaying(null)} aria-label={t("common.close")}><X size={15} /></button>
            </div>
            {/* stays mounted (just collapsed) so the sound doesn't stop */}
            <div className={min ? "h-0 overflow-hidden opacity-0" : ""}>
              <Embed key={playing.nonce} p={playing.p} autoplay />
            </div>
          </div>
        </div>
      )}
    </Ctx.Provider>
  );
}
