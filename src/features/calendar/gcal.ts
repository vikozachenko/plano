import { supabase } from "@/lib/supabase/client";
import { createGoogle, fromGoogle, listGoogle, markSynced, setConnected, getToken } from "@/lib/google";

export type SyncResult = { added: number; updated: number; removed: number; pushed: number };

/** Two-way sync of the primary Google calendar (−30 days … +1 year). Google wins for linked events. */
export async function syncGoogle(userId: string): Promise<SyncResult> {
  await getToken(); setConnected(true);
  const from = new Date(Date.now() - 30 * 864e5), to = new Date(Date.now() + 365 * 864e5);
  const sb = supabase();
  const remote = await listGoogle(from, to);
  const loc = await sb.from("events").select("*").gte("start_at", from.toISOString()).lte("start_at", to.toISOString());
  if (loc.error) throw new Error(loc.error.message);
  const rows = (loc.data ?? []) as { id: string; google_event_id: string | null; start_at: string; [k: string]: unknown }[];
  const byG = new Map(rows.filter((r) => r.google_event_id).map((r) => [r.google_event_id as string, r]));
  const res: SyncResult = { added: 0, updated: 0, removed: 0, pushed: 0 };
  const seen = new Set<string>();

  for (const g of remote) {
    const row = fromGoogle(g); if (!row) continue;
    seen.add(g.id);
    const ex = byG.get(g.id);
    if (ex) { const r = await sb.from("events").update(row).eq("id", ex.id); if (r.error) throw new Error(r.error.message); res.updated++; }
    else { const r = await sb.from("events").insert({ ...row, user_id: userId, source: "google", google_event_id: g.id, category: "event", color: "#52a2ff" }); if (r.error) throw new Error(r.error.message); res.added++; }
  }
  for (const r of rows) if (r.google_event_id && !seen.has(r.google_event_id)) { await sb.from("events").delete().eq("id", r.id); res.removed++; }
  for (const r of rows.filter((x) => !x.google_event_id)) {
    const gid = await createGoogle(r as never);
    const u = await sb.from("events").update({ google_event_id: gid }).eq("id", r.id); if (u.error) throw new Error(u.error.message);
    res.pushed++;
  }
  markSynced();
  return res;
}
