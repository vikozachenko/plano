// Google Calendar from the browser: Google Identity Services (token model).
// Needs only a public Client ID — no client secret, no server. Access token lives in memory (~1h).
/* eslint-disable @typescript-eslint/no-explicit-any */
export const GOOGLE_CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ?? "";
export const googleConfigured = GOOGLE_CLIENT_ID.length > 0;
const SCOPE = "https://www.googleapis.com/auth/calendar.events";
const API = "https://www.googleapis.com/calendar/v3/calendars/primary/events";
const FLAG = "plano.gcal";

let token: { value: string; exp: number } | null = null;
let gisPromise: Promise<void> | null = null;

export function loadGis(): Promise<void> {
  if (typeof window === "undefined") return Promise.resolve();
  if ((window as any).google?.accounts?.oauth2) return Promise.resolve();
  gisPromise ??= new Promise((res, rej) => {
    const s = document.createElement("script");
    s.src = "https://accounts.google.com/gsi/client"; s.async = true;
    s.onload = () => res(); s.onerror = () => { gisPromise = null; rej(new Error("Google script blocked")); };
    document.head.appendChild(s);
  });
  return gisPromise;
}

export const isConnected = () => { try { return localStorage.getItem(FLAG) === "1"; } catch { return false; } };
export const setConnected = (v: boolean) => { try { v ? localStorage.setItem(FLAG, "1") : localStorage.removeItem(FLAG); } catch {} if (!v) token = null; };
export const lastSync = () => { try { return localStorage.getItem(FLAG + ".last"); } catch { return null; } };
export const markSynced = () => { try { localStorage.setItem(FLAG + ".last", new Date().toISOString()); } catch {} };

export async function getToken(): Promise<string> {
  if (token && token.exp > Date.now() + 60_000) return token.value;
  await loadGis();
  return new Promise((resolve, reject) => {
    const client = (window as any).google.accounts.oauth2.initTokenClient({
      client_id: GOOGLE_CLIENT_ID, scope: SCOPE,
      callback: (r: any) => {
        if (r.error || !r.access_token) return reject(new Error(r.error_description || r.error || "Google auth failed"));
        token = { value: r.access_token, exp: Date.now() + Number(r.expires_in ?? 3600) * 1000 };
        resolve(token.value);
      },
      error_callback: (e: any) => reject(new Error(e?.type === "popup_closed" ? "popup_closed" : e?.message || "Google auth failed")),
    });
    client.requestAccessToken({ prompt: token ? "" : isConnected() ? "" : "consent" });
  });
}

async function call(method: string, url: string, body?: unknown) {
  const tk = await getToken();
  const r = await fetch(url, { method, headers: { Authorization: `Bearer ${tk}`, ...(body ? { "Content-Type": "application/json" } : {}) }, body: body ? JSON.stringify(body) : undefined });
  if (r.status === 401) token = null;
  if (!r.ok) { if (method === "DELETE" && (r.status === 404 || r.status === 410)) return null; throw new Error(`Google ${r.status}: ${(await r.text()).slice(0, 160)}`); }
  return r.status === 204 ? null : r.json();
}

export type GEvent = { id: string; status?: string; summary?: string; description?: string; location?: string; start?: { date?: string; dateTime?: string }; end?: { date?: string; dateTime?: string } };

export async function listGoogle(timeMin: Date, timeMax: Date): Promise<GEvent[]> {
  const out: GEvent[] = []; let page: string | undefined;
  do {
    const q = new URLSearchParams({ timeMin: timeMin.toISOString(), timeMax: timeMax.toISOString(), singleEvents: "true", orderBy: "startTime", maxResults: "250", ...(page ? { pageToken: page } : {}) });
    const r = (await call("GET", `${API}?${q}`)) as { items?: GEvent[]; nextPageToken?: string };
    out.push(...(r.items ?? [])); page = r.nextPageToken;
  } while (page);
  return out;
}

type Local = { title: string; description: string | null; start_at: string; end_at: string | null; all_day: boolean; location: string | null };
const ymd = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
export function toGoogle(e: Local) {
  const s = new Date(e.start_at);
  const base = { summary: e.title, description: e.description ?? undefined, location: e.location ?? undefined };
  if (e.all_day) { const n = new Date(s); n.setDate(n.getDate() + 1); return { ...base, start: { date: ymd(s) }, end: { date: ymd(n) } }; }
  const end = e.end_at ? new Date(e.end_at) : new Date(s.getTime() + 3600_000);
  return { ...base, start: { dateTime: s.toISOString() }, end: { dateTime: end.toISOString() } };
}
export function fromGoogle(g: GEvent): Local | null {
  if (g.status === "cancelled" || !g.start) return null;
  const allDay = !!g.start.date;
  const start = allDay ? new Date(`${g.start.date}T00:00:00`) : new Date(g.start.dateTime!);
  const end = !allDay && g.end?.dateTime ? new Date(g.end.dateTime) : null;
  return { title: g.summary || "(без назви)", description: g.description ?? null, location: g.location ?? null, start_at: start.toISOString(), end_at: end ? end.toISOString() : null, all_day: allDay };
}
export const createGoogle = async (e: Local) => ((await call("POST", API, toGoogle(e))) as GEvent).id;
export const patchGoogle = (id: string, e: Local) => call("PATCH", `${API}/${encodeURIComponent(id)}`, toGoogle(e));
export const deleteGoogle = (id: string) => call("DELETE", `${API}/${encodeURIComponent(id)}`);
