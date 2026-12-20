"use client";

import clsx from "clsx";
import { Star } from "lucide-react";
import { useImageUrl } from "@/lib/images";
import type { Book } from "@/lib/types";

export function Stars({ value, size = 16 }: { value: number; size?: number }) {
  return (
    <span className="inline-flex gap-0.5">
      {[1, 2, 3, 4, 5].map((i) => {
        const fill = Math.max(0, Math.min(1, value - (i - 1)));
        return (
          <span key={i} className="relative inline-block" style={{ width: size, height: size }}>
            <Star size={size} className="absolute inset-0 text-[#ffd9a0]" fill="currentColor" strokeWidth={0} />
            <span className="absolute inset-0 overflow-hidden" style={{ width: `${fill * 100}%` }}>
              <Star size={size} className="text-[#ffa63d]" fill="currentColor" strokeWidth={0} />
            </span>
          </span>
        );
      })}
    </span>
  );
}

export function BookCover({ book, className }: { book: Pick<Book, "title" | "author" | "cover_url" | "spine_color">; className?: string }) {
  const url = useImageUrl(book.cover_url);
  const c = book.spine_color ?? "#b885ff";
  return (
    <div className={clsx("relative shrink-0 overflow-hidden rounded-md shadow-[0_8px_18px_-6px_rgba(60,50,120,.35)]", className)}
      style={{ background: `linear-gradient(135deg, ${c}55, ${c}1f)`, borderLeft: `5px solid ${c}` }}>
      {url
        // eslint-disable-next-line @next/next/no-img-element
        ? <img src={url} alt="" className="h-full w-full object-cover" />
        : (
          <div className="flex h-full flex-col justify-between p-2.5">
            <div className="line-clamp-4 [overflow-wrap:anywhere] hyphens-auto text-[12.5px] font-extrabold leading-[1.15] text-ink/90">{book.title}</div>
            <div className="truncate text-[9px] text-ink/60">{book.author}</div>
          </div>
        )}
    </div>
  );
}
