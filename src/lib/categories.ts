"use client";

import { useCallback } from "react";
import { useAuth, useT, useUi } from "@/providers";
import { supabase } from "@/lib/supabase/client";
import { unwrap, useLoad } from "@/lib/hooks";
import { CATEGORIES, CATEGORY_COLOR } from "@/lib/colors";
import type { Key } from "@/i18n/dict";

export type Cat = { key: string; name: string; color: string; emoji: string | null; builtin: boolean };
type Row = { id: string; name: string; emoji: string | null; color: string | null };

/** Built-in categories plus the user's own (table `categories`; if it doesn't exist yet only built-ins show). */
export function useCategories() {
  const { t } = useT();
  const { user } = useAuth();
  const { bump } = useUi();
  const { data } = useLoad(async () => {
    try { return unwrap(await supabase().from("categories").select("*").order("position")) as Row[]; } catch { return [] as Row[]; }
  }, [], [] as Row[]);

  const list: Cat[] = [
    ...CATEGORIES.map((k) => ({ key: k as string, name: t(`cat.${k}` as Key), color: CATEGORY_COLOR[k], emoji: null, builtin: true })),
    ...data.map((r) => ({ key: r.id, name: r.name, color: r.color ?? "#52a2ff", emoji: r.emoji, builtin: false })),
  ];
  const find = useCallback((k: string | null | undefined) => list.find((c) => c.key === k), [list]); // eslint-disable-line react-hooks/exhaustive-deps

  async function add(name: string, color: string, emoji?: string | null): Promise<string | null> {
    if (!user || !name.trim()) return null;
    const r = await supabase().from("categories").insert({ user_id: user.id, name: name.trim(), color, emoji: emoji || null, position: data.length }).select("id").maybeSingle();
    if (r.error) throw new Error(r.error.message);
    bump();
    return (r.data as { id: string } | null)?.id ?? null;
  }
  async function update(id: string, patch: Partial<Pick<Row, "name" | "emoji" | "color">>) { await supabase().from("categories").update(patch).eq("id", id); bump(); }
  async function remove(id: string) { await supabase().from("categories").delete().eq("id", id); bump(); }

  return { list, find, add, update, remove };
}
