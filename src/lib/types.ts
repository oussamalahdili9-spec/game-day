import type { LucideIcon } from "lucide-react";

export type Plan = "free" | "pro";
export type Billing = "monthly" | "yearly";

export interface User {
  name: string;
  email: string;
  plan: Plan;
  isGuest?: boolean;
}

/** A picture attached to a question. */
export interface QuestionMedia {
  /** upload: stored in this browser (src is the IndexedDB id); url: a web address; preset: a built-in sample. */
  kind: "upload" | "url" | "preset";
  src: string;
  /** "gif" keeps animation; "image" covers photos, PNGs and WebP. */
  format: "image" | "gif";
  name?: string;
}

export interface Question {
  id: string;
  /** Can be empty when the question is just a picture. */
  prompt: string;
  answer: string;
  media?: QuestionMedia;
}

/** What every game needs from a question. */
export type PlayableQuestion = Pick<Question, "prompt" | "answer" | "media">;

export type Accent = "brand" | "emerald" | "amber" | "coral" | "sky" | "rose";

export interface QuestionSet {
  id: string;
  title: string;
  subject: string;
  grade: string;
  accent: Accent;
  questions: Question[];
  updatedAt: number;
}

export type ModeId =
  | "tile-grid"
  | "tug-of-war"
  | "mystery-box"
  | "bomb-defusal"
  | "castle-siege"
  | "connect-4";

export interface GameMode {
  id: ModeId;
  name: string;
  tier: Plan;
  tagline: string;
  description: string;
  rules: string[];
  bestFor: string;
  accent: Accent;
  icon: LucideIcon;
}
