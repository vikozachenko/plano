import { addDays, format, startOfWeek } from "date-fns";

export const iso = (d: Date) => format(d, "yyyy-MM-dd");
export const fromISO = (s: string) => new Date(`${s}T00:00:00`);
export const weekStartOf = (d: Date, weekStartsOn: 0 | 1 = 1) =>
  startOfWeek(d, { weekStartsOn });
export const weekDays = (start: Date) => Array.from({ length: 7 }, (_, i) => addDays(start, i));

/** "08:30:00" -> "08:30" */
export const hm = (t: string | null | undefined) => (t ? t.slice(0, 5) : "");
/** "08:30" -> 510 */
export const toMin = (t: string) => {
  const [h, m] = t.split(":").map(Number);
  return h * 60 + (m || 0);
};
export const fromMin = (m: number) =>
  `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;

/** Sleep duration in hours, handles crossing midnight. */
export function sleepHours(bed: string | null, wake: string | null) {
  if (!bed || !wake) return null;
  let diff = toMin(hm(wake)) - toMin(hm(bed));
  if (diff <= 0) diff += 24 * 60;
  return Math.round((diff / 60) * 100) / 100;
}

export const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** ISO weekday: Monday = 1 … Sunday = 7 */
export const isoWeekday = (d: Date) => ((d.getDay() + 6) % 7) + 1;

export const pct = (done: number, total: number) =>
  total === 0 ? 0 : Math.round((done / total) * 100);
