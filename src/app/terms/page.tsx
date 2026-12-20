import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Plano — Умови використання / Terms of Service",
};

const CONTACT = "viktoriakozachenko2257@gmail.com";

export default function TermsPage() {
  return (
    <main className="grid min-h-screen place-items-center px-4 py-10">
      <article className="glass-strong w-full max-w-[720px] space-y-5 rounded-[30px] p-7 leading-relaxed sm:p-10">
        <h1 className="text-2xl font-bold tracking-tight">Умови використання Plano</h1>
        <p className="text-muted">Оновлено: 20 грудня 2026</p>

        <p>
          Plano — безкоштовний особистий планер, який створено як невеликий особистий проєкт. Користуючись
          ним, ти погоджуєшся з цими умовами.
        </p>

        <ul className="list-disc space-y-2 pl-5">
          <li>Ти відповідаєш за дані, які додаєш, і за безпеку свого акаунта.</li>
          <li>Не використовуй Plano для незаконного контенту або для порушення прав інших людей.</li>
          <li>Сервіс надається «як є», без гарантій безперервної роботи; можливі зміни та помилки. Радимо час від часу робити експорт даних у налаштуваннях.</li>
          <li>Ми можемо змінювати або припинити роботу сервісу. Ти можеш будь-коли припинити користування та попросити видалити акаунт.</li>
          <li>Як ми обробляємо дані, описано в <Link href="/privacy" className="text-accent underline">Політиці конфіденційності</Link>.</li>
        </ul>

        <p>
          Питання: <a className="text-accent underline" href={`mailto:${CONTACT}`}>{CONTACT}</a>
        </p>

        <hr className="border-line" />

        <h2 className="text-xl font-bold tracking-tight">Terms of Service (English)</h2>
        <p>
          Plano is a free personal planner built as a small personal project. By using it you agree to
          these terms: you are responsible for the content you add and for your account; do not use Plano
          for unlawful content or to infringe others&apos; rights; the service is provided &quot;as is&quot;
          without warranties and may change or stop at any time (export your data from Settings from time to
          time); you may stop using Plano and ask for your account to be deleted at any time. Data handling
          is described in the Privacy Policy. Contact: {CONTACT}.
        </p>

        <p className="pt-2 text-sm text-muted">
          <Link href="/login" className="hover:text-accent">← Plano</Link>
          {" · "}
          <Link href="/privacy" className="hover:text-accent">Політика конфіденційності</Link>
        </p>
      </article>
    </main>
  );
}
