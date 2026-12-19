"use client";

import { notFound } from "next/navigation";
import { Sparkles } from "lucide-react";
import { NAV } from "@/components/shell/nav";
import { useT } from "@/providers";

// Sections that are designed but not built yet. Each gets its own real page in a later stage.
export function ComingSoon({ section }: { section: string }) {
  const { t } = useT();
  const item = NAV.find((n) => n.href === `/${section}`);
  if (!item) notFound();
  const Icon = item.icon;

  return (
    <div className="glass grid min-h-[420px] place-items-center p-10 text-center">
      <div className="max-w-sm">
        <span className="mx-auto mb-5 grid h-16 w-16 place-items-center rounded-2xl text-white" style={{ background: "var(--grad)" }}>
          <Icon size={28} />
        </span>
        <h1 className="flex items-center justify-center gap-2 text-2xl font-bold">
          {t(item.key)} <Sparkles size={18} className="text-violet" />
        </h1>
        <p className="mt-3 font-medium">{t("soon.title")}</p>
        <p className="mt-1 text-muted">{t("soon.text")}</p>
      </div>
    </div>
  );
}
