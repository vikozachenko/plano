"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Sparkles } from "lucide-react";
import { supabase } from "@/lib/supabase/client";
import { useT } from "@/providers";

function GoogleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden>
      <path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.9 6.1C12.4 13.6 17.7 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.6 5.9c4.4-4.1 7-10.1 7-17.6z" />
      <path fill="#FBBC05" d="M10.5 28.7a14.5 14.5 0 0 1 0-9.4l-7.9-6.1a24 24 0 0 0 0 21.6l7.9-6.1z" />
      <path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.6-5.9c-2.1 1.4-4.9 2.3-8.3 2.3-6.3 0-11.6-4.1-13.5-9.8l-7.9 6.1C6.5 42.6 14.6 48 24 48z" />
    </svg>
  );
}

function LoginForm() {
  const { t } = useT();
  const router = useRouter();
  const params = useSearchParams();
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [msg, setMsg] = useState<{ kind: "ok" | "err"; text: string } | null>(
    params.get("error") ? { kind: "err", text: t("login.error") } : null,
  );
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    const sb = supabase();
    const redirectTo = `${location.origin}/auth/callback`;
    const { data, error } =
      mode === "login"
        ? await sb.auth.signInWithPassword({ email, password })
        : await sb.auth.signUp({ email, password, options: { emailRedirectTo: redirectTo } });
    setBusy(false);
    if (error) return setMsg({ kind: "err", text: error.message || t("login.error") });
    if (mode === "signup" && !data.session) return setMsg({ kind: "ok", text: t("login.checkEmail") });
    router.replace("/");
    router.refresh();
  }

  async function google() {
    setMsg(null);
    const { error } = await supabase().auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${location.origin}/auth/callback` },
    });
    if (error) setMsg({ kind: "err", text: error.message });
  }

  async function forgot() {
    if (!email) return setMsg({ kind: "err", text: t("login.email") });
    const { error } = await supabase().auth.resetPasswordForEmail(email, {
      redirectTo: `${location.origin}/auth/callback`,
    });
    setMsg(error ? { kind: "err", text: error.message } : { kind: "ok", text: t("login.resetSent") });
  }

  return (
    <main className="grid min-h-screen place-items-center px-4 py-10">
      <div className="glass-strong pop w-full max-w-[420px] rounded-[30px] p-7 sm:p-9">
        <div className="mb-6 flex flex-col items-center text-center">
          <span className="mb-4 grid h-14 w-14 place-items-center rounded-2xl text-white shadow-lg" style={{ background: "var(--grad)" }}>
            <Sparkles size={26} />
          </span>
          <h1 className="text-2xl font-bold tracking-tight">
            {mode === "login" ? t("login.title") : t("login.signupTitle")} ✨
          </h1>
          <p className="mt-1 text-muted">{t("login.sub")}</p>
        </div>

        <button type="button" className="btn w-full !py-3" onClick={google}>
          <GoogleIcon /> {t("login.google")}
        </button>

        <div className="my-5 flex items-center gap-3 text-sm text-faint">
          <span className="h-px flex-1 bg-line" />{t("login.or")}<span className="h-px flex-1 bg-line" />
        </div>

        <form onSubmit={submit} className="space-y-3.5">
          <label className="block text-sm text-muted">
            {t("login.email")}
            <input type="email" required autoComplete="email" className="field mt-1" value={email} onChange={(e) => setEmail(e.target.value)} />
          </label>
          <label className="block text-sm text-muted">
            {t("login.password")}
            <input
              type="password" required minLength={6} className="field mt-1"
              autoComplete={mode === "login" ? "current-password" : "new-password"}
              value={password} onChange={(e) => setPassword(e.target.value)}
            />
          </label>
          {mode === "login" && (
            <div className="flex items-center justify-between text-sm">
              <label className="flex items-center gap-2"><input type="checkbox" className="cbx !h-[18px] !w-[18px]" defaultChecked /> {t("login.remember")}</label>
              <button type="button" className="text-muted hover:text-accent" onClick={forgot}>{t("login.forgot")}</button>
            </div>
          )}
          {msg && (
            <p className={msg.kind === "ok" ? "rounded-xl bg-[#35c46a]/12 px-3 py-2 text-sm text-[#1f9a52]" : "rounded-xl bg-danger/10 px-3 py-2 text-sm text-danger"}>
              {msg.text}
            </p>
          )}
          <button className="btn btn-primary w-full !py-3" disabled={busy}>
            {mode === "login" ? t("login.submit") : t("login.signupSubmit")}
          </button>
        </form>

        <button
          type="button" className="mt-5 w-full text-center text-sm text-muted hover:text-accent"
          onClick={() => { setMode(mode === "login" ? "signup" : "login"); setMsg(null); }}
        >
          {mode === "login" ? t("login.toSignup") : t("login.toLogin")}
        </button>
      </div>
    </main>
  );
}

export default function LoginPage() {
  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  );
}
