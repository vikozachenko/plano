"use client";

import { BarChart3 } from "lucide-react";
import { format } from "date-fns";
import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Card } from "@/components/ui";
import { useT } from "@/providers";
import { cap, fromISO } from "@/lib/dates";
import { useProductivity } from "./productivity";

export function WeekStats({ weekStart }: { weekStart: string }) {
  const { t, df } = useT();
  const { data } = useProductivity(weekStart);
  const chart = data.days.map((d) => ({
    day: cap(format(fromISO(d.date), "EEEEEE", { locale: df })),
    value: d.pct,
  }));
  const delta = data.delta;

  return (
    <Card className="flex flex-col" title={t("home.weekStats")} icon={<BarChart3 size={20} className="text-accent" />}>
      {delta != null && (
        <div className="-mt-2 mb-2 text-sm">
          <span className={delta >= 0 ? "font-semibold text-[#2fb36a]" : "font-semibold text-danger"}>
            {delta >= 0 ? "+" : ""}{delta}%
          </span>{" "}
          <span className="text-muted">{t("home.productivity")}</span>
        </div>
      )}
      <div className="min-h-[190px] flex-1">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={chart} margin={{ top: 12, right: 12, left: 12, bottom: 0 }}>
            <defs>
              <linearGradient id="wsStroke" x1="0" x2="1" y1="0" y2="0">
                <stop offset="0%" style={{ stopColor: "var(--accent)" }} />
                <stop offset="60%" style={{ stopColor: "var(--violet)" }} />
                <stop offset="100%" style={{ stopColor: "var(--pink)" }} />
              </linearGradient>
              <linearGradient id="wsFill" x1="0" x2="0" y1="0" y2="1">
                <stop offset="0%" style={{ stopColor: "var(--violet)", stopOpacity: 0.28 }} />
                <stop offset="100%" style={{ stopColor: "var(--violet)", stopOpacity: 0 }} />
              </linearGradient>
            </defs>
            <XAxis dataKey="day" axisLine={false} tickLine={false} tick={{ fill: "var(--muted)", fontSize: 13 }} />
            <YAxis hide domain={[0, 100]} />
            <Tooltip
              formatter={(v) => [`${v}%`, ""]} labelFormatter={() => ""} separator=""
              contentStyle={{ borderRadius: 12, border: "1px solid var(--line)", background: "var(--glass-strong)", backdropFilter: "blur(10px)" }}
            />
            <Area
              type="monotone" dataKey="value" stroke="url(#wsStroke)" strokeWidth={3} fill="url(#wsFill)"
              dot={{ r: 5, fill: "#fff", stroke: "var(--violet)", strokeWidth: 2.5 }} activeDot={{ r: 6 }}
              connectNulls={false} isAnimationActive={false}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </Card>
  );
}
