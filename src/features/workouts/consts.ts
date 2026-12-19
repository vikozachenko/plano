export const WORKOUT_TYPES = [
  { key: "taekwondo", emoji: "🥋", color: "#52a2ff" },
  { key: "strength", emoji: "💪", color: "#b885ff" },
  { key: "stretch", emoji: "🧘", color: "#ff7baf" },
  { key: "cardio", emoji: "🏃", color: "#4be3e3" },
  { key: "walk", emoji: "🚶", color: "#8bd17c" },
  { key: "other", emoji: "✨", color: "#ffa36b" },
] as const;
export type WorkoutType = (typeof WORKOUT_TYPES)[number]["key"];
export const typeMeta = (k: string) => WORKOUT_TYPES.find((x) => x.key === k) ?? WORKOUT_TYPES[WORKOUT_TYPES.length - 1];
