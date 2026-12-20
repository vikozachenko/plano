"use client";

import { useRef, useState } from "react";
import { Dices, Flower2, Globe, ImagePlus, Plus, Trash2 } from "lucide-react";
import { Card, Modal } from "@/components/ui";
import { useAuth, useT, useUi } from "@/providers";
import { supabase } from "@/lib/supabase/client";
import { unwrap, useLoad } from "@/lib/hooks";
import { uploadImage, useImageUrl } from "@/lib/images";
import type { Quote } from "@/lib/types";

// Built-in rotation. Your own quotes and stickers (with pictures) join it.
const BUILT_IN: Record<"uk" | "en", [string, string | null][]> = {
  uk: [
    ["Кожен день — це чиста сторінка. Пиши на ній те, чим пишатимешся.", null],
    ["Маленькі кроки щодня складаються у великі зміни.", null],
    ["Не треба бути ідеальною. Треба бути послідовною.", null],
    ["Спокій — теж продуктивність.", null],
    ["Ти вже ближче до цілі, ніж учора.", null],
    ["Роби сьогодні те, за що завтра скажеш собі дякую.", null],
    ["Мрії стають цілями, коли їх записати.", null],
    ["Починай там, де ти є. Використовуй те, що маєш. Роби те, що можеш.", "Артур Еш"],
    ["Дисципліна — це міст між цілями та досягненнями.", "Джим Рон"],
    ["Ніколи не пізно стати тим, ким ти могла б бути.", "Джордж Еліот"],
    ["Успіх — це сума невеликих зусиль, що повторюються день за днем.", "Роберт Колльєр"],
    ["Те, що ти робиш щодня, важливіше за те, що ти робиш раз у житті.", null],
    ["Найкращий час посадити дерево був 20 років тому. Другий найкращий — зараз.", "Китайське прислів'я"],
    ["Не рівняйся на інших. Рівняйся на себе вчорашню.", null],
    ["Зроби перший крок, і шлях з'явиться сам.", null],
    ["Відпочинок — це частина роботи, а не нагорода за неї.", null],
    ["Ти не мусиш бачити всю сходинку. Просто зроби перший крок.", "Мартін Лютер Кінг"],
    ["Сміливість — це не відсутність страху, а рішення, що щось важливіше за нього.", null],
    ["Одна справа, доведена до кінця, дає більше, ніж десять почате.", null],
    ["Бережи свою енергію: вона — найцінніший ресурс.", null],
    ["Прогрес, а не досконалість.", null],
    ["Сьогодні — гарний день, щоб зробити щось для майбутньої себе.", null],
    ["Ти робиш більше, ніж тобі здається.", null],
    ["Навіть найдовша подорож починається з одного кроку.", "Лао-цзи"],
    ["Фокус на одному — це суперсила.", null],
    ["Звички формують тебе тихіше, але надійніше за мотивацію.", null],
    ["Вір у процес — результат прийде.", null],
    ["Дозволь собі рости у власному темпі.", null],
    ["Те, що ти читаєш і вчиш сьогодні, стає тобою завтра.", null],
    ["Рухайся вперед, навіть якщо кроки маленькі.", null],
  ],
  en: [
    ["Every day is a blank page. Write something you'll be proud of.", null],
    ["Small steps every day add up to big change.", null],
    ["You don't have to be perfect. You have to be consistent.", null],
    ["Rest is productive too.", null],
    ["You're closer to your goal than you were yesterday.", null],
    ["Do something today that tomorrow-you will thank you for.", null],
    ["Dreams become goals when you write them down.", null],
    ["Start where you are. Use what you have. Do what you can.", "Arthur Ashe"],
    ["Discipline is the bridge between goals and accomplishment.", "Jim Rohn"],
    ["It's never too late to be what you might have been.", "George Eliot"],
    ["Success is the sum of small efforts repeated day in and day out.", "Robert Collier"],
    ["The best time to plant a tree was 20 years ago. The second best time is now.", "Chinese proverb"],
    ["A journey of a thousand miles begins with a single step.", "Lao Tzu"],
    ["Progress, not perfection.", null],
    ["Focus on one thing is a superpower.", null],
    ["Habits shape you quieter, but more reliably, than motivation.", null],
    ["Compare yourself only to who you were yesterday.", null],
    ["Protect your energy: it's your most valuable resource.", null],
    ["You're doing more than you think.", null],
    ["Let yourself grow at your own pace.", null],
  ],
};

type Item = { id?: string; text: string; author: string | null; image: string | null; mine?: boolean };

function Pic({ src, big }: { src: string | null; big?: boolean }) {
  const url = useImageUrl(src);
  const size = big ? "h-[132px] w-[132px]" : "h-[104px] w-[104px]";
  if (url) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={url} alt="" className={`${size} shrink-0 rounded-2xl object-cover shadow-sm`} />;
  }
  return (
    <div className={`${size} grid shrink-0 place-items-center rounded-2xl text-4xl`}
      style={{ background: "radial-gradient(circle at 30% 25%, #ffe1ec, transparent 60%), radial-gradient(circle at 75% 80%, #d9ccff, transparent 60%), linear-gradient(135deg, #ffd9a8, #ffb6c9)" }}>
      🌸
    </div>
  );
}

