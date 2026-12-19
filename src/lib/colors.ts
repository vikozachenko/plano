// Category colours used for timeline blocks, chips and charts.
export const CATEGORY_COLOR: Record<string, string> = {
  work: "#52a2ff",
  study: "#b885ff",
  personal: "#ff7baf",
  health: "#4be3e3",
};
export const CATEGORIES = ["work", "study", "personal", "health"] as const;
export type Category = (typeof CATEGORIES)[number];

export const ACCENTS = ["#52a2ff", "#b885ff", "#ff7baf", "#4be3e3", "#ffa36b"];

export const PRIORITY_COLOR = { normal: "#4be3e3", important: "#b885ff", urgent: "#ff7baf" } as const;
