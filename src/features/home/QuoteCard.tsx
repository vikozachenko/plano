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
    ["Ти не зобов'язана встигати все за один день. Достатньо зробити одну важливу річ уважно, а решта почекає до завтра.", null],
    ["Іноді найсміливіше, що можна зробити, — це зупинитися, видихнути й обрати те, що справді твоє, а не те, чого від тебе чекають.", null],
    ["Мотивація приходить і йде, а система залишається. Збудуй собі такий день, у якому гарні справи відбуваються майже самі.", null],
    ["Не порівнюй свій початок із чужою серединою. У кожного свій темп, і твій — абсолютно нормальний.", null],
    ["Коли здається, що нічого не виходить, згадай: ріст майже завжди відбувається тихо, під землею, задовго до першого паростка.", null],
    ["Найкраща інвестиція — у себе: у здоров'я, знання, стосунки й спокій. Вона єдина, яка точно повертається.", null],
    ["Велика мрія не лякає, якщо розрізати її на маленькі кроки. Сьогодні потрібен лише один.", null],
    ["Будь добрішою до себе, ніж звикла. Ти йдеш непростим шляхом, і кожен твій крок уже чогось вартий.", null],
    ["Рік складається з окремих днів. Зроби цей день таким, щоб через рік ти була вдячна самій собі за нього.", null],
    ["Не чекай ідеального моменту. Він майже ніколи не настає, зате момент «достатньо добрий» — просто зараз.", null],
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
    ["You don't have to catch up with everything in one day. Do one important thing with care and let the rest wait until tomorrow.", null],
    ["Sometimes the bravest thing is to stop, breathe, and choose what is truly yours instead of what others expect of you.", null],
    ["Motivation comes and goes, but a system stays. Build a day in which good things happen almost on their own.", null],
    ["Don't compare your beginning to someone else's middle. Everyone has their own pace, and yours is perfectly fine.", null],
    ["When it feels like nothing is working, remember that growth is mostly quiet and underground long before the first sprout appears.", null],
    ["The best investment is in yourself: health, knowledge, relationships and peace. It is the one that always pays back.", null],
    ["A big dream stops being scary once you cut it into small steps. Today you only need one.", null],
    ["Be kinder to yourself than you are used to. You are walking a hard road, and every step of it already counts.", null],
    ["A year is made of single days. Make this one a day that future-you will thank you for.", null],
    ["Don't wait for the perfect moment. It almost never comes, but the moment that is good enough is right now.", null],
  ],
};

const EMOJIS = ["🌸", "🌿", "✨", "🌙", "☀️", "🦋", "🌊", "🔥", "💫", "🍀", "🌈", "📚", "🎯", "🌻", "🕊️", "💪", "🧘‍♀️", "🍓", "🪴", "🌟", "🫶", "🌷", "🏔️", "☕", "🐝", "🍋", "🎧", "🌅"];
const BGS = [
  "radial-gradient(circle at 30% 25%, #ffe1ec, transparent 60%), radial-gradient(circle at 75% 80%, #d9ccff, transparent 60%), linear-gradient(135deg, #ffd9a8, #ffb6c9)",
  "radial-gradient(circle at 25% 20%, #d9f7ff, transparent 60%), radial-gradient(circle at 80% 85%, #e0d4ff, transparent 60%), linear-gradient(135deg, #b9e6ff, #c9b8ff)",
  "radial-gradient(circle at 30% 25%, #fff3c4, transparent 60%), radial-gradient(circle at 75% 80%, #ffd0d0, transparent 60%), linear-gradient(135deg, #ffe3a3, #ffb199)",
  "radial-gradient(circle at 25% 25%, #e2ffe9, transparent 60%), radial-gradient(circle at 80% 80%, #cdeeff, transparent 60%), linear-gradient(135deg, #c6f1d0, #a9dcf5)",
  "radial-gradient(circle at 30% 20%, #ffd6f0, transparent 60%), radial-gradient(circle at 80% 85%, #ffe6c7, transparent 60%), linear-gradient(135deg, #f7b6e0, #ffcfa6)",
];
const hash = (str: string) => { let h = 7; for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) >>> 0; return h; };

type Item = { id?: string; text: string; author: string | null; image: string | null; mine?: boolean };

function Pic({ src, big, seed = "" }: { src: string | null; big?: boolean; seed?: string }) {
  const url = useImageUrl(src);
  const size = big ? "h-[150px] w-[150px]" : "h-[104px] w-[104px]";
  const h = hash(seed || "x");
  if (url) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={url} alt="" data-zoom className={`${size} shrink-0 cursor-zoom-in rounded-2xl object-cover shadow-sm`} />;
  }
  return (
    <div className={`${size} grid shrink-0 place-items-center rounded-2xl ${big ? "text-6xl" : "text-4xl"}`} style={{ background: BGS[(h >> 3) % BGS.length] }}>
      {EMOJIS[h % EMOJIS.length]}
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
      <div className="flex flex-col items-center gap-5 sm:flex-row sm:gap-7">
        <Pic key={q.text} src={q.image} big seed={q.text} />
        <blockquote className={`flex-1 font-bold leading-snug tracking-tight ${q.text.length > 120 ? "text-xl sm:text-2xl" : "text-2xl sm:text-[30px]"}`}>
          “{q.text}”
          {q.author && <footer className="mt-2.5 text-base font-medium text-muted">— {q.author}</footer>}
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
            {img && <><Pic src={img} seed={text} /><button className="text-sm text-danger hover:underline" onClick={() => setImg(null)}>{t("quote.remove")}</button></>}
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
              <Pic src={m.image_url ?? null} seed={m.text} />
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
