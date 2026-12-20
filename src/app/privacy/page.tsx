import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Plano — Політика конфіденційності / Privacy Policy",
};

const CONTACT = "viktoriakozachenko2257@gmail.com";

export default function PrivacyPage() {
  return (
    <main className="grid min-h-screen place-items-center px-4 py-10">
      <article className="glass-strong w-full max-w-[720px] space-y-5 rounded-[30px] p-7 leading-relaxed sm:p-10">
        <h1 className="text-2xl font-bold tracking-tight">Політика конфіденційності Plano</h1>
        <p className="text-muted">Оновлено: 20 грудня 2026</p>

        <p>
          Plano — це особистий планер (цілі, звички, проєкти, нотатки). Ця сторінка пояснює, які дані
          він зберігає і як їх використовує.
        </p>

        <h2 className="text-lg font-semibold">Які дані ми зберігаємо</h2>
        <ul className="list-disc space-y-1 pl-5">
          <li>Email, ім’я та фото профілю з твого Google-акаунта, коли ти входиш через Google (або email, який ти вказала при реєстрації).</li>
          <li>Усе, що ти сама додаєш у Plano: завдання, звички, цілі, нотатки, фото, події календаря.</li>
          <li>Якщо ти натиснеш «Синхронізувати» в календарі й дозволиш доступ — події з твого Google Calendar, щоб показати їх у Plano, і події, створені в Plano, щоб надіслати їх у Google Calendar.</li>
        </ul>

        <h2 className="text-lg font-semibold">Як ми їх використовуємо</h2>
        <p>
          Лише щоб Plano працював для тебе: вхід в акаунт, збереження твоїх даних між пристроями та
          синхронізація календаря. Ми не продаємо дані, не передаємо їх рекламним мережам і не
          використовуємо для реклами чи навчання моделей.
        </p>

        <h2 className="text-lg font-semibold">Де зберігаються дані</h2>
        <p>
          Дані зберігаються у хмарній базі даних Supabase і прив’язані до твого акаунта. Застосунок
          працює на хостингу Vercel.
        </p>

        <h2 className="text-lg font-semibold">Google API</h2>
        <p>
          Використання Plano інформації, отриманої з Google API, відповідає{" "}
          <a className="text-accent underline" href="https://developers.google.com/terms/api-services-user-data-policy" target="_blank" rel="noreferrer">
            Google API Services User Data Policy
          </a>
          , зокрема вимогам щодо обмеженого використання (Limited Use). Доступ до календаря можна
          відкликати будь-коли на сторінці{" "}
          <a className="text-accent underline" href="https://myaccount.google.com/permissions" target="_blank" rel="noreferrer">
            myaccount.google.com/permissions
          </a>
          .
        </p>

        <h2 className="text-lg font-semibold">Видалення даних</h2>
        <p>
          Ти можеш експортувати дані в налаштуваннях Plano. Щоб видалити акаунт і всі дані, напиши на{" "}
          <a className="text-accent underline" href={`mailto:${CONTACT}`}>{CONTACT}</a>.
        </p>

        <hr className="border-line" />

        <h2 className="text-xl font-bold tracking-tight">Privacy Policy (English)</h2>
        <p>
          Plano is a personal planner. When you sign in with Google we store your email, name and
          profile picture, together with the content you create in the app (tasks, habits, goals,
          notes, photos, calendar events). If you choose to sync your calendar, Plano reads events from
          your Google Calendar and writes events you create in Plano back to it. Data is stored in
          Supabase and the app is hosted on Vercel. We do not sell your data, share it with advertisers,
          or use it for advertising or to train AI models. Plano&apos;s use of information received from
          Google APIs adheres to the Google API Services User Data Policy, including the Limited Use
          requirements. You can revoke access at any time at myaccount.google.com/permissions. To
          delete your account and data, contact {CONTACT}.
        </p>

        <p className="pt-2 text-sm text-muted">
          <Link href="/login" className="hover:text-accent">← Plano</Link>
          {" · "}
          <Link href="/terms" className="hover:text-accent">Умови використання</Link>
        </p>
      </article>
    </main>
  );
}
