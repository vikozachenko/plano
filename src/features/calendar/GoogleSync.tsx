"use client";

import { useEffect, useState } from "react";
import { RefreshCw, Unplug } from "lucide-react";
import { useAuth, useT, useUi } from "@/providers";
import { getToken, googleConfigured, isConnected, lastSync, loadGis, setConnected } from "@/lib/google";
import { syncGoogle } from "./gcal";

export function GoogleSync({ compact = false }: { compact?: boolean }) {
  const { t, locale } = useT(); const { user } = useAuth(); const { bump } = useUi();
  const [on, setOn] = useState(false); const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null); const [last, setLast] = useState<string | null>(null);
  useEffect(() => { setOn(isConnected()); setLast(lastSync()); if (googleConfigured) loadGis().catch(() => {}); }, []);
  if (!googleConfigured) return compact ? null : <p className="text-sm text-muted">{t("gcal.noClient")}</p>;

  async function run() {
    if (!user) return;
    setBusy(true); setMsg(null);
    try {
      const r = await syncGoogle(user.id);
      setOn(true); setLast(lastSync()); bump();
      setMsg(t("gcal.done", { a: r.added, u: r.updated, r: r.removed, p: r.pushed }));
    } catch (e) { setMsg(e instanceof Error && e.message === "popup_closed" ? t("gcal.cancelled") : `${t("gcal.error")}: ${e instanceof Error ? e.message : e}`); }
    finally { setBusy(false); }
  }
  async function connectOnly() { try { await getToken(); } catch { /* handled by run */ } await run(); }
  const lastTxt = last ? new Date(last).toLocaleString(locale === "uk" ? "uk-UA" : "en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : null;

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <button className="btn btn-primary text-sm" disabled={busy} onClick={on ? run : connectOnly}>
          <RefreshCw size={15} className={busy ? "animate-spin" : ""} /> {on ? t("gcal.sync") : t("settings.connect")}
        </button>
        {on && !compact && <button className="btn text-sm" onClick={() => { setConnected(false); setOn(false); }}><Unplug size={15} /> {t("gcal.disconnect")}</button>}
      </div>
      {on && lastTxt && <p className="text-xs text-muted">{t("gcal.last")}: {lastTxt}</p>}
      {msg && <p className="text-xs">{msg}</p>}
    </div>
  );
}
