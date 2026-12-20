"use client";

import { useCallback, useEffect, useState } from "react";
import { useAuth, useT, useUi } from "@/providers";
import { supabase } from "@/lib/supabase/client";
import { unwrap, useLoad } from "@/lib/hooks";
import type { Key } from "@/i18n/dict";
import { WORKOUT_TYPES } from "./consts";

export type WType = { key: string; name: string; emoji: string; color: string; builtin: boolean };
export type Preset = { id: string; type: string; name: string };
type TRow = { id: string; name: string; emoji: string | null; color: string | null };

const HIDDEN = "plano.wk.hidden";

/** Built-in workout types + the user's own (tables `workout_types`, `workout_presets`; absent tables just mean no custom ones). */
export function useWorkoutTypes() {
  const { t } = useT();
  const { user } = useAuth();
  const { bump } = useUi();
  const { data: rows } = useLoad(async () => {
    try { return unwrap(await supabase().from("workout_types").select("*").order("position")) as TRow[]; } catch { return [] as TRow[]; }
  }, [], [] as TRow[]);
  const { data: presets } = useLoad(async () => {
    try { return unwrap(await supabase().from("workout_presets").select("*").order("position")) as Preset[]; } catch { return [] as Preset[]; }
  }, [], [] as Preset[]);

  const [hidden, setHidden] = useState<string[]>([]);
  useEffect(() => { try { setHidden(JSON.parse(localStorage.getItem(HIDDEN) || "[]")); } catch { /* ignore */ } }, []);
  const toggle = (k: string) => setHidden((h) => {
    const n = h.includes(k) ? h.filter((x) => x !== k) : [...h, k];
    try { localStorage.setItem(HIDDEN, JSON.stringify(n)); } catch { /* ignore */ }
    return n;
  });

  const all: WType[] = [
    ...WORKOUT_TYPES.map((x) => ({ key: x.key as string, name: t(`workouts.t.${x.key}` as Key), emoji: x.emoji, color: x.color, builtin: true })),
    ...rows.map((r) => ({ key: r.id, name: r.name, emoji: r.emoji || "✨", color: r.color ?? "#52a2ff", builtin: false })),
  ];
  const active = all.filter((x) => !hidden.includes(x.key));
  const find = useCallback((k: string) => all.find((x) => x.key === k) ?? all.find((x) => x.key === "other")!, [all]); // eslint-disable-line react-hooks/exhaustive-deps

  async function add(name: string, emoji: string, color: string) {
    if (!user || !name.trim()) return;
    const r = await supabase().from("workout_types").insert({ user_id: user.id, name: name.trim(), emoji: emoji || null, color, position: rows.length });
    if (r.error) throw new Error(r.error.message);
    bump();
  }
  async function update(id: string, patch: Partial<Pick<TRow, "name" | "emoji" | "color">>) { await supabase().from("workout_types").update(patch).eq("id", id); bump(); }
  async function remove(id: string) {
    await supabase().from("workout_types").delete().eq("id", id);
    await supabase().from("workout_presets").delete().eq("type", id);
    bump();
  }
  async function addPreset(type: string, name: string) {
    if (!user || !name.trim()) return;
    const r = await supabase().from("workout_presets").insert({ user_id: user.id, type, name: name.trim(), position: presets.filter((p) => p.type === type).length });
    if (r.error) throw new Error(r.error.message);
    bump();
  }
  async function removePreset(id: string) { await supabase().from("workout_presets").delete().eq("id", id); bump(); }

  return { all, active, hidden, toggle, find, add, update, remove, presets, addPreset, removePreset };
}
