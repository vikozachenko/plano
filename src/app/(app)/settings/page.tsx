"use client";

import { useEffect, useState } from "react";
import { Check, LogOut, Moon, Palette, Sun, User } from "lucide-react";
import clsx from "clsx";
import { Card } from "@/components/ui";
import { useAuth, useT, useTheme } from "@/providers";
import { ACCENTS } from "@/lib/colors";

export default function SettingsPage() {
  const { t, locale, setLocale } = useT();
  const { user, profile, updateProfile, signOut } = useAuth();
  const { resolved, setMode, accent, setAccent } = useTheme();
  const [name, setName] = useState("");
  const [saved, setSaved] = useState(false);

  useEffect(() => { if (profile) setName(profile.display_name); }, [profile?.display_name]); // eslint-disable-line react-hooks/exhaustive-deps

  async function saveName() {
    if (!profile || name.trim() === profile.display_name) return;
    await updateProfile({ display_name: name.trim() });
    setSaved(true);
    setTimeout(() => setSaved(false), 1800);
  }

  return (
    <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
      <Card
        title={<span>{t("settings.profile")}<span className="block text-sm font-normal text-muted">{t("settings.profileSub")}</span></span>}
        icon={<User size={22} className="text-accent" />}
      >
        <div className="space-y-4">
          <label className="block text-sm text-muted">
            {t("settings.name")}
            <input className="field mt-1" value={name} onChange={(e) => setName(e.target.value)} onBlur={saveName} />
          </label>
          <label className="block text-sm text-muted">
            {t("settings.email")}
            <input className="field mt-1 opacity-70" value={user?.email ?? ""} readOnly />
          </label>
          <div className="flex items-center justify-between">
            <span className="h-5 text-sm text-[#1f9a52]">{saved && <><Check size={14} className="mr-1 inline" />{t("settings.saved")}</>}</span>
            <button className="btn" onClick={signOut}><LogOut size={15} /> {t("common.signOut")}</button>
          </div>
        </div>
      </Card>

      <Card
        title={<span>{t("settings.appearance")}<span className="block text-sm font-normal text-muted">{t("settings.appearanceSub")}</span></span>}
        icon={<Palette size={22} className="text-pink" />}
      >
        <div className="space-y-6">
          <div className="flex items-center justify-between gap-4">
            <span className="font-medium">{t("settings.language")}</span>
            <div className="segmented">
              <button data-on={locale === "uk"} onClick={() => setLocale("uk")}>Українська</button>
              <button data-on={locale === "en"} onClick={() => setLocale("en")}>English</button>
            </div>
          </div>

          <div>
            <div className="mb-2 font-medium">{t("settings.theme")}</div>
            <div className="grid grid-cols-2 gap-3">
              {([["light", Sun, "settings.light"], ["dark", Moon, "settings.dark"]] as const).map(([m, Icon, label]) => (
                <button
                  key={m} onClick={() => setMode(m)}
                  className={clsx(
                    "flex items-center justify-between rounded-2xl border p-4 text-left font-medium transition",
                    resolved === m ? "border-accent ring-4 ring-accent/15" : "border-line",
                    m === "dark" ? "bg-[#161430] text-white" : "bg-white/80 text-[#1d1d35]",
                  )}
                >
                  <span className="flex items-center gap-2"><Icon size={17} />{t(label)}</span>
                  {resolved === m && <Check size={17} />}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between gap-4">
            <span className="font-medium">{t("settings.accent")}</span>
            <div className="flex gap-3">
              {ACCENTS.map((c) => (
                <button
                  key={c} onClick={() => setAccent(c)} aria-label={c}
                  className={clsx("h-8 w-8 rounded-full transition", accent.toLowerCase() === c ? "ring-4 ring-accent/25 ring-offset-2 ring-offset-transparent" : "")}
                  style={{ background: c }}
                />
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between gap-4">
            <span className="font-medium">{t("settings.weekStart")}</span>
            <div className="segmented">
              <button data-on={(profile?.week_starts_on ?? 1) === 1} onClick={() => updateProfile({ week_starts_on: 1 })}>{t("settings.monday")}</button>
              <button data-on={profile?.week_starts_on === 0} onClick={() => updateProfile({ week_starts_on: 0 })}>{t("settings.sunday")}</button>
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
}
