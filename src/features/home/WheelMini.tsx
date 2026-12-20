"use client";

import Link from "next/link";
import { Orbit } from "lucide-react";
import { Card } from "@/components/ui";
import { useT } from "@/providers";
import { supabase } from "@/lib/supabase/client";
import { unwrap, useLoad } from "@/lib/hooks";
import { WheelSvg } from "@/features/goals/WheelSvg";
import type { LifeArea, WheelScore, WheelSnapshot } from "@/lib/types";

export function WheelMini() {
  const { t } = useT();
  const { data } = useLoad(async () => {
    const sb = supabase();
    const areas = unwrap(await sb.from("life_areas").select("*").order("position")) as LifeArea[];
    const snaps = unwrap(await sb.from("wheel_snapshots").select("*").order("taken_on", { ascending: false }).limit(2)) as WheelSnapshot[];
    const scores = snaps.length ? (unwrap(await sb.from("wheel_scores").select("*").in("snapshot_id", snaps.map((s) => s.id))) as WheelScore[]) : [];
    return { areas, snaps, scores };
  }, [], { areas: [] as LifeArea[], snaps: [] as WheelSnapshot[], scores: [] as WheelScore[] });
  const of = (snap: WheelSnapshot | undefined, a: LifeArea) => (snap ? data.scores.find((s) => s.snapshot_id === snap.id && s.area_id === a.id)?.score ?? 0 : 0);
  const [latest, prev] = data.snaps;
  return (
    <Card title={t("home.wheel")} icon={<Orbit size={20} className="text-violet" />}
      action={<Link href="/goals" className="text-sm text-accent hover:underline">{t("home.wheelGo")}</Link>}>
      {latest && data.areas.length ? (
        <WheelSvg areas={data.areas} scores={data.areas.map((a) => of(latest, a))} prev={prev ? data.areas.map((a) => of(prev, a)) : undefined} />
      ) : (
        <p className="rounded-2xl border border-dashed border-line px-4 py-10 text-center text-sm text-muted">{t("home.wheelEmpty")}</p>
      )}
    </Card>
  );
}
