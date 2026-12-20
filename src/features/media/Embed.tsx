"use client";

import clsx from "clsx";
import { ExternalLink } from "lucide-react";
import { useT } from "@/providers";
import type { Parsed } from "./parse";

export function Embed({ p, autoplay, className }: { p: Parsed; autoplay?: boolean; className?: string }) {
  const { t } = useT();
  if (!p.src) {
    return (
      <div className={clsx("grid place-items-center gap-3 rounded-2xl bg-white/50 p-8 text-center", className)}>
        <div className="text-4xl">{p.emoji}</div>
        <p className="max-w-xs text-sm text-muted">{t("media.noEmbed")}</p>
        <a className="btn btn-primary" href={p.url} target="_blank" rel="noopener noreferrer"><ExternalLink size={15} /> {t("media.open")}</a>
      </div>
    );
  }
  let src = p.src;
  if (autoplay && p.platform === "youtube") src += `${src.includes("?") ? "&" : "?"}autoplay=1&rel=0`;
  if (autoplay && p.platform === "soundcloud") src += "&auto_play=true";
  if (autoplay && p.platform === "vimeo") src += "?autoplay=1";
  return (
    <iframe
      src={src} title={p.label} loading="lazy" allowFullScreen
      allow="autoplay; encrypted-media; fullscreen; picture-in-picture; clipboard-write"
      className={clsx("w-full rounded-2xl border-0 bg-black/5", !p.h && "aspect-video", className)}
      style={p.h ? { height: p.h } : undefined}
    />
  );
}