export function QuoteCard() {
  const { t, locale } = useT();
  const { user } = useAuth();
  const { bump } = useUi();
  const fileRef = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [offset, setOffset] = useState(0);
  const [web, setWeb] = useState<Item | null>(null);
  const [webErr, setWebErr] = useState(false);
  const [text, setText] = useState(""); const [author, setAuthor] = useState(""); const [img, setImg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const { data: mine } = useLoad(
    async () => unwrap(await supabase().from("quotes").select("*").order("created_at", { ascending: false })) as Quote[],
    [], [] as Quote[],
  );

  const dayOfYear = Math.floor((Date.now() - new Date(new Date().getFullYear(), 0, 0).getTime()) / 86400000);
  const pool: Item[] = [
    ...mine.map((m) => ({ id: m.id, text: m.text, author: m.author, image: m.image_url ?? null, mine: true })),
    ...BUILT_IN[locale].map(([text, author]) => ({ text, author, image: null })),
  ];
  const q: Item = web ?? pool[(dayOfYear + offset) % pool.length];

  async function fetchWeb() {
    setWebErr(false);
    try {
      const r = await fetch("https://dummyjson.com/quotes/random");
      const j = await r.json() as { quote: string; author: string };
      if (!j.quote) throw new Error("empty");
      setWeb({ text: j.quote, author: j.author, image: null });
    } catch { setWebErr(true); }
  }
  async function pick(f?: File | null) {
    if (!f || !user) return;
    setBusy(true);
    try { setImg(await uploadImage(f, user.id, "quotes")); } finally { setBusy(false); }
  }
  async function add(item?: { text: string; author: string | null; image: string | null }) {
    const row = item ?? { text: text.trim(), author: author.trim() || null, image: img };
    if (!user || !row.text) return;
    await supabase().from("quotes").insert({ user_id: user.id, text: row.text, author: row.author, image_url: row.image });
    setText(""); setAuthor(""); setImg(null); setWeb(null); bump();
  }
  async function remove(id: string) { await supabase().from("quotes").delete().eq("id", id); bump(); }

  return (
    <Card title={t("home.quote")} icon={<Flower2 size={20} className="text-pink" />}
      action={<div className="flex gap-1">
        <button className="icon-btn" onClick={() => { setWeb(null); setOffset((o) => o + 1); }} aria-label={t("quote.shuffle")} title={t("quote.shuffle")}><Dices size={17} /></button>
        <button className="icon-btn" onClick={() => setOpen(true)} aria-label={t("quote.add")} title={t("quote.add")}><Plus size={17} /></button>
      </div>}>
      <div className="flex flex-col items-center gap-4 sm:flex-row">
        <Pic src={q.image} big />
        <blockquote className="flex-1 text-[17px] font-medium italic leading-snug">
          “{q.text}”
          {q.author && <footer className="mt-1.5 text-sm not-italic text-muted">— {q.author}</footer>}
          {web && <button className="btn mt-3 text-sm not-italic" onClick={() => add({ text: web.text, author: web.author, image: null })}>{t("quote.webSave")}</button>}
        </blockquote>
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title={t("quote.manage")} width="max-w-lg">
        <div className="space-y-3">
          <textarea className="field min-h-[72px]" placeholder={t("quote.text")} value={text} onChange={(e) => setText(e.target.value)} />
          <input className="field" placeholder={t("quote.author")} value={author} onChange={(e) => setAuthor(e.target.value)} />
          <div className="flex flex-wrap items-center gap-3">
            <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => pick(e.target.files?.[0])} />
            <button className="btn" disabled={busy} onClick={() => fileRef.current?.click()}><ImagePlus size={16} /> {t("quote.image")}</button>
            {img && <><Pic src={img} /><button className="text-sm text-danger hover:underline" onClick={() => setImg(null)}>{t("quote.remove")}</button></>}
          </div>
          <div className="flex flex-wrap justify-between gap-2">
            <button className="btn" onClick={() => { fetchWeb(); setOpen(false); }}><Globe size={16} /> {t("quote.web")}</button>
            <button className="btn btn-primary" disabled={!text.trim() || busy} onClick={() => add()}>{t("common.add")}</button>
          </div>
          {webErr && <p className="text-sm text-danger">{t("quote.webErr")}</p>}
        </div>
        <div className="mt-5 max-h-[34vh] space-y-2 overflow-y-auto scroll-soft">
          {mine.length === 0 && <p className="text-sm text-muted">{t("quote.none")}</p>}
          {mine.map((m) => (
            <div key={m.id} className="glass flex items-center gap-3 rounded-2xl p-2.5">
              <Pic src={m.image_url ?? null} />
              <div className="min-w-0 flex-1 text-sm"><div className="line-clamp-3 italic">“{m.text}”</div>{m.author && <div className="mt-0.5 text-xs text-muted">— {m.author}</div>}</div>
              <button className="icon-btn text-danger" onClick={() => remove(m.id)} aria-label={t("common.delete")}><Trash2 size={15} /></button>
            </div>
          ))}
        </div>
      </Modal>
      {webErr && !open && <p className="mt-2 text-sm text-danger">{t("quote.webErr")}</p>}
    </Card>
  );
}
