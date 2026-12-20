"use client";

import {
  createContext, useCallback, useContext, useEffect, useMemo, useRef, useState,
  type ReactNode,
} from "react";
import { enUS, uk as ukLocale } from "date-fns/locale";
import type { Locale as DfLocale } from "date-fns";
import { supabase } from "@/lib/supabase/client";
import { dict, type Key } from "@/i18n/dict";
import type { Locale, Profile, ThemeMode } from "@/lib/types";

/* ------------------------------------------------------------------ */
/* Auth + profile                                                      */
/* ------------------------------------------------------------------ */
type AuthUser = { id: string; email?: string | null };
type AuthCtx = {
  user: AuthUser | null;
  profile: Profile | null;
  loading: boolean;
  updateProfile: (patch: Partial<Profile>) => Promise<void>;
  signOut: () => Promise<void>;
};
const AuthContext = createContext<AuthCtx>(null!);
export const useAuth = () => useContext(AuthContext);

function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    const sb = supabase();
    const { data } = await sb.auth.getUser();
    const u = data.user ? { id: data.user.id, email: data.user.email } : null;
    setUser(u);
    if (u) {
      const { data: p } = await sb.from("profiles").select("*").eq("id", u.id).maybeSingle();
      setProfile((p as Profile) ?? null);
    } else {
      setProfile(null);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
    const { data } = supabase().auth.onAuthStateChange(() => { load(); });
    return () => data.subscription.unsubscribe();
  }, [load]);

  const updateProfile = useCallback(
    async (patch: Partial<Profile>) => {
      if (!user) return;
      setProfile((p) => (p ? { ...p, ...patch } : p));
      await supabase().from("profiles").update(patch).eq("id", user.id);
    },
    [user],
  );

  const signOut = useCallback(async () => {
    await supabase().auth.signOut();
    setUser(null);
    setProfile(null);
    window.location.href = "/login";
  }, []);

  const value = useMemo(
    () => ({ user, profile, loading, updateProfile, signOut }),
    [user, profile, loading, updateProfile, signOut],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

/* ------------------------------------------------------------------ */
/* Language                                                            */
/* ------------------------------------------------------------------ */
type LocaleCtx = {
  locale: Locale;
  setLocale: (l: Locale) => void;
  t: (key: Key, vars?: Record<string, string | number>) => string;
  df: DfLocale;
};
const LocaleContext = createContext<LocaleCtx>(null!);
export const useT = () => useContext(LocaleContext);

function LocaleProvider({ children }: { children: ReactNode }) {
  const { profile, updateProfile } = useAuth();
  const [locale, setLoc] = useState<Locale>("uk");

  useEffect(() => {
    const saved = localStorage.getItem("plano.locale") as Locale | null;
    if (saved === "uk" || saved === "en") setLoc(saved);
  }, []);
  useEffect(() => {
    if (profile?.locale) setLoc(profile.locale);
  }, [profile?.locale]);
  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  const setLocale = useCallback(
    (l: Locale) => {
      setLoc(l);
      try { localStorage.setItem("plano.locale", l); } catch {}
      updateProfile({ locale: l });
    },
    [updateProfile],
  );

  const t = useCallback<LocaleCtx["t"]>(
    (key, vars) => {
      let s: string = dict[locale][key] ?? key;
      // plural forms: "one|few|many" (uk) or "one|other" (en), chosen by vars.n
      if (s.includes("|") && vars && typeof vars.n === "number") {
        const forms = s.split("|");
        const n = Math.abs(vars.n);
        let idx = 0;
        if (locale === "uk") {
          const m10 = n % 10, m100 = n % 100;
          idx = m10 === 1 && m100 !== 11 ? 0 : m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14) ? 1 : 2;
        } else idx = n === 1 ? 0 : 1;
        s = forms[Math.min(idx, forms.length - 1)];
      }
      if (vars) for (const [k, v] of Object.entries(vars)) s = s.replace(`{${k}}`, String(v));
      return s;
    },
    [locale],
  );

  const value = useMemo(
    () => ({ locale, setLocale, t, df: locale === "uk" ? ukLocale : enUS }),
    [locale, setLocale, t],
  );
  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
}

/* ------------------------------------------------------------------ */
/* Theme + accent colour                                               */
/* ------------------------------------------------------------------ */
type ThemeCtx = {
  mode: ThemeMode;
  accent: string;
  setMode: (m: ThemeMode) => void;
  setAccent: (c: string) => void;
  toggle: () => void;
  resolved: "light" | "dark";
};
const ThemeContext = createContext<ThemeCtx>(null!);
export const useTheme = () => useContext(ThemeContext);

