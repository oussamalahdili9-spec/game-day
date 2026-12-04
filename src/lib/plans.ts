import { LIMITS } from "./config";

export const FREE_FEATURES = [
  `Up to ${LIMITS.free.questionSets} saved question sets`,
  "3 core game modes: Classic Grid, Tug of War, Mystery Box",
  `Up to ${LIMITS.free.teams} teams`,
  "Access to public community games",
];

export const PRO_FEATURES = [
  "Unlimited question sets",
  "All 6+ game modes unlocked",
  "AI Question Generator",
  "Image and audio questions",
  `Up to ${LIMITS.pro.teams} teams`,
  "Custom classroom themes and sound effects",
  "Priority support",
];

/** Rows for the pricing comparison table: [feature, free, pro]. */
export const COMPARISON: Array<[string, string | boolean, string | boolean]> = [
  ["Saved question sets", `Up to ${LIMITS.free.questionSets}`, "Unlimited"],
  ["Game modes", "3 core modes", "All 6+ modes"],
  ["Teams per game", `Up to ${LIMITS.free.teams}`, `Up to ${LIMITS.pro.teams}`],
  ["Public community games", true, true],
  ["Paste and import questions", true, true],
  ["AI Question Generator", false, true],
  ["Image and audio questions", false, true],
  ["Custom classroom themes and sounds", false, true],
  ["Priority support", false, true],
];
