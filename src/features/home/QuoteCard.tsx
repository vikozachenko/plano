"use client";

import { Flower2 } from "lucide-react";
import { Card } from "@/components/ui";
import { useT } from "@/providers";
import { supabase } from "@/lib/supabase/client";
import { unwrap, useLoad } from "@/lib/hooks";
import type { Quote } from "@/lib/types";

// Built-in rotation. Add your own in the `quotes` table and they join the rotation.
const BUILT_IN: Record<"uk" | "en", string[]> = {
  uk: [
    "Кожен день — це чиста сторінка. Пиши на ній те, чим пишатимешся.",
    "Маленькі кроки щодня складаються у великі зміни.",
    "Не треба бути ідеальною. Треба бути послідовною.",
    "Спокій — теж продуктивність.",
    "Ти вже ближче до цілі, ніж учора.",
    "Роби сьогодні те, за що завтра скажеш собі дякую.",
    "Мрії стають цілями, коли їх записати.",
  ],
  en: [
    "Every day is a blank page. Write something you'll be proud of.",
    "Small steps every day add up to big change.",
    "You don't have to be perfect. You have to be consistent.",
    "Rest is productive too.",
    "You're closer to your goal than you were yesterday.",
    "Do something today that tomorrow-you will thank you for.",
    "Dreams become goals when you write them down.",
  ],
};

export function QuoteCard() {
  const { t, locale } = useT();
  const { data: mine } = useLoad(
    async () => unwrap(await supabase().from("quotes").select("*")) as Quote[],
    [],
    [] as Quote[],
  );

  const dayOfYear = Math.floor((Date.now() - new Date(new Date().getFullYear(), 0, 0).getTime()) / 86400000);
  const pool = [...BUILT_IN[locale].map((text) => ({ text, author: null as string | null })), ...mine];
  const q = pool[dayOfYear % pool.length];

  return (
    <Card title={t("home.quote")} icon={<Flower2 size={20} className="text-pink" />}>
      <div className="flex items-center gap-4">
        <div
          className="grid h-[104px] w-[104px] shrink-0 place-items-center rounded-2xl text-4xl"
          style={{
            background:
              "radial-gradient(circle at 30% 25%, #ffe1ec, transparent 60%), radial-gradient(circle at 75% 80%, #d9ccff, transparent 60%), linear-gradient(135deg, #ffd9a8, #ffb6c9)",
          }}
        >
          🌸
        </div>
        <blockquote className="text-[16px] font-medium italic leading-snug">
          “{q.text}”
          {q.author && <footer className="mt-1 text-sm not-italic text-muted">— {q.author}</footer>}
        </blockquote>
      </div>
    </Card>
  );
}