function ThemeProvider({ children }: { children: ReactNode }) {
  const { profile, updateProfile } = useAuth();
  const [mode, setModeState] = useState<ThemeMode>("light");
  const [accent, setAccentState] = useState("#52a2ff");
  const [resolved, setResolved] = useState<"light" | "dark">("light");

  useEffect(() => {
    const m = localStorage.getItem("plano.theme") as ThemeMode | null;
    const a = localStorage.getItem("plano.accent");
    if (m) setModeState(m);
    if (a) setAccentState(a);
  }, []);
  useEffect(() => {
    if (profile) {
      setModeState(profile.theme);
      setAccentState(profile.accent_color);
    }
  }, [profile?.theme, profile?.accent_color]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const apply = () => {
      const r = mode === "auto" ? (mq.matches ? "dark" : "light") : mode;
      setResolved(r);
      document.documentElement.dataset.theme = r;
    };
    apply();
    mq.addEventListener("change", apply);
    return () => mq.removeEventListener("change", apply);
  }, [mode]);
  useEffect(() => {
    document.documentElement.style.setProperty("--accent", accent);
  }, [accent]);

  const setMode = useCallback(
    (m: ThemeMode) => {
      setModeState(m);
      try { localStorage.setItem("plano.theme", m); } catch {}
      updateProfile({ theme: m });
    },
    [updateProfile],
  );
  const setAccent = useCallback(
    (c: string) => {
      setAccentState(c);
      try { localStorage.setItem("plano.accent", c); } catch {}
      updateProfile({ accent_color: c });
    },
    [updateProfile],
  );
  const toggle = useCallback(() => setMode(resolved === "dark" ? "light" : "dark"), [resolved, setMode]);

  const value = useMemo(
    () => ({ mode, accent, setMode, setAccent, toggle, resolved }),
    [mode, accent, setMode, setAccent, toggle, resolved],
  );
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

/* ------------------------------------------------------------------ */
/* UI state: refresh signal, "Add" modal, header title                  */
/* ------------------------------------------------------------------ */
export type AddPreset = { date?: string; start?: string };
type UiCtx = {
  version: number;
  bump: () => void;
  addOpen: boolean;
  addPreset: AddPreset;
  openAdd: (p?: AddPreset) => void;
  closeAdd: () => void;
  header: { title?: string; subtitle?: string };
  setHeader: (h: { title?: string; subtitle?: string }) => void;
};
const UiContext = createContext<UiCtx>(null!);
export const useUi = () => useContext(UiContext);

function UiProvider({ children }: { children: ReactNode }) {
  const [version, setVersion] = useState(0);
  const [addOpen, setAddOpen] = useState(false);
  const [addPreset, setAddPreset] = useState<AddPreset>({});
  const [header, setHeaderState] = useState<{ title?: string; subtitle?: string }>({});

  const value = useMemo<UiCtx>(
    () => ({
      version,
      bump: () => setVersion((v) => v + 1),
      addOpen,
      addPreset,
      openAdd: (p = {}) => { setAddPreset(p); setAddOpen(true); },
      closeAdd: () => setAddOpen(false),
      header,
      setHeader: setHeaderState,
    }),
    [version, addOpen, addPreset, header],
  );
  return <UiContext.Provider value={value}>{children}</UiContext.Provider>;
}

/* ------------------------------------------------------------------ */
/* Focus timer (25:00 in the header)                                    */
/* ------------------------------------------------------------------ */
const FOCUS_SECONDS = 25 * 60;
type FocusCtx = {
  remaining: number;
  running: boolean;
  toggle: () => void;
  reset: () => void;
};
const FocusContext = createContext<FocusCtx>(null!);
export const useFocus = () => useContext(FocusContext);

function FocusProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [remaining, setRemaining] = useState(FOCUS_SECONDS);
  const [running, setRunning] = useState(false);
  const startedAt = useRef<string | null>(null);

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => setRemaining((r) => Math.max(0, r - 1)), 1000);
    return () => clearInterval(id);
  }, [running]);

  useEffect(() => {
    if (remaining === 0 && running) {
      setRunning(false);
      if (user) {
        supabase().from("focus_sessions").insert({
          user_id: user.id, started_at: startedAt.current ?? new Date().toISOString(),
          duration_min: 25, kind: "focus", completed: true,
        });
      }
      setRemaining(FOCUS_SECONDS);
      startedAt.current = null;
    }
  }, [remaining, running, user]);

  const value = useMemo<FocusCtx>(
    () => ({
      remaining, running,
      toggle: () => {
        if (!running && !startedAt.current) startedAt.current = new Date().toISOString();
        setRunning((r) => !r);
      },
      reset: () => { setRunning(false); setRemaining(FOCUS_SECONDS); startedAt.current = null; },
    }),
    [remaining, running],
  );
  return <FocusContext.Provider value={value}>{children}</FocusContext.Provider>;
}

export function Providers({ children }: { children: ReactNode }) {
  return (
    <AuthProvider>
      <LocaleProvider>
        <ThemeProvider>
          <UiProvider>
            <FocusProvider>{children}</FocusProvider>
          </UiProvider>
        </ThemeProvider>
      </LocaleProvider>
    </AuthProvider>
  );
}
