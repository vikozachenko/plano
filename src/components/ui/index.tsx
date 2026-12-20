"use client";

import { useEffect, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import clsx from "clsx";
import { useT } from "@/providers";
import { useImageUrl } from "@/lib/images";

export function Card({
  title, icon, action, children, className,
}: {
  title?: ReactNode; icon?: ReactNode; action?: ReactNode; children: ReactNode; className?: string;
}) {
  return (
    <section className={clsx("glass p-5 sm:p-6", className)}>
      {(title || action) && (
        <header className="mb-4 flex items-start justify-between gap-3">
          <h2 className="card-title">{icon}{title}</h2>
          {action}
        </header>
      )}
      {children}
    </section>
  );
}

export function Progress({ value, className }: { value: number; className?: string }) {
  return (
    <div className={clsx("progress", className)}>
      <i style={{ width: `${Math.max(0, Math.min(100, value))}%` }} />
    </div>
  );
}

export function Modal({
  open, onClose, title, children, width = "max-w-md",
}: {
  open: boolean; onClose: () => void; title: ReactNode; children: ReactNode; width?: string;
}) {
  const { t } = useT();
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);
  if (!open || typeof document === "undefined") return null;
  // portal: a glass card (backdrop-filter) would otherwise become the containing block of position:fixed
  return createPortal(
    <div
      className="fixed inset-0 z-[70] flex items-end justify-center bg-[#0b0c16]/30 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-[max(0.75rem,env(safe-area-inset-top))] backdrop-blur-sm sm:items-center"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className={clsx("glass-strong pop max-h-full w-full overflow-y-auto overscroll-contain rounded-3xl p-5 sm:p-6", width)} role="dialog" aria-modal>
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-lg font-semibold">{title}</h3>
          <button className="icon-btn !h-9 !w-9" onClick={onClose} aria-label={t("common.close")}>
            <X size={16} />
          </button>
        </div>
        {children}
      </div>
    </div>,
    document.body,
  );
}

export function Avatar({ name, size = 36, src }: { name?: string | null; size?: number; src?: string | null }) {
  const url = useImageUrl(src);
  const initial = (name || "?").trim().charAt(0).toUpperCase();
  return (
    <span
      className="relative inline-flex shrink-0 items-center justify-center rounded-full font-semibold text-white"
      style={{
        width: size, height: size, fontSize: size * 0.42,
        background: "linear-gradient(135deg, var(--accent), var(--violet) 60%, var(--pink))",
      }}
    >
      {url
        // eslint-disable-next-line @next/next/no-img-element
        ? <img src={url} alt="" className="h-full w-full rounded-full object-cover" /> : initial}
      <i className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full border-2 border-white bg-[#35c46a]" />
    </span>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="rounded-2xl border border-dashed border-line px-4 py-6 text-center text-sm text-muted">{children}</p>;
}
