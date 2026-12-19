import type { Goal, Milestone } from "@/lib/types";
import { pct } from "@/lib/dates";

export const DEFAULT_AREAS = [
  { name: "Здоров'я", emoji: "🌿", color: "#4be3e3" },
  { name: "Кар'єра", emoji: "💼", color: "#52a2ff" },
  { name: "Фінанси", emoji: "💰", color: "#ff7baf" },
  { name: "Сім'я", emoji: "🏡", color: "#ffa36b" },
  { name: "Друзі", emoji: "🫶", color: "#b885ff" },
  { name: "Розвиток", emoji: "🌍", color: "#52a2ff" },
  { name: "Відпочинок", emoji: "🧘", color: "#4be3e3" },
  { name: "Оточення", emoji: "🛋️", color: "#ff7baf" },
];

export function goalProgress(g: Goal, ms: Milestone[]) {
  if (g.status === "done") return 100;
  if (g.target_value) return Math.max(0, Math.min(100, Math.round((g.current_value / g.target_value) * 100)));
  if (ms.length) return pct(ms.filter((m) => m.done).length, ms.length);
  return 0;
}
